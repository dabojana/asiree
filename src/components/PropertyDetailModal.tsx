import React, { useState } from 'react';
import { X, Check, Compass, ShieldCheck, Calendar, Plus } from 'lucide-react';
import type { Property } from '../data/asirData';

interface PropertyDetailModalProps {
  property: Property | null;
  isCompared: boolean;
  onClose: () => void;
  onToggleCompare: (id: string) => void;
}

export function PropertyDetailModal({
  property,
  isCompared,
  onClose,
  onToggleCompare,
}: PropertyDetailModalProps) {
  const [downPaymentPct, setDownPaymentPct] = useState(15);
  const [loanYears, setLoanYears] = useState(20);
  const [annualRatePct, setAnnualRatePct] = useState(4.45);
  const [firstHomeExempt, setFirstHomeExempt] = useState(true);

  // Booking form state
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitType, setVisitType] = useState<'field' | 'video'>('field');
  const [formError, setFormError] = useState<string | null>(null);
  const [bookingRef, setBookingRef] = useState<string | null>(null);

  if (!property) return null;

  const downPaymentSar = Math.round(property.priceSar * (downPaymentPct / 100));
  const loanPrincipal = property.priceSar - downPaymentSar;
  const monthlyRate = annualRatePct / 100 / 12;
  const totalMonths = loanYears * 12;
  const monthlyPayment =
    monthlyRate > 0
      ? Math.round(
          (loanPrincipal * (monthlyRate * Math.pow(1 + monthlyRate, totalMonths))) /
            (Math.pow(1 + monthlyRate, totalMonths) - 1)
        )
      : Math.round(loanPrincipal / totalMonths);

  const rettTax = Math.round(
    (firstHomeExempt ? Math.max(0, property.priceSar - 1_000_000) : property.priceSar) * 0.05
  );

  const handleBookVisit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanedPhone = visitorPhone.replace(/\s+/g, '');
    if (visitorName.trim().length < 3) {
      setFormError('يرجى إدخال الاسم الثلاثي أو الكامل.');
      return;
    }
    if (!/^(05\d{8}|\+9665\d{8})$/.test(cleanedPhone)) {
      setFormError('يرجى إدخال رقم جوال سعودي صحيح يبدأ بـ 05 (مثال: 0551234567).');
      return;
    }
    const refNo = `QMM-${Math.floor(100000 + Math.random() * 900000)}`;
    setBookingRef(refNo);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-slate-500 truncate">
              <span className="font-semibold text-blue-600">{property.city}</span> · {property.district} · رخصة إعلان فال: {property.adLicenseNo}
            </div>
            <h2
              id="property-modal-title"
              className="text-lg md:text-xl font-bold text-slate-900 truncate"
            >
              {property.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleCompare(property.id)}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                isCompared
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-blue-500 hover:text-blue-600'
              }`}
            >
              {isCompared ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isCompared ? 'مُضاف للمقارنة' : 'إضافة للمقارنة'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة التفاصيل"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Right Column (RTL Primary): Media, Climate Horizon, Specs */}
          <div className="lg:col-span-7 space-y-6">
            {property.imageUrl ? (
              <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-100">
                <img
                  src={property.imageUrl}
                  alt={property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="aspect-[16/10] w-full rounded-xl bg-slate-900 text-white p-6 flex flex-col justify-between">
                <div className="text-xs text-slate-400">
                  مخطط مساحي هندسي · <span className="font-mono">{property.blueprintCode}</span>
                </div>
                <div className="space-y-1">
                  <div className="text-2xl font-bold">
                    مساحة {property.areaSqm.toLocaleString('en-US')} م²
                  </div>
                  <div className="text-sm text-sky-400">{property.viewDirection}</div>
                </div>
                <div className="text-xs font-mono text-slate-400">
                  {property.coordinates.lat.toFixed(5)}°N · {property.coordinates.lng.toFixed(5)}°E
                </div>
              </div>
            )}

            <p className="text-sm text-slate-600 leading-relaxed">{property.description}</p>

            {/* Asir Climate & Elevation Horizon Profile */}
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  ملف المرتفعات والمناخ والاتجاه (خاص بمنطقة عسير)
                </h3>
                <Compass className="w-4 h-4 text-blue-600" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-slate-500">الارتفاع الجبلي</div>
                  <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                    {property.elevationMeters.toLocaleString('en-US')} م
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">متوسط حرارة الصيف</div>
                  <div className="font-bold text-teal-600 tabular-nums mt-0.5">
                    {property.summerAvgTempC}° مئوية
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">أيام الضباب سنوياً</div>
                  <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                    ~{property.fogDaysPerYear} يوماً
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">مطار أبها الدولي</div>
                  <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                    {property.airportDistanceKm} كم
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                اتجاه الواجهة والإطلالة الرئيسية:{' '}
                <strong className="text-slate-900">{property.viewDirection}</strong>
              </div>
            </div>

            {/* Key Highlights */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">المزايا الهندسية والقانونية</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                {property.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                <span>حالة الصك: {property.deedType}</span>
                <span>·</span>
                <span className="tabular-nums">رقم ترخيص فال للوساطة: {property.falLicenseNo}</span>
              </div>
            </div>
          </div>

          {/* Left Column: Price + Saudi Mortgage Calculator + Viewing Form */}
          <div className="lg:col-span-5 space-y-6">
            {/* Price & MOJ Block */}
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs text-slate-500">السعر المطلوب</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {property.priceSar.toLocaleString('en-US')}{' '}
                <span className="text-sm font-medium text-slate-500">ريال سعودي</span>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 tabular-nums">
                <span className="text-slate-500">
                  سعر المتر: {property.pricePerSqm.toLocaleString('en-US')} ر.س/م²
                </span>
                <span className="font-bold text-blue-600">
                  مؤشر العدل للحي: {property.mojDistrictAvgPerSqm.toLocaleString('en-US')} ر.س/م²
                </span>
              </div>
            </div>

            {/* Saudi Mortgage & RETT Calculator */}
            <div className="p-5 rounded-xl border border-slate-200 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">
                حاسبة التمويل العقاري وضريبة التصرفات (السعودية)
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-500">الدفعة المقدمة ({downPaymentPct}%)</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {downPaymentSar.toLocaleString('en-US')} ر.س
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    step={5}
                    value={downPaymentPct}
                    onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-500 block mb-1">مدة التمويل (سنة)</label>
                    <select
                      value={loanYears}
                      onChange={(e) => setLoanYears(Number(e.target.value))}
                      className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg font-sans tabular-nums text-slate-900 focus:outline-none focus:border-blue-600"
                    >
                      {[10, 15, 20, 25, 30].map((y) => (
                        <option key={y} value={y}>
                          {y} سنة
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-500 block mb-1">هامش الربح السنوي (%)</label>
                    <input
                      type="number"
                      step={0.1}
                      min={2}
                      max={9}
                      value={annualRatePct}
                      onChange={(e) => setAnnualRatePct(Number(e.target.value) || 4.45)}
                      className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono tabular-nums text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={firstHomeExempt}
                    onChange={(e) => setFirstHomeExempt(e.target.checked)}
                    className="accent-blue-600"
                  />
                  <span className="text-slate-600">إعفاء ضريبة المسكن الأول حتى مليون ريال</span>
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[11px] text-slate-500">القسط الشهري التقديري</div>
                  <div className="text-base font-bold text-blue-600 tabular-nums">
                    {monthlyPayment.toLocaleString('en-US')} ر.س
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">ضريبة التصرفات (5%)</div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {rettTax.toLocaleString('en-US')} ر.س
                  </div>
                </div>
              </div>
            </div>

            {/* Viewing Appointment Booking Form */}
            <div className="p-5 rounded-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">حجز معاينة ميدانية أو جولة مرئية</h3>
                <Calendar className="w-4 h-4 text-blue-600" />
              </div>

              {bookingRef ? (
                <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-1.5 text-xs">
                  <div className="font-bold text-teal-800">
                    تم تأكيد طلب المعاينة بنجاح · رقم المرجع {bookingRef}
                  </div>
                  <p className="text-slate-700">
                    سيتواصل معك مستشار مبيعات {property.city} على الرقم {visitorPhone} لتأكيد موعد{' '}
                    {visitType === 'field' ? 'المعاينة الميدانية' : 'الجولة المرئية المباشرة'}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleBookVisit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVisitType('field')}
                      className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-colors ${
                        visitType === 'field'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-500'
                      }`}
                    >
                      معاينة ميدانية
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisitType('video')}
                      className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-colors ${
                        visitType === 'video'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-500'
                      }`}
                    >
                      جولة فيديو مباشرة
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder="الاسم الكامل"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
                  />

                  <input
                    type="tel"
                    dir="ltr"
                    placeholder="05XXXXXXXX"
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs text-right font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
                  />

                  {formError && <p className="text-xs text-rose-700">{formError}</p>}

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                  >
                    تأكيد طلب المعاينة
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
