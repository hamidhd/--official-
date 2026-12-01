export type CylinderCategory = 'powder' | 'co2' | 'water_gas' | 'foam' | 'other';

export type HealthStatus = 
  | 'healthy'          // سالم و آماده بکار
  | 'needs_recharge'   // نیازمند شارژ مجدد
  | 'needs_service'    // نیازمند سرویس / بازدید فنی
  | 'scrapped'         // اسقاط و از رده خارج
  | 'pressure_low'     // افت فشار مانومتر
  | 'damaged';         // آسیب‌دیدگی فیزیکی / فرسودگی

export type ExpirationState = 
  | 'expired'          // منقضی شده
  | 'expiring_soon'    // در آستانه انقضا (کمتر از ۳۰ روز)
  | 'expiring_medium'  // موعد نزدیک (۳۰ تا ۶۰ روز)
  | 'valid'            // معتبر و دارای زمان
  | 'scrapped';        // اسقاط

export interface InspectionRecord {
  id: string;
  date: string;              // تاریخ بازرسی شمسی e.g. 1405/06/15
  inspectorName: string;     // نام بازرس / کارشناس HSE
  pressureGauge: 'green_ok' | 'red_low' | 'red_high' | 'no_gauge'; // وضعیت عقربه مانومتر
  pinAndSeal: 'ok' | 'broken' | 'missing'; // وضعیت پلمپ و ضامن
  hoseAndNozzle: 'ok' | 'cracked' | 'blocked'; // شیلنگ و شیپورک
  bodyCondition: 'ok' | 'rusted' | 'dented'; // بدنه و خوردگی
  weightKg?: number;         // وزن سنجیده شده
  locationAccurate: boolean; // آیا در محل صحیح نصب است؟
  actionTaken?: string;      // اقدام انجام شده
  notes?: string;            // توضیحات و مشاهدات
}

export interface FireExtinguisher {
  id: string;
  row: number;                 // ردیف
  code: string;                // کد کپسول e.g. "01", "123"
  location: string;            // جایگاه / محل قرارگیری
  zone: string;                // بخش / زون کارخانه
  typeRaw: string;             // متن خام نوع کپسول e.g. "6کیلویی پودر"
  category: CylinderCategory;  // دسته بندی اصلی
  capacity: string;            // ظرفیت e.g. "6 کیلوگرم"
  chargeDateRaw: string;       // تاریخ شارژ اولیه e.g. "10/05/05" یا "اسقاط"
  lastChargeDate: string;      // تاریخ آخرین شارژ شمسی استاندارد e.g. "1405/05/10"
  nextRechargeDate: string;    // تاریخ شارژ مجدد e.g. "1406/05/10"
  healthStatus: HealthStatus;  // وضعیت سلامت
  healthDescription?: string;  // شرح وضعیت سلامت
  isScrapped: boolean;         // آیا اسقاط است
  weightKg?: number;           // وزن استاندارد
  manufacturer?: string;       // شرکت سازنده / شارژکننده
  serialNumber?: string;       // شماره سریال بدنه
  inspections: InspectionRecord[]; // تاریخچه بازرسی‌ها
  notes?: string;              // یادداشت
  updatedAt: string;           // آخرین تغییر
}

export interface ZoneFilterOption {
  id: string;
  name: string;
  count?: number;
}
