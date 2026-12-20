"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapLine, type MapMarker, type MapTone } from "@/components/map/map-view";
import { PlaceSearch } from "@/components/place-search";
import { Icon } from "@/components/icons";
import {
  Button,
  Card,
  EmptyState,
  Field,
  InlineNote,
  PageHeader,
  SelectInput,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import {
  DEMO_CATEGORY_LABELS,
  FACILITY_CATEGORIES,
  HAZARD_CATEGORIES,
  HAZARD_CATEGORY_GLYPH,
  REPORT_CATEGORIES,
  REPORT_CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  TIME_WINDOW_LABELS,
} from "@/lib/catalog";
import type { DemoCategory, HazardCategory, Severity, TimeWindow } from "@/lib/synthetic/types";
import type { PlaceOption } from "@/lib/places";

type LayerKey = "scenarios" | "hazards" | "facilities" | "reports";
type ScenarioSource = "punjab" | "city";

type RenderedMarker = MapMarker & {
  layer: LayerKey;
  listTitle: string;
  listMeta: string;
  listBody: string;
  areaCode?: string;
};

const DEMO_TONE: Record<DemoCategory, MapTone> = {
  theft: "marigold",
  harassment: "rose",
  assault: "rose",
  robbery: "rose",
  road_safety: "marigold",
  property_damage: "sky",
};
const DEMO_GLYPH: Record<DemoCategory, string> = {
  theft: "T",
  harassment: "H",
  assault: "A",
  robbery: "R",
  road_safety: "!",
  property_damage: "P",
};
const FACILITY_TONE: Record<string, MapTone> = { hospital: "rose", police: "sky", pharmacy: "leaf", rescue: "marigold" };
const FACILITY_GLYPH: Record<string, string> = { hospital: "H", police: "P", pharmacy: "Rx", rescue: "R" };

export function SafetyMapExplorer() {
  const universe = useUniverse();
  const { state } = useDemo();

  const [layer, setLayer] = useState<LayerKey>("scenarios");
  const [district, setDistrict] = useState<string>("LHR");
  const [scenarioSource, setScenarioSource] = useState<ScenarioSource>("punjab");
  const [demoCategory, setDemoCategory] = useState<DemoCategory | "ALL">("ALL");
  const [hazardCategory, setHazardCategory] = useState<HazardCategory | "ALL">("ALL");
  const [facilityCategory, setFacilityCategory] = useState<string>("ALL");
  const [reportCategory, setReportCategory] = useState<string>("ALL");
  const [timeWindow, setTimeWindow] = useState<TimeWindow | "ALL">("ALL");
  const [severity, setSeverity] = useState<Severity | "ALL">("ALL");
  const [showPending, setShowPending] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom: number; key: string } | null>(null);
  const [visibleList, setVisibleList] = useState(24);

  const districtMap = useMemo(() => new Map(universe.districts.map((d) => [d.code, d])), [universe.districts]);
  const scenarioMap = useMemo(
    () => new Map(universe.punjabScenarios.map((scenario) => [scenario.id, scenario])),
    [universe.punjabScenarios],
  );
  const cityScenarioMap = useMemo(
    () => new Map(universe.cityScenarios.map((scenario) => [scenario.id, scenario])),
    [universe.cityScenarios],
  );

  const scenarioMarkers = useMemo<RenderedMarker[]>(() => {
    if (scenarioSource === "city") {
      return universe.cityMapPoints
        .map((point): RenderedMarker | null => {
          const scenario = cityScenarioMap.get(point.scenario_id);
          if (!scenario) return null;
          if (demoCategory !== "ALL" && scenario.category !== demoCategory) return null;
          if (timeWindow !== "ALL" && point.time_window !== timeWindow) return null;
          return {
            id: point.id,
            layer: "scenarios" as const,
            lat: point.latitude,
            lng: point.longitude,
            glyph: DEMO_GLYPH[scenario.category],
            tone: DEMO_TONE[scenario.category],
            kind: "pin" as const,
            listTitle: DEMO_CATEGORY_LABELS[scenario.category],
            listMeta: `${point.demo_area} · ${scenario.city_label} · ${TIME_WINDOW_LABELS[point.time_window]}`,
            listBody: scenario.scenario,
            areaCode: point.demo_area,
            popup: {
              title: `${DEMO_CATEGORY_LABELS[scenario.category]} scenario`,
              meta: `Synthetic city context · ${point.demo_area}`,
              body: scenario.scenario,
              note: `${point.id} · ${scenario.disclaimer}`,
            },
          };
        })
        .filter((marker): marker is RenderedMarker => marker !== null);
    }
    return universe.punjabMapPoints
      .map((point): RenderedMarker | null => {
        const scenario = scenarioMap.get(point.scenario_id);
        if (!scenario) return null;
        if (district !== "ALL" && scenario.city_code !== district) return null;
        if (demoCategory !== "ALL" && scenario.category !== demoCategory) return null;
        if (timeWindow !== "ALL" && point.time_window !== timeWindow) return null;
        return {
          id: point.id,
          layer: "scenarios" as const,
          lat: point.latitude,
          lng: point.longitude,
          glyph: DEMO_GLYPH[scenario.category],
          tone: DEMO_TONE[scenario.category],
          kind: "pin" as const,
          listTitle: `${DEMO_CATEGORY_LABELS[scenario.category]} · ${scenario.city_label}`,
          listMeta: `${scenario.locality_label} · ${TIME_WINDOW_LABELS[point.time_window]} · ${point.id}`,
          listBody: scenario.scenario,
          areaCode: scenario.locality_label,
          popup: {
            title: `${DEMO_CATEGORY_LABELS[scenario.category]} scenario`,
            meta: `Synthetic district context · ${scenario.city_label}`,
            body: scenario.scenario,
            note: `${point.id} · ${scenario.disclaimer}`,
          },
        };
      })
      .filter((marker): marker is RenderedMarker => marker !== null);
  }, [scenarioSource, universe.cityMapPoints, universe.punjabMapPoints, cityScenarioMap, scenarioMap, demoCategory, timeWindow, district]);

  const hazardMarkers = useMemo<RenderedMarker[]>(
    () =>
      universe.hazards
        .filter((hazard) => district === "ALL" || hazard.city_code === district)
        .filter((hazard) => hazardCategory === "ALL" || hazard.category === hazardCategory)
        .filter((hazard) => timeWindow === "ALL" || hazard.time_window === timeWindow)
        .filter((hazard) => severity === "ALL" || hazard.severity === severity)
        .map((hazard) => ({
          id: hazard.id,
          layer: "hazards" as const,
          lat: hazard.latitude,
          lng: hazard.longitude,
          glyph: HAZARD_CATEGORY_GLYPH[hazard.category],
          tone: SEVERITY_TONE[hazard.severity],
          kind: "pin" as const,
          listTitle: hazard.title,
          listMeta: `${hazard.city_label} · ${hazard.fictional_zone} · ${SEVERITY_LABELS[hazard.severity]} severity`,
          listBody: hazard.description,
          areaCode: hazard.fictional_zone,
          popup: {
            title: hazard.title,
            meta: `Synthetic hazard · ${hazard.city_label}`,
            body: hazard.description,
            note: `${hazard.id} · ${hazard.disclaimer}`,
          },
        })),
    [universe.hazards, district, hazardCategory, timeWindow, severity],
  );

  const facilityMarkers = useMemo<RenderedMarker[]>(
    () =>
      universe.facilities
        .filter((facility) => district === "ALL" || facility.city_code === district)
        .filter((facility) => facilityCategory === "ALL" || facility.category === facilityCategory)
        .map((facility) => ({
          id: facility.id,
          layer: "facilities" as const,
          lat: facility.latitude,
          lng: facility.longitude,
          glyph: FACILITY_GLYPH[facility.category],
          tone: FACILITY_TONE[facility.category],
          kind: "pin" as const,
          listTitle: facility.name,
          listMeta: `${facility.category_label} · ${facility.fictional_zone}, ${facility.city_label}`,
          listBody: `${facility.address} · ${facility.hours}`,
          areaCode: facility.fictional_zone,
          popup: {
            title: facility.name,
            meta: `Synthetic ${facility.category_label.toLowerCase()} · ${facility.city_label}`,
            body: (
              <>
                <div>{facility.address}</div>
                <div className="mt-1 text-xs text-inkMuted">Hours: {facility.hours}</div>
                <div className="mt-1 text-xs text-inkMuted">Phone: intentionally none — this is not a real facility.</div>
              </>
            ),
            note: `${facility.id} · ${facility.disclaimer}`,
          },
        })),
    [universe.facilities, district, facilityCategory],
  );

  const reportMarkers = useMemo<RenderedMarker[]>(
    () =>
      state.reports
        .filter((report) => (showPending ? true : report.status === "approved"))
        .filter((report) => district === "ALL" || report.city_code === district)
        .filter((report) => reportCategory === "ALL" || report.category === reportCategory)
        .map((report) => {
          const approved = report.status === "approved";
          return {
            id: report.id,
            layer: "reports" as const,
            lat: report.latitude,
            lng: report.longitude,
            glyph: approved ? "✓" : "…",
            tone: approved ? "emerald" : "hollow",
            kind: "dot" as const,
            pulse: !approved && (report.status === "pending" || report.status === "under_review"),
            listTitle: `${REPORT_CATEGORY_LABELS[report.category]} · ${report.city_label}`,
            listMeta: `${report.id} · ${report.zone} · ${report.status.replace(/_/g, " ")}`,
            listBody: report.description,
            areaCode: report.zone,
            popup: {
              title: `${REPORT_CATEGORY_LABELS[report.category]} observation`,
              meta: `${approved ? "Approved demo layer" : `Pending demo layer · ${report.status.replace(/_/g, " ")}`}`,
              body: (
                <>
                  <div>{report.description}</div>
                  <div className="mt-1.5 text-xs text-inkMuted">
                    {report.id} · {report.zone}, {report.city_label} · submitted in this browser inside the simulated workspace.
                  </div>
                </>
              ),
              note: "Simulated community record — not a real incident or location.",
            },
          } satisfies RenderedMarker;
        }),
    [state.reports, showPending, district, reportCategory],
  );

  const markers: RenderedMarker[] = useMemo(() => {
    if (layer === "scenarios") return scenarioMarkers;
    if (layer === "hazards") return hazardMarkers;
    if (layer === "facilities") return facilityMarkers;
    return reportMarkers;
  }, [layer, scenarioMarkers, hazardMarkers, facilityMarkers, reportMarkers]);

  const counts = {
    scenarios: scenarioMarkers.length,
    hazards: hazardMarkers.length,
    facilities: facilityMarkers.length,
    reports: reportMarkers.length,
  };

  // Reset selection/list window when filters change.
  const filterKey = `${layer}|${district}|${scenarioSource}|${demoCategory}|${hazardCategory}|${facilityCategory}|${reportCategory}|${timeWindow}|${severity}|${showPending}`;
  const selectedMarker = markers.find((marker) => marker.id === selectedId) ?? null;

  const districtCentre = districtMap.get(district === "ALL" ? state.profile.city_code : district) ?? universe.districts[0];

  const mapBounds = useMemo<[[number, number], [number, number]] | null>(() => {
    if (focus || district !== "ALL") return null;
    if (markers.length === 0) return null;
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const marker of markers) {
      minLat = Math.min(minLat, marker.lat);
      maxLat = Math.max(maxLat, marker.lat);
      minLng = Math.min(minLng, marker.lng);
      maxLng = Math.max(maxLng, marker.lng);
    }
    return [
      [minLat, minLng],
      [maxLat, maxLng],
    ];
  }, [focus, district, markers]);

  const viewCenter: [number, number] = focus ? [focus.lat, focus.lng] : [districtCentre.lat, districtCentre.lng];
  const viewZoom = focus ? focus.zoom : district === "ALL" ? 7 : 12;
  const viewKey = focus ? focus.key : `${filterKey}|${district}`;
  const boundsKey = focus ? focus.key : `${filterKey}|${markers.length}`;

  const lines: MapLine[] = useMemo(
    () =>
      markers.slice(0, 8).map((marker) => ({
        id: `link-${marker.id}`,
        positions: [
          [districtCentre.lat, districtCentre.lng],
          [marker.lat, marker.lng],
        ],
        color: "#0e4d3a",
        weight: 1,
        opacity: 0.22,
        dashArray: "3 7",
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filterKey, markers.length],
  );

  const handleSelect = (marker: RenderedMarker) => {
    setSelectedId(marker.id);
    setFocus({ lat: marker.lat, lng: marker.lng, zoom: 15, key: `focus-${marker.id}-${Date.now()}` });
  };

  const handlePlace = (place: PlaceOption) => {
    setSelectedId(null);
    setFocus({ lat: place.lat, lng: place.lng, zoom: 13, key: `place-${place.id}-${Date.now()}` });
  };

  const resetFilters = () => {
    setDistrict("LHR");
    setScenarioSource("punjab");
    setDemoCategory("ALL");
    setHazardCategory("ALL");
    setFacilityCategory("ALL");
    setReportCategory("ALL");
    setTimeWindow("ALL");
    setSeverity("ALL");
    setShowPending(false);
    setSelectedId(null);
    setFocus(null);
  };

  const showTimeWindow = layer === "scenarios" || layer === "hazards";
  const listMarkers = markers.slice(0, visibleList);

  return (
    <div>
      <PageHeader
        kicker="Explore · Synthetic layers"
        title="Safety map"
        urdu="نقشۂ حفاظت"
        description="An animated map of fictional Punjab scenarios, hazards, facilities, and your simulated community observations. Every point is labelled synthetic — and no map point means a place is unsafe."
        icon="map"
        actions={
          <>
            <Button href="/punjab-demo" size="sm" variant="secondary" icon="globe">Punjab explorer</Button>
            <Button href="/report" size="sm" icon="plus">Add observation</Button>
          </>
        }
      />
      <SyntheticNotice className="mb-5" />

      <Tabs<LayerKey>
        className="mb-5"
        value={layer}
        onChange={(next) => {
          setLayer(next);
          setSelectedId(null);
          setFocus(null);
          setVisibleList(24);
        }}
        items={[
          { key: "scenarios", label: "Community scenarios", count: counts.scenarios, icon: "flag" },
          { key: "hazards", label: "Hazard scenarios", count: counts.hazards, icon: "alert" },
          { key: "facilities", label: "Synthetic facilities", count: counts.facilities, icon: "building" },
          { key: "reports", label: "Demo reports layer", count: counts.reports, icon: "file" },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-[330px_minmax(0,1fr)]">
        {/* Filters & list */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <Icon name="sliders" className="h-4 w-4 text-teal" /> Filters
              </h2>
              <button type="button" onClick={resetFilters} className="text-xs font-semibold text-teal hover:underline">
                Reset
              </button>
            </div>

            <div className="space-y-3">
              <PlaceSearch label="Fly to a place (OpenStreetMap search)" value={null} onSelect={handlePlace} placeholder="e.g. Multan, Lahore, Murree…" hint="Real place search — not synthetic data." />

              {layer !== "reports" && (
                <Field label="District" htmlFor="map-district">
                  <SelectInput
                    id="map-district"
                    value={district}
                    onChange={(event) => {
                      setDistrict(event.target.value);
                      setSelectedId(null);
                      setFocus(null);
                    }}
                  >
                    <option value="ALL">All 12 Punjab districts</option>
                    {universe.districts.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              )}
              {layer === "reports" && (
                <Field label="District" htmlFor="map-district-reports">
                  <SelectInput
                    id="map-district-reports"
                    value={district}
                    onChange={(event) => {
                      setDistrict(event.target.value);
                      setSelectedId(null);
                      setFocus(null);
                    }}
                  >
                    <option value="ALL">All 12 Punjab districts</option>
                    {universe.districts.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              )}

              {layer === "scenarios" && (
                <>
                  <Field label="Scenario dataset" htmlFor="map-source">
                    <SelectInput id="map-source" value={scenarioSource} onChange={(event) => setScenarioSource(event.target.value as ScenarioSource)}>
                      <option value="punjab">Punjab districts · 144 fictional scenarios</option>
                      <option value="city">Lahore city context · 48 fictional scenarios</option>
                    </SelectInput>
                  </Field>
                  <Field label="Category" htmlFor="map-demo-category">
                    <SelectInput id="map-demo-category" value={demoCategory} onChange={(event) => setDemoCategory(event.target.value as DemoCategory | "ALL")}>
                      <option value="ALL">All six categories</option>
                      {(Object.keys(DEMO_CATEGORY_LABELS) as DemoCategory[]).map((key) => (
                        <option key={key} value={key}>
                          {DEMO_CATEGORY_LABELS[key]}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                </>
              )}

              {layer === "hazards" && (
                <>
                  <Field label="Hazard type" htmlFor="map-hazard-category">
                    <SelectInput id="map-hazard-category" value={hazardCategory} onChange={(event) => setHazardCategory(event.target.value as HazardCategory | "ALL")}>
                      <option value="ALL">All ten hazard types</option>
                      {HAZARD_CATEGORIES.map((category) => (
                        <option key={category.key} value={category.key}>
                          {category.label}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Illustrative severity" htmlFor="map-severity" hint="A generated label for filtering only — not a risk assessment.">
                    <SelectInput id="map-severity" value={severity} onChange={(event) => setSeverity(event.target.value as Severity | "ALL")}>
                      <option value="ALL">All severities</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </SelectInput>
                  </Field>
                </>
              )}

              {layer === "facilities" && (
                <Field label="Facility type" htmlFor="map-facility-category">
                  <SelectInput id="map-facility-category" value={facilityCategory} onChange={(event) => setFacilityCategory(event.target.value)}>
                    <option value="ALL">All synthetic facilities</option>
                    {FACILITY_CATEGORIES.map((category) => (
                      <option key={category.key} value={category.key}>
                        {category.label}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              )}

              {layer === "reports" && (
                <>
                  <Field label="Observation category" htmlFor="map-report-category">
                    <SelectInput id="map-report-category" value={reportCategory} onChange={(event) => setReportCategory(event.target.value)}>
                      <option value="ALL">All categories</option>
                      {REPORT_CATEGORIES.map((category) => (
                        <option key={category.key} value={category.key}>
                          {category.label}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-paper/70 p-3 text-[13px] leading-snug text-inkSoft">
                    <input type="checkbox" checked={showPending} onChange={(event) => setShowPending(event.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald" />
                    <span>
                      Also show pending &amp; rejected demo observations
                      <span className="mt-0.5 block text-[11px] text-inkMuted">By default only approved demo observations appear on the map, mirroring the moderation flow.</span>
                    </span>
                  </label>
                </>
              )}

              {showTimeWindow && (
                <Field label="Time-of-day illustration" htmlFor="map-time-window">
                  <SelectInput id="map-time-window" value={timeWindow} onChange={(event) => setTimeWindow(event.target.value as TimeWindow | "ALL")}>
                    <option value="ALL">Any time window</option>
                    {(Object.keys(TIME_WINDOW_LABELS) as TimeWindow[]).map((key) => (
                      <option key={key} value={key}>
                        {TIME_WINDOW_LABELS[key]}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3">
              <span className="text-xs font-semibold text-inkMuted">
                Showing <strong className="text-ink">{markers.length}</strong> synthetic point{markers.length === 1 ? "" : "s"}
              </span>
              {focus && (
                <button type="button" onClick={() => setFocus(null)} className="text-xs font-semibold text-teal hover:underline">
                  Back to district view
                </button>
              )}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-ink">Points in view</h2>
              <SyntheticBadge />
            </div>
            {markers.length === 0 ? (
              <div className="p-4">
                <EmptyState icon="search" title="No synthetic points match" description="Try widening the district or clearing a filter." />
              </div>
            ) : (
              <>
                <ul className="max-h-[420px] divide-y divide-line/60 overflow-y-auto">
                  {listMarkers.map((marker) => (
                    <li key={marker.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(marker)}
                        className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-sand/60 ${selectedId === marker.id ? "bg-emerald-soft/70" : ""}`}
                      >
                        <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-bold ${
                          marker.tone === "rose" ? "bg-rose-soft text-rose-deep" : marker.tone === "marigold" ? "bg-marigold-soft text-marigold-deep" : marker.tone === "sky" ? "bg-sky-soft text-sky" : marker.tone === "leaf" ? "bg-leaf-soft text-leaf" : marker.tone === "hollow" ? "border border-emerald/30 bg-white text-emerald" : "bg-emerald-soft text-emerald"
                        }`}>
                          {marker.glyph}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink">{marker.listTitle}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-inkMuted">{marker.listMeta}</span>
                        </span>
                        <Icon name="chevronRight" className="mt-1 h-3.5 w-3.5 shrink-0 text-inkMuted/60" />
                      </button>
                    </li>
                  ))}
                </ul>
                {markers.length > listMarkers.length && (
                  <div className="border-t border-line/70 p-3">
                    <Button size="sm" variant="soft" fullWidth onClick={() => setVisibleList((n) => n + 24)}>
                      Show {Math.min(24, markers.length - listMarkers.length)} more
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        </div>

        {/* Map + selected detail */}
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="relative">
              <div className="h-[480px] w-full sm:h-[560px] lg:h-[640px]">
                <MapView
                  center={viewCenter}
                  zoom={viewZoom}
                  bounds={mapBounds}
                  boundsKey={boundsKey}
                  viewKey={viewKey}
                  markers={layer === "scenarios" ? scenarioMarkers : markers}
                  lines={focus ? [] : lines}
                  className="h-full w-full"
                  onMarkerClick={(id) => {
                    setSelectedId(id);
                  }}
                />
              </div>

              {/* Overlay badges */}
              <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-col items-start gap-1.5">
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                  <SyntheticBadge label="Synthetic map" />
                  <span>{layer === "scenarios" ? (scenarioSource === "city" ? "Lahore city context" : "Punjab districts") : layer === "hazards" ? "Hazard scenarios" : layer === "facilities" ? "Synthetic facilities" : "Demo reports layer"}</span>
                </span>
                {selectedMarker && (
                  <span className="pointer-events-auto inline-flex max-w-[260px] items-center gap-1.5 truncate rounded-pill border border-emerald/20 bg-emerald px-2.5 py-1 text-[11px] font-semibold text-paper shadow-soft">
                    <Icon name="pin" className="h-3 w-3 text-marigold" />
                    {selectedMarker.listTitle}
                  </span>
                )}
              </div>

              {/* Legend */}
              <div className="pointer-events-none absolute bottom-5 left-3 z-[600] hidden flex-wrap gap-1.5 sm:flex">
                {layer === "scenarios" &&
                  (Object.keys(DEMO_TONE) as DemoCategory[]).slice(0, 4).map((key) => (
                    <span key={key} className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2 py-1 text-[10px] font-semibold text-inkSoft shadow-soft">
                      <span className={`h-2 w-2 rounded-full ${DEMO_TONE[key] === "rose" ? "bg-rose" : DEMO_TONE[key] === "marigold" ? "bg-marigold" : "bg-sky"}`} />
                      {DEMO_CATEGORY_LABELS[key]}
                    </span>
                  ))}
                {layer === "hazards" &&
                  (["low", "medium", "high"] as Severity[]).map((key) => (
                    <span key={key} className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2 py-1 text-[10px] font-semibold text-inkSoft shadow-soft">
                      <span className={`h-2 w-2 rounded-full ${key === "low" ? "bg-leaf" : key === "medium" ? "bg-marigold" : "bg-rose"}`} />
                      {SEVERITY_LABELS[key]} (illustrative)
                    </span>
                  ))}
                {layer === "facilities" &&
                  FACILITY_CATEGORIES.map((category) => (
                    <span key={category.key} className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2 py-1 text-[10px] font-semibold text-inkSoft shadow-soft">
                      <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald text-[8px] font-bold text-paper">{category.glyph}</span>
                      {category.label}
                    </span>
                  ))}
              </div>
            </div>

            {/* Map footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              <span>Map tiles © OpenStreetMap contributors &amp; CARTO · Click a marker or list item for details.</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-inkSoft">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald" /> {markers.length} synthetic point{markers.length === 1 ? "" : "s"} in view
              </span>
            </div>
          </Card>

          {selectedMarker ? (
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-soft font-display text-lg font-semibold text-emerald">
                    {selectedMarker.glyph}
                  </span>
                  <div>
                    <p className="safar-kicker mb-0.5">Selected synthetic point</p>
                    <h3 className="font-display text-xl font-semibold leading-snug text-ink">{selectedMarker.listTitle}</h3>
                    <p className="mt-0.5 text-xs text-inkMuted">{selectedMarker.listMeta}</p>
                  </div>
                </div>
                <SyntheticBadge />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-inkSoft">{selectedMarker.listBody}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon="pin" onClick={() => handleSelect(selectedMarker)}>Zoom to point</Button>
                {selectedMarker.layer === "reports" ? (
                  <Button size="sm" variant="ghost" href="/my-reports" iconRight="arrowRight">Open my reports</Button>
                ) : (
                  <Button size="sm" variant="ghost" href="/data-methodology" iconRight="arrowRight">How synthetic data works</Button>
                )}
              </div>
            </Card>
          ) : (
            <InlineNote tone="teal" icon="info">
              <strong>Reading the map:</strong> scenarios and hazards are fictional illustrations with generated coordinates near district centres. They do not describe real neighbourhoods, and we never compute safety scores, rankings, or predictions. Use{" "}
              <Link href="/routes" className="font-semibold underline underline-offset-2">the journey planner</Link> to see demo context along a real route.
            </InlineNote>
          )}

          {selectedId && !selectedMarker && (
            <p className="text-xs text-inkMuted">The selected point is hidden by the current filters.</p>
          )}
        </div>
      </div>
    </div>
  );
}
