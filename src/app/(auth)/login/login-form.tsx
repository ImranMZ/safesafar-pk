"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthAlert, AuthCard, RolePicker } from "@/components/auth-parts";
import { Icon } from "@/components/icons";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { DEFAULT_DEMO_PROFILE, ROLE_LABELS } from "@/lib/catalog";
import type { Role } from "@/lib/demo/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const QUICK_PERSONAS: { name: string; email: string; role: Role; city_code: string; label: string }[] = [
  { ...DEFAULT_DEMO_PROFILE, label: "Resident · Lahore" },
  { name: "Usman Tariq", email: "usman@demo.safesafar.pk", role: "officer", city_code: "RWP", label: "Officer · Rawalpindi" },
  { name: "Sana Qureshi", email: "sana@demo.safesafar.pk", role: "admin", city_code: "LHR", label: "Admin · Lahore" },
];

export function LoginForm() {
  const router = useRouter();
  const universe = useUniverse();
  const { state, hydrated, signIn } = useDemo();

  const [name, setName] = useState(DEFAULT_DEMO_PROFILE.name);
  const [email, setEmail] = useState(DEFAULT_DEMO_PROFILE.email);
  const [role, setRole] = useState<Role>(DEFAULT_DEMO_PROFILE.role);
  const [cityCode, setCityCode] = useState(DEFAULT_DEMO_PROFILE.city_code);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fillPersona = (persona: (typeof QUICK_PERSONAS)[number]) => {
    setName(persona.name);
    setEmail(persona.email);
    setRole(persona.role);
    setCityCode(persona.city_code);
    setError(null);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 3) {
      setError("Enter a display name with at least 3 characters.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Enter an email-shaped value such as ayesha@demo.safesafar.pk. Nothing is sent or checked.");
      return;
    }
    if (!universe.districts.some((district) => district.code === cityCode)) {
      setError("Choose a Punjab district.");
      return;
    }
    setSubmitting(true);
    signIn({ name: trimmedName.slice(0, 50), email: trimmedEmail.slice(0, 80), role, city_code: cityCode });
    router.push("/");
  };

  return (
    <AuthCard icon="login" kicker="Welcome back · Simulated session" title="Sign in to SafeSafar" urdu="خوش آمدید">
      <p className="-mt-1 mb-5 text-[13.5px] leading-relaxed text-inkSoft">
        Pick a fictional persona and step into the browser-only workspace. There is no password, no verification, and no server call — the
        session lives entirely in this browser.
      </p>

      {hydrated && state.signedIn && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal/20 bg-teal-soft/60 px-3.5 py-2.5">
          <p className="min-w-0 text-[12.5px] leading-snug text-ink">
            <span className="font-semibold">Currently signed in:</span> {state.profile.name} ({ROLE_LABELS[state.profile.role]})
          </p>
          <Button size="sm" variant="secondary" iconRight="arrowRight" onClick={() => router.push("/")}>
            Continue
          </Button>
        </div>
      )}

      <div className="mb-5">
        <p className="safar-label">Quick-fill a fictional persona</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PERSONAS.map((persona) => (
            <button
              key={persona.email}
              type="button"
              onClick={() => fillPersona(persona)}
              className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper px-2.5 py-1 text-[11.5px] font-semibold text-inkSoft transition hover:border-emerald/40 hover:text-ink"
            >
              <Icon name={persona.role === "resident" ? "home" : persona.role === "officer" ? "shield" : "sliders"} className="h-3.5 w-3.5 text-emerald" />
              {persona.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Display name" htmlFor="login-name" required>
            <TextInput
              id="login-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value.slice(0, 50));
                if (error) setError(null);
              }}
              placeholder="e.g. Ayesha Khan"
              autoComplete="off"
            />
          </Field>
          <Field label="Email (fictional)" htmlFor="login-email" required>
            <TextInput
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value.slice(0, 80));
                if (error) setError(null);
              }}
              placeholder="you@demo.safesafar.pk"
              autoComplete="off"
            />
          </Field>
        </div>

        <div>
          <p className="safar-label">No password needed</p>
          <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-line bg-paper/70 px-3.5 py-2.5 text-[12px] leading-relaxed text-inkMuted">
            <Icon name="lock" className="h-4 w-4 shrink-0 text-emerald" />
            SafeSafar never asks for, stores, or checks a password. Sign-in simply labels the simulated workspace.
          </div>
        </div>

        <RolePicker value={role} onChange={setRole} disabled={submitting} />

        <Field label="District" htmlFor="login-city" required hint="Used for your simulated dashboard and default map view.">
          <SelectInput id="login-city" value={cityCode} onChange={(event) => setCityCode(event.target.value)}>
            {universe.districts.map((district) => (
              <option key={district.code} value={district.code}>
                {district.label}, Punjab
              </option>
            ))}
          </SelectInput>
        </Field>

        {error && <AuthAlert tone="error">{error}</AuthAlert>}

        <Button type="submit" icon="login" fullWidth loading={submitting}>
          {submitting ? "Entering workspace…" : `Sign in as ${ROLE_LABELS[role]} (simulated)`}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4 text-[12.5px]">
        <Link href="/signup" className="font-semibold text-teal hover:underline">
          New here? Create a simulated profile
        </Link>
        <Link href="/forgot-password" className="font-semibold text-inkSoft hover:text-ink hover:underline">
          Forgot password?
        </Link>
      </div>

      <p className="mt-4 flex items-start gap-2 text-[11.5px] leading-relaxed text-inkMuted">
        <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          This screen mimics a sign-in flow purely for interface rehearsal.{" "}
          <Link href="/start" className="font-semibold text-teal hover:underline">
            Learn how the demo works
          </Link>{" "}
          or{" "}
          <Link href="/" className="font-semibold text-teal hover:underline">
            skip ahead to the dashboard
          </Link>
          .
        </span>
      </p>
    </AuthCard>
  );
}
