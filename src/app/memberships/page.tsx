import type { Metadata } from "next";
import { fetchSiteData } from "@/services/content";
import MembershipsView from "@/components/memberships/MembershipsView";

export async function generateMetadata(): Promise<Metadata> {
  const { content } = await fetchSiteData();
  const m = content.membership;
  return {
    title: "Memberships",
    description: `$${m.price} Joining Fee. ${m.term}, up to ${m.guestsPerMember} guests per member and an hourly membership discount.`,
  };
}

export default function MembershipsPage() {
  return <MembershipsView />;
}
