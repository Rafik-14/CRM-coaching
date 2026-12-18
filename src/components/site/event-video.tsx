"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";

/**
 * Vertical event video: a short muted loop on the page, and a click opens the full video with sound in a
 * window (native <dialog>: focus stays inside, Escape closes it).
 *
 * Loading: the loop is only fetched once the card comes near the screen; the full video only when the
 * window opens. With reduced motion the loop never plays: the poster stays.
 */
export function EventVideo({
  loopSrc,
  src,
  poster,
  duration,
  label,
}: {
  loopSrc: string;
  src: string;
  poster: string;
  /** Shown on the card, e.g. "0:18". */
  duration: string;
  /** What the video shows, used for the button and the window. */
  label: string;
}) {
  const loop = useRef<HTMLVideoElement>(null);
  const full = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  // Start the muted loop only when the card is near the screen, and pause it when it leaves.
  useEffect(() => {
    const v = loop.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!v.getAttribute("src")) v.src = loopSrc;
          v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: "200px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [loopSrc]);

  const show = () => {
    dialog.current?.showModal();
    document.documentElement.style.overflow = "hidden"; // the page behind does not scroll
    setOpen(true);
    loop.current?.pause();
    const v = full.current;
    if (v) {
      if (!v.getAttribute("src")) v.src = src;
      v.currentTime = 0;
      v.play().catch(() => {});
    }
  };
  const close = () => dialog.current?.close();
  const onClose = () => {
    setOpen(false);
    document.documentElement.style.overflow = "";
    full.current?.pause();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) loop.current?.play().catch(() => {});
  };

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={`Lire la vidéo avec le son : ${label}`}
        className="group relative mx-auto block w-full max-w-[340px] md:w-[340px] overflow-hidden rounded-[12px] bg-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
      >
        <video
          ref={loop}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden
          tabIndex={-1}
          width={720}
          height={1216}
          className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <span aria-hidden className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-black/10" />
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-white transition-transform group-hover:scale-110"
        >
          <Play className="ml-1 size-7" />
        </span>
        <span aria-hidden className="absolute bottom-3 left-3 rounded-[6px] bg-black/55 px-2 py-1 font-heading text-[12px] font-medium text-white">
          {duration} · avec le son
        </span>
      </button>

      <dialog
        ref={dialog}
        onClose={onClose}
        onClick={(e) => e.target === e.currentTarget && close()}
        aria-label={label}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/90"
      >
        <div className="relative flex h-[100dvh] w-screen items-center justify-center p-4 sm:p-8" onClick={(e) => e.target === e.currentTarget && close()}>
          <video
            ref={full}
            poster={poster}
            controls={open}
            playsInline
            preload="none"
            width={720}
            height={1216}
            className="h-auto max-h-full w-auto max-w-full rounded-[12px] bg-black"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Fermer la vidéo"
            className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-[8px] text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-gold"
          >
            <X className="size-6" />
          </button>
        </div>
      </dialog>
    </>
  );
}
