"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Reveal from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/PageHero";
import { Check, Trash } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import { useLounge } from "@/context/LoungeContext";
import {
  PHONE_HINT,
  cancelLessonInquiry,
  createLessonInquiry,
  errorMessage,
  normalizePhone,
  saveSession,
} from "@/services/loungeStorage";
import { formatDateLong, lessonRef, nextDays } from "@/lib/format";
import type { LessonInquiry } from "@/types/lounge";


function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">{label}</span>
      {children}
    </label>
  );
}

export default function LessonBookingForm() {
  const lessonContent = useSite().content.lessons;
  const LESSON_PACKAGES = lessonContent.packages;
  const LESSON_TIMES = lessonContent.times;
  const SKILL_LEVELS = lessonContent.skillLevels;
  const LESSON_COACH_NAME = lessonContent.coachName;
  const packageName = (id: string) => LESSON_PACKAGES.find((p) => p.id === id)?.name ?? id;
  const { lessons, session } = useLounge();
  const [packageId, setPackageId] = useState<string>(LESSON_PACKAGES[0]?.id ?? "");
  const [skillLevel, setSkillLevel] = useState(SKILL_LEVELS[0] ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState(LESSON_TIMES[Math.min(2, LESSON_TIMES.length - 1)] ?? "");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [minDate, setMinDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<LessonInquiry | null>(null);

  useEffect(() => {
    const tomorrow = nextDays(2)[1];
    setMinDate(tomorrow);
    setDate(tomorrow);
  }, []);

  useEffect(() => {
    if (session) {
      const [first = "", ...rest] = session.name.split(" ");
      setFirstName((n) => n || first);
      setLastName((n) => n || rest.join(" "));
      setEmail((e) => e || session.email);
      setPhone((p) => p || session.phone || "");
    }
  }, [session]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const name = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!firstName.trim()) return setError("Please add your first name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Please add a valid email.");
    const normalizedPhone = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !normalizedPhone) return setError(PHONE_HINT);
    if (!date) return setError("Please choose a date.");
    setError(null);
    setSubmitting(true);
    try {
      const inquiry = await createLessonInquiry({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: normalizedPhone ?? undefined,
        packageId,
        packageTitle: packageName(packageId),
        date,
        time,
        skillLevel,
      });
      saveSession({ name, email: email.trim(), ...(normalizedPhone ? { phone: normalizedPhone } : {}) });
      setSaved(inquiry);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="book-lesson" className="scroll-mt-20 py-24 lg:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 px-6 sm:px-8 lg:grid-cols-12 lg:gap-20">
        <Reveal className="lg:col-span-5">
          <Eyebrow>Lesson Inquiry</Eyebrow>
          <h2 className="display mt-6 text-4xl text-ink sm:text-5xl">
            Work with a <span className="text-forest italic">{LESSON_COACH_NAME}</span>
          </h2>
          <p className="mt-6 max-w-md text-[17px] leading-relaxed text-body">
            Choose a lesson or package and a preferred time. *Ask about discounted junior rates.
          </p>

          {lessons.length > 0 && (
            <div className="mt-12">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-ink uppercase">Your requests</p>
              <ul className="mt-4 border-t border-line">
                <AnimatePresence initial={false}>
                  {lessons.map((l) => (
                    <motion.li
                      key={l.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center justify-between gap-3 border-b border-line py-4 text-sm"
                    >
                      <span>
                        <span className="font-medium text-ink">{packageName(l.focus)}</span>
                        <span className="block text-mute">
                          {formatDateLong(l.date)} · {l.time} · {lessonRef(l.id)}
                        </span>
                      </span>
                      <button
                        onClick={() =>
                          cancelLessonInquiry(l.id, { phone: session?.phone, email: session?.email || undefined }).catch((err) =>
                            setError(errorMessage(err)),
                          )
                        }
                        aria-label="Cancel request"
                        className="grid h-8 w-8 place-items-center rounded-full text-mute transition hover:bg-mist hover:text-ink"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </div>
          )}
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-7">
          <div className="rounded-2xl border border-line bg-paper p-8 sm:p-10">
            <AnimatePresence mode="wait">
              {saved ? (
                <motion.div key="saved" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-8 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-forest text-forest">
                    <Check className="h-5 w-5" />
                  </span>
                  <h3 className="display mt-6 text-3xl text-ink">Request received</h3>
                  <p className="mt-3 text-body">
                    {packageName(saved.focus)} · {formatDateLong(saved.date)} at {saved.time}
                  </p>
                  <p className="mt-2 font-mono text-xs text-mute">{lessonRef(saved.id)}</p>
                  <Button className="mt-8" variant="outline" onClick={() => setSaved(null)}>
                    Request another lesson
                  </Button>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-6 sm:grid-cols-2">
                  <Field label="First Name">
                    <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="ex. Mike" className="field" />
                  </Field>
                  <Field label="Last Name">
                    <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="ex. Scott" className="field" />
                  </Field>
                  <Field label="Email">
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ex. Email" className="field" />
                  </Field>
                  <Field label="WhatsApp number (optional)">
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="ex. +1 555 123 4567"
                      className="field"
                    />
                  </Field>
                  <Field label="Lesson or package" className="sm:col-span-2">
                    <select value={packageId} onChange={(e) => setPackageId(e.target.value)} className="field">
                      {LESSON_PACKAGES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {p.price}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Preferred date">
                    <input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} className="field" />
                  </Field>
                  <Field label="Preferred time">
                    <select value={time} onChange={(e) => setTime(e.target.value)} className="field">
                      {LESSON_TIMES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Skill level" className="sm:col-span-2">
                    <select value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} className="field">
                      {SKILL_LEVELS.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  {error && <p className="text-sm text-red-700 sm:col-span-2">{error}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 sm:col-span-2">
                    <p className="text-xs text-mute">No account needed — we&apos;ll confirm by email or WhatsApp.</p>
                    <Button type="submit" variant="dark" size="lg" disabled={submitting}>
                      {submitting ? "Sending…" : "Submit"}
                    </Button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
