"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapMarker, type MapTone } from "@/components/map/map-view";
import { PlaceSearch } from "@/components/place-search";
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
  SyntheticBadge,
  SyntheticNotice,
  TextInput,
} from "@/components/ui";
import { useUniverse } from "@/lib/synthetic/provider";
import { FACILITY_CATEGORIES } from "@/lib/catalog";
import { distanceKm } from "@/lib/geo";
import { formatKm } from "@/lib/format";
import type { PlaceOption } from "@/lib/places";

const TONE: Record<string, MapTone> = { hospital: "rose", police: "sky", pharmacy: "leaf", rescue: "marigold" };
const GLYPH: Record<string, string> = { hospital: "H", police: "P", pharmacy: "Rx", rescue: "R" };
const TONE_BADGE: Record<string, "rose" | "sky" | "leaf" | "marigold"> = {
  hospital: "rose",
  police: "sky",
  pharmacy: "leaf",
  rescue: "marigold",
};

const REAL_HELP = [
  { label: "Rescue", number: "1122", sub: "Police, fire & ambulance" },
  { label: "Police", number: "15", sub: "Emergency police helpline" },
  { label: "Edhi Ambulance", number: "115", sub: "Emergency ambulance" },
];

export default function NearbyPage() {
  const universe = useUniverse();
  const [districtCode, setDistrictCode] = useState("LHR");
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [reference, setReference] = useState<PlaceOption | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewKey, setViewKey] = useState("nearby-initial");

  const district = universe.districts.find((d) => d.code === districtCode) ?? universe.districts[0];
  const referencePoint = useMemo(
    () =>
      reference
        ? { lat: reference.lat, lng: reference.lng, label: reference.label }
        : { lat: district.lat, lng: district.lng, label: `${district.label} district centre` },
    [reference, district],
  );

  const facilities = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return universe.facilities
      .filter((facility) => (districtCode === "ALL" ? true : facility.city_code === districtCode))
      .filter((facility) => (category === "ALL" ? true : facility.category === category))
      .filter((facility) => {
        if (!needle) return true;
        return (
          facility.name.toLowerCase().includes(needle) ||
          facility.address.toLowerCase().includes(needle) ||
          facility.category_label.toLowerCase().includes(needle) ||
          facility.fictional_zone.toLowerCase().includes(needle)
        );
      })
      .map((facility) => ({
        ...facility,
        distance: distanceKm(referencePoint, { lat: facility.latitude, lng: facility.longitude }),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [universe.facilities, districtCode, category, query, referencePoint]);

  const markers = useMemo<MapMarker[]>(
    () =>
      facilities.map((facility) => ({
        id: facility.id,
        lat: facility.latitude,
        lng: facility.longitude,
        glyph: GLYPH[facility.category],
        tone: TONE[facility.category],
        zIndexOffset: selectedId === facility.id ? 600 : 0,
        popup: {
          title: facility.name,
          meta: `Synthetic ${facility.category_label.toLowerCase()} · ${facility.city_label}`,
          body: (
            <>
              <div>{facility.address}</div>
              <div className="mt-1 text-xs text-inkMuted">{facility.hours} · {formatKm(facility.distance)} from {referencePoint.label}</div>
              <div className="mt-1 text-xs text-inkMuted">No real phone number, address, or service is represented.</div>
            </>
          ),
          note: facility.disclaimer,
        },
      })),
    [facilities, referencePoint.label, selectedId],
  );

  const selected = facilities.find((facility) => facility.id === selectedId) ?? null;

  const bounds = useMemo<[[number, number], [number, number]] | null>(() => {
    if (facilities.length === 0) return null;
    if (districtCode !== "ALL") return null;
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const facility of facilities) {
      minLat = Math.min(minLat, facility.latitude);
      maxLat = Math.max(maxLat, facility.latitude);
      minLng = Math.min(minLng, facility.longitude);
      maxLng = Math.max(maxLng, facility.longitude);
    }
    return [
      [minLat, minLng],
      [maxLat, maxLng],
    ];
  }, [facilities, districtCode]);

  const center: [number, number] = selected ? [selected.latitude, selected.longitude] : [referencePoint.lat, referencePoint.lng];
  const zoom = selected ? 14 : districtCode === "ALL" ? 7 : 12;

  return (
    <div>
      <PageHeader
        kicker="Nearby help · Synthetic facilities"
        title="Find nearby support"
        urdu="قریبی مدد"
        description="Explore 96 clearly-labelled synthetic facilities — hospitals, police posts, pharmacies, and rescue stations — sorted around a Punjab district centre or a place you search. Addresses and hours are illustrative only."
        icon="compass"
        actions={<Button href="/sos" size="sm" variant="secondary" icon="phone">SOS &amp; real helplines</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="Every facility below is generated demonstration content. There are no real addresses, phone numbers, or service guarantees here. For real help in Pakistan call Rescue 1122, Police 15, or Edhi 115."
      />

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
              <span className={`grid h-10 w-10 place-items-center rounded-xl text-xs font-bold ${
                item.key === "hospital" ? "bg-rose-soft text-rose-deep" : item.key === "police" ? "bg-sky-soft text-sky" : item.key === "pharmacy" ? "bg-leaf-soft text-leaf" : "bg-marigold-soft text-marigold-deep"
              }`}>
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
              <Field label="Facility type" htmlFor="nearby-type">
                <SelectInput id="nearby-type" value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="ALL">All types</option>
                  {FACILITY_CATEGORIES.map((item) => (
                    <option key={item.key} value={item.key}>{item.label}</option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Filter by name or demo area" htmlFor="nearby-query">
                <TextInput
                  id="nearby-query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="e.g. City Care, Hospital, DEMO-AREA-02"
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
                  placeholder="Search real place…"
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
                  boundsKey={`${districtCode}-${category}-${facilities.length}`}
                  viewKey={selected ? `nearby-focus-${selected.id}-${viewKey}` : `${viewKey}-${districtCode}-${category}`}
                  markers={selected ? [{ ...markers.find((m) => m.id === selected.id)!, pulse: true, zIndexOffset: 700 }] : markers}
                  className="h-full w-full"
                />
              </div>
              <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap gap-1.5">
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                  <SyntheticBadge label="Synthetic facilities" />
                  {facilities.length} in view · around {referencePoint.label}
                </span>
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
                  <Icon name="refresh" className="h-3.5 w-3.5" /> Show all {facilities.length}
                </button>
              )}
            </div>
            <div className="border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              Map tiles © OpenStreetMap contributors &amp; CARTO · Click a marker or list item to focus it.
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
                    {GLYPH[selected.category]}
                  </span>
                  <div>
                    <p className="safar-kicker mb-0.5">Focused synthetic facility</p>
                    <h2 className="font-display text-xl font-semibold leading-snug text-ink">{selected.name}</h2>
                    <p className="mt-0.5 text-xs text-inkMuted">{selected.id}</p>
                  </div>
                </div>
                <SyntheticBadge />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Type</dt>
                  <dd className="mt-0.5 font-medium">{selected.category_label}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Demo area</dt>
                  <dd className="mt-0.5 font-medium">{selected.fictional_zone}, {selected.city_label}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Address (fictional)</dt>
                  <dd className="mt-0.5 font-medium">{selected.address}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Hours (illustrative)</dt>
                  <dd className="mt-0.5 font-medium">{selected.hours}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Distance from reference</dt>
                  <dd className="mt-0.5 font-medium">{formatKm(selected.distance)} · {referencePoint.label}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Phone</dt>
                  <dd className="mt-0.5 font-medium text-inkMuted">None — not a real facility</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon="map" onClick={() => setViewKey(`nearby-refocus-${Date.now()}`)}>Zoom to facility</Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>Clear focus</Button>
              </div>
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Synthetic facilities nearby</h2>
                <p className="text-xs text-inkMuted">Sorted by distance from {referencePoint.label}</p>
              </div>
              <Badge tone="teal">{facilities.length} results</Badge>
            </div>

            {facilities.length === 0 ? (
              <div className="p-4">
                <EmptyState icon="search" title="No synthetic facilities match" description="Try another district, type, or clear the name filter. Remember these records are fictional." />
              </div>
            ) : (
              <ul className="max-h-[560px] divide-y divide-line/60 overflow-y-auto">
                {facilities.map((facility) => (
                  <li key={facility.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(facility.id);
                        setViewKey(`nearby-select-${facility.id}-${Date.now()}`);
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-sand/60 ${selectedId === facility.id ? "bg-emerald-soft/60" : ""}`}
                    >
                      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${
                        facility.category === "hospital" ? "bg-rose-soft text-rose-deep" : facility.category === "police" ? "bg-sky-soft text-sky" : facility.category === "pharmacy" ? "bg-leaf-soft text-leaf" : "bg-marigold-soft text-marigold-deep"
                      }`}>
                        {GLYPH[facility.category]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-semibold leading-snug text-ink">{facility.name}</span>
                        <span className="mt-0.5 block text-xs text-inkMuted">{facility.fictional_zone}, {facility.city_label} · {facility.hours}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <Badge tone={TONE_BADGE[facility.category]}>{facility.category_label}</Badge>
                          <SyntheticBadge label="Fictional" />
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-display text-base font-semibold text-emerald">{formatKm(facility.distance)}</span>
                        <span className="text-[10px] text-inkMuted">straight-line</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] leading-relaxed text-inkMuted">
              Distances are straight-line calculations from the selected reference point to generated coordinates. They do
              not describe real travel time or reachability.{" "}
              <Link href="/data-methodology" className="font-semibold text-teal hover:underline">Read the methodology →</Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
