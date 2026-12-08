"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/format";
import { PHONE_HINT, errorMessage, normalizePhone } from "@/services/loungeStorage";
import { adminApi, type AdminUser } from "@/services/adminApi";
import type { Role } from "@/services/auth";
import { Badge, FormField, Notice, PanelHeader, Pill, SmallButton, Table, fmtDate, useLoad } from "./ui";

function CreateUserModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (u: AdminUser) => void }) {
  const [role, setRole] = useState<Role>("USER");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setRole("USER");
      setFirstName("");
      setLastName("");
      setUsername("");
      setEmail("");
      setPhone("");
      setPassword("");
      setError(null);
    }
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!firstName.trim()) return setError("First name is required.");
    if (!email.trim() && !username.trim()) return setError("Add an email or a username so they can sign in.");
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter a valid email.");
    const p = phone.trim() ? normalizePhone(phone) : null;
    if (phone.trim() && !p) return setError(PHONE_HINT);
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    setError(null);
    try {
      const u = await adminApi.createUser({
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        username: username.trim() || undefined,
        email: email.trim() || undefined,
        phone: p ?? undefined,
        password,
        role,
      });
      onCreated(u as AdminUser);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create user / admin">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="grid grid-cols-2 gap-2 rounded-full border border-line p-1">
          {(["USER", "ADMIN"] as Role[]).map((r) => (
            <button
              type="button"
              key={r}
              onClick={() => setRole(r)}
              className={cn("rounded-full py-2 text-sm transition", role === r ? "bg-ink text-white" : "text-body hover:text-ink")}
            >
              {r === "USER" ? "Customer (User)" : "Staff (Admin)"}
            </button>
          ))}
        </div>
        {role === "ADMIN" && <Notice tone="warn">Admins can manage bookings, rooms, memberships and every account.</Notice>}
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="First name"><input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="field" placeholder="ex. Ayesha" /></FormField>
          <FormField label="Last name"><input value={lastName} onChange={(e) => setLastName(e.target.value)} className="field" placeholder="ex. Malik" /></FormField>
          <FormField label="Username"><input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" className="field" placeholder="ex. ayesha" /></FormField>
          <FormField label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" placeholder="ex. ayesha@salemgolfzone.com" /></FormField>
          <FormField label="WhatsApp (optional)"><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="field" placeholder="+1 555 123 4567" /></FormField>
          <FormField label="Temporary password"><input type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="field" placeholder="8+ characters" /></FormField>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" variant="dark" size="lg" className="w-full" disabled={busy}>
          {busy ? "Creating…" : role === "ADMIN" ? "Create admin account" : "Create customer account"}
        </Button>
      </form>
    </Modal>
  );
}

export default function UsersTab() {
  const { user: me } = useAuth();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<"" | Role>("");
  const { data, loading, error, reload } = useLoad(() => adminApi.users(query || undefined, role || undefined), `${query}|${role}`);
  const [creating, setCreating] = useState(false);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  async function update(u: AdminUser, input: { role?: Role; password?: string }, done: string) {
    setBusy(u.id);
    setNotice(null);
    try {
      await adminApi.updateUser(u.id, input);
      setNotice({ tone: "ok", text: done });
      setResetFor(null);
      setNewPassword("");
      await reload();
    } catch (err) {
      setNotice({ tone: "error", text: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  const rows = data ?? [];
  const name = (u: AdminUser) => `${u.firstName} ${u.lastName}`.trim();

  return (
    <div>
      <PanelHeader title="Users & Roles" text="Customer accounts, guests who booked without an account, and staff admins.">
        <SmallButton tone="dark" onClick={() => setCreating(true)}>+ Create User / Admin</SmallButton>
      </PanelHeader>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1">
          <Pill active={role === ""} onClick={() => setRole("")}>Everyone</Pill>
          <Pill active={role === "ADMIN"} onClick={() => setRole("ADMIN")}>Admins</Pill>
          <Pill active={role === "USER"} onClick={() => setRole("USER")}>Users</Pill>
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, username, phone" className="field !h-9 !w-72 !py-0 text-sm" />
      </div>

      {(notice || error) && <div className="mt-5">{error ? <Notice tone="error">{error}</Notice> : <Notice tone={notice!.tone}>{notice!.text}</Notice>}</div>}

      <Table head={["Name", "Sign-in", "WhatsApp", "Role", "Bookings", "Joined", ""]} empty={rows.length === 0} loading={loading}>
        {rows.map((u) => (
          <tr key={u.id} className="align-top">
            <td className="px-4 py-3.5">
              <span className="font-medium text-ink">{name(u)}</span>
              {u.id === me?.id && <span className="ml-2 text-xs text-forest">you</span>}
              {u.memberUntil && <span className="block text-xs text-emerald">Member until {fmtDate(u.memberUntil)}</span>}
            </td>
            <td className="px-4 py-3.5 text-body">
              {u.hasAccount ? (
                <>
                  {u.username && <span className="block font-mono text-xs text-ink">@{u.username}</span>}
                  <span className="block text-xs">{u.email ?? "—"}</span>
                </>
              ) : (
                <span className="text-xs text-mute">Guest · no password{u.email ? ` · ${u.email}` : ""}</span>
              )}
            </td>
            <td className="px-4 py-3.5 text-body whitespace-nowrap">{u.phone ?? "—"}</td>
            <td className="px-4 py-3.5"><Badge value={u.role} /></td>
            <td className="px-4 py-3.5 tabular-nums text-body">{u.bookingCount}</td>
            <td className="px-4 py-3.5 text-body whitespace-nowrap">{fmtDate(u.createdAt)}</td>
            <td className="px-4 py-3.5 text-right">
              {resetFor === u.id ? (
                <form
                  className="inline-flex items-center gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newPassword.length < 8) return setNotice({ tone: "error", text: "Password must be at least 8 characters." });
                    void update(u, { password: newPassword }, `Password ${u.hasAccount ? "reset" : "set"} for ${name(u)}.`);
                  }}
                >
                  <input
                    autoFocus
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password"
                    className="field !h-8 !w-36 !py-0 text-sm"
                  />
                  <SmallButton type="submit" tone="dark" disabled={busy === u.id}>Save</SmallButton>
                  <SmallButton onClick={() => setResetFor(null)}>×</SmallButton>
                </form>
              ) : (
                <span className="inline-flex flex-wrap justify-end gap-1">
                  {u.role === "USER" ? (
                    <SmallButton disabled={busy === u.id || (!u.hasAccount && !u.email && !u.username)} onClick={() => update(u, { role: "ADMIN" }, `${name(u)} is now an admin.`)}>
                      Make admin
                    </SmallButton>
                  ) : (
                    <SmallButton disabled={busy === u.id || u.id === me?.id} onClick={() => update(u, { role: "USER" }, `${name(u)} is now a regular user.`)}>
                      Remove admin
                    </SmallButton>
                  )}
                  <SmallButton
                    onClick={() => {
                      setResetFor(u.id);
                      setNewPassword("");
                    }}
                  >
                    {u.hasAccount ? "Reset password" : "Set password"}
                  </SmallButton>
                </span>
              )}
            </td>
          </tr>
        ))}
      </Table>

      <CreateUserModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(u) => {
          setCreating(false);
          setNotice({ tone: "ok", text: `${u.role === "ADMIN" ? "Admin" : "Customer"} account created for ${name(u)}.` });
          void reload();
        }}
      />
    </div>
  );
}
