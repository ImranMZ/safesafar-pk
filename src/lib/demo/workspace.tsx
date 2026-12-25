"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { makeId, nowIso } from "@/lib/format";
import { useUniverse } from "@/lib/synthetic/provider";
import { createSeedState } from "./seed";
import type {
  AppNotification,
  AssistanceCategory,
  AssistanceRequest,
  AssistanceStatus,
  AuditEntry,
  Contact,
  DemoProfile,
  NotificationKind,
  ReportCategory,
  ReportStatus,
  RideMode,
  RideSession,
  SavedItem,
  StoredReport,
  TeamMember,
  WorkspaceState,
} from "./types";

const STORAGE_KEY = "safesafar.demo.v1";

export type NewReportInput = {
  author_name: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
  city_code: string;
  city_label: string;
  zone: string;
  occurred_at: string | null;
  sensitive: boolean;
  evidence: { name: string; type: string; size: number } | null;
};

export type NewAssistanceInput = {
  requester_name: string;
  category: AssistanceCategory;
  description: string;
  city_code: string;
  city_label: string;
  zone: string;
  latitude: number;
  longitude: number;
};

export type NewRideInput = {
  origin_label: string;
  destination_label: string;
  mode: RideMode;
  expected_minutes: number;
  route: [number, number][] | null;
  distance_m: number | null;
};

type DemoContextValue = {
  state: WorkspaceState;
  hydrated: boolean;
  storageAvailable: boolean;
  resetDemo: () => void;
  signIn: (profile: DemoProfile) => void;
  signOut: () => void;
  updateProfile: (patch: Partial<DemoProfile>) => void;
  setReduceMotion: (value: boolean) => void;
  submitReport: (input: NewReportInput) => string;
  moderateReport: (id: string, status: ReportStatus, note: string) => void;
  addContact: (input: Omit<Contact, "id" | "created_at" | "consent_confirmed">) => void;
  removeContact: (id: string) => void;
  addSavedItem: (input: Omit<SavedItem, "id" | "created_at">) => void;
  removeSavedItem: (id: string) => void;
  requestAssistance: (input: NewAssistanceInput) => string;
  updateAssistance: (
    id: string,
    status: AssistanceStatus,
    options?: { note?: string; unit?: string | null; actor?: string },
  ) => void;
  startRide: (input: NewRideInput) => string;
  updateRide: (id: string, patch: Partial<RideSession>, note?: string) => void;
  addRideCheckIn: (id: string, note: string) => void;
  addNotification: (input: { title: string; message: string; kind: NotificationKind }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addAudit: (input: { actor: string; action: string; target: string; note: string }) => void;
  addTeamMember: (input: Omit<TeamMember, "id" | "synthetic">) => void;
  updateTeamRole: (id: string, role: TeamMember["role"], unit_id?: string | null) => void;
  removeTeamMember: (id: string) => void;
  setUnitDuty: (unitId: string, onDuty: boolean) => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);

function loadStoredState(seed: WorkspaceState): { state: WorkspaceState; available: boolean } {
  if (typeof window === "undefined") return { state: seed, available: true };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: seed, available: true };
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.reports) ||
      !Array.isArray(parsed.contacts) ||
      !Array.isArray(parsed.savedItems) ||
      !Array.isArray(parsed.assistance) ||
      !Array.isArray(parsed.rides) ||
      !Array.isArray(parsed.notifications) ||
      !Array.isArray(parsed.audit) ||
      !Array.isArray(parsed.team)
    ) {
      return { state: seed, available: true };
    }
    return {
      state: {
        ...seed,
        ...parsed,
        profile: { ...seed.profile, ...(parsed.profile ?? {}) },
        prefs: { ...seed.prefs, ...(parsed.prefs ?? {}) },
        unitDuty: { ...seed.unitDuty, ...(parsed.unitDuty ?? {}) },
      } as WorkspaceState,
      available: true,
    };
  } catch {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    return { state: seed, available: false };
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const universe = useUniverse();
  const seed = useMemo(() => createSeedState(universe), [universe]);
  const [state, setState] = useState<WorkspaceState>(seed);
  const [hydrated, setHydrated] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  // "pending" means we've loaded from storage but must not persist the pre-hydration seed state.
  const persistRef = useRef<false | "pending" | true>(false);

  useEffect(() => {
    const loaded = loadStoredState(seed);
    // Probe localStorage write access once.
    try {
      const probe = "__safesafar_probe__";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
    } catch {
      setStorageAvailable(false);
    }
    persistRef.current = "pending";
    setState(loaded.state);
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  useEffect(() => {
    if (persistRef.current === false) return;
    if (persistRef.current === "pending") {
      // Skip the render triggered by hydration itself so we don't overwrite a stored session with the seed.
      persistRef.current = true;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota or privacy mode — the workspace still works in memory */
    }
  }, [state]);

  const resetDemo = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setState(createSeedState(universe));
  }, [universe]);

  const value = useMemo<DemoContextValue>(() => {
    const patch = (updater: (prev: WorkspaceState) => WorkspaceState) => setState(updater);

    const pushNotification = (
      prev: WorkspaceState,
      title: string,
      message: string,
      kind: NotificationKind,
    ): AppNotification[] => [
      {
        id: makeId("SS-N"),
        title,
        message,
        kind,
        created_at: nowIso(),
        read: false,
        synthetic: true,
      },
      ...prev.notifications,
    ];

    const pushAudit = (
      prev: WorkspaceState,
      actor: string,
      action: string,
      target: string,
      note: string,
    ): AuditEntry[] => [
      {
        id: makeId("SS-AUD"),
        at: nowIso(),
        actor,
        action,
        target,
        note,
        synthetic: true,
      },
      ...prev.audit,
    ];

    const moderateReport: DemoContextValue["moderateReport"] = (id, status, note) => {
      patch((prev) => {
        const target = prev.reports.find((report) => report.id === id);
        return {
          ...prev,
          reports: prev.reports.map((report) =>
            report.id === id
              ? {
                  ...report,
                  status,
                  review_note: note || null,
                  reviewed_by: prev.profile.name,
                  reviewed_at: nowIso(),
                }
              : report,
          ),
          audit: pushAudit(
            prev,
            prev.profile.name,
            `report.${status}`,
            id,
            note || `Simulated moderation status set to ${status}.`,
          ),
          notifications: pushNotification(
            prev,
            "Moderation decision recorded (simulated)",
            `${target?.id ?? id} was marked “${status}” in the browser-only demo workspace.`,
            "report",
          ),
        };
      });
    };

    const updateAssistance: DemoContextValue["updateAssistance"] = (id, status, options = {}) => {
      patch((prev) => {
        const target = prev.assistance.find((item) => item.id === id);
        const at = nowIso();
        const unit = options.unit !== undefined ? options.unit : target?.assigned_unit ?? null;
        const label =
          options.note ??
          (status === "assigned"
            ? `Assigned to ${unit ?? "a synthetic patrol unit"} for demonstration.`
            : status === "en_route"
              ? "Synthetic unit marked en route."
              : status === "on_scene"
                ? "Synthetic unit marked on scene."
                : status === "resolved"
                  ? "Marked resolved in the simulated workspace."
                  : status === "cancelled"
                    ? "Cancelled in the simulated workspace."
                    : "Status updated in the simulated workspace.");
        return {
          ...prev,
          assistance: prev.assistance.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status,
                  assigned_unit: status === "pending" || status === "cancelled" ? (status === "cancelled" ? item.assigned_unit : null) : unit ?? item.assigned_unit,
                  updated_at: at,
                  timeline: [...item.timeline, { at, label, note: options.note }],
                }
              : item,
          ),
          audit: pushAudit(
            prev,
            options.actor ?? prev.profile.name,
            `assistance.${status}`,
            id,
            label,
          ),
          notifications: pushNotification(
            prev,
            "Assistance status updated (simulated)",
            `${id}: ${label}`,
            "assistance",
          ),
        };
      });
    };

    return {
      state,
      hydrated,
      storageAvailable,
      resetDemo,
      signIn: (profile) => {
        patch((prev) => ({
          ...prev,
          signedIn: true,
          profile,
          audit: pushAudit(prev, profile.name, "session.simulated_sign_in", profile.email, "Browser-only simulated session."),
        }));
      },
      signOut: () => {
        patch((prev) => ({ ...prev, signedIn: false }));
      },
      updateProfile: (profilePatch) => {
        patch((prev) => ({ ...prev, profile: { ...prev.profile, ...profilePatch } }));
      },
      setReduceMotion: (reduceMotion) => {
        patch((prev) => ({ ...prev, prefs: { ...prev.prefs, reduceMotion } }));
      },
      submitReport: (input) => {
        const id = makeId("SS-R");
        patch((prev) => {
          const report: StoredReport = {
            id,
            source: "user",
            ...input,
            created_at: nowIso(),
            status: "pending",
            review_note: null,
            reviewed_by: null,
            reviewed_at: null,
            synthetic: true,
          };
          return {
            ...prev,
            reports: [report, ...prev.reports],
            audit: pushAudit(prev, prev.profile.name, "report.submitted", id, "Simulated community observation saved in the browser only."),
            notifications: pushNotification(
              prev,
              "Observation submitted (simulated)",
              `${id} is pending review in the demo moderation queue. Nothing was sent to any authority.`,
              "report",
            ),
          };
        });
        return id;
      },
      moderateReport,
      addContact: (input) => {
        patch((prev) => ({
          ...prev,
          contacts: [
            ...prev.contacts,
            { ...input, id: makeId("SS-CON"), consent_confirmed: true, created_at: nowIso() },
          ],
          audit: pushAudit(prev, prev.profile.name, "contact.added", input.name, "Simulated trusted contact added."),
        }));
      },
      removeContact: (id) => {
        patch((prev) => ({
          ...prev,
          contacts: prev.contacts.filter((contact) => contact.id !== id),
        }));
      },
      addSavedItem: (input) => {
        patch((prev) => {
          const duplicate = prev.savedItems.some(
            (item) => item.item_type === input.item_type && item.title === input.title,
          );
          if (duplicate) return prev;
          return {
            ...prev,
            savedItems: [{ ...input, id: makeId("SS-SAV"), created_at: nowIso() }, ...prev.savedItems],
          };
        });
      },
      removeSavedItem: (id) => {
        patch((prev) => ({ ...prev, savedItems: prev.savedItems.filter((item) => item.id !== id) }));
      },
      requestAssistance: (input) => {
        const id = makeId("SS-ASST");
        const at = nowIso();
        patch((prev) => {
          const request: AssistanceRequest = {
            id,
            source: "user",
            ...input,
            status: "pending",
            assigned_unit: null,
            created_at: at,
            updated_at: at,
            timeline: [{ at, label: "Simulated request created in the browser" }],
            synthetic: true,
          };
          return {
            ...prev,
            assistance: [request, ...prev.assistance],
            audit: pushAudit(prev, prev.profile.name, "assistance.requested", id, "Simulated assistance request — no real dispatch."),
            notifications: pushNotification(
              prev,
              "Assistance request logged (simulated)",
              `${id} is waiting for a demo officer to accept it. No emergency service was contacted.`,
              "assistance",
            ),
          };
        });
        return id;
      },
      updateAssistance,
      startRide: (input) => {
        const id = makeId("SS-RIDE");
        const at = nowIso();
        patch((prev) => {
          const ride: RideSession = {
            id,
            source: "user",
            ...input,
            started_at: at,
            ended_at: null,
            status: "active",
            progress: 0,
            deviation: false,
            check_ins: [{ at, note: "Simulated Safe Arrival session started" }],
            synthetic: true,
          };
          return {
            ...prev,
            rides: [ride, ...prev.rides],
            audit: pushAudit(prev, prev.profile.name, "ride.started", id, "Simulated ride-monitoring session."),
          };
        });
        return id;
      },
      updateRide: (id, ridePatch, note) => {
        patch((prev) => {
          const at = nowIso();
          return {
            ...prev,
            rides: prev.rides.map((ride) =>
              ride.id === id
                ? {
                    ...ride,
                    ...ridePatch,
                    check_ins: note ? [...ride.check_ins, { at, note }] : ride.check_ins,
                  }
                : ride,
            ),
          };
        });
      },
      addRideCheckIn: (id, note) => {
        patch((prev) => ({
          ...prev,
          rides: prev.rides.map((ride) =>
            ride.id === id
              ? { ...ride, check_ins: [...ride.check_ins, { at: nowIso(), note }] }
              : ride,
          ),
        }));
      },
      addNotification: (input) => {
        patch((prev) => ({
          ...prev,
          notifications: pushNotification(prev, input.title, input.message, input.kind),
        }));
      },
      markNotificationRead: (id) => {
        patch((prev) => ({
          ...prev,
          notifications: prev.notifications.map((item) =>
            item.id === id ? { ...item, read: true } : item,
          ),
        }));
      },
      markAllNotificationsRead: () => {
        patch((prev) => ({
          ...prev,
          notifications: prev.notifications.map((item) => ({ ...item, read: true })),
        }));
      },
      addAudit: (input) => {
        patch((prev) => ({
          ...prev,
          audit: pushAudit(prev, input.actor, input.action, input.target, input.note),
        }));
      },
      addTeamMember: (input) => {
        patch((prev) => ({
          ...prev,
          team: [...prev.team, { ...input, id: makeId("SS-TEAM"), synthetic: true }],
          audit: pushAudit(prev, prev.profile.name, "team.member_added", input.name, "Simulated team member added."),
        }));
      },
      updateTeamRole: (id, role, unitId) => {
        patch((prev) => ({
          ...prev,
          team: prev.team.map((member) =>
            member.id === id
              ? { ...member, role, unit_id: unitId !== undefined ? unitId : member.unit_id }
              : member,
          ),
          audit: pushAudit(prev, prev.profile.name, "team.role_updated", id, `Simulated role set to ${role}.`),
        }));
      },
      removeTeamMember: (id) => {
        patch((prev) => ({
          ...prev,
          team: prev.team.filter((member) => member.id !== id),
          audit: pushAudit(prev, prev.profile.name, "team.member_removed", id, "Simulated team member removed."),
        }));
      },
      setUnitDuty: (unitId, onDuty) => {
        patch((prev) => ({
          ...prev,
          unitDuty: { ...prev.unitDuty, [unitId]: onDuty },
          audit: pushAudit(prev, prev.profile.name, "patrol.duty_changed", unitId, `Simulated duty ${onDuty ? "started" : "paused"}.`),
        }));
      },
    };
  }, [state, hydrated, storageAvailable, resetDemo]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used inside DemoProvider.");
  return context;
}
