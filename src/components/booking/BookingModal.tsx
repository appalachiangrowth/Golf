"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { ArrowRight, Check, Mail, MapPin, Phone, WhatsApp } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import {
  PHONE_HINT,
  calculatePrice,
  createBooking,
  errorMessage,
  fetchAvailability,
  fetchQuote,
  getSlotStatus,
  normalizePhone,
  saveSession,
  whatsappBookingUrl,
  type SlotStatus,
} from "@/services/loungeStorage";
import { cn, currency, formatDateLong, formatHour, fromDateKey, nextDays } from "@/lib/format";
import type { BayId, Booking, PricingBreakdown } from "@/types/lounge";

type Step = "select" | "review" | "done";

const STATUS_LABEL: Record<SlotStatus, string> = {
  available: "",
  booked: "Booked",
  conflict: "Overlaps",
  closing: "Past close",
  past: "Passed",
};

const STEPS = ["Room & time", "Review", "Confirmed"];

function Label({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-3 text-[11px] font-semibold tracking-[0.2em] text-ink uppercase">
      <span className="tabular-nums text-mute">0{n}</span>
      {children}
    </p>
  );
}

export default function BookingModal() {
  const { bookingOpen, closeBooking, bookingPreset, bookings, membership, session, openDrawer } = useLounge();
  const { bays: BAYS, content, plan: sitePlan, pricing, clubRentalText, contactInfo: ci } = useSite();
  const BRAND = content.brand;

  const [step, setStep] = useState<Step>("select");
  const [bayId, setBayId] = useState<BayId>(BAYS[0]?.id ?? "bay-1");
  const [days, setDays] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [duration, setDuration] = useState<number>(1);
  const [startHour, setStartHour] = useState<number | null>(null);
  const [guestName, setGuestName] = useState("");
  const [clubRental, setClubRental] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Booking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Live availability from the API for the selected room + date
  const [booked, setBooked] = useState<Set<number>>(() => new Set());
  // Opening hours for the selected date (Admin → Contact & Hours)
  const [dayHours, setDayHours] = useState<{ closed: boolean; open: number; lastStart: number; close: number } | null>(null);
  const [bookedReady, setBookedReady] = useState(false);
  const [availabilityKey, setAvailabilityKey] = useState(0);
  // Authoritative price (member pricing for the entered WhatsApp number)
  const [quote, setQuote] = useState<(PricingBreakdown & { isMember: boolean }) | null>(null);

  // Latest saved details, read when the modal opens (kept in refs so saving the
  // session after confirming doesn't re-trigger the reset below)
  const sessionName = useRef("");
  const sessionPhone = useRef("");
  useEffect(() => {
    sessionName.current = session?.name ?? "";
    sessionPhone.current = session?.phone ?? "";
  }, [session?.name, session?.phone]);

  // Reset the flow every time the modal opens
  useEffect(() => {
    if (!bookingOpen) return;
    const d = nextDays(14);
    setDays(d);
    setDate(d[0]);
    const preset = BAYS.find((b) => b.id === bookingPreset) ?? BAYS[0];
    setBayId(preset?.id ?? "bay-1");
    setDuration(preset?.minDuration ?? 1);
    setClubRental(false);
    setStartHour(null);
    setStep("select");
    setError(null);
    setReceipt(null);
    setSubmitting(false);
    setGuestName(sessionName.current);
    setPhone(sessionPhone.current);
  }, [bookingOpen, bookingPreset, BAYS]);

  // Hours already taken for this bay + date — fetched live so web and WhatsApp
  // bookings never overlap. Re-fetched after any booking change.
  useEffect(() => {
    if (!bookingOpen || !date) return;
    const ctrl = new AbortController();
    setBookedReady(false);
    fetchAvailability(bayId, date, ctrl.signal)
      .then((a) => {
        setBooked(a.booked);
        setDayHours({ closed: a.closed, open: a.openHour, lastStart: a.lastStartHour, close: a.closeHour });
        setBookedReady(true);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setBooked(new Set());
        setError(errorMessage(err));
      });
    return () => ctrl.abort();
  }, [bookingOpen, bayId, date, bookings, availabilityKey]);

  const bay = BAYS.find((b) => b.id === bayId) ?? BAYS[0];
  const durations = useMemo(() => {
    const min = bay?.minDuration ?? 1;
    const max = Math.max(min, bay?.maxDuration ?? 3);
    return Array.from({ length: max - min + 1 }, (_, i) => min + i);
  }, [bay?.minDuration, bay?.maxDuration]);

  // keep the chosen length inside the room's allowed range
  useEffect(() => {
    if (!durations.includes(duration)) setDuration(durations[0]);
  }, [durations, duration]);

  const HOURS = useMemo(() => {
    if (!dayHours || dayHours.closed) return [];
    return Array.from({ length: dayHours.lastStart - dayHours.open + 1 }, (_, i) => dayHours.open + i);
  }, [dayHours]);

  const statuses = useMemo(
    () => (date && dayHours ? HOURS.map((h) => ({ hour: h, status: getSlotStatus(date, h, duration, booked, dayHours.close) })) : []),
    [date, duration, booked, HOURS, dayHours],
  );

  // Clear selection if it became invalid
  useEffect(() => {
    if (startHour === null) return;
    const s = statuses.find((x) => x.hour === startHour);
    if (!s || s.status !== "available") setStartHour(null);
  }, [statuses, startHour]);

  const normalizedPhone = normalizePhone(phone);

  // On the review step, price the booking server-side for the entered number
  useEffect(() => {
    setQuote(null);
    if (step !== "review" || startHour === null) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetchQuote({ bayId, startHour, duration, clubRental, phone: normalizedPhone ?? undefined }, ctrl.signal)
        .then(setQuote)
        .catch(() => undefined);
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [step, bayId, startHour, duration, clubRental, normalizedPhone]);

  const memberPricing = quote ? quote.isMember : !!membership;
  const plan = memberPricing ? sitePlan : undefined;
  const preview = calculatePrice(bay ?? { hourlyRate: 0, peakRate: null }, startHour ?? dayHours?.open ?? 10, duration, !!membership, clubRental, pricing);
  const price = quote ?? preview;
  const whatsappUrl = whatsappBookingUrl(content.contact.whatsappNumber);

  async function confirm() {
    if (startHour === null || submitting) return;
    if (!normalizedPhone) {
      setError(`Please add your WhatsApp number. ${PHONE_HINT}.`);
      return;
    }
    setError(null);
    setSubmitting(true);
    const result = await createBooking({ bayId, date, startHour, duration, guestName, clubRental, phone: normalizedPhone });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.reason);
      if (result.conflict) {
        setStep("select");
        setStartHour(null);
        setAvailabilityKey((k) => k + 1);
      }
      return;
    }
    saveSession({ name: guestName.trim() || result.booking.guestName, phone: normalizedPhone });
    setReceipt(result.booking);
    setStep("done");
  }

  const stepIndex = step === "select" ? 0 : step === "review" ? 1 : 2;
  const rentalLabel = `Club rental`;

  const summary = (
    <div className="rounded-xl border border-line bg-ivory p-5">
      <p className="text-[11px] font-semibold tracking-[0.2em] text-mute uppercase">Summary</p>
      <p className="display mt-3 text-xl text-ink">{bay?.name}</p>
      <p className="mt-1 text-sm text-body">
        {startHour === null
          ? "Choose a time to see your total."
          : `${formatDateLong(date)} · ${formatHour(startHour)} – ${formatHour(startHour + duration)}`}
      </p>
      <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-body">
            {price.roomSubtotal === price.hourlyRate * duration
              ? `Room rate · ${currency(price.hourlyRate)} × ${duration} hr${duration > 1 ? "s" : ""}`
              : `Room · ${duration} hrs (${price.peakHours} at peak rate)`}
          </dt>
          <dd className="tabular-nums text-ink">{currency(price.roomSubtotal)}</dd>
        </div>
        {price.clubRental > 0 && (
          <div className="flex justify-between">
            <dt className="text-body">{rentalLabel}</dt>
            <dd className="tabular-nums text-ink">{currency(price.clubRental)}</dd>
          </div>
        )}
        {price.discount > 0 && (
          <div className="flex justify-between text-emerald">
            <dt>Member discount</dt>
            <dd className="tabular-nums">−{currency(price.discount)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-medium text-ink">Total</dt>
          <dd className="display text-2xl text-ink tabular-nums">{startHour === null ? "—" : currency(price.total)}</dd>
        </div>
      </dl>
      {plan ? (
        <p className="mt-4 text-xs text-emerald">
          Member pricing active: Off-Peak ${plan.hourlyDiscount.offPeak} · Standard ${plan.hourlyDiscount.standard} · Peak $
          {plan.hourlyDiscount.peak} off per hour.
        </p>
      ) : (
        <p className="mt-4 text-xs text-mute">Members save $20 per hour (Off-Peak & Standard) and $15 per hour at Peak times.</p>
      )}
    </div>
  );

  return (
    <Modal open={bookingOpen} onClose={closeBooking} className="sm:max-w-4xl" title={BRAND.ctaLabel}>
      {/* progress */}
      <ol className="mb-8 grid grid-cols-3 gap-3">
        {STEPS.map((label, i) => (
          <li key={label}>
            <div className="h-px w-full bg-line">
              <motion.div
                className="h-px bg-ink"
                initial={false}
                animate={{ width: i <= stepIndex ? "100%" : "0%" }}
                transition={{ duration: 0.4 }}
              />
            </div>
            <p className={cn("mt-2 text-[11px] tracking-[0.14em] uppercase", i <= stepIndex ? "text-ink" : "text-mute")}>{label}</p>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        {step === "select" && (
          <motion.div
            key="select"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_300px]"
          >
            <div className="space-y-8">
              {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

              <fieldset className="min-w-0">
                <legend className="w-full">
                  <Label n={1}>Simulator room</Label>
                </legend>
                <div className="divide-y divide-line rounded-xl border border-line">
                  {BAYS.map((b) => {
                    const active = bayId === b.id;
                    return (
                      <button
                        key={b.id}
                        onClick={() => setBayId(b.id)}
                        className={cn("flex w-full items-center gap-4 px-4 py-3.5 text-left transition", active ? "bg-ivory" : "hover:bg-ivory/60")}
                      >
                        <span className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-full border", active ? "border-ink" : "border-line")}>
                          {active && <span className="h-2 w-2 rounded-full bg-forest" />}
                        </span>
                        <span className="flex-1">
                          <span className="block text-sm font-medium text-ink">{b.name}</span>
                          <span className="block text-xs text-mute">{b.capacity}</span>
                        </span>
                        <span className="text-sm tabular-nums text-ink">
                          {currency(b.hourlyRate)}
                          <span className="text-mute"> / hr</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="w-full">
                  <Label n={2}>Date</Label>
                </legend>
                <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {days.map((d) => {
                    const dt = fromDateKey(d);
                    const active = d === date;
                    return (
                      <button
                        key={d}
                        onClick={() => setDate(d)}
                        className={cn(
                          "flex w-[60px] shrink-0 flex-col items-center rounded-xl border py-2.5 transition",
                          active ? "border-forest bg-forest text-white" : "border-line text-ink hover:border-forest/40",
                        )}
                      >
                        <span className={cn("text-[10px] tracking-[0.12em] uppercase", active ? "text-white/70" : "text-mute")}>
                          {dt.toLocaleDateString(undefined, { weekday: "short" })}
                        </span>
                        <span className="mt-0.5 text-lg font-medium tabular-nums">{dt.getDate()}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="w-full">
                  <Label n={3}>Duration</Label>
                </legend>
                <div className="inline-flex rounded-full border border-line p-1">
                  {durations.map((d) => (
                    <button
                      key={d}
                      onClick={() => setDuration(d)}
                      className={cn(
                        "rounded-full px-5 py-1.5 text-sm transition",
                        duration === d ? "bg-forest text-white" : "text-body hover:text-ink",
                      )}
                    >
                      {d === 1 ? "1 hr" : `${d} hrs`}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="w-full">
                  <Label n={4}>Time</Label>
                </legend>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {statuses.map(({ hour, status }) => {
                    const selected = startHour === hour;
                    const disabled = status !== "available" || !bookedReady;
                    return (
                      <button
                        key={hour}
                        disabled={disabled}
                        onClick={() => setStartHour(hour)}
                        title={disabled ? STATUS_LABEL[status] : hour >= pricing.peakStartHour ? "Peak" : undefined}
                        className={cn(
                          "rounded-full border px-3 py-2 text-[13px] tabular-nums transition",
                          selected && "border-forest bg-forest text-white",
                          !selected && !disabled && "border-line text-ink hover:border-ink",
                          disabled && "cursor-not-allowed border-transparent bg-mist text-mute/60",
                          status === "booked" && "line-through",
                        )}
                      >
                        {formatHour(hour)}
                        {status === "booked" && <span className="sr-only"> (Booked)</span>}
                      </button>
                    );
                  })}
                </div>
                {bookedReady && dayHours?.closed && (
                  <p className="rounded-xl border border-line bg-mist/60 px-4 py-3 text-sm text-body">
                    We&apos;re closed on this day — please choose another date.
                  </p>
                )}
                <p className="mt-3 text-xs text-mute">
                  {bookedReady ? "Struck-through times are already booked." : "Checking live availability…"}
                </p>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="w-full">
                  <Label n={5}>Clubs</Label>
                </legend>
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line px-4 py-3.5 transition hover:border-ink/40">
                  <span className="text-sm">
                    <span className="block font-medium text-ink">
                      Rent clubs <span className="font-normal text-mute">· +{currency(pricing.clubRentalFee)}</span>
                    </span>
                    <span className="text-xs text-mute">{clubRentalText}</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={clubRental}
                    onChange={(e) => setClubRental(e.target.checked)}
                    className="h-4 w-4 shrink-0 accent-[#0E7C14]"
                  />
                </label>
              </fieldset>
            </div>

            <div className="lg:sticky lg:top-0 lg:self-start">
              {summary}
              <Button
                variant="dark"
                size="lg"
                className="mt-4 w-full"
                disabled={startHour === null}
                onClick={() => {
                  setError(null);
                  setStep("review");
                }}
              >
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
              {whatsappUrl && (
                <>
                  <p className="mt-4 text-center text-[11px] tracking-[0.14em] text-mute uppercase">or</p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-paper px-7 text-[15px] font-medium text-ink transition-colors duration-200 hover:border-ink"
                  >
                    <WhatsApp className="h-4 w-4 text-forest" /> Book via WhatsApp
                  </a>
                </>
              )}
            </div>
          </motion.div>
        )}

        {step === "review" && startHour !== null && (
          <motion.div
            key="review"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_300px]"
          >
            <div className="space-y-6">
              {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
              <label className="block">
                <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">Name for the booking</span>
                <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="ex. Mike Scott" autoComplete="name" className="field" />
              </label>
              <label className="block">
                <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">WhatsApp number</span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="ex. +1 555 123 4567"
                  className="field"
                />
                <span className="mt-2 block text-xs text-mute">
                  {phone && !normalizedPhone ? PHONE_HINT : "Your confirmation and reminder are sent on WhatsApp."}
                </span>
              </label>
              <div className="rounded-xl border border-line p-4 text-sm text-body">
                {content.games.extraTime && <p>{content.games.extraTime.replace(/\.$/, "")}.</p>}
                <p className="mt-2 text-xs text-mute">{content.policies.cancellation}</p>
              </div>
              <button onClick={() => setStep("select")} className="text-sm text-mute underline underline-offset-4 hover:text-ink">
                Back to room &amp; time
              </button>
            </div>
            <div>
              {summary}
              <Button variant="dark" size="lg" className="mt-4 w-full" disabled={submitting || !normalizedPhone} onClick={confirm}>
                {submitting ? "Confirming…" : "Confirm booking"} <Check className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {step === "done" && receipt && (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto max-w-md text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-forest text-forest">
              <Check className="h-5 w-5" />
            </span>
            <h3 className="display mt-6 text-3xl text-ink">You&apos;re booked.</h3>
            <p className="mt-2 text-sm text-body">Show this receipt at the front desk. A copy is on its way to your WhatsApp.</p>

            <div className="mt-8 rounded-xl border border-line text-left">
              <div className="border-b border-line px-5 py-4">
                <p className="text-[11px] tracking-[0.2em] text-mute uppercase">Booking ID</p>
                <p className="mt-1 font-mono text-lg text-ink">{receipt.id}</p>
              </div>
              <dl className="grid grid-cols-2 gap-y-4 px-5 py-4 text-sm">
                <div>
                  <dt className="text-xs text-mute">Room</dt>
                  <dd className="text-ink">{BAYS.find((b) => b.id === receipt.bayId)?.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-mute">Date</dt>
                  <dd className="text-ink">{formatDateLong(receipt.date)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-mute">Time</dt>
                  <dd className="text-ink">
                    {formatHour(receipt.startHour)} – {formatHour(receipt.startHour + receipt.duration)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-mute">Total</dt>
                  <dd className="font-medium text-ink">{currency(receipt.total)}</dd>
                </div>
              </dl>
              {ci.hasAny && (
                <div className="border-t border-line bg-mist/60 px-5 py-4 text-[13px] text-body">
                  <p className="text-[11px] tracking-[0.2em] text-mute uppercase">Questions or changes?</p>
                  <ul className="mt-2.5 space-y-1.5">
                    {ci.address && (
                      <li>
                        <a href={ci.mapHref} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 hover:text-ink">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" /> {ci.addressLine}
                        </a>
                      </li>
                    )}
                    {ci.phoneHref && (
                      <li>
                        <a href={ci.phoneHref} className="flex items-center gap-2 hover:text-ink">
                          <Phone className="h-3.5 w-3.5 text-forest" /> {ci.phone}
                        </a>
                      </li>
                    )}
                    {ci.emailHref && (
                      <li>
                        <a href={ci.emailHref} className="flex items-center gap-2 break-all hover:text-ink">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-forest" /> {ci.email}
                        </a>
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={openDrawer}>
                View My Bookings
              </Button>
              <Button
                variant="dark"
                onClick={() => {
                  setStep("select");
                  setStartHour(null);
                  setReceipt(null);
                }}
              >
                Book another
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}
