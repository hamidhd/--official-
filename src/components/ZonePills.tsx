
import React from 'react';
import { toPersianDigits } from '@/lib/persianDate';
import { FireExtinguisher } from '@/types/extinguisher';
import { Layers, Building, Factory, Truck, Wrench, Shield, Zap, Sparkles } from 'lucide-react';

interface Props {
  extinguishers: FireExtinguisher[];
  selectedZone: string;
  onSelectZone: (zone: string) => void;
}

export const ZonePills: React.FC<Props> = ({ extinguishers, selectedZone, onSelectZone }) => {
  // Aggregate counts by zone
  const zoneCounts: Record<string, number> = {};
  extinguishers.forEach((e) => {
    zoneCounts[e.zone] = (zoneCounts[e.zone] || 0) + 1;
  });

  const zones = Object.keys(zoneCounts).sort((a, b) => zoneCounts[b] - zoneCounts[a]);

  const getZoneIcon = (zoneName: string) => {
    if (zoneName.includes('گالوانیزه') || zoneName.includes('نورد') || zoneName.includes('اسید')) {
      return <Factory size={13} className="shrink-0" />;
    }
    if (zoneName.includes('برق')) {
      return <Zap size={13} className="shrink-0 text-amber-400" />;
    }
    if (zoneName.includes('خودرو') || zoneName.includes('ترابری')) {
      return <Truck size={13} className="shrink-0 text-sky-400" />;
    }
    if (zoneName.includes('اداری')) {
      return <Building size={13} className="shrink-0 text-emerald-400" />;
    }
    if (zoneName.includes('کارگاه') || zoneName.includes('ماشین')) {
      return <Wrench size={13} className="shrink-0 text-indigo-400" />;
    }
    return <Layers size={13} className="shrink-0 text-slate-400" />;
  };

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-700">
      <button
        id="zone-pill-all"
        onClick={() => onSelectZone('all')}
        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 ${
          selectedZone === 'all'
            ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
            : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
        }`}
      >
        <Sparkles size={13} />
        <span>همه زون‌ها</span>
        <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
          selectedZone === 'all' ? 'bg-slate-950/20 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
        }`}>
          {toPersianDigits(extinguishers.length)}
        </span>
      </button>

      {zones.map((zone) => {
        const isSelected = selectedZone === zone;
        const count = zoneCounts[zone];
        return (
          <button
            key={zone}
            id={`zone-pill-${zone}`}
            onClick={() => onSelectZone(zone)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-all shrink-0 ${
              isSelected
                ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                : 'bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            {getZoneIcon(zone)}
            <span>{zone}</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
              isSelected ? 'bg-slate-950/20 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
            }`}>
              {toPersianDigits(count)}
            </span>
          </button>
        );
      })}
    </div>
  );
};
