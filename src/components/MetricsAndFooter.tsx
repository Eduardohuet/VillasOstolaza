import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, useInView, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowUpRight, X, Check, MapPin } from 'lucide-react';
import {
  PROMOTION_METRICS,
  PROJECT_COORDS_DECIMAL,
  PROJECT_COORDS_DMS,
  PROJECT_MAPS_URL,
  type MetricItem,
} from '../data/projectData';

function AnimatedCounter({ item }: { item: MetricItem }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion) {
      setDisplay(item.value);
      return;
    }

    const duration = 1200;
    const start = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * item.value));
      if (t < 1) {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [inView, item.value, prefersReducedMotion]);

  return (
    <div
      ref={ref}
      className="py-8 sm:py-10 flex flex-col justify-between border-t border-[var(--border-subtle)]"
    >
      <p className="font-serif text-[clamp(2.8rem,5vw,4.6rem)] font-light text-[var(--text-primary)] leading-none tabular-nums">
        {display}
        <span className="text-[var(--accent)] text-[0.55em] font-mono ml-1">{item.suffix}</span>
      </p>
      <div className="mt-5">
        <p className="text-sm sm:text-base text-[var(--text-primary)] font-normal">{item.label}</p>
        <p className="mt-1 font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)]">
          {item.detail}
        </p>
      </div>
    </div>
  );
}

interface InquiryFormState {
  name: string;
  company: string;
  email: string;
  phone: string;
  projectType: string;
  message: string;
}

const INITIAL_FORM: InquiryFormState = {
  name: '',
  company: '',
  email: '',
  phone: '',
  projectType: 'Promoción Residencial de Lujo',
  message: '',
};

export function MetricsAndFooter() {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<InquiryFormState>(INITIAL_FORM);
  const [error, setError] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError('Por favor, indica tu nombre y un correo electrónico válido.');
      return;
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(form.email.trim())) {
      setError('El formato del correo electrónico no es válido.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setModalOpen(false);
    setTimeout(() => {
      setSubmitted(false);
      setError('');
      setForm(INITIAL_FORM);
    }, 250);
  };

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resetAndClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  return (
    <>
      {/* 7A. PROMOTION SUCCESS METRICS */}
      <section
        id="metricas"
        className="relative w-full bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] py-24 sm:py-32 px-6 sm:px-12 transition-colors duration-300"
        aria-label="Métricas de la Promoción"
      >
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10">
            <div>
              <p className="font-mono text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
                07 · Cifras de la Promoción
              </p>
              <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,4rem)] font-light text-[var(--text-primary)] leading-[1.04]">
                Solidez Inmobiliaria en Igueldo
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--text-muted)] font-light leading-relaxed">
              Villas Ostolaza representa el equilibrio entre singularidad arquitectónica, ubicación
              irrepetible y ejecución financiera rigurosa desarrollada por Rocalisa Homes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-8 gap-y-2">
            {PROMOTION_METRICS.map((item) => (
              <AnimatedCounter key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* 7B. SHOWCASE FOOTER & TOCAO GRUPO CREATIVO CTA */}
      <footer
        id="contacto"
        className="relative w-full bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] pt-20 pb-12 px-6 sm:px-12 transition-colors duration-300"
      >
        <div className="max-w-[1440px] mx-auto">
          {/* Showcase Callout for Real Estate Developers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end border-b border-[var(--border-subtle)] pb-16">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
                Showcase Interactivo de Arquitectura
              </p>
              <h2 className="mt-4 font-serif text-[clamp(2rem,4.2vw,3.8rem)] font-light text-[var(--text-primary)] leading-[1.06]">
                ¿Promueves arquitectura singular? Convierte tu proyecto en una experiencia
                memorable.
              </h2>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:items-start lg:items-end justify-end gap-5">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                data-cursor="EXPLORAR"
                className="group inline-flex items-center gap-3 px-6 sm:px-7 py-4 bg-[var(--text-primary)] hover:bg-[var(--accent)] text-[var(--bg-primary)] hover:text-[var(--accent-contrast)] font-mono text-[11px] sm:text-xs tracking-[0.16em] uppercase transition-colors duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <span>Solicitar una web así para tu promoción</span>
                <ArrowUpRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={1.7}
                />
              </button>
              <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-muted)] lg:text-right">
                Experiencia Web &amp; Visualización 3D por{' '}
                <span className="text-[var(--text-primary)]">tocao Grupo Creativo</span>
              </p>
            </div>
          </div>

          {/* Quiet Architectural Footer Columns */}
          <div className="pt-10 grid grid-cols-1 md:grid-cols-3 gap-8 items-start text-xs text-[var(--text-muted)]">
            <div>
              <p className="font-serif text-xl tracking-[0.18em] text-[var(--text-primary)] uppercase">
                Villas Ostolaza
              </p>
              <p className="mt-2 font-light leading-relaxed">
                Paseo de Igueldo 84 · 20008 Donostia–San Sebastián, España.
                <br />
                Promoción residencial desarrollada por Rocalisa Homes.
              </p>
            </div>

            <div className="font-mono text-[11px] tracking-[0.14em] uppercase space-y-2 md:text-center">
              <a
                href={PROJECT_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Abrir ubicación exacta en Google Maps"
                className="inline-flex items-center gap-1.5 text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors tabular-nums"
              >
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" strokeWidth={1.6} />
                <span>{PROJECT_COORDS_DECIMAL}</span>
                <ArrowUpRight className="w-3 h-3 opacity-70" strokeWidth={1.6} />
              </a>
              <p className="text-[10px] tabular-nums">{PROJECT_COORDS_DMS}</p>
              <p>Cota +42m Cubierta · 0m Garaje</p>
            </div>

            <div className="md:text-right space-y-2">
              <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--text-primary)] uppercase">
                tocao Grupo Creativo
              </p>
              <p className="font-light">
                Dirección de Arte · Desarrollo Web · Visualización Arquitectónica 3D
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* INTERACTIVE INQUIRY MODAL FOR TOCAO GRUPO CREATIVO */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            key="inquiry-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={resetAndClose}
            style={{ backgroundColor: 'var(--modal-backdrop)' }}
            className="fixed inset-0 z-[85] backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="inquiry-modal-title"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 sm:p-10 my-auto shadow-2xl"
            >
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Cerrar formulario"
                className="absolute top-5 right-5 p-2 border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>

              {submitted ? (
                <div className="py-10 text-center">
                  <div className="w-12 h-12 mx-auto border border-[var(--accent)] text-[var(--accent)] flex items-center justify-center">
                    <Check className="w-5 h-5" strokeWidth={1.6} />
                  </div>
                  <p className="mt-6 font-mono text-[11px] tracking-[0.2em] text-[var(--accent)] uppercase">
                    Solicitud Recibida
                  </p>
                  <h3 className="mt-2 font-serif text-3xl font-light text-[var(--text-primary)]">
                    Gracias, {form.name}
                  </h3>
                  <p className="mt-3 text-sm text-[var(--text-muted)] font-light max-w-md mx-auto leading-relaxed">
                    El equipo de dirección creativa de tocao Grupo Creativo revisará los detalles de
                    tu promoción y contactará contigo en menos de 24 horas laborables.
                  </p>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="mt-8 px-6 py-3 border border-[var(--border-strong)] hover:border-[var(--accent)] text-[var(--text-primary)] font-mono text-xs tracking-[0.16em] uppercase transition-colors"
                  >
                    Volver a Villas Ostolaza
                  </button>
                </div>
              ) : (
                <>
                  <p className="font-mono text-[10px] tracking-[0.22em] text-[var(--accent)] uppercase">
                    tocao Grupo Creativo · Real Estate Digital
                  </p>
                  <h3
                    id="inquiry-modal-title"
                    className="mt-2 font-serif text-3xl font-light text-[var(--text-primary)] leading-tight"
                  >
                    Solicitar una web así para tu promoción
                  </h3>
                  <p className="mt-2 text-sm text-[var(--text-muted)] font-light">
                    Diseñamos lanzamientos digitales, visualización 3D y maquetas interactivas para
                    promotoras y estudios de arquitectura.
                  </p>

                  <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="inq-name"
                          className="block font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase mb-1.5"
                        >
                          Nombre completo *
                        </label>
                        <input
                          id="inq-name"
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Elena Etxebarria"
                          className="w-full px-3.5 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-strong)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="inq-company"
                          className="block font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase mb-1.5"
                        >
                          Promotora / Estudio
                        </label>
                        <input
                          id="inq-company"
                          type="text"
                          value={form.company}
                          onChange={(e) => setForm({ ...form, company: e.target.value })}
                          placeholder="Rocalisa Homes"
                          className="w-full px-3.5 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-strong)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="inq-email"
                          className="block font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase mb-1.5"
                        >
                          Correo electrónico *
                        </label>
                        <input
                          id="inq-email"
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="contacto@promotora.es"
                          className="w-full px-3.5 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-strong)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="inq-phone"
                          className="block font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase mb-1.5"
                        >
                          Teléfono
                        </label>
                        <input
                          id="inq-phone"
                          type="tel"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="+34 600 000 000"
                          className="w-full px-3.5 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-strong)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="inq-type"
                        className="block font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase mb-1.5"
                      >
                        Tipología del proyecto
                      </label>
                      <select
                        id="inq-type"
                        value={form.projectType}
                        onChange={(e) => setForm({ ...form, projectType: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-strong)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] focus:outline-none transition-colors"
                      >
                        <option value="Promoción Residencial de Lujo">
                          Promoción Residencial de Lujo
                        </option>
                        <option value="Villas Unifamiliares Exclusivas">
                          Villas Unifamiliares Exclusivas
                        </option>
                        <option value="Edificio Residencial / Obra Nueva">
                          Edificio Residencial / Obra Nueva
                        </option>
                        <option value="Maqueta 3D WebGL & Visualización">
                          Maqueta 3D WebGL &amp; Visualización
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="inq-msg"
                        className="block font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase mb-1.5"
                      >
                        Detalles de la promoción
                      </label>
                      <textarea
                        id="inq-msg"
                        rows={3}
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Ubicación, número de unidades, fecha estimada de lanzamiento comercial..."
                        className="w-full px-3.5 py-2.5 bg-[var(--bg-primary)] border border-[var(--border-strong)] focus:border-[var(--accent)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/55 focus:outline-none transition-colors resize-none"
                      />
                    </div>

                    {error && (
                      <p role="alert" className="text-xs text-[#C85A3A] font-mono">
                        {error}
                      </p>
                    )}

                    <div className="pt-2 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={resetAndClose}
                        className="px-4 py-2.5 border border-[var(--border-subtle)] text-xs font-mono uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-[var(--accent)] hover:bg-[var(--text-primary)] text-[var(--accent-contrast)] hover:text-[var(--bg-primary)] font-mono text-xs tracking-[0.16em] uppercase transition-colors"
                      >
                        Enviar solicitud
                      </button>
                    </div>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
