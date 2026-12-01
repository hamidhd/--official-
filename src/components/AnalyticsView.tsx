
import React from 'react';
import { FireExtinguisher } from '@/types/extinguisher';
import { getExpirationStatus, toPersianDigits } from '@/lib/persianDate';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { PieChart as PieIcon, BarChart3, Activity, Layers, ShieldCheck, AlertTriangle } from 'lucide-react';

interface Props {
  extinguishers: FireExtinguisher[];
  referenceDate: string;
}

export const AnalyticsView: React.FC<Props> = ({ extinguishers, referenceDate }) => {
  // 1. Expiration Breakdown
  let validCount = 0;
  let expiringSoonCount = 0;
  let expiringMediumCount = 0;
  let expiredCount = 0;
  let scrappedCount = 0;

  extinguishers.forEach((e) => {
    const s = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
    if (s.state === 'valid') validCount++;
    else if (s.state === 'expiring_soon') expiringSoonCount++;
    else if (s.state === 'expiring_medium') expiringMediumCount++;
    else if (s.state === 'expired') expiredCount++;
    else if (s.state === 'scrapped') scrappedCount++;
  });

  const expirationData = [
    { name: 'دارای اعتبار (فعال)', value: validCount, color: '#10b981' },
    { name: 'در آستانه انقضا (<۳۰ روز)', value: expiringSoonCount, color: '#f59e0b' },
    { name: 'موعد نزدیک (<۶۰ روز)', value: expiringMediumCount, color: '#eab308' },
    { name: 'منقضی شده (فوری)', value: expiredCount, color: '#ef4444' },
    { name: 'اسقاط و غیرفعال', value: scrappedCount, color: '#64748b' },
  ];

  // 2. Types Distribution
  const typeCounts: Record<string, number> = {
    'پودر و گاز': 0,
    'دی‌اکسید کربن (CO2)': 0,
    'آب و گاز': 0,
    'سایر': 0,
  };

  extinguishers.forEach((e) => {
    if (e.category === 'powder') typeCounts['پودر و گاز']++;
    else if (e.category === 'co2') typeCounts['دی‌اکسید کربن (CO2)']++;
    else if (e.category === 'water_gas') typeCounts['آب و گاز']++;
    else typeCounts['سایر']++;
  });

  const typeData = Object.keys(typeCounts).map((key, idx) => ({
    name: key,
    count: typeCounts[key],
    fill: ['#f97316', '#06b6d4', '#3b82f6', '#8b5cf6'][idx % 4],
  }));

  // 3. Zone Breakdown (Top 7 zones)
  const zoneCounts: Record<string, number> = {};
  extinguishers.forEach((e) => {
    zoneCounts[e.zone] = (zoneCounts[e.zone] || 0) + 1;
  });

  const zoneData = Object.keys(zoneCounts)
    .map((k) => ({ name: k, count: zoneCounts[k] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // 4. Health Status Distribution
  const healthCounts: Record<string, number> = {
    'سالم': 0,
    'افت فشار': 0,
    'نیازمند شارژ': 0,
    'نیازمند سرویس': 0,
    'آسیب فیزیکی': 0,
    'اسقاط': 0,
  };

  extinguishers.forEach((e) => {
    if (e.healthStatus === 'healthy') healthCounts['سالم']++;
    else if (e.healthStatus === 'pressure_low') healthCounts['افت فشار']++;
    else if (e.healthStatus === 'needs_recharge') healthCounts['نیازمند شارژ']++;
    else if (e.healthStatus === 'needs_service') healthCounts['نیازمند سرویس']++;
    else if (e.healthStatus === 'damaged') healthCounts['آسیب فیزیکی']++;
    else if (e.healthStatus === 'scrapped' || e.isScrapped) healthCounts['اسقاط']++;
  });

  const healthData = Object.keys(healthCounts)
    .filter((k) => healthCounts[k] > 0)
    .map((k) => ({
      name: k,
      count: healthCounts[k],
    }));

  return (
    <div id="analytics-section" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: Expiration Status Pie */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <PieIcon className="w-5 h-5 text-amber-400" />
              <h3 className="font-bold text-sm text-white">وضعیت اعتبار و موعد شارژ کپسول‌ها</h3>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              مجموع {toPersianDigits(extinguishers.length)} کپسول
            </span>
          </div>

          <div className="h-64 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expirationData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {expirationData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any) => [`${toPersianDigits(value)} عدد`, 'تعداد']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs">
            {expirationData.map((item) => (
              <div key={item.name} className="flex items-center gap-2 bg-slate-950/60 p-2 rounded-lg border border-slate-800/60">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <div className="truncate">
                  <span className="text-slate-400 block text-[11px] truncate">{item.name}</span>
                  <span className="font-mono font-bold text-white">{toPersianDigits(item.value)} مورد</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2: Extinguisher Types Distribution */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-sky-400" />
              <h3 className="font-bold text-sm text-white">تفکیک نوع ماده خاموش‌کننده</h3>
            </div>
            <span className="text-xs text-slate-400">انواع کپسول</span>
          </div>

          <div className="h-64 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData} margin={{ top: 20, right: 10, left: -20, bottom: 20 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  formatter={(value: any) => [`${toPersianDigits(value)} کپسول`, 'تعداد']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={40}>
                  {typeData.map((entry, index) => (
                    <Cell key={`bar-cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs text-center">
            {typeData.map((item) => (
              <div key={item.name} className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-400 text-[11px] block truncate">{item.name}</span>
                <span className="font-mono font-bold text-white">{toPersianDigits(item.count)} کپسول</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart 3: Distribution by Factory Zone */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-sm text-white">پراکندگی و تمرکز کپسول‌ها در زون‌های کارخانه</h3>
          </div>
          <span className="text-xs text-slate-400">۸ بخش اصلی با بیشترین تعداد کپسول</span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={zoneData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
              <XAxis type="number" stroke="#64748b" fontSize={11} />
              <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={150} />
              <Tooltip
                formatter={(value: any) => [`${toPersianDigits(value)} کپسول`, 'تعداد در این زون']}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
              />
              <Bar dataKey="count" fill="#818cf8" radius={[0, 6, 6, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
