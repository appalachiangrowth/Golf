"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { ArrowRight, Crown, User } from "@/components/ui/Icons";
import BrandLogo from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { useSite } from "@/context/SiteContext";
import { cn } from "@/lib/format";
import { PHONE_HINT, errorMessage, normalizePhone } from "@/services/loungeStorage";

type Mode = "signin" | "register";

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[12px] font-medium tracking-[0.04em] text-mute">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-mute">{hint}</span>}
    </label>
  );
}

/** Shown only to ADMIN accounts after signing in. */
function AdminChoice({ name, onUser, adminPath = "/admin" }: { name: string; onUser: () => void; adminPath?: string }) {
  const router = useRouter();
  return (
    <motion.div key="choice" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <p className="text-[11px] font-semibold tracking-[0.24em] text-forest uppercase">Staff account</p>
      <h1 className="display mt-3 text-4xl text-ink">Welcome back, {name}.</h1>
      <p className="mt-3 text-[15px] text-body">Where would you like to go?</p>

      <div className="mt-8 space-y-3">
        <button
          onClick={() => router.push(adminPath)}
          className="group flex w-full items-center gap-4 rounded-2xl bg-forest px-5 py-5 text-left text-paper outline-none transition-colors hover:bg-forest-soft focus-visible:ring-2 focus-visible:ring-forest/40"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/30 text-white">
            <Crown className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-[15px] font-semibold">Sign in to Admin Panel</span>
            <span className="mt-0.5 block text-[13px] text-white/65">Bookings, walk-ins, rooms, memberships, lessons &amp; users</span>
          </span>
          <ArrowRight className="h-4 w-4 text-white transition-transform group-hover:translate-x-0.5" />
        </button>
        <button
          onClick={onUser}
          className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-paper px-5 py-5 text-left outline-none transition-colors hover:border-ink focus-visible:ring-2 focus-visible:ring-forest/40"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line text-forest">
            <User className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-[15px] font-semibold text-ink">Continue as User</span>
            <span className="mt-0.5 block text-[13px] text-mute">Browse and book like a guest — the Admin Panel stays one tap away in the menu bar</span>
          </span>
          <ArrowRight className="h-4 w-4 text-mute transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.div>
  );
}

export default function LoginView() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const { ready, user, isAdmin, login, register, logout } = useAuth();
  const BRAND = useSite().content.brand;

  const [mode, setMode] = useState<Mode>("signin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [justSignedIn, setJustSignedIn] = useState(false);

  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const wantsAdmin = safeNext.startsWith("/admin");

  // A customer who signs in is sent straight on.
  useEffect(() => {
    if (justSignedIn && user && !isAdmin) router.replace(wantsAdmin ? "/" : safeNext);
  }, [justSignedIn, user, isAdmin, router, safeNext, wantsAdmin]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (mode === "signin") {
      if (!identifier.trim() || !password) return setError("Enter your email or username and password.");
    } else {
      if (!firstName.trim()) return setError("Please add your first name.");
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter a valid email.");
      if (password.length < 8) return setError("Password must be at least 8 characters.");
      if (phone.trim() && !normalizePhone(phone)) return setError(PHONE_HINT);
    }
    setBusy(true);
    try {
      if (mode === "signin") await login(identifier.trim(), password);
      else
        await register({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          username: username.trim() || undefined,
          phone: phone.trim() ? normalizePhone(phone) ?? undefined : undefined,
          password,
        });
      setPassword("");
      setJustSignedIn(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const signedIn = ready && !!user;
  const showChoice = signedIn && isAdmin;
  const showUserNotice = signedIn && !isAdmin && !justSignedIn;

  return (
    <section className="relative flex min-h-[calc(100dvh-4rem)] items-center py-16 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl gap-14 px-6 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-20">
        {/* mobile / tablet: logo above the sign-in card */}
        <div className="flex justify-center lg:hidden">
          <BrandLogo alt={BRAND.name} priority className="h-20" />
        </div>
        <div className="hidden lg:col-span-6 lg:block">
          <BrandLogo alt={BRAND.name} priority className="mb-10 h-28" />
          <p className="text-[11px] font-semibold tracking-[0.28em] text-emerald uppercase">Members&apos; entrance</p>
          <h2 className="display mt-6 text-6xl text-ink">
            {BRAND.name},
            <br />
            <span className="text-forest">at your pace.</span>
          </h2>
          <p className="mt-6 max-w-md text-[17px] leading-relaxed text-body">
            Sign in to see every booking — made on the website or on WhatsApp — and enjoy member pricing applied automatically.
          </p>
          <p className="mt-10 text-sm text-mute">{BRAND.tagline}</p>
        </div>

        <div className="lg:col-span-6">
          <div className="mx-auto w-full max-w-md rounded-2xl border border-line bg-paper p-8 shadow-lift sm:p-10">
            <AnimatePresence mode="wait">
              {!ready ? (
                <div key="loading" className="h-72" />
              ) : showChoice ? (
                <AdminChoice name={user!.firstName} onUser={() => router.push("/")} adminPath={wantsAdmin ? safeNext : "/admin"} />
              ) : showUserNotice ? (
                <motion.div key="signed" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p className="text-[11px] font-semibold tracking-[0.24em] text-forest uppercase">{wantsAdmin ? "Staff only" : "Signed in"}</p>
                  <h1 className="display mt-3 text-3xl text-ink">
                    {wantsAdmin ? `The Admin Panel is for ${BRAND.name} staff.` : `You're signed in, ${user!.firstName}.`}
                  </h1>
                  <p className="mt-3 text-sm text-body">
                    Signed in as <span className="font-medium text-ink">{user!.username ?? user!.email}</span>.
                    {wantsAdmin && " Sign in with an admin account to continue."}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Button variant="dark" onClick={() => router.push("/")}>
                      Continue to {BRAND.name}
                    </Button>
                    <Button variant="outline" onClick={logout}>
                      Sign Out
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <motion.form key={mode} onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} noValidate>
                  <p className="text-[11px] font-semibold tracking-[0.24em] text-forest uppercase">{mode === "signin" ? "Welcome back" : "New here"}</p>
                  <h1 className="display mt-3 text-4xl text-ink">{mode === "signin" ? "Sign In" : "Create an account"}</h1>
                  {wantsAdmin && mode === "signin" && <p className="mt-3 text-sm text-body">Please sign in to open the Admin Panel.</p>}

                  <div className="mt-8 space-y-5">
                    {mode === "register" && (
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="First Name">
                          <input value={firstName} onChange={(e) => setFirstName(e.target.value)} autoComplete="given-name" placeholder="ex. Mike" className="field" />
                        </Field>
                        <Field label="Last Name">
                          <input value={lastName} onChange={(e) => setLastName(e.target.value)} autoComplete="family-name" placeholder="ex. Scott" className="field" />
                        </Field>
                      </div>
                    )}
                    {mode === "signin" ? (
                      <Field label="Email or Username">
                        <input
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          autoComplete="username"
                          autoCapitalize="none"
                          spellCheck={false}
                          placeholder="ex. mike@email.com"
                          className="field"
                          autoFocus
                        />
                      </Field>
                    ) : (
                      <>
                        <Field label="Email">
                          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="ex. mike@email.com" className="field" />
                        </Field>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="Username (optional)">
                            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" placeholder="ex. mikes" className="field" />
                          </Field>
                          <Field label="WhatsApp (optional)">
                            <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="+1 555 123 4567" className="field" />
                          </Field>
                        </div>
                      </>
                    )}
                    <Field label="Password" hint={mode === "register" ? "At least 8 characters" : undefined}>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        placeholder="••••••••"
                        className="field"
                      />
                    </Field>
                  </div>

                  {error && <p className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>}

                  <Button type="submit" variant="dark" size="lg" className="mt-7 w-full" disabled={busy}>
                    {busy ? "One moment…" : mode === "signin" ? "Sign In" : "Create account"}
                    {!busy && <ArrowRight className="h-4 w-4" />}
                  </Button>

                  <p className="mt-6 text-center text-sm text-mute">
                    {mode === "signin" ? `New to ${BRAND.name}? ` : "Already have an account? "}
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setMode(mode === "signin" ? "register" : "signin");
                      }}
                      className={cn("font-medium text-ink underline underline-offset-4 hover:text-forest")}
                    >
                      {mode === "signin" ? "Create an account" : "Sign in"}
                    </button>
                  </p>
                  <p className="mt-3 text-center text-xs text-mute">
                    Just booking? No account needed — <Link href="/games/" className="underline underline-offset-4 hover:text-ink">book a room</Link>.
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
