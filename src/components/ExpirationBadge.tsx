import React from 'react';
import { getExpirationStatus, toPersianDigits } from '@/lib/persianDate';
import { Clock, AlertCircle, AlertOctagon, CheckCircle, Ban } from 'lucide-react';

interface Props {
  nextRechargeDate: string;
  isScrapped?: boolean;
  referenceDate?: string;
  showDaysOnly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const ExpirationBadge: React.FC<Props> = ({
  nextRechargeDate,
  isScrapped = false,
  referenceDate,
  showDaysOnly = false,
  size = 'md',
}) => {
  const status = getExpirationStatus(nextRechargeDate, isScrapped, referenceDate);

  const getIcon = () => {
    switch (status.state) {
      case 'expired':
        return <AlertOctagon size={size === 'sm' ? 12 : 14} className="text-rose-400 shrink-0 animate-pulse" />;
      case 'expiring_soon':
        return <AlertCircle size={size === 'sm' ? 12 : 14} className="text-amber-400 shrink-0 animate-bounce" />;
      case 'expiring_medium':
        return <Clock size={size === 'sm' ? 12 : 14} className="text-yellow-400 shrink-0" />;
      case 'valid':
        return <CheckCircle size={size === 'sm' ? 12 : 14} className="text-emerald-400 shrink-0" />;
      case 'scrapped':
        return <Ban size={size === 'sm' ? 12 : 14} className="text-slate-400 shrink-0" />;
    }
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs md:text-sm px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2 font-medium',
  };

  if (showDaysOnly) {
    if (status.daysRemaining === null) {
      return <span className="text-slate-400 text-xs">-</span>;
    }
    if (status.daysRemaining < 0) {
      return (
        <span className="text-rose-400 font-bold text-xs inline-flex items-center gap-1 bg-rose-950/80 px-2 py-0.5 rounded border border-rose-800">
          <AlertOctagon size={11} /> {toPersianDigits(Math.abs(status.daysRemaining))} روز گذشته
        </span>
      );
    }
    if (status.daysRemaining <= 30) {
      return (
        <span className="text-amber-300 font-bold text-xs inline-flex items-center gap-1 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-700">
          <AlertCircle size={11} /> {toPersianDigits(status.daysRemaining)} روز باقی‌مانده
        </span>
      );
    }
    return (
      <span className="text-emerald-400 text-xs font-mono">
        {toPersianDigits(status.daysRemaining)} روز
      </span>
    );
  }

  return (
    <span
      id={`expiration-badge-${status.state}`}
      className={`inline-flex items-center rounded-lg border transition-all ${status.bgClass} ${status.textClass} ${status.borderClass} ${sizeClasses[size]} whitespace-nowrap`}
    >
      {getIcon()}
      <span>{status.label}</span>
    </span>
  );
};
