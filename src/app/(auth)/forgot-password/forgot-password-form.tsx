"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthAlert, AuthCard } from "@/components/auth-parts";
import { Icon } from "@/components/icons";
import { Button, Field, SuccessCheck, TextInput } from "@/components/ui";
import { DEFAULT_DEMO_PROFILE } from "@/lib/catalog";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Enter an email-shaped value such as ayesha@demo.safesafar.pk.");
      return;
    }
    setSentTo(trimmed);
  };

  return (
    <AuthCard icon="lock" kicker="Account recovery · Simulated" title="Forgot your password?" urdu="پاس ورڈ بھول گئے؟">
      {sentTo ? (
        <div className="text-center">
          <SuccessCheck className="mx-auto h-16 w-16" label="Simulated reset requested" />
          <h2 className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Reset request rehearsed</h2>
          <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-inkSoft">
            If SafeSafar had real accounts, a recovery link would now be on its way to{" "}
            <strong className="break-all font-semibold text-ink">{sentTo}</strong>.
          </p>
          <div className="mx-auto mt-4 max-w-sm rounded-tile border border-marigold/30 bg-marigold-soft/60 px-4 py-3 text-left text-[12.5px] leading-relaxed text-ink">
            <strong className="font-semibold">Nothing was sent.</strong> SafeSafar has no accounts, no email service, and no password database.
            This screen exists purely to rehearse the recovery journey.
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button href="/reset-password" icon="lock">
              Continue to reset password demo
            </Button>
            <Button variant="secondary" icon="login" href="/login">
              Back to sign in
            </Button>
          </div>
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
              setEmail("");
            }}
            className="mt-4 text-[12px] font-semibold text-inkMuted hover:text-ink hover:underline"
          >
            Try a different email
          </button>
        </div>
      ) : (
        <>
          <p className="-mt-1 mb-5 text-[13.5px] leading-relaxed text-inkSoft">
            Enter any email-shaped value to rehearse the recovery flow. No message will be sent, and no password can be reset because none is
            stored anywhere.
          </p>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Email (fictional)" htmlFor="forgot-email" required hint="Try ayesha@demo.safesafar.pk or any address-shaped value.">
              <TextInput
                id="forgot-email"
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

            <button
              type="button"
              onClick={() => {
                setEmail(DEFAULT_DEMO_PROFILE.email);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper px-2.5 py-1 text-[11.5px] font-semibold text-inkSoft transition hover:border-emerald/40 hover:text-ink"
            >
              <Icon name="sparkles" className="h-3.5 w-3.5 text-emerald" />
              Use the demo email
            </button>

            {error && <AuthAlert tone="error">{error}</AuthAlert>}

            <Button type="submit" icon="send" fullWidth>
              Send simulated reset link
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4 text-[12.5px]">
            <Link href="/login" className="font-semibold text-teal hover:underline">
              Back to sign in
            </Link>
            <Link href="/signup" className="font-semibold text-inkSoft hover:text-ink hover:underline">
              Create a simulated profile
            </Link>
          </div>

          <div className="mt-4 rounded-tile border border-line bg-paper/70 p-3.5 text-[12px] leading-relaxed text-inkMuted">
            <span className="flex items-start gap-2">
              <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
              <span>
                You can also{" "}
                <Link href="/reset-password" className="font-semibold text-teal hover:underline">
                  preview the reset password screen
                </Link>{" "}
                directly, or{" "}
                <Link href="/" className="font-semibold text-teal hover:underline">
                  open the demo dashboard
                </Link>{" "}
                without signing in.
              </span>
            </span>
          </div>
        </>
      )}
    </AuthCard>
  );
}
