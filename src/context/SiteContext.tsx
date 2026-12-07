"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_SITE, type SiteData } from "@/services/content";
import type { PricingConfig } from "@/services/loungeStorage";
import { businessContact, type BusinessContact } from "@/lib/contact";
import type { Bay, Plan } from "@/types/lounge";

interface Site extends SiteData {
  /** active simulator rooms */
  bays: Bay[];
  /** the membership plan (one tier) */
  plan: Plan;
  pricing: PricingConfig;
  /** "You may bring your own clubs or rent ours for $10" */
  clubRentalText: string;
  /** business phone / email / address with ready-made tel:, mailto: and map links */
  contactInfo: BusinessContact;
  /** replaces {rooms} tokens */
  fill: (text: string) => string;
}

const SiteContext = createContext<SiteData>(DEFAULT_SITE);

export function SiteProvider({ value, children }: { value: SiteData; children: React.ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

/** Live website content, rooms and pricing rules (edited in the Admin Panel). */
export function useSite(): Site {
  const data = useContext(SiteContext);
  return useMemo(() => {
    const c = data.content;
    const m = c.membership;
    const plan: Plan = {
      id: "member",
      name: m.planName,
      blurb: m.term,
      joiningFee: m.price,
      term: m.term,
      hourlyDiscount: { ...m.discounts },
      guestsPerMember: m.guestsPerMember,
      featured: true,
      perks: m.perks,
    };
    const pricing: PricingConfig = {
      clubRentalFee: c.pricing.clubRentalFee,
      standardStartHour: c.pricing.standardStartHour,
      peakStartHour: c.pricing.peakStartHour,
      discounts: { ...m.discounts },
    };
    return {
      ...data,
      bays: data.rooms,
      plan,
      pricing,
      contactInfo: businessContact(c.contact),
      clubRentalText: c.policies.clubRental.replace("{fee}", `$${c.pricing.clubRentalFee}`),
      fill: (text: string) => text.replace(/\{rooms\}/g, String(data.rooms.length)),
    };
  }, [data]);
}
