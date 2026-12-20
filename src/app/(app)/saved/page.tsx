"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapView, type MapLine, type MapMarker } from "@/components/map/map-view";
import { PlaceSearch } from "@/components/place-search";
import { Icon } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  InlineNote,
  PageHeader,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { RIDE_MODE_LABELS } from "@/lib/catalog";
import { routeBounds, toLatLngs } from "@/lib/geo";
import { formatDate, formatDistanceMeters, formatDurationSeconds } from "@/lib/format";
import type { PlaceOption } from "@/lib/places";
import type { SavedItem } from "@/lib/demo/types";

type FilterKey = "all" | "place" | "route";

export default function SavedPage() {
  const router = useRouter();
  const { state, addSavedItem, removeSavedItem, startRide } = useDemo();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newPlace, setNewPlace] = useState<PlaceOption | null>(null);
  const [addNote, setAddNote] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  const items = useMemo(
    () => [...state.savedItems].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [state.savedItems],
  );
  const filtered = items.filter((item) => filter === "all" || item.item_type === filter);
  const counts = {
    all: items.length,
    place: items.filter((item) => item.item_type === "place").length,
    route: items.filter((item) => item.item_type === "route").length,
  };

  const selected: SavedItem | null =
    filtered.find((item) => item.id === selectedId) ??
    items.find((item) => item.id === selectedId) ??
    filtered[0] ??
    null;

  const { markers, lines, bounds, center, zoom } = useMemo(() => {
    const markerList: MapMarker[] = [];
    const lineList: MapLine[] = [];
    if (!selected) {
      return { markers: markerList, lines: lineList, bounds: null, center: [31.5204, 74.3587] as [number, number], zoom: 11 };
    }
    if (selected.item_type === "route" && selected.payload.route) {
      const route = selected.payload.route;
      lineList.push({
        id: `saved-${selected.id}`,
        positions: toLatLngs(route.geometry),
        color: "#0e4d3a",
        weight: 5,
        opacity: 0.9,
        className: "route-line--primary",
      });
      markerList.push({
        id: "saved-origin",
        lat: route.origin.coordinates[1],
        lng: route.origin.coordinates[0],
        glyph: "A",
        tone: "emerald",
        zIndexOffset: 500,
        popup: {
          title: route.origin.label,
          meta: "Saved route start",
          body: RIDE_MODE_LABELS[route.mode],
          note: "Real place reference from routing · overlay data is synthetic.",
        },
      });
      markerList.push({
        id: "saved-destination",
        lat: route.destination.coordinates[1],
        lng: route.destination.coordinates[0],
        glyph: "B",
        tone: "rose",
        zIndexOffset: 500,
        popup: {
          title: route.destination.label,
          meta: "Saved route destination",
          body: `${formatDistanceMeters(route.distance)} · ${formatDurationSeconds(route.duration)}`,
          note: "Real place reference from routing · overlay data is synthetic.",
        },
      });
      return {
        markers: markerList,
        lines: lineList,
        bounds: routeBounds(route.geometry),
        center: [route.origin.coordinates[1], route.origin.coordinates[0]] as [number, number],
        zoom: 11,
      };
    }
    const coords = selected.payload.coordinates;
    const lat = coords ? coords[1] : 31.5204;
    const lng = coords ? coords[0] : 74.3587;
    markerList.push({
      id: `saved-place-${selected.id}`,
      lat,
      lng,
      glyph: "★",
      tone: "marigold",
      pulse: true,
      zIndexOffset: 600,
      popup: {
        title: selected.title,
        meta: "Saved demo place",
        body: selected.subtitle,
        note: "A real place reference if you searched for it; saved only in this browser.",
      },
    });
    return {
      markers: markerList,
      lines: lineList,
      bounds: null,
      center: [lat, lng] as [number, number],
      zoom: 13,
    };
  }, [selected]);

  const handleAddPlace = () => {
    setAddNote(null);
    setAddError(null);
    if (!newPlace) {
      setAddError("Search for a place first, then choose one from the results.");
      return;
    }
    const title = newPlace.label;
    if (items.some((item) => item.title === title)) {
      setAddError("That place is already in your saved items.");
      return;
    }
    addSavedItem({
      item_type: "place",
      title,
      subtitle: `Real place reference · ${newPlace.detail}`,
      payload: { coordinates: [newPlace.lng, newPlace.lat] },
    });
    setAddNote(`Saved “${newPlace.label}” to your browser workspace.`);
    setNewPlace(null);
    setFilter("all");
  };

  const handleRemove = (id: string) => {
    removeSavedItem(id);
    if (selectedId === id) setSelectedId(null);
  };

  const handleStartSafeArrival = (item: SavedItem) => {
    const route = item.payload.route;
    if (!route) return;
    const id = startRide({
      origin_label: route.origin.label,
      destination_label: route.destination.label,
      mode: route.mode,
      expected_minutes: Math.max(1, Math.round(route.duration / 60)),
      route: route.geometry,
      distance_m: route.distance,
    });
    router.push(`/ride-safety?id=${encodeURIComponent(id)}`);
  };

  return (
    <div>
      <PageHeader
        kicker="Saved places & routes · Browser workspace"
        title="Saved places & routes"
        urdu="محفوظ مقامات"
        description="Your shortlist of searched places and planned routes. Everything here lives only in this browser and can be reset at any time."
        icon="bookmark"
        actions={
          <>
            <Button href="/routes" size="sm" variant="secondary" icon="route">Plan a route</Button>
            <Button href="/trip" size="sm" icon="flag">Build a trip plan</Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Saved routes may contain real OpenStreetMap road geometry, but the list itself is a local demo record. Nothing is synced to an account or server."
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs<FilterKey>
          value={filter}
          onChange={(next) => {
            setFilter(next);
            setSelectedId(null);
          }}
          items={[
            { key: "all", label: "All saved", count: counts.all, icon: "bookmark" },
            { key: "place", label: "Places", count: counts.place, icon: "pin" },
            { key: "route", label: "Routes", count: counts.route, icon: "route" },
          ]}
        />
        <Badge tone="teal" icon="database">{counts.all} local record{counts.all === 1 ? "" : "s"}</Badge>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Add a place</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Save a searched place</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                  Search uses real OpenStreetMap place data. Only the name and coordinates are saved in your browser.
                </p>
              </div>
              <SyntheticBadge label="Local only" />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <PlaceSearch
                  label="Search a place in Pakistan"
                  value={newPlace}
                  onSelect={(place) => {
                    setNewPlace(place);
                    setAddNote(null);
                    setAddError(null);
                  }}
                  placeholder="e.g. Multan, Lahore, Murree…"
                  compact
                />
              </div>
              <Button icon="plus" onClick={handleAddPlace} className="shrink-0">
                Save place
              </Button>
            </div>
            {addNote && (
              <p className="mt-3 flex items-start gap-1.5 text-[13px] font-medium text-leaf" role="status">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" /> {addNote}
              </p>
            )}
            {addError && (
              <p className="mt-3 flex items-start gap-1.5 text-[13px] font-medium text-rose" role="alert">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {addError}
              </p>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-ink">
                {filter === "all" ? "All saved items" : filter === "place" ? "Saved places" : "Saved routes"}
              </h2>
              <span className="text-xs text-inkMuted">{filtered.length} shown</span>
            </div>
            {filtered.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon="bookmark"
                  title="Nothing saved in this view"
                  description="Save a searched place above, or plan and save a route in the journey planner."
                  action={<Button href="/routes" size="sm" icon="route">Open journey planner</Button>}
                />
              </div>
            ) : (
              <ul className="divide-y divide-line/60">
                {filtered.map((item) => {
                  const active = selected?.id === item.id;
                  const route = item.payload.route;
                  return (
                    <li key={item.id} className={active ? "bg-emerald-soft/45" : ""}>
                      <div className="flex items-start gap-3 px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className="flex min-w-0 flex-1 items-start gap-3 text-left"
                          aria-pressed={active}
                        >
                          <span
                            className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                              item.item_type === "route" ? "bg-emerald text-paper" : "bg-marigold-soft text-marigold-deep"
                            }`}
                          >
                            <Icon name={item.item_type === "route" ? "route" : "pin"} className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13.5px] font-semibold leading-snug text-ink">{item.title}</span>
                              {item.item_type === "route" && route && (
                                <Badge tone="teal">{RIDE_MODE_LABELS[route.mode]}</Badge>
                              )}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-inkMuted">{item.subtitle}</span>
                            <span className="mt-1 block text-[11px] text-inkMuted">
                              Saved {formatDate(item.created_at)}
                              {item.item_type === "route" && route ? ` · ${formatDistanceMeters(route.distance)} · ${formatDurationSeconds(route.duration)}` : ""}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-white text-inkMuted transition hover:border-rose/30 hover:text-rose"
                          aria-label={`Remove ${item.title}`}
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </div>
                      {active && item.item_type === "route" && route && (
                        <div className="flex flex-wrap gap-2 px-4 pb-4 pl-[68px]">
                          <Button size="sm" icon="shield" onClick={() => handleStartSafeArrival(item)}>
                            Start Safe Arrival
                          </Button>
                          <Button size="sm" variant="secondary" icon="flag" href="/trip">
                            Use in trip plan
                          </Button>
                          <Button size="sm" variant="ghost" href="/routes" iconRight="arrowRight">
                            Open planner
                          </Button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {items.length === 0 && (
            <InlineNote tone="teal" icon="info">
              Saved items are stored under <code className="rounded bg-white/60 px-1 py-0.5 text-[11px]">safesafar.demo.v1</code>.
              Reset the demo from <Link href="/settings" className="font-semibold underline underline-offset-2">Settings</Link> to restore the seeded examples.
            </InlineNote>
          )}
        </div>

        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="relative">
              <div className="h-[380px] w-full sm:h-[460px]">
                <MapView
                  center={center}
                  zoom={zoom}
                  bounds={bounds}
                  boundsKey={selected?.id ?? "none"}
                  viewKey={`saved-${selected?.id ?? "none"}-${markers.length}`}
                  markers={markers}
                  lines={lines}
                  className="h-full w-full"
                />
              </div>
              <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap gap-1.5">
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                  <Icon name="bookmark" className="h-3.5 w-3.5 text-emerald" />
                  {selected ? selected.title : "Select a saved item"}
                </span>
              </div>
            </div>
            <div className="border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              Map tiles © OpenStreetMap contributors &amp; CARTO · Saved geometry is rendered as stored in your browser.
            </div>
          </Card>

          {selected ? (
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="safar-kicker mb-0.5">Selected saved item</p>
                  <h3 className="font-display text-xl font-semibold leading-snug text-ink">{selected.title}</h3>
                  <p className="mt-0.5 text-xs text-inkMuted">{selected.subtitle}</p>
                </div>
                <SyntheticBadge label="Local record" />
              </div>
              {selected.item_type === "route" && selected.payload.route ? (
                <>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Mode</dt>
                      <dd className="mt-0.5 font-medium">{RIDE_MODE_LABELS[selected.payload.route.mode]}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Distance</dt>
                      <dd className="mt-0.5 font-medium">{formatDistanceMeters(selected.payload.route.distance)}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Duration</dt>
                      <dd className="mt-0.5 font-medium">{formatDurationSeconds(selected.payload.route.duration)}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Geometry points</dt>
                      <dd className="mt-0.5 font-medium">{selected.payload.route.geometry.length}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs leading-relaxed text-inkMuted">
                    Route geometry comes from OpenStreetMap routing when the route was planned. It describes real roads; it
                    does not encode any real-time condition, hazard, or safety judgement.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" icon="shield" onClick={() => handleStartSafeArrival(selected)}>Start Safe Arrival</Button>
                    <Button size="sm" variant="secondary" icon="flag" href="/trip">Open trip plan</Button>
                  </div>
                </>
              ) : (
                <>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Coordinates</dt>
                      <dd className="mt-0.5 font-medium">
                        {selected.payload.coordinates
                          ? `${selected.payload.coordinates[1].toFixed(4)}, ${selected.payload.coordinates[0].toFixed(4)}`
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Saved on</dt>
                      <dd className="mt-0.5 font-medium">{formatDate(selected.created_at)}</dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs leading-relaxed text-inkMuted">
                    A saved place is just a label and a coordinate so you can find it again in this demo workspace. It does
                    not describe any incident, risk, or condition at that place.
                  </p>
                </>
              )}
            </Card>
          ) : (
            <InlineNote tone="teal" icon="info">
              Pick a saved item on the left to preview it on the map. You can also add a place above or save a route from the{" "}
              <Link href="/routes" className="font-semibold underline underline-offset-2">journey planner</Link>.
            </InlineNote>
          )}
        </div>
      </div>
    </div>
  );
}
