import { DEMO_TO_REPORT_CATEGORY, DEFAULT_DEMO_PROFILE } from "@/lib/catalog";
import type { SyntheticUniverse } from "@/lib/synthetic/types";
import type {
  AppNotification,
  AssistanceCategory,
  AssistanceRequest,
  AssistanceStatus,
  AuditEntry,
  Contact,
  ReportStatus,
  RideSession,
  SavedItem,
  StoredReport,
  TeamMember,
  WorkspaceState,
} from "./types";

const SEED_STATUSES: ReportStatus[] = [
  "approved",
  "approved",
  "pending",
  "approved",
  "under_review",
  "rejected",
  "approved",
  "pending",
  "approved",
  "needs_information",
  "under_review",
  "rejected",
  "pending",
  "approved",
];

const SEED_REVIEW_NOTES: Partial<Record<ReportStatus, string>> = {
  approved: "Synthetic review completed — demo approval only, no real incident verified.",
  rejected: "Synthetic review: this fictional observation was not accepted for the demo map layer.",
  needs_information: "Synthetic review: more fictional detail would be needed in a real workflow.",
  under_review: "A fictional reviewer is checking this demo observation.",
};

const ASSISTANCE_CATEGORY_ORDER: AssistanceCategory[] = ["medical", "police", "rescue", "fire"];

export function createSeedState(universe: SyntheticUniverse): WorkspaceState {
  const pointByScenario = new Map(universe.punjabMapPoints.map((point) => [point.scenario_id, point]));
  const districtByCode = new Map(universe.districts.map((district) => [district.code, district]));
  const districtByLabel = new Map(universe.districts.map((district) => [district.label, district]));

  // --- Seeded community moderation queue (14 fictional observations) ---------
  const lahore = universe.punjabScenarios.filter((scenario) => scenario.city_code === "LHR");
  const faisalabad = universe.punjabScenarios.filter((scenario) => scenario.city_code === "FSD").slice(0, 2);
  const chosen = [...lahore, ...faisalabad];
  const reports: StoredReport[] = chosen.map((scenario, index) => {
    const status = SEED_STATUSES[index] ?? "pending";
    const point = pointByScenario.get(scenario.id);
    const district = districtByCode.get(scenario.city_code);
    const reviewed = status !== "pending" && status !== "under_review";
    return {
      id: `SS-Q-${String(index + 1).padStart(3, "0")}`,
      source: "seed",
      author_name: `Demo reporter ${String((index % 6) + 1).padStart(2, "0")}`,
      category: DEMO_TO_REPORT_CATEGORY[scenario.category],
      description: scenario.scenario,
      latitude: point?.latitude ?? district?.lat ?? 31.5204,
      longitude: point?.longitude ?? district?.lng ?? 74.3587,
      city_code: scenario.city_code,
      city_label: scenario.city_label,
      zone: scenario.locality_label,
      occurred_at: `${scenario.incident_date}T18:30:00+05:00`,
      created_at: new Date(Date.UTC(2026, 11, 18, 9, 0) - index * 7 * 3_600_000).toISOString(),
      status,
      review_note: status === "pending" ? null : SEED_REVIEW_NOTES[status] ?? null,
      reviewed_by: status === "pending" ? null : "Demo moderator",
      reviewed_at: status === "pending" ? null : new Date(Date.UTC(2026, 11, 19, 11, 0) - index * 3_600_000).toISOString(),
      evidence: null,
      synthetic: true,
      sensitive: scenario.category === "harassment" || scenario.category === "assault",
      ...(reviewed ? {} : {}),
    };
  });

  // --- Seeded trusted contacts (fictional) ----------------------------------
  const contacts: Contact[] = [
    { id: "SS-CON-01", name: "Bilal Khan (demo)", phone: "+92 300 0000001", relationship: "Brother", consent_confirmed: true, created_at: "2026-12-10T09:00:00.000Z" },
    { id: "SS-CON-02", name: "Sana Ahmed (demo)", phone: "+92 300 0000002", relationship: "Friend", consent_confirmed: true, created_at: "2026-12-11T10:30:00.000Z" },
  ];

  // --- Seeded saved places and route ----------------------------------------
  const lhr = districtByCode.get("LHR") ?? universe.districts[0];
  const fsd = districtByCode.get("FSD") ?? universe.districts[1];
  const savedItems: SavedItem[] = [
    {
      id: "SS-SAVED-01",
      item_type: "place",
      title: "DEMO-AREA-02, Lahore (synthetic place)",
      subtitle: "Synthetic saved place · Lahore",
      payload: { coordinates: [lhr.lng, lhr.lat] },
      created_at: "2026-12-12T08:15:00.000Z",
    },
    {
      id: "SS-SAVED-02",
      item_type: "route",
      title: "Lahore → Faisalabad (demo route)",
      subtitle: "Drive · synthetic route between district centres",
      payload: {
        route: {
          origin: { label: `${lhr.label} (demo centre)`, coordinates: [lhr.lng, lhr.lat] },
          destination: { label: `${fsd.label} (demo centre)`, coordinates: [fsd.lng, fsd.lat] },
          mode: "driving",
          distance: 128000,
          duration: 6600,
          geometry: [
            [lhr.lng, lhr.lat],
            [(lhr.lng + fsd.lng) / 2, (lhr.lat + fsd.lat) / 2 + 0.02],
            [fsd.lng, fsd.lat],
          ],
        },
      },
      created_at: "2026-12-13T12:00:00.000Z",
    },
  ];

  // --- Seeded assistance requests from the exhibition dataset ---------------
  const assistanceRecords = universe.exhibition.filter((record) => record.feature === "assistance").slice(0, 4);
  const assistance: AssistanceRequest[] = assistanceRecords.map((record, index) => {
    const payload = record.payload as { person?: string; service_type?: string; zone?: string; assigned_unit?: string | null };
    const district = districtByLabel.get(record.city_label) ?? universe.districts[0];
    const status: AssistanceStatus = record.status === "resolved" ? "resolved" : record.status === "assigned" ? "assigned" : "pending";
    const created = new Date(Date.UTC(2026, 11, 19, 8, 0) - index * 5 * 3_600_000).toISOString();
    const timeline = [{ at: created, label: "Simulated request created" }];
    if (status !== "pending") timeline.push({ at: created, label: "Assigned to a synthetic patrol unit for demonstration" });
    if (status === "resolved") timeline.push({ at: created, label: "Resolved in the demo scenario" });
    return {
      id: `SS-ASST-${101 + index}`,
      source: "seed",
      requester_name: `${payload.person ?? "Demo resident"} (demo)`,
      category: ASSISTANCE_CATEGORY_ORDER[index % ASSISTANCE_CATEGORY_ORDER.length],
      description: `Synthetic assistance scenario: ${payload.service_type ?? "support"} request from ${record.fictional_zone}, ${record.city_label}. No real dispatch occurred.`,
      city_code: district.code,
      city_label: district.label,
      zone: record.fictional_zone,
      latitude: Number((district.lat + (index - 1.5) * 0.004).toFixed(6)),
      longitude: Number((district.lng + (index - 1.5) * 0.005).toFixed(6)),
      status,
      assigned_unit: status === "pending" ? null : payload.assigned_unit ?? `Safar-${String((index % 8) + 1).padStart(2, "0")}`,
      created_at: created,
      updated_at: created,
      timeline,
      synthetic: true,
    };
  });

  // --- Seeded completed ride ------------------------------------------------
  const rideStart = new Date(Date.UTC(2026, 11, 19, 13, 0)).toISOString();
  const rideEnd = new Date(Date.UTC(2026, 11, 19, 13, 26)).toISOString();
  const rides: RideSession[] = [
    {
      id: "SS-RIDE-201",
      source: "seed",
      origin_label: "DEMO-AREA-02, Lahore",
      destination_label: "DEMO-AREA-04, Lahore",
      mode: "driving",
      expected_minutes: 24,
      started_at: rideStart,
      ended_at: rideEnd,
      status: "arrived",
      progress: 100,
      deviation: false,
      check_ins: [
        { at: rideStart, note: "Demo ride monitoring started" },
        { at: rideEnd, note: "Arrived safely (simulated)" },
      ],
      route: null,
      distance_m: 8600,
      synthetic: true,
    },
  ];

  // --- Seeded notifications -------------------------------------------------
  const notifications: AppNotification[] = universe.notifications.map((item) => ({
    id: item.id,
    title: item.title,
    message: item.message,
    kind: item.kind,
    created_at: item.created_at,
    read: item.read,
    synthetic: true,
  }));

  // --- Seeded audit log from exhibition moderation/admin records -----------
  const audit: AuditEntry[] = universe.exhibition
    .filter((record) => record.feature === "moderation" || record.feature === "admin")
    .map((record, index) => {
      const payload = record.payload as { actor?: string; reviewer?: string; action?: string; note?: string };
      return {
        id: `SS-AUD-${String(index + 1).padStart(3, "0")}`,
        at: record.occurred_at,
        actor: payload.actor ?? payload.reviewer ?? "Demo moderator",
        action: payload.action ?? `moderation_${record.status}`,
        target: `${record.id} · ${record.scenario_id}`,
        note: payload.note ?? record.summary,
        synthetic: true,
      };
    });

  // --- Seeded team (fictional people) --------------------------------------
  const team: TeamMember[] = [
    { id: "SS-TEAM-01", name: "Mariam Tariq (demo)", email: "mariam@demo.safesafar.pk", role: "admin", city_code: "LHR", unit_id: null, synthetic: true },
    { id: "SS-TEAM-02", name: "Usman Ali (demo)", email: "usman@demo.safesafar.pk", role: "moderator", city_code: "LHR", unit_id: null, synthetic: true },
    { id: "SS-TEAM-03", name: "Danish Ahmed (demo)", email: "danish@demo.safesafar.pk", role: "officer", city_code: "LHR", unit_id: "SS-UNIT-01", synthetic: true },
    { id: "SS-TEAM-04", name: "Hina Raza (demo)", email: "hina@demo.safesafar.pk", role: "officer", city_code: "FSD", unit_id: "SS-UNIT-02", synthetic: true },
    { id: "SS-TEAM-05", name: "Bilal Khan (demo)", email: "bilal@demo.safesafar.pk", role: "resident", city_code: "LHR", unit_id: null, synthetic: true },
    { id: "SS-TEAM-06", name: "Sana Ahmed (demo)", email: "sana@demo.safesafar.pk", role: "resident", city_code: "MUL", unit_id: null, synthetic: true },
  ];

  const unitDuty: Record<string, boolean> = {};
  for (const [index, unit] of universe.patrolUnits.entries()) {
    if (unit.id === "SS-UNIT-01" || index % 3 === 0) {
      unitDuty[unit.id] = true;
    }
  }

  return {
    version: 1,
    signedIn: true,
    profile: DEFAULT_DEMO_PROFILE,
    reports,
    contacts,
    savedItems,
    assistance,
    rides,
    notifications,
    audit,
    team,
    unitDuty,
    prefs: { reduceMotion: false },
  };
}
