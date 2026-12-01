
import React from 'react';
import { FireExtinguisher } from '@/types/extinguisher';
import { getExpirationStatus, toPersianDigits } from '@/lib/persianDate';
import { Factory, Zap, Truck, Building, Wrench, Layers, AlertTriangle, ShieldCheck, MapPin, ChevronLeft } from 'lucide-react';

interface Props {
  extinguishers: FireExtinguisher[];
  referenceDate: string;
  onSelectZone: (zone: string) => void;
  onSelectExtinguisher: (extinguisher: FireExtinguisher) => void;
}

export const FactoryZoneView: React.FC<Props> = ({
  extinguishers,
  referenceDate,
  onSelectZone,
  onSelectExtinguisher,
}) => {
  // Group by zone
  const zoneMap: Record<string, FireExtinguisher[]> = {};
  extinguishers.forEach((e) => {
    if (!zoneMap[e.zone]) zoneMap[e.zone] = [];
    zoneMap[e.zone].push(e);
  });

  const zones = Object.keys(zoneMap).sort((a, b) => zoneMap[b].length - zoneMap[a].length);

  const getZoneTheme = (zoneName: string) => {
    if (zoneName.includes('گالوانیزه')) {
      return { icon: Factory, color: 'from-amber-600/20 to-orange-600/10', border: 'border-amber-700/40', badge: 'text-amber-300' };
    }
    if (zoneName.includes('نورد')) {
      return { icon: Factory, color: 'from-blue-600/20 to-cyan-600/10', border: 'border-blue-700/40', badge: 'text-blue-300' };
    }
    if (zoneName.includes('اسید')) {
      return { icon: Factory, color: 'from-purple-600/20 to-indigo-600/10', border: 'border-purple-700/40', badge: 'text-purple-300' };
    }
    if (zoneName.includes('برق')) {
      return { icon: Zap, color: 'from-yellow-600/20 to-amber-600/10', border: 'border-yellow-700/40', badge: 'text-yellow-300' };
    }
    if (zoneName.includes('خودرو') || zoneName.includes('ترابری')) {
      return { icon: Truck, color: 'from-emerald-600/20 to-teal-600/10', border: 'border-emerald-700/40', badge: 'text-emerald-300' };
    }
    if (zoneName.includes('اداری')) {
      return { icon: Building, color: 'from-sky-600/20 to-slate-600/10', border: 'border-sky-700/40', badge: 'text-sky-300' };
    }
    if (zoneName.includes('کارگاه') || zoneName.includes('ماشین')) {
      return { icon: Wrench, color: 'from-rose-600/20 to-pink-600/10', border: 'border-rose-700/40', badge: 'text-rose-300' };
    }
    return { icon: Layers, color: 'from-slate-700/20 to-slate-800/10', border: 'border-slate-700/40', badge: 'text-slate-300' };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-base md:text-lg font-bold text-white">
            نقشه و ساختار موقعیت‌های مکانی کارخانه
          </h2>
          <p className="text-xs text-slate-400">
            مشاهده توزیع کپسول‌ها و وضعیت ایمنی بر اساس بخش‌های تولیدی و ستادی
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {zones.map((zoneName) => {
          const items = zoneMap[zoneName];
          const theme = getZoneTheme(zoneName);
          const Icon = theme.icon;

          const expired = items.filter(e => {
            const s = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
            return s.state === 'expired';
          }).length;

          const warning = items.filter(e => {
            const s = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
            return s.state === 'expiring_soon';
          }).length;

          const healthy = items.filter(e => e.healthStatus === 'healthy' && !e.isScrapped).length;

          return (
            <div
              key={zoneName}
              id={`zone-card-${zoneName}`}
              className={`bg-gradient-to-br ${theme.color} bg-slate-900 border ${theme.border} rounded-2xl p-5 shadow-lg flex flex-col justify-between hover:border-amber-500/50 transition-all`}
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-950 border border-slate-800">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">{zoneName}</h3>
                      <span className="text-xs text-slate-400 font-mono">
                        {toPersianDigits(items.length)} کپسول مستقر
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => onSelectZone(zoneName)}
                    className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors flex items-center gap-1 text-xs"
                    title="فیلتر جدول روی این زون"
                  >
                    <span>مشاهده</span>
                    <ChevronLeft size={14} />
                  </button>
                </div>

                {/* Health & Expiry Stats */}
                <div className="grid grid-cols-3 gap-2 my-3 text-center text-xs">
                  <div className="p-2 bg-slate-950/80 rounded-lg border border-slate-800/80">
                    <span className="text-[10px] text-emerald-400 block font-medium">سالم</span>
                    <span className="font-mono font-bold text-white text-sm">{toPersianDigits(healthy)}</span>
                  </div>
                  <div className="p-2 bg-slate-950/80 rounded-lg border border-slate-800/80">
                    <span className="text-[10px] text-amber-400 block font-medium">هشدار موعد</span>
                    <span className="font-mono font-bold text-white text-sm">{toPersianDigits(warning)}</span>
                  </div>
                  <div className="p-2 bg-slate-950/80 rounded-lg border border-slate-800/80">
                    <span className="text-[10px] text-rose-400 block font-medium">منقضی/نقص</span>
                    <span className="font-mono font-bold text-white text-sm">{toPersianDigits(expired)}</span>
                  </div>
                </div>

                {/* Extinguishers Tags Preview */}
                <div className="space-y-1.5 mt-2">
                  <span className="text-[11px] text-slate-400 font-semibold block">برخی کپسول‌های این زون:</span>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                    {items.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => onSelectExtinguisher(item)}
                        className="text-[11px] bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-amber-300 px-2 py-1 rounded-md border border-slate-800 truncate max-w-[180px] transition-colors text-right"
                      >
                        <span className="font-mono font-bold text-amber-400 ml-1">#{toPersianDigits(item.code)}</span>
                        <span>{item.location}</span>
                      </button>
                    ))}
                    {items.length > 6 && (
                      <button
                        onClick={() => onSelectZone(zoneName)}
                        className="text-[10px] bg-slate-800 text-slate-400 hover:text-white px-2 py-1 rounded-md"
                      >
                        +{toPersianDigits(items.length - 6)} مورد دیگر
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Quick Action */}
              <div className="pt-3 mt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  {items.some(e => e.category === 'co2') ? 'دارای CO2' : ''}{' '}
                  {items.some(e => e.category === 'powder') ? 'و پودر' : ''}
                </span>
                <button
                  onClick={() => onSelectZone(zoneName)}
                  className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors"
                >
                  فیلتر جدول روی {zoneName} &larr;
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
