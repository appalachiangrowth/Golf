"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { currency } from "@/lib/format";
import { PHONE_HINT, errorMessage, normalizePhone } from "@/services/loungeStorage";
import { adminApi } from "@/services/adminApi";
import { Badge, FormField, Notice, PanelHeader, Pill, SmallButton, Table, fmtDate, useLoad } from "./ui";

export default function MembershipsTab({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<"" | "ACTIVE" | "EXPIRED" | "CANCELLED">("ACTIVE");
  const { data, loading, error, reload } = useLoad(() => adminApi.memberships(status || undefined), status);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function activate(e: React.FormEvent) {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (name.trim().length < 2) return setNotice({ tone: "error", text: "Add the member's name." });
    if (!p) return setNotice({ tone: "error", text: PHONE_HINT });
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setNotice({ tone: "error", text: "Add a valid email." });
    setBusy("new");
    try {
      const res = await adminApi.activateMembership({ name: name.trim(), phone: p, email: email.trim() });
      setNotice({ tone: "ok", text: res.alreadyActive ? `${res.membership.memberName} already has an active membership.` : `Membership activated for ${res.membership.memberName} until ${fmtDate(res.membership.expiresAt)}.` });
      setName("");
      setPhone("");
      setEmail("");
      setOpen(false);
      await reload();
      onChange();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  async function cancel(id: string) {
    setBusy(id);
    try {
      await adminApi.cancelMembership(id);
      setNotice({ tone: "ok", text: "Membership cancelled." });
      await reload();
      onChange();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setBusy(null);
      setConfirm(null);
    }
  }

  const rows = data ?? [];
  return (
    <div>
      <PanelHeader title="Memberships" text={`Annual Club Membership · ${currency(500)} · one year from purchase`}>
        <SmallButton tone="dark" onClick={() => setOpen((o) => !o)}>{open ? "Close" : "+ Activate membership"}</SmallButton>
      </PanelHeader>

      {open && (
        <form onSubmit={activate} className="mt-6 grid gap-5 rounded-xl border border-line bg-ivory p-5 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <FormField label="Member name"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Mike Scott" className="field" /></FormField>
          <FormField label="WhatsApp number"><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 123 4567" className="field" /></FormField>
          <FormField label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ex. Email" className="field" /></FormField>
          <Button type="submit" variant="dark" disabled={busy === "new"}>{busy === "new" ? "Activating…" : "Activate"}</Button>
        </form>
      )}

      <div className="mt-5 flex flex-wrap gap-1">
        <Pill active={status === "ACTIVE"} onClick={() => setStatus("ACTIVE")}>Active</Pill>
        <Pill active={status === "EXPIRED"} onClick={() => setStatus("EXPIRED")}>Expired</Pill>
        <Pill active={status === "CANCELLED"} onClick={() => setStatus("CANCELLED")}>Cancelled</Pill>
        <Pill active={status === ""} onClick={() => setStatus("")}>All</Pill>
      </div>
      {(notice || error) && <div className="mt-5">{error ? <Notice tone="error">{error}</Notice> : <Notice tone={notice!.tone}>{notice!.text}</Notice>}</div>}

      <Table head={["Member", "Contact", "Started", "Expires", "Status", ""]} empty={rows.length === 0} loading={loading}>
        {rows.map((m) => (
          <tr key={m.id}>
            <td className="px-4 py-3.5 font-medium text-ink">{m.memberName}</td>
            <td className="px-4 py-3.5 text-body">
              {m.phone ?? "—"}
              {m.email && <span className="block text-xs text-mute">{m.email}</span>}
            </td>
            <td className="px-4 py-3.5 text-body">{fmtDate(m.startsAt)}</td>
            <td className="px-4 py-3.5 text-body">{fmtDate(m.expiresAt)}</td>
            <td className="px-4 py-3.5"><Badge value={m.status} /></td>
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              {m.status === "ACTIVE" &&
                (confirm === m.id ? (
                  <span className="inline-flex gap-1">
                    <SmallButton onClick={() => setConfirm(null)}>Keep</SmallButton>
                    <SmallButton tone="danger" disabled={busy === m.id} onClick={() => cancel(m.id)}>Confirm cancel</SmallButton>
                  </span>
                ) : (
                  <SmallButton onClick={() => setConfirm(m.id)}>Cancel</SmallButton>
                ))}
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
