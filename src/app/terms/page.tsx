import type { Metadata } from "next";
import LegalView from "@/components/legal/LegalView";
import { TERMS } from "@/data/legal";

export const metadata: Metadata = {
  title: TERMS.title,
  description: "The terms for booking and playing at Salem Golf Zone, including reservations, payments, cancellations and safety rules.",
};

export default function TermsPage() {
  return <LegalView doc={TERMS} />;
}
