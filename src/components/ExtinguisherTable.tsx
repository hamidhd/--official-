
import React, { useState, useMemo } from 'react';
import { FireExtinguisher, HealthStatus, CylinderCategory } from '@/types/extinguisher';
import { HealthBadge } from './HealthBadge';
import { ExpirationBadge } from './ExpirationBadge';
import { getExpirationStatus, toPersianDigits, formatPersianDateFull } from '@/lib/persianDate';
import {
  Search,
  Filter,
  RefreshCw,
  ClipboardCheck,
  Edit,
  Trash2,
  QrCode,
  MapPin,
  ArrowUpDown,
  Download,
  CheckSquare,
  Square,
  AlertOctagon,
  Sparkles,
  Layers,
  ChevronLeft,
  ChevronRight,
  Flame,
  Info
} from 'lucide-react';

interface Props {
  extinguishers: FireExtinguisher[];
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onSelectAll: (all: boolean) => void;
  onQuickRecharge: (item: FireExtinguisher) => void;
  onInspect: (item: FireExtinguisher) => void;
  onEdit: (item: FireExtinguisher) => void;
  onPrintQr: (item: FireExtinguisher) => void;
  onDelete: (item: FireExtinguisher) => void;
  referenceDate: string;
  selectedZone: string;
  onSelectZone: (zone: string) => void;
}

export const ExtinguisherTable: React.FC<Props> = ({
  extinguishers,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  onQuickRecharge,
  onInspect,
  onEdit,
  onPrintQr,
  onDelete,
  referenceDate,
  selectedZone,
  onSelectZone,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [healthFilter, setHealthFilter] = useState<string>('all');
  const [expiryFilter, setExpiryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'row' | 'code' | 'nextDate' | 'health' | 'location'>('row');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Filtering
  const filteredData = useMemo(() => {
    return extinguishers.filter((item) => {
      // Zone filter
      if (selectedZone !== 'all' && item.zone !== selectedZone) {
        return false;
      }

      // Category filter
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }

      // Health filter
      if (healthFilter !== 'all' && item.healthStatus !== healthFilter) {
        return false;
      }

      // Expiry filter
      if (expiryFilter !== 'all') {
        const expStatus = getExpirationStatus(item.nextRechargeDate, item.isScrapped, referenceDate);
        if (expStatus.state !== expiryFilter) {
          return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = item.code.toLowerCase().includes(q) || toPersianDigits(item.code).includes(q);
        const matchLocation = item.location.toLowerCase().includes(q);
        const matchZone = item.zone.toLowerCase().includes(q);
        const matchType = item.typeRaw.toLowerCase().includes(q);
        const matchRow = item.row.toString().includes(q) || toPersianDigits(item.row).includes(q);
        const matchHealth = (item.healthDescription || '').toLowerCase().includes(q);
        const matchDate = item.lastChargeDate.includes(q) || item.nextRechargeDate.includes(q);

        if (!matchCode && !matchLocation && !matchZone && !matchType && !matchRow && !matchHealth && !matchDate) {
          return false;
        }
      }

      return true;
    });
  }, [extinguishers, selectedZone, categoryFilter, healthFilter, expiryFilter, searchQuery, referenceDate]);

  // Sorting
  const sortedData = useMemo(() => {
    const list = [...filteredData];
    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'row') {
        comparison = a.row - b.row;
      } else if (sortBy === 'code') {
        comparison = a.code.localeCompare(b.code, 'fa', { numeric: true });
      } else if (sortBy === 'location') {
        comparison = a.location.localeCompare(b.location, 'fa');
      } else if (sortBy === 'health') {
        comparison = a.healthStatus.localeCompare(b.healthStatus);
      } else if (sortBy === 'nextDate') {
        comparison = a.nextRechargeDate.localeCompare(b.nextRechargeDate);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return list;
  }, [filteredData, sortBy, sortOrder]);

  // Pagination
  const totalPages = pageSize === 9999 ? 1 : Math.ceil(sortedData.length / pageSize);
  const paginatedData = useMemo(() => {
    if (pageSize === 9999) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const toggleSort = (field: 'row' | 'code' | 'nextDate' | 'health' | 'location') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const isAllSelected = paginatedData.length > 0 && paginatedData.every(item => selectedIds.includes(item.id));

  return (
    <div id="extinguisher-table-container" className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          
          {/* Quick Search Input with Location and Code hint */}
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="search-input-fire-extinguishers"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="جستجوی سریع در جایگاه قرارگیری، کد کپسول، نوع (پودر/CO2)، خط تولید یا وضعیت..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pr-11 pl-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white bg-slate-800 px-2 py-0.5 rounded-md"
              >
                پاک کردن
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <select
              id="filter-category-select"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="فیلتر بر اساس نوع کپسول"
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2.5 focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">همه انواع کپسول</option>
              <option value="powder">پودر و گاز</option>
              <option value="co2">دی‌اکسید کربن (CO2)</option>
              <option value="water_gas">آب و گاز</option>
              <option value="foam">فوم</option>
            </select>

            {/* Health Filter */}
            <select
              id="filter-health-select"
              value={healthFilter}
              onChange={(e) => {
                setHealthFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="فیلتر بر اساس وضعیت سلامت"
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2.5 focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">همه وضعیت‌های سلامت</option>
              <option value="healthy">سالم و آماده بکار</option>
              <option value="needs_recharge">نیازمند شارژ</option>
              <option value="pressure_low">افت فشار مانومتر</option>
              <option value="needs_service">نیازمند سرویس فنی</option>
              <option value="damaged">آسیب‌دیدگی فیزیکی</option>
              <option value="scrapped">اسقاط / غیرقابل استفاده</option>
            </select>

            {/* Expiry Filter */}
            <select
              id="filter-expiry-select"
              value={expiryFilter}
              onChange={(e) => {
                setExpiryFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="فیلتر بر اساس وضعیت اعتبار و انقضا"
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2.5 focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">همه وضعیت‌های انقضا</option>
              <option value="expired">منقضی شده (فوری)</option>
              <option value="expiring_soon">در آستانه انقضا (&lt; ۳۰ روز)</option>
              <option value="expiring_medium">موعد نزدیک (&lt; ۶۰ روز)</option>
              <option value="valid">معتبر و فعال</option>
              <option value="scrapped">اسقاط</option>
            </select>

            {/* Page Size */}
            <select
              id="page-size-select"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              aria-label="تعداد در هر صفحه"
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2.5 focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value={25}>۲۵ در صفحه</option>
              <option value={50}>۵۰ در صفحه</option>
              <option value={100}>۱۰۰ در صفحه</option>
              <option value={9999}>نمایش همه (۱۲۳)</option>
            </select>
          </div>
        </div>

        {/* Results summary & Active filters */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-800/80 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>
              نمایش <strong className="text-amber-400 font-mono">{toPersianDigits(sortedData.length)}</strong> کپسول از مجموع{' '}
              <strong className="text-white font-mono">{toPersianDigits(extinguishers.length)}</strong> مورد
            </span>
            {(categoryFilter !== 'all' || healthFilter !== 'all' || expiryFilter !== 'all' || searchQuery || selectedZone !== 'all') && (
              <button
                onClick={() => {
                  setCategoryFilter('all');
                  setHealthFilter('all');
                  setExpiryFilter('all');
                  setSearchQuery('');
                  onSelectZone('all');
                }}
                className="text-amber-400 hover:text-amber-300 underline mr-2"
              >
                بازنشانی همه فیلترها
              </button>
            )}
          </div>
          <span className="hidden sm:inline text-slate-500 text-[11px]">
            تاریخ مبنای پایش سیستم: {toPersianDigits(referenceDate)}
          </span>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="bg-slate-950/90 text-slate-400 text-xs uppercase border-b border-slate-800">
                <th className="py-3.5 px-3 text-center w-10">
                  <button
                    onClick={() => onSelectAll(!isAllSelected)}
                    className="text-slate-400 hover:text-white"
                    title={isAllSelected ? 'لغو انتخاب همه' : 'انتخاب همه در این صفحه'}
                  >
                    {isAllSelected ? (
                      <CheckSquare className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3.5 px-3 text-center w-16 cursor-pointer hover:text-white" onClick={() => toggleSort('row')}>
                  <div className="flex items-center justify-center gap-1">
                    <span>ردیف</span>
                    <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="py-3.5 px-3 text-center w-16 cursor-pointer hover:text-white" onClick={() => toggleSort('code')}>
                  <div className="flex items-center justify-center gap-1">
                    <span>کد</span>
                    <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="py-3.5 px-4 cursor-pointer hover:text-white min-w-[200px]" onClick={() => toggleSort('location')}>
                  <div className="flex items-center gap-1">
                    <MapPin size={13} className="text-amber-400" />
                    <span className="font-bold text-slate-200">جایگاه / محل قرارگیری کپسول</span>
                    <ArrowUpDown size={12} />
                  </div>
                </th>
                <th className="py-3.5 px-3 min-w-[130px]">نوع و ظرفیت</th>
                <th className="py-3.5 px-3 text-center min-w-[110px]">تاریخ آخرین شارژ</th>
                
                {/* Specific Next Recharge Date Column requested by user */}
                <th className="py-3.5 px-3 text-center cursor-pointer hover:text-white min-w-[140px] bg-amber-950/20" onClick={() => toggleSort('nextDate')}>
                  <div className="flex items-center justify-center gap-1 text-amber-400 font-bold">
                    <span>تاریخ شارژ مجدد</span>
                    <ArrowUpDown size={12} />
                  </div>
                </th>
                
                <th className="py-3.5 px-3 text-center min-w-[150px]">وضعیت انقضا / هشدار</th>
                
                {/* Health Status Column requested by user */}
                <th className="py-3.5 px-3 text-center cursor-pointer hover:text-white min-w-[160px]" onClick={() => toggleSort('health')}>
                  <div className="flex items-center justify-center gap-1 font-bold text-slate-200">
                    <span>وضعیت سلامت کپسول</span>
                    <ArrowUpDown size={12} />
                  </div>
                </th>
                
                <th className="py-3.5 px-4 text-center min-w-[170px]">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    هیچ کپسولی با مشخصات وارد شده یافت نشد.
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  const expStatus = getExpirationStatus(item.nextRechargeDate, item.isScrapped, referenceDate);
                  const isCritical = expStatus.state === 'expired';
                  const isWarning = expStatus.state === 'expiring_soon';

                  return (
                    <tr
                      key={item.id}
                      id={`row-extinguisher-${item.code}`}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        isSelected ? 'bg-amber-500/10' : ''
                      } ${isCritical ? 'bg-rose-950/20' : isWarning ? 'bg-amber-950/15' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => onToggleSelect(item.id)}
                          className="text-slate-400 hover:text-amber-400"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Row */}
                      <td className="py-3 px-3 text-center font-mono text-xs text-slate-400">
                        {toPersianDigits(item.row)}
                      </td>

                      {/* Code */}
                      <td className="py-3 px-3 text-center">
                        <span className="font-mono font-bold text-xs bg-slate-950 text-amber-300 px-2 py-1 rounded-md border border-slate-800 shadow-sm inline-block">
                          {toPersianDigits(item.code)}
                        </span>
                      </td>

                      {/* Location & Placement */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-white group-hover:text-amber-300">
                            {item.location}
                          </span>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Layers size={11} className="text-slate-500" />
                            {item.zone}
                          </span>
                        </div>
                      </td>

                      {/* Type & Capacity */}
                      <td className="py-3 px-3">
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-slate-200">{item.typeRaw}</span>
                          <span className="text-[10px] text-slate-400 mt-0.5">
                            {item.category === 'co2' ? 'گاز CO2 استاندارد' : item.category === 'powder' ? 'پودر خشک شیمیایی' : 'آب و گاز فشرده'}
                          </span>
                        </div>
                      </td>

                      {/* Last Charge Date */}
                      <td className="py-3 px-3 text-center font-mono text-xs text-slate-300">
                        {toPersianDigits(item.lastChargeDate)}
                      </td>

                      {/* Next Recharge Date (Specific User Requirement) */}
                      <td className="py-3 px-3 text-center bg-amber-950/10">
                        <span className="font-mono font-bold text-xs text-amber-300 bg-slate-950/80 px-2 py-1 rounded border border-amber-900/60 inline-block shadow-inner">
                          {toPersianDigits(item.nextRechargeDate)}
                        </span>
                      </td>

                      {/* Expiration Status Badge */}
                      <td className="py-3 px-3 text-center">
                        <ExpirationBadge
                          nextRechargeDate={item.nextRechargeDate}
                          isScrapped={item.isScrapped}
                          referenceDate={referenceDate}
                          size="sm"
                        />
                      </td>

                      {/* Health Status Badge (Specific User Requirement) */}
                      <td className="py-3 px-3 text-center">
                        <HealthBadge
                          status={item.healthStatus}
                          description={item.healthDescription}
                          size="sm"
                        />
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Quick Recharge */}
                          <button
                            id={`btn-recharge-${item.code}`}
                            onClick={() => onQuickRecharge(item)}
                            title="ثبت شارژ مجدد"
                            className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors"
                          >
                            <RefreshCw size={14} />
                          </button>

                          {/* Health Inspection */}
                          <button
                            id={`btn-inspect-${item.code}`}
                            onClick={() => onInspect(item)}
                            title="ثبت چک‌لیست بازرسی سلامت HSE"
                            className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition-colors"
                          >
                            <ClipboardCheck size={14} />
                          </button>

                          {/* QR Tag */}
                          <button
                            id={`btn-qr-${item.code}`}
                            onClick={() => onPrintQr(item)}
                            title="چاپ شناسنامه و QR کد"
                            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                          >
                            <QrCode size={14} />
                          </button>

                          {/* Edit */}
                          <button
                            id={`btn-edit-${item.code}`}
                            onClick={() => onEdit(item)}
                            title="ویرایش مشخصات"
                            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
                          >
                            <Edit size={14} />
                          </button>

                          {/* Delete */}
                          <button
                            id={`btn-delete-${item.code}`}
                            onClick={() => onDelete(item)}
                            title="حذف کپسول"
                            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:bg-rose-950 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-950/60">
            <div className="text-xs text-slate-400">
              صفحه <strong className="text-white font-mono">{toPersianDigits(currentPage)}</strong> از{' '}
              <strong className="text-white font-mono">{toPersianDigits(totalPages)}</strong> (نمایش{' '}
              {toPersianDigits(paginatedData.length)} مورد)
            </div>

            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronRight size={14} />
                <span>قبلی</span>
              </button>

              <div className="flex items-center gap-1 px-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                  .map((page, idx, array) => {
                    const prev = array[idx - 1];
                    return (
                      <React.Fragment key={page}>
                        {prev && page - prev > 1 && <span className="text-slate-600 px-1">...</span>}
                        <button
                          onClick={() => setCurrentPage(page)}
                          className={`w-8 h-8 rounded-lg text-xs font-mono font-medium transition-colors ${
                            currentPage === page
                              ? 'bg-amber-500 text-slate-950 font-bold'
                              : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
                          }`}
                        >
                          {toPersianDigits(page)}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <span>بعدی</span>
                <ChevronLeft size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
