
import React, { useState } from 'react';
import { FireExtinguisher } from '@/types/extinguisher';
import { toPersianDigits, getCurrentPersianDate, getExpirationStatus } from '@/lib/persianDate';
import { 
  Printer, 
  X, 
  Download, 
  AlertOctagon, 
  AlertTriangle, 
  Flame, 
  ShieldAlert,
  FileDown,
  CheckCircle2,
  Truck
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface Props {
  extinguishers: FireExtinguisher[];
  isOpen: boolean;
  onClose: () => void;
  referenceDate: string;
}

export const ActionRequiredReportModal: React.FC<Props> = ({
  extinguishers,
  isOpen,
  onClose,
  referenceDate,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'expired' | 'under30'>('all');

  if (!isOpen) return null;

  // STRICT FILTERING: Only extinguishers that MUST be collected and sent for recharge!
  // Exclude scrapped extinguishers and any extinguishers with valid dates > 30 days
  const actionItems = extinguishers
    .filter((e) => !e.isScrapped && e.healthStatus !== 'scrapped')
    .map((e) => {
      const exp = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
      const isExpired = exp.state === 'expired';
      const isExpiringSoon = exp.state === 'expiring_soon';
      const isPressureLow = e.healthStatus === 'pressure_low';
      const isNeedsRecharge = e.healthStatus === 'needs_recharge';

      const needsRechargeNow = isExpired || isExpiringSoon || isPressureLow || isNeedsRecharge;

      let urgencyText = '';
      let urgencyColor: 'red' | 'amber' = 'amber';
      let dispatchReason = '';

      if (isExpired) {
        urgencyText = `منقضی شده (${toPersianDigits(Math.abs(exp.daysRemaining || 0))} روز گذشته)`;
        urgencyColor = 'red';
        dispatchReason = 'شارژ فوری به علت اتمام تاریخ اعتبار سالانه (خارج از استاندارد)';
      } else if (isExpiringSoon) {
        urgencyText = `در آستانه انقضا (${toPersianDigits(exp.daysRemaining || 0)} روز مانده)`;
        urgencyColor = 'amber';
        dispatchReason = 'شارژ پیشگیرانه به منظور جلوگیری از توقف پوشش ایمنی در ماه آینده';
      } else if (isPressureLow) {
        urgencyText = 'افت فشار مانومتر';
        urgencyColor = 'red';
        dispatchReason = 'تست نشتی، آب‌بندی والف و شارژ مجدد گاز نیتروژن';
      } else if (isNeedsRecharge) {
        urgencyText = 'نیازمند شارژ فوری';
        urgencyColor = 'red';
        dispatchReason = e.healthDescription || 'تخلیه در عملیات / بازرسی فنی';
      }

      return {
        item: e,
        status: exp,
        needsRechargeNow,
        isExpired,
        isExpiringSoon,
        urgencyText,
        urgencyColor,
        dispatchReason,
      };
    })
    .filter((entry) => entry.needsRechargeNow);

  // Sort: Overdue items first (most overdue on top), then nearest due date
  actionItems.sort((a, b) => {
    const daysA = a.status.daysRemaining ?? 9999;
    const daysB = b.status.daysRemaining ?? 9999;
    return daysA - daysB;
  });

  // Calculate statistics
  const totalCount = actionItems.length;
  const expiredCount = actionItems.filter((i) => i.isExpired).length;
  const under30Count = actionItems.filter((i) => i.isExpiringSoon).length;
  const powderCount = actionItems.filter((i) => i.item.category === 'powder').length;
  const co2Count = actionItems.filter((i) => i.item.category === 'co2').length;
  const otherCount = totalCount - powderCount - co2Count;

  // Filtered view
  const displayedItems = actionItems.filter((entry) => {
    if (filterType === 'expired') return entry.isExpired;
    if (filterType === 'under30') return entry.isExpiringSoon;
    return true;
  });

  // Isolated, clean, multi-page print function
  const handlePrint = () => {
    const printElement = document.getElementById('printable-action-report-content');
    if (!printElement) {
      window.print();
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.top = '-9999px';
    iframe.style.left = '-9999px';
    iframe.style.width = '1000px';
    iframe.style.height = '1000px';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="utf-8">
        <title>صورت‌جلسه و فهرست کپسول‌های جمع‌آوری و ارسال جهت شارژ مجدد</title>
        <style>
          @page {
            size: A4 portrait;
            margin: 10mm 8mm 12mm 8mm;
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            font-family: 'Vazirmatn', Tahoma, 'Segoe UI', sans-serif;
            background: #ffffff !important;
            color: #0f172a !important;
            margin: 0;
            padding: 8px;
            direction: rtl;
          }
          .header-box {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 12px;
            margin-bottom: 14px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .header-title {
            font-size: 16px;
            font-weight: 900;
            color: #0f172a;
            margin: 0 0 4px 0;
          }
          .header-sub {
            font-size: 11px;
            color: #475569;
            margin: 0;
          }
          .meta-box {
            text-align: left;
            font-size: 11px;
            font-family: monospace, Tahoma;
            line-height: 1.5;
          }
          .stats-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 14px;
            text-align: center;
            font-size: 11px;
          }
          .stat-card {
            padding: 8px;
            border-radius: 6px;
            border: 1px solid #cbd5e1;
            background: #f8fafc;
          }
          .stat-card.red {
            border-color: #fca5a5;
            background: #fef2f2;
            color: #991b1b;
          }
          .stat-card.amber {
            border-color: #fcd34d;
            background: #fffbeb;
            color: #92400e;
          }
          .stat-num {
            display: block;
            font-size: 15px;
            font-weight: 900;
            font-family: monospace, Tahoma;
            margin-top: 2px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
          }
          th, td {
            border: 1px solid #94a3b8;
            padding: 5px 6px;
            text-align: right;
          }
          th {
            background-color: #e2e8f0 !important;
            font-weight: bold;
            color: #0f172a;
          }
          .text-center { text-align: center; }
          .font-mono { font-family: monospace, Tahoma; }
          .font-bold { font-weight: bold; }
          .bg-red-row { background-color: #fef2f2 !important; }
          .bg-amber-row { background-color: #fffbeb !important; }
          .badge-red {
            background-color: #fee2e2 !important;
            color: #991b1b !important;
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: bold;
            font-size: 9.5px;
            display: inline-block;
          }
          .badge-amber {
            background-color: #fef3c7 !important;
            color: #92400e !important;
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: bold;
            font-size: 9.5px;
            display: inline-block;
          }
          .instructions {
            margin-top: 14px;
            padding: 8px 12px;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            font-size: 10px;
            color: #334155;
            page-break-inside: avoid;
          }
          .instructions h4 {
            margin: 0 0 4px 0;
            font-weight: bold;
            color: #0f172a;
          }
          .instructions ol {
            margin: 0;
            padding-right: 18px;
          }
          .signatures {
            margin-top: 24px;
            padding-top: 10px;
            border-top: 2px solid #64748b;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            text-align: center;
            font-size: 10.5px;
            page-break-inside: avoid;
          }
          .sig-block {
            padding: 0 4px;
          }
          .sig-role {
            font-weight: bold;
            color: #0f172a;
            margin-bottom: 35px;
          }
          .sig-sub {
            font-size: 9px;
            color: #64748b;
          }
          tr {
            page-break-inside: avoid;
            break-inside: avoid;
          }
        </style>
      </head>
      <body>
        ${printElement.innerHTML}
      </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Iframe print error', err);
        window.print();
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 3000);
      }
    }, 300);
  };

  // Download standalone offline printable HTML document
  const handleDownloadHtmlDoc = () => {
    const printElement = document.getElementById('printable-action-report-content');
    if (!printElement) return;

    const fullHtml = `<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="utf-8">
  <title>فهرست کپسول‌های ارسالی برای شارژ - ${toPersianDigits(getCurrentPersianDate())}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm 8mm 12mm 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: 'Vazirmatn', Tahoma, sans-serif; background: #fff; color: #0f172a; margin: 0; padding: 12px; direction: rtl; }
    .header-box { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; }
    .header-title { font-size: 16px; font-weight: 900; margin: 0 0 4px 0; }
    .header-sub { font-size: 11px; color: #475569; margin: 0; }
    .meta-box { text-align: left; font-size: 11px; font-family: monospace, Tahoma; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; text-align: center; font-size: 11px; }
    .stat-card { padding: 8px; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; }
    .stat-card.red { border-color: #fca5a5; background: #fef2f2; color: #991b1b; }
    .stat-card.amber { border-color: #fcd34d; background: #fffbeb; color: #92400e; }
    .stat-num { display: block; font-size: 15px; font-weight: 900; font-family: monospace, Tahoma; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
    th, td { border: 1px solid #94a3b8; padding: 6px 8px; text-align: right; }
    th { background-color: #e2e8f0 !important; font-weight: bold; }
    .text-center { text-align: center; }
    .font-mono { font-family: monospace, Tahoma; }
    .font-bold { font-weight: bold; }
    .badge-red { background-color: #fee2e2; color: #991b1b; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 9.5px; display: inline-block; }
    .badge-amber { background-color: #fef3c7; color: #92400e; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 9.5px; display: inline-block; }
    .instructions { margin-top: 14px; padding: 8px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 10px; color: #334155; }
    .signatures { margin-top: 24px; padding-top: 10px; border-top: 2px solid #64748b; display: grid; grid-template-columns: repeat(4, 1fr); text-align: center; font-size: 10.5px; }
    .sig-role { font-weight: bold; margin-bottom: 35px; }
    .sig-sub { font-size: 9px; color: #64748b; }
  </style>
  <script>
    window.onload = function() {
      // Auto-trigger print when opened
      setTimeout(function() { window.print(); }, 500);
    };
  </script>
</head>
<body>
  ${printElement.innerHTML}
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `دستور_کار_شارژ_کپسول‌ها_${toPersianDigits(getCurrentPersianDate()).replace(/\//g, '-')}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export to Excel for the recharging contractor
  const handleExportExcel = () => {
    const data = displayedItems.map(({ item, status, urgencyText, dispatchReason }, index) => ({
      'ردیف': index + 1,
      'کد کپسول': item.code,
      'جایگاه / محل قرارگیری': item.location,
      'زون کارخانه': item.zone,
      'نوع و ظرفیت کپسول': item.typeRaw,
      'دسته اطفایی': item.category === 'powder' ? 'پودر خشک' : item.category === 'co2' ? 'دی‌اکسید کربن (CO2)' : item.typeRaw,
      'تاریخ آخرین شارژ': item.lastChargeDate,
      'موعد شارژ مجدد': item.nextRechargeDate,
      'وضعیت فوریت': urgencyText,
      'علت و دستور کار شارژ': dispatchReason,
      'شماره سریال بدنه': item.serialNumber || 'فاقد سریال',
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'کپسول‌های ارسالی برای شارژ');
    XLSX.writeFile(
      wb,
      `فهرست_کپسول‌های_ارسالی_شارژ_${toPersianDigits(getCurrentPersianDate()).replace(/\//g, '-')}.xlsx`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md print-modal-overlay">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[94vh] shadow-2xl flex flex-col overflow-hidden print-modal-card">
        
        {/* Modal Controls Bar (Hidden during Print) */}
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 no-print bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <Truck size={18} />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white flex items-center gap-2">
                فهرست کپسول‌های جمع‌آوری و ارسال جهت شارژ مجدد
                <span className="px-2 py-0.5 rounded-full text-[11px] bg-rose-500/20 text-rose-300 font-mono font-bold">
                  {toPersianDigits(totalCount)} کپسول
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                مخصوص افسر ایمنی جهت جمع‌آوری از خطوط، برگه خروج انبار و تحویل به پیمانکار شارژ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
              <button
                onClick={() => setFilterType('all')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  filterType === 'all'
                    ? 'bg-slate-800 text-white font-medium'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                همه ارسالی‌ها ({toPersianDigits(totalCount)})
              </button>
              <button
                onClick={() => setFilterType('expired')}
                className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                  filterType === 'expired'
                    ? 'bg-rose-900 text-rose-200 font-medium'
                    : 'text-rose-400 hover:text-rose-300'
                }`}
              >
                <AlertOctagon size={12} />
                منقضی ({toPersianDigits(expiredCount)})
              </button>
              <button
                onClick={() => setFilterType('under30')}
                className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                  filterType === 'under30'
                    ? 'bg-amber-900 text-amber-200 font-medium'
                    : 'text-amber-400 hover:text-amber-300'
                }`}
              >
                <AlertTriangle size={12} />
                زیر ۳۰ روز ({toPersianDigits(under30Count)})
              </button>
            </div>

            {/* Export Excel Button */}
            <button
              onClick={handleExportExcel}
              id="action-report-excel-btn"
              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-sm"
              title="دانلود فایل اکسل فهرست نیازمند شارژ"
            >
              <Download size={14} />
              <span className="hidden sm:inline">اکسل</span>
            </button>

            {/* Download Printable Standalone HTML */}
            <button
              onClick={handleDownloadHtmlDoc}
              id="action-report-download-html-btn"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium text-xs flex items-center gap-1.5 transition-colors"
              title="دانلود فایل سند مستقل با قابلیت باز شدن و چاپ در همه سیستم‌ها"
            >
              <FileDown size={14} className="text-amber-400" />
              <span className="hidden md:inline">ذخیره سند</span>
            </button>

            {/* Direct Print Button */}
            <button
              onClick={handlePrint}
              id="action-report-print-btn"
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-rose-950/50 active:scale-95"
              title="چاپ فوری یا ذخیره مستقیم به صورت PDF با کیفیت استاندارد"
            >
              <Printer size={15} />
              <span>چاپ مستقیم / PDF</span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="بستن"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Document Body Container */}
        <div className="p-6 md:p-8 bg-white text-slate-900 overflow-y-auto flex-1 font-sans print:p-0 print:overflow-visible print-modal-body">
          <div id="printable-action-report-content">
            
            {/* Official Header */}
            <div className="header-box border-b-2 border-slate-900 pb-3 mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-rose-600 text-white rounded-xl flex items-center justify-center font-bold text-2xl shadow-sm">
                  <Flame size={28} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="header-title text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      دستور کار و صورت‌جلسه جمع‌آوری کپسول‌های اطفاء حریق جهت شارژ مجدد
                    </h1>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                      اولویت: اقدام فوری
                    </span>
                  </div>
                  <p className="header-sub text-xs text-slate-600 font-medium mt-0.5">
                    واحد مهندسی بهداشت، ایمنی و محیط زیست (HSE) • فرم مخصوص افسر ایمنی جهت جمع‌آوری، هماهنگی پیمانکار و صدور حواله خروج
                  </p>
                </div>
              </div>

              <div className="meta-box text-left text-xs space-y-1 font-mono text-slate-800">
                <p><strong>تاریخ صدور:</strong> {toPersianDigits(getCurrentPersianDate())}</p>
                <p><strong>مبنای پایش:</strong> {toPersianDigits(referenceDate)}</p>
                <p><strong>کد فرم:</strong> HSE-DISPATCH-FIRE-102</p>
              </div>
            </div>

            {/* Summary Statistics Box */}
            <div className="stats-grid grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 text-center text-xs">
              <div className="stat-card red p-2.5 bg-rose-50 rounded-lg border border-rose-300">
                <span className="text-rose-800 block text-[11px] font-semibold">منقضی شده (شارژ فوری)</span>
                <span className="stat-num text-lg font-black font-mono text-rose-950">{toPersianDigits(expiredCount)} کپسول</span>
              </div>
              <div className="stat-card amber p-2.5 bg-amber-50 rounded-lg border border-amber-300">
                <span className="text-amber-800 block text-[11px] font-semibold">در آستانه انقضا (زیر ۳۰ روز)</span>
                <span className="stat-num text-lg font-black font-mono text-amber-950">{toPersianDigits(under30Count)} کپسول</span>
              </div>
              <div className="stat-card p-2.5 bg-slate-100 rounded-lg border border-slate-300">
                <span className="text-slate-700 block text-[11px] font-semibold">تفکیک ماده اطفایی</span>
                <span className="stat-num text-xs font-bold text-slate-800 mt-1">
                  پودر: {toPersianDigits(powderCount)} | گاز: {toPersianDigits(co2Count)}
                </span>
              </div>
              <div className="stat-card p-2.5 bg-slate-900 text-white rounded-lg border border-slate-800">
                <span className="text-slate-300 block text-[11px] font-semibold">کل کپسول‌های جمع‌آوری</span>
                <span className="stat-num text-lg font-black font-mono text-amber-300">{toPersianDigits(displayedItems.length)} کپسول</span>
              </div>
            </div>

            {/* Table of Action Items */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-200 text-slate-900 font-bold border-b border-slate-400">
                    <th className="p-2 border border-slate-300 text-center w-8">ردیف</th>
                    <th className="p-2 border border-slate-300 text-center w-12">کد</th>
                    <th className="p-2 border border-slate-300">جایگاه و موقعیت مکانی استقرار</th>
                    <th className="p-2 border border-slate-300">نوع و ظرفیت</th>
                    <th className="p-2 border border-slate-300 text-center">آخرین شارژ</th>
                    <th className="p-2 border border-slate-300 text-center bg-rose-100 font-black">موعد شارژ مجدد</th>
                    <th className="p-2 border border-slate-300 text-center">وضعیت فوریت</th>
                    <th className="p-2 border border-slate-300">علت و دستور کار شارژ</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500 font-medium">
                        در حال حاضر هیچ کپسولی با شرایط فیلتر انتخاب شده نیازمند شارژ فوری نمی‌باشد.
                      </td>
                    </tr>
                  ) : (
                    displayedItems.map(({ item, isExpired, urgencyText, dispatchReason }, idx) => (
                      <tr 
                        key={item.id} 
                        className={`border-b border-slate-200 print-break-inside-avoid ${
                          isExpired ? 'bg-rose-50/50' : 'bg-amber-50/30'
                        }`}
                      >
                        <td className="p-1.5 border border-slate-300 text-center font-mono font-medium">
                          {toPersianDigits(idx + 1)}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-center font-mono font-black text-slate-950">
                          {toPersianDigits(item.code)}
                        </td>
                        <td className="p-1.5 border border-slate-300 font-bold text-slate-900">
                          {item.location}
                          <span className="text-[10px] text-slate-600 block font-normal mt-0.5">
                            زون: {item.zone}
                          </span>
                        </td>
                        <td className="p-1.5 border border-slate-300 font-medium text-slate-800">
                          {item.typeRaw}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-center font-mono text-slate-700">
                          {toPersianDigits(item.lastChargeDate)}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-center font-mono font-black text-rose-950 bg-rose-100/70">
                          {toPersianDigits(item.nextRechargeDate)}
                        </td>
                        <td className="p-1.5 border border-slate-300 text-center font-mono">
                          <span className={isExpired ? 'badge-red' : 'badge-amber'}>
                            {urgencyText}
                          </span>
                        </td>
                        <td className="p-1.5 border border-slate-300 text-xs text-slate-800">
                          {dispatchReason}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Official HSE Dispatch Checklist & Instructions */}
            <div className="instructions mt-4 p-3 bg-slate-50 border border-slate-300 rounded-lg text-xs space-y-1 text-slate-700 print-break-inside-avoid">
              <h4 className="font-bold text-slate-900">دستورالعمل اجرایی افسر ایمنی و بهداشت (HSE Officer):</h4>
              <ol className="list-decimal list-inside space-y-0.5 text-[11px] text-slate-600">
                <li><strong>الزام جایگزینی رزرو:</strong> پیش از باز کردن و خروج هر کدام از کپسول‌های ردیف‌های فوق، باید یک کپسول رزرو دارای شارژ معتبر با ظرفیت مشابه در همان موقعیت نصب گردد تا زون بدون حفاظت حریق نماند.</li>
                <li><strong>بررسی فیزیکی:</strong> قبل از تحویل به راننده پیمانکار شارژ، تعداد و کدهای کپسول‌ها شمارش و روی فرم خروج حراست تطبیق داده شود.</li>
                <li><strong>تعهدات پیمانکار:</strong> شارژ با پودر استاندارد دارای استاندارد ملی ایران، تست هیدروستاتیک مخازن بالای ۵ سال و درج پلمپ و هولوگرام رسمی الزامی است.</li>
              </ol>
            </div>

            {/* 4 Official Signatures & Approvals */}
            <div className="signatures mt-8 pt-4 border-t-2 border-slate-400 grid grid-cols-4 text-center text-xs text-slate-800 print-break-inside-avoid gap-2">
              <div className="sig-block space-y-9">
                <p className="sig-role font-bold">افسر ایمنی و بهداشت (HSE):</p>
                <p className="sig-sub text-[10px] text-slate-500">مسئول جمع‌آوری و ثبت</p>
              </div>
              <div className="sig-block space-y-9">
                <p className="sig-role font-bold">رئیس ایمنی و آتش‌نشانی:</p>
                <p className="sig-sub text-[10px] text-slate-500">تأییدیه فنی و اعزام</p>
              </div>
              <div className="sig-block space-y-9">
                <p className="sig-role font-bold">مدیر تدارکات و انبار:</p>
                <p className="sig-sub text-[10px] text-slate-500">هماهنگی شرکت شارژکننده</p>
              </div>
              <div className="sig-block space-y-9">
                <p className="sig-role font-bold">مدیریت محترم کارخانه / حراست:</p>
                <p className="sig-sub text-[10px] text-slate-500">مجوز خروج از گیت</p>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
};
