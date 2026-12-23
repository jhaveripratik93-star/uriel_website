"use client";
import { useState } from "react";
import { ViewableImage } from "./Viewer";

// One photo in a framed "shot" (click for the full viewer), with small thumbnails when there are several.
export default function ImageSwitcher({ images, label, highlight = false }) {
  const [i, setI] = useState(0);
  const at = Math.min(i, images.length - 1);

  return (
    <div className="group">
      <ViewableImage
        key={images[at]}
        images={images}
        index={at}
        title={label}
        className={`shot ${highlight ? "!border-peacock-500" : ""}`}
        imgClassName="aspect-[4/3] w-full animate-fade-in object-cover transition duration-700 group-hover:scale-[1.03]"
      />
      {images.length > 1 && (
        <div className="mt-3 flex gap-2" role="group" aria-label={`${label} photos`}>
          {images.map((src, n) => (
            <button
              key={src}
              type="button"
              onClick={() => setI(n)}
              aria-label={`Show photo ${n + 1}`}
              aria-current={n === at}
              className={`h-12 w-12 overflow-hidden rounded border transition ${n === at ? "border-peacock-500 opacity-100" : "border-line opacity-60 hover:opacity-100"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
