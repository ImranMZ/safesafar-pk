// Optional: mirror the committed synthetic universe into Supabase.
//
// SafeSafar does not need Supabase at runtime. The app reads bundled JSON from
// src/data/synthetic and simulates every user action in the browser. This
// script exists only so the same synthetic datasets can be inspected in a
// read-only Supabase project (see supabase/migrations/20261221000000_synthetic_readonly.sql).
//
// Usage:
//   1. Apply the migration in supabase/migrations/ to your project.
//   2. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your shell
//      or in .env.local (server-side only — never expose the service role key).
//   3. npm run seed:synthetic
//
// With no credentials configured the script exits cleanly without contacting
// any network service.

import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "src", "data", "synthetic");
const CHUNK_SIZE = 200;
const EXPECTED_SOURCE_COUNT = 2214;

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    let value = rawValue.trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined || process.env[key] === "") process.env[key] = value;
  }
}

async function readDataset(name) {
  return JSON.parse(await readFile(join(DATA_DIR, name), "utf8"));
}

function assertSynthetic(name, records) {
  const bad = records.findIndex((record) => record?.synthetic !== true);
  if (bad !== -1) {
    throw new Error(`${name}: record at index ${bad} is missing synthetic: true — refusing to seed.`);
  }
}

function assertCount(name, records, metaCount) {
  if (records.length !== metaCount) {
    throw new Error(`${name}: expected ${metaCount} records from meta.json, found ${records.length}. Re-run generate:synthetic first.`);
  }
}

function chunks(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

async function upsertAll(supabase, table, rows) {
  let written = 0;
  for (const part of chunks(rows, CHUNK_SIZE)) {
    const { error } = await supabase.from(table).upsert(part, { onConflict: "id" });
    if (error) throw new Error(`${table}: ${error.message}`);
    written += part.length;
  }
  return written;
}

async function main() {
  loadEnvFile(join(ROOT, ".env.local"));
  loadEnvFile(join(ROOT, ".env"));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  if (!url || !serviceKey) {
    console.log("SafeSafar Supabase seeding is optional and no credentials were found.");
    console.log("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to mirror the synthetic datasets.");
    console.log("Nothing was uploaded. The app already runs fully without Supabase.");
    return;
  }

  const meta = await readDataset("meta.json");
  const datasets = {
    cityScenarios: await readDataset("city-scenarios.json"),
    cityMapPoints: await readDataset("city-map-points.json"),
    punjabScenarios: await readDataset("punjab-scenarios.json"),
    punjabMapPoints: await readDataset("punjab-map-points.json"),
    hazards: await readDataset("hazards.json"),
    corridors: await readDataset("corridors.json"),
    corridorHotspots: await readDataset("corridor-hotspots.json"),
    exhibition: await readDataset("exhibition.json"),
    facilities: await readDataset("facilities.json"),
    pointsOfInterest: await readDataset("points-of-interest.json"),
    patrolUnits: await readDataset("patrol-units.json"),
    notifications: await readDataset("notifications.json"),
  };

  // Guardrails: never mirror anything that is not explicitly marked synthetic.
  assertCount("city-scenarios", datasets.cityScenarios, meta.record_counts.city_scenarios);
  assertCount("city-map-points", datasets.cityMapPoints, meta.record_counts.city_map_points);
  assertCount("punjab-scenarios", datasets.punjabScenarios, meta.record_counts.punjab_scenarios);
  assertCount("punjab-map-points", datasets.punjabMapPoints, meta.record_counts.punjab_map_points);
  assertCount("hazards", datasets.hazards, meta.record_counts.hazards);
  assertCount("corridors", datasets.corridors, meta.record_counts.corridors);
  assertCount("corridor-hotspots", datasets.corridorHotspots, meta.record_counts.corridor_hotspots);
  assertCount("exhibition", datasets.exhibition, meta.record_counts.exhibition);
  assertCount("facilities", datasets.facilities, meta.record_counts.facilities);
  assertCount("points-of-interest", datasets.pointsOfInterest, meta.record_counts.points_of_interest);
  assertCount("patrol-units", datasets.patrolUnits, meta.record_counts.patrol_units);
  assertCount("notifications", datasets.notifications, meta.record_counts.notifications);

  for (const [name, records] of Object.entries(datasets)) assertSynthetic(name, records);

  const total = Object.values(datasets).reduce((sum, records) => sum + records.length, 0);
  if (total !== EXPECTED_SOURCE_COUNT) {
    throw new Error(`Expected ${EXPECTED_SOURCE_COUNT} synthetic records in total, found ${total}. Re-run generate:synthetic first.`);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log(`Seeding ${total} synthetic records into ${new URL(url).host} …`);

  const written = {};

  written.ss_meta = 1;
  {
    const { error } = await supabase
      .from("ss_meta")
      .upsert([{ id: "universe", payload: meta, synthetic: true }], { onConflict: "id" });
    if (error) throw new Error(`ss_meta: ${error.message}`);
  }

  written.ss_city_scenarios = await upsertAll(
    supabase,
    "ss_city_scenarios",
    datasets.cityScenarios.map((record) => ({
      id: record.id,
      city_code: record.city_code,
      category: record.category,
      locality_label: record.locality_label ?? null,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_city_map_points = await upsertAll(
    supabase,
    "ss_city_map_points",
    datasets.cityMapPoints.map((record) => ({
      id: record.id,
      scenario_id: record.scenario_id,
      time_window: record.time_window ?? null,
      latitude: record.latitude,
      longitude: record.longitude,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_punjab_scenarios = await upsertAll(
    supabase,
    "ss_punjab_scenarios",
    datasets.punjabScenarios.map((record) => ({
      id: record.id,
      city_code: record.city_code,
      city_label: record.city_label ?? null,
      category: record.category,
      locality_label: record.locality_label ?? null,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_punjab_map_points = await upsertAll(
    supabase,
    "ss_punjab_map_points",
    datasets.punjabMapPoints.map((record) => ({
      id: record.id,
      scenario_id: record.scenario_id,
      time_window: record.time_window ?? null,
      latitude: record.latitude,
      longitude: record.longitude,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_hazards = await upsertAll(
    supabase,
    "ss_hazards",
    datasets.hazards.map((record) => ({
      id: record.id,
      city_code: record.city_code,
      city_label: record.city_label ?? null,
      category: record.category,
      severity: record.severity,
      time_window: record.time_window ?? null,
      latitude: record.latitude,
      longitude: record.longitude,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_corridors = await upsertAll(
    supabase,
    "ss_corridors",
    datasets.corridors.map((record) => ({
      id: record.id,
      code: record.code,
      label: record.label,
      road_label: record.road_label ?? null,
      district_codes: Array.isArray(record.district_codes) ? record.district_codes : [],
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_corridor_hotspots = await upsertAll(
    supabase,
    "ss_corridor_hotspots",
    datasets.corridorHotspots.map((record) => ({
      id: record.id,
      corridor_code: record.corridor_code,
      district_code: record.district_code ?? null,
      category: record.category,
      severity: record.severity,
      latitude: record.latitude,
      longitude: record.longitude,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_exhibition = await upsertAll(
    supabase,
    "ss_exhibition",
    datasets.exhibition.map((record) => ({
      id: record.id,
      scenario_id: record.scenario_id,
      workflow_group: record.workflow_group,
      record_type: record.record_type ?? null,
      status: record.status ?? null,
      city_label: record.city_label ?? null,
      related_ids: Array.isArray(record.related_ids) ? record.related_ids : [],
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_facilities = await upsertAll(
    supabase,
    "ss_facilities",
    datasets.facilities.map((record) => ({
      id: record.id,
      city_code: record.city_code,
      category: record.category,
      latitude: record.latitude,
      longitude: record.longitude,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_points_of_interest = await upsertAll(
    supabase,
    "ss_points_of_interest",
    datasets.pointsOfInterest.map((record) => ({
      id: record.id,
      name: record.name,
      category: record.category,
      city_code: record.city_code,
      latitude: record.latitude,
      longitude: record.longitude,
      data_basis: record.data_basis,
      safety_content: record.safety_content,
      aliases: Array.isArray(record.aliases) ? record.aliases : [],
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_patrol_units = await upsertAll(
    supabase,
    "ss_patrol_units",
    datasets.patrolUnits.map((record) => ({
      id: record.id,
      call_sign: record.call_sign,
      city_code: record.city_code,
      status: record.status ?? null,
      officer_name: record.officer_name ?? null,
      vehicle: record.vehicle ?? null,
      vehicle_type: record.vehicle_type ?? null,
      shift: record.shift ?? null,
      corridor_code: record.corridor_code ?? null,
      patrol_kind: record.patrol_kind ?? null,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  written.ss_notifications = await upsertAll(
    supabase,
    "ss_notifications",
    datasets.notifications.map((record) => ({
      id: record.id,
      kind: record.kind,
      created_at: record.created_at,
      payload: record,
      synthetic: true,
      dataset_version: record.dataset_version,
    })),
  );

  console.log("Synthetic mirror complete:");
  for (const [table, count] of Object.entries(written)) {
    console.log(`  ${table.padEnd(22)} ${String(count).padStart(4)} rows`);
  }
  console.log(`Total: ${Object.values(written).reduce((sum, n) => sum + n, 0)} rows. Tables are read-only for anon/authenticated via RLS.`);
}

main().catch((error) => {
  console.error("Seeding failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
