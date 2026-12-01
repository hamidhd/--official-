
import React from 'react';
import { FireExtinguisher } from '@/types/extinguisher';
import { toPersianDigits, getCurrentPersianDate, getExpirationStatus } from '@/lib/persianDate';
import { Printer, X, Download, ShieldCheck, Flame } from 'lucide-react';
import * as XLSX from 'xlsx';

interface Props {
  extinguishers: FireExtinguisher[];
  isOpen: boolean;
  onClose: () => void;
  referenceDate: string;
}

export const PrintReportModal: React.FC<Props> = ({
  extinguishers,
  isOpen,
  onClose,
  referenceDate,
}) => {
  if (!isOpen) return null;

  const total = extinguishers.length;
  const healthy = extinguishers.filter(e => e.healthStatus === 'healthy' && !e.isScrapped).length;
  const expired = extinguishers.filter(e => {
    const s = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
    return s.state === 'expired';
  }).length;
  const expiringSoon = extinguishers.filter(e => {
    const s = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
    return s.state === 'expiring_soon';
  }).length;
  const scrapped = extinguishers.filter(e => e.isScrapped || e.healthStatus === 'scrapped').length;

  const handlePrint = () => {
    const printElement = document.getElementById('printable-full-report-content');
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
        <title>گزارش جامع وضعیت کپسول‌های اطفاء حریق</title>
        <style>
          @page { size: A4 portrait; margin: 10mm 8mm 12mm 8mm; }
          * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { font-family: 'Vazirmatn', Tahoma, sans-serif; background: #fff; color: #0f172a; margin: 0; padding: 8px; direction: rtl; }
          table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
          th, td { border: 1px solid #94a3b8; padding: 5px 6px; text-align: right; }
          th { background-color: #e2e8f0 !important; font-weight: bold; }
          .text-center { text-align: center; }
          .font-mono { font-family: monospace, Tahoma; }
          .font-bold { font-weight: bold; }
          tr { page-break-inside: avoid; break-inside: avoid; }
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
      } catch {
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

  const handleExportExcel = () => {
    const data = extinguishers.map((e) => {
      const exp = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
      return {
        'ردیف': e.row,
        'کد کپسول': e.code,
        'جایگاه / محل قرارگیری': e.location,
        'زون کارخانه': e.zone,
        'نوع و مشخصات': e.typeRaw,
        'تاریخ آخرین شارژ': e.lastChargeDate,
        'تاریخ شارژ مجدد': e.nextRechargeDate,
        'وضعیت انقضا': exp.label,
        'روزهای باقیمانده': exp.daysRemaining ?? 'اسقاط/نامشخص',
        'وضعیت سلامت': e.healthDescription || e.healthStatus,
        'یادداشت': e.notes || '',
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'کپسول‌های اطفاء حریق');
    XLSX.writeFile(wb, `گزارش_کپسول‌های_آتش‌نشانی_${toPersianDigits(getCurrentPersianDate()).replace(/\//g, '-')}.xlsx`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md print-modal-overlay">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[92vh] shadow-2xl flex flex-col overflow-hidden print-modal-card">
        {/* Modal Controls (Hidden in Print) */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between no-print bg-slate-900">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="font-bold text-sm text-white">
              پیش‌نمایش گزارش رسمی وضعیت کپسول‌های اطفاء حریق (HSE Report)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download size={14} />
              <span className="hidden sm:inline">خروجی اکسل</span>
            </button>
            <button
              onClick={handlePrint}
              id="print-full-report-btn"
              className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Printer size={14} />
              <span>چاپ رسمی (Print / PDF)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Report Body */}
        <div id="printable-full-report-content" className="p-6 md:p-8 bg-white text-slate-900 overflow-y-auto flex-1 font-sans print:p-0 print:overflow-visible print-modal-body">
          {/* Official Letterhead */}
          <div className="border-b-2 border-slate-900 pb-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-600 text-white rounded-xl flex items-center justify-center font-bold text-2xl shadow-sm">
                <Flame size={28} />
              </div>
              <div>
                <h1 className="text-lg font-black text-slate-900 tracking-tight">
                  گزارش جامع پایش، شارژ مجدد و سلامت کپسول‌های اطفاء حریق
                </h1>
                <p className="text-xs text-slate-600 font-medium">
                  واحد مهندسی بهداشت، ایمنی و محیط زیست (HSE) و آتش‌نشانی صنعتی
                </p>
              </div>
            </div>

            <div className="text-left text-xs space-y-1 font-mono">
              <p><strong>تاریخ گزارش:</strong> {toPersianDigits(getCurrentPersianDate())}</p>
              <p><strong>تاریخ مبنای پایش:</strong> {toPersianDigits(referenceDate)}</p>
              <p><strong>شماره فرم:</strong> HSE-FRM-FIRE-104</p>
            </div>
          </div>

          {/* Statistical Summary Bar */}
          <div className="grid grid-cols-5 gap-3 mb-5 text-center text-xs">
            <div className="p-2.5 bg-slate-100 rounded-lg border border-slate-300">
              <span className="text-slate-500 block text-[11px]">کل کپسول‌ها</span>
              <span className="text-base font-bold font-mono text-slate-900">{toPersianDigits(total)}</span>
            </div>
            <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-300">
              <span className="text-emerald-700 block text-[11px]">سالم و دارای اعتبار</span>
              <span className="text-base font-bold font-mono text-emerald-800">{toPersianDigits(healthy)}</span>
            </div>
            <div className="p-2.5 bg-amber-50 rounded-lg border border-amber-300">
              <span className="text-amber-800 block text-[11px]">در آستانه انقضا</span>
              <span className="text-base font-bold font-mono text-amber-900">{toPersianDigits(expiringSoon)}</span>
            </div>
            <div className="p-2.5 bg-rose-50 rounded-lg border border-rose-300">
              <span className="text-rose-800 block text-[11px]">منقضی شده (فوری)</span>
              <span className="text-base font-bold font-mono text-rose-900">{toPersianDigits(expired)}</span>
            </div>
            <div className="p-2.5 bg-slate-200 rounded-lg border border-slate-400">
              <span className="text-slate-700 block text-[11px]">اسقاط و غیرفعال</span>
              <span className="text-base font-bold font-mono text-slate-800">{toPersianDigits(scrapped)}</span>
            </div>
          </div>

          {/* Table of Extinguishers */}
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-200 text-slate-800 font-bold border-b border-slate-300">
                  <th className="p-2 border border-slate-300 text-center w-8">ردیف</th>
                  <th className="p-2 border border-slate-300 text-center w-10">کد</th>
                  <th className="p-2 border border-slate-300">جایگاه / محل قرارگیری کپسول</th>
                  <th className="p-2 border border-slate-300">نوع کپسول</th>
                  <th className="p-2 border border-slate-300 text-center">تاریخ شارژ</th>
                  <th className="p-2 border border-slate-300 text-center bg-amber-100 font-black">تاریخ شارژ مجدد</th>
                  <th className="p-2 border border-slate-300 text-center">وضعیت انقضا</th>
                  <th className="p-2 border border-slate-300 text-center">وضعیت سلامت</th>
                </tr>
              </thead>
              <tbody>
                {extinguishers.map((e) => {
                  const exp = getExpirationStatus(e.nextRechargeDate, e.isScrapped, referenceDate);
                  return (
                    <tr key={e.id} className="border-b border-slate-200 hover:bg-slate-50 print-break-inside-avoid">
                      <td className="p-1.5 border border-slate-300 text-center font-mono">{toPersianDigits(e.row)}</td>
                      <td className="p-1.5 border border-slate-300 text-center font-mono font-bold">{toPersianDigits(e.code)}</td>
                      <td className="p-1.5 border border-slate-300 font-medium">
                        {e.location}
                        <span className="text-[10px] text-slate-500 block font-normal">{e.zone}</span>
                      </td>
                      <td className="p-1.5 border border-slate-300">{e.typeRaw}</td>
                      <td className="p-1.5 border border-slate-300 text-center font-mono">{toPersianDigits(e.lastChargeDate)}</td>
                      <td className="p-1.5 border border-slate-300 text-center font-mono font-bold bg-amber-50/50">
                        {toPersianDigits(e.nextRechargeDate)}
                      </td>
                      <td className="p-1.5 border border-slate-300 text-center">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          exp.state === 'expired'
                            ? 'bg-rose-100 text-rose-900 border border-rose-300'
                            : exp.state === 'expiring_soon'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}>
                          {exp.label}
                        </span>
                      </td>
                      <td className="p-1.5 border border-slate-300 text-center text-[10px]">
                        {e.isScrapped ? 'اسقاط' : e.healthStatus === 'healthy' ? 'سالم و آماده بکار' : e.healthDescription || 'نیازمند بررسی'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Signatures Footer */}
          <div className="mt-8 pt-6 border-t-2 border-slate-400 grid grid-cols-3 text-center text-xs text-slate-700 print-break-inside-avoid">
            <div className="space-y-12">
              <p className="font-bold">کارشناس بازرسی و ثبت اطلاعات HSE:</p>
              <p className="text-[11px] text-slate-500">امضاء و اثر انگشت</p>
            </div>
            <div className="space-y-12">
              <p className="font-bold">مدیر بهداشت، ایمنی و محیط زیست (HSE):</p>
              <p className="text-[11px] text-slate-500">مهر و امضاء</p>
            </div>
            <div className="space-y-12">
              <p className="font-bold">مدیریت محترم کارخانه و تولید:</p>
              <p className="text-[11px] text-slate-500">جهت رویت و صدور دستور شارژ</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
