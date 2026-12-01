
import React, { useState } from 'react';
import { FireExtinguisher } from '@/types/extinguisher';
import { getExpirationStatus, toPersianDigits, formatPersianDateFull } from '@/lib/persianDate';
import { HealthBadge } from './HealthBadge';
import { AlertOctagon, AlertTriangle, Clock, RefreshCw, ClipboardCheck, ArrowLeft, MapPin, ShieldAlert, Sparkles, Filter, Printer, FileText } from 'lucide-react';

interface Props {
  extinguishers: FireExtinguisher[];
  currentReferenceDate: string;
  onQuickRecharge: (extinguisher: FireExtinguisher) => void;
  onInspect: (extinguisher: FireExtinguisher) => void;
  onSelectExtinguisher: (extinguisher: FireExtinguisher) => void;
  onOpenActionReport?: () => void;
}

export const ExpiringListDashboard: React.FC<Props> = ({
  extinguishers,
  currentReferenceDate,
  onQuickRecharge,
  onInspect,
  onSelectExtinguisher,
  onOpenActionReport,
}) => {
  const [filterMode, setFilterMode] = useState<'all_alerts' | 'expired' | 'under_30' | 'under_60'>('all_alerts');

  // Compute status for all extinguishers
  const itemsWithStatus = extinguishers
    .filter(e => !e.isScrapped)
    .map(e => ({
      item: e,
      status: getExpirationStatus(e.nextRechargeDate, e.isScrapped, currentReferenceDate),
    }))
    .filter(({ status }) => status.state === 'expired' || status.state === 'expiring_soon' || status.state === 'expiring_medium');

  // Sort by urgency: most overdue first, then nearest expiration
  itemsWithStatus.sort((a, b) => {
    const daysA = a.status.daysRemaining ?? 9999;
    const daysB = b.status.daysRemaining ?? 9999;
    return daysA - daysB;
  });

  const expiredCount = itemsWithStatus.filter(i => i.status.state === 'expired').length;
  const under30Count = itemsWithStatus.filter(i => i.status.state === 'expiring_soon').length;
  const under60Count = itemsWithStatus.filter(i => i.status.state === 'expiring_medium').length;

  const filteredItems = itemsWithStatus.filter(({ status }) => {
    if (filterMode === 'expired') return status.state === 'expired';
    if (filterMode === 'under_30') return status.state === 'expiring_soon';
    if (filterMode === 'under_60') return status.state === 'expiring_medium';
    return true;
  });

  return (
    <section id="expiring-dashboard-widget" className="rounded-2xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 p-5 md:p-6 shadow-xl relative overflow-hidden">
      {/* Top Accent glow */}
      <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-rose-500 via-amber-500 to-yellow-500" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-500/20 to-amber-500/20 border border-rose-500/30 flex items-center justify-center shrink-0 shadow-inner">
            <ShieldAlert className="w-6 h-6 text-rose-400 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">
                داشبورد هشدارهای شارژ مجدد و انقضای کپسول‌ها
              </h2>
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                {toPersianDigits(itemsWithStatus.length)} مورد نیازمند اقدام
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-400 mt-0.5">
              پایش بلادرنگ کپسول‌های منقضی شده و در آستانه فرارسیدن موعد شارژ دوره‌ای در سطح خطوط تولید و تاسیسات
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenActionReport && (
            <button
              onClick={onOpenActionReport}
              id="dashboard-open-action-pdf-btn"
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-rose-950/40 active:scale-95 shrink-0"
              title="چاپ رسمی و خروجی PDF لیست کپسول‌هایی که باید جمع‌آوری و برای شارژ ارسال شوند"
            >
              <Printer size={14} />
              <span>چاپ لیست کپسول‌های ارسالی برای شارژ</span>
            </button>
          )}

          {/* Filter buttons */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 overflow-x-auto">
            <button
              id="filter-all-alerts-btn"
              onClick={() => setFilterMode('all_alerts')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'all_alerts'
                  ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              همه هشدارها ({toPersianDigits(itemsWithStatus.length)})
            </button>
            <button
              id="filter-expired-btn"
              onClick={() => setFilterMode('expired')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'expired'
                  ? 'bg-rose-950 text-rose-200 border border-rose-700'
                  : 'text-rose-400 hover:bg-rose-950/40'
              }`}
            >
              <AlertOctagon size={13} /> منقضی شده ({toPersianDigits(expiredCount)})
            </button>
            <button
              id="filter-under30-btn"
              onClick={() => setFilterMode('under_30')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'under_30'
                  ? 'bg-amber-950 text-amber-200 border border-amber-700'
                  : 'text-amber-400 hover:bg-amber-950/40'
              }`}
            >
              <AlertTriangle size={13} /> کمتر از ۳۰ روز ({toPersianDigits(under30Count)})
            </button>
            <button
              id="filter-under60-btn"
              onClick={() => setFilterMode('under_60')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'under_60'
                  ? 'bg-yellow-950 text-yellow-200 border border-yellow-700'
                  : 'text-yellow-400 hover:bg-yellow-950/40'
              }`}
            >
              <Clock size={13} /> کمتر از ۶۰ روز ({toPersianDigits(under60Count)})
            </button>
          </div>
        </div>
      </div>

      {/* Cards list */}
      {filteredItems.length === 0 ? (
        <div className="py-12 text-center text-slate-400">
          <Sparkles className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-70" />
          <p className="font-medium text-emerald-300">
            در این دسته‌بندی هیچ کپسول منقضی یا بحرانی یافت نشد.
          </p>
          <p className="text-xs text-slate-500 mt-1">تمام کپسول‌ها در وضعیت استاندارد و دارای اعتبار زمانی هستند.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-5">
          {filteredItems.slice(0, 12).map(({ item, status }) => {
            const isExpired = status.state === 'expired';
            const isUrgent = status.state === 'expiring_soon';

            return (
              <div
                key={item.id}
                id={`alert-card-${item.code}`}
                className={`group relative rounded-xl p-4 transition-all duration-200 border bg-slate-900/60 hover:bg-slate-900 flex flex-col justify-between ${
                  isExpired
                    ? 'border-rose-700/60 hover:border-rose-500 shadow-rose-950/30'
                    : isUrgent
                    ? 'border-amber-600/60 hover:border-amber-400 shadow-amber-950/30'
                    : 'border-yellow-700/40 hover:border-yellow-500'
                }`}
              >
                <div>
                  {/* Top Bar: Code, Zone, and Days remaining tag */}
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm bg-slate-950 text-amber-300 px-2.5 py-1 rounded-lg border border-slate-700 shadow-sm">
                        کد {toPersianDigits(item.code)}
                      </span>
                      <span className="text-xs text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-md">
                        {item.zone}
                      </span>
                    </div>

                    {/* Countdown Tag */}
                    {isExpired ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-300 bg-rose-950 px-2.5 py-1 rounded-lg border border-rose-800 animate-pulse">
                        <AlertOctagon size={12} />
                        {toPersianDigits(Math.abs(status.daysRemaining!))} روز گذشته
                      </span>
                    ) : isUrgent ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 bg-amber-950 px-2.5 py-1 rounded-lg border border-amber-800">
                        <AlertTriangle size={12} />
                        {toPersianDigits(status.daysRemaining!)} روز مانده
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-yellow-300 bg-yellow-950/80 px-2.5 py-1 rounded-lg border border-yellow-800">
                        <Clock size={12} />
                        {toPersianDigits(status.daysRemaining!)} روز
                      </span>
                    )}
                  </div>

                  {/* Location with Icon */}
                  <div className="flex items-start gap-1.5 my-2">
                    <MapPin size={15} className="text-slate-400 shrink-0 mt-0.5" />
                    <h3 className="text-sm font-semibold text-white leading-snug group-hover:text-amber-300 transition-colors">
                      {item.location}
                    </h3>
                  </div>

                  {/* Type & Health Info */}
                  <div className="space-y-1.5 mt-3 pt-2.5 border-t border-slate-800/80 text-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>نوع و ظرفیت:</span>
                      <span className="font-medium text-slate-200">{item.typeRaw}</span>
                    </div>

                    <div className="flex items-center justify-between text-slate-400">
                      <span>آخرین شارژ:</span>
                      <span className="font-mono text-slate-300">{toPersianDigits(item.lastChargeDate)}</span>
                    </div>

                    {/* Highlighted Next Recharge Date Column */}
                    <div className="flex items-center justify-between bg-slate-950/80 p-1.5 rounded-lg border border-slate-800">
                      <span className="font-medium text-amber-400">تاریخ شارژ مجدد:</span>
                      <span className="font-mono font-bold text-white">
                        {toPersianDigits(item.nextRechargeDate)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-400">وضعیت سلامت:</span>
                      <HealthBadge status={item.healthStatus} size="sm" />
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-800">
                  <button
                    id={`quick-recharge-btn-${item.code}`}
                    onClick={() => onQuickRecharge(item)}
                    className="flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs py-2 px-2.5 rounded-lg shadow transition-colors active:scale-95"
                  >
                    <RefreshCw size={13} />
                    <span>شارژ مجدد</span>
                  </button>

                  <button
                    id={`quick-inspect-btn-${item.code}`}
                    onClick={() => onInspect(item)}
                    className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs py-2 px-2.5 rounded-lg border border-slate-700 transition-colors"
                  >
                    <ClipboardCheck size={13} />
                    <span>ثبت بازرسی</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredItems.length > 12 && (
        <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-center">
          <p className="text-xs text-slate-400">
            نمایش ۱۲ مورد اول از مجموع {toPersianDigits(filteredItems.length)} کپسول نیازمند اقدام. برای مشاهده تمامی موارد به جدول زیر مراجعه فرمایید.
          </p>
        </div>
      )}
    </section>
  );
};
