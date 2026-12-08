"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { DAY_NAMES, groupHours } from "@/lib/hours";
import { DEFAULT_CONTENT } from "@/data/siteDefaults";
import { businessContact, formatPhoneDisplay } from "@/lib/contact";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "@/components/ui/Icons";
import { Card, Field, HourSelect, Loading, NumberInput, PageIntro, Repeater, SaveBar, SlideshowField, StringList, TextArea, TextInput, Toggle, useContentSections } from "./fields";

const SITE = (path: string, label: string) => (
  <Link href={path} target="_blank" className="font-medium text-forest underline underline-offset-4">
    {label}
  </Link>
);

/* ------------------------------------------------------------------ */
/* Brand & SEO                                                         */
/* ------------------------------------------------------------------ */

function BrandEditor() {
  const s = useContentSections(["brand"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const b = s.data.brand;
  const set = (p: Partial<typeof b>) => s.patch("brand", p);
  return (
    <>
      <PageIntro title="Brand & SEO" text="Your venue name, logo wordmark and the text search engines and link previews show." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Card title="Name & wordmark">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextInput label="Business name" value={b.name} onChange={(v) => set({ name: v })} max={60} className="sm:col-span-2" />
              <TextInput label="Logo — first word" value={b.logoTop} onChange={(v) => set({ logoTop: v })} max={20} hint="Shown large, e.g. SALEM" />
              <TextInput label="Logo — second line" value={b.logoBottom} onChange={(v) => set({ logoBottom: v })} max={24} hint="Shown small and spaced, e.g. GOLF ZONE" />
              <TextInput label="Tagline" value={b.tagline} onChange={(v) => set({ tagline: v })} max={80} />
              <TextInput label="Main booking button" value={b.ctaLabel} onChange={(v) => set({ ctaLabel: v })} max={30} hint="Used in the menu bar, footer and booking window" />
            </div>
          </Card>
          <Card title="Search & sharing" text="Appears in Google results and when the site is shared on WhatsApp or social media.">
            <div className="space-y-5">
              <TextInput label="Page title" value={b.seoTitle} onChange={(v) => set({ seoTitle: v })} max={90} />
              <TextArea label="Description" value={b.seoDescription} onChange={(v) => set({ seoDescription: v })} max={200} rows={3} />
            </div>
          </Card>
        </div>
        <Card title="Preview" className="self-start">
          <div className="rounded-xl bg-forest px-6 py-8 text-center">
            <p className="inline-flex items-baseline gap-2">
              <span className="display text-[26px] leading-none text-paper">{b.logoTop || "—"}</span>
              {b.logoBottom && <span className="h-1 w-1 -translate-y-[3px] rounded-full bg-white/80" />}
              <span className="text-[11px] font-semibold tracking-[0.42em] text-white/90">{b.logoBottom}</span>
            </p>
            <p className="mt-3 text-xs text-white/90">{b.tagline}</p>
          </div>
          <div className="mt-5 rounded-xl border border-line p-4">
            <p className="truncate text-[15px] text-[#1a0dab]">{b.seoTitle}</p>
            <p className="mt-1 text-[12px] text-[#4d5156] line-clamp-2">{b.seoDescription}</p>
          </div>
        </Card>
      </div>
      <SaveBar dirty={s.dirty} saving={s.saving} error={s.error} updatedAt={s.updatedAt.brand} onSave={() => s.save(() => (b.name.trim().length < 2 ? "Business name is required" : null))} onDiscard={s.discard} onDefaults={s.loadDefaults} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Home hero                                                           */
/* ------------------------------------------------------------------ */

function HeroEditor() {
  const s = useContentSections(["hero"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const h = s.data.hero;
  const set = (p: Partial<typeof h>) => s.patch("hero", p);
  return (
    <>
      <PageIntro title="Home Hero" text={<>The first thing visitors see on the {SITE("/", "home page")}: headline, buttons and the background slideshow.</>} />
      <div className="space-y-6">
        <Card title="Headline">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Small label above the headline" value={h.eyebrow} onChange={(v) => set({ eyebrow: v })} max={60} className="sm:col-span-2" />
            <TextInput label="Headline (white)" value={h.title} onChange={(v) => set({ title: v })} max={80} />
            <TextInput label="Headline accent" value={h.accent} onChange={(v) => set({ accent: v })} max={80} />
            <TextArea label="Subheadline" value={h.subtext} onChange={(v) => set({ subtext: v })} max={300} rows={3} className="sm:col-span-2" />
          </div>
        </Card>
        <Card title="Buttons">
          <div className="grid gap-5 sm:grid-cols-3">
            <TextInput label="Primary button" value={h.primaryCta} onChange={(v) => set({ primaryCta: v })} max={30} hint="Opens the booking window" />
            <TextInput label="Secondary button" value={h.secondaryCta} onChange={(v) => set({ secondaryCta: v })} max={40} hint="Leave empty to hide" />
            <TextInput label="Secondary button link" value={h.secondaryHref} onChange={(v) => set({ secondaryHref: v })} max={200} placeholder="/games/" />
          </div>
        </Card>
        <Card
          title="Background slideshow"
          text="The photos that crossfade behind the headline on the home page. Upload your own, change the order with the arrows, or remove any you don’t want."
        >
          <SlideshowField
            slides={h.slides}
            onChange={(slides) => set({ slides })}
            slideMs={h.slideMs}
            onSpeedChange={(slideMs) => set({ slideMs })}
            defaults={DEFAULT_CONTENT.hero.slides}
          />
        </Card>
        <Card title="Highlight pills" text="The small bar at the bottom of the hero. Use {rooms} to show the number of active rooms.">
          <StringList label="Pills" items={h.pills} onChange={(v) => set({ pills: v })} max={4} maxLength={40} addLabel="Add pill" />
        </Card>
      </div>
      <SaveBar dirty={s.dirty} saving={s.saving} error={s.error} updatedAt={s.updatedAt.hero} onSave={() => s.save(() => (!h.title.trim() ? "Headline is required" : null))} onDiscard={s.discard} onDefaults={s.loadDefaults} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Membership                                                          */
/* ------------------------------------------------------------------ */

function MembershipEditor() {
  const s = useContentSections(["membership"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const m = s.data.membership;
  const set = (p: Partial<typeof m>) => s.patch("membership", p);
  return (
    <>
      <PageIntro
        title="Membership Content & Pricing"
        text={<>The plan shown on the {SITE("/memberships/", "Memberships page")}. The price and hourly discounts apply to new memberships and every booking made by an active member (web, WhatsApp and walk-in).</>}
      />
      <div className="space-y-6">
        <Card title="Plan & price">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Plan name" value={m.planName} onChange={(v) => set({ planName: v })} max={80} />
            <NumberInput label="Joining fee" prefix="$" value={m.price} onChange={(v) => set({ price: v ?? 0 })} max={100000} />
            <TextInput label="Term" value={m.term} onChange={(v) => set({ term: v })} max={160} />
            <NumberInput label="Guests per member" value={m.guestsPerMember} onChange={(v) => set({ guestsPerMember: v ?? 0 })} max={20} />
          </div>
        </Card>
        <Card title="Member discount per hour" text="Applied automatically, hour by hour. Band start times are set in Simulator Rooms & Pricing.">
          <div className="grid gap-5 sm:grid-cols-3">
            <NumberInput label="Off-Peak" prefix="$" suffix="/ hr" value={m.discounts.offPeak} onChange={(v) => set({ discounts: { ...m.discounts, offPeak: v ?? 0 } })} max={1000} />
            <NumberInput label="Standard" prefix="$" suffix="/ hr" value={m.discounts.standard} onChange={(v) => set({ discounts: { ...m.discounts, standard: v ?? 0 } })} max={1000} />
            <NumberInput label="Peak" prefix="$" suffix="/ hr" value={m.discounts.peak} onChange={(v) => set({ discounts: { ...m.discounts, peak: v ?? 0 } })} max={1000} />
          </div>
        </Card>
        <Card title="Perks (shown on the membership card)">
          <StringList label="Perks" items={m.perks} onChange={(v) => set({ perks: v })} max={6} maxLength={80} addLabel="Add perk" />
        </Card>
        <Card title="Benefit details">
          <Repeater
            items={m.benefits}
            onChange={(benefits) => set({ benefits })}
            max={6}
            addLabel="Add benefit"
            itemLabel={(b) => b.title || "Untitled benefit"}
            blank={() => ({ title: "", text: "" })}
            render={(b, up) => (
              <div className="space-y-4">
                <TextInput label="Title" value={b.title} onChange={(v) => up({ title: v })} max={80} />
                <TextArea label="Text" value={b.text} onChange={(v) => up({ text: v })} max={600} rows={3} />
              </div>
            )}
          />
        </Card>
      </div>
      <SaveBar dirty={s.dirty} saving={s.saving} error={s.error} updatedAt={s.updatedAt.membership} onSave={() => s.save()} onDiscard={s.discard} onDefaults={s.loadDefaults} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

function LessonsEditor() {
  const s = useContentSections(["lessons"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const l = s.data.lessons;
  const set = (p: Partial<typeof l>) => s.patch("lessons", p);
  return (
    <>
      <PageIntro title="Lessons Content & Pricing" text={<>Everything on the {SITE("/lessons/", "Lessons page")}: headings, price groups and the options in the lesson request form.</>} />
      <div className="space-y-6">
        {/* Game Analysis copy is no longer edited here — saving keeps the stored values untouched */}
        <Card title="Page headings">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Page headline accent" value={l.heroAccent} onChange={(v) => set({ heroAccent: v })} max={60} hint="Accent line of the Lessons page hero." />
            <TextInput label="Coach title" value={l.coachName} onChange={(v) => set({ coachName: v })} max={60} hint="Used in “Work with a …” on the lesson request section." />
          </div>
        </Card>
        <Card title="Price groups" text="Write lines as “10 Hours – $800 – $80 per Hour” (spaced dashes) to show them as a table.">
          <Repeater
            items={l.groups}
            onChange={(groups) => set({ groups })}
            max={10}
            addLabel="Add price group"
            itemLabel={(g) => g.title || "Untitled group"}
            blank={() => ({ title: "", lines: [""] })}
            render={(g, up) => (
              <div className="space-y-4">
                <TextInput label="Group title" value={g.title} onChange={(v) => up({ title: v })} max={80} />
                <StringList label="Price lines" items={g.lines} onChange={(v) => up({ lines: v })} max={10} maxLength={160} addLabel="Add line" />
              </div>
            )}
          />
        </Card>
        <Card title="Bookable packages" text="Options in the lesson request form. The id is stored with each request — keep it unique.">
          <Repeater
            items={l.packages}
            onChange={(packages) => set({ packages })}
            max={20}
            addLabel="Add package"
            itemLabel={(p) => p.name || "Untitled package"}
            blank={() => ({ id: `package-${Date.now().toString(36)}`, name: "", price: "" })}
            render={(p, up) => (
              <div className="grid gap-4 sm:grid-cols-3">
                <TextInput label="Name" value={p.name} onChange={(v) => up({ name: v })} max={80} />
                <TextInput label="Price" value={p.price} onChange={(v) => up({ price: v })} max={60} />
                <TextInput label="Id" value={p.id} onChange={(v) => up({ id: v.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} max={40} />
              </div>
            )}
          />
        </Card>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Skill levels">
            <StringList label="Levels" items={l.skillLevels} onChange={(v) => set({ skillLevels: v })} max={8} maxLength={30} addLabel="Add level" />
          </Card>
          <Card title="Preferred times">
            <StringList label="Times" items={l.times} onChange={(v) => set({ times: v })} max={16} maxLength={20} placeholder="2:00 PM" addLabel="Add time" />
          </Card>
        </div>
      </div>
      <SaveBar
        dirty={s.dirty}
        saving={s.saving}
        error={s.error}
        updatedAt={s.updatedAt.lessons}
        onSave={() =>
          s.save(() => {
            if (!l.packages.length) return "Add at least one bookable package";
            if (l.packages.some((p) => !p.name.trim() || !p.id.trim())) return "Every package needs a name and an id";
            if (new Set(l.packages.map((p) => p.id)).size !== l.packages.length) return "Package ids must be unique";
            return null;
          })
        }
        onDiscard={s.discard}
        onDefaults={s.loadDefaults}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Contact & hours                                                     */
/* ------------------------------------------------------------------ */

const SOCIALS = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube"],
  ["x", "X (Twitter)"],
] as const;

function ContactEditor() {
  const s = useContentSections(["contact", "hours"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const c = s.data.contact;
  const h = s.data.hours;
  const setC = (p: Partial<typeof c>) => s.patch("contact", p);
  const setDay = (day: number, p: Partial<(typeof h.days)[number]>) => s.patch("hours", { days: h.days.map((d) => (d.day === day ? { ...d, ...p } : d)) });
  const order = [1, 2, 3, 4, 5, 6, 0];

  const ci = businessContact(c);
  const phoneDigits = c.phone.replace(/\D/g, "");
  const phoneProblem = c.phone.trim() && (phoneDigits.length < 7 || phoneDigits.length > 15 || /[^\d\s()+.\-]/.test(c.phone)) ? "Enter a valid phone number, e.g. (540) 378-6402" : null;
  const emailProblem = c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim()) ? "Enter a valid email address, e.g. info@salemgolfzone.com" : null;

  function validate() {
    if (phoneProblem) return `Business phone: ${phoneProblem}`;
    if (emailProblem) return `Business email: ${emailProblem}`;
    for (const d of h.days) if (!d.closed && d.close <= d.open) return `${DAY_NAMES[d.day]}: closing time must be after opening time`;
    return null;
  }

  return (
    <>
      <PageIntro title="Contact, Location & Hours" text="Your business phone, email and address appear across the website, booking confirmations and WhatsApp messages. Opening hours also control which start times can be booked on the website, WhatsApp and at the front desk." />
      <div className="space-y-6">
        <Card
          title="Business contact details"
          text="Shown in the website header, footer, Visit Us section and booking confirmation, added to every WhatsApp confirmation and reminder, and published to search engines. Saved changes go live immediately."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput
              label="Business Phone Number"
              value={c.phone}
              onChange={(v) => setC({ phone: v })}
              onBlur={() => !phoneProblem && c.phone.trim() && setC({ phone: formatPhoneDisplay(c.phone) })}
              max={40}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(540) 378-6402"
              hint={phoneProblem ? <span className="text-red-600">{phoneProblem}</span> : "US numbers are tidied to (540) 378-6402. Links dial +1 automatically."}
            />
            <TextInput
              label="Business Email Address"
              value={c.email}
              onChange={(v) => setC({ email: v })}
              onBlur={() => c.email !== c.email.trim().toLowerCase() && setC({ email: c.email.trim().toLowerCase() })}
              max={120}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="info@salemgolfzone.com"
              hint={emailProblem ? <span className="text-red-600">{emailProblem}</span> : "Opens the visitor’s email app (mailto:)."}
            />
            <TextArea
              label="Business Street Address"
              value={c.address}
              onChange={(v) => setC({ address: v })}
              max={300}
              rows={2}
              className="sm:col-span-2"
              hint="e.g. 200 E 4th St, Salem, VA 24153 — use a line break if you want it on two lines."
            />
            <TextInput
              label="Map / directions link (optional)"
              value={c.mapUrl}
              onChange={(v) => setC({ mapUrl: v })}
              max={500}
              placeholder="https://maps.google.com/…"
              hint="Leave empty to link to a Google Maps search for the address."
            />
            <TextInput
              label="WhatsApp booking number"
              value={c.whatsappNumber}
              onChange={(v) => setC({ whatsappNumber: v })}
              max={20}
              placeholder="15403786402"
              hint="Digits with country code. Powers every “Book via WhatsApp” button."
            />
          </div>

          {ci.hasAny && (
            <div className="mt-6 rounded-xl border border-line bg-[#F8FAFC] px-5 py-4">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-mute uppercase">Preview — how visitors see it</p>
              <ul className="mt-3 grid gap-2.5 text-sm text-ink sm:grid-cols-3">
                <li className="flex min-w-0 items-start gap-2">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  {ci.phoneHref ? (
                    <a href={ci.phoneHref} className="min-w-0 hover:underline">
                      {ci.phone}
                      <span className="block text-[11.5px] text-mute">{ci.phoneHref}</span>
                    </a>
                  ) : (
                    <span className="text-mute">No phone</span>
                  )}
                </li>
                <li className="flex min-w-0 items-start gap-2">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  {ci.emailHref ? (
                    <a href={ci.emailHref} className="min-w-0 break-all hover:underline">
                      {ci.email}
                      <span className="block text-[11.5px] text-mute">mailto link</span>
                    </a>
                  ) : (
                    <span className="text-mute">No email</span>
                  )}
                </li>
                <li className="flex min-w-0 items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  {ci.address ? (
                    <a href={ci.mapHref} target="_blank" rel="noopener noreferrer" className="min-w-0 hover:underline">
                      {ci.addressLine}
                      <span className="mt-0.5 flex items-center gap-1 text-[11.5px] text-mute">
                        Open in Maps <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  ) : (
                    <span className="text-mute">No address</span>
                  )}
                </li>
              </ul>
            </div>
          )}
        </Card>

        <Card
          title="Opening hours"
          text="Shown in the “Plan your visit” card and the footer, and used for booking: closed days can’t be booked, and a session must finish by closing time (close at 11 PM → the last 1-hour booking starts at 10 PM)."
        >
          <div className="overflow-hidden rounded-xl border border-line">
            <div className="hidden grid-cols-[150px_130px_1fr_1fr_70px] items-center gap-4 bg-[#F8FAFC] px-4 py-2 text-[11px] font-semibold tracking-[0.12em] text-mute uppercase sm:grid">
              <span>Day</span>
              <span>Status</span>
              <span>Opens</span>
              <span>Closes</span>
              <span className="text-right">Hours</span>
            </div>
            <div className="divide-y divide-line border-t border-line">
              {order.map((dayNum) => {
                const d = h.days.find((x) => x.day === dayNum)!;
                const len = d.close - d.open;
                return (
                  <div
                    key={dayNum}
                    className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 py-3 sm:grid-cols-[150px_130px_1fr_1fr_70px] ${d.closed ? "bg-[#F8FAFC]" : ""}`}
                  >
                    <span className="text-sm font-medium text-ink">{DAY_NAMES[dayNum]}</span>
                    <span className="flex items-center gap-2 text-[12.5px] text-mute">
                      <Toggle checked={!d.closed} onChange={(open) => setDay(dayNum, { closed: !open })} label={`${DAY_NAMES[dayNum]} open`} />
                      <span className={d.closed ? "text-mute" : "font-medium text-forest"}>{d.closed ? "Closed" : "Open"}</span>
                    </span>
                    {!d.closed ? (
                      <>
                        <label className="col-span-2 flex items-center gap-2 sm:col-span-1">
                          <span className="w-12 shrink-0 text-[12px] text-mute sm:hidden">Opens</span>
                          {/* the opening time can't be at or after closing time (and vice versa) */}
                          <HourSelect label={`${DAY_NAMES[dayNum]} opens`} value={d.open} onChange={(v) => setDay(dayNum, { open: v })} max={Math.min(23, d.close - 1)} />
                        </label>
                        <label className="col-span-2 flex items-center gap-2 sm:col-span-1">
                          <span className="w-12 shrink-0 text-[12px] text-mute sm:hidden">Closes</span>
                          <HourSelect label={`${DAY_NAMES[dayNum]} closes`} value={d.close} onChange={(v) => setDay(dayNum, { close: v })} min={d.open + 1} max={24} />
                        </label>
                        <span className="hidden text-right text-[12.5px] text-mute tabular-nums sm:block">{len} h</span>
                      </>
                    ) : (
                      <span className="col-span-2 text-[12.5px] text-mute sm:col-span-3">No bookings this day</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[12px] text-mute">Quick fill:</span>
            {[
              { label: "Monday → weekdays", from: 1, to: [2, 3, 4, 5] },
              { label: "Saturday → Sunday", from: 6, to: [0] },
              { label: "Monday → every day", from: 1, to: [0, 2, 3, 4, 5, 6] },
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] text-body transition hover:border-forest hover:text-ink"
                onClick={() => {
                  const src = h.days.find((d) => d.day === q.from)!;
                  s.patch("hours", { days: h.days.map((d) => (q.to.includes(d.day) ? { ...d, open: src.open, close: src.close, closed: src.closed } : d)) });
                }}
              >
                {q.label}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_280px]">
            <TextInput label="Hours note (optional)" value={h.note} onChange={(v) => s.patch("hours", { note: v })} max={200} placeholder="e.g. Holiday hours may vary" />
            <div className="rounded-xl bg-forest px-4 py-3.5 text-paper">
              <p className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.18em] text-white/90 uppercase">
                <Clock className="h-3.5 w-3.5" /> Preview on the website
              </p>
              <dl className="mt-2 space-y-1 text-[13px]">
                {groupHours(h.days).map((g) => (
                  <div key={g.label} className="flex justify-between gap-3">
                    <dt className="text-white/90">{g.label}</dt>
                    <dd className="text-white/90 tabular-nums">{g.hours}</dd>
                  </div>
                ))}
              </dl>
              {h.note && <p className="mt-1.5 text-[11.5px] text-white/90">{h.note}</p>}
            </div>
          </div>
        </Card>

        <Card title="Social links" text="Leave empty to hide.">
          <div className="grid gap-5 sm:grid-cols-2">
            {SOCIALS.map(([k, label]) => (
              <TextInput key={k} label={label} value={c.socials[k]} onChange={(v) => setC({ socials: { ...c.socials, [k]: v } })} max={500} placeholder="https://" />
            ))}
          </div>
        </Card>

      </div>
      <SaveBar dirty={s.dirty} saving={s.saving} error={s.error} updatedAt={s.updatedAt.hours ?? s.updatedAt.contact} onSave={() => s.save(validate)} onDiscard={s.discard} onDefaults={s.loadDefaults} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ & policies                                                      */
/* ------------------------------------------------------------------ */

function FaqEditor() {
  const s = useContentSections(["faq", "policies"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const f = s.data.faq;
  const p = s.data.policies;
  return (
    <>
      <PageIntro title="FAQ & Policies" text="Questions shown on the home page, and the booking policies shown on the Games page, in the booking window and in WhatsApp confirmations." />
      <div className="space-y-6">
        <Card title="Booking & cancellation policies">
          <div className="space-y-5">
            <TextArea label="Cancellation policy" value={p.cancellation} onChange={(v) => s.patch("policies", { cancellation: v })} max={400} rows={3} hint="Included in every WhatsApp confirmation and reminder." />
            <TextInput label="Club rental note" value={p.clubRental} onChange={(v) => s.patch("policies", { clubRental: v })} max={200} hint="{fee} is replaced with the club rental fee." />
            <StringList label="Additional policies" items={p.additional} onChange={(v) => s.patch("policies", { additional: v })} max={10} maxLength={300} addLabel="Add policy" />
          </div>
        </Card>
        <Card title="Frequently asked questions">
          <TextInput label="Section title" value={f.title} onChange={(v) => s.patch("faq", { title: v })} max={80} className="mb-6" />
          <Repeater
            items={f.items}
            onChange={(items) => s.patch("faq", { items })}
            max={40}
            addLabel="Add question"
            itemLabel={(q) => q.q || "New question"}
            blank={() => ({ q: "", a: "" })}
            render={(q, up) => (
              <div className="space-y-4">
                <TextInput label="Question" value={q.q} onChange={(v) => up({ q: v })} max={200} />
                <TextArea label="Answer" value={q.a} onChange={(v) => up({ a: v })} max={1500} rows={3} />
              </div>
            )}
          />
        </Card>
      </div>
      <SaveBar
        dirty={s.dirty}
        saving={s.saving}
        error={s.error}
        updatedAt={s.updatedAt.faq ?? s.updatedAt.policies}
        onSave={() => s.save(() => (f.items.some((q) => q.q.trim().length < 3 || !q.a.trim()) ? "Every FAQ needs a question and an answer" : p.cancellation.trim().length < 5 ? "Cancellation policy is required" : null))}
        onDiscard={s.discard}
        onDefaults={s.loadDefaults}
      />
    </>
  );
}

const EDITORS: Record<string, () => React.ReactElement> = {
  brand: BrandEditor,
  hero: HeroEditor,
  membership: MembershipEditor,
  lessons: LessonsEditor,
  contact: ContactEditor,
  faq: FaqEditor,
};

export default function ContentEditor({ section }: { section: string }) {
  const Editor = EDITORS[section];
  if (!Editor) notFound();
  return <Editor />;
}

export { Field };
