"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  Field,
  InlineNote,
  PageHeader,
  SelectInput,
  SyntheticBadge,
  SyntheticNotice,
  TextInput,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { ROLE_LABELS } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import type { DemoProfile, Role } from "@/lib/demo/types";

const ROLE_CAPABILITIES: { role: Role; icon: IconName; tone: "emerald" | "teal" | "rose"; can: string[]; cannot: string[] }[] = [
  {
    role: "resident",
    icon: "home",
    tone: "emerald",
    can: [
      "Plan journeys and start simulated Safe Arrival sessions",
      "Submit fictional observations and request simulated assistance",
      "Save places and routes, build trip plans, manage trusted contacts",
    ],
    cannot: ["Moderate observations", "Open the officer dashboard", "Access the admin console"],
  },
  {
    role: "officer",
    icon: "shield",
    tone: "teal",
    can: [
      "Everything available to a resident",
      "Open the officer dashboard and toggle simulated duty status",
      "Send simulated location pings and progress assigned assistance requests",
    ],
    cannot: ["Moderate community observations", "Manage the team or audit console"],
  },
  {
    role: "admin",
    icon: "sliders",
    tone: "rose",
    can: [
      "Everything available to an officer",
      "Moderate the fictional observation queue with review notes",
      "Start or pause synthetic patrol units, manage the demo team, review audit and dataset health",
    ],
    cannot: ["Access any real data, real accounts, or emergency dispatch"],
  },
];

export default function AccountPage() {
  const router = useRouter();
  const universe = useUniverse();
  const { state, hydrated, signIn, signOut, updateProfile, addAudit } = useDemo();

  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email);
  const [cityCode, setCityCode] = useState(state.profile.city_code);
  const [role, setRole] = useState<Role>(state.profile.role);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [signOutNotice, setSignOutNotice] = useState(false);

  // Keep form in sync when the profile changes elsewhere (e.g., RoleGate continue button).
  const profileKey = `${state.profile.name}|${state.profile.email}|${state.profile.city_code}|${state.profile.role}|${state.signedIn}`;
  const [lastKey, setLastKey] = useState(profileKey);
  if (profileKey !== lastKey) {
    setLastKey(profileKey);
    setName(state.profile.name);
    setEmail(state.profile.email);
    setCityCode(state.profile.city_code);
    setRole(state.profile.role);
  }

  const myCity = universe.districts.find((d) => d.code === state.profile.city_code) ?? universe.districts[0];

  const stats = useMemo(
    () => [
      { label: "Fictional observations", value: state.reports.length, icon: "file" as IconName },
      { label: "Trusted contacts", value: state.contacts.length, icon: "users" as IconName },
      { label: "Saved items", value: state.savedItems.length, icon: "bookmark" as IconName },
      { label: "Assistance requests", value: state.assistance.length, icon: "heart" as IconName },
      { label: "Simulated rides", value: state.rides.length, icon: "shield" as IconName },
      { label: "Unread notifications", value: state.notifications.filter((n) => !n.read).length, icon: "bell" as IconName },
    ],
    [state],
  );

  const saveProfile = () => {
    setSaved(false);
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 2) {
      setFormError("Enter a display name with at least 2 characters.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError("Enter an email-shaped value such as demo@example.test. No email is ever sent.");
      return;
    }
    const next: DemoProfile = { name: trimmedName, email: trimmedEmail, role, city_code: cityCode };
    updateProfile(next);
    if (!state.signedIn) signIn(next);
    addAudit({
      actor: trimmedName,
      action: state.signedIn ? "profile.updated" : "session.simulated_sign_in",
      target: `${ROLE_LABELS[role]} · ${cityCode}`,
      note: "Simulated profile updated in the browser workspace. No identity was verified.",
    });
    setSaved(true);
  };

  const quickRole = (nextRole: Role) => {
    setRole(nextRole);
    updateProfile({ role: nextRole });
    addAudit({
      actor: state.profile.name,
      action: "role.switched",
      target: nextRole,
      note: `Simulated role switched to ${ROLE_LABELS[nextRole]} from Account & role.`,
    });
  };

  const handleSignOut = () => {
    signOut();
    setSignOutNotice(true);
  };

  return (
    <div>
      <PageHeader
        kicker="Account & role · Simulated session"
        title="Account & role"
        urdu="اکاؤنٹ اور کردار"
        description="Edit the fictional profile used in this browser demo and switch between resident, officer, and admin workspaces instantly. No real account, password, or identity provider exists."
        icon="users"
        actions={<Button href="/settings" size="sm" variant="secondary" icon="settings">Settings</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="This is not authentication. Any name, email shape, city, and role is accepted and stored only in localStorage. Do not enter real personal details."
      />

      {/* Profile summary */}
      <Card className="relative mb-5 overflow-hidden border-emerald/20 p-5 sm:p-6">
        <div className="jaali pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-emerald font-display text-2xl font-semibold text-paper shadow-[0_12px_24px_rgba(14,77,58,0.25)]">
            {state.profile.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{state.signedIn ? state.profile.name : "Guest session"}</h2>
              <Badge tone={state.signedIn ? "emerald" : "sand"} dot>{state.signedIn ? `${ROLE_LABELS[state.profile.role]} · simulated` : "Not signed in"}</Badge>
              <SyntheticBadge label="Demo profile" />
            </div>
            <p className="mt-1 text-[13px] text-inkSoft">
              {state.signedIn ? `${state.profile.email} · ${myCity.label}, Punjab` : "Sign in with any fictional name to personalise the workspace."}
            </p>
            <p className="mt-1 text-[11px] text-inkMuted">
              Workspace key <code className="rounded bg-sand px-1 py-0.5">safesafar.demo.v1</code> · {hydrated ? "loaded in this browser" : "loading…"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {state.signedIn ? (
              <Button variant="secondary" icon="logout" onClick={handleSignOut}>Sign out (simulated)</Button>
            ) : (
              <Button icon="login" href="/login">Simulated sign in</Button>
            )}
          </div>
        </div>
        {signOutNotice && !state.signedIn && (
          <div className="relative mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-marigold/30 bg-marigold-soft/70 px-3.5 py-2.5 text-[13px] text-ink" role="status">
            <Icon name="info" className="h-4 w-4 shrink-0 text-marigold-deep" />
            <span>You are signed out of the simulated session. Your browser data is still here.</span>
            <Link href="/login" className="font-semibold text-teal underline underline-offset-2">Sign back in</Link>
          </div>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Edit profile */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4">
            <p className="safar-kicker mb-1">Profile</p>
            <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Edit your simulated profile</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
              These details are used in confirmation messages, review notes, and audit rows inside the demo.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Display name" htmlFor="account-name" required>
              <TextInput id="account-name" value={name} onChange={(event) => setName(event.target.value.slice(0, 60))} placeholder="Ayesha Khan" />
            </Field>
            <Field label="Email (fictional)" htmlFor="account-email" required hint="Any email-shaped value works; nothing is sent.">
              <TextInput id="account-email" type="email" value={email} onChange={(event) => setEmail(event.target.value.slice(0, 80))} placeholder="ayesha@demo.safesafar.pk" />
            </Field>
            <Field label="District" htmlFor="account-city" required>
              <SelectInput id="account-city" value={cityCode} onChange={(event) => setCityCode(event.target.value)}>
                {universe.districts.map((d) => (
                  <option key={d.code} value={d.code}>{d.label}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Simulated role" htmlFor="account-role" required hint="Changes which demo screens you can open.">
              <SelectInput id="account-role" value={role} onChange={(event) => setRole(event.target.value as Role)}>
                <option value="resident">Resident</option>
                <option value="officer">Officer</option>
                <option value="admin">Admin</option>
              </SelectInput>
            </Field>
          </div>

          {formError && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-rose-deep" role="alert">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
            </p>
          )}
          {saved && (
            <p className="mt-4 flex items-start gap-2 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-leaf" role="status">
              <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" /> Profile saved in this browser workspace. Nothing was sent anywhere.
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line/70 pt-4">
            <Button icon="check" onClick={saveProfile}>Save profile</Button>
            <Button variant="ghost" onClick={() => router.push("/")}>Back to dashboard</Button>
          </div>
        </Card>

        {/* Statistics */}
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Workspace</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">What&apos;s in your browser</h2>
              </div>
              <SyntheticBadge label="Local only" />
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-tile border border-line bg-paper/70 p-3">
                  <Icon name={stat.icon} className="h-4 w-4 text-teal" />
                  <p className="mt-1.5 font-display text-2xl font-semibold leading-none text-ink">{stat.value}</p>
                  <p className="mt-1 text-[11px] leading-snug text-inkMuted">{stat.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" href="/my-reports" icon="file">My reports</Button>
              <Button size="sm" variant="secondary" href="/my-assistance" icon="clipboard">My assistance</Button>
              <Button size="sm" variant="secondary" href="/settings" icon="refresh">Reset demo</Button>
            </div>
            {state.audit[0] && (
              <p className="mt-3 text-[11px] text-inkMuted">Latest simulated activity: {formatDateTime(state.audit[0].at)} — {state.audit[0].action}</p>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <p className="safar-kicker mb-1">Quick switch</p>
            <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Try another workspace role</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
              One click changes the simulated role. You can also sign in as a different demo persona from the login screen.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {ROLE_CAPABILITIES.map((item) => {
                const active = state.signedIn && state.profile.role === item.role;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => quickRole(item.role)}
                    aria-pressed={active}
                    className={`flex flex-col items-start gap-1.5 rounded-tile border p-3 text-left transition ${
                      active ? "border-emerald bg-emerald text-paper shadow-[0_10px_22px_rgba(14,77,58,0.22)]" : "border-line bg-white/70 hover:border-emerald/35"
                    }`}
                  >
                    <span className={`grid h-8 w-8 place-items-center rounded-lg ${active ? "bg-white/15 text-marigold" : "bg-sand text-inkSoft"}`}>
                      <Icon name={item.icon} className="h-4 w-4" />
                    </span>
                    <span className={`text-sm font-semibold ${active ? "text-paper" : "text-ink"}`}>{ROLE_LABELS[item.role]}</span>
                    <span className={`text-[10.5px] leading-snug ${active ? "text-paper/75" : "text-inkMuted"}`}>
                      {active ? "Current simulated role" : "Switch to this role"}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Role capability matrix */}
      <section className="mt-6">
        <div className="mb-4">
          <p className="safar-kicker mb-1">Role locks</p>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">What each simulated role can open</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {ROLE_CAPABILITIES.map((item) => (
            <Card key={item.role} className="p-5">
              <div className="flex items-center gap-3">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${item.role === "resident" ? "bg-emerald-soft text-emerald" : item.role === "officer" ? "bg-teal-soft text-teal" : "bg-rose-soft text-rose-deep"}`}>
                  <Icon name={item.icon} className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-semibold text-ink">{ROLE_LABELS[item.role]}</h3>
                  <p className="text-[11px] text-inkMuted">{item.role === "resident" ? "Public app screens" : item.role === "officer" ? "Adds /officer workspace" : "Adds /admin console"}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-[13px] leading-relaxed text-inkSoft">
                {item.can.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-leaf" /> {line}
                  </li>
                ))}
              </ul>
              <div className="mt-4 rounded-xl border border-line/80 bg-paper/70 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Locked in this role</p>
                <ul className="mt-1.5 space-y-1 text-[12px] leading-snug text-inkMuted">
                  {item.cannot.map((line) => (
                    <li key={line} className="flex items-start gap-1.5">
                      <Icon name="lock" className="mt-0.5 h-3 w-3 shrink-0" /> {line}
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <InlineNote tone="teal" icon="shield" className="mt-6">
        <strong>Roles here are a demonstration, not security.</strong> Locks are enforced only in the browser UI so you can
        rehearse each workspace. There is no backend, no credential check, and no real data to protect.{" "}
        <Link href="/data-methodology" className="font-semibold underline underline-offset-2">Read the methodology</Link>.
      </InlineNote>
    </div>
  );
}
