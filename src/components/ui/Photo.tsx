"use client";

import Image from "next/image";
import { useState } from "react";
import { unsplashUrl, type PhotoDef } from "@/data/media";
import { useSite } from "@/context/SiteContext";
import { mediaUrl } from "@/services/content";
import { cn } from "@/lib/format";

interface PhotoProps {
  photo: PhotoDef;
  className?: string;
  sizes?: string;
  priority?: boolean;
  width?: number;
}

/**
 * Framed photograph with a quiet forest-green gradient underneath. If the image
 * can't load (offline, blocked CDN), the gradient remains as a finished-looking panel.
 */
export default function Photo({ photo, className, sizes = "(min-width: 1024px) 50vw, 100vw", priority, width = 1600 }: PhotoProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { content } = useSite();
  const src = mediaUrl(photo.src) ?? unsplashUrl(photo.id, width);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[radial-gradient(120%_90%_at_20%_10%,#1E5C45_0%,#14532D_45%,#0F3D2E_100%)]",
        className,
      )}
    >
      {!failed && (
        <Image
          src={src}
          alt={photo.alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ objectPosition: photo.position ?? "center" }}
          className={cn("block h-full w-full object-cover transition-opacity duration-700", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
      {failed && (
        <span className="absolute inset-x-6 bottom-5 text-[11px] font-medium tracking-[0.2em] text-champagne/70 uppercase">
          {content.brand.name}
        </span>
      )}
    </div>
  );
}
