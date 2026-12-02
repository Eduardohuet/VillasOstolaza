import { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import {
  RENDERS,
  MATERIALS,
  type RenderAsset,
  type RenderCategory,
} from '../data/projectData';
import { ArchitecturalImage } from './ArchitecturalImage';
import { useTheme } from '../context/ThemeContext';

type FilterKey = 'todos' | RenderCategory;

const ALL_GALLERY: RenderAsset[] = [
  RENDERS.rooftop2,
  RENDERS.portada,
  RENDERS.salon1,
  RENDERS.rooftop1,
  RENDERS.piscina2,
  RENDERS.cocina1,
  RENDERS.salon3,
  RENDERS.dormitorio1,
  RENDERS.salon4,
  RENDERS.dormitorio2,
  RENDERS.gym1,
  RENDERS.barbacoa1,
  RENDERS.barbacoa2,
  RENDERS.garaje,
  RENDERS.dron2,
  RENDERS.dron1,
];

const GALLERY_FILTERS: { id: FilterKey; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'exteriores', label: 'Exteriores & Cubierta' },
  { id: 'interiores', label: 'Salón & Cocina' },
  { id: 'suites', label: 'Suites & Wellness' },
  { id: 'entorno', label: 'Pabellón & Garaje' },
];

export function GalleryAndMaterials() {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const galleryRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: galleryRef,
    offset: ['start end', 'end start'],
  });

  // Differential vertical parallax between asymmetric columns
  const leftColumnY = useTransform(scrollYProgress, [0, 1], [32, -48]);
  const rightColumnY = useTransform(scrollYProgress, [0, 1], [-24, 56]);

  // Active gallery filter
  const [activeFilter, setActiveFilter] = useState<FilterKey>('todos');

  const visibleGallery =
    activeFilter === 'todos'
      ? ALL_GALLERY
      : ALL_GALLERY.filter((item) => item.category === activeFilter);

  const leftItems = visibleGallery.filter((_, idx) => idx % 2 === 0);
  const rightItems = visibleGallery.filter((_, idx) => idx % 2 === 1);

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);

  // Material selector state
  const [activeMaterialId, setActiveMaterialId] = useState<string>(MATERIALS[0].id);
  const activeMaterial =
    MATERIALS.find((m) => m.id === activeMaterialId) ?? MATERIALS[0];

  const openLightbox = (render: RenderAsset) => {
    const idx = ALL_GALLERY.findIndex((item) => item.id === render.id);
    setLightboxIndex(idx >= 0 ? idx : 0);
    setIsZoomed(false);
  };

  const closeLightbox = () => {
    setLightboxIndex(null);
    setIsZoomed(false);
  };

  const stepLightbox = (delta: number) => {
    setLightboxIndex((prev) => {
      if (prev === null) return null;
      return (prev + delta + ALL_GALLERY.length) % ALL_GALLERY.length;
    });
    setIsZoomed(false);
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex]);

  const currentLightboxItem = lightboxIndex !== null ? ALL_GALLERY[lightboxIndex] : null;

  return (
    <>
      {/* 6A. ASYMMETRIC EDITORIAL PARALLAX GALLERY */}
      <section
        id="galeria"
        ref={galleryRef}
        className="relative w-full bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] py-24 sm:py-36 px-6 sm:px-12 overflow-hidden transition-colors duration-300"
        aria-label="Galería Editorial Arquitectónica"
      >
        <div className="max-w-[1440px] mx-auto">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
            <div>
              <p className="font-mono text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
                05 · Archivo Fotográfico
              </p>
              <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,4rem)] font-light text-[var(--text-primary)] leading-[1.04]">
                Espacios de Luz, Piedra y Calma
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--text-muted)] font-light leading-relaxed">
              Una lectura editorial de interiores, terrazas y pabellones exteriores. Pulsa sobre
              cualquier encuadre para abrir la vista a pantalla completa con zoom de detalle.
            </p>
          </div>

          {/* Architectural Category Filter Bar */}
          <div
            role="tablist"
            aria-label="Filtrar archivo fotográfico por zona"
            className="mt-8 flex items-center gap-2 overflow-x-auto pb-2"
          >
            {GALLERY_FILTERS.map((filter) => {
              const isSelected = activeFilter === filter.id;
              const count =
                filter.id === 'todos'
                  ? ALL_GALLERY.length
                  : ALL_GALLERY.filter((item) => item.category === filter.id).length;
              return (
                <button
                  key={filter.id}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => setActiveFilter(filter.id)}
                  className={`px-4 py-2.5 border text-left transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="text-xs font-medium">{filter.label}</span>
                  <span className="ml-2 font-mono text-[10px] tracking-[0.14em] text-[var(--accent)] tabular-nums">
                    {String(count).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Asymmetric 2-Column Differential Parallax Grid */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Column (7 cols on md+) */}
            <motion.div
              style={prefersReducedMotion ? undefined : { y: leftColumnY }}
              className="md:col-span-7 flex flex-col gap-12 lg:gap-16 will-change-transform"
            >
              {leftItems.map((item, idx) => (
                <figure key={item.id} className="group">
                  <button
                    type="button"
                    onClick={() => openLightbox(item)}
                    data-cursor="VER ESPACIO"
                    className={`relative block w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                      item.aspect === 'square'
                        ? 'aspect-square'
                        : idx % 2 === 0
                        ? 'aspect-[16/10]'
                        : 'aspect-[4/3]'
                    }`}
                  >
                    <ArchitecturalImage
                      render={item}
                      imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      style={{ background: 'var(--vignette-gallery)' }}
                      className="pointer-events-none absolute inset-0 opacity-65 group-hover:opacity-20 transition-opacity duration-300"
                    />
                  </button>
                  <figcaption className="mt-4 flex items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                    <div>
                      <span className="font-serif text-xl sm:text-2xl font-light text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <span className="block mt-1 font-mono text-[11px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                        {item.space}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--accent)] tabular-nums shrink-0">
                      {item.elevation}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </motion.div>

            {/* Right Column (5 cols on md+, offset downward for editorial rhythm) */}
            <motion.div
              style={prefersReducedMotion ? undefined : { y: rightColumnY }}
              className="md:col-span-5 md:mt-20 flex flex-col gap-12 lg:gap-16 will-change-transform"
            >
              {rightItems.map((item, idx) => (
                <figure key={item.id} className="group">
                  <button
                    type="button"
                    onClick={() => openLightbox(item)}
                    data-cursor="VER ESPACIO"
                    className={`relative block w-full overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                      item.aspect === 'square'
                        ? 'aspect-square'
                        : idx % 2 === 0
                        ? 'aspect-[4/3]'
                        : 'aspect-[16/10]'
                    }`}
                  >
                    <ArchitecturalImage
                      render={item}
                      imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      style={{ background: 'var(--vignette-gallery)' }}
                      className="pointer-events-none absolute inset-0 opacity-65 group-hover:opacity-20 transition-opacity duration-300"
                    />
                  </button>
                  <figcaption className="mt-4 flex items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                    <div>
                      <span className="font-serif text-xl sm:text-2xl font-light text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <span className="block mt-1 font-mono text-[11px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                        {item.space}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--accent)] tabular-nums shrink-0">
                      {item.elevation}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 6B. INTERACTIVE MATERIAL PALETTE ("PALETA MATÉRICA") */}
      <section
        id="materialidad"
        className="relative w-full bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] py-24 sm:py-32 px-6 sm:px-12 transition-colors duration-300"
        aria-label="Paleta Matérica"
      >
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
            <div>
              <p className="font-mono text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
                06 · Selección Constructiva
              </p>
              <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,4rem)] font-light text-[var(--text-primary)] uppercase leading-[1.02]">
                Paleta Matérica
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--text-muted)] font-light leading-relaxed">
              Cuatro materiales nobles definen la identidad táctil de Villas Ostolaza. Explora cada
              muestra para descubrir en qué espacio cobra protagonismo.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: 4 Interactive Material Cards */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {MATERIALS.map((mat) => {
                const isActive = mat.id === activeMaterial.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onMouseEnter={() => setActiveMaterialId(mat.id)}
                    onFocus={() => setActiveMaterialId(mat.id)}
                    onClick={() => setActiveMaterialId(mat.id)}
                    data-cursor="EXPLORAR"
                    className={`group relative text-left p-6 border transition-all duration-300 flex flex-col justify-between min-h-[250px] overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--bg-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {/* Subtle photo wash on hover/active */}
                    <div
                      className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                        isActive ? 'opacity-15' : 'opacity-0 group-hover:opacity-10'
                      }`}
                    >
                      <ArchitecturalImage render={mat.render} />
                    </div>

                    <div className="relative z-10 flex items-start justify-between gap-4">
                      {/* Tactile Material Swatch */}
                      <span
                        aria-hidden="true"
                        style={{ background: mat.swatchStyle }}
                        className="w-12 h-12 border border-[var(--border-strong)] shrink-0 shadow-inner"
                      />
                      <span className="font-mono text-[11px] tracking-[0.18em] text-[var(--accent)] tabular-nums">
                        {mat.index}
                      </span>
                    </div>

                    <div className="relative z-10 mt-6">
                      <h3 className="font-serif text-2xl font-light text-[var(--text-primary)] leading-snug">
                        {mat.name}
                      </h3>
                      <p className="mt-1.5 font-mono text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                        {mat.origin}
                      </p>

                      {/* Revealed Room Assignment */}
                      <div
                        className={`mt-4 pt-3 border-t transition-colors duration-300 flex items-center justify-between gap-2 ${
                          isActive
                            ? 'border-[var(--accent)]/50 text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        <span className="text-xs font-light truncate">{mat.room}</span>
                        <ArrowUpRight
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                            isActive ? 'text-[var(--accent)] translate-x-0.5 -translate-y-0.5' : ''
                          }`}
                          strokeWidth={1.5}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Synchronized Architectural Space Reveal Showcase */}
            <div className="lg:col-span-6 relative border border-[var(--border-strong)] bg-[var(--bg-elevated)] overflow-hidden min-h-[420px] lg:min-h-[520px] flex flex-col justify-between">
              {/* Direct crossfade without mode="wait" so clicks never flash black */}
              <AnimatePresence initial={false}>
                <motion.img
                  key={activeMaterial.id}
                  src={activeMaterial.render.src}
                  alt={`${activeMaterial.name} — ${activeMaterial.room}`}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 w-full h-full object-cover z-0"
                />
              </AnimatePresence>

              {/* Soft gradient strictly concentrated on the bottom ~42%, leaving top 60% completely sharp */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-[48%] z-[1] ${
                  isLight
                    ? 'bg-gradient-to-t from-[#F4F1EA]/95 via-[#F4F1EA]/55 to-transparent'
                    : 'bg-gradient-to-t from-[#0B0C0B]/92 via-[#0B0C0B]/40 to-transparent'
                }`}
              />

              {/* Top Tag (crisp translucent glass capsules over unobstructed photo) */}
              <div className="relative z-10 p-6 sm:p-8 flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.2em] uppercase">
                <span
                  className={`px-3 py-1.5 backdrop-blur-md border shadow-sm ${
                    isLight
                      ? 'bg-[#FAF8F4]/92 border-[#111210]/15 text-[#7A5B32] font-medium'
                      : 'bg-[#0B0C0B]/75 border-[#EAE6DF]/18 text-[#B89B72]'
                  }`}
                >
                  Aplicación en Proyecto
                </span>
                <span
                  className={`px-3 py-1.5 backdrop-blur-md border shadow-sm tabular-nums ${
                    isLight
                      ? 'bg-[#FAF8F4]/92 border-[#111210]/15 text-[#111210]'
                      : 'bg-[#0B0C0B]/75 border-[#EAE6DF]/18 text-[#EAE6DF]'
                  }`}
                >
                  {activeMaterial.cota}
                </span>
              </div>

              {/* Bottom Material Specification Overlay */}
              <div className="relative z-10 p-6 sm:p-8 mt-auto">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMaterial.id + '-meta'}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <p
                      className={`font-mono text-[11px] tracking-[0.18em] uppercase font-medium ${
                        isLight ? 'text-[#7A5B32]' : 'text-[#B89B72]'
                      }`}
                    >
                      {activeMaterial.room}
                    </p>
                    <h3
                      className={`mt-1.5 font-serif text-3xl sm:text-4xl font-light ${
                        isLight ? 'text-[#111210]' : 'text-[#EAE6DF]'
                      }`}
                    >
                      {activeMaterial.name}
                    </h3>
                    <p
                      className={`mt-2.5 text-sm font-light leading-relaxed max-w-lg ${
                        isLight ? 'text-[#1F201E]' : 'text-[#EAE6DF]/88'
                      }`}
                    >
                      {activeMaterial.description}
                    </p>
                    <div
                      className={`mt-5 pt-4 border-t flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] tracking-[0.14em] uppercase ${
                        isLight
                          ? 'border-[#111210]/15 text-[#3F3D38]'
                          : 'border-[#EAE6DF]/18 text-[#9D988F]'
                      }`}
                    >
                      <span>Acabado: {activeMaterial.finish}</span>
                      <button
                        type="button"
                        onClick={() => openLightbox(activeMaterial.render)}
                        className={`transition-colors underline underline-offset-4 font-medium ${
                          isLight
                            ? 'text-[#111210] hover:text-[#7A5B32]'
                            : 'text-[#EAE6DF] hover:text-[#B89B72]'
                        }`}
                      >
                        Ampliar fotografía
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-SCREEN EDITORIAL LIGHTBOX WITH ZOOM */}
      <AnimatePresence>
        {currentLightboxItem && (
          <motion.div
            key="ostolaza-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label={currentLightboxItem.title}
            style={{ backgroundColor: 'var(--modal-backdrop)' }}
            className="fixed inset-0 z-[80] backdrop-blur-md flex flex-col justify-between p-4 sm:p-8"
          >
            {/* Top Lightbox Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div className="font-mono text-[11px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
                <span className="text-[var(--accent)] tabular-nums">
                  {String((lightboxIndex ?? 0) + 1).padStart(2, '0')} /{' '}
                  {String(ALL_GALLERY.length).padStart(2, '0')}
                </span>
                <span aria-hidden="true" className="mx-2.5 text-[var(--border-strong)]">
                  ·
                </span>
                <span className="text-[var(--text-primary)]">{currentLightboxItem.space}</span>
                <span aria-hidden="true" className="hidden sm:inline mx-2.5 text-[var(--border-strong)]">
                  ·
                </span>
                <span className="hidden sm:inline tabular-nums">
                  {currentLightboxItem.elevation}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsZoomed((z) => !z)}
                  className="inline-flex items-center gap-2 px-3 py-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] font-mono text-[10px] tracking-[0.16em] uppercase transition-colors"
                >
                  {isZoomed ? (
                    <>
                      <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span className="hidden sm:inline">100%</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span className="hidden sm:inline">Zoom</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Cerrar galería"
                  className="p-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Center Zoomable Image Stage */}
            <div className="relative flex-1 my-4 flex items-center justify-center overflow-hidden">
              <button
                type="button"
                onClick={() => stepLightbox(-1)}
                aria-label="Imagen anterior"
                className="absolute left-2 sm:left-4 z-20 p-3 border border-[var(--border-strong)] bg-[var(--hud-capsule-bg)] backdrop-blur-md hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
              </button>

              <motion.div
                key={currentLightboxItem.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: isZoomed ? 1.55 : 1 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setIsZoomed((z) => !z)}
                className="w-full max-w-5xl h-[62vh] sm:h-[70vh] border border-[var(--border-strong)] overflow-hidden cursor-zoom-in bg-[var(--bg-surface)]"
              >
                <ArchitecturalImage render={currentLightboxItem} priority fit="contain" />
              </motion.div>

              <button
                type="button"
                onClick={() => stepLightbox(1)}
                aria-label="Imagen siguiente"
                className="absolute right-2 sm:right-4 z-20 p-3 border border-[var(--border-strong)] bg-[var(--hud-capsule-bg)] backdrop-blur-md hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            {/* Bottom Caption */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
              <div>
                <h3 className="font-serif text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
                  {currentLightboxItem.title}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-muted)] font-light max-w-2xl">
                  {currentLightboxItem.description}
                </p>
              </div>
              <p className="font-mono text-[10px] tracking-[0.18em] text-[var(--text-muted)] uppercase shrink-0">
                Villas Ostolaza · Donostia–San Sebastián
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
