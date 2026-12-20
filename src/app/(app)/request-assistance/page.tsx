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
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { ASSISTANCE_CATEGORIES } from "@/lib/catalog";
import { PUBLIC_HELPLINES } from "@/lib/catalog";
import type { AssistanceCategory } from "@/lib/demo/types";

const CATEGORY_ICON: Record<AssistanceCategory, IconName> = {
  medical: "heart",
  police: "shield",
  rescue: "alert",
  fire: "fire",
  safety_escort: "users",
  other: "help",
};

const QUICK_SAMPLES: { category: AssistanceCategory; label: string; description: string; zone: string }[] = [
  {
    category: "medical",
    label: "Medical guidance demo",
    description: "Fictional scenario: I need help finding the nearest hospital in the demo dataset. This is a practice request for the simulated workspace.",
    zone: "DEMO-AREA-02",
  },
  {
    category: "safety_escort",
    label: "Safe-walk escort demo",
    description: "Fictional scenario: I would like a safe-walk companion for a short route in the simulated demo area. No real location is involved.",
    zone: "DEMO-AREA-01",
  },
  {
    category: "rescue",
    label: "Rescue information demo",
    description: "Fictional scenario: I want to see how a rescue information request would appear in an officer queue. This is generated demo content only.",
    zone: "DEMO-AREA-03",
  },
];

export default function RequestAssistancePage() {
  const universe = useUniverse();
  const { state, requestAssistance } = useDemo();
  const [category, setCategory] = useState<AssistanceCategory>("medical");
  const [description, setDescription] = useState("");
  const [districtCode, setDistrictCode] = useState(state.profile.city_code || "LHR");
  const [zone, setZone] = useState("DEMO-AREA-02");
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const district = universe.districts.find((d) => d.code === districtCode) ?? universe.districts[0];
  const pin = position ?? { lat: district.lat, lng: district.lng };

  const markers = useMemo<MapMarker[]>(
    () => [
      {
        id: "assistance-pin",
        lat: pin.lat,
        lng: pin.lng,
        glyph: "?",
        tone: category === "medical" ? "rose" : category === "fire" ? "marigold" : category === "police" ? "sky" : "emerald",
        pulse: true,
        zIndexOffset: 600,
        popup: {
          title: "Approximate demo location",
          meta: "Selected in the simulated workspace",
          body: "Click the map to adjust this synthetic request point. It is stored only in this browser.",
          note: "Do not enter a real sensitive location in this demo.",
        },
      },
    ],
    [pin.lat, pin.lng, category],
  );

  const resetForm = () => {
    setCategory("medical");
    setDescription("");
    setDistrictCode(state.profile.city_code || "LHR");
    setZone("DEMO-AREA-02");
    setPosition(null);
    setError(null);
    setSubmittedId(null);
  };

  const submit = () => {
    if (!state.signedIn) {
      setError("Sign in to the simulated workspace first — no real account is needed.");
      return;
    }
    if (description.trim().length < 15) {
      setError("Describe the fictional scenario in at least 15 characters so the demo has enough context.");
      return;
    }
    if (zone.trim().length < 3) {
      setError("Enter a fictional zone label such as DEMO-AREA-02.");
      return;
    }
    if (/\b\d{10,}\b/.test(description) || /@/.test(description)) {
      setError("Please don’t include real phone numbers or email addresses. This is a simulated request.");
      return;
    }
    const id = requestAssistance({
      requester_name: state.profile.name,
      category,
      description: description.trim(),
      city_code: district.code,
      city_label: district.label,
      zone: zone.trim(),
      latitude: pin.lat,
      longitude: pin.lng,
    });
    setError(null);
    setSubmittedId(id);
  };

  if (!state.signedIn) {
    return (
      <div>
        <PageHeader kicker="Assistance · Simulated" title="Request assistance" urdu="مدد کی درخواست" description="Practise raising a consent-based, browser-only demo request and watch it move through a simulated officer queue." icon="heart" />
        <Card className="mx-auto max-w-xl p-8 text-center">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-marigold-soft text-marigold-deep">
            <Icon name="lock" className="h-6 w-6" />
          </span>
          <h2 className="font-display text-2xl font-semibold text-ink">Sign in to the simulated workspace</h2>
          <p className="mt-2 text-sm leading-relaxed text-inkSoft">
            Assistance requests are stored in your browser workspace, so you need a simulated session first. Choose any name
            and role — nothing is verified or sent anywhere.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Button href="/login" icon="login">Simulated sign in</Button>
            <Button href="/" variant="secondary">Back to dashboard</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        kicker="Assistance · Simulated request"
        title="Request assistance"
        urdu="مدد کی درخواست"
        description="Raise a practice request so you can see how it enters a demo officer queue, gets assigned to a synthetic patrol unit, and moves through a timeline. No real responder is contacted."
        icon="heart"
        actions={<Button href="/my-assistance" size="sm" variant="secondary" icon="clipboard">My assistance</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="This is not a dispatch service. SafeSafar does not contact police, rescue, medical, or fire services. In a real emergency call Rescue 1122, Police 15, or Edhi 115."
      />

      {submittedId ? (
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <SuccessCheck className="mx-auto mb-4 h-16 w-16" label="Simulated request created" />
          <p className="safar-kicker mb-1 justify-center">Saved in your browser only</p>
          <h2 className="font-display text-3xl font-semibold tracking-[-0.025em] text-ink">Simulated request created</h2>
          <p className="mt-2 text-sm leading-relaxed text-inkSoft">
            Reference <strong className="font-semibold text-ink">{submittedId}</strong> is now pending in your demo workspace.
            Nothing was dispatched. To see it move through assignment and resolution, switch to the{" "}
            <strong className="font-semibold text-ink">Officer</strong> simulated role and open the officer dashboard.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button href="/my-assistance" icon="clipboard">View my assistance</Button>
            <Button href="/officer" variant="secondary" icon="shield">Officer dashboard</Button>
            <Button variant="ghost" icon="plus" onClick={resetForm}>Submit another demo</Button>
          </div>
          <InlineNote tone="marigold" icon="phone" className="mt-6 text-left">
            Real emergency? Call <strong>Rescue 1122</strong>, <strong>Police 15</strong>, or <strong>Edhi 115</strong> now.
            SafeSafar cannot send help.
          </InlineNote>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Describe the fictional scenario</h2>
              <SyntheticBadge />
            </div>

            <p className="safar-label">Type of assistance</p>
            <div className="mb-4 grid gap-2 sm:grid-cols-2">
              {ASSISTANCE_CATEGORIES.map((item) => {
                const active = category === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(item.key)}
                    className={`flex items-start gap-2.5 rounded-tile border p-3 text-left transition ${
                      active ? "border-emerald bg-emerald-soft/65 shadow-soft" : "border-line bg-white/65 hover:border-emerald/30"
                    }`}
                  >
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${active ? "bg-emerald text-paper" : "bg-sand text-inkSoft"}`}>
                      <Icon name={CATEGORY_ICON[item.key]} className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block text-[13px] font-semibold text-ink">{item.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-inkMuted">{item.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <Field label="What is happening in the fictional scenario?" htmlFor="assistance-description" required hint={`${description.trim().length} / 600 characters · minimum 15. Use fictional details only.`}>
              <TextArea
                id="assistance-description"
                value={description}
                onChange={(event) => setDescription(event.target.value.slice(0, 600))}
                placeholder="Example: Fictional scenario — I need guidance locating a demo hospital in Multan for a short practice walkthrough."
              />
            </Field>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="District" htmlFor="assistance-district" required>
                <SelectInput
                  id="assistance-district"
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
              <Field label="Fictional zone label" htmlFor="assistance-zone" required hint="Use a demo label like DEMO-AREA-02 — not a real street address.">
                <TextInput id="assistance-zone" value={zone} onChange={(event) => setZone(event.target.value.slice(0, 40))} placeholder="DEMO-AREA-02" />
              </Field>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="safar-label mb-0">Approximate location on the demo map</p>
                <span className="text-[11px] text-inkMuted">
                  {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)} · click map to adjust
                </span>
              </div>
              <div className="h-[280px] overflow-hidden rounded-tile border border-line">
                <MapView
                  center={[pin.lat, pin.lng]}
                  zoom={districtCode === "ALL" ? 7 : 12}
                  viewKey={`assist-${districtCode}-${pin.lat.toFixed(3)}-${pin.lng.toFixed(3)}`}
                  boundsKey={`assist-${districtCode}`}
                  markers={markers}
                  className="h-full w-full"
                  onMapClick={(point) => setPosition(point)}
                />
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-inkMuted">
                The point starts at the district centre and can be moved by clicking the map. It is a synthetic demo position
                stored in localStorage — your real location is never requested.
              </p>
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">Quick fictional samples</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SAMPLES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setCategory(sample.category);
                      setDescription(sample.description);
                      setZone(sample.zone);
                    }}
                    className="rounded-pill border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold text-inkSoft transition hover:border-emerald/40 hover:text-emerald"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="mt-4 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3 py-2.5 text-[13px] font-medium text-rose-deep" role="alert">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button icon="send" onClick={submit}>Submit simulated request</Button>
              <Button variant="ghost" onClick={resetForm}>Clear form</Button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Submitting adds a fictional request to this browser, logs a demo notification and audit entry. It does not
              contact any person or emergency service.
            </p>
          </Card>

          <div className="space-y-5">
            <Card className="border-rose/20 bg-rose-soft/50 p-5">
              <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
                <Icon name="phone" className="h-5 w-5 text-rose-deep" /> Need real help right now?
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">
                Stop here and call a real service. SafeSafar is a synthetic workspace and cannot send responders.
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
              <p className="safar-kicker mb-1">What happens after you submit</p>
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">A browser-only rehearsal</h2>
              <ol className="mt-4 space-y-4">
                {[
                  { n: "1", title: "Saved as pending", body: "The request goes into your localStorage workspace, visible under My assistance and in the officer/admin queues." },
                  { n: "2", title: "Simulated officer accepts", body: "Switch to the Officer role and assign a synthetic patrol unit such as Safar-01. Nothing leaves your browser." },
                  { n: "3", title: "Status timeline updates", body: "Mark the unit en route, on scene, and resolved. Each change adds a timeline entry, demo notification, and audit row." },
                  { n: "4", title: "Reset whenever you like", body: "Settings → Reset demo restores the seeded workspace and removes every demo request you created." },
                ].map((step) => (
                  <li key={step.n} className="flex items-start gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald font-display text-xs font-semibold text-paper">{step.n}</span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{step.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-inkSoft">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4">
                <span className="text-xs text-inkMuted">Signed in as {state.profile.name}</span>
                <Badge tone="teal" dot>Simulated session</Badge>
              </div>
            </Card>

            <InlineNote tone="teal" icon="shield">
              Prefer to talk to a fictional contact first? Visit{" "}
              <Link href="/sos" className="font-semibold underline underline-offset-2">SOS &amp; trusted contacts</Link> to practise a consent-based share preview.
            </InlineNote>
          </div>
        </div>
      )}
    </div>
  );
}
