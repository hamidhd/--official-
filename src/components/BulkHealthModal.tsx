
import React, { useState } from 'react';
import { HealthStatus } from '@/types/extinguisher';
import { toPersianDigits } from '@/lib/persianDate';
import { ClipboardCheck, X, Shield, Wrench, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  onConfirmBulkHealth: (newStatus: HealthStatus, description: string) => void;
}

export const BulkHealthModal: React.FC<Props> = ({
  isOpen,
  onClose,
  selectedCount,
  onConfirmBulkHealth,
}) => {
  const [status, setStatus] = useState<HealthStatus>('healthy');
  const [description, setDescription] = useState('سالم و بازرسی شده در پایش دوره‌ای');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmBulkHealth(status, description);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <ClipboardCheck size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                تغییر دسته‌جمعی وضعیت سلامت فنی
              </h2>
              <p className="text-xs text-slate-400">
                به‌روزرسانی وضعیت {toPersianDigits(selectedCount)} کپسول انتخاب شده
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
          <div>
            <label className="block text-xs text-slate-300 mb-1.5 font-semibold">
              انتخاب وضعیت جدید:
            </label>
            <select
              value={status}
              onChange={(e) => {
                const s = e.target.value as HealthStatus;
                setStatus(s);
                if (s === 'healthy') setDescription('سالم و بازرسی شده در پایش دوره‌ای');
                else if (s === 'needs_recharge') setDescription('تخلیه شده یا نیازمند شارژ');
                else if (s === 'pressure_low') setDescription('افت فشار گیج مانومتر');
                else if (s === 'needs_service') setDescription('نیازمند سرویس پلمپ و شیلنگ');
                else if (s === 'damaged') setDescription('آسیب دیدگی فیزیکی یا زنگ زدگی');
                else if (s === 'scrapped') setDescription('اسقاط شده و غیرقابل استفاده');
              }}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="healthy">سالم و آماده بکار</option>
              <option value="needs_recharge">نیازمند شارژ</option>
              <option value="pressure_low">افت فشار مانومتر</option>
              <option value="needs_service">نیازمند سرویس و بازدید فنی</option>
              <option value="damaged">آسیب فیزیکی / فرسوده</option>
              <option value="scrapped">اسقاط / غیرقابل استفاده</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5 font-medium">
              شرح وضعیت و یادداشت بازرسی:
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none resize-none"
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
              className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-lg shadow-emerald-950/40 flex items-center gap-1.5"
            >
              <ClipboardCheck size={14} />
              <span>اعمال وضعیت روی تمام موارد</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
