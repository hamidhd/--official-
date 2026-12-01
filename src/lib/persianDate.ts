/**
 * Persian (Jalali / Shamsi) Date & Time Utilities for Fire Safety Management
 */

// Persian digits converter
export function toPersianDigits(n: number | string | undefined | null): string {
  if (n === undefined || n === null) return '';
  const str = String(n);
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/[0-9]/g, (w) => persianDigits[parseInt(w, 10)]);
}

export function toEnglishDigits(str: string): string {
  if (!str) return '';
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  let res = str;
  for (let i = 0; i < 10; i++) {
    res = res.replace(new RegExp(persianDigits[i], 'g'), String(i));
    res = res.replace(new RegExp(arabicDigits[i], 'g'), String(i));
  }
  return res;
}

/**
 * Standardize raw date from table input
 * Inputs: "10/05/05", "22/07/04", "22/07/1404", "03/12/1405", "اسقاط"
 * Format in input: DD/MM/YY or DD/MM/YYYY
 * Standard Output: "1405/05/10", "1404/07/22", "اسقاط"
 */
export function normalizeRawDate(raw: string): { standardDate: string; isScrapped: boolean } {
  if (!raw || typeof raw !== 'string') {
    return { standardDate: 'نامشخص', isScrapped: false };
  }

  const clean = toEnglishDigits(raw.trim());

  if (clean.includes('اسقاط') || clean.includes('اسقاطی') || clean.includes('معیوب')) {
    return { standardDate: 'اسقاط', isScrapped: true };
  }

  // Handle slash formats
  const parts = clean.split(/[/-]/).map(p => p.trim());
  if (parts.length === 3) {
    let day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    let year = parseInt(parts[2], 10);

    // If order might be YYYY/MM/DD
    if (day > 1300) {
      const temp = day;
      day = year;
      year = temp;
    } else if (year < 100) {
      year = 1400 + year;
    }

    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const standardDate = `${year}/${pad(month)}/${pad(day)}`;
    return { standardDate, isScrapped: false };
  }

  return { standardDate: raw, isScrapped: false };
}

/**
 * Calculate Next Recharge Date (+1 Year / 12 Months)
 */
export function calculateNextRechargeDate(standardShamsiDate: string): string {
  if (!standardShamsiDate || standardShamsiDate === 'اسقاط' || standardShamsiDate.includes('نامشخص')) {
    return 'اسقاط / غیرفعال';
  }

  const parts = toEnglishDigits(standardShamsiDate).split('/');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      const nextYear = year + 1;
      const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
      return `${nextYear}/${pad(month)}/${pad(day)}`;
    }
  }

  return standardShamsiDate;
}

/**
 * Convert Shamsi date (YYYY/MM/DD) to absolute days count since epoch
 */
export function shamsiToDays(shamsiDate: string): number | null {
  if (!shamsiDate || shamsiDate === 'اسقاط' || shamsiDate.includes('غیرفعال')) {
    return null;
  }
  const parts = toEnglishDigits(shamsiDate).split('/');
  if (parts.length !== 3) return null;

  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);

  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;

  // Approximate days since year 1400/01/01
  let days = (y - 1400) * 365 + Math.floor((y - 1400) / 4); // accounting for leap years
  if (m <= 6) {
    days += (m - 1) * 31;
  } else {
    days += 6 * 31 + (m - 7) * 30;
  }
  days += d;
  return days;
}

/**
 * Convert Gregorian date to Shamsi date string (YYYY/MM/DD)
 */
export function gregorianToShamsi(gYear: number, gMonth: number, gDay: number): string {
  const g_days_in_month = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const j_days_in_month = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

  const gy = gYear - 1600;
  const gm = gMonth - 1;
  const gd = gDay - 1;

  let g_day_no = 365 * gy + Math.floor((gy + 3) / 4) - Math.floor((gy + 99) / 100) + Math.floor((gy + 399) / 400);

  for (let i = 0; i < gm; ++i) g_day_no += g_days_in_month[i];
  if (gm > 1 && ((gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0)) g_day_no++;
  g_day_no += gd;

  let j_day_no = g_day_no - 79;

  const j_np = Math.floor(j_day_no / 12053);
  j_day_no %= 12053;

  let jy = 979 + 33 * j_np + 4 * Math.floor(j_day_no / 1461);

  j_day_no %= 1461;

  if (j_day_no >= 366) {
    jy += Math.floor((j_day_no - 1) / 365);
    j_day_no = (j_day_no - 1) % 365;
  }

  let i = 0;
  for (; i < 11 && j_day_no >= j_days_in_month[i]; ++i) {
    j_day_no -= j_days_in_month[i];
  }
  const jm = i + 1;
  const jd = j_day_no + 1;

  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${jy}/${pad(jm)}/${pad(jd)}`;
}

/**
 * Get Current Persian Date (Based on 2026 system date, which corresponds to ~1405 شمسی)
 */
export function getCurrentPersianDate(): string {
  const d = new Date();
  return gregorianToShamsi(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/**
 * Calculate Remaining Days until Next Recharge Date
 */
export function getDaysRemaining(nextRechargeDate: string, currentDate: string = getCurrentPersianDate()): number | null {
  if (!nextRechargeDate || nextRechargeDate.includes('اسقاط') || nextRechargeDate.includes('غیرفعال')) {
    return null;
  }

  const targetDays = shamsiToDays(nextRechargeDate);
  const currentDays = shamsiToDays(currentDate);

  if (targetDays === null || currentDays === null) return null;

  return targetDays - currentDays;
}

/**
 * Get Status & Expiration State
 */
export function getExpirationStatus(
  nextRechargeDate: string,
  isScrapped: boolean = false,
  currentDate: string = getCurrentPersianDate()
): {
  state: 'expired' | 'expiring_soon' | 'expiring_medium' | 'valid' | 'scrapped';
  label: string;
  daysRemaining: number | null;
  badgeColor: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
} {
  if (isScrapped || nextRechargeDate.includes('اسقاط')) {
    return {
      state: 'scrapped',
      label: 'اسقاط (غیرقابل استفاده)',
      daysRemaining: null,
      badgeColor: 'gray',
      bgClass: 'bg-slate-800/80',
      textClass: 'text-slate-400',
      borderClass: 'border-slate-700',
    };
  }

  const days = getDaysRemaining(nextRechargeDate, currentDate);

  if (days === null) {
    return {
      state: 'valid',
      label: 'نامشخص',
      daysRemaining: null,
      badgeColor: 'slate',
      bgClass: 'bg-slate-800',
      textClass: 'text-slate-300',
      borderClass: 'border-slate-700',
    };
  }

  if (days < 0) {
    return {
      state: 'expired',
      label: `منقضی شده (${toPersianDigits(Math.abs(days))} روز گذشته)`,
      daysRemaining: days,
      badgeColor: 'rose',
      bgClass: 'bg-rose-950/70',
      textClass: 'text-rose-300 font-semibold',
      borderClass: 'border-rose-700/60',
    };
  }

  if (days <= 30) {
    return {
      state: 'expiring_soon',
      label: `در آستانه انقضا (${toPersianDigits(days)} روز باقی‌مانده)`,
      daysRemaining: days,
      badgeColor: 'amber',
      bgClass: 'bg-amber-950/70',
      textClass: 'text-amber-300 font-medium',
      borderClass: 'border-amber-600/60',
    };
  }

  if (days <= 60) {
    return {
      state: 'expiring_medium',
      label: `نزدیک به موعد (${toPersianDigits(days)} روز)`,
      daysRemaining: days,
      badgeColor: 'yellow',
      bgClass: 'bg-yellow-950/50',
      textClass: 'text-yellow-200',
      borderClass: 'border-yellow-700/50',
    };
  }

  return {
    state: 'valid',
    label: `معتبر و فعال (${toPersianDigits(days)} روز باقی‌مانده)`,
    daysRemaining: days,
    badgeColor: 'emerald',
    bgClass: 'bg-emerald-950/50',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-700/50',
  };
}

export const PERSIAN_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
];

export function formatPersianDateFull(shamsiDate: string): string {
  if (!shamsiDate || shamsiDate.includes('اسقاط') || shamsiDate.includes('نامشخص')) {
    return shamsiDate;
  }
  const parts = toEnglishDigits(shamsiDate).split('/');
  if (parts.length === 3) {
    const y = parts[0];
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (m >= 1 && m <= 12) {
      return `${toPersianDigits(d)} ${PERSIAN_MONTHS[m - 1]} ${toPersianDigits(y)}`;
    }
  }
  return toPersianDigits(shamsiDate);
}
