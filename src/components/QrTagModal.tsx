
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { FireExtinguisher } from '@/types/extinguisher';
import { toPersianDigits, formatPersianDateFull } from '@/lib/persianDate';
import { Printer, X, ShieldAlert, CheckCircle2, Flame, MapPin, Building, Calendar } from 'lucide-react';

interface Props {
  extinguisher: FireExtinguisher | null;
  isOpen: boolean;
  onClose: () => void;
}

export const QrTagModal: React.FC<Props> = ({ extinguisher, isOpen, onClose }) => {
  if (!isOpen || !extinguisher) return null;

  const handlePrint = () => {
    window.print();
  };

  const qrData = JSON.stringify({
    code: extinguisher.code,
    location: extinguisher.location,
    type: extinguisher.typeRaw,
    lastCharge: extinguisher.lastChargeDate,
    nextRecharge: extinguisher.nextRechargeDate,
    health: extinguisher.healthStatus,
    id: extinguisher.id,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Controls (Hidden in Print) */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between no-print bg-slate-900">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm text-white">
              برچسب شناسنامه استاندارد کپسول اطفاء حریق
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              id="print-qr-btn"
              className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 hover:bg-amber-300"
            >
              <Printer size={14} />
              <span>چاپ برچسب (Print)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Identification Tag Card */}
        <div className="p-6 bg-slate-950 flex justify-center items-center">
          <div
            id="printable-tag"
            className="w-full max-w-sm bg-white text-slate-900 p-5 rounded-xl border-2 border-red-600 shadow-md font-sans print:shadow-none print:border-red-600 print:w-full print:m-0"
            dir="rtl"
          >
            {/* Top Red Header */}
            <div className="bg-red-600 text-white text-center py-2 px-3 rounded-lg mb-3">
              <h3 className="text-sm font-black tracking-wide">شناسنامه کپسول اطفاء حریق</h3>
              <p className="text-[10px] text-red-100 font-medium">واحد بهداشت، ایمنی و محیط زیست (HSE)</p>
            </div>

            {/* Code and QR Section */}
            <div className="flex items-center justify-between gap-3 border-b-2 border-slate-200 pb-3 mb-3">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-500 font-semibold block">کد شناسایی:</span>
                <span className="text-3xl font-black text-red-600 font-mono tracking-tight">
                  {toPersianDigits(extinguisher.code)}
                </span>
                <span className="text-[11px] text-slate-600 block">ردیف سامانه: {toPersianDigits(extinguisher.row)}</span>
              </div>

              <div className="p-1.5 border border-slate-300 rounded-lg bg-white flex flex-col items-center">
                <QRCodeSVG value={qrData} size={78} level="M" />
                <span className="text-[9px] text-slate-500 mt-1 font-mono">SCAN TO CHECK</span>
              </div>
            </div>

            {/* Info Grid */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-semibold">محل استقرار:</span>
                <span className="font-bold text-slate-900 text-left max-w-[200px] truncate">{extinguisher.location}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-semibold">زون کارخانه:</span>
                <span className="font-medium text-slate-800">{extinguisher.zone}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-semibold">نوع و ظرفیت:</span>
                <span className="font-bold text-red-700">{extinguisher.typeRaw}</span>
              </div>

              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500 font-semibold">تاریخ آخرین شارژ:</span>
                <span className="font-mono font-bold text-slate-900">{toPersianDigits(extinguisher.lastChargeDate)}</span>
              </div>

              {/* Next Recharge Date Highlight */}
              <div className="flex justify-between items-center py-1.5 px-2 bg-amber-50 rounded-lg border border-amber-200">
                <span className="text-amber-900 font-bold text-xs">تاریخ شارژ مجدد:</span>
                <span className="font-mono font-black text-sm text-red-700">
                  {toPersianDigits(extinguisher.nextRechargeDate)}
                </span>
              </div>
            </div>

            {/* Warning Footer */}
            <div className="mt-4 pt-2 border-t-2 border-dashed border-slate-300 text-center text-[10px] text-slate-500">
              <p>در صورت افت فشار، مخدوش بودن پلمپ یا آسیب، سریعاً به واحد HSE اطلاع دهید.</p>
              <p className="font-mono text-[9px] text-slate-400 mt-0.5">SERIAL: {extinguisher.serialNumber || `FE-${extinguisher.code}`}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
