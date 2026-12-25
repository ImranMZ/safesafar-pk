"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  InlineNote,
  Modal,
  PageHeader,
  SelectInput,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
  TextInput,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { SHIFT_LABELS, TEAM_ROLE_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/catalog";
import type { TeamMember } from "@/lib/demo/types";
import type { PatrolUnit } from "@/lib/synthetic/types";

type TeamRole = TeamMember["role"];
type FilterKey = "all" | TeamRole;

const TEAM_ROLES: TeamRole[] = ["admin", "moderator", "officer", "resident"];

const ROLE_TONE: Record<TeamRole, "rose" | "teal" | "emerald" | "sand"> = {
  admin: "rose",
  moderator: "teal",
  officer: "emerald",
  resident: "sand",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AdminTeamPage() {
  const universe = useUniverse();
  const { state, addTeamMember, updateTeamRole, removeTeamMember, addNotification } = useDemo();

  const [filter, setFilter] = useState<FilterKey>("all");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("resident");
  const [cityCode, setCityCode] = useState<string>(state.profile.city_code);
  const [unitId, setUnitId] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<TeamMember | null>(null);

  const districtByCode = useMemo(() => new Map(universe.districts.map((d) => [d.code, d])), [universe.districts]);
  const unitById = useMemo(() => new Map(universe.patrolUnits.map((u) => [u.id, u])), [universe.patrolUnits]);

  const unitByDistrict = useMemo(() => {
    const unitsByCode = new Map<string, PatrolUnit[]>();
    for (const unit of universe.patrolUnits) {
      const list = unitsByCode.get(unit.city_code) ?? [];
      list.push(unit);
      unitsByCode.set(unit.city_code, list);
    }
    return universe.districts
      .map((district) => ({ district, units: unitsByCode.get(district.code) ?? [] }))
      .filter((group) => group.units.length > 0);
  }, [universe.patrolUnits, universe.districts]);

  const counts = useMemo(() => {
    const base: Record<FilterKey, number> = { all: state.team.length, admin: 0, moderator: 0, officer: 0, resident: 0 };
    for (const member of state.team) base[member.role] += 1;
    return base;
  }, [state.team]);

  const filtered = useMemo(() => {
    const list = filter === "all" ? state.team : state.team.filter((member) => member.role === filter);
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [state.team, filter]);

  const officerCount = counts.officer;
  const assignedUnitIds = new Set(state.team.filter((m) => m.role === "officer" && m.unit_id).map((m) => m.unit_id));

  const resetForm = () => {
    setName("");
    setEmail("");
    setRole("resident");
    setUnitId("");
    setFormError(null);
  };

  const submitMember = () => {
    setSuccess(null);
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 3) {
      setFormError("Enter a fictional display name with at least 3 characters.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError("Enter an email-shaped value such as name@demo.safesafar.pk. Nothing is sent.");
      return;
    }
    if (state.team.some((member) => member.email.toLowerCase() === trimmedEmail)) {
      setFormError("A fictional team member with that email already exists in this workspace.");
      return;
    }
    if (!districtByCode.has(cityCode)) {
      setFormError("Choose a Punjab district for the team member.");
      return;
    }
    addTeamMember({
      name: trimmedName.includes("demo") ? trimmedName : `${trimmedName} (demo)`,
      email: trimmedEmail,
      role,
      city_code: cityCode,
      unit_id: role === "officer" && unitId ? unitId : null,
    });
    addNotification({
      title: "Team member added (simulated)",
      message: `${trimmedName} was added to the fictional team as ${TEAM_ROLE_LABELS[role]}. No invitation was sent.`,
      kind: "system",
    });
    setSuccess(`${trimmedName} was added to the simulated team as ${TEAM_ROLE_LABELS[role]}. No email or invitation was sent.`);
    resetForm();
  };

  const changeRole = (member: TeamMember, nextRole: TeamRole) => {
    const fallbackUnit =
      nextRole === "officer" ? member.unit_id ?? universe.patrolUnits.find((u) => u.city_code === member.city_code)?.id ?? universe.patrolUnits[0].id : null;
    updateTeamRole(member.id, nextRole, fallbackUnit);
    setSuccess(`${member.name} is now ${TEAM_ROLE_LABELS[nextRole]} in the simulated team.`);
  };

  const changeUnit = (member: TeamMember, nextUnitId: string) => {
    updateTeamRole(member.id, member.role, nextUnitId || null);
    setSuccess(`${member.name} linked to ${nextUnitId ? unitById.get(nextUnitId)?.call_sign ?? nextUnitId : "no unit"}.`);
  };

  const confirmRemove = () => {
    if (!pendingRemove) return;
    const target = pendingRemove;
    removeTeamMember(target.id);
    addNotification({
      title: "Team member removed (simulated)",
      message: `${target.name} was removed from the fictional team in this browser workspace.`,
      kind: "system",
    });
    setSuccess(`${target.name} was removed from the simulated team.`);
    setPendingRemove(null);
  };

  return (
    <div>
      <PageHeader
        kicker="Admin console · Team"
        title="Team"
        urdu="ٹیم"
        description="Manage a fictional roster of admins, moderators, officers, and residents to rehearse how roles appear in the demo. Seeded examples carry a “(demo)” suffix, and every change is stored only in this browser."
        icon="users"
        actions={
          <Button href="/account" size="sm" variant="secondary" icon="users">
            Account &amp; role
          </Button>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Team members are fictional placeholder personas. Adding, editing, or removing them never creates a real account, sends an invitation, or changes access anywhere outside this browser."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Team members" value={state.team.length} hint="Including seeded fictional personas" icon="users" tone="emerald" />
        <StatCard label="Admins & moderators" value={counts.admin + counts.moderator} hint="Demo workspace stewards" icon="sliders" tone="rose" delay={0.05} />
        <StatCard label="Officers" value={officerCount} hint={`${assignedUnitIds.size} of ${universe.patrolUnits.length} synthetic units linked`} icon="shield" tone="teal" delay={0.1} />
        <StatCard label="Residents" value={counts.resident} hint="Fictional community members" icon="home" tone="marigold" delay={0.15} />
      </div>

      {success && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-leaf" role="status">
          <span className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" /> {success}
          </span>
          <button type="button" onClick={() => setSuccess(null)} aria-label="Dismiss message" className="opacity-70 hover:opacity-100">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        {/* Add member */}
        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Add a fictional member</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">New team persona</h2>
              </div>
              <SyntheticBadge label="No invite sent" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Display name" htmlFor="team-name" required>
                <TextInput
                  id="team-name"
                  value={name}
                  onChange={(event) => setName(event.target.value.slice(0, 50))}
                  placeholder="e.g. Zara Malik"
                  autoComplete="off"
                />
              </Field>
              <Field label="Email (fictional)" htmlFor="team-email" required hint="Must be unique in this workspace.">
                <TextInput
                  id="team-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value.slice(0, 80))}
                  placeholder="zara@demo.safesafar.pk"
                  autoComplete="off"
                />
              </Field>
              <Field label="Role" htmlFor="team-role" required>
                <SelectInput
                  id="team-role"
                  value={role}
                  onChange={(event) => {
                    const next = event.target.value as TeamRole;
                    setRole(next);
                    if (next === "officer" && !unitId) setUnitId(universe.patrolUnits[0].id);
                  }}
                >
                  {TEAM_ROLES.map((item) => (
                    <option key={item} value={item}>
                      {TEAM_ROLE_LABELS[item]}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="District" htmlFor="team-city" required>
                <SelectInput id="team-city" value={cityCode} onChange={(event) => setCityCode(event.target.value)}>
                  {universe.districts.map((district) => (
                    <option key={district.code} value={district.code}>
                      {district.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              {role === "officer" && (
                <Field label="Synthetic patrol unit" htmlFor="team-unit" className="sm:col-span-2" hint="Only used to rehearse the patrol roster display.">
                  <SelectInput id="team-unit" value={unitId || universe.patrolUnits[0].id} onChange={(event) => setUnitId(event.target.value)}>
                    {unitByDistrict.map(({ district, units }) => (
                      <optgroup key={district.code} label={district.label}>
                        {units.map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            {unit.call_sign} · {VEHICLE_TYPE_LABELS[unit.vehicle_type]} · {unit.vehicle} · {SHIFT_LABELS[unit.shift]} shift
                            {unit.corridor_code ? ` · ${unit.corridor_code}` : ""}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </SelectInput>
                </Field>
              )}
            </div>

            {formError && (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-rose-deep" role="alert">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2 border-t border-line/70 pt-4">
              <Button icon="plus" onClick={submitMember}>
                Add fictional member
              </Button>
              <Button variant="ghost" onClick={resetForm}>
                Clear form
              </Button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Names are stored with a “(demo)” suffix if you do not add one. Use fictional details only — do not enter real people&apos;s
              information.
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink">How simulated roles work</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-inkSoft">
              {[
                "This roster is a rehearsal prop for the admin console; it is not a list of login identities.",
                "Your own workspace role is changed from Account & role or Settings, not from this page.",
                "Every add, role change, unit link, or removal writes one row to the simulated audit log.",
                "Resetting the demo from Settings restores the six seeded fictional team members.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-leaf" /> {line}
                </li>
              ))}
            </ul>
            <InlineNote tone="teal" icon="info" className="mt-4">
              Looking for the patrol shift board? Open{" "}
              <a href="/admin/patrol" className="font-semibold underline underline-offset-2">
                Admin → Patrol board
              </a>
              .
            </InlineNote>
          </Card>
        </div>

        {/* Roster */}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Fictional roster</h2>
              <p className="text-[11.5px] text-inkMuted">Change a role or patrol unit inline. All edits are browser-only.</p>
            </div>
            <Badge tone="teal" icon="eye">
              {filtered.length} shown
            </Badge>
          </div>
          <div className="border-b border-line/70 px-4 py-3 sm:px-5">
            <Tabs<FilterKey>
              size="sm"
              value={filter}
              onChange={setFilter}
              items={[
                { key: "all", label: "All", count: counts.all },
                { key: "admin", label: "Admins", count: counts.admin },
                { key: "moderator", label: "Moderators", count: counts.moderator },
                { key: "officer", label: "Officers", count: counts.officer },
                { key: "resident", label: "Residents", count: counts.resident },
              ]}
            />
          </div>

          {filtered.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon="users"
                title="No team members in this role"
                description="Add a fictional persona on the left, or switch to All to see the full seeded roster."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setFilter("all")}>
                    Show all members
                  </Button>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-line/60">
              {filtered.map((member) => {
                const district = districtByCode.get(member.city_code);
                const unit = member.unit_id ? unitById.get(member.unit_id) : null;
                return (
                  <li key={member.id} className="px-4 py-4 sm:px-5">
                    <div className="flex flex-wrap items-start gap-3">
                      <span
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl font-display text-base font-semibold ${
                          member.role === "admin"
                            ? "bg-rose-soft text-rose-deep"
                            : member.role === "moderator"
                              ? "bg-teal-soft text-teal"
                              : member.role === "officer"
                                ? "bg-emerald text-paper"
                                : "bg-sand text-inkSoft"
                        }`}
                      >
                        {member.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14px] font-semibold text-ink">{member.name}</span>
                          <Badge tone={ROLE_TONE[member.role]} dot>
                            {TEAM_ROLE_LABELS[member.role]}
                          </Badge>
                          <SyntheticBadge label="Demo" />
                        </div>
                        <p className="mt-0.5 break-all text-xs text-inkMuted">{member.email}</p>
                        <p className="mt-0.5 text-[11px] text-inkMuted">
                          {district?.label ?? member.city_code}, Punjab
                          {member.role === "officer" ? ` · ${unit ? `${unit.call_sign} (${VEHICLE_TYPE_LABELS[unit.vehicle_type]}, ${SHIFT_LABELS[unit.shift]} shift)` : "No unit linked"}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingRemove(member)}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-white text-inkMuted transition hover:border-rose/35 hover:text-rose"
                        aria-label={`Remove ${member.name} from the simulated team`}
                      >
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <label className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                        <span className="w-12 shrink-0">Role</span>
                        <SelectInput
                          value={member.role}
                          onChange={(event) => changeRole(member, event.target.value as TeamRole)}
                          className="!py-1.5 !text-xs"
                          aria-label={`Role for ${member.name}`}
                        >
                          {TEAM_ROLES.map((item) => (
                            <option key={item} value={item}>
                              {TEAM_ROLE_LABELS[item]}
                            </option>
                          ))}
                        </SelectInput>
                      </label>
                      {member.role === "officer" ? (
                        <label className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-inkMuted">
                          <span className="w-12 shrink-0">Unit</span>
                          <SelectInput
                            value={member.unit_id ?? ""}
                            onChange={(event) => changeUnit(member, event.target.value)}
                            className="!py-1.5 !text-xs"
                            aria-label={`Patrol unit for ${member.name}`}
                          >
                            <option value="">No unit</option>
                            {unitByDistrict.map(({ district, units }) => (
                              <optgroup key={district.code} label={district.label}>
                                {units.map((item) => (
                                  <option key={item.id} value={item.id}>
                                    {item.call_sign} · {VEHICLE_TYPE_LABELS[item.vehicle_type]} · {SHIFT_LABELS[item.shift]} shift
                                    {item.corridor_code ? ` · ${item.corridor_code}` : ""}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </SelectInput>
                        </label>
                      ) : (
                        <p className="self-center text-[11px] text-inkMuted">
                          {TEAM_ROLE_LABELS[member.role]} persona · no patrol unit needed
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted sm:px-5">
            <span>Changes appear immediately in the audit log</span>
            <a href="/admin/audit" className="font-semibold text-teal hover:underline">
              Open audit log →
            </a>
          </div>
        </Card>
      </div>

      <Modal
        open={Boolean(pendingRemove)}
        onClose={() => setPendingRemove(null)}
        title="Remove this fictional team member?"
        description="This only updates the browser-only demo roster. No real account or invitation exists."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingRemove(null)}>
              Cancel
            </Button>
            <Button variant="danger" icon="trash" onClick={confirmRemove}>
              Remove member
            </Button>
          </>
        }
      >
        {pendingRemove && (
          <div className="rounded-tile border border-line bg-paper/70 p-4">
            <p className="text-sm font-semibold text-ink">{pendingRemove.name}</p>
            <p className="mt-0.5 break-all text-xs text-inkMuted">{pendingRemove.email}</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-inkSoft">
              Role: {TEAM_ROLE_LABELS[pendingRemove.role]} · {districtByCode.get(pendingRemove.city_code)?.label ?? pendingRemove.city_code}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
