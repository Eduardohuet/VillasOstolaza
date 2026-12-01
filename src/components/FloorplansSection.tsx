import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Compass } from 'lucide-react';
import { FLOOR_LEVELS } from '../data/projectData';

export function FloorplansSection() {
  const [selectedId, setSelectedId] = useState(FLOOR_LEVELS[2].id); // Default: Planta Noble +9m
  const [highlightedRoom, setHighlightedRoom] = useState<number | null>(null);

  const activeLevel = FLOOR_LEVELS.find((l) => l.id === selectedId) ?? FLOOR_LEVELS[2];

  return (
    <section
      id="planos"
      className="relative w-full bg-[#141614] border-t border-[#EAE6DF]/10 py-24 sm:py-32 px-6 sm:px-12"
      aria-label="Planos Interactivos por Plantas"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#EAE6DF]/12 pb-8">
          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#B89B72] uppercase">
              04 · Planimetría Arquitectónica
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.4vw,3.9rem)] font-light text-[#EAE6DF] leading-[1.04]">
              Planos Interactivos por Plantas
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#9D988F] font-light leading-relaxed">
            Estructura vectorial preparada para integrar la planimetría CAD interactiva nivel a
            nivel. Selecciona cada cota para consultar su distribución y cuadro de superficies.
          </p>
        </div>

        {/* Interactive Floor Selector Tabs */}
        <div
          role="tablist"
          aria-label="Seleccionar planta arquitectónica"
          className="mt-8 flex items-center gap-2 overflow-x-auto pb-2"
        >
          {FLOOR_LEVELS.map((level) => {
            const isSelected = level.id === activeLevel.id;
            return (
              <button
                key={level.id}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => {
                  setSelectedId(level.id);
                  setHighlightedRoom(null);
                }}
                className={`px-4 py-3 border text-left transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#B89B72] ${
                  isSelected
                    ? 'border-[#B89B72] bg-[#0B0C0B] text-[#EAE6DF]'
                    : 'border-[#EAE6DF]/12 bg-transparent text-[#9D988F] hover:border-[#EAE6DF]/35 hover:text-[#EAE6DF]'
                }`}
              >
                <span className="font-mono text-[10px] tracking-[0.16em] text-[#B89B72] mr-2.5 tabular-nums">
                  {level.cota}
                </span>
                <span className="text-xs sm:text-sm font-medium">{level.name}</span>
              </button>
            );
          })}
        </div>

        {/* Structured CAD Blueprint Stage + Surface Schedule */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Vector Plan Mount Stage (8 cols) */}
          <div
            data-plan-mount={`ostolaza-plan-${activeLevel.id}`}
            className="lg:col-span-8 relative min-h-[420px] sm:min-h-[480px] border border-[#EAE6DF]/15 bg-[#0B0C0B] arch-grid-bg p-6 sm:p-10 flex flex-col justify-between overflow-hidden"
          >
            <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-[#9D988F] uppercase">
              <span>
                {activeLevel.code} · {activeLevel.name}
              </span>
              <span className="text-[#B89B72] tabular-nums">Cota {activeLevel.cota}</span>
            </div>

            {/* Interactive Schematic Vector Floorplan Preview */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeLevel.id}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="my-auto py-6 flex items-center justify-center"
              >
                <svg
                  viewBox="0 0 620 310"
                  className="w-full max-w-[580px] h-auto"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Exterior footprint perimeter */}
                  <rect
                    x="30"
                    y="28"
                    width="560"
                    height="254"
                    stroke="rgba(234,230,223,0.45)"
                    strokeWidth="1.2"
                  />

                  {/* Room Zone 01 */}
                  <rect
                    x="30"
                    y="28"
                    width="245"
                    height="152"
                    fill={
                      highlightedRoom === 0 ? 'rgba(184,155,114,0.18)' : 'rgba(234,230,223,0.03)'
                    }
                    stroke={highlightedRoom === 0 ? '#B89B72' : 'rgba(234,230,223,0.28)'}
                    strokeWidth="1"
                    className="cursor-pointer transition-colors"
                    onMouseEnter={() => setHighlightedRoom(0)}
                    onMouseLeave={() => setHighlightedRoom(null)}
                  />
                  <text
                    x="48"
                    y="58"
                    fill="#B89B72"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    01 · {activeLevel.rooms[0]?.area}
                  </text>
                  <text
                    x="48"
                    y="76"
                    fill="#EAE6DF"
                    fontSize="11.5"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {activeLevel.rooms[0]?.name}
                  </text>

                  {/* Room Zone 02 */}
                  <rect
                    x="275"
                    y="28"
                    width="180"
                    height="152"
                    fill={
                      highlightedRoom === 1 ? 'rgba(184,155,114,0.18)' : 'rgba(234,230,223,0.02)'
                    }
                    stroke={highlightedRoom === 1 ? '#B89B72' : 'rgba(234,230,223,0.28)'}
                    strokeWidth="1"
                    className="cursor-pointer transition-colors"
                    onMouseEnter={() => setHighlightedRoom(1)}
                    onMouseLeave={() => setHighlightedRoom(null)}
                  />
                  <text
                    x="292"
                    y="58"
                    fill="#B89B72"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    02 · {activeLevel.rooms[1]?.area}
                  </text>
                  <text
                    x="292"
                    y="76"
                    fill="#EAE6DF"
                    fontSize="11"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {activeLevel.rooms[1]?.name}
                  </text>

                  {/* Room Zone 03 (Exterior Terrace / Pool / Side Wing) */}
                  <rect
                    x="30"
                    y="180"
                    width="425"
                    height="102"
                    fill={
                      highlightedRoom === 2 ? 'rgba(184,155,114,0.16)' : 'rgba(78,99,82,0.08)'
                    }
                    stroke={highlightedRoom === 2 ? '#B89B72' : 'rgba(184,155,114,0.4)'}
                    strokeWidth="1"
                    strokeDasharray="4 3"
                    className="cursor-pointer transition-colors"
                    onMouseEnter={() => setHighlightedRoom(2)}
                    onMouseLeave={() => setHighlightedRoom(null)}
                  />
                  <text
                    x="48"
                    y="212"
                    fill="#B89B72"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    03 · {activeLevel.rooms[2]?.area}
                  </text>
                  <text
                    x="48"
                    y="230"
                    fill="#EAE6DF"
                    fontSize="11.5"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {activeLevel.rooms[2]?.name}
                  </text>

                  {/* Room Zone 04 (Atrium Bamboo / Vertical Core) */}
                  <rect
                    x="455"
                    y="28"
                    width="135"
                    height="254"
                    fill={
                      highlightedRoom === 3 ? 'rgba(78,99,82,0.34)' : 'rgba(78,99,82,0.14)'
                    }
                    stroke={highlightedRoom === 3 ? '#B89B72' : '#4E6352'}
                    strokeWidth="1.2"
                    className="cursor-pointer transition-colors"
                    onMouseEnter={() => setHighlightedRoom(3)}
                    onMouseLeave={() => setHighlightedRoom(null)}
                  />
                  <text
                    x="470"
                    y="58"
                    fill="#B89B72"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    04 · {activeLevel.rooms[3]?.area}
                  </text>
                  <text
                    x="470"
                    y="76"
                    fill="#EAE6DF"
                    fontSize="10.5"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {activeLevel.rooms[3]?.name}
                  </text>

                  {/* Architectural dimension ticks */}
                  <line
                    x1="30"
                    y1="14"
                    x2="590"
                    y2="14"
                    stroke="rgba(157,152,143,0.35)"
                    strokeWidth="0.7"
                  />
                  <text
                    x="284"
                    y="10"
                    fill="#9D988F"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    22.40 m
                  </text>
                  <line
                    x1="14"
                    y1="28"
                    x2="14"
                    y2="282"
                    stroke="rgba(157,152,143,0.35)"
                    strokeWidth="0.7"
                  />
                </svg>
              </motion.div>
            </AnimatePresence>

            {/* Bottom Legend inside Plan Stage */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EAE6DF]/12 pt-4 font-mono text-[10px] tracking-[0.16em] text-[#9D988F] uppercase">
              <div className="flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 text-[#B89B72]" strokeWidth={1.5} />
                <span>Orientación Sur · Vista Bahía &amp; Ladera</span>
              </div>
              <span>Contenedor CAD Vectorial · Escala 1:75</span>
            </div>
          </div>

          {/* Right: Surface Breakdown & Level Specs (4 cols) */}
          <div className="lg:col-span-4 border border-[#EAE6DF]/15 bg-[#0B0C0B] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#B89B72] uppercase">
                Memoria de Superficies · {activeLevel.code}
              </p>
              <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-light text-[#EAE6DF]">
                {activeLevel.name}
              </h3>
              <p className="mt-3 text-sm text-[#9D988F] font-light leading-relaxed">
                {activeLevel.summary}
              </p>

              {/* Two primary area figures */}
              <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#EAE6DF]/12 py-4">
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.16em] text-[#9D988F] uppercase">
                    Construida Interior
                  </span>
                  <span className="mt-1 block font-mono text-xl text-[#EAE6DF] tabular-nums">
                    {activeLevel.surfaceBuilt}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] tracking-[0.16em] text-[#9D988F] uppercase">
                    Terrazas &amp; Exterior
                  </span>
                  <span className="mt-1 block font-mono text-xl text-[#B89B72] tabular-nums">
                    {activeLevel.surfaceExterior}
                  </span>
                </div>
              </div>

              {/* Interactive Room Schedule */}
              <ul className="mt-6 divide-y divide-[#EAE6DF]/10">
                {activeLevel.rooms.map((room, idx) => {
                  const isHighlighted = highlightedRoom === idx;
                  return (
                    <li
                      key={room.name}
                      onMouseEnter={() => setHighlightedRoom(idx)}
                      onMouseLeave={() => setHighlightedRoom(null)}
                      className={`py-3 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                        isHighlighted ? 'text-[#B89B72]' : 'text-[#EAE6DF]/85'
                      }`}
                    >
                      <span className="text-sm font-light">
                        <span className="font-mono text-[10px] text-[#9D988F] mr-2.5 tabular-nums">
                          0{idx + 1}
                        </span>
                        {room.name}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#EAE6DF]">
                        {room.area}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="mt-8 pt-4 border-t border-[#EAE6DF]/10 font-mono text-[10px] tracking-[0.14em] text-[#9D988F] uppercase">
              Pasa el cursor sobre cada estancia para localizarla en planta.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
