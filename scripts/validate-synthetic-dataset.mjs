// Validates the committed SafeSafar synthetic universe before it is used.
// Run: npm run validate:synthetic
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const DIR = join(process.cwd(), "src", "data", "synthetic");
const failures = [];
const fail = (message) => failures.push(message);
const read = async (name) => JSON.parse(await readFile(join(DIR, name), "utf8"));

const meta = await read("meta.json");
const cityScenarios = await read("city-scenarios.json");
const cityPoints = await read("city-map-points.json");
const punjabScenarios = await read("punjab-scenarios.json");
const punjabPoints = await read("punjab-map-points.json");
const hazards = await read("hazards.json");
const corridors = await read("corridors.json");
const corridorHotspots = await read("corridor-hotspots.json");
const facilities = await read("facilities.json");
const pointsOfInterest = await read("points-of-interest.json");
const patrolUnits = await read("patrol-units.json");
const exhibition = await read("exhibition.json");
const notifications = await read("notifications.json");

const D = meta.disclaimers;
const counts = {
  city_scenarios: cityScenarios.length,
  city_map_points: cityPoints.length,
  punjab_scenarios: punjabScenarios.length,
  punjab_map_points: punjabPoints.length,
  hazards: hazards.length,
  corridors: corridors.length,
  corridor_hotspots: corridorHotspots.length,
  facilities: facilities.length,
  points_of_interest: pointsOfInterest.length,
  patrol_units: patrolUnits.length,
  exhibition: exhibition.length,
  notifications: notifications.length,
};

const EXPECTED_COUNTS = {
  city_scenarios: 96,
  city_map_points: 96,
  punjab_scenarios: 288,
  punjab_map_points: 288,
  hazards: 480,
  corridors: 12,
  corridor_hotspots: 240,
  facilities: 180,
  points_of_interest: 288,
  patrol_units: 72,
  exhibition: 144,
  notifications: 30,
};

if (Object.keys(counts).length !== 12) fail(`expected 12 datasets, found ${Object.keys(counts).length}`);
for (const [key, value] of Object.entries(EXPECTED_COUNTS)) {
  if (counts[key] !== value) fail(`${key}: expected ${value}, found ${counts[key]}`);
}
for (const [key, value] of Object.entries(meta.record_counts)) {
  if (counts[key] !== value) fail(`Count mismatch for ${key}: meta=${value}, actual=${counts[key]}`);
}
if (meta.version !== "2.0.0") fail(`meta version should be 2.0.0, found ${meta.version}`);

const cityCodes = new Set(meta.districts.map((d) => d.code));
const demoCategories = new Set(["theft", "harassment", "assault", "robbery", "road_safety", "property_damage"]);
const hazardCategories = new Set(["road_hazard", "street_lighting", "flooding", "blocked_route", "open_drain", "exposed_wiring", "construction", "accessibility", "environmental", "public_disturbance"]);
const timeWindows = new Set(["morning", "day", "evening", "night"]);
const severities = new Set(["low", "medium", "high"]);
const inBounds = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && lat >= 23 && lat <= 38 && lng >= 60 && lng <= 78;
const checkUnique = (rows, label) => {
  const ids = new Set();
  for (const row of rows) {
    if (ids.has(row.id)) fail(`Duplicate id ${row.id} in ${label}`);
    ids.add(row.id);
  }
  return ids;
};

function checkFlagged(rows, label, disclaimer, status, versions = ["2.0.0"]) {
  for (const row of rows) {
    if (row.synthetic !== true) fail(`${label} ${row.id}: synthetic flag missing`);
    if (row.disclaimer !== disclaimer) fail(`${label} ${row.id}: disclaimer mismatch`);
    if (row.publication_status !== status) fail(`${label} ${row.id}: publication_status must be ${status}`);
    if (!versions.includes(row.dataset_version)) fail(`${label} ${row.id}: dataset_version mismatch`);
  }
}
checkFlagged(cityScenarios, "city_scenarios", D.record, "test_only");
checkFlagged(punjabScenarios, "punjab_scenarios", D.record, "test_only");
checkFlagged(hazards, "hazards", D.hazard, "synthetic_only", ["safety-punjab-2.0.0"]);
checkFlagged(corridors, "corridors", D.corridor, "synthetic_analysis");
checkFlagged(corridorHotspots, "corridor_hotspots", D.corridorHotspot, "synthetic_only");
checkFlagged(exhibition, "exhibition", D.exhibition, "exhibition_only");
checkFlagged(facilities, "facilities", D.facility, "synthetic_only");
checkFlagged(pointsOfInterest, "points_of_interest", D.poi, "reference_only");
checkFlagged(patrolUnits, "patrol_units", D.patrol, "synthetic_only");

const cityIds = checkUnique(cityScenarios, "city_scenarios");
const punjabIds = checkUnique(punjabScenarios, "punjab_scenarios");
checkUnique(cityPoints, "city_map_points");
checkUnique(punjabPoints, "punjab_map_points");
checkUnique(hazards, "hazards");
checkUnique(corridors, "corridors");
checkUnique(corridorHotspots, "corridor_hotspots");
checkUnique(facilities, "facilities");
checkUnique(pointsOfInterest, "points_of_interest");
checkUnique(patrolUnits, "patrol_units");
checkUnique(notifications, "notifications");
checkUnique(exhibition, "exhibition");

for (const row of [...cityScenarios, ...punjabScenarios]) {
  if (!cityCodes.has(row.city_code)) fail(`${row.id}: unknown city code ${row.city_code}`);
  if (!demoCategories.has(row.category)) fail(`${row.id}: unknown category ${row.category}`);
  if (!/^DEMO-AREA-\d{2}$/.test(row.locality_label)) fail(`${row.id}: locality label must be fictional DEMO-AREA-XX`);
  if (row.source_reference !== null) fail(`${row.id}: source_reference must be null`);
  if (row.confidence !== null) fail(`${row.id}: confidence must be null`);
  if (row.verification_status !== "not_applicable_synthetic") fail(`${row.id}: verification status mismatch`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.incident_date)) fail(`${row.id}: invalid date`);
}

for (const point of cityPoints) {
  if (!cityIds.has(point.scenario_id)) fail(`city map point ${point.id}: missing scenario ${point.scenario_id}`);
  if (!inBounds(point.latitude, point.longitude)) fail(`city map point ${point.id}: coordinates out of bounds`);
  if (point.disclaimer !== D.mapPoint || point.synthetic !== true) fail(`city map point ${point.id}: safeguard mismatch`);
  if (!timeWindows.has(point.time_window)) fail(`city map point ${point.id}: bad time window`);
  if (!/^DEMO-AREA-\d{2}$/.test(point.demo_area)) fail(`city map point ${point.id}: fictional area required`);
}
for (const point of punjabPoints) {
  if (!punjabIds.has(point.scenario_id)) fail(`punjab map point ${point.id}: missing scenario ${point.scenario_id}`);
  if (!inBounds(point.latitude, point.longitude)) fail(`punjab map point ${point.id}: coordinates out of bounds`);
  if (point.disclaimer !== D.mapPoint || point.synthetic !== true) fail(`punjab map point ${point.id}: safeguard mismatch`);
  if (!timeWindows.has(point.time_window)) fail(`punjab map point ${point.id}: bad time window`);
  if (!/^DEMO-AREA-\d{2}$/.test(point.demo_area)) fail(`punjab map point ${point.id}: fictional area required`);
}

const hazardCities = new Set();
for (const row of hazards) {
  hazardCities.add(row.city_code);
  if (!cityCodes.has(row.city_code)) fail(`${row.id}: unknown city code`);
  if (!hazardCategories.has(row.category)) fail(`${row.id}: unknown hazard category`);
  if (!severities.has(row.severity)) fail(`${row.id}: bad severity`);
  if (!inBounds(row.latitude, row.longitude)) fail(`${row.id}: coordinates out of bounds`);
  if (!timeWindows.has(row.time_window)) fail(`${row.id}: bad time window`);
  if (!/^SYNTHETIC ZONE \d{2}$/.test(row.fictional_zone)) fail(`${row.id}: zone must be fictional SYNTHETIC ZONE XX`);
  if (row.record_origin !== "synthetic_generator") fail(`${row.id}: record origin mismatch`);
  if (row.verification_status !== "not_applicable_synthetic") fail(`${row.id}: verification status mismatch`);
}
if (hazardCities.size !== 12) fail(`hazards should cover 12 districts, found ${hazardCities.size}`);

const corridorCodes = new Set(corridors.map((corridor) => corridor.code));
for (const corridor of corridors) {
  if (!corridor.label || !corridor.road_label) fail(`${corridor.id}: corridor labels missing`);
  if (!Array.isArray(corridor.district_codes) || corridor.district_codes.length < 2) fail(`${corridor.id}: corridor needs at least two districts`);
  for (const code of corridor.district_codes) if (!cityCodes.has(code)) fail(`${corridor.id}: unknown district code ${code}`);
  if (!Array.isArray(corridor.path) || corridor.path.length < 3) fail(`${corridor.id}: corridor needs at least three waypoints`);
  for (const [lat, lng] of corridor.path ?? []) if (!inBounds(lat, lng)) fail(`${corridor.id}: waypoint out of bounds`);
}
if (new Set(corridors.map((c) => c.code)).size !== 12) fail("corridor codes must be unique");
for (const hotspot of corridorHotspots) {
  if (!corridorCodes.has(hotspot.corridor_code)) fail(`${hotspot.id}: unknown corridor code ${hotspot.corridor_code}`);
  if (!cityCodes.has(hotspot.district_code)) fail(`${hotspot.id}: unknown district code`);
  if (!demoCategories.has(hotspot.category)) fail(`${hotspot.id}: unknown category`);
  if (!severities.has(hotspot.severity)) fail(`${hotspot.id}: bad severity`);
  if (!timeWindows.has(hotspot.time_window)) fail(`${hotspot.id}: bad time window`);
  if (!inBounds(hotspot.latitude, hotspot.longitude)) fail(`${hotspot.id}: coordinates out of bounds`);
}
const hotspotCorridors = new Set(corridorHotspots.map((h) => h.corridor_code));
if (hotspotCorridors.size !== 12) fail(`hotspots should cover all 12 corridors, found ${hotspotCorridors.size}`);

const poiCategories = new Set(["university", "landmark", "transit", "market", "park", "civic", "hospital"]);
const poiCities = new Set();
for (const place of pointsOfInterest) {
  poiCities.add(place.city_code);
  if (!cityCodes.has(place.city_code)) fail(`${place.id}: unknown city code`);
  if (!poiCategories.has(place.category)) fail(`${place.id}: bad POI category`);
  if (!inBounds(place.latitude, place.longitude)) fail(`${place.id}: coordinates out of bounds`);
  if (place.data_basis !== "public_reference_landmark") fail(`${place.id}: data_basis must be public_reference_landmark`);
  if (place.safety_content !== "none") fail(`${place.id}: reference place must not carry safety content`);
  if (!Array.isArray(place.aliases) || place.aliases.length === 0) fail(`${place.id}: aliases required for search`);
}
if (poiCities.size !== 12) fail(`reference places should cover 12 districts, found ${poiCities.size}`);
for (const needle of ["LUMS", "FAST", "University of the Punjab"]) {
  if (!pointsOfInterest.some((place) => place.aliases.some((alias) => alias.includes(needle)))) {
    fail(`reference places must include a searchable alias for ${needle}`);
  }
}

const exhIds = new Set(exhibition.map((r) => r.id));
const scenarios = new Map();
for (const row of exhibition) {
  if (!/^EXH-\d{2}-[A-Z]+$/.test(row.id)) fail(`${row.id}: id format must be EXH-NN-GROUP`);
  if (!/^SCN-\d{2}$/.test(row.scenario_id)) fail(`${row.id}: scenario id format must be SCN-NN`);
  if (!row.occurred_at || Number.isNaN(Date.parse(row.occurred_at))) fail(`${row.id}: invalid occurred_at`);
  if (!/^DEMO-AREA-\d{2}$/.test(row.fictional_zone)) fail(`${row.id}: fictional zone required`);
  if (!Array.isArray(row.related_ids)) fail(`${row.id}: related_ids must be an array`);
  for (const rel of row.related_ids ?? []) {
    if (rel === row.id) fail(`${row.id}: self-reference in related_ids`);
    if (!exhIds.has(rel)) fail(`${row.id}: related id ${rel} is missing`);
  }
  if (!scenarios.has(row.scenario_id)) scenarios.set(row.scenario_id, []);
  scenarios.get(row.scenario_id).push(row);
}
if (scenarios.size !== 12) fail(`exhibition should contain 12 scenarios, found ${scenarios.size}`);
const expectedGroups = ["journey", "ride_safety", "sos", "facility", "assistance", "patrol", "community", "moderation", "notification", "admin", "corridor", "place"];
for (const [scenarioId, rows] of scenarios) {
  const groups = new Set(rows.map((r) => r.workflow_group));
  if (rows.length !== 12) fail(`${scenarioId}: expected 12 records, found ${rows.length}`);
  for (const group of expectedGroups) if (!groups.has(group)) fail(`${scenarioId}: missing workflow group ${group}`);
}

for (const row of facilities) {
  if (!cityCodes.has(row.city_code)) fail(`${row.id}: unknown city code`);
  if (!["hospital", "police", "pharmacy", "rescue"].includes(row.category)) fail(`${row.id}: bad facility category`);
  if (!inBounds(row.latitude, row.longitude)) fail(`${row.id}: coordinates out of bounds`);
  if (row.phone !== null) fail(`${row.id}: synthetic facilities must not carry phone numbers`);
  if (!row.address.includes("fictional")) fail(`${row.id}: address must be marked fictional`);
}

if (patrolUnits.length !== 72) fail(`expected 72 patrol units, found ${patrolUnits.length}`);
const firstEight = [
  ["SS-UNIT-01", "LHR"], ["SS-UNIT-02", "FSD"], ["SS-UNIT-03", "RWP"], ["SS-UNIT-04", "MUL"],
  ["SS-UNIT-05", "GRW"], ["SS-UNIT-06", "SKT"], ["SS-UNIT-07", "BWP"], ["SS-UNIT-08", "SGH"],
];
for (const [id, code] of firstEight) {
  const unit = patrolUnits.find((item) => item.id === id);
  if (!unit || unit.city_code !== code) fail(`${id}: stable seed reference must remain in ${code}`);
}
const patrolCities = new Set();
const vehicleTypes = new Set(["bike", "car", "van"]);
for (const unit of patrolUnits) {
  patrolCities.add(unit.city_code);
  if (!cityCodes.has(unit.city_code)) fail(`${unit.id}: unknown city code`);
  if (!vehicleTypes.has(unit.vehicle_type)) fail(`${unit.id}: bad vehicle type ${unit.vehicle_type}`);
  if (!timeWindows.has(unit.shift)) fail(`${unit.id}: bad shift ${unit.shift}`);
  if (!["district", "intercity"].includes(unit.patrol_kind)) fail(`${unit.id}: bad patrol kind`);
  if (unit.patrol_kind === "intercity" && !corridorCodes.has(unit.corridor_code)) fail(`${unit.id}: intercity unit needs a real corridor code`);
  if (!Array.isArray(unit.route) || unit.route.length < 3) fail(`${unit.id}: route needs at least 3 waypoints`);
  for (const point of unit.route ?? []) if (!inBounds(point.lat, point.lng)) fail(`${unit.id}: route point out of bounds`);
}
if (patrolCities.size !== 12) fail(`patrol units should cover 12 districts, found ${patrolCities.size}`);
if (!patrolUnits.some((u) => u.vehicle_type === "bike") || !patrolUnits.some((u) => u.vehicle_type === "car")) {
  fail("patrol units must include bike and four-wheeler types");
}
if (new Set(patrolUnits.filter((u) => u.patrol_kind === "intercity").map((u) => u.corridor_code)).size !== 12) {
  fail("intercity patrol units should cover all 12 corridors");
}

for (const row of notifications) {
  if (row.disclaimer !== D.notification || row.synthetic !== true) fail(`${row.id}: safeguard mismatch`);
}

if (failures.length > 0) {
  console.error(`Synthetic validation FAILED with ${failures.length} issue(s):`);
  for (const message of failures) console.error(` - ${message}`);
  process.exit(1);
}
const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
console.log(`Synthetic validation passed: ${total} fictional records across ${Object.keys(counts).length} datasets (seed ${meta.seed}, version ${meta.version}).`);
