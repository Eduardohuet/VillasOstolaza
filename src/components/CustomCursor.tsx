import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';

export function CustomCursor() {
  const prefersReducedMotion = useReducedMotion();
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

  useEffect(() => {
    if (prefersReducedMotion) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;

    setEnabled(true);
    document.body.classList.add('has-custom-cursor');

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!visible) setVisible(true);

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
  }, [mouseX, mouseY, prefersReducedMotion, visible]);

  if (!enabled) return null;

  const hasLabel = label.length > 0;
  const diameter = hasLabel ? 92 : isInteractive ? 44 : 26;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: isPressed ? 0.88 : 1,
      }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed top-0 left-0 z-[90] -translate-x-1/2 -translate-y-1/2 will-change-transform"
    >
      <motion.div
        animate={{
          width: diameter,
          height: diameter,
          backgroundColor: hasLabel
            ? 'rgba(11, 12, 11, 0.82)'
            : isInteractive
            ? 'rgba(184, 155, 114, 0.14)'
            : 'rgba(11, 12, 11, 0)',
          borderColor: hasLabel || isInteractive ? '#B89B72' : 'rgba(234, 230, 223, 0.55)',
        }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-full border flex items-center justify-center backdrop-blur-[3px]"
      >
        {hasLabel ? (
          <span className="font-mono text-[9px] tracking-[0.18em] text-[#EAE6DF] uppercase text-center px-2 leading-tight whitespace-nowrap">
            {label}
          </span>
        ) : (
          <span className="w-1 h-1 rounded-full bg-[#B89B72]" />
        )}
      </motion.div>
    </motion.div>
  );
}
