import Image from "next/image";
import { cn } from "@/lib/format";

/** Official Salem Golf Zone logo (transparent PNG, 640 × 422). Size it with a height class, e.g. "h-11". */
export const LOGO_SRC = "/images/salem-golf-zone-logo.png";
/** Golf-ball-and-tee emblem from the logo (square, transparent) — for tight spots like a collapsed sidebar. */
export const EMBLEM_SRC = "/icon.png";

export default function BrandLogo({
  className,
  alt = "Salem Golf Zone",
  priority = false,
}: {
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={LOGO_SRC}
      alt={alt}
      width={640}
      height={422}
      priority={priority}
      sizes="240px"
      className={cn("block w-auto select-none", className)}
      draggable={false}
    />
  );
}

export function BrandEmblem({ className, alt = "" }: { className?: string; alt?: string }) {
  return <Image src={EMBLEM_SRC} alt={alt} width={512} height={512} sizes="64px" className={cn("block select-none", className)} draggable={false} />;
}
