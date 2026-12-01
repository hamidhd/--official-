import React from 'react';
import { HealthStatus } from '@/types/extinguisher';
import { CheckCircle2, AlertTriangle, XCircle, Gauge, Flame, Wrench } from 'lucide-react';

interface Props {
  status: HealthStatus;
  description?: string;
  showIcon?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const HEALTH_STATUS_CONFIG: Record<HealthStatus, {
  label: string;
  bg: string;
  text: string;
  border: string;
  icon: typeof CheckCircle2;
  description: string;
}> = {
  healthy: {
    label: 'سالم و آماده بکار',
    bg: 'bg-emerald-950/60',
    text: 'text-emerald-300',
    border: 'border-emerald-700/60',
    icon: CheckCircle2,
    description: 'کپسول کاملاً سالم، دارای فشار مناسب و آماده استفاده در مواقع اضطراری است.',
  },
  needs_recharge: {
    label: 'نیازمند شارژ',
    bg: 'bg-amber-950/60',
    text: 'text-amber-300',
    border: 'border-amber-700/60',
    icon: AlertTriangle,
    description: 'موعد شارژ سالانه فرا رسیده یا مواد خاموش‌کننده تخلیه شده است.',
  },
  needs_service: {
    label: 'نیازمند بازرسی فنی',
    bg: 'bg-indigo-950/60',
    text: 'text-indigo-300',
    border: 'border-indigo-700/60',
    icon: Wrench,
    description: 'نیاز به تست هیدرواستاتیک، تعویض شیلنگ یا سرویس شیر تخلیه دارد.',
  },
  pressure_low: {
    label: 'افت فشار مانومتر',
    bg: 'bg-orange-950/60',
    text: 'text-orange-300',
    border: 'border-orange-700/60',
    icon: Gauge,
    description: 'عقربه گیج در ناحیه قرمز (کم‌فشار) قرار دارد و فاقد پرتاب کافی است.',
  },
  damaged: {
    label: 'آسیب فیزیکی / فرسوده',
    bg: 'bg-rose-950/60',
    text: 'text-rose-300',
    border: 'border-rose-700/60',
    icon: Flame,
    description: 'دارای زنگ‌زدگی شدید، دفرمگی، شکستگی نازل یا پلمپ مخدوش است.',
  },
  scrapped: {
    label: 'اسقاط (غیرقابل استفاده)',
    bg: 'bg-slate-900',
    text: 'text-slate-400 line-through decoration-rose-500',
    border: 'border-slate-700',
    icon: XCircle,
    description: 'از رده خارج شده و باید با کپسول استاندارد جدید جایگزین گردد.',
  },
};

export const HealthBadge: React.FC<Props> = ({ status, description, showIcon = true, size = 'md' }) => {
  const config = HEALTH_STATUS_CONFIG[status] || HEALTH_STATUS_CONFIG.healthy;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs md:text-sm px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2 font-medium',
  };

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  };

  return (
    <span
      id={`health-badge-${status}`}
      title={description || config.description}
      className={`inline-flex items-center rounded-full border transition-all ${config.bg} ${config.text} ${config.border} ${sizeClasses[size]} whitespace-nowrap`}
    >
      {showIcon && <Icon size={iconSizes[size]} className="shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
};
