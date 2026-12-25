import districts from "@/data/synthetic/meta.json";
import facilitiesJson from "@/data/synthetic/facilities.json";
import poisJson from "@/data/synthetic/points-of-interest.json";
import type { PoiCategory } from "./synthetic/types";

export type PlaceOption = {
  id: string;
  label: string;
  detail: string;
  lat: number;
  lng: number;
  source: string;
  kind?: "district" | "poi" | "facility" | "osm";
  category?: PoiCategory | string;
  data_basis?: string;
  aliases?: string[];
};

type LocalPlace = PlaceOption & { searchText: string[] };

function makeLocalPlace(place: PlaceOption, extra: string[] = []): LocalPlace {
  return {
    ...place,
    searchText: [place.label, place.detail, ...(place.aliases ?? []), ...extra]
      .filter(Boolean)
      .map((value) => value.toLocaleLowerCase("en")),
  };
}

export const PRESET_PLACES: PlaceOption[] = (districts.districts as Array<{ code: string; label: string; lat: number; lng: number }>).map((district) => ({
  id: `preset-${district.code.toLowerCase()}`,
  label: district.label,
  detail: "Punjab district centre · reference coordinate",
  lat: district.lat,
  lng: district.lng,
  source: "preset",
  kind: "district",
}));

const ReferencePois = poisJson as Array<{
  id: string;
  name: string;
  category: PoiCategory;
  category_label: string;
  city_label: string;
  latitude: number;
  longitude: number;
  aliases: string[];
  data_basis: string;
  note: string;
}>;

const SyntheticFacilities = facilitiesJson as Array<{
  id: string;
  name: string;
  category_label: string;
  city_label: string;
  latitude: number;
  longitude: number;
  address: string;
}>;

const DISTRICT_PLACES: LocalPlace[] = PRESET_PLACES.map((place) => makeLocalPlace(place, ["district", "punjab"]));

const POI_PLACES: LocalPlace[] = ReferencePois.map((poi) =>
  makeLocalPlace({
    id: poi.id,
    label: poi.name,
    detail: `${poi.category_label} · ${poi.city_label} · public reference (no safety data)`,
    lat: poi.latitude,
    lng: poi.longitude,
    source: "public-reference",
    kind: "poi",
    category: poi.category,
    data_basis: poi.data_basis,
    aliases: poi.aliases,
  }, ["university", "campus", ...poi.aliases]),
);

const FACILITY_PLACES: LocalPlace[] = SyntheticFacilities.map((facility) =>
  makeLocalPlace({
    id: facility.id,
    label: facility.name,
    detail: `${facility.category_label} · synthetic facility · ${facility.city_label}`,
    lat: facility.latitude,
    lng: facility.longitude,
    source: "synthetic-facility",
    kind: "facility",
    category: facility.category_label,
  }, ["synthetic", facility.address]),
);

const LOCAL_PLACES: LocalPlace[] = [...DISTRICT_PLACES, ...POI_PLACES, ...FACILITY_PLACES];

function scorePlace(place: LocalPlace, needle: string): number {
  let best = 0;
  for (const text of place.searchText) {
    if (text === needle) best = Math.max(best, 100);
    else if (text.startsWith(needle)) best = Math.max(best, 80);
    else if (text.includes(needle)) best = Math.max(best, 55);
    else if (needle.length >= 4 && needle.split(/\s+/).every((token) => text.includes(token))) {
      best = Math.max(best, 35);
    }
  }
  if (best > 0 && place.source === "public-reference" && place.category === "university") best += 12;
  if (best > 0 && place.kind === "district") best += 6;
  return best;
}

/** Local-first search over district centres, public-reference places and synthetic facilities. */
export function searchLocalPlaces(query: string, limit = 12): PlaceOption[] {
  const needle = query.trim().toLocaleLowerCase("en");
  if (needle.length < 2) return [];
  return LOCAL_PLACES.map((place) => ({ place, score: scorePlace(place, needle) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.place.label.localeCompare(b.place.label))
    .slice(0, limit)
    .map(({ place }) => {
      const { searchText: _searchText, ...option } = place;
      void _searchText;
      return option;
    });
}

/** Convenience helper for pages that need all campuses. */
export function campusPlaces(): PlaceOption[] {
  return POI_PLACES.filter((place) => place.category === "university").map(({ searchText: _searchText, ...place }) => {
    void _searchText;
    return place;
  });
}

export function presetPlace(id: "lhr" | "fsd" | "rwp" | "mul" | "grw" | "skt" | "bwp" | "sgh" | "shk" | "ryk" | "dkg" | "gjt"): PlaceOption {
  return PRESET_PLACES.find((place) => place.id === `preset-${id}`) ?? PRESET_PLACES[0];
}

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceOption[]> {
  const response = await fetch(`/api/places?q=${encodeURIComponent(query)}`, { signal });
  if (!response.ok) {
    let message = "Place search is unavailable right now.";
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  const payload = (await response.json()) as { results?: PlaceOption[] };
  return Array.isArray(payload.results) ? payload.results : [];
}
