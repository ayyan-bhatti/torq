"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function ImageCarousel({
  images,
  alt,
  aspect = "aspect-[4/5]",
  priority = false,
}: {
  images: string[];
  alt: string;
  aspect?: string;
  priority?: boolean;
}) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) return null;

  return (
    <div
      className={cn(
        // The frame wipes open on mount rather than the photo fading in.
        "group/carousel relative w-full animate-reveal overflow-hidden bg-surface",
        aspect
      )}
    >
      {images.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt={`${alt} photo ${i + 1}`}
          fill
          priority={priority && i === 0}
          sizes="(max-width: 768px) 100vw, 600px"
          className={cn(
            "object-cover transition-opacity duration-300",
            i === index ? "opacity-100" : "pointer-events-none absolute inset-0 opacity-0"
          )}
        />
      ))}

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + images.length) % images.length)}
            className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur transition-opacity group-hover/carousel:opacity-100"
            aria-label="Previous photo"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % images.length)}
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur transition-opacity group-hover/carousel:opacity-100"
            aria-label="Next photo"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((src, i) => (
              <span
                key={src}
                className={cn(
                  "h-1.5 w-1.5 rounded-full transition-all",
                  i === index ? "w-3 bg-white" : "bg-white/40"
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
