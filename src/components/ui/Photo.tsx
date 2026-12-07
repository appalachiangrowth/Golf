"use client";

import Image from "next/image";
import { useState } from "react";
import { unsplashUrl, type PhotoDef } from "@/data/media";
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

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[radial-gradient(120%_90%_at_20%_10%,#2f6b4f_0%,#18432c_45%,#0f2e1d_100%)]",
        className,
      )}
    >
      {!failed && (
        <Image
          src={unsplashUrl(photo.id, width)}
          alt={photo.alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ objectPosition: photo.position ?? "center" }}
          className={cn("object-cover transition-opacity duration-700", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
      {failed && (
        <span className="absolute inset-x-6 bottom-5 text-[11px] font-medium tracking-[0.2em] text-champagne/70 uppercase">
          Lucky Shot
        </span>
      )}
    </div>
  );
}
