"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AuthAlert, AuthCard } from "@/components/auth-parts";
import { Icon } from "@/components/icons";
import { Button, Field, ProgressBar, SuccessCheck, TextInput } from "@/components/ui";

const RULES = [
  { key: "length", label: "At least 8 characters" },
  { key: "case", label: "Upper and lower case letters" },
  { key: "number", label: "At least one number" },
  { key: "symbol", label: "At least one symbol" },
];

function ruleState(password: string): Record<string, boolean> {
  return {
    length: password.length >= 8,
    case: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
}

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const rules = useMemo(() => ruleState(password), [password]);
  const passed = RULES.filter((rule) => rules[rule.key]).length;
  const score = (passed / RULES.length) * 100;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use at least 8 characters for the rehearsal password.");
      return;
    }
    if (passed < 3) {
      setError("Meet at least three of the four strength rules so the meter is meaningful.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setDone(true);
    setPassword("");
    setConfirm("");
  };

  return (
    <AuthCard icon="lock" kicker="Choose a new password · Simulated" title="Reset your password" urdu="نیا پاس ورڈ">
      {done ? (
        <div className="text-center">
          <SuccessCheck className="mx-auto h-16 w-16" label="Simulated password reset" />
          <h2 className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Password reset rehearsed</h2>
          <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-inkSoft">
            In a real product your password would now be changed. Here, the values were checked against strength rules in your browser and then
            discarded — nothing was transmitted, hashed, or saved.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button href="/login" icon="login">
              Continue to simulated sign in
            </Button>
            <Button variant="secondary" href="/">
              Open the demo dashboard
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="mt-4 text-[12px] font-semibold text-inkMuted hover:text-ink hover:underline"
          >
            Rehearse again
          </button>
        </div>
      ) : (
        <>
          <p className="-mt-1 mb-4 text-[13.5px] leading-relaxed text-inkSoft">
            Pretend you followed a recovery link. Choose a new password to see the strength meter and confirmation checks in action. It is never
            stored or sent anywhere.
          </p>

          <div className="mb-5 flex items-start gap-2.5 rounded-tile border border-teal/20 bg-teal-soft/60 px-3.5 py-2.5 text-[12px] leading-relaxed text-ink">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
            <span>
              SafeSafar has no password database, so there is nothing to reset. This screen only rehearses the interface.{" "}
              <Link href="/forgot-password" className="font-semibold underline underline-offset-2">
                See the request step
              </Link>
              .
            </span>
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="New rehearsal password" htmlFor="reset-password" required>
              <TextInput
                id="reset-password"
                type="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value.slice(0, 64));
                  if (error) setError(null);
                }}
                placeholder="Try something like Safar#2026"
                autoComplete="new-password"
              />
            </Field>

            <div className="rounded-tile border border-line bg-paper/60 p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-inkMuted">Strength (local only)</span>
                <span className="text-[11px] font-semibold text-inkSoft">{passed} / {RULES.length} rules met</span>
              </div>
              <ProgressBar
                value={score}
                tone={passed <= 1 ? "rose" : passed <= 2 ? "marigold" : "emerald"}
                className="h-1.5"
                label="Rehearsal password strength"
              />
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {RULES.map((rule) => {
                  const ok = rules[rule.key];
                  return (
                    <li key={rule.key} className={`flex items-center gap-1.5 text-[12px] ${ok ? "font-medium text-leaf" : "text-inkMuted"}`}>
                      <Icon name={ok ? "check" : "x"} className={`h-3.5 w-3.5 shrink-0 ${ok ? "text-leaf" : "text-inkMuted/70"}`} />
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
            </div>

            <Field label="Confirm new rehearsal password" htmlFor="reset-confirm" required>
              <TextInput
                id="reset-confirm"
                type="password"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value.slice(0, 64));
                  if (error) setError(null);
                }}
                placeholder="Type the same value again"
                autoComplete="new-password"
              />
            </Field>

            {confirm.length > 0 && password.length > 0 && (
              <p className={`text-[12px] font-medium ${confirm === password ? "text-leaf" : "text-rose"}`}>
                {confirm === password ? "Values match (still not saved)." : "Values do not match yet."}
              </p>
            )}

            {error && <AuthAlert tone="error">{error}</AuthAlert>}

            <Button type="submit" icon="check" fullWidth>
              Reset rehearsal password
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4 text-[12.5px]">
            <Link href="/login" className="font-semibold text-teal hover:underline">
              Back to sign in
            </Link>
            <Link href="/forgot-password" className="font-semibold text-inkSoft hover:text-ink hover:underline">
              Request a new link
            </Link>
          </div>
        </>
      )}
    </AuthCard>
  );
}
