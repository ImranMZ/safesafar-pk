"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MapView, type MapLine, type MapMarker, type MapTone } from "@/components/map/map-view";
import { PlaceSearch } from "@/components/place-search";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  InlineNote,
  PageHeader,
  SectionHeading,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import {
  HAZARD_CATEGORY_GLYPH,
  REPORT_CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  DEMO_TO_REPORT_CATEGORY,
} from "@/lib/catalog";
import { distanceKm, distancePointToRouteKm, toLatLngs } from "@/lib/geo";
import { formatDistanceMeters, formatDurationSeconds, formatKm } from "@/lib/format";
import { presetPlace, type PlaceOption } from "@/lib/places";
import type { RideMode } from "@/lib/demo/types";
import type { CorridorRecord } from "@/lib/synthetic/types";

type RouteResult = {
  distance: number;
  duration: number;
  geometry: { type: "LineString"; coordinates: [number, number][] };
};

type ContextKind = "hazard" | "report" | "facility" | "corridor";

type ContextItem = {
  id: string;
  kind: ContextKind;
  title: string;
  meta: string;
  body: string;
  note: string;
  lat: number;
  lng: number;
  distanceKm: number;
  glyph: string;
  tone: MapTone;
  corridorCode?: string;
};

type CampusPair = { fromId: string; toId: string; label: string; note: string };

const MODES: { key: RideMode; label: string; icon: IconName; service: string }[] = [
  { key: "driving", label: "Drive", icon: "car", service: "car profile" },
  { key: "walking", label: "Walk", icon: "walk", service: "foot profile" },
  { key: "cycling", label: "Cycle", icon: "bike", service: "bike profile" },
];

const QUICK_PAIRS: { from: Parameters<typeof presetPlace>[0]; to: Parameters<typeof presetPlace>[0]; label: string }[] = [
  { from: "lhr", to: "fsd", label: "Lahore → Faisalabad" },
  { from: "lhr", to: "shk", label: "Lahore → Sheikhupura" },
  { from: "mul", to: "bwp", label: "Multan → Bahawalpur" },
  { from: "rwp", to: "gjt", label: "Rawalpindi → Gujrat" },
];

const CAMPUS_PAIRS: CampusPair[] = [
  { fromId: "SS-POI-LHR-001", toId: "SS-POI-LHR-002", label: "LUMS → FAST (Lahore)", note: "Reference campuses — no safety claim." },
  { fromId: "SS-POI-LHR-004", toId: "SS-POI-LHR-003", label: "UET → Punjab University", note: "Reference campuses — no safety claim." },
  { fromId: "SS-POI-LHR-001", toId: "SS-POI-LHR-008", label: "LUMS → LSE", note: "Reference campuses — no safety claim." },
];

const FACILITY_GLYPH: Record<string, string> = { hospital: "H", police: "P", pharmacy: "Rx", rescue: "R" };
const FACILITY_TONE: Record<string, MapTone> = { hospital: "rose", police: "sky", pharmacy: "leaf", rescue: "marigold" };
const CORRIDOR_KM = 1.5;
const CORRIDOR_HOTSPOT_KM = 3;
const CORRIDOR_MATCH_KM = 120;

export function JourneyPlanner() {
  const router = useRouter();
  const universe = useUniverse();
  const { state, addSavedItem, startRide } = useDemo();

  const [origin, setOrigin] = useState<PlaceOption | null>(() => presetPlace("lhr"));
  const [destination, setDestination] = useState<PlaceOption | null>(() => presetPlace("fsd"));
  const [mode, setMode] = useState<RideMode>("driving");
  const [routes, setRoutes] = useState<RouteResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [overlayOn, setOverlayOn] = useState(true);
  const [showHazards, setShowHazards] = useState(true);
  const [showReports, setShowReports] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showCorridors] = useState(true);
  const [contextTab, setContextTab] = useState<ContextKind>("hazard");
  const [selectedCorridorCode] = useState<string>("auto");
  const autoRan = useRef(false);

  const selectedRoute = routes[selectedIndex] ?? null;
  const coords = selectedRoute?.geometry.coordinates ?? null;

  const campusPairs = useMemo(() => {
    const byId = new Map(universe.pointsOfInterest.map((p) => [p.id, p]));
    return CAMPUS_PAIRS.flatMap((pair) => {
      const from = byId.get(pair.fromId);
      const to = byId.get(pair.toId);
      if (!from || !to) return [];
      return [{
        label: pair.label,
        note: pair.note,
        from: {
          id: from.id,
          label: from.name,
          detail: `${from.category_label} • ${from.city_label} • public reference (no safety data)`,
          lat: from.latitude,
          lng: from.longitude,
          source: "public-reference",
          kind: "poi" as const,
          category: from.category,
          data_basis: from.data_basis,
          aliases: from.aliases,
        } satisfies PlaceOption,
        to: {
          id: to.id,
          label: to.name,
          detail: `${to.category_label} • ${to.city_label} • public reference (no safety data)`,
          lat: to.latitude,
          lng: to.longitude,
          source: "public-reference",
          kind: "poi" as const,
          category: to.category,
          data_basis: to.data_basis,
          aliases: to.aliases,
        } satisfies PlaceOption,
      }];
    });
  }, [universe.pointsOfInterest]);

  const matchedCorridors = useMemo(() => {
    const endpoints = [origin, destination].filter((p): p is PlaceOption => Boolean(p));
    if (endpoints.length === 0) return [] as CorridorRecord[];
    const endpointCodes = new Set<string>();
    for (const ep of endpoints) {
      const preset = /^preset-([a-z]+)$/i.exec(ep.id);
      if (preset) {
        endpointCodes.add(preset[1].toUpperCase());
        continue;
      }
      let best: { code: string; d: number } | null = null;
      for (const district of universe.districts) {
        const d = distanceKm({ lat: ep.lat, lng: ep.lng }, { lat: district.lat, lng: district.lng });
        if (!best || d < best.d) best = { code: district.code, d };
      }
      if (best && best.d <= 25) endpointCodes.add(best.code);
    }
    return universe.corridors.filter((corridor) => {
      const codeMatch = corridor.district_codes.some((code) => endpointCodes.has(code));
      if (codeMatch) return true;
      return endpoints.some((ep) =>
        corridor.waypoints.some((wp) => distanceKm({ lat: ep.lat, lng: ep.lng }, { lat: wp.lat, lng: wp.lng }) <= CORRIDOR_MATCH_KM),
      );
    });
  }, [origin, destination, universe.corridors, universe.districts]);

  const activeCorridor = useMemo(() => {
    if (selectedCorridorCode !== "auto") {
      return universe.corridors.find((c) => c.code === selectedCorridorCode) ?? matchedCorridors[0] ?? null;
    }
    return matchedCorridors[0] ?? null;
  }, [selectedCorridorCode, matchedCorridors, universe.corridors]);

  const fetchRoutes = useCallback(
    async (from: PlaceOption, to: PlaceOption, travelMode: RideMode) => {
      if (from.lat === to.lat && from.lng === to.lng) {
        setError("Choose two different places for the journey.");
        setRoutes([]);
        return;
      }
      setLoading(true);
      setError(null);
      setSaveNote(null);
      setHasSearched(true);
      try {
        const response = await fetch("/api/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: [from.lng, from.lat],
            destination: [to.lng, to.lat],
            mode: travelMode,
          }),
        });
        const payload = (await response.json()) as { routes?: RouteResult[]; error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Could not calculate a route.");
        const nextRoutes = Array.isArray(payload.routes) ? payload.routes : [];
        if (nextRoutes.length === 0) throw new Error("No route was returned for these places.");
        setRoutes(nextRoutes);
        setSelectedIndex(0);
      } catch (cause) {
        setRoutes([]);
        setError(cause instanceof Error ? cause.message : "Could not calculate a route. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (autoRan.current) return;
    autoRan.current = true;
    if (origin && destination) void fetchRoutes(origin, destination, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearResults = () => {
    setRoutes([]);
    setError(null);
    setHasSearched(false);
    setSaveNote(null);
    setSelectedIndex(0);
  };

  const applyQuickPair = (pair: (typeof QUICK_PAIRS)[number]) => {
    const from = presetPlace(pair.from);
    const to = presetPlace(pair.to);
    setOrigin(from);
    setDestination(to);
    setRoutes([]);
    setError(null);
    setSaveNote(null);
    void fetchRoutes(from, to, mode);
  };

  const swap = () => {
    setOrigin(destination);
    setDestination(origin);
    clearResults();
  };

  const handleMode = (next: RideMode) => {
    setMode(next);
    clearResults();
  };

  // Synthetic corridor overlay — hazards, approved reports, facilities within 1.5 km.
  // Corridor hotspots use a wider 3 km radius (synthetic context only) and follow the active corridor.
  const contextItems = useMemo<ContextItem[]>(() => {
    if (!coords || !overlayOn) return [];
    const items: ContextItem[] = [];
    for (const hazard of universe.hazards) {
      const d = distancePointToRouteKm({ lat: hazard.latitude, lng: hazard.longitude }, coords);
      if (d <= CORRIDOR_KM) {
        items.push({
          id: hazard.id,
          kind: "hazard",
          title: hazard.title,
          meta: `${hazard.city_label} • ${SEVERITY_LABELS[hazard.severity]} (illustrative) • ${formatKm(d)} from route corridor`,
          body: hazard.description,
          note: hazard.disclaimer,
          lat: hazard.latitude,
          lng: hazard.longitude,
          distanceKm: d,
          glyph: HAZARD_CATEGORY_GLYPH[hazard.category],
          tone: SEVERITY_TONE[hazard.severity],
        });
      }
    }
    for (const report of state.reports) {
      if (report.status !== "approved") continue;
      const d = distancePointToRouteKm({ lat: report.latitude, lng: report.longitude }, coords);
      if (d <= CORRIDOR_KM) {
        items.push({
          id: report.id,
          kind: "report",
          title: `${REPORT_CATEGORY_LABELS[report.category]} (demo observation)`,
          meta: `${report.zone}, ${report.city_label} • synthetic community layer • ${formatKm(d)} from corridor`,
          body: report.description,
          note: "Simulated community observation — not a real incident or location.",
          lat: report.latitude,
          lng: report.longitude,
          distanceKm: d,
          glyph: report.category === "road_hazard" || report.category === "infrastructure" ? "!" : "C",
          tone: "teal",
        });
      }
    }
    for (const facility of universe.facilities) {
      const d = distancePointToRouteKm({ lat: facility.latitude, lng: facility.longitude }, coords);
      if (d <= CORRIDOR_KM) {
        items.push({
          id: facility.id,
          kind: "facility",
          title: facility.name,
          meta: `${facility.category_label} • synthetic facility • ${formatKm(d)} from corridor`,
          body: `${facility.address} • ${facility.hours}`,
          note: facility.disclaimer,
          lat: facility.latitude,
          lng: facility.longitude,
          distanceKm: d,
          glyph: FACILITY_GLYPH[facility.category],
          tone: FACILITY_TONE[facility.category],
        });
      }
    }
    if (activeCorridor) {
      for (const hotspot of universe.corridorHotspots) {
        if (hotspot.corridor_code !== activeCorridor.code) continue;
        const d = distancePointToRouteKm({ lat: hotspot.latitude, lng: hotspot.longitude }, coords);
        if (d <= CORRIDOR_HOTSPOT_KM) {
          items.push({
            id: hotspot.id,
            kind: "corridor",
            corridorCode: hotspot.corridor_code,
            title: hotspot.title,
            meta: `${activeCorridor.short_label} • ${REPORT_CATEGORY_LABELS[DEMO_TO_REPORT_CATEGORY[hotspot.category]]} • ${SEVERITY_LABELS[hotspot.severity]} (illustrative) • ${formatKm(d)} from route`,
            body: hotspot.description,
            note: hotspot.disclaimer,
            lat: hotspot.latitude,
            lng: hotspot.longitude,
            distanceKm: d,
            glyph: "C",
            tone: SEVERITY_TONE[hotspot.severity],
          });
        }
      }
    }
    return items.sort((a, b) => a.distanceKm - b.distanceKm);
  }, [coords, overlayOn, universe.hazards, universe.facilities, universe.corridorHotspots, state.reports, activeCorridor]);

  const filteredContext = contextItems.filter((item) =>
    item.kind === "hazard"
      ? showHazards
      : item.kind === "report"
        ? showReports
        : item.kind === "facility"
          ? showFacilities
          : showCorridors,
  );

  const lines = useMemo<MapLine[]>(() => {
    const result: MapLine[] = [];
    if (activeCorridor && overlayOn && showCorridors) {
      result.push({
        id: `corridor-${activeCorridor.code}`,
        positions: activeCorridor.path.map(([lat, lng]) => [lat, lng] as [number, number]),
        color: "#8a5a10",
        weight: 4,
        opacity: 0.75,
        dashArray: "8 8",
      });
    }
    routes.forEach((route, index) => {
      if (index === selectedIndex) return;
      result.push({
        id: `alt-${index}-${route.distance}`,
        positions: toLatLngs(route.geometry.coordinates),
        color: "#0f766e",
        weight: 3,
        opacity: 0.4,
        dashArray: "3 8",
      });
    });
    if (selectedRoute && origin && destination) {
      result.push({
        id: `primary-${selectedIndex}-${selectedRoute.distance}-${mode}`,
        positions: toLatLngs(selectedRoute.geometry.coordinates),
        color: "#0e4d3a",
        weight: 6,
        opacity: 0.95,
        className: "route-line--primary",
      });
    }
    return result;
  }, [routes, selectedIndex, selectedRoute, origin, destination, mode, activeCorridor, overlayOn, showCorridors]);

  const markers = useMemo<MapMarker[]>(() => {
    const result: MapMarker[] = [];
    const overlaySlice = filteredContext.slice(0, 80);
    for (const item of overlaySlice) {
      result.push({
        id: `ctx-${item.id}`,
        lat: item.lat,
        lng: item.lng,
        glyph: item.glyph,
        tone: item.tone,
        kind: item.kind === "corridor" ? "pin" : "dot",
        zIndexOffset: item.kind === "corridor" ? 220 : 100,
        popup: {
          title: item.title,
          meta:
            item.kind === "hazard"
              ? "Synthetic hazard"
              : item.kind === "report"
                ? "Demo community observation"
                : item.kind === "facility"
                  ? "Synthetic facility"
                  : "Synthetic corridor context",
          body: (
            <>
              <div>{item.body}</div>
              <div className="mt-1 text-xs text-inkMuted">{item.meta}</div>
            </>
          ),
          note: item.note,
        },
      });
    }
    if (origin) {
      result.push({
        id: "origin-marker",
        lat: origin.lat,
        lng: origin.lng,
        glyph: "A",
        tone: "emerald",
        zIndexOffset: 800,
        popup: { title: origin.label, meta: "Journey start", body: origin.detail, note: "Real place reference via OpenStreetMap or preset. Not synthetic data." },
      });
    }
    if (destination) {
      result.push({
        id: "destination-marker",
        lat: destination.lat,
        lng: destination.lng,
        glyph: "B",
        tone: "rose",
        zIndexOffset: 800,
        popup: { title: destination.label, meta: "Journey destination", body: destination.detail, note: "Real place reference via OpenStreetMap or preset. Not synthetic data." },
      });
    }
    return result;
  }, [filteredContext, origin, destination]);

  const bounds = useMemo<[[number, number], [number, number]] | null>(() => {
    const points: [number, number][] = [];
    if (coords) points.push(...toLatLngs(coords));
    if (activeCorridor && overlayOn && showCorridors) {
      for (const [lat, lng] of activeCorridor.path) points.push([lat, lng]);
    }
    if (points.length > 0) {
      let minLat = Infinity;
      let maxLat = -Infinity;
      let minLng = Infinity;
      let maxLng = -Infinity;
      for (const [lat, lng] of points) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
      return [
        [minLat - 0.02, minLng - 0.02],
        [maxLat + 0.02, maxLng + 0.02],
      ];
    }
    if (origin && destination) {
      return [
        [Math.min(origin.lat, destination.lat) - 0.05, Math.min(origin.lng, destination.lng) - 0.05],
        [Math.max(origin.lat, destination.lat) + 0.05, Math.max(origin.lng, destination.lng) + 0.05],
      ];
    }
    return null;
  }, [coords, origin, destination, activeCorridor, overlayOn, showCorridors]);

  const mapCenter: [number, number] = origin ? [origin.lat, origin.lng] : [31.5204, 74.3587];
  const mapBoundsKey = `${selectedIndex}-${mode}-${routes.length}-${overlayOn}-${activeCorridor?.code ?? "none"}`;
  const viewKey = `journey-${selectedIndex}-${routes.length}-${mode}-${origin?.id}-${destination?.id}-${activeCorridor?.code ?? "none"}`;

  const hazardCount = contextItems.filter((c) => c.kind === "hazard").length;
  const reportCount = contextItems.filter((c) => c.kind === "report").length;
  const facilityCount = contextItems.filter((c) => c.kind === "facility").length;

  const alreadySaved = selectedRoute && origin && destination
    ? state.savedItems.some((item) => item.item_type === "route" && item.title === `${origin.label} → ${destination.label} (${mode})`)
    : false;

  const handleSave = () => {
    if (!selectedRoute || !origin || !destination) return;
    addSavedItem({
      item_type: "route",
      title: `${origin.label} → ${destination.label} (${mode})`,
      subtitle: `${MODES.find((m) => m.key === mode)?.label ?? mode} · ${formatDistanceMeters(selectedRoute.distance)} · ${formatDurationSeconds(selectedRoute.duration)}`,
      payload: {
        route: {
          origin: { label: origin.label, coordinates: [origin.lng, origin.lat] },
          destination: { label: destination.label, coordinates: [destination.lng, destination.lat] },
          mode,
          distance: selectedRoute.distance,
          duration: selectedRoute.duration,
          geometry: selectedRoute.geometry.coordinates,
        },
      },
    });
    setSaveNote("Saved to your simulated workspace. Find it under Saved places & routes.");
  };

  const handleStartRide = () => {
    if (!selectedRoute || !origin || !destination) return;
    const id = startRide({
      origin_label: origin.label,
      destination_label: destination.label,
      mode,
      expected_minutes: Math.max(1, Math.round(selectedRoute.duration / 60)),
      route: selectedRoute.geometry.coordinates,
      distance_m: selectedRoute.distance,
    });
    router.push(`/ride-safety?id=${encodeURIComponent(id)}`);
  };

  const applyCampusPair = (pair: (typeof campusPairs)[number]) => {
    setOrigin(pair.from);
    setDestination(pair.to);
    setRoutes([]);
    setError(null);
    setSaveNote(null);
    void fetchRoutes(pair.from, pair.to, mode);
  };

  return (
    <div>
      <PageHeader
        kicker="Journey planner · Real OSM routing"
        title="Plan a safar"
        urdu="سفر کی منصوبہ بندی"
        description="Search real places, get up to three OpenStreetMap routes, and see clearly-labelled synthetic context within 1.5 km of the route. Save the trip or start a simulated Safe Arrival session."
        icon="route"
        actions={<Button href="/saved" size="sm" variant="secondary" icon="bookmark">Saved trips</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="Routing and place search use real OpenStreetMap services; the route itself follows real roads. Overlay items within the 1.5 km corridor are fictional scenarios and synthetic facilities — never real incident or hazard reports."
      />

      <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* Planner panel */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald text-paper">
                  <Icon name="route" className="h-4 w-4" />
                </span>
                Your route
              </h2>
              <Badge tone="teal" dot>Live OSM</Badge>
            </div>

            <div className="relative space-y-3">
              <span className="pointer-events-none absolute left-[11px] top-[74px] hidden h-[46px] border-l-2 border-dashed border-line sm:block" aria-hidden="true" />
              <PlaceSearch
                label="Start (A)"
                value={origin}
                onSelect={(place) => {
                  setOrigin(place);
                  clearResults();
                }}
                placeholder="Search start place in Pakistan…"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={swap}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[11px] font-semibold text-inkSoft transition hover:text-emerald"
                >
                  <Icon name="refresh" className="h-3.5 w-3.5" /> Swap A / B
                </button>
              </div>
              <PlaceSearch
                label="Destination (B)"
                value={destination}
                onSelect={(place) => {
                  setDestination(place);
                  clearResults();
                }}
                placeholder="Search destination in Pakistan…"
                tone="rose"
              />
            </div>

            <div className="mt-4">
              <p className="safar-label">Travel mode</p>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Travel mode">
                {MODES.map((item) => {
                  const active = mode === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleMode(item.key)}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
                        active
                          ? "border-emerald bg-emerald text-paper shadow-[0_8px_18px_rgba(14,77,58,0.22)]"
                          : "border-line bg-white/70 text-inkSoft hover:border-emerald/30 hover:text-ink"
                      }`}
                    >
                      <Icon name={item.icon} className={`h-[18px] w-[18px] ${active ? "text-marigold" : "text-inkMuted"}`} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              className="mt-4"
              fullWidth
              size="lg"
              icon="search"
              loading={loading}
              disabled={!origin || !destination || loading}
              onClick={() => {
                if (origin && destination) void fetchRoutes(origin, destination, mode);
              }}
            >
              {loading ? "Finding routes…" : "Find routes"}
            </Button>

            <div className="mt-3">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">Quick demo pairs</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PAIRS.map((pair) => (
                  <button
                    key={pair.label}
                    type="button"
                    onClick={() => applyQuickPair(pair)}
                    className="rounded-pill border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold text-inkSoft transition hover:border-emerald/40 hover:text-emerald"
                  >
                    {pair.label}
                  </button>
                ))}
              </div>
              {campusPairs.length > 0 && (
                <div className="mt-2.5">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">Campus hops (reference places)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {campusPairs.map((pair) => (
                      <button
                        key={pair.label}
                        type="button"
                        onClick={() => applyCampusPair(pair)}
                        className="rounded-pill border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-inkSoft transition hover:border-teal/40 hover:text-teal"
                        title={pair.note}
                      >
                        {pair.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-inkMuted">Campus names/locations are public-reference records for routing demo only — no safety claim.</p>
                </div>
              )}
            </div>
          </Card>

          {/* Route results */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Route options</h2>
              {routes.length > 0 && <Badge tone="emerald">{routes.length} found</Badge>}
            </div>

            {loading && (
              <div className="space-y-2.5" aria-live="polite">
                <div className="skeleton h-[70px] w-full" />
                <div className="skeleton h-[70px] w-full" />
                <p className="text-xs text-inkMuted">Asking OpenStreetMap routing for the {MODES.find((m) => m.key === mode)?.label.toLowerCase()} route…</p>
              </div>
            )}

            {!loading && error && (
              <div className="rounded-tile border border-rose/25 bg-rose-soft/70 p-3.5 text-[13px] leading-relaxed text-ink" role="alert">
                <p className="flex items-center gap-2 font-semibold text-rose-deep">
                  <Icon name="alert" className="h-4 w-4" /> Route not available
                </p>
                <p className="mt-1.5">{error}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3"
                  icon="refresh"
                  onClick={() => origin && destination && void fetchRoutes(origin, destination, mode)}
                >
                  Try again
                </Button>
              </div>
            )}

            {!loading && !error && !hasSearched && (
              <p className="rounded-tile border border-dashed border-line bg-paper/60 p-4 text-[13px] leading-relaxed text-inkSoft">
                Pick a start and destination above, then choose <strong>Find routes</strong>. Route geometry comes from the
                OpenStreetMap routing service; nothing is stored on a server.
              </p>
            )}

            {!loading && !error && hasSearched && routes.length === 0 && (
              <EmptyState icon="route" title="No routes yet" description="Adjust your start or destination and try again." />
            )}

            {!loading && routes.length > 0 && (
              <div className="space-y-2.5" role="radiogroup" aria-label="Route options">
                {routes.map((route, index) => {
                  const active = index === selectedIndex;
                  return (
                    <button
                      key={`${route.distance}-${route.duration}-${index}`}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setSelectedIndex(index);
                        setSaveNote(null);
                      }}
                      className={`flex w-full items-center gap-3 rounded-tile border p-3.5 text-left transition ${
                        active ? "border-emerald bg-emerald-soft/60 shadow-soft" : "border-line bg-white/65 hover:border-emerald/30"
                      }`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-bold ${active ? "bg-emerald text-paper" : "bg-sand text-inkSoft"}`}>
                        {index === 0 ? "1" : index === 1 ? "2" : "3"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">{formatDurationSeconds(route.duration)}</span>
                          <span className="text-[13px] font-medium text-inkSoft">{formatDistanceMeters(route.distance)}</span>
                        </span>
                        <span className="mt-0.5 block text-[11px] font-medium text-inkMuted">
                          {index === 0 ? "Recommended by routing service" : `Alternative ${index}`} · {MODES.find((m) => m.key === mode)?.service}
                        </span>
                      </span>
                      {active && (
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald text-paper">
                          <Icon name="check" className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}

                <div className="grid grid-cols-2 gap-2 pt-1.5">
                  <Button variant="secondary" icon="bookmark" onClick={handleSave} disabled={Boolean(alreadySaved)}>
                    {alreadySaved ? "Saved" : "Save route"}
                  </Button>
                  <Button icon="shield" onClick={handleStartRide}>Start Safe Arrival</Button>
                </div>
                {saveNote && (
                  <p className="flex items-start gap-1.5 text-xs leading-relaxed text-leaf" role="status">
                    <Icon name="check" className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {saveNote}
                  </p>
                )}
                {alreadySaved && !saveNote && (
                  <p className="text-xs text-inkMuted">
                    This route is already saved.{" "}
                    <Link href="/saved" className="font-semibold text-teal hover:underline">View saved</Link>
                  </p>
                )}
                <p className="text-[11px] leading-relaxed text-inkMuted">
                  Starting Safe Arrival creates a simulated monitoring session in this browser only. No location is shared
                  and no contact is messaged.
                </p>
              </div>
            )}
          </Card>
        </div>

        {/* Map + corridor */}
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="relative">
              <div className="h-[440px] w-full sm:h-[520px] lg:h-[580px]">
                <MapView
                  center={mapCenter}
                  zoom={11}
                  bounds={bounds}
                  boundsKey={mapBoundsKey}
                  viewKey={viewKey}
                  markers={markers}
                  lines={lines}
                  className="h-full w-full"
                />
              </div>
              <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap items-center gap-1.5">
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                  <Icon name="route" className="h-3.5 w-3.5 text-emerald" />
                  {selectedRoute
                    ? `${formatDistanceMeters(selectedRoute.distance)} • ${formatDurationSeconds(selectedRoute.duration)}`
                    : "Route preview"}
                </span>
                {activeCorridor && showCorridors && overlayOn && (
                  <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-marigold/30 bg-marigold-soft/90 px-2.5 py-1 text-[11px] font-semibold text-marigold-deep shadow-soft">
                    <Icon name="flag" className="h-3.5 w-3.5" />
                    {activeCorridor.short_label} (synthetic)
                  </span>
                )}
                <SyntheticBadge label="Overlay synthetic" />
              </div>            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              <span>Tiles © OpenStreetMap contributors · Routing © OpenStreetMap contributors / routing.openstreetmap.de</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-inkSoft">
                <Icon name="alert" className="h-3.5 w-3.5 text-marigold-deep" />
                Overlay items: 1.5 km corridor
              </span>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Route-context overlay</p>
                <h2 className="font-display text-xl font-semibold text-ink">What fictional items sit near this route?</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                  A 1.5 km corridor around the selected route geometry gathers synthetic hazards, approved demo observations,
                  and synthetic facilities. This is illustrative only — it is not a safety assessment of the route.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <SyntheticBadge />
                <button
                  type="button"
                  onClick={() => setOverlayOn((v) => !v)}
                  className={`rounded-pill border px-3 py-1.5 text-[11px] font-semibold transition ${
                    overlayOn ? "border-emerald bg-emerald text-paper" : "border-line bg-white text-inkSoft"
                  }`}
                  aria-pressed={overlayOn}
                >
                  {overlayOn ? "Overlay on" : "Overlay off"}
                </button>
              </div>
            </div>

            {!coords ? (
              <p className="rounded-tile border border-dashed border-line bg-paper/60 p-4 text-[13px] leading-relaxed text-inkSoft">
                Calculate a route above to reveal synthetic context within 1.5 km of the journey.
              </p>
            ) : !overlayOn ? (
              <p className="rounded-tile border border-dashed border-line bg-paper/60 p-4 text-[13px] leading-relaxed text-inkSoft">
                The corridor overlay is switched off. Turn it on to see fictional hazards, observations, and facilities near this route.
              </p>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap gap-2">
                  {(
                    [
                      { kind: "hazard" as const, label: "Hazards", count: hazardCount, checked: showHazards, toggle: () => setShowHazards((v) => !v), icon: "alert" as IconName },
                      { kind: "report" as const, label: "Demo observations", count: reportCount, checked: showReports, toggle: () => setShowReports((v) => !v), icon: "file" as IconName },
                      { kind: "facility" as const, label: "Synthetic facilities", count: facilityCount, checked: showFacilities, toggle: () => setShowFacilities((v) => !v), icon: "building" as IconName },
                    ]
                  ).map((item) => (
                    <label
                      key={item.kind}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-pill border px-3 py-1.5 text-xs font-semibold transition ${
                        item.checked ? "border-emerald/30 bg-emerald-soft text-emerald" : "border-line bg-white/60 text-inkMuted"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => {
                          item.toggle();
                          setContextTab(item.kind);
                        }}
                        className="h-3.5 w-3.5 accent-emerald"
                      />
                      <Icon name={item.icon} className="h-3.5 w-3.5" />
                      {item.label}
                      <span className="rounded-pill bg-white/70 px-1.5 py-0.5 text-[10px] font-bold">{item.count}</span>
                    </label>
                  ))}
                </div>

                <Tabs<ContextKind>
                  size="sm"
                  className="mb-3 max-w-md"
                  value={contextTab}
                  onChange={setContextTab}
                  items={[
                    { key: "hazard", label: "Hazards", count: showHazards ? hazardCount : 0 },
                    { key: "report", label: "Observations", count: showReports ? reportCount : 0 },
                    { key: "facility", label: "Facilities", count: showFacilities ? facilityCount : 0 },
                  ]}
                />

                {(() => {
                  const tabItems = filteredContext.filter((item) => item.kind === contextTab);
                  if (tabItems.length === 0) {
                    return (
                      <EmptyState
                        icon="compass"
                        title={`No synthetic ${contextTab === "hazard" ? "hazards" : contextTab === "report" ? "demo observations" : "facilities"} in this corridor`}
                        description="This route may pass outside the generated demo clusters. That says nothing about the real world — it only means the synthetic dataset has no nearby fictional items."
                      />
                    );
                  }
                  return (
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {tabItems.slice(0, 12).map((item) => (
                        <li key={item.id} className="rounded-tile border border-line bg-white/65 p-3.5">
                          <div className="flex items-start gap-2.5">
                            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[11px] font-bold ${
                              item.tone === "rose" ? "bg-rose-soft text-rose-deep" : item.tone === "marigold" ? "bg-marigold-soft text-marigold-deep" : item.tone === "sky" ? "bg-sky-soft text-sky" : item.tone === "leaf" ? "bg-leaf-soft text-leaf" : "bg-teal-soft text-teal"
                            }`}>
                              {item.glyph}
                            </span>
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold leading-snug text-ink">{item.title}</p>
                              <p className="mt-0.5 text-[11px] leading-relaxed text-inkMuted">{item.meta}</p>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  );
                })()}
                {filteredContext.filter((item) => item.kind === contextTab).length > 12 && (
                  <p className="mt-2.5 text-xs text-inkMuted">
                    Showing the closest 12 of {filteredContext.filter((item) => item.kind === contextTab).length} synthetic items in this corridor. Zoom the map or use the Safety map filters to explore all.
                  </p>
                )}
                <InlineNote tone="marigold" icon="info" className="mt-4">
                  <strong>Synthetic corridor only.</strong> Corridor items are generated near district centres and illustrative
                  points; their proximity to a real road is an artefact of the demo generator. Do not use this to judge any
                  real route, neighbourhood, or facility.
                </InlineNote>
              </>
            )}
          </Card>

          <SectionHeading
            kicker="Keep going"
            title="Continue the simulated journey"
            description="Every next step stays inside your browser workspace."
          />
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { href: "/ride-safety", icon: "shield" as IconName, title: "Safe Arrival", body: "Simulate check-ins and progress along a saved route." },
              { href: "/nearby", icon: "compass" as IconName, title: "Nearby synthetic help", body: "Browse 96 fictional facilities across 12 districts." },
              { href: "/safety-map", icon: "map" as IconName, title: "Safety map", body: "Explore 240 hazard scenarios and 144 community scenarios." },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="group rounded-tile border border-line bg-white/70 p-4 transition hover:-translate-y-0.5 hover:border-emerald/30 hover:shadow-card">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-soft text-emerald">
                  <Icon name={item.icon} className="h-[18px] w-[18px]" />
                </span>
                <p className="mt-3 text-sm font-semibold text-ink">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-inkSoft">{item.body}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald">
                  Open <Icon name="arrowRight" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
