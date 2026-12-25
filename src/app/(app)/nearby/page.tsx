"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapMarker, type MapTone } from "@/components/map/map-view";
import { PlaceSearch } from "@/components/place-search";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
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
  TextInput,
} from "@/components/ui";
import { useUniverse } from "@/lib/synthetic/provider";
import { FACILITY_CATEGORIES, POI_CATEGORIES } from "@/lib/catalog";
import { distanceKm } from "@/lib/geo";
import { formatKm } from "@/lib/format";
import type { PlaceOption } from "@/lib/places";
import type { PoiCategory } from "@/lib/synthetic/types";

type NearbyTab = "facilities" | "campuses" | "transit" | "markets" | "parks" | "civic" | "landmarks";
type BadgeTone = "rose" | "sky" | "leaf" | "marigold" | "teal" | "emerald";

type NearbyItem = {
  id: string;
  name: string;
  categoryKey: string;
  categoryLabel: string;
  latitude: number;
  longitude: number;
  glyph: string;
  tone: MapTone;
  badgeTone: BadgeTone;
  meta: string;
  body: string;
  disclaimer: string;
  reference: boolean;
  distance: number;
};

const FACILITY_TONE: Record<string, MapTone> = { hospital: "rose", police: "sky", pharmacy: "leaf", rescue: "marigold" };
const FACILITY_GLYPH: Record<string, string> = { hospital: "H", police: "P", pharmacy: "Rx", rescue: "R" };
const FACILITY_BADGE: Record<string, BadgeTone> = { hospital: "rose", police: "sky", pharmacy: "leaf", rescue: "marigold" };
const POI_TONE: Record<PoiCategory, MapTone> = {
  university: "teal", landmark: "marigold", transit: "sky", market: "leaf", park: "leaf", civic: "emerald", hospital: "rose",
};
const POI_BADGE: Record<PoiCategory, BadgeTone> = {
  university: "teal", landmark: "marigold", transit: "sky", market: "leaf", park: "leaf", civic: "emerald", hospital: "rose",
};

const TABS: { key: NearbyTab; label: string; icon: IconName; categories: PoiCategory[] }[] = [
  { key: "facilities", label: "Synthetic help", icon: "heart", categories: [] },
  { key: "campuses", label: "Campuses", icon: "users", categories: ["university"] },
  { key: "transit", label: "Transit", icon: "route", categories: ["transit"] },
  { key: "markets", label: "Markets", icon: "building", categories: ["market"] },
  { key: "parks", label: "Parks", icon: "sparkles", categories: ["park"] },
  { key: "civic", label: "Civic", icon: "flag", categories: ["civic", "hospital"] },
  { key: "landmarks", label: "Landmarks", icon: "map", categories: ["landmark"] },
];

const REAL_HELP = [
  { label: "Rescue", number: "1122", sub: "Police, fire & ambulance" },
  { label: "Police", number: "15", sub: "Emergency police helpline" },
  { label: "Edhi Ambulance", number: "115", sub: "Emergency ambulance" },
];

export default function NearbyPage() {
  const universe = useUniverse();
  const [tab, setTab] = useState<NearbyTab>("facilities");
  const [districtCode, setDistrictCode] = useState("LHR");
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [reference, setReference] = useState<PlaceOption | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewKey, setViewKey] = useState("nearby-initial");

  const activeTab = TABS.find((item) => item.key === tab) ?? TABS[0];
  const district = universe.districts.find((d) => d.code === districtCode) ?? universe.districts[0];
  const referencePoint = useMemo(
    () =>
      reference
        ? { lat: reference.lat, lng: reference.lng, label: reference.label }
        : { lat: district.lat, lng: district.lng, label: `${district.label} district centre` },
    [reference, district],
  );

  const categoryOptions = useMemo(
    () => (tab === "facilities" ? FACILITY_CATEGORIES : POI_CATEGORIES.filter((item) => activeTab.categories.includes(item.key))),
    [tab, activeTab.categories],
  );

  const items = useMemo<NearbyItem[]>(() => {
    const needle = query.trim().toLocaleLowerCase("en");
    const inDistrict = (code: string) => districtCode === "ALL" || code === districtCode;
    const result: NearbyItem[] = [];

    if (tab === "facilities") {
      for (const facility of universe.facilities) {
        if (!inDistrict(facility.city_code)) continue;
        if (category !== "ALL" && facility.category !== category) continue;
        const searchText = [facility.name, facility.address, facility.category_label, facility.fictional_zone].join(" ").toLocaleLowerCase("en");
        if (needle && !searchText.includes(needle)) continue;
        result.push({
          id: facility.id,
          name: facility.name,
          categoryKey: facility.category,
          categoryLabel: facility.category_label,
          latitude: facility.latitude,
          longitude: facility.longitude,
          glyph: FACILITY_GLYPH[facility.category] ?? "F",
          tone: FACILITY_TONE[facility.category] ?? "teal",
          badgeTone: FACILITY_BADGE[facility.category] ?? "teal",
          meta: `${facility.fictional_zone}, ${facility.city_label} · ${facility.hours}`,
          body: `${facility.address} · no real phone number, address, or service is represented.`,
          disclaimer: facility.disclaimer,
          reference: false,
          distance: distanceKm(referencePoint, { lat: facility.latitude, lng: facility.longitude }),
        });
      }
      return result.sort((a, b) => a.distance - b.distance);
    }

    for (const poi of universe.pointsOfInterest) {
      if (!inDistrict(poi.city_code)) continue;
      if (!activeTab.categories.includes(poi.category)) continue;
      if (category !== "ALL" && poi.category !== category) continue;
      const searchText = [poi.name, poi.city_label, poi.category_label, ...poi.aliases].join(" ").toLocaleLowerCase("en");
      if (needle && !searchText.includes(needle)) continue;
      result.push({
        id: poi.id,
        name: poi.name,
        categoryKey: poi.category,
        categoryLabel: poi.category_label,
        latitude: poi.latitude,
        longitude: poi.longitude,
        glyph: poi.glyph,
        tone: POI_TONE[poi.category] ?? "teal",
        badgeTone: POI_BADGE[poi.category] ?? "teal",
        meta: `${poi.city_label} · ${poi.aliases.slice(1, 3).join(" · ") || "public reference place"}`,
        body: poi.note,
        disclaimer: poi.disclaimer,
        reference: true,
        distance: distanceKm(referencePoint, { lat: poi.latitude, lng: poi.longitude }),
      });
    }
    return result.sort((a, b) => a.distance - b.distance);
  }, [universe.facilities, universe.pointsOfInterest, districtCode, tab, activeTab.categories, category, query, referencePoint]);

  const markers = useMemo<MapMarker[]>(
    () =>
      items.map((item) => ({
        id: item.id,
        lat: item.latitude,
        lng: item.longitude,
        glyph: item.glyph,
        tone: item.tone,
        zIndexOffset: selectedId === item.id ? 600 : 0,
        popup: {
          title: item.name,
          meta: item.reference ? `Public reference · ${item.categoryLabel}` : `Synthetic ${item.categoryLabel.toLowerCase()}`,
          body: (
            <>
              <div>{item.body}</div>
              <div className="mt-1 text-xs text-inkMuted">{formatKm(item.distance)} from {referencePoint.label}</div>
            </>
          ),
          note: item.disclaimer,
        },
      })),
    [items, referencePoint.label, selectedId],
  );

  const selected = items.find((item) => item.id === selectedId) ?? null;

  const bounds = useMemo<[[number, number], [number, number]] | null>(() => {
    if (items.length === 0 || districtCode !== "ALL") return null;
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const item of items) {
      minLat = Math.min(minLat, item.latitude);
      maxLat = Math.max(maxLat, item.latitude);
      minLng = Math.min(minLng, item.longitude);
      maxLng = Math.max(maxLng, item.longitude);
    }
    return [[minLat, minLng], [maxLat, maxLng]];
  }, [items, districtCode]);

  const center: [number, number] = selected ? [selected.latitude, selected.longitude] : [referencePoint.lat, referencePoint.lng];
  const zoom = selected ? 14 : districtCode === "ALL" ? 7 : 12;
  const tabCounts = useMemo<Record<NearbyTab, number>>(() => ({
    facilities: universe.facilities.length,
    campuses: universe.pointsOfInterest.filter((poi) => poi.category === "university").length,
    transit: universe.pointsOfInterest.filter((poi) => poi.category === "transit").length,
    markets: universe.pointsOfInterest.filter((poi) => poi.category === "market").length,
    parks: universe.pointsOfInterest.filter((poi) => poi.category === "park").length,
    civic: universe.pointsOfInterest.filter((poi) => poi.category === "civic" || poi.category === "hospital").length,
    landmarks: universe.pointsOfInterest.filter((poi) => poi.category === "landmark").length,
  }), [universe.facilities, universe.pointsOfInterest]);

  function changeTab(next: NearbyTab) {
    setTab(next);
    setCategory("ALL");
    setSelectedId(null);
    setViewKey(`nearby-tab-${next}-${Date.now()}`);
  }

  return (
    <div>
      <PageHeader
        kicker="Nearby help · Synthetic & reference places"
        title="Find nearby support"
        urdu="قریبی مدد"
        description={`Explore ${universe.meta.record_counts.facilities} clearly-labelled synthetic facilities plus ${universe.meta.record_counts.points_of_interest} public-reference places — campuses, transit, markets, parks and landmarks — sorted around a Punjab district centre or a place you search. Only names and approximate locations are reference data; SafeSafar attaches no safety claims to them.`}
        icon="compass"
        actions={<Button href="/sos" size="sm" variant="secondary" icon="phone">SOS &amp; real helplines</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="Facility records below are generated demonstration content with no real addresses or phone numbers. Reference-place records contain only public names and approximate coordinates; they carry no safety, crime, or incident data. For real help in Pakistan call Rescue 1122, Police 15, or Edhi 115."
      />

      <Tabs<NearbyTab>
        className="mb-5"
        value={tab}
        onChange={changeTab}
        items={TABS.map((item) => ({ key: item.key, label: item.label, count: tabCounts[item.key], icon: item.icon }))}
      />

      {tab === "facilities" && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {FACILITY_CATEGORIES.map((item) => {
            const count = universe.facilities.filter((facility) => facility.category === item.key && (districtCode === "ALL" || facility.city_code === districtCode)).length;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setCategory(category === item.key ? "ALL" : item.key)}
                className={`flex items-center gap-3 rounded-tile border p-4 text-left transition ${
                  category === item.key ? "border-emerald bg-emerald-soft/70 shadow-soft" : "border-line bg-white/70 hover:border-emerald/30"
                }`}
                aria-pressed={category === item.key}
              >
                <span className={`grid h-10 w-10 place-items-center rounded-xl text-xs font-bold ${FACILITY_BADGE[item.key] === "rose" ? "bg-rose-soft text-rose-deep" : FACILITY_BADGE[item.key] === "sky" ? "bg-sky-soft text-sky" : FACILITY_BADGE[item.key] === "leaf" ? "bg-leaf-soft text-leaf" : "bg-marigold-soft text-marigold-deep"}`}>
                  {item.glyph}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-ink">{item.label}</span>
                  <span className="text-xs text-inkMuted">{count} synthetic in {districtCode === "ALL" ? "Punjab" : district.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="grid gap-3 border-b border-line/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="District" htmlFor="nearby-district">
                <SelectInput
                  id="nearby-district"
                  value={districtCode}
                  onChange={(event) => {
                    setDistrictCode(event.target.value);
                    setReference(null);
                    setSelectedId(null);
                    setViewKey(`nearby-${event.target.value}-${Date.now()}`);
                  }}
                >
                  <option value="ALL">All Punjab</option>
                  {universe.districts.map((d) => (
                    <option key={d.code} value={d.code}>{d.label}</option>
                  ))}
                </SelectInput>
              </Field>
              <Field label={tab === "facilities" ? "Facility type" : "Place type"} htmlFor="nearby-type">
                <SelectInput id="nearby-type" value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="ALL">All {tab === "facilities" ? "types" : activeTab.label.toLowerCase()}</option>
                  {categoryOptions.map((item) => (
                    <option key={item.key} value={item.key}>{item.label}</option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Filter by name or alias" htmlFor="nearby-query">
                <TextInput
                  id="nearby-query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={tab === "facilities" ? "e.g. City Care, Hospital, DEMO-AREA-02" : "e.g. LUMS, FAST, Railway Station"}
                />
              </Field>
              <div className="sm:col-span-2 lg:col-span-1">
                <PlaceSearch
                  label="Measure from a searched place"
                  value={reference}
                  onSelect={(place) => {
                    setReference(place);
                    setSelectedId(null);
                    setViewKey(`nearby-place-${place.id}-${Date.now()}`);
                  }}
                  compact
                  placeholder="Search place…"
                  hint="Optional. Otherwise distances use the district centre."
                />
              </div>
            </div>

            <div className="relative">
              <div className="h-[430px] w-full sm:h-[520px]">
                <MapView
                  center={center}
                  zoom={zoom}
                  bounds={selected ? null : bounds}
                  boundsKey={`${tab}-${districtCode}-${category}-${items.length}`}
                  viewKey={selected ? `nearby-focus-${selected.id}-${viewKey}` : `${viewKey}-${tab}-${districtCode}-${category}`}
                  markers={selected ? items.filter((item) => item.id === selected.id).map((item) => ({ ...markers.find((m) => m.id === item.id)!, pulse: true, zIndexOffset: 700 })) : markers}
                  className="h-full w-full"
                />
              </div>
              <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap gap-1.5">
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                  <SyntheticBadge label={tab === "facilities" ? "Synthetic facilities" : "Reference places"} />
                  {items.length} in view · around {referencePoint.label}
                </span>
                {tab !== "facilities" && (
                  <span className="pointer-events-auto rounded-pill border border-emerald/20 bg-emerald px-2.5 py-1 text-[11px] font-semibold text-paper shadow-soft">
                    Name &amp; location only — no safety data
                  </span>
                )}
              </div>
              {selected && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setViewKey(`nearby-back-${Date.now()}`);
                  }}
                  className="absolute right-3 top-3 z-[600] inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-3 py-1.5 text-[11px] font-semibold text-ink shadow-soft transition hover:text-emerald"
                >
                  <Icon name="refresh" className="h-3.5 w-3.5" /> Show all {items.length}
                </button>
              )}
            </div>
            <div className="border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              Map tiles © OpenStreetMap contributors · Click a marker or list item to focus it.
            </div>
          </Card>

          <InlineNote tone="rose" icon="phone">
            <strong>Real emergency numbers in Pakistan:</strong>{" "}
            {REAL_HELP.map((help) => `${help.label} ${help.number}`).join(" · ")}. SafeSafar never contacts these services
            and does not replace them.
          </InlineNote>
        </div>

        <div className="space-y-4">
          {selected && (
            <Card className="border-emerald/25 bg-gradient-to-br from-emerald-soft/70 to-white/80 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald text-sm font-bold text-paper">
                    {selected.glyph}
                  </span>
                  <div>
                    <p className="safar-kicker mb-0.5">{selected.reference ? "Focused public-reference place" : "Focused synthetic facility"}</p>
                    <h2 className="font-display text-xl font-semibold leading-snug text-ink">{selected.name}</h2>
                    <p className="mt-0.5 text-xs text-inkMuted">{selected.id}</p>
                  </div>
                </div>
                <Badge tone={selected.reference ? "teal" : "marigold"}>{selected.reference ? "Reference" : "Fictional"}</Badge>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-inkSoft">{selected.body}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Type</dt>
                  <dd className="mt-0.5 font-medium">{selected.categoryLabel}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Distance from reference</dt>
                  <dd className="mt-0.5 font-medium">{formatKm(selected.distance)} · {referencePoint.label}</dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">{selected.disclaimer}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon="map" onClick={() => setViewKey(`nearby-refocus-${Date.now()}`)}>Zoom to place</Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>Clear focus</Button>
              </div>
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  {tab === "facilities" ? "Synthetic facilities nearby" : `${activeTab.label} nearby`}
                </h2>
                <p className="text-xs text-inkMuted">Sorted by distance from {referencePoint.label}</p>
              </div>
              <Badge tone="teal">{items.length} results</Badge>
            </div>

            {items.length === 0 ? (
              <div className="p-4">
                <EmptyState icon="search" title={`No ${tab === "facilities" ? "synthetic facilities" : "reference places"} match`} description="Try another district, type, or clear the name filter." />
              </div>
            ) : (
              <ul className="max-h-[560px] divide-y divide-line/60 overflow-y-auto">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(item.id);
                        setViewKey(`nearby-select-${item.id}-${Date.now()}`);
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-sand/60 ${selectedId === item.id ? "bg-emerald-soft/60" : ""}`}
                    >
                      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${
                        item.badgeTone === "rose" ? "bg-rose-soft text-rose-deep" : item.badgeTone === "sky" ? "bg-sky-soft text-sky" : item.badgeTone === "leaf" ? "bg-leaf-soft text-leaf" : item.badgeTone === "marigold" ? "bg-marigold-soft text-marigold-deep" : "bg-teal-soft text-teal"
                      }`}>
                        {item.glyph}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-semibold leading-snug text-ink">{item.name}</span>
                        <span className="mt-0.5 block text-xs text-inkMuted">{item.meta}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge tone={item.badgeTone}>{item.categoryLabel}</Badge>
                          {item.reference ? <Badge tone="teal">Reference only</Badge> : <SyntheticBadge label="Fictional" />}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-display text-base font-semibold text-emerald">{formatKm(item.distance)}</span>
                        <span className="text-[10px] text-inkMuted">straight-line</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] leading-relaxed text-inkMuted">
              Distances are straight-line calculations from the selected reference point to generated or approximate coordinates. They do
              not describe real travel time, reachability, or safety.{" "}
              <Link href="/data-methodology" className="font-semibold text-teal hover:underline">Read the methodology →</Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
