import metaJson from "@/data/synthetic/meta.json";
import cityScenariosJson from "@/data/synthetic/city-scenarios.json";
import cityMapPointsJson from "@/data/synthetic/city-map-points.json";
import punjabScenariosJson from "@/data/synthetic/punjab-scenarios.json";
import punjabMapPointsJson from "@/data/synthetic/punjab-map-points.json";
import hazardsJson from "@/data/synthetic/hazards.json";
import corridorsJson from "@/data/synthetic/corridors.json";
import corridorHotspotsJson from "@/data/synthetic/corridor-hotspots.json";
import exhibitionJson from "@/data/synthetic/exhibition.json";
import facilitiesJson from "@/data/synthetic/facilities.json";
import pointsOfInterestJson from "@/data/synthetic/points-of-interest.json";
import patrolUnitsJson from "@/data/synthetic/patrol-units.json";
import notificationsJson from "@/data/synthetic/notifications.json";
import type {
  CityScenario,
  CorridorHotspot,
  CorridorRecord,
  DatasetMeta,
  ExhibitionRecord,
  FacilityRecord,
  HazardRecord,
  MapPoint,
  PatrolUnit,
  PointOfInterest,
  SyntheticNotification,
  SyntheticUniverse,
} from "./types";

export type IntegrityResult = {
  universe: SyntheticUniverse | null;
  errors: string[];
};

const inPakistan = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= 23 && lat <= 38 && lng >= 60 && lng <= 78;

function buildUniverse(): IntegrityResult {
  const errors: string[] = [];
  const meta = metaJson as unknown as DatasetMeta;
  const cityScenarios = cityScenariosJson as unknown as CityScenario[];
  const cityMapPoints = cityMapPointsJson as unknown as MapPoint[];
  const punjabScenarios = punjabScenariosJson as unknown as CityScenario[];
  const punjabMapPoints = punjabMapPointsJson as unknown as MapPoint[];
  const hazards = hazardsJson as unknown as HazardRecord[];
  const corridors = corridorsJson as unknown as CorridorRecord[];
  const corridorHotspots = corridorHotspotsJson as unknown as CorridorHotspot[];
  const exhibition = exhibitionJson as unknown as ExhibitionRecord[];
  const facilities = facilitiesJson as unknown as FacilityRecord[];
  const pointsOfInterest = pointsOfInterestJson as unknown as PointOfInterest[];
  const patrolUnits = patrolUnitsJson as unknown as PatrolUnit[];
  const notifications = notificationsJson as unknown as SyntheticNotification[];

  const d = meta.disclaimers ?? {};
  const counts: DatasetMeta["record_counts"] = {
    city_scenarios: cityScenarios.length,
    city_map_points: cityMapPoints.length,
    punjab_scenarios: punjabScenarios.length,
    punjab_map_points: punjabMapPoints.length,
    hazards: hazards.length,
    corridors: corridors.length,
    corridor_hotspots: corridorHotspots.length,
    exhibition: exhibition.length,
    facilities: facilities.length,
    points_of_interest: pointsOfInterest.length,
    patrol_units: patrolUnits.length,
    notifications: notifications.length,
  };

  if (meta.synthetic !== true) errors.push("Dataset meta is missing the synthetic flag.");
  for (const [key, expected] of Object.entries(meta.record_counts ?? {})) {
    const actual = counts[key as keyof typeof counts];
    if (actual !== expected) errors.push(`Count mismatch for ${key}: expected ${expected}, found ${actual}.`);
  }

  const checkRows = (rows: Array<{ id: string; synthetic?: boolean; disclaimer?: string; publication_status?: string }>, label: string, expectedDisclaimer: string | undefined, expectedStatus: string) => {
    for (const row of rows) {
      if (row.synthetic !== true) errors.push(`${label} ${row.id}: synthetic flag missing.`);
      if (expectedDisclaimer && row.disclaimer !== expectedDisclaimer) errors.push(`${label} ${row.id}: disclaimer mismatch.`);
      if (row.publication_status !== expectedStatus) errors.push(`${label} ${row.id}: publication_status mismatch.`);
      if (errors.length > 12) return;
    }
  };

  checkRows(cityScenarios, "city scenario", d.record, "test_only");
  checkRows(punjabScenarios, "punjab scenario", d.record, "test_only");
  checkRows(hazards, "hazard", d.hazard, "synthetic_only");
  checkRows(corridors, "corridor", d.corridor, "synthetic_analysis");
  checkRows(corridorHotspots, "corridor hotspot", d.corridorHotspot, "synthetic_only");
  checkRows(exhibition, "exhibition", d.exhibition, "exhibition_only");
  checkRows(facilities, "facility", d.facility, "synthetic_only");
  checkRows(pointsOfInterest, "reference place", d.poi, "reference_only");
  checkRows(patrolUnits, "patrol unit", d.patrol, "synthetic_only");

  const cityIds = new Set(cityScenarios.map((s) => s.id));
  const punjabIds = new Set(punjabScenarios.map((s) => s.id));
  for (const point of cityMapPoints) {
    if (!cityIds.has(point.scenario_id)) errors.push(`City map point ${point.id} references a missing scenario.`);
    if (!inPakistan(point.latitude, point.longitude)) errors.push(`City map point ${point.id} is outside Pakistan bounds.`);
  }
  for (const point of punjabMapPoints) {
    if (!punjabIds.has(point.scenario_id)) errors.push(`Punjab map point ${point.id} references a missing scenario.`);
    if (!inPakistan(point.latitude, point.longitude)) errors.push(`Punjab map point ${point.id} is outside Pakistan bounds.`);
  }
  for (const hazard of hazards) {
    if (!inPakistan(hazard.latitude, hazard.longitude)) errors.push(`Hazard ${hazard.id} is outside Pakistan bounds.`);
  }
  for (const facility of facilities) {
    if (!inPakistan(facility.latitude, facility.longitude)) errors.push(`Facility ${facility.id} is outside Pakistan bounds.`);
  }
  const corridorCodes = new Set(corridors.map((corridor) => corridor.code));
  for (const corridor of corridors) {
    if (!Array.isArray(corridor.path) || corridor.path.length < 3) errors.push(`Corridor ${corridor.id} needs at least three waypoints.`);
    for (const [lat, lng] of corridor.path ?? []) {
      if (!inPakistan(lat, lng)) errors.push(`Corridor ${corridor.id} has a point outside Pakistan bounds.`);
    }
  }
  for (const hotspot of corridorHotspots) {
    if (!corridorCodes.has(hotspot.corridor_code)) errors.push(`Corridor hotspot ${hotspot.id} references a missing corridor.`);
    if (!inPakistan(hotspot.latitude, hotspot.longitude)) errors.push(`Corridor hotspot ${hotspot.id} is outside Pakistan bounds.`);
  }
  for (const place of pointsOfInterest) {
    if (!inPakistan(place.latitude, place.longitude)) errors.push(`Reference place ${place.id} is outside Pakistan bounds.`);
    if (place.data_basis !== "public_reference_landmark" || place.safety_content !== "none") {
      errors.push(`Reference place ${place.id} must carry no safety content.`);
    }
  }
  const exhibitionIds = new Set(exhibition.map((record) => record.id));
  for (const record of exhibition) {
    for (const rel of record.related_ids) {
      if (rel !== record.id && !exhibitionIds.has(rel)) errors.push(`Exhibition record ${record.id} links to missing record ${rel}.`);
    }
  }

  if (errors.length > 0) return { universe: null, errors };

  return {
    universe: {
      meta,
      districts: meta.districts,
      cityScenarios,
      cityMapPoints,
      punjabScenarios,
      punjabMapPoints,
      hazards,
      corridors,
      corridorHotspots,
      exhibition,
      facilities,
      pointsOfInterest,
      patrolUnits,
      notifications,
    },
    errors: [],
  };
}

let cached: IntegrityResult | null = null;

/** Runs the dataset integrity checks once per process/browser tab and caches the result. */
export function getUniverse(): IntegrityResult {
  if (!cached) cached = buildUniverse();
  return cached;
}
