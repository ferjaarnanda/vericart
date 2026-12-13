"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const LANE_INSET = 12; // top: 12px, bottom: 12px
const MIN_THUMB_HEIGHT = 48;
const IDLE_DELAY_MS = 1200;

export function CustomScrollbar() {
  const pathname = usePathname();

  const [enabled, setEnabled] = useState(false);
  const [scrollable, setScrollable] = useState(false);
  const [thumbHeight, setThumbHeight] = useState(MIN_THUMB_HEIGHT);
  const [thumbTop, setThumbTop] = useState(0);
  const [active, setActive] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const idleTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startY: number;
    startScrollTop: number;
  } | null>(null);

  const bumpActivity = useCallback(() => {
    setActive(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      setActive(false);
    }, IDLE_DELAY_MS);
  }, []);

  const syncMetrics = useCallback(() => {
    const doc = document.documentElement;
    const scrollHeight = Math.max(doc.scrollHeight, document.body.scrollHeight);
    const clientHeight = window.innerHeight || doc.clientHeight;
    const maxScroll = scrollHeight - clientHeight;

    if (maxScroll <= 1) {
      setScrollable(false);
      return;
    }

    const trackHeight = Math.max(1, clientHeight - LANE_INSET * 2);
    const computedThumb = Math.max(
      MIN_THUMB_HEIGHT,
      Math.min(trackHeight, Math.round((clientHeight / scrollHeight) * trackHeight))
    );
    const maxThumbTop = Math.max(0, trackHeight - computedThumb);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));

    setScrollable(true);
    setThumbHeight(computedThumb);
    setThumbTop(ratio * maxThumbTop);
  }, []);

  // Detect coarse pointer and toggle html.vc-custom-scroll
  useEffect(() => {
    if (typeof window === "undefined") return;

    const coarseMedia = window.matchMedia("(pointer: coarse)");

    const applyMode = () => {
      const isCoarse = coarseMedia.matches;
      if (isCoarse) {
        document.documentElement.classList.remove("vc-custom-scroll");
        setEnabled(false);
      } else {
        document.documentElement.classList.add("vc-custom-scroll");
        setEnabled(true);
      }
    };

    applyMode();
    coarseMedia.addEventListener("change", applyMode);

    return () => {
      coarseMedia.removeEventListener("change", applyMode);
      document.documentElement.classList.remove("vc-custom-scroll");
    };
  }, []);

  // Sync on scroll, resize, ResizeObserver(body), and route change
  useEffect(() => {
    if (!enabled) return;

    const handleScroll = () => {
      syncMetrics();
      bumpActivity();
    };

    const handleResize = () => {
      syncMetrics();
    };

    const rafId = window.requestAnimationFrame(syncMetrics);
    const settleTimer = window.setTimeout(syncMetrics, 180);

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    const ro = new ResizeObserver(() => {
      syncMetrics();
    });
    ro.observe(document.body);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      ro.disconnect();
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [enabled, pathname, syncMetrics, bumpActivity]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startScrollTop: window.scrollY,
    };
    setDragging(true);
    setActive(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const doc = document.documentElement;
    const scrollHeight = Math.max(doc.scrollHeight, document.body.scrollHeight);
    const clientHeight = window.innerHeight || doc.clientHeight;
    const maxScroll = Math.max(1, scrollHeight - clientHeight);
    const trackHeight = Math.max(1, clientHeight - LANE_INSET * 2);
    const maxThumbTop = Math.max(1, trackHeight - thumbHeight);

    const deltaY = e.clientY - drag.startY;
    const nextScrollTop =
      drag.startScrollTop + (deltaY / maxThumbTop) * maxScroll;

    window.scrollTo({
      top: Math.min(maxScroll, Math.max(0, nextScrollTop)),
      behavior: "instant" as ScrollBehavior,
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
    setDragging(false);
    bumpActivity();
  };

  if (!enabled || !scrollable) {
    return null;
  }

  const isExpanded = hovered || dragging;
  const opacity = isExpanded || active ? 1 : 0.45;

  return (
    <div
      aria-hidden="true"
      data-custom-scrollbar="true"
      className="pointer-events-none fixed right-[6px] top-[12px] bottom-[12px] z-[60] w-[12px]"
    >
      <div
        role="presentation"
        data-custom-scrollbar-thumb="true"
        onPointerEnter={() => {
          setHovered(true);
          setActive(true);
        }}
        onPointerLeave={() => {
          setHovered(false);
          if (!dragging) bumpActivity();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          height: `${thumbHeight}px`,
          transform: `translate3d(0, ${thumbTop}px, 0)`,
          opacity,
          width: isExpanded ? "10px" : "6px",
          backgroundColor: isExpanded
            ? "rgba(255, 255, 255, 1)"
            : "rgba(255, 255, 255, 0.92)",
          border: "1px solid rgba(19, 20, 21, 0.35)",
          transition: dragging
            ? "none"
            : "opacity 220ms ease, width 150ms ease, background-color 150ms ease",
        }}
        className="pointer-events-auto ml-auto rounded-full cursor-grab active:cursor-grabbing select-none touch-none"
      />
    </div>
  );
}
