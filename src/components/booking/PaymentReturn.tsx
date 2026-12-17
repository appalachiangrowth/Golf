"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { Check, Clock, X } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import { cn, currency, formatDateLong, formatHour } from "@/lib/format";
import { abandonPayment, fetchPaymentStatus, takeCheckout, type PaymentReceipt } from "@/services/loungeStorage";

const POLLS = 10;
const UUID = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type View = PaymentReceipt["state"] | "checking" | "unknown";

/**
 * Shown when the guest comes back from Stripe, Square or PayPal (/?payment=success|cancelled&ref=…),
 * or presses the browser's back button there. Providers may add their own parameters to the address.
 * The result is always read from the API, never from the address bar.
 */
export default function PaymentReturn() {
  const { openBooking, openDrawer, refresh } = useLounge();
  const { contactInfo: ci } = useSite();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("checking");
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const remembered = takeCheckout();
    const returned = q.get("payment");
    const inUrl = returned === "success" || returned === "cancelled" ? UUID.exec(q.get("ref") ?? "")?.[0] : undefined;
    const ref = inUrl ?? remembered;
    const kind = inUrl ? returned : "cancelled";
    let alive = true;

    // Back button, page restored from memory: free the slot quietly, the booking window is still open
    const onShow = (e: PageTransitionEvent) => {
      const left = e.persisted && takeCheckout();
      if (!left) return;
      void abandonPayment(left)
        .then((r) => {
          if (!alive || r.state === "cancelled") return;
          setReceipt(r);
          setView(r.state);
          setOpen(true);
        })
        .catch(() => undefined);
    };
    window.addEventListener("pageshow", onShow);
    const stop = () => {
      alive = false;
      window.removeEventListener("pageshow", onShow);
    };
    if (!ref) return stop;

    void (async () => {
      setOpen(true);
      let last: PaymentReceipt | null = null;
      for (let i = 0; i < POLLS && alive; i++) {
        try {
          last = kind === "cancelled" && i === 0 ? await abandonPayment(ref) : await fetchPaymentStatus(ref);
          if (last.state !== "pending") break;
        } catch {
          /* try again */
        }
        await wait(2000);
      }
      if (!alive) return;
      // clean the address so a reload doesn't show this again
      window.history.replaceState(null, "", window.location.pathname);
      setReceipt(last);
      setView(last?.state ?? "unknown");
      if (last?.state === "paid") refresh();
    })();
    return stop;
    // run once per page load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => setOpen(false);
  const contact = ci.phone ? ` at ${ci.phone}` : "";
  const COPY: Record<View, { title: string; text: string }> = {
    checking: { title: "Checking your payment…", text: "This takes a few seconds. Please keep this page open." },
    paid: { title: "You're booked!", text: "Payment received. Show this receipt at the front desk. A copy is on its way to your WhatsApp." },
    pending: { title: "Payment still processing", text: `We haven't received confirmation yet. Please don't pay again. If you don't get a WhatsApp message soon, contact us${contact}.` },
    cancelled: { title: "Booking not completed", text: "You weren't charged, and the time slot has been released. You can book again whenever you're ready." },
    refund_due: { title: "That slot was just taken", text: `Your payment went through, but the slot had already been released to someone else. We'll refund you. Please contact us${contact} and quote the booking ID below.` },
    unknown: { title: "We couldn't check your payment", text: `Please don't pay again. Contact us${contact} and we'll check it for you.` },
  };
  const good = view === "paid";
  const waiting = view === "checking" || view === "pending";

  return (
    <Modal open={open} onClose={close} title="Your booking">
      <div className="text-center" aria-live="polite">
        <span className={cn("mx-auto grid h-14 w-14 place-items-center rounded-full", good ? "bg-forest text-white" : "bg-mist text-ink", view === "checking" && "animate-pulse")}>
          {good ? <Check className="h-6 w-6" strokeWidth={2.6} /> : waiting ? <Clock className="h-6 w-6" /> : <X className="h-6 w-6" />}
        </span>
        <h3 className="mt-5 text-[26px] leading-tight font-extrabold tracking-[-0.03em] text-ink">{COPY[view].title}</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-body">{COPY[view].text}</p>
      </div>
      {receipt && (view === "paid" || view === "pending" || view === "refund_due") && (
        <dl className="mt-6 grid grid-cols-2 gap-y-4 rounded-2xl border border-line px-5 py-4 text-sm">
          {[
            ["Booking ID", receipt.bookingCode],
            ["Room", receipt.roomName],
            ["Date", formatDateLong(receipt.bookingDate)],
            ["Time", `${formatHour(receipt.startHour)} – ${formatHour(receipt.startHour + receipt.durationHours)}`],
            [view === "pending" ? "Total" : "Paid", currency(receipt.totalAmount)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-mute">{k}</dt>
              <dd className="font-semibold text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {view !== "checking" && (
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {view === "paid" ? (
            <Button
              variant="dark"
              onClick={() => {
                close();
                openDrawer();
              }}
            >
              View My Bookings
            </Button>
          ) : view === "cancelled" ? (
            <Button
              variant="dark"
              onClick={() => {
                close();
                openBooking();
              }}
            >
              Book again
            </Button>
          ) : (
            <Button variant="outline" onClick={close}>
              Close
            </Button>
          )}
        </div>
      )}
    </Modal>
  );
}
