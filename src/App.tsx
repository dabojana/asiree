import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import {
  PROPERTIES,
  type CityKey,
  type Property,
  type PropertyCategory,
} from './data/asirData';
import { SpatialHeatmapSection } from './components/SpatialHeatmapSection';
import { MojLiveDashboard, type MojLivePayload } from './components/MojLiveDashboard';
import { PropertyCatalogAndCompare } from './components/PropertyCatalogAndCompare';
import { InnovativeToolsSection } from './components/InnovativeToolsSection';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { AiAdvisorDrawer } from './components/AiAdvisorDrawer';

export default function App() {
  const [selectedCity, setSelectedCity] = useState<'الكل' | CityKey>('الكل');
  const [selectedCategory, setSelectedCategory] = useState<'الكل' | PropertyCategory>('الكل');
  const [compareIds, setCompareIds] = useState<string[]>([PROPERTIES[0].id, PROPERTIES[1].id]);
  const [activeProperty, setActiveProperty] = useState<Property | null>(null);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [mojLive, setMojLive] = useState<MojLivePayload | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Listen for Google Maps Platform Demo Key quota exhaustion events
  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const handleToggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }, []);

  const handleJumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Mandatory Demo Key Quota Defense Notice Banner (triggered only on quota exhaustion) */}
      {quotaExceeded && (
        <div
          dir="ltr"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Strictly Compliant 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Wordmark */}
          <a
            href="#top"
            className="text-xl font-display font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            قمم عسير
          </a>

          {/* Zone 2: 5 Concise Single-Line Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#properties"
              className="py-1 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              العقارات
            </a>
            <a
              href="#spatial-map"
              className="py-1 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              الخريطة الحرارية
            </a>
            <a
              href="#moj-indicator"
              className="py-1 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              مؤشر العدل
            </a>
            <a
              href="#compare"
              className="py-1 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              {compareIds.length > 0 ? `المقارنة (${compareIds.length})` : 'المقارنة'}
            </a>
            <a
              href="#smart-tools"
              className="py-1 hover:text-blue-600 border-b-2 border-transparent hover:border-blue-600 transition-colors whitespace-nowrap shrink-0"
            >
              الأدوات الذكية
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 shadow-sm transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-200" />
              <span>المستشار الذكي</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Section 1: Spatial-First Interactive Map Hero & Thermal Explorer */}
        <SpatialHeatmapSection
          selectedCity={selectedCity}
          onSelectCity={setSelectedCity}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
          onOpenProperty={setActiveProperty}
          onJumpToSection={handleJumpToSection}
          onOpenAiAdvisor={() => setAiDrawerOpen(true)}
          mojLive={mojLive}
        />

        {/* Property Catalog + Side-by-Side Comparison Matrix */}
        <PropertyCatalogAndCompare
          selectedCity={selectedCity}
          onSelectCity={setSelectedCity}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          compareIds={compareIds}
          onToggleCompare={handleToggleCompare}
          onClearCompare={() => setCompareIds([])}
          onOpenProperty={setActiveProperty}
        />

        {/* Live Ministry of Justice Data & Analytics */}
        <MojLiveDashboard
          onDataLoaded={setMojLive}
          onJumpToCityProperties={(city) => {
            setSelectedCity(city);
            handleJumpToSection('properties');
          }}
        />

        {/* Innovative Asir-Exclusive Visitor Tools */}
        <InnovativeToolsSection />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-slate-950 text-slate-300 py-12 border-t border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="text-lg font-display font-bold text-white">قمم عسير العقارية</div>
            <p className="text-xs text-slate-400 max-w-md leading-relaxed">
              منصة عقارية متخصصة في أبها ورجال ألمع وبلحمر وبلسمر والنماص وتنومة في منطقة عسير · مرخصة وفق ضوابط الهيئة العامة للعقار (فال). تتكامل الخرائط مع خدمات Google Maps Platform وفق شروط الاستخدام.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <a href="#properties" className="hover:text-white transition-colors">
              العقارات
            </a>
            <a href="#spatial-map" className="hover:text-white transition-colors">
              الخريطة الحرارية
            </a>
            <a href="#moj-indicator" className="hover:text-white transition-colors">
              مؤشر العدل
            </a>
            <a href="#compare" className="hover:text-white transition-colors">
              المقارنة
            </a>
            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              className="text-sky-400 hover:text-sky-300 font-semibold transition-colors"
            >
              تحدث مع المستشار الذكي
            </button>
          </div>
        </div>
      </footer>

      {/* Property Detail Modal */}
      <PropertyDetailModal
        property={activeProperty}
        isCompared={activeProperty ? compareIds.includes(activeProperty.id) : false}
        onClose={() => setActiveProperty(null)}
        onToggleCompare={handleToggleCompare}
      />

      {/* Gemini AI Real Estate Advisor Slide-Over Drawer */}
      <AiAdvisorDrawer
        isOpen={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        onOpenProperty={setActiveProperty}
      />
    </div>
  );
}
