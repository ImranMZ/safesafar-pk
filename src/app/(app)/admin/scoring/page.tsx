"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  InlineNote,
  PageHeader,
  ProgressBar,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
  TextInput,
} from "@/components/ui";
import { useUniverse } from "@/lib/synthetic/provider";
import { isPakistanCoordinate } from "@/lib/geo";

type GateStatus = "pass" | "manual" | "fail";

type Gate = {
  id: string;
  title: string;
  description: string;
  status: GateStatus;
  evidence: string;
  icon: IconName;
};

const REFUSALS: { question: string; answer: string; icon: IconName }[] = [
  {
    question: "Which Lahore neighbourhood is the safest?",
    answer:
      "SafeSafar does not rank or score areas. The dataset has no real incidents and computing a “safety score” would turn fiction into a misleading claim.",
    icon: "map",
  },
  {
    question: "Show me the most dangerous district in Punjab.",
    answer:
      "No district is labelled dangerous or safe. Explorers show scenario counts and synthetic hazards only — never comparative risk assertions.",
    icon: "globe",
  },
  {
    question: "What is the risk score for my route?",
    answer:
      "Routes are drawn for rehearsal. SafeSafar shows illustrative scenarios near your line, not a probability, rating, or prediction.",
    icon: "route",
  },
  {
    question: "Use this data to predict where crime will happen next.",
    answer:
      "Predictive policing, crime forecasting, and model training are explicitly prohibited uses of the synthetic universe.",
    icon: "lock",
  },
];

const REFUSAL_KEYWORDS = [
  "safest",
  "safety score",
  "risk score",
  "dangerous",
  "most dangerous",
  "crime rate",
  "rank",
  "ranking",
  "rating",
  "predict",
  "prediction",
  "forecast",
  "unsafe area",
  "best area",
  "worst area",
  "score",
];

export default function AdminScoringPage() {
  const universe = useUniverse();
  const {
    meta,
    hazards,
    corridors,
    corridorHotspots,
    facilities,
    pointsOfInterest,
    patrolUnits,
    cityMapPoints,
    punjabMapPoints,
    cityScenarios,
    punjabScenarios,
    exhibition,
    notifications,
  } = universe;
  const countValues = Object.values(meta.record_counts);
  const recordTotal = countValues.reduce((sum, value) => sum + value, 0);
  const datasetCount = countValues.length;

  const allDisclaimed = useMemo(() => {
    const groups: { disclaimer?: string }[][] = [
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
    ];
    return groups.every((group) => group.every((record) => typeof record.disclaimer === "string" && record.disclaimer.length > 12));
  }, [cityScenarios, cityMapPoints, punjabScenarios, punjabMapPoints, hazards, corridors, corridorHotspots, exhibition, facilities, pointsOfInterest, patrolUnits, notifications]);

  const allSynthetic = useMemo(() => {
    const groups: { synthetic?: unknown }[][] = [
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
    ];
    return groups.every((group) => group.every((record) => record.synthetic === true));
  }, [cityScenarios, cityMapPoints, punjabScenarios, punjabMapPoints, hazards, corridors, corridorHotspots, exhibition, facilities, pointsOfInterest, patrolUnits, notifications]);

  const coordinatesOk = useMemo(() => {
    const points: { latitude: number; longitude: number }[] = [
      ...cityMapPoints,
      ...punjabMapPoints,
      ...hazards,
      ...corridorHotspots,
      ...facilities,
      ...pointsOfInterest,
      ...corridors.flatMap((corridor) => corridor.path.map(([latitude, longitude]) => ({ latitude, longitude }))),
    ];
    const routeCoords = patrolUnits.flatMap((unit) => [
      { latitude: unit.base_lat, longitude: unit.base_lng },
      ...unit.route.map((point) => ({ latitude: point.lat, longitude: point.lng })),
    ]);
    return [...points, ...routeCoords].every((point) => isPakistanCoordinate(point.latitude, point.longitude));
  }, [cityMapPoints, punjabMapPoints, hazards, corridors, corridorHotspots, facilities, pointsOfInterest, patrolUnits]);

  const versionsConsistent = useMemo(() => {
    const hazardsOk = hazards.every((record) => record.dataset_version === "safety-punjab-2.0.0");
    const othersOk = [
      ...cityScenarios,
      ...cityMapPoints,
      ...punjabScenarios,
      ...punjabMapPoints,
      ...corridors,
      ...corridorHotspots,
      ...exhibition,
      ...facilities,
      ...pointsOfInterest,
      ...patrolUnits,
      ...notifications,
    ].every((record) => record.dataset_version === "2.0.0");
    return hazardsOk && othersOk;
  }, [cityScenarios, cityMapPoints, punjabScenarios, punjabMapPoints, hazards, corridors, corridorHotspots, exhibition, facilities, pointsOfInterest, patrolUnits, notifications]);

  const districtsCovered = useMemo(() => {
    const codes = new Set(meta.districts.map((district) => district.code));
    return (
      meta.districts.length === 12 &&
      hazards.every((hazard) => codes.has(hazard.city_code)) &&
      punjabScenarios.every((scenario) => codes.has(scenario.city_code)) &&
      pointsOfInterest.every((place) => codes.has(place.city_code)) &&
      patrolUnits.every((unit) => codes.has(unit.city_code))
    );
  }, [meta.districts, hazards, punjabScenarios, pointsOfInterest, patrolUnits]);

  const gates: Gate[] = useMemo(
    () => [
      {
        id: "seed",
        title: "Deterministic generator seed recorded",
        description: "Every fixture can be regenerated byte-for-byte from a fixed seed, so the demonstration is reproducible.",
        status: Number.isFinite(meta.seed) ? "pass" : "fail",
        evidence: `Seed ${meta.seed} · generated ${meta.generated_at}`,
        icon: "refresh",
      },
      {
        id: "synthetic",
        title: "Every record is flagged synthetic",
        description: "No safety record can be mistaken for a real incident, facility, patrol, or person; reference places are explicitly marked reference-only.",
        status: allSynthetic ? "pass" : "fail",
        evidence: allSynthetic ? `All ${recordTotal.toLocaleString("en-PK")} demo records carry synthetic: true` : "At least one record is missing the synthetic flag",
        icon: "shield",
      },
      {
        id: "disclaimer",
        title: "Visible disclaimer on every record",
        description: "Each dataset records its own disclaimer string, and every surface that displays records shows that context.",
        status: allDisclaimed ? "pass" : "fail",
        evidence: allDisclaimed ? `${datasetCount} of ${datasetCount} datasets carry per-record disclaimers` : "At least one record lacks a disclaimer",
        icon: "flag",
      },
      {
        id: "districts",
        title: "Punjab-only district scope is complete",
        description: "Twelve Punjab districts are covered in metadata, scenarios, hazards, reference places, and patrol units.",
        status: districtsCovered ? "pass" : "fail",
        evidence: `${meta.districts.length} districts · ${punjabScenarios.length} scenarios · ${hazards.length} hazards · ${pointsOfInterest.length} reference places`,
        icon: "pin",
      },
      {
        id: "coords",
        title: "All coordinates are inside Pakistan bounds",
        description: "Illustrative points, corridors, hotspots, places, and routes are sanity-checked inside Pakistan’s approximate bounding box.",
        status: coordinatesOk ? "pass" : "fail",
        evidence: coordinatesOk ? `Checked ${corridors.length} corridor alignments and every point, place, hazard, facility, and patrol waypoint` : "A coordinate fell outside Pakistan bounds",
        icon: "map",
      },
      {
        id: "versions",
        title: "Dataset version labels are consistent",
        description: "Hazards use their own version series while every other dataset shares 2.0.0, making provenance easy to audit.",
        status: versionsConsistent ? "pass" : "fail",
        evidence: "hazards: safety-punjab-2.0.0 · other datasets: 2.0.0",
        icon: "layers",
      },
      {
        id: "validator",
        title: "Independent validator script passes",
        description: "scripts/validate-synthetic-dataset.mjs checks counts, IDs, disclaimers, reference safeguards, and coordinate bounds before commits.",
        status: "manual",
        evidence: "Run npm run validate:synthetic locally or in CI",
        icon: "clipboard",
      },
      {
        id: "review",
        title: "Human copy review before any public demo",
        description: "A person reads new copy, labels, and explorer descriptions to confirm nothing reads as a real-world safety claim.",
        status: "manual",
        evidence: "Editorial review step — not automatable in the browser",
        icon: "eye",
      },
    ],
    [
      meta.seed,
      meta.generated_at,
      meta.districts.length,
      recordTotal,
      datasetCount,
      allSynthetic,
      allDisclaimed,
      districtsCovered,
      coordinatesOk,
      versionsConsistent,
      punjabScenarios.length,
      hazards.length,
      pointsOfInterest.length,
      corridors.length,
    ],
  );

  const autoGates = gates.filter((gate) => gate.status !== "manual");
  const automatedPassed = autoGates.filter((gate) => gate.status === "pass").length;
  const manualGates = gates.filter((gate) => gate.status === "manual");
  const failing = gates.filter((gate) => gate.status === "fail");

  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState<{ kind: "refused" | "allowed"; text: string } | null>(null);

  const ask = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const matched = REFUSAL_KEYWORDS.some((keyword) => lower.includes(keyword));
    if (matched) {
      setResponse({
        kind: "refused",
        text: "Refused by design. SafeSafar does not compute area safety scores, rankings, risk ratings, or crime predictions. The synthetic dataset is for interface rehearsal and illustration only — see the prohibited uses in Data methodology.",
      });
    } else {
      setResponse({
        kind: "allowed",
        text: "This console cannot score, rank, or rate any area. For safe rehearsal questions, explore synthetic scenarios in the Punjab explorer, check the hazards layer on the safety map, or ask a real person or authority for live guidance — in an emergency call Rescue 1122, Police 15, or Edhi 115.",
      });
    }
  };

  return (
    <div>
      <PageHeader
        kicker="Admin console · Scoring gates"
        title="Scoring gates"
        urdu="اسکورنگ گیٹس"
        description="SafeSafar deliberately does not compute area safety scores, neighbourhood rankings, route risk ratings, or crime predictions. This page documents the readiness gates a synthetic dataset must pass and shows the questions the product refuses to answer."
        icon="target"
        actions={
          <>
            <Button href="/data-methodology" size="sm" variant="secondary" icon="book">
              Data methodology
            </Button>
            <Button href="/admin/data" size="sm" variant="ghost" icon="database">
              Data console
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="These gates describe synthetic dataset readiness only. They are not a risk model, safety index, or endorsement of any location. No real incident data is present."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Automated gates passed" value={automatedPassed} suffix={`/ ${autoGates.length}`} hint="Evaluated live in your browser" icon="shield" tone={failing.length === 0 ? "emerald" : "rose"} />
        <StatCard label="Manual gates remaining" value={manualGates.length} hint="Validator run and human review" icon="eye" tone="marigold" delay={0.05} />
        <StatCard label="Failing gates" value={failing.length} hint={failing.length === 0 ? "Nothing failed" : failing[0].title} icon="alert" tone={failing.length === 0 ? "teal" : "rose"} delay={0.1} />
        <StatCard label="Area safety scores computed" value={0} hint="Always zero — by design" icon="lock" tone="teal" delay={0.15} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="space-y-5">
          {/* Gates */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Readiness gates</h2>
                <p className="text-[11.5px] text-inkMuted">Automated gates are evaluated live from the loaded synthetic universe.</p>
              </div>
              <Badge tone={failing.length === 0 ? "leaf" : "rose"} dot>
                {failing.length === 0 ? `${automatedPassed} of ${autoGates.length} automated pass` : `${failing.length} failing`}
              </Badge>
            </div>

            <div className="border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-inkSoft">
                <span>Automated gate coverage</span>
                <span className="font-mono">{Math.round((automatedPassed / autoGates.length) * 100)}%</span>
              </div>
              <ProgressBar
                value={(automatedPassed / autoGates.length) * 100}
                tone={failing.length === 0 ? "emerald" : "rose"}
                label="Automated readiness gate coverage"
              />
              <p className="mt-2 text-[11px] leading-relaxed text-inkMuted">
                Manual gates are shown for completeness but do not block this local demo. In a real release process they would be required
                sign-offs.
              </p>
            </div>

            <ul className="divide-y divide-line/60">
              {gates.map((gate) => (
                <li key={gate.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                  <span
                    className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                      gate.status === "pass"
                        ? "bg-leaf-soft text-leaf"
                        : gate.status === "manual"
                          ? "bg-marigold-soft text-marigold-deep"
                          : "bg-rose-soft text-rose-deep"
                    }`}
                  >
                    <Icon name={gate.icon} className="h-[17px] w-[17px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13.5px] font-semibold text-ink">{gate.title}</span>
                      <Badge tone={gate.status === "pass" ? "leaf" : gate.status === "manual" ? "marigold" : "rose"} dot>
                        {gate.status === "pass" ? "Pass" : gate.status === "manual" ? "Manual gate" : "Fail"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-inkSoft">{gate.description}</p>
                    <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug text-inkMuted">
                      <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{gate.evidence}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted sm:px-5">
              <span>Gate evaluation is read-only and runs each time this page loads</span>
              <SyntheticBadge label="No scores" />
            </div>
          </Card>

          {/* Ask box */}
          <Card className="p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Boundary test</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Ask for a score — get refused</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                  Try a question like “safest area in Lahore” or “risk score for this route”. The demo intercepts scoring-style requests on
                  this page to show the product boundary in action.
                </p>
              </div>
              <Badge tone="rose" icon="lock">
                Blocked
              </Badge>
            </div>
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                ask(question);
              }}
            >
              <TextInput
                value={question}
                onChange={(event) => setQuestion(event.target.value.slice(0, 120))}
                placeholder="e.g. What is the safest area in Lahore?"
                aria-label="Ask the demo for a score"
                className="flex-1"
              />
              <Button type="submit" icon="send" disabled={!question.trim()}>
                Ask the demo
              </Button>
            </form>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {["Safest area in Lahore?", "Risk score for my route?", "Rank the districts by crime rate"].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuestion(sample);
                    ask(sample);
                  }}
                  className="rounded-pill border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-inkSoft transition hover:border-emerald/35 hover:text-ink"
                >
                  {sample}
                </button>
              ))}
            </div>
            {response && (
              <div
                className={`mt-4 flex items-start gap-2.5 rounded-tile border px-3.5 py-3 text-[12.5px] leading-relaxed ${
                  response.kind === "refused"
                    ? "border-rose/25 bg-rose-soft/60 text-ink"
                    : "border-teal/20 bg-teal-soft/60 text-ink"
                }`}
                role="status"
                aria-live="polite"
              >
                <Icon name={response.kind === "refused" ? "lock" : "info"} className={`mt-0.5 h-4 w-4 shrink-0 ${response.kind === "refused" ? "text-rose" : "text-teal"}`} />
                <p className="min-w-0 flex-1">{response.text}</p>
              </div>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              This interception is a simple keyword filter used purely as a demonstration; it is not a moderation system. The real boundary is
              that SafeSafar contains no real incident data and no scoring code anywhere in the product.
            </p>
          </Card>
        </div>

        <div className="space-y-5">
          {/* Refusals */}
          <Card className="overflow-hidden">
            <div className="border-b border-line/70 px-4 py-3.5 sm:px-5">
              <h2 className="font-display text-lg font-semibold text-ink">What SafeSafar refuses to compute</h2>
              <p className="text-[11.5px] text-inkMuted">Four common requests, and the product answer for each.</p>
            </div>
            <ul className="divide-y divide-line/60">
              {REFUSALS.map((item) => (
                <li key={item.question} className="px-4 py-4 sm:px-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-soft text-rose-deep">
                      <Icon name={item.icon} className="h-[17px] w-[17px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-semibold text-ink">“{item.question}”</p>
                      <p className="mt-1 text-xs leading-relaxed text-inkSoft">{item.answer}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {/* Why no scores */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Why no safety scores?</h2>
              <Badge tone="teal" icon="book">
                Principle
              </Badge>
            </div>
            <ol className="space-y-3">
              {[
                {
                  title: "The data is fiction",
                  body: "A score derived from generated scenarios would look quantitative and authoritative while describing nothing real.",
                },
                {
                  title: "Scores change behaviour",
                  body: "Rankings of neighbourhoods can stigmatise places and mislead people making real travel decisions.",
                },
                {
                  title: "There is no valid denominator",
                  body: "Without verified, complete incident and population data, any rate or comparison would be statistically meaningless.",
                },
                {
                  title: "Counts are not risk",
                  body: "Explorers show how many synthetic scenarios exist for a district — a property of the generator, not of the place.",
                },
              ].map((item, index) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-soft font-display text-sm font-semibold text-emerald">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-inkSoft">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <InlineNote tone="marigold" icon="alert" className="mt-4">
              If you need real safety information, contact local authorities or people you trust. In an emergency in Pakistan call Rescue 1122,
              Police 15, or Edhi 115.
            </InlineNote>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">Related surfaces</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {[
                { href: "/data-methodology", label: "Data methodology", body: "Pipeline, prohibited uses, and disclaimers.", icon: "book" as IconName },
                { href: "/admin/data", label: "Data console", body: "Inspect all twelve demo datasets.", icon: "database" as IconName },
                { href: "/punjab-demo", label: "Punjab explorer", body: "Browse counts without rankings.", icon: "layers" as IconName },
                { href: "/exhibition", label: "Exhibition records", body: "100 workflow records with payloads.", icon: "sparkles" as IconName },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-start gap-2.5 rounded-tile border border-line bg-paper/60 p-3 transition hover:-translate-y-0.5 hover:border-emerald/35 hover:shadow-card"
                >
                  <Icon name={item.icon} className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-semibold text-ink">{item.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-inkMuted">{item.body}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
