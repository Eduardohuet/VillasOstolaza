import * as THREE from 'three';

export interface ProceduralTextureBundle {
  masonryMap: THREE.CanvasTexture;
  masonryBump: THREE.CanvasTexture;
  ashlarMap: THREE.CanvasTexture;
  ashlarBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  terrainMap: THREE.CanvasTexture;
  roadMap: THREE.CanvasTexture;
  poolTileMap: THREE.CanvasTexture;
  oakMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildMasonryCanvases(): [HTMLCanvasElement, HTMLCanvasElement] {
  const w = 512;
  const h = 512;
  const [cColor, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const rand = seededRandom(1084);

  // Mortar base
  ctx.fillStyle = '#48453d';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, w, h);

  const rows = 14;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    let x = -rand() * 32;
    const y = r * rowH;
    while (x < w) {
      const stoneW = 28 + rand() * 54;
      const stoneH = rowH - 3 - rand() * 2;
      const tone = 104 + Math.floor(rand() * 58);
      const warm = Math.floor((rand() - 0.35) * 24);
      const rCol = Math.min(220, Math.max(60, tone + warm));
      const gCol = Math.min(215, Math.max(58, tone + Math.floor(warm * 0.6)));
      const bCol = Math.min(200, Math.max(50, tone - 8));

      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.fillRect(x + 1.5, y + 1.5, stoneW - 3, stoneH);

      // Subtle mineral highlight & bevel
      ctx.fillStyle = `rgba(255,248,236,${0.06 + rand() * 0.1})`;
      ctx.fillRect(x + 2, y + 2, stoneW - 4, stoneH * 0.32);

      // Subtle darker lower edge
      ctx.fillStyle = `rgba(20,18,14,${0.12 + rand() * 0.12})`;
      ctx.fillRect(x + 2, y + stoneH * 0.72, stoneW - 4, stoneH * 0.28);

      // Bump height
      const bVal = 155 + Math.floor(rand() * 85);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x + 2, y + 2, stoneW - 4, stoneH - 1);

      x += stoneW;
    }
  }

  return [cColor, cBump];
}

function buildAshlarCanvases(): [HTMLCanvasElement, HTMLCanvasElement] {
  const w = 512;
  const h = 512;
  const [cColor, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const rand = seededRandom(2042);

  ctx.fillStyle = '#8b9194';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(0, 0, w, h);

  const rows = 6;
  const cols = 3;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset;
      const y = r * cellH;
      const base = 174 + Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${base - 3},${base},${base + 2})`;
      ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);

      // Micro stone speckles
      for (let s = 0; s < 35; s++) {
        const sx = x + 3 + rand() * (cellW - 6);
        const sy = y + 3 + rand() * (cellH - 6);
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(40,46,50,0.06)';
        ctx.fillRect(sx, sy, 2, 2);
      }

      const bVal = 205 + Math.floor(rand() * 25);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
    }
  }

  return [cColor, cBump];
}

function buildWoodCanvases(): [HTMLCanvasElement, HTMLCanvasElement] {
  const w = 512;
  const h = 512;
  const [cColor, ctx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const rand = seededRandom(3099);

  ctx.fillStyle = '#332018';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, w, h);

  const slats = 16;
  const slatH = h / slats;
  for (let i = 0; i < slats; i++) {
    const y = i * slatH;
    const tone = 72 + Math.floor((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${tone + 16},${Math.floor(tone * 0.64)},${Math.floor(tone * 0.48)})`;
    ctx.fillRect(0, y + 2, w, slatH - 3);

    // Subtle grain streaks
    for (let g = 0; g < 10; g++) {
      const gy = y + 3 + rand() * (slatH - 6);
      ctx.fillStyle = 'rgba(24,12,8,0.14)';
      ctx.fillRect(0, gy, w, 1.2);
    }

    bCtx.fillStyle = '#d4d4d4';
    bCtx.fillRect(0, y + 2, w, slatH - 3);
  }

  return [cColor, cBump];
}

function buildTerrainCanvas(): HTMLCanvasElement {
  const w = 512;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  const rand = seededRandom(4011);

  ctx.fillStyle = '#3c5432';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 420; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rad = 10 + rand() * 34;
    const g = 72 + Math.floor(rand() * 44);
    const r = Math.floor(g * 0.72);
    const b = Math.floor(g * 0.54);
    ctx.fillStyle = `rgba(${r},${g},${b},0.22)`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine organic grass blades
  for (let i = 0; i < 1600; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(98,128,74,0.22)' : 'rgba(42,60,34,0.25)';
    ctx.fillRect(x, y, 2, 4);
  }

  return canvas;
}

function buildRoadCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);
  const rand = seededRandom(5102);

  ctx.fillStyle = '#373a3b';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 1400; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = 42 + Math.floor(rand() * 32);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle shoulder lines
  ctx.fillStyle = 'rgba(218,214,204,0.28)';
  ctx.fillRect(0, 12, w, 3);
  ctx.fillRect(0, h - 15, w, 3);

  return canvas;
}

function buildPoolTileCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);
  const rand = seededRandom(6120);

  ctx.fillStyle = '#2d7a78';
  ctx.fillRect(0, 0, w, h);

  const step = 16;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const r = 46 + Math.floor(rand() * 26);
      const g = 132 + Math.floor(rand() * 32);
      const b = 128 + Math.floor(rand() * 30);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  return canvas;
}

function buildOakCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);
  const rand = seededRandom(7704);

  ctx.fillStyle = '#a5845d';
  ctx.fillRect(0, 0, w, h);

  const plankH = 16;
  for (let y = 0; y < h; y += plankH) {
    for (let x = 0; x < w; x += 48) {
      const shift = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${168 + shift},${134 + Math.floor(shift * 0.8)},${96 + Math.floor(shift * 0.6)})`;
      ctx.fillRect(x + 1, y + 1, 46, plankH - 2);
    }
  }

  return canvas;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureBundle {
  const [masonryC, masonryB] = buildMasonryCanvases();
  const [ashlarC, ashlarB] = buildAshlarCanvases();
  const [woodC, woodB] = buildWoodCanvases();
  const terrainC = buildTerrainCanvas();
  const roadC = buildRoadCanvas();
  const poolTileC = buildPoolTileCanvas();
  const oakC = buildOakCanvas();

  const masonryMap = configureTexture(masonryC, 5, 2, true, maxAnisotropy);
  const masonryBump = configureTexture(masonryB, 5, 2, false, maxAnisotropy);
  const ashlarMap = configureTexture(ashlarC, 2.5, 2, true, maxAnisotropy);
  const ashlarBump = configureTexture(ashlarB, 2.5, 2, false, maxAnisotropy);
  const woodMap = configureTexture(woodC, 2, 2, true, maxAnisotropy);
  const woodBump = configureTexture(woodB, 2, 2, false, maxAnisotropy);
  const terrainMap = configureTexture(terrainC, 8, 8, true, maxAnisotropy);
  const roadMap = configureTexture(roadC, 6, 1, true, maxAnisotropy);
  const poolTileMap = configureTexture(poolTileC, 3, 2, true, maxAnisotropy);
  const oakMap = configureTexture(oakC, 3, 3, true, maxAnisotropy);

  const all = [
    masonryMap,
    masonryBump,
    ashlarMap,
    ashlarBump,
    woodMap,
    woodBump,
    terrainMap,
    roadMap,
    poolTileMap,
    oakMap,
  ];

  return {
    masonryMap,
    masonryBump,
    ashlarMap,
    ashlarBump,
    woodMap,
    woodBump,
    terrainMap,
    roadMap,
    poolTileMap,
    oakMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
