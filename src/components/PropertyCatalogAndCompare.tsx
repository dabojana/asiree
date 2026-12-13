import React, { useState } from 'react';
import {
  Check,
  Plus,
  X,
  ArrowUpDown,
  Sparkles,
  Loader2,
  Mountain,
  SlidersHorizontal,
} from 'lucide-react';
import {
  PROPERTIES,
  type CityKey,
  type Property,
  type PropertyCategory,
} from '../data/asirData';

interface PropertyCatalogAndCompareProps {
  selectedCity: 'الكل' | CityKey;
  onSelectCity: (city: 'الكل' | CityKey) => void;
  selectedCategory: 'الكل' | PropertyCategory;
  onSelectCategory: (cat: 'الكل' | PropertyCategory) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onOpenProperty: (property: Property) => void;
}

function ArchitecturalBlueprintCard({ property }: { property: Property }) {
  return (
    <div className="w-full h-full bg-slate-900 text-slate-100 p-5 flex flex-col justify-between relative overflow-hidden">
      <svg
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
        viewBox="0 0 400 300"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${property.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#64748B" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill={`url(#grid-${property.id})`} />
        {/* Topographic Sarawat Contour Lines */}
        <path
          d="M0 240 Q 90 190 190 215 T 400 185"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.5"
        />
        <path
          d="M0 210 Q 110 150 220 185 T 400 140"
          fill="none"
          stroke="#2DD4BF"
          strokeWidth="1.2"
        />
        <path
          d="M0 175 Q 130 115 240 145 T 400 105"
          fill="none"
          stroke="#60A5FA"
          strokeWidth="0.9"
        />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-400">
        <span>مخطط مساحي معتمد</span>
        <span className="font-mono">{property.blueprintCode}</span>
      </div>

      <div className="relative z-10 space-y-1">
        <div className="text-xs text-sky-400 font-semibold">
          {property.city} · ارتفاع {property.elevationMeters.toLocaleString('en-US')} م
        </div>
        <div className="text-lg font-display font-bold text-white leading-snug">
          مساحة الأرض {property.areaSqm.toLocaleString('en-US')} م²
        </div>
        <div className="text-xs text-slate-300">{property.viewDirection}</div>
      </div>

      <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/10 pt-2.5 font-mono tabular-nums">
        <span>{property.coordinates.lat.toFixed(4)}°N</span>
        <span>{property.coordinates.lng.toFixed(4)}°E</span>
      </div>
    </div>
  );
}

function PropertyMedia({ property }: { property: Property }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!property.imageUrl || imgFailed) {
    return <ArchitecturalBlueprintCard property={property} />;
  }

  return (
    <img
      src={property.imageUrl}
      alt={property.title}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

export function PropertyCatalogAndCompare({
  selectedCity,
  onSelectCity,
  selectedCategory,
  onSelectCategory,
  compareIds,
  onToggleCompare,
  onClearCompare,
  onOpenProperty,
}: PropertyCatalogAndCompareProps) {
  const [sortBy, setSortBy] = useState<'newest' | 'priceAsc' | 'yieldDesc' | 'elevationDesc'>('newest');
  const [compareGoal, setCompareGoal] = useState<'family' | 'investment' | 'vacation'>('family');
  const [aiVerdict, setAiVerdict] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const cities: Array<'الكل' | CityKey> = [
    'الكل',
    'أبها',
    'رجال ألمع',
    'بلحمر',
    'بلسمر',
    'النماص',
    'تنومة',
  ];

  const categories: Array<'الكل' | PropertyCategory> = [
    'الكل',
    'فيلا جبلية',
    'فيلا حديثة',
    'شاليه ومنتجع',
    'مجمع تجاري',
    'أرض استثمارية',
    'مزرعة ريفية',
  ];

  const filtered = PROPERTIES.filter((p) => {
    if (selectedCity !== 'الكل' && p.city !== selectedCity) return false;
    if (selectedCategory !== 'الكل' && p.category !== selectedCategory) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === 'priceAsc') return a.priceSar - b.priceSar;
    if (sortBy === 'yieldDesc') return b.expectedAnnualYieldPct - a.expectedAnnualYieldPct;
    if (sortBy === 'elevationDesc') return b.elevationMeters - a.elevationMeters;
    return a.listedDaysAgo - b.listedDaysAgo;
  });

  const comparedProperties = PROPERTIES.filter((p) => compareIds.includes(p.id));

  const minPricePerSqm =
    comparedProperties.length > 0
      ? Math.min(...comparedProperties.map((p) => p.pricePerSqm))
      : 0;
  const maxYield =
    comparedProperties.length > 0
      ? Math.max(...comparedProperties.map((p) => p.expectedAnnualYieldPct))
      : 0;
  const coolestSummer =
    comparedProperties.length > 0
      ? Math.min(...comparedProperties.map((p) => p.summerAvgTempC))
      : 0;

  const handleRunAiComparison = async () => {
    if (comparedProperties.length < 2) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyIds: compareIds, goal: compareGoal }),
      });
      const json = (await res.json()) as { verdict?: string; error?: string };
      if (!res.ok) throw new Error(json.error || 'تعذر تحليل المقارنة حالياً.');
      setAiVerdict(json.verdict || '');
    } catch (e: unknown) {
      setAiError(e instanceof Error ? e.message : 'حدث خطأ أثناء الاتصال بالمستشار الذكي.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <>
      {/* Curated Property Catalog */}
      <section id="properties" className="py-16 md:py-20 bg-[#F8FAFC] border-t border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold text-blue-600">
                عقارات موثقة بترخيص الهيئة العامة للعقار (فال)
              </p>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                نخبة عقارات أبها ورجال ألمع وبلحمر وبلسمر والنماص وتنومة
              </h2>
              <p className="text-sm md:text-base text-slate-600">
                كل عقار مقترن بمتوسط سعر المتر الموثق في وزارة العدل، ومؤشر الارتفاع الجبلي، وإمكانية إضافته للمقارنة الفورية.
              </p>
            </div>

            {/* Sort Control */}
            <div className="flex items-center gap-2 shrink-0">
              <ArrowUpDown className="w-4 h-4 text-slate-500" />
              <label htmlFor="sort-select" className="text-xs text-slate-500 whitespace-nowrap">
                ترتيب حسب:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
              >
                <option value="newest">الأحدث إضافة</option>
                <option value="priceAsc">الأقل سعراً</option>
                <option value="yieldDesc">الأعلى عائداً استثمارياً</option>
                <option value="elevationDesc">الأعلى ارتفاعاً (مناخ أبرد)</option>
              </select>
            </div>
          </div>

          {/* Filter Bars */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {cities.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    selectedCity === city
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {city === 'الكل' ? 'جميع مدن عسير' : city}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Column Property Grid */}
          {filtered.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl space-y-3">
              <p className="text-base font-semibold text-slate-900">
                لا توجد عقارات مطابقة لمعايير التصفية الحالية
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectCity('الكل');
                  onSelectCategory('الكل');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700"
              >
                إعادة ضبط جميع الفلاتر
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filtered.map((property) => {
                const isCompared = compareIds.includes(property.id);
                const mojDeltaPct = Math.round(
                  ((property.pricePerSqm - property.mojDistrictAvgPerSqm) /
                    property.mojDistrictAvgPerSqm) *
                    100
                );

                return (
                  <article
                    key={property.id}
                    className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(37,99,235,0.14)]"
                  >
                    <div>
                      {/* 4:3 Uniform Media Frame */}
                      <div
                        onClick={() => onOpenProperty(property)}
                        className="aspect-[4/3] w-full overflow-hidden bg-slate-100 cursor-pointer relative"
                      >
                        <PropertyMedia property={property} />
                      </div>

                      {/* Clean Unboxed Content */}
                      <div className="p-5 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                          <span className="font-bold text-blue-600">{property.city}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{property.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums shrink-0 text-slate-600 font-medium">
                            ارتفاع {property.elevationMeters.toLocaleString('en-US')}م
                          </span>
                        </div>

                        <h3
                          onClick={() => onOpenProperty(property)}
                          className="text-base font-bold text-slate-900 leading-snug cursor-pointer group-hover:text-blue-600 transition-colors"
                        >
                          {property.title}
                        </h3>

                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {property.description}
                        </p>

                        {/* Tabular Key Metrics Row */}
                        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                          <div>
                            <div className="text-[11px] text-slate-500">المساحة</div>
                            <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                              {property.areaSqm.toLocaleString('en-US')} م²
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500">العائد المتوقع</div>
                            <div className="font-bold text-teal-600 tabular-nums mt-0.5">
                              {property.expectedAnnualYieldPct}% سنوياً
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500">صيفاً</div>
                            <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                              {property.summerAvgTempC}° م
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Price & Actions Footer */}
                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-lg font-bold text-slate-900 tabular-nums">
                          {property.priceSar.toLocaleString('en-US')}{' '}
                          <span className="text-xs font-medium text-slate-500">ر.س</span>
                        </div>
                        <div className="text-[11px] font-semibold text-teal-600 tabular-nums">
                          {mojDeltaPct <= 0
                            ? `أقل من مؤشر العدل بـ ${Math.abs(mojDeltaPct)}%`
                            : `متوافق مع مؤشر العدل`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProperty(property)}
                          className="flex-1 py-2.5 px-3 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          تفاصيل وحاسبة التمويل
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleCompare(property.id)}
                          className={`py-2.5 px-3 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap flex items-center gap-1 ${
                            isCompared
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-500 hover:text-blue-600'
                          }`}
                        >
                          {isCompared ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                          <span>{isCompared ? 'في المقارنة' : 'قارن'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Side-by-Side Comparison Matrix */}
      <section id="compare" className="py-16 md:py-20 bg-white border-t border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold text-blue-600">
                أداة اتخاذ القرار · مقارنة حتى 4 عقارات جنباً إلى جنب
              </p>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                المقارنة العقارية والمناخية الشاملة
              </h2>
              <p className="text-sm md:text-base text-slate-600">
                قارن السعر مقابل مؤشر وزارة العدل، الارتفاع عن سطح البحر، متوسط حرارة الصيف، والعائد السياحي، واطلب توصية فورية من المستشار الذكي.
              </p>
            </div>

            {comparedProperties.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearCompare();
                  setAiVerdict(null);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-rose-700 underline self-start lg:self-end whitespace-nowrap"
              >
                تفريغ قائمة المقارنة
              </button>
            )}
          </div>

          {comparedProperties.length === 0 ? (
            <div className="p-10 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
              <Mountain className="w-7 h-7 text-blue-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-900">
                اختر عقارين إلى 4 عقارات من القائمة أعلاه أو من الخريطة للبدء بالمقارنة
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {PROPERTIES.slice(0, 3).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onToggleCompare(p.id)}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-800 rounded-xl hover:border-blue-500 hover:text-blue-600 transition-colors"
                  >
                    + أضف {p.title.split('—')[0].trim()}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-xs">
                <table className="w-full text-right border-collapse min-w-[720px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="py-4 px-4 text-xs font-bold text-slate-500 w-48 align-top">
                        معيار المقارنة
                      </th>
                      {comparedProperties.map((p) => (
                        <th key={p.id} className="py-4 px-4 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1">
                              <div className="text-[11px] font-bold text-blue-600">
                                {p.city} · {p.category}
                              </div>
                              <div className="text-sm font-bold text-slate-900 leading-snug">
                                {p.title}
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-label={`إزالة ${p.title}`}
                              onClick={() => {
                                onToggleCompare(p.id);
                                setAiVerdict(null);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-700 rounded"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        السعر الإجمالي
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 font-bold text-slate-900 tabular-nums">
                          {p.priceSar.toLocaleString('en-US')} ر.س
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        سعر المتر مقابل مؤشر العدل
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 tabular-nums">
                          <div className="font-semibold text-slate-900">
                            {p.pricePerSqm.toLocaleString('en-US')} ر.س/م²
                          </div>
                          <div className="text-xs text-slate-500">
                            متوسط العدل: {p.mojDistrictAvgPerSqm.toLocaleString('en-US')} ر.س
                            {p.pricePerSqm === minPricePerSqm && comparedProperties.length > 1 && (
                              <span className="text-teal-600 font-bold mr-1.5">
                                (أفضل سعر متر)
                              </span>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        مساحة الأرض / مسطح البناء
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 tabular-nums text-slate-900">
                          {p.areaSqm.toLocaleString('en-US')} م²
                          {p.builtAreaSqm > 0 ? ` / بناء ${p.builtAreaSqm} م²` : ' (أرض خام)'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        الارتفاع والمناخ الصيفي
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 tabular-nums">
                          <span className="font-semibold text-slate-900">
                            {p.elevationMeters.toLocaleString('en-US')} م
                          </span>
                          <span className="text-slate-300 mx-1.5">·</span>
                          <span className="text-slate-600">صيفاً {p.summerAvgTempC}° م</span>
                          {p.summerAvgTempC === coolestSummer && comparedProperties.length > 1 && (
                            <div className="text-xs font-bold text-blue-600 mt-0.5">
                              الأبرد مناخياً صيفاً
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        أيام الضباب المتوقعة سنوياً
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 tabular-nums text-slate-900">
                          {p.fogDaysPerYear} يوماً / سنة
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        العائد الاستثماري / الموسمي
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 tabular-nums">
                          <span className="font-bold text-teal-600">
                            {p.expectedAnnualYieldPct}% سنوياً
                          </span>
                          {p.expectedAnnualYieldPct === maxYield && comparedProperties.length > 1 && (
                            <span className="text-xs font-bold text-blue-600 mr-1.5">
                              (الأعلى عائداً)
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        البعد عن مطار أبها الدولي
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 tabular-nums text-slate-900">
                          {p.airportDistanceKm} كم
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 bg-slate-50/70">
                        اتجاه الإطلالة الرئيسية
                      </td>
                      {comparedProperties.map((p) => (
                        <td key={p.id} className="py-3.5 px-4 text-xs text-slate-600">
                          {p.viewDirection}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* AI Comparison Verdict Bar */}
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900">
                      حكم المستشار العقاري الذكي على هذه المقارنة
                    </h3>
                    <p className="text-xs text-slate-600">
                      حدد هدفك الشرائي ليقوم الذكاء الاصطناعي بترجيح العقار الأنسب بالأرقام.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl">
                      {(
                        [
                          { id: 'family', label: 'سكن عائلي' },
                          { id: 'investment', label: 'استثمار وعائد' },
                          { id: 'vacation', label: 'مصيف وإطلالة' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setCompareGoal(g.id)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                            compareGoal === g.id
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={comparedProperties.length < 2 || aiLoading}
                      onClick={handleRunAiComparison}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-sm whitespace-nowrap flex items-center gap-1.5"
                    >
                      {aiLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-sky-200" />
                      )}
                      <span>تحليل المقارنة بالذكاء الاصطناعي</span>
                    </button>
                  </div>
                </div>

                {aiError && <p className="text-xs text-rose-700">{aiError}</p>}

                {aiVerdict && (
                  <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs text-sm text-slate-900 leading-relaxed whitespace-pre-line">
                    {aiVerdict}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
