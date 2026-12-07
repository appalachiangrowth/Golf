"use client";

import { useState } from "react";
import { formatDateLong } from "@/lib/format";
import { errorMessage } from "@/services/loungeStorage";
import { adminApi, type LessonStatus } from "@/services/adminApi";
import { Badge, Notice, PanelHeader, Pill, SmallButton, Table, fmtDateTime, useLoad } from "./ui";

export default function LessonsTab({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<"" | LessonStatus>("NEW");
  const { data, loading, error, reload } = useLoad(() => adminApi.lessons(status || undefined), status);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function set(id: string, s: LessonStatus) {
    setBusy(id);
    setErr(null);
    try {
      await adminApi.setLessonStatus(id, s);
      await reload();
      onChange();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const rows = data ?? [];
  return (
    <div>
      <PanelHeader title="Lesson inquiries" text="Requests from the Lessons page. Mark them contacted once the PGA Professional has been in touch." />
      <div className="mt-5 flex flex-wrap gap-1">
        <Pill active={status === "NEW"} onClick={() => setStatus("NEW")}>New</Pill>
        <Pill active={status === "CONTACTED"} onClick={() => setStatus("CONTACTED")}>Contacted</Pill>
        <Pill active={status === "CANCELLED"} onClick={() => setStatus("CANCELLED")}>Cancelled</Pill>
        <Pill active={status === ""} onClick={() => setStatus("")}>All</Pill>
      </div>
      {(error || err) && <div className="mt-5"><Notice tone="error">{error ?? err}</Notice></div>}
      <Table head={["Received", "Guest", "Package", "Preferred", "Status", ""]} empty={rows.length === 0} loading={loading}>
        {rows.map((l) => (
          <tr key={l.id}>
            <td className="px-4 py-3.5 whitespace-nowrap text-body">{fmtDateTime(l.createdAt)}</td>
            <td className="px-4 py-3.5">
              <span className="font-medium text-ink">{`${l.firstName} ${l.lastName}`.trim()}</span>
              <span className="block text-xs text-mute">
                <a href={`mailto:${l.email}`} className="hover:text-ink">{l.email}</a>
                {l.phone && <> · <a href={`https://wa.me/${l.phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="hover:text-ink">{l.phone}</a></>}
              </span>
            </td>
            <td className="px-4 py-3.5 text-ink">
              {l.packageTitle}
              {l.skillLevel && <span className="block text-xs text-mute">{l.skillLevel}</span>}
            </td>
            <td className="px-4 py-3.5 text-body whitespace-nowrap">
              {l.preferredDate ? formatDateLong(l.preferredDate) : "—"}
              {l.preferredTime && <span className="block text-xs text-mute">{l.preferredTime}</span>}
            </td>
            <td className="px-4 py-3.5"><Badge value={l.status} /></td>
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              {l.status === "NEW" && <SmallButton tone="dark" disabled={busy === l.id} onClick={() => set(l.id, "CONTACTED")}>Mark contacted</SmallButton>}
              {l.status === "CONTACTED" && <SmallButton disabled={busy === l.id} onClick={() => set(l.id, "NEW")}>Mark new</SmallButton>}
              {l.status === "CANCELLED" && <SmallButton disabled={busy === l.id} onClick={() => set(l.id, "NEW")}>Reopen</SmallButton>}
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
