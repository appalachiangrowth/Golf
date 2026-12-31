import type { Metadata } from "next";
import LegalView from "@/components/legal/LegalView";
import { PRIVACY } from "@/data/legal";

export const metadata: Metadata = {
  title: PRIVACY.title,
  description: "How Salem Golf Zone collects, uses, shares and protects your personal information.",
};

export default function PrivacyPolicyPage() {
  return <LegalView doc={PRIVACY} />;
}
