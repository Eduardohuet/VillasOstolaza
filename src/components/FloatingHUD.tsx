import { useEffect, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useMotionValueEvent,
} from 'motion/react';
import { Box, MapPin, ArrowUpRight, X } from 'lucide-react';
import {
  PROJECT_COORDS_DECIMAL,
  PROJECT_COORDS_DMS,
  PROJECT_MAPS_URL,
} from '../data/projectData';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../context/ThemeContext';

interface FloatingHUDProps {
  activeSection: string;
}

const RULER_TICKS = [
  { label: '+42m', title: 'Inicio', target: 'inicio', progress: 0 },
  { label: '+18m', title: 'Recorrido', target: 'recorrido-start', progress: 0.22 },
  { label: '+12m', title: 'Maqueta 3D', target: 'maqueta-3d', progress: 0.5 },
  { label: '+9m', title: 'Planos', target: 'planos', progress: 0.68 },
  { label: '+6m', title: 'Galería', target: 'galeria', progress: 0.84 },
  { label: '0m', title: 'Garaje', target: 'metricas', progress: 1 },
];

const DRAWER_LINKS = [
  { id: 'inicio', index: '01', label: 'Inicio', cota: '+42m' },
  { id: 'recorrido-start', index: '02', label: 'Recorrido Cinematográfico', cota: '+18m' },
  { id: 'maqueta-3d', index: '03', label: 'Maqueta 3D', cota: '+12m' },
  { id: 'planos', index: '04', label: 'Planos Interactivos', cota: '+9m' },
  { id: 'galeria', index: '05', label: 'Galería & Materiales', cota: '+6m' },
  { id: 'contacto', index: '06', label: 'Contacto', cota: '0m' },
] as const;

const DESKTOP_NAV_ITEMS = [
  { id: 'recorrido-start', matchId: 'inicio', label: 'Recorrido' },
  { id: 'planos', matchId: 'planos', label: 'Planos' },
  { id: 'galeria', matchId: 'galeria', label: 'Galería' },
  { id: 'materialidad', matchId: 'materialidad', label: 'Materiales' },
] as const;

export function FloatingHUD({ activeSection }: FloatingHUDProps) {
  const { theme } = useTheme();
  const isLight = theme === 'light';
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

  // Lock body scroll strictly while mobile drawer is open & always restore on close/unmount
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

  const scrollToId = (id: string) => {
    setDrawerOpen(false);

    if (id === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (id === 'recorrido-start') {
      const heroSec = document.getElementById('inicio');
      if (heroSec) {
        const rect = heroSec.getBoundingClientRect();
        const sectionTop = window.scrollY + rect.top;
        const scrollable = Math.max(0, heroSec.offsetHeight - window.innerHeight);
        window.scrollTo({
          top: sectionTop + scrollable * 0.21,
          behavior: 'smooth',
        });
      }
      return;
    }

    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {/* Minimalist Responsive Floating Top Bar (Coherent in Dark Obsidian & Light Limestone Modes) */}
      <header
        style={
          scrolled || drawerOpen || isLight
            ? undefined
            : { background: 'var(--vignette-top)' }
        }
        className={`fixed top-0 inset-x-0 z-50 transition-colors duration-300 ${
          scrolled || drawerOpen
            ? 'bg-[var(--glass-bg)] backdrop-blur-md border-b border-[var(--border-subtle)]'
            : isLight
            ? 'bg-[#FAF8F4]/86 backdrop-blur-md border-b border-[#111210]/10 shadow-xs'
            : 'border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 md:gap-6">
          {/* Left: Compact Typographic Brand Wordmark (never wraps or collides on mobile) */}
          <button
            type="button"
            onClick={() => scrollToId('inicio')}
            className="font-serif text-xs sm:text-sm md:text-lg tracking-[0.2em] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 uppercase focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
          >
            Villas Ostolaza
          </button>

          {/* Center (Desktop md+): Light & Uncluttered Coordinates + Section Nav (no duplicate Maqueta 3D) */}
          <div className="hidden md:flex items-center gap-4 lg:gap-5 font-mono text-[10.5px] tracking-[0.15em] text-[var(--text-muted)] whitespace-nowrap shrink-0">
            <a
              href={PROJECT_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              title={`Abrir en Google Maps (${PROJECT_COORDS_DECIMAL})`}
              className="tabular-nums inline-flex items-center gap-1.5 text-[var(--text-primary)]/80 transition-colors hover:text-[var(--accent)]"
            >
              <span>{PROJECT_COORDS_DMS} · IGUELDO 84</span>
            </a>
            <span aria-hidden="true" className="hidden xl:inline text-[var(--accent)] opacity-55">
              ·
            </span>
            <nav aria-label="Secciones" className="hidden xl:flex items-center gap-5">
              {DESKTOP_NAV_ITEMS.map((sec) => {
                const isActive = activeSection === sec.matchId && (sec.id !== 'recorrido-start' || scrolled);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToId(sec.id)}
                    className={`uppercase transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
                      isActive
                        ? 'text-[var(--text-primary)] border-[var(--accent)]'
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
            <ThemeToggle />
            <button
              type="button"
              onClick={() => scrollToId('maqueta-3d')}
              data-cursor="EXPLORAR"
              className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--accent)] bg-[var(--hud-capsule-bg)] backdrop-blur-md hover:bg-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent-contrast)] font-mono text-[11px] tracking-[0.16em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
            >
              <Box className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
              <span>Modo Maqueta 3D</span>
            </button>
          </div>

          {/* Right (Mobile < md): Compact Cluster [ThemeToggle] + [3D] + [2-Line Hamburger -> X] */}
          <div className="flex md:hidden items-center gap-2 shrink-0">
            <ThemeToggle />

            <button
              type="button"
              onClick={() => scrollToId('maqueta-3d')}
              aria-label="Ir a la Maqueta 3D"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 border border-[var(--accent)] bg-[var(--hud-capsule-bg)] backdrop-blur-md text-[var(--text-primary)] active:bg-[var(--accent)] active:text-[var(--accent-contrast)] font-mono text-[11px] tracking-[0.12em] uppercase transition-colors shrink-0"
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
              className="relative w-9 h-9 border border-[var(--border-strong)] bg-[var(--hud-capsule-bg)] backdrop-blur-md text-[var(--text-primary)] flex flex-col items-center justify-center transition-colors shrink-0"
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

      {/* FULL-SCREEN EDITORIAL MOBILE DRAWER (< md) — Strictly 100dvh, Zero Internal Scroll */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            id="ostolaza-mobile-drawer"
            key="mobile-editorial-drawer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Navegación Villas Ostolaza"
            className="fixed inset-0 h-screen h-[100dvh] w-full overflow-hidden overscroll-none z-[60] md:hidden bg-[var(--bg-primary)]/96 backdrop-blur-xl"
          >
            {/* Subtle architectural grid backdrop */}
            <div className="pointer-events-none absolute inset-0 arch-grid-bg opacity-45" />

            <div className="relative z-10 flex flex-col justify-between h-full px-6 py-5">
              {/* TOP BAR: Compact Brand + ThemeToggle + Close X */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)] shrink-0">
                <button
                  type="button"
                  onClick={() => scrollToId('inicio')}
                  className="font-serif text-sm tracking-[0.2em] text-[var(--text-primary)] uppercase whitespace-nowrap"
                >
                  Villas Ostolaza
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <ThemeToggle />
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Cerrar menú de navegación"
                    className="w-9 h-9 border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>
              </div>

              {/* CENTER: Compact Fluid Navigation Links (Zero scroll even on 375x667) */}
              <div className="my-auto py-2 flex flex-col">
                <p className="font-mono text-[9.5px] tracking-[0.22em] text-[var(--accent)] uppercase mb-2.5">
                  Navegación Arquitectónica
                </p>

                <nav
                  aria-label="Menú móvil"
                  className="flex flex-col divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
                >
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
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -8 }}
                        transition={{
                          duration: 0.28,
                          delay: 0.04 + idx * 0.035,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="w-full py-[clamp(0.55rem,1.5vh,0.95rem)] flex items-baseline justify-between gap-3 text-left group"
                      >
                        <span className="flex items-baseline gap-3 min-w-0">
                          <span className="font-mono text-[9.5px] tracking-[0.16em] text-[var(--accent)] tabular-nums shrink-0">
                            {item.index}
                          </span>
                          <span
                            className={`font-serif text-[clamp(1.2rem,3vh,1.75rem)] font-light leading-tight tracking-[0.01em] truncate transition-colors ${
                              isActive
                                ? 'text-[var(--accent)]'
                                : 'text-[var(--text-primary)] group-hover:text-[var(--accent)]'
                            }`}
                          >
                            {item.label}
                          </span>
                        </span>
                        <span className="font-mono text-[9.5px] tracking-[0.14em] text-[var(--text-muted)] tabular-nums shrink-0">
                          {item.cota}
                        </span>
                      </motion.button>
                    );
                  })}
                </nav>
              </div>

              {/* BOTTOM: Compact Maqueta 3D CTA + Clickable Coordinates */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.26, delay: 0.2 }}
                className="shrink-0 flex flex-col gap-3 pt-2"
              >
                <button
                  type="button"
                  onClick={() => scrollToId('maqueta-3d')}
                  className="w-full py-3 px-4 bg-[var(--accent)] text-[var(--accent-contrast)] font-mono text-[10.5px] tracking-[0.18em] uppercase flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-2">
                    <Box className="w-3.5 h-3.5" strokeWidth={1.7} />
                    <span>Abrir Modo Maqueta 3D</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4" strokeWidth={1.7} />
                </button>

                <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-col gap-1">
                  <a
                    href={PROJECT_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-between gap-2 font-mono text-[10.5px] tracking-[0.15em] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" strokeWidth={1.6} />
                      <span>{PROJECT_COORDS_DECIMAL}</span>
                    </span>
                    <span className="text-[9.5px] text-[var(--accent)] uppercase inline-flex items-center gap-1">
                      <span>Google Maps</span>
                      <ArrowUpRight className="w-3 h-3" strokeWidth={1.6} />
                    </span>
                  </a>
                  <p className="font-mono text-[9.5px] tracking-[0.12em] text-[var(--text-muted)] uppercase truncate">
                    {PROJECT_COORDS_DMS} · Paseo de Igueldo 84, Donostia
                  </p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Right-side Architectural Elevation Ruler ("Regla de Cotas": +42m Cubierta -> 0m Garaje) */}
      <aside
        aria-label="Regla de cotas arquitectónica"
        className="hidden lg:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end pointer-events-auto select-none"
      >
        <div
          className={`mb-3 font-mono text-[10px] tracking-[0.16em] tabular-nums backdrop-blur-md px-2.5 py-1 border transition-colors ${
            isLight
              ? 'bg-[#FAF8F4]/92 border-[#111210]/15 text-[#7A5B32] font-semibold shadow-sm'
              : 'bg-[var(--hud-capsule-bg)] border-[var(--hud-capsule-border)] text-[var(--accent)]'
          }`}
        >
          COTA {elevationMeters > 0 ? `+${elevationMeters}m` : '0m'}
        </div>

        <div
          className={`relative h-64 w-16 flex flex-col justify-between items-end pr-2.5 py-1.5 transition-colors ${
            isLight
              ? 'bg-[#FAF8F4]/88 backdrop-blur-md border border-[#111210]/12 shadow-sm pl-2'
              : ''
          }`}
        >
          {/* Vertical architectural axis */}
          <div
            className={`absolute right-0 top-0 bottom-0 w-[1px] ${
              isLight ? 'bg-[#111210]/20' : 'bg-[var(--border-strong)]'
            }`}
          />

          {/* Animated bronze fill line */}
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: 'top' }}
            className={`absolute right-0 top-0 bottom-0 w-[1.5px] ${
              isLight ? 'bg-[#7A5B32]' : 'bg-[var(--accent)]'
            }`}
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
                  idx % 4 === 0
                    ? isLight
                      ? 'w-2.5 bg-[#3F3D38]/70'
                      : 'w-2.5 bg-[var(--text-muted)]/60'
                    : isLight
                    ? 'w-1.5 bg-[#111210]/18'
                    : 'w-1.5 bg-[var(--border-subtle)]'
                }`}
              />
            ))}
          </div>

          {/* Clickable Elevation Milestones */}
          {RULER_TICKS.map((tick) => {
            const isCurrent =
              activeSection === tick.target ||
              (tick.target === 'recorrido-start' && activeSection === 'inicio' && scrolled);
            return (
              <button
                key={tick.label}
                type="button"
                onClick={() => scrollToId(tick.target)}
                title={`${tick.label} · ${tick.title}`}
                className="group relative flex items-center gap-2 py-0.5 text-right focus-visible:outline-none"
              >
                <span
                  className={`font-mono text-[9px] tracking-[0.14em] uppercase transition-opacity duration-200 px-2 py-0.5 whitespace-nowrap ${
                    isLight
                      ? 'bg-[#FAF8F4]/95 backdrop-blur-md border border-[#111210]/15 shadow-sm'
                      : 'bg-[var(--hud-capsule-bg)] backdrop-blur-sm'
                  } ${
                    isCurrent
                      ? isLight
                        ? 'opacity-100 text-[#111210] font-medium'
                        : 'opacity-100 text-[var(--text-primary)]'
                      : isLight
                      ? 'opacity-0 group-hover:opacity-100 text-[#3F3D38]'
                      : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)]'
                  }`}
                >
                  {tick.title}
                </span>
                <span
                  className={`font-mono text-[10px] tabular-nums transition-colors ${
                    isCurrent
                      ? isLight
                        ? 'text-[#7A5B32] font-semibold'
                        : 'text-[var(--accent)] font-medium'
                      : isLight
                      ? 'text-[#1F201E] group-hover:text-[#7A5B32] font-medium'
                      : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tick.label}
                </span>
                <span
                  className={`absolute -right-[11.5px] h-[1.5px] transition-colors ${
                    isCurrent
                      ? isLight
                        ? 'bg-[#7A5B32] w-2.5'
                        : 'bg-[var(--accent)] w-2.5'
                      : isLight
                      ? 'bg-[#3F3D38]/70 w-1.5 group-hover:bg-[#111210]'
                      : 'bg-[var(--text-muted)]/55 w-1.5 group-hover:bg-[var(--text-primary)]'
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
