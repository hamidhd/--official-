
import React, { useState } from 'react';
import { FireExtinguisher } from '@/types/extinguisher';
import { getCurrentPersianDate, calculateNextRechargeDate, toPersianDigits } from '@/lib/persianDate';
import { RefreshCw, X, Calendar, ShieldCheck, ArrowLeft, Building2 } from 'lucide-react';

interface Props {
  extinguisher: FireExtinguisher | null;
  isOpen: boolean;
  onClose: () => void;
  onSaveRecharge: (extinguisherId: string, newChargeDate: string, nextRechargeDate: string, vendor: string, notes: string) => void;
}

export const RechargeModal: React.FC<Props> = ({
  extinguisher,
  isOpen,
  onClose,
  onSaveRecharge,
}) => {
  const [chargeDate, setChargeDate] = useState(getCurrentPersianDate());
  const [vendor, setVendor] = useState('شرکت خدمات ایمنی و آتش‌نشانی پرشیا');
  const [notes, setNotes] = useState('شارژ استاندارد، تست هیدرواستاتیک و پلمپ معتبر');

  if (!isOpen || !extinguisher) return null;

  const computedNextDate = calculateNextRechargeDate(chargeDate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveRecharge(extinguisher.id, chargeDate, computedNextDate, vendor, notes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <RefreshCw size={22} className="animate-spin-slow" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                ثبت شارژ مجدد کپسول اطفاء حریق
              </h2>
              <p className="text-xs text-slate-400">
                کد <span className="font-bold text-amber-300 font-mono">{toPersianDigits(extinguisher.code)}</span> | {extinguisher.location}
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
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Extinguisher Details Summary */}
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400">نوع و ظرفیت:</span>
              <p className="font-bold text-slate-200 mt-0.5">{extinguisher.typeRaw}</p>
            </div>
            <div>
              <span className="text-slate-400">تاریخ شارژ قبلی:</span>
              <p className="font-mono text-slate-300 mt-0.5">{toPersianDigits(extinguisher.lastChargeDate)}</p>
            </div>
          </div>

          {/* New Charge Date */}
          <div>
            <label className="block text-xs text-slate-300 mb-1.5 font-semibold flex items-center gap-1.5">
              <Calendar size={14} className="text-amber-400" />
              تاریخ شارژ جدید (شمسی):
            </label>
            <input
              type="text"
              required
              value={chargeDate}
              onChange={(e) => setChargeDate(e.target.value)}
              placeholder="مثال: 1405/07/01"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:border-amber-500 focus:outline-none"
            />
          </div>

          {/* Computed Next Recharge Date Box */}
          <div className="bg-gradient-to-r from-amber-950/40 to-slate-950 p-4 rounded-xl border border-amber-800/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <div>
                <span className="text-xs text-amber-300 font-bold block">
                  تاریخ شارژ مجدد محاسبه شده (۱ سال بعد):
                </span>
                <span className="text-[11px] text-slate-400">
                  طبق استاندارد ملی ایمنی و آتش‌نشانی
                </span>
              </div>
            </div>
            <span className="font-mono font-bold text-lg text-white bg-slate-900 px-3 py-1 rounded-lg border border-amber-600/50">
              {toPersianDigits(computedNextDate)}
            </span>
          </div>

          {/* Vendor / Supplier */}
          <div>
            <label className="block text-xs text-slate-300 mb-1.5 font-medium flex items-center gap-1.5">
              <Building2 size={14} className="text-sky-400" />
              شرکت مجری شارژ و آزمون هیدرواستاتیک:
            </label>
            <input
              type="text"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs text-slate-400 mb-1.5 font-medium">
              توضیحات و شماره سریال تگ جدید:
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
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
              id="confirm-recharge-btn"
              className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg shadow-amber-950/40 flex items-center gap-1.5"
            >
              <RefreshCw size={14} />
              <span>ثبت شارژ و به‌روزرسانی تاریخ انقضا</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
