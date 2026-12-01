import { FireExtinguisher } from '@/types/extinguisher';
import { getExpirationStatus, toPersianDigits } from './persianDate';

export interface NotificationResult {
  hasExpired: boolean;
  expiredCount: number;
  expiredList: FireExtinguisher[];
  notificationSent: boolean;
  permissionStatus: NotificationPermission | 'unsupported';
  message: string;
}

/**
 * Checks whether any fire extinguisher has reached 'expired' status
 * and triggers a native browser notification to alert the HSE manager.
 */
export async function checkExpiredAndNotifyHse(
  extinguishers: FireExtinguisher[],
  referenceDate: string
): Promise<NotificationResult> {
  const expiredList = extinguishers.filter((item) => {
    const status = getExpirationStatus(item.nextRechargeDate, item.isScrapped, referenceDate);
    return status.state === 'expired';
  });

  const expiredCount = expiredList.length;

  if (expiredCount === 0) {
    return {
      hasExpired: false,
      expiredCount: 0,
      expiredList: [],
      notificationSent: false,
      permissionStatus: typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
      message: 'تمامی کپسول‌ها دارای اعتبار بوده و موردی در وضعیت منقضی شده یافت نشد.',
    };
  }

  const sampleLocations = expiredList
    .slice(0, 3)
    .map((e) => `کد ${toPersianDigits(e.code)} (${e.location})`)
    .join('، ');

  const title = `⚠️ هشدار فوری HSE: ${toPersianDigits(expiredCount)} کپسول منقضی شده`;
  const body = `تعداد ${toPersianDigits(expiredCount)} کپسول اطفاء حریق از تاریخ شارژ مجدد گذشته‌اند و نیازمند اقدام فوری می‌باشند:\n${sampleLocations}${expiredCount > 3 ? ' و...' : ''}`;

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      hasExpired: true,
      expiredCount,
      expiredList,
      notificationSent: false,
      permissionStatus: 'unsupported',
      message: `تعداد ${toPersianDigits(expiredCount)} کپسول منقضی شناسایی شد (مرورگر از Web Notification پشتیبانی نمی‌کند).`,
    };
  }

  let currentPermission: NotificationPermission = Notification.permission;

  try {
    if (currentPermission === 'default') {
      currentPermission = await Notification.requestPermission();
    }

    if (currentPermission === 'granted') {
      const baseUrl = import.meta.env.BASE_URL || '/';
      const iconPath = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}favicon.ico`;
      const notification = new Notification(title, {
        body,
        icon: iconPath,
        tag: 'hse-fire-extinguisher-expired',
        requireInteraction: true,
        dir: 'rtl',
        lang: 'fa',
      });

      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      return {
        hasExpired: true,
        expiredCount,
        expiredList,
        notificationSent: true,
        permissionStatus: currentPermission,
        message: `اعلان مرورگر با موفقیت برای آگاهسازی مدیر HSE ارسال شد (${toPersianDigits(expiredCount)} کپسول منقضی).`,
      };
    } else {
      return {
        hasExpired: true,
        expiredCount,
        expiredList,
        notificationSent: false,
        permissionStatus: currentPermission,
        message: `دسترسی اعلان مرورگر داده نشد (${currentPermission}). لطفا مجوز Notifications را تایید کنید.`,
      };
    }
  } catch (error) {
    console.warn('Browser notification error (likely iframe restriction):', error);
    return {
      hasExpired: true,
      expiredCount,
      expiredList,
      notificationSent: false,
      permissionStatus: currentPermission,
      message: `خطا در ارسال اعلان مرورگر: ${error instanceof Error ? error.message : 'نامشخص'}`,
    };
  }
}
