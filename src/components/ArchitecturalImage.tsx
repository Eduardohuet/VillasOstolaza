import { useState, useEffect, useRef } from 'react';
import type { RenderAsset } from '../data/projectData';

interface ArchitecturalImageProps {
  render: RenderAsset;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  objectPosition?: string;
  fit?: 'cover' | 'contain';
}

export function ArchitecturalImage({
  render,
  className = '',
  imgClassName = '',
  priority = false,
  objectPosition,
  fit = 'cover',
}: ArchitecturalImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [tier, setTier] = useState<'primary' | 'fallback' | 'plate'>('primary');
  const [loaded, setLoaded] = useState(false);

  const currentSrc = tier === 'primary' ? render.src : render.fallbackSrc;

  useEffect(() => {
    setTier('primary');
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [render.src, render.fallbackSrc]);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [currentSrc]);

  const resolvedPosition =
    objectPosition ?? (tier === 'fallback' ? render.fallbackPosition ?? '50% 50%' : '50% 50%');

  const handleError = () => {
    if (tier === 'primary') {
      setTier('fallback');
      setLoaded(false);
    } else if (tier === 'fallback') {
      setTier('plate');
    }
  };

  if (tier === 'plate') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[var(--bg-surface)] arch-grid-bg flex flex-col justify-between p-6 ${className}`}
      >
        <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
          <span>{render.elevation}</span>
          <span>{render.space}</span>
        </div>
        <div className="my-auto flex flex-col items-center text-center gap-3">
          <svg
            viewBox="0 0 180 76"
            className="w-40 h-auto text-[var(--accent)]/60"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.9"
          >
            <path d="M10 66 H170" />
            <path d="M22 66 V36 H82 V66" />
            <path d="M90 66 V26 H158 V66" />
            <path d="M28 36 V20 H74 V36" />
            <path d="M98 26 V12 H150 V26" />
            <path d="M22 46 H82 M90 42 H158" strokeDasharray="3 3" />
          </svg>
          <p className="font-serif text-xl text-[var(--text-primary)]">{render.title}</p>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
            {render.src}
          </p>
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]/75 uppercase tracking-[0.16em]">
          <span>VILLAS OSTOLAZA</span>
          <span>IGUELDO 84</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[var(--bg-elevated)] ${className}`}>
      <img
        ref={imgRef}
        src={currentSrc}
        alt={`${render.title} — ${render.space} · Villas Ostolaza`}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        style={{ objectPosition: resolvedPosition }}
        className={`w-full h-full ${
          fit === 'contain' ? 'object-contain' : 'object-cover'
        } transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
      {!loaded && (
        <div className="absolute inset-0 bg-[var(--bg-surface)] arch-grid-bg" />
      )}
    </div>
  );
}
