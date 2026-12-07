"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Check } from "@/components/ui/Icons";
import { useSite } from "@/context/SiteContext";
import { useLounge } from "@/context/LoungeContext";
import { PHONE_HINT, activateMembership, errorMessage, normalizePhone, saveSession } from "@/services/loungeStorage";
import { currency } from "@/lib/format";
import type { PlanId } from "@/types/lounge";
import MembershipCard from "./MembershipCard";

interface Props {
  planId: PlanId | null;
  onClose: () => void;
}

export default function ActivateMembershipModal({ planId, onClose }: Props) {
  const { session, openBooking } = useLounge();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [alreadyActive, setAlreadyActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef({ name: "", phone: "", email: "" });
  useEffect(() => {
    sessionRef.current = { name: session?.name ?? "", phone: session?.phone ?? "", email: session?.email ?? "" };
  }, [session?.name, session?.phone, session?.email]);

  useEffect(() => {
    if (planId) {
      setDone(false);
      setAlreadyActive(false);
      setError(null);
      setSubmitting(false);
      setName(sessionRef.current.name);
      setPhone(sessionRef.current.phone);
      setEmail(sessionRef.current.email);
    }
  }, [planId]);

  const { plan: sitePlan, content } = useSite();
  const BRAND = content.brand;
  const plan = planId === sitePlan.id ? sitePlan : undefined;
  if (!plan) return <Modal open={false} onClose={onClose}>{null}</Modal>;

  async function activate() {
    if (!plan || submitting) return;
    const memberName = name.trim();
    const normalized = normalizePhone(phone);
    if (memberName.length < 2) return setError("Please add the member name.");
    if (!normalized) return setError(`Please add your WhatsApp number. ${PHONE_HINT}.`);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please add a valid email.");
    setError(null);
    setSubmitting(true);
    try {
      // One Year Membership from date of purchase
      const res = await activateMembership({ phone: normalized, email: email.trim(), memberName });
      saveSession({ name: memberName, email: email.trim(), phone: normalized });
      setAlreadyActive(res.alreadyActive);
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const rows: [string, number][] = [
    ["Off-Peak", plan.hourlyDiscount.offPeak],
    ["Standard", plan.hourlyDiscount.standard],
    ["Peak", plan.hourlyDiscount.peak],
  ];

  return (
    <Modal open={!!planId} onClose={onClose} title={done ? `Welcome to the ${BRAND.name} club` : "Become A Member"}>
      {done ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <MembershipCard plan={plan} active memberName={name.trim()} />
          <p className="display mt-8 text-2xl text-ink">{alreadyActive ? "Your membership is already active." : "Your membership is active."}</p>
          <p className="mt-2 text-sm text-body">Member discounts now apply automatically when you book — on the website or on WhatsApp.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={onClose}>
              Done
            </Button>
            <Button
              onClick={() => {
                onClose();
                openBooking();
              }}
            >
              {BRAND.ctaLabel}
            </Button>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-baseline justify-between border-b border-line pb-5">
            <div>
              <p className="display text-3xl text-ink">{currency(plan.joiningFee)} Joining Fee</p>
              <p className="mt-1 text-sm text-body">{plan.term}</p>
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-ink uppercase">Hourly Membership Discount</p>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {rows.map(([band, amount]) => (
                <li key={band} className="flex justify-between py-3 text-sm">
                  <span className="text-body">{band}</span>
                  <span className="font-medium text-ink">{currency(amount)} off / hr</span>
                </li>
              ))}
            </ul>
            <ul className="mt-4 space-y-2">
              {plan.perks.map((p) => (
                <li key={p} className="flex items-center gap-2.5 text-sm text-body">
                  <Check className="h-4 w-4 text-emerald" /> {p}
                </li>
              ))}
            </ul>
          </div>
          <label className="block">
            <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">Member name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Mike Scott" autoComplete="name" className="field" />
          </label>
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">WhatsApp number</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="ex. +1 555 123 4567"
                className="field"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">Email</span>
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ex. Email" className="field" />
            </label>
          </div>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <div className="flex items-center justify-between rounded-xl bg-mist px-4 py-3 text-sm">
            <span className="text-body">Joining fee (demo, no payment taken)</span>
            <span className="font-semibold text-ink">{currency(plan.joiningFee)}</span>
          </div>
          <Button variant="dark" size="lg" className="w-full" disabled={submitting} onClick={activate}>
            {submitting ? "Activating…" : "Become A Member"}
          </Button>
        </div>
      )}
    </Modal>
  );
}
