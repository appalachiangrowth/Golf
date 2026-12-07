import type { Metadata } from "next";
import MembershipsView from "@/components/memberships/MembershipsView";

export const metadata: Metadata = {
  title: "Memberships",
  description: "$500 Joining Fee. One Year Membership from date of purchase, up to 2 guests per member and an hourly membership discount.",
};

export default function MembershipsPage() {
  return <MembershipsView />;
}
