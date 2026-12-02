import { useRef, useState, useEffect, useCallback } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useMotionValueEvent,
  AnimatePresence,
  useReducedMotion,
} from 'motion/react';
import { Crosshair, Copy, Check } from 'lucide-react';
import { RENDERS, PROJECT_COORDS_DECIMAL } from '../data/projectData';

// ============================================================================
// PARÁMETROS EXACTOS DE LA SECUENCIA CINEMATOGRÁFICA EXTERIOR (164 FOTOGRAMAS)
// ============================================================================
const SEQUENCE_BASE_URL =
  'https://cdn.jsdelivr.net/gh/Eduardohuet/VillasOstolaza@main/public/assets/aistudio/secuenciaexterior/exterior_';
const EXTENSION = '.jpg';
const START_FRAME = 0;
const END_FRAME = 163;
const TOTAL_FRAMES = 164;
const PAD_LENGTH = 5;
const TIMELINE_TOTAL_SECONDS = 6; // 164 frames ≈ 00:06 @ ~27fps

// Fallback automático de renders reales solo si la secuencia CDN fallase
const FALLBACK_RENDERS = [
  RENDERS.dron1.src,
  RENDERS.dron2.src,
  RENDERS.piscina2.src,
  RENDERS.cocina1.src,
  RENDERS.gym1.src,
];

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
    alignRight?: boolean;
  };
}

const MOTION_CHAPTERS: MotionChapter[] = [
  {
    id: 'aproximacion-aerea',
    index: '01',
    start: 0.0,
    end: 0.22,
    jumpTarget: 0.1,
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
      endX: 830,
      endY: 135,
      label: 'CUBIERTA SOLÁRIUM',
      detail: 'COTA +18.0m · CHILL-OUT PANORÁMICO',
    },
  },
  {
    id: 'fachada-infinity',
    index: '02',
    start: 0.25,
    end: 0.48,
    jumpTarget: 0.36,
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
      endX: 815,
      endY: 215,
      label: 'PISCINA INFINITY',
      detail: 'BORDE DE CRISTAL · COTA +9.0m',
    },
  },
  {
    id: 'espacio-interior',
    index: '03',
    start: 0.52,
    end: 0.74,
    jumpTarget: 0.63,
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
      elbowX: 735,
      elbowY: 190,
      endX: 865,
      endY: 190,
      label: 'VENTANALES CORREDEROS',
      detail: 'ALTURA LIBRE 3.10m · PERFIL OCULTO',
    },
  },
  {
    id: 'patio-bambu',
    index: '04',
    start: 0.78,
    end: 1.0,
    jumpTarget: 0.89,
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
      endX: 835,
      endY: 165,
      label: 'ATRIO DE BAMBÚ',
      detail: 'LUZ NATURAL HASTA SEMISÓTANO',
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
  const secs = Math.min(TIMELINE_TOTAL_SECONDS, Math.max(0, Math.round(progress * TIMELINE_TOTAL_SECONDS)));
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
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;

  // Frame storage & rendering refs (zero React re-render per frame for silky 60fps scrubbing)
  const framesRef = useRef<Array<HTMLImageElement | null>>(new Array(TOTAL_FRAMES).fill(null));
  const fallbackFramesRef = useRef<Array<HTMLImageElement | null>>(
    new Array(FALLBACK_RENDERS.length).fill(null)
  );
  const useFallbackModeRef = useRef<boolean>(false);
  const desiredProgressRef = useRef<number>(0);
  const desiredFrameRef = useRef<number>(START_FRAME);
  const drawnFrameRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);

  const [activeChapterIdx, setActiveChapterIdx] = useState<number | null>(0);
  const [lastVisibleChapterIdx, setLastVisibleChapterIdx] = useState<number>(0);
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

  // Helper de dibujo object-cover con escala opcional (para fallback cinemático)
  const drawCoverImage = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      cw: number,
      ch: number,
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

      const offsetX = (cw - drawW) / 2;
      const offsetY = (ch - drawH) / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
    },
    []
  );

  // Dibuja el fotograma real en <canvas> (o fallback interpolado con zoom Z si CDN no responde)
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
      if (resolvedIdx !== -1) {
        useFallbackModeRef.current = false;
        if (!force && resolvedIdx === drawnFrameRef.current) return;
        const img = framesRef.current[resolvedIdx];
        if (!isImageReady(img)) return;
        drawCoverImage(ctx, img, cw, ch, 1, 1);
        drawnFrameRef.current = resolvedIdx;
        return;
      }

      // Fallback inteligente (solo activo si aún no hay ningún frame de la secuencia real)
      if (!useFallbackModeRef.current) return;
      const fbFrames = fallbackFramesRef.current;
      const segments = FALLBACK_RENDERS.length - 1;
      const scaled = Math.max(0, Math.min(segments, progress * segments));
      const idxA = Math.min(segments, Math.floor(scaled));
      const idxB = Math.min(segments, idxA + 1);
      const mix = scaled - idxA;

      const imgA = fbFrames[idxA];
      const imgB = fbFrames[idxB];
      if (!isImageReady(imgA)) return;

      const zoomA = 1 + mix * 0.08;
      drawCoverImage(ctx, imgA, cw, ch, zoomA, 1);
      if (imgB && imgB !== imgA && isImageReady(imgB) && mix > 0.01) {
        const zoomB = 1.06 - mix * 0.06;
        drawCoverImage(ctx, imgB, cw, ch, zoomB, mix);
      }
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
        drawFrameOnCanvas(desiredFrameRef.current, desiredProgressRef.current, true);
      }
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

  // Precarga en 2 Fases de la secuencia real (164 frames jsDelivr) + fallback silencioso si falla la red
  useEffect(() => {
    let cancelled = false;
    let loadedPrimaryCount = 0;
    let failedPrimaryCount = 0;
    const isRemoteHttp = SEQUENCE_BASE_URL.startsWith('http');

    const activateFallbackRenders = () => {
      if (cancelled || useFallbackModeRef.current || loadedPrimaryCount > 0) return;
      useFallbackModeRef.current = true;
      FALLBACK_RENDERS.forEach((src, i) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (cancelled || loadedPrimaryCount > 0) return;
          fallbackFramesRef.current[i] = img;
          scheduleDraw(desiredFrameRef.current, desiredProgressRef.current, true);
        };
        img.src = src;
      });
    };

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
          useFallbackModeRef.current = false;
          framesRef.current[idx] = img;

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
          failedPrimaryCount += 1;
          if (loadedPrimaryCount === 0 && failedPrimaryCount >= 4) {
            activateFallbackRenders();
          }
          resolve();
        };

        img.src = getFrameUrl(idx);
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
      if (cancelled) return;
      if (loadedPrimaryCount === 0) {
        activateFallbackRenders();
        return;
      }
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
    scheduleDraw(frameIndex, clamped, useFallbackModeRef.current);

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
    const marker = `FRAME: ${padFrame(calibrationFrame)} / ${padFrame(END_FRAME)} (${calibrationPercent}%)`;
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

  return (
    <section
      id="recorrido"
      ref={containerRef}
      className="relative h-[600vh] bg-[#0B0C0B]"
      aria-label="Recorrido Cinematográfico por Secuencia Exterior"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#0B0C0B]">
        {/* Canvas Cinematográfico de Secuencia Real (164 fotogramas exterior_00000..00163) */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
          aria-label="Secuencia cinematográfica exterior de Villas Ostolaza"
        />

        {/* Editorial Contrast Scrim asegurando legibilidad 4.5:1+ */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C0B]/92 via-[#0B0C0B]/20 to-[#0B0C0B]/55" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0C0B]/72 via-transparent to-[#0B0C0B]/20" />

        {/* MOTION GRAPHICS LAYER: Animated SVG Technical Callout Guide Lines (Desktop md+) */}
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
                transition={{ duration: 0.35 }}
              >
                {/* Target Anchor Crosshair */}
                <motion.circle
                  cx={visibleChapter.callout.anchorX}
                  cy={visibleChapter.callout.anchorY}
                  r="11"
                  fill="none"
                  stroke="#B89B72"
                  strokeWidth="0.9"
                  strokeOpacity="0.65"
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: `${visibleChapter.callout.anchorX}px ${visibleChapter.callout.anchorY}px`,
                  }}
                />
                <motion.circle
                  cx={visibleChapter.callout.anchorX}
                  cy={visibleChapter.callout.anchorY}
                  r="2.8"
                  fill="#EAE6DF"
                  stroke="#B89B72"
                  strokeWidth="1.2"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                />

                {/* Animated Architectural Leader Line (pathLength draw-in) */}
                <motion.path
                  d={`M ${visibleChapter.callout.anchorX} ${visibleChapter.callout.anchorY} L ${visibleChapter.callout.elbowX} ${visibleChapter.callout.elbowY} L ${visibleChapter.callout.endX} ${visibleChapter.callout.endY}`}
                  fill="none"
                  stroke="#B89B72"
                  strokeWidth="1.15"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  exit={{ pathLength: 0 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />

                {/* Terminal Tick + Technical Callout Text */}
                <motion.g
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 6 }}
                  transition={{ duration: 0.4, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                >
                  <rect
                    x={visibleChapter.callout.elbowX + 6}
                    y={visibleChapter.callout.endY - 34}
                    width="206"
                    height="30"
                    fill="rgba(11,12,11,0.72)"
                    stroke="rgba(184,155,114,0.45)"
                    strokeWidth="0.75"
                  />
                  <text
                    x={visibleChapter.callout.elbowX + 14}
                    y={visibleChapter.callout.endY - 21}
                    fill="#B89B72"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                    letterSpacing="1.6"
                  >
                    {visibleChapter.callout.label}
                  </text>
                  <text
                    x={visibleChapter.callout.elbowX + 14}
                    y={visibleChapter.callout.endY - 10}
                    fill="#EAE6DF"
                    fontSize="7.5"
                    fontFamily="JetBrains Mono, monospace"
                    letterSpacing="1.1"
                    opacity="0.88"
                  >
                    {visibleChapter.callout.detail}
                  </text>
                </motion.g>
              </motion.svg>
            )}
          </AnimatePresence>
        </div>

        {/* Floating Technical Architectural HUD Overlay */}
        <div className="relative z-20 h-full max-w-[1440px] mx-auto px-5 sm:px-12 pt-20 sm:pt-24 pb-6 sm:pb-8 flex flex-col justify-between pointer-events-none">
          {/* Top-left Animated Telemetry + Top-right Calibration Mode Toggle & Counter */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-h-[38px]">
              <AnimatePresence mode="wait">
                {visibleChapter && (
                  <motion.div
                    key={visibleChapter.id + '-telemetry'}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col gap-1"
                  >
                    <div className="inline-flex items-center gap-2 font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-[#EAE6DF]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#B89B72]" />
                      <span className="text-[#B89B72] tabular-nums">{visibleChapter.telemetry}</span>
                    </div>
                    <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#EAE6DF]/65 uppercase tabular-nums pl-3.5">
                      {visibleChapter.cota} · {PROJECT_COORDS_DECIMAL}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="pointer-events-auto flex flex-col items-end gap-2 pr-0 sm:pr-14">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleCalibration}
                  aria-pressed={calibrationMode}
                  title="Activar contador de calibración de fotogramas"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-[10px] tracking-[0.15em] uppercase transition-colors ${
                    calibrationMode
                      ? 'border-[#B89B72] bg-[#B89B72] text-[#0B0C0B] font-medium'
                      : 'border-[#EAE6DF]/20 bg-[#0B0C0B]/60 text-[#EAE6DF]/75 hover:border-[#B89B72]/80 hover:text-[#EAE6DF]'
                  }`}
                >
                  <Crosshair className="w-3 h-3" strokeWidth={1.6} />
                  <span className="hidden sm:inline">Calibrar</span>
                </button>

                <div className="hidden sm:block font-mono text-[11px] tracking-[0.18em] text-[#EAE6DF]/75 tabular-nums uppercase">
                  {String(highlightedChapterIndex + 1).padStart(2, '0')} /{' '}
                  {String(MOTION_CHAPTERS.length).padStart(2, '0')}
                </div>
              </div>

              {/* Contador de Calibración (solo visible cuando el modo calibración está activo) */}
              <AnimatePresence>
                {calibrationMode && (
                  <motion.div
                    key="frame-calibration-hud"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="bg-[#0B0C0B]/92 backdrop-blur-md border border-[#B89B72]/80 px-3 py-1.5 flex items-center gap-2.5 shadow-xl"
                  >
                    <span className="font-mono text-[11px] tracking-[0.12em] text-[#EAE6DF] tabular-nums whitespace-nowrap">
                      <span className="text-[#B89B72] mr-1.5">FRAME:</span>
                      {padFrame(calibrationFrame)} / {padFrame(END_FRAME)} ({calibrationPercent}%)
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyFrameMarker}
                      aria-label="Copiar fotograma actual"
                      title="Copiar fotograma"
                      className="p-1 border border-[#EAE6DF]/20 hover:border-[#B89B72] text-[#EAE6DF] hover:text-[#B89B72] transition-colors"
                    >
                      {copiedFrame ? (
                        <Check className="w-3 h-3 text-[#B89B72]" strokeWidth={2} />
                      ) : (
                        <Copy className="w-3 h-3" strokeWidth={1.6} />
                      )}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Storytelling Copy with Clip-Path Typographic Mask Reveals + Tech Spec */}
          <div className="mt-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end pb-5 sm:pb-6 min-h-[170px] sm:min-h-[190px]">
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                {visibleChapter && (
                  <motion.div
                    key={visibleChapter.id + '-copy'}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, clipPath: 'inset(100% 0% 0% 0%)', y: 18 }
                    }
                    animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)', y: -12 }
                    }
                    transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <h2 className="font-serif text-[clamp(1.85rem,4.4vw,3.9rem)] font-light leading-[1.05] text-[#EAE6DF]">
                      {visibleChapter.headline}
                    </h2>
                    <p className="mt-3 max-w-xl text-xs sm:text-base text-[#EAE6DF]/82 font-light leading-relaxed">
                      {visibleChapter.subtitle}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Technical Floating Spec Readout */}
            <div className="lg:col-span-5 lg:pr-14">
              <AnimatePresence mode="wait">
                {visibleChapter && (
                  <motion.div
                    key={visibleChapter.id + '-spec'}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.34, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                    className="border-t border-[#EAE6DF]/20 pt-3.5 grid grid-cols-2 gap-4"
                  >
                    <div>
                      <p className="font-mono text-[9.5px] sm:text-[10px] tracking-[0.18em] text-[#B89B72] uppercase">
                        {visibleChapter.specLabel}
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-[#EAE6DF]/90 font-light">
                        {visibleChapter.specValue}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[9.5px] sm:text-[10px] tracking-[0.18em] text-[#9D988F] uppercase">
                        Orientación &amp; Nivel
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-[#EAE6DF]/90 font-light">
                        {visibleChapter.orientation}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Ultra-Thin Cinematic Timeline Bar with Clickable Chapter Markers & Live Timecode */}
          <div className="pointer-events-auto border-t border-[#EAE6DF]/15 pt-3.5 lg:pr-14">
            {/* Continuous Hairline Scrubber Track + Chapter Markers */}
            <div className="relative h-5 flex items-center">
              <div className="relative w-full h-[1.5px] bg-[#EAE6DF]/18 overflow-hidden">
                <motion.div
                  style={{ scaleX: activeProgress, transformOrigin: 'left' }}
                  className="h-full w-full bg-[#B89B72]"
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
                          ? 'w-2 h-2 bg-[#B89B72] ring-4 ring-[#B89B72]/25'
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
                          ? 'text-[#B89B72]'
                          : 'text-[#9D988F] hover:text-[#EAE6DF]'
                      }`}
                    >
                      <span className="mr-1.5 opacity-75">{ch.index}</span>
                      <span className="hidden sm:inline">{ch.telemetry.split(' · ')[0]}</span>
                      <span className="sm:hidden">{ch.telemetry.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Live Timecode */}
              <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] text-[#EAE6DF] tabular-nums whitespace-nowrap shrink-0">
                <span className="text-[#B89B72]">{timecode}</span>
                <span className="text-[#EAE6DF]/35 mx-1">/</span>
                <span className="text-[#9D988F]">00:0{TIMELINE_TOTAL_SECONDS}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
