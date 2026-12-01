import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { FireExtinguisher, HealthStatus, InspectionRecord } from '@/types/extinguisher';
import {
  getCurrentPersianDate,
  getExpirationStatus,
  toPersianDigits,
  calculateNextRechargeDate,
} from '@/lib/persianDate';
import {
  fetchExtinguishers,
  createExtinguisher,
  updateExtinguisher,
  deleteExtinguisher,
  submitInspection,
  rechargeExtinguisher,
  bulkRechargeExtinguishers,
  bulkUpdateHealth,
  bulkDeleteExtinguishers,
  resetExtinguishersDatabase,
} from '@/lib/api';
import { ExpiringListDashboard } from '@/components/ExpiringListDashboard';
import { ExtinguisherTable } from '@/components/ExtinguisherTable';
import { ZonePills } from '@/components/ZonePills';
import { AddEditModal } from '@/components/AddEditModal';
import { InspectionModal } from '@/components/InspectionModal';
import { RechargeModal } from '@/components/RechargeModal';
import { QrTagModal } from '@/components/QrTagModal';
import { PrintReportModal } from '@/components/PrintReportModal';
import { ActionRequiredReportModal } from '@/components/ActionRequiredReportModal';
import { BulkRechargeModal } from '@/components/BulkRechargeModal';
import { BulkHealthModal } from '@/components/BulkHealthModal';
import { BatchActionsBar } from '@/components/BatchActionsBar';
import { FactoryZoneView } from '@/components/FactoryZoneView';
import { AnalyticsView } from '@/components/AnalyticsView';
import { HseNotificationAlert } from '@/components/HseNotificationAlert';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { checkExpiredAndNotifyHse } from '@/lib/notificationService';

import {
  Flame,
  ShieldCheck,
  AlertTriangle,
  AlertOctagon,
  PlusCircle,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  LayoutDashboard,
  Layers,
  BarChart3,
  Calendar,
  CheckCircle2,
  Trash2,
  Bell,
  BellRing,
  RefreshCw,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'danger' | 'warning';
  onConfirm: () => void;
}

export default function App() {
  const [extinguishers, setExtinguishers] = useState<FireExtinguisher[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'dashboard' | 'alerts' | 'zones' | 'analytics'>('dashboard');
  const [selectedZone, setSelectedZone] = useState<string>('all');

  const [referenceDate, setReferenceDate] = useState<string>(() => {
    const currentPDate = getCurrentPersianDate();
    if (currentPDate && currentPDate.startsWith('14')) {
      return currentPDate;
    }
    return '1405/07/01';
  });
  const [isEditingRefDate, setIsEditingRefDate] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [activeExtinguisher, setActiveExtinguisher] = useState<FireExtinguisher | null>(null);
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isInspectionOpen, setIsInspectionOpen] = useState(false);
  const [isRechargeOpen, setIsRechargeOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);
  const [isActionReportOpen, setIsActionReportOpen] = useState(false);
  const [isBulkRechargeOpen, setIsBulkRechargeOpen] = useState(false);
  const [isBulkHealthOpen, setIsBulkHealthOpen] = useState(false);

  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToastType(type);
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const loadExtinguishers = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchExtinguishers();
      setExtinguishers(data);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطا در برقراری ارتباط با سرور مرکزی';
      setLoadError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchExtinguishers()
      .then((data) => {
        if (!active) return;
        setExtinguishers(data);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active) return;
        const msg = error instanceof Error ? error.message : 'خطا در برقراری ارتباط با سرور مرکزی';
        setLoadError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = extinguishers.length;
    let healthyAndValid = 0;
    let expiringSoon = 0;
    let expired = 0;
    let scrapped = 0;
    let totalPowder = 0;
    let totalCo2 = 0;
    let totalWaterGas = 0;

    extinguishers.forEach((e) => {
      if (e.category === 'powder') totalPowder++;
      else if (e.category === 'co2') totalCo2++;
      else if (e.category === 'water_gas') totalWaterGas++;

      if (e.isScrapped || e.healthStatus === 'scrapped') {
        scrapped++;
      } else {
        const s = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
        if (s.state === 'expired') expired++;
        else if (s.state === 'expiring_soon') expiringSoon++;
        else if (s.state === 'valid' && e.healthStatus === 'healthy') healthyAndValid++;
      }
    });

    return {
      total,
      healthyAndValid,
      expiringSoon,
      expired,
      scrapped,
      totalPowder,
      totalCo2,
      totalWaterGas,
    };
  }, [extinguishers, referenceDate]);

  const handleSaveExtinguisher = async (data: Partial<FireExtinguisher>, isNew: boolean) => {
    try {
      if (isNew) {
        const payload: Partial<FireExtinguisher> = {
          code: data.code || (extinguishers.length + 1).toString().padStart(2, '0'),
          location: data.location || 'نامشخص',
          zone: data.zone || 'سایر بخش‌ها',
          typeRaw: data.typeRaw || '6کیلویی پودر',
          category: data.category || 'powder',
          capacity: data.capacity || '6 کیلوگرم',
          lastChargeDate: data.lastChargeDate || '1405/01/01',
          nextRechargeDate:
            data.nextRechargeDate ||
            calculateNextRechargeDate(data.lastChargeDate || '1405/01/01'),
          healthStatus: data.healthStatus || 'healthy',
          healthDescription:
            data.healthStatus === 'healthy' ? 'سالم و آماده بکار' : 'نیاز به بررسی',
          isScrapped: !!data.isScrapped,
          notes: data.notes || '',
        };
        const created = await createExtinguisher(payload);
        setExtinguishers((prev) => [created, ...prev]);
        showToast(`کپسول جدید با کد ${toPersianDigits(created.code)} در سرور ثبت شد.`);
      } else if (activeExtinguisher) {
        const updated = await updateExtinguisher(activeExtinguisher.id, data);
        setExtinguishers((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        showToast(`مشخصات کپسول کد ${toPersianDigits(updated.code)} در سرور به‌روزرسانی شد.`);
      }
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'خطا در ذخیره اطلاعات روی سرور',
        'error'
      );
    }
  };

  const handleSaveInspection = async (
    extinguisherId: string,
    inspection: InspectionRecord,
    newHealthStatus: HealthStatus,
    newHealthDesc: string
  ) => {
    try {
      const { extinguisher: updated } = await submitInspection({
        extinguisherId,
        inspection,
        healthStatus: newHealthStatus,
        healthDescription: newHealthDesc,
      });
      setExtinguishers((prev) =>
        prev.map((item) => (item.id === extinguisherId ? updated : item))
      );
      showToast('چک‌لیست بازرسی HSE و وضعیت سلامت در دیتابیس مرکزی ثبت گردید.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'خطا در ثبت بازرسی روی سرور',
        'error'
      );
    }
  };

  const handleSaveRecharge = async (
    extinguisherId: string,
    newChargeDate: string,
    newNextRechargeDate: string,
    vendor: string,
    notes: string
  ) => {
    try {
      const updated = await rechargeExtinguisher(extinguisherId, {
        chargeDate: newChargeDate,
        nextRechargeDate: newNextRechargeDate,
        vendor,
        notes,
      });
      setExtinguishers((prev) =>
        prev.map((item) => (item.id === extinguisherId ? updated : item))
      );
      showToast('شارژ مجدد در سرور ثبت و تاریخ انقضا برای ۱ سال آینده تمدید شد.');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'خطا در ثبت شارژ مجدد',
        'error'
      );
    }
  };

  const handleConfirmBulkRecharge = async (
    chargeDate: string,
    nextRechargeDate: string,
    vendor: string,
    notes: string
  ) => {
    try {
      const count = selectedIds.length;
      const updatedList = await bulkRechargeExtinguishers({
        ids: selectedIds,
        chargeDate,
        nextRechargeDate,
        vendor,
        notes,
      });
      setExtinguishers(updatedList);
      setSelectedIds([]);
      showToast(`شارژ مجدد برای ${toPersianDigits(count)} کپسول در سرور ثبت شد.`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'خطا در عملیات شارژ گروهی',
        'error'
      );
    }
  };

  const handleConfirmBulkHealth = async (newStatus: HealthStatus, description: string) => {
    try {
      const count = selectedIds.length;
      const updatedList = await bulkUpdateHealth({
        ids: selectedIds,
        healthStatus: newStatus,
        healthDescription: description,
      });
      setExtinguishers(updatedList);
      setSelectedIds([]);
      showToast(`وضعیت سلامت ${toPersianDigits(count)} کپسول در سرور به‌روزرسانی شد.`);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'خطا در بروزرسانی گروهی سلامت',
        'error'
      );
    }
  };

  const handleBulkDelete = () => {
    const count = selectedIds.length;
    setConfirmState({
      isOpen: true,
      title: 'تایید حذف گروهی کپسول‌ها',
      message: `آیا از حذف ${toPersianDigits(count)} کپسول انتخاب شده از دیتابیس مرکزی مطمئن هستید؟`,
      confirmLabel: 'حذف موارد انتخابی',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await bulkDeleteExtinguishers(selectedIds);
          setExtinguishers((prev) => prev.filter((item) => !selectedIds.includes(item.id)));
          setSelectedIds([]);
          showToast(`${toPersianDigits(count)} کپسول از سامانه حذف شد.`);
        } catch (error) {
          showToast(
            error instanceof Error ? error.message : 'خطا در حذف گروهی کپسول‌ها',
            'error'
          );
        }
      },
    });
  };

  const handleDeleteSingle = (item: FireExtinguisher) => {
    setConfirmState({
      isOpen: true,
      title: 'تایید حذف کپسول',
      message: `آیا از حذف کپسول کد ${toPersianDigits(item.code)} واقع در «${item.location}» مطمئن هستید؟`,
      confirmLabel: 'حذف کپسول',
      variant: 'danger',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await deleteExtinguisher(item.id);
          setExtinguishers((prev) => prev.filter((e) => e.id !== item.id));
          setSelectedIds((prev) => prev.filter((id) => id !== item.id));
          showToast(`کپسول کد ${toPersianDigits(item.code)} از سرور حذف شد.`);
        } catch (error) {
          showToast(
            error instanceof Error ? error.message : 'خطا در حذف کپسول',
            'error'
          );
        }
      },
    });
  };

  const handleResetToInitial = () => {
    setConfirmState({
      isOpen: true,
      title: 'بازنشانی بانک اطلاعاتی کارخانه',
      message: 'آیا مایلید تمام داده‌های دیتابیس مرکزی به فهرست ۱۲۳ کپسول اولیه کارخانه بازگردانی شوند؟',
      confirmLabel: 'بازنشانی اطلاعات',
      variant: 'warning',
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const initial = await resetExtinguishersDatabase();
          setExtinguishers(initial);
          setSelectedIds([]);
          showToast('بانک اطلاعاتی مرکزی به ۱۲۳ کپسول اولیه با موفقیت بازنشانی شد.');
        } catch (error) {
          showToast(
            error instanceof Error ? error.message : 'خطا در بازنشانی اطلاعات سرور',
            'error'
          );
        }
      },
    });
  };

  const handleExportFullExcel = () => {
    const data = extinguishers.map((e) => {
      const exp = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
      return {
        'ردیف': e.row,
        'کد کپسول': e.code,
        'جایگاه / محل قرارگیری': e.location,
        'بخش / زون کارخانه': e.zone,
        'نوع کپسول': e.typeRaw,
        'تاریخ آخرین شارژ': e.lastChargeDate,
        'تاریخ شارژ مجدد': e.nextRechargeDate,
        'وضعیت انقضا': exp.label,
        'روزهای باقیمانده': exp.daysRemaining ?? 'اسقاط/نامشخص',
        'وضعیت سلامت فنی': e.healthDescription || e.healthStatus,
        'یادداشت': e.notes || '',
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'کپسول‌های اطفاء حریق');
    XLSX.writeFile(wb, `کپسول_های_اطفاء_حریق_${toPersianDigits(referenceDate).replace(/\//g, '-')}.xlsx`);
    showToast('فایل اکسل با موفقیت ایجاد و دانلود شد.');
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (select: boolean) => {
    if (select) {
      setSelectedIds(extinguishers.map((e) => e.id));
    } else {
      setSelectedIds([]);
    }
  };

  const baseUrl = import.meta.env.BASE_URL || '/';
  const appIconUrl = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}app-icon.png`;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 pb-24">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200 border no-print ${
            toastType === 'error'
              ? 'bg-rose-600 text-white border-rose-400'
              : 'bg-emerald-500 text-slate-950 border-emerald-300'
          }`}
        >
          {toastType === 'error' ? <AlertOctagon size={18} /> : <CheckCircle2 size={18} />}
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Dashboard Screen (Hidden in Print Mode) */}
      <div className="no-print">
        {/* Top Banner & Header */}
        <header className="bg-slate-900/90 border-b border-slate-800 sticky top-0 z-30 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Title & Badge */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl overflow-hidden border border-amber-500/30 shadow-lg shadow-amber-500/20 shrink-0 bg-slate-900 relative">
                  <img
                    src={appIconUrl}
                    alt="لوگوی سامانه کپسول‌های اطفاء حریق"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-base sm:text-lg font-black text-white tracking-tight">
                      سامانه هوشمند مدیریت و پایش کپسول‌های اطفاء حریق
                    </h1>
                    <span className="bg-amber-500/20 text-amber-300 text-[11px] font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                      نسخه HSE کارخانه
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    پایش تاریخ شارژ مجدد، وضعیت سلامت فنی و موقعیت مکانی کپسول‌های آتش‌نشانی (همگام‌سازی سرور مرکزی)
                  </p>
                </div>
              </div>

              {/* Quick Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Reference Date Control */}
                <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-800 text-xs">
                  <Calendar size={13} className="text-amber-400" />
                  <span className="text-slate-400 text-[11px]">مبنای پایش:</span>
                  {isEditingRefDate ? (
                    <input
                      type="text"
                      value={referenceDate}
                      onChange={(e) => setReferenceDate(e.target.value)}
                      onBlur={() => setIsEditingRefDate(false)}
                      className="w-24 bg-slate-900 border border-amber-500 px-1.5 py-0.5 text-xs text-amber-300 font-mono rounded"
                      autoFocus
                    />
                  ) : (
                    <button
                      onClick={() => setIsEditingRefDate(true)}
                      className="font-mono font-bold text-amber-300 hover:underline"
                      title="کلیک برای تغییر تاریخ مبنای هشدارها"
                    >
                      {toPersianDigits(referenceDate)}
                    </button>
                  )}
                </div>

                {/* Add New Extinguisher Button */}
                <button
                  id="header-add-extinguisher-btn"
                  onClick={() => {
                    setActiveExtinguisher(null);
                    setIsAddEditOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20 active:scale-95"
                >
                  <PlusCircle size={15} />
                  <span>افزودن کپسول</span>
                </button>

                {/* Official HSE Report Button */}
                <button
                  id="header-hse-report-btn"
                  onClick={() => setIsPrintReportOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs flex items-center gap-1.5 transition-all border border-slate-700"
                  title="مشاهده و چاپ گزارش رسمی تمام کپسول‌ها"
                >
                  <Printer size={15} className="text-emerald-400" />
                  <span>گزارش جامع HSE</span>
                </button>

                {/* Action Required PDF Report Button */}
                <button
                  id="header-action-pdf-report-btn"
                  onClick={() => setIsActionReportOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-rose-950/40 border border-rose-500/30 active:scale-95"
                  title="فهرست رسمی کپسول‌هایی که باید جمع‌آوری و برای شارژ مجدد ارسال شوند"
                >
                  <Printer size={15} />
                  <span>لیست جمع‌آوری و شارژ ({toPersianDigits(stats.expired + stats.expiringSoon)})</span>
                </button>

                {/* Excel Export Button */}
                <button
                  id="header-excel-export-btn"
                  onClick={handleExportFullExcel}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs flex items-center gap-1.5 transition-all border border-slate-700"
                >
                  <FileSpreadsheet size={15} className="text-sky-400" />
                  <span className="hidden sm:inline">خروجی اکسل</span>
                </button>

                {/* Manual Notification Trigger Button */}
                <button
                  id="header-notification-btn"
                  onClick={async () => {
                    const res = await checkExpiredAndNotifyHse(extinguishers, referenceDate);
                    showToast(res.message);
                  }}
                  title="بررسی کپسول‌های منقضی و تست اعلان مرورگر"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 border border-slate-700 transition-all relative"
                >
                  {stats.expired > 0 ? (
                    <BellRing size={15} className="text-rose-400 animate-pulse" />
                  ) : (
                    <Bell size={15} />
                  )}
                  {stats.expired > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-slate-900 animate-ping" />
                  )}
                </button>

                {/* Reset Initial Data Button */}
                <button
                  id="header-reset-btn"
                  onClick={handleResetToInitial}
                  title="بازنشانی به داده‌های اولیه کارخانه (۱۲۳ کپسول)"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition-all"
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-800/80 overflow-x-auto">
              <button
                id="tab-dashboard"
                onClick={() => setActiveTab('dashboard')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
                  activeTab === 'dashboard'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <LayoutDashboard size={15} />
                <span>داشبورد و جدول جامع کپسول‌ها</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    activeTab === 'dashboard'
                      ? 'bg-slate-950/20 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {toPersianDigits(extinguishers.length)}
                </span>
              </button>

              <button
                id="tab-alerts"
                onClick={() => setActiveTab('alerts')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
                  activeTab === 'alerts'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <AlertTriangle size={15} className={activeTab === 'alerts' ? 'text-slate-950' : 'text-amber-400'} />
                <span>هشدارهای انقضا و شارژ مجدد</span>
                {(stats.expired > 0 || stats.expiringSoon > 0) && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white animate-pulse">
                    {toPersianDigits(stats.expired + stats.expiringSoon)}
                  </span>
                )}
              </button>

              <button
                id="tab-zones"
                onClick={() => setActiveTab('zones')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
                  activeTab === 'zones'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <Layers size={15} />
                <span>نقشه و ساختار زون‌ها</span>
              </button>

              <button
                id="tab-analytics"
                onClick={() => setActiveTab('analytics')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
                  activeTab === 'analytics'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                <BarChart3 size={15} />
                <span>تحلیل آماری و نمودارها</span>
              </button>
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {isLoading ? (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
              <RefreshCw size={28} className="text-amber-400 animate-spin" />
              <p className="text-sm font-medium text-slate-300">
                در حال دریافت اطلاعات کپسول‌ها و سوابق بازرسی از سرور مرکزی...
              </p>
            </div>
          ) : loadError ? (
            <div className="bg-rose-950/40 border border-rose-700/60 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AlertOctagon size={24} className="text-rose-400 shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-rose-200">خطا در دریافت داده‌ها از سرور</h2>
                  <p className="text-xs text-rose-300/80 mt-0.5">{loadError}</p>
                </div>
              </div>
              <button
                onClick={loadExtinguishers}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2"
              >
                <RefreshCw size={14} />
                <span>تلاش مجدد</span>
              </button>
            </div>
          ) : (
            <>
              {/* Automatic HSE Expiration Alert & Browser Notification on Load */}
              <HseNotificationAlert
                extinguishers={extinguishers}
                referenceDate={referenceDate}
                onViewExpiredList={() => setActiveTab('alerts')}
              />

              {/* KPI Metric Cards */}
              <section id="kpi-metrics-grid" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 text-xs block font-medium">کل کپسول‌ها</span>
                    <span className="text-2xl font-black font-mono text-white mt-1 block">
                      {toPersianDigits(stats.total)}
                    </span>
                    <span className="text-[10px] text-slate-500">پوشش کامل کارخانه</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                    <Flame size={20} />
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-emerald-900/40 rounded-2xl p-4 shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-emerald-400 text-xs block font-semibold">آماده بکار و سالم</span>
                    <span className="text-2xl font-black font-mono text-emerald-300 mt-1 block">
                      {toPersianDigits(stats.healthyAndValid)}
                    </span>
                    <span className="text-[10px] text-emerald-500/80">فشار و اعتبار استاندارد</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-800/60 flex items-center justify-center text-emerald-300">
                    <ShieldCheck size={20} />
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-amber-900/40 rounded-2xl p-4 shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-amber-400 text-xs block font-semibold">در آستانه انقضا</span>
                    <span className="text-2xl font-black font-mono text-amber-300 mt-1 block">
                      {toPersianDigits(stats.expiringSoon)}
                    </span>
                    <span className="text-[10px] text-amber-500/80">کمتر از ۳۰ روز مهلت</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-950/60 border border-amber-800/60 flex items-center justify-center text-amber-300">
                    <AlertTriangle size={20} />
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-rose-900/40 rounded-2xl p-4 shadow-md flex items-center justify-between">
                  <div>
                    <span className="text-rose-400 text-xs block font-semibold">منقضی شده (فوری)</span>
                    <span className="text-2xl font-black font-mono text-rose-300 mt-1 block">
                      {toPersianDigits(stats.expired)}
                    </span>
                    <span className="text-[10px] text-rose-500/80">نیازمند شارژ فوری</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-rose-950/60 border border-rose-800/60 flex items-center justify-center text-rose-300">
                    <AlertOctagon size={20} />
                  </div>
                </div>

                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-md flex items-center justify-between col-span-2 sm:col-span-1">
                  <div>
                    <span className="text-slate-400 text-xs block font-medium">اسقاط / غیرفعال</span>
                    <span className="text-2xl font-black font-mono text-slate-300 mt-1 block">
                      {toPersianDigits(stats.scrapped)}
                    </span>
                    <span className="text-[10px] text-slate-500">نیازمند جایگزینی</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400">
                    <Trash2 size={20} />
                  </div>
                </div>
              </section>

              {/* Tab 1: Dashboard */}
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  {(stats.expired > 0 || stats.expiringSoon > 0) && (
                    <ExpiringListDashboard
                      extinguishers={extinguishers}
                      currentReferenceDate={referenceDate}
                      onQuickRecharge={(item) => {
                        setActiveExtinguisher(item);
                        setIsRechargeOpen(true);
                      }}
                      onInspect={(item) => {
                        setActiveExtinguisher(item);
                        setIsInspectionOpen(true);
                      }}
                      onSelectExtinguisher={(item) => {
                        setActiveExtinguisher(item);
                        setIsAddEditOpen(true);
                      }}
                      onOpenActionReport={() => setIsActionReportOpen(true)}
                    />
                  )}

                  <div className="bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
                    <span className="text-xs text-slate-400 font-semibold mb-2 block">
                      فیلتر سریع بر اساس زون و بخش‌های کارخانه:
                    </span>
                    <ZonePills
                      extinguishers={extinguishers}
                      selectedZone={selectedZone}
                      onSelectZone={setSelectedZone}
                    />
                  </div>

                  <ExtinguisherTable
                    extinguishers={extinguishers}
                    selectedIds={selectedIds}
                    onToggleSelect={toggleSelectId}
                    onSelectAll={handleSelectAll}
                    onQuickRecharge={(item) => {
                      setActiveExtinguisher(item);
                      setIsRechargeOpen(true);
                    }}
                    onInspect={(item) => {
                      setActiveExtinguisher(item);
                      setIsInspectionOpen(true);
                    }}
                    onEdit={(item) => {
                      setActiveExtinguisher(item);
                      setIsAddEditOpen(true);
                    }}
                    onPrintQr={(item) => {
                      setActiveExtinguisher(item);
                      setIsQrOpen(true);
                    }}
                    onDelete={handleDeleteSingle}
                    referenceDate={referenceDate}
                    selectedZone={selectedZone}
                    onSelectZone={setSelectedZone}
                  />
                </div>
              )}

              {/* Tab 2: Alerts */}
              {activeTab === 'alerts' && (
                <div className="space-y-6">
                  <div className="bg-gradient-to-r from-rose-950/70 via-slate-900 to-amber-950/60 p-4 sm:p-5 rounded-2xl border border-rose-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0 shadow-inner">
                        <Printer size={22} />
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                          دستور کار و صورت‌جلسه جمع‌آوری کپسول‌های ارسالی برای شارژ مجدد
                          <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            قالب رسمی افسر ایمنی
                          </span>
                        </h3>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          فهرست دقیق کپسول‌های منقضی شده و در آستانه انقضا (زیر ۳۰ روز) جهت جمع‌آوری، هماهنگی پیمانکار شارژ و صدور برگه خروج کارخانه.
                        </p>
                      </div>
                    </div>
                    <button
                      id="alerts-tab-open-action-pdf-btn"
                      onClick={() => setIsActionReportOpen(true)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-950/60 transition-all shrink-0 active:scale-95"
                    >
                      <Printer size={15} />
                      <span>مشاهده و چاپ لیست ارسالی شارژ</span>
                    </button>
                  </div>

                  <ExpiringListDashboard
                    extinguishers={extinguishers}
                    currentReferenceDate={referenceDate}
                    onQuickRecharge={(item) => {
                      setActiveExtinguisher(item);
                      setIsRechargeOpen(true);
                    }}
                    onInspect={(item) => {
                      setActiveExtinguisher(item);
                      setIsInspectionOpen(true);
                    }}
                    onSelectExtinguisher={(item) => {
                      setActiveExtinguisher(item);
                      setIsAddEditOpen(true);
                    }}
                    onOpenActionReport={() => setIsActionReportOpen(true)}
                  />
                </div>
              )}

              {/* Tab 3: Factory Zones Map */}
              {activeTab === 'zones' && (
                <FactoryZoneView
                  extinguishers={extinguishers}
                  referenceDate={referenceDate}
                  onSelectZone={(zone) => {
                    setSelectedZone(zone);
                    setActiveTab('dashboard');
                  }}
                  onSelectExtinguisher={(item) => {
                    setActiveExtinguisher(item);
                    setIsAddEditOpen(true);
                  }}
                />
              )}

              {/* Tab 4: Analytics */}
              {activeTab === 'analytics' && (
                <AnalyticsView
                  extinguishers={extinguishers}
                  referenceDate={referenceDate}
                />
              )}
            </>
          )}
        </div>

        {/* Multi-Selection Floating Actions Bar */}
        <BatchActionsBar
          selectedCount={selectedIds.length}
          onClearSelection={() => setSelectedIds([])}
          onOpenBulkRecharge={() => setIsBulkRechargeOpen(true)}
          onOpenBulkHealth={() => setIsBulkHealthOpen(true)}
          onBulkDelete={handleBulkDelete}
        />
      </div>

      {/* Confirmation Dialog */}
      {confirmState && (
        <ConfirmDialog
          isOpen={confirmState.isOpen}
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          variant={confirmState.variant}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}

      {/* Modals */}
      <AddEditModal
        extinguisher={activeExtinguisher}
        isOpen={isAddEditOpen}
        onClose={() => {
          setIsAddEditOpen(false);
          setActiveExtinguisher(null);
        }}
        onSave={handleSaveExtinguisher}
        existingCount={extinguishers.length}
      />

      <InspectionModal
        extinguisher={activeExtinguisher}
        isOpen={isInspectionOpen}
        onClose={() => {
          setIsInspectionOpen(false);
          setActiveExtinguisher(null);
        }}
        onSaveInspection={handleSaveInspection}
      />

      <RechargeModal
        extinguisher={activeExtinguisher}
        isOpen={isRechargeOpen}
        onClose={() => {
          setIsRechargeOpen(false);
          setActiveExtinguisher(null);
        }}
        onSaveRecharge={handleSaveRecharge}
      />

      <QrTagModal
        extinguisher={activeExtinguisher}
        isOpen={isQrOpen}
        onClose={() => {
          setIsQrOpen(false);
          setActiveExtinguisher(null);
        }}
      />

      <PrintReportModal
        extinguishers={extinguishers}
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        referenceDate={referenceDate}
      />

      <ActionRequiredReportModal
        extinguishers={extinguishers}
        isOpen={isActionReportOpen}
        onClose={() => setIsActionReportOpen(false)}
        referenceDate={referenceDate}
      />

      <BulkRechargeModal
        isOpen={isBulkRechargeOpen}
        onClose={() => setIsBulkRechargeOpen(false)}
        selectedCount={selectedIds.length}
        onConfirmBulkRecharge={handleConfirmBulkRecharge}
      />

      <BulkHealthModal
        isOpen={isBulkHealthOpen}
        onClose={() => setIsBulkHealthOpen(false)}
        selectedCount={selectedIds.length}
        onConfirmBulkHealth={handleConfirmBulkHealth}
      />
    </main>
  );
}
