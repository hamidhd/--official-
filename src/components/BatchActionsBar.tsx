
import React from 'react';
import { toPersianDigits } from '@/lib/persianDate';
import { RefreshCw, ClipboardCheck, Trash2, QrCode, X, CheckSquare } from 'lucide-react';

interface Props {
  selectedCount: number;
  onClearSelection: () => void;
  onOpenBulkRecharge: () => void;
  onOpenBulkHealth: () => void;
  onBulkDelete: () => void;
}

export const BatchActionsBar: React.FC<Props> = ({
  selectedCount,
  onClearSelection,
  onOpenBulkRecharge,
  onOpenBulkHealth,
  onBulkDelete,
}) => {
  if (selectedCount === 0) return null;

  return (
    <div
      id="batch-actions-bar"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 border border-amber-500/50 backdrop-blur-md px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-4 text-white animate-in slide-in-from-bottom-5 duration-200 ring-4 ring-black/40"
    >
      <div className="flex items-center gap-2 pr-2 border-l border-slate-700">
        <CheckSquare className="w-5 h-5 text-amber-400" />
        <span className="text-xs font-bold whitespace-nowrap">
          {toPersianDigits(selectedCount)} کپسول انتخاب شده
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onOpenBulkRecharge}
          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow"
        >
          <RefreshCw size={13} />
          <span>شارژ گروهی</span>
        </button>

        <button
          onClick={onOpenBulkHealth}
          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
        >
          <ClipboardCheck size={13} />
          <span>تغییر وضعیت سلامت</span>
        </button>

        <button
          onClick={onBulkDelete}
          className="px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800 font-medium text-xs flex items-center gap-1.5 transition-colors"
        >
          <Trash2 size={13} />
          <span>حذف گروهی</span>
        </button>
      </div>

      <button
        onClick={onClearSelection}
        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        title="لغو انتخاب‌ها"
      >
        <X size={16} />
      </button>
    </div>
  );
};
