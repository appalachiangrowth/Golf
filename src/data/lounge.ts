import type { Bay, ClubTelemetry } from "@/types/lounge";

/*
 * Everything an admin can edit (copy, prices, hours, FAQ, rooms) now comes
 * from the API — see services/content.ts and data/siteDefaults.ts. This file
 * keeps only fixed values and the fallback rooms used if the API is offline.
 */

export { DEFAULT_CONTENT } from "./siteDefaults";

const EXTRA_TIME = "You will be able to add 30 additional minutes when booking your appointment";

/** Fallback rooms (the live list comes from the database). */
export const DEFAULT_BAYS: Bay[] = [
  {
    id: "bay-1",
    slug: "room-1",
    shortName: "Room #1",
    name: "Simulator Room #1",
    description: "A private bay for focused solo practice and full 18-hole rounds.",
    imageUrl: null,
    hourlyRate: 45,
    peakRate: null,
    capacity: "1 Player",
    minPlayers: 1,
    maxPlayers: 1,
    features: ["1 Player", "18 Hole Game", EXTRA_TIME],
    minDuration: 1,
    maxDuration: 3,
  },
  {
    id: "bay-2",
    slug: "room-2",
    shortName: "Room #2",
    name: "Simulator Room #2",
    description: "Room for small groups — friendly competitions, date nights and family rounds.",
    imageUrl: null,
    hourlyRate: 65,
    peakRate: null,
    capacity: "4-6 Players",
    minPlayers: 4,
    maxPlayers: 6,
    features: ["4-6 Players", "18 Hole Game", EXTRA_TIME],
    minDuration: 1,
    maxDuration: 3,
  },
  {
    id: "bay-3",
    slug: "room-3",
    shortName: "Room #3",
    name: "Simulator Room #3",
    description: "Our largest suite for parties, team events and corporate outings.",
    imageUrl: null,
    hourlyRate: 85,
    peakRate: null,
    capacity: "7-10 Players",
    minPlayers: 7,
    maxPlayers: 10,
    features: ["7-10 Players", "18 Hole Game", EXTRA_TIME],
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
