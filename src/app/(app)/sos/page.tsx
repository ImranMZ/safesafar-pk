"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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
  SyntheticBadge,
  SyntheticNotice,
  TextArea,
  TextInput,
  Toggle,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { PUBLIC_HELPLINES, ROLE_LABELS } from "@/lib/catalog";
import { formatDateTime, nowIso } from "@/lib/format";

const REAL_HELP = [
  { label: "Rescue (Punjab & Pakistan)", number: "1122", sub: "Police, fire, and ambulance dispatch", tone: "rose" },
  { label: "Police helpline", number: "15", sub: "Emergency police response", tone: "sky" },
  { label: "Edhi Ambulance", number: "115", sub: "Emergency ambulance service", tone: "leaf" },
];

export default function SosPage() {
  const { state, addContact, removeContact, addNotification, addAudit } = useDemo();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [note, setNote] = useState("I need help. Please contact me as soon as you can.");
  const [consent, setConsent] = useState(false);
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactRelation, setContactRelation] = useState("");
  const [contactConsent, setContactConsent] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  const selectedList = useMemo(
    () => state.contacts.filter((contact) => selectedContacts.includes(contact.id)),
    [state.contacts, selectedContacts],
  );

  const openPreview = () => {
    setSelectedContacts(state.contacts.map((contact) => contact.id));
    setGeneratedMessage(null);
    setConsent(false);
    setCopied(false);
    setShareError(null);
    setPreviewOpen(true);
  };

  const generatePreview = () => {
    if (!consent) return;
    const when = formatDateTime(nowIso());
    const lines = [
      "SAFESAFAR SOS PREVIEW — THIS IS A SIMULATED DEMO MESSAGE, NOT A REAL EMERGENCY ALERT",
      "",
      `${state.profile.name} (${ROLE_LABELS[state.profile.role]} demo profile)`,
      `Time: ${when}`,
      "Approximate area: DEMO-AREA-02, Lahore (synthetic location — no GPS was read)",
      `Note: ${note.trim() || "No additional note."}`,
      "",
      `Sharing with ${selectedList.length} trusted contact${selectedList.length === 1 ? "" : "s"} in this preview: ${selectedList.map((contact) => contact.name).join(", ")}`,
      "",
      "No alert has been sent. No responder has been dispatched. No real location was collected.",
      "If this were a real emergency in Pakistan, call Rescue 1122, Police 15, or Edhi 115.",
    ];
    const message = lines.join("\n");
    setGeneratedMessage(message);
    setCopied(false);
    setShareError(null);
    addNotification({
      title: "SOS share preview generated (not sent)",
      message: `A demo share message for ${selectedList.length} trusted contact${selectedList.length === 1 ? "" : "s"} was generated in the browser. No alert was dispatched.`,
      kind: "safety",
    });
    addAudit({
      actor: state.profile.name,
      action: "sos.preview_generated",
      target: selectedList.map((contact) => contact.id).join(", ") || "no contacts",
      note: "Simulated consent-based SOS share preview. Nothing was sent.",
    });
  };

  const copyMessage = async () => {
    if (!generatedMessage) return;
    try {
      await navigator.clipboard.writeText(generatedMessage);
      setCopied(true);
      setShareError(null);
    } catch {
      setShareError("Your browser blocked clipboard access. Select the message text and copy it manually.");
    }
  };

  const nativeShare = async () => {
    if (!generatedMessage) return;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "SafeSafar simulated SOS preview", text: generatedMessage });
        setShareError(null);
      } catch (cause) {
        if ((cause as Error).name !== "AbortError") {
          setShareError("Sharing was cancelled or unavailable. You can copy the preview text instead.");
        }
      }
    } else {
      setShareError("Web Share is not available in this browser. Copy the preview text instead.");
    }
  };

  const handleAddContact = () => {
    setJustAdded(false);
    if (contactName.trim().length < 2) {
      setContactError("Enter a contact name (at least 2 characters).");
      return;
    }
    if (contactPhone.replace(/\D/g, "").length < 7) {
      setContactError("Enter a phone number with at least 7 digits. Use a fictional number for the demo.");
      return;
    }
    if (!contactConsent) {
      setContactError("Please confirm this is a fictional contact who has consented to be part of your demo workspace.");
      return;
    }
    addContact({
      name: contactName.trim(),
      phone: contactPhone.trim(),
      relationship: contactRelation.trim() || "Trusted contact",
    });
    setContactName("");
    setContactPhone("");
    setContactRelation("");
    setContactConsent(false);
    setContactError(null);
    setJustAdded(true);
  };

  return (
    <div>
      <PageHeader
        kicker="SOS & trusted contacts · Preview only"
        title="Help, shared with consent"
        urdu="مدد اور اعتماد"
        description="Rehearse how a consent-based SOS share could work: choose trusted contacts, review the exact message, and copy it yourself. Nothing is dispatched, tracked, or sent by SafeSafar."
        icon="phone"
        actions={<Button href="/ride-safety" size="sm" variant="secondary" icon="shield">Safe Arrival</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="This screen is a demonstration of a future sharing flow. It does not contact emergency services, family, or anyone else, and it never reads your GPS location."
      />

      {/* Real emergency notice */}
      <section className="mb-6 overflow-hidden rounded-card border border-rose/25 bg-gradient-to-br from-rose-soft/80 via-white/70 to-paper p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose text-white">
            <Icon name="alert" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">In a real emergency, call first — don’t wait for an app</h2>
            <p className="mt-1 max-w-3xl text-[13.5px] leading-relaxed text-inkSoft">
              SafeSafar is a synthetic demo and cannot summon help. If you or someone else is in danger in Pakistan, call
              the real services below. These are real public helpline numbers; SafeSafar does not connect or dispatch them.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {REAL_HELP.map((help) => (
            <a
              key={help.number}
              href={`tel:${help.number}`}
              className="group flex items-center justify-between gap-3 rounded-tile border border-line bg-white/85 p-4 shadow-soft transition hover:-translate-y-0.5 hover:border-rose/30 hover:shadow-card"
            >
              <span>
                <span className="block text-sm font-semibold text-ink">{help.label}</span>
                <span className="mt-0.5 block text-xs text-inkMuted">{help.sub}</span>
              </span>
              <span className="flex items-center gap-1.5 font-display text-2xl font-semibold text-rose-deep">
                {help.number}
                <Icon name="phone" className="h-4 w-4 transition-transform group-hover:rotate-12" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* SOS preview trigger */}
        <div className="space-y-5">
          <Card className="relative overflow-hidden p-6 text-center sm:p-8">
            <div className="jaali pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
            <div className="relative">
              <p className="safar-kicker mb-2 justify-center">Simulated SOS sharing preview</p>
              <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Hold the thought, not the panic</h2>
              <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-inkSoft">
                In a real product, an SOS button should be hard to trigger by accident and clear about what happens next.
                Here, it opens a reviewable demo message — nothing is ever sent.
              </p>

              <div className="relative mx-auto my-7 grid h-52 w-52 place-items-center">
                <span className="absolute inset-0 rounded-full border border-rose/20" aria-hidden="true" />
                <span className="absolute inset-4 rounded-full border border-rose/25" aria-hidden="true" />
                <span className="absolute inset-8 rounded-full bg-rose/10 blur-md" aria-hidden="true" />
                <button
                  type="button"
                  onClick={openPreview}
                  className="animate-sos relative z-10 flex h-32 w-32 flex-col items-center justify-center rounded-full bg-gradient-to-br from-rose to-rose-deep text-white shadow-[0_20px_44px_rgba(184,58,82,0.45)] transition duration-200 hover:scale-[1.03] active:scale-95"
                  aria-label="Open simulated SOS share preview"
                >
                  <span className="font-display text-4xl font-bold leading-none tracking-[-0.02em]">SOS</span>
                  <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/80">Preview only</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="danger" icon="eye" onClick={openPreview}>Open share preview</Button>
                <Badge tone="rose" icon="lock">Nothing is sent</Badge>
              </div>

              <div className="mx-auto mt-6 grid max-w-md gap-2 text-left">
                {[
                  { icon: "lock" as const, title: "No real location", body: "The preview uses a fictional DEMO-AREA label, never GPS." },
                  { icon: "users" as const, title: "Consent first", body: "You choose which saved trusted contacts appear in the preview." },
                  { icon: "shield" as const, title: "You stay in control", body: "Copy or share the preview yourself — nothing leaves without you." },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-2.5 rounded-xl border border-line/80 bg-white/70 px-3 py-2.5">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-rose-soft text-rose-deep">
                      <Icon name={item.icon} className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-ink">{item.title}</p>
                      <p className="text-xs leading-relaxed text-inkSoft">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink">What a real SOS flow would need</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-inkSoft">
              {[
                "Explicit opt-in before sharing location with named contacts, with an easy stop control.",
                "A clear, honest explanation of who receives the alert and what they can do.",
                "Emergency calls always promoted first — sharing contacts never replaces calling 1122 / 15 / 115.",
                "Data minimisation: share an approximate area only for as long as needed, then stop.",
                "Accessibility: works with screen readers, large touch targets, and reduced-motion settings.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-soft text-emerald">
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
            <InlineNote tone="teal" icon="book" className="mt-4">
              Read more in <Link href="/data-methodology" className="font-semibold underline underline-offset-2">Data &amp; methodology</Link> about what this demo intentionally does not do.
            </InlineNote>
          </Card>
        </div>

        {/* Contacts */}
        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="safar-kicker mb-0.5">Trusted contacts · Simulated</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">People you might choose to share with</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                  Add fictional contacts to rehearse the flow. Use made-up numbers — never store real sensitive details in a demo.
                </p>
              </div>
              <Badge tone="teal">{state.contacts.length} saved</Badge>
            </div>

            {state.contacts.length === 0 ? (
              <EmptyState icon="users" title="No trusted contacts yet" description="Add a fictional contact below to try the preview." />
            ) : (
              <ul className="space-y-2.5">
                {state.contacts.map((contact) => (
                  <li key={contact.id} className="flex items-center gap-3 rounded-tile border border-line bg-white/70 p-3.5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-soft font-display text-sm font-semibold text-teal">
                      {contact.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
                        {contact.name} <SyntheticBadge label="Demo" />
                      </p>
                      <p className="mt-0.5 text-xs text-inkMuted">
                        {contact.relationship} · {contact.phone} · consent recorded
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeContact(contact.id)}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-white text-inkMuted transition hover:border-rose/30 hover:text-rose"
                      aria-label={`Remove ${contact.name}`}
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Contacts are stored only in <code className="rounded bg-sand px-1 py-0.5 text-[10px]">localStorage</code> under{" "}
              <code className="rounded bg-sand px-1 py-0.5 text-[10px]">safesafar.demo.v1</code>. Removing one affects only this browser.
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Add a fictional trusted contact</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Name" htmlFor="contact-name" required>
                <TextInput
                  id="contact-name"
                  value={contactName}
                  onChange={(event) => setContactName(event.target.value)}
                  placeholder="e.g. Bilal Khan (demo)"
                  maxLength={80}
                />
              </Field>
              <Field label="Phone (fictional)" htmlFor="contact-phone" required hint="Use a made-up number such as +92 300 0000000.">
                <TextInput
                  id="contact-phone"
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                  placeholder="+92 300 0000000"
                  inputMode="tel"
                  maxLength={24}
                />
              </Field>
              <Field label="Relationship" htmlFor="contact-relation" className="sm:col-span-2">
                <TextInput
                  id="contact-relation"
                  value={contactRelation}
                  onChange={(event) => setContactRelation(event.target.value)}
                  placeholder="e.g. Sister, friend, colleague"
                  maxLength={40}
                />
              </Field>
            </div>
            <div className="mt-3 rounded-tile border border-line bg-paper/70 p-3.5">
              <Toggle
                checked={contactConsent}
                onChange={setContactConsent}
                label="This is a fictional contact for my demo workspace"
                description="I confirm I am not entering a real person’s private details, and that this contact exists only for the simulation."
              />
            </div>
            {contactError && (
              <p className="mt-3 flex items-center gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3 py-2 text-[13px] font-medium text-rose-deep" role="alert">
                <Icon name="alert" className="h-4 w-4 shrink-0" /> {contactError}
              </p>
            )}
            {justAdded && (
              <p className="mt-3 flex items-center gap-2 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-3 py-2 text-[13px] font-medium text-leaf" role="status">
                <Icon name="check" className="h-4 w-4 shrink-0" /> Fictional contact added to your simulated workspace.
              </p>
            )}
            <Button className="mt-4" icon="plus" onClick={handleAddContact}>Add demo contact</Button>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-ink">Public helplines shown across SafeSafar</h2>
            <p className="mt-1 text-xs text-inkMuted">Real public numbers, listed for safety awareness only.</p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-3">
              {PUBLIC_HELPLINES.map((line) => (
                <div key={line.number} className="rounded-tile border border-line bg-paper/70 p-3">
                  <dt className="text-[11px] font-semibold text-inkSoft">{line.label}</dt>
                  <dd className="mt-0.5 font-display text-2xl font-semibold text-rose-deep">{line.number}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>

      {/* Preview modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="SOS share preview (simulated)"
        description="Review the message before anything else happens. Nothing is sent from this dialog."
        size="lg"
        footer={
          generatedMessage ? (
            <>
              <Button variant="ghost" onClick={() => setPreviewOpen(false)}>Close</Button>
              <Button variant="secondary" icon="share" onClick={() => void nativeShare()}>Share… (device)</Button>
              <Button icon={copied ? "check" : "copy"} onClick={() => void copyMessage()}>
                {copied ? "Copied" : "Copy message"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setPreviewOpen(false)}>Cancel</Button>
              <Button variant="danger" icon="eye" disabled={!consent || selectedContacts.length === 0} onClick={generatePreview}>
                Generate preview (not sent)
              </Button>
            </>
          )
        }
      >
        {state.contacts.length === 0 ? (
          <EmptyState
            icon="users"
            title="Add a fictional contact first"
            description="The SOS preview needs at least one trusted contact in your simulated workspace."
            action={<Button variant="secondary" onClick={() => setPreviewOpen(false)}>Back to contacts</Button>}
          />
        ) : generatedMessage ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-tile border border-leaf/25 bg-leaf-soft/60 p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-leaf text-paper">
                <Icon name="check" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">Preview generated — nothing was sent</p>
                <p className="text-xs leading-relaxed text-inkSoft">
                  Copy it or use your device&apos;s share sheet if you want to see how it looks outside the app. No alert was dispatched.
                </p>
              </div>
            </div>
            <div>
              <p className="safar-label">Exact preview message</p>
              <pre className="max-h-[300px] overflow-auto whitespace-pre-wrap rounded-tile border border-line bg-white p-4 font-sans text-[13px] leading-relaxed text-ink">
                {generatedMessage}
              </pre>
            </div>
            {copied && (
              <p className="flex items-center gap-2 text-[13px] font-medium text-leaf" role="status">
                <Icon name="check" className="h-4 w-4" /> Copied to your clipboard.
              </p>
            )}
            {shareError && (
              <InlineNote tone="marigold" icon="info">{shareError}</InlineNote>
            )}
            <InlineNote tone="marigold" icon="info">
              This is still a simulation. Real emergencies need a real call to Rescue 1122, Police 15, or Edhi 115.
            </InlineNote>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="safar-label">Choose fictional trusted contacts to include</p>
              <div className="space-y-2">
                {state.contacts.map((contact) => {
                  const checked = selectedContacts.includes(contact.id);
                  return (
                    <label
                      key={contact.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-tile border p-3.5 transition ${
                        checked ? "border-emerald/35 bg-emerald-soft/50" : "border-line bg-white/70"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) =>
                          setSelectedContacts((prev) =>
                            event.target.checked ? [...prev, contact.id] : prev.filter((id) => id !== contact.id),
                          )
                        }
                        className="mt-0.5 h-4 w-4 accent-emerald"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-ink">{contact.name}</span>
                        <span className="block text-xs text-inkMuted">{contact.relationship} · {contact.phone}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
            <Field label="Optional note in the preview" htmlFor="sos-note" hint="Keep it fictional and free of real personal details.">
              <TextArea id="sos-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={240} />
            </Field>
            <div className="rounded-tile border border-line bg-paper/70 p-3.5">
              <Toggle
                checked={consent}
                onChange={setConsent}
                label="I understand this is a simulation and nothing will be sent"
                description="Generating this preview logs a demo notification and audit entry in my browser. It does not contact any person or service."
              />
            </div>
            {selectedContacts.length === 0 && (
              <p className="text-xs font-medium text-rose" role="alert">Select at least one fictional contact to continue.</p>
            )}
            <InlineNote tone="teal" icon="lock">
              The preview always uses the fictional area <strong>DEMO-AREA-02, Lahore</strong> and never reads your device location.
            </InlineNote>
          </div>
        )}
      </Modal>
    </div>
  );
}
