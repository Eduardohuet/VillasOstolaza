import { useRef, useState, useEffect, useCallback } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionTemplate,
  useMotionValueEvent,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react';
import { Crosshair, Copy, Check } from 'lucide-react';
import { PROJECT_COORDS_DECIMAL } from '../data/projectData';
import { useTheme } from '../context/ThemeContext';

// ============================================================================
// PARÁMETROS EXACTOS DE LA SECUENCIA CINEMATOGRÁFICA EXTERIOR (.WEBP HD)
// ============================================================================
const SEQUENCE_BASE_URL =
  'https://cdn.jsdelivr.net/gh/Eduardohuet/VillasOstolaza@main/secuenciaexterior/Comp%201_';
const EXTENSION = '.webp';
const START_FRAME = 0;
const END_FRAME = 163;
const TOTAL_FRAMES = 164;
const PAD_LENGTH = 5;
const TIMELINE_TOTAL_SECONDS = 6; // 164 frames ≈ 00:06 @ ~27fps

// Encuadre horizontal dinámico en móvil (< 768px): acompaña las villas hacia la izquierda
const MOBILE_FOCUS_X_START = 0.34;
const MOBILE_FOCUS_X_END = 0.16;

// Curva cinematográfica Awwwards
const CINEMA_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface MotionChapter {
  id: string;
  index: string;
  start: number;
  end: number;
  jumpTarget: number;
  telemetry: string;
  cota: string;
  headline: string;
  subtitle: string;
  specLabel: string;
  specValue: string;
  orientation: string;
  // SVG callout coordinates in a 1000x560 architectural HUD overlay space
  callout: {
    anchorX: number;
    anchorY: number;
    elbowX: number;
    elbowY: number;
    endX: number;
    endY: number;
    label: string;
    detail: string;
  };
}

// 4 capítulos sincronizados entre 16% y 100% del recorrido (0%–14% reservado al Hero fusionado)
const MOTION_CHAPTERS: MotionChapter[] = [
  {
    id: 'aproximacion-aerea',
    index: '01',
    start: 0.16,
    end: 0.35,
    jumpTarget: 0.21,
    telemetry: 'APROXIMACIÓN AÉREA · 00:01',
    cota: '+42m · IGUELDO',
    headline: 'Volumetría escalonada sobre la ladera',
    subtitle:
      'Dos villas gemelas integradas en la pendiente verde de Igueldo con cubiertas solárium panorámicas hacia Donostia y el Cantábrico.',
    specLabel: 'Implantación Topográfica',
    specValue: '2 villas independientes · 5 niveles',
    orientation: 'Suroeste · Bahía de La Concha',
    callout: {
      anchorX: 620,
      anchorY: 185,
      elbowX: 705,
      elbowY: 135,
      endX: 865,
      endY: 135,
      label: 'CUBIERTA SOLÁRIUM',
      detail: 'COTA +18.0m',
    },
  },
  {
    id: 'fachada-infinity',
    index: '02',
    start: 0.38,
    end: 0.57,
    jumpTarget: 0.45,
    telemetry: 'FACHADA & INFINITY · 00:03',
    cota: '+12m · LÁMINA DE AGUA',
    headline: 'Basamento de piedra y piscinas infinity',
    subtitle:
      'Mampostería natural en zócalo coronada por dos vasos desbordantes con frente acristalado en voladizo y carpintería de bronce.',
    specLabel: 'Lámina Desbordante',
    specValue: 'Vidrio estructural + piedra natural',
    orientation: 'Fachada Sur · Sol todo el día',
    callout: {
      anchorX: 555,
      anchorY: 280,
      elbowX: 660,
      elbowY: 215,
      endX: 830,
      endY: 215,
      label: 'PISCINA INFINITY',
      detail: 'COTA +9.0m',
    },
  },
  {
    id: 'espacio-interior',
    index: '03',
    start: 0.6,
    end: 0.79,
    jumpTarget: 0.68,
    telemetry: 'ESPACIO INTERIOR · 00:05',
    cota: '+9m · PLANTA DÍA',
    headline: 'Continuidad entre arquitectura y horizonte',
    subtitle:
      'Grandes paños acristalados suelo-techo sin perfiles diluyen el límite entre el salón de piedra natural, la cocina escultórica y la terraza.',
    specLabel: 'Planta Principal',
    specValue: 'Salón-comedor diáfano + isla mármol',
    orientation: 'Doble orientación · Luz cenital',
    callout: {
      anchorX: 645,
      anchorY: 255,
      elbowX: 725,
      elbowY: 190,
      endX: 895,
      endY: 190,
      label: 'VENTANALES CORREDEROS',
      detail: 'ALTURA LIBRE 3.10m',
    },
  },
  {
    id: 'patio-bambu',
    index: '04',
    start: 0.82,
    end: 1.0,
    jumpTarget: 0.9,
    telemetry: 'PATIO DE BAMBÚ · 00:07',
    cota: '+3m · ATRIO DE LUZ',
    headline: 'Núcleo vegetal que baña todos los niveles',
    subtitle:
      'Un patio inglés de bambú atraviesa el corazón de cada villa, aportando ventilación cruzada, calma y luz natural hasta el gimnasio y wellness.',
    specLabel: 'Patio Inglés Central',
    specValue: 'Bambú natural + lucernario vertical',
    orientation: 'Núcleo bioclimático · Privacidad total',
    callout: {
      anchorX: 590,
      anchorY: 240,
      elbowX: 685,
      elbowY: 165,
      endX: 855,
      endY: 165,
      label: 'ATRIO DE BAMBÚ',
      detail: 'LUZ NATURAL CENITAL',
    },
  },
];

function padFrame(index: number): string {
  return String(Math.max(START_FRAME, Math.min(END_FRAME, index))).padStart(PAD_LENGTH, '0');
}

function getFrameUrl(index: number): string {
  return `${SEQUENCE_BASE_URL}${padFrame(index)}${EXTENSION}`;
}

function isImageReady(img: HTMLImageElement | null | undefined): img is HTMLImageElement {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

function formatTimecode(progress: number): string {
  const secs = Math.min(
    TIMELINE_TOTAL_SECONDS,
    Math.max(0, Math.round(progress * TIMELINE_TOTAL_SECONDS))
  );
  return `00:${String(secs).padStart(2, '0')}`;
}

function getActiveChapterIndex(progress: number): number | null {
  for (let i = 0; i < MOTION_CHAPTERS.length; i++) {
    const ch = MOTION_CHAPTERS[i];
    if (progress >= ch.start && progress <= ch.end) {
      return i;
    }
  }
  return null;
}

export function SpatialScrollJourney() {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;

  // Frame storage & rendering refs (zero React re-render per frame for silky 60fps scrubbing)
  const framesRef = useRef<Array<HTMLImageElement | null>>(new Array(TOTAL_FRAMES).fill(null));
  const desiredProgressRef = useRef<number>(0);
  const desiredFrameRef = useRef<number>(START_FRAME);
  const drawnFrameRef = useRef<number>(-1);
  const drawnProgressRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);

  // Diagnóstico discreto visible únicamente si falla la carga del frame 0
  const [frame0ErrorUrl, setFrame0ErrorUrl] = useState<string | null>(null);

  // Encuadre móvil dinámico (ajustable en directo desde Modo Calibración)
  const [mobileFocusStart, setMobileFocusStart] = useState<number>(MOBILE_FOCUS_X_START);
  const [mobileFocusEnd, setMobileFocusEnd] = useState<number>(MOBILE_FOCUS_X_END);
  const mobileFocusStartRef = useRef<number>(MOBILE_FOCUS_X_START);
  const mobileFocusEndRef = useRef<number>(MOBILE_FOCUS_X_END);

  const [activeChapterIdx, setActiveChapterIdx] = useState<number | null>(null);
  const [lastVisibleChapterIdx, setLastVisibleChapterIdx] = useState<number>(0);
  const [pastHeroIntro, setPastHeroIntro] = useState<boolean>(false);
  const [timecode, setTimecode] = useState<string>('00:00');
  const [calibrationMode, setCalibrationMode] = useState(false);
  const [calibrationFrame, setCalibrationFrame] = useState(START_FRAME);
  const [calibrationPercent, setCalibrationPercent] = useState(0);
  const [copiedFrame, setCopiedFrame] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Inercia suave cinematográfica
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.5,
  });

  const activeProgress = prefersReducedMotion ? scrollYProgress : smoothProgress;

  // ==========================================================================
  // SALIDA ÓPTICA EN PROFUNDIDAD DEL HERO (0% -> 14%)
  // ==========================================================================
  // 1) Entre 0% y 8%: desaparecen primero el eyebrow, la línea, el subtítulo y el pie
  const heroSecondaryOpacity = useTransform(activeProgress, [0, 0.08], [1, 0]);
  const heroSecondaryY = useTransform(
    activeProgress,
    [0, 0.08],
    [0, prefersReducedMotion ? 0 : -18]
  );

  // 2) Entre 2% y 14%: el titular se expande hacia la cámara, se desenfoca y se eleva
  const heroTitleOpacity = useTransform(activeProgress, [0.02, 0.14], [1, 0]);
  const heroTitleScale = useTransform(
    activeProgress,
    [0.02, 0.14],
    [1, prefersReducedMotion ? 1 : 1.06]
  );
  const heroTitleY = useTransform(
    activeProgress,
    [0.02, 0.14],
    [0, prefersReducedMotion ? 0 : -35]
  );
  const heroTitleBlurPx = useTransform(
    activeProgress,
    [0.02, 0.14],
    [0, prefersReducedMotion ? 0 : 10]
  );
  const heroTitleFilter = useMotionTemplate`blur(${heroTitleBlurPx}px)`;

  // Barra de línea de tiempo y telemetría de capítulos: entran suavemente tras superar 10%
  const timelineOpacity = useTransform(activeProgress, [0.095, 0.145], [0, 1]);
  const timelineY = useTransform(
    activeProgress,
    [0.095, 0.145],
    [prefersReducedMotion ? 0 : 18, 0]
  );

  // Encuentra el fotograma válido más cercano ya cargado para evitar pantallas negras
  const findNearestLoadedFrame = useCallback((target: number): number => {
    const frames = framesRef.current;
    if (isImageReady(frames[target])) return target;

    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const prev = target - offset;
      if (prev >= START_FRAME && isImageReady(frames[prev])) return prev;
      const next = target + offset;
      if (next <= END_FRAME && isImageReady(frames[next])) return next;
    }
    return -1;
  }, []);

  // Helper de dibujo object-cover con paneo focal dinámico en móvil (< 768px)
  const drawCoverImage = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      cw: number,
      ch: number,
      progress: number,
      zoomScale = 1,
      alpha = 1
    ) => {
      const canvasRatio = cw / ch;
      const imgRatio = img.naturalWidth / img.naturalHeight;

      let drawW = cw;
      let drawH = ch;

      if (imgRatio > canvasRatio) {
        drawH = ch * zoomScale;
        drawW = drawH * imgRatio;
      } else {
        drawW = cw * zoomScale;
        drawH = drawW / imgRatio;
      }

      const isMobileViewport = window.innerWidth < 768;
      const focalX = isMobileViewport
        ? mobileFocusStartRef.current +
          (mobileFocusEndRef.current - mobileFocusStartRef.current) * progress
        : 0.5;

      const offsetX = drawW > cw ? (cw - drawW) * focalX : (cw - drawW) * 0.5;
      const offsetY = (ch - drawH) * 0.5;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
    },
    []
  );

  // Dibuja el fotograma real en <canvas> (sin revertir nunca a imágenes estáticas)
  const drawFrameOnCanvas = useCallback(
    (targetIdx: number, progress: number, force = false) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      const cw = canvas.width;
      const ch = canvas.height;
      if (cw === 0 || ch === 0) return;

      const resolvedIdx = findNearestLoadedFrame(targetIdx);
      if (resolvedIdx === -1) return;

      const isMobilePanDelta =
        window.innerWidth < 768 && Math.abs(progress - drawnProgressRef.current) > 0.0004;
      if (!force && resolvedIdx === drawnFrameRef.current && !isMobilePanDelta) return;

      const img = framesRef.current[resolvedIdx];
      if (!isImageReady(img)) return;
      drawCoverImage(ctx, img, cw, ch, progress, 1, 1);
      drawnFrameRef.current = resolvedIdx;
      drawnProgressRef.current = progress;
    },
    [findNearestLoadedFrame, drawCoverImage]
  );

  const scheduleDraw = useCallback(
    (targetIdx: number, progress: number, force = false) => {
      desiredFrameRef.current = targetIdx;
      desiredProgressRef.current = progress;
      if (rafRef.current !== null && !force) return;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        drawFrameOnCanvas(desiredFrameRef.current, desiredProgressRef.current, force);
      });
    },
    [drawFrameOnCanvas]
  );

  // Sincronización en tiempo real de los sliders de Foco Móvil con el canvas
  const handleMobileFocusStartChange = (value: number) => {
    setMobileFocusStart(value);
    mobileFocusStartRef.current = value;
    scheduleDraw(desiredFrameRef.current, desiredProgressRef.current, true);
  };

  const handleMobileFocusEndChange = (value: number) => {
    setMobileFocusEnd(value);
    mobileFocusEndRef.current = value;
    scheduleDraw(desiredFrameRef.current, desiredProgressRef.current, true);
  };

  // Dimensionado responsivo del canvas con ResizeObserver + DPR
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(rect.width * dpr);
      const nextH = Math.round(rect.height * dpr);
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      drawFrameOnCanvas(desiredFrameRef.current, desiredProgressRef.current, true);
    };

    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas);
    window.addEventListener('resize', resizeCanvas);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [drawFrameOnCanvas]);

  // Precarga en 2 Fases de la secuencia real (.webp HD) sin fallback estático
  useEffect(() => {
    let cancelled = false;
    let loadedPrimaryCount = 0;
    const isRemoteHttp = SEQUENCE_BASE_URL.startsWith('http');

    const phase1Set = new Set<number>();
    for (let i = START_FRAME; i <= Math.min(15, END_FRAME); i++) {
      phase1Set.add(i);
    }
    for (let i = 16; i <= END_FRAME; i++) {
      if (i % 6 === 0) phase1Set.add(i);
    }
    phase1Set.add(END_FRAME);

    const phase1Indices = Array.from(phase1Set).sort((a, b) => a - b);
    const phase2Indices: number[] = [];
    for (let i = START_FRAME; i <= END_FRAME; i++) {
      if (!phase1Set.has(i)) phase2Indices.push(i);
    }

    const loadSingleFrame = (idx: number): Promise<void> => {
      if (isImageReady(framesRef.current[idx])) {
        return Promise.resolve();
      }
      const frameUrl = getFrameUrl(idx);
      return new Promise((resolve) => {
        const img = new Image();
        if (isRemoteHttp) {
          img.crossOrigin = 'anonymous';
        }
        img.decoding = 'async';

        img.onload = () => {
          if (cancelled) {
            resolve();
            return;
          }
          loadedPrimaryCount += 1;
          framesRef.current[idx] = img;
          if (idx === START_FRAME) {
            setFrame0ErrorUrl(null);
          }

          const desired = desiredFrameRef.current;
          const drawn = drawnFrameRef.current;
          if (
            drawn === -1 ||
            idx === desired ||
            Math.abs(idx - desired) < Math.abs(drawn - desired)
          ) {
            scheduleDraw(desired, desiredProgressRef.current, idx === desired);
          }
          resolve();
        };

        img.onerror = () => {
          if (!cancelled && idx === START_FRAME) {
            setFrame0ErrorUrl(frameUrl);
          }
          resolve();
        };

        img.src = frameUrl;
      });
    };

    const runPool = async (indices: number[], concurrency: number) => {
      let cursor = 0;
      const worker = async () => {
        while (!cancelled && cursor < indices.length) {
          const idx = indices[cursor++];
          await loadSingleFrame(idx);
        }
      };
      const workers = Array.from({ length: Math.min(concurrency, indices.length) }, () => worker());
      await Promise.all(workers);
    };

    (async () => {
      await runPool(phase1Indices, 8);
      if (cancelled || loadedPrimaryCount === 0) return;
      await runPool(phase2Indices, 6);
    })();

    return () => {
      cancelled = true;
    };
  }, [scheduleDraw]);

  // Sincronización del progreso suavizado con el fotograma exacto, capítulos Motion Graphics y timecode
  useMotionValueEvent(activeProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const frameIndex = Math.round(START_FRAME + clamped * (END_FRAME - START_FRAME));
    scheduleDraw(frameIndex, clamped, false);

    const isPastIntro = clamped >= 0.1;
    if (isPastIntro !== pastHeroIntro) {
      setPastHeroIntro(isPastIntro);
    }

    const chIdx = getActiveChapterIndex(clamped);
    if (chIdx !== activeChapterIdx) {
      setActiveChapterIdx(chIdx);
      if (chIdx !== null) {
        setLastVisibleChapterIdx(chIdx);
      }
    }

    const nextTc = formatTimecode(clamped);
    if (nextTc !== timecode) {
      setTimecode(nextTc);
    }

    if (calibrationMode) {
      setCalibrationFrame(frameIndex);
      setCalibrationPercent(Math.round(clamped * 100));
    }
  });

  const handleToggleCalibration = () => {
    setCalibrationMode((prev) => {
      const next = !prev;
      if (next) {
        const latest = Math.max(0, Math.min(1, activeProgress.get()));
        setCalibrationFrame(Math.round(START_FRAME + latest * (END_FRAME - START_FRAME)));
        setCalibrationPercent(Math.round(latest * 100));
      }
      return next;
    });
  };

  const handleCopyFrameMarker = async () => {
    const mobileInfo = ` | MOBILE_FOCUS_X_START=${mobileFocusStart.toFixed(2)}, MOBILE_FOCUS_X_END=${mobileFocusEnd.toFixed(2)}`;
    const marker = `FRAME: ${padFrame(calibrationFrame)} / ${padFrame(END_FRAME)} (${calibrationPercent}%)${mobileInfo}`;
    try {
      await navigator.clipboard.writeText(marker);
      setCopiedFrame(true);
      window.setTimeout(() => setCopiedFrame(false), 1800);
    } catch {
      setCopiedFrame(false);
    }
  };

  const jumpToProgress = (targetFraction: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const scrollableHeight = el.offsetHeight - window.innerHeight;
    window.scrollTo({
      top: sectionTop + scrollableHeight * targetFraction,
      behavior: 'smooth',
    });
  };

  const visibleChapter = activeChapterIdx !== null ? MOTION_CHAPTERS[activeChapterIdx] : null;
  const highlightedChapterIndex = activeChapterIdx ?? lastVisibleChapterIdx;

  // Foco móvil actual en vivo para mostrar en calibración
  const liveMobileFocalX = (
    mobileFocusStart +
    (mobileFocusEnd - mobileFocusStart) * (calibrationPercent / 100)
  ).toFixed(2);

  return (
    <section
      id="inicio"
      ref={containerRef}
      className="relative h-[600vh] bg-[var(--bg-primary)] transition-colors duration-300"
      aria-label="Villas Ostolaza — Hero y Recorrido Cinematográfico"
    >
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[var(--bg-primary)]">
        {/* Canvas Cinematográfico de Secuencia Real (.webp HD Comp 1_00000..00163) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
          aria-label="Secuencia cinematográfica exterior de Villas Ostolaza"
        />

        {/* Degradados sobre el <canvas>:
            - Modo Claro: CERO velo superior ni bruma central; degradado inferior limitado al 34vh inferior
              dejando el 65%+ superior del vídeo 100% limpio, vibrante y con contraste natural.
            - Modo Oscuro: degradado inferior suave + velo superior mínimo para la cabecera. */}
        {!isLight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0B0C0B]/65 via-[#0B0C0B]/20 to-transparent"
          />
        )}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 transition-colors duration-300 ${
            isLight
              ? 'h-[34vh] bg-gradient-to-t from-[#F4F1EA] via-[#F4F1EA]/75 to-transparent'
              : 'h-[42vh] bg-gradient-to-t from-[#0B0C0B]/92 via-[#0B0C0B]/50 to-transparent'
          }`}
        />

        {/* ====================================================================
            CAPA HERO EDITORIAL EN EL TERCIO INFERIOR (CERO CAJAS, AIRE ARRIBA)
            ==================================================================== */}
        <div
          style={{ pointerEvents: pastHeroIntro ? 'none' : 'auto' }}
          className="absolute inset-0 z-20 flex flex-col justify-end max-w-[1440px] mx-auto px-5 sm:px-12 pt-20 pb-7 sm:pb-10"
        >
          {/* Bloque Editorial en Tercio Inferior Izquierdo (max-w-3xl en escritorio) */}
          <div className="max-w-3xl text-left">
            {/* 1. Eyebrow único minimalista (sin caja) + línea bronce horizontal animada */}
            <motion.div
              style={{ opacity: heroSecondaryOpacity, y: heroSecondaryY }}
              className="will-change-transform"
            >
              <motion.p
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.34, ease: CINEMA_EASE }}
                className={`inline-flex items-center gap-2.5 font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase ${
                  isLight ? 'text-[#1F201E] font-medium' : 'text-[#EAE6DF]/90'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isLight ? 'bg-[#7A5B32]' : 'bg-[#B89B72]'
                  }`}
                />
                <span>Igueldo 84 · Donostia &nbsp;—&nbsp; 2 Villas · 100 % Vendidas</span>
              </motion.p>

              {/* Fina línea horizontal bronce que se dibuja de izquierda a derecha */}
              <motion.div
                aria-hidden="true"
                initial={prefersReducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.7, delay: 0.06, ease: CINEMA_EASE }}
                style={{ transformOrigin: 'left' }}
                className={`mt-3.5 mb-4 h-[1px] w-20 sm:w-28 ${
                  isLight ? 'bg-[#7A5B32]' : 'bg-[#B89B72]'
                }`}
              />
            </motion.div>

            {/* 2. Titular escultórico limpio con máscaras de entrada y salida óptica en profundidad */}
            <motion.h1
              style={{
                opacity: heroTitleOpacity,
                scale: heroTitleScale,
                y: heroTitleY,
                filter: heroTitleFilter,
                transformOrigin: 'left bottom',
              }}
              className={`font-serif text-[clamp(2.4rem,6vw,5.4rem)] font-light leading-[0.98] tracking-[-0.02em] will-change-transform ${
                isLight ? 'text-[#111210]' : 'text-[#EAE6DF]'
              }`}
            >
              <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
                <motion.span
                  className="block"
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { y: '110%', filter: 'blur(6px)', opacity: 0.01 }
                  }
                  animate={{ y: '0%', filter: 'blur(0px)', opacity: 1 }}
                  transition={{ duration: 0.88, delay: 0.14, ease: CINEMA_EASE }}
                >
                  Arquitectura esculpida
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
                <motion.span
                  className={`block italic ${isLight ? 'text-[#7A5B32]' : 'text-[#B89B72]'}`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { y: '110%', filter: 'blur(6px)', opacity: 0.01 }
                  }
                  animate={{ y: '0%', filter: 'blur(0px)', opacity: 1 }}
                  transition={{ duration: 0.88, delay: 0.24, ease: CINEMA_EASE }}
                >
                  en Igueldo
                </motion.span>
              </span>
            </motion.h1>

            {/* 3. Subtítulo breve de una sola línea (sin caja) */}
            <motion.div
              style={{ opacity: heroSecondaryOpacity, y: heroSecondaryY }}
              className="mt-4 will-change-transform"
            >
              <motion.p
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.44, ease: CINEMA_EASE }}
                className={`text-sm sm:text-base font-light leading-relaxed tracking-[0.01em] ${
                  isLight ? 'text-[#1F201E]' : 'text-[#EAE6DF]/85'
                }`}
              >
                Piedra natural, roble y vidrio suspendidos sobre el Atlántico.
              </motion.p>
            </motion.div>
          </div>

          {/* Pie minimalista sin recuadros: ROCALISA HOMES a la izquierda · SCROLL + línea vertical 32px a la derecha */}
          <motion.div
            style={{ opacity: heroSecondaryOpacity, y: heroSecondaryY }}
            className="mt-7 sm:mt-9 flex items-end justify-between gap-4 will-change-transform"
          >
            <motion.span
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.52, ease: CINEMA_EASE }}
              className={`font-mono text-[10px] sm:text-[11px] tracking-[0.22em] uppercase ${
                isLight ? 'text-[#3F3D38] font-medium' : 'text-[#EAE6DF]/75'
              }`}
            >
              Rocalisa Homes
            </motion.span>

            <motion.button
              type="button"
              onClick={() => jumpToProgress(MOTION_CHAPTERS[0].jumpTarget)}
              data-cursor="EXPLORAR"
              aria-label="Desplazar hacia el recorrido cinematográfico"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.56, ease: CINEMA_EASE }}
              className={`group inline-flex flex-col items-center gap-2 transition-colors focus-visible:outline-none ${
                isLight
                  ? 'text-[#1F201E] hover:text-[#7A5B32]'
                  : 'text-[#EAE6DF]/85 hover:text-[#B89B72]'
              }`}
            >
              <span className="font-mono text-[9.5px] tracking-[0.26em] uppercase font-medium">
                Scroll
              </span>
              <span
                aria-hidden="true"
                className={`relative block w-[1px] h-8 overflow-hidden ${
                  isLight ? 'bg-[#111210]/25' : 'bg-[#EAE6DF]/25'
                }`}
              >
                <motion.span
                  animate={
                    prefersReducedMotion
                      ? { y: 0, opacity: 1 }
                      : { y: ['-100%', '220%'], opacity: [0, 1, 0] }
                  }
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: CINEMA_EASE,
                  }}
                  className={`absolute inset-x-0 top-0 h-3.5 ${
                    isLight ? 'bg-[#7A5B32]' : 'bg-[#B89B72]'
                  }`}
                />
              </span>
            </motion.button>
          </motion.div>
        </div>

        {/* ====================================================================
            MOTION GRAPHICS LAYER: Línea guía SVG de alto contraste + Cápsula cristal en Modo Claro
            ==================================================================== */}
        <div className="pointer-events-none hidden md:block absolute inset-0 z-10 overflow-hidden">
          <AnimatePresence mode="wait">
            {visibleChapter && (
              <motion.svg
                key={visibleChapter.id + '-callout'}
                viewBox="0 0 1000 560"
                preserveAspectRatio="xMidYMid slice"
                className="w-full h-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: CINEMA_EASE }}
              >
                <defs>
                  {/* Sutil sombra oscura para que el trazo #FAF8F4 destaque siempre sobre los árboles verdes */}
                  <filter id="ostolaza-callout-line-shadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000000" floodOpacity="0.65" />
                  </filter>
                  <filter id="ostolaza-callout-card-shadow" x="-15%" y="-25%" width="130%" height="160%">
                    <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#111210" floodOpacity="0.18" />
                  </filter>
                </defs>

                {/* Target Anchor Crosshair */}
                <motion.circle
                  cx={visibleChapter.callout.anchorX}
                  cy={visibleChapter.callout.anchorY}
                  r="9"
                  fill="none"
                  stroke={isLight ? '#FAF8F4' : '#B89B72'}
                  strokeWidth={isLight ? '1.2' : '0.9'}
                  strokeOpacity={isLight ? '0.95' : '0.75'}
                  filter={isLight ? 'url(#ostolaza-callout-line-shadow)' : undefined}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.45, ease: CINEMA_EASE }}
                  style={{
                    transformOrigin: `${visibleChapter.callout.anchorX}px ${visibleChapter.callout.anchorY}px`,
                  }}
                />
                <motion.circle
                  cx={visibleChapter.callout.anchorX}
                  cy={visibleChapter.callout.anchorY}
                  r="2.6"
                  fill={isLight ? '#FAF8F4' : '#B89B72'}
                  filter={isLight ? 'url(#ostolaza-callout-line-shadow)' : undefined}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                />

                {/* High-Contrast Architectural Leader Line */}
                <motion.path
                  d={`M ${visibleChapter.callout.anchorX} ${visibleChapter.callout.anchorY} L ${visibleChapter.callout.elbowX} ${visibleChapter.callout.elbowY} L ${visibleChapter.callout.endX} ${visibleChapter.callout.endY}`}
                  fill="none"
                  stroke={isLight ? '#FAF8F4' : '#B89B72'}
                  strokeWidth={isLight ? '1.3' : '0.95'}
                  strokeOpacity={isLight ? '0.96' : '0.88'}
                  filter={isLight ? 'url(#ostolaza-callout-line-shadow)' : undefined}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  exit={{ pathLength: 0 }}
                  transition={{ duration: 0.65, ease: CINEMA_EASE }}
                />

                {/* Label Callout: Light Mode usa cápsula de cristal claro sobre el follaje; Dark Mode texto flotante fino */}
                <motion.g
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 6 }}
                  transition={{ duration: 0.42, delay: 0.22, ease: CINEMA_EASE }}
                >
                  {isLight ? (
                    <>
                      <rect
                        x={visibleChapter.callout.elbowX + 8}
                        y={visibleChapter.callout.endY - 34}
                        width="172"
                        height="30"
                        rx="1.5"
                        fill="rgba(250, 248, 244, 0.92)"
                        stroke="rgba(17, 18, 16, 0.15)"
                        strokeWidth="0.85"
                        filter="url(#ostolaza-callout-card-shadow)"
                      />
                      <text
                        x={visibleChapter.callout.elbowX + 16}
                        y={visibleChapter.callout.endY - 21}
                        fill="#111210"
                        fontSize="8.2"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                        letterSpacing="1.4"
                      >
                        {visibleChapter.callout.label}
                      </text>
                      <text
                        x={visibleChapter.callout.elbowX + 16}
                        y={visibleChapter.callout.endY - 10}
                        fill="#7A5B32"
                        fontSize="7.4"
                        fontWeight="500"
                        fontFamily="JetBrains Mono, monospace"
                        letterSpacing="1.3"
                      >
                        {visibleChapter.callout.detail}
                      </text>
                    </>
                  ) : (
                    <>
                      <text
                        x={visibleChapter.callout.elbowX + 8}
                        y={visibleChapter.callout.endY - 7}
                        fill="#EAE6DF"
                        fontSize="8.5"
                        fontFamily="JetBrains Mono, monospace"
                        letterSpacing="1.8"
                      >
                        {visibleChapter.callout.label}
                      </text>
                      <text
                        x={visibleChapter.callout.elbowX + 8}
                        y={visibleChapter.callout.endY + 12}
                        fill="#B89B72"
                        fontSize="7.5"
                        fontFamily="JetBrains Mono, monospace"
                        letterSpacing="1.5"
                      >
                        {visibleChapter.callout.detail}
                      </text>
                    </>
                  )}
                </motion.g>
              </motion.svg>
            )}
          </AnimatePresence>
        </div>

        {/* ====================================================================
            FLOATING EDITORIAL HUD OVERLAY (Alto Contraste en Modo Claro + Limpio en Oscuro)
            ==================================================================== */}
        <div className="relative z-20 h-full max-w-[1440px] mx-auto px-5 sm:px-12 pt-20 sm:pt-24 pb-4 sm:pb-6 flex flex-col justify-between pointer-events-none">
          {/* Top-left Telemetry + Top-right Calibration Toggle & Chapter Counter */}
          <div className="flex items-start justify-between gap-4">
            <motion.div
              style={{ opacity: timelineOpacity }}
              className="min-h-[42px] pointer-events-none"
            >
              <AnimatePresence mode="wait">
                {visibleChapter && (
                  <motion.div
                    key={visibleChapter.id + '-telemetry'}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 12, filter: 'blur(4px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -10, filter: 'blur(4px)' }
                    }
                    transition={{ duration: 0.36, ease: CINEMA_EASE }}
                    className={`flex flex-col gap-0.5 ${
                      isLight
                        ? 'bg-[#FAF8F4]/92 backdrop-blur-md text-[#111210] border border-[#111210]/15 shadow-sm px-3 py-1.5'
                        : ''
                    }`}
                  >
                    <div className="inline-flex items-center gap-2 font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isLight ? 'bg-[#7A5B32]' : 'bg-[#B89B72]'
                        }`}
                      />
                      <span
                        className={`tabular-nums ${
                          isLight ? 'text-[#7A5B32] font-semibold' : 'text-[#B89B72]'
                        }`}
                      >
                        {visibleChapter.telemetry}
                      </span>
                    </div>
                    <p
                      className={`font-mono text-[9.5px] tracking-[0.16em] uppercase tabular-nums pl-3.5 ${
                        isLight ? 'text-[#3F3D38] font-medium' : 'text-[#EAE6DF]/70'
                      }`}
                    >
                      {visibleChapter.cota} · {PROJECT_COORDS_DECIMAL}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Calibration Trigger + Counter */}
            <div className="pointer-events-auto flex flex-col items-end gap-2 pr-0 sm:pr-14">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleCalibration}
                  aria-pressed={calibrationMode}
                  title="Activar modo calibración (fotogramas y foco móvil)"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] tracking-[0.15em] uppercase transition-all ${
                    calibrationMode
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-medium'
                      : isLight
                      ? 'bg-[#FAF8F4]/92 backdrop-blur-md text-[#111210] border-[#111210]/15 shadow-sm hover:border-[#7A5B32] hover:text-[#7A5B32]'
                      : 'border-[#EAE6DF]/20 text-[#EAE6DF]/80 hover:text-[#B89B72] hover:border-[#B89B72] bg-[#0B0C0B]/40 backdrop-blur-sm'
                  }`}
                >
                  <Crosshair className="w-3 h-3" strokeWidth={1.6} />
                  <span className="hidden sm:inline">Calibrar</span>
                </button>

                <motion.div
                  style={{ opacity: timelineOpacity }}
                  className={`hidden sm:block font-mono text-[11px] tracking-[0.18em] tabular-nums uppercase ${
                    isLight
                      ? 'bg-[#FAF8F4]/92 backdrop-blur-md text-[#111210] border border-[#111210]/15 shadow-sm px-3 py-1.5 font-medium'
                      : 'text-[#EAE6DF]/80'
                  }`}
                >
                  {String(highlightedChapterIndex + 1).padStart(2, '0')} /{' '}
                  {String(MOTION_CHAPTERS.length).padStart(2, '0')}
                </motion.div>
              </div>

              {/* Panel de Calibración (Frame + Sliders temporales de Foco Móvil < 768px) */}
              <AnimatePresence>
                {calibrationMode && (
                  <motion.div
                    key="frame-calibration-hud"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: CINEMA_EASE }}
                    className="bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--accent)] px-3 py-2.5 flex flex-col gap-2.5 shadow-xl w-[264px] sm:w-auto"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <span className="font-mono text-[11px] tracking-[0.12em] text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                        <span className="text-[var(--accent)] mr-1.5">FRAME:</span>
                        {padFrame(calibrationFrame)} / {padFrame(END_FRAME)} ({calibrationPercent}%)
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyFrameMarker}
                        aria-label="Copiar fotograma y foco móvil"
                        title="Copiar calibración"
                        className="p-1 border border-[var(--border-strong)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors shrink-0"
                      >
                        {copiedFrame ? (
                          <Check className="w-3 h-3 text-[var(--accent)]" strokeWidth={2} />
                        ) : (
                          <Copy className="w-3 h-3" strokeWidth={1.6} />
                        )}
                      </button>
                    </div>

                    {/* Sliders temporales solo visibles en móvil (< 768px) para afinar el paneo horizontal */}
                    <div className="md:hidden pt-2 border-t border-[var(--border-subtle)] flex flex-col gap-2 font-mono text-[10px]">
                      <div className="flex items-center justify-between text-[var(--text-muted)] uppercase tracking-[0.12em]">
                        <span>Foco Móvil Vivo</span>
                        <span className="text-[var(--accent)] tabular-nums">
                          focalX: {liveMobileFocalX}
                        </span>
                      </div>

                      <label className="flex flex-col gap-1">
                        <span className="flex items-center justify-between text-[var(--text-primary)]">
                          <span>Foco Móvil Inicio</span>
                          <span className="text-[var(--accent)] tabular-nums">
                            {mobileFocusStart.toFixed(2)}
                          </span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={mobileFocusStart}
                          onChange={(e) => handleMobileFocusStartChange(parseFloat(e.target.value))}
                          className="w-full accent-[var(--accent)] h-1 bg-[var(--border-strong)] cursor-pointer"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="flex items-center justify-between text-[var(--text-primary)]">
                          <span>Foco Móvil Fin</span>
                          <span className="text-[var(--accent)] tabular-nums">
                            {mobileFocusEnd.toFixed(2)}
                          </span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={mobileFocusEnd}
                          onChange={(e) => handleMobileFocusEndChange(parseFloat(e.target.value))}
                          className="w-full accent-[var(--accent)] h-1 bg-[var(--border-strong)] cursor-pointer"
                        />
                      </label>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Storytelling Copy (Tipografía con contraste sólido en Modo Claro, máscara clip-path + blur) */}
          <div className="mt-auto grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-end pb-4 sm:pb-5 min-h-[145px] sm:min-h-[165px]">
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                {visibleChapter && (
                  <motion.div
                    key={visibleChapter.id + '-copy'}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            clipPath: 'inset(100% 0% 0% 0%)',
                            y: 16,
                            filter: 'blur(4px)',
                          }
                    }
                    animate={{
                      opacity: 1,
                      clipPath: 'inset(0% 0% 0% 0%)',
                      y: 0,
                      filter: 'blur(0px)',
                    }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            clipPath: 'inset(0% 0% 100% 0%)',
                            y: -16,
                            filter: 'blur(4px)',
                          }
                    }
                    transition={{ duration: 0.54, ease: CINEMA_EASE }}
                  >
                    <h2
                      className={`font-serif text-[clamp(1.85rem,4.2vw,3.7rem)] font-light leading-[1.03] tracking-[-0.015em] ${
                        isLight ? 'text-[#111210]' : 'text-[#EAE6DF]'
                      }`}
                    >
                      {visibleChapter.headline}
                    </h2>
                    <p
                      className={`mt-2.5 max-w-xl text-xs sm:text-base font-light leading-relaxed ${
                        isLight ? 'text-[#1F201E]' : 'text-[#EAE6DF]/85'
                      }`}
                    >
                      {visibleChapter.subtitle}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Clean Floating Technical Spec Readout (Solid high-contrast typography in Light Mode) */}
            <div className="lg:col-span-5 lg:pr-14">
              <AnimatePresence mode="wait">
                {visibleChapter && (
                  <motion.div
                    key={visibleChapter.id + '-spec'}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            clipPath: 'inset(100% 0% 0% 0%)',
                            y: 16,
                            filter: 'blur(4px)',
                          }
                    }
                    animate={{
                      opacity: 1,
                      clipPath: 'inset(0% 0% 0% 0%)',
                      y: 0,
                      filter: 'blur(0px)',
                    }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : {
                            opacity: 0,
                            clipPath: 'inset(0% 0% 100% 0%)',
                            y: -14,
                            filter: 'blur(4px)',
                          }
                    }
                    transition={{ duration: 0.48, delay: 0.06, ease: CINEMA_EASE }}
                    className={`border-t pt-3 grid grid-cols-2 gap-4 ${
                      isLight ? 'border-[#111210]/20' : 'border-[#EAE6DF]/20'
                    }`}
                  >
                    <div>
                      <p
                        className={`font-mono text-[9.5px] sm:text-[10px] tracking-[0.18em] uppercase font-medium ${
                          isLight ? 'text-[#7A5B32]' : 'text-[#B89B72]'
                        }`}
                      >
                        {visibleChapter.specLabel}
                      </p>
                      <p
                        className={`mt-1 text-xs sm:text-sm font-normal ${
                          isLight ? 'text-[#1F201E]' : 'text-[#EAE6DF]/90 font-light'
                        }`}
                      >
                        {visibleChapter.specValue}
                      </p>
                    </div>
                    <div>
                      <p
                        className={`font-mono text-[9.5px] sm:text-[10px] tracking-[0.18em] uppercase font-medium ${
                          isLight ? 'text-[#3F3D38]' : 'text-[#9D988F]'
                        }`}
                      >
                        Orientación &amp; Nivel
                      </p>
                      <p
                        className={`mt-1 text-xs sm:text-sm font-normal ${
                          isLight ? 'text-[#1F201E]' : 'text-[#EAE6DF]/90 font-light'
                        }`}
                      >
                        {visibleChapter.orientation}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Ultra-Thin Cinematic Timeline Bar — En Modo Claro envuelta en franja limpia #F4F1EA/85 backdrop-blur-md */}
          <motion.div
            style={{
              opacity: timelineOpacity,
              y: timelineY,
              pointerEvents: pastHeroIntro ? 'auto' : 'none',
            }}
            className={`lg:mr-14 will-change-transform transition-colors duration-300 ${
              isLight
                ? 'bg-[#F4F1EA]/85 backdrop-blur-md border-t border-[#111210]/10 px-4 py-3 -mx-2 sm:mx-0 sm:px-5 shadow-sm'
                : 'border-t border-[#EAE6DF]/18 pt-3'
            }`}
          >
            {/* Continuous Hairline Scrubber Track + Chapter Markers */}
            <div className="relative h-5 flex items-center">
              <div
                className={`relative w-full h-[1.5px] overflow-hidden ${
                  isLight ? 'bg-[#111210]/18' : 'bg-[#EAE6DF]/20'
                }`}
              >
                <motion.div
                  style={{ scaleX: activeProgress, transformOrigin: 'left' }}
                  className={`h-full w-full ${isLight ? 'bg-[#7A5B32]' : 'bg-[#B89B72]'}`}
                />
              </div>

              {/* Clickable Chapter Tick Nodes along the Timeline */}
              {MOTION_CHAPTERS.map((ch, idx) => {
                const isCurrent = highlightedChapterIndex === idx;
                return (
                  <button
                    key={ch.id + '-tick'}
                    type="button"
                    onClick={() => jumpToProgress(ch.jumpTarget)}
                    style={{ left: `${ch.jumpTarget * 100}%` }}
                    aria-label={`Saltar a ${ch.telemetry}`}
                    title={ch.telemetry}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 p-1.5 group focus-visible:outline-none"
                  >
                    <span
                      className={`block transition-all duration-200 ${
                        isCurrent
                          ? isLight
                            ? 'w-2 h-2 bg-[#7A5B32] ring-4 ring-[#7A5B32]/25'
                            : 'w-2 h-2 bg-[#B89B72] ring-4 ring-[#B89B72]/25'
                          : isLight
                          ? 'w-1.5 h-1.5 bg-[#3F3D38] group-hover:bg-[#7A5B32]'
                          : 'w-1.5 h-1.5 bg-[#EAE6DF]/55 group-hover:bg-[#B89B72]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Chapter Navigation Labels + Live Timecode (00:00 / 00:06) */}
            <div className="mt-2 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-6 overflow-x-auto no-scrollbar">
                {MOTION_CHAPTERS.map((ch, idx) => {
                  const isCurrent = highlightedChapterIndex === idx;
                  return (
                    <button
                      key={ch.id + '-nav'}
                      type="button"
                      onClick={() => jumpToProgress(ch.jumpTarget)}
                      className={`font-mono text-[9.5px] sm:text-[10px] tracking-[0.14em] uppercase whitespace-nowrap transition-colors focus-visible:outline-none ${
                        isCurrent
                          ? isLight
                            ? 'text-[#7A5B32] font-semibold'
                            : 'text-[#B89B72] font-medium'
                          : isLight
                          ? 'text-[#3F3D38] hover:text-[#111210] font-medium'
                          : 'text-[#9D988F] hover:text-[#EAE6DF]'
                      }`}
                    >
                      <span className="mr-1.5">{ch.index}</span>
                      <span className="hidden sm:inline">{ch.telemetry.split(' · ')[0]}</span>
                      <span className="sm:hidden">{ch.telemetry.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Live Timecode */}
              <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] tabular-nums whitespace-nowrap shrink-0">
                <span className={isLight ? 'text-[#7A5B32] font-semibold' : 'text-[#B89B72]'}>
                  {timecode}
                </span>
                <span className={`mx-1 ${isLight ? 'text-[#3F3D38]' : 'text-[#EAE6DF]/40'}`}>
                  /
                </span>
                <span className={isLight ? 'text-[#1F201E] font-medium' : 'text-[#9D988F]'}>
                  00:0{TIMELINE_TOTAL_SECONDS}
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Banner de diagnóstico discreto visible únicamente si falla la carga del frame 0 */}
        {frame0ErrorUrl && (
          <div
            role="status"
            className="absolute bottom-3 left-3 sm:left-6 z-40 max-w-[calc(100vw-1.5rem)] sm:max-w-2xl px-3 py-1.5 font-mono text-[10px] sm:text-[11px] leading-snug tracking-[0.02em] bg-[#111210]/90 text-[#F4F1EA] border border-[#B89B72]/60 backdrop-blur-md shadow-lg break-all select-all pointer-events-auto"
          >
            Error cargando frame 0: {frame0ErrorUrl}
          </div>
        )}
      </div>
    </section>
  );
}
