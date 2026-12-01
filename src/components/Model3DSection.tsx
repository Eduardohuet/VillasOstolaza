import { useState, useRef, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import { Rotate3d, Sun, Sunset, Maximize2, Layers } from 'lucide-react';

type CameraPreset = 'aerea' | 'alzado' | 'bambu' | 'seccion';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { label: string; rotX: number; rotY: number; scale: number; note: string }
> = {
  aerea: {
    label: 'Vista Aérea',
    rotX: 56,
    rotY: -36,
    scale: 1,
    note: 'Implantación gemela en ladera · Cubiertas solárium y pérgola este',
  },
  alzado: {
    label: 'Alzado Sur',
    rotX: 16,
    rotY: -8,
    scale: 1.06,
    note: 'Zócalo en mampostería de piedra natural y piscinas desbordantes',
  },
  bambu: {
    label: 'Patio Bambú',
    rotX: 44,
    rotY: 32,
    scale: 1.08,
    note: 'Atrio interior acristalado de triple altura · Luz cenital',
  },
  seccion: {
    label: 'Sección Cotas',
    rotX: 28,
    rotY: -64,
    scale: 1.02,
    note: 'Escalonamiento topográfico desde Cota +18m hasta Garaje 0m',
  },
};

export function Model3DSection() {
  const [preset, setPreset] = useState<CameraPreset>('aerea');
  const [lighting, setLighting] = useState<'dia' | 'atardecer'>('dia');
  const [wireframeOnly, setWireframeOnly] = useState(false);

  const [rotation, setRotation] = useState({ x: 56, y: -36 });
  const dragState = useRef<{ active: boolean; startX: number; startY: number; baseX: number; baseY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    baseX: 56,
    baseY: -36,
  });

  const handleSelectPreset = (key: CameraPreset) => {
    setPreset(key);
    setRotation({ x: CAMERA_PRESETS[key].rotX, y: CAMERA_PRESETS[key].rotY });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: rotation.x,
      baseY: rotation.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    setRotation({
      x: Math.max(8, Math.min(78, dragState.current.baseX - dy * 0.28)),
      y: dragState.current.baseY + dx * 0.35,
    });
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const currentPreset = CAMERA_PRESETS[preset];

  return (
    <section
      id="maqueta-3d"
      className="relative min-h-screen w-full bg-[#0B0C0B] border-t border-[#EAE6DF]/10 flex flex-col justify-between py-20 sm:py-24 px-6 sm:px-12 overflow-hidden"
      aria-label="Experiencia 3D en Tiempo Real"
    >
      {/* Subtle ambient light radial tailored to lighting mode */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          lighting === 'atardecer'
            ? 'bg-[radial-gradient(ellipse_at_65%_40%,rgba(184,155,114,0.16),transparent_62%)]'
            : 'bg-[radial-gradient(ellipse_at_50%_40%,rgba(78,99,82,0.14),transparent_62%)]'
        }`}
      />

      <div className="relative z-10 max-w-[1440px] w-full mx-auto flex-1 flex flex-col justify-between gap-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#EAE6DF]/12 pb-8">
          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#B89B72] uppercase">
              03 · Visor Volumétrico Interactivo
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,4rem)] font-light tracking-[0.02em] text-[#EAE6DF] uppercase leading-[1.02]">
              Experiencia 3D en Tiempo Real
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#9D988F] font-light leading-relaxed">
            Escenario arquitectónico preparado para la maqueta WebGL interactiva de Villas Ostolaza.
            Arrastra el volumen para orbitar la geometría escalonada o selecciona una cámara de
            estudio.
          </p>
        </div>

        {/* Dedicated Full-Stage Three.js Ready Container */}
        <div
          id="ostolaza-three-stage"
          data-three-mount="ostolaza-model"
          data-cursor="ARRASTRAR"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative flex-1 min-h-[500px] sm:min-h-[560px] w-full border border-[#EAE6DF]/15 bg-[#101210] arch-grid-fine overflow-hidden select-none touch-none flex items-center justify-center"
        >
          {/* Architectural corner registration marks */}
          <span className="pointer-events-none absolute top-4 left-4 w-5 h-5 border-t border-l border-[#B89B72]/70" />
          <span className="pointer-events-none absolute top-4 right-4 w-5 h-5 border-t border-r border-[#B89B72]/70" />
          <span className="pointer-events-none absolute bottom-4 left-4 w-5 h-5 border-b border-l border-[#B89B72]/70" />
          <span className="pointer-events-none absolute bottom-4 right-4 w-5 h-5 border-b border-r border-[#B89B72]/70" />

          {/* Top-left stage telemetry */}
          <div className="pointer-events-none absolute top-6 left-7 z-20 flex flex-col gap-1">
            <span className="font-mono text-[10px] tracking-[0.2em] text-[#B89B72] uppercase">
              Módulo WebGL / Three.js · Contenedor Preparado
            </span>
            <span className="font-mono text-[11px] text-[#EAE6DF]/80 tabular-nums">
              AZIMUT {Math.round(rotation.y)}° · ELEVACIÓN {Math.round(rotation.x)}°
            </span>
          </div>

          {/* Top-right lighting & wireframe controls */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-5 right-6 z-20 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => setLighting(lighting === 'dia' ? 'atardecer' : 'dia')}
              className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#EAE6DF]/20 bg-[#0B0C0B]/80 hover:border-[#B89B72] text-[#EAE6DF] font-mono text-[10px] tracking-[0.14em] uppercase transition-colors whitespace-nowrap"
            >
              {lighting === 'dia' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#B89B72]" strokeWidth={1.5} />
                  <span>Luz Día</span>
                </>
              ) : (
                <>
                  <Sunset className="w-3.5 h-3.5 text-[#B89B72]" strokeWidth={1.5} />
                  <span>Atardecer</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setWireframeOnly((v) => !v)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 border font-mono text-[10px] tracking-[0.14em] uppercase transition-colors whitespace-nowrap ${
                wireframeOnly
                  ? 'border-[#B89B72] bg-[#B89B72] text-[#0B0C0B]'
                  : 'border-[#EAE6DF]/20 bg-[#0B0C0B]/80 text-[#EAE6DF] hover:border-[#B89B72]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Alámbrico</span>
            </button>
          </div>

          {/* Interactive 3D CSS-Perspective Architectural Massing Preview */}
          <div
            className="relative w-full h-full flex items-center justify-center"
            style={{ perspective: '1200px' }}
          >
            <motion.div
              animate={{
                rotateX: rotation.x,
                rotateZ: rotation.y,
                scale: currentPreset.scale,
              }}
              transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-[320px] sm:w-[460px] h-[220px] sm:h-[300px]"
            >
              {/* Site Terrain Base Plate */}
              <div
                className="absolute inset-0 border border-[#EAE6DF]/25"
                style={{
                  background: wireframeOnly
                    ? 'transparent'
                    : lighting === 'atardecer'
                    ? 'linear-gradient(135deg, rgba(48,42,35,0.65), rgba(20,22,20,0.85))'
                    : 'linear-gradient(135deg, rgba(46,58,48,0.45), rgba(20,22,20,0.85))',
                }}
              >
                {/* Topographic contour lines */}
                <svg viewBox="0 0 460 300" className="w-full h-full opacity-35" fill="none">
                  <path d="M0 70 Q150 45 300 80 T460 65" stroke="#B89B72" strokeWidth="0.7" />
                  <path d="M0 140 Q180 120 320 155 T460 135" stroke="#EAE6DF" strokeWidth="0.6" />
                  <path d="M0 220 Q160 205 330 235 T460 210" stroke="#EAE6DF" strokeWidth="0.6" />
                </svg>
              </div>

              {/* Stone Masonry Plinth Volume (Basamento Cota +0m to +12m) */}
              <div
                style={{
                  transform: 'translateZ(26px)',
                  background: wireframeOnly ? 'transparent' : 'rgba(130, 121, 107, 0.24)',
                }}
                className="absolute left-[10%] top-[24%] w-[64%] h-[54%] border border-[#EAE6DF]/55"
              >
                {/* Glazed Infinity Pools */}
                <div className="absolute -bottom-0.5 left-[4%] w-[26%] h-[18%] border border-[#B89B72] bg-[#4E6352]/40" />
                <div className="absolute -bottom-0.5 left-[48%] w-[26%] h-[18%] border border-[#B89B72] bg-[#4E6352]/40" />
              </div>

              {/* Villa Oeste Upper Volume (Cota +12m to +18m) */}
              <div
                style={{
                  transform: 'translateZ(68px)',
                  background: wireframeOnly
                    ? 'transparent'
                    : lighting === 'atardecer'
                    ? 'rgba(184, 155, 114, 0.22)'
                    : 'rgba(234, 230, 223, 0.16)',
                }}
                className="absolute left-[13%] top-[22%] w-[27%] h-[42%] border border-[#EAE6DF]/80"
              >
                {/* Interior Bamboo Patio Cutout */}
                <div className="absolute left-[32%] top-[28%] w-[36%] h-[36%] border border-[#4E6352] bg-[#4E6352]/35" />
              </div>

              {/* Villa Este Upper Volume (Stepped higher on Igueldo slope) */}
              <div
                style={{
                  transform: 'translateZ(82px)',
                  background: wireframeOnly
                    ? 'transparent'
                    : lighting === 'atardecer'
                    ? 'rgba(184, 155, 114, 0.28)'
                    : 'rgba(234, 230, 223, 0.2)',
                }}
                className="absolute left-[44%] top-[18%] w-[28%] h-[46%] border border-[#EAE6DF]/90"
              >
                {/* Interior Bamboo Patio Cutout */}
                <div className="absolute left-[32%] top-[28%] w-[36%] h-[36%] border border-[#4E6352] bg-[#4E6352]/35" />
              </div>

              {/* Rooftop Solariums */}
              <div
                style={{ transform: 'translateZ(96px)' }}
                className="absolute left-[46%] top-[20%] w-[24%] h-[42%] border border-dashed border-[#B89B72]/80"
              />

              {/* Eastern Pergola / Barbecue Pavilion */}
              <div
                style={{
                  transform: 'translateZ(42px)',
                  background: wireframeOnly ? 'transparent' : 'rgba(234, 230, 223, 0.14)',
                }}
                className="absolute right-[6%] top-[34%] w-[14%] h-[22%] border border-[#EAE6DF]/70"
              />
            </motion.div>
          </div>

          {/* Bottom Bar inside 3D Stage */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-5 inset-x-6 z-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 text-xs text-[#EAE6DF]/80">
              <Rotate3d className="w-4 h-4 text-[#B89B72] shrink-0" strokeWidth={1.5} />
              <span className="font-light">{currentPreset.note}</span>
            </div>

            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-[#9D988F] uppercase">
              <Maximize2 className="w-3.5 h-3.5 text-[#B89B72]" strokeWidth={1.5} />
              <span>Escena preparada para glTF / Three.js</span>
            </div>
          </div>
        </div>

        {/* Camera Preset Selector Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key, idx) => {
            const item = CAMERA_PRESETS[key];
            const isSelected = preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectPreset(key)}
                className={`text-left px-4 py-3.5 border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B89B72] ${
                  isSelected
                    ? 'border-[#B89B72] bg-[#141614] text-[#EAE6DF]'
                    : 'border-[#EAE6DF]/12 bg-[#0B0C0B] text-[#9D988F] hover:border-[#EAE6DF]/35 hover:text-[#EAE6DF]'
                }`}
              >
                <span className="block font-mono text-[10px] tracking-[0.18em] text-[#B89B72] uppercase">
                  Cámara 0{idx + 1}
                </span>
                <span className="mt-1 block text-sm font-medium whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
