"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Login intro: the JG logo video plays over the right-hand panel, then the cover slides up and shows the
 * panel underneath. Plays once per browser tab; never with reduced motion or when the panel is hidden.
 *
 * Loading, so the page never waits on the video:
 * - the video file is only requested once the page itself has finished loading, and only when it will play
 *   (not on small screens, not a second time, not with reduced motion);
 * - two sizes: 720 px for ordinary screens, 1080 px for large or high-density ones;
 * - it starts only once the browser can play it to the end without pausing. If that takes too long
 *   (slow connection), or if playback stalls, the cover slides away instead of freezing;
 * - on a slow connection it is not downloaded at all: the bandwidth goes to the login.
 *
 * Sound: browsers refuse sound before the visitor has interacted with the page. It tries with sound; if
 * refused, it plays muted and the sound comes on at the first click or key press anywhere on the page, or
 * with the « Activer le son » button. A click never stops it: it plays to the end like an animation
 * (Escape skips it, and logging in still takes priority).
 *
 * It must look like an animation, not a video: no browser controls, no picture-in-picture or cast button,
 * no right-click video menu, not reachable with the keyboard or announced by screen readers.
 */
const SEEN = "jg-login-intro-seen";
const SRC_720 = "/brand/intro/jg-intro-v5-720.mp4";
const SRC_1080 = "/brand/intro/jg-intro-v5-1080.mp4";
const POSTER = "/brand/intro/jg-intro-v5-poster.jpg";
const SLIDE_MS = 900;
const START_DEADLINE_MS = 6000; // from the page load: not playing by then -> no intro this time
const STALL_MS = 1500; // a pause in playback longer than this -> leave instead of freezing

const MIN_MBPS = 1.5;
const SLOW_PAGE_MS = 4000; // the page itself took longer than this to arrive

/** Slow connection, from the browser's own estimate (Chrome, Edge) and from how long this page took to load. */
function slowConnection() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; downlink?: number; effectiveType?: string } }).connection;
  if (c?.saveData || (c?.effectiveType && c.effectiveType !== "4g") || (c?.downlink && c.downlink < MIN_MBPS)) return true;
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return !!nav && nav.domComplete - nav.responseStart > SLOW_PAGE_MS;
}

/** Stops the download (pausing alone lets it continue). */
function unload(v: HTMLVideoElement | null) {
  if (!v?.hasAttribute("src")) return;
  v.pause();
  v.removeAttribute("src");
  v.load();
}

export function LogoVideoCover() {
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [muted, setMuted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const started = useRef(false);

  const unmute = () => {
    const v = video.current;
    if (!v || !v.muted) return;
    v.muted = false;
    setMuted(false);
    if (v.paused && started.current) v.play().catch(() => {});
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

    let deadline = 0, stall = 0;
    const leave = () => setLeaving(true);
    const start = () => {
      if (started.current) return;
      started.current = true;
      clearTimeout(deadline);
      v.play().catch(() => {
        v.muted = true;
        setMuted(true);
        v.play().catch(leave);
      });
    };
    const onWaiting = () => { if (started.current) { clearTimeout(stall); stall = window.setTimeout(leave, STALL_MS); } };
    const onPlaying = () => clearTimeout(stall);
    v.addEventListener("canplaythrough", start);
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("playing", onPlaying);

    // Fetch the video only after the page has loaded, at the size the panel needs.
    const begin = () => {
      if (slowConnection()) return leave();
      v.preload = "auto";
      v.src = box.offsetWidth * (window.devicePixelRatio || 1) > 820 ? SRC_1080 : SRC_720;
      v.load();
      deadline = window.setTimeout(() => { if (!started.current) leave(); }, START_DEADLINE_MS);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    // Logging in before the video has started: the login gets the bandwidth.
    const onSubmit = () => { if (!started.current) leave(); };
    window.addEventListener("submit", onSubmit, { capture: true });

    // The first interaction anywhere on the page counts as permission for sound.
    const onFirst = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key === "Escape") return leave();
      unmute();
    };
    window.addEventListener("pointerdown", onFirst, { capture: true });
    window.addEventListener("keydown", onFirst, { capture: true });
    return () => {
      clearTimeout(deadline);
      clearTimeout(stall);
      window.removeEventListener("load", begin);
      window.removeEventListener("submit", onSubmit, { capture: true });
      window.removeEventListener("pointerdown", onFirst, { capture: true });
      window.removeEventListener("keydown", onFirst, { capture: true });
      v.removeEventListener("canplaythrough", start);
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("playing", onPlaying);
      unload(v);
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    // Seen only if it actually played (or was skipped while playing): a slow first visit gets another chance.
    if (started.current) try { sessionStorage.setItem(SEEN, "1"); } catch {}
    if (started.current) video.current?.pause();
    else unload(video.current);
    const id = setTimeout(() => { unload(video.current); setGone(true); }, SLIDE_MS);
    return () => clearTimeout(id);
  }, [leaving]);

  if (gone) return null;
  return (
    <div
      ref={root}
      onClick={unmute}
      className="absolute inset-0 z-10 overflow-hidden bg-navy transition-transform ease-in-out will-change-transform"
      style={{ transform: leaving ? "translateY(-100%)" : "none", transitionDuration: `${SLIDE_MS}ms` }}
    >
      {/* Square video made for this panel: it fills it; on narrow panels only the left and right edges (background only) are trimmed. */}
      <video
        ref={video}
        poster={POSTER}
        playsInline
        preload="none"
        disableRemotePlayback
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
        aria-hidden
        tabIndex={-1}
        onContextMenu={(e) => e.preventDefault()}
        onEnded={() => setLeaving(true)}
        onError={() => setLeaving(true)}
        className="pointer-events-none absolute inset-0 size-full object-cover select-none"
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
