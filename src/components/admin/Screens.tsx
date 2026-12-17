"use client";

/** Admin pages that reuse the existing panels with shared context (today's date, overview refresh). */
import { Suspense } from "react";
import { useAdmin } from "./AdminShell";
import BookingsTab from "./BookingsTab";
import LessonsTab from "./LessonsTab";
import MembershipsTab from "./MembershipsTab";
import UsersTab from "./UsersTab";
import WalkInTab from "./WalkInTab";

export function BookingsScreen() {
  const { today, refreshOverview } = useAdmin();
  return (
    // BookingsTab reads ?when=… from the address
    <Suspense>
      <BookingsTab today={today} onChange={refreshOverview} />
    </Suspense>
  );
}

export function WalkInScreen() {
  const { today, currentHour, refreshOverview, toast } = useAdmin();
  return (
    <WalkInTab
      today={today}
      currentHour={currentHour}
      onCreated={() => {
        refreshOverview();
        toast("Booking created.");
      }}
    />
  );
}

export function MembershipsScreen() {
  const { refreshOverview } = useAdmin();
  return <MembershipsTab onChange={refreshOverview} />;
}

export function LessonsScreen() {
  const { refreshOverview } = useAdmin();
  return <LessonsTab onChange={refreshOverview} />;
}

export function UsersScreen() {
  return <UsersTab />;
}
