import * as THREE from 'three';
import { createProceduralTextures, type ProceduralTextureBundle } from './proceduralTextures';

export interface ExplodedLayerInfo {
  id: string;
  code: string;
  label: string;
  cota: string;
  group: THREE.Group;
  targetOffsetY: number;
  anchorLocal: THREE.Vector3;
}

export interface VillasSceneHandle {
  proceduralRoot: THREE.Group;
  layers: ExplodedLayerInfo[];
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  waterTimeUniform: { value: number };
  updateSolar: (
    hour: number,
    isClayMode: boolean,
    scene: THREE.Scene,
    theme?: 'dark' | 'light'
  ) => void;
  applyMaterialMode: (isClayMode: boolean, extraRoot?: THREE.Object3D | null) => void;
  dispose: () => void;
}

// Reusable scratch colors to avoid GC allocations in updates
const _skyDay = new THREE.Color('#95b7d4');
const _skyDayLight = new THREE.Color('#c9d8e6');
const _skyDawn = new THREE.Color('#d79d76');
const _skyDusk = new THREE.Color('#c87654');
const _skyNight = new THREE.Color('#0c1118');
const _skyClay = new THREE.Color('#181a18');
const _skyClayLight = new THREE.Color('#ece8df');

const _sunDay = new THREE.Color('#fff5e4');
const _sunWarm = new THREE.Color('#ffaa62');
const _sunMoon = new THREE.Color('#6f91c2');

const _hemiSkyDay = new THREE.Color('#c5dff7');
const _hemiSkyNight = new THREE.Color('#1d2d44');
const _hemiGroundDay = new THREE.Color('#3b4933');
const _hemiGroundNight = new THREE.Color('#0c0e0c');

const _tempColor = new THREE.Color();

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Deterministic sloped Igueldo hillside height function */
export function terrainHeightAt(x: number, z: number): number {
  // Road runs roughly along z = +11.5 .. +15.0 at y ≈ 0.0
  // Hillside rises smoothly behind the villas (negative z) and slightly toward the east (+x)
  const slopeBack = Math.max(0, -z + 7.5);
  const backRise = Math.pow(slopeBack * 0.135, 1.35) * 4.2;
  const eastLift = THREE.MathUtils.clamp((x + 6) * 0.065, -0.6, 2.2);
  const frontDrop = z > 14 ? -(z - 14) * 0.22 : 0;

  // Flatten building plinth zone and road terrace gently
  const inPlinthX = Math.abs(x + 2.0) < 11.2;
  const inPlinthZ = z > -5.5 && z < 7.8;
  const inRoadZ = z >= 9.6 && z <= 14.8;

  if (inRoadZ) {
    return THREE.MathUtils.clamp(eastLift * 0.22, -0.1, 0.55);
  }
  if (inPlinthX && inPlinthZ) {
    return 0.05;
  }

  // Gentle organic undulation
  const wave = Math.sin(x * 0.16) * Math.cos(z * 0.14) * 0.38;
  return backRise + eastLift + frontDrop + wave;
}

export function buildVillasOstolazaScene(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): VillasSceneHandle {
  const textures: ProceduralTextureBundle = createProceduralTextures(maxAnisotropy);
  const proceduralRoot = new THREE.Group();
  proceduralRoot.name = 'villas-ostolaza-root';
  scene.add(proceduralRoot);

  // ---------- MATERIALS LIBRARY ----------
  const mats = {
    terrain: new THREE.MeshStandardMaterial({
      map: textures.terrainMap,
      roughness: 0.94,
      metalness: 0.0,
    }),
    road: new THREE.MeshStandardMaterial({
      map: textures.roadMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
    cobble: new THREE.MeshStandardMaterial({
      map: textures.masonryMap,
      color: new THREE.Color('#aba396'),
      roughness: 0.9,
      metalness: 0.0,
    }),
    masonry: new THREE.MeshStandardMaterial({
      map: textures.masonryMap,
      bumpMap: textures.masonryBump,
      bumpScale: 0.14,
      roughness: 0.88,
      metalness: 0.04,
    }),
    ashlar: new THREE.MeshStandardMaterial({
      map: textures.ashlarMap,
      bumpMap: textures.ashlarBump,
      bumpScale: 0.045,
      color: new THREE.Color('#cfd3d5'),
      roughness: 0.58,
      metalness: 0.06,
    }),
    limestoneSlab: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#dcd8d0'),
      roughness: 0.62,
      metalness: 0.04,
    }),
    whiteStucco: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#eceae4'),
      roughness: 0.55,
      metalness: 0.02,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      bumpMap: textures.woodBump,
      bumpScale: 0.04,
      roughness: 0.48,
      metalness: 0.06,
    }),
    oakFloor: new THREE.MeshStandardMaterial({
      map: textures.oakMap,
      roughness: 0.52,
      metalness: 0.04,
    }),
    corten: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8e5c45'),
      roughness: 0.72,
      metalness: 0.28,
    }),
    bronzeTrim: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4a3c31'),
      roughness: 0.34,
      metalness: 0.68,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#bcd2dc'),
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 0.42,
      transmission: isSoftwareGl ? 0 : 0.48,
      ior: 1.5,
      thickness: 0.2,
      depthWrite: false,
    }),
    poolGlass: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#86c9c6'),
      roughness: 0.06,
      metalness: 0.04,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
    poolBasin: new THREE.MeshStandardMaterial({
      map: textures.poolTileMap,
      roughness: 0.35,
      metalness: 0.08,
      emissive: new THREE.Color('#1ea89a'),
      emissiveIntensity: 0.0,
    }),
    furnitureFabric: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e6e1d7'),
      roughness: 0.85,
      metalness: 0.0,
    }),
    furnitureTeak: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#a47e58'),
      roughness: 0.62,
      metalness: 0.04,
    }),
    carPaintDark: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#2d3135'),
      roughness: 0.24,
      metalness: 0.75,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
    carPaintSilver: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#9ea4aa'),
      roughness: 0.26,
      metalness: 0.78,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
    interiorGlow: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f7e8d0'),
      roughness: 0.6,
      emissive: new THREE.Color('#ffbe6b'),
      emissiveIntensity: 0.08,
    }),
    ledWarm: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fff1d6'),
      emissive: new THREE.Color('#ffbe66'),
      emissiveIntensity: 0.15,
      roughness: 0.3,
    }),
    bambooStalk: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6f8551'),
      roughness: 0.62,
      metalness: 0.02,
    }),
    bambooLeaf: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4d6b42'),
      roughness: 0.75,
      metalness: 0.0,
    }),
    treeTrunk: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#4a3c30'),
      roughness: 0.92,
    }),
    treeFoliage: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#395432'),
      roughness: 0.86,
    }),
    hedgeFlower: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#456132'),
      roughness: 0.88,
    }),
    yellowBloom: new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d8b638'),
      roughness: 0.75,
    }),
  };

  // Animated water PBR material extended via onBeforeCompile
  const waterTimeUniform = { value: 0 };
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#38a39d'),
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    emissive: new THREE.Color('#198c84'),
    emissiveIntensity: 0.0,
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterTimeUniform;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
       uniform float uTime;`
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float ripple = sin(transformed.x * 3.4 + uTime * 2.1) * 0.028
                    + cos(transformed.z * 4.1 - uTime * 1.7) * 0.024;
       transformed.y += ripple;`
    );
  };

  // Architectural Studio Clay Materials (3 distinct roughness/tone levels for authentic maquette read)
  const clayMatPrimary = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eeeae2'),
    roughness: 0.84,
    metalness: 0.02,
  });
  const clayMatBase = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d3cec4'),
    roughness: 0.92,
    metalness: 0.0,
  });
  const clayMatGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.22,
    metalness: 0.02,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  // Helper to create meshes with shadows & clay metadata
  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    clayVariant: 'primary' | 'base' | 'glass' = 'primary',
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.userData.realisticMaterial = mat;
    mesh.userData.clayVariant = clayVariant;
    parent.add(mesh);
    return mesh;
  };

  // ---------- 1. LIGHTING RIG (SUN + HEMI + NIGHT ACCENTS) ----------
  const sunLight = new THREE.DirectionalLight('#fff5e4', 2.4);
  sunLight.position.set(24, 30, 18);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 95;
  const shadowBound = 28;
  sunLight.shadow.camera.left = -shadowBound;
  sunLight.shadow.camera.right = shadowBound;
  sunLight.shadow.camera.top = shadowBound;
  sunLight.shadow.camera.bottom = -shadowBound;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.radius = 3;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight('#c5dff7', '#3b4933', 0.85);
  hemiLight.position.set(0, 40, 0);
  scene.add(hemiLight);

  // Subtle architectural fill rim
  const rimLight = new THREE.DirectionalLight('#9ab8d4', 0.4);
  rimLight.position.set(-22, 14, -18);
  scene.add(rimLight);

  // Night architectural PointLights (intensity 0 by day, glowing smoothly after 20:00)
  const nightLights: { light: THREE.PointLight; maxIntensity: number }[] = [];
  const addNightLight = (
    parent: THREE.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    distance: number,
    maxIntensity: number
  ) => {
    const pl = new THREE.PointLight(color, 0, distance, 1.8);
    pl.position.set(x, y, z);
    parent.add(pl);
    nightLights.push({ light: pl, maxIntensity });
  };

  // ---------- 2. STATIC SITE TERRAIN, ROAD & LANDSCAPE ----------
  const siteGroup = new THREE.Group();
  siteGroup.name = 'site-landscape';
  proceduralRoot.add(siteGroup);

  // Sculpted continuous hillside extending far to horizon fog
  const terrainGeo = new THREE.PlaneGeometry(140, 120, 96, 84);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    posAttr.setY(i, terrainHeightAt(vx, vz));
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, mats.terrain);
  terrainMesh.receiveShadow = true;
  terrainMesh.userData.realisticMaterial = mats.terrain;
  terrainMesh.userData.clayVariant = 'base';
  siteGroup.add(terrainMesh);

  // Lower access road (Paseo de Igueldo 84) following slight diagonal rise
  const roadMesh = addBox(
    siteGroup,
    92,
    0.16,
    4.6,
    0,
    0.14,
    12.3,
    mats.road,
    'base',
    false,
    true
  );
  roadMesh.rotation.y = 0.045;

  // Cobble visitor parking apron on East side leading to barbecue stairs
  const cobbleApron = addBox(
    siteGroup,
    8.2,
    0.18,
    5.6,
    12.5,
    0.42,
    8.2,
    mats.cobble,
    'base',
    false,
    true
  );
  cobbleApron.rotation.y = 0.06;

  // Minimalist composite parked cars (4-part silhouette) on the cobble apron
  const buildCar = (x: number, y: number, z: number, rotY: number, bodyMat: THREE.Material) => {
    const car = new THREE.Group();
    car.position.set(x, y, z);
    car.rotation.y = rotY;
    addBox(car, 1.75, 0.52, 3.9, 0, 0.42, 0, bodyMat, 'primary');
    addBox(car, 1.48, 0.44, 1.95, 0, 0.86, -0.15, mats.glass, 'glass');
    addBox(car, 1.46, 0.06, 1.85, 0, 1.09, -0.15, bodyMat, 'primary');
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = mats.bronzeTrim;
    [
      [-0.84, 0.28, 1.18],
      [0.84, 0.28, 1.18],
      [-0.84, 0.28, -1.18],
      [0.84, 0.28, -1.18],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      w.userData.realisticMaterial = wheelMat;
      w.userData.clayVariant = 'base';
      car.add(w);
    });
    siteGroup.add(car);
  };
  buildCar(11.3, 0.52, 7.6, -0.45, mats.carPaintDark);
  buildCar(13.5, 0.52, 7.9, -0.48, mats.carPaintSilver);

  // Eastern rustic stone staircase & White Minimalist Barbecue Pavilion (matching Barbacoa1 & Barbacoa2)
  const pavilionGroup = new THREE.Group();
  pavilionGroup.name = 'pabellon-barbacoa';
  siteGroup.add(pavilionGroup);

  // Stepped rustic masonry staircase climbing east hillside
  for (let s = 0; s < 10; s++) {
    const stepX = 14.2 + s * 0.34;
    const stepY = 0.55 + s * 0.26;
    const stepZ = 5.2 - s * 0.36;
    addBox(pavilionGroup, 1.8, 0.24, 0.46, stepX, stepY, stepZ, mats.masonry, 'base');
    // Flanking rustic low stone cheeks
    addBox(pavilionGroup, 0.32, 0.72, 0.54, stepX - 0.96, stepY + 0.24, stepZ, mats.masonry, 'base');
    addBox(pavilionGroup, 0.32, 0.72, 0.54, stepX + 0.96, stepY + 0.24, stepZ, mats.masonry, 'base');
  }

  // Pavilion platform elevated on 4 crisp white architectural piers
  const pavX = 19.6;
  const pavY = 3.2;
  const pavZ = 1.4;
  // Piers
  [
    [-2.1, -1.7],
    [2.1, -1.7],
    [-2.1, 1.7],
    [2.1, 1.7],
  ].forEach(([px, pz]) => {
    addBox(pavilionGroup, 0.44, 1.9, 0.44, pavX + px, pavY - 0.8, pavZ + pz, mats.whiteStucco, 'primary');
  });
  // Main slab
  addBox(pavilionGroup, 5.2, 0.38, 4.4, pavX, pavY + 0.18, pavZ, mats.whiteStucco, 'primary');
  // 4 Vertical white portal columns
  [
    [-2.25, -1.85],
    [2.25, -1.85],
    [-2.25, 1.85],
    [2.25, 1.85],
  ].forEach(([px, pz]) => {
    addBox(pavilionGroup, 0.42, 2.75, 0.42, pavX + px, pavY + 1.74, pavZ + pz, mats.whiteStucco, 'primary');
  });
  // Roof ring beams
  addBox(pavilionGroup, 5.2, 0.4, 0.44, pavX, pavY + 3.18, pavZ - 1.85, mats.whiteStucco, 'primary');
  addBox(pavilionGroup, 5.2, 0.4, 0.44, pavX, pavY + 3.18, pavZ + 1.85, mats.whiteStucco, 'primary');
  addBox(pavilionGroup, 0.44, 0.4, 4.4, pavX - 2.25, pavY + 3.18, pavZ, mats.whiteStucco, 'primary');
  addBox(pavilionGroup, 0.44, 0.4, 4.4, pavX + 2.25, pavY + 3.18, pavZ, mats.whiteStucco, 'primary');
  // Bioclimatic pergola louvers
  for (let l = -1.6; l <= 1.61; l += 0.46) {
    addBox(pavilionGroup, 0.12, 0.24, 3.4, pavX + l, pavY + 3.18, pavZ, mats.whiteStucco, 'primary');
  }
  // Pavilion glass wind balustrade
  addBox(pavilionGroup, 4.1, 0.92, 0.06, pavX, pavY + 0.85, pavZ + 1.85, mats.glass, 'glass', false, false);
  // Outdoor oak dining table + grill unit
  addBox(pavilionGroup, 2.1, 0.08, 0.95, pavX + 0.2, pavY + 1.04, pavZ, mats.furnitureTeak, 'primary');
  addBox(pavilionGroup, 0.12, 0.68, 0.72, pavX - 0.55, pavY + 0.68, pavZ, mats.furnitureTeak, 'primary');
  addBox(pavilionGroup, 0.12, 0.68, 0.72, pavX + 0.95, pavY + 0.68, pavZ, mats.furnitureTeak, 'primary');
  addBox(pavilionGroup, 0.9, 0.92, 0.58, pavX - 1.5, pavY + 0.84, pavZ + 0.4, mats.bronzeTrim, 'primary');
  // Pergola warm LED strip (auto-lit after 20:00)
  addBox(pavilionGroup, 4.2, 0.06, 0.08, pavX, pavY + 2.95, pavZ + 1.6, mats.ledWarm, 'primary', false, false);
  addBox(pavilionGroup, 4.2, 0.06, 0.08, pavX, pavY + 2.95, pavZ - 1.6, mats.ledWarm, 'primary', false, false);
  addNightLight(pavilionGroup, '#ffbe6b', pavX, pavY + 2.6, pavZ, 12, 4.2);

  // ---------- INSTANCED IGUELDO FOREST TREES & PALMS ----------
  const randTree = seededRand(8821);
  const treePositions: { x: number; z: number; scale: number; tint: THREE.Color }[] = [];
  // Dense wooded hillside behind villas (-z) and flanking east/west slopes
  for (let i = 0; i < 95; i++) {
    let tx = (randTree() - 0.5) * 68;
    let tz = -7.5 - randTree() * 24;
    if (i > 68) {
      // Flanking left/right woodland
      tx = i % 2 === 0 ? -15 - randTree() * 18 : 23 + randTree() * 16;
      tz = -10 + randTree() * 22;
    }
    // Keep clear of villas, road, and pavilion
    if (tx > -14 && tx < 10.5 && tz > -6.5 && tz < 14) continue;
    if (Math.hypot(tx - pavX, tz - pavZ) < 5.2) continue;
    if (tz > 8.8 && tz < 15.6) continue;

    const shade = 0.78 + randTree() * 0.44;
    const tint = new THREE.Color().setRGB(0.22 * shade, 0.36 * shade, 0.2 * shade);
    treePositions.push({ x: tx, z: tz, scale: 0.82 + randTree() * 0.55, tint });
  }

  const countTrees = treePositions.length;
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 2.2, 7);
  trunkGeo.translate(0, 1.1, 0);
  const crownLowGeo = new THREE.DodecahedronGeometry(1.45, 1);
  crownLowGeo.translate(0, 2.7, 0);
  const crownTopGeo = new THREE.DodecahedronGeometry(1.08, 1);
  crownTopGeo.translate(0.18, 3.85, -0.1);

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.treeTrunk, countTrees);
  const crownLowInst = new THREE.InstancedMesh(crownLowGeo, mats.treeFoliage, countTrees);
  const crownTopInst = new THREE.InstancedMesh(crownTopGeo, mats.treeFoliage, countTrees);

  [trunkInst, crownLowInst, crownTopInst].forEach((inst) => {
    inst.castShadow = !isSoftwareGl;
    inst.receiveShadow = true;
    inst.userData.realisticMaterial = inst.material;
    inst.userData.clayVariant = 'base';
    siteGroup.add(inst);
  });

  const dummy = new THREE.Object3D();
  treePositions.forEach((tp, idx) => {
    const ty = terrainHeightAt(tp.x, tp.z) - 0.15;
    dummy.position.set(tp.x, ty, tp.z);
    dummy.rotation.set(0, randTree() * Math.PI * 2, 0);
    dummy.scale.set(tp.scale, tp.scale * (0.9 + randTree() * 0.28), tp.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    crownLowInst.setMatrixAt(idx, dummy.matrix);
    crownTopInst.setMatrixAt(idx, dummy.matrix);
    crownLowInst.setColorAt(idx, tp.tint);
    crownTopInst.setColorAt(idx, tp.tint.clone().offsetHSL(0.01, 0.04, 0.05));
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownLowInst.instanceMatrix.needsUpdate = true;
  crownTopInst.instanceMatrix.needsUpdate = true;
  if (crownLowInst.instanceColor) crownLowInst.instanceColor.needsUpdate = true;
  if (crownTopInst.instanceColor) crownTopInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownLowInst.computeBoundingSphere();
  crownTopInst.computeBoundingSphere();

  // ---------- 3. FOUR EXPLODABLE ARCHITECTURAL LEVELS ----------
  // Villa A sits on the West (-X, centerX ≈ -7.0), Villa B on the East (+X, centerX ≈ +2.4)
  const level0Group = new THREE.Group(); // Sótano / Garaje / Basamento Piedra
  const level1Group = new THREE.Group(); // Planta Día / Piscinas Infinity / Patio Bambú
  const level2Group = new THREE.Group(); // Planta Suites / Volúmenes Piedra Gris + Madera
  const level3Group = new THREE.Group(); // Cubierta Solárium & Mobiliario

  [level0Group, level1Group, level2Group, level3Group].forEach((g) => proceduralRoot.add(g));

  // ===== LEVEL 0: MASSIVE STONE MASONRY PLINTH, UNDERGROUND GARAGE & SEMISÓTANO =====
  // Main stone retaining plinth spanning both villas
  addBox(level0Group, 20.4, 4.4, 10.6, -2.2, 2.2, 1.5, mats.masonry, 'base');
  // Retaining wing wall on right stepping into hillside
  addBox(level0Group, 3.2, 4.6, 5.2, 9.5, 2.3, 0.6, mats.masonry, 'base');
  // Lower street retaining wall along front road
  addBox(level0Group, 22.8, 1.55, 0.7, -1.8, 0.82, 8.6, mats.masonry, 'base');

  // Sloped green landscaped embankment with yellow blooms in front of stone plinth (iconic Dron2 detail)
  const bermGeo = new THREE.BoxGeometry(19.6, 1.55, 2.6);
  const bermMesh = new THREE.Mesh(bermGeo, mats.hedgeFlower);
  bermMesh.position.set(-2.1, 1.25, 7.6);
  bermMesh.rotation.x = 0.42;
  bermMesh.receiveShadow = true;
  bermMesh.userData.realisticMaterial = mats.hedgeFlower;
  bermMesh.userData.clayVariant = 'base';
  level0Group.add(bermMesh);

  // Subtle yellow flower tufts along the berm
  const bloomGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const bloomInst = new THREE.InstancedMesh(bloomGeo, mats.yellowBloom, 54);
  bloomInst.userData.realisticMaterial = mats.yellowBloom;
  bloomInst.userData.clayVariant = 'base';
  const bloomRand = seededRand(9901);
  for (let b = 0; b < 54; b++) {
    const bx = -11.2 + bloomRand() * 18.2;
    if (Math.abs(bx + 1.8) < 2.8) {
      dummy.position.set(bx, 1.88, 7.1);
    } else {
      dummy.position.set(bx, 1.25 + bloomRand() * 0.75, 6.7 + bloomRand() * 1.6);
    }
    dummy.scale.setScalar(0.75 + bloomRand() * 0.7);
    dummy.rotation.set(0, bloomRand() * Math.PI, 0);
    dummy.updateMatrix();
    bloomInst.setMatrixAt(b, dummy.matrix);
  }
  bloomInst.instanceMatrix.needsUpdate = true;
  bloomInst.computeBoundingSphere();
  level0Group.add(bloomInst);

  // Underground Garage Portal protruding cleanly at front center (Cota 0m)
  const garX = -1.8;
  addBox(level0Group, 5.2, 2.7, 2.2, garX, 1.35, 8.1, mats.masonry, 'base');
  // Recessed dark boutique garage chamber
  addBox(level0Group, 3.8, 2.15, 1.6, garX - 0.35, 1.12, 8.42, mats.darkWood, 'primary');
  // Motorized dark wood sectional garage door
  addBox(level0Group, 2.7, 2.02, 0.14, garX - 0.65, 1.06, 9.18, mats.darkWood, 'primary');
  // Pedestrian door right of garage
  addBox(level0Group, 0.78, 2.02, 0.14, garX + 1.35, 1.06, 9.18, mats.darkWood, 'primary');
  // Vertical warm LED light strips framing the boutique garage entrance
  addBox(level0Group, 0.06, 1.98, 0.08, garX - 2.05, 1.08, 9.22, mats.ledWarm, 'primary', false, false);
  addBox(level0Group, 0.06, 1.98, 0.08, garX + 0.76, 1.08, 9.22, mats.ledWarm, 'primary', false, false);
  addBox(level0Group, 3.8, 0.06, 0.08, garX - 0.3, 2.12, 9.22, mats.ledWarm, 'primary', false, false);
  addNightLight(level0Group, '#ffbe66', garX - 0.3, 1.8, 9.8, 8.5, 3.2);

  // 5 Recessed Semisótano Tall Windows set into the masonry facade (2 on Villa A, 3 on Villa B — exact Dron2 layout!)
  const semiWindowsX = [-9.6, -6.5, -1.6, 1.1, 3.8];
  semiWindowsX.forEach((wx) => {
    // Dark recessed reveal frame
    addBox(level0Group, 1.72, 1.96, 0.36, wx, 3.12, 6.72, mats.bronzeTrim, 'primary');
    // Warm interior backing panel (glows softly after 20:00)
    addBox(level0Group, 1.52, 1.78, 0.08, wx, 3.12, 6.66, mats.interiorGlow, 'primary', false, false);
    // Exterior glass pane
    addBox(level0Group, 1.56, 1.82, 0.05, wx, 3.12, 6.84, mats.glass, 'glass', false, false);
  });

  // Left-side western exterior stone stair climbing up to Villa A terrace
  for (let s = 0; s < 8; s++) {
    addBox(level0Group, 1.25, 0.3, 0.52, -13.1, 0.7 + s * 0.42, 7.6 - s * 0.56, mats.limestoneSlab, 'base');
  }

  // ===== LEVEL 1: PLANTA DÍA, INFINITY POOLS WITH GLASS FRONTS & BAMBOO PATIO =====
  const deckY = 4.46;
  // Continuous main limestone terrace slab atop stone plinth
  addBox(level1Group, 20.6, 0.28, 10.8, -2.2, deckY, 1.5, mats.limestoneSlab, 'primary');
  // Architectural grey privacy wall separating Villa A and Villa B terraces
  addBox(level1Group, 0.38, 2.9, 6.2, -3.55, deckY + 1.45, 2.4, mats.ashlar, 'primary');

  // Helper to build each Villa's Ground Floor (Planta Día) + Infinity Pool + Bamboo Atrium
  const buildGroundVilla = (vx: number, elevBoost: number, poolOffsetX: number) => {
    const baseY = deckY + 0.14 + elevBoost;

    // Oak interior floor plate
    addBox(level1Group, 7.8, 0.12, 6.2, vx, baseY + 0.06, -0.4, mats.oakFloor, 'primary');
    // Rear & side solid ashlar / dark wood walls
    addBox(level1Group, 7.8, 3.1, 0.35, vx, baseY + 1.6, -3.4, mats.ashlar, 'primary');
    addBox(level1Group, 0.4, 3.1, 6.0, vx + 3.7, baseY + 1.6, -0.5, mats.ashlar, 'primary');
    // Dark wood architectural facade columns framing porch
    addBox(level1Group, 0.42, 3.1, 0.42, vx - 3.65, baseY + 1.6, 2.45, mats.darkWood, 'primary');
    addBox(level1Group, 0.42, 3.1, 0.42, vx + 3.45, baseY + 1.6, 2.45, mats.darkWood, 'primary');
    // Large floor-to-ceiling living/kitchen glass sliding wall
    addBox(level1Group, 6.6, 2.95, 0.08, vx - 0.1, baseY + 1.54, 2.35, mats.glass, 'glass', false, false);
    // Warm interior volume glow backing (dining + kitchen island silhouette)
    addBox(level1Group, 6.2, 2.4, 0.14, vx - 0.1, baseY + 1.38, -2.95, mats.interiorGlow, 'primary', false, false);
    // Sculptural marble kitchen island inside
    addBox(level1Group, 2.2, 0.92, 0.95, vx + 1.1, baseY + 0.52, -1.6, mats.whiteStucco, 'primary');
    // Living room sofa silhouette inside
    addBox(level1Group, 2.4, 0.65, 1.1, vx - 1.6, baseY + 0.38, 0.6, mats.furnitureFabric, 'primary');
    // Warm interior night light
    addNightLight(level1Group, '#ffbe6b', vx, baseY + 2.3, 0.2, 11, 3.6);

    // --- CENTRAL GLAZED BAMBOO ATRIUM (Patio de Bambú) ---
    const patX = vx + 0.9;
    const patZ = 0.7;
    // Glass atrium shaft box
    addBox(level1Group, 1.9, 3.05, 1.9, patX, baseY + 1.56, patZ, mats.glass, 'glass', false, false);
    // White gravel planter bed
    addBox(level1Group, 1.72, 0.18, 1.72, patX, baseY + 0.15, patZ, mats.whiteStucco, 'primary');
    // Stylized multi-stalk bamboo cluster rising through the atrium
    const stalkOffsets = [
      [-0.45, -0.35, 5.4],
      [-0.1, 0.32, 5.8],
      [0.32, -0.22, 5.2],
      [0.45, 0.38, 5.6],
      [-0.3, 0.15, 4.9],
      [0.12, -0.42, 5.5],
    ];
    stalkOffsets.forEach(([sx, sz, sh]) => {
      const culmGeo = new THREE.CylinderGeometry(0.04, 0.055, sh, 6);
      const culm = new THREE.Mesh(culmGeo, mats.bambooStalk);
      culm.position.set(patX + sx, baseY + sh * 0.5, patZ + sz);
      culm.userData.realisticMaterial = mats.bambooStalk;
      culm.userData.clayVariant = 'primary';
      level1Group.add(culm);

      const leafGeo = new THREE.DodecahedronGeometry(0.42, 0);
      const leaf = new THREE.Mesh(leafGeo, mats.bambooLeaf);
      leaf.position.set(patX + sx, baseY + sh * 0.72, patZ + sz);
      leaf.scale.set(1.15, 0.8, 1.15);
      leaf.userData.realisticMaterial = mats.bambooLeaf;
      leaf.userData.clayVariant = 'primary';
      level1Group.add(leaf);
    });

    // --- INFINITY POOL WITH TRANSPARENT FRONT GLASS EDGE & ANIMATED WATER ---
    const px = vx + poolOffsetX;
    const pz = 5.45;
    // Mosaic pool basin floor & back/side walls
    addBox(level1Group, 3.5, 0.16, 2.55, px, deckY - 0.72, pz, mats.poolBasin, 'base', false, true);
    addBox(level1Group, 3.5, 0.92, 0.16, px, deckY - 0.3, pz - 1.24, mats.poolBasin, 'base');
    addBox(level1Group, 0.16, 0.92, 2.55, px - 1.72, deckY - 0.3, pz, mats.poolBasin, 'base');
    addBox(level1Group, 0.16, 0.92, 2.55, px + 1.72, deckY - 0.3, pz, mats.poolBasin, 'base');
    // Iconic translucent acrylic/glass infinity front edge
    addBox(level1Group, 3.52, 0.94, 0.12, px, deckY - 0.28, pz + 1.32, mats.poolGlass, 'glass', false, false);
    // Animated PBR water surface plane (subdivided for vertex wave displacement)
    const waterGeo = new THREE.PlaneGeometry(3.38, 2.42, 20, 14);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(px, deckY + 0.08, pz);
    waterMesh.userData.realisticMaterial = waterMat;
    waterMesh.userData.clayVariant = 'glass';
    level1Group.add(waterMesh);
    // Underwater turquoise night pool light
    addNightLight(level1Group, '#34e8d4', px, deckY + 0.35, pz, 8.5, 3.0);

    // Poolside minimalist sun loungers
    [-0.9, 0.3].forEach((lx) => {
      const loungeX = vx - poolOffsetX * 0.55 + lx;
      addBox(level1Group, 0.78, 0.24, 1.95, loungeX, deckY + 0.28, 4.9, mats.furnitureFabric, 'primary');
      addBox(level1Group, 0.78, 0.36, 0.42, loungeX, deckY + 0.48, 4.1, mats.furnitureFabric, 'primary');
    });

    // Frameless glass terrace balustrade along south terrace edge
    addBox(level1Group, 5.2, 0.95, 0.06, vx - poolOffsetX * 0.5, deckY + 0.62, 6.78, mats.glass, 'glass', false, false);
  };

  // Villa A (west) & Villa B (east, stepped slightly higher matching Dron1/Dron2)
  buildGroundVilla(-7.8, 0.0, -2.55);
  buildGroundVilla(2.2, 0.18, -2.65);

  // ===== LEVEL 2: PLANTA SUITES — CANTILEVERED GREY ASHLAR & DARK WOOD BOXES =====
  const buildUpperSuiteBox = (vx: number, yBase: number, width: number, depth: number) => {
    // Structural floor/ceiling cantilever slab (crisp stone horizontal band)
    addBox(level2Group, width + 0.5, 0.38, depth + 0.9, vx, yBase, -0.1, mats.ashlar, 'primary');
    // Upper roof cornice band
    addBox(level2Group, width + 0.5, 0.44, depth + 0.9, vx, yBase + 3.22, -0.1, mats.ashlar, 'primary');

    // Left & right cantilevered side stone piers (creating the iconic recessed portal frame)
    addBox(level2Group, 0.52, 3.25, depth + 0.9, vx - width * 0.5, yBase + 1.62, -0.1, mats.ashlar, 'primary');
    // Eastern solid vertical staircase/elevator shaft tower (taller, clad in grey ashlar)
    addBox(level2Group, 2.35, 3.65, depth * 0.86, vx + width * 0.5 - 0.6, yBase + 1.78, -0.35, mats.ashlar, 'primary');
    // Rear solid wall
    addBox(level2Group, width, 3.1, 0.36, vx, yBase + 1.62, -depth * 0.5 - 0.2, mats.ashlar, 'primary');

    // Recessed warm dark-wood cladding panel flanking the panoramic suite window
    addBox(level2Group, width * 0.82, 2.86, 0.22, vx - 0.5, yBase + 1.6, depth * 0.34, mats.darkWood, 'primary');
    // Panoramic sliding suite window + warm interior glow
    addBox(level2Group, width * 0.52, 2.66, 0.12, vx - 1.15, yBase + 1.6, depth * 0.37, mats.interiorGlow, 'primary', false, false);
    addBox(level2Group, width * 0.54, 2.7, 0.06, vx - 1.15, yBase + 1.6, depth * 0.43, mats.glass, 'glass', false, false);

    // Narrow vertical side slot window on the ashlar tower (iconic Dron2 detail)
    addBox(level2Group, 0.58, 2.45, 0.14, vx + width * 0.5 - 0.55, yBase + 1.62, depth * 0.39, mats.bronzeTrim, 'primary');
    addBox(level2Group, 0.44, 2.32, 0.06, vx + width * 0.5 - 0.55, yBase + 1.62, depth * 0.44, mats.glass, 'glass', false, false);

    // Frameless glass balcony railing along the cantilevered loggia
    addBox(level2Group, width * 0.72, 1.0, 0.06, vx - 0.65, yBase + 0.68, depth * 0.5 + 0.28, mats.glass, 'glass', false, false);

    // Night warm glow inside Master Suite
    addNightLight(level2Group, '#ffc278', vx - 1.0, yBase + 2.2, depth * 0.1, 9.5, 2.8);
  };

  buildUpperSuiteBox(-7.8, 7.68, 7.8, 6.6);
  buildUpperSuiteBox(2.2, 8.15, 8.6, 6.8);

  // ===== LEVEL 3: CUBIERTA SOLÁRIUM, LOUNGE FURNITURE & BAMBOO SKYLIGHT =====
  const buildRooftopSolarium = (vx: number, yBase: number, width: number, depth: number) => {
    // Limestone rooftop deck slab
    addBox(level3Group, width + 0.3, 0.26, depth + 0.6, vx, yBase, -0.1, mats.limestoneSlab, 'primary');

    // Perimeter frameless glass balustrades
    addBox(level3Group, width + 0.2, 0.96, 0.06, vx, yBase + 0.6, depth * 0.5 + 0.24, mats.glass, 'glass', false, false);
    addBox(level3Group, width + 0.2, 0.96, 0.06, vx, yBase + 0.6, -depth * 0.5 - 0.34, mats.glass, 'glass', false, false);
    addBox(level3Group, 0.06, 0.96, depth + 0.55, vx - width * 0.5 - 0.08, yBase + 0.6, -0.05, mats.glass, 'glass', false, false);
    addBox(level3Group, 0.06, 0.96, depth + 0.55, vx + width * 0.5 + 0.08, yBase + 0.6, -0.05, mats.glass, 'glass', false, false);

    // Stair/elevator rooftop bulkhead volume
    addBox(level3Group, 2.2, 1.55, 2.1, vx + width * 0.5 - 1.1, yBase + 0.88, -1.6, mats.ashlar, 'primary');
    addBox(level3Group, 1.65, 1.15, 0.14, vx + width * 0.5 - 1.1, yBase + 0.82, -0.52, mats.corten, 'primary');

    // Corten-toned architectural skylight parapet over the central Bamboo Patio (matching Rooftop render!)
    addBox(level3Group, 2.15, 0.72, 2.15, vx + 0.85, yBase + 0.46, 0.65, mats.corten, 'primary');
    addBox(level3Group, 1.85, 0.08, 1.85, vx + 0.85, yBase + 0.82, 0.65, mats.glass, 'glass', false, false);

    // White chill-out bar counter + 3 oak barstools
    addBox(level3Group, 2.2, 1.02, 0.62, vx - 0.1, yBase + 0.64, -2.05, mats.whiteStucco, 'primary');
    [-0.65, -0.1, 0.45].forEach((sx) => {
      addBox(level3Group, 0.36, 0.72, 0.36, vx + sx, yBase + 0.48, -1.5, mats.furnitureTeak, 'primary');
    });

    // L-shaped outdoor white lounge sofa + oak coffee table
    addBox(level3Group, 2.8, 0.56, 0.88, vx - 2.1, yBase + 0.4, 1.45, mats.furnitureFabric, 'primary');
    addBox(level3Group, 0.88, 0.56, 2.2, vx - 3.05, yBase + 0.4, 0.4, mats.furnitureFabric, 'primary');
    addBox(level3Group, 1.25, 0.34, 0.9, vx - 1.75, yBase + 0.3, 0.25, mats.furnitureTeak, 'primary');

    // Two woven sunbeds on north-west deck
    [-2.7, -1.45].forEach((bx) => {
      addBox(level3Group, 0.96, 0.36, 1.65, vx + bx, yBase + 0.31, -1.85, mats.furnitureTeak, 'primary');
      addBox(level3Group, 0.9, 0.18, 1.56, vx + bx, yBase + 0.55, -1.85, mats.furnitureFabric, 'primary');
    });

    // Rooftop planter shrubs
    addBox(level3Group, 1.6, 0.55, 0.55, vx + width * 0.5 - 1.2, yBase + 0.4, 1.6, mats.whiteStucco, 'primary');
    addBox(level3Group, 1.4, 0.52, 0.44, vx + width * 0.5 - 1.2, yBase + 0.85, 1.6, mats.bambooLeaf, 'primary');
  };

  buildRooftopSolarium(-7.8, 11.2, 7.8, 6.6);
  buildRooftopSolarium(2.2, 11.68, 8.6, 6.8);

  // ---------- EXPLODED VIEW METADATA ----------
  const layers: ExplodedLayerInfo[] = [
    {
      id: 'nivel-sotano',
      code: 'N-1',
      label: 'Sótano & Basamento Garaje',
      cota: '+0.0 m',
      group: level0Group,
      targetOffsetY: 0,
      anchorLocal: new THREE.Vector3(-12.6, 2.4, 3.0),
    },
    {
      id: 'nivel-dia',
      code: 'N0',
      label: 'Planta Día & Piscinas Infinity',
      cota: '+9.0 m',
      group: level1Group,
      targetOffsetY: 3.4,
      anchorLocal: new THREE.Vector3(-12.6, 6.1, 2.4),
    },
    {
      id: 'nivel-suites',
      code: 'N+1',
      label: 'Planta Noche & Suites',
      cota: '+15.0 m',
      group: level2Group,
      targetOffsetY: 6.8,
      anchorLocal: new THREE.Vector3(-12.6, 9.6, 1.6),
    },
    {
      id: 'nivel-cubierta',
      code: 'N+2',
      label: 'Cubierta Solárium',
      cota: '+18.0 m',
      group: level3Group,
      targetOffsetY: 10.2,
      anchorLocal: new THREE.Vector3(-12.6, 12.6, 1.0),
    },
  ];

  // ---------- SOLAR STUDY ENGINE (07:00 – 22:00) ----------
  const updateSolar = (
    hour: number,
    isClayMode: boolean,
    targetScene: THREE.Scene,
    theme: 'dark' | 'light' = 'dark'
  ) => {
    const h = THREE.MathUtils.clamp(hour, 7, 22);
    // Sun arc from 07:00 (East, low) -> 14:00 (South-high) -> 20:30 (West, horizon) -> 22:00 (Night)
    const dayProgress = THREE.MathUtils.clamp((h - 6.5) / 14.0, 0, 1);
    const azimuth = THREE.MathUtils.lerp(Math.PI * 0.12, Math.PI * 0.88, dayProgress);
    const elevation = Math.sin(dayProgress * Math.PI) * 1.08; // peak ~62 deg

    const radius = 38;
    const sunX = Math.cos(azimuth) * radius;
    const sunY = Math.max(4.5, Math.sin(elevation) * radius);
    const sunZ = Math.sin(azimuth) * radius * 0.72 + 4;
    sunLight.position.set(sunX, sunY, sunZ);
    sunLight.target.position.set(0, 5, 1);
    sunLight.target.updateMatrixWorld();

    // Night illumination ramps smoothly after 19:30 and reaches full strength past 20:15
    const nightFactor = THREE.MathUtils.smoothstep(h, 19.2, 20.4);
    const dawnFactor = 1 - THREE.MathUtils.smoothstep(h, 7.0, 9.5);
    const sunsetFactor =
      THREE.MathUtils.smoothstep(h, 17.5, 19.3) * (1 - THREE.MathUtils.smoothstep(h, 19.6, 20.8));

    const isLight = theme === 'light';

    // Sky & Fog color interpolation
    if (isClayMode) {
      _tempColor
        .copy(isLight ? _skyClayLight : _skyClay)
        .lerp(_skyNight, nightFactor * (isLight ? 0.45 : 0.65));
    } else {
      _tempColor.copy(isLight ? _skyDayLight : _skyDay);
      if (dawnFactor > 0) _tempColor.lerp(_skyDawn, dawnFactor * 0.55);
      if (sunsetFactor > 0) _tempColor.lerp(_skyDusk, sunsetFactor * 0.72);
      if (nightFactor > 0) _tempColor.lerp(_skyNight, nightFactor);
    }

    targetScene.background = _tempColor.clone();
    if (targetScene.fog instanceof THREE.FogExp2) {
      targetScene.fog.color.copy(_tempColor);
    }

    // Directional sun color & intensity
    sunLight.color.copy(_sunDay);
    if (dawnFactor > 0 || sunsetFactor > 0) {
      sunLight.color.lerp(_sunWarm, Math.max(dawnFactor * 0.65, sunsetFactor * 0.85));
    }
    if (nightFactor > 0) {
      sunLight.color.lerp(_sunMoon, nightFactor);
    }
    sunLight.intensity = THREE.MathUtils.lerp(2.65, 0.52, nightFactor) * (1 - dawnFactor * 0.25);

    // Hemisphere sky/ground balance
    hemiLight.color.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
    hemiLight.groundColor.copy(_hemiGroundDay).lerp(_hemiGroundNight, nightFactor);
    hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.34, nightFactor);

    // Automatic architectural night lights (> 20:00)
    mats.interiorGlow.emissiveIntensity = THREE.MathUtils.lerp(0.06, 2.25, nightFactor);
    mats.ledWarm.emissiveIntensity = THREE.MathUtils.lerp(0.12, 3.1, nightFactor);
    mats.poolBasin.emissiveIntensity = THREE.MathUtils.lerp(0.0, 1.15, nightFactor);
    waterMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 0.72, nightFactor);

    nightLights.forEach(({ light, maxIntensity }) => {
      light.intensity = maxIntensity * nightFactor;
    });
  };

  // ---------- CLAY / REALISTIC MATERIAL TOGGLE ----------
  const applyMaterialMode = (isClayMode: boolean, extraRoot?: THREE.Object3D | null) => {
    const applyToTree = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (!obj.userData.realisticMaterial) {
          obj.userData.realisticMaterial = obj.material;
          const origMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          obj.userData.clayVariant =
            origMat && 'transparent' in origMat && origMat.transparent ? 'glass' : 'primary';
        }
        if (isClayMode) {
          const variant = obj.userData.clayVariant as 'primary' | 'base' | 'glass';
          obj.material =
            variant === 'glass'
              ? clayMatGlass
              : variant === 'base'
              ? clayMatBase
              : clayMatPrimary;
        } else {
          obj.material = obj.userData.realisticMaterial;
        }
      });
    };

    applyToTree(proceduralRoot);
    if (extraRoot) applyToTree(extraRoot);
  };

  // Initialize default midday lighting
  updateSolar(14.5, false, scene);

  const dispose = () => {
    proceduralRoot.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    Object.values(mats).forEach((m) => m.dispose());
    waterMat.dispose();
    clayMatPrimary.dispose();
    clayMatBase.dispose();
    clayMatGlass.dispose();
    textures.dispose();
    scene.remove(proceduralRoot);
    scene.remove(sunLight);
    scene.remove(sunLight.target);
    scene.remove(hemiLight);
    scene.remove(rimLight);
  };

  return {
    proceduralRoot,
    layers,
    sunLight,
    hemiLight,
    waterTimeUniform,
    updateSolar,
    applyMaterialMode,
    dispose,
  };
}
