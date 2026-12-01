
import React, { useState } from 'react';
import { FireExtinguisher, HealthStatus, InspectionRecord } from '@/types/extinguisher';
import { getCurrentPersianDate, toPersianDigits, toEnglishDigits } from '@/lib/persianDate';
import { ClipboardCheck, X, AlertTriangle, CheckCircle2, Gauge, Shield, Wrench, FileText } from 'lucide-react';

interface Props {
  extinguisher: FireExtinguisher | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveInspection: (extinguisherId: string, inspection: InspectionRecord, newHealthStatus: HealthStatus, newHealthDesc: string) => void;
}

export const InspectionModal: React.FC<Props> = ({
  extinguisher,
  isOpen,
  onClose,
  onSaveInspection,
}) => {
  const [inspectorName, setInspectorName] = useState('کارشناس واحد HSE');
  const [inspectionDate, setInspectionDate] = useState(getCurrentPersianDate());
  const [pressureGauge, setPressureGauge] = useState<'green_ok' | 'red_low' | 'red_high' | 'no_gauge'>('green_ok');
  const [pinAndSeal, setPinAndSeal] = useState<'ok' | 'broken' | 'missing'>('ok');
  const [hoseAndNozzle, setHoseAndNozzle] = useState<'ok' | 'cracked' | 'blocked'>('ok');
  const [bodyCondition, setBodyCondition] = useState<'ok' | 'rusted' | 'dented'>('ok');
  const [locationAccurate, setLocationAccurate] = useState(true);
  const [actionTaken, setActionTaken] = useState('بازرسی دوره‌ای و الصاق برچسب سلامت');
  const [notes, setNotes] = useState('');

  if (!isOpen || !extinguisher) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Determine new health status based on inspection findings
    let derivedStatus: HealthStatus = 'healthy';
    let derivedDesc = 'سالم، دارای فشار مناسب و آماده بکار';

    if (bodyCondition === 'dented' || hoseAndNozzle === 'blocked') {
      derivedStatus = 'damaged';
      derivedDesc = 'دارای نقص فنی و آسیب فیزیکی؛ نیازمند تعمیر یا تعویض قطعات';
    } else if (pressureGauge === 'red_low') {
      derivedStatus = 'pressure_low';
      derivedDesc = 'افت فشار مانومتر؛ نیازمند شارژ و تنظیم فشار';
    } else if (pinAndSeal === 'missing' || pinAndSeal === 'broken') {
      derivedStatus = 'needs_service';
      derivedDesc = 'پلمپ مخدوش یا فاقد ضامن ایمنی؛ نیازمند پلمپ مجدد و تست';
    } else if (bodyCondition === 'rusted' || hoseAndNozzle === 'cracked') {
      derivedStatus = 'needs_service';
      derivedDesc = 'دارای زنگ‌زدگی یا ترک شیلنگ؛ نیازمند سرویس دوره‌ای';
    }

    const newRecord: InspectionRecord = {
      id: `insp-${Date.now()}`,
      date: inspectionDate,
      inspectorName,
      pressureGauge,
      pinAndSeal,
      hoseAndNozzle,
      bodyCondition,
      locationAccurate,
      actionTaken,
      notes: notes || undefined,
    };

    onSaveInspection(extinguisher.id, newRecord, derivedStatus, derivedDesc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <ClipboardCheck size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                ثبت چک‌لیست بازرسی سلامت کپسول اطفاء حریق
              </h2>
              <p className="text-xs text-slate-400">
                کد <span className="font-bold text-amber-300 font-mono">{toPersianDigits(extinguisher.code)}</span> | جایگاه:{' '}
                <span className="text-white">{extinguisher.location}</span> ({extinguisher.typeRaw})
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
        <form onSubmit={handleSubmit} className="p-6 space-y-6 flex-1">
          {/* Top Meta Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                نام کارشناس / بازرس HSE:
              </label>
              <input
                type="text"
                required
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                تاریخ بازرسی شمسی:
              </label>
              <input
                type="text"
                required
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
                placeholder="مثال: 1405/06/15"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Checklist Items */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-amber-400 flex items-center gap-1.5 pb-1 border-b border-slate-800">
              <Shield size={16} />
              موارد ارزیابی سلامت فیزیکی و عملکردی
            </h3>

            {/* 1. Pressure Gauge */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Gauge size={14} className="text-sky-400" />
                ۱. وضعیت عقربه مانومتر (گیج فشار):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { value: 'green_ok', label: 'سبز (فشار نرمال)', color: 'border-emerald-700 bg-emerald-950/40 text-emerald-300' },
                  { value: 'red_low', label: 'قرمز (افت فشار)', color: 'border-rose-700 bg-rose-950/40 text-rose-300' },
                  { value: 'red_high', label: 'قرمز (فشار بالا)', color: 'border-orange-700 bg-orange-950/40 text-orange-300' },
                  { value: 'no_gauge', label: 'فاقد گیج (CO2)', color: 'border-slate-700 bg-slate-800/40 text-slate-300' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${
                      pressureGauge === opt.value
                        ? `${opt.color} ring-1 ring-amber-400 font-bold`
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="pressureGauge"
                      value={opt.value}
                      checked={pressureGauge === opt.value}
                      onChange={() => setPressureGauge(opt.value as any)}
                      className="hidden"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 2. Pin and Seal */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-amber-400" />
                ۲. وضعیت ضامن و پلمپ سربی:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'ok', label: 'پلمپ و ضامن سالم' },
                  { value: 'broken', label: 'پلمپ مخدوش / شکسته' },
                  { value: 'missing', label: 'فاقد ضامن ایمنی' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center justify-center p-2.5 rounded-lg border text-xs cursor-pointer text-center transition-all ${
                      pinAndSeal === opt.value
                        ? 'border-amber-500 bg-amber-500/20 text-amber-200 font-bold'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="pinAndSeal"
                      value={opt.value}
                      checked={pinAndSeal === opt.value}
                      onChange={() => setPinAndSeal(opt.value as any)}
                      className="hidden"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 3. Hose and Nozzle */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Wrench size={14} className="text-indigo-400" />
                ۳. وضعیت شیلنگ، شیپورک و اتصالات:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'ok', label: 'سالم و منعطف' },
                  { value: 'cracked', label: 'ترک‌خورده و فرسوده' },
                  { value: 'blocked', label: 'مسدود یا شکسته' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center justify-center p-2.5 rounded-lg border text-xs cursor-pointer text-center transition-all ${
                      hoseAndNozzle === opt.value
                        ? 'border-amber-500 bg-amber-500/20 text-amber-200 font-bold'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hoseAndNozzle"
                      value={opt.value}
                      checked={hoseAndNozzle === opt.value}
                      onChange={() => setHoseAndNozzle(opt.value as any)}
                      className="hidden"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 4. Body condition */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <AlertTriangle size={14} className="text-rose-400" />
                ۴. وضعیت بدنه و رنگ کپسول:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'ok', label: 'سالم و بدون خوردگی' },
                  { value: 'rusted', label: 'دارای آثار زنگ‌زدگی' },
                  { value: 'dented', label: 'فرورفتگی یا دفرمگی' },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-center justify-center p-2.5 rounded-lg border text-xs cursor-pointer text-center transition-all ${
                      bodyCondition === opt.value
                        ? 'border-amber-500 bg-amber-500/20 text-amber-200 font-bold'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="bodyCondition"
                      value={opt.value}
                      checked={bodyCondition === opt.value}
                      onChange={() => setBodyCondition(opt.value as any)}
                      className="hidden"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 5. Location Check */}
            <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800">
              <span className="text-xs font-medium text-slate-300">
                آیا کپسول در جایگاه مصوب نصب و دسترسی به آن کاملاً آزاد و بدون مانع است؟
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={locationAccurate}
                  onChange={(e) => setLocationAccurate(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>
          </div>

          {/* Action Taken & Observations */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                اقدام انجام شده / نتیجه بازرسی:
              </label>
              <input
                type="text"
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                یادداشت تکمیلی / هشدارها:
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="توضیحات اختیاری در صورت مشاهده هرگونه مغایرت ایمنی..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              id="save-inspection-btn"
              className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-colors shadow-lg shadow-emerald-950/40 flex items-center gap-1.5"
            >
              <ClipboardCheck size={16} />
              <span>ثبت بازرسی و ذخیره وضعیت سلامت</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
