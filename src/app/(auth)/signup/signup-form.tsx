"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthAlert, AuthCard, RolePicker } from "@/components/auth-parts";
import { Icon } from "@/components/icons";
import { Button, Field, ProgressBar, SelectInput, TextInput } from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { ROLE_LABELS } from "@/lib/catalog";
import type { Role } from "@/lib/demo/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function scorePassword(value: string): { score: number; label: string; tone: "rose" | "marigold" | "leaf" } {
  if (!value) return { score: 0, label: "Empty", tone: "rose" };
  let points = 0;
  if (value.length >= 8) points += 1;
  if (value.length >= 12) points += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
  if (/\d/.test(value)) points += 1;
  if (/[^A-Za-z0-9]/.test(value)) points += 1;
  if (points <= 1) return { score: 20, label: "Weak", tone: "rose" };
  if (points <= 3) return { score: 55, label: "Fair", tone: "marigold" };
  return { score: 85, label: "Strong", tone: "leaf" };
}

export function SignupForm() {
  const router = useRouter();
  const universe = useUniverse();
  const { signIn, addNotification } = useDemo();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("resident");
  const [cityCode, setCityCode] = useState<string>("LHR");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => scorePassword(password), [password]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName.length < 3) {
      setError("Enter a fictional display name with at least 3 characters.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Enter an email-shaped value such as yourname@demo.safesafar.pk. Nothing is sent.");
      return;
    }
    if (!universe.districts.some((district) => district.code === cityCode)) {
      setError("Choose a Punjab district.");
      return;
    }
    if (password.length < 8) {
      setError("Make the rehearsal password at least 8 characters so the strength meter has something to show — it is never stored.");
      return;
    }
    if (password !== confirm) {
      setError("The two rehearsal passwords do not match. Neither will be saved.");
      return;
    }
    if (!understood) {
      setError("Tick the confirmation to show you understand this creates no real account.");
      return;
    }
    setSubmitting(true);
    signIn({ name: trimmedName.slice(0, 50), email: trimmedEmail.slice(0, 80), role, city_code: cityCode });
    addNotification({
      title: "Simulated profile ready",
      message: `Welcome, ${trimmedName}. A fictional ${ROLE_LABELS[role]} workspace was set up in this browser only. No account exists anywhere else.`,
      kind: "system",
    });
    router.push("/");
  };

  return (
    <AuthCard icon="sparkles" kicker="Create a simulated profile" title="Join the SafeSafar demo" urdu="اکاؤنٹ بنائیں">
      <p className="-mt-1 mb-5 text-[13.5px] leading-relaxed text-inkSoft">
        This mirrors a typical sign-up form so you can rehearse the full flow. Nothing typed here is sent, stored in a database, or used to
        contact you — the password fields are only scored in the moment and then forgotten.
      </p>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="Display name" htmlFor="signup-name" required>
            <TextInput
              id="signup-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value.slice(0, 50));
                if (error) setError(null);
              }}
              placeholder="e.g. Hamza Raza"
              autoComplete="off"
            />
          </Field>
          <Field label="Email (fictional)" htmlFor="signup-email" required>
            <TextInput
              id="signup-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value.slice(0, 80));
                if (error) setError(null);
              }}
              placeholder="hamza@demo.safesafar.pk"
              autoComplete="off"
            />
          </Field>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="District" htmlFor="signup-city" required>
            <SelectInput id="signup-city" value={cityCode} onChange={(event) => setCityCode(event.target.value)}>
              {universe.districts.map((district) => (
                <option key={district.code} value={district.code}>
                  {district.label}, Punjab
                </option>
              ))}
            </SelectInput>
          </Field>
          <div>
            <p className="safar-label">Selected role</p>
            <div className="flex h-[42px] items-center gap-2 rounded-xl border border-line bg-paper/70 px-3.5 text-[13px] font-semibold text-ink">
              <Icon name={role === "resident" ? "home" : role === "officer" ? "shield" : "sliders"} className="h-4 w-4 text-emerald" />
              {ROLE_LABELS[role]} workspace
            </div>
          </div>
        </div>

        <RolePicker value={role} onChange={setRole} disabled={submitting} />

        <div className="rounded-tile border border-line bg-paper/60 p-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Rehearsal password" htmlFor="signup-password" hint="Never stored or sent.">
              <TextInput
                id="signup-password"
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value.slice(0, 64));
                  if (error) setError(null);
                }}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            </Field>
            <Field label="Confirm rehearsal password" htmlFor="signup-confirm">
              <TextInput
                id="signup-confirm"
                type="password"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value.slice(0, 64));
                  if (error) setError(null);
                }}
                placeholder="Type it again"
                autoComplete="new-password"
              />
            </Field>
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <ProgressBar value={strength.score} tone={strength.tone === "leaf" ? "emerald" : strength.tone} className="h-1.5 flex-1" label="Rehearsal password strength" />
            <span className="w-24 shrink-0 text-right text-[11px] font-semibold text-inkMuted">
              {password ? `${strength.label} · not saved` : "Not saved"}
            </span>
          </div>
          {confirm.length > 0 && confirm !== password && (
            <p className="mt-1.5 text-[11.5px] font-medium text-rose">Passwords do not match yet.</p>
          )}
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-white/70 p-3 text-[12.5px] leading-snug text-inkSoft">
          <input
            type="checkbox"
            checked={understood}
            onChange={(event) => {
              setUnderstood(event.target.checked);
              if (error) setError(null);
            }}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald"
          />
          <span>
            I understand SafeSafar is a synthetic demonstration: this creates no real account, sends no email, and stores only the persona details
            above in this browser&apos;s localStorage.
          </span>
        </label>

        {error && <AuthAlert tone="error">{error}</AuthAlert>}

        <Button type="submit" icon="sparkles" fullWidth loading={submitting}>
          {submitting ? "Setting up workspace…" : "Create simulated profile"}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4 text-[12.5px]">
        <Link href="/login" className="font-semibold text-teal hover:underline">
          Already have a persona? Sign in
        </Link>
        <Link href="/" className="font-semibold text-inkSoft hover:text-ink hover:underline">
          Skip for now
        </Link>
      </div>
    </AuthCard>
  );
}
