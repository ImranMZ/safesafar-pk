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
const exhibition = await read("exhibition.json");
const facilities = await read("facilities.json");
const patrolUnits = await read("patrol-units.json");
const notifications = await read("notifications.json");

const D = meta.disclaimers;
const counts = {
  city_scenarios: cityScenarios.length,
  city_map_points: cityPoints.length,
  punjab_scenarios: punjabScenarios.length,
  punjab_map_points: punjabPoints.length,
  hazards: hazards.length,
  exhibition: exhibition.length,
  facilities: facilities.length,
  patrol_units: patrolUnits.length,
  notifications: notifications.length,
};

for (const [key, value] of Object.entries(meta.record_counts)) {
  if (counts[key] !== value) fail(`Count mismatch for ${key}: meta=${value}, actual=${counts[key]}`);
}

const cityCodes = new Set(meta.districts.map((d) => d.code));
const demoCategories = new Set(["theft", "harassment", "assault", "robbery", "road_safety", "property_damage"]);
const hazardCategories = new Set(["road_hazard", "street_lighting", "flooding", "blocked_route", "open_drain", "exposed_wiring", "construction", "accessibility", "environmental", "public_disturbance"]);
const timeWindows = new Set(["morning", "day", "evening", "night"]);
const inBounds = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && lat >= 23 && lat <= 38 && lng >= 60 && lng <= 78;
const checkUnique = (rows, label) => {
  const ids = new Set();
  for (const row of rows) {
    if (ids.has(row.id)) fail(`Duplicate id ${row.id} in ${label}`);
    ids.add(row.id);
  }
  return ids;
};

// Shared record safety checks.
function checkFlagged(rows, label, disclaimer, status, versions = ["1.0.0"]) {
  for (const row of rows) {
    if (row.synthetic !== true) fail(`${label} ${row.id}: synthetic flag missing`);
    if (row.disclaimer !== disclaimer) fail(`${label} ${row.id}: disclaimer mismatch`);
    if (row.publication_status !== status) fail(`${label} ${row.id}: publication_status must be ${status}`);
    if (!versions.includes(row.dataset_version)) fail(`${label} ${row.id}: dataset_version mismatch`);
  }
}
checkFlagged(cityScenarios, "city_scenarios", D.record, "test_only");
checkFlagged(punjabScenarios, "punjab_scenarios", D.record, "test_only");
checkFlagged(hazards, "hazards", D.hazard, "synthetic_only", ["safety-punjab-1.0.0"]);
checkFlagged(exhibition, "exhibition", D.exhibition, "exhibition_only");
checkFlagged(facilities, "facilities", D.facility, "synthetic_only");
checkFlagged(patrolUnits, "patrol_units", D.patrol, "synthetic_only");

const cityIds = checkUnique(cityScenarios, "city_scenarios");
const punjabIds = checkUnique(punjabScenarios, "punjab_scenarios");
checkUnique(cityPoints, "city_map_points");
checkUnique(punjabPoints, "punjab_map_points");
checkUnique(hazards, "hazards");
checkUnique(facilities, "facilities");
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
  if (!["low", "medium", "high"].includes(row.severity)) fail(`${row.id}: bad severity`);
  if (!inBounds(row.latitude, row.longitude)) fail(`${row.id}: coordinates out of bounds`);
  if (!timeWindows.has(row.time_window)) fail(`${row.id}: bad time window`);
  if (!/^SYNTHETIC ZONE \d{2}$/.test(row.fictional_zone)) fail(`${row.id}: zone must be fictional SYNTHETIC ZONE XX`);
  if (row.record_origin !== "synthetic_generator") fail(`${row.id}: record origin mismatch`);
  if (row.verification_status !== "not_applicable_synthetic") fail(`${row.id}: verification status mismatch`);
}
if (hazardCities.size !== 12) fail(`hazards should cover 12 districts, found ${hazardCities.size}`);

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
if (scenarios.size !== 10) fail(`exhibition should contain 10 scenarios, found ${scenarios.size}`);
const expectedGroups = ["journey", "ride_safety", "sos", "facility", "assistance", "patrol", "community", "moderation", "notification", "admin"];
for (const [scenarioId, rows] of scenarios) {
  const groups = new Set(rows.map((r) => r.workflow_group));
  if (rows.length !== 10) fail(`${scenarioId}: expected 10 records, found ${rows.length}`);
  for (const group of expectedGroups) if (!groups.has(group)) fail(`${scenarioId}: missing workflow group ${group}`);
}

for (const row of facilities) {
  if (!cityCodes.has(row.city_code)) fail(`${row.id}: unknown city code`);
  if (!["hospital", "police", "pharmacy", "rescue"].includes(row.category)) fail(`${row.id}: bad facility category`);
  if (!inBounds(row.latitude, row.longitude)) fail(`${row.id}: coordinates out of bounds`);
  if (row.phone !== null) fail(`${row.id}: synthetic facilities must not carry phone numbers`);
  if (!row.address.includes("fictional")) fail(`${row.id}: address must be marked fictional`);
}

if (patrolUnits.length !== 8) fail(`expected 8 patrol units, found ${patrolUnits.length}`);
for (const unit of patrolUnits) {
  if (!cityCodes.has(unit.city_code)) fail(`${unit.id}: unknown city code`);
  if (!Array.isArray(unit.route) || unit.route.length < 4) fail(`${unit.id}: route needs at least 4 waypoints`);
  for (const point of unit.route ?? []) if (!inBounds(point.lat, point.lng)) fail(`${unit.id}: route point out of bounds`);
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
