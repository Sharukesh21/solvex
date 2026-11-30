'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';

export interface CurvedCarouselLabItem {
  id: string;
  classNum: number;
  academicLevel: string;
  name: string;
  badge: string;
  description: string;
  route: string;
  status: string;
  accentColor: string;
  metric: string;
  videoClip?: string;
  coverImage?: string;
}

interface CurvedCarouselProps {
  items: CurvedCarouselLabItem[];
  previewRenderer?: (lab: CurvedCarouselLabItem) => React.ReactNode;
}

export function CurvedCarousel({ items, previewRenderer }: CurvedCarouselProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-sm text-[var(--dp-color-ink-secondary)]">
        No experiments found for this filter.
      </div>
    );
  }

  // Pastel clay tints
  const tints = [
    'var(--dp-color-surface)',
    'var(--dp-color-surface-support)',
    'var(--dp-color-surface-compare)',
    'var(--dp-color-surface-warm)',
    'var(--dp-color-surface-cool)',
  ];

  return (
    <div className="relative w-full py-4">
      {/* ── Smooth Horizontal Scroll Track with Clay Styling ───────────────── */}
      <div
        ref={scrollContainerRef}
        tabIndex={0}
        aria-label="Experiments carousel"
        className="flex items-stretch gap-5 overflow-x-auto scroll-smooth py-6 no-scrollbar focus:outline-none"
        style={{
          scrollSnapType: 'x mandatory',
          WebkitOverflowScrolling: 'touch',
          paddingLeft: '24px',
          paddingRight: '24px',
        }}
      >
        {items.map((lab, index) => {
          const tintBg = tints[lab.classNum % tints.length];

          return (
            <motion.div
              key={lab.id}
              className="shrink-0 w-[300px] sm:w-[330px] md:w-[360px]"
              style={{ scrollSnapAlign: 'start' }}
              whileHover={{ y: -6, transition: { duration: 0.2 } }}
            >
              <Link
                href={lab.route}
                className="group relative flex flex-col h-[460px] overflow-hidden transition-all duration-200 block"
                style={{
                  borderRadius: 'var(--dp-radius-surface)',
                  background: 'var(--dp-color-surface)',
                  boxShadow:
                    '0 12px 32px -4px rgba(56,49,57,0.14), inset 2px 2px 6px rgba(255,255,255,0.75), inset -2px -2px 6px rgba(56,49,57,0.10)',
                  color: 'var(--dp-color-ink)',
                  fontFamily: 'var(--dp-typography-face)',
                }}
              >
                {/* ── TOP: Cover / Video / Preview Zone ─────────────────────────── */}
                <div
                  className="relative h-52 overflow-hidden flex items-center justify-center shrink-0"
                  style={{
                    background: '#0d1117',
                    borderRadius: 'var(--dp-radius-surface) var(--dp-radius-surface) 0 0',
                  }}
                >
                  {/* Class badge */}
                  <div
                    className="absolute top-3.5 left-3.5 px-3 py-1 text-[11px] font-bold tracking-wider uppercase z-10"
                    style={{
                      borderRadius: 'var(--dp-radius-control)',
                      background: tintBg,
                      color: 'var(--dp-color-ink)',
                      boxShadow: '0 2px 8px -2px rgba(56,49,57,0.2)',
                    }}
                  >
                    Class {lab.classNum}
                  </div>

                  {/* Status badge */}
                  <div
                    className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold z-10"
                    style={{
                      borderRadius: 'var(--dp-radius-control)',
                      background: 'var(--dp-color-surface-support)',
                      color: 'var(--dp-color-ink)',
                      boxShadow: '0 2px 8px -2px rgba(56,49,57,0.16)',
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {lab.status}
                  </div>

                  {/* Future Video Clip or Fallback Preview Graphic */}
                  {lab.videoClip ? (
                    <video
                      src={lab.videoClip}
                      poster={lab.coverImage}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : lab.coverImage ? (
                    <img
                      src={lab.coverImage}
                      alt={lab.name}
                      className="w-full h-full object-cover"
                    />
                  ) : previewRenderer ? (
                    <div className="relative w-full h-full px-5 pt-8 pb-3 flex items-center justify-center">
                      {previewRenderer(lab)}
                    </div>
                  ) : null}

                  {/* Experiment Index indicator */}
                  <div className="absolute bottom-2.5 right-3 px-2 py-0.5 text-[9px] font-bold tracking-wider text-white/70 bg-black/40 backdrop-blur-sm rounded-md">
                    Lab {index + 1}/28
                  </div>
                </div>

                {/* ── BOTTOM: Content section ──────────────────────────────────── */}
                <div className="relative flex flex-col flex-1 p-5 justify-between">
                  <div>
                    {/* Domain badge */}
                    <div className="mb-2.5">
                      <span
                        className="inline-block text-[10px] font-bold tracking-widest uppercase px-2.5 py-1"
                        style={{
                          borderRadius: 'var(--dp-radius-control)',
                          background: tintBg,
                          color: 'var(--dp-color-ink)',
                          boxShadow:
                            'inset 1px 1px 3px rgba(255,255,255,0.6), inset -1px -1px 2px rgba(56,49,57,0.08)',
                        }}
                      >
                        {lab.badge}
                      </span>
                    </div>

                    <h3
                      className="text-base font-bold leading-snug mb-1 text-[var(--dp-color-ink)] line-clamp-1"
                      title={lab.name}
                    >
                      {lab.name}
                    </h3>
                    <span
                      className="text-[11px] mb-2.5 block text-[var(--dp-color-ink-secondary)] font-medium"
                    >
                      {lab.academicLevel}
                    </span>
                    <p
                      className="text-xs leading-relaxed line-clamp-2 text-[var(--dp-color-ink-secondary)]"
                    >
                      {lab.description}
                    </p>
                  </div>

                  {/* Footer */}
                  <div
                    className="flex items-center justify-between pt-3.5 border-t border-[rgba(56,49,57,0.09)]"
                  >
                    <span
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--dp-color-ink-secondary)]"
                    >
                      <Activity className="w-3.5 h-3.5 text-[var(--dp-color-ink)]" />
                      {lab.metric}
                    </span>

                    <span
                      className="inline-flex items-center text-xs font-bold tracking-wide text-[var(--dp-color-ink)] group-hover:translate-x-0.5 transition-transform"
                    >
                      EXPLORE
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
