"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Message, X } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import { cn } from "@/lib/format";
import { PUBLIC_API_URL } from "@/services/content";
import { PHONE_HINT, errorMessage, normalizePhone, whatsappBookingUrl } from "@/services/loungeStorage";
import { adminApi } from "@/services/adminApi";
import { useAdmin } from "./AdminShell";
import { Card, Loading, PageIntro } from "./fields";
import { useLoad } from "./ui";

function Status({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3 text-sm">
      <span className="text-body">{children}</span>
      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium", ok ? "bg-forest/10 text-forest" : "bg-amber-50 text-amber-800")}>
        {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
        {ok ? "Set" : "Not set"}
      </span>
    </li>
  );
}

const TEMPLATE_LABELS: Record<string, string> = {
  bookingConfirmed: "Booking confirmed",
  bookingCancelled: "Booking cancelled",
  bookingReminder: "3-hour reminder",
  membershipActivated: "Membership activated",
  lessonReceived: "Lesson request received",
};

export default function WhatsappSettings() {
  const { toast } = useAdmin();
  const { content } = useSite();
  const sys = useLoad(() => adminApi.system(), "system");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState<"test" | "reminders" | null>(null);

  if (!sys.data) return <Loading error={sys.error} />;
  const w = sys.data.whatsapp;
  const webhookUrl = `${PUBLIC_API_URL.replace(/\/api$/, "")}${w.webhookPath}`;
  const bookingLink = whatsappBookingUrl(content.contact.whatsappNumber);

  async function sendTest(e: React.FormEvent) {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (!p) return toast(PHONE_HINT, "error");
    setBusy("test");
    try {
      await adminApi.testWhatsapp(p);
      toast("Test message sent — check WhatsApp.");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(null);
    }
  }

  async function runReminders() {
    setBusy("reminders");
    try {
      const r = await adminApi.runReminders();
      toast(r.sent ? `Sent ${r.sent} reminder(s).` : "No bookings need a reminder right now.", r.sent ? "success" : "info");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageIntro title="WhatsApp & Settings" text="Connection status for the WhatsApp booking assistant. Secrets live in the API's .env file and are never shown here." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="WhatsApp Cloud API"
          aside={
            <span className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-semibold", w.configured ? "bg-forest text-white" : "bg-amber-100 text-amber-900")}>
              <span className={cn("h-2 w-2 rounded-full", w.configured ? "bg-emerald" : "bg-amber-500")} />
              {w.configured ? "Connected" : "Development mode"}
            </span>
          }
        >
          {!w.configured && (
            <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
              Messages are logged in the API console instead of being sent. Add <code className="font-mono">WHATSAPP_ACCESS_TOKEN</code> and{" "}
              <code className="font-mono">WHATSAPP_PHONE_NUMBER_ID</code> to <code className="font-mono">Golf-Backend/.env</code> and restart the API.
            </p>
          )}
          <ul className="divide-y divide-line">
            <Status ok={!!w.phoneNumberId}>Phone number ID {w.phoneNumberId && <span className="ml-1 font-mono text-mute">{w.phoneNumberId}</span>}</Status>
            <Status ok={w.configured}>Access token</Status>
            <Status ok={w.verifyTokenSet}>Webhook verify token</Status>
            <Status ok={w.signatureCheck}>App secret (signature check)</Status>
          </ul>
          <div className="mt-5">
            <p className="text-[12.5px] font-medium text-ink">Webhook callback URL</p>
            <div className="mt-1.5 flex gap-2">
              <input readOnly value={webhookUrl} className="field font-mono !text-[12.5px]" onFocus={(e) => e.target.select()} />
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(webhookUrl).then(() => toast("Copied webhook URL.", "info"))}
                className="shrink-0 rounded-xl border border-line px-4 text-[13px] hover:border-forest"
              >
                Copy
              </button>
            </div>
            <p className="mt-1.5 text-[12px] text-mute">Paste into Meta → WhatsApp → Configuration → Webhook, then subscribe to “messages”. API version {w.apiVersion}.</p>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Send a test message" text="The number must have messaged your business number in the last 24 hours.">
            <form onSubmit={sendTest} className="flex gap-2">
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 123 4567" className="field" aria-label="Test phone number" />
              <button type="submit" disabled={busy === "test" || !w.configured} className="shrink-0 rounded-xl bg-forest px-5 text-sm font-medium text-white hover:bg-forest-soft disabled:opacity-40">
                {busy === "test" ? "Sending…" : "Send"}
              </button>
            </form>
          </Card>
          <Card title="Booking reminders" text="Sent automatically every 15 minutes, about 3 hours before each booking.">
            <button onClick={runReminders} disabled={busy === "reminders"} className="rounded-full border border-line px-4 py-2 text-[13px] font-medium hover:border-forest disabled:opacity-50">
              {busy === "reminders" ? "Running…" : "Run reminder check now"}
            </button>
          </Card>
          <Card title="Website booking link">
            {bookingLink ? (
              <p className="flex items-center gap-2 text-sm text-body">
                <Message className="h-4 w-4 text-forest" />
                <a href={bookingLink} target="_blank" rel="noopener noreferrer" className="font-mono text-[12.5px] text-forest underline underline-offset-4">
                  {bookingLink}
                </a>
              </p>
            ) : (
              <p className="text-sm text-body">No WhatsApp number set — “Book via WhatsApp” buttons are hidden.</p>
            )}
            <Link href="/admin/content/contact" className="mt-3 inline-block text-[13px] font-medium text-forest underline underline-offset-4">
              Change in Contact & Hours
            </Link>
          </Card>
        </div>

        <Card title="Message templates" text="Approved templates are used for messages to guests outside WhatsApp's 24-hour window (e.g. web bookings). Set them in the API .env.">
          <ul className="divide-y divide-line">
            {Object.entries(w.templates).map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="text-body">{TEMPLATE_LABELS[k] ?? k}</span>
                {v ? <span className="font-mono text-[12.5px] text-forest">{v}</span> : <span className="text-[12.5px] text-mute">Plain text fallback</span>}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Booking engine">
          <ul className="divide-y divide-line text-sm">
            <li className="flex justify-between gap-4 py-3">
              <span className="text-body">Venue time zone</span>
              <span className="font-mono text-[12.5px] text-ink">{sys.data.timeZone}</span>
            </li>
            <li className="flex justify-between gap-4 py-3">
              <span className="text-body">Book up to</span>
              <span className="text-ink">{sys.data.maxAdvanceDays} days ahead</span>
            </li>
            <li className="flex justify-between gap-4 py-3">
              <span className="text-body">Website address</span>
              <span className="font-mono text-[12.5px] text-ink">{sys.data.frontendUrl}</span>
            </li>
          </ul>
          <p className="mt-3 text-[12px] text-mute">Change these with BUSINESS_TIMEZONE, MAX_ADVANCE_DAYS and FRONTEND_URL in the API .env.</p>
        </Card>
      </div>
    </>
  );
}
