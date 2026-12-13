import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { RefreshCw, ArrowUpRight, ArrowDownRight, Scale } from 'lucide-react';
import {
  HEATMAP_ZONES,
  type CityKey,
  type MojDealRecord,
  type MonthlyPricePoint,
} from '../data/asirData';

export interface MojLivePayload {
  source: string;
  updatedAtIso: string;
  updatedAtRiyadh: string;
  summary: {
    asirAvgSqm: number;
    dailyDealsCount: number;
    dailyVolumeMillionsSar: number;
    topGrowthCity: string;
    namasAvgSqm: number;
    abhaAvgSqm: number;
  };
  trends: MonthlyPricePoint[];
  deals: MojDealRecord[];
}

interface MojLiveDashboardProps {
  onDataLoaded?: (data: MojLivePayload) => void;
  onJumpToCityProperties: (city: CityKey) => void;
}

export function MojLiveDashboard({
  onDataLoaded,
  onJumpToCityProperties,
}: MojLiveDashboardProps) {
  const [data, setData] = useState<MojLivePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [dealCityFilter, setDealCityFilter] = useState<'الكل' | CityKey>('الكل');

  const fetchLive = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/moj/live');
      if (!res.ok) throw new Error('تعذر جلب بيانات مؤشر البورصة العقارية حالياً.');
      const payload = (await res.json()) as MojLivePayload;
      setData(payload);
      onDataLoaded?.(payload);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'حدث خطأ في الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }, [onDataLoaded]);

  useEffect(() => {
    void fetchLive();
  }, [fetchLive]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      void fetchLive();
    }, 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchLive]);

  const filteredDeals =
    !data
      ? []
      : dealCityFilter === 'الكل'
        ? data.deals
        : data.deals.filter((d) => d.city === dealCityFilter);

  const districtLiquidityData = HEATMAP_ZONES.map((z) => ({
    name: `${z.city} (${z.district.split(' ')[0]})`,
    deals: z.dealsLast30Days,
    avgPrice: z.avgPricePerSqm,
  }));

  return (
    <section id="moj-indicator" className="py-16 md:py-20 bg-[#F8FAFC] border-t border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold text-blue-600">
              مؤشر السوق العقاري · ربط بيانات الصفقات لمنطقة عسير
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
              البيانات اللحظية لصفقات وزارة العدل — محور عسير والسروات
            </h2>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              تتبع حركة التداول الفعلي ومتوسط سعر المتر المربع لكل حي قبل اتخاذ قرار الشراء أو التفاوض، مع مقارنة مباشرة بين سعر السوق ومؤشر الصفقات الموثقة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {data && (
              <span className="text-xs text-slate-500 tabular-nums">
                آخر مزامنة (توقيت الرياض): <strong className="text-slate-900">{data.updatedAtRiyadh}</strong>
              </span>
            )}
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
                autoRefresh
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {autoRefresh ? 'تحديث تلقائي كل 30 ث' : 'التحديث التلقائي متوقف'}
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void fetchLive();
              }}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors shadow-sm whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث لحظي</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-sm text-rose-800">
            {error}
          </div>
        )}

        {/* Dual Analytics Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Price Trend Chart */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  تطور متوسط سعر المتر المربع (ر.س/م²) — 2026
                </h3>
                <p className="text-xs text-slate-500">
                  مقارنة المسار السعري بين أبها والنماص ورجال ألمع وبلحمر وبلسمر وتنومة
                </p>
              </div>
              <Scale className="w-5 h-5 text-blue-600 shrink-0" />
            </div>

            <div className="h-[290px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data?.trends ?? []} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} domain={[1800, 5000]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: 12,
                      fontSize: 12,
                      direction: 'rtl',
                    }}
                    formatter={(value) => [
                      `${Number(value ?? 0).toLocaleString('en-US')} ر.س/م²`,
                      '',
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="أبها" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="النماص" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="رجال ألمع" stroke="#6366F1" strokeWidth={2.4} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="بلحمر" stroke="#0284C7" strokeWidth={1.9} />
                  <Line type="monotone" dataKey="بلسمر" stroke="#64748B" strokeWidth={1.9} strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="تنومة" stroke="#F59E0B" strokeWidth={1.9} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* District Liquidity Bar Chart */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                حجم الصفقات الموثقة حسب النطاق (آخر 30 يوماً)
              </h3>
              <p className="text-xs text-slate-500">
                يعكس السيولة العقارية وسرعة إعادة البيع في أحياء عسير الرئيسية
              </p>
            </div>

            <div className="h-[290px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={districtLiquidityData} margin={{ top: 10, right: 10, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: 12,
                      fontSize: 12,
                      direction: 'rtl',
                    }}
                    formatter={(value) => [
                      `${Number(value ?? 0)} صفقة`,
                      'عدد الصفقات',
                    ]}
                  />
                  <Bar dataKey="deals" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Live Deals Table */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                سجل أحدث الصفقات المنفذة (البورصة العقارية — عسير)
              </h3>
              <p className="text-xs text-slate-500">
                {data?.source ?? 'جاري تحميل بيانات مؤشر البورصة العقارية...'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(['الكل', 'أبها', 'رجال ألمع', 'بلحمر', 'بلسمر', 'النماص', 'تنومة'] as const).map(
                (city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setDealCityFilter(city)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      dealCityFilter === city
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-blue-500 hover:text-slate-900'
                    }`}
                  >
                    {city}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-xs">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500">
                  <th className="py-3.5 px-4 whitespace-nowrap">مرجع الصفقة</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">المدينة والحي</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">التصنيف</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">المساحة (م²)</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">سعر المتر</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">قيمة الصفقة</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">مقارنة بمتوسط الحي</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">التوقيت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredDeals.map((deal) => {
                  const isBelow = deal.varianceVsAvgPct <= 0;
                  return (
                    <tr
                      key={deal.deedRef}
                      onClick={() => onJumpToCityProperties(deal.city)}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {deal.deedRef}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-900">{deal.city}</span>
                        <span className="text-slate-300 mx-1.5">·</span>
                        <span className="text-slate-500 text-xs">{deal.district}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {deal.category}
                      </td>
                      <td className="py-3 px-4 font-sans tabular-nums text-slate-900 whitespace-nowrap">
                        {deal.areaSqm.toLocaleString('en-US')}
                      </td>
                      <td className="py-3 px-4 font-sans tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {deal.pricePerSqm.toLocaleString('en-US')} ر.س
                      </td>
                      <td className="py-3 px-4 font-sans tabular-nums font-bold text-blue-600 whitespace-nowrap">
                        {deal.totalPriceSar.toLocaleString('en-US')} ر.س
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                            isBelow ? 'text-teal-600' : 'text-orange-600'
                          }`}
                        >
                          {isBelow ? (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isBelow
                              ? `أقل بـ ${Math.abs(deal.varianceVsAvgPct)}%`
                              : `أعلى بـ ${deal.varianceVsAvgPct}%`}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {deal.executedAt}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
