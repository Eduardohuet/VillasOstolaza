import { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from 'motion/react';
import { ArrowDown } from 'lucide-react';
import { RENDERS } from '../data/projectData';
import { ArchitecturalImage } from './ArchitecturalImage';

export function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.35,
  });

  // Z-axis smooth camera dive into Dron1 aerial render
  const imageScale = useTransform(smooth, [0, 1], [1.0, 1.24]);
  const imageBrightness = useTransform(smooth, [0, 0.75, 1], [0.76, 0.9, 0.68]);

  // Architectural hairline frame expanding to full bleed
  const frameInset = useTransform(smooth, [0, 0.75], ['4.5%', '0%']);
  const frameOpacity = useTransform(smooth, [0, 0.65, 0.9], [0.72, 0.4, 0]);

  // Lateral split parallax for giant editorial headline
  const leftWordX = useTransform(smooth, [0, 0.72], ['0%', '-24%']);
  const rightWordX = useTransform(smooth, [0, 0.72], ['0%', '24%']);
  const titleOpacity = useTransform(smooth, [0, 0.55, 0.78], [1, 0.85, 0]);
  const titleScale = useTransform(smooth, [0, 0.75], [1, 1.07]);

  // Secondary dive caption appearing once the frame expands
  const deepCaptionOpacity = useTransform(smooth, [0.55, 0.78, 0.98], [0, 1, 0.85]);
  const deepCaptionY = useTransform(smooth, [0.55, 0.82], [28, 0]);

  // Scroll cue fade out
  const cueOpacity = useTransform(smooth, [0, 0.25], [1, 0]);

  return (
    <section
      id="hero"
      ref={containerRef}
      className="relative h-[220vh] bg-[#0B0C0B]"
      aria-label="Villas Ostolaza — Portada"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Background Aerial Render with Z-axis zoom */}
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : {
                  scale: imageScale,
                }
          }
          className="absolute inset-0 will-change-transform"
        >
          <ArchitecturalImage render={RENDERS.dron1} priority />
          <motion.div
            style={prefersReducedMotion ? { opacity: 0.35 } : { opacity: imageBrightness }}
            className="absolute inset-0 bg-gradient-to-b from-[#0B0C0B]/70 via-[#0B0C0B]/25 to-[#0B0C0B]/85 mix-blend-multiply"
          />
          {/* Controlled contrast scrim for WCAG legibility across bright sky & roof */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0B]/90 via-[#0B0C0B]/25 to-[#0B0C0B]/65" />
        </motion.div>

        {/* Expanding Fine Architectural Frame */}
        <motion.div
          aria-hidden="true"
          style={
            prefersReducedMotion
              ? { inset: '4%' }
              : {
                  top: frameInset,
                  right: frameInset,
                  bottom: frameInset,
                  left: frameInset,
                  opacity: frameOpacity,
                }
          }
          className="pointer-events-none absolute z-10 border border-[#EAE6DF]/30"
        >
          {/* Precision architectural corner crosshairs */}
          <span className="absolute -top-[1px] -left-[1px] w-4 h-4 border-t border-l border-[#B89B72]" />
          <span className="absolute -top-[1px] -right-[1px] w-4 h-4 border-t border-r border-[#B89B72]" />
          <span className="absolute -bottom-[1px] -left-[1px] w-4 h-4 border-b border-l border-[#B89B72]" />
          <span className="absolute -bottom-[1px] -right-[1px] w-4 h-4 border-b border-r border-[#B89B72]" />
        </motion.div>

        {/* Primary Typographic Statement with Opposing Horizontal Parallax */}
        <div className="relative z-20 h-full max-w-[1440px] mx-auto px-6 sm:px-12 flex flex-col justify-between pt-28 pb-10">
          {/* Discreet Technical Metadata Line (Zero-pill discipline) */}
          <motion.div
            style={prefersReducedMotion ? undefined : { opacity: titleOpacity }}
            className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAE6DF]/15 pb-4"
          >
            <p className="font-mono text-[11px] sm:text-xs tracking-[0.2em] text-[#EAE6DF]/90 uppercase">
              <span>2 Villas Unifamiliares</span>
              <span aria-hidden="true" className="mx-2.5 text-[#B89B72]">
                ·
              </span>
              <span>Obra Nueva</span>
              <span aria-hidden="true" className="mx-2.5 text-[#B89B72]">
                ·
              </span>
              <span className="text-[#B89B72]">100 % Vendidas</span>
            </p>
            <p className="font-mono text-[11px] tracking-[0.18em] text-[#9D988F] uppercase hidden sm:block">
              Paseo de Igueldo 84 · Donostia–San Sebastián
            </p>
          </motion.div>

          {/* Center Giant Editorial Headline */}
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : {
                    opacity: titleOpacity,
                    scale: titleScale,
                  }
            }
            className="my-auto text-center select-none will-change-transform"
          >
            <h1 className="font-serif font-light tracking-[0.04em] text-[#EAE6DF] leading-[0.94]">
              <motion.span
                style={prefersReducedMotion ? undefined : { x: leftWordX }}
                className="block text-[clamp(2.6rem,7.2vw,6.8rem)] uppercase will-change-transform"
              >
                Arquitectura Esculpida
              </motion.span>
              <motion.span
                style={prefersReducedMotion ? undefined : { x: rightWordX }}
                className="block text-[clamp(2.4rem,6.8vw,6.4rem)] italic font-light text-[#EAE6DF]/95 mt-1 will-change-transform"
              >
                en <span className="not-italic text-[#B89B72]">Igueldo</span>
              </motion.span>
            </h1>
            <p className="mt-7 max-w-xl mx-auto text-sm sm:text-base text-[#EAE6DF]/80 font-light leading-relaxed tracking-[0.015em]">
              Dos residencias contemporáneas escalonadas sobre la ladera atlántica de San
              Sebastián, concebidas en piedra natural, roble y vidrio hacia el horizonte.
            </p>
          </motion.div>

          {/* Deep-Scroll Reveal Caption (when camera enters the villas) */}
          <motion.div
            style={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: deepCaptionOpacity,
                    y: deepCaptionY,
                  }
            }
            className="pointer-events-none absolute inset-x-6 sm:inset-x-12 bottom-24 z-20 max-w-2xl mx-auto text-center"
          >
            <p className="font-mono text-[11px] tracking-[0.24em] text-[#B89B72] uppercase mb-3">
              Cota +42m · Implantación Topográfica
            </p>
            <p className="font-serif text-2xl sm:text-4xl font-light text-[#EAE6DF] leading-snug">
              Del solárium sobre el Cantábrico al patio secreto de bambú.
            </p>
          </motion.div>

          {/* Bottom Scroll Cue & Project Attribution */}
          <div className="flex items-end justify-between gap-6">
            <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.18em] text-[#9D988F] uppercase">
              <span className="text-[#EAE6DF]/80">Promoción</span>
              <span aria-hidden="true" className="mx-2 text-[#B89B72]">
                /
              </span>
              <span>Rocalisa Homes</span>
            </div>

            <motion.a
              href="#recorrido"
              data-cursor="EXPLORAR"
              style={prefersReducedMotion ? undefined : { opacity: cueOpacity }}
              className="group flex items-center gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.2em] text-[#EAE6DF] uppercase hover:text-[#B89B72] transition-colors"
            >
              <span>Descender por cotas</span>
              <span className="w-8 h-8 border border-[#EAE6DF]/30 group-hover:border-[#B89B72] flex items-center justify-center transition-colors">
                <ArrowDown className="w-3.5 h-3.5" strokeWidth={1.5} />
              </span>
            </motion.a>
          </div>
        </div>
      </div>
    </section>
  );
}
