"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, Lock, X } from "@/components/ui/Icons";
import Modal from "@/components/ui/Modal";
import { cn } from "@/lib/format";
import { errorMessage } from "@/services/loungeStorage";
import { adminApi, type PaymentMode, type PaymentProviderId, type PaymentProviderView, type PaymentSettingsInput, type PaymentSettingsView } from "@/services/adminApi";
import { useAdmin } from "./AdminShell";
import { Card, Field, Loading, PageIntro, TextArea, TextInput, Toggle } from "./fields";
import { Notice, fmtDateTime, useLoad } from "./ui";

const PROVIDERS: { id: PaymentProviderId; name: string; text: string }[] = [
  { id: "stripe", name: "Stripe", text: "Cards, Apple Pay, Google Pay" },
  { id: "square", name: "Square", text: "Cards, Apple Pay, Google Pay" },
  { id: "paypal", name: "PayPal", text: "PayPal balance, bank or card" },
  { id: "manual", name: "Manual", text: "Zelle or bank transfer" },
];
const nameOf = (id: string | null) => PROVIDERS.find((p) => p.id === id)?.name ?? "—";
const CURRENCIES = ["usd", "cad", "eur", "gbp", "aud"];

/** How the owner sets up each provider's webhook */
const WEBHOOKS: Record<Exclude<PaymentProviderId, "manual">, { open: (mode: PaymentMode) => string; events: string[]; finish: string }> = {
  stripe: {
    open: (m) => `In Stripe, switch to ${m} mode, then open Developers → Webhooks and add an endpoint.`,
    events: ["checkout.session.completed", "payment_intent.succeeded", "payment_intent.payment_failed"],
    finish: "Copy the signing secret (whsec_…) into the form and save. Test and live mode have different secrets.",
  },
  square: {
    open: (m) => `In the Square Developer Console, open your application, switch to ${m === "live" ? "Production" : "Sandbox"}, then open Webhooks → Subscriptions and add a subscription.`,
    events: ["payment.created", "payment.updated"],
    finish: "Copy the subscription’s Signature Key into the form and save. Sandbox and Production have different keys.",
  },
  paypal: {
    open: (m) => `In the PayPal Developer Dashboard, switch to ${m === "live" ? "Live" : "Sandbox"}, open your app and add a webhook.`,
    events: ["CHECKOUT.ORDER.APPROVED", "PAYMENT.CAPTURE.COMPLETED", "PAYMENT.CAPTURE.DENIED"],
    finish: "Copy the Webhook ID shown in the list into the form and save. Sandbox and Live have different IDs.",
  },
};

/** Are the keys needed to contact the provider typed in or already saved? */
function hasKeys(id: PaymentProviderId, d: Draft, s?: PaymentProviderView) {
  if (id === "stripe") return !!(d.secretKey || s?.hasSecretKey);
  if (id === "square") return !!((d.extra.accessToken || s?.extra.accessToken?.isSet) && d.extra.locationId);
  if (id === "paypal") return !!(d.publishableKey && (d.extra.clientSecret || s?.extra.clientSecret?.isSet));
  return false;
}

interface Draft {
  mode: PaymentMode;
  currency: string;
  publishableKey: string;
  secretKey: string;
  webhookSecret: string;
  extra: Record<string, string>;
}

/** Secrets always start blank: the server only ever sends masked previews. */
const draftFrom = (p?: PaymentProviderView): Draft => ({
  mode: p?.mode ?? "test",
  currency: p?.currency ?? "usd",
  publishableKey: p?.publishableKey ?? "",
  secretKey: "",
  webhookSecret: "",
  extra: { locationId: p?.extra.locationId?.value ?? "", webhookId: p?.extra.webhookId?.value ?? "", instructions: p?.extra.instructions?.value ?? "", accessToken: "", clientSecret: "" },
});

function SecretInput({ label, value, onChange, saved, placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; saved: string | null; placeholder: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} hint={saved ? `Saved as ${saved}. Leave blank to keep it.` : hint}>
      <span className="relative block">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder={saved ?? placeholder}
          maxLength={300}
          autoComplete="new-password"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          className="field !pr-12 font-mono !text-[13px]"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          disabled={!value}
          aria-label={show ? `Hide ${label}` : `Show ${label}`}
          className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-mute hover:bg-mist hover:text-ink disabled:opacity-30"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </Field>
  );
}

function ModeBadge({ mode }: { mode: PaymentMode }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]", mode === "live" ? "bg-red-600 text-white" : "bg-amber-100 text-amber-900")}>
      {mode === "live" ? "LIVE" : "TEST"}
    </span>
  );
}

function StatusCard({ view }: { view: PaymentSettingsView }) {
  const active = view.providers.find((p) => p.isEnabled);
  // nothing enabled: describe the settings saved most recently
  const shown = active ?? view.providers[0];
  const online = !!shown && shown.provider !== "manual";
  const verified = online ? shown.lastVerifiedAt : null;
  const rows: [string, React.ReactNode][] = [
    ["Active provider", active ? nameOf(active.provider) : "None"],
    ["Mode", online ? <ModeBadge key="m" mode={shown.mode} /> : "—"],
    [
      "Connection",
      !online ? (
        "—"
      ) : (
        <span key="c" className={cn("inline-flex items-center gap-1.5 font-medium", verified ? "text-forest" : "text-amber-800")}>
          {verified ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
          {verified ? "Verified" : hasKeys(shown.provider, draftFrom(shown), shown) ? "Not verified" : "No keys saved"}
        </span>
      ),
    ],
    ["Last verified", verified ? fmtDateTime(verified) : "—"],
    ["Last updated", shown ? `${fmtDateTime(shown.updatedAt)}${shown.updatedBy ? ` by ${shown.updatedBy}` : ""}` : "—"],
  ];
  return (
    <Card
      title="Status"
      aside={
        <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-semibold", active ? "bg-forest text-white" : "bg-mist text-body")}>
          {active ? "Payments on" : "Payments off"}
        </span>
      }
    >
      <dl className="divide-y divide-line text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 py-3">
            <dt className="text-body">{k}</dt>
            <dd className="text-right break-words text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** Admin → Payments: the owner's own gateway keys. Saved encrypted; changes apply to the next booking. */
export default function PaymentSettings() {
  const { toast } = useAdmin();
  const settings = useLoad(() => adminApi.paymentSettings(), "payments");
  const [picked, setPicked] = useState<PaymentProviderId | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<PaymentProviderId, Draft>>>({});
  const [busy, setBusy] = useState<"test" | "save" | "toggle" | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmLive, setConfirmLive] = useState(false);

  if (!settings.data) return <Loading error={settings.error} />;
  const view = settings.data;
  const provider = picked ?? view.activeProvider ?? view.providers[0]?.provider ?? "stripe";
  const saved = view.providers.find((p) => p.provider === provider);
  const initial = draftFrom(saved);
  const draft = drafts[provider] ?? initial;
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const info = PROVIDERS.find((p) => p.id === provider)!;
  const extraSaved = (k: string) => saved?.extra[k]?.value ?? null;

  const set = (p: Partial<Draft>) => {
    setDrafts((d) => ({ ...d, [provider]: { ...draft, ...p } }));
    setResult(null);
  };
  const setExtra = (k: string, v: string) => set({ extra: { ...draft.extra, [k]: v } });
  const input = (): PaymentSettingsInput => ({ provider, ...draft });

  async function run(kind: "test" | "save" | "toggle", fn: () => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    setResult(null);
    try {
      await fn();
    } catch (err) {
      const message = errorMessage(err);
      setResult({ ok: false, message });
      toast(message, "error");
    } finally {
      setBusy(null);
    }
  }

  const test = () =>
    run("test", async () => {
      setResult(await adminApi.testPayments(input()));
      settings.setData(await adminApi.paymentSettings());
    });

  const save = () =>
    run("save", async () => {
      const next = await adminApi.savePayments(input());
      settings.setData(next);
      setDrafts((d) => ({ ...d, [provider]: undefined })); // drops typed secrets from memory
      if (next.check) setResult(next.check);
      toast(next.check && !next.check.ok ? `Saved, but the ${info.name} check failed.` : "Payment settings saved.", next.check && !next.check.ok ? "info" : "success");
    });

  const toggle = (on: boolean) =>
    run("toggle", async () => {
      setConfirmLive(false);
      settings.setData(await adminApi.enablePayments(provider, on));
      toast(on ? `${info.name} payments are on.` : "Online payments are off. Guests can still book and pay at the venue.");
    });

  return (
    <>
      <PageIntro title="Payments" text="Connect your own payment account. Keys are encrypted when saved and never shown again in full. Changes apply to the next booking." />
      {!view.encryptionReady && (
        <div className="mb-6">
          <Notice tone="error">
            The server’s encryption key (<code className="font-mono">PAYMENT_ENCRYPTION_KEY</code>) is missing or invalid, so payment settings can’t be saved yet. Ask your developer to add it to the API’s .env file.
          </Notice>
        </div>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card title="Payment provider">
            <div role="radiogroup" aria-label="Payment provider" className="grid gap-3 sm:grid-cols-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={p.id === provider}
                  onClick={() => {
                    setPicked(p.id);
                    setResult(null);
                  }}
                  className={cn("rounded-xl border px-4 py-3 text-left transition", p.id === provider ? "border-forest bg-forest/5 ring-1 ring-forest" : "border-line hover:border-forest/40")}
                >
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold text-ink">
                    {p.name}
                    {view.activeProvider === p.id ? <span className="text-[11px] font-semibold text-forest">On</span> : null}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] text-mute">{p.text}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card title={`${info.name} details`} aside={provider !== "manual" ? <ModeBadge mode={draft.mode} /> : undefined}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
              autoComplete="off"
              noValidate
              className="space-y-5"
            >
              {saved && !saved.credentialsReadable && view.encryptionReady && (
                <Notice tone="error">The saved keys can no longer be read because the server’s encryption key changed. Enter every key again and save.</Notice>
              )}

              {provider !== "manual" && (
                <div>
                  <p className="mb-1.5 text-[12.5px] font-medium text-ink">Mode</p>
                  <div className="inline-flex rounded-xl border border-line p-1">
                    {(["test", "live"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={draft.mode === m}
                        onClick={() => set({ mode: m })}
                        className={cn("rounded-lg px-4 py-2 text-[13px] font-semibold transition", draft.mode === m ? (m === "live" ? "bg-red-600 text-white" : "bg-ink text-white") : "text-body hover:bg-mist")}
                      >
                        {m === "live" ? "Live mode" : "Test mode"}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3">
                    {draft.mode === "live" ? (
                      <Notice tone="warn">Live mode charges real money. Use your {provider === "square" ? "Production" : "live"} keys, and a webhook created in {provider === "square" ? "Production" : "live mode"}.</Notice>
                    ) : (
                      <p className="text-[12px] text-mute">{provider === "stripe" ? "Test mode takes no real money. Only test cards work." : `Test mode uses your ${info.name} Sandbox account and takes no real money.`}</p>
                    )}
                  </div>
                </div>
              )}

              {provider === "stripe" && (
                <>
                  <TextInput label="Publishable key" value={draft.publishableKey} onChange={(v) => set({ publishableKey: v.trim() })} max={300} placeholder={`pk_${draft.mode}_…`} autoComplete="off" hint="Stripe → Developers → API keys" />
                  <SecretInput key={`sk-${saved?.updatedAt}`} label="Secret key" value={draft.secretKey} onChange={(v) => set({ secretKey: v })} saved={saved?.hasSecretKey ? (saved.secretKeyPreview ?? "••••") : null} placeholder={`sk_${draft.mode}_…`} hint="Stripe → Developers → API keys. Never share this key." />
                  <SecretInput key={`wh-${saved?.updatedAt}`} label="Webhook signing secret" value={draft.webhookSecret} onChange={(v) => set({ webhookSecret: v })} saved={saved?.hasWebhookSecret ? (saved.webhookSecretPreview ?? "••••") : null} placeholder="whsec_…" hint="Shown by Stripe after you add the webhook below." />
                </>
              )}
              {provider === "square" && (
                <>
                  <SecretInput key={`sq-${saved?.updatedAt}`} label="Access token" value={draft.extra.accessToken} onChange={(v) => setExtra("accessToken", v)} saved={extraSaved("accessToken")} placeholder="EAAA…" hint={`Square Developer Console → your application → Credentials (${draft.mode === "live" ? "Production" : "Sandbox"})`} />
                  <TextInput label="Location ID" value={draft.extra.locationId} onChange={(v) => setExtra("locationId", v.trim())} max={100} autoComplete="off" hint="Square Developer Console → your application → Locations" />
                  <SecretInput key={`sw-${saved?.updatedAt}`} label="Webhook signature key" value={draft.webhookSecret} onChange={(v) => set({ webhookSecret: v })} saved={saved?.hasWebhookSecret ? (saved.webhookSecretPreview ?? "••••") : null} placeholder="Signature key" hint="Shown by Square after you add the webhook on this page." />
                </>
              )}
              {provider === "paypal" && (
                <>
                  <TextInput label="Client ID" value={draft.publishableKey} onChange={(v) => set({ publishableKey: v.trim() })} max={300} autoComplete="off" hint={`PayPal Developer Dashboard → Apps & Credentials (${draft.mode === "live" ? "Live" : "Sandbox"})`} />
                  <SecretInput key={`pp-${saved?.updatedAt}`} label="Client secret" value={draft.extra.clientSecret} onChange={(v) => setExtra("clientSecret", v)} saved={extraSaved("clientSecret")} placeholder="Client secret" hint="In the same PayPal app, under the Client ID." />
                  <TextInput label="Webhook ID" value={draft.extra.webhookId} onChange={(v) => setExtra("webhookId", v.trim())} max={100} autoComplete="off" hint="Shown by PayPal after you add the webhook on this page." />
                </>
              )}
              {provider !== "manual" && (
                <Field label="Currency" className="max-w-[200px]">
                  <select value={draft.currency} onChange={(e) => set({ currency: e.target.value })} className="field">
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              {provider === "manual" && (
                <TextArea
                  label="Payment instructions"
                  value={draft.extra.instructions}
                  onChange={(v) => setExtra("instructions", v)}
                  max={1000}
                  hint="Shown to everyone who books on the website, so include only what guests need (for example your Zelle email). Bookings are confirmed right away; check the money arrived yourself."
                />
              )}

              {result && (
                <div role="status">
                  <Notice tone={result.ok ? "ok" : "error"}>{result.message}</Notice>
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-line pt-5">
                <button type="submit" disabled={!!busy || !dirty || !view.encryptionReady} className="rounded-full bg-forest px-6 py-2.5 text-sm font-medium text-white hover:bg-forest-soft disabled:opacity-40">
                  {busy === "save" ? "Saving…" : "Save settings"}
                </button>
                {provider !== "manual" && (
                  <button type="button" onClick={test} disabled={!!busy || !hasKeys(provider, draft, saved)} className="rounded-full border border-line px-6 py-2.5 text-sm font-medium text-ink hover:border-forest disabled:opacity-40">
                    {busy === "test" ? "Testing…" : "Test connection"}
                  </button>
                )}
              </div>
              <p className="flex items-center gap-2 text-[12px] text-mute">
                <Lock className="h-3.5 w-3.5 shrink-0" /> Secrets are encrypted before they are stored.
              </p>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <StatusCard view={view} />

          <Card title={provider === "manual" ? "Show instructions" : "Take online payments"}>
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-body">
                {provider === "manual"
                  ? "When on, guests see your payment instructions with their booking."
                  : `When on, guests pay with ${info.name} before a website booking is confirmed. When off, they book and pay at the venue.`}
              </p>
              <Toggle
                checked={!!saved?.isEnabled}
                disabled={!!busy || (!saved?.isEnabled && (!saved || dirty))}
                onChange={(on) => (on && provider !== "manual" && saved?.mode === "live" ? setConfirmLive(true) : void toggle(on))}
                label={`${info.name} payments`}
              />
            </div>
            {!saved?.isEnabled && (!saved || dirty) && <p className="mt-3 text-[12px] text-mute">Save your settings first.</p>}
            {!saved?.isEnabled && view.activeProvider && view.activeProvider !== provider && (
              <p className="mt-3 text-[12px] text-mute">Only one provider can be on. Turning this on switches {nameOf(view.activeProvider)} off.</p>
            )}
            {saved?.isEnabled && provider !== "manual" && saved.mode === "test" && (
              <div className="mt-4">
                <Notice tone="warn">Payments are on in test mode: website guests can’t pay with real money.</Notice>
              </div>
            )}
          </Card>

          {provider !== "manual" && (
            <Card title={`${info.name} webhook`} text={`${info.name} uses this address to tell your website that a payment went through.`}>
              <div className="flex items-center gap-3 rounded-xl border border-line bg-mist/50 p-3">
                <code className="min-w-0 flex-1 font-mono text-[12px] break-all text-ink select-all">{view.webhookUrls[provider]}</code>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(view.webhookUrls[provider]).then(() => toast("Copied webhook URL.", "info"))}
                  className="shrink-0 rounded-lg border border-line bg-white px-4 py-2 text-[13px] hover:border-forest"
                >
                  Copy
                </button>
              </div>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-[13px] leading-relaxed text-body">
                <li>{WEBHOOKS[provider].open(draft.mode)}</li>
                <li>Paste the address above exactly as shown.</li>
                <li>
                  Select these events:
                  <ul className="mt-1.5 space-y-1">
                    {WEBHOOKS[provider].events.map((e) => (
                      <li key={e} className="font-mono text-[12px] break-all text-ink">
                        {e}
                      </li>
                    ))}
                  </ul>
                </li>
                <li>{WEBHOOKS[provider].finish}</li>
              </ol>
            </Card>
          )}
        </div>
      </div>

      <Modal open={confirmLive} onClose={() => setConfirmLive(false)} title="Turn on live payments?">
        <p className="text-sm leading-relaxed text-body">Guests will be charged real money when they book on the website. It goes to the {info.name} account these keys belong to.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmLive(false)} className="rounded-full px-5 py-2.5 text-sm text-body hover:bg-mist">
            Cancel
          </button>
          <button type="button" onClick={() => void toggle(true)} className="rounded-full bg-red-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-red-700">
            Turn on live payments
          </button>
        </div>
      </Modal>
    </>
  );
}
