import { useEffect, useRef, useState, useCallback, type ChangeEvent, type DragEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Sun,
  Moon,
  Layers,
  Box,
  Maximize2,
  Minimize2,
  Upload,
  RotateCcw,
  Hand,
  Lock,
  ChevronDown,
  ChevronUp,
  Camera,
} from 'lucide-react';
import { buildVillasOstolazaScene, type VillasSceneHandle } from './three/buildVillasScene';
import { useTheme } from '../context/ThemeContext';

type CameraPresetId = 'dron' | 'alzado' | 'terraza' | 'barbacoa' | 'cenital';

interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  note: string;
}

const CAMERA_PRESETS: CameraPresetConfig[] = [
  {
    id: 'dron',
    label: 'Vista Dron',
    position: [-23, 19.5, 26],
    target: [0.5, 5.0, 1.2],
    note: 'Implantación gemela en ladera · Cubiertas solárium, piscinas y pérgola este',
  },
  {
    id: 'alzado',
    label: 'Alzado Frontal',
    position: [-1.8, 7.6, 30.5],
    target: [-1.8, 5.6, 1.2],
    note: 'Basamento de mampostería natural, garaje boutique y piscinas acristaladas',
  },
  {
    id: 'terraza',
    label: 'Terraza & Piscina',
    position: [-13.6, 7.5, 14.5],
    target: [-6.4, 5.5, 2.2],
    note: 'Plataforma exterior con lámina desbordante, frente de vidrio y atrio de bambú',
  },
  {
    id: 'barbacoa',
    label: 'Pabellón Barbacoa',
    position: [28.0, 8.6, 14.2],
    target: [12.5, 4.4, 1.4],
    note: 'Escalinata rústica y pabellón blanco minimalista con pérgola de lamas',
  },
  {
    id: 'cenital',
    label: 'Cenital',
    position: [1.0, 42.0, 4.5],
    target: [1.0, 4.2, 1.2],
    note: 'Lectura planimétrica superior de las cubiertas solárium y parcela en Igueldo',
  },
];

// Reusable math scratch vectors at module scope (zero GC in render loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function formatSolarClock(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  const hh = m === 60 ? h + 1 : h;
  const mm = m === 60 ? 0 : m;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function getSolarPhaseLabel(hour: number): string {
  if (hour < 9.5) return 'Amanecer';
  if (hour < 17.5) return 'Luz Solar';
  if (hour < 20.0) return 'Atardecer';
  return 'Escena Nocturna LED';
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Model3DSection() {
  const { theme } = useTheme();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);

  // React UI state
  const [activePreset, setActivePreset] = useState<CameraPresetId>('dron');
  const [solarHour, setSolarHour] = useState<number>(14.5);
  const [isExploded, setIsExploded] = useState<boolean>(false);
  const [isClayMode, setIsClayMode] = useState<boolean>(false);
  const [isInteractive, setIsInteractive] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [customModelName, setCustomModelName] = useState<string | null>(null);
  const [glbError, setGlbError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  // Mutable live refs for Three.js loop (never tear down WebGL on React state changes)
  const stateRef = useRef({
    solarHour: 14.5,
    isExploded: false,
    isClayMode: false,
    theme: theme as 'dark' | 'light',
    isInteractive: false,
    isFullscreen: false,
    cameraTransitionActive: false,
    desiredPos: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    desiredTarget: new THREE.Vector3(...CAMERA_PRESETS[0].target),
  });

  const threeApiRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    villas: VillasSceneHandle;
    customRoot: THREE.Object3D | null;
    loadGlbBuffer: (buffer: ArrayBuffer, filename: string) => void;
    clearCustomGlb: () => void;
  } | null>(null);

  // Sync mutable state refs
  useEffect(() => {
    stateRef.current.solarHour = solarHour;
    const api = threeApiRef.current;
    if (api) {
      api.villas.updateSolar(
        solarHour,
        stateRef.current.isClayMode,
        api.scene,
        stateRef.current.theme
      );
    }
  }, [solarHour]);

  useEffect(() => {
    stateRef.current.theme = theme;
    const api = threeApiRef.current;
    if (api) {
      api.villas.updateSolar(
        stateRef.current.solarHour,
        stateRef.current.isClayMode,
        api.scene,
        theme
      );
    }
  }, [theme]);

  useEffect(() => {
    stateRef.current.isExploded = isExploded;
  }, [isExploded]);

  useEffect(() => {
    stateRef.current.isClayMode = isClayMode;
    const api = threeApiRef.current;
    if (api) {
      api.villas.applyMaterialMode(isClayMode, api.customRoot);
      api.villas.updateSolar(
        stateRef.current.solarHour,
        isClayMode,
        api.scene,
        stateRef.current.theme
      );
    }
  }, [isClayMode]);

  useEffect(() => {
    const unlocked = isInteractive || isFullscreen;
    stateRef.current.isInteractive = isInteractive;
    stateRef.current.isFullscreen = isFullscreen;
    const api = threeApiRef.current;
    if (api) {
      api.controls.enabled = unlocked;
    }
  }, [isInteractive, isFullscreen]);

  // Listen to browser fullscreen changes + ESC to unlock interaction
  useEffect(() => {
    const onFullscreenChange = () => {
      const fs = document.fullscreenElement === stageRef.current;
      setIsFullscreen(fs);
      if (fs) setIsInteractive(true);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stateRef.current.isInteractive && !document.fullscreenElement) {
        setIsInteractive(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Initialize Three.js WebGL Engine once on mount with full dispose on unmount
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = mount.clientWidth || 960;
    const height = mount.clientHeight || 580;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#95b7d4', 0.011);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.25, 220);
    camera.position.set(...CAMERA_PRESETS[0].position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    // Crisp DPR [1, 2] on Retina/GPU displays; cap at 1 on software WebGL
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    // Mandatory studio environment map via PMREMGenerator + RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // OrbitControls — starts disabled so page vertical scrolling is NEVER hijacked
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 8;
    controls.maxDistance = 68;
    controls.enabled = false;
    controls.update();

    // Cancel camera preset glide as soon as user manually grabs the camera
    const onControlStart = () => {
      stateRef.current.cameraTransitionActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // Build Villas Ostolaza procedural maquette
    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const villas = buildVillasOstolazaScene(scene, maxAnisotropy, isSoftwareGl);
    villas.updateSolar(
      stateRef.current.solarHour,
      stateRef.current.isClayMode,
      scene,
      stateRef.current.theme
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Custom GLB asset management
    let customRoot: THREE.Object3D | null = null;
    const gltfLoader = new GLTFLoader();

    const disposeObjectTree = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const disposeMat = (m: THREE.Material) => {
            for (const val of Object.values(m)) {
              if (val instanceof THREE.Texture) val.dispose();
            }
            m.dispose();
          };
          if (Array.isArray(obj.material)) obj.material.forEach(disposeMat);
          else if (obj.material) disposeMat(obj.material);
          if (obj.userData.realisticMaterial && obj.userData.realisticMaterial !== obj.material) {
            const orig = obj.userData.realisticMaterial;
            if (Array.isArray(orig)) orig.forEach(disposeMat);
            else if (orig instanceof THREE.Material) disposeMat(orig);
          }
        }
      });
    };

    const clearCustomGlb = () => {
      if (customRoot) {
        scene.remove(customRoot);
        disposeObjectTree(customRoot);
        customRoot = null;
      }
      if (threeApiRef.current) threeApiRef.current.customRoot = null;
      villas.proceduralRoot.visible = true;
      setCustomModelName(null);
      setGlbError(null);
    };

    const loadGlbBuffer = (buffer: ArrayBuffer, filename: string) => {
      setGlbError(null);
      gltfLoader.parse(
        buffer,
        '',
        (gltf) => {
          if (customRoot) {
            scene.remove(customRoot);
            disposeObjectTree(customRoot);
          }
          const model = gltf.scene;
          // Auto-center and normalize scale onto our architectural stage (~22 units wide)
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scaleFactor = 22 / maxDim;

          model.scale.setScalar(scaleFactor);
          model.position.set(
            -center.x * scaleFactor,
            -box.min.y * scaleFactor + 0.5,
            -center.z * scaleFactor
          );

          model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.castShadow = !isSoftwareGl;
              child.receiveShadow = true;
            }
          });

          customRoot = model;
          scene.add(model);
          villas.proceduralRoot.visible = false;
          if (threeApiRef.current) threeApiRef.current.customRoot = model;

          if (stateRef.current.isClayMode) {
            villas.applyMaterialMode(true, model);
          }

          // Smoothly frame the newly loaded model
          stateRef.current.desiredPos.set(-18, 14, 22);
          stateRef.current.desiredTarget.set(0, 4, 0);
          stateRef.current.cameraTransitionActive = true;
          setCustomModelName(filename);
          setIsExploded(false);
        },
        () => {
          setGlbError('No se pudo interpretar el archivo .GLB. Comprueba que sea un modelo glTF binario válido.');
        }
      );
    };

    threeApiRef.current = {
      scene,
      camera,
      controls,
      villas,
      customRoot: null,
      loadGlbBuffer,
      clearCustomGlb,
    };

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      }
    });
    resizeObserver.observe(mount);

    // Paced animation loop (software-WebGL safe via afterDraw fence sync)
    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      // Advance animated infinity pool ripples
      villas.waterTimeUniform.value = elapsed;

      // Smooth exponential damping for camera preset glides
      if (stateRef.current.cameraTransitionActive) {
        _targetPos.copy(stateRef.current.desiredPos);
        _targetLook.copy(stateRef.current.desiredTarget);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.8, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.8, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.8, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 4.8, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 4.8, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 4.8, delta);

        if (
          camera.position.distanceToSquared(_targetPos) < 0.01 &&
          controls.target.distanceToSquared(_targetLook) < 0.01
        ) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          stateRef.current.cameraTransitionActive = false;
        }
      }

      // Smooth exponential damping for Exploded View vertical slab separation
      const exploded = stateRef.current.isExploded && villas.proceduralRoot.visible;
      const cw = mount!.clientWidth || 1;
      const ch = mount!.clientHeight || 1;

      for (let i = 0; i < villas.layers.length; i++) {
        const layer = villas.layers[i];
        const goalY = exploded ? layer.targetOffsetY : 0;
        layer.group.position.y = THREE.MathUtils.damp(layer.group.position.y, goalY, 5.2, delta);

        // Project 3D floating level labels directly onto DOM refs (zero React re-renders)
        const labelEl = labelRefs.current[i];
        if (labelEl) {
          if (exploded) {
            _projVec.copy(layer.anchorLocal);
            _projVec.y += layer.group.position.y;
            _projVec.project(camera);
            const visible = _projVec.z < 1 && _projVec.z > -1;
            const px = (_projVec.x * 0.5 + 0.5) * cw;
            const py = (-_projVec.y * 0.5 + 0.5) * ch;
            labelEl.style.opacity = visible ? '1' : '0';
            labelEl.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-15%, -50%)`;
          } else {
            labelEl.style.opacity = '0';
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      if (customRoot) {
        scene.remove(customRoot);
        disposeObjectTree(customRoot);
      }
      villas.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      threeApiRef.current = null;
    };
  }, []);

  // Handlers
  const handleSelectPreset = useCallback((preset: CameraPresetConfig) => {
    setActivePreset(preset.id);
    stateRef.current.desiredPos.set(...preset.position);
    stateRef.current.desiredTarget.set(...preset.target);
    stateRef.current.cameraTransitionActive = true;
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
      setIsInteractive(true);
    }
  }, []);

  const processGlbFile = useCallback((file: File) => {
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setGlbError('Selecciona un archivo arquitectónico en formato .glb.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        threeApiRef.current?.loadGlbBuffer(reader.result, file.name);
      }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processGlbFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processGlbFile(file);
  };

  const currentPresetMeta =
    CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];

  const isNight = solarHour >= 20.0;
  const controlsUnlocked = isInteractive || isFullscreen;

  return (
    <section
      id="maqueta-3d"
      className="relative w-full bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] py-20 sm:py-28 px-6 sm:px-12 overflow-hidden transition-colors duration-300"
      aria-label="Maqueta 3D Interactiva en Tiempo Real"
    >
      <div className="relative z-10 max-w-[1440px] w-full mx-auto flex flex-col gap-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[var(--border-subtle)] pb-8">
          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
              03 · Ejecutable Arquitectónico WebGL
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,4rem)] font-light tracking-[0.02em] text-[var(--text-primary)] uppercase leading-[1.02]">
              Maqueta 3D en Tiempo Real
            </h2>
          </div>
          <p className="max-w-md text-sm text-[var(--text-muted)] font-light leading-relaxed">
            Explora la implantación topográfica de Villas Ostolaza con estudio solar dinámico,
            despiece vertical por plantas, modo maqueta de estudio y soporte directo para modelos
            <span className="font-mono text-xs text-[var(--text-primary)]"> .GLB</span>.
          </p>
        </div>

        {/* Interactive 3D Executable Stage */}
        <div
          ref={stageRef}
          id="ostolaza-three-stage"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={handleDrop}
          className={`relative w-full border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden select-none ${
            isFullscreen ? 'h-screen w-screen border-0' : 'h-[620px] sm:h-[680px]'
          }`}
        >
          {/* Isolated WebGL Mount Container — pointer-events disabled until user clicks Interactuar so scroll never blocks */}
          <div
            ref={canvasMountRef}
            data-cursor={controlsUnlocked ? 'ARRASTRAR' : 'EXPLORAR'}
            className={`absolute inset-0 ${
              controlsUnlocked ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : 'pointer-events-none'
            }`}
          />

          {/* Projected 3D Floating Level Labels (Visible in Exploded View) */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {[
              { code: 'N-1', title: 'Sótano & Basamento Garaje', cota: '+0.0 m' },
              { code: 'N0', title: 'Planta Día & Piscinas Infinity', cota: '+9.0 m' },
              { code: 'N+1', title: 'Planta Noche & Suites', cota: '+15.0 m' },
              { code: 'N+2', title: 'Cubierta Solárium', cota: '+18.0 m' },
            ].map((lvl, idx) => (
              <div
                key={lvl.code}
                ref={(el) => {
                  labelRefs.current[idx] = el;
                }}
                style={{ opacity: 0, transition: 'opacity 220ms ease' }}
                className="absolute top-0 left-0 flex items-center gap-2.5 bg-[var(--hud-capsule-bg)] border border-[var(--accent)]/70 px-3 py-1.5 whitespace-nowrap shadow-md"
              >
                <span className="font-mono text-[10px] tracking-[0.18em] text-[var(--accent)] font-semibold">
                  {lvl.code}
                </span>
                <span className="text-[11px] text-[var(--text-primary)] font-light">
                  {lvl.title}
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                  {lvl.cota}
                </span>
              </div>
            ))}
          </div>

          {/* Drag-and-Drop .GLB Overlay Cue */}
          {isDraggingFile && (
            <div className="pointer-events-none absolute inset-4 z-40 border-2 border-dashed border-[var(--accent)] bg-[var(--modal-backdrop)] flex flex-col items-center justify-center gap-3 text-center">
              <Upload className="w-8 h-8 text-[var(--accent)]" strokeWidth={1.4} />
              <p className="font-serif text-2xl text-[var(--text-primary)]">
                Suelta tu archivo .GLB aquí
              </p>
              <p className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
                Sustitución instantánea en visor WebGL
              </p>
            </div>
          )}

          {/* Minimal Top-Left Architectural Telemetry Badge (solid/rgba surface, no backdrop-filter over WebGL) */}
          <div className="pointer-events-none absolute top-4 left-4 sm:top-5 sm:left-5 z-20 flex flex-col gap-1 bg-[var(--hud-capsule-bg)] border border-[var(--hud-capsule-border)] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.18em] uppercase">
              <span className="text-[var(--accent)]">
                {customModelName ? `GLB · ${customModelName}` : 'VILLAS OSTOLAZA · 3D'}
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]/50">
                |
              </span>
              <span className="text-[var(--text-primary)] tabular-nums">
                {formatSolarClock(solarHour)} h
              </span>
              <span className="hidden sm:inline text-[var(--text-muted)]">
                · {getSolarPhaseLabel(solarHour)}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] font-light hidden sm:block">
              {currentPresetMeta.note}
            </p>
          </div>

          {/* Top-Right Compact Utility Actions (GLB Loader, Interaction Lock, Fullscreen) */}
          <div className="absolute top-4 right-4 sm:top-5 sm:right-5 z-20 flex flex-wrap items-center justify-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              onChange={handleFileChange}
              className="hidden"
            />

            {customModelName ? (
              <button
                type="button"
                onClick={() => threeApiRef.current?.clearCustomGlb()}
                className="inline-flex items-center gap-2 px-3 py-2 border border-[var(--accent)] bg-[var(--hud-capsule-bg)] text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] font-mono text-[10px] tracking-[0.14em] uppercase transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Restaurar Villas</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3 py-2 border border-[var(--hud-capsule-border)] bg-[var(--hud-capsule-bg)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] font-mono text-[10px] tracking-[0.14em] uppercase transition-colors"
              >
                <Upload className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span className="hidden md:inline">Cargar modelo .GLB propio</span>
                <span className="md:hidden">.GLB</span>
              </button>
            )}

            {controlsUnlocked && !isFullscreen && (
              <button
                type="button"
                onClick={() => setIsInteractive(false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--accent)] bg-[var(--hud-capsule-bg)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] font-mono text-[10px] tracking-[0.14em] uppercase transition-colors"
              >
                <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span className="hidden sm:inline">Liberar scroll</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--hud-capsule-border)] bg-[var(--hud-capsule-bg)] hover:border-[var(--accent)] text-[var(--text-primary)] hover:text-[var(--accent)] font-mono text-[10px] tracking-[0.14em] uppercase transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? 'Salir' : 'Pantalla completa'}
              </span>
            </button>
          </div>

          {/* Non-Blocking Scroll Protection Gate CTA (Floating unobtrusively above bottom dock when locked) */}
          {!controlsUnlocked && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center justify-center px-4">
              <button
                type="button"
                onClick={() => setIsInteractive(true)}
                data-cursor="EXPLORAR"
                className="pointer-events-auto inline-flex items-center gap-3 px-5 py-3 bg-[var(--hud-capsule-bg)] border border-[var(--accent)] text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] font-mono text-[11px] tracking-[0.18em] uppercase transition-colors shadow-lg"
              >
                <Hand className="w-4 h-4" strokeWidth={1.5} />
                <span>Interactuar con la maqueta 3D</span>
              </button>
              <span className="mt-2 font-mono text-[10px] tracking-[0.14em] text-[var(--text-primary)] bg-[var(--hud-capsule-bg)] border border-[var(--hud-capsule-border)] px-2.5 py-0.5 uppercase">
                Scroll libre activo · Pulsa para orbitar y hacer zoom
              </span>
            </div>
          )}

          {/* Error Banner if invalid GLB uploaded */}
          {glbError && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 bg-[var(--bg-surface)] border border-[#C85A3A]/70 px-4 py-2 font-mono text-[11px] text-[#C85A3A] shadow-lg">
              {glbError}
            </div>
          )}

          {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK (Zero Viewport Occlusion) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(960px,calc(100%-24px))] flex flex-col items-center">
            {/* Collapse / Expand Dock Handle */}
            <button
              type="button"
              onClick={() => setDockExpanded((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-1 bg-[var(--glass-bg)] border border-b-0 border-[var(--hud-capsule-border)] text-[var(--text-muted)] hover:text-[var(--accent)] font-mono text-[10px] tracking-[0.16em] uppercase transition-colors"
            >
              {dockExpanded ? (
                <>
                  <ChevronDown className="w-3 h-3" strokeWidth={1.6} />
                  <span>Ocultar controles</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-3 h-3" strokeWidth={1.6} />
                  <span>Mostrar controles 3D</span>
                </>
              )}
            </button>

            {dockExpanded && (
              <div className="w-full bg-[var(--glass-bg)] border border-[var(--hud-capsule-border)] p-3 sm:p-4 flex flex-col gap-3">
                {/* Row 1: Camera Presets */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase mr-1 shrink-0">
                    <Camera className="w-3.5 h-3.5 text-[var(--accent)]" strokeWidth={1.5} />
                    Cámaras
                  </span>
                  {CAMERA_PRESETS.map((preset) => {
                    const isActive = activePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset)}
                        className={`px-3 py-1.5 border font-mono text-[10px] tracking-[0.13em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-medium'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Row 2: Solar Study Slider + Architectural Mode Toggles */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2.5 border-t border-[var(--border-subtle)]">
                  {/* Solar Time Study Slider (07:00 - 22:00) */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {isNight ? (
                      <Moon className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} />
                    ) : (
                      <Sun className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.5} />
                    )}
                    <label
                      htmlFor="ostolaza-solar-slider"
                      className="font-mono text-[10px] tracking-[0.15em] text-[var(--text-muted)] uppercase whitespace-nowrap"
                    >
                      Estudio Solar
                    </label>
                    <input
                      id="ostolaza-solar-slider"
                      type="range"
                      min={7}
                      max={22}
                      step={0.1}
                      value={solarHour}
                      onChange={(e) => setSolarHour(parseFloat(e.target.value))}
                      className="w-full accent-[var(--accent)] h-1 bg-[var(--border-strong)] cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-[var(--text-primary)] tabular-nums w-12 text-right shrink-0">
                      {formatSolarClock(solarHour)}
                    </span>
                  </div>

                  {/* Exploded View & Clay Material Toggles */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(customModelName)}
                      onClick={() => setIsExploded((v) => !v)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 border font-mono text-[10px] tracking-[0.14em] uppercase transition-colors whitespace-nowrap disabled:opacity-40 ${
                        isExploded
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] font-medium'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Vista Explosionada</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsClayMode((v) => !v)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 border font-mono text-[10px] tracking-[0.14em] uppercase transition-colors whitespace-nowrap ${
                        isClayMode
                          ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{isClayMode ? 'Maqueta Clay' : 'Modo Realista'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
