import type { Metadata } from "next";
import { Suspense } from "react";
import LoginView from "@/components/auth/LoginView";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <LoginView />
    </Suspense>
  );
}
