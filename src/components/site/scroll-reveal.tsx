"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * What appears on scroll: each block inside a page section (heading, text, image, card…), or, inside a list marked
 * data-reveal-children, each item one after the other. Blocks holding a form stay still, so a field or button never
 * moves under the pointer.
 */
const TARGETS =
  "#contenu section > div > :not([data-reveal-children], [data-reveal-cards], :has(form)), #contenu [data-reveal-children] > *";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Pause between two cards that come into view together. */
const CARD_GAP = 200;

/**
 * Large cards (lists marked data-reveal-cards): the card rises, then its columns (data-reveal-part) follow from left
 * to right, the thin line (data-reveal-line) extends and the ticks (data-reveal-tick) draw themselves one by one.
 */
function cardAnimations(card: Element): Animation[] {
  const play = (el: Element, frames: Keyframe[], duration: number, delay: number) =>
    el.animate(frames, { duration, delay, easing: EASE, fill: "backwards" });
  const animations = [play(card, [{ opacity: 0, translate: "0 36px" }, { opacity: 1, translate: "0 0" }], 750, 0)];
  card.querySelectorAll("[data-reveal-part]").forEach((el, i) => {
    animations.push(play(el, [{ opacity: 0, translate: "0 16px" }, { opacity: 1, translate: "0 0" }], 600, 180 + i * 140));
  });
  card.querySelectorAll("[data-reveal-line]").forEach((el) => {
    animations.push(play(el, [{ scale: "0 1" }, { scale: "1 1" }], 700, 480));
  });
  // The tick is 23 units long and drawn from its short side, as by hand.
  card.querySelectorAll("[data-reveal-tick] path").forEach((el, i) => {
    const dash = { strokeDasharray: "24 24" };
    animations.push(play(el, [{ ...dash, strokeDashoffset: "-24" }, { ...dash, strokeDashoffset: "0" }], 420, 640 + i * 130));
  });
  return animations;
}

/**
 * Text and blocks fade in and rise slightly when they scroll into view, once, on every page of the site.
 * Only blocks still below the screen are held back, so nothing visible on arrival flickers. Web Animations are used
 * (not classes or styles) so React's HTML is never touched; without JavaScript or with « reduce motion », everything
 * simply shows.
 */
export function ScrollReveal() {
  const pathname = usePathname();
  useEffect(() => {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const waiting = new Map<Element, Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          waiting.get(entry.target)?.play();
          waiting.delete(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const cards = new Map<Element, Animation[]>();
    const cardObserver = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, i) => {
            for (const animation of cards.get(entry.target) ?? []) {
              const delay = animation.effect?.getTiming().delay ?? 0;
              animation.effect?.updateTiming({ delay: delay + i * CARD_GAP });
              animation.play();
            }
            cards.delete(entry.target);
            cardObserver.unobserve(entry.target);
          });
      },
      // Tall cards start a little later, once enough of them shows for the movement to be seen.
      { rootMargin: "0px 0px -18% 0px" },
    );
    for (const card of document.querySelectorAll("#contenu [data-reveal-cards] > *")) {
      if (card.getBoundingClientRect().top < window.innerHeight) continue; // also skips lists hidden at this width
      const animations = cardAnimations(card);
      for (const animation of animations) animation.pause();
      cards.set(card, animations);
      cardObserver.observe(card);
    }
    for (const el of document.querySelectorAll(TARGETS)) {
      if (el.getBoundingClientRect().top < window.innerHeight) continue;
      // Blocks side by side in a grid come one after the other.
      const index = Array.prototype.indexOf.call(el.parentElement?.children ?? [], el);
      const animation = el.animate(
        [
          { opacity: 0, translate: "0 14px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 600, delay: Math.min(index, 4) * 70, easing: EASE, fill: "backwards" },
      );
      animation.pause(); // held on its first frame (hidden) until the block comes into view
      waiting.set(el, animation);
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
      cardObserver.disconnect();
      for (const animation of [...cards.values()].flat()) animation.cancel();
      for (const animation of waiting.values()) animation.cancel();
    };
  }, [pathname]);
  return null;
}
