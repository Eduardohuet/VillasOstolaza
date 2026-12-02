import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  type PointerEvent as ReactPointerEvent,
  type CSSProperties,
} from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Compass,
  Ruler,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Maximize2,
  SlidersHorizontal,
  Copy,
  Check,
  Palette,
  MousePointerClick,
  Move,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  CAD_FLOORPLANS,
  SHEET_WIDTH_MM,
  CAD_SCALE_DENOMINATOR,
  BASE_A3_VIEWBOX_WIDTH,
  type CadFloorLevel,
  type CadHotspot,
} from '../data/floorplansData';
import { loadAndProcessCadSvg, type ParsedCadSvg } from '../utils/processCadSvg';
import { ArchitecturalImage } from './ArchitecturalImage';
import { PROJECT_COORDS_DECIMAL, PROJECT_MAPS_URL } from '../data/projectData';

interface NormPoint {
  nx: number;
  ny: number;
}

type CadColorMode = 'editorial' | 'original';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

export function FloorplansSection() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  // Default to Planta Baja (Día, Cocina & Piscinas Infinity)
  const [selectedLevelId, setSelectedLevelId] = useState<CadFloorLevel['id']>('baja');
  const [transitionDir, setTransitionDir] = useState<number>(1);

  // CAD SVG Loading State
  const [svgData, setSvgData] = useState<ParsedCadSvg | null>(null);
  const [svgLoading, setSvgLoading] = useState<boolean>(true);
  const [svgError, setSvgError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  // Editorial Luxury vs Original CAD Colors Toggle
  const [cadColorMode, setCadColorMode] = useState<CadColorMode>('editorial');

  // Zoom (100%–400%) & Pan State
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [wheelZoomActive, setWheelZoomActive] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  // Measured Container Dimensions for 1:1 exact SVG Aspect-Ratio Box & Scale Bar
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 860, h: 540 });

  // Interactive CAD Ruler (Scale 1:81)
  const [rulerMode, setRulerMode] = useState<boolean>(false);
  const [rulerP1, setRulerP1] = useState<NormPoint | null>(null);
  const [rulerP2, setRulerP2] = useState<NormPoint | null>(null);
  const [rulerHover, setRulerHover] = useState<NormPoint | null>(null);
  const [sheetWidthMm, setSheetWidthMm] = useState<number>(SHEET_WIDTH_MM);

  // Calibrator Mode & Live Editable Hotspot Positions per Level
  const [calibrateMode, setCalibrateMode] = useState<boolean>(false);
  const [customCoords, setCustomCoords] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingHotspotId, setDraggingHotspotId] = useState<string | null>(null);
  const [lastDraggedId, setLastDraggedId] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);

  // Room Selection, Hover & Lightbox
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const activeLevelIndex = Math.max(
    0,
    CAD_FLOORPLANS.findIndex((l) => l.id === selectedLevelId)
  );
  const activeLevel = CAD_FLOORPLANS[activeLevelIndex] ?? CAD_FLOORPLANS[2];

  // Merge default hotspot coordinates with any user-calibrated overrides
  const activeHotspots = useMemo<CadHotspot[]>(() => {
    return activeLevel.hotspots.map((hs) => {
      const override = customCoords[hs.id];
      return override ? { ...hs, x: override.x, y: override.y } : hs;
    });
  }, [activeLevel, customCoords]);

  const selectedRoom = useMemo(
    () => activeHotspots.find((h) => h.id === selectedRoomId) ?? null,
    [activeHotspots, selectedRoomId]
  );

  const hoveredRoom = useMemo(
    () => activeHotspots.find((h) => h.id === hoveredRoomId) ?? null,
    [activeHotspots, hoveredRoomId]
  );

  // Observe CAD viewport dimensions so SVG + hotspots + ruler share pixel-exact aspect ratio
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fetch & normalize inline CAD SVG whenever level changes
  useEffect(() => {
    let cancelled = false;
    setSvgLoading(true);
    setSvgError(null);

    loadAndProcessCadSvg(activeLevel.id, activeLevel.svgUrls)
      .then((parsed) => {
        if (cancelled) return;
        setSvgData(parsed);
        setSvgLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSvgData(null);
        setSvgError(err instanceof Error ? err.message : 'No se pudo cargar el plano SVG.');
        setSvgLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeLevel, reloadNonce]);

  // Exact fitted dimensions of the SVG sheet inside the viewport at zoom = 1
  const vbWidth = svgData?.viewBoxWidth ?? BASE_A3_VIEWBOX_WIDTH;
  const vbHeight = svgData?.viewBoxHeight ?? 841.89;

  const { fittedW, fittedH } = useMemo(() => {
    const padX = viewportSize.w < 640 ? 20 : 40;
    const padY = viewportSize.h < 480 ? 20 : 36;
    const availW = Math.max(220, viewportSize.w - padX);
    const availH = Math.max(220, viewportSize.h - padY);
    const ratio = vbWidth / vbHeight;

    if (availW / availH > ratio) {
      const h = availH;
      return { fittedW: h * ratio, fittedH: h };
    }
    const w = availW;
    return { fittedW: w, fittedH: w / ratio };
  }, [viewportSize, vbWidth, vbHeight]);

  // Real-world meter calibration for 1:81 scale across both A3 (1190.55pt) and wide (1639.88pt) CAD sheets
  const effectiveSheetWidthMm = sheetWidthMm * (vbWidth / BASE_A3_VIEWBOX_WIDTH);
  const realPlanWidthMeters = (effectiveSheetWidthMm / 1000) * CAD_SCALE_DENOMINATOR;
  const realPlanHeightMeters = realPlanWidthMeters * (vbHeight / vbWidth);
  const pixelsPerMeter = (fittedW * zoom) / realPlanWidthMeters;

  // Constrain pan bounds smoothly so the drawing can never be lost off-screen
  const clampPan = useCallback(
    (nextX: number, nextY: number, targetZoom: number) => {
      if (targetZoom <= 1.001) return { x: 0, y: 0 };
      const maxPanX = (fittedW * (targetZoom - 1)) / 2 + 120;
      const maxPanY = (fittedH * (targetZoom - 1)) / 2 + 120;
      return {
        x: clamp(nextX, -maxPanX, maxPanX),
        y: clamp(nextY, -maxPanY, maxPanY),
      };
    },
    [fittedW, fittedH]
  );

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const nextZoom = Number(clamp(nextZoomRaw, MIN_ZOOM, MAX_ZOOM).toFixed(2));
      setZoom(nextZoom);
      setPan((prev) => clampPan(prev.x, prev.y, nextZoom));
    },
    [clampPan]
  );

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Controlled Wheel Zoom: NEVER blocks page scroll unless Wheel Zoom Mode is toggled OR Ctrl/Cmd is held
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!wheelZoomActive && !e.ctrlKey && !e.metaKey) {
        return; // Allow normal vertical page scrolling unobstructed
      }
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prevZoom) => {
        const nextZoom = Number(clamp(prevZoom + delta, MIN_ZOOM, MAX_ZOOM).toFixed(2));
        setPan((prevPan) => clampPan(prevPan.x, prevPan.y, nextZoom));
        return nextZoom;
      });
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [wheelZoomActive, clampPan]);

  // ESC key handling for lightbox / card / ruler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (lightboxOpen) {
        setLightboxOpen(false);
      } else if (selectedRoomId) {
        setSelectedRoomId(null);
      } else if (rulerP1 || rulerP2) {
        setRulerP1(null);
        setRulerP2(null);
        setRulerHover(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, selectedRoomId, rulerP1, rulerP2]);

  // Switch level cleanly with vertical micro-shift direction
  const handleSelectLevel = (nextId: CadFloorLevel['id']) => {
    if (nextId === selectedLevelId) return;
    const nextIdx = CAD_FLOORPLANS.findIndex((l) => l.id === nextId);
    setTransitionDir(nextIdx > activeLevelIndex ? 1 : -1);
    setSelectedLevelId(nextId);
    setHoveredRoomId(null);
    setSelectedRoomId(null);
    setLightboxOpen(false);
    setRulerP1(null);
    setRulerP2(null);
    setRulerHover(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Focus & zoom directly onto a hotspot (from sidebar or hotspot click)
  const handleFocusHotspot = (hotspot: CadHotspot, shouldZoomIn: boolean) => {
    if (rulerMode || calibrateMode) return;
    setSelectedRoomId(hotspot.id);
    if (shouldZoomIn) {
      const targetZoom = Math.max(zoom, 2.0);
      const offsetX = (0.5 - hotspot.x / 100) * fittedW * targetZoom;
      const offsetY = (0.5 - hotspot.y / 100) * fittedH * targetZoom;
      setZoom(targetZoom);
      setPan(clampPan(offsetX, offsetY, targetZoom));
    }
  };

  const stepSelectedRoom = (delta: number) => {
    if (!selectedRoom) return;
    const idx = activeHotspots.findIndex((h) => h.id === selectedRoom.id);
    if (idx < 0) return;
    const next = activeHotspots[(idx + delta + activeHotspots.length) % activeHotspots.length];
    handleFocusHotspot(next, zoom > 1.15);
  };

  // Convert pointer screen coordinates into exact normalized [0..1] sheet coordinates
  const getNormalizedSheetPoint = useCallback((clientX: number, clientY: number): NormPoint | null => {
    const sheet = sheetRef.current;
    if (!sheet) return null;
    const rect = sheet.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      nx: clamp((clientX - rect.left) / rect.width, 0, 1),
      ny: clamp((clientY - rect.top) / rect.height, 0, 1),
    };
  }, []);

  // Viewport pointer handlers for Pan & CAD Ruler
  const handleViewportPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;

    // CAD Ruler placement
    if (rulerMode) {
      const pt = getNormalizedSheetPoint(e.clientX, e.clientY);
      if (!pt) return;
      if (!rulerP1 || (rulerP1 && rulerP2)) {
        setRulerP1(pt);
        setRulerP2(null);
        setRulerHover(pt);
      } else {
        setRulerP2(pt);
        setRulerHover(null);
      }
      return;
    }

    // Drag-to-pan when zoomed > 100%
    if (zoom > 1.001 && !draggingHotspotId) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPanning(true);
      panStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleViewportPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    // Live hotspot drag in Calibrator Mode
    if (calibrateMode && draggingHotspotId) {
      const pt = getNormalizedSheetPoint(e.clientX, e.clientY);
      if (!pt) return;
      const xPct = Number((pt.nx * 100).toFixed(1));
      const yPct = Number((pt.ny * 100).toFixed(1));
      setCustomCoords((prev) => ({
        ...prev,
        [draggingHotspotId]: { x: xPct, y: yPct },
      }));
      return;
    }

    // Live rubber-band ruler preview after first click
    if (rulerMode && rulerP1 && !rulerP2) {
      const pt = getNormalizedSheetPoint(e.clientX, e.clientY);
      if (pt) setRulerHover(pt);
      return;
    }

    // Active drag pan
    if (isPanning && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPan(clampPan(panStartRef.current.panX + dx, panStartRef.current.panY + dy, zoom));
    }
  };

  const handleViewportPointerUp = () => {
    if (isPanning) {
      setIsPanning(false);
      panStartRef.current = null;
    }
    if (draggingHotspotId) {
      setDraggingHotspotId(null);
    }
  };

  // Start dragging a hotspot in Calibrator Mode
  const handleHotspotPointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    hotspot: CadHotspot
  ) => {
    if (!calibrateMode) return;
    e.stopPropagation();
    e.preventDefault();
    try {
      viewportRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable on synthetic events
    }
    setDraggingHotspotId(hotspot.id);
    setLastDraggedId(hotspot.id);
  };

  // Copy calibrated JSON for easy persistence
  const handleCopyCalibratedJson = async () => {
    const payload = {
      sheetWidthMm,
      scale: `1:${CAD_SCALE_DENOMINATOR}`,
      level: activeLevel.id,
      hotspots: activeHotspots.map((h) => ({
        id: h.id,
        code: h.code,
        name: h.name,
        x: h.x,
        y: h.y,
      })),
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2200);
    } catch {
      setCopiedJson(false);
    }
  };

  const handleResetCalibration = () => {
    setSheetWidthMm(SHEET_WIDTH_MM);
    setCustomCoords((prev) => {
      const next = { ...prev };
      activeLevel.hotspots.forEach((h) => {
        delete next[h.id];
      });
      return next;
    });
    setLastDraggedId(null);
  };

  // Ruler active segment & real-world distance in meters (exact 1:81 formula)
  const activeRulerEnd = rulerP2 ?? rulerHover;
  const rulerMeasurement = useMemo(() => {
    if (!rulerP1 || !activeRulerEnd) return null;
    const dxMeters = (activeRulerEnd.nx - rulerP1.nx) * realPlanWidthMeters;
    const dyMeters = (activeRulerEnd.ny - rulerP1.ny) * realPlanHeightMeters;
    const distance = Math.hypot(dxMeters, dyMeters);
    const x1 = rulerP1.nx * fittedW;
    const y1 = rulerP1.ny * fittedH;
    const x2 = activeRulerEnd.nx * fittedW;
    const y2 = activeRulerEnd.ny * fittedH;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    return {
      distance,
      x1,
      y1,
      x2,
      y2,
      midX: (x1 + x2) / 2,
      midY: (y1 + y2) / 2,
      perpX: -Math.sin(angle),
      perpY: Math.cos(angle),
      isLocked: Boolean(rulerP2),
    };
  }, [rulerP1, activeRulerEnd, rulerP2, realPlanWidthMeters, realPlanHeightMeters, fittedW, fittedH]);

  // Graphic Scale Bar segments (0m — 2m — 5m, scaling live with zoom; gracefully adapts if 5m bar would overflow narrow screens)
  const scaleBarConfig = useMemo(() => {
    const fiveM = pixelsPerMeter * 5;
    if (fiveM > 290) {
      return {
        maxMeters: 2,
        midMeters: 1,
        totalPx: clamp(pixelsPerMeter * 2, 48, 290),
        midRatio: 0.5,
      };
    }
    return {
      maxMeters: 5,
      midMeters: 2,
      totalPx: clamp(fiveM, 56, 290),
      midRatio: 0.4,
    };
  }, [pixelsPerMeter]);

  const calibratedTarget =
    activeHotspots.find((h) => h.id === (draggingHotspotId ?? lastDraggedId)) ?? activeHotspots[0];

  return (
    <section
      id="planos"
      className="relative w-full bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] py-24 sm:py-32 px-6 sm:px-12 transition-colors duration-300"
      aria-label="Visor Arquitectónico CAD de Planos por Niveles"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Section Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
              04 · Planimetría CAD Real · Escala 1:{CAD_SCALE_DENOMINATOR}
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.4vw,3.9rem)] font-light text-[var(--text-primary)] leading-[1.04]">
              Visor Vectorial de Planos por Niveles
            </h2>
          </div>
          <p className="max-w-md text-sm text-[var(--text-muted)] font-light leading-relaxed">
            Planimetría arquitectónica original en formato vectorial SVG a escala 1:81. Haz zoom
            hasta el 400 %, mide cualquier estancia en metros reales o pulsa los marcadores para ver
            el render real de cada espacio.
          </p>
        </div>

        {/* 5 Real CAD Floor Level Tabs */}
        <div
          role="tablist"
          aria-label="Seleccionar nivel arquitectónico CAD"
          className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5"
        >
          {CAD_FLOORPLANS.map((level) => {
            const isSelected = level.id === activeLevel.id;
            return (
              <button
                key={level.id}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => handleSelectLevel(level.id)}
                className={`px-4 py-3.5 border text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--bg-primary)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.16em] uppercase">
                  <span className="text-[var(--accent)]">{level.code}</span>
                  <span className="tabular-nums opacity-75 truncate">{level.shortLabel}</span>
                </div>
                <span className="mt-1.5 block text-xs sm:text-[13px] font-medium leading-snug line-clamp-1">
                  {level.title.replace(/^Planta\s+[^·]+·\s*/i, '')}
                </span>
              </button>
            );
          })}
        </div>

        {/* CAD Professional Toolbar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3">
          {/* Left Group: Style Mode + Ruler + Calibrator */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Editorial vs Original CAD Colors Toggle */}
            <button
              type="button"
              onClick={() =>
                setCadColorMode((m) => (m === 'editorial' ? 'original' : 'editorial'))
              }
              aria-pressed={cadColorMode === 'original'}
              className={`inline-flex items-center gap-2 px-3 py-1.5 border font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                cadColorMode === 'editorial'
                  ? 'border-[var(--accent)]/65 bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              <Palette className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.6} />
              <span>
                {cadColorMode === 'editorial' ? 'Estilo Editorial' : 'Colores CAD Originales'}
              </span>
            </button>

            {/* CAD Ruler Tool ("Medir (Regla)") */}
            <button
              type="button"
              onClick={() => {
                setRulerMode((prev) => {
                  const next = !prev;
                  if (next) {
                    setCalibrateMode(false);
                    setSelectedRoomId(null);
                  } else {
                    setRulerP1(null);
                    setRulerP2(null);
                    setRulerHover(null);
                  }
                  return next;
                });
              }}
              aria-pressed={rulerMode}
              className={`inline-flex items-center gap-2 px-3 py-1.5 border font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                rulerMode
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-medium'
                  : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-primary)] hover:border-[var(--accent)]'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Medir (Regla)</span>
            </button>

            {/* Discreet Calibrator Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                setCalibrateMode((prev) => {
                  const next = !prev;
                  if (next) {
                    setRulerMode(false);
                    setRulerP1(null);
                    setRulerP2(null);
                    setSelectedRoomId(null);
                  }
                  return next;
                });
              }}
              aria-pressed={calibrateMode}
              className={`inline-flex items-center gap-2 px-3 py-1.5 border font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                calibrateMode
                  ? 'border-[#4E6352] bg-[#4E6352] text-[#EAE6DF] font-medium'
                  : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Calibrar Puntos</span>
            </button>
          </div>

          {/* Right Group: Zoom Controls (100%–400%) + Wheel Opt-in + Reset 1:1 */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWheelZoomActive((v) => !v)}
              aria-pressed={wheelZoomActive}
              title="Activa el zoom con rueda del ratón sobre el plano (o mantén Ctrl/Cmd + rueda)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border font-mono text-[10px] tracking-[0.12em] uppercase transition-colors ${
                wheelZoomActive
                  ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">
                {wheelZoomActive ? 'Zoom Rueda ON' : 'Zoom Rueda'}
              </span>
            </button>

            <div className="inline-flex items-center border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.5)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Alejar plano"
                className="p-1.5 text-[var(--text-primary)] hover:text-[var(--accent)] disabled:opacity-35 transition-colors"
              >
                <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
              <span className="px-2.5 font-mono text-[10px] text-[var(--text-primary)] tabular-nums border-x border-[var(--border-subtle)] min-w-[48px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.5)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Acercar plano"
                className="p-1.5 text-[var(--text-primary)] hover:text-[var(--accent)] disabled:opacity-35 transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetView}
              disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-35 font-mono text-[10px] tracking-[0.12em] uppercase transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Reset (1:1)</span>
            </button>
          </div>
        </div>

        {/* Contextual Mode Banner: Ruler Instructions or Calibrator Controls */}
        <AnimatePresence initial={false}>
          {rulerMode && (
            <motion.div
              key="ruler-banner"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mt-2 flex flex-wrap items-center justify-between gap-3 border border-[var(--accent)]/55 bg-[var(--accent)]/10 px-4 py-2.5 font-mono text-[10px] sm:text-[11px] text-[var(--text-primary)]"
            >
              <div className="flex items-center gap-2.5">
                <Ruler className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>
                  {!rulerP1
                    ? 'MODO REGLA CAD (1:81) · Haz clic en el punto inicial sobre el plano.'
                    : !rulerP2
                    ? 'Mueve el cursor y haz clic en el segundo punto para fijar la cota real en metros.'
                    : `COTA MEDIDA: ${rulerMeasurement?.distance.toFixed(2)} m · Haz clic en cualquier punto para iniciar una nueva medición.`}
                </span>
              </div>
              {(rulerP1 || rulerP2) && (
                <button
                  type="button"
                  onClick={() => {
                    setRulerP1(null);
                    setRulerP2(null);
                    setRulerHover(null);
                  }}
                  className="text-[var(--accent)] hover:underline uppercase tracking-[0.14em]"
                >
                  Limpiar cota
                </button>
              )}
            </motion.div>
          )}

          {calibrateMode && (
            <motion.div
              key="calibrate-banner"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mt-2 flex flex-wrap items-center justify-between gap-4 border border-[#4E6352] bg-[var(--bg-primary)] px-4 py-3 font-mono text-[10px] text-[var(--text-primary)]"
            >
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-[#4E6352] font-medium uppercase tracking-[0.15em]">
                  Calibrador Activo · Arrastra cualquier hotspot sobre el SVG
                </span>
                {calibratedTarget && (
                  <span className="px-2 py-1 border border-[var(--border-subtle)] bg-[var(--bg-surface)] tabular-nums">
                    {calibratedTarget.code} {calibratedTarget.name}:{' '}
                    <strong className="text-[var(--accent)]">x={calibratedTarget.x}%</strong> ·{' '}
                    <strong className="text-[var(--accent)]">y={calibratedTarget.y}%</strong>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Live SHEET_WIDTH_MM calibration input */}
                <label className="inline-flex items-center gap-2 text-[var(--text-muted)]">
                  <span className="uppercase tracking-[0.12em]">Lámina (mm):</span>
                  <input
                    type="number"
                    min={100}
                    max={1200}
                    step={1}
                    value={sheetWidthMm}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val >= 50 && val <= 2000) {
                        setSheetWidthMm(val);
                      }
                    }}
                    className="w-20 px-2 py-1 bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] tabular-nums focus:outline-none focus:border-[var(--accent)]"
                  />
                  <span className="hidden xl:inline text-[9.5px] opacity-75">
                    (A3=420 · coche≈4.5m)
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleResetCalibration}
                  className="px-2.5 py-1.5 border border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] uppercase tracking-[0.12em] transition-colors"
                >
                  Restablecer
                </button>

                <button
                  type="button"
                  onClick={handleCopyCalibratedJson}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-medium uppercase tracking-[0.12em] transition-colors"
                >
                  {copiedJson ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>JSON Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.7} />
                      <span>Copiar JSON</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main CAD Blueprint Stage (8 cols) + Synchronized Sidebar (4 cols) */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT (8 cols): Professional CAD SVG Stage (Obsidian in Dark, Alabaster in Light) */}
          <div className="lg:col-span-8 relative min-h-[500px] sm:min-h-[600px] border border-[var(--border-strong)] bg-[var(--bg-primary)] arch-grid-bg flex flex-col justify-between overflow-hidden transition-colors duration-300">
            {/* Top Technical Header Strip */}
            <div className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--glass-bg)] font-mono text-[10px] sm:text-[11px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
              <span className="truncate">
                <span className="text-[var(--accent)] mr-2">{activeLevel.code}</span>
                {activeLevel.title}
              </span>
              <span className="text-[var(--text-primary)] tabular-nums shrink-0">
                {activeLevel.cota}
              </span>
            </div>

            {/* Interactive Zoom/Pan CAD Viewport */}
            <div
              ref={viewportRef}
              onPointerDown={handleViewportPointerDown}
              onPointerMove={handleViewportPointerMove}
              onPointerUp={handleViewportPointerUp}
              onPointerCancel={handleViewportPointerUp}
              data-cursor={
                rulerMode ? 'MEDIR' : zoom > 1 ? 'ARRASTRAR' : 'EXPLORAR'
              }
              className={`relative flex-1 min-h-[400px] sm:min-h-[490px] flex items-center justify-center overflow-hidden select-none touch-none ${
                rulerMode
                  ? 'cursor-crosshair'
                  : zoom > 1
                  ? isPanning
                    ? 'cursor-grabbing'
                    : 'cursor-grab'
                  : 'cursor-default'
              }`}
            >
              {/* Loading State */}
              {svgLoading && (
                <div className="flex flex-col items-center gap-3 text-center px-6">
                  <div className="w-8 h-8 border border-[var(--accent)]/50 border-t-[var(--accent)] animate-spin" />
                  <p className="font-mono text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                    Cargando geometría CAD · {activeLevel.fileNameLabel}
                  </p>
                </div>
              )}

              {/* Error / Fallback State */}
              {!svgLoading && svgError && (
                <div className="max-w-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-center">
                  <AlertTriangle className="w-6 h-6 text-[var(--accent)] mx-auto mb-3" strokeWidth={1.5} />
                  <p className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-primary)] uppercase">
                    Plano CAD no disponible ({activeLevel.fileNameLabel})
                  </p>
                  <p className="mt-2 text-xs text-[var(--text-muted)] font-light leading-relaxed">
                    {svgError}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 border border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] font-mono text-[10px] tracking-[0.15em] uppercase transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reintentar carga</span>
                  </button>
                </div>
              )}

              {/* Animated Level Transition Wrapper + Exact Aspect-Ratio Transformed Sheet */}
              {!svgLoading && svgData && (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeLevel.id}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: transitionDir * 16 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: transitionDir * -14 }
                    }
                    transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                    className="relative flex items-center justify-center w-full h-full"
                  >
                    {/* Exact ViewBox Aspect-Ratio Sheet Container — Zoom & Pan Transform Applied Here */}
                    <div
                      ref={sheetRef}
                      style={
                        {
                          width: `${fittedW}px`,
                          height: `${fittedH}px`,
                          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                          transformOrigin: 'center center',
                          transition:
                            isPanning || draggingHotspotId
                              ? 'none'
                              : 'transform 0.36s cubic-bezier(0.16, 1, 0.3, 1)',
                          '--zoom': zoom,
                        } as CSSProperties
                      }
                      className="relative shrink-0 will-change-transform"
                    >
                      {/* LAYER 1: Inline Re-Styled Real CAD SVG */}
                      <div
                        className="cad-svg-scope absolute inset-0 pointer-events-none"
                        data-plan={activeLevel.id}
                        data-cad-mode={cadColorMode}
                        dangerouslySetInnerHTML={{ __html: svgData.markup }}
                      />

                      {/* LAYER 2: Interactive CAD Ruler SVG Overlay (1:81 Real Metric Dimension Line) */}
                      {rulerMeasurement && (
                        <svg
                          viewBox={`0 0 ${fittedW} ${fittedH}`}
                          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-20"
                          aria-label="Línea de medición CAD"
                        >
                          {/* Animated bronze dimension line */}
                          <motion.line
                            key={`${rulerMeasurement.x1.toFixed(1)}-${rulerMeasurement.y1.toFixed(1)}-${rulerMeasurement.isLocked ? 'locked' : 'live'}`}
                            x1={rulerMeasurement.x1}
                            y1={rulerMeasurement.y1}
                            x2={rulerMeasurement.x2}
                            y2={rulerMeasurement.y2}
                            stroke="var(--accent)"
                            strokeWidth={1.6 / zoom}
                            strokeDasharray={rulerMeasurement.isLocked ? undefined : `${5 / zoom} ${4 / zoom}`}
                            initial={
                              rulerMeasurement.isLocked && !prefersReducedMotion
                                ? { pathLength: 0 }
                                : { pathLength: 1 }
                            }
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                          />

                          {/* Perpendicular CAD end ticks at P1 and P2 */}
                          <line
                            x1={rulerMeasurement.x1 - rulerMeasurement.perpX * (8 / zoom)}
                            y1={rulerMeasurement.y1 - rulerMeasurement.perpY * (8 / zoom)}
                            x2={rulerMeasurement.x1 + rulerMeasurement.perpX * (8 / zoom)}
                            y2={rulerMeasurement.y1 + rulerMeasurement.perpY * (8 / zoom)}
                            stroke="var(--accent)"
                            strokeWidth={1.4 / zoom}
                          />
                          <line
                            x1={rulerMeasurement.x2 - rulerMeasurement.perpX * (8 / zoom)}
                            y1={rulerMeasurement.y2 - rulerMeasurement.perpY * (8 / zoom)}
                            x2={rulerMeasurement.x2 + rulerMeasurement.perpX * (8 / zoom)}
                            y2={rulerMeasurement.y2 + rulerMeasurement.perpY * (8 / zoom)}
                            stroke="var(--accent)"
                            strokeWidth={1.4 / zoom}
                          />

                          {/* Endpoint architectural target nodes */}
                          <circle
                            cx={rulerMeasurement.x1}
                            cy={rulerMeasurement.y1}
                            r={3.5 / zoom}
                            fill="var(--bg-primary)"
                            stroke="var(--accent)"
                            strokeWidth={1.5 / zoom}
                          />
                          <circle
                            cx={rulerMeasurement.x2}
                            cy={rulerMeasurement.y2}
                            r={3.5 / zoom}
                            fill="var(--accent)"
                            stroke="var(--bg-primary)"
                            strokeWidth={1.1 / zoom}
                          />
                        </svg>
                      )}

                      {/* Floating Metric Readout Badge at Midpoint of CAD Ruler Line (Inverse Scaled) */}
                      {rulerMeasurement && (
                        <div
                          style={{
                            left: `${(rulerMeasurement.midX / fittedW) * 100}%`,
                            top: `${(rulerMeasurement.midY / fittedH) * 100}%`,
                            transform: 'translate(-50%, -145%) scale(calc(1 / var(--zoom)))',
                          }}
                          className="pointer-events-none absolute z-30 bg-[var(--bg-surface)]/95 border border-[var(--accent)] px-2.5 py-1 shadow-xl whitespace-nowrap"
                        >
                          <span className="font-mono text-[11px] font-medium text-[var(--accent)] tabular-nums">
                            {rulerMeasurement.distance.toFixed(2)} m
                          </span>
                        </div>
                      )}

                      {/* LAYER 3: Hotspots Overlay Inside Same Transformed Container (Inverse Scaled!) */}
                      <div className="absolute inset-0 pointer-events-none z-20">
                        {activeHotspots.map((hotspot) => {
                          const isSelected = selectedRoomId === hotspot.id;
                          const isHovered = hoveredRoomId === hotspot.id;
                          const isDragging = draggingHotspotId === hotspot.id;
                          const isActive = isSelected || isHovered || isDragging;

                          return (
                            <button
                              key={hotspot.id}
                              type="button"
                              onPointerDown={(e) => handleHotspotPointerDown(e, hotspot)}
                              onMouseEnter={() => setHoveredRoomId(hotspot.id)}
                              onMouseLeave={() => setHoveredRoomId(null)}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!calibrateMode && !rulerMode) {
                                  handleFocusHotspot(hotspot, false);
                                }
                              }}
                              aria-label={`${hotspot.code} ${hotspot.name} (${hotspot.area})`}
                              style={{
                                left: `${hotspot.x}%`,
                                top: `${hotspot.y}%`,
                                transform: 'translate(-50%, -50%) scale(calc(1 / var(--zoom)))',
                              }}
                              className={`pointer-events-auto absolute group focus-visible:outline-none ${
                                calibrateMode
                                  ? 'cursor-move'
                                  : rulerMode
                                  ? 'pointer-events-none opacity-45'
                                  : 'cursor-pointer'
                              }`}
                            >
                              {/* Subtle Radar Pulse Ring */}
                              {!prefersReducedMotion && !calibrateMode && (
                                <span
                                  className={`absolute inset-0 -m-1.5 rounded-full border ${
                                    isActive
                                      ? 'border-[var(--accent)] animate-ping opacity-55'
                                      : 'border-[var(--accent)]/50 opacity-35'
                                  }`}
                                />
                              )}

                              {/* Crisp Technical Marker Node */}
                              <span
                                className={`relative flex items-center justify-center w-7 h-7 rounded-full border font-mono text-[10px] font-semibold tabular-nums transition-colors shadow-lg ${
                                  calibrateMode
                                    ? isDragging
                                      ? 'bg-[#4E6352] border-[var(--text-primary)] text-[#FAF8F4] ring-2 ring-[var(--accent)]'
                                      : 'bg-[var(--bg-surface)]/95 border-[#4E6352] text-[var(--text-primary)] hover:border-[var(--accent)]'
                                    : isActive
                                    ? 'bg-[var(--accent)] border-[var(--bg-surface)] text-[var(--accent-contrast)]'
                                    : 'bg-[var(--bg-surface)]/95 border-[var(--accent)] text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]'
                                }`}
                              >
                                {calibrateMode ? (
                                  <Move className="w-3 h-3" strokeWidth={1.8} />
                                ) : (
                                  hotspot.code
                                )}
                              </span>

                              {/* Compact Label Tag on Hover or Calibration */}
                              {(isHovered || isDragging) && !selectedRoom && (
                                <span className="pointer-events-none absolute left-1/2 -top-8 -translate-x-1/2 whitespace-nowrap bg-[var(--bg-surface)]/96 border border-[var(--accent)]/75 px-2.5 py-0.5 font-mono text-[9.5px] tracking-[0.1em] text-[var(--text-primary)] shadow-lg">
                                  <span className="text-[var(--accent)] mr-1.5">{hotspot.code}</span>
                                  {hotspot.name} ·{' '}
                                  <span className="text-[var(--accent)]">{hotspot.area}</span>
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              )}

              {/* Floating Hover Readout Pill-Free Badge (Top-Left inside viewport) */}
              <AnimatePresence>
                {hoveredRoom && !selectedRoom && !rulerMode && !calibrateMode && (
                  <motion.div
                    key={hoveredRoom.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 2 }}
                    transition={{ duration: 0.16 }}
                    className="pointer-events-none absolute top-3.5 left-4 z-20 bg-[var(--hud-capsule-bg)] backdrop-blur-md border border-[var(--accent)]/70 px-3 py-1.5 flex items-center gap-2.5"
                  >
                    <span className="font-mono text-[10px] text-[var(--accent)]">
                      {hoveredRoom.code}
                    </span>
                    <span className="text-xs text-[var(--text-primary)] font-medium">
                      {hoveredRoom.name}
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--accent)] tabular-nums">
                      {hoveredRoom.area}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Pan Hint Indicator when Zoomed > 100% */}
              {zoom > 1.01 && !rulerMode && !calibrateMode && !selectedRoom && (
                <div className="pointer-events-none absolute top-3.5 right-4 z-20 bg-[var(--hud-capsule-bg)] backdrop-blur-md border border-[var(--hud-capsule-border)] px-2.5 py-1 font-mono text-[9.5px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                  Arrastra para desplazar · {Math.round(zoom * 100)}%
                </div>
              )}

              {/* Bottom-Left Technical Scale Badge: ESCALA 1:81 + Dynamic Graphic Scale Bar (0m — 2m — 5m) */}
              <div className="pointer-events-none absolute bottom-3.5 left-4 z-20 bg-[var(--glass-bg)] backdrop-blur-sm border border-[var(--border-strong)] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-4 font-mono text-[9.5px] tracking-[0.16em] uppercase">
                  <span className="text-[var(--accent)]">ESCALA 1:{CAD_SCALE_DENOMINATOR}</span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    ZOOM {Math.round(zoom * 100)}%
                  </span>
                </div>

                {/* Dynamic Graphic Scale Bar */}
                <div className="mt-2">
                  <div
                    style={{ width: `${Math.round(scaleBarConfig.totalPx)}px` }}
                    className="relative h-2 border-x border-b border-[var(--text-primary)]/75 transition-[width] duration-200"
                  >
                    {/* First segment fill (0m to 2m or 0m to 1m) */}
                    <div
                      style={{ width: `${scaleBarConfig.midRatio * 100}%` }}
                      className="h-full bg-[var(--accent)]/80 border-r border-[var(--text-primary)]/75"
                    />
                  </div>
                  <div
                    style={{ width: `${Math.round(scaleBarConfig.totalPx)}px` }}
                    className="relative mt-1 flex items-center justify-between font-mono text-[9px] text-[var(--text-muted)] tabular-nums transition-[width] duration-200"
                  >
                    <span>0m</span>
                    <span
                      style={{ left: `${scaleBarConfig.midRatio * 100}%` }}
                      className="absolute -translate-x-1/2 text-[var(--text-primary)]"
                    >
                      {scaleBarConfig.midMeters}m
                    </span>
                    <span className="text-[var(--accent)]">{scaleBarConfig.maxMeters}m</span>
                  </div>
                </div>
              </div>

              {/* FLOATING ROOM DETAIL CARD WITH REAL RENDER & FULLSCREEN BUTTON */}
              <AnimatePresence>
                {selectedRoom && (
                  <motion.div
                    key={selectedRoom.id}
                    initial={{ opacity: 0, y: 16, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.97 }}
                    transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                    role="dialog"
                    aria-label={selectedRoom.name}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute bottom-3.5 right-3.5 left-3.5 sm:left-auto sm:w-[400px] z-30 bg-[var(--bg-surface)]/97 backdrop-blur-md border border-[var(--accent)]/70 shadow-2xl overflow-hidden"
                  >
                    {/* Real Architectural Render Preview */}
                    <div className="relative h-44 sm:h-48 w-full border-b border-[var(--border-subtle)] group">
                      <ArchitecturalImage render={selectedRoom.render} priority />
                      <div
                        style={{ background: 'var(--vignette-bottom)' }}
                        className="pointer-events-none absolute inset-0 opacity-70"
                      />

                      <div className="absolute top-3 left-3 bg-[var(--hud-capsule-bg)] backdrop-blur-md border border-[var(--hud-capsule-border)] px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[var(--accent)] uppercase">
                        {selectedRoom.villaLabel} · {selectedRoom.area}
                      </div>

                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLightboxOpen(true)}
                          aria-label="Ampliar render a pantalla completa"
                          title="Pantalla completa"
                          className="p-1.5 bg-[var(--hud-capsule-bg)] backdrop-blur-md border border-[var(--hud-capsule-border)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                        >
                          <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedRoomId(null)}
                          aria-label="Cerrar ficha de estancia"
                          className="p-1.5 bg-[var(--hud-capsule-bg)] backdrop-blur-md border border-[var(--hud-capsule-border)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.6} />
                        </button>
                      </div>

                      {/* Bottom-right Fullscreen CTA Chip */}
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="absolute bottom-2.5 right-3 inline-flex items-center gap-1.5 bg-[var(--hud-capsule-bg)] backdrop-blur-md border border-[var(--hud-capsule-border)] hover:border-[var(--accent)] px-2.5 py-1 font-mono text-[9.5px] tracking-[0.14em] text-[var(--text-primary)] hover:text-[var(--accent)] uppercase transition-colors"
                      >
                        <Maximize2 className="w-3 h-3" strokeWidth={1.5} />
                        <span>Ver render completo</span>
                      </button>
                    </div>

                    {/* Specification Copy */}
                    <div className="p-4 sm:p-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className="font-serif text-xl sm:text-2xl font-light text-[var(--text-primary)] leading-tight">
                          {selectedRoom.name}
                        </h4>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                          {selectedRoom.render.elevation}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-[var(--text-muted)] font-light leading-relaxed">
                        {selectedRoom.description}
                      </p>

                      {/* Highlighted Materials */}
                      <div className="mt-3.5 pt-3 border-t border-[var(--border-subtle)]">
                        <p className="font-mono text-[9px] tracking-[0.18em] text-[var(--accent)] uppercase flex items-center gap-1.5 mb-2">
                          <Sparkles className="w-3 h-3" strokeWidth={1.5} />
                          <span>Materiales Destacados</span>
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedRoom.materials.map((mat) => (
                            <span
                              key={mat}
                              className="px-2 py-0.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] font-mono text-[9.5px] text-[var(--text-primary)]"
                            >
                              {mat}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Room Prev / Next Navigation */}
                      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => stepSelectedRoom(-1)}
                          className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                          <span>Anterior</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => stepSelectedRoom(1)}
                          className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                        >
                          <span>Siguiente estancia</span>
                          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom Technical Status Strip */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] bg-[var(--glass-bg)] px-5 sm:px-6 py-3 font-mono text-[10px] tracking-[0.15em] text-[var(--text-muted)] uppercase">
              <div className="flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.5} />
                <span>Villa A (Oeste) · Villa B (Este)</span>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <a
                  href={PROJECT_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tabular-nums text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                >
                  {PROJECT_COORDS_DECIMAL}
                </a>
              </div>
              <span className="tabular-nums">
                CAD SVG · {activeLevel.fileNameLabel} · Ctrl+Rueda Zoom
              </span>
            </div>
          </div>

          {/* RIGHT (4 cols): Synchronized Surface Schedule & Room Navigator */}
          <div className="lg:col-span-4 border border-[var(--border-strong)] bg-[var(--bg-primary)] p-6 sm:p-7 flex flex-col justify-between transition-colors duration-300">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
                Cuadro de Superficies CAD · {activeLevel.code}
              </p>
              <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-light text-[var(--text-primary)] leading-snug">
                {activeLevel.title}
              </h3>
              <p className="mt-3 text-sm text-[var(--text-muted)] font-light leading-relaxed">
                {activeLevel.summary}
              </p>

              {/* Built / Exterior Metrics */}
              <div className="mt-5 grid grid-cols-2 gap-4 border-y border-[var(--border-subtle)] py-4">
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.15em] text-[var(--text-muted)] uppercase">
                    Superficie Útil CAD
                  </span>
                  <span className="mt-1 block font-mono text-lg sm:text-xl text-[var(--text-primary)] tabular-nums">
                    {activeLevel.surfaceBuilt}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.15em] text-[var(--text-muted)] uppercase">
                    Exterior / Zonas
                  </span>
                  <span className="mt-1 block font-mono text-lg sm:text-xl text-[var(--accent)] tabular-nums">
                    {activeLevel.surfaceExterior}
                  </span>
                </div>
              </div>

              {/* Clickable Synchronized Room Schedule */}
              <p className="mt-5 mb-2 font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
                Puntos de interés ({activeHotspots.length}) · Clic para enfocar
              </p>
              <ul className="divide-y divide-[var(--border-subtle)]">
                {activeHotspots.map((hotspot) => {
                  const isHighlighted =
                    hoveredRoomId === hotspot.id || selectedRoomId === hotspot.id;
                  return (
                    <li key={hotspot.id}>
                      <button
                        type="button"
                        onMouseEnter={() => setHoveredRoomId(hotspot.id)}
                        onMouseLeave={() => setHoveredRoomId(null)}
                        onClick={() => {
                          if (rulerMode) setRulerMode(false);
                          if (calibrateMode) setCalibrateMode(false);
                          handleFocusHotspot(hotspot, true);
                        }}
                        className={`w-full py-3 flex items-center justify-between gap-3 text-left transition-colors focus-visible:outline-none focus-visible:text-[var(--accent)] ${
                          isHighlighted
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--text-primary)]/85 hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 text-sm font-light min-w-0">
                          <span
                            className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 border shrink-0 ${
                              isHighlighted
                                ? 'border-[var(--accent)] text-[var(--accent)]'
                                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                            }`}
                          >
                            {hotspot.code}
                          </span>
                          <span className="truncate">{hotspot.name}</span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
                            {hotspot.area}
                          </span>
                          <ZoomIn
                            className={`w-3.5 h-3.5 transition-opacity ${
                              isHighlighted ? 'opacity-100 text-[var(--accent)]' : 'opacity-40'
                            }`}
                            strokeWidth={1.5}
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
              <span>Escala 1:{CAD_SCALE_DENOMINATOR} · Base {sheetWidthMm} mm</span>
              {zoom > 1.01 && (
                <button
                  type="button"
                  onClick={handleResetView}
                  className="text-[var(--accent)] hover:underline shrink-0"
                >
                  Restablecer 1:1
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FULLSCREEN RENDER LIGHTBOX MODAL */}
      <AnimatePresence>
        {lightboxOpen && selectedRoom && (
          <motion.div
            key="floorplan-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={() => setLightboxOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={`Render a pantalla completa: ${selectedRoom.name}`}
            style={{ backgroundColor: 'var(--modal-backdrop)' }}
            className="fixed inset-0 z-50 backdrop-blur-md flex items-center justify-center p-4 sm:p-10"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-6xl border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl"
            >
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[var(--border-subtle)] font-mono text-[10px] tracking-[0.18em] uppercase">
                <span className="text-[var(--accent)] truncate">
                  {activeLevel.code} · {selectedRoom.villaLabel} · {selectedRoom.area}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Cerrar vista ampliada"
                  className="inline-flex items-center gap-1.5 text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                >
                  <span>Cerrar (ESC)</span>
                  <X className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>

              {/* Full Render */}
              <div className="relative aspect-[16/10] max-h-[72vh] w-full bg-[var(--bg-primary)]">
                <ArchitecturalImage render={selectedRoom.render} priority />
              </div>

              {/* Footer Caption & Room Stepping */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 border-t border-[var(--border-subtle)]">
                <div>
                  <h4 className="font-serif text-2xl font-light text-[var(--text-primary)]">
                    {selectedRoom.name}
                  </h4>
                  <p className="mt-1 text-xs text-[var(--text-muted)] font-light max-w-2xl">
                    {selectedRoom.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => stepSelectedRoom(-1)}
                    className="px-3 py-2 border border-[var(--border-strong)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] font-mono text-[10px] tracking-[0.14em] uppercase transition-colors"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={() => stepSelectedRoom(1)}
                    className="px-3 py-2 border border-[var(--border-strong)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] font-mono text-[10px] tracking-[0.14em] uppercase transition-colors"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
