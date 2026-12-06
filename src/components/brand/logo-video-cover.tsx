"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Login intro: the JG logo video plays over the right-hand panel, then the cover slides up and shows the
 * panel underneath. Plays once per browser tab; never with reduced motion or when the panel is hidden.
 *
 * Sound: browsers refuse to start a video with sound before the visitor has interacted with the page.
 * So it first tries with sound; if refused, it plays muted and the sound comes on at the first click or
 * key press anywhere on the page (typing the e-mail counts), or with the « Activer le son » button.
 * Clicking the video while the sound is on skips it.
 */
const SEEN = "jg-login-intro-seen";
const SLIDE_MS = 900;

export function LogoVideoCover() {
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [muted, setMuted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const backdrop = useRef<HTMLVideoElement>(null);

  const unmute = () => {
    const v = video.current;
    if (!v || !v.muted) return;
    v.muted = false;
    setMuted(false);
    if (v.paused) v.play().catch(() => {});
  };

  useEffect(() => {
    const box = root.current, v = video.current;
    if (!box || !v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN) === "1"; } catch {}
    if (reduced || seen || box.offsetWidth === 0) {
      const id = requestAnimationFrame(() => setGone(true));
      return () => cancelAnimationFrame(id);
    }
    v.muted = false;
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => setLeaving(true));
    });
    // The first interaction anywhere on the page counts as permission for sound.
    const onFirst = () => unmute();
    window.addEventListener("pointerdown", onFirst, { capture: true });
    window.addEventListener("keydown", onFirst, { capture: true });
    return () => {
      v.pause();
      window.removeEventListener("pointerdown", onFirst, { capture: true });
      window.removeEventListener("keydown", onFirst, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    // Seen once it has played (or been skipped): marked here, not at start, so a re-run of the effect still plays.
    try { sessionStorage.setItem(SEEN, "1"); } catch {}
    const id = setTimeout(() => setGone(true), SLIDE_MS);
    return () => clearTimeout(id);
  }, [leaving]);

  if (gone) return null;
  return (
    <div
      ref={root}
      onClick={() => (video.current?.muted ? unmute() : setLeaving(true))}
      title={muted ? "Activer le son" : "Passer l’animation"}
      className="absolute inset-0 z-10 cursor-pointer overflow-hidden bg-navy transition-transform ease-in-out will-change-transform"
      style={{ transform: leaving ? "translateY(-100%)" : "none", transitionDuration: `${SLIDE_MS}ms` }}
    >
      {/* Behind: the same video, blurred, filling the bands when the panel is taller than the frame. */}
      <video
        ref={backdrop}
        src="/brand/jg-intro.mp4"
        muted
        playsInline
        preload="auto"
        aria-hidden
        className="absolute inset-0 size-full scale-125 object-cover blur-2xl brightness-[.55]"
      />
      {/* The video is 16:9 and the panel is nearly square: shown whole (nothing cropped), blurred copy fills the bands above and below. */}
      <video
        ref={video}
        src="/brand/jg-intro.mp4"
        playsInline
        preload="auto"
        onPlay={() => { const b = backdrop.current; if (b) { b.currentTime = video.current!.currentTime; b.play().catch(() => {}); } }}
        onTimeUpdate={() => { const b = backdrop.current, v = video.current; if (b && v && Math.abs(b.currentTime - v.currentTime) > 0.2) b.currentTime = v.currentTime; }}
        onEnded={() => setLeaving(true)}
        onError={() => setLeaving(true)}
        className="absolute top-1/2 left-1/2 aspect-video max-h-full w-full max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
        style={{ maskImage: "linear-gradient(to bottom, transparent, #000 3%, #000 97%, transparent)" }}
      />
      {muted && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); unmute(); }}
          className="absolute right-6 bottom-6 flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-4 py-2 font-heading text-[11px] font-medium tracking-[.14em] text-white/90 uppercase backdrop-blur-sm transition hover:bg-black/55"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
          </svg>
          Activer le son
        </button>
      )}
    </div>
  );
}
