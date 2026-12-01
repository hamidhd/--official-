import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  CylinderCategory,
  FireExtinguisher,
  HealthStatus,
  InspectionRecord,
} from '../src/types/extinguisher.ts';
import { generateInitialExtinguishers } from '../src/data/initialExtinguishers.ts';
import { calculateNextRechargeDate } from '../src/lib/persianDate.ts';

interface ExtinguisherRow {
  id: string;
  row: number;
  code: string;
  location: string;
  zone: string;
  typeRaw: string;
  category: string;
  capacity: string;
  chargeDateRaw: string;
  lastChargeDate: string;
  nextRechargeDate: string;
  healthStatus: string;
  healthDescription: string | null;
  isScrapped: number;
  weightKg: number | null;
  manufacturer: string | null;
  serialNumber: string | null;
  notes: string | null;
  updatedAt: string;
}

interface InspectionRow {
  id: string;
  extinguisherId: string;
  date: string;
  inspectorName: string;
  pressureGauge: string;
  pinAndSeal: string;
  hoseAndNozzle: string;
  bodyCondition: string;
  weightKg: number | null;
  locationAccurate: number;
  actionTaken: string | null;
  notes: string | null;
  createdAt: string;
}

let dbInstance: DatabaseSync | null = null;

function getDbPath(): string {
  const configured = process.env.DB_PATH || 'data/fire_extinguishers.sqlite';
  return path.resolve(process.cwd(), configured);
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS extinguishers (
      id TEXT PRIMARY KEY,
      row INTEGER NOT NULL,
      code TEXT NOT NULL,
      location TEXT NOT NULL,
      zone TEXT NOT NULL,
      typeRaw TEXT NOT NULL,
      category TEXT NOT NULL,
      capacity TEXT NOT NULL,
      chargeDateRaw TEXT NOT NULL,
      lastChargeDate TEXT NOT NULL,
      nextRechargeDate TEXT NOT NULL,
      healthStatus TEXT NOT NULL,
      healthDescription TEXT,
      isScrapped INTEGER NOT NULL DEFAULT 0,
      weightKg REAL,
      manufacturer TEXT,
      serialNumber TEXT,
      notes TEXT,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inspections (
      id TEXT PRIMARY KEY,
      extinguisherId TEXT NOT NULL,
      date TEXT NOT NULL,
      inspectorName TEXT NOT NULL,
      pressureGauge TEXT NOT NULL,
      pinAndSeal TEXT NOT NULL,
      hoseAndNozzle TEXT NOT NULL,
      bodyCondition TEXT NOT NULL,
      weightKg REAL,
      locationAccurate INTEGER NOT NULL DEFAULT 1,
      actionTaken TEXT,
      notes TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (extinguisherId) REFERENCES extinguishers(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_inspections_extinguisher_id
      ON inspections(extinguisherId);
  `);

  dbInstance = db;
  seedIfEmpty(db);
  return db;
}

function runInTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw error;
  }
}

function insertExtinguisherAndInspections(db: DatabaseSync, items: FireExtinguisher[]): void {
  const insertExt = db.prepare(`
    INSERT INTO extinguishers (
      id, row, code, location, zone, typeRaw, category, capacity,
      chargeDateRaw, lastChargeDate, nextRechargeDate, healthStatus,
      healthDescription, isScrapped, weightKg, manufacturer, serialNumber,
      notes, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertInsp = db.prepare(`
    INSERT INTO inspections (
      id, extinguisherId, date, inspectorName, pressureGauge,
      pinAndSeal, hoseAndNozzle, bodyCondition, weightKg,
      locationAccurate, actionTaken, notes, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const item of items) {
    insertExt.run(
      item.id,
      item.row,
      item.code,
      item.location,
      item.zone,
      item.typeRaw,
      item.category,
      item.capacity,
      item.chargeDateRaw,
      item.lastChargeDate,
      item.nextRechargeDate,
      item.healthStatus,
      item.healthDescription ?? null,
      item.isScrapped ? 1 : 0,
      item.weightKg ?? null,
      item.manufacturer ?? null,
      item.serialNumber ?? null,
      item.notes ?? null,
      item.updatedAt
    );

    const now = new Date().toISOString();
    for (const insp of item.inspections || []) {
      insertInsp.run(
        insp.id,
        item.id,
        insp.date,
        insp.inspectorName,
        insp.pressureGauge,
        insp.pinAndSeal,
        insp.hoseAndNozzle,
        insp.bodyCondition,
        insp.weightKg ?? null,
        insp.locationAccurate ? 1 : 0,
        insp.actionTaken ?? null,
        insp.notes ?? null,
        now
      );
    }
  }
}

function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM extinguishers').get() as { count: number };
  if (row && Number(row.count) === 0) {
    const initial = generateInitialExtinguishers();
    runInTransaction(db, () => {
      insertExtinguisherAndInspections(db, initial);
    });
  }
}

function mapInspectionRow(row: InspectionRow): InspectionRecord {
  return {
    id: row.id,
    date: row.date,
    inspectorName: row.inspectorName,
    pressureGauge: row.pressureGauge as InspectionRecord['pressureGauge'],
    pinAndSeal: row.pinAndSeal as InspectionRecord['pinAndSeal'],
    hoseAndNozzle: row.hoseAndNozzle as InspectionRecord['hoseAndNozzle'],
    bodyCondition: row.bodyCondition as InspectionRecord['bodyCondition'],
    weightKg: row.weightKg ?? undefined,
    locationAccurate: Boolean(row.locationAccurate),
    actionTaken: row.actionTaken ?? undefined,
    notes: row.notes ?? undefined,
  };
}

function mapExtinguisherRow(
  row: ExtinguisherRow,
  inspections: InspectionRecord[]
): FireExtinguisher {
  return {
    id: row.id,
    row: Number(row.row),
    code: row.code,
    location: row.location,
    zone: row.zone,
    typeRaw: row.typeRaw,
    category: row.category as CylinderCategory,
    capacity: row.capacity,
    chargeDateRaw: row.chargeDateRaw,
    lastChargeDate: row.lastChargeDate,
    nextRechargeDate: row.nextRechargeDate,
    healthStatus: row.healthStatus as HealthStatus,
    healthDescription: row.healthDescription ?? undefined,
    isScrapped: Boolean(row.isScrapped),
    weightKg: row.weightKg ?? undefined,
    manufacturer: row.manufacturer ?? undefined,
    serialNumber: row.serialNumber ?? undefined,
    inspections,
    notes: row.notes ?? undefined,
    updatedAt: row.updatedAt,
  };
}

export function initDatabase(): void {
  getDb();
}

export function getAllExtinguishers(): FireExtinguisher[] {
  const db = getDb();
  const extRows = db
    .prepare('SELECT * FROM extinguishers ORDER BY row ASC, updatedAt DESC')
    .all() as unknown as ExtinguisherRow[];

  const inspRows = db
    .prepare('SELECT * FROM inspections ORDER BY createdAt DESC, rowid DESC')
    .all() as unknown as InspectionRow[];

  const inspByExtId = new Map<string, InspectionRecord[]>();
  for (const r of inspRows) {
    const list = inspByExtId.get(r.extinguisherId) || [];
    list.push(mapInspectionRow(r));
    inspByExtId.set(r.extinguisherId, list);
  }

  return extRows.map((row) => mapExtinguisherRow(row, inspByExtId.get(row.id) || []));
}

export function getExtinguisherById(id: string): FireExtinguisher | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM extinguishers WHERE id = ?')
    .get(id) as unknown as ExtinguisherRow | undefined;

  if (!row) return null;

  const inspRows = db
    .prepare('SELECT * FROM inspections WHERE extinguisherId = ? ORDER BY createdAt DESC, rowid DESC')
    .all(id) as unknown as InspectionRow[];

  return mapExtinguisherRow(row, inspRows.map(mapInspectionRow));
}

export function createExtinguisherRecord(input: Partial<FireExtinguisher>): FireExtinguisher {
  const db = getDb();
  const maxRowRes = db
    .prepare('SELECT COALESCE(MAX(row), 0) AS maxRow FROM extinguishers')
    .get() as { maxRow: number };
  const nextRow = Number(maxRowRes?.maxRow || 0) + 1;

  const now = new Date().toISOString();
  const lastChargeDate = input.lastChargeDate || '1405/01/01';
  const isScrapped = Boolean(input.isScrapped);
  const healthStatus: HealthStatus = isScrapped
    ? 'scrapped'
    : input.healthStatus || 'healthy';

  const newItem: FireExtinguisher = {
    id: `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    row: nextRow,
    code: String(input.code || nextRow.toString().padStart(2, '0')).trim(),
    location: String(input.location || 'نامشخص').trim(),
    zone: String(input.zone || 'سایر بخش‌ها').trim(),
    typeRaw: String(input.typeRaw || '6کیلویی پودر').trim(),
    category: (input.category || 'powder') as CylinderCategory,
    capacity: String(input.capacity || '6 کیلوگرم').trim(),
    chargeDateRaw: lastChargeDate,
    lastChargeDate,
    nextRechargeDate: isScrapped
      ? 'اسقاط / غیرفعال'
      : input.nextRechargeDate || calculateNextRechargeDate(lastChargeDate),
    healthStatus,
    healthDescription:
      input.healthDescription ||
      (healthStatus === 'healthy' ? 'سالم و آماده بکار' : 'نیاز به بررسی'),
    isScrapped,
    weightKg: input.weightKg,
    manufacturer: input.manufacturer,
    serialNumber: input.serialNumber,
    inspections: [],
    notes: input.notes || '',
    updatedAt: now,
  };

  runInTransaction(db, () => {
    insertExtinguisherAndInspections(db, [newItem]);
  });

  return newItem;
}

export function updateExtinguisherRecord(
  id: string,
  input: Partial<FireExtinguisher>
): FireExtinguisher | null {
  const db = getDb();
  const existing = getExtinguisherById(id);
  if (!existing) return null;

  const isScrapped =
    input.isScrapped !== undefined ? Boolean(input.isScrapped) : existing.isScrapped;
  const healthStatus = isScrapped
    ? 'scrapped'
    : input.healthStatus ?? existing.healthStatus;
  const updatedAt = new Date().toISOString();

  db.prepare(`
    UPDATE extinguishers
    SET code = ?,
        location = ?,
        zone = ?,
        typeRaw = ?,
        category = ?,
        capacity = ?,
        lastChargeDate = ?,
        nextRechargeDate = ?,
        healthStatus = ?,
        healthDescription = ?,
        isScrapped = ?,
        weightKg = ?,
        manufacturer = ?,
        serialNumber = ?,
        notes = ?,
        updatedAt = ?
    WHERE id = ?
  `).run(
    input.code ?? existing.code,
    input.location ?? existing.location,
    input.zone ?? existing.zone,
    input.typeRaw ?? existing.typeRaw,
    input.category ?? existing.category,
    input.capacity ?? existing.capacity,
    input.lastChargeDate ?? existing.lastChargeDate,
    input.nextRechargeDate ?? existing.nextRechargeDate,
    healthStatus,
    input.healthDescription ?? existing.healthDescription ?? null,
    isScrapped ? 1 : 0,
    input.weightKg ?? existing.weightKg ?? null,
    input.manufacturer ?? existing.manufacturer ?? null,
    input.serialNumber ?? existing.serialNumber ?? null,
    input.notes ?? existing.notes ?? null,
    updatedAt,
    id
  );

  return getExtinguisherById(id);
}

export function deleteExtinguisherRecord(id: string): boolean {
  const db = getDb();
  const result = db.prepare('DELETE FROM extinguishers WHERE id = ?').run(id);
  return Number(result.changes) > 0;
}

export function getInspectionsList(
  extinguisherId?: string
): Array<InspectionRecord & { extinguisherId: string }> {
  const db = getDb();
  const rows = extinguisherId
    ? (db
        .prepare(
          'SELECT * FROM inspections WHERE extinguisherId = ? ORDER BY createdAt DESC, rowid DESC'
        )
        .all(extinguisherId) as unknown as InspectionRow[])
    : (db
        .prepare('SELECT * FROM inspections ORDER BY createdAt DESC, rowid DESC')
        .all() as unknown as InspectionRow[]);

  return rows.map((r) => ({
    ...mapInspectionRow(r),
    extinguisherId: r.extinguisherId,
  }));
}

export function addInspectionRecord(
  extinguisherId: string,
  inspection: Partial<InspectionRecord>,
  healthStatus: HealthStatus,
  healthDescription: string
): { inspection: InspectionRecord; extinguisher: FireExtinguisher } | null {
  const db = getDb();
  const existing = getExtinguisherById(extinguisherId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const record: InspectionRecord = {
    id: inspection.id || `insp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: String(inspection.date || '1405/01/01'),
    inspectorName: String(inspection.inspectorName || 'کارشناس واحد HSE'),
    pressureGauge: (inspection.pressureGauge || 'green_ok') as InspectionRecord['pressureGauge'],
    pinAndSeal: (inspection.pinAndSeal || 'ok') as InspectionRecord['pinAndSeal'],
    hoseAndNozzle: (inspection.hoseAndNozzle || 'ok') as InspectionRecord['hoseAndNozzle'],
    bodyCondition: (inspection.bodyCondition || 'ok') as InspectionRecord['bodyCondition'],
    weightKg: inspection.weightKg,
    locationAccurate: inspection.locationAccurate ?? true,
    actionTaken: inspection.actionTaken,
    notes: inspection.notes,
  };

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO inspections (
        id, extinguisherId, date, inspectorName, pressureGauge,
        pinAndSeal, hoseAndNozzle, bodyCondition, weightKg,
        locationAccurate, actionTaken, notes, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.id,
      extinguisherId,
      record.date,
      record.inspectorName,
      record.pressureGauge,
      record.pinAndSeal,
      record.hoseAndNozzle,
      record.bodyCondition,
      record.weightKg ?? null,
      record.locationAccurate ? 1 : 0,
      record.actionTaken ?? null,
      record.notes ?? null,
      now
    );

    db.prepare(`
      UPDATE extinguishers
      SET healthStatus = ?,
          healthDescription = ?,
          isScrapped = ?,
          updatedAt = ?
      WHERE id = ?
    `).run(
      healthStatus,
      healthDescription,
      healthStatus === 'scrapped' ? 1 : 0,
      now,
      extinguisherId
    );
  });

  const updated = getExtinguisherById(extinguisherId)!;
  return { inspection: record, extinguisher: updated };
}

export function rechargeExtinguisherRecord(
  id: string,
  chargeDate: string,
  nextRechargeDate: string,
  vendor: string,
  notes: string
): FireExtinguisher | null {
  const db = getDb();
  const existing = getExtinguisherById(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const inspId = `insp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  runInTransaction(db, () => {
    db.prepare(`
      INSERT INTO inspections (
        id, extinguisherId, date, inspectorName, pressureGauge,
        pinAndSeal, hoseAndNozzle, bodyCondition, weightKg,
        locationAccurate, actionTaken, notes, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      inspId,
      id,
      chargeDate,
      vendor,
      existing.category === 'co2' ? 'no_gauge' : 'green_ok',
      'ok',
      'ok',
      'ok',
      null,
      1,
      'شارژ مجدد و تست سلامت',
      notes || null,
      now
    );

    db.prepare(`
      UPDATE extinguishers
      SET lastChargeDate = ?,
          nextRechargeDate = ?,
          healthStatus = 'healthy',
          healthDescription = 'شارژ شده، دارای فشار استاندارد و آماده بکار',
          isScrapped = 0,
          updatedAt = ?
      WHERE id = ?
    `).run(chargeDate, nextRechargeDate, now, id);
  });

  return getExtinguisherById(id);
}

export function bulkRechargeRecords(
  ids: string[],
  chargeDate: string,
  nextRechargeDate: string,
  vendor: string,
  notes: string
): FireExtinguisher[] {
  const db = getDb();
  const now = new Date().toISOString();

  runInTransaction(db, () => {
    const updateStmt = db.prepare(`
      UPDATE extinguishers
      SET lastChargeDate = ?,
          nextRechargeDate = ?,
          healthStatus = 'healthy',
          healthDescription = 'شارژ شده در عملیات گروهی',
          isScrapped = 0,
          updatedAt = ?
      WHERE id = ?
    `);

    const insertInspStmt = db.prepare(`
      INSERT INTO inspections (
        id, extinguisherId, date, inspectorName, pressureGauge,
        pinAndSeal, hoseAndNozzle, bodyCondition, weightKg,
        locationAccurate, actionTaken, notes, createdAt
      ) VALUES (?, ?, ?, ?, ?, 'ok', 'ok', 'ok', NULL, 1, 'شارژ مجدد گروهی', ?, ?)
    `);

    const getCatStmt = db.prepare('SELECT category FROM extinguishers WHERE id = ?');

    for (const id of ids) {
      const row = getCatStmt.get(id) as { category: string } | undefined;
      if (!row) continue;

      updateStmt.run(chargeDate, nextRechargeDate, now, id);
      insertInspStmt.run(
        `insp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        id,
        chargeDate,
        vendor || 'پیمانکار مجاز شارژ',
        row.category === 'co2' ? 'no_gauge' : 'green_ok',
        notes || null,
        now
      );
    }
  });

  return getAllExtinguishers();
}

export function bulkUpdateHealthRecords(
  ids: string[],
  healthStatus: HealthStatus,
  healthDescription: string
): FireExtinguisher[] {
  const db = getDb();
  const now = new Date().toISOString();
  const isScrapped = healthStatus === 'scrapped' ? 1 : 0;

  runInTransaction(db, () => {
    const stmt = db.prepare(`
      UPDATE extinguishers
      SET healthStatus = ?,
          healthDescription = ?,
          isScrapped = ?,
          updatedAt = ?
      WHERE id = ?
    `);
    for (const id of ids) {
      stmt.run(healthStatus, healthDescription, isScrapped, now, id);
    }
  });

  return getAllExtinguishers();
}

export function bulkDeleteRecords(ids: string[]): string[] {
  const db = getDb();
  const deleted: string[] = [];

  runInTransaction(db, () => {
    const stmt = db.prepare('DELETE FROM extinguishers WHERE id = ?');
    for (const id of ids) {
      const res = stmt.run(id);
      if (Number(res.changes) > 0) {
        deleted.push(id);
      }
    }
  });

  return deleted;
}

export function resetDatabaseToInitial(): FireExtinguisher[] {
  const db = getDb();
  const initial = generateInitialExtinguishers();

  runInTransaction(db, () => {
    db.exec('DELETE FROM inspections;');
    db.exec('DELETE FROM extinguishers;');
    insertExtinguisherAndInspections(db, initial);
  });

  return getAllExtinguishers();
}
