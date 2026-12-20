"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapMarker } from "@/components/map/map-view";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  Field,
  InlineNote,
  PageHeader,
  SelectInput,
  SuccessCheck,
  SyntheticBadge,
  SyntheticNotice,
  TextArea,
  TextInput,
  Toggle,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { PUBLIC_HELPLINES, REPORT_CATEGORIES, REPORT_CATEGORY_LABELS } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import type { ReportCategory } from "@/lib/demo/types";

const CATEGORY_ICON: Record<ReportCategory, IconName> = {
  harassment: "shield",
  theft: "lock",
  assault: "alert",
  suspicious_activity: "eye",
  road_hazard: "route",
  infrastructure: "building",
  other: "help",
};

const STEPS = [
  { n: 1, label: "Category", hint: "What kind of fictional observation?" },
  { n: 2, label: "Location", hint: "Where in the demo map?" },
  { n: 3, label: "Details", hint: "Describe and review" },
];

const PROTECTIVE_CATEGORIES: ReportCategory[] = ["harassment", "assault"];

export default function ReportPage() {
  const universe = useUniverse();
  const { state, submitReport } = useDemo();

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [sensitive, setSensitive] = useState(false);
  const [districtCode, setDistrictCode] = useState(state.profile.city_code || "LHR");
  const [zone, setZone] = useState("DEMO-AREA-02");
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [description, setDescription] = useState("");
  const [occurredDate, setOccurredDate] = useState("");
  const [evidence, setEvidence] = useState<{ name: string; type: string; size: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const district = universe.districts.find((d) => d.code === districtCode) ?? universe.districts[0];
  const pin = position ?? { lat: district.lat, lng: district.lng };
  const today = new Date().toISOString().slice(0, 10);

  const markers = useMemo<MapMarker[]>(
    () => [
      {
        id: "report-pin",
        lat: pin.lat,
        lng: pin.lng,
        glyph: category ? (CATEGORY_ICON[category] === "route" ? "!" : CATEGORY_ICON[category] === "building" ? "P" : "C") : "?",
        tone: sensitive ? "rose" : "emerald",
        pulse: true,
        zIndexOffset: 700,
        popup: {
          title: "Demo observation point",
          meta: "Synthetic location selected in your browser",
          body: "Click the map to reposition this fictional observation. Your real location is never requested.",
          note: "Not a real incident or location.",
        },
      },
    ],
    [pin.lat, pin.lng, category, sensitive],
  );

  const reset = () => {
    setStep(1);
    setCategory(null);
    setSensitive(false);
    setDistrictCode(state.profile.city_code || "LHR");
    setZone("DEMO-AREA-02");
    setPosition(null);
    setDescription("");
    setOccurredDate("");
    setEvidence(null);
    setError(null);
    setSubmittedId(null);
  };

  const chooseCategory = (key: ReportCategory) => {
    setCategory(key);
    setSensitive(PROTECTIVE_CATEGORIES.includes(key));
    setError(null);
  };

  const goNext = () => {
    setError(null);
    if (step === 1) {
      if (!category) {
        setError("Choose the category that best fits your fictional observation.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      const trimmed = zone.trim();
      if (!/^DEMO-AREA-\d{2}$/i.test(trimmed)) {
        setError("Use a fictional zone label in the form DEMO-AREA-01 to DEMO-AREA-04. Do not enter a real address.");
        return;
      }
      setZone(trimmed.toUpperCase());
      setStep(3);
    }
  };

  const submit = () => {
    if (!category) return;
    if (!state.signedIn) {
      setError("Sign in to the simulated workspace before saving an observation. No real account is needed.");
      return;
    }
    const text = description.trim();
    if (text.length < 20) {
      setError("Add a little more fictional detail — at least 20 characters.");
      return;
    }
    if (/\b\d{10,}\b/.test(text) || /[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) {
      setError("Remove phone numbers and email addresses. This demo workspace must not store real personal details.");
      return;
    }
    if (occurredDate && occurredDate > today) {
      setError("The fictional observation date cannot be in the future.");
      return;
    }
    const id = submitReport({
      author_name: state.profile.name,
      category,
      description: text,
      latitude: pin.lat,
      longitude: pin.lng,
      city_code: district.code,
      city_label: district.label,
      zone: zone.trim().toUpperCase(),
      occurred_at: occurredDate ? new Date(`${occurredDate}T12:00:00+05:00`).toISOString() : null,
      sensitive,
      evidence,
    });
    setError(null);
    setSubmittedId(id);
  };

  if (submittedId) {
    return (
      <div>
        <PageHeader
          kicker="Report · Simulated submission"
          title="Report an observation"
          urdu="مشاہدہ درج کریں"
          description="Share a fictional community observation into your browser-only moderation queue."
          icon="plus"
        />
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <SuccessCheck className="mx-auto mb-4 h-16 w-16" label="Observation saved" />
          <p className="safar-kicker mb-1 justify-center">Pending simulated moderation</p>
          <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-ink">Observation saved to your browser</h2>
          <p className="mt-2 text-sm leading-relaxed text-inkSoft">
            Reference <strong className="font-semibold text-ink">{submittedId}</strong> is now in the demo moderation queue. It is{" "}
            <strong className="font-semibold text-ink">not published on the safety map</strong> until a simulated moderator
            approves it. No authority, hotline, or third party received anything.
          </p>
          <div className="mx-auto mt-5 max-w-md rounded-tile border border-line bg-paper/75 p-4 text-left">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-inkMuted">Submitted summary</p>
            <dl className="mt-2 grid gap-1.5 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-inkSoft">Category</dt><dd className="font-semibold text-ink">{category ? REPORT_CATEGORY_LABELS[category] : ""}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkSoft">Demo location</dt><dd className="font-semibold text-ink">{zone}, {district.label}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkSoft">Sensitive handling</dt><dd className="font-semibold text-ink">{sensitive ? "Requested" : "Standard demo"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkSoft">Submitted</dt><dd className="font-semibold text-ink">{formatDateTime(new Date().toISOString())}</dd></div>
            </dl>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button href="/my-reports" icon="file">View my reports</Button>
            <Button href="/admin/reports" variant="secondary" icon="clipboard">Open simulated moderation queue</Button>
            <Button variant="ghost" icon="plus" onClick={reset}>Submit another demo</Button>
          </div>
          <InlineNote tone="marigold" icon="phone" className="mt-6 text-left">
            This submission is fiction and cannot summon help. For a real emergency call {PUBLIC_HELPLINES.map((line) => `${line.label} ${line.number}`).join(", ")}.
          </InlineNote>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        kicker="Community observations · Simulated reporting"
        title="Report an observation"
        urdu="مشاہدہ درج کریں"
        description="Add a clearly-fictional observation to practise a calm, consent-aware reporting flow. It stays in your browser, goes to a simulated moderation queue, and never reaches authorities or other users."
        icon="plus"
        actions={<Button href="/my-reports" size="sm" variant="secondary" icon="file">My reports</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="Do not enter real incidents, real people, or real addresses. SafeSafar does not receive reports, notify police, or publish anything. If someone is in danger, call Rescue 1122, Police 15, or Edhi 115 now."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card className="overflow-hidden">
          {/* Stepper */}
          <div className="border-b border-line/70 bg-white/55 px-5 py-4 sm:px-6">
            <ol className="grid grid-cols-3 gap-2">
              {STEPS.map((item) => {
                const active = step === item.n;
                const done = step > item.n;
                return (
                  <li key={item.n} aria-current={active ? "step" : undefined}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.n < step) {
                          setStep(item.n);
                          setError(null);
                        }
                      }}
                      disabled={item.n > step}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${
                        active ? "border-emerald bg-emerald-soft/70" : done ? "border-leaf/25 bg-leaf-soft/45" : "border-line bg-white/50 opacity-70"
                      }`}
                    >
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                        done ? "bg-leaf text-white" : active ? "bg-emerald text-paper" : "bg-sand text-inkMuted"
                      }`}>
                        {done ? <Icon name="check" className="h-3.5 w-3.5" /> : item.n}
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate text-xs font-semibold ${active || done ? "text-ink" : "text-inkMuted"}`}>{item.label}</span>
                        <span className="hidden truncate text-[10px] text-inkMuted sm:block">{item.hint}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="p-5 sm:p-6">
            {step === 1 && (
              <div>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">What kind of fictional observation is it?</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                  Choose a category. These describe synthetic scenarios only; a real product would need careful category,
                  consent, and moderation design, not a simple crime list.
                </p>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {REPORT_CATEGORIES.map((item) => {
                    const active = category === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => chooseCategory(item.key)}
                        className={`flex items-start gap-3 rounded-tile border p-3.5 text-left transition ${
                          active ? "border-emerald bg-emerald-soft/65 shadow-soft" : "border-line bg-white/65 hover:border-emerald/30 hover:bg-white"
                        }`}
                      >
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${active ? "bg-emerald text-paper" : "bg-sand text-inkSoft"}`}>
                          <Icon name={CATEGORY_ICON[item.key]} className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
                            {item.label}
                            {PROTECTIVE_CATEGORIES.includes(item.key) && <span className="rounded-pill bg-rose-soft px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-deep">Sensitive option</span>}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-inkMuted">{item.hint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {category && PROTECTIVE_CATEGORIES.includes(category) && (
                  <InlineNote tone="rose" icon="shield" className="mt-4">
                    <strong>Sensitive handling requested.</strong> In this demo, sensitive observations are flagged for gentler
                    review. Do not share identifying details about yourself or anyone else.
                  </InlineNote>
                )}
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Where on the demo map?</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                  Pick a Punjab district, use a fictional zone label, and click the map to place a synthetic point. No GPS
                  access is requested.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="District (context only)" htmlFor="report-district">
                    <SelectInput
                      id="report-district"
                      value={districtCode}
                      onChange={(event) => {
                        setDistrictCode(event.target.value);
                        setPosition(null);
                      }}
                    >
                      {universe.districts.map((d) => (
                        <option key={d.code} value={d.code}>{d.label}</option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Fictional zone label" htmlFor="report-zone" required hint="Format: DEMO-AREA-01 to DEMO-AREA-04. Not a real street or address.">
                    <TextInput
                      id="report-zone"
                      value={zone}
                      onChange={(event) => setZone(event.target.value.slice(0, 14).toUpperCase())}
                      placeholder="DEMO-AREA-02"
                    />
                  </Field>
                </div>

                <div className="mt-4 overflow-hidden rounded-tile border border-line">
                  <div className="h-[300px] w-full">
                    <MapView
                      center={[pin.lat, pin.lng]}
                      zoom={12}
                      viewKey={`report-${districtCode}-${pin.lat.toFixed(3)}-${pin.lng.toFixed(3)}`}
                      boundsKey={`report-${districtCode}`}
                      markers={markers}
                      className="h-full w-full"
                      onMapClick={(point) => setPosition(point)}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/70 px-3.5 py-2.5 text-[11px] text-inkMuted">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon name="pin" className="h-3.5 w-3.5 text-emerald" />
                      Demo point: {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
                    </span>
                    <span>Click the map to move the synthetic pin</span>
                  </div>
                </div>
                <InlineNote tone="teal" icon="info" className="mt-4">
                  The point sits near a district centre or wherever you click. It is stored as a fictional demo observation
                  and is never interpreted as a real incident location.
                </InlineNote>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Describe the fictional scenario</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                  Enough detail for a demo moderator to understand the scenario — without any real names, phone numbers,
                  email addresses, or sensitive personal details.
                </p>

                <div className="mt-4">
                  <Field
                    label="What happened in this fictional scenario?"
                    htmlFor="report-description"
                    required
                    hint={`${description.trim().length} / 700 characters · minimum 20. Fictional details only.`}
                  >
                    <TextArea
                      id="report-description"
                      value={description}
                      onChange={(event) => setDescription(event.target.value.slice(0, 700))}
                      placeholder="Example: In this fictional scenario, a streetlight near a demo crossing is out during the evening window. Generated for testing the mock moderation flow."
                    />
                  </Field>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Fictional date (optional)" htmlFor="report-date" hint="Leave empty if unsure — this is synthetic context.">
                    <TextInput
                      id="report-date"
                      type="date"
                      value={occurredDate}
                      max={today}
                      onChange={(event) => setOccurredDate(event.target.value)}
                    />
                  </Field>
                  <div className="rounded-tile border border-line bg-paper/70 p-3.5">
                    <Toggle
                      checked={sensitive}
                      onChange={setSensitive}
                      label="Mark as sensitive demo observation"
                      description="Hides identifying detail in lists and flags the item for careful simulated review."
                    />
                  </div>
                </div>

                <div className="mt-4 rounded-tile border border-dashed border-line bg-white/55 p-4">
                  <p className="safar-label mb-1 flex items-center gap-1.5">
                    <Icon name="file" className="h-3.5 w-3.5" /> Simulated evidence metadata (optional)
                  </p>
                  <p className="mb-2.5 text-xs leading-relaxed text-inkSoft">
                    Pick a file only to simulate an attachment record. The file is <strong>never uploaded, read, or stored</strong> —
                    only its name, type, and size are saved in your browser workspace.
                  </p>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    aria-label="Choose a file to simulate evidence metadata"
                    className="block w-full cursor-pointer rounded-xl border border-line bg-paper text-xs text-inkSoft file:mr-3 file:cursor-pointer file:rounded-l-xl file:border-0 file:bg-emerald file:px-3.5 file:py-2.5 file:text-xs file:font-semibold file:text-paper"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      setEvidence({ name: file.name.slice(0, 120), type: file.type || "application/octet-stream", size: file.size });
                      event.target.value = "";
                    }}
                  />
                  {evidence && (
                    <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-leaf/25 bg-leaf-soft/60 px-3 py-2.5">
                      <Icon name="file" className="h-4 w-4 shrink-0 text-leaf" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-ink">{evidence.name}</p>
                        <p className="text-[11px] text-inkMuted">
                          {(evidence.size / 1024).toFixed(1)} KB · {evidence.type} · metadata only, no upload
                        </p>
                      </div>
                      <button type="button" onClick={() => setEvidence(null)} className="text-[11px] font-semibold text-rose hover:underline">
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {/* Review summary */}
                <div className="mt-5 rounded-tile border border-emerald/20 bg-emerald-soft/40 p-4">
                  <p className="safar-kicker mb-2">Review before saving</p>
                  <dl className="grid gap-2 text-[13px] sm:grid-cols-2">
                    <div className="flex justify-between gap-3 sm:block">
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Category</dt>
                      <dd className="font-semibold text-ink">{category ? REPORT_CATEGORY_LABELS[category] : "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3 sm:block">
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Demo location</dt>
                      <dd className="font-semibold text-ink">{zone}, {district.label} ({pin.lat.toFixed(2)}, {pin.lng.toFixed(2)})</dd>
                    </div>
                    <div className="flex justify-between gap-3 sm:block">
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Sensitive flag</dt>
                      <dd className="font-semibold text-ink">{sensitive ? "Yes — gentler simulated review" : "No"}</dd>
                    </div>
                    <div className="flex justify-between gap-3 sm:block">
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Evidence</dt>
                      <dd className="font-semibold text-ink">{evidence ? `${evidence.name} (metadata only)` : "None"}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}

            {error && (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-rose-deep" role="alert">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-5">
              {step > 1 ? (
                <Button variant="secondary" icon="chevronLeft" onClick={() => { setStep((s) => s - 1); setError(null); }}>
                  Back
                </Button>
              ) : (
                <span className="text-xs text-inkMuted">Step {step} of 3 · nothing leaves your browser</span>
              )}
              {step < 3 ? (
                <Button iconRight="arrowRight" onClick={goNext}>Continue</Button>
              ) : (
                <Button icon="send" onClick={submit} disabled={!state.signedIn}>Save simulated observation</Button>
              )}
            </div>
            {!state.signedIn && (
              <p className="mt-3 text-right text-xs text-inkSoft">
                <Link href="/login" className="font-semibold text-teal underline underline-offset-2">Sign in to the simulated workspace</Link>{" "}
                to save an observation.
              </p>
            )}
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="border-rose/20 bg-rose-soft/45 p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <Icon name="phone" className="h-5 w-5 text-rose-deep" /> In danger or witnessing an emergency?
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">
              Don&apos;t fill in a demo form. Call a real service now. SafeSafar is not monitored and cannot send help.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {PUBLIC_HELPLINES.map((line) => (
                <a key={line.number} href={`tel:${line.number}`} className="rounded-tile border border-line bg-white/85 p-3 text-center transition hover:border-rose/30">
                  <span className="block text-[11px] font-semibold text-inkMuted">{line.label}</span>
                  <span className="mt-0.5 block font-display text-2xl font-semibold text-rose-deep">{line.number}</span>
                </a>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">What happens to this demo report?</h2>
              <SyntheticBadge />
            </div>
            <ol className="space-y-3.5">
              {[
                { icon: "file" as IconName, title: "Saved as pending", body: "Added to your local workspace with a demo reference. Only metadata for any chosen file is stored." },
                { icon: "clock" as IconName, title: "Waits for simulated moderation", body: "It does not appear on the public map layer until an admin/moderator approves it in the demo console." },
                { icon: "check" as IconName, title: "Approved, needs info, or not approved", body: "A simulated reviewer sets a status and note. Every decision is logged in the demo audit trail." },
                { icon: "refresh" as IconName, title: "Reset whenever you like", body: "Settings → Reset demo removes your observations and restores the seeded fictional queue." },
              ].map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-soft text-emerald">
                    <Icon name={item.icon} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-inkSoft">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Safer reporting habits this demo models</h2>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-inkSoft">
              {[
                "Describe what was observed, not who you suspect.",
                "Never include names, phone numbers, or email addresses in a report description.",
                "Sensitive categories deserve extra privacy care and should not force a person to relive harm.",
                "A map point is an approximate context clue, not proof that anything happened there.",
                "No category, count, or map layer here is a safety score or prediction.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
                  {line}
                </li>
              ))}
            </ul>
            <Badge tone="marigold" className="mt-4">Demo guidance, not professional advice</Badge>
          </Card>
        </div>
      </div>
    </div>
  );
}
