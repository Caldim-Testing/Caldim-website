"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Handshake,
  Landmark,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  SquareArrowOutUpRight,
  Star,
  X,
} from "lucide-react";
import "./EventAnnouncementDialog.css";

export const EVENT_DIALOG_STORAGE_KEY = "caldim_event_dialog_seen";

// In-memory fallback if sessionStorage is unavailable
let hasShownEventDialogInMemory = false;

interface EventInfoConfig {
  eyebrow: string;
  headlineLine1: string;
  headlineLine2: string;
  supportingHeading: string;
  description: string;
  date: string;
  venue: string;
  boothNumber: string;
  boothSize: string;
  mapSectionTitle: string;
  exploreLabel: string;
  mapImageSrc: string;
  mapImageAlt: string;
  mapHighlights: { code: string; text: string }[];
  closingLine: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
}

const CODISSIA_GOOGLE_MAPS_URL =
  "https://www.google.com/maps/place/CODISSIA+Hall+B/@11.0424523,77.0247883,18z/data=!4m6!3m5!1s0x3ba857ec461cbc93:0xa5e348e9b35d5c08!8m2!3d11.0424508!4d77.02552!16s%2Fg%2F11fy92npr6";

// Verified PSG Technology & Innovation Expo 2026 event details & Booth B45 floor plan
const PSG_EXPO_EVENT_CONFIG: EventInfoConfig = {
  eyebrow: "EVENT INVITATION · 2026",
  headlineLine1: "Ideas that engineer",
  headlineLine2: "a better future.",
  supportingHeading: "Meet CALDIM at PSG Technology & Innovation Expo 2026",
  description:
    "Discover engineering solutions, business software and AI-powered technologies designed to transform modern businesses.",
  date: "9 December – 13 December 2026",
  venue: "CODISSIA Hall B, Coimbatore",
  boothNumber: "B45",
  boothSize: "5 × 3",
  mapSectionTitle: "Exhibition Floor Plan",
  exploreLabel: "Explore Floor Plan",
  mapImageSrc: "/images/psg_expo/CALDIM_B4__Floor_Plan.png",
  mapImageAlt:
    "PSG Technology & Innovation Expo 2026 exhibition floor plan with CALDIM Booth B45 highlighted in blue",
  mapHighlights: [
    { code: "Booth", text: "B45" },
    { code: "Highlight", text: "Blue boundary and CALDIM | B45 label" },
    { code: "Size", text: "5 × 3 exhibition booth footprint" },
  ],
  closingLine: "We look forward to meeting you!",
  primaryCtaLabel: "Explore CALDIM Solutions",
  primaryCtaHref: "/products",
  secondaryCtaLabel: "Get Venue Directions",
  secondaryCtaHref: CODISSIA_GOOGLE_MAPS_URL,
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;
const ZOOM_STEP = 0.35;
const REFINED_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Independent Split-Screen Event Announcement Dialog for the homepage.
 * - Opens after a short delay once any splash curtain finishes
 * - Shows at most once per browser session (sessionStorage + memory fallback)
 * - Embeds the exact PSG Expo floor plan with an interactive lightbox zoom viewer
 * - Locks body scroll only while open and restores it cleanly on dismissal
 */
export const EventAnnouncementDialog: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  // Enlarged floor-plan zoom & pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const mapTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mapCloseButtonRef = useRef<HTMLButtonElement | null>(null);
  const mapStageRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  const markSeen = useCallback(() => {
    hasShownEventDialogInMemory = true;
    try {
      window.sessionStorage.setItem(EVENT_DIALOG_STORAGE_KEY, "1");
    } catch {
      // Safe fallback when sessionStorage is restricted
    }
  }, []);

  const resetMapTransform = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const applyZoom = useCallback((nextZoom: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (clamped <= 1) {
      setPan({ x: 0, y: 0 });
    }
  }, []);

  const openMapViewer = useCallback(() => {
    resetMapTransform();
    setIsMapOpen(true);
  }, [resetMapTransform]);

  const closeMapViewer = useCallback(() => {
    setIsMapOpen(false);
    resetMapTransform();
    window.setTimeout(() => {
      mapTriggerRef.current?.focus();
    }, 30);
  }, [resetMapTransform]);

  const handleClose = useCallback(() => {
    markSeen();
    setIsMapOpen(false);
    resetMapTransform();
    setIsOpen(false);
    window.setTimeout(() => {
      previousFocusRef.current?.focus?.();
    }, 40);
  }, [markSeen, resetMapTransform]);

  // Show once per browser session on homepage after short delay (waiting for splash if active)
  useEffect(() => {
    if (typeof window === "undefined") return;

    let alreadySeen = hasShownEventDialogInMemory;
    try {
      if (window.sessionStorage.getItem(EVENT_DIALOG_STORAGE_KEY) === "1") {
        alreadySeen = true;
      }
    } catch {
      // Ignore storage access errors
    }

    if (alreadySeen) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let openTimer: number | null = null;
    let splashObserver: MutationObserver | null = null;

    const scheduleOpen = (delayMs: number) => {
      if (openTimer !== null) window.clearTimeout(openTimer);
      openTimer = window.setTimeout(() => {
        if (cancelled) return;
        markSeen();
        previousFocusRef.current = document.activeElement as HTMLElement | null;
        setIsOpen(true);
      }, delayMs);
    };

    const splashState = document.documentElement.getAttribute("data-caldim-splash");
    if (!splashState) {
      scheduleOpen(reduced ? 300 : 900);
    } else {
      splashObserver = new MutationObserver(() => {
        if (!document.documentElement.hasAttribute("data-caldim-splash")) {
          splashObserver?.disconnect();
          splashObserver = null;
          scheduleOpen(reduced ? 300 : 750);
        }
      });
      splashObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-caldim-splash"],
      });
    }

    return () => {
      cancelled = true;
      if (openTimer !== null) window.clearTimeout(openTimer);
      splashObserver?.disconnect();
    };
  }, [markSeen]);

  // Lock background scroll strictly while open & restore immediately on dismiss
  useEffect(() => {
    if (!isOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [isOpen]);

  // Escape key hierarchy & initial focus management
  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = window.setTimeout(() => {
      if (isMapOpen) {
        mapCloseButtonRef.current?.focus();
      } else {
        closeButtonRef.current?.focus();
      }
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (isMapOpen) {
          closeMapViewer();
        } else {
          handleClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isMapOpen, closeMapViewer, handleClose]);

  // Native non-passive wheel listener for smooth desktop zoom inside the map viewer
  useEffect(() => {
    const stage = mapStageRef.current;
    if (!isMapOpen || !stage) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const direction = e.deltaY < 0 ? 1 : -1;
      setZoom((prev) => {
        const next = Math.min(
          MAX_ZOOM,
          Math.max(MIN_ZOOM, Number((prev + direction * 0.25).toFixed(2)))
        );
        if (next <= 1) {
          setPan({ x: 0, y: 0 });
        }
        return next;
      });
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [isMapOpen]);

  const handleMouseDownPan = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragOriginRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleMouseMovePan = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOriginRef.current) return;
    const dx = e.clientX - dragOriginRef.current.x;
    const dy = e.clientY - dragOriginRef.current.y;
    setPan({ x: dragOriginRef.current.panX + dx, y: dragOriginRef.current.panY + dy });
  };

  const handleMouseUpPan = () => {
    setIsDragging(false);
    dragOriginRef.current = null;
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      pinchStartDistRef.current = getTouchDistance(e.touches);
      pinchStartZoomRef.current = zoom;
      dragOriginRef.current = null;
    } else if (e.touches.length === 1 && zoom > 1) {
      dragOriginRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dist = getTouchDistance(e.touches);
      const scaleRatio = dist / pinchStartDistRef.current;
      applyZoom(pinchStartZoomRef.current * scaleRatio);
    } else if (e.touches.length === 1 && zoom > 1 && dragOriginRef.current) {
      const dx = e.touches[0].clientX - dragOriginRef.current.x;
      const dy = e.touches[0].clientY - dragOriginRef.current.y;
      setPan({ x: dragOriginRef.current.panX + dx, y: dragOriginRef.current.panY + dy });
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
    dragOriginRef.current = null;
  };

  // Animation reveal helper (respects prefers-reduced-motion)
  const reveal = (delay: number, yOffset = 8) =>
    shouldReduceMotion
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1, transition: { duration: 0.16 } },
        }
      : {
          initial: { opacity: 0, y: yOffset },
          animate: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.45, delay, ease: REFINED_EASE },
          },
        };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="caldim-event-backdrop"
            id="caldim-event-dialog-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: shouldReduceMotion ? 0.12 : 0.35, ease: "easeOut" } }}
            exit={{ opacity: 0, transition: { duration: shouldReduceMotion ? 0.1 : 0.22, ease: "easeOut" } }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !isMapOpen) {
                handleClose();
              }
            }}
            className="caldim-event-backdrop"
          >
            <motion.div
              key="caldim-event-dialog"
              id="caldim-event-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="caldim-event-dialog-title"
              aria-describedby="caldim-event-dialog-desc"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 14 }}
              animate={
                shouldReduceMotion
                  ? { opacity: 1, transition: { duration: 0.16 } }
                  : {
                      opacity: 1,
                      scale: 1,
                      y: 0,
                      transition: { duration: 0.58, ease: REFINED_EASE },
                    }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0.12 } }
                  : {
                      opacity: 0,
                      scale: 0.97,
                      y: 6,
                      transition: { duration: 0.22, ease: "easeOut" },
                    }
              }
              className="caldim-event-dialog"
            >
              {/* ── SWISS ARCHITECTURAL GEOMETRIC BACKGROUND LAYERS ── */}
              <div className="caldim-event-arch-bg" aria-hidden="true">
                <svg
                  viewBox="0 0 1160 700"
                  preserveAspectRatio="none"
                  className="w-full h-full"
                >
                  <defs>
                    <linearGradient id="caldim-swiss-sky-a" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#DCEAFF" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#EDF4FF" stopOpacity="0.3" />
                    </linearGradient>
                    <linearGradient id="caldim-swiss-sky-b" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#EDF4FF" stopOpacity="0.9" />
                      <stop offset="100%" stopColor="#DCEAFF" stopOpacity="0.55" />
                    </linearGradient>
                    <pattern id="caldim-tech-dots" width="12" height="12" patternUnits="userSpaceOnUse">
                      <circle cx="2" cy="2" r="1.15" fill="#27313A" fillOpacity="0.11" />
                    </pattern>
                    <clipPath id="caldim-globe-clip">
                      <circle cx="430" cy="185" r="138" />
                    </clipPath>
                  </defs>

                  {/* Top-left Midnight Slate diagonal geometric corner facet */}
                  <polygon points="0,0 94,0 0,72" fill="#27313A" />

                  {/* Layered diagonal architectural planes across left panel */}
                  <polygon points="0,72 94,0 290,0 0,255" fill="url(#caldim-swiss-sky-a)" opacity="0.65" />
                  <polygon points="0,410 475,0 530,0 530,190 120,585 0,585" fill="url(#caldim-swiss-sky-b)" opacity="0.7" />
                  <polygon points="180,660 530,315 530,660" fill="#DCEAFF" opacity="0.45" />

                  {/* Subtle dotted technical globe pattern in upper-right of left panel */}
                  <g clipPath="url(#caldim-globe-clip)">
                    <rect x="285" y="40" width="290" height="290" fill="url(#caldim-tech-dots)" />
                    <circle cx="430" cy="185" r="136" fill="none" stroke="#2563EB" strokeOpacity="0.1" strokeWidth="1" />
                    <ellipse cx="430" cy="185" rx="76" ry="136" fill="none" stroke="#2563EB" strokeOpacity="0.08" strokeWidth="1" />
                    <line x1="292" y1="185" x2="568" y2="185" stroke="#2563EB" strokeOpacity="0.08" strokeWidth="1" />
                  </g>

                  {/* Right panel subtle diagonal light-blue architectural facets */}
                  <polygon points="940,0 1160,0 1160,210" fill="#DCEAFF" opacity="0.5" />
                  <polygon points="520,660 1160,360 1160,660" fill="#EDF4FF" opacity="0.55" />
                </svg>
              </div>

              {/* Floating circular close button */}
              <button
                ref={closeButtonRef}
                id="caldim-event-dialog-close"
                type="button"
                onClick={handleClose}
                aria-label="Close event invitation"
                className="caldim-event-close-btn"
              >
                <X size={16} strokeWidth={1.85} aria-hidden="true" />
              </button>

              {/* ── MAIN ASYMMETRIC SPLIT-SCREEN EXHIBITION BODY ── */}
              <div className="caldim-event-split-body">
                {/* ── LEFT PANEL: SWISS EDITORIAL INVITATION (~44%) ── */}
                <div className="caldim-event-left">
                  <div>
                    {/* 1. Header: Existing CALDIM Identity + Event Invitation Badge */}
                    <motion.div
                      {...reveal(0.06, 4)}
                      className="flex flex-wrap items-center justify-between gap-2.5 mb-5 pr-11 md:pr-0"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#17191C] border border-[#27313A] flex items-center justify-center shrink-0 shadow-2xs">
                          <Image
                            src="/logo/image.png"
                            alt="CALDIM Emblem"
                            width={20}
                            height={14}
                            className="w-auto h-3.5 object-contain"
                            priority
                          />
                        </div>
                        <span className="font-display text-xs font-extrabold tracking-[0.22em] uppercase text-[#17191C] leading-none">
                          CALDIM
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border border-[#DCEAFF] shadow-2xs font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[#27313A] leading-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
                        <span>{PSG_EXPO_EVENT_CONFIG.eyebrow}</span>
                      </span>
                    </motion.div>

                    {/* 2. Large Headline with Exact Reference Emphasis on "better" */}
                    <div className="mb-3.5 pr-2 md:pr-0">
                      <div className="overflow-hidden pb-1 -mb-1">
                        <motion.h2
                          id="caldim-event-dialog-title"
                          {...reveal(0.12, 18)}
                          className="font-display text-[26px] sm:text-[31px] lg:text-[34px] font-extrabold text-[#17191C] tracking-[-0.03em] leading-[1.09]"
                        >
                          {PSG_EXPO_EVENT_CONFIG.headlineLine1}
                          <br />
                          <span className="text-[#17191C]">
                            a <span className="text-[#2563EB]">better</span> future.
                          </span>
                        </motion.h2>
                      </div>
                      <motion.div
                        {...reveal(0.18, 4)}
                        className="w-10 h-[3px] rounded-full bg-[#2563EB] mt-3"
                        aria-hidden="true"
                      />
                    </div>

                    {/* 3. Event Introduction & Description */}
                    <motion.div {...reveal(0.22, 8)} className="space-y-1.5 mb-5">
                      <h3 className="font-display text-[14.5px] lg:text-[15.5px] font-bold text-[#27313A] tracking-tight leading-snug">
                        {PSG_EXPO_EVENT_CONFIG.supportingHeading}
                      </h3>
                      <p
                        id="caldim-event-dialog-desc"
                        className="font-sans text-[13px] sm:text-[13.5px] text-[#56616D] leading-[1.58] max-w-[42ch] font-normal"
                      >
                        {PSG_EXPO_EVENT_CONFIG.description}
                      </p>
                    </motion.div>

                    {/* 4. Floating Horizontal Event Details Card (Dates | Venue) */}
                    <motion.div
                      {...reveal(0.28, 6)}
                      aria-label="Event dates and venue"
                      className="caldim-event-info-card grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#D9E2EE]"
                    >
                      <div className="px-3.5 py-3 flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-[#EDF4FF] border border-[#DCEAFF] text-[#2563EB] flex items-center justify-center shrink-0">
                          <Calendar size={14} strokeWidth={1.85} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <span className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#56616D] leading-none">
                            Event Dates
                          </span>
                          <span className="block font-sans text-[12px] font-semibold text-[#17191C] leading-snug mt-1">
                            {PSG_EXPO_EVENT_CONFIG.date}
                          </span>
                        </div>
                      </div>

                      <div className="px-3.5 py-3 flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-[#EDF4FF] border border-[#DCEAFF] text-[#2563EB] flex items-center justify-center shrink-0">
                          <MapPin size={14} strokeWidth={1.85} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <span className="block font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#56616D] leading-none">
                            Venue
                          </span>
                          <span className="block font-sans text-[12px] font-semibold text-[#17191C] leading-snug mt-1">
                            {PSG_EXPO_EVENT_CONFIG.venue}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* 5. Distinctive Dark Architectural Exhibition Stall Banner (B45 & 5 × 3) */}
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.985 }}
                    animate={
                      shouldReduceMotion
                        ? { opacity: 1, transition: { duration: 0.16 } }
                        : {
                            opacity: 1,
                            y: 0,
                            scale: 1,
                            transition: { duration: 0.45, delay: 0.4, ease: REFINED_EASE },
                          }
                    }
                    className="caldim-event-stall-banner"
                  >
                    {/* Right diagonal architectural engineering imagery accent */}
                    <div className="caldim-event-stall-photo-wrap" aria-hidden="true">
                      <Image
                        src="/images/our%20work/UI/Engineering%20%26%20Infrastructure.png"
                        alt=""
                        fill
                        sizes="(max-width: 768px) 50vw, 240px"
                        className="object-cover object-center opacity-50 grayscale contrast-115"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(110deg, rgba(23, 25, 28, 0.92) 0%, rgba(39, 49, 58, 0.52) 48%, rgba(37, 99, 235, 0.25) 100%)",
                        }}
                      />
                    </div>

                    <div className="relative z-10 px-4 py-4 sm:px-5 sm:py-4 max-w-[78%]">
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.15em] text-[#DCEAFF] mb-2">
                        Exhibition Stall Location
                      </div>

                      <div className="flex items-center gap-4">
                        <div>
                          <span className="sr-only">CALDIM Booth</span>
                          <span className="block font-display text-3xl sm:text-[34px] font-extrabold text-white tracking-tight leading-none tabular-nums">
                            {PSG_EXPO_EVENT_CONFIG.boothNumber}
                          </span>
                        </div>

                        <div className="h-9 w-px bg-white/25 shrink-0" aria-hidden="true" />

                        <div>
                          <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#DCEAFF]/85 leading-none">
                            Booth Size
                          </span>
                          <span className="block font-display text-xl sm:text-[23px] font-bold text-[#FFFFFF] tracking-tight leading-none mt-1.5 tabular-nums">
                            {PSG_EXPO_EVENT_CONFIG.boothSize}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* ── RIGHT PANEL: EXHIBITION FLOOR-PLAN FOCUS (~56%) ── */}
                <div className="caldim-event-right">
                  {/* Bottom-right subtle Midnight Slate geometric corner accent */}
                  <div
                    aria-hidden="true"
                    className="hidden md:block absolute bottom-0 right-0 w-10 h-10 pointer-events-none"
                    style={{
                      background: "#27313A",
                      clipPath: "polygon(100% 0, 100% 100%, 0 100%)",
                    }}
                  />

                  {/* Floor-Plan Header & Explore Action */}
                  <motion.div
                    {...reveal(0.18, 6)}
                    className="caldim-event-map-header flex flex-wrap items-center justify-between gap-2.5 md:pr-11"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[#EDF4FF] border border-[#DCEAFF] text-[#27313A] flex items-center justify-center shrink-0">
                        <Layers size={16} strokeWidth={1.9} aria-hidden="true" />
                      </span>
                      <div>
                        <div className="font-display text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.06em] text-[#17191C] leading-tight">
                          {PSG_EXPO_EVENT_CONFIG.mapSectionTitle}
                        </div>
                        <div className="font-sans text-[12px] text-[#56616D] font-medium mt-0.5">
                          Booth {PSG_EXPO_EVENT_CONFIG.boothNumber} · Size{" "}
                          {PSG_EXPO_EVENT_CONFIG.boothSize}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={openMapViewer}
                      className="caldim-event-explore-btn"
                    >
                      <SquareArrowOutUpRight size={13} strokeWidth={2} className="text-[#2563EB]" aria-hidden="true" />
                      <span>{PSG_EXPO_EVENT_CONFIG.exploreLabel}</span>
                      <ArrowRight
                        size={13}
                        strokeWidth={2}
                        className="caldim-event-explore-arrow text-[#27313A]"
                        aria-hidden="true"
                      />
                    </button>
                  </motion.div>

                  {/* Large White Framed Floor-Plan Container (Exact Original Asset & CALDIM | B45 Marker Preserved) */}
                  <motion.div
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            scale: 0.985,
                            clipPath: "inset(3% 0% 3% 0% round 16px)",
                          }
                    }
                    animate={
                      shouldReduceMotion
                        ? { opacity: 1, transition: { duration: 0.16 } }
                        : {
                            opacity: 1,
                            scale: 1,
                            clipPath: "inset(0% 0% 0% 0% round 16px)",
                            transition: { duration: 0.54, delay: 0.22, ease: REFINED_EASE },
                          }
                    }
                  >
                    <button
                      ref={mapTriggerRef}
                      id="caldim-event-map-trigger"
                      type="button"
                      onClick={openMapViewer}
                      aria-label="Explore enlarged exhibition floor plan and zoom to inspect Booth B45"
                      className="caldim-event-map-trigger group"
                    >
                      <img
                        id="caldim-event-map-image"
                        src={PSG_EXPO_EVENT_CONFIG.mapImageSrc}
                        alt={PSG_EXPO_EVENT_CONFIG.mapImageAlt}
                        className="caldim-event-map-preview select-none"
                      />
                    </button>
                  </motion.div>

                  {/* Three Elevated Information Cards Below Floor Plan */}
                  <motion.div
                    {...reveal(0.36, 6)}
                    aria-label="Floor plan key information"
                    className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                  >
                    {PSG_EXPO_EVENT_CONFIG.mapHighlights.map((item, idx) => {
                      const CardIcon = idx === 0 ? Landmark : idx === 1 ? Star : Maximize2;
                      return (
                        <div key={item.code} className="caldim-event-metric-card">
                          <span className="w-7 h-7 lg:w-8 lg:h-8 rounded-lg bg-[#EDF4FF] border border-[#DCEAFF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                            <CardIcon size={14} strokeWidth={1.85} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#56616D]">
                              {item.code}
                            </span>
                            <span
                              className={`block font-sans leading-snug mt-0.5 ${
                                idx === 0
                                  ? "text-sm font-extrabold text-[#17191C]"
                                  : "text-[11.5px] font-medium text-[#27313A]"
                              }`}
                            >
                              {item.text}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                </div>
              </div>

              {/* ── REFINED WHITE FOOTER WITH SUBTLE GEOMETRIC BLUE ACCENT ── */}
              <div className="caldim-event-footer">
                <svg
                  viewBox="0 0 1160 64"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <polygon points="0,64 260,64 430,0 180,0" fill="#EDF4FF" opacity="0.85" />
                  <polygon points="260,64 480,64 620,0 430,0" fill="#DCEAFF" opacity="0.55" />
                </svg>

                <p className="relative z-10 inline-flex items-center gap-2 font-sans text-xs sm:text-[13.5px] font-semibold text-[#27313A]">
                  <Handshake size={17} strokeWidth={1.85} className="text-[#2563EB] shrink-0" aria-hidden="true" />
                  <span>{PSG_EXPO_EVENT_CONFIG.closingLine}</span>
                </p>

                <div className="relative z-10 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                  <a
                    id="caldim-event-venue-directions"
                    href={PSG_EXPO_EVENT_CONFIG.secondaryCtaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Get Venue Directions to CODISSIA Hall B, Coimbatore on Google Maps"
                    className="caldim-event-btn-secondary w-full sm:w-auto"
                  >
                    <MapPin size={14} strokeWidth={2} className="text-[#2563EB] shrink-0" aria-hidden="true" />
                    <span>{PSG_EXPO_EVENT_CONFIG.secondaryCtaLabel}</span>
                    <ChevronRight
                      size={14}
                      strokeWidth={2}
                      className="caldim-event-btn-secondary-icon text-[#56616D]"
                      aria-hidden="true"
                    />
                  </a>

                  <Link
                    id="caldim-event-dialog-cta"
                    href={PSG_EXPO_EVENT_CONFIG.primaryCtaHref}
                    onClick={handleClose}
                    className="caldim-event-btn-primary w-full sm:w-auto"
                  >
                    <span>{PSG_EXPO_EVENT_CONFIG.primaryCtaLabel}</span>
                    <ChevronRight
                      size={15}
                      strokeWidth={2.2}
                      className="caldim-event-btn-primary-arrow"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── ISOLATED ENLARGED INTERACTIVE FLOOR-PLAN LIGHTBOX VIEWER ── */}
      <AnimatePresence>
        {isMapOpen && (
          <motion.div
            key="caldim-map-viewer"
            id="caldim-event-map-viewer"
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged PSG Exhibition Floor Plan Viewer"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: shouldReduceMotion ? 0.12 : 0.22, ease: "easeOut" },
            }}
            exit={{
              opacity: 0,
              transition: { duration: shouldReduceMotion ? 0.1 : 0.16, ease: "easeOut" },
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) {
                closeMapViewer();
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="caldim-map-viewer-overlay"
          >
            {/* Viewer Control Bar */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#17191C] border-b border-white/10 text-white shrink-0">
              <div className="min-w-0">
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#DCEAFF] truncate">
                  Booth {PSG_EXPO_EVENT_CONFIG.boothNumber} · Size{" "}
                  {PSG_EXPO_EVENT_CONFIG.boothSize}
                </div>
                <div className="font-sans text-xs sm:text-sm font-medium text-white truncate">
                  {PSG_EXPO_EVENT_CONFIG.venue} — Exhibition Floor Plan
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  id="caldim-map-zoom-out"
                  type="button"
                  onClick={() => applyZoom(zoom - ZOOM_STEP)}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Zoom out floor plan"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:pointer-events-none text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Minus size={15} aria-hidden="true" />
                </button>
                <span
                  id="caldim-map-zoom-level"
                  className="font-mono text-xs text-white/90 min-w-[46px] text-center tabular-nums"
                >
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  id="caldim-map-zoom-in"
                  type="button"
                  onClick={() => applyZoom(zoom + ZOOM_STEP)}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Zoom in floor plan"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:pointer-events-none text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
                <button
                  id="caldim-map-zoom-reset"
                  type="button"
                  onClick={resetMapTransform}
                  disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
                  aria-label="Reset floor plan zoom"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:pointer-events-none text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                </button>
                <button
                  ref={mapCloseButtonRef}
                  id="caldim-map-viewer-close"
                  type="button"
                  onClick={closeMapViewer}
                  aria-label="Close floor plan viewer"
                  className="ml-1 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-white text-[#17191C] hover:bg-[#EDF4FF] font-sans text-xs font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X size={14} aria-hidden="true" />
                  <span className="hidden sm:inline">Close</span>
                </button>
              </div>
            </div>

            {/* Interactive Zoomable Floor-Plan Viewport */}
            <div
              ref={mapStageRef}
              onMouseDown={(e) => {
                if (e.target === e.currentTarget && zoom <= 1) {
                  closeMapViewer();
                  return;
                }
                handleMouseDownPan(e);
              }}
              onMouseMove={handleMouseMovePan}
              onMouseUp={handleMouseUpPan}
              onMouseLeave={handleMouseUpPan}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className={`caldim-map-viewer-stage ${
                zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
              }`}
            >
              <motion.div
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, transition: { duration: 0.25, ease: REFINED_EASE } }
                }
                className="caldim-map-viewer-frame"
              >
                <img
                  id="caldim-event-map-viewer-image"
                  src={PSG_EXPO_EVENT_CONFIG.mapImageSrc}
                  alt={PSG_EXPO_EVENT_CONFIG.mapImageAlt}
                  draggable={false}
                  onDoubleClick={() => applyZoom(zoom > 1 ? 1 : 2)}
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                    transition:
                      isDragging || shouldReduceMotion ? "none" : "transform 160ms ease-out",
                  }}
                  className="caldim-map-viewer-img"
                />
              </motion.div>
            </div>

            <div className="px-4 py-2 text-center bg-[#17191C] border-t border-white/10 font-mono text-[11px] text-[#D6D6D6]">
              Scroll wheel, pinch, or use +/- controls to zoom · Drag to pan when zoomed · Press Esc to return to invitation
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default EventAnnouncementDialog;
