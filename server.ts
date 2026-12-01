import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import type { HealthStatus } from './src/types/extinguisher.ts';
import {
  initDatabase,
  getAllExtinguishers,
  getExtinguisherById,
  createExtinguisherRecord,
  updateExtinguisherRecord,
  deleteExtinguisherRecord,
  getInspectionsList,
  addInspectionRecord,
  rechargeExtinguisherRecord,
  bulkRechargeRecords,
  bulkUpdateHealthRecords,
  bulkDeleteRecords,
  resetDatabaseToInitial,
} from './server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

function normalizeBasePath(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === '/') return '';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+$/, '');
}

const BASE_PATH = normalizeBasePath(process.env.BASE_PATH);

const VALID_HEALTH_STATUSES = new Set<HealthStatus>([
  'healthy',
  'needs_recharge',
  'needs_service',
  'scrapped',
  'pressure_low',
  'damaged',
]);

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.length > 0 && val.every((item) => typeof item === 'string' && item.length > 0);
}

async function startServer(): Promise<void> {
  initDatabase();

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  const apiRouter = express.Router();

  apiRouter.get('/health', (_req: Request, res: Response) => {
    try {
      const items = getAllExtinguishers();
      res.json({ status: 'ok', count: items.length, basePath: BASE_PATH || '/' });
    } catch (error) {
      console.error('Health check failed:', error);
      res.status(500).json({ error: 'خطا در بررسی وضعیت سرور و دیتابیس' });
    }
  });

  // Extinguishers CRUD
  apiRouter.get('/extinguishers', (_req: Request, res: Response) => {
    try {
      const items = getAllExtinguishers();
      res.json(items);
    } catch (error) {
      console.error('Failed to list extinguishers:', error);
      res.status(500).json({ error: 'خطا در دریافت لیست کپسول‌ها از دیتابیس' });
    }
  });

  apiRouter.get('/extinguishers/:id', (req: Request, res: Response) => {
    try {
      const item = getExtinguisherById(String(req.params.id));
      if (!item) {
        res.status(404).json({ error: 'کپسول مورد نظر یافت نشد' });
        return;
      }
      res.json(item);
    } catch (error) {
      console.error('Failed to get extinguisher:', error);
      res.status(500).json({ error: 'خطا در دریافت مشخصات کپسول' });
    }
  });

  apiRouter.post('/extinguishers', (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'بدنه درخواست نامعتبر است' });
        return;
      }
      if (!isNonEmptyString(body.location)) {
        res.status(400).json({ error: 'محل قرارگیری کپسول الزامی است' });
        return;
      }

      const created = createExtinguisherRecord(body);
      res.status(201).json(created);
    } catch (error) {
      console.error('Failed to create extinguisher:', error);
      res.status(500).json({ error: 'خطا در ثبت کپسول جدید در دیتابیس' });
    }
  });

  apiRouter.put('/extinguishers/:id', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const body = req.body as Record<string, unknown>;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'بدنه درخواست نامعتبر است' });
        return;
      }

      const updated = updateExtinguisherRecord(id, body);
      if (!updated) {
        res.status(404).json({ error: 'کپسول مورد نظر برای ویرایش یافت نشد' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Failed to update extinguisher:', error);
      res.status(500).json({ error: 'خطا در بروزرسانی مشخصات کپسول' });
    }
  });

  apiRouter.delete('/extinguishers/:id', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const deleted = deleteExtinguisherRecord(id);
      if (!deleted) {
        res.status(404).json({ error: 'کپسول مورد نظر برای حذف یافت نشد' });
        return;
      }
      res.json({ deletedId: id });
    } catch (error) {
      console.error('Failed to delete extinguisher:', error);
      res.status(500).json({ error: 'خطا در حذف کپسول از دیتابیس' });
    }
  });

  // Single Recharge
  apiRouter.post('/extinguishers/:id/recharge', (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const body = req.body as {
        chargeDate?: unknown;
        nextRechargeDate?: unknown;
        vendor?: unknown;
        notes?: unknown;
      };

      if (!isNonEmptyString(body?.chargeDate) || !isNonEmptyString(body?.nextRechargeDate)) {
        res.status(400).json({ error: 'تاریخ شارژ و تاریخ شارژ بعدی الزامی است' });
        return;
      }

      const vendor = isNonEmptyString(body.vendor) ? body.vendor.trim() : 'پیمانکار مجاز شارژ';
      const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

      const updated = rechargeExtinguisherRecord(
        id,
        body.chargeDate.trim(),
        body.nextRechargeDate.trim(),
        vendor,
        notes
      );

      if (!updated) {
        res.status(404).json({ error: 'کپسول مورد نظر یافت نشد' });
        return;
      }

      res.json(updated);
    } catch (error) {
      console.error('Failed to recharge extinguisher:', error);
      res.status(500).json({ error: 'خطا در ثبت شارژ مجدد کپسول' });
    }
  });

  // Bulk Actions
  apiRouter.post('/extinguishers/bulk-recharge', (req: Request, res: Response) => {
    try {
      const body = req.body as {
        ids?: unknown;
        chargeDate?: unknown;
        nextRechargeDate?: unknown;
        vendor?: unknown;
        notes?: unknown;
      };

      if (!isStringArray(body?.ids)) {
        res.status(400).json({ error: 'لیست شناسه‌های انتخاب شده معتبر نیست' });
        return;
      }
      if (!isNonEmptyString(body.chargeDate) || !isNonEmptyString(body.nextRechargeDate)) {
        res.status(400).json({ error: 'تاریخ شارژ و سررسید بعدی الزامی است' });
        return;
      }

      const vendor = isNonEmptyString(body.vendor) ? body.vendor.trim() : 'پیمانکار مجاز شارژ';
      const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

      const all = bulkRechargeRecords(
        body.ids,
        body.chargeDate.trim(),
        body.nextRechargeDate.trim(),
        vendor,
        notes
      );
      res.json(all);
    } catch (error) {
      console.error('Failed to bulk recharge:', error);
      res.status(500).json({ error: 'خطا در ثبت شارژ گروهی کپسول‌ها' });
    }
  });

  apiRouter.post('/extinguishers/bulk-health', (req: Request, res: Response) => {
    try {
      const body = req.body as {
        ids?: unknown;
        healthStatus?: unknown;
        healthDescription?: unknown;
      };

      if (!isStringArray(body?.ids)) {
        res.status(400).json({ error: 'لیست شناسه‌های انتخاب شده معتبر نیست' });
        return;
      }
      if (
        typeof body.healthStatus !== 'string' ||
        !VALID_HEALTH_STATUSES.has(body.healthStatus as HealthStatus)
      ) {
        res.status(400).json({ error: 'وضعیت سلامت انتخاب شده معتبر نیست' });
        return;
      }

      const desc = typeof body.healthDescription === 'string' ? body.healthDescription.trim() : '';
      const all = bulkUpdateHealthRecords(body.ids, body.healthStatus as HealthStatus, desc);
      res.json(all);
    } catch (error) {
      console.error('Failed to bulk update health:', error);
      res.status(500).json({ error: 'خطا در بروزرسانی گروهی وضعیت سلامت' });
    }
  });

  apiRouter.post('/extinguishers/bulk-delete', (req: Request, res: Response) => {
    try {
      const body = req.body as { ids?: unknown };
      if (!isStringArray(body?.ids)) {
        res.status(400).json({ error: 'لیست شناسه‌های انتخاب شده معتبر نیست' });
        return;
      }
      const deletedIds = bulkDeleteRecords(body.ids);
      res.json({ deletedIds });
    } catch (error) {
      console.error('Failed to bulk delete:', error);
      res.status(500).json({ error: 'خطا در حذف گروهی کپسول‌ها' });
    }
  });

  apiRouter.post('/extinguishers/reset', (_req: Request, res: Response) => {
    try {
      const items = resetDatabaseToInitial();
      res.json(items);
    } catch (error) {
      console.error('Failed to reset database:', error);
      res.status(500).json({ error: 'خطا در بازنشانی اطلاعات کارخانه' });
    }
  });

  // Inspections API
  apiRouter.get('/inspections', (req: Request, res: Response) => {
    try {
      const extinguisherId =
        typeof req.query.extinguisherId === 'string' && req.query.extinguisherId.trim()
          ? req.query.extinguisherId.trim()
          : undefined;
      const list = getInspectionsList(extinguisherId);
      res.json(list);
    } catch (error) {
      console.error('Failed to fetch inspections:', error);
      res.status(500).json({ error: 'خطا در دریافت سوابق بازرسی' });
    }
  });

  apiRouter.post('/inspections', (req: Request, res: Response) => {
    try {
      const body = req.body as {
        extinguisherId?: unknown;
        inspection?: Record<string, unknown>;
        healthStatus?: unknown;
        healthDescription?: unknown;
      };

      if (!isNonEmptyString(body?.extinguisherId)) {
        res.status(400).json({ error: 'شناسه کپسول برای ثبت بازرسی الزامی است' });
        return;
      }
      if (!body.inspection || typeof body.inspection !== 'object') {
        res.status(400).json({ error: 'اطلاعات چک‌لیست بازرسی نامعتبر است' });
        return;
      }
      if (
        typeof body.healthStatus !== 'string' ||
        !VALID_HEALTH_STATUSES.has(body.healthStatus as HealthStatus)
      ) {
        res.status(400).json({ error: 'وضعیت سلامت جدید نامعتبر است' });
        return;
      }

      const result = addInspectionRecord(
        body.extinguisherId.trim(),
        body.inspection,
        body.healthStatus as HealthStatus,
        typeof body.healthDescription === 'string' ? body.healthDescription.trim() : ''
      );

      if (!result) {
        res.status(404).json({ error: 'کپسول مورد نظر یافت نشد' });
        return;
      }

      res.status(201).json(result);
    } catch (error) {
      console.error('Failed to save inspection:', error);
      res.status(500).json({ error: 'خطا در ذخیره بازرسی در دیتابیس مرکزی' });
    }
  });

  app.use(`${BASE_PATH}/api`, apiRouter);

  const distDir = path.resolve(__dirname, 'dist');
  const shouldServeDist = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (shouldServeDist) {
    const mountPath = BASE_PATH || '/';
    app.use(mountPath, express.static(distDir));
    app.use(mountPath, (req: Request, res: Response, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });

    if (BASE_PATH) {
      app.get('/', (_req: Request, res: Response) => {
        res.redirect(`${BASE_PATH}/`);
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
      base: BASE_PATH ? `${BASE_PATH}/` : '/',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(
      `Fire Extinguisher Server listening on http://${HOST}:${PORT}${BASE_PATH || '/'}`
    );
  });
}

startServer().catch((error) => {
  console.error('Fatal server startup error:', error);
  process.exit(1);
});
