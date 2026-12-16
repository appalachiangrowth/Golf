import type { Bay, ClubTelemetry } from "@/types/lounge";

/*
 * Everything an admin can edit (copy, prices, hours, FAQ, rooms) now comes
 * from the API — see services/content.ts and data/siteDefaults.ts. This file
 * keeps only fixed values and the fallback rooms used if the API is offline.
 */

export { DEFAULT_CONTENT } from "./siteDefaults";

const EXTRA_TIME = "You will be able to add 30 additional minutes when booking your appointment";

/**
 * The public site shows exactly these two rooms at one price. services/content.ts
 * applies the same values to rooms coming from the API, so change them here.
 */
export const PUBLIC_ROOM_SLUGS = ["room-1", "room-2"];
export const PUBLIC_ROOM = {
  hourlyRate: 35,
  peakRate: null,
  capacity: "2 Players",
  minPlayers: 1,
  maxPlayers: 2,
} satisfies Partial<Bay>;

/** Fallback rooms, used when the API can't be reached. */
export const DEFAULT_BAYS: Bay[] = [
  {
    ...PUBLIC_ROOM,
    id: "bay-1",
    slug: "room-1",
    shortName: "Room #1",
    name: "Simulator Room #1",
    description: "A private simulator room for two, with full 18-hole rounds.",
    imageUrl: null,
    features: [PUBLIC_ROOM.capacity, "18 Hole Game", EXTRA_TIME],
    minDuration: 1,
    maxDuration: 3,
  },
  {
    ...PUBLIC_ROOM,
    id: "bay-2",
    slug: "room-2",
    shortName: "Room #2",
    name: "Simulator Room #2",
    description: "A private simulator room for two, with full 18-hole rounds.",
    imageUrl: null,
    features: [PUBLIC_ROOM.capacity, "18 Hole Game", EXTRA_TIME],
    minDuration: 1,
    maxDuration: 3,
  },
];

/** Lessons are taught by the venue's PGA Professional. */
export const LESSON_COACH_ID = "pga-pro";

/** Illustrative launch-monitor data for the 3D swing visual. */
export const CLUBS: ClubTelemetry[] = [
  { id: "driver", label: "Driver", clubSpeed: 108, ballSpeed: 158, launchAngle: 11.2, carry: 268, spin: 2450, apex: 34 },
  { id: "7-iron", label: "7-Iron", clubSpeed: 92, ballSpeed: 128, launchAngle: 14.2, carry: 184, spin: 6200, apex: 31 },
  { id: "pw", label: "Pitching Wedge", clubSpeed: 78, ballSpeed: 102, launchAngle: 24.6, carry: 128, spin: 8900, apex: 29 },
];
