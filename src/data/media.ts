/**
 * Curated photography (free under the Unsplash License), served from Unsplash's CDN.
 * Each <Photo> falls back to a forest-green gradient if an image fails to load,
 * so the layout never breaks. Replace `id` with the venue's own photos when available.
 */
export interface PhotoDef {
  /** images.unsplash.com path segment, e.g. "photo-123-abc" */
  id: string;
  /** full image URL or /uploads/… path (wins over `id`) — e.g. a photo uploaded in the Admin Panel */
  src?: string | null;
  alt: string;
  /** focal point for object-position */
  position?: string;
}

export function unsplashUrl(id: string, width = 1600): string {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
}

export const PHOTOS = {
  // unsplash.com/photos/d9GBX1a9dQ4: indoor golf room, course on screen, fireplace
  homeHero: { id: "photo-1762952078331-a680492cffe3", alt: "Indoor golf room with a course on the big screen" },
  // unsplash.com/photos/1r2UHeyODRY: golfer mid-swing
  craft: { id: "photo-1550707227-6140ec0a5044", alt: "Golfer mid-swing" },
  // unsplash.com/photos/Bx1rf6cCZAo: hitting mats with balls on a wooden floor
  games: { id: "photo-1762951633228-46014b766e8b", alt: "Hitting mats with golf balls on a wooden floor" },
  // unsplash.com/photos/gHvoRbu8gSA: golfer placing a ball on a tee indoors
  room1: { id: "photo-1763042485152-90f540ca8704", alt: "Golf ball set on a tee indoors" },
  // unsplash.com/photos/jBY4AimEJfU
  room2: { id: "photo-1704863619926-ff5427e043aa", alt: "Golfer in a blue shirt playing a round" },
  // unsplash.com/photos/f-CULsU0Xxg
  room3: { id: "photo-1578510933691-7e3ac75257c1", alt: "Golfer playing at a social golf venue" },
  // unsplash.com/photos/h7aVq-7FfPw: golf swing
  lessonsHero: { id: "photo-1535132011086-b8818f016104", alt: "Golfer in a full swing" },
  // unsplash.com/photos/lPO0nRPSPIA: putter behind a ball on indoor turf
  /** Lesson inquiry background — golf ball on a tee, sunlit fairway (Unsplash, free licence) */
  lessonInquiry: { id: "photo-1576555928619-03d62a29e4a1", alt: "Golf ball on a tee on a sunny fairway", position: "30% 72%" },
  analysis: { id: "photo-1763043445102-0766411b505d", alt: "Putter lined up behind a golf ball on indoor turf" },
  // unsplash.com/photos/WdWmF-FOupU: club room with green chesterfield sofa
  membership: { id: "photo-1756981168649-0e3c3c8a32f3", alt: "Club room with a green leather chesterfield sofa" },
  // unsplash.com — sun rising over a fairway and trees (Swing into Precision panels)
  course: { id: "photo-1709525617237-778500c895a8", alt: "Sun rising over a golf course fairway lined with trees", position: "50% 40%" },
  // unsplash.com — sunlit green with trees (Plan Your Visit card)
  courseGreen: { id: "photo-1709525617656-5498eefc7d03", alt: "Sunlit golf green surrounded by trees", position: "65% 55%" },
  // unsplash.com — lush fairway under a blue sky (fills the golfer silhouette on Games)
  fairway: { id: "photo-1758190153146-a1507e2e000d", alt: "Lush green fairway with trees and blue sky", position: "50% 70%" },
} satisfies Record<string, PhotoDef>;

export const ROOM_PHOTOS: Record<string, PhotoDef> = {
  "bay-1": PHOTOS.room1,
  "bay-2": PHOTOS.room2,
  "bay-3": PHOTOS.room3,
};
