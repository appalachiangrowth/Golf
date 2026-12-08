/**
 * Default website content & business settings. These seed the SiteContent
 * table and fill any field an admin hasn't set, so the site always renders.
 * Edit them in the Admin Panel → Website Content (not here).
 */

import { DEFAULT_ADDRESS, DEFAULT_EMAIL, DEFAULT_MAP_URL, DEFAULT_PHONE } from './contact.util';

export const DEFAULT_CONTENT = {
  brand: {
    name: 'Salem Golf Zone',
    logoTop: 'SALEM',
    logoBottom: 'GOLF ZONE',
    tagline: 'Play, Improve, Conquer!',
    ctaLabel: 'Book Activity',
    seoTitle: 'Salem Golf Zone — Elevate Your Game, Shape Your Swing',
    seoDescription:
      'Experience the thrill of virtual golf, then elevate your real game with us at Salem Golf Zone. Play, Improve, Conquer!',
  },

  hero: {
    eyebrow: 'Indoor Golf Experience',
    title: 'Elevate Your Game,',
    accent: 'Shape Your Swing',
    subtext: 'Experience the thrill of virtual golf, then elevate your real game with us at Salem Golf Zone. Play, Improve, Conquer!',
    primaryCta: 'Book Activity',
    secondaryCta: 'View Simulator Rooms',
    secondaryHref: '/games/',
    /** MP4/WebM video or a single image; when set it replaces the slideshow */
    mediaUrl: '',
    /** Background slideshow (crossfading photos) shown when no hero video/image is set. */
    slides: [
      'https://images.unsplash.com/photo-1762952078331-a680492cffe3?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1763042485152-90f540ca8704?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1762955178856-dfd83bdbed45?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1762951633228-46014b766e8b?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1535132011086-b8818f016104?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1762951498879-8cadfba269ab?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1704863619926-ff5427e043aa?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1550707227-6140ec0a5044?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1763043445102-0766411b505d?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1763002487829-a177254d758e?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1578510933691-7e3ac75257c1?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1562204320-31975a5e09ce?auto=format&fit=crop&w=2400&q=80',
      'https://images.unsplash.com/photo-1756981168649-0e3c3c8a32f3?auto=format&fit=crop&w=2400&q=80',
    ],
    /** How long each slideshow photo stays on screen, in milliseconds */
    slideMs: 1500,
    /** {rooms} is replaced with the number of active rooms */
    pills: ['Simulator Rooms', '{rooms} Private Bays', '4K Launch Monitors'],
  },

  about: {
    eyebrow: 'Elevate your game, one shot at a time.',
    title: 'Swing into Precision,',
    accent: 'Play with Passion',
    paragraphs: [
      'Welcome to Salem Golf Zone, where golf meets cutting edge technology. Experience the thrill of virtual reality golf, perfect your swing with Game Analysis, and enjoy endless fun for all skill levels. Join us for an unforgettable golfing adventure!',
    ],
    stats: [
      { value: 600, suffix: '+', label: 'Happy clients' },
      { value: 250, suffix: '+', label: 'Five Star Reviews' },
    ],
    imageUrl: '',
  },

  highlights: {
    eyebrow: 'Why Choose Salem Golf Zone',
    title: 'A Better Way to',
    accent: 'Play, Practice, and Improve',
    intro:
      'From flexible simulator booking to expert lessons and exclusive memberships, Salem Golf Zone gives you everything you need to enjoy the game year-round.',
    cards: [
      {
        title: 'Game On',
        text: 'Welcome to the Salem Golf Zone team. Booking a tee time at one of our State of the Art golf simulators is fast & easy, just click below to get started!',
        cta: 'Book a Room',
        href: '/games/',
      },
      {
        title: 'Master Your Swing',
        text: 'Improve your game INDOORS! Our simulator technology and PGA Instructor will identify improvement opportunities in your swing.',
        cta: 'Explore Lessons',
        href: '/lessons/',
      },
      {
        title: 'Become A Member',
        text: 'Become a part of the Salem Golf Zone club! Sign up today and we will send you more information regarding these memberships.',
        cta: 'View Membership',
        href: '/memberships/',
      },
    ],
  },

  games: {
    heroTitle: 'Book Your Slot,',
    heroAccent: 'Improve Your Game',
    introTitle: "Let's Get Started",
    intro:
      'Our dedicated kiosks provide visitors with the ultimate golfing entertainment experience with virtual reality gaming, competitions, and more!',
    extraTime: 'You will be able to add 30 additional minutes when booking your appointment',
  },

  membership: {
    planName: 'Salem Golf Zone Membership',
    price: 500,
    term: 'One Year Membership from date of purchase',
    guestsPerMember: 2,
    discounts: { offPeak: 20, standard: 20, peak: 15 },
    perks: ['Up to 2 Guests Per Member', '$15 Off Per Hour at Peak Times'],
    benefits: [
      {
        title: 'Up to 2 Guests Per Member',
        text: 'Enjoy the company of up to two guests per member, making your experience twice as enjoyable. Share the moments and create memories with your favorite people, all thanks to your membership benefits.',
      },
      {
        title: '$15 Off Per Hour at Peak Times',
        text: "Unlock the Savings: Get $15 Off Per Hour during Peak Times! Don't miss this exclusive offer to elevate your experience while keeping your wallet happy. Book now and tee off at the best times for less!",
      },
    ],
  },

  lessons: {
    heroAccent: 'with Our Lessons',
    analysisTitle: 'Salem Golf Zone Game Analysis',
    analysisP1:
      'Are you having trouble making consistent contact? Missing too many fairways and greens? A Game Analysis at Salem Golf Zone can help you understand why. A PGA Professional will break down your game from tee to green to help diagnose areas that need improvement.',
    analysisP2:
      'Using state-of-the-art technology including video, a Game Analysis will help you understand more about your game using live data. Ultimately, that data will show you how it affects your results on the course.',
    coachName: 'PGA Professional',
    groups: [
      { title: 'Lessons', lines: ['$100 = 1Hr *Ask about discounted junior rates'] },
      { title: 'Private Packages', lines: ['10 Hours – $800 – $80 per Hour', '20 Hours – $1400 – $70 per Hour', '40 Hours – $2400 – $60 per Hour'] },
      { title: 'Group Lessons (2-4 Golfers)', lines: ['$80 per Hour per Golfer (2 hour minimum)'] },
      {
        title: 'Club-Fittings',
        lines: ['$100 – Driver Fitting (1.5hrs)', '$100 – Iron Fitting (1.5Hrs)', 'Putter Fittings and Wedge fitting Available per request'],
      },
    ],
    packages: [
      { id: 'lesson-1hr', name: 'Lessons – 1Hr', price: '$100' },
      { id: 'private-10', name: 'Private Package – 10 Hours', price: '$800' },
      { id: 'private-20', name: 'Private Package – 20 Hours', price: '$1400' },
      { id: 'private-40', name: 'Private Package – 40 Hours', price: '$2400' },
      { id: 'group', name: 'Group Lessons (2-4 Golfers)', price: '$80 per Hour per Golfer' },
      { id: 'driver-fitting', name: 'Driver Fitting (1.5hrs)', price: '$100' },
      { id: 'iron-fitting', name: 'Iron Fitting (1.5Hrs)', price: '$100' },
      { id: 'putter-wedge-fitting', name: 'Putter / Wedge Fitting', price: 'Available per request' },
    ],
    skillLevels: ['Beginner', 'Intermediate', 'Advanced', 'Junior'],
    times: ['10:00 AM', '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM', '8:00 PM'],
  },

  contact: {
    /** Business contact details — shown in the header, footer, Visit section, booking confirmations and WhatsApp messages. */
    address: DEFAULT_ADDRESS,
    /** Optional — when empty a Google Maps link is built from the address. */
    mapUrl: DEFAULT_MAP_URL,
    phone: DEFAULT_PHONE,
    email: DEFAULT_EMAIL,
    /** digits with country code, e.g. 15551234567 — powers "Book via WhatsApp" */
    whatsappNumber: '',
    socials: { instagram: '', facebook: '', tiktok: '', youtube: '', x: '' },
    newsletterTitle: "Subscribe to Salem Golf Zone's Newsletter for Exclusive Offers and Golf Tips.",
    newsletterText: 'Elevate your game with our updates delivered straight to your inbox!',
  },

  /** Opening hours drive which start times can be booked (web, WhatsApp, walk-in). */
  hours: {
    /** day: 0 = Sunday … 6 = Saturday; open/close are whole hours (close is when the last session must end) */
    days: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, closed: false, open: 10, close: 23 })),
    note: '',
  },

  faq: {
    title: 'Frequently Asked Questions',
    items: [
      {
        q: 'Do I need to bring my own clubs?',
        a: 'No — you may bring your own clubs or rent ours for a small fee when you book.',
      },
      {
        q: 'How many people can play in one room?',
        a: 'Each simulator room lists its capacity when you book, from a single player up to groups of ten.',
      },
      {
        q: 'Can I book on WhatsApp?',
        a: 'Yes. Tap "Book via WhatsApp", choose your room, date and time, and your confirmation arrives in the chat.',
      },
      {
        q: 'What is your cancellation policy?',
        a: 'Please cancel at least 3 hours before your start time. We reserve the right to charge for 1 hour for later cancellations.',
      },
    ],
  },

  policies: {
    cancellation: 'We reserve the right to charge for 1 hour if the reservation is not canceled 3 hours prior to starting time.',
    /** {fee} is replaced with the club rental fee */
    clubRental: 'You may bring your own clubs or rent ours for {fee}',
    additional: [] as string[],
  },

  /** Booking-engine pricing rules (room rates are set per room). */
  pricing: {
    clubRentalFee: 10,
    /** Standard band starts at this hour; before it is Off-Peak */
    standardStartHour: 12,
    /** Peak band (and each room's peak rate) starts at this hour */
    peakStartHour: 17,
  },
};

export type SiteContentData = typeof DEFAULT_CONTENT;
export type ContentKey = keyof SiteContentData;
export const CONTENT_KEYS = Object.keys(DEFAULT_CONTENT) as ContentKey[];
