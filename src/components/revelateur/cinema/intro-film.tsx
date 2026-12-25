"use client";

import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cinemaAudio } from "./audio";
import { reducedMotion } from "./gsap";

export type IntroFilmHandle = { play: () => void };

/** Seconds without any progress (page visible) before the film gives way to the start page. */
const PATIENCE = 8;

/**
 * Le Révélateur — the opening film (25 s, its own music, skippable), played after « Touchez l’écran ».
 * Two cuts of the same film: wide for computers, tall for phones. If it cannot play, the start page opens.
 */
export function IntroFilm({ ref, playing, label, onDone }: { ref: Ref<IntroFilmHandle>; playing: boolean; label: string; onDone: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const done = useRef(false);
  const [cut, setCut] = useState<"paysage" | "portrait" | null>(null);
  const [showing, setShowing] = useState(false);

  // Only the cut that fits this screen is downloaded, while the invitation is shown.
  useEffect(() => {
    if (reducedMotion() || done.current) return;
    // The screen's shape is only known in the browser.
    setCut(window.matchMedia("(max-aspect-ratio: 1/1)").matches ? "portrait" : "paysage");
  }, []);

  const end = () => {
    if (done.current) return;
    done.current = true;
    video.current?.pause();
    onDone();
  };

  useImperativeHandle(ref, () => ({
    // Called inside the tap itself: browsers only allow sound there. A tap can send several events, and a later
    // one may be the first the browser accepts for sound, so each of them asks again.
    play() {
      const v = video.current;
      if (!v || done.current || reducedMotion()) return;
      v.muted = !cinemaAudio.enabled;
      if (!v.paused) return;
      v.play().catch((e: DOMException) => {
        if (done.current || e.name === "AbortError") return;
        if (e.name !== "NotAllowedError") return end(); // the file could not be loaded
        v.muted = true;
        v.play().catch(() => {});
      });
    },
  }));

  // Never leave anyone on an empty screen: a film that does not advance hands over to the start page.
  useEffect(() => {
    if (!playing) return;
    const v = video.current;
    let last = -1, still = 0;
    const watch = window.setInterval(() => {
      if (!v || document.hidden) return;
      still = v.currentTime === last ? still + 1 : 0;
      last = v.currentTime;
      if (still >= PATIENCE) end();
    }, 1000);
    // Phones pause the film when the browser goes to the background.
    const back = () => {
      if (!document.hidden && v?.paused && !v.ended && !done.current) v.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      window.clearInterval(watch);
      document.removeEventListener("visibilitychange", back);
      v?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only (re)starts with the film
  }, [playing]);

  return (
    <div className={`ivf ${showing ? "is-on" : ""}`} aria-hidden={!playing}>
      {cut && (
        <video
          ref={video}
          className={`ivf-video is-${cut}`}
          src={`/revelateur/intro-${cut}.mp4`}
          aria-label={label}
          preload="auto"
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          onPlaying={() => setShowing(true)}
          onEnded={end}
          onError={() => playing && end()}
        />
      )}
      {playing && (
        <button type="button" className="ivf-skip" onClick={end}>
          Passer
        </button>
      )}
    </div>
  );
}
