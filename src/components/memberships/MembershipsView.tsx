"use client";

import { useEffect, useState } from "react";
import PageHero, { Eyebrow, TextLink } from "@/components/ui/PageHero";
import PageBanner from "@/components/ui/PageBanner";
import Reveal from "@/components/ui/Reveal";
import Button from "@/components/ui/Button";
import { Crown, Users } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import { PHOTOS } from "@/data/media";
import { useLounge } from "@/context/LoungeContext";
import { cancelMembership, errorMessage } from "@/services/loungeStorage";
import { currency } from "@/lib/format";
import type { PlanId } from "@/types/lounge";
import ActivateMembershipModal from "./ActivateMembershipModal";
import MembershipCard from "./MembershipCard";

const BENEFIT_ICONS = [Users, Crown];

export default function MembershipsView() {
  const { membership, openBooking, session } = useLounge();
  const { plan, content } = useSite();
  const BRAND = content.brand;
  const MEMBERSHIP_BENEFITS = content.membership.benefits;
  // intro copy comes from the "Become A Member" highlight card when present
  const becomeMember = content.highlights.cards.find((c) => c.href.startsWith("/memberships")) ?? {
    title: "Become A Member",
    text: content.membership.term,
  };
  const [selected, setSelected] = useState<PlanId | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const isActive = membership?.planId === plan.id;

  useEffect(() => {
    if (!isActive) setConfirmCancel(false);
  }, [isActive]);

  async function onCancelMembership() {
    if (!confirmCancel) return setConfirmCancel(true);
    if (!session?.phone) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await cancelMembership(session.phone);
    } catch (err) {
      setCancelError(errorMessage(err));
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  }

  const discountRows = [
    { band: "Off-Peak", amount: plan.hourlyDiscount.offPeak },
    { band: "Standard", amount: plan.hourlyDiscount.standard },
    { band: "Peak", amount: plan.hourlyDiscount.peak },
  ];

  return (
    <>
      <PageBanner
        title={becomeMember.title || "Become A Member"}
        photo={PHOTOS.membershipHero}
        secondary={{ label: "View Membership", onClick: () => document.getElementById("membership")?.scrollIntoView({ behavior: "smooth" }) }}
        cta={{ label: BRAND.ctaLabel || "Book Activity", onClick: () => openBooking() }}
      />

      <PageHero
        eyebrow="Memberships"
        title="Become A"
        accent="Member"
        subtext={becomeMember.text}
        cta={{ label: becomeMember.title, onClick: () => document.getElementById("membership")?.scrollIntoView({ behavior: "smooth" }) }}
        secondary={<TextLink onClick={() => openBooking()}>{BRAND.ctaLabel}</TextLink>}
        photo={PHOTOS.membershipBecome}
        headingLevel={2}
      />

      <section id="membership" className="scroll-mt-20 py-24 lg:py-32">
        <div className="mx-auto grid max-w-7xl gap-16 px-6 sm:px-8 lg:grid-cols-12 lg:gap-20">
          {/* Centerpiece card */}
          <Reveal className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <MembershipCard plan={plan} active={isActive} memberName={isActive ? membership?.memberName : undefined} />
              <p className="mt-6 text-sm text-body">
                {currency(plan.joiningFee)} Joining Fee · {plan.term}
              </p>
              {isActive && membership?.expiresAt && (
                <p className="mt-1 text-xs text-mute">
                  Active until {new Date(membership.expiresAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                </p>
              )}
              {cancelError && <p className="mt-2 text-xs text-red-700">{cancelError}</p>}
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                {isActive ? (
                  <>
                    <Button size="lg" onClick={() => openBooking()}>
                      {BRAND.ctaLabel}
                    </Button>
                    <button
                      onClick={onCancelMembership}
                      disabled={cancelling}
                      className="text-sm text-mute underline underline-offset-4 hover:text-ink disabled:opacity-50"
                    >
                      {cancelling ? "Cancelling…" : confirmCancel ? "Confirm cancellation" : "Cancel membership"}
                    </button>
                  </>
                ) : (
                  <Button size="lg" onClick={() => setSelected(plan.id)}>
                    {becomeMember.title}
                  </Button>
                )}
              </div>
            </div>
          </Reveal>

          <div className="lg:col-span-7">
            <Reveal>
              <Eyebrow>Member Benefits</Eyebrow>
              <h2 className="display mt-6 text-4xl text-ink sm:text-5xl">
                {currency(plan.joiningFee)} <span className="text-forest">Joining Fee</span>
              </h2>
              <p className="mt-4 text-[17px] text-body">{plan.term}</p>
            </Reveal>

            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              {MEMBERSHIP_BENEFITS.map((b, i) => {
                const Icon = BENEFIT_ICONS[i] ?? Crown;
                return (
                  <Reveal key={b.title} delay={i * 0.06}>
                    <div className="card-lift group h-full rounded-2xl border border-line bg-paper p-8">
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-tint text-forest transition-transform duration-300 group-hover:scale-110">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="display mt-6 text-2xl text-ink">{b.title}</h3>
                      <p className="mt-4 text-[15px] leading-relaxed text-body">{b.text}</p>
                    </div>
                  </Reveal>
                );
              })}
            </div>

            <Reveal delay={0.08} className="mt-12">
              <h3 className="display text-3xl text-ink">Hourly Membership Discount</h3>
              <table className="mt-6 w-full text-left">
                <thead>
                  <tr className="border-y border-line text-[11px] tracking-[0.18em] text-mute uppercase">
                    <th className="py-3 font-medium">Time</th>
                    <th className="py-3 text-right font-medium">Member discount</th>
                  </tr>
                </thead>
                <tbody>
                  {discountRows.map((r) => (
                    <tr key={r.band} className="border-b border-line">
                      <td className="py-5 text-[15px] font-medium text-ink">{r.band}</td>
                      <td className="py-5 text-right">
                        <span className="display text-2xl text-forest">{currency(r.amount)}</span>
                        <span className="ml-1.5 text-sm text-mute">off / hr</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-4 text-xs text-mute">Applied automatically to every simulator room booking while your membership is active.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <ActivateMembershipModal planId={selected} onClose={() => setSelected(null)} />
    </>
  );
}
