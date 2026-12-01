
import React, { useState } from 'react';
import { FireExtinguisher, HealthStatus, CylinderCategory } from '@/types/extinguisher';
import { getCurrentPersianDate, calculateNextRechargeDate, normalizeRawDate } from '@/lib/persianDate';
import { PlusCircle, Edit3, X, MapPin, Flame, Calendar, Shield, Save } from 'lucide-react';

interface Props {
  extinguisher: FireExtinguisher | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<FireExtinguisher>, isNew: boolean) => void;
  existingCount: number;
}

const COMMON_ZONES = [
  'خط گالوانیزه',
  'خط نورد سرد',
  'خط اسیدشویی',
  'پست‌ها و تاسیسات برق',
  'سالن و خط رنگ',
  'تاسیسات و موتورخانه',
  'ساختمان اداری و رفاهی',
  'ترابری، خودروها و لیفتراک‌ها',
  'انبارها و بسته‌بندی',
  'سایت گاز و نیتروژن',
  'اتاق‌های کنترل، درایو و آزمایشگاه',
  'کارگاه‌ها و ماشین‌سازی',
  'سایر بخش‌ها',
];

interface FormProps {
  extinguisher: FireExtinguisher | null;
  onClose: () => void;
  onSave: (data: Partial<FireExtinguisher>, isNew: boolean) => void;
  existingCount: number;
}

const AddEditForm: React.FC<FormProps> = ({
  extinguisher,
  onClose,
  onSave,
  existingCount,
}) => {
  const isNew = !extinguisher;

  const [code, setCode] = useState(
    extinguisher ? extinguisher.code : (existingCount + 1).toString().padStart(2, '0')
  );
  const [location, setLocation] = useState(extinguisher ? extinguisher.location : '');
  const [zone, setZone] = useState(extinguisher ? extinguisher.zone : 'خط گالوانیزه');
  const [category, setCategory] = useState<CylinderCategory>(
    extinguisher ? extinguisher.category : 'powder'
  );
  const [capacity, setCapacity] = useState(extinguisher ? extinguisher.capacity : '6 کیلوگرم');
  const [chargeDate, setChargeDate] = useState(
    extinguisher ? extinguisher.lastChargeDate : getCurrentPersianDate()
  );
  const [healthStatus, setHealthStatus] = useState<HealthStatus>(
    extinguisher ? extinguisher.healthStatus : 'healthy'
  );
  const [isScrapped, setIsScrapped] = useState(extinguisher ? extinguisher.isScrapped : false);
  const [notes, setNotes] = useState(extinguisher?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const { standardDate } = normalizeRawDate(chargeDate);
    const nextRechargeDate = isScrapped ? 'اسقاط / غیرفعال' : calculateNextRechargeDate(standardDate);
    const typeRaw = `${capacity} ${category === 'co2' ? 'CO2' : category === 'powder' ? 'پودر' : 'آب و گاز'}`;

    const data: Partial<FireExtinguisher> = {
      code,
      location,
      zone,
      category,
      capacity,
      typeRaw,
      lastChargeDate: isScrapped ? 'اسقاط' : standardDate,
      nextRechargeDate,
      healthStatus: isScrapped ? 'scrapped' : healthStatus,
      isScrapped,
      notes,
    };

    onSave(data, isNew);
    onClose();
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
            {isNew ? <PlusCircle size={22} /> : <Edit3 size={22} />}
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {isNew ? 'افزودن کپسول جدید به سامانه' : 'ویرایش اطلاعات کپسول اطفاء حریق'}
            </h2>
            <p className="text-xs text-slate-400">
              ثبت موقعیت مکانی دقیق، تاریخ شارژ و وضعیت سلامت در بانک اطلاعاتی
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
        >
          <X size={20} />
        </button>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Code */}
          <div>
            <label className="block text-xs text-slate-300 mb-1 font-semibold">
              کد شناسایی کپسول:
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="مثال: 01 یا 124"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
            />
          </div>

          {/* Zone */}
          <div>
            <label className="block text-xs text-slate-300 mb-1 font-semibold">
              بخش / زون کارخانه:
            </label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              {COMMON_ZONES.map((z) => (
                <option key={z} value={z}>{z}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Location / Placement */}
        <div>
          <label className="block text-xs text-slate-300 mb-1 font-semibold flex items-center gap-1">
            <MapPin size={14} className="text-amber-400" />
            جایگاه / محل دقیق قرارگیری کپسول:
          </label>
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="مثال: تصفیه خانه آب آشامیدنی، ورودی اتاق درایو، جنب تانک اسید"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Category */}
          <div>
            <label className="block text-xs text-slate-300 mb-1 font-semibold flex items-center gap-1">
              <Flame size={14} className="text-rose-400" />
              نوع ماده اطفائی:
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CylinderCategory)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="powder">پودر و گاز (ABC)</option>
              <option value="co2">گاز دی‌اکسید کربن (CO2)</option>
              <option value="water_gas">آب و گاز</option>
              <option value="foam">فوم (کف)</option>
            </select>
          </div>

          {/* Capacity */}
          <div>
            <label className="block text-xs text-slate-300 mb-1 font-semibold">
              ظرفیت کپسول:
            </label>
            <select
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="1 کیلوگرم">۱ کیلوگرم (خودرویی)</option>
              <option value="2 کیلوگرم">۲ کیلوگرم</option>
              <option value="3 کیلوگرم">۳ کیلوگرم</option>
              <option value="6 کیلوگرم">۶ کیلوگرم (استاندارد)</option>
              <option value="12 کیلوگرم">۱۲ کیلوگرم (کارگاهی)</option>
              <option value="30 کیلوگرم">۳۰ کیلوگرم (چرخدار)</option>
              <option value="50 کیلوگرم">۵۰ کیلوگرم (صنعتی چرخدار)</option>
              <option value="12 لیتر">۱۲ لیتر (آب و گاز)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Charge Date */}
          <div>
            <label className="block text-xs text-slate-300 mb-1 font-semibold flex items-center gap-1">
              <Calendar size={14} className="text-amber-400" />
              تاریخ شارژ شمسی:
            </label>
            <input
              type="text"
              required
              disabled={isScrapped}
              value={chargeDate}
              onChange={(e) => setChargeDate(e.target.value)}
              placeholder="مثال: 1405/05/10 یا 10/05/05"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none disabled:opacity-40"
            />
          </div>

          {/* Health Status */}
          <div>
            <label className="block text-xs text-slate-300 mb-1 font-semibold flex items-center gap-1">
              <Shield size={14} className="text-emerald-400" />
              وضعیت سلامت فنی:
            </label>
            <select
              disabled={isScrapped}
              value={healthStatus}
              onChange={(e) => setHealthStatus(e.target.value as HealthStatus)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none cursor-pointer disabled:opacity-40"
            >
              <option value="healthy">سالم و آماده بکار</option>
              <option value="needs_recharge">نیازمند شارژ</option>
              <option value="pressure_low">افت فشار مانومتر</option>
              <option value="needs_service">نیازمند سرویس فنی</option>
              <option value="damaged">آسیب‌دیدگی فیزیکی</option>
            </select>
          </div>
        </div>

        {/* Is Scrapped Toggle */}
        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-300 block">
              علامت‌گذاری به عنوان اسقاط / غیرقابل استفاده
            </span>
            <span className="text-[11px] text-slate-500">
              در صورت فرسودگی کامل بدنه یا رد در آزمون هیدرواستاتیک
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={isScrapped}
              onChange={(e) => setIsScrapped(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
          </label>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs text-slate-400 mb-1 font-medium">
            توضیحات و یادداشت محل:
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: نصب روی ستون غربی، دارای کاور محافظ، نیازمند آچار پایه"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        {/* Actions */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700"
          >
            انصراف
          </button>
          <button
            type="submit"
            id="save-extinguisher-btn"
            className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg shadow-amber-950/40 flex items-center gap-1.5"
          >
            <Save size={15} />
            <span>{isNew ? 'افزودن کپسول' : 'ذخیره تغییرات'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const AddEditModal: React.FC<Props> = ({
  extinguisher,
  isOpen,
  onClose,
  onSave,
  existingCount,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <AddEditForm
        key={extinguisher?.id || 'new'}
        extinguisher={extinguisher}
        onClose={onClose}
        onSave={onSave}
        existingCount={existingCount}
      />
    </div>
  );
};
