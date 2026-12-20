// SafeSafar synthetic universe generator.
// Deterministic: the same seed always produces the same fictional datasets.
// Every record is synthetic product-development content. It is never real
// incident, facility, patrol, officer or location data.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const OUT_DIR = join(process.cwd(), "src", "data", "synthetic");
const DATASET_VERSION = "1.0.0";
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
// 1. Lahore city-context scenarios (48) + separate map points (48)
// ---------------------------------------------------------------------------
function buildCityScenarios() {
  const rand = mulberry32(SEED + 11);
  const lahore = CITIES[0];
  const scenarios = [];
  const points = [];
  let index = 0;
  for (let c = 0; c < DEMO_CATEGORIES.length; c += 1) {
    for (let n = 1; n <= 8; n += 1) {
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
        latitude: round6(lahore.lat + (rand() - 0.5) * 0.07),
        longitude: round6(lahore.lng + (rand() - 0.5) * 0.09),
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
// 2. Punjab-wide scenarios (144) + separate map points (144)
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
      for (let n = 1; n <= 2; n += 1) {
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
          latitude: round6(city.lat + (rand() - 0.5) * 0.06),
          longitude: round6(city.lng + (rand() - 0.5) * 0.08),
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
// 3. Hazard scenarios (240 = 12 districts × 10 categories × 2 samples)
// ---------------------------------------------------------------------------
function buildHazards() {
  const hazards = [];
  for (let ci = 0; ci < CITIES.length; ci += 1) {
    const city = CITIES[ci];
    for (let ki = 0; ki < HAZARD_CATEGORIES.length; ki += 1) {
      const cat = HAZARD_CATEGORIES[ki];
      for (let sample = 1; sample <= 2; sample += 1) {
        const seq = ki * 2 + sample;
        const mix = ci + ki + sample;
        hazards.push({
          id: `SS-HZ-${city.code}-${pad(seq, 4)}`,
          dataset_version: "safety-punjab-1.0.0",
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
          latitude: round6(city.lat + Math.sin((ci + 1) * 1.71 + (ki + 1) * 2.13 + sample * 3.17) * 0.022),
          longitude: round6(city.lng + Math.cos((ci + 1) * 2.19 + (ki + 1) * 1.37 + sample * 2.73) * 0.026),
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
// 4. Interconnected exhibition records (10 scenarios × 10 workflow records)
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
];

const EXHIBITION_PEOPLE = ["Ayesha", "Bilal", "Sana", "Hamza", "Zainab", "Usman", "Mariam", "Ali", "Fatima", "Danish"];
const EXHIBITION_CITY_CODES = ["LHR", "FSD", "RWP", "MUL", "GRW", "SKT", "BWP", "SGH", "LHR", "MUL"];

function buildExhibition() {
  const rand = mulberry32(SEED + 37);
  const records = [];
  for (let s = 1; s <= 10; s += 1) {
    const scenarioNo = pad(s, 2);
    const scenarioId = `SCN-${scenarioNo}`;
    const city = CITIES.find((c) => c.code === EXHIBITION_CITY_CODES[s - 1]) ?? CITIES[0];
    const person = EXHIBITION_PEOPLE[s - 1];
    const zone = `DEMO-AREA-${pad((s % 4) + 1, 2)}`;
    const origin = `DEMO-AREA-${pad(((s + 1) % 4) + 1, 2)}`;
    const destination = `DEMO-AREA-${pad(((s + 2) % 4) + 1, 2)}`;
    const day = pad(10 + s, 2);
    const stub = (group, gi) => ({
      id: `EXH-${scenarioNo}-${group.code}`,
      scenario_id: scenarioId,
      workflow_group: group.record_type === "synthetic_facility" ? "facility" : EXHIBITION_GROUPS[gi].key,
      feature: group.feature,
      record_type: group.record_type,
      city_label: city.label,
      fictional_zone: zone,
      occurred_at: `2026-12-${day}T${pad(16 + Math.floor(gi / 3), 2)}:${pad((gi * 10 + s * 3) % 60, 2)}:00+05:00`,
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
      distance_km: round6(3.2 + (s * 1.37) % 9),
      duration_min: 12 + ((s * 7) % 38),
      route_source: "simulated",
    };

    byKey.ride_safety.title = `Safe Arrival monitoring for ${person}`;
    byKey.ride_safety.status = ["on_track", "deviation_flagged", "arrived_safely"][s % 3];
    byKey.ride_safety.summary = `Simulated ride-monitoring session sharing a demo position along the planned route. No device location is used.`;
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
    byKey.assistance.payload = { person, service_type: ["medical", "police", "rescue", "safety"][s % 4], zone, assigned_unit: s % 3 === 2 ? null : `Safar-${pad((s % 8) + 1, 2)}`, eta_min: 6 + (s % 9) };

    byKey.patrol.title = `Patrol unit Safar-${pad((s % 8) + 1, 2)} response (simulated)`;
    byKey.patrol.status = s % 3 === 0 ? "on_scene" : s % 3 === 1 ? "en_route" : "on_duty";
    byKey.patrol.summary = "A fictional patrol unit is shown moving along a generated route for the live-map demonstration.";
    byKey.patrol.payload = { unit_id: `SS-UNIT-${pad((s % 8) + 1, 2)}`, call_sign: `Safar-${pad((s % 8) + 1, 2)}`, city: city.label, last_ping_min_ago: 1 + (s % 5) };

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

    items.forEach((item, gi) => {
      const related = [];
      if (gi > 0) related.push(items[gi - 1].id);
      if (gi < items.length - 1) related.push(items[gi + 1].id);
      if (["moderation", "notification", "admin"].includes(item.feature)) related.push(byKey.community.id);
      item.related_ids = Array.from(new Set(related.filter((id) => id !== item.id)));
      records.push(item);
    });
    void rand;
  }
  return records;
}

// ---------------------------------------------------------------------------
// 5. Synthetic facilities (12 districts × 8 = 96)
// ---------------------------------------------------------------------------
const FACILITY_BLUEPRINT = [
  { key: "hospital", label: "Hospital", names: ["City Care Demo Hospital", "Shifa Demo Hospital"] },
  { key: "police", label: "Police", names: ["Demo Police Post", "Demo Police Station"] },
  { key: "pharmacy", label: "Pharmacy", names: ["Sehat Demo Pharmacy", "Demo Medical Store"] },
  { key: "rescue", label: "Rescue", names: ["Demo Rescue Station", "Demo Ambulance Point"] },
];

function buildFacilities() {
  const facilities = [];
  for (let ci = 0; ci < CITIES.length; ci += 1) {
    const city = CITIES[ci];
    let seq = 0;
    for (const group of FACILITY_BLUEPRINT) {
      for (let variant = 0; variant < 2; variant += 1) {
        seq += 1;
        const angle = (seq / 8) * Math.PI * 2 + ci * 0.55;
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
// 6. Synthetic patrol units (8) with animated demo routes
// ---------------------------------------------------------------------------
function buildPatrolUnits() {
  const units = [];
  for (let i = 0; i < 8; i += 1) {
    const city = CITIES[i];
    const route = [];
    for (let step = 0; step < 7; step += 1) {
      const angle = (step / 6) * Math.PI * 2 + i * 0.4;
      route.push({
        lat: round6(city.lat + Math.sin(angle) * 0.017),
        lng: round6(city.lng + Math.cos(angle) * 0.022),
      });
    }
    units.push({
      id: `SS-UNIT-${pad(i + 1, 2)}`,
      call_sign: `Safar-${pad(i + 1, 2)}`,
      city_code: city.code,
      city_label: city.label,
      officer_name: `Demo Officer ${pad(i + 1, 2)}`,
      vehicle: "Demo Patrol Van",
      status: i % 3 === 0 ? "standby" : "on_duty",
      base_lat: route[0].lat,
      base_lng: route[0].lng,
      route,
      avg_speed_kmh: 24 + (i % 4) * 4,
      synthetic: true,
      publication_status: "synthetic_only",
      disclaimer: DISCLAIMERS.patrol,
      dataset_version: DATASET_VERSION,
    });
  }
  return units;
}

// ---------------------------------------------------------------------------
// 7. Synthetic notifications (20)
// ---------------------------------------------------------------------------
function buildNotifications() {
  const templates = [
    { kind: "dataset", title: "Synthetic datasets loaded", message: "The SafeSafar demo workspace is ready. Every record is fictional and clearly labelled." },
    { kind: "report", title: "Demo report queue updated", message: "A fictional community observation is waiting in the simulated moderation queue." },
    { kind: "patrol", title: "Patrol units on the move (simulated)", message: "Synthetic patrol markers are following generated routes on the admin live map." },
    { kind: "assistance", title: "Assistance request assigned (demo)", message: "A fictional request was assigned to a synthetic patrol unit for demonstration." },
    { kind: "safety", title: "Reminder: no real data here", message: "SafeSafar uses generated scenarios only. Never treat demo records as real safety information." },
    { kind: "report", title: "Moderation review completed (simulated)", message: "A demo observation was approved in the simulated queue and appears on the example map layer." },
  ];
  const notifications = [];
  for (let i = 0; i < 20; i += 1) {
    const template = templates[i % templates.length];
    notifications.push({
      id: `SS-NOTIF-${pad(i + 1, 2)}`,
      title: template.title,
      message: template.message,
      kind: template.kind,
      created_at: new Date(Date.UTC(2026, 11, 20, 12, 0) - i * 5 * 3_600_000).toISOString(),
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
  const exhibition = buildExhibition();
  const facilities = buildFacilities();
  const patrolUnits = buildPatrolUnits();
  const notifications = buildNotifications();

  const meta = {
    name: "SafeSafar Synthetic Universe",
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
      exhibition: exhibition.length,
      facilities: facilities.length,
      patrol_units: patrolUnits.length,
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
    "exhibition.json": exhibition,
    "facilities.json": facilities,
    "patrol-units.json": patrolUnits,
    "notifications.json": notifications,
  };

  await mkdir(OUT_DIR, { recursive: true });
  for (const [name, data] of Object.entries(files)) {
    await writeFile(join(OUT_DIR, name), JSON.stringify(data, null, 2) + "\n", "utf8");
  }
  const total = Object.values(meta.record_counts).reduce((sum, n) => sum + n, 0);
  console.log(`Generated SafeSafar synthetic universe: ${total} fictional records across ${Object.keys(files).length - 1} datasets.`);
  console.log(JSON.stringify(meta.record_counts));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
