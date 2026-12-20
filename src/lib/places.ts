export type PlaceOption = {
  id: string;
  label: string;
  detail: string;
  lat: number;
  lng: number;
  source: string;
};

export const PRESET_PLACES: PlaceOption[] = [
  { id: "preset-lhr", label: "Lahore", detail: "Punjab district centre", lat: 31.5204, lng: 74.3587, source: "preset" },
  { id: "preset-fsd", label: "Faisalabad", detail: "Punjab district centre", lat: 31.4504, lng: 73.135, source: "preset" },
  { id: "preset-rwp", label: "Rawalpindi", detail: "Punjab district centre", lat: 33.5651, lng: 73.0169, source: "preset" },
  { id: "preset-mul", label: "Multan", detail: "Punjab district centre", lat: 30.1575, lng: 71.5249, source: "preset" },
  { id: "preset-grw", label: "Gujranwala", detail: "Punjab district centre", lat: 32.1877, lng: 74.1945, source: "preset" },
  { id: "preset-skt", label: "Sialkot", detail: "Punjab district centre", lat: 32.4945, lng: 74.5229, source: "preset" },
  { id: "preset-bwp", label: "Bahawalpur", detail: "Punjab district centre", lat: 29.3956, lng: 71.6836, source: "preset" },
  { id: "preset-sgh", label: "Sargodha", detail: "Punjab district centre", lat: 32.0836, lng: 72.6711, source: "preset" },
  { id: "preset-shk", label: "Sheikhupura", detail: "Punjab district centre", lat: 31.7167, lng: 73.985, source: "preset" },
  { id: "preset-ryk", label: "Rahim Yar Khan", detail: "Punjab district centre", lat: 28.4202, lng: 70.2952, source: "preset" },
  { id: "preset-dkg", label: "Dera Ghazi Khan", detail: "Punjab district centre", lat: 30.0561, lng: 70.6348, source: "preset" },
  { id: "preset-gjt", label: "Gujrat", detail: "Punjab district centre", lat: 32.5731, lng: 74.0789, source: "preset" },
];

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
