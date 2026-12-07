import type { Bay, ClubTelemetry, Plan } from "@/types/lounge";

/* ------------------------------------------------------------------ */
/* Brand & site copy (Lucky Shot)                                      */
/* ------------------------------------------------------------------ */

export const BRAND = {
  name: "Lucky Shot",
  logoTop: "LUCKY",
  logoBottom: "SHOT",
  ctaLabel: "Book Activity",
  tagline: "Play, Improve, Conquer!",
} as const;

export const HOME_COPY = {
  heroTitle: "Elevate Your Game,",
  heroAccent: "Shape Your Swing",
  heroSubtext:
    "Experience the thrill of virtual golf, then elevate your real game with us at Lucky Shot. Play, Improve, Conquer!",
  aboutEyebrow: "ELEVATE YOUR GAME, ONE SHOT AT A TIME.",
  aboutTitle: "Swing into Precision,",
  aboutAccent: "Play with Passion",
  aboutBody:
    "Welcome to Lucky Shot, where golf meets cutting edge technology. Experience the thrill of virtual reality golf, perfect your swing with Game Analysis, and enjoy endless fun for all skill levels. Join us for an unforgettable golfing adventure!",
  stats: [
    { value: 600, suffix: "+", label: "Happy clients" },
    { value: 250, suffix: "+", label: "Five Star Reviews" },
  ],
} as const;

export const HOME_CARDS = [
  {
    title: "Game On",
    text: "Welcome to the Lucky Shot team. Booking a tee time at one of our State of the Art golf simulators is fast & easy, just click below to get started!",
    href: "/games/",
  },
  {
    title: "Master Your Swing",
    text: "Improve your game INDOORS! Our simulator technology and PGA Instructor will identify improvement opportunities in your swing.",
    href: "/lessons/",
  },
  {
    title: "Become A Member",
    text: "Become a part of the Lucky Shot club! Sign up today and we will send you more information regarding these memberships.",
    href: "/memberships/",
  },
] as const;

export const GAMES_COPY = {
  heroTitle: "Book Your Slot,",
  heroAccent: "Improve Your Game",
  introTitle: "Let's Get Started",
  intro:
    "Our dedicated kiosks provide visitors with the ultimate golfing entertainment experience with virtual reality gaming, competitions, and more!",
  extraTime: "You will be able to add 30 additional minutes when booking your appointment",
  clubRental: "You may bring your own clubs or rent ours for $10",
  cancellation: "**We reserve the right to charge for 1 hour if the reservation is not canceled 3 hours prior to starting time",
} as const;

export const NEWSLETTER_COPY = {
  title: "Subscribe to Lucky Shot's Newsletter for Exclusive Offers and Golf Tips.",
  text: "Elevate your game with our updates delivered straight to your inbox!",
} as const;

/* ------------------------------------------------------------------ */
/* Simulator rooms                                                     */
/* ------------------------------------------------------------------ */

export const BAYS: Bay[] = [
  {
    id: "bay-1",
    shortName: "Room #1",
    name: "Simulator Room #1",
    bookingLabel: "Simulator Room #1",
    tagline: GAMES_COPY.intro,
    hourlyRate: 45,
    capacity: "1 Player",
    features: ["1 Player", "18 Hole Game", GAMES_COPY.extraTime],
    accent: "#4ADE80",
    course: "18 Hole Game",
  },
  {
    id: "bay-2",
    shortName: "Room #2",
    name: "Simulator Room #2",
    bookingLabel: "Simulator Room #2",
    tagline: GAMES_COPY.intro,
    hourlyRate: 65,
    capacity: "4-6 Players",
    features: ["4-6 Players", "18 Hole Game", GAMES_COPY.extraTime],
    accent: "#76FF03",
    course: "18 Hole Game",
  },
  {
    id: "bay-3",
    shortName: "Room #3",
    name: "Simulator Room #3",
    bookingLabel: "Simulator Room #3",
    tagline: GAMES_COPY.intro,
    hourlyRate: 85,
    capacity: "7-10 Players",
    features: ["7-10 Players", "18 Hole Game", GAMES_COPY.extraTime],
    accent: "#22C55E",
    course: "18 Hole Game",
  },
];

/** Bookable start hours (booking-engine setting, not published on the reference site). */
export const OPEN_HOUR = 10;
export const LAST_START_HOUR = 22;
export const CLOSE_HOUR = 23;
export const DURATIONS = [1, 2, 3] as const;

/**
 * Pricing bands for the member hourly discount. The reference site lists
 * Off Peak / Standard / Peak discounts but not the hours of each band —
 * adjust these two values once the lounge confirms them.
 */
export const STANDARD_START_HOUR = 12;
export const PEAK_START_HOUR = 17;

/** Club rental add-on, per booking. */
export const CLUB_RENTAL_FEE = 10;

/* ------------------------------------------------------------------ */
/* Membership                                                          */
/* ------------------------------------------------------------------ */

export const PLANS: Plan[] = [
  {
    id: "member",
    name: "Lucky Shot Membership",
    blurb: "One Year Membership from date of purchase",
    joiningFee: 500,
    term: "One Year Membership from date of purchase",
    hourlyDiscount: { offPeak: 20, standard: 20, peak: 15 },
    guestsPerMember: 2,
    featured: true,
    perks: ["Up to 2 Guests Per Member", "$15 Off Per Hour at Peak Times"],
  },
];

export const MEMBERSHIP_BENEFITS = [
  {
    title: "Up to 2 Guests Per Member",
    text: "Enjoy the company of up to two guests per member, making your experience twice as enjoyable. Share the moments and create memories with your favorite people, all thanks to your membership benefits.",
  },
  {
    title: "$15 Off Per Hour at Peak Times",
    text: "Unlock the Savings: Get $15 Off Per Hour during Peak Times! Don't miss this exclusive offer to elevate your experience while keeping your wallet happy. Book now and tee off at the best times for less!",
  },
] as const;

/* ------------------------------------------------------------------ */
/* Lessons                                                             */
/* ------------------------------------------------------------------ */

export const LESSONS_COPY = {
  heroAccent: "with Our Lessons",
  analysisTitle: "Lucky Shot Game Analysis",
  analysisP1:
    "Are you having trouble making consistent contact? Missing too many fairways and greens? A Game Analysis at Lucky Shot can help you understand why. A PGA Professional will break down your game from tee to green to help diagnose areas that need improvement.",
  analysisP2:
    "Using state-of-the-art technology including video, a Game Analysis will help you understand more about your game using live data. Ultimately, that data will show you how it affects your results on the course.",
} as const;

/** Price groups exactly as published on the Lessons page. */
export const LESSON_GROUPS: { title: string; lines: string[] }[] = [
  { title: "Lessons", lines: ["$100 = 1Hr *Ask about discounted junior rates"] },
  {
    title: "Private Packages",
    lines: ["10 Hours – $800 – $80 per Hour", "20 Hours – $1400 – $70 per Hour", "40 Hours – $2400 – $60 per Hour"],
  },
  { title: "Group Lessons (2-4 Golfers)", lines: ["$80 per Hour per Golfer (2 hour minimum)"] },
  {
    title: "Club-Fittings",
    lines: [
      "$100 – Driver Fitting (1.5hrs)",
      "$100 – Iron Fitting (1.5Hrs)",
      "Putter Fittings and Wedge fitting Available per request",
    ],
  },
];

/** Bookable options for the lesson request form (stored in LessonInquiry.focus). */
export const LESSON_PACKAGES = [
  { id: "lesson-1hr", name: "Lessons – 1Hr", price: "$100" },
  { id: "private-10", name: "Private Package – 10 Hours", price: "$800" },
  { id: "private-20", name: "Private Package – 20 Hours", price: "$1400" },
  { id: "private-40", name: "Private Package – 40 Hours", price: "$2400" },
  { id: "group", name: "Group Lessons (2-4 Golfers)", price: "$80 per Hour per Golfer" },
  { id: "driver-fitting", name: "Driver Fitting (1.5hrs)", price: "$100" },
  { id: "iron-fitting", name: "Iron Fitting (1.5Hrs)", price: "$100" },
  { id: "putter-wedge-fitting", name: "Putter / Wedge Fitting", price: "Available per request" },
] as const;

/** Lessons are taught by Lucky Shot's PGA Professional. */
export const LESSON_COACH_ID = "pga-pro";
export const LESSON_COACH_NAME = "PGA Professional";

export const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced", "Junior"];
export const LESSON_TIMES = ["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM", "8:00 PM"];

/** Illustrative launch-monitor data for the 3D swing visual. */
export const CLUBS: ClubTelemetry[] = [
  { id: "driver", label: "Driver", clubSpeed: 108, ballSpeed: 158, launchAngle: 11.2, carry: 268, spin: 2450, apex: 34 },
  { id: "7-iron", label: "7-Iron", clubSpeed: 92, ballSpeed: 128, launchAngle: 14.2, carry: 184, spin: 6200, apex: 31 },
  { id: "pw", label: "Pitching Wedge", clubSpeed: 78, ballSpeed: 102, launchAngle: 24.6, carry: 128, spin: 8900, apex: 29 },
];
