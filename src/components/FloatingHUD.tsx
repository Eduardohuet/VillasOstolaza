import { useEffect, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useMotionValueEvent,
} from 'motion/react';
import { Box, MapPin, ArrowUpRight } from 'lucide-react';
import {
  SECTION_ANCHORS,
  PROJECT_COORDS_DECIMAL,
  PROJECT_COORDS_DMS,
  PROJECT_MAPS_URL,
} from '../data/projectData';
import { ThemeToggle } from './ThemeToggle';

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

const DRAWER_LINKS = [
  { id: 'hero', index: '01', label: 'Inicio', cota: '+42m' },
  { id: 'recorrido', index: '02', label: 'Recorrido Cinematográfico', cota: '+18m' },
  { id: 'maqueta-3d', index: '03', label: 'Maqueta 3D', cota: '+12m' },
  { id: 'planos', index: '04', label: 'Planos Interactivos', cota: '+9m' },
  { id: 'galeria', index: '05', label: 'Galería & Materiales', cota: '+6m' },
  { id: 'contacto', index: '06', label: 'Contacto', cota: '0m' },
] as const;

export function FloatingHUD({ activeSection }: FloatingHUDProps) {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.35,
  });

  const [elevationMeters, setElevationMeters] = useState(42);
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const meters = Math.max(0, Math.round((1 - latest) * 42));
    setElevationMeters(meters);
    setScrolled(latest > 0.02);
  });

  // Lock body scroll while mobile drawer is open & close on ESC / resize to desktop
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setDrawerOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [drawerOpen]);

  const activeAnchor =
    SECTION_ANCHORS.find((item) => item.id === activeSection) ?? SECTION_ANCHORS[0];

  const scrollToId = (id: string) => {
    setDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // At very top over dark hero image, keep light ivory text for guaranteed legibility
  const overDarkHero = !scrolled && !drawerOpen;

  return (
    <>
      {/* Minimalist Responsive Floating Top Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${
          scrolled || drawerOpen
            ? 'bg-[var(--glass-bg)] backdrop-blur-md border-b border-[var(--border-subtle)]'
            : 'bg-gradient-to-b from-[#0B0C0B]/80 via-[#0B0C0B]/35 to-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 md:gap-6">
          {/* Left: Compact Typographic Brand Wordmark (never wraps or collides on mobile) */}
          <button
            type="button"
            onClick={() => scrollToId('hero')}
            className={`font-serif text-xs sm:text-sm md:text-lg tracking-[0.2em] transition-colors whitespace-nowrap shrink-0 uppercase focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
              overDarkHero
                ? 'text-[#EAE6DF] hover:text-[#B89B72]'
                : 'text-[var(--text-primary)] hover:text-[var(--accent)]'
            }`}
          >
            Villas Ostolaza
          </button>

          {/* Center (Desktop md+): Active Section + Clickable Exact Coordinates + Nav */}
          <div
            className={`hidden md:flex items-center gap-4 lg:gap-5 font-mono text-[11px] tracking-[0.14em] whitespace-nowrap shrink-0 ${
              overDarkHero ? 'text-[#9D988F]' : 'text-[var(--text-muted)]'
            }`}
          >
            <span
              className={`uppercase ${
                overDarkHero ? 'text-[#EAE6DF]' : 'text-[var(--text-primary)]'
              }`}
            >
              {activeAnchor.label}
            </span>
            <span aria-hidden="true" className="text-[var(--accent)] opacity-60">
              ·
            </span>
            <a
              href={PROJECT_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              title={`Abrir en Google Maps (${PROJECT_COORDS_DECIMAL})`}
              className={`tabular-nums inline-flex items-center gap-1.5 transition-colors hover:text-[var(--accent)] ${
                overDarkHero ? 'text-[#EAE6DF]/85' : 'text-[var(--text-primary)]/85'
              }`}
            >
              <span>{PROJECT_COORDS_DMS} · IGUELDO 84</span>
            </a>
            <span aria-hidden="true" className="hidden xl:inline text-[var(--accent)] opacity-60">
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
                        ? overDarkHero
                          ? 'text-[#EAE6DF] border-[#B89B72]'
                          : 'text-[var(--text-primary)] border-[var(--accent)]'
                        : overDarkHero
                        ? 'text-[#9D988F] border-transparent hover:text-[#EAE6DF]'
                        : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right (Desktop md+): ThemeToggle + Full "MODO MAQUETA 3D" button */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <ThemeToggle
              className={
                overDarkHero
                  ? '!bg-[#0B0C0B]/55 !border-[#EAE6DF]/25 !text-[#EAE6DF] hover:!border-[#B89B72] hover:!text-[#B89B72]'
                  : ''
              }
            />
            <button
              type="button"
              onClick={() => scrollToId('maqueta-3d')}
              data-cursor="EXPLORAR"
              className={`inline-flex items-center gap-2 px-4 py-2 border font-mono text-[11px] tracking-[0.16em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                overDarkHero
                  ? 'border-[#B89B72]/70 bg-[#0B0C0B]/60 hover:bg-[#B89B72] text-[#EAE6DF] hover:text-[#0B0C0B]'
                  : 'border-[var(--accent)] bg-[var(--bg-surface)] hover:bg-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent-contrast)]'
              }`}
            >
              <Box className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
              <span>Modo Maqueta 3D</span>
            </button>
          </div>

          {/* Right (Mobile < md): Compact Cluster [ThemeToggle] + [3D] + [2-Line Hamburger -> X] */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <ThemeToggle
              className={
                overDarkHero
                  ? '!bg-[#0B0C0B]/55 !border-[#EAE6DF]/25 !text-[#EAE6DF] hover:!border-[#B89B72]'
                  : ''
              }
            />

            <button
              type="button"
              onClick={() => scrollToId('maqueta-3d')}
              aria-label="Ir a la Maqueta 3D"
              className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 border font-mono text-[11px] tracking-[0.12em] uppercase transition-colors shrink-0 ${
                overDarkHero
                  ? 'border-[#B89B72]/75 bg-[#0B0C0B]/60 text-[#EAE6DF] active:bg-[#B89B72] active:text-[#0B0C0B]'
                  : 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)] active:bg-[var(--accent)] active:text-[var(--accent-contrast)]'
              }`}
            >
              <Box className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
              <span>3D</span>
            </button>

            {/* Minimalist 2-Line Architectural Hamburger -> X */}
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="ostolaza-mobile-drawer"
              aria-label={drawerOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              className={`relative w-9 h-9 border flex flex-col items-center justify-center transition-colors shrink-0 ${
                overDarkHero
                  ? 'border-[#EAE6DF]/25 bg-[#0B0C0B]/55 text-[#EAE6DF]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={drawerOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -3.5 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="absolute block w-4 h-[1.5px] bg-current"
              />
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={drawerOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 3.5 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="absolute block w-4 h-[1.5px] bg-current"
              />
            </button>
          </div>
        </div>
      </header>

      {/* FULL-SCREEN EDITORIAL MOBILE DRAWER (< md) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            id="ostolaza-mobile-drawer"
            key="mobile-editorial-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Navegación Villas Ostolaza"
            className="fixed inset-0 z-40 md:hidden bg-[var(--bg-primary)]/95 backdrop-blur-xl pt-20 pb-8 px-6 flex flex-col justify-between overflow-y-auto"
          >
            {/* Subtle architectural grid backdrop */}
            <div className="pointer-events-none absolute inset-0 arch-grid-bg opacity-45" />

            <div className="relative z-10 flex flex-col">
              <p className="font-mono text-[10px] tracking-[0.22em] text-[var(--accent)] uppercase mb-4">
                Navegación Arquitectónica
              </p>

              <nav aria-label="Menú móvil" className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {DRAWER_LINKS.map((item, idx) => {
                  const isActive =
                    activeSection === item.id ||
                    (item.id === 'galeria' && activeSection === 'materialidad') ||
                    (item.id === 'contacto' && activeSection === 'metricas');
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      onClick={() => scrollToId(item.id)}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{
                        duration: 0.32,
                        delay: 0.05 + idx * 0.045,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="w-full py-4 flex items-baseline justify-between gap-4 text-left group"
                    >
                      <span className="flex items-baseline gap-3.5 min-w-0">
                        <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--accent)] tabular-nums">
                          {item.index}
                        </span>
                        <span
                          className={`font-serif text-2xl sm:text-3xl font-light tracking-[0.02em] transition-colors ${
                            isActive
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--text-primary)] group-hover:text-[var(--accent)]'
                          }`}
                        >
                          {item.label}
                        </span>
                      </span>
                      <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--text-muted)] tabular-nums shrink-0">
                        {item.cota}
                      </span>
                    </motion.button>
                  );
                })}
              </nav>

              {/* Highlighted Maqueta 3D CTA inside Drawer */}
              <motion.button
                type="button"
                onClick={() => scrollToId('maqueta-3d')}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.32, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 w-full py-3.5 px-5 bg-[var(--accent)] text-[var(--accent-contrast)] font-mono text-[11px] tracking-[0.18em] uppercase flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Box className="w-4 h-4" strokeWidth={1.7} />
                  <span>Abrir Modo Maqueta 3D</span>
                </span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.7} />
              </motion.button>
            </div>

            {/* Bottom Exact Coordinates & Google Maps Link */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, delay: 0.36 }}
              className="relative z-10 mt-8 pt-5 border-t border-[var(--border-subtle)] flex flex-col gap-2"
            >
              <a
                href={PROJECT_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-between gap-3 py-1 font-mono text-[11px] tracking-[0.16em] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                <span className="inline-flex items-center gap-2 tabular-nums">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" strokeWidth={1.6} />
                  <span>{PROJECT_COORDS_DECIMAL}</span>
                </span>
                <span className="text-[10px] text-[var(--accent)] uppercase inline-flex items-center gap-1">
                  <span>Google Maps</span>
                  <ArrowUpRight className="w-3 h-3" strokeWidth={1.6} />
                </span>
              </a>
              <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                {PROJECT_COORDS_DMS} · Paseo de Igueldo 84, Donostia
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Right-side Architectural Elevation Ruler ("Regla de Cotas": +42m Cubierta -> 0m Garaje) */}
      <aside
        aria-label="Regla de cotas arquitectónica"
        className="hidden lg:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end pointer-events-auto select-none"
      >
        <div className="mb-3 font-mono text-[10px] tracking-[0.16em] text-[var(--accent)] tabular-nums bg-[var(--glass-bg)] backdrop-blur-sm px-2 py-1 border border-[var(--border-subtle)]">
          COTA {elevationMeters > 0 ? `+${elevationMeters}m` : '0m'}
        </div>

        <div className="relative h-64 w-16 flex flex-col justify-between items-end pr-2">
          {/* Vertical architectural axis */}
          <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-[var(--border-strong)]" />

          {/* Animated bronze fill line */}
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: 'top' }}
            className="absolute right-0 top-0 bottom-0 w-[1.5px] bg-[var(--accent)]"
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
                  idx % 4 === 0 ? 'w-2.5 bg-[var(--text-muted)]/60' : 'w-1.5 bg-[var(--border-subtle)]'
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
                      ? 'opacity-100 text-[var(--text-primary)]'
                      : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)]'
                  }`}
                >
                  {tick.title}
                </span>
                <span
                  className={`font-mono text-[10px] tabular-nums transition-colors ${
                    isCurrent
                      ? 'text-[var(--accent)] font-medium'
                      : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tick.label}
                </span>
                <span
                  className={`absolute -right-[10.5px] w-1.5 h-[1.5px] transition-colors ${
                    isCurrent
                      ? 'bg-[var(--accent)] w-2.5'
                      : 'bg-[var(--text-muted)]/55 group-hover:bg-[var(--text-primary)]'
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
