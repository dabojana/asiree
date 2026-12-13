import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Layers,
  MapPin,
  Mountain,
  Compass,
  Navigation,
  Plus,
  Check,
  Loader2,
  Building2,
  Search,
  RotateCcw,
  ThermometerSun,
  TrendingUp,
  ArrowLeft,
  Sparkles,
  Radar,
  Route as RouteIcon,
  Waypoints,
  X,
  Crosshair,
} from 'lucide-react';
import {
  PROPERTIES,
  HEATMAP_ZONES,
  CITY_COORDS,
  type CityKey,
  type Property,
  type PropertyCategory,
  type CityHeatPoint,
} from '../data/asirData';
import type { MojLivePayload } from './MojLiveDashboard';

type HeatmapMode = 'price' | 'deals' | 'climate';
type MapStyleType = 'terrain' | 'hybrid' | 'roadmap';
type InspectorTab = 'zone' | 'route' | 'radar' | 'properties';

interface NearbyPlaceItem {
  id: string;
  name: string;
  address: string;
  rating?: number;
  lat: number;
  lng: number;
  distanceKm: number;
}

interface LandmarkTarget {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
}

const ASIR_LANDMARKS: LandmarkTarget[] = [
  { id: 'lm-airport', name: 'مطار أبها الدولي', city: 'أبها', lat: 18.2404, lng: 42.6566 },
  { id: 'lm-soudah', name: 'قمم ومنتزه السودة', city: 'أبها', lat: 18.2738, lng: 42.3694 },
  { id: 'lm-rijal', name: 'قرية رجال ألمع التراثية', city: 'رجال ألمع', lat: 18.2136, lng: 42.2755 },
  { id: 'lm-subh', name: 'مطل مركز صبح السياحي', city: 'بلحمر', lat: 18.6042, lng: 42.3458 },
  { id: 'lm-hathwah', name: 'شفا حظوة وخارف', city: 'بلسمر', lat: 18.7867, lng: 42.2489 },
  { id: 'lm-manaa', name: 'جبل منعا وشلال الدهناء', city: 'تنومة', lat: 18.9265, lng: 42.1695 },
  { id: 'lm-marir', name: 'منتزه جبل مرير', city: 'النماص', lat: 19.1248, lng: 42.1264 },
];

const SARAWAT_CORRIDOR_MAIN = [
  { lat: 18.2164, lng: 42.5053 }, // أبها
  { lat: 18.6042, lng: 42.3458 }, // بلحمر
  { lat: 18.7867, lng: 42.2489 }, // بلسمر
  { lat: 18.9203, lng: 42.1642 }, // تنومة
  { lat: 19.1206, lng: 42.1306 }, // النماص
];

const SARAWAT_CORRIDOR_BRANCH = [
  { lat: 18.2164, lng: 42.5053 }, // أبها
  { lat: 18.2738, lng: 42.3694 }, // السودة / العقبة
  { lat: 18.2111, lng: 42.2722 }, // رجال ألمع
];

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const c =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinDLng * sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c));
}

function estimateSpatialSpotMetrics(coords: { lat: number; lng: number }) {
  let weightSum = 0;
  let priceSum = 0;
  let elevSum = 0;
  let yieldSum = 0;
  let nearestZone = HEATMAP_ZONES[0];
  let minDistanceKm = Infinity;

  HEATMAP_ZONES.forEach((zone) => {
    const dist = Math.max(0.4, haversineKm(coords, { lat: zone.lat, lng: zone.lng }));
    if (dist < minDistanceKm) {
      minDistanceKm = dist;
      nearestZone = zone;
    }
    const weight = 1 / Math.pow(dist, 2);
    weightSum += weight;
    priceSum += zone.avgPricePerSqm * weight;
    elevSum += zone.elevationMeters * weight;
    yieldSum += zone.tourismYieldIndex * weight;
  });

  return {
    estimatedPricePerSqm: Math.round(priceSum / weightSum),
    estimatedElevationMeters: Math.round(elevSum / weightSum),
    estimatedYieldIndex: Math.round(yieldSum / weightSum),
    nearestZone,
    nearestZoneDistanceKm: minDistanceKm,
  };
}

interface SpatialHeatmapSectionProps {
  selectedCity: 'الكل' | CityKey;
  onSelectCity: (city: 'الكل' | CityKey) => void;
  selectedCategory: 'الكل' | PropertyCategory;
  onSelectCategory: (category: 'الكل' | PropertyCategory) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onOpenProperty: (property: Property) => void;
  onJumpToSection: (sectionId: string) => void;
  onOpenAiAdvisor: () => void;
  mojLive: MojLivePayload | null;
}

function getHeatZoneColor(zone: CityHeatPoint, mode: HeatmapMode): { hex: string; levelLabel: string } {
  if (mode === 'price') {
    if (zone.avgPricePerSqm >= 4500) return { hex: '#EA580C', levelLabel: 'ذروة سعرية (فوق 4,500 ر.س/م²)' };
    if (zone.avgPricePerSqm >= 3200) return { hex: '#2563EB', levelLabel: 'متوسط مرتفع (3,200–4,500 ر.س/م²)' };
    return { hex: '#0D9488', levelLabel: 'فرصة نمو (أقل من 3,200 ر.س/م²)' };
  }
  if (mode === 'deals') {
    if (zone.dealsLast30Days >= 120) return { hex: '#E11D48', levelLabel: 'سيولة عالية جداً (+120 صفقة/شهر)' };
    if (zone.dealsLast30Days >= 70) return { hex: '#2563EB', levelLabel: 'نشاط تداول قوي (70–120 صفقة/شهر)' };
    return { hex: '#0D9488', levelLabel: 'تداول متوازن (أقل من 70 صفقة/شهر)' };
  }
  if (zone.elevationMeters >= 2500) return { hex: '#0284C7', levelLabel: 'مرتفعات شاهقة (+2,500م · مناخ بارد)' };
  if (zone.elevationMeters >= 2200) return { hex: '#0D9488', levelLabel: 'مرتفعات معتدلة (2,200–2,500م)' };
  return { hex: '#6366F1', levelLabel: 'هضاب عسير (1,600–2,200م)' };
}

interface GoogleCircleInstance {
  setMap: (map: unknown) => void;
  addListener: (event: string, handler: () => void) => void;
}

interface GoogleMapsGlobal {
  maps?: {
    Circle: new (opts: Record<string, unknown>) => GoogleCircleInstance;
    Polyline: new (opts: Record<string, unknown>) => { setMap: (map: unknown) => void };
    SymbolPath?: { CIRCLE: unknown };
  };
}

function VectorHeatLayer({
  zones,
  mode,
  enabled,
  selectedZoneId,
  onSelectZone,
}: {
  zones: CityHeatPoint[];
  mode: HeatmapMode;
  enabled: boolean;
  selectedZoneId: string;
  onSelectZone: (zone: CityHeatPoint) => void;
}) {
  const map = useMap();
  const circlesRef = useRef<GoogleCircleInstance[]>([]);
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;

  useEffect(() => {
    circlesRef.current.forEach((c) => c.setMap(null));
    circlesRef.current = [];

    const gMaps = (window as unknown as { google?: GoogleMapsGlobal }).google?.maps;
    if (!map || !enabled || !gMaps?.Circle) return;

    const created: GoogleCircleInstance[] = [];

    zones.forEach((zone) => {
      const { hex } = getHeatZoneColor(zone, mode);
      const isFocused = zone.id === selectedZoneId;
      const scaleFactor =
        mode === 'price'
          ? 0.8 + (zone.avgPricePerSqm / 5000) * 0.55
          : mode === 'deals'
            ? 0.75 + (zone.dealsLast30Days / 190) * 0.65
            : 0.8 + (zone.tourismYieldIndex / 100) * 0.55;

      const rings = [
        { mult: 1.45, opacity: isFocused ? 0.14 : 0.08, stroke: isFocused ? 0.65 : 0.22 },
        { mult: 1.05, opacity: isFocused ? 0.2 : 0.14, stroke: 0 },
        { mult: 0.7, opacity: isFocused ? 0.26 : 0.2, stroke: 0 },
        { mult: 0.36, opacity: isFocused ? 0.34 : 0.28, stroke: 0 },
      ];

      rings.forEach((ring, idx) => {
        const circle = new gMaps.Circle({
          map,
          center: { lat: zone.lat, lng: zone.lng },
          radius: zone.radiusMeters * scaleFactor * ring.mult,
          fillColor: hex,
          fillOpacity: ring.opacity,
          strokeColor: hex,
          strokeOpacity: idx === 0 ? ring.stroke : 0,
          strokeWeight: idx === 0 ? (isFocused ? 2.2 : 1.1) : 0,
          clickable: idx === 0,
          zIndex: isFocused ? 20 + idx : 10 + idx,
        });

        if (idx === 0) {
          circle.addListener('click', () => {
            onSelectZoneRef.current(zone);
          });
        }
        created.push(circle);
      });
    });

    circlesRef.current = created;

    return () => {
      created.forEach((c) => c.setMap(null));
      circlesRef.current = [];
    };
  }, [map, zones, mode, enabled, selectedZoneId]);

  return null;
}

function SarawatCorridorOverlay({ enabled }: { enabled: boolean }) {
  const map = useMap();
  const polylinesRef = useRef<Array<{ setMap: (m: unknown) => void }>>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    const gMaps = (window as unknown as { google?: GoogleMapsGlobal }).google?.maps;
    if (!map || !enabled || !gMaps?.Polyline) return;

    const lineSymbol = gMaps.SymbolPath
      ? {
          path: gMaps.SymbolPath.CIRCLE,
          scale: 2.5,
          fillOpacity: 1,
          strokeOpacity: 1,
          strokeColor: '#0D9488',
          fillColor: '#0D9488',
        }
      : undefined;

    const mainLine = new gMaps.Polyline({
      map,
      path: SARAWAT_CORRIDOR_MAIN,
      geodesic: true,
      strokeColor: '#0D9488',
      strokeOpacity: lineSymbol ? 0 : 0.85,
      strokeWeight: 3,
      icons: lineSymbol ? [{ icon: lineSymbol, offset: '0', repeat: '14px' }] : undefined,
      zIndex: 25,
    });

    const branchLine = new gMaps.Polyline({
      map,
      path: SARAWAT_CORRIDOR_BRANCH,
      geodesic: true,
      strokeColor: '#0284C7',
      strokeOpacity: lineSymbol ? 0 : 0.8,
      strokeWeight: 2.5,
      icons: lineSymbol
        ? [{ icon: { ...lineSymbol, strokeColor: '#0284C7', fillColor: '#0284C7' }, offset: '0', repeat: '14px' }]
        : undefined,
      zIndex: 24,
    });

    polylinesRef.current = [mainLine, branchLine];

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, enabled]);

  return null;
}

function RadarScanCircle({
  center,
  radiusKm,
}: {
  center: { lat: number; lng: number } | null;
  radiusKm: number;
}) {
  const map = useMap();
  const circleRef = useRef<GoogleCircleInstance | null>(null);
  const lat = center?.lat ?? null;
  const lng = center?.lng ?? null;

  useEffect(() => {
    if (circleRef.current) {
      circleRef.current.setMap(null);
      circleRef.current = null;
    }

    const gMaps = (window as unknown as { google?: GoogleMapsGlobal }).google?.maps;
    if (!map || lat === null || lng === null || !gMaps?.Circle) return;

    const circle = new gMaps.Circle({
      map,
      center: { lat, lng },
      radius: radiusKm * 1000,
      fillColor: '#2563EB',
      fillOpacity: 0.12,
      strokeColor: '#2563EB',
      strokeOpacity: 0.85,
      strokeWeight: 2,
      clickable: false,
      zIndex: 35,
    });

    circleRef.current = circle;

    return () => {
      circle.setMap(null);
      circleRef.current = null;
    };
  }, [map, lat, lng, radiusKm]);

  return null;
}

interface ComputedRouteSummary {
  distanceKm: number;
  durationMinutes: number;
}

function MountainRouteLayer({
  origin,
  destination,
  onRouteComputed,
  onError,
  onLoadingChange,
}: {
  origin: { lat: number; lng: number } | null;
  destination: { lat: number; lng: number } | null;
  onRouteComputed: (summary: ComputedRouteSummary | null) => void;
  onError: (msg: string | null) => void;
  onLoadingChange: (loading: boolean) => void;
}) {
  interface RoutePolylineInstance {
    setMap: (map: unknown) => void;
    getMap: () => unknown;
    setOptions: (opts: Record<string, unknown>) => void;
  }

  interface ComputedRouteItem {
    createPolylines: () => RoutePolylineInstance[];
    viewport?: Parameters<NonNullable<ReturnType<typeof useMap>>['fitBounds']>[0];
    distanceMeters?: number;
    durationMillis?: number;
  }

  type ComputeRoutesResultPromise = Promise<{ routes?: ComputedRouteItem[] }>;

  interface RoutesLibraryShim {
    Route: {
      computeRoutes: (req: {
        origin: { lat: number; lng: number };
        destination: { lat: number; lng: number };
        travelMode: 'DRIVING';
        fields: string[];
      }) => ComputeRoutesResultPromise;
    };
  }

  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as RoutesLibraryShim | null;
  const polylinesRef = useRef<RoutePolylineInstance[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesResultPromise;
  } | null>(null);

  const onRouteComputedRef = useRef(onRouteComputed);
  const onErrorRef = useRef(onError);
  const onLoadingRef = useRef(onLoadingChange);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);

  useEffect(() => {
    onRouteComputedRef.current = onRouteComputed;
    onErrorRef.current = onError;
    onLoadingRef.current = onLoadingChange;
    originRef.current = origin;
    destinationRef.current = destination;
  });

  const originKey = origin ? `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}` : '';
  const destKey = destination ? `${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}` : '';

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onRouteComputedRef.current(null);
      onErrorRef.current(null);
      onLoadingRef.current(false);
      return;
    }

    if (!routesLib || !map || !originRef.current || !destinationRef.current) {
      return;
    }

    const requestKey = `${originKey}->${destKey}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      onLoadingRef.current(false);
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesResultPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: originRef.current,
        destination: destinationRef.current,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current(null);
    onLoadingRef.current(true);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);

        if (!routes || routes.length === 0) {
          onRouteComputedRef.current(null);
          onErrorRef.current('لم يتم العثور على مسار بري متاح بين النقطتين.');
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#2563EB',
            strokeWeight: 6,
            strokeOpacity: 0.92,
            zIndex: 80,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        onRouteComputedRef.current({
          distanceKm: Number(((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(1)),
          durationMinutes: Math.max(1, Math.round((primaryRoute.durationMillis ?? 0) / 60000)),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onLoadingRef.current(false);
        onRouteComputedRef.current(null);

        const errStr = err instanceof Error ? err.message : String(err);
        if (
          errStr.includes('RESOURCE_EXHAUSTED') ||
          errStr.includes('OVER_QUERY_LIMIT') ||
          errStr.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onErrorRef.current('تعذر حساب المسار الفعلي عبر خدمة المسارات في الوقت الحالي.');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function MapCameraController({
  targetCity,
  focusCoords,
  resetNonce,
}: {
  targetCity: 'الكل' | CityKey;
  focusCoords: { lat: number; lng: number; zoom?: number } | null;
  resetNonce: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (focusCoords) {
      map.panTo({ lat: focusCoords.lat, lng: focusCoords.lng });
      if (focusCoords.zoom) map.setZoom(focusCoords.zoom);
      return;
    }
    const preset = CITY_COORDS[targetCity];
    map.panTo({ lat: preset.lat, lng: preset.lng });
    map.setZoom(preset.zoom);
  }, [map, targetCity, focusCoords, resetNonce]);

  return null;
}

function PropertyAdvancedMarker({
  property,
  isSelected,
  isCompared,
  onSelect,
  onClose,
  onToggleCompare,
  onOpenProperty,
  onRouteFromHere,
}: {
  property: Property;
  isSelected: boolean;
  isCompared: boolean;
  onSelect: () => void;
  onClose: () => void;
  onToggleCompare: (id: string) => void;
  onOpenProperty: (p: Property) => void;
  onRouteFromHere: (p: Property) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const priceMillions = (property.priceSar / 1_000_000).toFixed(2);
  const deltaPct = Math.round(
    ((property.pricePerSqm - property.mojDistrictAvgPerSqm) / property.mojDistrictAvgPerSqm) * 100
  );

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={property.coordinates}
        title={property.title}
        onClick={onSelect}
        zIndex={isSelected ? 120 : 50}
      >
        <div
          className={`group cursor-pointer select-none px-3 py-1.5 rounded-full text-xs font-bold tabular-nums transition-all duration-200 border flex items-center gap-1.5 whitespace-nowrap ${
            isSelected
              ? 'bg-blue-600 text-white border-blue-700 scale-110 shadow-[0_8px_20px_-4px_rgba(37,99,235,0.55)] ring-4 ring-blue-500/25'
              : 'bg-white/95 backdrop-blur-sm text-slate-900 border-slate-300/90 shadow-md hover:scale-105 hover:border-blue-500 hover:text-blue-700'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              isSelected ? 'bg-sky-200' : 'bg-teal-500'
            }`}
          />
          <span>{priceMillions} م ر.س</span>
        </div>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onClose} maxWidth={310}>
          <div dir="rtl" className="p-0.5 text-right font-sans text-slate-900 space-y-2.5">
            {property.imageUrl && (
              <div className="relative h-28 w-full rounded-lg overflow-hidden bg-slate-100">
                <img
                  src={property.imageUrl}
                  alt={property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                <span className="absolute bottom-1.5 right-2 text-[10px] font-semibold text-white">
                  {property.city} · ارتفاع {property.elevationMeters.toLocaleString('en-US')} م
                </span>
              </div>
            )}

            <div className="space-y-1">
              {!property.imageUrl && (
                <div className="text-[11px] text-slate-500">
                  {property.city} · {property.district} · ارتفاع {property.elevationMeters.toLocaleString('en-US')}م
                </div>
              )}
              <h4 className="text-sm font-bold leading-snug text-slate-900">{property.title}</h4>
              <div className="text-[11px] text-slate-500 truncate">{property.district}</div>
            </div>

            <div className="flex items-baseline justify-between border-t border-b border-slate-100 py-2">
              <span className="text-base font-bold text-blue-600 tabular-nums">
                {property.priceSar.toLocaleString('en-US')} ر.س
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {property.areaSqm.toLocaleString('en-US')} م²
              </span>
            </div>

            <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
              <span>مؤشر العدل:</span>
              <span className="font-semibold text-teal-600">
                {deltaPct <= 0 ? `أقل من المتوسط بـ ${Math.abs(deltaPct)}%` : `أعلى بـ ${deltaPct}%`}
              </span>
            </div>

            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onOpenProperty(property)}
                className="flex-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                التفاصيل
              </button>
              <button
                type="button"
                onClick={() => onRouteFromHere(property)}
                className="px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap flex items-center gap-1"
              >
                <RouteIcon className="w-3 h-3" />
                <span>المسار</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(property.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap flex items-center gap-1 ${
                  isCompared
                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {isCompared ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function NearbyPlacesLayer({
  places,
  onSelectPlace,
}: {
  places: NearbyPlaceItem[];
  onSelectPlace: (pl: NearbyPlaceItem) => void;
}) {
  return (
    <>
      {places.map((place) => (
        <AdvancedMarker
          key={place.id}
          position={{ lat: place.lat, lng: place.lng }}
          title={place.name}
          onClick={() => onSelectPlace(place)}
          zIndex={45}
        >
          <div className="cursor-pointer px-2.5 py-1 rounded-lg bg-slate-900/92 backdrop-blur-sm text-white border border-slate-700 shadow-md text-[11px] font-medium max-w-[160px] truncate flex items-center gap-1.5 hover:border-sky-400">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
            <span className="truncate">{place.name}</span>
          </div>
        </AdvancedMarker>
      ))}
    </>
  );
}

function NearbyAmenitiesControls({
  anchorCoords,
  anchorLabel,
  radiusMeters,
  onPlacesFound,
  onFocusPlace,
}: {
  anchorCoords: { lat: number; lng: number };
  anchorLabel: string;
  radiusMeters: number;
  onPlacesFound: (places: NearbyPlaceItem[]) => void;
  onFocusPlace: (place: NearbyPlaceItem) => void;
}) {
  const placesLib = useMapsLibrary('places');
  const [loadingType, setLoadingType] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [foundPlaces, setFoundPlaces] = useState<NearbyPlaceItem[]>([]);

  const categories = [
    { key: 'school', label: 'المدارس', types: ['school'] },
    { key: 'hospital', label: 'المستشفيات', types: ['hospital'] },
    { key: 'park', label: 'المنتزهات', types: ['park'] },
    { key: 'mosque', label: 'المساجد', types: ['mosque'] },
    { key: 'cafe', label: 'المقاهي', types: ['cafe'] },
    { key: 'tourist_attraction', label: 'المعالم', types: ['tourist_attraction'] },
  ];

  const handleSearchNearby = useCallback(
    async (cat: { key: string; label: string; types: string[] }) => {
      if (!placesLib || !placesLib.Place) {
        setErrorMsg('جاري تحميل خدمة الأماكن القريبة...');
        return;
      }

      setLoadingType(cat.key);
      setErrorMsg(null);
      setActiveLabel(cat.label);

      try {
        const request = {
          fields: ['id', 'displayName', 'location', 'formattedAddress', 'rating'],
          locationRestriction: {
            center: {
              lat: anchorCoords.lat,
              lng: anchorCoords.lng,
            },
            radius: radiusMeters,
          },
          includedPrimaryTypes: cat.types,
          maxResultCount: 6,
          language: 'ar',
          region: 'SA',
        };

        const response = await placesLib.Place.searchNearby(request);
        interface RawNearbyPlace {
          id?: string;
          displayName?: string | null;
          formattedAddress?: string | null;
          rating?: number | null;
          location?: { lat: () => number; lng: () => number } | null;
        }
        const rawPlaces = (response?.places ?? []) as RawNearbyPlace[];
        const mapped: NearbyPlaceItem[] = rawPlaces
          .filter((p): p is RawNearbyPlace & { location: { lat: () => number; lng: () => number } } =>
            Boolean(p.location)
          )
          .map((p, i) => {
            const pLat = p.location.lat();
            const pLng = p.location.lng();
            return {
              id: p.id || `${cat.key}-${i}`,
              name: p.displayName || cat.label,
              address: p.formattedAddress || anchorLabel,
              rating: typeof p.rating === 'number' ? p.rating : undefined,
              lat: pLat,
              lng: pLng,
              distanceKm: haversineKm(anchorCoords, { lat: pLat, lng: pLng }),
            };
          })
          .sort((a, b) => a.distanceKm - b.distanceKm);

        setFoundPlaces(mapped);
        onPlacesFound(mapped);
        if (mapped.length === 0) {
          setErrorMsg(`لم يتم العثور على ${cat.label} ضمن نطاق ${(radiusMeters / 1000).toFixed(0)} كم.`);
        }
      } catch (err: unknown) {
        const errStr = err instanceof Error ? err.message : String(err);
        if (
          errStr.includes('RESOURCE_EXHAUSTED') ||
          errStr.includes('OVER_QUERY_LIMIT') ||
          errStr.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setErrorMsg('تعذر جلب الخدمات القريبة في الوقت الحالي.');
        setFoundPlaces([]);
        onPlacesFound([]);
      } finally {
        setLoadingType(null);
      }
    },
    [placesLib, anchorCoords, anchorLabel, radiusMeters, onPlacesFound]
  );

  return (
    <div className="pt-3 border-t border-slate-200 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-900 truncate">
          كاشف الخدمات حول {anchorLabel} ({(radiusMeters / 1000).toFixed(0)} كم)
        </span>
        {foundPlaces.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setFoundPlaces([]);
              setActiveLabel(null);
              onPlacesFound([]);
            }}
            className="text-[11px] text-slate-500 hover:text-slate-900 underline whitespace-nowrap shrink-0"
          >
            مسح العلامات
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat.key}
            type="button"
            disabled={loadingType !== null}
            onClick={() => handleSearchNearby(cat)}
            className={`px-2 py-1.5 text-[11px] font-semibold rounded-xl border transition-colors whitespace-nowrap flex items-center justify-center gap-1 ${
              activeLabel === cat.label
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-500 hover:text-blue-600'
            }`}
          >
            {loadingType === cat.key && <Loader2 className="w-3 h-3 animate-spin" />}
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {errorMsg && <p className="text-[11px] text-rose-700">{errorMsg}</p>}

      {foundPlaces.length > 0 && (
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white max-h-[126px] overflow-y-auto">
          {foundPlaces.map((pl) => (
            <li key={pl.id}>
              <button
                type="button"
                onClick={() => onFocusPlace(pl)}
                className="w-full text-right px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] hover:bg-blue-50/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{pl.name}</div>
                  <div className="text-slate-500 truncate">{pl.address}</div>
                </div>
                <div className="text-left shrink-0 space-y-0.5">
                  <div className="font-semibold text-blue-600 tabular-nums">
                    {pl.distanceKm.toFixed(1)} كم
                  </div>
                  {pl.rating && (
                    <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                      ★ {pl.rating.toFixed(1)}
                    </div>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SpatialHeatmapSection({
  selectedCity,
  onSelectCity,
  selectedCategory,
  onSelectCategory,
  compareIds,
  onToggleCompare,
  onOpenProperty,
  onJumpToSection,
  onOpenAiAdvisor,
  mojLive,
}: SpatialHeatmapSectionProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>('price');
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showCorridor, setShowCorridor] = useState(false);
  const [mapTypeId, setMapTypeId] = useState<MapStyleType>('terrain');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(PROPERTIES[0].id);
  const [selectedZone, setSelectedZone] = useState<CityHeatPoint>(HEATMAP_ZONES[0]);
  const [focusCoords, setFocusCoords] = useState<{ lat: number; lng: number; zoom?: number } | null>(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlaceItem[]>([]);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('zone');

  // Interactive Spatial Radar State
  const [radarModeActive, setRadarModeActive] = useState(false);
  const [radarPoint, setRadarPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [radarRadiusKm, setRadarRadiusKm] = useState<number>(5);

  // Real Mountain Route Calculator State (Google Maps Routes API)
  const [routeTargetId, setRouteTargetId] = useState<string>(ASIR_LANDMARKS[0].id);
  const [routeActive, setRouteActive] = useState(false);
  const [routeSummary, setRouteSummary] = useState<ComputedRouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const filteredProperties = PROPERTIES.filter((p) => {
    const cityMatch = selectedCity === 'الكل' || p.city === selectedCity;
    const catMatch = selectedCategory === 'الكل' || p.category === selectedCategory;
    return cityMatch && catMatch;
  });

  const selectedProperty =
    filteredProperties.find((p) => p.id === selectedPropertyId) ??
    filteredProperties[0] ??
    PROPERTIES[0];

  const cityTabs: Array<'الكل' | CityKey> = [
    'الكل',
    'أبها',
    'رجال ألمع',
    'بلحمر',
    'بلسمر',
    'النماص',
    'تنومة',
  ];

  const handleCityJump = (city: 'الكل' | CityKey) => {
    setFocusCoords(null);
    onSelectCity(city);
    setResetNonce((n) => n + 1);
    const matchingZone = HEATMAP_ZONES.find((z) => z.city === city);
    if (matchingZone) setSelectedZone(matchingZone);
    const matchingProp = PROPERTIES.find(
      (p) => (city === 'الكل' || p.city === city) && (selectedCategory === 'الكل' || p.category === selectedCategory)
    );
    if (matchingProp) setSelectedPropertyId(matchingProp.id);
  };

  const handleResetView = () => {
    setFocusCoords(null);
    onSelectCity('الكل');
    onSelectCategory('الكل');
    setRouteActive(false);
    setRadarModeActive(false);
    setRadarPoint(null);
    setNearbyPlaces([]);
    setResetNonce((n) => n + 1);
  };

  const handleMapClick = (event: { detail: { latLng?: { lat: number; lng: number } | null } }) => {
    if (!radarModeActive || !event.detail.latLng) return;
    const clicked = { lat: event.detail.latLng.lat, lng: event.detail.latLng.lng };
    setRadarPoint(clicked);
    setNearbyPlaces([]);
    setInspectorTab('radar');
    const spot = estimateSpatialSpotMetrics(clicked);
    setSelectedZone(spot.nearestZone);
  };

  // Resolve route origin & destination cleanly
  const routeOrigin = radarPoint ?? selectedProperty.coordinates;
  const routeOriginLabel = radarPoint ? 'نقطة المسح الميداني' : selectedProperty.title;
  const selectedLandmark = ASIR_LANDMARKS.find((l) => l.id === routeTargetId);
  const selectedTargetProperty = PROPERTIES.find((p) => p.id === routeTargetId);
  const routeDestination = selectedLandmark
    ? { lat: selectedLandmark.lat, lng: selectedLandmark.lng }
    : selectedTargetProperty
      ? selectedTargetProperty.coordinates
      : { lat: ASIR_LANDMARKS[0].lat, lng: ASIR_LANDMARKS[0].lng };
  const routeDestinationLabel =
    selectedLandmark?.name ?? selectedTargetProperty?.title ?? ASIR_LANDMARKS[0].name;
  const straightDistanceKm = haversineKm(routeOrigin, routeDestination);

  // Active anchor for Places API search (either radar point or focused property)
  const placesAnchorCoords = radarPoint ?? selectedProperty.coordinates;
  const placesAnchorLabel = radarPoint ? 'نقطة المسح' : selectedProperty.city;
  const placesSearchRadius = radarPoint ? Math.min(radarRadiusKm * 1000, 10000) : 5000;

  // Radar spot metrics & distances
  const radarSpotMetrics = radarPoint ? estimateSpatialSpotMetrics(radarPoint) : null;
  const propertiesByRadarDistance = radarPoint
    ? [...PROPERTIES]
        .map((p) => ({
          property: p,
          distanceKm: haversineKm(radarPoint, p.coordinates),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm)
    : [];

  const cityClimate = CITY_COORDS[selectedCity];

  return (
    <section
      id="spatial-map"
      className="pt-6 pb-12 md:pt-8 md:pb-16 bg-gradient-to-b from-slate-100 via-[#F8FAFC] to-white border-b border-slate-200"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Compact PropTech Hero Header + Smart Inline Search Controls */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold text-blue-600">
              الاستكشاف المكاني الذكي · أبها · رجال ألمع · بلحمر · بلسمر · النماص · تنومة
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-display font-extrabold text-slate-900 leading-[1.25] tracking-tight">
              خريطة عسير العقارية التفاعلية وأدوات التحليل المكاني
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              انقر على الخريطة لمسح أي موقع وتقدير سعر المتر، احسب زمن القيادة الفعلي عبر الطرق الجبلية، واكتشف الخدمات والمعالم المحيطة لحظياً.
            </p>
          </div>

          {/* Sleek Inline Search & Filter Bar */}
          <div className="p-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <select
              aria-label="تصفية حسب المدينة"
              value={selectedCity}
              onChange={(e) => handleCityJump(e.target.value as 'الكل' | CityKey)}
              className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="الكل">كل محور عسير (6 مدن)</option>
              <option value="أبها">أبها</option>
              <option value="رجال ألمع">رجال ألمع</option>
              <option value="بلحمر">بلحمر</option>
              <option value="بلسمر">بلسمر</option>
              <option value="النماص">النماص</option>
              <option value="تنومة">تنومة</option>
            </select>

            <select
              aria-label="تصفية حسب نوع العقار"
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value as 'الكل' | PropertyCategory)}
              className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value="الكل">جميع أنواع العقار</option>
              <option value="فيلا جبلية">فيلا جبلية</option>
              <option value="فيلا حديثة">فيلا حديثة</option>
              <option value="شاليه ومنتجع">شاليه ومنتجع</option>
              <option value="مجمع تجاري">مجمع تجاري</option>
              <option value="أرض استثمارية">أرض استثمارية</option>
              <option value="مزرعة ريفية">مزرعة ريفية</option>
            </select>

            <button
              type="button"
              onClick={() => onJumpToSection('properties')}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>استعراض ({filteredProperties.length})</span>
            </button>

            <button
              type="button"
              onClick={onOpenAiAdvisor}
              className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 transition-colors whitespace-nowrap flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>استشارة ذكية</span>
            </button>
          </div>
        </div>

        {/* Interactive Spatial Map + Analytical Command Deck & Multi-Tool Inspector */}
        {apiKey ? (
          <APIProvider
            apiKey={apiKey}
            language="ar"
            region="SA"
            libraries={['marker', 'places', 'routes']}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Primary Interactive Google Map Container */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col shadow-[0_20px_44px_-18px_rgba(15,23,42,0.16)]">
                {/* Attached Spatial Command Deck */}
                <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  {/* City Quick-Jump Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {cityTabs.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => handleCityJump(city)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 ${
                          selectedCity === city
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                        }`}
                      >
                        {city === 'الكل' ? 'كل عسير' : city}
                      </button>
                    ))}
                  </div>

                  {/* Heatmap Mode & Innovative Map Tools Toggles */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-xl border border-slate-200">
                      {[
                        { id: 'price' as const, label: 'الأسعار' },
                        { id: 'deals' as const, label: 'صفقات العدل' },
                        { id: 'climate' as const, label: 'الارتفاع والمناخ' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setHeatmapMode(tab.id);
                            setShowHeatmap(true);
                          }}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                            heatmapMode === tab.id && showHeatmap
                              ? 'bg-white text-blue-600 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowHeatmap((v) => !v)}
                      title={showHeatmap ? 'إخفاء الطبقة الحرارية' : 'إظهار الطبقة الحرارية'}
                      className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                        showHeatmap
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>الحرارية</span>
                    </button>
                  </div>
                </div>

                {/* Live Map Canvas with Analytical Tool Overlays */}
                <div className={`relative w-full h-[520px] lg:h-[600px] ${radarModeActive ? 'cursor-crosshair' : ''}`}>
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultCenter={CITY_COORDS['الكل']}
                    defaultZoom={CITY_COORDS['الكل'].zoom}
                    mapTypeId={mapTypeId}
                    gestureHandling="greedy"
                    streetViewControl={true}
                    mapTypeControl={false}
                    fullscreenControl={false}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    onClick={handleMapClick}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <MapCameraController
                      targetCity={selectedCity}
                      focusCoords={focusCoords}
                      resetNonce={resetNonce}
                    />

                    <VectorHeatLayer
                      zones={HEATMAP_ZONES}
                      mode={heatmapMode}
                      enabled={showHeatmap}
                      selectedZoneId={selectedZone.id}
                      onSelectZone={(z) => {
                        setSelectedZone(z);
                        setFocusCoords({ lat: z.lat, lng: z.lng, zoom: 13 });
                        setInspectorTab('zone');
                      }}
                    />

                    <SarawatCorridorOverlay enabled={showCorridor} />

                    <RadarScanCircle center={radarPoint} radiusKm={radarRadiusKm} />

                    {radarPoint && (
                      <AdvancedMarker position={radarPoint} title="نقطة المسح المكاني" zIndex={140}>
                        <div className="w-8 h-8 rounded-full bg-blue-600 text-white border-2 border-white shadow-lg flex items-center justify-center ring-4 ring-blue-500/30">
                          <Crosshair className="w-4 h-4" />
                        </div>
                      </AdvancedMarker>
                    )}

                    {routeActive && (
                      <>
                        <MountainRouteLayer
                          origin={routeOrigin}
                          destination={routeDestination}
                          onRouteComputed={setRouteSummary}
                          onError={setRouteError}
                          onLoadingChange={setRouteLoading}
                        />
                        <AdvancedMarker
                          position={routeDestination}
                          title={routeDestinationLabel}
                          zIndex={135}
                        >
                          <div className="px-2.5 py-1 rounded-full bg-slate-900 text-white border-2 border-white shadow-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap">
                            <span className="w-2 h-2 rounded-full bg-teal-400" />
                            <span>{routeDestinationLabel}</span>
                          </div>
                        </AdvancedMarker>
                      </>
                    )}

                    {filteredProperties.map((prop) => (
                      <PropertyAdvancedMarker
                        key={prop.id}
                        property={prop}
                        isSelected={selectedPropertyId === prop.id}
                        isCompared={compareIds.includes(prop.id)}
                        onSelect={() => {
                          setSelectedPropertyId(prop.id);
                          setNearbyPlaces([]);
                          const matchingZone = HEATMAP_ZONES.find((z) => z.city === prop.city);
                          if (matchingZone) setSelectedZone(matchingZone);
                        }}
                        onClose={() => setSelectedPropertyId(null)}
                        onToggleCompare={onToggleCompare}
                        onOpenProperty={onOpenProperty}
                        onRouteFromHere={(p) => {
                          setSelectedPropertyId(p.id);
                          setRadarPoint(null);
                          setRouteActive(true);
                          setInspectorTab('route');
                        }}
                      />
                    ))}

                    <NearbyPlacesLayer
                      places={nearbyPlaces}
                      onSelectPlace={(pl) =>
                        setFocusCoords({ lat: pl.lat, lng: pl.lng, zoom: 15 })
                      }
                    />
                  </GoogleMap>

                  {/* Top-Right Floating Map Layer + Analytical Tools Toolbar */}
                  <div className="absolute top-3 right-3 z-10 flex flex-wrap items-center gap-1.5 bg-white/94 backdrop-blur-md p-1 rounded-xl border border-slate-200/90 shadow-md max-w-[92%]">
                    {(
                      [
                        { id: 'terrain', label: 'تضاريس' },
                        { id: 'hybrid', label: 'قمر صناعي' },
                        { id: 'roadmap', label: 'طرق' },
                      ] as const
                    ).map((layer) => (
                      <button
                        key={layer.id}
                        type="button"
                        onClick={() => setMapTypeId(layer.id)}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          mapTypeId === layer.id
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {layer.label}
                      </button>
                    ))}
                    <span className="w-px h-4 bg-slate-200 mx-0.5" />
                    <button
                      type="button"
                      onClick={() => {
                        setRadarModeActive((v) => !v);
                        setInspectorTab('radar');
                      }}
                      title="انقر على الخريطة لمسح أي موقع وتقدير سعر المتر"
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
                        radarModeActive
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                      }`}
                    >
                      <Radar className="w-3.5 h-3.5" />
                      <span>{radarModeActive ? 'وضع المسح مُفعّل' : 'مسح أي نقطة'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCorridor((v) => !v)}
                      title="إظهار المحور السياحي الرابط بين مدن عسير"
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap ${
                        showCorridor
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-teal-700'
                      }`}
                    >
                      <Waypoints className="w-3.5 h-3.5" />
                      <span>محور السروات</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetView}
                      title="إعادة ضبط العرض لكل عسير"
                      className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>إعادة ضبط</span>
                    </button>
                  </div>

                  {/* Top-Left Floating Live Elevation & Summer Climate HUD */}
                  <div className="hidden sm:flex absolute top-3 left-3 z-10 items-center gap-3 bg-slate-900/90 backdrop-blur-md text-white px-3.5 py-2 rounded-xl border border-slate-700/80 shadow-md text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <Mountain className="w-3.5 h-3.5 text-sky-400" />
                      <span className="text-slate-300">الارتفاع:</span>
                      <span className="font-bold tabular-nums">
                        {radarSpotMetrics
                          ? `${radarSpotMetrics.estimatedElevationMeters.toLocaleString('en-US')} م`
                          : cityClimate.elevationRange}
                      </span>
                    </div>
                    <span className="w-px h-3.5 bg-slate-700" />
                    <div className="flex items-center gap-1.5">
                      <ThermometerSun className="w-3.5 h-3.5 text-teal-400" />
                      <span className="text-slate-300">الصيف:</span>
                      <span className="font-bold tabular-nums">{cityClimate.summerTemp}</span>
                    </div>
                  </div>

                  {/* Bottom Interactive Prompt Banner when Radar Mode is active */}
                  {radarModeActive && (
                    <div className="absolute bottom-3 inset-x-3 sm:inset-x-auto sm:right-3 z-10 bg-slate-900/92 backdrop-blur-md text-white px-3.5 py-2 rounded-xl border border-slate-700 shadow-lg flex items-center justify-between gap-3 text-xs">
                      <span className="flex items-center gap-2">
                        <Crosshair className="w-4 h-4 text-teal-400 shrink-0" />
                        <span>انقر على أي مكان بالخريطة لقياس سعر المتر التقديري وأقرب العقارات والخدمات</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setRadarModeActive(false)}
                        className="p-1 text-slate-300 hover:text-white rounded-md"
                        aria-label="إغلاق وضع المسح"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Crisp Bottom Thermal Legend & Active Route Strip */}
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="font-semibold text-slate-900">
                      مقياس{' '}
                      {heatmapMode === 'price'
                        ? 'حرارة الأسعار'
                        : heatmapMode === 'deals'
                          ? 'نشاط صفقات العدل'
                          : 'الارتفاع والمناخ'}
                      :
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`w-3 h-3 rounded-sm inline-block ${
                          heatmapMode === 'deals'
                            ? 'bg-rose-600/85'
                            : heatmapMode === 'climate'
                              ? 'bg-sky-600/85'
                              : 'bg-orange-600/85'
                        }`}
                      />
                      <span>ذروة مرتفعة</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`w-3 h-3 rounded-sm inline-block ${
                          heatmapMode === 'climate' ? 'bg-teal-600/80' : 'bg-blue-600/80'
                        }`}
                      />
                      <span>متوسط نشط</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`w-3 h-3 rounded-sm inline-block ${
                          heatmapMode === 'climate' ? 'bg-indigo-500/75' : 'bg-teal-600/75'
                        }`}
                      />
                      <span>فرصة نمو</span>
                    </span>
                  </div>

                  {filteredProperties.length === 0 ? (
                    <button
                      type="button"
                      onClick={handleResetView}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                    >
                      لا توجد عقارات مطابقة — عرض كل عقارات عسير
                    </button>
                  ) : (
                    <span className="tabular-nums font-medium text-slate-700">
                      {filteredProperties.length} عقار ظاهر على الخريطة
                    </span>
                  )}
                </div>
              </div>

              {/* Right Analytical Spatial Inspector Panel */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xs">
                <div className="space-y-4">
                  {/* Spotlight Card for Active Property */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                    {selectedProperty.imageUrl ? (
                      <div className="relative h-28 w-full">
                        <img
                          src={selectedProperty.imageUrl}
                          alt={selectedProperty.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                        <div className="absolute bottom-2 inset-x-3 flex items-end justify-between gap-2 text-white">
                          <div className="min-w-0">
                            <div className="text-[10px] text-sky-300 font-semibold">
                              {selectedProperty.city} · {selectedProperty.category}
                            </div>
                            <div className="text-xs font-bold truncate">{selectedProperty.title}</div>
                          </div>
                          <span className="text-xs font-bold tabular-nums bg-blue-600/90 px-2 py-0.5 rounded-lg shrink-0">
                            {(selectedProperty.priceSar / 1_000_000).toFixed(2)} م
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-slate-900 text-white flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] text-sky-300 font-semibold">
                            {selectedProperty.city} · {selectedProperty.category}
                          </div>
                          <div className="text-xs font-bold truncate">{selectedProperty.title}</div>
                        </div>
                        <span className="text-xs font-bold tabular-nums bg-blue-600 px-2 py-0.5 rounded-lg shrink-0">
                          {(selectedProperty.priceSar / 1_000_000).toFixed(2)} م
                        </span>
                      </div>
                    )}

                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-600 tabular-nums">
                        {selectedProperty.areaSqm.toLocaleString('en-US')} م² · ارتفاع{' '}
                        {selectedProperty.elevationMeters.toLocaleString('en-US')} م
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenProperty(selectedProperty)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap flex items-center gap-1 shrink-0"
                      >
                        <span>تفاصيل العقار</span>
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* 4-Tab Analytical Switcher */}
                  <div className="grid grid-cols-4 p-1 bg-slate-100 rounded-xl border border-slate-200 gap-0.5">
                    {(
                      [
                        { id: 'zone', label: 'النطاق' },
                        { id: 'route', label: 'المسار' },
                        { id: 'radar', label: 'رادار المسح' },
                        { id: 'properties', label: `العقارات` },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setInspectorTab(t.id)}
                        className={`py-1.5 text-[11px] font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          inspectorTab === t.id
                            ? 'bg-white text-blue-600 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* TAB 1: Zone Telemetry + Quick District Switcher */}
                  {inspectorTab === 'zone' && (
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {selectedZone.city} — {selectedZone.district}
                          </h3>
                          <p className="text-[11px] text-blue-600 font-semibold mt-0.5">
                            {getHeatZoneColor(selectedZone, heatmapMode).levelLabel}
                          </p>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">
                          {selectedZone.lat.toFixed(2)}°N
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] text-slate-500">متوسط المتر (العدل)</div>
                          <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                            {selectedZone.avgPricePerSqm.toLocaleString('en-US')} ر.س
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] text-slate-500">صفقات 30 يوماً</div>
                          <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                            {selectedZone.dealsLast30Days} صفقة
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] text-slate-500">النمو الربع سنوي</div>
                          <div className="text-sm font-bold text-teal-600 tabular-nums mt-0.5 flex items-center gap-1">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>+{selectedZone.quarterlyGrowthPct}%</span>
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                          <div className="text-[10px] text-slate-500">الارتفاع الجبلي</div>
                          <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                            {selectedZone.elevationMeters.toLocaleString('en-US')} م
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-700">مؤشر الجاذبية السياحية والعائد</span>
                          <span className="font-bold text-blue-600 tabular-nums">
                            {selectedZone.tourismYieldIndex} / 100
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-blue-600 to-teal-500 transition-all duration-300"
                            style={{ width: `${selectedZone.tourismYieldIndex}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1 max-h-[118px] overflow-y-auto pl-1">
                        {HEATMAP_ZONES.map((z) => {
                          const isActive = selectedZone.id === z.id;
                          return (
                            <button
                              key={z.id}
                              type="button"
                              onClick={() => {
                                setSelectedZone(z);
                                setFocusCoords({ lat: z.lat, lng: z.lng, zoom: 13 });
                              }}
                              className={`w-full text-right px-2.5 py-1.5 rounded-xl text-[11px] flex items-center justify-between gap-2 transition-colors border ${
                                isActive
                                  ? 'bg-blue-50/70 border-blue-200 text-slate-900 font-semibold'
                                  : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              <span className="truncate flex items-center gap-1.5">
                                <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                                <span className="truncate">
                                  {z.city} · {z.district}
                                </span>
                              </span>
                              <span className="font-semibold tabular-nums text-slate-900 shrink-0">
                                {z.avgPricePerSqm.toLocaleString('en-US')} ر.س
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Mountain Route & Travel Time Calculator (Routes API) */}
                  {inspectorTab === 'route' && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-900">
                          حاسبة المسار والزمن الجبلي الفعلي
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          رسم مسار الطرق السريعة والجبلية وحساب الزمن والمسافة بين نقطة البداية ومعالم عسير.
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                        <div>
                          <div className="text-[10px] text-slate-500">نقطة الانطلاق</div>
                          <div className="font-semibold text-slate-900 truncate mt-0.5">
                            {routeOriginLabel}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="route-target" className="text-[10px] text-slate-500 block">
                            اختر الوجهة أو معلم الاستكشاف
                          </label>
                          <select
                            id="route-target"
                            value={routeTargetId}
                            onChange={(e) => {
                              setRouteTargetId(e.target.value);
                              setRouteActive(true);
                            }}
                            className="w-full px-2.5 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-600"
                          >
                            <optgroup label="معالم ومحاور عسير">
                              {ASIR_LANDMARKS.map((lm) => (
                                <option key={lm.id} value={lm.id}>
                                  {lm.name} ({lm.city})
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="المقارنة مع عقار آخر">
                              {PROPERTIES.filter((p) => p.id !== selectedProperty.id).map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setRouteActive(true)}
                            disabled={routeLoading}
                            className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5"
                          >
                            {routeLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <RouteIcon className="w-3.5 h-3.5" />
                            )}
                            <span>{routeActive ? 'تحديث المسار على الخريطة' : 'حساب ورسم المسار'}</span>
                          </button>

                          {routeActive && (
                            <button
                              type="button"
                              onClick={() => setRouteActive(false)}
                              className="px-2.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
                            >
                              مسح
                            </button>
                          )}
                        </div>
                      </div>

                      {routeError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700">
                          {routeError}
                        </div>
                      )}

                      {routeActive && routeSummary && (
                        <div className="grid grid-cols-3 gap-2">
                          <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                            <div className="text-[10px] text-blue-700">مسافة الطريق</div>
                            <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                              {routeSummary.distanceKm} كم
                            </div>
                          </div>
                          <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200">
                            <div className="text-[10px] text-teal-700">زمن القيادة</div>
                            <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                              {routeSummary.durationMinutes >= 60
                                ? `${Math.floor(routeSummary.durationMinutes / 60)}س ${routeSummary.durationMinutes % 60}د`
                                : `${routeSummary.durationMinutes} دقيقة`}
                            </div>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                            <div className="text-[10px] text-slate-500">خط مستقيم</div>
                            <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                              {straightDistanceKm.toFixed(1)} كم
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: Interactive Spatial Radar & Price Spot Estimator */}
                  {inspectorTab === 'radar' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">رادار المسح المكاني</h3>
                          <p className="text-[11px] text-slate-500">
                            قدّر سعر المتر واكشف العقارات داخل نطاق البحث.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRadarModeActive((v) => !v)}
                          className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border transition-colors whitespace-nowrap flex items-center gap-1 ${
                            radarModeActive
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                          }`}
                        >
                          <Crosshair className="w-3 h-3" />
                          <span>{radarModeActive ? 'انقر بالخريطة' : 'تحديد نقطة'}</span>
                        </button>
                      </div>

                      {/* Radius Picker */}
                      <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[11px] font-semibold text-slate-700">نصف قطر المسح:</span>
                        <div className="flex items-center gap-1">
                          {[2, 5, 10, 20].map((rKm) => (
                            <button
                              key={rKm}
                              type="button"
                              onClick={() => setRadarRadiusKm(rKm)}
                              className={`px-2 py-1 text-[11px] font-bold rounded-lg tabular-nums transition-colors ${
                                radarRadiusKm === rKm
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {rKm} كم
                            </button>
                          ))}
                        </div>
                      </div>

                      {radarPoint && radarSpotMetrics ? (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200">
                              <div className="text-[10px] text-blue-700">السعر التقديري للمتر</div>
                              <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                                {radarSpotMetrics.estimatedPricePerSqm.toLocaleString('en-US')} ر.س
                              </div>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                              <div className="text-[10px] text-slate-500">أقرب نطاق مسعر</div>
                              <div className="text-xs font-bold text-slate-900 truncate mt-1">
                                {radarSpotMetrics.nearestZone.city} ({radarSpotMetrics.nearestZoneDistanceKm.toFixed(1)} كم)
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1 max-h-[120px] overflow-y-auto pl-1">
                            <div className="text-[10px] font-semibold text-slate-500">
                              العقارات مرتبة حسب القرب من نقطة المسح:
                            </div>
                            {propertiesByRadarDistance.slice(0, 4).map(({ property: p, distanceKm }) => {
                              const inside = distanceKm <= radarRadiusKm;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedPropertyId(p.id);
                                    setFocusCoords({
                                      lat: p.coordinates.lat,
                                      lng: p.coordinates.lng,
                                      zoom: 13,
                                    });
                                  }}
                                  className={`w-full text-right px-2.5 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 transition-colors ${
                                    inside
                                      ? 'bg-teal-50/70 border-teal-200 text-slate-900'
                                      : 'bg-white border-slate-100 text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="truncate font-semibold">{p.title}</span>
                                  <span
                                    className={`tabular-nums font-bold shrink-0 ${
                                      inside ? 'text-teal-700' : 'text-slate-500'
                                    }`}
                                  >
                                    {distanceKm.toFixed(1)} كم
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </>
                      ) : (
                        <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
                          <Radar className="w-6 h-6 text-blue-600 mx-auto" />
                          <p className="text-xs text-slate-600 leading-relaxed">
                            فعّل «تحديد نقطة» ثم انقر فوق أي حي أو جبل في الخريطة لتقدير متوسط السعر المرجعي والمسافات والخدمات داخل النطاق.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setRadarModeActive(true);
                              setRadarPoint(selectedProperty.coordinates);
                            }}
                            className="px-3 py-1.5 text-[11px] font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                          >
                            مسح حول {selectedProperty.city} الآن
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: Filtered Properties List */}
                  {inspectorTab === 'properties' && (
                    <div className="space-y-1.5 max-h-[268px] overflow-y-auto pl-1">
                      {filteredProperties.map((prop) => {
                        const active = selectedProperty.id === prop.id;
                        return (
                          <button
                            key={prop.id}
                            type="button"
                            onClick={() => {
                              setSelectedPropertyId(prop.id);
                              setRadarPoint(null);
                              setFocusCoords({
                                lat: prop.coordinates.lat,
                                lng: prop.coordinates.lng,
                                zoom: 14,
                              });
                              const matchingZone = HEATMAP_ZONES.find((z) => z.city === prop.city);
                              if (matchingZone) setSelectedZone(matchingZone);
                            }}
                            className={`w-full text-right p-2.5 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                              active
                                ? 'bg-blue-50/70 border-blue-300'
                                : 'bg-slate-50 border-slate-200 hover:bg-white'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] text-blue-600 font-semibold">
                                {prop.city} · {prop.category}
                              </div>
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {prop.title}
                              </div>
                            </div>
                            <span className="text-xs font-bold text-slate-900 tabular-nums shrink-0">
                              {(prop.priceSar / 1_000_000).toFixed(2)} م
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Places API (New) Nearby Amenities Explorer (Adapts dynamically to Property OR Radar Pin) */}
                  <NearbyAmenitiesControls
                    anchorCoords={placesAnchorCoords}
                    anchorLabel={placesAnchorLabel}
                    radiusMeters={placesSearchRadius}
                    onPlacesFound={setNearbyPlaces}
                    onFocusPlace={(pl) => setFocusCoords({ lat: pl.lat, lng: pl.lng, zoom: 15 })}
                  />
                </div>

                {/* Selected Property Quick Footer */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-blue-600" />
                      <span>العقار المركز عليه بالخريطة</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {selectedProperty.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCompare(selectedProperty.id)}
                    className={`px-3 py-1.5 text-[11px] font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      compareIds.includes(selectedProperty.id)
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                    }`}
                  >
                    {compareIds.includes(selectedProperty.id) ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Plus className="w-3 h-3" />
                    )}
                    <span>{compareIds.includes(selectedProperty.id) ? 'في المقارنة' : 'أضف للمقارنة'}</span>
                  </button>
                </div>
              </div>
            </div>
          </APIProvider>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <Compass className="w-8 h-8 text-blue-600 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">
              الخريطة المكانية جاهزة للتفعيل عبر مفتاح Google Maps Platform
            </h3>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              لم يتم العثور على مفتاح الخريطة في متغيرات البيئة الحالية. يمكنك استعراض جميع نطاقات النماص وأبها ومنطقة عسير والأسعار اللحظية أدناه.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 text-right">
              {HEATMAP_ZONES.slice(0, 4).map((z) => (
                <div key={z.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>{z.city}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{z.district}</div>
                  <div className="text-sm font-bold text-blue-600 tabular-nums mt-2">
                    {z.avgPricePerSqm.toLocaleString('en-US')} ر.س/م²
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full-Width 4-Column Live Ministry of Justice KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="text-xs text-slate-500">متوسط المتر في النماص (مؤشر العدل)</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-1.5">
              {(mojLive?.summary.namasAvgSqm ?? 4250).toLocaleString('en-US')}{' '}
              <span className="text-xs font-medium text-slate-500">ر.س/م²</span>
            </div>
            <div className="text-[11px] text-teal-600 font-semibold mt-1">
              نمو ربع سنوي +15.2%
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="text-xs text-slate-500">متوسط المتر في أبها (مؤشر العدل)</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-1.5">
              {(mojLive?.summary.abhaAvgSqm ?? 4480).toLocaleString('en-US')}{' '}
              <span className="text-xs font-medium text-slate-500">ر.س/م²</span>
            </div>
            <div className="text-[11px] text-teal-600 font-semibold mt-1">
              نمو ربع سنوي +10.6%
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <div className="text-xs text-slate-500">صفقات محور عسير اليوم</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums mt-1.5">
              {mojLive?.summary.dailyDealsCount ?? 148}{' '}
              <span className="text-xs font-medium text-slate-500">صفقة موثقة</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
              تداول بقيمة {mojLive?.summary.dailyVolumeMillionsSar ?? 118.4} مليون ر.س
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-900 shadow-sm">
            <div className="text-xs text-slate-400">أعلى زخم نمو في المنطقة</div>
            <div className="text-lg font-display font-bold text-sky-400 mt-1.5 truncate">
              رجال ألمع والنماص
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              نمو متسارع للسياحة التراثية والمصيفية في عسير
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
