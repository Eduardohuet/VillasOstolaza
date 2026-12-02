import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';
import { useTheme } from '../context/ThemeContext';

export function CustomCursor() {
  const prefersReducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string>('');
  const [isInteractive, setIsInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const springConfig = { damping: 32, stiffness: 360, mass: 0.45 };
  const x = useSpring(mouseX, springConfig);
  const y = useSpring(mouseY, springConfig);

  // Strictly detect desktop fine-pointer devices (>= 768px & hover-capable)
  useEffect(() => {
    if (prefersReducedMotion) {
      setEnabled(false);
      return;
    }

    const mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
    const sync = () => setEnabled(mq.matches);
    sync();

    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('has-custom-cursor');
      setVisible(false);
      return;
    }

    document.body.classList.add('has-custom-cursor');

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const cursorHost = target?.closest<HTMLElement>('[data-cursor]');
      if (cursorHost) {
        setLabel(cursorHost.dataset.cursor || '');
        setIsInteractive(true);
        return;
      }

      const clickable = target?.closest('a, button, input, textarea, select');
      setLabel('');
      setIsInteractive(Boolean(clickable));
    };

    const handleLeave = () => setVisible(false);
    const handleEnter = () => setVisible(true);
    const handleDown = () => setIsPressed(true);
    const handleUp = () => setIsPressed(false);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('mouseup', handleUp);

    return () => {
      document.body.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled) return null;

  const isLight = theme === 'light';
  const hasLabel = label.length > 0;
  const diameter = hasLabel ? 92 : isInteractive ? 44 : 26;

  const accentHex = isLight ? '#8C6D46' : '#B89B72';
  const idleBorder = isLight ? 'rgba(22, 23, 21, 0.42)' : 'rgba(234, 230, 223, 0.55)';
  const labelBg = isLight ? 'rgba(250, 248, 244, 0.92)' : 'rgba(11, 12, 11, 0.84)';
  const labelTextColor = isLight ? '#161715' : '#EAE6DF';
  const interactiveBg = isLight ? 'rgba(140, 109, 70, 0.14)' : 'rgba(184, 155, 114, 0.14)';

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: isPressed ? 0.88 : 1,
      }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="hidden md:block pointer-events-none fixed top-0 left-0 z-[90] -translate-x-1/2 -translate-y-1/2 will-change-transform"
    >
      <motion.div
        animate={{
          width: diameter,
          height: diameter,
          backgroundColor: hasLabel
            ? labelBg
            : isInteractive
            ? interactiveBg
            : 'rgba(11, 12, 11, 0)',
          borderColor: hasLabel || isInteractive ? accentHex : idleBorder,
        }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-full border flex items-center justify-center backdrop-blur-[3px]"
      >
        {hasLabel ? (
          <span
            style={{ color: labelTextColor }}
            className="font-mono text-[9px] tracking-[0.18em] uppercase text-center px-2 leading-tight whitespace-nowrap"
          >
            {label}
          </span>
        ) : (
          <span
            className="w-1 h-1 rounded-full"
            style={{ backgroundColor: accentHex }}
          />
        )}
      </motion.div>
    </motion.div>
  );
}
