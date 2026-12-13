import React, { useState } from 'react';
import { Calculator, Sparkles, Loader2, Compass, ShieldCheck } from 'lucide-react';
import { DISTRICT_BENCHMARKS, type CityKey } from '../data/asirData';

export function InnovativeToolsSection() {
  // Tool 1: Asir Highland Seasonal Tourism Yield & Vision 2030 Simulator
  const [simCity, setSimCity] = useState<CityKey>('النماص');
  const [budgetSar, setBudgetSar] = useState(2600000);
  const [summerNightlySar, setSummerNightlySar] = useState(1450);
  const [summerBookedDays, setSummerBookedDays] = useState(78);
  const [offSeasonBookedDays, setOffSeasonBookedDays] = useState(46);

  const cityBenchmark = DISTRICT_BENCHMARKS[simCity];
  const offSeasonNightlySar = Math.round(summerNightlySar * 0.62);
  const grossAnnualIncome =
    summerBookedDays * summerNightlySar + offSeasonBookedDays * offSeasonNightlySar;
  const operatingExpenses = Math.round(grossAnnualIncome * 0.18);
  const netAnnualIncome = grossAnnualIncome - operatingExpenses;
  const netRoiPct = Number(((netAnnualIncome / budgetSar) * 100).toFixed(1));
  const paybackYears = netAnnualIncome > 0 ? Number((budgetSar / netAnnualIncome).toFixed(1)) : 0;
  // Conservative 5-yr compounding anchored to half of recent momentum
  const annualAppreciationRate = Math.min(0.1, (cityBenchmark.growthPct / 100) * 0.55);
  const projected5YrValue = Math.round(budgetSar * Math.pow(1 + annualAppreciationRate, 5));

  // Tool 2: MOJ Fair-Value & RETT Tax Checker + Gemini AI Valuation Memo
  const [valCity, setValCity] = useState<CityKey>('النماص');
  const [valCategory, setValCategory] = useState('فيلا سكنية جبلية');
  const [valArea, setValArea] = useState(650);
  const [valAskingPrice, setValAskingPrice] = useState(2750000);
  const [isFirstHome, setIsFirstHome] = useState(true);

  const [aiMemo, setAiMemo] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const valBench = DISTRICT_BENCHMARKS[valCity];
  const askingPerSqm = valArea > 0 ? Math.round(valAskingPrice / valArea) : 0;
  const deltaVsMojPct =
    valBench.avgSqm > 0
      ? Number((((askingPerSqm - valBench.avgSqm) / valBench.avgSqm) * 100).toFixed(1))
      : 0;

  // Saudi 5% Real Estate Transaction Tax (RETT) with 1,000,000 SAR first-home citizen exemption
  const taxableAmount = isFirstHome ? Math.max(0, valAskingPrice - 1_000_000) : valAskingPrice;
  const rettTaxSar = Math.round(taxableAmount * 0.05);

  const priceRating =
    deltaVsMojPct <= -5
      ? { label: 'فرصة سعرية ممتازة (أقل من مؤشر العدل)', tone: 'text-teal-600' }
      : deltaVsMojPct <= 6
        ? { label: 'سعر عادل ومتوافق مع السوق', tone: 'text-slate-900' }
        : { label: 'أعلى من متوسط العدل — يُنصح بالتفاوض', tone: 'text-orange-600' };

  const handleRequestValuationMemo = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/valuation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: valCity,
          category: valCategory,
          areaSqm: valArea,
          askingPriceSar: valAskingPrice,
        }),
      });
      const json = (await res.json()) as { memo?: string; error?: string };
      if (!res.ok) throw new Error(json.error || 'تعذر إصدار مذكرة التثمين الذكية.');
      setAiMemo(json.memo || '');
    } catch (e: unknown) {
      setAiError(e instanceof Error ? e.message : 'حدث خطأ أثناء الاتصال بخدمة التثمين.');
    } finally {
      setAiLoading(false);
    }
  };

  const cities: CityKey[] = ['أبها', 'رجال ألمع', 'بلحمر', 'بلسمر', 'النماص', 'تنومة'];

  return (
    <section id="smart-tools" className="py-16 md:py-20 bg-white border-t border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-blue-600">
            أدوات تحليل حديثة مصممة لطبيعة السوق العقاري في عسير
          </p>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            محاكي العائد السياحي الجبلي وفاحص السعر العادل
          </h2>
          <p className="text-sm md:text-base text-slate-600">
            احسب الجدوى المالية لموسم صيف عسير ومشاريع رؤية 2030، وتحقق من عدالة أي سعر معروض مقابل مؤشر وزارة العدل وضريبة التصرفات العقارية.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Tool 01: Highland Seasonal Yield & Vision 2030 Simulator */}
          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    01. محاكي العائد السياحي ومرتفعات عسير
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    يحاكي دخل التشغيل الموسمي (صيف عسير + إجازات نهاية الأسبوع) والنمو الرأسمالي المتوقع لـ 5 سنوات.
                  </p>
                </div>
                <Compass className="w-5 h-5 text-blue-600 shrink-0" />
              </div>

              {/* City Selector */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-900 block">المدينة المستهدفة</label>
                <div className="grid grid-cols-3 gap-2">
                  {cities.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSimCity(c)}
                      className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                        simCity === c
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-500 hover:text-slate-900'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">قيمة العقار الاستثماري</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {budgetSar.toLocaleString('en-US')} ر.س
                    </span>
                  </div>
                  <input
                    type="range"
                    min={900000}
                    max={7000000}
                    step={100000}
                    value={budgetSar}
                    onChange={(e) => setBudgetSar(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">سعر الليلة في ذروة موسم صيف عسير</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {summerNightlySar.toLocaleString('en-US')} ر.س / ليلة
                    </span>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={3800}
                    step={50}
                    value={summerNightlySar}
                    onChange={(e) => setSummerNightlySar(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">ليالي الصيف المشغولة</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {summerBookedDays} ليلة
                      </span>
                    </div>
                    <input
                      type="range"
                      min={30}
                      max={105}
                      step={3}
                      value={summerBookedDays}
                      onChange={(e) => setSummerBookedDays(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">ليالي باقي العام</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {offSeasonBookedDays} ليلة
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={120}
                      step={3}
                      value={offSeasonBookedDays}
                      onChange={(e) => setOffSeasonBookedDays(Number(e.target.value))}
                      className="w-full accent-blue-600"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Simulator Results */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] text-slate-500">صافي الدخل السنوي المتوقع</div>
                  <div className="text-lg font-bold text-teal-600 tabular-nums">
                    {netAnnualIncome.toLocaleString('en-US')} ر.س
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">العائد التشغيلي الصافي</div>
                  <div className="text-lg font-bold text-slate-900 tabular-nums">
                    {netRoiPct}% سنوياً
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">فترة استرداد رأس المال</div>
                  <div className="text-sm font-bold text-slate-900 tabular-nums">
                    {paybackYears} سنة
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">القيمة المتوقعة بعد 5 سنوات</div>
                  <div className="text-sm font-bold text-blue-600 tabular-nums">
                    {projected5YrValue.toLocaleString('en-US')} ر.س
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                احتُسبت المصاريف التشغيلية والصيانة بنسبة 18%، ونمو الأصل وفق زخم {simCity} ({cityBenchmark.liquidityLabel}).
              </p>
            </div>
          </div>

          {/* Tool 02: MOJ Fair-Value & RETT Tax Checker + Gemini Valuation */}
          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    02. فاحص السعر العادل وحاسبة ضريبة التصرفات
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    أدخل تفاصيل أي عقار خارجي لتقارنه فوراً بمتوسط وزارة العدل وتستخرج مذكرة تفاوض ذكية.
                  </p>
                </div>
                <Calculator className="w-5 h-5 text-blue-600 shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="val-city" className="text-xs font-semibold text-slate-900 block">
                    المدينة
                  </label>
                  <select
                    id="val-city"
                    value={valCity}
                    onChange={(e) => {
                      setValCity(e.target.value as CityKey);
                      setAiMemo(null);
                    }}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="val-cat" className="text-xs font-semibold text-slate-900 block">
                    نوع العقار
                  </label>
                  <select
                    id="val-cat"
                    value={valCategory}
                    onChange={(e) => {
                      setValCategory(e.target.value);
                      setAiMemo(null);
                    }}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    <option value="فيلا سكنية جبلية">فيلا سكنية جبلية</option>
                    <option value="أرض سكنية">أرض سكنية</option>
                    <option value="شاليه سياحي">شاليه سياحي</option>
                    <option value="عمارة أو مجمع تجاري">عمارة أو مجمع تجاري</option>
                    <option value="مزرعة واستراحة">مزرعة واستراحة</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="val-area" className="text-xs font-semibold text-slate-900 block">
                    المساحة (م²)
                  </label>
                  <input
                    id="val-area"
                    type="number"
                    min={100}
                    max={50000}
                    value={valArea}
                    onChange={(e) => {
                      setValArea(Math.max(50, Number(e.target.value) || 0));
                      setAiMemo(null);
                    }}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="val-price" className="text-xs font-semibold text-slate-900 block">
                    السعر المطلوب (ر.س)
                  </label>
                  <input
                    id="val-price"
                    type="number"
                    min={100000}
                    step={50000}
                    value={valAskingPrice}
                    onChange={(e) => {
                      setValAskingPrice(Math.max(100000, Number(e.target.value) || 0));
                      setAiMemo(null);
                    }}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              {/* First Home Exemption Checkbox */}
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isFirstHome}
                  onChange={(e) => setIsFirstHome(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded"
                />
                <span>تطبيق إعفاء المسكن الأول للمواطن (تتحمل الدولة الضريبة حتى 1,000,000 ر.س)</span>
              </label>

              {/* Live Calculation Summary */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">التقييم السعري الفوري:</span>
                  <span className={`text-xs font-bold ${priceRating.tone}`}>{priceRating.label}</span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-[11px] text-slate-500">سعر المتر المطلوب</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {askingPerSqm.toLocaleString('en-US')} ر.س
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">متوسط العدل ({valCity})</div>
                    <div className="text-sm font-bold text-blue-600 tabular-nums">
                      {valBench.avgSqm.toLocaleString('en-US')} ر.س
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">ضريبة التصرفات (5%)</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {rettTaxSar.toLocaleString('en-US')} ر.س
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Gemini AI Valuation Trigger */}
            <div className="space-y-3">
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleRequestValuationMemo}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                {aiLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-sky-300" />
                )}
                <span>إصدار مذكرة تثمين ونصيحة تفاوض بالذكاء الاصطناعي</span>
              </button>

              {aiError && <p className="text-xs text-rose-700">{aiError}</p>}

              {aiMemo && (
                <div className="p-4 rounded-xl bg-white border border-blue-200 shadow-xs text-xs text-slate-800 leading-relaxed whitespace-pre-line space-y-2">
                  <div className="font-bold text-blue-600 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-teal-600" />
                    <span>مذكرة المثمن الذكي — قمم عسير</span>
                  </div>
                  <div>{aiMemo}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
