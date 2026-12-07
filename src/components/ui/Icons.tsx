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

export const ArrowRight = (p: IconProps) => (
  <Base {...p}>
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
