"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { Mail, Phone, Trash, WhatsApp, X } from "@/components/ui/Icons";
import { useLounge } from "@/context/LoungeContext";
import { useSite } from "@/context/SiteContext";
import {
  PHONE_HINT,
  cancelBooking,
  cancelLessonInquiry,
  clearSessionPhone,
  errorMessage,
  normalizePhone,
  saveSession,
  whatsappBookingUrl,
} from "@/services/loungeStorage";
import { currency, formatDateLong, formatHour, lessonRef } from "@/lib/format";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-[11px] font-semibold tracking-[0.2em] text-mute uppercase">{children}</p>;
}

export default function MyBookingsDrawer() {
  const { drawerOpen, closeDrawer, bookings, lessons, membership, openBooking, session, loading, error } = useLounge();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "warn" | "error"; text: string } | null>(null);
  const [lookup, setLookup] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const phone = session?.phone;
  const { bays: BAYS, content, plan: sitePlan, contactInfo: ci } = useSite();
  const BRAND = content.brand;
  const LESSON_PACKAGES = content.lessons.packages;
  const whatsappUrl = whatsappBookingUrl(content.contact.whatsappNumber);

  useEffect(() => {
    if (drawerOpen) {
      setNotice(null);
      setConfirmId(null);
      setLookupError(null);
    }
  }, [drawerOpen]);

  function findBookings(e: React.FormEvent) {
    e.preventDefault();
    const normalized = normalizePhone(lookup);
    if (!normalized) return setLookupError(PHONE_HINT);
    setLookupError(null);
    saveSession({ phone: normalized });
  }

  async function cancelRoom(id: string) {
    if (!phone) return;
    setPendingId(id);
    try {
      const res = await cancelBooking(id, phone);
      setNotice({ tone: res.late ? "warn" : "ok", text: res.message });
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setPendingId(null);
      setConfirmId(null);
    }
  }

  async function cancelLesson(id: string) {
    setPendingId(id);
    try {
      await cancelLessonInquiry(id, { phone, email: session?.email || undefined });
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setPendingId(null);
    }
  }

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  const plan = membership ? sitePlan : undefined;

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div className="fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Close drawer" className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={closeDrawer} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="My bookings"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-paper"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div>
                <p className="display text-2xl text-ink">My Bookings</p>
                <p className="mt-0.5 text-xs text-mute">
                  {bookings.length} room booking{bookings.length === 1 ? "" : "s"} · {lessons.length} lesson request
                  {lessons.length === 1 ? "" : "s"}
                </p>
              </div>
              <button onClick={closeDrawer} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full text-mute hover:bg-mist hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-10 overflow-y-auto px-6 py-6">
              {!phone ? (
                <form onSubmit={findBookings} className="rounded-xl border border-line bg-ivory p-5">
                  <p className="text-[11px] font-semibold tracking-[0.2em] text-mute uppercase">Find your bookings</p>
                  <p className="mt-2 text-sm text-body">Enter the WhatsApp number you booked with — web and WhatsApp bookings appear together.</p>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={lookup}
                    onChange={(e) => setLookup(e.target.value)}
                    placeholder="ex. +1 555 123 4567"
                    className="field mt-4"
                    aria-label="WhatsApp number"
                  />
                  {lookupError && <p className="mt-2 text-xs text-red-700">{lookupError}</p>}
                  <Button type="submit" variant="dark" size="sm" className="mt-4">
                    Show my bookings
                  </Button>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-3 text-xs text-mute">
                  <span>
                    Showing bookings for <span className="font-mono text-ink">{phone}</span>
                    {loading && " · Updating…"}
                  </span>
                  <button onClick={clearSessionPhone} className="underline underline-offset-4 hover:text-ink">
                    Change
                  </button>
                </div>
              )}

              {error && phone && <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}
              {notice && (
                <p
                  className={
                    notice.tone === "error"
                      ? "rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
                      : notice.tone === "warn"
                        ? "rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800"
                        : "rounded-lg border border-line bg-ivory px-4 py-2.5 text-sm text-body"
                  }
                >
                  {notice.text}
                </p>
              )}

              {plan && (
                <div className="rounded-xl bg-forest px-5 py-4 text-paper">
                  <p className="text-[10px] font-semibold tracking-[0.24em] text-white uppercase">Membership active</p>
                  <p className="mt-1 text-sm text-white/80">
                    Off-Peak ${plan.hourlyDiscount.offPeak} · Standard ${plan.hourlyDiscount.standard} · Peak ${plan.hourlyDiscount.peak} off per
                    hour
                  </p>
                  {membership?.expiresAt && (
                    <p className="mt-1 text-xs text-white/60">
                      Valid until {new Date(membership.expiresAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                    </p>
                  )}
                </div>
              )}

              <section>
                <SectionLabel>Simulator rooms</SectionLabel>
                {bookings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line px-6 py-10 text-center">
                    <p className="display text-xl text-ink">No rooms booked yet</p>
                    <p className="mt-1 text-sm text-mute">Book Your Slot, Improve Your Game.</p>
                    <Button size="sm" variant="dark" className="mt-5" onClick={() => openBooking()}>
                      {BRAND.ctaLabel}
                    </Button>
                  </div>
                ) : (
                  <ul className="border-t border-line">
                    <AnimatePresence initial={false}>
                      {bookings.map((b) => {
                        const room = BAYS.find((x) => x.id === b.bayId);
                        return (
                          <motion.li
                            key={b.id}
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden border-b border-line"
                          >
                            <div className="flex items-start justify-between gap-4 py-5">
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-ink">{room?.name ?? `Simulator Room ${b.bayId.replace(/^bay-/, "#")}`}</p>
                                <p className="mt-0.5 text-sm text-body">
                                  {formatDateLong(b.date)} · {formatHour(b.startHour)} – {formatHour(b.startHour + b.duration)}
                                </p>
                                <p className="mt-2 text-xs text-mute">
                                  <span className="font-mono">{b.id}</span>
                                  {b.source === "WHATSAPP" && " · via WhatsApp"}
                                  {b.clubRental && " · Club rental"}
                                  {b.discount > 0 && ` · Saved ${currency(b.discount)}`}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-2">
                                <span className="text-sm font-medium tabular-nums text-ink">{currency(b.total)}</span>
                                {confirmId === b.id ? (
                                  <span className="flex gap-3 text-xs">
                                    <button onClick={() => setConfirmId(null)} className="text-mute hover:text-ink">
                                      Keep
                                    </button>
                                    <button
                                      onClick={() => cancelRoom(b.id)}
                                      disabled={pendingId === b.id}
                                      className="font-medium text-red-700 disabled:opacity-50"
                                    >
                                      {pendingId === b.id ? "Cancelling…" : "Cancel booking"}
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => setConfirmId(b.id)}
                                    className="inline-flex items-center gap-1.5 text-xs text-mute transition hover:text-ink"
                                    aria-label={`Cancel booking ${b.id}`}
                                  >
                                    <Trash className="h-3.5 w-3.5" /> Cancel
                                  </button>
                                )}
                              </div>
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                )}
              </section>

              {lessons.length > 0 && (
                <section>
                  <SectionLabel>Lesson requests</SectionLabel>
                  <ul className="border-t border-line">
                    {lessons.map((l) => (
                      <li key={l.id} className="flex items-start justify-between gap-4 border-b border-line py-5">
                        <div>
                          <p className="text-sm font-medium text-ink">{LESSON_PACKAGES.find((p) => p.id === l.focus)?.name ?? l.focus}</p>
                          <p className="mt-0.5 text-sm text-body">
                            {formatDateLong(l.date)} · {l.time}
                          </p>
                          <p className="mt-2 font-mono text-xs text-mute">{lessonRef(l.id)}</p>
                        </div>
                        <button
                          onClick={() => cancelLesson(l.id)}
                          disabled={pendingId === l.id}
                          className="inline-flex items-center gap-1.5 text-xs text-mute transition hover:text-ink disabled:opacity-50"
                          aria-label={`Cancel lesson ${l.id}`}
                        >
                          <Trash className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <div className="border-t border-line p-6">
              <Button variant="dark" size="lg" className="w-full" onClick={() => openBooking()}>
                {BRAND.ctaLabel}
              </Button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line bg-paper px-6 text-sm font-medium text-ink transition-colors duration-200 hover:border-ink"
                >
                  <WhatsApp className="h-4 w-4 text-forest" /> Book via WhatsApp
                </a>
              )}
              {(ci.phoneHref || ci.emailHref) && (
                <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12.5px] text-mute">
                  <span>Need to change a booking?</span>
                  {ci.phoneHref && (
                    <a href={ci.phoneHref} className="inline-flex items-center gap-1.5 text-ink hover:text-forest">
                      <Phone className="h-3.5 w-3.5" /> {ci.phone}
                    </a>
                  )}
                  {ci.emailHref && (
                    <a href={ci.emailHref} className="inline-flex items-center gap-1.5 text-ink hover:text-forest">
                      <Mail className="h-3.5 w-3.5" /> {ci.email}
                    </a>
                  )}
                </p>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
