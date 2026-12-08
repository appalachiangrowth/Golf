"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { DAY_NAMES } from "@/lib/hours";
import { DEFAULT_CONTENT } from "@/data/siteDefaults";
import { businessContact, formatPhoneDisplay } from "@/lib/contact";
import { ExternalLink, Mail, MapPin, Phone } from "@/components/ui/Icons";
import { Card, Field, HourSelect, Loading, MediaField, NumberInput, PageIntro, Repeater, SaveBar, SlideshowField, StringList, TextArea, TextInput, Toggle, useContentSections } from "./fields";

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
              {b.logoBottom && <span className="h-1 w-1 -translate-y-[3px] rounded-full bg-gold" />}
              <span className="text-[11px] font-semibold tracking-[0.42em] text-gold">{b.logoBottom}</span>
            </p>
            <p className="mt-3 text-xs text-white/60">{b.tagline}</p>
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
      <PageIntro title="Home Hero" text={<>The first thing visitors see on the {SITE("/", "home page")}: headline, buttons and background media.</>} />
      <div className="space-y-6">
        <Card title="Headline">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Small label above the headline" value={h.eyebrow} onChange={(v) => set({ eyebrow: v })} max={60} className="sm:col-span-2" />
            <TextInput label="Headline (white)" value={h.title} onChange={(v) => set({ title: v })} max={80} />
            <TextInput label="Headline accent (gold)" value={h.accent} onChange={(v) => set({ accent: v })} max={80} />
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
          {h.mediaUrl && (
            <p className="mb-4 rounded-lg bg-champagne/60 px-4 py-2.5 text-[12.5px] text-ink">
              A background video/image is set below, so it is shown <strong>instead of</strong> this slideshow. Remove it to use the slideshow.
            </p>
          )}
          <SlideshowField
            slides={h.slides}
            onChange={(slides) => set({ slides })}
            slideMs={h.slideMs}
            onSpeedChange={(slideMs) => set({ slideMs })}
            defaults={DEFAULT_CONTENT.hero.slides}
          />
        </Card>
        <Card title="Background video or single image (optional)" text="Upload a video (MP4/WebM, up to 60 MB) or one image to use instead of the slideshow. Leave empty to show the slideshow.">
          <MediaField label="Hero video or image" value={h.mediaUrl} onChange={(v) => set({ mediaUrl: v })} accept="video/mp4,video/webm,image/*" hint="Videos play muted and loop. Keep them short (10–30 s) for fast loading." />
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
/* About & highlights                                                  */
/* ------------------------------------------------------------------ */

function AboutEditor() {
  const s = useContentSections(["about", "highlights"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const a = s.data.about;
  const hl = s.data.highlights;
  return (
    <>
      <PageIntro title="About & Highlights" text="The “Why choose us” cards and the story section with your key numbers." />
      <div className="space-y-6">
        <Card title="Highlights — “Why choose us”">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Small label" value={hl.eyebrow} onChange={(v) => s.patch("highlights", { eyebrow: v })} max={80} className="sm:col-span-2" />
            <TextInput label="Title" value={hl.title} onChange={(v) => s.patch("highlights", { title: v })} max={80} />
            <TextInput label="Title accent" value={hl.accent} onChange={(v) => s.patch("highlights", { accent: v })} max={80} />
            <TextArea label="Intro" value={hl.intro} onChange={(v) => s.patch("highlights", { intro: v })} max={400} rows={3} className="sm:col-span-2" />
          </div>
          <div className="mt-6">
            <Repeater
              items={hl.cards}
              onChange={(cards) => s.patch("highlights", { cards })}
              max={6}
              addLabel="Add card"
              itemLabel={(c) => c.title || "Untitled card"}
              blank={() => ({ title: "", text: "", cta: "Learn more", href: "/" })}
              render={(c, up) => (
                <div className="grid gap-4 sm:grid-cols-3">
                  <TextInput label="Title" value={c.title} onChange={(v) => up({ title: v })} max={60} />
                  <TextInput label="Button label" value={c.cta} onChange={(v) => up({ cta: v })} max={30} />
                  <TextInput label="Button link" value={c.href} onChange={(v) => up({ href: v })} max={200} placeholder="/games/" />
                  <TextArea label="Text" value={c.text} onChange={(v) => up({ text: v })} max={400} rows={3} className="sm:col-span-3" />
                </div>
              )}
            />
          </div>
        </Card>

        <Card title="About / experience">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Small label" value={a.eyebrow} onChange={(v) => s.patch("about", { eyebrow: v })} max={80} className="sm:col-span-2" />
            <TextInput label="Title" value={a.title} onChange={(v) => s.patch("about", { title: v })} max={80} />
            <TextInput label="Title accent" value={a.accent} onChange={(v) => s.patch("about", { accent: v })} max={80} />
          </div>
          <div className="mt-6 space-y-3">
            <p className="text-[12.5px] font-medium text-ink">Story paragraphs</p>
            <Repeater
              items={a.paragraphs.map((text) => ({ text }))}
              onChange={(v) => s.patch("about", { paragraphs: v.map((x) => x.text) })}
              max={6}
              addLabel="Add paragraph"
              itemLabel={(_, i) => `Paragraph ${i + 1}`}
              blank={() => ({ text: "" })}
              render={(p, up) => <TextArea label="Text" value={p.text} onChange={(v) => up({ text: v })} max={1200} rows={4} />}
            />
          </div>
          <div className="mt-6 space-y-3">
            <p className="text-[12.5px] font-medium text-ink">Key stats</p>
            <Repeater
              items={a.stats}
              onChange={(stats) => s.patch("about", { stats })}
              max={4}
              addLabel="Add stat"
              itemLabel={(st) => `${st.value}${st.suffix} ${st.label}`}
              blank={() => ({ value: 100, suffix: "+", label: "" })}
              render={(st, up) => (
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberInput label="Number" value={st.value} onChange={(v) => up({ value: v ?? 0 })} max={10000000} />
                  <TextInput label="Suffix" value={st.suffix} onChange={(v) => up({ suffix: v })} max={4} placeholder="+" />
                  <TextInput label="Label" value={st.label} onChange={(v) => up({ label: v })} max={40} />
                </div>
              )}
            />
          </div>
          <div className="mt-6">
            <MediaField label="Section photo" value={a.imageUrl} onChange={(v) => s.patch("about", { imageUrl: v })} hint="Portrait photos (4:5) look best." />
          </div>
        </Card>
      </div>
      <SaveBar
        dirty={s.dirty}
        saving={s.saving}
        error={s.error}
        updatedAt={s.updatedAt.about ?? s.updatedAt.highlights}
        onSave={() => s.save(() => (a.paragraphs.some((p) => !p.trim()) ? "Remove or fill in empty paragraphs" : hl.cards.some((c) => !c.title.trim() || !c.text.trim()) ? "Every highlight card needs a title and text" : null))}
        onDiscard={s.discard}
        onDefaults={s.loadDefaults}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Games & booking page                                                */
/* ------------------------------------------------------------------ */

function GamesEditor() {
  const s = useContentSections(["games"]);
  if (!s.data) return <Loading error={s.loadError} />;
  const g = s.data.games;
  const set = (p: Partial<typeof g>) => s.patch("games", p);
  return (
    <>
      <PageIntro
        title="Games & Booking"
        text={<>Copy for the {SITE("/games/", "Games page")} and the footer call-to-action. Room names, prices and features are edited in {SITE("/admin/rooms", "Simulator Rooms & Pricing")}.</>}
      />
      <Card>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextInput label="Page headline" value={g.heroTitle} onChange={(v) => set({ heroTitle: v })} max={60} />
          <TextInput label="Headline accent" value={g.heroAccent} onChange={(v) => set({ heroAccent: v })} max={60} />
          <TextArea label="Intro" value={g.intro} onChange={(v) => set({ intro: v })} max={500} rows={3} className="sm:col-span-2" />
          <TextInput label="Rooms section title" value={g.introTitle} onChange={(v) => set({ introTitle: v })} max={80} />
          <TextInput label="Extra-time note" value={g.extraTime} onChange={(v) => set({ extraTime: v })} max={200} hint="Shown in the info bar and booking window" />
        </div>
      </Card>
      <SaveBar dirty={s.dirty} saving={s.saving} error={s.error} updatedAt={s.updatedAt.games} onSave={() => s.save()} onDiscard={s.discard} onDefaults={s.loadDefaults} />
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
      <PageIntro title="Lessons Content & Pricing" text={<>Everything on the {SITE("/lessons/", "Lessons page")}: Game Analysis copy, price groups and the options in the lesson request form.</>} />
      <div className="space-y-6">
        <Card title="Game Analysis">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput label="Page headline accent" value={l.heroAccent} onChange={(v) => set({ heroAccent: v })} max={60} />
            <TextInput label="Coach title" value={l.coachName} onChange={(v) => set({ coachName: v })} max={60} />
            <TextInput label="Section title" value={l.analysisTitle} onChange={(v) => set({ analysisTitle: v })} max={80} className="sm:col-span-2" />
            <TextArea label="Paragraph 1" value={l.analysisP1} onChange={(v) => set({ analysisP1: v })} max={1200} rows={4} className="sm:col-span-2" />
            <TextArea label="Paragraph 2" value={l.analysisP2} onChange={(v) => set({ analysisP2: v })} max={1200} rows={4} className="sm:col-span-2" />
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

        <Card title="Opening hours" text="A session must finish by closing time — e.g. close at 11 PM means the last 1-hour booking starts at 10 PM.">
          <div className="divide-y divide-line rounded-xl border border-line">
            {order.map((dayNum) => {
              const d = h.days.find((x) => x.day === dayNum)!;
              return (
                <div key={dayNum} className="grid grid-cols-[110px_auto_1fr] items-center gap-4 px-4 py-3 sm:grid-cols-[140px_auto_1fr_1fr]">
                  <span className="text-sm font-medium text-ink">{DAY_NAMES[dayNum]}</span>
                  <span className="flex items-center gap-2 text-[12.5px] text-mute">
                    <Toggle checked={!d.closed} onChange={(open) => setDay(dayNum, { closed: !open })} label={`${DAY_NAMES[dayNum]} open`} />
                    {d.closed ? "Closed" : "Open"}
                  </span>
                  {!d.closed ? (
                    <>
                      <HourSelect label={`${DAY_NAMES[dayNum]} opens`} value={d.open} onChange={(v) => setDay(dayNum, { open: v })} max={23} />
                      <HourSelect label={`${DAY_NAMES[dayNum]} closes`} value={d.close} onChange={(v) => setDay(dayNum, { close: v })} min={1} max={24} />
                    </>
                  ) : (
                    <span className="text-[12.5px] text-mute sm:col-span-2">No bookings this day</span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] text-body hover:border-forest"
              onClick={() => {
                const mon = h.days.find((d) => d.day === 1)!;
                s.patch("hours", { days: h.days.map((d) => ({ ...d, open: mon.open, close: mon.close, closed: mon.closed })) });
              }}
            >
              Copy Monday to all days
            </button>
          </div>
          <TextInput label="Hours note (optional)" value={h.note} onChange={(v) => s.patch("hours", { note: v })} max={200} placeholder="e.g. Holiday hours may vary" className="mt-5" />
        </Card>

        <Card title="Social links" text="Leave empty to hide.">
          <div className="grid gap-5 sm:grid-cols-2">
            {SOCIALS.map(([k, label]) => (
              <TextInput key={k} label={label} value={c.socials[k]} onChange={(v) => setC({ socials: { ...c.socials, [k]: v } })} max={500} placeholder="https://" />
            ))}
          </div>
        </Card>

        <Card title="Newsletter (footer)">
          <div className="grid gap-5">
            <TextInput label="Title" value={c.newsletterTitle} onChange={(v) => setC({ newsletterTitle: v })} max={160} />
            <TextInput label="Text" value={c.newsletterText} onChange={(v) => setC({ newsletterText: v })} max={300} />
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
  about: AboutEditor,
  games: GamesEditor,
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
