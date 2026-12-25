import type {
  AssistanceCategory,
  AssistanceStatus,
  DemoProfile,
  NotificationKind,
  ReportCategory,
  ReportStatus,
  RideMode,
  Role,
} from "./demo/types";
import type {
  DatasetMeta,
  DemoCategory,
  ExhibitionGroup,
  FacilityCategory,
  HazardCategory,
  PatrolVehicleType,
  PoiCategory,
  Severity,
  Shift,
  TimeWindow,
} from "./synthetic/types";

export const DEMO_CATEGORY_LABELS: Record<DemoCategory, string> = {
  theft: "Theft",
  harassment: "Harassment",
  assault: "Assault",
  robbery: "Robbery",
  road_safety: "Road safety",
  property_damage: "Property damage",
};

export const DEMO_TO_REPORT_CATEGORY: Record<DemoCategory, ReportCategory> = {
  theft: "theft",
  harassment: "harassment",
  assault: "assault",
  robbery: "theft",
  road_safety: "road_hazard",
  property_damage: "infrastructure",
};

export const HAZARD_CATEGORIES: { key: HazardCategory; label: string; glyph: string }[] = [
  { key: "road_hazard", label: "Road hazard", glyph: "R" },
  { key: "street_lighting", label: "Street lighting", glyph: "L" },
  { key: "flooding", label: "Flooding", glyph: "F" },
  { key: "blocked_route", label: "Blocked route", glyph: "B" },
  { key: "open_drain", label: "Open drain", glyph: "D" },
  { key: "exposed_wiring", label: "Exposed wiring", glyph: "W" },
  { key: "construction", label: "Construction", glyph: "C" },
  { key: "accessibility", label: "Accessibility", glyph: "A" },
  { key: "environmental", label: "Environmental", glyph: "E" },
  { key: "public_disturbance", label: "Public disturbance", glyph: "P" },
];

export const HAZARD_CATEGORY_LABELS = Object.fromEntries(
  HAZARD_CATEGORIES.map((category) => [category.key, category.label]),
) as Record<HazardCategory, string>;

export const HAZARD_CATEGORY_GLYPH = Object.fromEntries(
  HAZARD_CATEGORIES.map((category) => [category.key, category.glyph]),
) as Record<HazardCategory, string>;

export const TIME_WINDOW_LABELS: Record<TimeWindow, string> = {
  morning: "Morning",
  day: "Day",
  evening: "Evening",
  night: "Night",
};

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const SEVERITY_TONE: Record<Severity, "leaf" | "marigold" | "rose"> = {
  low: "leaf",
  medium: "marigold",
  high: "rose",
};

export const REPORT_CATEGORIES: { key: ReportCategory; label: string; hint: string }[] = [
  { key: "harassment", label: "Harassment", hint: "Fictional scenario of street or workplace harassment." },
  { key: "theft", label: "Theft", hint: "Fictional scenario of a stolen item or vehicle." },
  { key: "assault", label: "Assault", hint: "Fictional scenario of a physical altercation." },
  { key: "suspicious_activity", label: "Suspicious activity", hint: "Fictional scenario of unusual behaviour." },
  { key: "road_hazard", label: "Road hazard", hint: "Fictional scenario of a road or travel hazard." },
  { key: "infrastructure", label: "Infrastructure", hint: "Fictional scenario of a street or footpath issue." },
  { key: "other", label: "Other", hint: "Any other fictional observation scenario." },
];

export const REPORT_CATEGORY_LABELS = Object.fromEntries(
  REPORT_CATEGORIES.map((category) => [category.key, category.label]),
) as Record<ReportCategory, string>;

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  pending: "Pending review",
  under_review: "Under review",
  needs_information: "Needs information",
  approved: "Approved (demo)",
  rejected: "Not approved",
};

export const REPORT_STATUS_TONE: Record<ReportStatus, "marigold" | "sky" | "sand" | "leaf" | "rose"> = {
  pending: "marigold",
  under_review: "sky",
  needs_information: "sand",
  approved: "leaf",
  rejected: "rose",
};

export const ASSISTANCE_CATEGORIES: { key: AssistanceCategory; label: string; hint: string }[] = [
  { key: "medical", label: "Medical guidance", hint: "Fictional request for first-aid or hospital guidance." },
  { key: "police", label: "Police support", hint: "Fictional request for non-emergency police support." },
  { key: "rescue", label: "Rescue information", hint: "Fictional request for rescue service information." },
  { key: "fire", label: "Fire safety", hint: "Fictional request for fire-safety guidance." },
  { key: "safety_escort", label: "Safety escort", hint: "Fictional request for a safe-walk companion." },
  { key: "other", label: "Other", hint: "Any other fictional assistance scenario." },
];

export const ASSISTANCE_CATEGORY_LABELS = Object.fromEntries(
  ASSISTANCE_CATEGORIES.map((category) => [category.key, category.label]),
) as Record<AssistanceCategory, string>;

export const ASSISTANCE_STATUS_LABELS: Record<AssistanceStatus, string> = {
  pending: "Pending",
  assigned: "Unit assigned",
  en_route: "Unit en route",
  on_scene: "Unit on scene",
  resolved: "Resolved",
  cancelled: "Cancelled",
};

export const ASSISTANCE_STATUS_TONE: Record<AssistanceStatus, "marigold" | "sky" | "teal" | "leaf" | "rose" | "sand"> = {
  pending: "marigold",
  assigned: "sky",
  en_route: "teal",
  on_scene: "teal",
  resolved: "leaf",
  cancelled: "rose",
};

export const FACILITY_CATEGORIES: { key: FacilityCategory; label: string; glyph: string }[] = [
  { key: "hospital", label: "Hospitals", glyph: "H" },
  { key: "police", label: "Police", glyph: "P" },
  { key: "pharmacy", label: "Pharmacies", glyph: "Rx" },
  { key: "rescue", label: "Rescue", glyph: "R" },
];

export const ROLE_LABELS: Record<Role, string> = {
  resident: "Resident",
  officer: "Officer",
  admin: "Admin",
};

export const TEAM_ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  moderator: "Moderator",
  officer: "Officer",
  resident: "Resident",
};

export const RIDE_MODE_LABELS: Record<RideMode, string> = {
  driving: "Drive",
  walking: "Walk",
  cycling: "Cycle",
};

export const RIDE_STATUS_LABELS = {
  active: "In progress",
  arrived: "Arrived safely",
  overdue: "Delayed",
  cancelled: "Cancelled",
} as const;

export const NOTIFICATION_KIND_LABELS: Record<NotificationKind, string> = {
  report: "Community",
  assistance: "Assistance",
  patrol: "Patrol",
  dataset: "Dataset",
  safety: "Safety note",
  system: "System",
};

export const EXHIBITION_GROUPS: { key: ExhibitionGroup; label: string; glyph: string }[] = [
  { key: "journey", label: "Journey", glyph: "1" },
  { key: "ride_safety", label: "Ride Safety", glyph: "2" },
  { key: "sos", label: "SOS preview", glyph: "3" },
  { key: "facility", label: "Facility", glyph: "4" },
  { key: "assistance", label: "Assistance", glyph: "5" },
  { key: "patrol", label: "Patrol", glyph: "6" },
  { key: "community", label: "Community", glyph: "7" },
  { key: "moderation", label: "Moderation", glyph: "8" },
  { key: "notification", label: "Notification", glyph: "9" },
  { key: "admin", label: "Admin", glyph: "10" },
  { key: "corridor", label: "Corridor", glyph: "11" },
  { key: "place", label: "Place", glyph: "12" },
];

export const EXHIBITION_GROUP_LABELS = Object.fromEntries(
  EXHIBITION_GROUPS.map((group) => [group.key, group.label]),
) as Record<ExhibitionGroup, string>;

export const DATASET_LABELS: Record<keyof DatasetMeta["record_counts"], string> = {
  city_scenarios: "City scenarios (Lahore context)",
  city_map_points: "City illustrative map points",
  punjab_scenarios: "Punjab district scenarios",
  punjab_map_points: "Punjab illustrative map points",
  hazards: "Hazard scenarios",
  corridors: "Approximate intercity corridors",
  corridor_hotspots: "Synthetic corridor hotspots",
  facilities: "Synthetic facilities",
  points_of_interest: "Public reference places",
  patrol_units: "Synthetic patrol units",
  exhibition: "Exhibition workflow records",
  notifications: "Synthetic notifications",
};

export const POI_CATEGORIES: { key: PoiCategory; label: string; glyph: string }[] = [
  { key: "university", label: "Universities", glyph: "U" },
  { key: "landmark", label: "Landmarks", glyph: "L" },
  { key: "transit", label: "Transit", glyph: "T" },
  { key: "market", label: "Markets", glyph: "M" },
  { key: "park", label: "Parks", glyph: "P" },
  { key: "civic", label: "Civic areas", glyph: "C" },
  { key: "hospital", label: "Hospitals", glyph: "H" },
];

export const POI_CATEGORY_LABELS = Object.fromEntries(
  POI_CATEGORIES.map((category) => [category.key, category.label]),
) as Record<PoiCategory, string>;

export const VEHICLE_TYPE_LABELS: Record<PatrolVehicleType, string> = {
  bike: "Motorcycle",
  car: "Four-wheeler",
  van: "Patrol van",
};

export const VEHICLE_TYPE_GLYPHS: Record<PatrolVehicleType, string> = {
  bike: "B",
  car: "4",
  van: "V",
};

export const SHIFT_LABELS: Record<Shift, string> = {
  morning: "Morning",
  day: "Day",
  evening: "Evening",
  night: "Night",
};

export const DISTRICT_CODES = ["LHR", "FSD", "RWP", "MUL", "GRW", "SKT", "BWP", "SGH", "SHK", "RYK", "DKG", "GJT"] as const;

export const DEFAULT_DEMO_PROFILE: DemoProfile = {
  name: "Ayesha Khan",
  email: "ayesha@demo.safesafar.pk",
  role: "resident",
  city_code: "LHR",
};

export const PUBLIC_HELPLINES = [
  { label: "Rescue (Pakistan)", number: "1122" },
  { label: "Police (Pakistan)", number: "15" },
  { label: "Edhi Ambulance", number: "115" },
];
