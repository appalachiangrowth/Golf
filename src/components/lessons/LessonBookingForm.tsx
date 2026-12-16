"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Reveal from "@/components/ui/Reveal";
import { Eyebrow } from "@/components/ui/PageHero";
import { ArrowRight, Check, Golfer, Target, Trash, Trophy } from "@/components/ui/Icons";
import { useAuth } from "@/context/AuthContext";
import { PHOTOS, unsplashUrl } from "@/data/media";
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
import { formatDateLong, hideAmounts, lessonRef, nextDays } from "@/lib/format";
import type { LessonInquiry } from "@/types/lounge";


function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-1 block text-[12.5px] font-medium text-body">{label}</span>
      {children}
    </label>
  );
}

/** inputs inside the white card: pure white, a touch taller and rounder */
const input = "field h-10 !rounded-xl !bg-white !py-2 !text-sm shadow-[0_1px_2px_rgb(10_94_15/0.04)]";

const FEATURES = [
  { Icon: Golfer, label: ["Expert", "Coaching"] },
  { Icon: Target, label: ["Personalized", "Programs"] },
  { Icon: Trophy, label: ["Improve", "Your Game"] },
];

export default function LessonBookingForm() {
  const lessonContent = useSite().content.lessons;
  const LESSON_PACKAGES = lessonContent.packages;
  const LESSON_TIMES = lessonContent.times;
  const SKILL_LEVELS = lessonContent.skillLevels;
  const LESSON_COACH_NAME = lessonContent.coachName;
  const packageName = (id: string) => LESSON_PACKAGES.find((p) => p.id === id)?.name ?? id;
  const { lessons, session } = useLounge();
  const { isAdmin, ready: authReady } = useAuth();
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
    // Pre-fill from a customer's saved details — never from a signed-in admin/staff account
    if (session && authReady && !isAdmin) {
      const [first = "", ...rest] = session.name.split(" ");
      setFirstName((n) => n || first);
      setLastName((n) => n || rest.join(" "));
      setEmail((e) => e || session.email);
      setPhone((p) => p || session.phone || "");
    }
  }, [session, authReady, isAdmin]);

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

  const bg = PHOTOS.lessonInquiry;

  // Desktop composition. In the 4:3 photo the ball's top is 25% of the photo's width from the
  // top, the ball is 19.4% of the width across, and its centre sits 30% from the left. We place
  // the photo so the ball always sits just under the feature row. On short screens the photo is
  // scaled down (anchored left) so the whole ball and a bit of the tee still fit; a blurred copy
  // of the same photo fills the rest of the width behind the form card.
  const sectionRef = useRef<HTMLElement>(null);
  const featuresRef = useRef<HTMLUListElement>(null);
  const [photo, setPhoto] = useState<{ top: number; width: number } | null>(null);
  const [minHeight, setMinHeight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const features = featuresRef.current;
    if (!section || !features) return;
    const BALL_TOP = 0.25, BALL_SIZE = 0.194, TEE_SHOWN = 0.06, GAP = 16;
    const place = () => {
      if (window.innerWidth < 1024) {
        setMinHeight(null);
        setPhoto(null);
        return;
      }
      const w = section.clientWidth;
      // layout position of the feature row (ignores the fade-in transform)
      let featuresBottom = features.offsetHeight;
      for (let el: HTMLElement | null = features; el && el !== section; el = el.offsetParent as HTMLElement | null) {
        featuresBottom += el.offsetTop;
      }
      // tall enough for the whole ball + a little tee, but never taller than one screen (minus the 64px header)
      const wanted = featuresBottom + GAP + (BALL_SIZE + TEE_SHOWN) * w;
      setMinHeight(Math.round(Math.min(wanted, window.innerHeight - 64, 820)));
      const height = section.clientHeight;
      const room = height - featuresBottom - GAP;
      const width = Math.round(Math.max(0.6 * w, Math.min(w, room / (BALL_SIZE + TEE_SHOWN))));
      const top = Math.round(Math.max(featuresBottom + GAP - BALL_TOP * width, height - 0.75 * width));
      setPhoto({ top, width });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(section);
    ro.observe(features);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="book-lesson"
      className="relative isolate scroll-mt-16 overflow-hidden"
      style={minHeight ? { minHeight } : undefined}
    >
      {/* full-bleed sunlit fairway */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[#FAF9F6]">
        {/* phones / tablets: photo covers the section behind a light veil */}
        <div className="absolute inset-0 lg:hidden">
          <Image src={unsplashUrl(bg.id, 1600)} alt="" fill sizes="100vw" className="block object-cover" style={{ objectPosition: bg.position }} />
          <div className="absolute inset-0 bg-[#FAF9F6]/80" />
        </div>
        {/* desktop: blurred copy fills the width; the sharp photo is placed so the ball sits under the features */}
        <div className="absolute inset-0 hidden lg:block">
          <Image src={unsplashUrl(bg.id, 1200)} alt="" fill sizes="100vw" className="block scale-110 object-cover object-[70%_70%] blur-[6px]" />
        </div>
        <div
          className="absolute top-[calc(700px-34.5vw)] left-0 hidden aspect-[4/3] w-full lg:block"
          style={
            photo
              ? {
                  top: photo.top,
                  width: photo.width,
                  ...(photo.width < (sectionRef.current?.clientWidth ?? 0) - 1
                    ? { maskImage: "linear-gradient(to right, black calc(100% - 180px), transparent)", WebkitMaskImage: "linear-gradient(to right, black calc(100% - 180px), transparent)" }
                    : {}),
                }
              : undefined
          }
        >
          <Image src={unsplashUrl(bg.id, 2400)} alt="" fill sizes="100vw" className="block object-cover" />
          {/* hazy top edge blending into the page */}
          <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-[#FAF9F6] to-transparent" />
        </div>
        {/* soft light fade behind the heading so the dark-green type stays crisp; the ball below stays clear */}
        <div className="absolute inset-y-0 left-0 hidden w-[62%] bg-gradient-to-b from-[#FAF9F6] via-[#FAF9F6]/75 via-40% to-transparent to-[62%] [mask-image:linear-gradient(to_right,black_55%,transparent)] lg:block" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/10 to-transparent" />
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-10 sm:px-8 lg:grid-cols-12 lg:items-start lg:gap-14 lg:py-10">
        <Reveal className="lg:col-span-5 lg:pt-2">
          <Eyebrow>Lesson Inquiry</Eyebrow>
          <h2 className="display mt-4 text-3xl leading-tight text-ink sm:text-4xl lg:text-[2.6rem]">
            Work with a <span className="text-forest">{LESSON_COACH_NAME}</span>
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-ink/85">
            Choose a lesson or package and a preferred time. Ask about discounted junior rates.
          </p>

          <ul ref={featuresRef} className="mt-7 grid max-w-md grid-cols-3 divide-x divide-forest/25">
            {FEATURES.map(({ Icon, label }) => (
              <li key={label.join(" ")} className="flex flex-col items-center gap-2 px-2 text-center">
                <Icon className="h-8 w-8 text-forest drop-shadow-[0_0_8px_rgb(250_249_246/0.95)]" strokeWidth={1.6} />
                <span className="text-[14px] leading-snug font-medium text-ink [text-shadow:0_0_10px_#FAF9F6,0_0_18px_rgb(250_249_246/0.9)]">
                  {label[0]}
                  <br />
                  {label[1]}
                </span>
              </li>
            ))}
          </ul>

          {lessons.length > 0 && (
            <div className="mt-8 max-w-md rounded-2xl bg-white/85 p-4 shadow-sm ring-1 ring-black/5 backdrop-blur-sm">
              <p className="text-[11px] font-semibold tracking-[0.2em] text-ink uppercase">Your requests</p>
              <ul className="mt-3 border-t border-line">
                <AnimatePresence initial={false}>
                  {lessons.map((l) => (
                    <motion.li
                      key={l.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center justify-between gap-3 border-b border-line py-3.5 text-sm last:border-b-0"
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
          <div className="rounded-3xl bg-white/95 p-6 shadow-xl shadow-[rgb(10_94_15/0.12)] ring-1 ring-black/5 backdrop-blur-sm lg:p-7">
            <AnimatePresence mode="wait">
              {saved ? (
                <motion.div key="saved" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-6 text-center">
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
                <motion.form
                  key="form"
                  onSubmit={submit}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid gap-x-4 gap-y-3 sm:grid-cols-2"
                >
                  <Field label="First Name">
                    <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="ex. Mike" autoComplete="given-name" className={input} />
                  </Field>
                  <Field label="Last Name">
                    <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="ex. Scott" autoComplete="family-name" className={input} />
                  </Field>
                  <Field label="Email">
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ex. Email" autoComplete="email" className={input} />
                  </Field>
                  <Field label="WhatsApp number (optional)">
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="ex. +1 555 123 4567"
                      className={input}
                    />
                  </Field>
                  <Field label="Lesson or package" className="sm:col-span-2">
                    <select value={packageId} onChange={(e) => setPackageId(e.target.value)} className={input}>
                      {LESSON_PACKAGES.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {hideAmounts(p.price)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Preferred date">
                    <input type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} className={input} />
                  </Field>
                  <Field label="Preferred time">
                    <select value={time} onChange={(e) => setTime(e.target.value)} className={input}>
                      {LESSON_TIMES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Skill level" className="sm:col-span-2">
                    <select value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} className={input}>
                      {SKILL_LEVELS.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  {error && <p className="text-sm text-red-700 sm:col-span-2">{error}</p>}
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 sm:col-span-2">
                    <p className="text-[12.5px] text-body">No account needed — we&apos;ll confirm by email or WhatsApp.</p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-[14.5px] font-semibold text-white shadow-lg shadow-[rgb(10_94_15/0.25)] transition hover:bg-forest-soft focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:outline-none disabled:opacity-60"
                    >
                      {submitting ? "Sending…" : "Submit"}
                      {!submitting && <ArrowRight className="h-4 w-4" />}
                    </button>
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
