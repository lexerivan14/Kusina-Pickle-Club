"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Photo = { id: string; url: string; alt: string };

// Court photos as thumbnails; one opens a lightbox. The lightbox is a native modal
// <dialog>: the page behind it is inert (focus stays inside), Escape closes it,
// arrow keys step through the photos, and focus returns to the thumbnail.
export function Gallery({ photos, name }: { photos: Photo[]; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const photo = photos[index];

  function open(i: number) {
    setIndex(i);
    dialog.current?.showModal();
  }
  const step = (d: number) => setIndex((i) => (i + d + photos.length) % photos.length);

  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  }

  const control =
    "inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-[background-color,transform] duration-150 hover:bg-white/20 active:scale-95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none";

  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={`Open photo ${i + 1} of ${photos.length}: ${p.alt || name}`}
              className="group block aspect-video w-full overflow-hidden rounded-lg border border-border bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- photos come from Supabase Storage */}
              <img
                src={p.url}
                alt=""
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={`${name} photos`}
        onKeyDown={onKeyDown}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto h-dvh max-h-none w-dvw max-w-none bg-transparent p-0 backdrop:bg-ink/85 backdrop:backdrop-blur-sm"
      >
        {photo && (
          <div className="pointer-events-none flex size-full flex-col items-center justify-center gap-4 p-4 sm:p-10">
            {/* eslint-disable-next-line @next/next/no-img-element -- photos come from Supabase Storage */}
            <img
              key={photo.id}
              src={photo.url}
              alt={photo.alt || name}
              className="pointer-events-auto max-h-[78dvh] max-w-full animate-rise rounded-lg object-contain shadow-2xl"
            />
            <div className="pointer-events-auto flex items-center gap-3 text-white">
              {photos.length > 1 && (
                <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={control}>
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
              )}
              <p className="min-w-16 text-center text-sm tabular-nums" aria-live="polite">
                {index + 1} / {photos.length}
              </p>
              {photos.length > 1 && (
                <button type="button" onClick={() => step(1)} aria-label="Next photo" className={control}>
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Close photos"
          autoFocus
          className={cn(control, "fixed top-4 right-4")}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </dialog>
    </>
  );
}
