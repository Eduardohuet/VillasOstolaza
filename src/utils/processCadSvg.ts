export interface ParsedCadSvg {
  markup: string;
  viewBoxWidth: number;
  viewBoxHeight: number;
}

const svgCache = new Map<string, ParsedCadSvg>();

const COLOR_VAR_MAP: Array<[RegExp, string]> = [
  // Pure red CAD annotations / furniture / dimensions -> bronze in editorial, crisp red in CAD original
  [/#(?:e52421|ff0000|f00)\b/gi, 'var(--cad-accent)'],
  [/rgb\(\s*255\s*,\s*0\s*,\s*0\s*\)/gi, 'var(--cad-accent)'],
  [/\bred\b/gi, 'var(--cad-accent)'],
  // Crimson dashed projection lines
  [/#cc1236\b/gi, 'var(--cad-crimson)'],
  // Structural green lines
  [/#66b32e\b/gi, 'var(--cad-green)'],
  // Olive garden hatch lines
  [/#707f3e\b/gi, 'var(--cad-garden)'],
  // Yellow fixtures / sanitary
  [/#f3e600\b/gi, 'var(--cad-fixture)'],
  // Blue pool hatch
  [/#87bae5\b/gi, 'var(--cad-pool)'],
  // Purple technical lines
  [/#7a4795\b/gi, 'var(--cad-purple)'],
  // Medium/dark greys (cars, stairs, secondary details)
  [/#808081\b/gi, 'var(--cad-detail)'],
  [/#5c5c5c\b/gi, 'var(--cad-hatch)'],
  [/#c0c0bf\b/gi, 'var(--cad-muted)'],
];

function rewriteCssBlock(cssText: string, scopeAttr: string): string {
  // Rewrite strokes & fills cleanly with CSS custom properties
  let out = cssText;

  // Replace stroke: #000 / #000000 / black / #fff / #ffffff / white -> var(--cad-wall)
  out = out.replace(
    /stroke\s*:\s*(#000000|#000|black|#ffffff|#fff|white)\b/gi,
    'stroke: var(--cad-wall)'
  );

  // Replace fill: #fff / #ffffff / white -> var(--cad-white-fill)
  out = out.replace(
    /fill\s*:\s*(#ffffff|#fff|white)\b/gi,
    'fill: var(--cad-white-fill)'
  );

  // Replace fill: #000 / #000000 / black -> transparent (prevents opaque black CAD blocks/backgrounds)
  out = out.replace(
    /fill\s*:\s*(#000000|#000|black)\b/gi,
    'fill: transparent'
  );

  // Replace remaining CAD hex colors with semantic variables
  for (const [regex, replacement] of COLOR_VAR_MAP) {
    out = out.replace(regex, replacement);
  }

  // Enforce crisp minimum stroke-width >= 0.85px (with non-scaling-stroke) so lines stay sharp at 100%-400% zoom
  out = out.replace(/stroke-width\s*:\s*([0-9]*\.?[0-9]+)(px)?/gi, (_m, numStr: string) => {
    const val = parseFloat(numStr);
    if (Number.isNaN(val)) return 'stroke-width: 0.9px';
    if (val < 0.55) return 'stroke-width: 0.85px';
    if (val < 0.95) return 'stroke-width: 1.05px';
    return `stroke-width: ${Math.min(val, 2.2)}px`;
  });

  // Upgrade CAD Arial font to crisp JetBrains Mono for architectural clarity
  out = out.replace(/font-family\s*:\s*[^;}\n]+/gi, 'font-family: var(--font-mono)');

  // Scope every CSS rule block to this specific floorplan wrapper so .st0/.st1 classes never collide
  const scoped = out.replace(/([^{}]+)\{([^{}]*)\}/g, (_match, rawSelectors: string, body: string) => {
    const trimmed = rawSelectors.trim();
    if (!trimmed || trimmed.startsWith('@')) {
      return `${rawSelectors}{${body}}`;
    }
    const selectors = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `.cad-svg-scope[data-plan="${scopeAttr}"] ${s}`)
      .join(', ');
    return `${selectors} { ${body.trim()} }`;
  });

  return scoped;
}

function rewriteInlineColor(val: string, kind: 'stroke' | 'fill'): string {
  const lower = val.trim().toLowerCase();
  if (!lower || lower === 'none' || lower.startsWith('url(')) return val;

  if (kind === 'stroke') {
    if (
      lower === '#000' ||
      lower === '#000000' ||
      lower === 'black' ||
      lower === '#fff' ||
      lower === '#ffffff' ||
      lower === 'white'
    ) {
      return 'var(--cad-wall)';
    }
  } else {
    if (lower === '#000' || lower === '#000000' || lower === 'black') {
      return 'transparent';
    }
    if (lower === '#fff' || lower === '#ffffff' || lower === 'white') {
      return 'var(--cad-white-fill)';
    }
  }

  let mapped = val;
  for (const [regex, replacement] of COLOR_VAR_MAP) {
    mapped = mapped.replace(regex, replacement);
  }
  return mapped;
}

export async function loadAndProcessCadSvg(
  levelId: string,
  urls: string[]
): Promise<ParsedCadSvg> {
  const cacheKey = `${levelId}::${urls[0]}`;
  const cached = svgCache.get(cacheKey);
  if (cached) return cached;

  let rawSvg: string | null = null;
  let lastError: string | null = null;

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        lastError = `HTTP ${res.status} (${url})`;
        continue;
      }
      const text = await res.text();
      if (text.includes('<svg')) {
        rawSvg = text;
        break;
      }
      lastError = `Contenido no válido en ${url}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Error de red';
    }
  }

  if (!rawSvg) {
    throw new Error(lastError ?? 'No se encontró el archivo SVG del plano.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');

  if (!svgEl || doc.querySelector('parsererror')) {
    throw new Error('Error al analizar la geometría SVG del plano CAD.');
  }

  // Parse viewBox dimensions
  let vbWidth = 1190.55;
  let vbHeight = 841.89;
  const vbAttr = svgEl.getAttribute('viewBox');
  if (vbAttr) {
    const parts = vbAttr
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      vbWidth = parts[2];
      vbHeight = parts[3];
    }
  } else {
    svgEl.setAttribute('viewBox', `0 0 ${vbWidth} ${vbHeight}`);
  }

  // Enforce responsive 100% sizing preserving original viewBox
  svgEl.setAttribute('width', '100%');
  svgEl.setAttribute('height', '100%');
  svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svgEl.classList.add('cad-inline-svg');

  // Prefix pattern IDs inside <defs> so multiple plans never collide
  const idMap = new Map<string, string>();
  svgEl.querySelectorAll('defs [id]').forEach((el) => {
    const oldId = el.getAttribute('id');
    if (oldId) {
      const newId = `${levelId}_${oldId}`;
      idMap.set(oldId, newId);
      el.setAttribute('id', newId);
    }
  });

  if (idMap.size > 0) {
    // Update xlink:href / href on patterns
    svgEl.querySelectorAll('defs pattern').forEach((pat) => {
      const href = pat.getAttribute('href') || pat.getAttribute('xlink:href');
      if (href && href.startsWith('#')) {
        const mapped = idMap.get(href.slice(1));
        if (mapped) {
          pat.setAttribute('href', `#${mapped}`);
          pat.removeAttribute('xlink:href');
        }
      }
    });
  }

  // Rewrite <style> blocks with scoped selectors, updated pattern URLs, and CSS color variables
  svgEl.querySelectorAll('style').forEach((styleEl) => {
    let css = styleEl.textContent ?? '';
    idMap.forEach((newId, oldId) => {
      css = css.split(`url(#${oldId})`).join(`url(#${newId})`);
    });
    styleEl.textContent = rewriteCssBlock(css, levelId);
  });

  // Normalize inline fill / stroke attributes (in case any element uses inline attributes instead of CSS classes)
  svgEl.querySelectorAll('*').forEach((el) => {
    const stroke = el.getAttribute('stroke');
    if (stroke) {
      el.setAttribute('stroke', rewriteInlineColor(stroke, 'stroke'));
    }
    const fill = el.getAttribute('fill');
    if (fill) {
      if (fill.startsWith('url(#')) {
        let updated = fill;
        idMap.forEach((newId, oldId) => {
          updated = updated.split(`url(#${oldId})`).join(`url(#${newId})`);
        });
        el.setAttribute('fill', updated);
      } else {
        el.setAttribute('fill', rewriteInlineColor(fill, 'fill'));
      }
    }
  });

  const serializer = new XMLSerializer();
  const result: ParsedCadSvg = {
    markup: serializer.serializeToString(svgEl),
    viewBoxWidth: vbWidth,
    viewBoxHeight: vbHeight,
  };

  svgCache.set(cacheKey, result);
  return result;
}
