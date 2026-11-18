"use client";

import { useState } from "react";
import Img from "@/components/Img";

/*
 * Big image + clickable thumbnails. `compact` is the smaller version used
 * inside room cards. The main image fades in whenever another one is chosen.
 */
export default function ImageGallery({ images, alt, compact = false }) {
  const [selected, setSelected] = useState(0);
  const imageUrls = images ?? [];
  const current = imageUrls[selected] ?? imageUrls[0];

  // min-w-0: inside a grid or flex parent, the thumbnail strip scrolls
  // sideways instead of making the whole column wider than the screen.
  return (
    <div className="min-w-0">
      <div
        className={`relative w-full overflow-hidden rounded-xl bg-line ${
          compact ? "aspect-[4/3]" : "aspect-[16/10] rounded-2xl shadow-lg sm:aspect-[16/9]"
        }`}
      >
        {/* The key makes React replace the element, which replays the fade-in. */}
        <div key={current} className="absolute inset-0 animate-fade-in">
          <Img
            src={current}
            alt={alt}
            priority={!compact}
            sizes={compact ? "(min-width: 640px) 33vw, 100vw" : "(min-width: 1152px) 1152px, 100vw"}
          />
        </div>
      </div>

      {imageUrls.length > 1 && (
        <ul className="mt-2 flex gap-2 overflow-x-auto pb-1" aria-label={`${alt} thumbnails`}>
          {imageUrls.map((url, index) => (
            <li key={url} className="shrink-0">
              <button
                type="button"
                onClick={() => setSelected(index)}
                aria-label={`Show image ${index + 1} of ${imageUrls.length}`}
                aria-current={index === selected ? "true" : undefined}
                className={`relative block overflow-hidden rounded-lg border-2 transition ${
                  compact ? "h-10 w-14" : "h-14 w-20 sm:h-16 sm:w-24"
                } ${index === selected ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <Img src={url} alt="" sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
