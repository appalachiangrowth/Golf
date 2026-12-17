"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Photo from "@/components/ui/Photo";
import { ArrowRight, Calendar, Check, ChevronLeft, ChevronRight, Clock, Gamepad, Golfer, Lock, Mail, MapPin, Phone, Tag, User, WhatsApp, X } from "@/components/ui/Icons";
import { PHOTOS, ROOM_SIGN_PHOTOS } from "@/data/media";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import {
  PHONE_HINT,
  calculatePrice,
  createBooking,
  errorMessage,
  fetchAvailability,
  fetchPaymentConfig,
  rememberCheckout,
  fetchQuote,
  getSlotStatus,
  normalizePhone,
  saveSession,
  whatsappBookingUrl,
  type PaymentConfig,
  type SlotStatus,
} from "@/services/loungeStorage";
import { cn, currency, formatDateLong, formatHour, fromDateKey, hideAmounts, nextDays } from "@/lib/format";
import type { BayId, Booking, PricingBreakdown } from "@/types/lounge";

type Step = "select" | "review" | "done";

const STATUS_LABEL: Record<SlotStatus, string> = {
  available: "",
  booked: "Booked",
  conflict: "Overlaps",
  closing: "Past close",
  past: "Passed",
};

const STEPS = ["Room & Time", "Review", "Confirmed"];

/** "Room #2" → "Simulator Room #2" (names that already say more are left as they are). */
const roomTitle = (name: string) => (/^room\b/i.test(name) ? `Simulator ${name}` : name);

const PAYMENT_NAMES = { stripe: "Stripe", square: "Square", paypal: "PayPal", manual: "" } as const;

export default function BookingModal() {
  const { bookingOpen, closeBooking, bookingPreset, bookings, membership, session, openDrawer } = useLounge();
  const { bays: BAYS, content, plan: sitePlan, pricing, clubRentalText, contactInfo: ci } = useSite();
  const BRAND = content.brand;

  const [step, setStep] = useState<Step>("select");
  const [bayId, setBayId] = useState<BayId>(BAYS[0]?.id ?? "bay-1");
  const [days, setDays] = useState<string[]>([]);
  const [date, setDate] = useState("");
  const [dayPage, setDayPage] = useState(0);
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

  // Online payment (Admin → Payments). If it can't be read the booking still works: the API decides whether payment is needed.
  const [payment, setPayment] = useState<PaymentConfig | null>(null);
  useEffect(() => {
    if (!bookingOpen) return;
    const ctrl = new AbortController();
    fetchPaymentConfig(ctrl.signal)
      .then(setPayment)
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [bookingOpen]);

  // Browser "back" from the payment page can restore this page mid-redirect
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setSubmitting(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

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
    setDayPage(0);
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
  const payOnline = payment?.isEnabled === true && payment.provider !== null && payment.provider !== "manual" && price.total > 0;
  const payWith = payment?.provider ? PAYMENT_NAMES[payment.provider] : "";
  const manualInstructions = payment?.isEnabled ? payment.manualInstructions : null;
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
    if (result.ok && result.checkoutUrl) {
      // keep the button busy while the browser leaves for the payment page
      saveSession({ name: guestName.trim() || result.booking.guestName, phone: normalizedPhone }, false);
      rememberCheckout(result.paymentRef);
      window.location.assign(result.checkoutUrl);
      return;
    }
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
  const roomPhoto = (i: number, imageUrl: string | null) => ({ ...ROOM_SIGN_PHOTOS[i % ROOM_SIGN_PHOTOS.length], ...(imageUrl ? { src: imageUrl } : {}) });
  const bayIndex = Math.max(0, BAYS.findIndex((b) => b.id === bayId));
  const DAYS_PER_PAGE = 7;
  const dayPages = Math.max(1, Math.ceil(days.length / DAYS_PER_PAGE));
  const visibleDays = days.slice(dayPage * DAYS_PER_PAGE, dayPage * DAYS_PER_PAGE + DAYS_PER_PAGE);
  const isPhone = typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;
  const dayList = isPhone ? days : visibleDays;
  const hrs = (n: number) => (n === 1 ? "1 hr" : `${n} hrs`);

  const summary = (
    <div className="overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-[0_18px_40px_-26px_rgb(17_24_39/0.45)]">
      {/* photo header */}
      <div className="relative h-[88px] overflow-hidden">
        <Photo photo={PHOTOS.lessonInquiry} className="!absolute inset-0" sizes="340px" width={700} />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0A4D0E] via-[#0A4D0E]/80 to-transparent" />
        <p className="relative px-5 pt-5 text-[19px] font-bold text-white">Booking Summary</p>
      </div>
      <div className="-mt-4 rounded-t-[20px] bg-white px-5 pt-5 pb-5">
        <div className="flex items-start gap-3 border-b border-line pb-4">
          <Gamepad className="mt-0.5 h-6 w-6 shrink-0 text-forest" strokeWidth={1.8} />
          <div>
            <p className="text-[17px] font-bold text-ink">{bay ? roomTitle(bay.name) : ""}</p>
            <p className="text-[13.5px] text-mute">{bay?.capacity}</p>
          </div>
        </div>
        <dl className="text-[14px]">
          <div className="flex items-center gap-3 border-b border-line py-3">
            <Calendar className="h-5 w-5 shrink-0 text-ink/70" />
            <dt className="flex-1 font-semibold text-ink">Date</dt>
            <dd className="text-ink">{date ? fromDateKey(date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "—"}</dd>
          </div>
          <div className="flex items-center gap-3 border-b border-line py-3">
            <Clock className="h-5 w-5 shrink-0 text-ink/70" />
            <dt className="flex-1 font-semibold text-ink">Time</dt>
            <dd className="text-ink">{startHour === null ? "Choose a time" : `${formatHour(startHour)} – ${formatHour(startHour + duration)}`}</dd>
          </div>
          <div className="flex items-center gap-3 border-b border-line py-3">
            <Clock className="h-5 w-5 shrink-0 text-ink/70" />
            <dt className="flex-1 font-semibold text-ink">Duration</dt>
            <dd className="text-ink">{hrs(duration)}</dd>
          </div>
          <div className="flex items-center gap-3 border-b border-line py-3">
            <Tag className="h-5 w-5 shrink-0 text-ink/70" />
            <dt className="flex-1 font-semibold text-ink">Room Rate</dt>
            <dd className="text-ink tabular-nums">
              {price.roomSubtotal === price.hourlyRate * duration
                ? `${currency(price.hourlyRate)} × ${hrs(duration)}`
                : `${currency(price.roomSubtotal)} (${price.peakHours} hr peak)`}
            </dd>
          </div>
          {price.clubRental > 0 && (
            <div className="flex items-center justify-between border-b border-line py-3">
              <dt className="text-body">Club rental</dt>
              <dd className="text-ink">$</dd>
            </div>
          )}
          {price.discount > 0 && (
            <div className="flex items-center justify-between border-b border-line py-3 text-emerald">
              <dt>Member discount</dt>
              <dd className="tabular-nums">−{currency(price.discount)}</dd>
            </div>
          )}
        </dl>
        <div className="flex items-baseline justify-between pt-4">
          <p className="text-[20px] font-bold text-ink">Total</p>
          <p className="text-[28px] leading-none font-extrabold tracking-[-0.02em] text-forest tabular-nums">{startHour === null ? "—" : currency(price.total)}</p>
        </div>
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-tint/80 px-4 py-3 text-[13px] leading-snug text-[#0A3D0C]">
          <Tag className="mt-0.5 h-5 w-5 shrink-0 text-forest" />
          {plan ? (
            <p>
              Member pricing active: Off-Peak ${plan.hourlyDiscount.offPeak} · Standard ${plan.hourlyDiscount.standard} · Peak $
              {plan.hourlyDiscount.peak} off per hour.
            </p>
          ) : (
            <p>
              Members save <b>$20</b> per hour (Off-Peak &amp; Standard) and <b>$15</b> per hour at Peak times.
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const header = (
    <div className="relative flex items-center justify-between border-b border-line bg-white">
      <div className="relative flex h-[60px] items-center gap-3 pr-16 pl-6 text-white [clip-path:polygon(0_0,100%_0,calc(100%-44px)_100%,0_100%)] bg-gradient-to-r from-[#0A4D0E] to-forest">
        <Golfer className="h-7 w-7" strokeWidth={1.8} />
        <span className="text-[20px] font-bold tracking-[-0.01em]">{BRAND.ctaLabel || "Book Activity"}</span>
      </div>
      <button
        onClick={closeBooking}
        aria-label="Close"
        className="mr-5 grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition hover:bg-mist"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );

  const SectionTitle = ({ n, children, icon }: { n?: number; children: React.ReactNode; icon?: React.ReactNode }) => (
    <p className="mb-3 flex items-center gap-3 text-[17px] font-bold text-ink">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-[13px] font-bold text-white">{icon ?? n}</span>
      {children}
    </p>
  );

  return (
    <Modal
      open={bookingOpen}
      onClose={closeBooking}
      className="sm:max-w-[1040px]"
      header={header}
      bodyClassName="px-5 pt-4 pb-6 sm:px-7"
    >
      {/* stepper */}
      <ol className="mb-6 flex items-center gap-2 px-1 sm:gap-3">
        {STEPS.map((label, i) => (
          <li key={label} className={cn("flex items-center gap-2 sm:gap-3", i < STEPS.length - 1 && "flex-1")}>
            <span className={cn("flex items-center gap-2.5 border-b-[3px] pb-2", i === stepIndex ? "border-forest" : "border-transparent")}>
              <span
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-full text-[14px] font-bold transition-colors",
                  i <= stepIndex ? "bg-forest text-white" : "bg-mist text-ink",
                )}
              >
                {i < stepIndex ? <Check className="h-4 w-4" strokeWidth={2.6} /> : i + 1}
              </span>
              <span className={cn("text-[15px] font-semibold whitespace-nowrap", i === stepIndex ? "text-forest" : "text-ink/80 max-sm:hidden")}>{label}</span>
            </span>
            {i < STEPS.length - 1 && <span aria-hidden className={cn("mb-2 h-px flex-1", i < stepIndex ? "bg-forest" : "bg-line")} />}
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
            className="grid grid-cols-[minmax(0,1fr)] gap-7 lg:grid-cols-[minmax(0,1fr)_330px]"
          >
            <div className="space-y-6">
              {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

              <fieldset className="min-w-0">
                <legend className="w-full">
                  <SectionTitle n={1}>Select a Simulator Room</SectionTitle>
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  {BAYS.map((b, i) => {
                    const active = bayId === b.id;
                    const label = b.shortName.replace("#", "");
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBayId(b.id)}
                        aria-pressed={active}
                        className={cn(
                          "press flex h-full min-w-0 flex-col rounded-2xl border p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-forest/40 sm:p-3",
                          active
                            ? "border-forest bg-tint/70 shadow-[0_10px_24px_-18px_rgb(14_124_20/0.6)] ring-1 ring-forest"
                            : "border-black/[0.08] bg-white shadow-[0_4px_14px_-10px_rgb(17_24_39/0.25)] hover:border-forest/40",
                        )}
                      >
                        <Photo photo={roomPhoto(i, b.imageUrl)} className="mb-2.5 h-24 w-full shrink-0 rounded-xl sm:h-28" sizes="(min-width: 640px) 320px, 50vw" width={700} />
                        <span className={cn("block text-center text-[17px] leading-tight font-bold sm:text-[19px]", active ? "text-forest" : "text-ink")}>{label}</span>
                        <span className="mt-1 mb-1 flex flex-wrap items-center justify-center gap-x-1.5 text-[12.5px] text-body sm:text-[14px]">
                          <span className="whitespace-nowrap tabular-nums">
                            <b className="text-ink">{currency(b.hourlyRate)}</b> / hr
                          </span>
                          <span aria-hidden>•</span>
                          <span className="whitespace-nowrap">{b.capacity}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="min-w-0">
                <legend className="w-full">
                  <SectionTitle n={2} icon={<Calendar className="h-4 w-4" strokeWidth={2} />}>
                    Select a Date
                  </SectionTitle>
                </legend>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Earlier dates"
                    disabled={dayPage === 0}
                    onClick={() => setDayPage((p) => Math.max(0, p - 1))}
                    className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink shadow-sm transition hover:border-forest/40 disabled:opacity-35 sm:grid"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
                  </button>
                  <div className="no-scrollbar flex min-w-0 flex-1 gap-1.5 overflow-x-auto sm:grid sm:grid-cols-7 sm:gap-2 sm:overflow-visible">
                    {dayList.map((d) => {
                      const dt = fromDateKey(d);
                      const active = d === date;
                      return (
                        <button
                          key={d}
                          onClick={() => setDate(d)}
                          className={cn(
                            "press flex min-w-[58px] shrink-0 flex-col items-center rounded-xl border py-2 leading-tight sm:min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-forest/40",
                            active ? "border-forest bg-forest text-white shadow-[0_10px_20px_-12px_rgb(14_124_20/0.7)]" : "border-black/[0.07] bg-white text-ink hover:border-forest/40",
                          )}
                        >
                          <span className={cn("text-[12.5px]", active ? "text-white/90" : "text-body")}>{dt.toLocaleDateString(undefined, { weekday: "short" })}</span>
                          <span className="my-0.5 text-[22px] font-bold tabular-nums">{dt.getDate()}</span>
                          <span className={cn("text-[12.5px]", active ? "text-white/90" : "text-body")}>{dt.toLocaleDateString(undefined, { month: "short" })}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    aria-label="Later dates"
                    disabled={dayPage >= dayPages - 1}
                    onClick={() => setDayPage((p) => Math.min(dayPages - 1, p + 1))}
                    className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink shadow-sm transition hover:border-forest/40 disabled:opacity-35 sm:grid"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
                  </button>
                </div>
              </fieldset>

              <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-0">
                <fieldset className="min-w-0 sm:border-r sm:border-line sm:pr-6">
                  <legend className="w-full">
                    <SectionTitle n={3}>Select Duration</SectionTitle>
                  </legend>
                  <div className="inline-flex rounded-xl border border-black/[0.07] bg-white p-1 shadow-sm">
                    {durations.map((d) => (
                      <button
                        key={d}
                        onClick={() => setDuration(d)}
                        className={cn(
                          "min-w-[64px] rounded-lg px-4 py-2 text-[15px] font-semibold transition",
                          duration === d ? "bg-forest text-white" : "text-ink hover:bg-mist",
                        )}
                      >
                        {hrs(d)}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="min-w-0 sm:pl-6">
                  <legend className="w-full">
                    <SectionTitle n={4} icon={<Clock className="h-4 w-4" strokeWidth={2} />}>
                      Select Time
                    </SectionTitle>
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
                            "rounded-xl border px-2 py-2 text-[14px] font-medium whitespace-nowrap tabular-nums transition",
                            selected && "border-forest bg-tint font-bold text-forest ring-1 ring-forest",
                            !selected && !disabled && "border-black/[0.08] bg-white text-ink shadow-sm hover:border-forest/50",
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
                  <p className="mt-2.5 text-xs text-mute">
                    {bookedReady ? "Struck-through times are already booked." : "Checking live availability…"}
                  </p>
                </fieldset>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-black/[0.07] bg-white px-4 py-3 shadow-sm transition hover:border-forest/40">
                <span className="text-sm">
                  <span className="block font-semibold text-ink">
                    Rent clubs <span className="font-normal text-mute">· +$</span>
                  </span>
                  <span className="text-xs text-mute">{hideAmounts(clubRentalText)}</span>
                </span>
                <input
                  type="checkbox"
                  checked={clubRental}
                  onChange={(e) => setClubRental(e.target.checked)}
                  className="h-5 w-5 shrink-0 accent-[#0E7C14]"
                />
              </label>
            </div>

            <div className="lg:sticky lg:top-0 lg:self-start">
              {summary}
              <button
                type="button"
                disabled={startHour === null}
                onClick={() => {
                  setError(null);
                  setStep("review");
                }}
                className="press group mt-4 inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-forest to-[#0A4D0E] text-[18px] font-bold text-white shadow-[0_14px_28px_-14px_rgb(10_77_14/0.8)] outline-none hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
              >
                {startHour === null ? "Choose a time" : "Continue"} <ArrowRight className="h-5 w-5" strokeWidth={2.2} />
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-white text-[14px] font-semibold text-ink transition-colors hover:border-forest/50"
                >
                  <WhatsApp className="h-4 w-4 text-forest" /> or book via WhatsApp
                </a>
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
            className="grid grid-cols-[minmax(0,1fr)] gap-7 lg:grid-cols-[minmax(0,1fr)_330px]"
          >
            <div className="space-y-5">
              {error && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
              <SectionTitle n={5} icon={<User className="h-4 w-4" strokeWidth={2} />}>
                Your Details
              </SectionTitle>
              <div className="flex items-center gap-4 rounded-2xl border border-forest/40 bg-tint/60 p-2.5 pr-5">
                <Photo photo={roomPhoto(bayIndex, bay?.imageUrl ?? null)} className="h-[64px] w-[112px] shrink-0 rounded-xl" sizes="120px" width={400} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">{bay ? roomTitle(bay.name) : ""}</p>
                  <p className="text-[13.5px] text-body">
                    {formatDateLong(date)} · {formatHour(startHour)} – {formatHour(startHour + duration)}
                  </p>
                </div>
              </div>
              <label className="block">
                <span className="mb-2 block text-[13px] font-semibold text-ink">Name for the booking</span>
                <input value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="ex. Mike Scott" autoComplete="name" className="field" />
              </label>
              <label className="block">
                <span className="mb-2 block text-[13px] font-semibold text-ink">WhatsApp number</span>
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
              <div className="rounded-2xl border border-line bg-mist/50 p-4 text-sm text-body">
                {content.games.extraTime && <p>{content.games.extraTime.replace(/\.$/, "")}.</p>}
                <p className="mt-2 text-xs text-mute">{content.policies.cancellation}</p>
              </div>
              {manualInstructions && (
                <div className="rounded-2xl border border-forest/30 bg-tint/60 p-4 text-sm text-ink">
                  <p className="font-semibold">How to pay</p>
                  <p className="mt-1 whitespace-pre-line text-body">{manualInstructions}</p>
                </div>
              )}
              <button onClick={() => setStep("select")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline">
                <ChevronLeft className="h-4 w-4" /> Back to room &amp; time
              </button>
            </div>
            <div>
              {summary}
              <button
                type="button"
                disabled={submitting || !normalizedPhone}
                onClick={confirm}
                className="press mt-4 inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-forest to-[#0A4D0E] text-[18px] font-bold text-white shadow-[0_14px_28px_-14px_rgb(10_77_14/0.8)] outline-none hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
              >
                {payOnline ? (
                  <>
                    {submitting ? "Opening payment…" : `Pay ${currency(price.total)}`} <Lock className="h-5 w-5" strokeWidth={2.2} />
                  </>
                ) : (
                  <>
                    {submitting ? "Confirming…" : "Confirm booking"} <Check className="h-5 w-5" strokeWidth={2.4} />
                  </>
                )}
              </button>
              {payOnline && (
                <p className="mt-3 text-center text-xs leading-relaxed text-mute">
                  You&apos;ll pay on {payWith}&apos;s secure page. We hold your slot for 30 minutes.
                  {payment?.mode === "test" && <b className="mt-1 block text-amber-800">Test mode: no real money is taken.</b>}
                </p>
              )}
            </div>
          </motion.div>
        )}

        {step === "done" && receipt && (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto max-w-md py-2 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-forest text-white shadow-[0_12px_26px_-12px_rgb(14_124_20/0.8)]">
              <Check className="h-6 w-6" strokeWidth={2.6} />
            </span>
            <h3 className="mt-5 text-[30px] font-extrabold tracking-[-0.03em] text-ink">You&apos;re booked!</h3>
            <p className="mt-2 text-sm text-body">Show this receipt at the front desk. A copy is on its way to your WhatsApp.</p>

            <div className="mt-7 overflow-hidden rounded-2xl border border-line text-left shadow-[0_14px_30px_-24px_rgb(17_24_39/0.4)]">
              <div className="flex items-center gap-4 border-b border-line bg-tint/50 px-5 py-4">
                <Photo
                  photo={roomPhoto(Math.max(0, BAYS.findIndex((b) => b.id === receipt.bayId)), BAYS.find((b) => b.id === receipt.bayId)?.imageUrl ?? null)}
                  className="h-12 w-20 shrink-0 rounded-lg"
                  sizes="90px"
                  width={300}
                />
                <div>
                  <p className="text-[11px] tracking-[0.2em] text-mute uppercase">Booking ID</p>
                  <p className="mt-0.5 font-mono text-lg text-ink">{receipt.id}</p>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-y-4 px-5 py-4 text-sm">
                <div>
                  <dt className="text-xs text-mute">Room</dt>
                  <dd className="font-semibold text-ink">{roomTitle(BAYS.find((b) => b.id === receipt.bayId)?.name ?? "")}</dd>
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
                  <dd className="text-[17px] font-bold text-forest">{currency(receipt.total)}</dd>
                </div>
              </dl>
              {manualInstructions && (
                <div className="border-t border-line px-5 py-4 text-sm">
                  <p className="font-semibold text-ink">How to pay</p>
                  <p className="mt-1 whitespace-pre-line text-body">{manualInstructions}</p>
                </div>
              )}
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

            <div className="mt-7 flex flex-wrap justify-center gap-3">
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
