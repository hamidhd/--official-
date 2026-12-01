
import React, { useState } from 'react';
import { getCurrentPersianDate, calculateNextRechargeDate, toPersianDigits } from '@/lib/persianDate';
import { RefreshCw, X, ShieldCheck, Building2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  onConfirmBulkRecharge: (chargeDate: string, nextRechargeDate: string, vendor: string, notes: string) => void;
}

export const BulkRechargeModal: React.FC<Props> = ({
  isOpen,
  onClose,
  selectedCount,
  onConfirmBulkRecharge,
}) => {
  const [chargeDate, setChargeDate] = useState(getCurrentPersianDate());
  const [vendor, setVendor] = useState('شرکت خدمات ایمنی و آتش‌نشانی پرشیا');
  const [notes, setNotes] = useState('شارژ دسته‌جمعی سالانه و تمدید تگ بازرسی');

  if (!isOpen) return null;

  const computedNextDate = calculateNextRechargeDate(chargeDate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmBulkRecharge(chargeDate, computedNextDate, vendor, notes);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <RefreshCw size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                شارژ دسته‌جمعی کپسول‌های انتخاب شده
              </h2>
              <p className="text-xs text-amber-400 font-semibold">
                تعداد {toPersianDigits(selectedCount)} کپسول آماده به‌روزرسانی تاریخ شارژ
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
          {/* New Charge Date */}
          <div>
            <label className="block text-xs text-slate-300 mb-1.5 font-semibold">
              تاریخ شارژ جدید برای کلیه موارد انتخاب شده:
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
                  تاریخ شارژ مجدد جدید:
                </span>
                <span className="text-[11px] text-slate-400">
                  تمدید ۱۲ ماهه اعتبار ایمنی
                </span>
              </div>
            </div>
            <span className="font-mono font-bold text-lg text-white bg-slate-900 px-3 py-1 rounded-lg border border-amber-600/50">
              {toPersianDigits(computedNextDate)}
            </span>
          </div>

          {/* Vendor */}
          <div>
            <label className="block text-xs text-slate-300 mb-1.5 font-medium flex items-center gap-1.5">
              <Building2 size={14} className="text-sky-400" />
              شرکت مجری شارژ:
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
              توضیحات و سوابق ثبت:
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
              className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-lg shadow-amber-950/40 flex items-center gap-1.5"
            >
              <RefreshCw size={14} />
              <span>اعمال شارژ روی تمام موارد</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
