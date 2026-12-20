export type Role = "resident" | "officer" | "admin";

export type ReportCategory =
  | "harassment"
  | "theft"
  | "assault"
  | "suspicious_activity"
  | "road_hazard"
  | "infrastructure"
  | "other";

export type ReportStatus = "pending" | "under_review" | "needs_information" | "approved" | "rejected";

export type AssistanceCategory = "medical" | "police" | "rescue" | "fire" | "safety_escort" | "other";
export type AssistanceStatus = "pending" | "assigned" | "en_route" | "on_scene" | "resolved" | "cancelled";
export type RideMode = "driving" | "walking" | "cycling";
export type RideStatus = "active" | "arrived" | "overdue" | "cancelled";
export type NotificationKind = "report" | "assistance" | "patrol" | "dataset" | "safety" | "system";

export type StoredReport = {
  id: string;
  source: "seed" | "user";
  author_name: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
  city_code: string;
  city_label: string;
  zone: string;
  occurred_at: string | null;
  created_at: string;
  status: ReportStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  evidence: { name: string; type: string; size: number } | null;
  synthetic: true;
  sensitive: boolean;
};

export type Contact = {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  consent_confirmed: true;
  created_at: string;
};

export type SavedRoutePayload = {
  origin: { label: string; coordinates: [number, number] };
  destination: { label: string; coordinates: [number, number] };
  mode: RideMode;
  distance: number;
  duration: number;
  geometry: [number, number][];
};

export type SavedItem = {
  id: string;
  item_type: "place" | "route";
  title: string;
  subtitle: string;
  payload: { coordinates?: [number, number]; route?: SavedRoutePayload };
  created_at: string;
};

export type AssistanceTimelineEntry = { at: string; label: string; note?: string };

export type AssistanceRequest = {
  id: string;
  source: "seed" | "user";
  requester_name: string;
  category: AssistanceCategory;
  description: string;
  city_code: string;
  city_label: string;
  zone: string;
  latitude: number;
  longitude: number;
  status: AssistanceStatus;
  assigned_unit: string | null;
  created_at: string;
  updated_at: string;
  timeline: AssistanceTimelineEntry[];
  synthetic: true;
};

export type RideSession = {
  id: string;
  source: "seed" | "user";
  origin_label: string;
  destination_label: string;
  mode: RideMode;
  expected_minutes: number;
  started_at: string;
  ended_at: string | null;
  status: RideStatus;
  progress: number;
  deviation: boolean;
  check_ins: { at: string; note: string }[];
  route: [number, number][] | null;
  distance_m: number | null;
  synthetic: true;
};

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  kind: NotificationKind;
  created_at: string;
  read: boolean;
  synthetic: true;
};

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  note: string;
  synthetic: true;
};

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "moderator" | "officer" | "resident";
  city_code: string;
  unit_id: string | null;
  synthetic: true;
};

export type DemoProfile = {
  name: string;
  email: string;
  role: Role;
  city_code: string;
};

export type WorkspaceState = {
  version: 1;
  signedIn: boolean;
  profile: DemoProfile;
  reports: StoredReport[];
  contacts: Contact[];
  savedItems: SavedItem[];
  assistance: AssistanceRequest[];
  rides: RideSession[];
  notifications: AppNotification[];
  audit: AuditEntry[];
  team: TeamMember[];
  unitDuty: Record<string, boolean>;
  prefs: { reduceMotion: boolean };
};
