"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapMarker, type MapTone } from "@/components/map/map-view";
import { Icon } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  InlineNote,
  PageHeader,
  SelectInput,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
  TextInput,
} from "@/components/ui";
import { useUniverse } from "@/lib/synthetic/provider";
import { DEMO_CATEGORY_LABELS, TIME_WINDOW_LABELS } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import type { CityScenario, DemoCategory, MapPoint, TimeWindow } from "@/lib/synthetic/types";

const CATEGORY_TONE: Record<DemoCategory, MapTone> = {
  theft: "marigold",
  harassment: "rose",
  assault: "rose",
  robbery: "rose",
  road_safety: "marigold",
  property_damage: "sky",
};

const CATEGORY_GLYPH: Record<DemoCategory, string> = {
  theft: "T",
  harassment: "H",
  assault: "A",
  robbery: "R",
  road_safety: "!",
  property_damage: "P",
};

const CATEGORY_DOT: Record<DemoCategory, string> = {
  theft: "bg-marigold",
  harassment: "bg-rose",
  assault: "bg-rose",
  robbery: "bg-rose",
  road_safety: "bg-marigold",
  property_damage: "bg-sky",
};

const CATEGORY_CHIP: Record<DemoCategory, string> = {
  theft: "bg-marigold-soft text-marigold-deep",
  harassment: "bg-rose-soft text-rose-deep",
  assault: "bg-rose-soft text-rose-deep",
  robbery: "bg-rose-soft text-rose-deep",
  road_safety: "bg-marigold-soft text-marigold-deep",
  property_damage: "bg-sky-soft text-sky",
};

const PAGE_SIZE = 18;

type JoinedScenario = { scenario: CityScenario; point: MapPoint };

export function ScenarioExplorer({ variant }: { variant: "city" | "punjab" }) {
  const universe = useUniverse();
  const isCity = variant === "city";

  const scenarios = isCity ? universe.cityScenarios : universe.punjabScenarios;
  const points = isCity ? universe.cityMapPoints : universe.punjabMapPoints;
  const pointByScenario = useMemo(() => new Map(points.map((point) => [point.scenario_id, point])), [points]);
  const joined = useMemo<JoinedScenario[]>(
    () =>
      scenarios
        .map((scenario) => {
          const point = pointByScenario.get(scenario.id);
          return point ? { scenario, point } : null;
        })
        .filter((entry): entry is JoinedScenario => entry !== null),
    [scenarios, pointByScenario],
  );

  const [district, setDistrict] = useState<string>(isCity ? "LHR" : "ALL");
  const [category, setCategory] = useState<DemoCategory | "ALL">("ALL");
  const [timeWindow, setTimeWindow] = useState<TimeWindow | "ALL">("ALL");
  const [area, setArea] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const districtByCode = useMemo(() => new Map(universe.districts.map((d) => [d.code, d])), [universe.districts]);

  const areas = useMemo(() => {
    const set = new Set<string>();
    for (const entry of joined) set.add(entry.scenario.locality_label);
    return [...set].sort();
  }, [joined]);

  const districtScoped = useMemo(
    () => joined.filter((entry) => (isCity || district === "ALL" ? true : entry.scenario.city_code === district)),
    [joined, district, isCity],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return districtScoped.filter(({ scenario, point }) => {
      if (category !== "ALL" && scenario.category !== category) return false;
      if (timeWindow !== "ALL" && point.time_window !== timeWindow) return false;
      if (area !== "ALL" && scenario.locality_label !== area) return false;
      if (needle) {
        const hay = `${scenario.id} ${scenario.scenario} ${scenario.locality_label} ${scenario.city_label} ${DEMO_CATEGORY_LABELS[scenario.category]}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [districtScoped, category, timeWindow, area, query]);

  const categoryCounts = useMemo(() => {
    const base = {} as Record<DemoCategory, number>;
    for (const key of Object.keys(DEMO_CATEGORY_LABELS) as DemoCategory[]) base[key] = 0;
    for (const entry of districtScoped) base[entry.scenario.category] += 1;
    return base;
  }, [districtScoped]);

  const perDistrict = useMemo(() => {
    const base = new Map<string, { scenarios: number; hazards: number; facilities: number }>();
    for (const d of universe.districts) {
      base.set(d.code, {
        scenarios: joined.filter((entry) => entry.scenario.city_code === d.code).length,
        hazards: universe.hazards.filter((hazard) => hazard.city_code === d.code).length,
        facilities: universe.facilities.filter((facility) => facility.city_code === d.code).length,
      });
    }
    return base;
  }, [joined, universe.districts, universe.hazards, universe.facilities]);

  const visible = filtered.slice(0, limit);
  const selectedEntry = filtered.find((entry) => entry.scenario.id === selectedId) ?? null;
  const focusEntry = selectedEntry ?? null;

  const markers = useMemo<MapMarker[]>(() => {
    const list: MapMarker[] = [];
    const source = focusEntry ? [focusEntry] : visible.length > 0 || filtered.length > 0 ? filtered.slice(0, 160) : [];
    for (const { scenario, point } of source) {
      const active = selectedId === scenario.id;
      list.push({
        id: scenario.id,
        lat: point.latitude,
        lng: point.longitude,
        glyph: CATEGORY_GLYPH[scenario.category],
        tone: CATEGORY_TONE[scenario.category],
        pulse: active,
        zIndexOffset: active ? 800 : 0,
        popup: {
          title: `${DEMO_CATEGORY_LABELS[scenario.category]} scenario`,
          meta: `Synthetic ${isCity ? "city" : "district"} context · ${scenario.city_label}`,
          body: (
            <>
              <div>{scenario.scenario}</div>
              <div className="mt-1 text-xs text-inkMuted">
                {scenario.id} · {point.demo_area} · {TIME_WINDOW_LABELS[point.time_window]}
              </div>
            </>
          ),
          note: scenario.disclaimer,
        },
      });
    }
    return list;
  }, [filtered, visible, focusEntry, selectedId, isCity]);

  const bounds = useMemo<[[number, number], [number, number]] | null>(() => {
    if (focusEntry || filtered.length === 0) return null;
    if (!isCity && district !== "ALL") return null;
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const { point } of filtered) {
      minLat = Math.min(minLat, point.latitude);
      maxLat = Math.max(maxLat, point.latitude);
      minLng = Math.min(minLng, point.longitude);
      maxLng = Math.max(maxLng, point.longitude);
    }
    return [
      [minLat, minLng],
      [maxLat, maxLng],
    ];
  }, [filtered, focusEntry, district, isCity]);

  const activeDistrict = districtByCode.get(isCity ? "LHR" : district === "ALL" ? "LHR" : district) ?? universe.districts[0];
  const center: [number, number] = focusEntry
    ? [focusEntry.point.latitude, focusEntry.point.longitude]
    : [activeDistrict.lat, activeDistrict.lng];
  const zoom = focusEntry ? 15 : !isCity && district === "ALL" ? 7 : 12;
  const filterKey = `${variant}|${district}|${category}|${timeWindow}|${area}|${query}`;
  const viewKey = focusEntry ? `focus-${focusEntry.scenario.id}-${focusNonce}` : `view-${filterKey}`;
  const boundsKey = focusEntry ? viewKey : `bounds-${filterKey}-${filtered.length}`;

  const resetFilters = () => {
    setCategory("ALL");
    setTimeWindow("ALL");
    setArea("ALL");
    setQuery("");
    setDistrict(isCity ? "LHR" : "ALL");
    setSelectedId(null);
    setLimit(PAGE_SIZE);
  };

  const selectScenario = (id: string) => {
    setSelectedId(id);
    setFocusNonce((n) => n + 1);
  };

  const hasFilters = category !== "ALL" || timeWindow !== "ALL" || area !== "ALL" || query.trim().length > 0 || (!isCity && district !== "ALL");

  return (
    <div>
      <PageHeader
        kicker={isCity ? "Demo · Lahore city context explorer" : "Demo · Punjab district explorer"}
        title={isCity ? "City scenario explorer" : "Punjab district explorer"}
        urdu={isCity ? "شہری منظرنامے" : "پنجاب کے اضلاع"}
        description={
          isCity
            ? "96 fictional Lahore city-context scenarios across six categories and four demo areas. Filter by category or time-of-day illustration, then open a scenario to read its generated narrative."
            : "288 fictional scenarios spread evenly across 12 Punjab districts, joined with 480 hazard scenarios, 240 corridor hotspots, 180 synthetic facilities and 288 reference places. Pick a district or explore all of Punjab on the map."
        }
        icon={isCity ? "building" : "globe"}
        actions={
          <>
            <Button href={isCity ? "/punjab-demo" : "/demo"} size="sm" variant="secondary" icon={isCity ? "globe" : "building"}>
              {isCity ? "Punjab explorer" : "City explorer"}
            </Button>
            <Button href="/exhibition" size="sm" variant="secondary" icon="layers">Exhibition</Button>
            <Button href="/safety-map" size="sm" icon="map">Safety map</Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text={
          isCity
            ? "City scenarios are generated test narratives placed near Lahore at synthetic demo-area coordinates. They are not reports from Lahore or any real neighbourhood, and counts must never be read as crime statistics."
            : "Every scenario, hazard, and facility near these district centres is fictional and generated for interface testing. District counts describe the dataset only — they are not safety rankings or risk scores."
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={isCity ? "City scenarios" : "Punjab scenarios"}
          value={scenarios.length}
          hint={isCity ? "96 generated narratives for Lahore context" : "24 per district across 12 districts"}
          icon={isCity ? "building" : "globe"}
          tone="emerald"
        />
        <StatCard label="Matching current filters" value={filtered.length} hint={hasFilters ? "Use reset to return to the full set" : "All records in this scope"} icon="eye" tone="teal" delay={0.05} />
        <StatCard
          label={isCity ? "Demo areas" : "Districts in view"}
          value={isCity ? areas.length : district === "ALL" ? universe.districts.length : 1}
          hint={isCity ? "DEMO-AREA-01 to DEMO-AREA-04" : "Fictional placement near district centres"}
          icon="layers"
          tone="marigold"
          delay={0.1}
        />
        <StatCard
          label={isCity ? "Map points" : "Total synthetic points"}
          value={isCity ? points.length : universe.meta.record_counts.punjab_scenarios + universe.meta.record_counts.punjab_map_points + universe.meta.record_counts.hazards + universe.meta.record_counts.facilities}
          hint={isCity ? "Joined one-to-one with scenarios" : "Scenarios, points, hazards, and facilities"}
          icon="pin"
          tone="rose"
          delay={0.15}
        />
      </div>

      {!isCity && (
        <section className="mb-5" aria-label="District counts">
          <div className="mb-2.5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Browse by district</h2>
              <p className="text-xs text-inkMuted">Counts are synthetic record totals — never a safety score or ranking.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDistrict("ALL");
                setSelectedId(null);
                setLimit(PAGE_SIZE);
              }}
              className={`rounded-pill border px-3 py-1.5 text-xs font-semibold transition ${
                district === "ALL" ? "border-emerald bg-emerald text-paper" : "border-line bg-white/70 text-inkSoft hover:border-emerald/40 hover:text-emerald"
              }`}
              aria-pressed={district === "ALL"}
            >
              All Punjab · {joined.length} scenarios
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {universe.districts.map((d) => {
              const stats = perDistrict.get(d.code);
              const active = district === d.code;
              return (
                <button
                  key={d.code}
                  type="button"
                  onClick={() => {
                    setDistrict(active ? "ALL" : d.code);
                    setSelectedId(null);
                    setArea("ALL");
                    setLimit(PAGE_SIZE);
                  }}
                  aria-pressed={active}
                  className={`rounded-tile border p-3 text-left transition ${
                    active ? "border-emerald bg-emerald text-paper shadow-[0_10px_22px_rgba(14,77,58,0.22)]" : "border-line bg-white/70 hover:-translate-y-0.5 hover:border-emerald/35 hover:shadow-soft"
                  }`}
                >
                  <span className={`flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] ${active ? "text-marigold" : "text-inkMuted"}`}>
                    {d.code}
                    <Icon name="pin" className="h-3.5 w-3.5" />
                  </span>
                  <span className={`mt-1 block truncate font-display text-[15px] font-semibold leading-tight ${active ? "text-paper" : "text-ink"}`}>
                    {d.label}
                  </span>
                  <span className={`mt-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10.5px] font-medium ${active ? "text-paper/75" : "text-inkMuted"}`}>
                    <span>{stats?.scenarios ?? 0} scenarios</span>
                    <span>· {stats?.hazards ?? 0} hazards</span>
                    <span>· {stats?.facilities ?? 0} facilities</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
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
            <div className="grid gap-3 sm:grid-cols-2">
              {!isCity && (
                <Field label="District" htmlFor="scenario-district">
                  <SelectInput
                    id="scenario-district"
                    value={district}
                    onChange={(event) => {
                      setDistrict(event.target.value);
                      setSelectedId(null);
                      setArea("ALL");
                      setLimit(PAGE_SIZE);
                    }}
                  >
                    <option value="ALL">All 12 Punjab districts</option>
                    {universe.districts.map((d) => (
                      <option key={d.code} value={d.code}>{d.label}</option>
                    ))}
                  </SelectInput>
                </Field>
              )}
              <Field label="Category" htmlFor="scenario-category">
                <SelectInput
                  id="scenario-category"
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value as DemoCategory | "ALL");
                    setLimit(PAGE_SIZE);
                  }}
                >
                  <option value="ALL">All six categories</option>
                  {(Object.keys(DEMO_CATEGORY_LABELS) as DemoCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {DEMO_CATEGORY_LABELS[key]} ({categoryCounts[key]})
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Time-of-day illustration" htmlFor="scenario-window">
                <SelectInput
                  id="scenario-window"
                  value={timeWindow}
                  onChange={(event) => {
                    setTimeWindow(event.target.value as TimeWindow | "ALL");
                    setLimit(PAGE_SIZE);
                  }}
                >
                  <option value="ALL">Any time window</option>
                  {(Object.keys(TIME_WINDOW_LABELS) as TimeWindow[]).map((key) => (
                    <option key={key} value={key}>{TIME_WINDOW_LABELS[key]}</option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Demo area" htmlFor="scenario-area">
                <SelectInput
                  id="scenario-area"
                  value={area}
                  onChange={(event) => {
                    setArea(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                >
                  <option value="ALL">All demo areas</option>
                  {areas.map((label) => (
                    <option key={label} value={label}>{label}</option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Search scenarios" htmlFor="scenario-query" className="sm:col-span-2">
                <TextInput
                  id="scenario-query"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                  placeholder="Search by keyword, ID, area, or city…"
                />
              </Field>
            </div>

            <div className="mt-4 border-t border-line/70 pt-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">Category mix in current district scope</p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(DEMO_CATEGORY_LABELS) as DemoCategory[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setCategory(category === key ? "ALL" : key);
                      setLimit(PAGE_SIZE);
                    }}
                    aria-pressed={category === key}
                    className={`inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[11px] font-semibold transition ${
                      category === key ? "border-emerald bg-emerald text-paper" : "border-line bg-white/70 text-inkSoft hover:border-emerald/35"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${CATEGORY_DOT[key]}`} />
                    {DEMO_CATEGORY_LABELS[key]}
                    <span className={category === key ? "text-paper/75" : "text-inkMuted"}>{categoryCounts[key]}</span>
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-ink">
                {isCity ? "Lahore city-context scenarios" : "Punjab district scenarios"}
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-inkMuted">{filtered.length} match</span>
                <SyntheticBadge label="Test only" />
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon="search"
                  title="No synthetic scenarios match"
                  description="Try a different category, time window, or clear the keyword search. Remember these are generated records, not real events."
                  action={<Button size="sm" variant="secondary" onClick={resetFilters}>Reset filters</Button>}
                />
              </div>
            ) : (
              <>
                <ul className="divide-y divide-line/60">
                  {visible.map(({ scenario, point }) => {
                    const active = selectedId === scenario.id;
                    return (
                      <li key={scenario.id}>
                        <button
                          type="button"
                          onClick={() => selectScenario(scenario.id)}
                          aria-pressed={active}
                          className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-sand/60 ${active ? "bg-emerald-soft/60" : ""}`}
                        >
                          <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${CATEGORY_CHIP[scenario.category]}`}>
                            {CATEGORY_GLYPH[scenario.category]}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13.5px] font-semibold text-ink">{DEMO_CATEGORY_LABELS[scenario.category]}</span>
                              <Badge tone="sand">{TIME_WINDOW_LABELS[point.time_window]}</Badge>
                              {!isCity && <Badge tone="teal">{scenario.city_label}</Badge>}
                            </span>
                            <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-inkSoft">{scenario.scenario}</span>
                            <span className="mt-1 block text-[11px] text-inkMuted">
                              {scenario.id} · {scenario.locality_label} · synthetic date {formatDate(scenario.incident_date)}
                            </span>
                          </span>
                          <Icon name="chevronRight" className="mt-1 h-4 w-4 shrink-0 text-inkMuted/60" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {filtered.length > visible.length && (
                  <div className="border-t border-line/70 p-3">
                    <Button size="sm" variant="soft" fullWidth onClick={() => setLimit((n) => n + PAGE_SIZE)}>
                      Show {Math.min(PAGE_SIZE, filtered.length - visible.length)} more scenarios
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="overflow-hidden">
            <div className="relative">
              <div className="h-[360px] w-full sm:h-[420px]">
                <MapView
                  center={center}
                  zoom={zoom}
                  bounds={bounds}
                  boundsKey={boundsKey}
                  viewKey={viewKey}
                  markers={markers}
                  className="h-full w-full"
                  onMarkerClick={(id) => {
                    if (filtered.some((entry) => entry.scenario.id === id)) selectScenario(id);
                  }}
                />
              </div>
              <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap items-center gap-1.5">
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                  <Icon name="map" className="h-3.5 w-3.5 text-emerald" />
                  {selectedEntry
                    ? `${selectedEntry.scenario.id} · ${selectedEntry.scenario.locality_label}`
                    : `${markers.length} synthetic map point${markers.length === 1 ? "" : "s"}`}
                </span>
                {selectedEntry && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(null);
                      setFocusNonce((n) => n + 1);
                    }}
                    className="pointer-events-auto inline-flex items-center gap-1 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-inkSoft shadow-soft transition hover:text-emerald"
                  >
                    <Icon name="refresh" className="h-3 w-3" /> Back to filtered view
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              <span>Map tiles © OpenStreetMap contributors · Points are generated near district centres.</span>
              <span>Showing {focusEntry ? 1 : markers.length} of {filtered.length}</span>
            </div>
          </Card>

          {selectedEntry ? (
            <SelectedScenarioCard entry={selectedEntry} isCity={isCity} />
          ) : (
            <>
              <InlineNote tone="teal" icon="info">
                <strong>About these scenarios:</strong> Each record is a fictional narrative with a generated demo-area
                coordinate, a synthetic date, and a time-of-day illustration. No record describes a real incident, and
                category or district counts must never be treated as statistics, risk scores, or rankings.
              </InlineNote>
              <Card className="p-5">
                <h2 className="font-display text-lg font-semibold text-ink">How to read this explorer</h2>
                <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-inkSoft">
                  {[
                    "Use the filters on the left to narrow by category, time-of-day illustration, demo area, or keyword.",
                    "Click a scenario in the list or a marker on the map to see its full generated narrative and dataset fields.",
                    "Every map point is labelled synthetic in its popup and carries its own disclaimer.",
                    isCity
                      ? "City scenarios illustrate Lahore context only; district coverage lives in the Punjab explorer."
                      : "District counts are dataset totals. They are deliberately not normalised, scored, or ranked.",
                    "Open the Exhibition to see how these fictional scenarios connect to broader workflows.",
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-soft text-emerald">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" href="/exhibition" icon="layers">Open exhibition</Button>
                  <Button size="sm" variant="ghost" href="/data-methodology" iconRight="arrowRight">Data &amp; methodology</Button>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SelectedScenarioCard({ entry, isCity }: { entry: JoinedScenario; isCity: boolean }) {
  const { scenario, point } = entry;
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-base font-bold ${CATEGORY_CHIP[scenario.category]}`}>
            {CATEGORY_GLYPH[scenario.category]}
          </span>
          <div className="min-w-0">
            <p className="safar-kicker mb-0.5">Selected synthetic scenario</p>
            <h2 className="font-display text-xl font-semibold leading-tight tracking-[-0.015em] text-ink">
              {DEMO_CATEGORY_LABELS[scenario.category]} · {scenario.city_label}
            </h2>
            <p className="mt-0.5 text-xs text-inkMuted">
              {scenario.id} · {scenario.locality_label} · {point.id}
            </p>
          </div>
        </div>
        <SyntheticBadge label="Fictional" />
      </div>

      <p className="mt-4 rounded-tile border border-line bg-paper/70 p-4 text-[14px] leading-relaxed text-inkSoft">
        {scenario.scenario}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Time-of-day illustration</dt>
          <dd className="mt-0.5 font-medium">{TIME_WINDOW_LABELS[point.time_window]}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Synthetic date</dt>
          <dd className="mt-0.5 font-medium">{formatDate(scenario.incident_date)}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Demo area</dt>
          <dd className="mt-0.5 font-medium">{scenario.locality_label}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Demo coordinates</dt>
          <dd className="mt-0.5 font-medium">{point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Evidence tier</dt>
          <dd className="mt-0.5 font-medium">Synthetic test</dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Verification</dt>
          <dd className="mt-0.5 font-medium">Not applicable</dd>
        </div>
      </dl>

      <div className="mt-4 rounded-tile border border-teal/20 bg-teal-soft/50 p-3.5 text-[12px] leading-relaxed text-inkSoft">
        <p className="mb-1 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-teal">
          <Icon name="info" className="h-3.5 w-3.5" /> Scenario disclaimer
        </p>
        {scenario.disclaimer} · Map point: {point.disclaimer}
        <span className="mt-1 block text-[11px] text-inkMuted">
          Dataset version {scenario.dataset_version} · publication status {scenario.publication_status} · source reference: none
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon="map" href="/safety-map">Explore on safety map</Button>
        <Button size="sm" variant="ghost" icon="plus" href="/report" iconRight="arrowRight">
          Try a fictional report{isCity ? "" : ""}
        </Button>
        <Link href="/data-methodology" className="inline-flex h-9 items-center px-2 text-xs font-semibold text-teal hover:underline">
          How synthetic data works
        </Link>
      </div>
    </Card>
  );
}
