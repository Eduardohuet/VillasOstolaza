import { useRef, useState } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useMotionValueEvent,
  AnimatePresence,
  useReducedMotion,
  type MotionValue,
} from 'motion/react';
import { SPATIAL_ACTS, type SpatialAct } from '../data/projectData';
import { ArchitecturalImage } from './ArchitecturalImage';

interface ActLayerProps {
  act: SpatialAct;
  index: number;
  total: number;
  progress: MotionValue<number>;
  reducedMotion: boolean;
}

function ActVisualLayer({ act, index, total, progress, reducedMotion }: ActLayerProps) {
  const slice = 1 / total;
  const start = index * slice;
  const end = (index + 1) * slice;

  // Clip-path wipe reveal: diagonal/vertical architectural shutter peel
  const revealStart = Math.max(0, start - slice * 0.12);
  const revealEnd = start + slice * 0.28;

  const clipPath = useTransform(
    progress,
    index === 0 ? [0, 1] : [revealStart, revealEnd],
    index === 0
      ? ['polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)']
      : index % 2 === 1
      ? ['polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)', 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)']
      : ['polygon(0% 100%, 100% 82%, 100% 100%, 0% 100%)', 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)']
  );

  // Subtle Z-scale push through each architectural act
  const scale = useTransform(progress, [start, end], [1.08, 1.0]);
  const secondaryScale = useTransform(progress, [start, end], [1.0, 1.09]);

  // Slight darkening as the next act peels over this one
  const dimOpacity = useTransform(progress, [end - slice * 0.15, end + slice * 0.12], [0, 0.5]);

  return (
    <motion.div
      style={
        reducedMotion
          ? { zIndex: index + 1 }
          : {
              clipPath,
              zIndex: index + 1,
            }
      }
      className="absolute inset-0 overflow-hidden will-change-[clip-path]"
    >
      {act.secondaryRender ? (
        /* Acto IV — Dual Split Composition: Gym1 + Dormitorio2 around the Bamboo Patio */
        <div className="grid grid-cols-1 md:grid-cols-2 w-full h-full bg-[#0B0C0B]">
          <motion.div
            style={reducedMotion ? undefined : { scale }}
            className="relative h-full w-full overflow-hidden border-b md:border-b-0 md:border-r border-[#EAE6DF]/15 will-change-transform"
          >
            <ArchitecturalImage render={act.render} />
            <div className="absolute top-24 left-6 sm:left-10 z-10 font-mono text-[10px] tracking-[0.2em] text-[#EAE6DF]/85 uppercase bg-[#0B0C0B]/60 backdrop-blur-sm px-2.5 py-1 border border-[#EAE6DF]/15">
              01 · Gimnasio &amp; Wellness
            </div>
          </motion.div>
          <motion.div
            style={reducedMotion ? undefined : { scale: secondaryScale }}
            className="relative h-full w-full overflow-hidden will-change-transform"
          >
            <ArchitecturalImage render={act.secondaryRender} />
            <div className="absolute top-24 right-6 sm:right-20 z-10 font-mono text-[10px] tracking-[0.2em] text-[#EAE6DF]/85 uppercase bg-[#0B0C0B]/60 backdrop-blur-sm px-2.5 py-1 border border-[#EAE6DF]/15">
              02 · Dormitorio Patio Bambú
            </div>
          </motion.div>
        </div>
      ) : (
        <motion.div
          style={reducedMotion ? undefined : { scale }}
          className="w-full h-full will-change-transform"
        >
          <ArchitecturalImage render={act.render} />
        </motion.div>
      )}

      {/* Editorial contrast scrim ensuring 4.5:1+ legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C0B]/92 via-[#0B0C0B]/30 to-[#0B0C0B]/55" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0C0B]/75 via-transparent to-transparent" />

      {/* Transition dim veil as next layer rises */}
      {!reducedMotion && (
        <motion.div
          style={{ opacity: dimOpacity }}
          className="pointer-events-none absolute inset-0 bg-[#0B0C0B]"
        />
      )}
    </motion.div>
  );
}

export function SpatialScrollJourney() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 115,
    damping: 26,
    mass: 0.3,
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = Math.min(SPATIAL_ACTS.length - 1, Math.max(0, Math.floor(latest * SPATIAL_ACTS.length)));
    if (idx !== activeIndex) {
      setActiveIndex(idx);
    }
  });

  const jumpToAct = (idx: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const scrollableHeight = el.offsetHeight - window.innerHeight;
    const targetFraction = (idx + 0.35) / SPATIAL_ACTS.length;
    window.scrollTo({
      top: sectionTop + scrollableHeight * targetFraction,
      behavior: 'smooth',
    });
  };

  const currentAct = SPATIAL_ACTS[activeIndex];

  return (
    <section
      id="recorrido"
      ref={containerRef}
      className="relative h-[450vh] bg-[#0B0C0B]"
      aria-label="Recorrido Espacial por Cotas"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Stacked Scroll-Scrubbed Visual Layers */}
        <div className="absolute inset-0">
          {SPATIAL_ACTS.map((act, idx) => (
            <ActVisualLayer
              key={act.id}
              act={act}
              index={idx}
              total={SPATIAL_ACTS.length}
              progress={smoothProgress}
              reducedMotion={prefersReducedMotion}
            />
          ))}
        </div>

        {/* Floating Technical Architectural HUD Overlay */}
        <div className="relative z-20 h-full max-w-[1440px] mx-auto px-6 sm:px-12 pt-24 pb-8 flex flex-col justify-between pointer-events-none">
          {/* Top-left Act Telemetry */}
          <div className="flex items-start justify-between gap-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentAct.id + '-top'}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#EAE6DF]/90"
              >
                <span className="text-[#B89B72]">{currentAct.roman}</span>
                <span aria-hidden="true" className="mx-2.5 text-[#EAE6DF]/35">
                  ·
                </span>
                <span className="tabular-nums">{currentAct.cota}</span>
                <span aria-hidden="true" className="mx-2.5 text-[#EAE6DF]/35">
                  ·
                </span>
                <span>{currentAct.chapter}</span>
              </motion.div>
            </AnimatePresence>

            <div className="hidden sm:block font-mono text-[11px] tracking-[0.18em] text-[#9D988F] tabular-nums uppercase pr-14">
              {String(activeIndex + 1).padStart(2, '0')} / {String(SPATIAL_ACTS.length).padStart(2, '0')}
            </div>
          </div>

          {/* Bottom Storytelling Copy + Technical Spec Block */}
          <div className="mt-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-6">
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentAct.id + '-copy'}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                  <h2 className="font-serif text-[clamp(2.1rem,4.6vw,4.2rem)] font-light leading-[1.04] text-[#EAE6DF]">
                    {currentAct.headline}
                  </h2>
                  <p className="mt-4 max-w-xl text-sm sm:text-base text-[#EAE6DF]/80 font-light leading-relaxed">
                    {currentAct.subtitle}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Technical Floating Spec Readout */}
            <div className="lg:col-span-5 lg:pr-14">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentAct.id + '-spec'}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="border-t border-[#EAE6DF]/20 pt-4 grid grid-cols-2 gap-4"
                >
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.18em] text-[#B89B72] uppercase">
                      {currentAct.specLabel}
                    </p>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#EAE6DF]/90 font-light">
                      {currentAct.specValue}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.18em] text-[#9D988F] uppercase">
                      Orientación &amp; Nivel
                    </p>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#EAE6DF]/90 font-light">
                      {currentAct.orientation}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Interactive 5-Act Elevation Stepper */}
          <div className="pointer-events-auto border-t border-[#EAE6DF]/15 pt-4 flex items-center justify-between gap-2 sm:gap-4 overflow-x-auto lg:pr-14">
            {SPATIAL_ACTS.map((act, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => jumpToAct(idx)}
                  className={`group flex-1 min-w-[110px] text-left py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B89B72] ${
                    isActive ? 'text-[#EAE6DF]' : 'text-[#9D988F] hover:text-[#EAE6DF]/85'
                  }`}
                >
                  <div className="h-[1.5px] w-full bg-[#EAE6DF]/15 mb-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        idx < activeIndex
                          ? 'w-full bg-[#B89B72]/60'
                          : isActive
                          ? 'w-full bg-[#B89B72]'
                          : 'w-0 bg-[#EAE6DF]'
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] uppercase whitespace-nowrap">
                    <span>{act.cota}</span>
                    <span className="hidden md:inline text-[9px] opacity-80">{act.chapter}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
