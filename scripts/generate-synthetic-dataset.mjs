// SafeSafar synthetic universe generator.
// Deterministic: the same seed always produces the same fictional datasets.
// Every safety record is synthetic product-development content. It is never a
// real incident, crime statistic, facility, patrol, officer, or deployment.
// A small reference layer contains only public place names and approximate
// coordinates; it carries no safety information.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT_DIR = join(process.cwd(), "src", "data", "synthetic");
const DATASET_VERSION = "2.0.0";
const HAZARD_VERSION = "safety-punjab-2.0.0";
const SEED = 20261221;
const GENERATED_AT = "2026-12-21";

const DISCLAIMERS = {
  record: "SYNTHETIC DEMONSTRATION — NOT A REAL INCIDENT",
  mapPoint: "SYNTHETIC MAP POINT — NOT A REAL INCIDENT LOCATION",
  hazard: "SYNTHETIC DATA — NOT A REAL HAZARD, REPORT, OR INCIDENT LOCATION",
  facility: "SYNTHETIC FACILITY — NOT A REAL HOSPITAL, POLICE STATION, PHARMACY OR RESCUE STATION",
  exhibition:
    "SYNTHETIC EXHIBITION DATA — NOT A REAL PERSON, EVENT, FACILITY, PATROL, REQUEST, OR LOCATION",
  patrol: "SYNTHETIC PATROL UNIT — NOT A REAL OFFICER, VEHICLE, OR DEPLOYMENT",
  notification: "SYNTHETIC NOTIFICATION — DEMO CONTENT",
  corridor:
    "SYNTHETIC CORRIDOR ANALYSIS — APPROXIMATE PUBLIC REFERENCE ALIGNMENT, NOT A LIVE ROUTE OR INCIDENT MAP",
  corridorHotspot: "SYNTHETIC CORRIDOR HOTSPOT — NOT A REAL INCIDENT OR SAFETY RATING",
  poi: "PUBLIC REFERENCE PLACE — NAME AND APPROXIMATE LOCATION ONLY; ALL SAFESAFAR SAFETY CONTENT IS SYNTHETIC",
};

const CITIES = [
  { code: "LHR", label: "Lahore", district: "Lahore", lat: 31.5204, lng: 74.3587 },
  { code: "FSD", label: "Faisalabad", district: "Faisalabad", lat: 31.4504, lng: 73.135 },
  { code: "RWP", label: "Rawalpindi", district: "Rawalpindi", lat: 33.5651, lng: 73.0169 },
  { code: "MUL", label: "Multan", district: "Multan", lat: 30.1575, lng: 71.5249 },
  { code: "GRW", label: "Gujranwala", district: "Gujranwala", lat: 32.1877, lng: 74.1945 },
  { code: "SKT", label: "Sialkot", district: "Sialkot", lat: 32.4945, lng: 74.5229 },
  { code: "BWP", label: "Bahawalpur", district: "Bahawalpur", lat: 29.3956, lng: 71.6836 },
  { code: "SGH", label: "Sargodha", district: "Sargodha", lat: 32.0836, lng: 72.6711 },
  { code: "SHK", label: "Sheikhupura", district: "Sheikhupura", lat: 31.7167, lng: 73.985 },
  { code: "RYK", label: "Rahim Yar Khan", district: "Rahim Yar Khan", lat: 28.4202, lng: 70.2952 },
  { code: "DKG", label: "Dera Ghazi Khan", district: "Dera Ghazi Khan", lat: 30.0561, lng: 70.6348 },
  { code: "GJT", label: "Gujrat", district: "Gujrat", lat: 32.5731, lng: 74.0789 },
];

const DEMO_CATEGORIES = ["theft", "harassment", "assault", "robbery", "road_safety", "property_damage"];
const DEMO_CATEGORY_TEXT = {
  theft: "Fictional theft scenario used to demonstrate category filters and review workflows.",
  harassment: "Fictional harassment scenario used to demonstrate sensitive-report handling and privacy workflows.",
  assault: "Fictional assault scenario used to demonstrate severity labels and review states.",
  robbery: "Fictional robbery scenario used to demonstrate report categorisation and review workflows.",
  road_safety: "Fictional road-safety hazard scenario used to demonstrate non-crime observation workflows.",
  property_damage: "Fictional property-damage scenario used to demonstrate categorisation and review workflows.",
};

const HAZARD_CATEGORIES = [
  { key: "road_hazard", title: "Road surface hazard", text: "a damaged road surface is represented as a possible travel obstruction" },
  { key: "street_lighting", title: "Streetlight outage", text: "a streetlight is represented as not operating during an evening or night window" },
  { key: "flooding", title: "Localised water accumulation", text: "standing water is represented as a possible route disruption after rainfall" },
  { key: "blocked_route", title: "Blocked road or passage", text: "a route segment is represented as temporarily obstructed" },
  { key: "open_drain", title: "Uncovered drain", text: "an uncovered drain is represented as a pedestrian infrastructure scenario" },
  { key: "exposed_wiring", title: "Exposed electrical wiring", text: "exposed wiring is represented as an infrastructure scenario" },
  { key: "construction", title: "Road or footpath works", text: "construction activity is represented as a possible access constraint" },
  { key: "accessibility", title: "Footpath accessibility issue", text: "a blocked or uneven footpath is represented for accessibility filtering" },
  { key: "environmental", title: "Smoke or fallen debris", text: "smoke or fallen debris is represented as an environmental observation" },
  { key: "public_disturbance", title: "Public disturbance scenario", text: "a non-specific public disturbance is represented for workflow development" },
];

const TIME_WINDOWS = ["morning", "day", "evening", "night"];
const pad = (value, length) => String(value).padStart(length, "0");
const round6 = (value) => Number(value.toFixed(6));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const ANCHOR = Date.UTC(2026, 11, 1);
function dateOnly(daysBack) {
  return new Date(ANCHOR - daysBack * DAY).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// 1. Lahore city-context scenarios (96) + separate map points (96)
// ---------------------------------------------------------------------------
function buildCityScenarios() {
  const rand = mulberry32(SEED + 11);
  const lahore = CITIES[0];
  const scenarios = [];
  const points = [];
  let index = 0;
  for (let c = 0; c < DEMO_CATEGORIES.length; c += 1) {
    for (let n = 1; n <= 16; n += 1) {
      index += 1;
      const category = DEMO_CATEGORIES[c];
      const id = `SS-LHR-${pad(index, 3)}`;
      const locality = `DEMO-AREA-${pad(((index - 1) % 4) + 1, 2)}`;
      scenarios.push({
        id,
        synthetic: true,
        evidence_tier: "synthetic_test",
        publication_status: "test_only",
        incident_date: dateOnly(Math.floor(rand() * 600)),
        date_precision: "synthetic_day",
        city_code: lahore.code,
        city_label: lahore.label,
        district_label: lahore.district,
        locality_label: locality,
        category,
        scenario: `${DEMO_CATEGORY_TEXT[category]} City context: ${lahore.label}. This is generated test content, not a report about this city.`,
        source_reference: null,
        verification_status: "not_applicable_synthetic",
        confidence: null,
        disclaimer: DISCLAIMERS.record,
        dataset_version: DATASET_VERSION,
      });
      points.push({
        id: `SS-MP-${pad(index, 4)}`,
        scenario_id: id,
        latitude: round6(lahore.lat + (rand() - 0.5) * 0.12),
        longitude: round6(lahore.lng + (rand() - 0.5) * 0.14),
        demo_area: locality,
        time_window: TIME_WINDOWS[(index - 1) % 4],
        synthetic: true,
        disclaimer: DISCLAIMERS.mapPoint,
        dataset_version: DATASET_VERSION,
      });
    }
  }
  return { scenarios, points };
}

// ---------------------------------------------------------------------------
// 2. Punjab-wide scenarios (288 = 12 districts × 6 categories × 4) + points
// ---------------------------------------------------------------------------
function buildPunjabScenarios() {
  const rand = mulberry32(SEED + 23);
  const scenarios = [];
  const points = [];
  let pointIndex = 0;
  for (let ci = 0; ci < CITIES.length; ci += 1) {
    const city = CITIES[ci];
    let local = 0;
    for (let k = 0; k < DEMO_CATEGORIES.length; k += 1) {
      for (let n = 1; n <= 4; n += 1) {
        local += 1;
        pointIndex += 1;
        const category = DEMO_CATEGORIES[k];
        const id = `SS-PB-${city.code}-${pad(local, 3)}`;
        const locality = `DEMO-AREA-${pad(((local - 1) % 4) + 1, 2)}`;
        scenarios.push({
          id,
          synthetic: true,
          evidence_tier: "synthetic_test",
          publication_status: "test_only",
          incident_date: dateOnly(Math.floor(rand() * 730)),
          date_precision: "synthetic_day",
          city_code: city.code,
          city_label: city.label,
          district_label: city.district,
          locality_label: locality,
          category,
          scenario: `${DEMO_CATEGORY_TEXT[category]} City context: ${city.label}. This is generated test content, not a report about this city.`,
          source_reference: null,
          verification_status: "not_applicable_synthetic",
          confidence: null,
          disclaimer: DISCLAIMERS.record,
          dataset_version: DATASET_VERSION,
        });
        points.push({
          id: `SS-PBMP-${pad(pointIndex, 4)}`,
          scenario_id: id,
          latitude: round6(city.lat + (rand() - 0.5) * 0.1),
          longitude: round6(city.lng + (rand() - 0.5) * 0.12),
          demo_area: locality,
          time_window: TIME_WINDOWS[(local - 1) % 4],
          synthetic: true,
          disclaimer: DISCLAIMERS.mapPoint,
          dataset_version: DATASET_VERSION,
        });
      }
    }
  }
  return { scenarios, points };
}

// ---------------------------------------------------------------------------
// 3. Hazard scenarios (480 = 12 districts × 10 categories × 4 samples)
// ---------------------------------------------------------------------------
function buildHazards() {
  const hazards = [];
  for (let ci = 0; ci < CITIES.length; ci += 1) {
    const city = CITIES[ci];
    for (let ki = 0; ki < HAZARD_CATEGORIES.length; ki += 1) {
      const cat = HAZARD_CATEGORIES[ki];
      for (let sample = 1; sample <= 4; sample += 1) {
        const seq = ki * 4 + sample;
        const mix = ci + ki + sample;
        hazards.push({
          id: `SS-HZ-${city.code}-${pad(seq, 4)}`,
          dataset_version: HAZARD_VERSION,
          synthetic: true,
          record_origin: "synthetic_generator",
          publication_status: "synthetic_only",
          verification_status: "not_applicable_synthetic",
          category: cat.key,
          title: cat.title,
          description: `Synthetic scenario: ${cat.text}. City context: ${city.label}. Map position is generated and does not identify an actual site.`,
          severity: mix % 5 === 0 ? "high" : mix % 2 === 0 ? "medium" : "low",
          city_code: city.code,
          city_label: city.label,
          fictional_zone: `SYNTHETIC ZONE ${pad(sample, 2)}`,
          latitude: round6(city.lat + Math.sin((ci + 1) * 1.71 + (ki + 1) * 2.13 + sample * 3.17) * 0.032),
          longitude: round6(city.lng + Math.cos((ci + 1) * 2.19 + (ki + 1) * 1.37 + sample * 2.73) * 0.038),
          sample_date: dateOnly(((ci + 1) * (ki + 1) * sample * 3) % 150),
          time_window: TIME_WINDOWS[mix % 4],
          source_label: "Synthetic generator",
          disclaimer: DISCLAIMERS.hazard,
        });
      }
    }
  }
  return hazards;
}

// ---------------------------------------------------------------------------
// 4. Twelve approximate public-reference intercity corridors
// ---------------------------------------------------------------------------
const CORRIDOR_BLUEPRINTS = [
  {
    code: "LHR-FSD",
    label: "Lahore → Faisalabad",
    road: "M-3 motorway corridor",
    districts: ["LHR", "SHK", "FSD"],
    points: [
      { name: "Lahore", lat: 31.5204, lng: 74.3587 },
      { name: "Sheikhupura", lat: 31.7167, lng: 73.985 },
      { name: "Safdarabad", lat: 31.785, lng: 73.925 },
      { name: "Faisalabad", lat: 31.4504, lng: 73.135 },
    ],
  },
  {
    code: "LHR-RWP",
    label: "Lahore → Rawalpindi",
    road: "M-2 motorway corridor",
    districts: ["LHR", "SHK", "GRW", "GJT", "RWP"],
    points: [
      { name: "Lahore", lat: 31.5204, lng: 74.3587 },
      { name: "Sheikhupura", lat: 31.7167, lng: 73.985 },
      { name: "Gujranwala", lat: 32.1877, lng: 74.1945 },
      { name: "Jhelum", lat: 32.9454, lng: 73.7325 },
      { name: "Rawalpindi", lat: 33.5651, lng: 73.0169 },
    ],
  },
  {
    code: "LHR-MUL",
    label: "Lahore → Multan",
    road: "N-5 national highway corridor",
    districts: ["LHR", "MUL"],
    points: [
      { name: "Lahore", lat: 31.5204, lng: 74.3587 },
      { name: "Kasur", lat: 31.2345, lng: 74.4443 },
      { name: "Okara", lat: 30.8039, lng: 73.4567 },
      { name: "Sahiwal", lat: 30.6637, lng: 73.0987 },
      { name: "Multan", lat: 30.1575, lng: 71.5249 },
    ],
  },
  {
    code: "FSD-MUL",
    label: "Faisalabad → Multan",
    road: "M-4 motorway corridor",
    districts: ["FSD", "MUL"],
    points: [
      { name: "Faisalabad", lat: 31.4504, lng: 73.135 },
      { name: "Toba Tek Singh", lat: 30.9727, lng: 72.4875 },
      { name: "Shorkot", lat: 30.5745, lng: 72.2356 },
      { name: "Multan", lat: 30.1575, lng: 71.5249 },
    ],
  },
  {
    code: "RWP-GJT",
    label: "Rawalpindi → Gujrat",
    road: "N-1 national highway corridor",
    districts: ["RWP", "GJT"],
    points: [
      { name: "Rawalpindi", lat: 33.5651, lng: 73.0169 },
      { name: "Jhelum", lat: 32.9454, lng: 73.7325 },
      { name: "Gujrat", lat: 32.5731, lng: 74.0789 },
    ],
  },
  {
    code: "GRW-SKT",
    label: "Gujranwala → Sialkot",
    road: "N-5 / regional road corridor",
    districts: ["GRW", "SKT"],
    points: [
      { name: "Gujranwala", lat: 32.1877, lng: 74.1945 },
      { name: "Wazirabad", lat: 32.4222, lng: 74.1324 },
      { name: "Sialkot", lat: 32.4945, lng: 74.5229 },
    ],
  },
  {
    code: "SKT-GJT",
    label: "Sialkot → Gujrat",
    road: "Sialkot–Gujrat regional corridor",
    districts: ["SKT", "GJT"],
    points: [
      { name: "Sialkot", lat: 32.4945, lng: 74.5229 },
      { name: "Daska", lat: 32.5462, lng: 74.2859 },
      { name: "Gujrat", lat: 32.5731, lng: 74.0789 },
    ],
  },
  {
    code: "MUL-BWP",
    label: "Multan → Bahawalpur",
    road: "N-5 national highway corridor",
    districts: ["MUL", "BWP"],
    points: [
      { name: "Multan", lat: 30.1575, lng: 71.5249 },
      { name: "Lodhran", lat: 29.5291, lng: 71.6505 },
      { name: "Bahawalpur", lat: 29.3956, lng: 71.6836 },
    ],
  },
  {
    code: "BWP-RYK",
    label: "Bahawalpur → Rahim Yar Khan",
    road: "N-5 national highway corridor",
    districts: ["BWP", "RYK"],
    points: [
      { name: "Bahawalpur", lat: 29.3956, lng: 71.6836 },
      { name: "Sadiqabad", lat: 28.3173, lng: 70.2986 },
      { name: "Rahim Yar Khan", lat: 28.4202, lng: 70.2952 },
    ],
  },
  {
    code: "MUL-DKG",
    label: "Multan → Dera Ghazi Khan",
    road: "N-55 Indus Highway corridor",
    districts: ["MUL", "DKG"],
    points: [
      { name: "Multan", lat: 30.1575, lng: 71.5249 },
      { name: "Kot Addu", lat: 30.5314, lng: 71.2055 },
      { name: "Dera Ghazi Khan", lat: 30.0561, lng: 70.6348 },
    ],
  },
  {
    code: "SGH-FSD",
    label: "Sargodha → Faisalabad",
    road: "Sargodha–Faisalabad regional corridor",
    districts: ["SGH", "FSD"],
    points: [
      { name: "Sargodha", lat: 32.0836, lng: 72.6711 },
      { name: "Jaranwala", lat: 31.5846, lng: 73.0293 },
      { name: "Faisalabad", lat: 31.4504, lng: 73.135 },
    ],
  },
  {
    code: "SHK-GRW",
    label: "Sheikhupura → Gujranwala",
    road: "M-1 / regional connector corridor",
    districts: ["SHK", "GRW"],
    points: [
      { name: "Sheikhupura", lat: 31.7167, lng: 73.985 },
      { name: "Eminabad", lat: 32.0182, lng: 74.1138 },
      { name: "Gujranwala", lat: 32.1877, lng: 74.1945 },
    ],
  },
];

function buildCorridors() {
  return CORRIDOR_BLUEPRINTS.map((corridor, index) => ({
    id: `SS-COR-${pad(index + 1, 2)}`,
    code: corridor.code,
    dataset_version: DATASET_VERSION,
    synthetic: true,
    data_basis: "approximate_public_reference_alignment",
    publication_status: "synthetic_analysis",
    label: corridor.label,
    short_label: corridor.label.replace(" → ", "–"),
    road_label: corridor.road,
    district_codes: corridor.districts,
    waypoints: corridor.points.map((point) => ({ ...point })),
    path: corridor.points.map((point) => [round6(point.lat), round6(point.lng)]),
    disclaimer: DISCLAIMERS.corridor,
    note: "The corridor line is an approximate public-reference alignment for demo routing only. Hotspots placed on it are synthetic.",
  }));
}

/** Linear interpolation along an approximate corridor polyline. */
function pointAlongCorridor(path, t) {
  const segments = [];
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const [lat1, lng1] = path[i - 1];
    const [lat2, lng2] = path[i];
    const length = Math.hypot(lat2 - lat1, lng2 - lng1);
    segments.push({ lat1, lng1, lat2, lng2, length });
    total += length;
  }
  let target = Math.min(Math.max(t, 0), 1) * total;
  for (const segment of segments) {
    if (target <= segment.length || segment === segments[segments.length - 1]) {
      const ratio = segment.length === 0 ? 0 : Math.min(target / segment.length, 1);
      return {
        lat: round6(segment.lat1 + (segment.lat2 - segment.lat1) * ratio),
        lng: round6(segment.lng1 + (segment.lng2 - segment.lng1) * ratio),
      };
    }
    target -= segment.length;
  }
  return { lat: path[0][0], lng: path[0][1] };
}

// ---------------------------------------------------------------------------
// 5. Synthetic corridor hotspots (240 = 12 corridors × 20)
// ---------------------------------------------------------------------------
function buildCorridorHotspots(corridors) {
  const rand = mulberry32(SEED + 59);
  const hotspots = [];
  let index = 0;
  for (const corridor of corridors) {
    for (let n = 0; n < 20; n += 1) {
      index += 1;
      const t = (n + 0.5) / 20;
      const base = pointAlongCorridor(corridor.path, t);
      const angle = rand() * Math.PI * 2;
      const jitter = 0.0012 + rand() * 0.0022;
      const category = DEMO_CATEGORIES[(n + index) % DEMO_CATEGORIES.length];
      const severityMix = index % 7;
      hotspots.push({
        id: `SS-CHS-${pad(index, 4)}`,
        dataset_version: DATASET_VERSION,
        synthetic: true,
        publication_status: "synthetic_only",
        corridor_code: corridor.code,
        corridor_id: corridor.id,
        district_code: corridor.district_codes[Math.min(corridor.district_codes.length - 1, Math.floor(t * corridor.district_codes.length))],
        latitude: round6(base.lat + Math.sin(angle) * jitter),
        longitude: round6(base.lng + Math.cos(angle) * jitter * 1.1),
        corridor_km_marker: round6(t * 100),
        category,
        severity: severityMix === 0 ? "high" : severityMix < 4 ? "medium" : "low",
        time_window: TIME_WINDOWS[(n + 1) % 4],
        title: `Synthetic ${DEMO_CATEGORY_LABEL_FALLBACK[category]} corridor context`,
        description: `A generated scenario placed near the ${corridor.short_label} corridor for journey-planner demonstration. It is not a real incident and is not a rating of this road.`,
        source_label: "Synthetic generator",
        disclaimer: DISCLAIMERS.corridorHotspot,
      });
    }
  }
  return hotspots;
}

const DEMO_CATEGORY_LABEL_FALLBACK = {
  theft: "theft",
  harassment: "harassment",
  assault: "assault",
  robbery: "robbery",
  road_safety: "road-safety",
  property_damage: "property-damage",
};

// ---------------------------------------------------------------------------
// 6. Public-reference places (288 = 12 districts × 24)
// Only names and approximate coordinates are reference data. No safety data.
// ---------------------------------------------------------------------------
const POI_CATALOG = {
  LHR: [
    ["Lahore University of Management Sciences (LUMS)", "university", "LUMS;LU MS;Lahore University of Management Sciences"],
    ["National University of Computer and Emerging Sciences (FAST-NU), Lahore", "university", "FAST;FAST NU;FAST-NU;NUCES;National University of Computer and Emerging Sciences"],
    ["University of the Punjab", "university", "PU;Punjab University"],
    ["University of Engineering and Technology, Lahore", "university", "UET Lahore;UET"],
    ["Forman Christian College University", "university", "FCC;Forman Christian College"],
    ["National College of Arts, Lahore", "university", "NCA;National College of Arts"],
    ["King Edward Medical University", "university", "KEMU;King Edward Medical College"],
    ["Lahore Museum", "landmark", "Lahore Museum"],
    ["Badshahi Mosque", "landmark", "Badshahi Masjid"],
    ["Lahore Fort", "landmark", "Shahi Qila"],
    ["Minar-e-Pakistan", "landmark", "Minar e Pakistan"],
    ["Data Darbar", "landmark", "Data Ganj Bakhsh Shrine"],
    ["Shalimar Gardens", "park", "Shalimar Bagh"],
    ["Bagh-e-Jinnah", "park", "Jinnah Garden;Lawrence Garden"],
    ["Jallo Wildlife Park", "park", "Jallo Park"],
    ["Lahore Zoo", "park", "Lahore Zoological Gardens"],
    ["Anarkali Bazaar", "market", "Anarkali"],
    ["Liberty Market, Gulberg", "market", "Lib Gulberg"],
    ["Mall Road, Lahore", "market", "The Mall"],
    ["Lahore Railway Station", "transit", "Lahore Junction"],
    ["Allama Iqbal International Airport", "transit", "Lahore Airport;LHE"],
    ["Wagah Border", "civic", "Wagah;Wahga Border"],
    ["Gulberg District", "civic", "Gulberg"],
    ["Johar Town", "civic", "Johar Town"],
  ],
  FSD: [
    ["University of Agriculture, Faisalabad", "university", "UAF;Agriculture University Faisalabad"],
    ["National Textile University, Faisalabad", "university", "NTU;Textile University"],
    ["Government College University, Faisalabad", "university", "GC University Faisalabad;GCUF"],
    ["University of Faisalabad", "university", "UF;The University of Faisalabad"],
    ["Nur International University", "university", "NIU;Nur International"],
    ["Faisalabad Medical University", "university", "FMU;Faisalabad Medical College"],
    ["Faisalabad Clock Tower", "landmark", "Ghanta Ghar;Clock Tower"],
    ["Jinnah Garden, Faisalabad", "park", "Jinnah Garden"],
    ["Faisalabad Railway Station", "transit", "Faisalabad Junction"],
    ["Faisalabad International Airport", "transit", "FSD Airport"],
    ["Sana Trade Centre", "market", "Sana Trade Center"],
    ["Sitara Market", "market", "Sitara Bazaar"],
    ["Susan Road", "market", "Susan Road Market"],
    ["Madina Town", "civic", "Madina Town"],
    ["Gulberg City, Faisalabad", "civic", "Gulberg Faisalabad"],
    ["Daewoo Bus Terminal, Faisalabad", "transit", "Daewoo Faisalabad"],
    ["Allied Hospital, Faisalabad", "hospital", "Allied Hospital"],
    ["Jinnah Hospital, Faisalabad", "hospital", "Jinnah Hospital Faisalabad"],
    ["Toba Tek Singh Road", "civic", "Toba Tek Singh Road"],
    ["Jaranwala Road", "civic", "Jaranwala Road"],
    ["M-3 Faisalabad Interchange", "transit", "Faisalabad Interchange;M3 Interchange"],
    ["Faisalabad Chamber of Commerce", "civic", "FCCI;Chamber of Commerce"],
    ["Ghanta Ghar Market", "market", "Ghanta Ghar Bazaar"],
    ["Faisalabad Golf Club", "park", "Faisalabad Club"],
  ],
  RWP: [
    ["Quaid-i-Azam University, Islamabad", "university", "QAU;Quaid e Azam University"],
    ["National University of Sciences and Technology, Islamabad", "university", "NUST;NUST Islamabad"],
    ["COMSATS University Islamabad", "university", "COMSATS;CIIT"],
    ["University of Engineering and Technology, Taxila", "university", "UET Taxila"],
    ["Rawalpindi Medical University", "university", "RMU;Rawalpindi Medical College"],
    ["Fatima Jinnah Women University", "university", "FJWU"],
    ["Gordon College, Rawalpindi", "university", "Gordon College"],
    ["Lok Virsa Museum", "landmark", "Lok Virsa Heritage Museum"],
    ["Pakistan Monument", "landmark", "Monument Pakistan"],
    ["Faisal Mosque", "landmark", "Shah Faisal Mosque"],
    ["Rawal Lake", "park", "Rawal Lake View Park"],
    ["Daman-e-Koh", "park", "Daman e Koh"],
    ["Margalla Hills National Park", "park", "Margalla Hills"],
    ["Rawalpindi Railway Station", "transit", "Rawalpindi Junction"],
    ["Islamabad International Airport", "transit", "ISB Airport;Islamabad Airport"],
    ["Faizabad Interchange", "transit", "Faizabad"],
    ["Raja Bazaar, Rawalpindi", "market", "Raja Bazaar"],
    ["Saddar Bazaar, Rawalpindi", "market", "Saddar Rawalpindi"],
    ["Jinnah Park, Rawalpindi", "park", "Jinnah Park"],
    ["Rawalpindi Cantonment", "civic", "Rawalpindi Cantt;Cantt"],
    ["Taxila Museum", "landmark", "Taxila"],
    ["Bahria Town, Rawalpindi", "civic", "Bahria Town"],
    ["Holy Family Hospital, Rawalpindi", "hospital", "Holy Family Hospital"],
    ["Benazir Bhutto Hospital", "hospital", "BBH;Benazir Bhutto Hospital"],
  ],
  MUL: [
    ["Bahauddin Zakariya University", "university", "BZU;Zakariya University"],
    ["Nishtar Medical University", "university", "Nishtar Medical College;NMU"],
    ["University of Engineering and Technology, Multan", "university", "UET Multan"],
    ["Women University Multan", "university", "WUM;Women University"],
    ["National University of Modern Languages, Multan", "university", "NUML Multan"],
    ["Institute of Southern Punjab", "university", "ISP;Institute Southern Punjab"],
    ["Eid Gah Mosque, Multan", "landmark", "Eid Gah"],
    ["Multan Fort", "landmark", "Qila Kohna Qasim Bagh"],
    ["Shrine of Shah Rukn-e-Alam", "landmark", "Rukn e Alam Shrine"],
    ["Shrine of Bahauddin Zakariya", "landmark", "Bahauddin Zakariya Shrine"],
    ["Multan Museum", "landmark", "Multan Museum"],
    ["Haram Gate", "market", "Haram Gate Multan"],
    ["Saddar Bazaar, Multan", "market", "Saddar Multan"],
    ["Cantt Bazaar, Multan", "market", "Cantt Bazaar"],
    ["Multan Railway Station", "transit", "Multan Junction"],
    ["Multan International Airport", "transit", "MUX;Multan Airport"],
    ["Daewoo Bus Terminal, Multan", "transit", "Daewoo Multan"],
    ["Jinnah Garden, Multan", "park", "Jinnah Garden Multan"],
    ["Khanpur Dam Road", "civic", "Khanpur Road"],
    ["Bosan Road", "civic", "Bosan Road Multan"],
    ["Multan Cantonment", "civic", "Multan Cantt"],
    ["Shah Rukn-e-Alam Stadium", "park", "Rukn e Alam Stadium"],
    ["Nishtar Hospital, Multan", "hospital", "Nishtar Hospital"],
    ["Bahawalpur Road", "civic", "Bahawalpur Road Multan"],
  ],
  GRW: [
    ["University of Engineering and Technology, Gujranwala", "university", "UET Gujranwala"],
    ["Government College University, Gujranwala", "university", "GCU Gujranwala"],
    ["Gujranwala Medical College", "university", "GMC Gujranwala"],
    ["National University of Computer and Emerging Sciences, Gujranwala", "university", "FAST Gujranwala;NUCES Gujranwala"],
    ["Gujranwala Chamber of Commerce", "civic", "GCCI;Chamber Gujranwala"],
    ["Gujranwala Railway Station", "transit", "Gujranwala Junction"],
    ["Gujranwala Bus Terminal", "transit", "GRW Bus Terminal"],
    ["Gujranwala Stadium", "park", "Gujranwala Cricket Stadium"],
    ["Jinnah Library, Gujranwala", "landmark", "Jinnah Library"],
    ["Ghanta Ghar, Gujranwala", "landmark", "Gujranwala Clock Tower"],
    ["Gulberg Market, Gujranwala", "market", "Gulberg Gujranwala"],
    ["Saddar Bazaar, Gujranwala", "market", "Saddar Gujranwala"],
    ["Wazirabad Road", "civic", "Wazirabad Road Gujranwala"],
    ["Sialkot Road", "civic", "Sialkot Road Gujranwala"],
    ["Gujranwala Cantonment", "civic", "Gujranwala Cantt"],
    ["Shaheed Zia Park", "park", "Zia Park Gujranwala"],
    ["Jinnah Hospital, Gujranwala", "hospital", "Jinnah Hospital Gujranwala"],
    ["Gujranwala General Hospital", "hospital", "General Hospital Gujranwala"],
    ["M-1 Gujranwala Interchange", "transit", "Gujranwala Interchange"],
    ["Eminabad", "landmark", "Eminabad Gujranwala"],
    ["Kot Inayat Khan", "civic", "Kot Inayat"],
    ["Dhaunkal Road", "civic", "Dhaunkal"],
    ["Nowshera Virkan Road", "civic", "Nowshera Virkan"],
    ["Gujranwala Press Club", "civic", "Press Club Gujranwala"],
  ],
  SKT: [
    ["University of Engineering and Technology, Sialkot", "university", "UET Sialkot"],
    ["Government College University, Sialkot", "university", "GCU Sialkot"],
    ["Sialkot Medical College", "university", "SMC Sialkot"],
    ["National University of Computer and Emerging Sciences, Sialkot", "university", "FAST Sialkot;NUCES Sialkot"],
    ["Sialkot International Airport", "transit", "SKT Airport;Sialkot Airport"],
    ["Sialkot Railway Station", "transit", "Sialkot Junction"],
    ["Sialkot Bus Terminal", "transit", "Sialkot Terminal"],
    ["Ghanta Ghar, Sialkot", "landmark", "Sialkot Clock Tower"],
    ["Sialkot Fort", "landmark", "Sialkot Qila"],
    ["Iqbal Memorial Hall", "landmark", "Iqbal Hall Sialkot"],
    ["Jinnah Park, Sialkot", "park", "Jinnah Park Sialkot"],
    ["Gulberg Park, Sialkot", "park", "Gulberg Sialkot"],
    ["Saddar Bazaar, Sialkot", "market", "Saddar Sialkot"],
    ["Kashmir Bazaar", "market", "Kashmir Bazaar Sialkot"],
    ["Sialkot Chamber of Commerce", "civic", "SCCI;Sialkot Chamber"],
    ["Daska Road", "civic", "Daska Road Sialkot"],
    ["Wazirabad Road", "civic", "Wazirabad Road Sialkot"],
    ["Sialkot Cantonment", "civic", "Sialkot Cantt"],
    ["Zafar Iqbal Hospital", "hospital", "Zafar Iqbal Hospital Sialkot"],
    ["Sialkot DHQ Hospital", "hospital", "DHQ Hospital Sialkot"],
    ["M-11 Sialkot Interchange", "transit", "Sialkot Interchange"],
    ["Sambrial", "landmark", "Sambrial Sialkot"],
    ["Pasrur Road", "civic", "Pasrur Road"],
    ["Sialkot Export Processing Zone", "civic", "EPZ Sialkot"],
  ],
  BWP: [
    ["Quaid-e-Azam University, Bahawalpur", "university", "QAU Bahawalpur"],
    ["Bahawalpur Medical College", "university", "BMC Bahawalpur"],
    ["Government College University, Bahawalpur", "university", "GCU Bahawalpur"],
    ["Islamia University, Bahawalpur", "university", "IUB;Islamia University"],
    ["Bahawalpur College of Engineering", "university", "BCE Bahawalpur"],
    ["Bahawalpur Institute of Nursing", "university", "Nursing College Bahawalpur"],
    ["Noor Mahal", "landmark", "Noor Mahal Bahawalpur"],
    ["Sadiq Garh Palace", "landmark", "Sadiq Garh"],
    ["Dar-ul-Uloom Deoband Bahawalpur", "landmark", "Darul Uloom"],
    ["Bahawalpur Museum", "landmark", "Bahawalpur Museum"],
    ["Abbasi Mosque", "landmark", "Abbasi Masjid"],
    ["Bahawalpur Railway Station", "transit", "Bahawalpur Junction"],
    ["Bahawalpur Airport", "transit", "BWP Airport"],
    ["Bahawalpur Bus Terminal", "transit", "Bahawalpur Terminal"],
    ["Saddar Bazaar, Bahawalpur", "market", "Saddar Bahawalpur"],
    ["Anarkali Market, Bahawalpur", "market", "Anarkali Bahawalpur"],
    ["Farid Gate", "market", "Farid Gate Bahawalpur"],
    ["Jinnah Garden, Bahawalpur", "park", "Jinnah Garden BWP"],
    ["Bahawalpur Zoo", "park", "Bahawalpur Zoological Garden"],
    ["Bahawalpur Cantonment", "civic", "Bahawalpur Cantt"],
    ["Model Town, Bahawalpur", "civic", "Model Town BWP"],
    ["Baghdad-ul-Jadid", "civic", "Baghdad ul Jadid"],
    ["Bahawal Victoria Hospital", "hospital", "BVH;Bahawal Victoria Hospital"],
    ["Cholistan Road", "civic", "Cholistan Desert Road"],
  ],
  SGH: [
    ["University of Sargodha", "university", "UOS;University of Sargodha"],
    ["Government College University, Sargodha", "university", "GCU Sargodha"],
    ["Sargodha Medical College", "university", "SMC Sargodha"],
    ["National University of Modern Languages, Sargodha", "university", "NUML Sargodha"],
    ["Punjab College of Engineering and Technology, Sargodha", "university", "PCET Sargodha"],
    ["Sargodha Institute of Technology", "university", "SIT Sargodha"],
    ["Sargodha Cricket Stadium", "park", "Sargodha Stadium"],
    ["Jinnah Garden, Sargodha", "park", "Jinnah Garden SGH"],
    ["Company Bagh", "park", "Company Bagh Sargodha"],
    ["Sargodha Railway Station", "transit", "Sargodha Junction"],
    ["Sargodha Bus Terminal", "transit", "Sargodha Terminal"],
    ["Sargodha Airport", "transit", "SGH Airport"],
    ["Ghanta Ghar, Sargodha", "landmark", "Sargodha Clock Tower"],
    ["Sargodha Museum", "landmark", "Sargodha Museum"],
    ["Mall Road, Sargodha", "market", "Mall Sargodha"],
    ["Saddar Bazaar, Sargodha", "market", "Saddar SGH"],
    ["Kacheri Road", "civic", "Kacheri Road Sargodha"],
    ["Sargodha Cantonment", "civic", "Sargodha Cantt"],
    ["Bhalwal Road", "civic", "Bhalwal Road"],
    ["Shahpur Road", "civic", "Shahpur Road Sargodha"],
    ["Sargodha DHQ Hospital", "hospital", "DHQ Hospital Sargodha"],
    ["Sargodha Civil Hospital", "hospital", "Civil Hospital Sargodha"],
    ["Kirana Hills Road", "landmark", "Kirana Hills"],
    ["Silanwali Road", "civic", "Silanwali"],
  ],
  SHK: [
    ["University of Engineering and Technology, Sheikhupura", "university", "UET Sheikhupura"],
    ["Government College University, Sheikhupura", "university", "GCU Sheikhupura"],
    ["Sheikhupura Medical College", "university", "SMC Sheikhupura"],
    ["National College of Arts, Sheikhupura Campus", "university", "NCA Sheikhupura"],
    ["Punjab University College, Sheikhupura", "university", "PU College Sheikhupura"],
    ["Sheikhupura Vocational Institute", "university", "Vocational Institute Sheikhupura"],
    ["Sheikhupura Fort", "landmark", "Sheikhupura Qila"],
    ["Hiran Minar", "landmark", "Hiran Minar Sheikhupura"],
    ["Ghanta Ghar, Sheikhupura", "landmark", "Sheikhupura Clock Tower"],
    ["Sheikhupura Railway Station", "transit", "Sheikhupura Junction"],
    ["Sheikhupura Bus Terminal", "transit", "Sheikhupura Terminal"],
    ["M-2 Sheikhupura Interchange", "transit", "Sheikhupura Interchange"],
    ["Saddar Bazaar, Sheikhupura", "market", "Saddar Sheikhupura"],
    ["Gulberg Market, Sheikhupura", "market", "Gulberg Sheikhupura"],
    ["Ferozepur Road Market", "market", "Ferozepur Road"],
    ["Jinnah Park, Sheikhupura", "park", "Jinnah Park Sheikhupura"],
    ["Sheikhupura Stadium", "park", "Sheikhupura Cricket Stadium"],
    ["Safdarabad", "civic", "Safdarabad Sheikhupura"],
    ["Sheikhupura Cantonment", "civic", "Sheikhupura Cantt"],
    ["Nankana Sahib Road", "landmark", "Nankana Sahib"],
    ["Dhaunkal", "civic", "Dhaunkal Sheikhupura"],
    ["Kot Abdul Malik", "civic", "Kot Abdul Malik"],
    ["Sheikhupura DHQ Hospital", "hospital", "DHQ Sheikhupura"],
    ["M-3 Sheikhupura Junction", "transit", "M3 Junction Sheikhupura"],
  ],
  RYK: [
    ["University of Engineering and Technology, Rahim Yar Khan", "university", "UET RYK"],
    ["Government College University, Rahim Yar Khan", "university", "GCU RYK"],
    ["Rahim Yar Khan Medical College", "university", "RYK Medical College"],
    ["Shaheed Zulfiqar Ali Bhutto University, Rahim Yar Khan", "university", "SZABU RYK;Zulfiqar Ali Bhutto University"],
    ["Punjab College, Rahim Yar Khan", "university", "Punjab College RYK"],
    ["Rahim Yar Khan Institute of Technology", "university", "RYK Institute"],
    ["Sadiq Garh Palace", "landmark", "Sadiq Garh RYK"],
    ["Bhutto family mausoleum", "landmark", "Bhutto Mausoleum RYK"],
    ["Rahim Yar Khan Museum", "landmark", "RYK Museum"],
    ["Rahim Yar Khan Railway Station", "transit", "RYK Junction"],
    ["Shaheed Zulfiqar Ali Bhutto International Airport, Rahim Yar Khan", "transit", "RYK Airport"],
    ["Rahim Yar Khan Bus Terminal", "transit", "RYK Terminal"],
    ["Saddar Bazaar, Rahim Yar Khan", "market", "Saddar RYK"],
    ["Ghanta Ghar, Rahim Yar Khan", "market", "RYK Clock Tower"],
    ["Gulberg Market, Rahim Yar Khan", "market", "Gulberg RYK"],
    ["Jinnah Park, Rahim Yar Khan", "park", "Jinnah Park RYK"],
    ["RYK Cricket Stadium", "park", "Rahim Yar Khan Stadium"],
    ["Sadiqabad", "civic", "Sadiqabad RYK"],
    ["Khanpur, Rahim Yar Khan", "civic", "Khanpur RYK"],
    ["Rahim Yar Khan Cantonment", "civic", "RYK Cantt"],
    ["Cholistan Road, RYK", "civic", "Cholistan RYK"],
    ["Rahim Yar Khan DHQ Hospital", "hospital", "DHQ Hospital RYK"],
    ["Sheikh Zayed Hospital, Rahim Yar Khan", "hospital", "Sheikh Zayed RYK"],
    ["Indus Highway Junction", "transit", "N55 Junction RYK"],
  ],
  DKG: [
    ["University of Dera Ghazi Khan", "university", "UOG;University of Gazi Khan;UDGK"],
    ["Ghazi Khan Medical College", "university", "GKMC;Dera Ghazi Khan Medical College"],
    ["Government College University, Dera Ghazi Khan", "university", "GCU DGK"],
    ["National University of Modern Languages, Dera Ghazi Khan", "university", "NUML DGK"],
    ["Dera Ghazi Khan Institute of Technology", "university", "DGK Institute"],
    ["Punjab College of Pharmacy, Dera Ghazi Khan", "university", "Punjab Pharmacy DGK"],
    ["Fort Munro", "landmark", "Fort Munro DGK"],
    ["Dera Ghazi Khan Fort", "landmark", "DGK Fort"],
    ["Sulaiman Mountains View Point", "landmark", "Sulaiman Range"],
    ["Dera Ghazi Khan Railway Station", "transit", "DGK Junction"],
    ["Dera Ghazi Khan Airport", "transit", "DGK Airport"],
    ["Dera Ghazi Khan Bus Terminal", "transit", "DGK Terminal"],
    ["Saddar Bazaar, Dera Ghazi Khan", "market", "Saddar DGK"],
    ["Ghanta Ghar, Dera Ghazi Khan", "market", "DGK Clock Tower"],
    ["Jinnah Garden, Dera Ghazi Khan", "park", "Jinnah Park DGK"],
    ["DGK Stadium", "park", "Dera Ghazi Khan Stadium"],
    ["Kot Addu Road", "civic", "Kot Addu Road DGK"],
    ["Dera Ghazi Khan Cantonment", "civic", "DGK Cantt"],
    ["Indus River View", "landmark", "Indus River DGK"],
    ["Tribal Area Road", "civic", "Tribal Area DGK"],
    ["Dera Ghazi Khan DHQ Hospital", "hospital", "DHQ Hospital DGK"],
    ["Ghazi Khan Hospital", "hospital", "Ghazi Hospital DGK"],
    ["Mud Light House", "civic", "Mud House DGK"],
    ["N-55 Indus Highway", "transit", "N55 DGK"],
  ],
  GJT: [
    ["University of Gujrat", "university", "UOG;University of Gujrat;UOG Gujrat"],
    ["Government College University, Gujrat", "university", "GCU Gujrat"],
    ["Gujrat Medical College", "university", "GMC Gujrat"],
    ["National University of Modern Languages, Gujrat", "university", "NUML Gujrat"],
    ["Gujrat Institute of Management Sciences", "university", "GIMS Gujrat"],
    ["Punjab College of Engineering, Gujrat", "university", "Punjab Engineering Gujrat"],
    ["Gujrat Fort", "landmark", "Gujrat Qila"],
    ["Gujrat Museum", "landmark", "Gujrat Municipal Museum"],
    ["Shah Daula Shrine", "landmark", "Data Shah Daula"],
    ["Gujrat Railway Station", "transit", "Gujrat Junction"],
    ["Gujrat Bus Terminal", "transit", "Gujrat Terminal"],
    ["M-2 Gujrat Interchange", "transit", "Gujrat Interchange"],
    ["Saddar Bazaar, Gujrat", "market", "Saddar Gujrat"],
    ["Ghanta Ghar, Gujrat", "market", "Gujrat Clock Tower"],
    ["Gulberg Market, Gujrat", "market", "Gulberg Gujrat"],
    ["Jinnah Park, Gujrat", "park", "Jinnah Park GJT"],
    ["Gujrat Cricket Stadium", "park", "Gujrat Stadium"],
    ["Gujrat Cantonment", "civic", "Gujrat Cantt"],
    ["Jhelum Road", "civic", "Jhelum Road Gujrat"],
    ["Sialkot Road", "civic", "Sialkot Road Gujrat"],
    ["Daska Road", "civic", "Daska Road Gujrat"],
    ["Gujrat DHQ Hospital", "hospital", "DHQ Hospital Gujrat"],
    ["Bhimber Road", "civic", "Bhimber Road Gujrat"],
    ["Kharian", "landmark", "Kharian Gujrat"],
  ],
};

const POI_CATEGORY_LABELS = {
  university: "University / campus",
  landmark: "Landmark",
  transit: "Transit",
  market: "Market",
  park: "Park",
  civic: "Civic area",
  hospital: "Hospital",
};

const POI_GLYPHS = {
  university: "U",
  landmark: "L",
  transit: "T",
  market: "M",
  park: "P",
  civic: "C",
  hospital: "H",
};

function buildPointsOfInterest() {
  const pois = [];
  let index = 0;
  for (const city of CITIES) {
    const entries = POI_CATALOG[city.code] ?? [];
    for (let n = 0; n < 24; n += 1) {
      const entry = entries[n] ?? [`${city.label} reference place ${n + 1}`, "civic", city.label];
      index += 1;
      const [name, category, aliases] = entry;
      // A few well-known campuses get tighter approximate coordinates.
      const special =
        name.includes("Lahore University of Management Sciences") ? { lat: 31.7746, lng: 74.0035 }
        : name.includes("National University of Computer and Emerging Sciences (FAST-NU), Lahore") ? { lat: 31.782, lng: 74.0241 }
        : null;
      const angle = (n / 24) * Math.PI * 2 + CITIES.indexOf(city) * 0.28;
      const radius = 0.012 + (n % 6) * 0.004;
      const latitude = special?.lat ?? round6(city.lat + Math.sin(angle) * radius);
      const longitude = special?.lng ?? round6(city.lng + Math.cos(angle) * radius * 1.15);
      pois.push({
        id: `SS-POI-${city.code}-${pad(n + 1, 3)}`,
        dataset_version: DATASET_VERSION,
        synthetic: true,
        publication_status: "reference_only",
        data_basis: "public_reference_landmark",
        safety_content: "none",
        name,
        category,
        category_label: POI_CATEGORY_LABELS[category] ?? "Place",
        glyph: POI_GLYPHS[category] ?? "P",
        city_code: city.code,
        city_label: city.label,
        latitude,
        longitude,
        aliases: Array.from(new Set([name, ...aliases.split(";").map((alias) => alias.trim())].filter(Boolean))),
        source_label: "Public reference landmark (approximate location)",
        disclaimer: DISCLAIMERS.poi,
        note: "Only the name and approximate location are reference data. No safety, crime, incident, or rating information is attached.",
      });
    }
  }
  return pois;
}

// ---------------------------------------------------------------------------
// 7. Interconnected exhibition records (12 scenarios × 12 workflow records)
// ---------------------------------------------------------------------------
const EXHIBITION_GROUPS = [
  { key: "journey", code: "JRN", feature: "journey", record_type: "journey_plan" },
  { key: "ride_safety", code: "RIDE", feature: "ride_safety", record_type: "monitored_ride" },
  { key: "sos", code: "SOS", feature: "sos", record_type: "sos_preview" },
  { key: "facility", code: "FAC", feature: "facility", record_type: "synthetic_facility" },
  { key: "assistance", code: "ASST", feature: "assistance", record_type: "assistance_request" },
  { key: "patrol", code: "PAT", feature: "patrol", record_type: "patrol_assignment" },
  { key: "community", code: "COMM", feature: "community", record_type: "community_report" },
  { key: "moderation", code: "MOD", feature: "moderation", record_type: "moderation_review" },
  { key: "notification", code: "NOTIF", feature: "notification", record_type: "in_app_notification" },
  { key: "admin", code: "ADMIN", feature: "admin", record_type: "admin_audit_event" },
  { key: "corridor", code: "COR", feature: "corridor", record_type: "corridor_context" },
  { key: "place", code: "PLC", feature: "place", record_type: "reference_place" },
];

const EXHIBITION_PEOPLE = ["Ayesha", "Bilal", "Sana", "Hamza", "Zainab", "Usman", "Mariam", "Ali", "Fatima", "Danish", "Hina", "Kamran"];

function buildExhibition(corridors, pois) {
  const records = [];
  for (let s = 1; s <= 12; s += 1) {
    const scenarioNo = pad(s, 2);
    const scenarioId = `SCN-${scenarioNo}`;
    const city = CITIES[(s - 1) % CITIES.length];
    const person = EXHIBITION_PEOPLE[s - 1];
    const zone = `DEMO-AREA-${pad((s % 4) + 1, 2)}`;
    const origin = `DEMO-AREA-${pad(((s + 1) % 4) + 1, 2)}`;
    const destination = `DEMO-AREA-${pad(((s + 2) % 4) + 1, 2)}`;
    const day = pad(10 + s, 2);
    const stub = (group, gi) => ({
      id: `EXH-${scenarioNo}-${group.code}`,
      scenario_id: scenarioId,
      workflow_group: group.key,
      feature: group.feature,
      record_type: group.record_type,
      city_label: city.label,
      fictional_zone: zone,
      occurred_at: `2026-12-${day}T${pad(16 + Math.floor(gi / 3), 2)}:${pad((gi * 7 + s * 3) % 60, 2)}:00+05:00`,
      title: "",
      status: "",
      summary: "",
      related_ids: [],
      payload: {},
      synthetic: true,
      publication_status: "exhibition_only",
      disclaimer: DISCLAIMERS.exhibition,
      dataset_version: DATASET_VERSION,
    });
    const items = EXHIBITION_GROUPS.map((g, gi) => stub(g, gi));
    const byKey = Object.fromEntries(items.map((item) => [item.feature, item]));

    byKey.journey.title = `${person}'s journey across ${city.label}`;
    byKey.journey.status = s % 3 === 0 ? "completed" : s % 3 === 1 ? "in_progress" : "planned";
    byKey.journey.summary = `${person} plans a ${["driving", "walking", "cycling"][s % 3]} trip from ${origin} toward ${destination} in ${city.label}. Fictional scenario for interface demonstration.`;
    byKey.journey.payload = {
      person,
      origin_label: `${origin}, ${city.label}`,
      destination_label: `${destination}, ${city.label}`,
      mode: ["driving", "walking", "cycling"][s % 3],
      distance_km: round6(3.2 + ((s * 1.37) % 9)),
      duration_min: 12 + ((s * 7) % 38),
      route_source: "simulated",
    };

    byKey.ride_safety.title = `Safe Arrival monitoring for ${person}`;
    byKey.ride_safety.status = ["on_track", "deviation_flagged", "arrived_safely"][s % 3];
    byKey.ride_safety.summary = "Simulated ride-monitoring session sharing a demo position along the planned route. No device location is used.";
    byKey.ride_safety.payload = { person, expected_minutes: 18 + ((s * 5) % 22), progress_percent: 35 + ((s * 13) % 55), check_in: s % 3 === 1 ? "overdue" : "confirmed", deviation_km: s % 3 === 1 ? round6(0.8 + (s % 4) * 0.35) : 0 };

    byKey.sos.title = `SOS preview for ${person}`;
    byKey.sos.status = s % 4 === 0 ? "preview_ready" : "not_activated";
    byKey.sos.summary = "Preview of the consent-based sharing screen. Nothing is sent and no responder is dispatched in the demo.";
    byKey.sos.payload = { person, contacts_count: 1 + (s % 3), share_channel: ["whatsapp_link", "web_share", "copy_link"][s % 3], dispatch: false, note: "No alert is dispatched in this demo." };

    const facilityNames = ["City Care Demo Hospital", "Demo Police Post", "Sehat Demo Pharmacy", "Demo Rescue Station"];
    const facilityKey = facilityNames[s % 4];
    byKey.facility.title = `Nearby synthetic facility: ${facilityKey}`;
    byKey.facility.status = "synthetic_reference";
    byKey.facility.summary = `A generated facility example in ${city.label} used to illustrate nearby-help results.`;
    byKey.facility.payload = { name: facilityKey, category: ["hospital", "police", "pharmacy", "rescue"][s % 4], distance_km: round6(0.6 + (s % 5) * 0.8), city: city.label, note: "Synthetic facility — not a real address or phone number." };

    byKey.assistance.title = `Assistance request: ${["medical guidance", "route support", "safety escort", "rescue information"][s % 4]}`;
    byKey.assistance.status = s % 3 === 0 ? "resolved" : s % 3 === 1 ? "assigned" : "pending";
    byKey.assistance.summary = `Simulated consent-based help request raised by ${person} from ${zone}, ${city.label}.`;
    byKey.assistance.payload = { person, service_type: ["medical", "police", "rescue", "safety"][s % 4], zone, assigned_unit: s % 3 === 2 ? null : `Safar-${pad(((s - 1) % 8) + 1, 2)}`, eta_min: 6 + (s % 9) };

    byKey.patrol.title = `Patrol unit Safar-${pad(((s - 1) % 8) + 1, 2)} response (simulated)`;
    byKey.patrol.status = s % 3 === 0 ? "on_scene" : s % 3 === 1 ? "en_route" : "on_duty";
    byKey.patrol.summary = "A fictional patrol unit is shown moving along a generated route for the live-map demonstration.";
    byKey.patrol.payload = { unit_id: `SS-UNIT-${pad(((s - 1) % 8) + 1, 2)}`, call_sign: `Safar-${pad(((s - 1) % 8) + 1, 2)}`, city: city.label, last_ping_min_ago: 1 + (s % 5) };

    const reportCategory = DEMO_CATEGORIES[s % DEMO_CATEGORIES.length];
    byKey.community.title = `Community observation: ${reportCategory.replace(/_/g, " ")} (fictional)`;
    byKey.community.status = ["pending", "under_review", "approved", "rejected"][s % 4];
    byKey.community.summary = `A fictional community observation submitted from ${zone}, ${city.label} to demonstrate the simulated review queue.`;
    byKey.community.payload = { reporter: person, category: reportCategory, zone, description: DEMO_CATEGORY_TEXT[reportCategory], priority: s % 2 === 0 ? "standard" : "sensitive" };

    byKey.moderation.title = "Moderation review (simulated)";
    byKey.moderation.status = ["awaiting_review", "under_review", "approved", "rejected"][s % 4];
    byKey.moderation.summary = "A fictional reviewer works through a simulated verification checklist. No real report is reviewed.";
    byKey.moderation.payload = { reviewer: "Demo moderator", checklist: { first_hand_basis: "fictional", time_checked: true, location_checked: true, corroboration: s % 2 === 0 ? "single_source" : "not_applicable", privacy_reviewed: true }, note: "Synthetic review note for workflow demonstration." };

    byKey.notification.title = `Demo notification for ${person}`;
    byKey.notification.status = s % 2 === 0 ? "unread" : "read";
    byKey.notification.summary = `An in-app notification example connected to the fictional ${city.label} scenario.`;
    byKey.notification.payload = { channel: "in_app", message: `Your simulated request in ${city.label} has a demo status update.`, read: s % 2 !== 0 };

    byKey.admin.title = "Admin audit event (simulated)";
    byKey.admin.status = "recorded";
    byKey.admin.summary = "A fictional audit entry recording a demo dataset or role action.";
    byKey.admin.payload = { actor: "Demo admin", action: ["dataset_review", "role_review", "patrol_assignment"][s % 3], target: scenarioId, note: "Synthetic audit entry — no operational effect." };

    const corridor = corridors[(s - 1) % corridors.length];
    byKey.corridor.title = `Corridor context: ${corridor.short_label}`;
    byKey.corridor.status = "synthetic_context";
    byKey.corridor.summary = `A synthetic hotspot set is shown along the approximate ${corridor.road_label} alignment for journey planning demonstration.`;
    byKey.corridor.payload = { corridor_id: corridor.id, corridor_code: corridor.code, district_codes: corridor.district_codes, note: "Approximate alignment; synthetic hotspots only." };

    const place = pois[(s * 19 - 1) % pois.length];
    byKey.place.title = `Reference place: ${place.name}`;
    byKey.place.status = "reference_only";
    byKey.place.summary = `A public place name and approximate coordinate used to demonstrate local search. No safety information is attached.`;
    byKey.place.payload = { place_id: place.id, name: place.name, category: place.category, data_basis: place.data_basis, note: "Only name and approximate location are reference data." };

    items.forEach((item, gi) => {
      const related = [];
      if (gi > 0) related.push(items[gi - 1].id);
      if (gi < items.length - 1) related.push(items[gi + 1].id);
      if (["moderation", "notification", "admin"].includes(item.feature)) related.push(byKey.community.id);
      if (item.feature === "corridor") related.push(byKey.journey.id);
      if (item.feature === "place") related.push(byKey.corridor.id);
      item.related_ids = Array.from(new Set(related.filter((id) => id !== item.id)));
      records.push(item);
    });
  }
  return records;
}

// ---------------------------------------------------------------------------
// 8. Synthetic facilities (180 = 12 districts × 15)
// ---------------------------------------------------------------------------
const FACILITY_BLUEPRINT = [
  { key: "hospital", label: "Hospital", names: ["City Care Demo Hospital", "Shifa Demo Hospital", "Sehat Demo Hospital", "New Life Demo Hospital"], count: 4 },
  { key: "police", label: "Police", names: ["Demo Police Post", "Demo Police Station", "Demo Police Chowki", "Demo Safe City Post"], count: 4 },
  { key: "pharmacy", label: "Pharmacy", names: ["Sehat Demo Pharmacy", "Demo Medical Store", "Hilal Demo Pharmacy", "Care Demo Pharmacy"], count: 4 },
  { key: "rescue", label: "Rescue", names: ["Demo Rescue Station", "Demo Ambulance Point", "Demo First Aid Post"], count: 3 },
];

function buildFacilities() {
  const facilities = [];
  for (let ci = 0; ci < CITIES.length; ci += 1) {
    const city = CITIES[ci];
    let seq = 0;
    for (const group of FACILITY_BLUEPRINT) {
      for (let variant = 0; variant < group.count; variant += 1) {
        seq += 1;
        const angle = (seq / 15) * Math.PI * 2 + ci * 0.55;
        const radius = 0.012 + (seq % 3) * 0.007;
        facilities.push({
          id: `SS-FAC-${city.code}-${pad(seq, 2)}`,
          name: `${group.names[variant]} — ${city.label}`,
          category: group.key,
          category_label: group.label,
          city_code: city.code,
          city_label: city.label,
          fictional_zone: `DEMO-AREA-${pad(((seq - 1) % 4) + 1, 2)}`,
          latitude: round6(city.lat + Math.sin(angle) * radius),
          longitude: round6(city.lng + Math.cos(angle) * radius * 1.2),
          address: `DEMO-AREA-${pad(((seq - 1) % 4) + 1, 2)}, ${city.label} (fictional address)`,
          hours: "24/7 (illustrative)",
          phone: null,
          synthetic: true,
          publication_status: "synthetic_only",
          disclaimer: DISCLAIMERS.facility,
          dataset_version: DATASET_VERSION,
        });
      }
    }
  }
  return facilities;
}

// ---------------------------------------------------------------------------
// 9. Synthetic patrol units (72 = 6 cycles × 12 districts)
// The first eight IDs/cities stay stable for existing seed/team references.
// ---------------------------------------------------------------------------
const VEHICLE_TYPES = [
  { type: "van", label: "Patrol van", speed: 24 },
  { type: "car", label: "Four-wheeler", speed: 32 },
  { type: "bike", label: "Motorcycle", speed: 38 },
];

function buildPatrolUnits(corridors) {
  const units = [];
  let index = 0;
  for (let cycle = 0; cycle < 6; cycle += 1) {
    const vehicle = VEHICLE_TYPES[cycle % VEHICLE_TYPES.length];
    for (let ci = 0; ci < CITIES.length; ci += 1) {
      const city = CITIES[ci];
      index += 1;
      const highway = cycle === 5;
      const corridor = corridors[ci];
      const route = [];
      if (highway) {
        const points = ci % 2 === 0 ? corridor.path : [...corridor.path].reverse();
        for (const [lat, lng] of points) route.push({ lat, lng });
      } else {
        for (let step = 0; step < 7; step += 1) {
          const angle = (step / 6) * Math.PI * 2 + ci * 0.4 + cycle * 0.17;
          const radius = 0.014 + cycle * 0.002;
          route.push({
            lat: round6(city.lat + Math.sin(angle) * radius),
            lng: round6(city.lng + Math.cos(angle) * radius * 1.2),
          });
        }
      }
      units.push({
        id: `SS-UNIT-${pad(index, 2)}`,
        call_sign: `Safar-${pad(index, 2)}`,
        city_code: city.code,
        city_label: city.label,
        officer_name: `Demo Officer ${pad(index, 2)}`,
        vehicle: vehicle.label,
        vehicle_type: vehicle.type,
        shift: TIME_WINDOWS[index % 4],
        corridor_code: highway ? corridor.code : null,
        patrol_kind: highway ? "intercity" : "district",
        status: index % 3 === 0 ? "standby" : "on_duty",
        base_lat: route[0].lat,
        base_lng: route[0].lng,
        route,
        avg_speed_kmh: vehicle.speed + (index % 4) * 3,
        synthetic: true,
        publication_status: "synthetic_only",
        disclaimer: DISCLAIMERS.patrol,
        dataset_version: DATASET_VERSION,
      });
    }
  }
  return units;
}

// ---------------------------------------------------------------------------
// 10. Synthetic notifications (30)
// ---------------------------------------------------------------------------
function buildNotifications() {
  const templates = [
    { kind: "dataset", title: "Synthetic datasets loaded", message: "The SafeSafar demo workspace is ready. Every safety record is fictional and clearly labelled." },
    { kind: "report", title: "Demo report queue updated", message: "A fictional community observation is waiting in the simulated moderation queue." },
    { kind: "patrol", title: "Patrol units on the move (simulated)", message: "Synthetic patrol markers are following generated routes on the admin live map. Positions are not live." },
    { kind: "assistance", title: "Assistance request assigned (demo)", message: "A fictional request was assigned to a synthetic patrol unit for demonstration." },
    { kind: "safety", title: "Reminder: no real data here", message: "SafeSafar uses generated scenarios only. Never treat demo records as real safety information." },
    { kind: "report", title: "Moderation review completed (simulated)", message: "A demo observation was approved in the simulated queue and appears on the example map layer." },
    { kind: "dataset", title: "New reference place search available", message: "Public place names and approximate coordinates can now be searched. No safety data is attached." },
    { kind: "patrol", title: "Intercity corridor layer added", message: "Twelve approximate corridor alignments now show synthetic hotspots in the journey planner." },
  ];
  const notifications = [];
  for (let i = 0; i < 30; i += 1) {
    const template = templates[i % templates.length];
    notifications.push({
      id: `SS-NOTIF-${pad(i + 1, 2)}`,
      title: template.title,
      message: template.message,
      kind: template.kind,
      created_at: new Date(Date.UTC(2026, 11, 20, 12, 0) - i * 3 * 3_600_000).toISOString(),
      read: i % 3 !== 0,
      synthetic: true,
      disclaimer: DISCLAIMERS.notification,
      dataset_version: DATASET_VERSION,
    });
  }
  return notifications;
}

async function main() {
  const city = buildCityScenarios();
  const punjab = buildPunjabScenarios();
  const hazards = buildHazards();
  const corridors = buildCorridors();
  const corridorHotspots = buildCorridorHotspots(corridors);
  const pois = buildPointsOfInterest();
  const facilities = buildFacilities();
  const patrolUnits = buildPatrolUnits(corridors);
  const exhibition = buildExhibition(corridors, pois);
  const notifications = buildNotifications();

  const meta = {
    name: "SafeSafar Synthetic Universe 2.0",
    version: DATASET_VERSION,
    generated_at: GENERATED_AT,
    seed: SEED,
    synthetic: true,
    districts: CITIES.map((c) => ({ code: c.code, label: c.label, district: c.district, lat: c.lat, lng: c.lng })),
    disclaimers: DISCLAIMERS,
    record_counts: {
      city_scenarios: city.scenarios.length,
      city_map_points: city.points.length,
      punjab_scenarios: punjab.scenarios.length,
      punjab_map_points: punjab.points.length,
      hazards: hazards.length,
      corridors: corridors.length,
      corridor_hotspots: corridorHotspots.length,
      facilities: facilities.length,
      points_of_interest: pois.length,
      patrol_units: patrolUnits.length,
      exhibition: exhibition.length,
      notifications: notifications.length,
    },
    permitted_use: ["development", "quality_assurance", "presentation_with_visible_disclaimer"],
    prohibited_use: ["live_incident_feed", "real_world_crime_statistics", "safety_scoring", "crime_prediction_training_or_validation", "real_emergency_response"],
  };

  const files = {
    "meta.json": meta,
    "city-scenarios.json": city.scenarios,
    "city-map-points.json": city.points,
    "punjab-scenarios.json": punjab.scenarios,
    "punjab-map-points.json": punjab.points,
    "hazards.json": hazards,
    "corridors.json": corridors,
    "corridor-hotspots.json": corridorHotspots,
    "facilities.json": facilities,
    "points-of-interest.json": pois,
    "patrol-units.json": patrolUnits,
    "exhibition.json": exhibition,
    "notifications.json": notifications,
  };

  await mkdir(OUT_DIR, { recursive: true });
  for (const [name, data] of Object.entries(files)) {
    await writeFile(join(OUT_DIR, name), JSON.stringify(data, null, 2) + "\n", "utf8");
  }
  const total = Object.values(meta.record_counts).reduce((sum, n) => sum + n, 0);
  console.log(`Generated SafeSafar synthetic universe: ${total} fictional records across ${Object.keys(meta.record_counts).length} datasets.`);
  console.log(JSON.stringify(meta.record_counts));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
