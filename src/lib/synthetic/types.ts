export type DemoCategory =
  | "theft"
  | "harassment"
  | "assault"
  | "robbery"
  | "road_safety"
  | "property_damage";

export type HazardCategory =
  | "road_hazard"
  | "street_lighting"
  | "flooding"
  | "blocked_route"
  | "open_drain"
  | "exposed_wiring"
  | "construction"
  | "accessibility"
  | "environmental"
  | "public_disturbance";

export type TimeWindow = "morning" | "day" | "evening" | "night";
export type Severity = "low" | "medium" | "high";

export type District = {
  code: string;
  label: string;
  district: string;
  lat: number;
  lng: number;
};

export type CityScenario = {
  id: string;
  synthetic: true;
  evidence_tier: "synthetic_test";
  publication_status: "test_only";
  incident_date: string;
  date_precision: string;
  city_code: string;
  city_label: string;
  district_label: string;
  locality_label: string;
  category: DemoCategory;
  scenario: string;
  source_reference: null;
  verification_status: "not_applicable_synthetic";
  confidence: null;
  disclaimer: string;
  dataset_version: string;
};

export type MapPoint = {
  id: string;
  scenario_id: string;
  latitude: number;
  longitude: number;
  demo_area: string;
  time_window: TimeWindow;
  synthetic: true;
  disclaimer: string;
  dataset_version: string;
};

export type HazardRecord = {
  id: string;
  dataset_version: string;
  synthetic: true;
  record_origin: "synthetic_generator";
  publication_status: "synthetic_only";
  verification_status: "not_applicable_synthetic";
  category: HazardCategory;
  title: string;
  description: string;
  severity: Severity;
  city_code: string;
  city_label: string;
  fictional_zone: string;
  latitude: number;
  longitude: number;
  sample_date: string;
  time_window: TimeWindow;
  source_label: string;
  disclaimer: string;
};

export type ExhibitionGroup =
  | "journey"
  | "ride_safety"
  | "sos"
  | "facility"
  | "assistance"
  | "patrol"
  | "community"
  | "moderation"
  | "notification"
  | "admin"
  | "corridor"
  | "place";

export type ExhibitionRecord = {
  id: string;
  scenario_id: string;
  workflow_group: ExhibitionGroup;
  feature: ExhibitionGroup;
  record_type: string;
  title: string;
  status: string;
  city_label: string;
  fictional_zone: string;
  occurred_at: string;
  summary: string;
  related_ids: string[];
  payload: Record<string, unknown>;
  synthetic: true;
  publication_status: "exhibition_only";
  disclaimer: string;
  dataset_version: string;
};

export type FacilityCategory = "hospital" | "police" | "pharmacy" | "rescue";

export type FacilityRecord = {
  id: string;
  name: string;
  category: FacilityCategory;
  category_label: string;
  city_code: string;
  city_label: string;
  fictional_zone: string;
  latitude: number;
  longitude: number;
  address: string;
  hours: string;
  phone: null;
  synthetic: true;
  publication_status: "synthetic_only";
  disclaimer: string;
  dataset_version: string;
};

export type PatrolVehicleType = "bike" | "car" | "van";
export type Shift = "morning" | "day" | "evening" | "night";

export type PatrolUnit = {
  id: string;
  call_sign: string;
  city_code: string;
  city_label: string;
  officer_name: string;
  vehicle: string;
  vehicle_type: PatrolVehicleType;
  shift: Shift;
  corridor_code: string | null;
  patrol_kind: "district" | "intercity";
  status: "on_duty" | "standby";
  base_lat: number;
  base_lng: number;
  route: { lat: number; lng: number }[];
  avg_speed_kmh: number;
  synthetic: true;
  publication_status: "synthetic_only";
  disclaimer: string;
  dataset_version: string;
};

export type CorridorRecord = {
  id: string;
  code: string;
  dataset_version: string;
  synthetic: true;
  data_basis: "approximate_public_reference_alignment";
  publication_status: "synthetic_analysis";
  label: string;
  short_label: string;
  road_label: string;
  district_codes: string[];
  waypoints: { name: string; lat: number; lng: number }[];
  path: [number, number][];
  disclaimer: string;
  note: string;
};

export type CorridorHotspot = {
  id: string;
  dataset_version: string;
  synthetic: true;
  publication_status: "synthetic_only";
  corridor_code: string;
  corridor_id: string;
  district_code: string;
  latitude: number;
  longitude: number;
  corridor_km_marker: number;
  category: DemoCategory;
  severity: Severity;
  time_window: TimeWindow;
  title: string;
  description: string;
  source_label: string;
  disclaimer: string;
};

export type PoiCategory = "university" | "landmark" | "transit" | "market" | "park" | "civic" | "hospital";

export type PointOfInterest = {
  id: string;
  dataset_version: string;
  synthetic: true;
  publication_status: "reference_only";
  data_basis: "public_reference_landmark";
  safety_content: "none";
  name: string;
  category: PoiCategory;
  category_label: string;
  glyph: string;
  city_code: string;
  city_label: string;
  latitude: number;
  longitude: number;
  aliases: string[];
  source_label: string;
  disclaimer: string;
  note: string;
};

export type SyntheticNotification = {
  id: string;
  title: string;
  message: string;
  kind: "dataset" | "report" | "patrol" | "assistance" | "safety";
  created_at: string;
  read: boolean;
  synthetic: true;
  disclaimer: string;
  dataset_version: string;
};

export type DatasetMeta = {
  name: string;
  version: string;
  generated_at: string;
  seed: number;
  synthetic: true;
  districts: District[];
  disclaimers: Record<string, string>;
  record_counts: {
    city_scenarios: number;
    city_map_points: number;
    punjab_scenarios: number;
    punjab_map_points: number;
    hazards: number;
    corridors: number;
    corridor_hotspots: number;
    facilities: number;
    points_of_interest: number;
    patrol_units: number;
    exhibition: number;
    notifications: number;
  };
  permitted_use: string[];
  prohibited_use: string[];
};

export type SyntheticUniverse = {
  meta: DatasetMeta;
  districts: District[];
  cityScenarios: CityScenario[];
  cityMapPoints: MapPoint[];
  punjabScenarios: CityScenario[];
  punjabMapPoints: MapPoint[];
  hazards: HazardRecord[];
  corridors: CorridorRecord[];
  corridorHotspots: CorridorHotspot[];
  exhibition: ExhibitionRecord[];
  facilities: FacilityRecord[];
  pointsOfInterest: PointOfInterest[];
  patrolUnits: PatrolUnit[];
  notifications: SyntheticNotification[];
};
