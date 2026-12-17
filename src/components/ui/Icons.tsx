import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Slides right when a parent with the `group` class is hovered. */
export const ArrowRight = ({ className, ...p }: IconProps) => (
  <Base {...p} className={`transition-transform duration-300 ease-out group-hover:translate-x-1 ${className ?? ""}`}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Base>
);
export const Calendar = (p: IconProps) => (
  <Base {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M8 3v4M16 3v4M3.5 10h17M9 14.5l2 2 4-4" />
  </Base>
);
export const Flag = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
  </Base>
);
export const Chart = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 20v-6M10 20V9M15 20v-9M20 20V5" strokeWidth={2.6} />
  </Base>
);
export const Users = (p: IconProps) => (
  <Base {...p}>
    <circle cx="9" cy="8" r="3" />
    <circle cx="17" cy="9" r="2.4" />
    <path d="M3.5 19c.6-3.2 3-5 5.5-5s4.9 1.8 5.5 5M14.5 14.4c2.6-.6 5.2.9 6 4.6" />
  </Base>
);
export const Sofa = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 11V8a3 3 0 013-3h10a3 3 0 013 3v3" />
    <path d="M2.5 13a2 2 0 014 0v1h11v-1a2 2 0 014 0v4.5H2.5z" />
    <path d="M5 17.5V20M19 17.5V20" />
  </Base>
);
export const User = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />
  </Base>
);
export const Play = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" />
  </Base>
);
/** Golfer at the top of the swing */
export const Golfer = (p: IconProps) => (
  <Base {...p}>
    <circle cx="10.5" cy="3.6" r="1.7" />
    <path d="M10.4 6.1 9.6 12.6 7.4 21" />
    <path d="M9.6 12.6l3.3 3.6-.6 4.8" />
    <path d="M10.2 7.8l3.6-1.6 3.4-3.9" />
    <path d="M10.2 7.8l3.1 1.4" />
    <path d="M6.5 21h2M11.4 21h2" />
  </Base>
);

export const Target = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </Base>
);
export const Trophy = (p: IconProps) => (
  <Base {...p}>
    <path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4" />
  </Base>
);
export const Crown = (p: IconProps) => (
  <Base {...p}>
    <path d="M3.5 8l4 4 4.5-6 4.5 6 4-4-2 10h-13z" fill="currentColor" fillOpacity={0.15} />
    <path d="M5.5 20h13" />
  </Base>
);
export const Leaf = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" />
    <path d="M5 19l8-8" />
  </Base>
);
export const InfinityIcon =(p: IconProps) => (
  <Base {...p}>
    <path d="M7 15.5c-2 0-3.5-1.6-3.5-3.5S5 8.5 7 8.5c4 0 6 7 10 7 2 0 3.5-1.6 3.5-3.5S19 8.5 17 8.5c-4 0-6 7-10 7z" strokeWidth={2.2} />
  </Base>
);
export const Check = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Base>
);
export const X = (p: IconProps) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Base>
);
export const Menu = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Base>
);
export const Clock = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Base>
);
export const Ticket = (p: IconProps) => (
  <Base {...p}>
    <path d="M3.5 8.5a2 2 0 000 4v3a2 2 0 002 2h13a2 2 0 002-2v-3a2 2 0 010-4v-1a2 2 0 00-2-2h-13a2 2 0 00-2 2z" />
    <path d="M14 6v11" strokeDasharray="2 2" />
  </Base>
);
export const Sparkle = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
  </Base>
);
export const ClipboardCheck = (p: IconProps) => (
  <Base {...p}>
    <rect x="5" y="4.5" width="14" height="16" rx="2.5" />
    <path d="M9 3.5h6v3H9zM9 13l2 2 4-4" />
  </Base>
);
export const Search = (p: IconProps) => (
  <Base {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Base>
);
export const Trash = (p: IconProps) => (
  <Base {...p}>
    <path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l1 13h9l1-13M9.5 7V4h5v3" />
  </Base>
);
export const Swords = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 4l9 9M4 4v4M4 4h4M20 4l-9 9M20 4v4M20 4h-4M8 16l-3 3M16 16l3 3" />
  </Base>
);
export const WhatsApp = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 20l1.2-3.6A8 8 0 1 1 8.4 19.2z" />
    <path d="M9.2 8.6c.2-.5.6-.5.9-.5h.4c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .5-.1.6l-.5.6c.5 1 1.3 1.8 2.3 2.3l.6-.5c.2-.1.4-.2.6-.1l1.4.6c.3.1.4.3.4.5v.4c0 .3 0 .7-.5.9-.6.3-1.5.4-2.6-.1a8.3 8.3 0 0 1-4-4c-.5-1.1-.4-2 .1-2.5z" strokeWidth={1.2} />
  </Base>
);
export const MapPin = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Base>
);
export const Phone = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a1.5 1.5 0 0 1-1.6 1.5A16 16 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z" />
  </Base>
);
export const Mail = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3.5 6.5 12 13l8.5-6.5" />
  </Base>
);
export const Globe = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
  </Base>
);
export const Grid = (p: IconProps) => (
  <Base {...p}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
  </Base>
);
export const Settings = (p: IconProps) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Base>
);
export const FileText = (p: IconProps) => (
  <Base {...p}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </Base>
);
export const Layers = (p: IconProps) => (
  <Base {...p}>
    <path d="m12 3 9 5-9 5-9-5 9-5z" />
    <path d="m3 13 9 5 9-5" />
  </Base>
);
export const Message = (p: IconProps) => (
  <Base {...p}>
    <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" />
  </Base>
);
export const ChevronLeft = (p: IconProps) => (
  <Base {...p}>
    <path d="m15 5-7 7 7 7" />
  </Base>
);
/** Golf club (iron) */
export const GolfClub = (p: IconProps) => (
  <Base {...p}>
    <path d="M18.5 2.5 10 16" />
    <path d="M10 16 6.2 18.2c-.9.5-.6 1.8.4 1.8h3.9c.9 0 1.5-.9 1.1-1.7L10 16Z" />
    <circle cx="17" cy="18.2" r="2.3" />
  </Base>
);

export const ChevronRight = (p: IconProps) => (
  <Base {...p}>
    <path d="m9 6 6 6-6 6" />
  </Base>
);

/** Balance scale — "compare" */
export const Scale = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 3v18M7 21h10M5 7h14M12 5.2 5 7M12 5.2 19 7" />
    <path d="M5 7 2.5 13a3 3 0 0 0 5 0L5 7ZM19 7l-2.5 6a3 3 0 0 0 5 0L19 7Z" />
  </Base>
);

export const ChevronDown = (p: IconProps) => (
  <Base {...p}>
    <path d="m6 9 6 6 6-6" />
  </Base>
);
export const Plus = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 5v14M5 12h14" />
  </Base>
);
export const Upload = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" />
  </Base>
);
export const ArrowUp = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 19V5m0 0-6 6m6-6 6 6" />
  </Base>
);
export const ArrowDown = (p: IconProps) => (
  <Base {...p}>
    <path d="M12 5v14m0 0-6-6m6 6 6-6" />
  </Base>
);
export const LogOut = (p: IconProps) => (
  <Base {...p}>
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" />
  </Base>
);
export const ExternalLink = (p: IconProps) => (
  <Base {...p}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
  </Base>
);

/** VR headset — "Virtual Golf" */
export const VRGoggles = (p: IconProps) => (
  <Base {...p}>
    <path d="M4.5 8h15A2.5 2.5 0 0 1 22 10.5v4a2.5 2.5 0 0 1-2.5 2.5h-3.2a2 2 0 0 1-1.7-.95l-.9-1.5a2 2 0 0 0-3.4 0l-.9 1.5a2 2 0 0 1-1.7.95H4.5A2.5 2.5 0 0 1 2 14.5v-4A2.5 2.5 0 0 1 4.5 8Z" />
    <path d="M8 8V6.5M16 8V6.5" />
  </Base>
);
/** Rising bars with an arrow — "Game Analysis" */
export const ChartUp = (p: IconProps) => (
  <Base {...p}>
    <path d="M4 20v-4M9 20v-7M14 20v-5M19 20v-9" strokeWidth={2.4} />
    <path d="m3.5 11.5 5-5 4 3 7-6M15.5 3.5h4v4" />
  </Base>
);
/** Game controller — simulator rooms */
export const Gamepad = (p: IconProps) => (
  <Base {...p}>
    <path d="M7.5 7h9a5 5 0 0 1 4.9 4l.9 4.6a2.6 2.6 0 0 1-4.5 2.2L15.6 15H8.4l-2.2 2.8a2.6 2.6 0 0 1-4.5-2.2l.9-4.6a5 5 0 0 1 4.9-4Z" />
    <path d="M7.5 10v3M6 11.5h3" />
    <circle cx="15.5" cy="10.5" r=".6" fill="currentColor" />
    <circle cx="17.5" cy="12.5" r=".6" fill="currentColor" />
  </Base>
);

/** Two crossed golf clubs — club-fittings */
export const ClubsCrossed = (p: IconProps) => (
  <Base {...p}>
    <path d="M5 3.5 17.2 17.6M19 3.5 6.8 17.6" />
    <path d="m17.2 17.6 2.6.4a1.3 1.3 0 0 1 .3 2.4l-1.4.6a1.7 1.7 0 0 1-2.3-1.2ZM6.8 17.6l-2.6.4a1.3 1.3 0 0 0-.3 2.4l1.4.6a1.7 1.7 0 0 0 2.3-1.2Z" />
  </Base>
);

/** Price tag */
export const Tag = (p: IconProps) => (
  <Base {...p}>
    <path d="M3 12.2V4.5A1.5 1.5 0 0 1 4.5 3h7.7a1.5 1.5 0 0 1 1.06.44l7.3 7.3a1.5 1.5 0 0 1 0 2.12l-7.7 7.7a1.5 1.5 0 0 1-2.12 0l-7.3-7.3A1.5 1.5 0 0 1 3 12.2Z" />
    <circle cx="8" cy="8" r="1.4" />
  </Base>
);

/** Bank card — payments */
export const CreditCard = (p: IconProps) => (
  <Base {...p}>
    <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
    <path d="M3 10h18M6.5 15h4" />
  </Base>
);
export const Lock = (p: IconProps) => (
  <Base {...p}>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </Base>
);
export const Eye = (p: IconProps) => (
  <Base {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </Base>
);
export const EyeOff = (p: IconProps) => (
  <Base {...p}>
    <path d="M9.9 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.8 3.4M6.2 7.4A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9.5 9.5 0 0 0 4.7-1.3M3.5 3.5l17 17" />
  </Base>
);
