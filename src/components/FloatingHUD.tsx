import { useState } from 'react';
import { motion, useScroll, useSpring, useMotionValueEvent } from 'motion/react';
import { Box } from 'lucide-react';
import { SECTION_ANCHORS } from '../data/projectData';

interface FloatingHUDProps {
  activeSection: string;
}

const RULER_TICKS = [
  { label: '+42m', title: 'Cubierta', target: 'hero', progress: 0 },
  { label: '+18m', title: 'Volumetría', target: 'recorrido', progress: 0.24 },
  { label: '+12m', title: 'Maqueta 3D', target: 'maqueta-3d', progress: 0.52 },
  { label: '+9m', title: 'Planos', target: 'planos', progress: 0.68 },
  { label: '+6m', title: 'Galería', target: 'galeria', progress: 0.84 },
  { label: '0m', title: 'Garaje', target: 'metricas', progress: 1 },
];

export function FloatingHUD({ activeSection }: FloatingHUDProps) {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.35,
  });

  const [elevationMeters, setElevationMeters] = useState(42);
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const meters = Math.max(0, Math.round((1 - latest) * 42));
    setElevationMeters(meters);
    setScrolled(latest > 0.02);
  });

  const activeAnchor =
    SECTION_ANCHORS.find((item) => item.id === activeSection) ?? SECTION_ANCHORS[0];

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {/* Minimalist 3-zone floating Top Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'bg-[#0B0C0B]/84 backdrop-blur-md border-b border-[#EAE6DF]/10'
            : 'bg-gradient-to-b from-[#0B0C0B]/80 via-[#0B0C0B]/35 to-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Typographic Brand Wordmark (single line) */}
          <button
            type="button"
            onClick={() => scrollToId('hero')}
            className="font-serif text-lg sm:text-xl tracking-[0.2em] text-[#EAE6DF] hover:text-[#B89B72] transition-colors whitespace-nowrap shrink-0 uppercase focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B89B72]"
          >
            Villas Ostolaza
          </button>

          {/* Zone 2: Active Section Indicator + Real-Time Coordinates (clean unboxed text) */}
          <div className="hidden md:flex items-center gap-5 font-mono text-[11px] tracking-[0.14em] text-[#9D988F] whitespace-nowrap shrink-0">
            <span className="text-[#EAE6DF] uppercase">{activeAnchor.label}</span>
            <span aria-hidden="true" className="text-[#B89B72]/60">
              ·
            </span>
            <span className="tabular-nums text-[#EAE6DF]/80">
              43°18&apos;58&quot;N · 2°00&apos;32&quot;W · IGUELDO 84
            </span>
            <span aria-hidden="true" className="hidden xl:inline text-[#B89B72]/60">
              ·
            </span>
            <nav aria-label="Secciones" className="hidden xl:flex items-center gap-5">
              {(['recorrido', 'planos', 'galeria', 'materialidad'] as const).map((secId) => {
                const sec = SECTION_ANCHORS.find((a) => a.id === secId)!;
                const isActive = activeSection === secId;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToId(sec.id)}
                    className={`uppercase transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
                      isActive
                        ? 'text-[#EAE6DF] border-[#B89B72]'
                        : 'text-[#9D988F] border-transparent hover:text-[#EAE6DF]'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Zone 3: Single Primary Action — MODO MAQUETA 3D */}
          <button
            type="button"
            onClick={() => scrollToId('maqueta-3d')}
            data-cursor="EXPLORAR"
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#B89B72]/65 bg-[#0B0C0B]/60 hover:bg-[#B89B72] text-[#EAE6DF] hover:text-[#0B0C0B] font-mono text-[11px] tracking-[0.16em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EAE6DF]"
          >
            <Box className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
            <span>Modo Maqueta 3D</span>
          </button>
        </div>
      </header>

      {/* Right-side Architectural Elevation Ruler ("Regla de Cotas": +42m Cubierta -> 0m Garaje) */}
      <aside
        aria-label="Regla de cotas arquitectónica"
        className="hidden lg:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end pointer-events-auto select-none"
      >
        <div className="mb-3 font-mono text-[10px] tracking-[0.16em] text-[#B89B72] tabular-nums bg-[#0B0C0B]/75 backdrop-blur-sm px-2 py-1 border border-[#EAE6DF]/10">
          COTA {elevationMeters > 0 ? `+${elevationMeters}m` : '0m'}
        </div>

        <div className="relative h-64 w-16 flex flex-col justify-between items-end pr-2">
          {/* Vertical architectural axis */}
          <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-[#EAE6DF]/18" />

          {/* Animated bronze fill line */}
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: 'top' }}
            className="absolute right-0 top-0 bottom-0 w-[1.5px] bg-[#B89B72]"
          />

          {/* Subtle millimeter graduation ticks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[2px] inset-y-2 flex flex-col justify-between"
          >
            {Array.from({ length: 21 }).map((_, idx) => (
              <span
                key={idx}
                className={`block h-[1px] ml-auto ${
                  idx % 4 === 0 ? 'w-2.5 bg-[#EAE6DF]/35' : 'w-1.5 bg-[#EAE6DF]/15'
                }`}
              />
            ))}
          </div>

          {/* Clickable Elevation Milestones */}
          {RULER_TICKS.map((tick) => {
            const isCurrent = activeSection === tick.target;
            return (
              <button
                key={tick.label}
                type="button"
                onClick={() => scrollToId(tick.target)}
                title={`${tick.label} · ${tick.title}`}
                className="group relative flex items-center gap-2 py-0.5 text-right focus-visible:outline-none"
              >
                <span
                  className={`font-mono text-[9px] tracking-[0.14em] uppercase transition-opacity duration-200 ${
                    isCurrent
                      ? 'opacity-100 text-[#EAE6DF]'
                      : 'opacity-0 group-hover:opacity-100 text-[#9D988F]'
                  }`}
                >
                  {tick.title}
                </span>
                <span
                  className={`font-mono text-[10px] tabular-nums transition-colors ${
                    isCurrent
                      ? 'text-[#B89B72] font-medium'
                      : 'text-[#9D988F]/75 group-hover:text-[#EAE6DF]'
                  }`}
                >
                  {tick.label}
                </span>
                <span
                  className={`absolute -right-[10.5px] w-1.5 h-[1.5px] transition-colors ${
                    isCurrent ? 'bg-[#B89B72] w-2.5' : 'bg-[#EAE6DF]/35 group-hover:bg-[#EAE6DF]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </aside>
    </>
  );
}
