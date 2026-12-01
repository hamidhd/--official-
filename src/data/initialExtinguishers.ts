import type { FireExtinguisher, CylinderCategory, HealthStatus } from '../types/extinguisher.ts';
import { normalizeRawDate, calculateNextRechargeDate } from '../lib/persianDate.ts';

interface RawItem {
  row: number;
  code: string;
  location: string;
  chargeDateRaw: string;
  typeRaw: string;
}

const rawList: RawItem[] = [
  { row: 1, code: '01', location: 'تصفیه خانه آب آشامیدنی', chargeDateRaw: '10/05/05', typeRaw: '6کیلویی پودر' },
  { row: 2, code: '02', location: 'پست گاز شهرک517', chargeDateRaw: '22/07/04', typeRaw: '12کیلویی پودر' },
  { row: 3, code: '03', location: 'نگهبانی 517', chargeDateRaw: '25/06/05', typeRaw: '12کیلویی پودر' },
  { row: 4, code: '04', location: 'فروش', chargeDateRaw: '15/01/04', typeRaw: '3کیلوییCO2' },
  { row: 5, code: '05', location: 'نگهبانی515', chargeDateRaw: '30/01/05', typeRaw: '12کیلویی پودر' },
  { row: 6, code: '06', location: 'ماشین سازی', chargeDateRaw: '30/01/05', typeRaw: '50کیلویی پودر' },
  { row: 7, code: '07', location: 'ماشین سازی', chargeDateRaw: '10/05/05', typeRaw: '6کیلویی پودر' },
  { row: 8, code: '08', location: 'دفتر فنی مهندسی', chargeDateRaw: 'اسقاط', typeRaw: '6 کیلویی پودر' },
  { row: 9, code: '09', location: 'جلوی درب رختکن', chargeDateRaw: '16/07/04', typeRaw: '12کیلویی پودر' },
  { row: 10, code: '10', location: 'انبار قطعات', chargeDateRaw: '25/06/05', typeRaw: '12کیلویی پودر' },
  { row: 11, code: '11', location: 'انبار قطعات', chargeDateRaw: '16/07/04', typeRaw: '6کیلوییCO2' },
  { row: 12, code: '12', location: 'آبدارخانه اداری قدیم', chargeDateRaw: '30/01/05', typeRaw: '3کیلوییCO2' },
  { row: 13, code: '13', location: 'آشپزخانه', chargeDateRaw: '21/03/04', typeRaw: '3کیلوییCO2' },
  { row: 14, code: '14', location: 'رستوران', chargeDateRaw: '30/01/05', typeRaw: '6کیلوییCO2' },
  { row: 15, code: '15', location: 'پست گاز کارخانه', chargeDateRaw: '21/10/04', typeRaw: '12کیلویی پودر' },
  { row: 16, code: '16', location: 'سایت گاز مایع', chargeDateRaw: 'اسقاط', typeRaw: '12کیلویی پودر' },
  { row: 17, code: '17', location: 'بازرسی', chargeDateRaw: '16/07/04', typeRaw: '6کیلوییCO2' },
  { row: 18, code: '18', location: 'سایت نیتروژن', chargeDateRaw: '21/10/04', typeRaw: '12کیلویی پودر' },
  { row: 19, code: '19', location: 'جنب اتاقهیدرولیک', chargeDateRaw: '12/02/05', typeRaw: '12کیلویی پودر' },
  { row: 20, code: '20', location: 'زیرکوره جنب اتاق درایو', chargeDateRaw: '30/01/05', typeRaw: '50کیلویی پودر' },
  { row: 21, code: '21', location: 'ورودی اتاق درایوقدیم', chargeDateRaw: '16/07/04', typeRaw: '3کیلوییCO2' },
  { row: 22, code: '22', location: 'وان مذاب قدیم', chargeDateRaw: '16/07/04', typeRaw: '12کیلویی پودر' },
  { row: 23, code: '23', location: 'ورودی اتاق کنترل', chargeDateRaw: '10/05/05', typeRaw: '6کیلوییCO2' },
  { row: 24, code: '24', location: 'انتهای خط گالوانیزه قدیم', chargeDateRaw: '22/07/04', typeRaw: '12کیلویی پودر' },
  { row: 25, code: '25', location: 'تعمیرات خودرو(بویلر)', chargeDateRaw: '30/01/05', typeRaw: '12کیلویی پودر' },
  { row: 26, code: '26', location: 'بالای کوره خط قدیم', chargeDateRaw: '16/07/04', typeRaw: '12کیلویی پودر' },
  { row: 27, code: '27', location: 'پست برق قدیم', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 28, code: '28', location: 'پست برق قدیم', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 29, code: '29', location: 'شیت کن', chargeDateRaw: '21/10/04', typeRaw: '50کیلویی پودر' },
  { row: 30, code: '30', location: 'ورودی سالن رنگی', chargeDateRaw: '21/10/04', typeRaw: '6کیلویی پودر' },
  { row: 31, code: '31', location: 'روبروی خازن1 رنگی', chargeDateRaw: '25/06/05', typeRaw: '12کیلویی پودر' },
  { row: 32, code: '32', location: 'روبروی اتاق رنگ', chargeDateRaw: '26/03/05', typeRaw: '6کیلویی پودر' },
  { row: 33, code: '33', location: 'روبروی اتاق رنگ', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 34, code: '34', location: 'سایت نیتروژن جدید', chargeDateRaw: '21/10/04', typeRaw: '50کیلویی پودر' },
  { row: 35, code: '35', location: 'ورودی اتاق درایو جدید', chargeDateRaw: '30/01/05', typeRaw: '6کیلویی پودر' },
  { row: 36, code: '36', location: 'ابتدای خط گالوانیزه جدید', chargeDateRaw: '10/05/05', typeRaw: '6کیلویی پودر' },
  { row: 37, code: '37', location: 'پشت وان مذاب جدید', chargeDateRaw: '10/05/05', typeRaw: '3 کیلویی CO2' },
  { row: 38, code: '38', location: 'روبروی لولر انتهای خط جدید', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 39, code: '39', location: 'جوشکاری جدید', chargeDateRaw: '22/07/04', typeRaw: '12کیلویی پودر' },
  { row: 40, code: '40', location: 'روبروی تانکهای شستشوی جدید', chargeDateRaw: '26/03/05', typeRaw: '6کیلویی پودر' },
  { row: 41, code: '41', location: 'خازن ابتدای خط جدید', chargeDateRaw: '16/07/04', typeRaw: '12کیلویی پودر' },
  { row: 42, code: '42', location: 'پست برق جدید', chargeDateRaw: '16/07/04', typeRaw: '6کیلوییCO2' },
  { row: 43, code: '43', location: 'روبروی اتاق رنگ', chargeDateRaw: '16/07/04', typeRaw: '50کیلویی پودر' },
  { row: 44, code: '44', location: 'روبروی اتاق رنگ', chargeDateRaw: '22/07/04', typeRaw: '50کیلویی پودر' },
  { row: 45, code: '45', location: 'روبروی اتاق رنگ', chargeDateRaw: '22/07/04', typeRaw: '50کیلویی پودر' },
  { row: 46, code: '46', location: 'روبروی اتاق رنگ', chargeDateRaw: '25/06/05', typeRaw: '50کیلویی پودر' },
  { row: 47, code: '47', location: 'پمپ گازوئیل', chargeDateRaw: '21/10/04', typeRaw: '50کیلویی پودر' },
  { row: 48, code: '48', location: 'پست گاز کارخانه517جدید', chargeDateRaw: '22/07/04', typeRaw: '12کیلویی پودر' },
  { row: 49, code: '49', location: 'روبروی اتاق رنگ', chargeDateRaw: '26/03/05', typeRaw: '30کیلوییCO2' },
  { row: 50, code: '50', location: 'ورودی اتاق درایو جدید', chargeDateRaw: '12/02/05', typeRaw: '6کیلوییCO2' },
  { row: 51, code: '51', location: 'انتهای خط رنگی', chargeDateRaw: '12/02/05', typeRaw: '6کیلویی پودر' },
  { row: 52, code: '52', location: 'بسته بندی', chargeDateRaw: '25/06/05', typeRaw: '12 لیتری اب و گاز' },
  { row: 53, code: '53', location: 'انتهای انبارمحصول جدید', chargeDateRaw: '25/06/05', typeRaw: '12 لیتری اب و گاز' },
  { row: 54, code: '54', location: 'اداری', chargeDateRaw: '25/06/05', typeRaw: '12 لیتری اب و گاز' },
  { row: 55, code: '55', location: 'اداری', chargeDateRaw: '25/06/05', typeRaw: '12 لیتری اب و گاز' },
  { row: 56, code: '56', location: 'خودرو پارس سفید', chargeDateRaw: '26/04/05', typeRaw: '1کیلویی پودر' },
  { row: 57, code: '57', location: 'مزدا کارپردازی', chargeDateRaw: '26/04/05', typeRaw: '1 کیلویی پودر' },
  { row: 58, code: '58', location: 'خودروپژوپارس مشکی', chargeDateRaw: '26/04/05', typeRaw: '1 کیلویی پودر' },
  { row: 59, code: '59', location: 'مزداکارپردازی جدید', chargeDateRaw: '26/04/05', typeRaw: '1 کیلویی پودر' },
  { row: 60, code: '60', location: 'آمبولانس', chargeDateRaw: '26/04/05', typeRaw: '2 کیلویی پودر' },
  { row: 61, code: '61', location: 'اداری طبقه همکف', chargeDateRaw: '26/03/05', typeRaw: '6کیلویی پودر' },
  { row: 62, code: '62', location: 'اداری طبقه همکف', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 63, code: '63', location: 'اداری طبقه اول', chargeDateRaw: '10/05/05', typeRaw: '6کیلویی پودر' },
  { row: 64, code: '64', location: 'اداری طبقه اول', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 65, code: '65', location: 'موتورخانه اداری', chargeDateRaw: '25/06/05', typeRaw: '12کیلویی پودر' },
  { row: 66, code: '66', location: 'موتورخانه اداری', chargeDateRaw: '12/02/05', typeRaw: '6کیلوییCO2' },
  { row: 67, code: '67', location: 'خودرو L90', chargeDateRaw: '27/08/04', typeRaw: '2کیلویی پودری' },
  { row: 68, code: '68', location: 'روبروی لولرانتهای خط جدید', chargeDateRaw: '10/05/05', typeRaw: '12 کیلویی پودر' },
  { row: 69, code: '69', location: 'آزمایشگاه جدید', chargeDateRaw: '16/07/04', typeRaw: '3 کیلویی CO2' },
  { row: 70, code: '70', location: 'واحد نقاشی', chargeDateRaw: '25/06/05', typeRaw: '3 کیلویی CO2' },
  { row: 71, code: '71', location: 'زیرزمین نوردسرد', chargeDateRaw: '26/04/05', typeRaw: '12کیلویی پودر' },
  { row: 72, code: '72', location: 'زیرزمین نوردسرد', chargeDateRaw: '27/08/04', typeRaw: '12کیلویی پودر' },
  { row: 73, code: '73', location: 'زیرزمین نوردسرد', chargeDateRaw: '26/04/05', typeRaw: '12کیلویی پودر' },
  { row: 74, code: '74', location: 'زیرزمین نوردسرد', chargeDateRaw: '12/02/05', typeRaw: '6کیلوییCO2' },
  { row: 75, code: '75', location: 'زیرزمین نوردسرد', chargeDateRaw: '12/02/05', typeRaw: '6کیلوییCO2' },
  { row: 76, code: '76', location: 'ورودی پست برق نوردسرد', chargeDateRaw: '27/08/05', typeRaw: '6کیلوییCO2' },
  { row: 77, code: '77', location: 'ورودی پست برق نوردسرد', chargeDateRaw: '10/05/05', typeRaw: '6کیلوییCO2' },
  { row: 78, code: '78', location: 'طبقه بالاپست برق نوردسرد', chargeDateRaw: '27/08/04', typeRaw: '6کیلوییCO2' },
  { row: 79, code: '79', location: 'درب دوم پست برق نوردسرد', chargeDateRaw: '10/05/05', typeRaw: '6کیلوییco2' },
  { row: 80, code: '80', location: 'پشت خط نوردسرد', chargeDateRaw: '26/04/05', typeRaw: '12کیلویی پودر' },
  { row: 81, code: '81', location: 'پشت خط نوردسرد', chargeDateRaw: '30/01/05', typeRaw: '6کیلوییCO2' },
  { row: 82, code: '82', location: 'پشت خط نوردسرد(پایه)', chargeDateRaw: '10/05/05', typeRaw: '6کیلوییCO2' },
  { row: 83, code: '83', location: 'پشت خط نوردسرد(پایه)', chargeDateRaw: '16/07/04', typeRaw: '12کیلویی پودر' },
  { row: 84, code: '84', location: 'پنل اپراتورنوردسرد', chargeDateRaw: '12/02/05', typeRaw: '12کیلویی پودر' },
  { row: 85, code: '85', location: 'پنل اپراتورنوردسرد', chargeDateRaw: '30/01/05', typeRaw: '12کیلویی پودر' },
  { row: 86, code: '86', location: 'ورودی اتاق کنترل نوردسرد', chargeDateRaw: '30/01/05', typeRaw: '12کیلویی پودر' },
  { row: 87, code: '87', location: 'ورودی اتاق کنترل نوردسرد', chargeDateRaw: '30/01/05', typeRaw: '6کیلوییCO2' },
  { row: 88, code: '88', location: 'اتاق هواسازنورسرد', chargeDateRaw: '10/05/05', typeRaw: '12کیلویی پودر' },
  { row: 89, code: '89', location: 'اتاق هواسازنوردسرد', chargeDateRaw: '27/08/04', typeRaw: '6کیلوییCO2' },
  { row: 90, code: '90', location: 'پست برق اسیدشویی', chargeDateRaw: '16/07/04', typeRaw: '6کیلوییCO2' },
  { row: 91, code: '91', location: 'ورودی اسیدشویی', chargeDateRaw: '26/04/05', typeRaw: '6کیلویی پودر' },
  { row: 92, code: '92', location: 'انتهای خط اسیدشویی', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 93, code: '93', location: 'انتهای خط اسیدشویی', chargeDateRaw: '26/04/05', typeRaw: '6کیلویی پودر' },
  { row: 94, code: '94', location: 'روبروی تانکهای شستشوی اسید', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییCO2' },
  { row: 95, code: '95', location: 'روبروی تانکهای شستشوی اسید', chargeDateRaw: '26/03/05', typeRaw: '6کیلویی پودر' },
  { row: 96, code: '96', location: 'ابتدای خط اسیدشویی', chargeDateRaw: '21/10/04', typeRaw: '6کیلویی پودر' },
  { row: 97, code: '97', location: 'ابتدای خط اسیدشویی', chargeDateRaw: '26/03/05', typeRaw: '6کیلوییco2' },
  { row: 98, code: '98', location: 'اتاق بویلراسیدشویی', chargeDateRaw: '26/03/05', typeRaw: '12کیلویی پودر' },
  { row: 99, code: '99', location: 'کناراتاق بویلراسیدشویی', chargeDateRaw: '16/07/04', typeRaw: '6کیلوییCO2' },
  { row: 100, code: '100', location: 'ورودی اسیدشویی درب شرقی', chargeDateRaw: '21/10/04', typeRaw: '6کیلویی پودری' },
  { row: 101, code: '101', location: 'آنکویلر2اسیدشویی', chargeDateRaw: '30/01/05', typeRaw: '12کیلویی پودر' },
  { row: 102, code: '102', location: 'خشک کن ورق اسیدشویی', chargeDateRaw: '16/07/04', typeRaw: '6کیلوییCO2' },
  { row: 103, code: '103', location: 'درب پشت اسیدشویی', chargeDateRaw: '26/04/05', typeRaw: '6کیلویی پودر' },
  { row: 104, code: '104', location: 'پست برق پاساژ', chargeDateRaw: '27/08/04', typeRaw: '6کیلوییCO2' },
  { row: 105, code: '105', location: 'تصفیه خانه جدید', chargeDateRaw: '12/02/05', typeRaw: '6کیلویی پودر' },
  { row: 106, code: '106', location: 'تصفیه خانه جدید', chargeDateRaw: '27/08/04', typeRaw: '6کیلوییCO2' },
  { row: 107, code: '107', location: 'تصفیه خانه جد ید', chargeDateRaw: '27/08/04', typeRaw: '6کیلویی co2' },
  { row: 108, code: '108', location: 'تصفیه خانه جدید', chargeDateRaw: '12/02/05', typeRaw: '6کیلویی پودر' },
  { row: 109, code: '109', location: 'تعمیرات خودرو', chargeDateRaw: '21/10/04', typeRaw: '6کیلویی پودر' },
  { row: 110, code: '110', location: 'انتهای خط گالوانیزه جدید', chargeDateRaw: '30/01/05', typeRaw: '6کیلویی پودر' },
  { row: 111, code: '111', location: 'پشت لولرگالوانیزه جدید', chargeDateRaw: '10/05/05', typeRaw: '6کیلویی co2' },
  { row: 112, code: '112', location: 'پشت لولرگالوانیزه جدید', chargeDateRaw: '30/01/05', typeRaw: '6کیلویی پودری' },
  { row: 113, code: '113', location: 'لیفتراک 15تن', chargeDateRaw: '30/01/05', typeRaw: '3کیلویی پودر' },
  { row: 114, code: '114', location: 'لیفتراک 7 تن', chargeDateRaw: '27/08/04', typeRaw: '2کیلویی پودر' },
  { row: 115, code: '115', location: 'لیفتراک 7 تن', chargeDateRaw: '26/04/05', typeRaw: '2کیلویی پودر' },
  { row: 116, code: '116', location: 'لیفتراک 2 تن', chargeDateRaw: '27/08/04', typeRaw: '2کیلویی پودر' },
  { row: 117, code: '117', location: 'پارس سفید جدید', chargeDateRaw: '26/04/05', typeRaw: '1کیلویی پودر' },
  { row: 118, code: '118', location: 'واحدغلطک CNC', chargeDateRaw: '22/07/1404', typeRaw: '6کیلویی پودر' },
  { row: 119, code: '119', location: 'آزمایشگاه قدیم', chargeDateRaw: '26/04/05', typeRaw: '6کیلوییCO2' },
  { row: 120, code: '120', location: 'واحدغلطک cnc', chargeDateRaw: '26/04/05', typeRaw: '6کیلویی co2' },
  { row: 121, code: '121', location: 'آشپزخانه جدید', chargeDateRaw: '03/12/1405', typeRaw: '6کیلویی co2' },
  { row: 122, code: '122', location: 'آشپزخانه جدید', chargeDateRaw: '03/12/1405', typeRaw: '12کیلویی پودر' },
  { row: 123, code: '123', location: 'تعمیرات خودرو', chargeDateRaw: '30/01/05', typeRaw: '12کیلویی پودری' },
];

function determineCategory(typeStr: string): CylinderCategory {
  const s = typeStr.toLowerCase();
  if (s.includes('co2')) return 'co2';
  if (s.includes('اب') || s.includes('آب') || s.includes('گاز و اب')) return 'water_gas';
  if (s.includes('پودر') || s.includes('پودری')) return 'powder';
  if (s.includes('فوم')) return 'foam';
  return 'powder';
}

function extractCapacity(typeStr: string): string {
  const match = typeStr.match(/(\d+)\s*(کیلویی|کیلو|لیتری|لیتر)/i);
  if (match) {
    const num = match[1];
    const unit = match[2].includes('لیتر') ? 'لیتر' : 'کیلوگرم';
    return `${num} ${unit}`;
  }
  return typeStr;
}

function determineZone(location: string): string {
  const loc = location.toLowerCase();
  if (loc.includes('گالوانیزه')) return 'خط گالوانیزه';
  if (loc.includes('نوردسرد') || loc.includes('نورد سرد') || loc.includes('نورسرد')) return 'خط نورد سرد';
  if (loc.includes('اسیدشویی') || loc.includes('اسید')) return 'خط اسیدشویی';
  if (loc.includes('پست برق') || loc.includes('خازن')) return 'پست‌ها و تاسیسات برق';
  if (loc.includes('رنگ') || loc.includes('نقاشی')) return 'سالن و خط رنگ';
  if (loc.includes('تصفیه خانه') || loc.includes('پمپ') || loc.includes('موتورخانه') || loc.includes('بویلر')) return 'تاسیسات و موتورخانه';
  if (loc.includes('اداری') || loc.includes('رستوران') || loc.includes('آشپزخانه') || loc.includes('آبدارخانه') || loc.includes('نگهبانی') || loc.includes('فروش') || loc.includes('رختکن') || loc.includes('دفتر فنی')) return 'ساختمان اداری و رفاهی';
  if (loc.includes('خودرو') || loc.includes('مزدا') || loc.includes('پارس') || loc.includes('پژو') || loc.includes('آمبولانس') || loc.includes('l90') || loc.includes('لیفتراک')) return 'ترابری، خودروها و لیفتراک‌ها';
  if (loc.includes('انبار') || loc.includes('بسته بندی')) return 'انبارها و بسته‌بندی';
  if (loc.includes('نیتروژن') || loc.includes('پست گاز') || loc.includes('گاز مایع')) return 'سایت گاز و نیتروژن';
  if (loc.includes('آزمایشگاه') || loc.includes('کنترل') || loc.includes('درایو') || loc.includes('بازرسی')) return 'اتاق‌های کنترل، درایو و آزمایشگاه';
  if (loc.includes('ماشین سازی') || loc.includes('جوشکاری') || loc.includes('cnc') || loc.includes('غلطک') || loc.includes('شیت کن')) return 'کارگاه‌ها و ماشین‌سازی';
  return 'سایر بخش‌ها';
}

export function generateInitialExtinguishers(): FireExtinguisher[] {
  return rawList.map((item) => {
    const { standardDate, isScrapped } = normalizeRawDate(item.chargeDateRaw);
    const nextRechargeDate = calculateNextRechargeDate(standardDate);
    const category = determineCategory(item.typeRaw);
    const capacity = extractCapacity(item.typeRaw);
    const zone = determineZone(item.location);

    // Set default health status based on initial inspection state
    let healthStatus: HealthStatus = 'healthy';
    let healthDescription = 'سالم، تست شده و آماده بکار';
    if (isScrapped) {
      healthStatus = 'scrapped';
      healthDescription = 'اسقاط شده و از رده خارج (فرسوده/آسیب دیده)';
    }

    return {
      id: `ext-${item.row.toString().padStart(3, '0')}`,
      row: item.row,
      code: item.code,
      location: item.location,
      zone,
      typeRaw: item.typeRaw,
      category,
      capacity,
      chargeDateRaw: item.chargeDateRaw,
      lastChargeDate: standardDate,
      nextRechargeDate,
      healthStatus,
      healthDescription,
      isScrapped,
      weightKg: category === 'co2' ? (parseInt(capacity, 10) * 2.8) : (parseInt(capacity, 10) * 1.5),
      manufacturer: 'شرکت خدمات ایمنی و آتش‌نشانی پرشیا',
      serialNumber: `FE-${1400 + (item.row % 5)}-${item.code.padStart(4, '0')}`,
      inspections: [
        {
          id: `insp-init-${item.row}`,
          date: standardDate === 'اسقاط' ? '1404/01/01' : standardDate,
          inspectorName: 'مهندس حسینی (واحد HSE)',
          pressureGauge: category === 'co2' ? 'no_gauge' : 'green_ok',
          pinAndSeal: isScrapped ? 'broken' : 'ok',
          hoseAndNozzle: isScrapped ? 'cracked' : 'ok',
          bodyCondition: isScrapped ? 'rusted' : 'ok',
          locationAccurate: true,
          actionTaken: isScrapped ? 'ثبت درخواست جایگزینی' : 'شارژ و صدور تگ بازرسی',
          notes: isScrapped ? 'کپسول به دلیل فرسودگی از مدار خارج شد' : 'تست فشار و بازرسی اولیه با موفقیت انجام شد',
        }
      ],
      notes: isScrapped ? 'کپسول اسقاطی - در انبار ضایعات' : 'نصب شده در محل استاندارد با دسترسی سریع',
      updatedAt: new Date().toISOString(),
    };
  });
}
