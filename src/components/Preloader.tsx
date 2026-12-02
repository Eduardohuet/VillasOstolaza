import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { PROJECT_COORDS_DMS } from '../data/projectData';

interface PreloaderProps {
  onComplete: () => void;
}

export function Preloader({ onComplete }: PreloaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    const duration = 1450; // 1.45s count + 0.45s clip-path reveal ≈ 1.85s total
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      // Architectural ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setIsLeaving(true);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {!isLeaving && (
        <motion.div
          key="ostolaza-preloader"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{
            clipPath: 'inset(0% 0% 100% 0%)',
            transition: { duration: 0.65, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-50 bg-[var(--bg-primary)] flex flex-col justify-between p-6 sm:p-10 md:p-14 select-none overflow-hidden"
          aria-label="Cargando Villas Ostolaza"
        >
          {/* Subtle architectural blueprint grid */}
          <div className="pointer-events-none absolute inset-0 arch-grid-bg opacity-60" />

          {/* Top line */}
          <div className="relative z-10 flex items-center justify-between font-mono text-[11px] tracking-[0.22em] text-[var(--text-muted)] uppercase">
            <span>VILLAS OSTOLAZA</span>
            <span className="hidden sm:inline">{PROJECT_COORDS_DMS}</span>
            <span>IGUELDO 84</span>
          </div>

          {/* Center SVG architectural elevation trace of the twin stepped villas */}
          <div className="relative z-10 flex flex-col items-center justify-center my-auto w-full max-w-2xl mx-auto">
            <svg
              viewBox="0 0 640 260"
              className="w-full max-w-[540px] h-auto"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Terrain slope & base datum line */}
              <motion.path
                d="M 24 226 L 616 226"
                stroke="var(--border-strong)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Massive stone masonry plinth (basamento) */}
              <motion.path
                d="M 76 226 L 76 138 L 538 138 L 538 176 L 584 176 L 584 226"
                stroke="var(--text-primary)"
                strokeWidth="1.25"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.05, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Left Villa upper cantilevered volume */}
              <motion.path
                d="M 106 138 L 106 72 L 222 72 L 222 60 L 284 60 L 284 138"
                stroke="var(--text-primary)"
                strokeWidth="1.25"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.0, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Right Villa elevated upper volume */}
              <motion.path
                d="M 316 138 L 316 54 L 444 54 L 444 42 L 508 42 L 508 138"
                stroke="var(--text-primary)"
                strokeWidth="1.25"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.0, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Infinity pool glazed ledges (bronze accent) */}
              <motion.path
                d="M 76 138 L 136 138 L 136 154 L 76 154 M 256 138 L 326 138 L 326 154 L 256 154"
                stroke="var(--accent)"
                strokeWidth="1.35"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.85, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Upper terrace glazing frames & recessed woodwork */}
              <motion.path
                d="M 118 84 L 210 84 L 210 112 L 118 112 Z M 330 68 L 432 68 L 432 104 L 330 104 Z"
                stroke="var(--accent)"
                strokeOpacity="0.75"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.75, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Garage entrance portal at 0m */}
              <motion.path
                d="M 284 226 L 284 184 L 392 184 L 392 226"
                stroke="var(--accent)"
                strokeWidth="1.2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, delay: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* Elevation callout hairlines */}
              <motion.path
                d="M 540 42 L 598 42 M 540 138 L 598 138 M 584 226 L 598 226"
                stroke="var(--text-muted)"
                strokeOpacity="0.55"
                strokeWidth="0.75"
                strokeDasharray="3 3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, delay: 0.8 }}
              />
              <text
                x="604"
                y="45"
                fill="var(--text-muted)"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                +18m
              </text>
              <text
                x="604"
                y="141"
                fill="var(--accent)"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                +12m
              </text>
              <text
                x="604"
                y="229"
                fill="var(--text-muted)"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                0m
              </text>
            </svg>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-8 text-center"
            >
              <p className="font-serif text-2xl sm:text-3xl tracking-[0.22em] text-[var(--text-primary)] font-light uppercase">
                Villas Ostolaza
              </p>
              <p className="mt-2 font-mono text-[10px] sm:text-[11px] tracking-[0.24em] text-[var(--text-muted)] uppercase">
                Donostia–San Sebastián · Rocalisa Homes
              </p>
            </motion.div>
          </div>

          {/* Bottom progress bar & tabular counter */}
          <div className="relative z-10 flex items-end justify-between gap-6">
            <div className="flex-1 max-w-md">
              <div className="h-[1px] w-full bg-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-[width] duration-75 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2.5 font-mono text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                Alzado Sur · Escala 1:100
              </p>
            </div>
            <div className="font-mono text-3xl sm:text-4xl font-light text-[var(--text-primary)] tabular-nums tracking-tight">
              {String(progress).padStart(3, '0')}
              <span className="text-sm text-[var(--accent)] ml-1">%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
