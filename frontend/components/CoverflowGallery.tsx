"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

export interface CoverflowItem {
  id: string;
  badge?: string;
  title: string;
  subtitle?: string;
  image: string;
  href: string;
}

interface CoverflowGalleryProps {
  items: CoverflowItem[];
  initialIndex?: number;
}

export const CoverflowGallery: React.FC<CoverflowGalleryProps> = ({
  items,
  initialIndex = 0,
}) => {
  const router = useRouter();
  const safeInitial =
    items.length > 0
      ? Math.min(Math.max(0, initialIndex), items.length - 1)
      : 0;
  const [activeIndex, setActiveIndex] = useState<number>(safeInitial);
  const [viewportWidth, setViewportWidth] = useState<number>(1280);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const dragStartX = useRef<number | null>(null);
  const didDrag = useRef<boolean>(false);
  const lastWheelAt = useRef<number>(0);

  useEffect(() => {
    const updateWidth = () => setViewportWidth(window.innerWidth);
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  useEffect(() => {
    if (items.length === 0) return;
    setActiveIndex((prev) => {
      if (prev >= items.length) return Math.floor(items.length / 2);
      return prev;
    });
  }, [items.length]);

  useEffect(() => {
    if (items.length > 2 && activeIndex === 0) {
      setActiveIndex(1);
    }
    // Only center on initial mount when >2 items
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const prev = useCallback(() => {
    if (items.length === 0) return;
    setActiveIndex((i) => (i - 1 + items.length) % items.length);
  }, [items.length]);

  const next = useCallback(() => {
    if (items.length === 0) return;
    setActiveIndex((i) => (i + 1) % items.length);
  }, [items.length]);

  // Auto-scroll smoothly when not hovered or dragged
  useEffect(() => {
    if (items.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((i) => (i + 1) % items.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [items.length, isPaused]);

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      if (items.length <= 1) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 15) {
        e.preventDefault();
        const now = Date.now();
        if (now - lastWheelAt.current < 320) return;
        lastWheelAt.current = now;
        if (e.deltaX > 0) next();
        else prev();
      }
    },
    [items.length, next, prev]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    dragStartX.current = e.clientX;
    didDrag.current = false;
    setIsPaused(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 12) {
      didDrag.current = true;
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    setIsPaused(false);
    if (dx > 45) prev();
    else if (dx < -45) next();
  };

  if (!items || items.length === 0) return null;

  const isDesktop = viewportWidth >= 1024;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const maxVisibleOffset = viewportWidth < 640 ? 1 : 2;
  const step1 = isDesktop ? 275 : isTablet ? 210 : 150;
  const step2 = isDesktop ? 470 : isTablet ? 365 : 0;

  return (
    <div
      className="relative w-full py-4 sm:py-6 px-2 sm:px-4 select-none focus:outline-none overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onWheel={onWheel}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prev();
        if (e.key === "ArrowRight") next();
      }}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Popular Vehicles Coverflow Gallery"
    >
      {/* 3D Perspective Stage */}
      <div
        className="relative mx-auto h-[290px] sm:h-[340px] lg:h-[360px] w-full max-w-7xl flex items-center justify-center touch-pan-y"
        style={{ perspective: "1400px", transformStyle: "preserve-3d" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          dragStartX.current = null;
        }}
      >
        {items.map((item, idx) => {
          // Shortest circular offset for seamless wrap-around feeling
          let offset = idx - activeIndex;
          const half = items.length / 2;
          if (items.length > 3) {
            if (offset > half) offset -= items.length;
            if (offset < -half) offset += items.length;
          }
          const abs = Math.abs(offset);
          const isVisible = abs <= maxVisibleOffset;
          const isCenter = offset === 0;

          const sign = offset > 0 ? 1 : -1;
          const translateX =
            abs === 0 ? 0 : abs === 1 ? sign * step1 : sign * step2;
          const translateZ = isCenter ? 40 : abs === 1 ? -70 : -150;
          const rotateY = isCenter ? 0 : offset > 0 ? -24 : 24;
          const scale = isCenter ? 1 : abs === 1 ? 0.84 : 0.7;
          const opacity = !isVisible ? 0 : isCenter ? 1 : abs === 1 ? 0.92 : 0.72;

          return (
            <div
              key={item.id}
              onClick={() => {
                if (didDrag.current) return;
                if (isCenter) {
                  router.push(item.href || "/shop");
                } else {
                  setActiveIndex(idx);
                }
              }}
              style={{
                transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                zIndex: 50 - abs * 10,
                opacity,
                transition:
                  "transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease",
                pointerEvents: isVisible ? "auto" : "none",
              }}
              className={`absolute w-[240px] sm:w-[320px] lg:w-[360px] h-[240px] sm:h-[290px] lg:h-[310px] rounded-[24px] overflow-hidden cursor-pointer border ${
                isCenter
                  ? "border-white/80 shadow-[0_22px_52px_-12px_rgba(0,113,227,0.3)]"
                  : "border-slate-200/90 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.18)]"
              } bg-white`}
            >
              <img
                src={item.image || "/angles/suv_34.jpg"}
                alt={item.title}
                draggable={false}
                className="w-full h-full object-cover object-center select-none"
                onError={(e: any) => {
                  e.target.src = "/angles/suv_34.jpg";
                }}
              />

              {/* Subtle gradient overlay */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent"
                aria-hidden="true"
              />

              {/* Bottom Title & Action on Active Card */}
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-2 text-left">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-white truncate">
                    {item.title}
                  </h3>
                  {item.subtitle && (
                    <p className="text-[11.5px] sm:text-xs text-white/75 truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  )}
                </div>
                {isCenter && (
                  <span className="w-8 h-8 rounded-full btn-blue-gradient flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4 text-white" />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CoverflowGallery;

