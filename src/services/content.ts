/**
 * Live website content. The root layout fetches GET /api/content on every
 * request (server-side), so anything saved in the Admin Panel shows on the
 * next page load. If the API can't be reached, built-in defaults are used.
 */
import { cache } from "react";
import { DEFAULT_BAYS, DEFAULT_CONTENT } from "@/data/lounge";
import type { SiteContentData } from "@/data/siteDefaults";
import type { Bay } from "@/types/lounge";

export type SiteContent = SiteContentData;

export interface SiteData {
  content: SiteContent;
  rooms: Bay[];
  /** false when the defaults are shown because the API was unreachable */
  live: boolean;
}

export const PUBLIC_API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
/** Server-to-server URL (e.g. http://127.0.0.1:4000/api on the VPS); falls back to the public one. */
const SERVER_API_URL = (process.env.INTERNAL_API_URL || PUBLIC_API_URL).replace(/\/$/, "");

/** API origin without /api — uploaded media is served from here. */
const API_ORIGIN = PUBLIC_API_URL.replace(/\/api$/, "");

/** Turns "/uploads/x.jpg" into a full URL on the API host; leaves absolute URLs alone. */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("/uploads/")) return `${API_ORIGIN}${path}`;
  return path;
}

export function isVideo(url: string | null | undefined): boolean {
  return !!url && /\.(mp4|webm)(\?|$)/i.test(url);
}

interface ApiRoom {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  imageUrl: string | null;
  hourlyRate: number;
  peakRate: number | null;
  capacity: string;
  minPlayers: number;
  maxPlayers: number;
  features: string[];
  minDurationHours: number;
  maxDurationHours: number;
}

export function toBay(r: ApiRoom): Bay {
  return {
    id: r.slug.replace(/^room-/, "bay-"),
    slug: r.slug,
    shortName: r.shortName,
    name: r.name,
    description: r.description,
    imageUrl: r.imageUrl,
    hourlyRate: r.hourlyRate,
    peakRate: r.peakRate,
    capacity: r.capacity,
    minPlayers: r.minPlayers,
    maxPlayers: r.maxPlayers,
    features: r.features,
    minDuration: r.minDurationHours,
    maxDuration: r.maxDurationHours,
  };
}

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** API values win; anything missing falls back to the defaults. */
export function mergeContent<T>(defaults: T, live: unknown): T {
  if (!isObj(defaults) || !isObj(live)) return (live ?? defaults) as T;
  const out: Record<string, unknown> = { ...defaults };
  for (const [k, d] of Object.entries(defaults)) {
    const v = live[k];
    if (v === undefined || v === null) continue;
    out[k] = isObj(d) ? mergeContent(d, v) : Array.isArray(d) ? (Array.isArray(v) ? v : d) : typeof v === typeof d ? v : d;
  }
  return out as T;
}

export const DEFAULT_SITE: SiteData = { content: DEFAULT_CONTENT, rooms: DEFAULT_BAYS, live: false };

/** Server-side fetch (deduplicated per request). */
export const fetchSiteData = cache(async (): Promise<SiteData> => {
  try {
    const res = await fetch(`${SERVER_API_URL}/content`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { content: unknown; rooms: ApiRoom[] };
    return {
      content: mergeContent(DEFAULT_CONTENT, data.content),
      rooms: data.rooms.map(toBay),
      live: true,
    };
  } catch (err) {
    console.warn(`[content] Using built-in defaults — could not reach ${SERVER_API_URL}/content (${(err as Error).message})`);
    return DEFAULT_SITE;
  }
});
