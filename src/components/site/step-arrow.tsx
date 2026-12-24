"use client";

import { useEffect, useRef } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./step-arrow.module.css";

type Direction = "right" | "down";

export function StepArrow({ direction, className }: { direction: Direction; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const arrow = ref.current;
    if (
      !arrow ||
      !("IntersectionObserver" in window) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      arrow.getBoundingClientRect().top < window.innerHeight
    ) {
      return;
    }

    arrow.dataset.armed = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        arrow.dataset.play = "";
        observer.disconnect();
      },
      { threshold: 0.6, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(arrow);

    return () => observer.disconnect();
  }, []);

  const Icon = direction === "right" ? ChevronRight : ChevronDown;

  return (
    <span aria-hidden className={cn("pointer-events-none", className)}>
      <Icon ref={ref} className={styles.arrow} data-direction={direction} strokeWidth={3} />
    </span>
  );
}

/** Curved connector that draws itself with the scroll; the arrowhead rides the tip of the line. */
export function StepConnector({
  from,
  to,
  side,
  className,
}: {
  from: number;
  to: number;
  side: "left" | "right";
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const trackRef = useRef<SVGPathElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const headRef = useRef<SVGPathElement>(null);
  const startRef = useRef<SVGCircleElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const track = trackRef.current;
    const path = pathRef.current;
    const head = headRef.current;
    const start = startRef.current;
    const ring = ringRef.current;
    const list = svg?.parentElement?.querySelector<HTMLOListElement>("ol[data-step-list]");
    const fromCard = list?.querySelector<HTMLElement>(`[data-step-card="${from}"]`);
    const toCard = list?.querySelector<HTMLElement>(`[data-step-card="${to}"]`);

    if (!svg || !track || !path || !head || !start || !ring || !list || !fromCard || !toCard) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let startY = 0;
    let endY = 0;
    let length = 0;
    let shown = reduced ? 1 : 0;
    let frame = 0;

    const paint = () => {
      if (!length) return;
      const tip = path.getPointAtLength(length * shown);
      const behind = path.getPointAtLength(Math.max(0, length * shown - 6));
      const ahead = path.getPointAtLength(Math.min(length, length * shown + 1));
      const angle = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      path.style.strokeDashoffset = `${1 - shown}`;
      head.setAttribute("transform", `translate(${tip.x} ${tip.y}) rotate(${angle})`);
      svg.toggleAttribute("data-started", shown > 0.01);
      svg.toggleAttribute("data-arrived", shown > 0.99);
    };

    // The tip follows a line three quarters of the way down the screen.
    const progress = () => {
      if (reduced) return 1;
      const line = window.innerHeight * 0.75 - list.getBoundingClientRect().top;
      return Math.min(1, Math.max(0, (line - startY) / Math.max(1, endY - startY)));
    };

    const tick = () => {
      const goal = progress();
      shown += (goal - shown) * 0.09;
      if (Math.abs(goal - shown) < 0.002) shown = goal;
      paint();
      frame = shown === goal ? 0 : window.requestAnimationFrame(tick);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const updatePath = () => {
      const listRect = list.getBoundingClientRect();
      if (!listRect.width || !listRect.height) return;

      // Layout offsets, so a card lifted by hover does not move the line.
      const right = side === "right";
      const edge = (card: HTMLElement) => (right ? card.offsetLeft + card.offsetWidth : card.offsetLeft);
      const startX = edge(fromCard) + (right ? 4 : -4);
      const endX = edge(toCard) + (right ? 8 : -8);
      startY = fromCard.offsetTop + fromCard.offsetHeight / 2;
      endY = toCard.offsetTop + toCard.offsetHeight / 2;
      const margin = Math.min(250, Math.max(70, listRect.width * (right ? 0.18 : 0.08)));
      const outerX = right ? Math.max(startX, endX) + margin : Math.min(startX, endX) - margin;
      const d = `M ${startX} ${startY} C ${outerX} ${startY}, ${outerX} ${endY}, ${endX} ${endY}`;

      svg.setAttribute("viewBox", `0 0 ${listRect.width} ${listRect.height}`);
      track.setAttribute("d", d);
      path.setAttribute("d", d);
      length = path.getTotalLength();
      start.setAttribute("cx", `${startX}`);
      start.setAttribute("cy", `${startY}`);
      ring.setAttribute("cx", `${endX}`);
      ring.setAttribute("cy", `${endY}`);
      paint();
      schedule();
    };

    updatePath();
    window.addEventListener("resize", updatePath);
    window.addEventListener("scroll", schedule, { passive: true });

    const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(updatePath) : null;
    resizeObserver?.observe(list);
    resizeObserver?.observe(fromCard);
    resizeObserver?.observe(toCard);

    return () => {
      window.removeEventListener("resize", updatePath);
      window.removeEventListener("scroll", schedule);
      resizeObserver?.disconnect();
      window.cancelAnimationFrame(frame);
    };
  }, [from, side, to]);

  return (
    <svg ref={svgRef} aria-hidden className={cn(styles.connector, className)} preserveAspectRatio="none" viewBox="0 0 1 1">
      <path ref={trackRef} className={styles.track} />
      <path ref={pathRef} className={styles.connectorPath} pathLength="1" />
      <circle ref={ringRef} className={styles.ring} r="10" />
      <path ref={headRef} className={styles.head} d="M -9 -6 L 3 0 L -9 6 L -6 0 Z" />
      <circle ref={startRef} className={styles.start} r="5" />
    </svg>
  );
}
