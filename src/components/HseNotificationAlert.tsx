
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { FireExtinguisher } from '@/types/extinguisher';
import { checkExpiredAndNotifyHse, NotificationResult } from '@/lib/notificationService';
import { toPersianDigits } from '@/lib/persianDate';
import { AlertOctagon, Bell, BellRing, CheckCircle, ChevronLeft, ShieldAlert, X } from 'lucide-react';

interface Props {
  extinguishers: FireExtinguisher[];
  referenceDate: string;
  onViewExpiredList: () => void;
}

export const HseNotificationAlert: React.FC<Props> = ({
  extinguishers,
  referenceDate,
  onViewExpiredList,
}) => {
  const [notificationState, setNotificationState] = useState<NotificationResult | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const hasCheckedOnLoad = useRef(false);

  // Function called on application load to check for expired extinguishers and notify HSE manager
  const runExpirationCheck = useCallback(async () => {
    setIsRequesting(true);
    try {
      const result = await checkExpiredAndNotifyHse(extinguishers, referenceDate);
      setNotificationState(result);
    } catch (err) {
      console.error('Error running expiration check:', err);
    } finally {
      setIsRequesting(false);
    }
  }, [extinguishers, referenceDate]);

  // Run on initial load when extinguishers are available
  useEffect(() => {
    if (!hasCheckedOnLoad.current && extinguishers.length > 0) {
      hasCheckedOnLoad.current = true;
      runExpirationCheck();
    }
  }, [extinguishers.length, runExpirationCheck]);

  if (!notificationState || !notificationState.hasExpired || isDismissed) {
    return null;
  }

  const { expiredCount, notificationSent, permissionStatus } = notificationState;

  return (
    <div
      id="hse-expired-notification-alert"
      className="bg-gradient-to-r from-rose-950/90 via-slate-900 to-rose-950/90 border-2 border-rose-600/60 rounded-2xl p-4 shadow-2xl animate-in slide-in-from-top-4 duration-300 relative overflow-hidden"
    >
      {/* Background Accent Glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        
        {/* Left Icon & Text */}
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-rose-600 text-white shadow-lg shadow-rose-600/30 shrink-0 mt-0.5 animate-pulse">
            <AlertOctagon size={24} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-rose-500 text-white text-[11px] font-black px-2 py-0.5 rounded-md">
                هشدار بازرسی HSE
              </span>
              <h2 className="text-sm sm:text-base font-bold text-white">
                تعداد {toPersianDigits(expiredCount)} کپسول اطفاء حریق در وضعیت «منقضی شده» قرار دارند!
              </h2>
            </div>
            <p className="text-xs text-rose-200/90 leading-relaxed max-w-2xl">
              طبق بررسی خودکار زمان بارگذاری سامانه، مهلت شارژ این کپسول‌ها به اتمام رسیده است و باید سریعاً جهت حفظ ایمنی کارخانه شارژ یا جایگزین گردند.
            </p>

            {/* Notification Delivery Status Tag */}
            <div className="flex items-center gap-2 pt-1 text-[11px]">
              {notificationSent ? (
                <span className="flex items-center gap-1 text-emerald-400 font-medium">
                  <CheckCircle size={13} />
                  اعلان مرورگری (Browser Notification) به مدیر HSE تحویل داده شد.
                </span>
              ) : permissionStatus === 'granted' ? (
                <span className="text-slate-400">
                  مجوز اعلان مرورگر تایید شده است.
                </span>
              ) : (
                <span className="text-amber-300/90">
                  جهت دریافت اعلان سیستمی روی دسکتاپ، دکمه فعال‌سازی اعلان را بزنید.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-end md:self-center">
          {/* Browser Notification Button */}
          <button
            onClick={() => runExpirationCheck()}
            disabled={isRequesting}
            id="trigger-browser-notification-btn"
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-200 border border-rose-700/50 text-xs font-bold flex items-center gap-1.5 transition-all shadow hover:text-white"
            title="ارسال هشدار دسکتاپی مرورگر"
          >
            {notificationSent ? (
              <>
                <BellRing size={15} className="text-emerald-400" />
                <span>ارسال مجدد اعلان</span>
              </>
            ) : (
              <>
                <Bell size={15} className="text-amber-400 animate-bounce" />
                <span>فعال‌سازی اعلان مرورگر</span>
              </>
            )}
          </button>

          {/* Jump to Expired Items Button */}
          <button
            onClick={onViewExpiredList}
            id="view-expired-list-btn"
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-lg shadow-rose-900/50"
          >
            <span>مشاهده کپسول‌های منقضی</span>
            <ChevronLeft size={16} />
          </button>

          {/* Dismiss Button */}
          <button
            onClick={() => setIsDismissed(true)}
            className="p-2 text-rose-300/70 hover:text-white rounded-xl hover:bg-rose-950/60 transition-colors"
            title="بستن هشدار"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
