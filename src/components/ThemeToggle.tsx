import { useId } from 'react';
import { motion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';
  const rawId = useId();
  const maskId = `theme-moon-mask-${rawId.replace(/:/g, '')}`;

  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e)}
      aria-label={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
      title={isLight ? 'Modo Oscuro · Obsidiana' : 'Modo Claro · Piedra Caliza'}
      className={`relative w-9 h-9 rounded-full border border-[var(--border-strong)] bg-[var(--glass-bg)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${className}`}
    >
      <motion.svg
        viewBox="0 0 24 24"
        className="w-4 h-4 overflow-visible"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ rotate: isLight ? 0 : -22 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="24" height="24" fill="white" />
            <motion.circle
              cx="16"
              cy="9"
              r="6"
              fill="black"
              initial={false}
              animate={{
                cx: isLight ? 24 : 15.5,
                cy: isLight ? 4 : 8.5,
                r: isLight ? 0.1 : 5.4,
              }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
          </mask>
        </defs>

        {/* Morphing Sun core -> Crescent Moon body */}
        <motion.circle
          cx="12"
          cy="12"
          fill="currentColor"
          stroke="none"
          mask={`url(#${maskId})`}
          initial={false}
          animate={{ r: isLight ? 4.3 : 6.4 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Minimalist Sun Rays (expand in Light mode, retract in Dark mode) */}
        <motion.g
          initial={false}
          animate={{
            scale: isLight ? 1 : 0.35,
            opacity: isLight ? 1 : 0,
            rotate: isLight ? 0 : 45,
          }}
          style={{ transformOrigin: '12px 12px' }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <line x1="12" y1="2.2" x2="12" y2="4.2" />
          <line x1="12" y1="19.8" x2="12" y2="21.8" />
          <line x1="2.2" y1="12" x2="4.2" y2="12" />
          <line x1="19.8" y1="12" x2="21.8" y2="12" />
          <line x1="5.07" y1="5.07" x2="6.49" y2="6.49" />
          <line x1="17.51" y1="17.51" x2="18.93" y2="18.93" />
          <line x1="18.93" y1="5.07" x2="17.51" y2="6.49" />
          <line x1="6.49" y1="17.51" x2="5.07" y2="18.93" />
        </motion.g>

        {/* Subtle Star Sparkle beside Crescent Moon in Dark Mode */}
        <motion.path
          d="M 18.5 4.2 L 19 5.5 L 20.3 6 L 19 6.5 L 18.5 7.8 L 18 6.5 L 16.7 6 L 18 5.5 Z"
          fill="currentColor"
          stroke="none"
          initial={false}
          animate={{
            scale: isLight ? 0 : 1,
            opacity: isLight ? 0 : 1,
          }}
          style={{ transformOrigin: '18.5px 6px' }}
          transition={{ duration: 0.35, delay: isLight ? 0 : 0.12 }}
        />
      </motion.svg>
    </button>
  );
}
