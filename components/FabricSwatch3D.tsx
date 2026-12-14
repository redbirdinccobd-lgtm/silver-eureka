import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Product } from '../types';

export type WeaveType = 'pique' | 'denim' | 'jersey' | 'fleece' | 'taslan' | 'twill';
export type CameraPreset = 'drape' | 'macro' | 'sheen';

interface FabricSwatch3DProps {
  product: Product;
  initialColorName?: string;
  onColorSelect?: (colorName: string, hex: string) => void;
  onInquireWithSwatch?: (summary: string) => void;
  heightClass?: string;
}

export const COLOR_HEX_MAP: Record<string, string> = {
  'Midnight Navy': '#10223D',
  'Burgundy Crimson': '#7A2033',
  'Pure White': '#ECEFF4',
  'Heather Grey': '#8D95A1',
  'Deep Indigo': '#1C3052',
  'Washed Charcoal': '#3A414A',
  'Vintage Blue': '#4C739C',
  'Navy Blue': '#142B4F',
  'Crimson Rose': '#B54B5D',
  'Olive Green': '#4D5A3D',
  'Black': '#1B1F26',
  'Obsidian Navy': '#0E1A2E',
  'Stealth Grey': '#555E6B',
  'Team Crimson': '#9D293A',
  'Deep Navy': '#112545',
  'Crimson Red': '#A83242',
  'Forest Green': '#244A39',
  'Khaki Tan': '#B89E78',
  'Navy': '#152A4B',
  'Washed Olive': '#5E684B'
};

export const WEAVE_SPECS: Record<
  WeaveType,
  {
    label: string;
    yarnStructure: string;
    sheen: number;
    roughness: number;
    clearcoat: number;
    repeatScale: number;
  }
> = {
  pique: {
    label: 'Honeycomb Pique Knit',
    yarnStructure: 'Double-Tuck Cellular Cotton',
    sheen: 0.72,
    roughness: 0.84,
    clearcoat: 0.0,
    repeatScale: 4.5
  },
  denim: {
    label: '3x1 Right-Hand Twill Denim',
    yarnStructure: '12.5 oz Ring-Spun Indigo Warp / Natural Weft',
    sheen: 0.45,
    roughness: 0.88,
    clearcoat: 0.02,
    repeatScale: 5.0
  },
  jersey: {
    label: 'Fine Combed Single Jersey',
    yarnStructure: '24s Enzyme-Washed Circular Knit',
    sheen: 0.85,
    roughness: 0.78,
    clearcoat: 0.0,
    repeatScale: 5.5
  },
  fleece: {
    label: '3-Thread French Terry Fleece',
    yarnStructure: '320 GSM Diagonal Loop Back',
    sheen: 0.92,
    roughness: 0.9,
    clearcoat: 0.0,
    repeatScale: 4.2
  },
  taslan: {
    label: 'DWR Micro-Grid Ripstop Taslan',
    yarnStructure: 'Recycled Nylon Filament + Water-Repellent Finish',
    sheen: 0.35,
    roughness: 0.42,
    clearcoat: 0.32,
    repeatScale: 6.0
  },
  twill: {
    label: '2/1 Mercerized Cotton Twill',
    yarnStructure: 'High-Density Peached Chino Weave',
    sheen: 0.65,
    roughness: 0.68,
    clearcoat: 0.08,
    repeatScale: 5.5
  }
};

export function inferWeaveFromProduct(product: Product): WeaveType {
  const txt = `${product.name} ${product.garmentType} ${product.fabricComposition || ''}`.toLowerCase();
  if (txt.includes('pique') || txt.includes('polo')) return 'pique';
  if (txt.includes('denim') || txt.includes('selvedge') || txt.includes('jeans')) return 'denim';
  if (txt.includes('fleece') || txt.includes('hoodie') || txt.includes('terry')) return 'fleece';
  if (txt.includes('taslan') || txt.includes('nylon') || txt.includes('windbreaker') || txt.includes('jacket')) return 'taslan';
  if (txt.includes('twill') || txt.includes('chino')) return 'twill';
  return 'jersey';
}

function resolveColorHex(name: string): string {
  return COLOR_HEX_MAP[name] || '#142A50';
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full || '142A50', 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n | 0;
}

function createProceduralFabricMaps(
  weave: WeaveType,
  hexColor: string,
  maxAnisotropy: number
): {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const heightField = new Float32Array(size * size);
  const [baseR, baseG, baseB] = hexToRgb(hexColor);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const spec = WEAVE_SPECS[weave];
  const baseRoughByte = Math.round(spec.roughness * 220);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const px = idx * 4;
      // Deterministic micro yarn noise
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grain = (hash - Math.floor(hash) - 0.5) * 0.14;

      let height = 0.5;
      let shade = 1.0;
      let weftTint = 0;

      if (weave === 'pique') {
        const cellX = (x % 16) / 16;
        const cellY = (y % 16) / 16;
        const offset = Math.floor(y / 16) % 2 === 0 ? 0 : 0.5;
        const dx = ((cellX + offset) % 1) - 0.5;
        const dy = cellY - 0.5;
        const dist = Math.sqrt(dx * dx + dy * dy);
        height = 0.85 - Math.min(0.65, dist * 1.1) + Math.sin(x * 1.3) * 0.05;
        shade = 0.82 + height * 0.34;
      } else if (weave === 'denim') {
        const diag = (x + y * 1.15) % 12;
        const isWarp = diag < 8;
        height = isWarp
          ? 0.72 + Math.sin((diag / 8) * Math.PI) * 0.22
          : 0.36 + Math.sin(((diag - 8) / 4) * Math.PI) * 0.14;
        const slub = Math.sin(x * 0.17) * 0.06;
        weftTint = isWarp ? 0 : 0.28; // Characteristic lighter denim weft yarn peeking through
        shade = 0.78 + height * 0.32 + slub;
      } else if (weave === 'jersey') {
        const col = (x % 10) / 10;
        const row = (y % 12) / 12;
        const vShape = Math.abs(col - 0.5) * 2;
        const loop = Math.sin((row + vShape * 0.45) * Math.PI * 2);
        height = 0.55 + loop * 0.24;
        shade = 0.86 + height * 0.24;
      } else if (weave === 'fleece') {
        const gx = (x % 14) / 14;
        const gy = (y % 14) / 14;
        const wale = Math.sin(gx * Math.PI * 2) * 0.22;
        const diagonalLoop = Math.sin((x + y) * 0.45) * 0.18;
        height = 0.52 + wale + diagonalLoop + (Math.sin(gy * Math.PI) - 0.5) * 0.12;
        shade = 0.8 + height * 0.34;
      } else if (weave === 'taslan') {
        const gridX = x % 16 < 2 ? 1 : 0;
        const gridY = y % 16 < 2 ? 1 : 0;
        const micro = Math.sin(x * 1.57) * Math.cos(y * 1.57) * 0.12;
        height = gridX || gridY ? 0.86 : 0.48 + micro;
        shade = gridX || gridY ? 1.12 : 0.9 + micro * 0.4;
      } else {
        // Fine 2/1 mercerized twill
        const twillPhase = (x * 1.0 + y * 1.35) % 8;
        const ridge = Math.sin((twillPhase / 8) * Math.PI * 2);
        height = 0.55 + ridge * 0.28;
        shade = 0.84 + height * 0.28;
      }

      const hClamped = Math.max(0, Math.min(1, height + grain));
      heightField[idx] = hClamped;

      const lightMixR = baseR * (1 - weftTint) + 215 * weftTint;
      const lightMixG = baseG * (1 - weftTint) + 220 * weftTint;
      const lightMixB = baseB * (1 - weftTint) + 228 * weftTint;

      const microJitter = 1 + grain * 0.35;
      colorImg.data[px] = clampByte(lightMixR * shade * microJitter);
      colorImg.data[px + 1] = clampByte(lightMixG * shade * microJitter);
      colorImg.data[px + 2] = clampByte(lightMixB * shade * microJitter);
      colorImg.data[px + 3] = 255;

      const rVal = clampByte(baseRoughByte + (0.6 - hClamped) * 65);
      roughImg.data[px] = rVal;
      roughImg.data[px + 1] = rVal;
      roughImg.data[px + 2] = rVal;
      roughImg.data[px + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Tangent-Space Normal Map generated via Sobel finite difference on seamless wrapped heightField
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext('2d')!;
  const normalImg = normalCtx.createImageData(size, size);
  const strength = weave === 'taslan' ? 3.2 : weave === 'jersey' ? 3.8 : 5.4;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;

      const dX = (heightField[y * size + xp] - heightField[y * size + xm]) * strength;
      const dY = (heightField[yp * size + x] - heightField[ym * size + x]) * strength;
      const len = Math.sqrt(dX * dX + dY * dY + 1.0);

      const nx = -dX / len;
      const ny = -dY / len;
      const nz = 1.0 / len;

      const px = (y * size + x) * 4;
      normalImg.data[px] = clampByte((nx * 0.5 + 0.5) * 255);
      normalImg.data[px + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      normalImg.data[px + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      normalImg.data[px + 3] = 255;
    }
  }
  normalCtx.putImageData(normalImg, 0, 0);

  const configureTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(spec.repeatScale, spec.repeatScale);
    tex.anisotropy = maxAnisotropy;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  };

  return {
    colorMap: configureTex(colorCanvas, true),
    normalMap: configureTex(normalCanvas, false),
    roughnessMap: configureTex(roughCanvas, false)
  };
}

function createHangTagTexture(brand: string, gsm: number, colorName: string, hex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 140;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B1B33';
  ctx.fillRect(0, 0, 256, 140);

  ctx.strokeStyle = '#C86D78';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 124);

  ctx.fillStyle = '#E4A0A5';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('REDBIRD MILL SPEC', 22, 38);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`${gsm || 220} GSM`, 22, 72);

  ctx.fillStyle = '#12A9C9';
  ctx.font = '14px monospace';
  ctx.fillText(brand.toUpperCase().slice(0, 22), 22, 98);

  ctx.fillStyle = hex;
  ctx.fillRect(198, 26, 36, 36);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.strokeRect(198, 26, 36, 36);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '12px sans-serif';
  ctx.fillText(colorName.slice(0, 24), 22, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 8, 18, 0.34)');
  grad.addColorStop(1, 'rgba(7, 20, 38, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const FabricSwatch3D: React.FC<FabricSwatch3DProps> = ({
  product,
  initialColorName,
  onColorSelect,
  onInquireWithSwatch,
  heightClass = 'h-[430px] md:h-[490px]'
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const initialColor = initialColorName || product.colors[0] || 'Midnight Navy';
  const [selectedColorName, setSelectedColorName] = useState<string>(initialColor);
  const [customHex, setCustomHex] = useState<string>(() => resolveColorHex(initialColor));
  const [weaveType, setWeaveType] = useState<WeaveType>(() => inferWeaveFromProduct(product));
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('drape');
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // Sync defaults when user switches product
  useEffect(() => {
    const nextColor = initialColorName || product.colors[0] || 'Midnight Navy';
    setSelectedColorName(nextColor);
    setCustomHex(resolveColorHex(nextColor));
    setWeaveType(inferWeaveFromProduct(product));
  }, [product.id, initialColorName]);

  const activeHex = customHex;
  const activeWeaveSpec = useMemo(() => WEAVE_SPECS[weaveType], [weaveType]);

  // Live mutable refs so Three.js scene stays mounted smoothly across UI updates
  const fabricUpdateRef = useRef<((weave: WeaveType, hex: string, gsm: number, brand: string, colorName: string) => void) | null>(null);
  const cameraPresetTargetRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(2.35, 1.85, 3.05),
    target: new THREE.Vector3(0, 0.9, 0),
    active: false
  });
  const autoSpinRef = useRef<boolean>(autoSpin);
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    requestRenderRef.current?.();
  }, [autoSpin]);

  // Apply texture / PBR parameter changes without tearing down WebGL scene
  useEffect(() => {
    if (fabricUpdateRef.current) {
      fabricUpdateRef.current(
        weaveType,
        activeHex,
        product.gsm || 220,
        product.brand,
        selectedColorName
      );
      requestRenderRef.current?.();
    }
  }, [weaveType, activeHex, product.gsm, product.brand, selectedColorName]);

  // Smooth camera preset shifts
  const triggerCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    if (preset === 'drape') {
      cameraPresetTargetRef.current.pos.set(2.35, 1.85, 3.05);
      cameraPresetTargetRef.current.target.set(0, 0.9, 0);
    } else if (preset === 'macro') {
      cameraPresetTargetRef.current.pos.set(0.32, 1.15, 1.52);
      cameraPresetTargetRef.current.target.set(0.05, 0.95, 0.08);
    } else {
      cameraPresetTargetRef.current.pos.set(-2.45, 1.28, 1.85);
      cameraPresetTargetRef.current.target.set(0, 0.88, 0);
    }
    cameraPresetTargetRef.current.active = true;
    requestRenderRef.current?.();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#071426');
    scene.fog = new THREE.FogExp2('#071426', 0.065);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(2.35, 1.85, 3.05);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance'
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = isSoftwareGl ? 1 : Math.min(16, renderer.capabilities.getMaxAnisotropy());

    // Procedural Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-Point Warm Key / Cool Sky Fill / Rim Lighting
    const hemiLight = new THREE.HemisphereLight('#85B8E8', '#141B29', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5E8', 2.2);
    keyLight.position.set(3.5, 5.2, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -2.5;
      keyLight.shadow.camera.right = 2.5;
      keyLight.shadow.camera.top = 2.5;
      keyLight.shadow.camera.bottom = -2.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#12A9C9', 1.15);
    rimLight.position.set(-3.2, 2.4, -2.8);
    scene.add(rimLight);

    const warmFillLight = new THREE.DirectionalLight('#D98282', 0.55);
    warmFillLight.position.set(2.5, 0.8, -2.5);
    scene.add(warmFillLight);

    // Track disposable textures/geometries/materials
    const disposables: { dispose: () => void }[] = [envTex];
    let activeFabricMaps = createProceduralFabricMaps(weaveType, activeHex, maxAniso);
    let activeTagTex = createHangTagTexture(product.brand, product.gsm || 220, selectedColorName, activeHex);

    // Root Studio Assembly (Multi-part composite group, bottom-centered at y=0)
    const assemblyGroup = new THREE.Group();
    scene.add(assemblyGroup);

    // Part 1: Soft Contact Shadow Plane
    const shadowTex = createContactShadowTexture();
    disposables.push(shadowTex);
    const shadowPlaneGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    assemblyGroup.add(shadowPlane);
    disposables.push(shadowPlaneGeo, shadowPlaneMat);

    // Part 2: Anodized Stepped Plinth Base
    const baseGeo = new THREE.CylinderGeometry(1.55, 1.65, 0.12, 64);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#0D1E38',
      metalness: 0.72,
      roughness: 0.34
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.06;
    baseMesh.receiveShadow = true;
    assemblyGroup.add(baseMesh);
    disposables.push(baseGeo, baseMat);

    // Part 3: Brushed Brass Trim Collar Ring
    const ringGeo = new THREE.TorusGeometry(1.54, 0.018, 16, 64);
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: '#D4A553',
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.4
    });
    const collarRing = new THREE.Mesh(ringGeo, brassMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = 0.122;
    assemblyGroup.add(collarRing);
    disposables.push(ringGeo, brassMat);

    // Part 4: Swatch Rack Stand Pillars (Left & Right brushed steel uprights + top rail)
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#8FA2BA',
      metalness: 0.88,
      roughness: 0.24
    });
    disposables.push(steelMat);

    const postGeo = new THREE.CylinderGeometry(0.032, 0.036, 1.88, 24);
    const leftPost = new THREE.Mesh(postGeo, steelMat);
    leftPost.position.set(-1.12, 1.04, 0);
    leftPost.castShadow = true;
    const rightPost = new THREE.Mesh(postGeo, steelMat);
    rightPost.position.set(1.12, 1.04, 0);
    rightPost.castShadow = true;
    assemblyGroup.add(leftPost, rightPost);
    disposables.push(postGeo);

    // Upright collars
    const footCollarGeo = new THREE.CylinderGeometry(0.08, 0.095, 0.06, 24);
    const leftFoot = new THREE.Mesh(footCollarGeo, brassMat);
    leftFoot.position.set(-1.12, 0.15, 0);
    const rightFoot = new THREE.Mesh(footCollarGeo, brassMat);
    rightFoot.position.set(1.12, 0.15, 0);
    assemblyGroup.add(leftFoot, rightFoot);
    disposables.push(footCollarGeo);

    // Top cross clamp rail
    const barGeo = new THREE.CylinderGeometry(0.038, 0.038, 2.38, 24);
    const topBar = new THREE.Mesh(barGeo, steelMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(0, 1.94, 0);
    topBar.castShadow = true;
    assemblyGroup.add(topBar);
    disposables.push(barGeo);

    // Part 5: Sculpted Draped Garment Fabric Swatch
    const fabricGeo = new THREE.PlaneGeometry(1.96, 1.62, 72, 72);
    const posAttr = fabricGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i); // -0.98 to +0.98
      const vy = posAttr.getY(i); // -0.81 to +0.81
      const normY = Math.max(0, Math.min(1, (0.81 - vy) / 1.62)); // Clamped [0..1] avoids Float32 NaN in Math.pow
      // Soft S-curve gravity drape increasing gently downward
      const pleat1 = Math.sin(vx * 4.2) * 0.085 * Math.pow(normY, 1.35);
      const pleat2 = Math.cos(vx * 7.6 + 0.6) * 0.025 * Math.pow(normY, 1.5);
      const bottomFold = Math.pow(Math.max(0, normY - 0.72) / 0.28, 2) * 0.28;
      posAttr.setZ(i, pleat1 + pleat2 + bottomFold);
      // Slight inward necking under gravity
      posAttr.setX(i, vx * (1 - Math.sin(normY * Math.PI) * 0.035));
    }
    posAttr.needsUpdate = true;
    fabricGeo.computeVertexNormals();
    fabricGeo.computeTangents();
    fabricGeo.computeBoundingBox();
    fabricGeo.computeBoundingSphere();
    disposables.push(fabricGeo);

    const fabricMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, // Map provides full color in SRGB
      map: activeFabricMaps.colorMap,
      normalMap: activeFabricMaps.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: activeFabricMaps.roughnessMap,
      roughness: activeWeaveSpec.roughness,
      metalness: 0.02,
      sheen: activeWeaveSpec.sheen,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#ffffff'),
      clearcoat: activeWeaveSpec.clearcoat,
      clearcoatRoughness: 0.35,
      side: THREE.DoubleSide
    });
    const fabricMesh = new THREE.Mesh(fabricGeo, fabricMat);
    fabricMesh.position.set(0, 1.11, 0);
    fabricMesh.castShadow = true;
    fabricMesh.receiveShadow = true;
    assemblyGroup.add(fabricMesh);
    disposables.push(fabricMat);

    // Part 6: Contrast Crimson Overlock Selvedge Header Band
    const headerGeo = new THREE.BoxGeometry(1.98, 0.075, 0.045);
    const headerMat = new THREE.MeshStandardMaterial({
      color: '#C86D78',
      roughness: 0.45,
      metalness: 0.12
    });
    const headerClamp = new THREE.Mesh(headerGeo, headerMat);
    headerClamp.position.set(0, 1.91, 0.01);
    headerClamp.castShadow = true;
    assemblyGroup.add(headerClamp);
    disposables.push(headerGeo, headerMat);

    // Part 7: Brass Grommet Eyelets & Suspended Mill Spec Tag
    const grommetGeo = new THREE.TorusGeometry(0.036, 0.01, 12, 24);
    const leftGrommet = new THREE.Mesh(grommetGeo, brassMat);
    leftGrommet.position.set(-0.78, 1.91, 0.032);
    const rightGrommet = new THREE.Mesh(grommetGeo, brassMat);
    rightGrommet.position.set(0.78, 1.91, 0.032);
    assemblyGroup.add(leftGrommet, rightGrommet);
    disposables.push(grommetGeo);

    const tagGeo = new THREE.BoxGeometry(0.46, 0.25, 0.016);
    const tagSideMat = new THREE.MeshStandardMaterial({ color: '#0A1628', metalness: 0.5, roughness: 0.4 });
    const tagFaceMat = new THREE.MeshStandardMaterial({ map: activeTagTex, roughness: 0.32, metalness: 0.1 });
    const tagMesh = new THREE.Mesh(tagGeo, [
      tagSideMat,
      tagSideMat,
      tagSideMat,
      tagSideMat,
      tagFaceMat,
      tagSideMat
    ]);
    tagMesh.position.set(0.72, 1.72, 0.09);
    tagMesh.rotation.set(-0.08, -0.14, 0.07);
    tagMesh.castShadow = true;
    assemblyGroup.add(tagMesh);
    disposables.push(tagGeo, tagSideMat, tagFaceMat);

    // Update hook stored in ref so changing color or weave cleanly swaps GPU maps without recreating WebGL context
    fabricUpdateRef.current = (weave, hex, gsm, brand, colorName) => {
      const nextMaps = createProceduralFabricMaps(weave, hex, maxAniso);
      const oldMaps = activeFabricMaps;
      activeFabricMaps = nextMaps;

      const wSpec = WEAVE_SPECS[weave];
      fabricMat.map = nextMaps.colorMap;
      fabricMat.normalMap = nextMaps.normalMap;
      fabricMat.roughnessMap = nextMaps.roughnessMap;
      fabricMat.roughness = wSpec.roughness;
      fabricMat.sheen = wSpec.sheen;
      fabricMat.clearcoat = wSpec.clearcoat;
      fabricMat.needsUpdate = true;

      oldMaps.colorMap.dispose();
      oldMaps.normalMap.dispose();
      oldMaps.roughnessMap.dispose();

      const nextTag = createHangTagTexture(brand, gsm, colorName, hex);
      const oldTag = activeTagTex;
      activeTagTex = nextTag;
      tagFaceMat.map = nextTag;
      tagFaceMat.needsUpdate = true;
      oldTag.dispose();
    };

    // OrbitControls + Render-On-Demand Scheduler
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.9, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.15;
    controls.maxDistance = 5.4;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.25;
    controls.update();

    const clock = new THREE.Clock();
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min(clock.getDelta(), 0.05);
        let keepAnimating = false;

        if (cameraPresetTargetRef.current.active) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraPresetTargetRef.current.pos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraPresetTargetRef.current.pos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraPresetTargetRef.current.pos.z, 7, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraPresetTargetRef.current.target.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraPresetTargetRef.current.target.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraPresetTargetRef.current.target.z, 7, delta);

          const dist = camera.position.distanceTo(cameraPresetTargetRef.current.pos);
          if (dist < 0.015) {
            camera.position.copy(cameraPresetTargetRef.current.pos);
            controls.target.copy(cameraPresetTargetRef.current.target);
            cameraPresetTargetRef.current.active = false;
          } else {
            keepAnimating = true;
          }
        }

        if (autoSpinRef.current && !isSoftwareGl) {
          assemblyGroup.rotation.y += delta * 0.42;
          keepAnimating = true;
        }

        const didUpdate = controls.update();
        if (didUpdate && !isSoftwareGl) {
          // Continue rendering while damping settles
          keepAnimating = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || keepAnimating)) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;

    const handleControlStart = () => {
      cameraPresetTargetRef.current.active = false;
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    // Pre-compile shaders if hardware WebGL
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(280, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      controls.dispose();
      activeFabricMaps.colorMap.dispose();
      activeFabricMaps.normalMap.dispose();
      activeFabricMaps.roughnessMap.dispose();
      activeTagTex.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      fabricUpdateRef.current = null;
      requestRenderRef.current = null;
    };
  }, []);

  const handleSelectColorSwatch = (colorName: string) => {
    const hex = resolveColorHex(colorName);
    setSelectedColorName(colorName);
    setCustomHex(hex);
    onColorSelect?.(colorName, hex);
  };

  const handleCustomHexChange = (hex: string) => {
    setSelectedColorName(`Custom Pantone (${hex.toUpperCase()})`);
    setCustomHex(hex);
    onColorSelect?.(`Custom Shade ${hex.toUpperCase()}`, hex);
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-white/15 bg-[#071426] select-none`}>
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Minimal Spec HUD (Solid dark surface — zero backdrop-filter over WebGL) */}
      <div className="absolute top-3.5 left-3.5 z-10 pointer-events-none max-w-[270px] rounded-xl bg-[#071426]/95 border border-white/10 px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center gap-2 mb-1">
          <span
            className="w-3 h-3 rounded-sm border border-white/40 shrink-0"
            style={{ backgroundColor: activeHex }}
          />
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#12A9C9] truncate">
            {activeWeaveSpec.label}
          </span>
        </div>
        <p className="text-xs font-bold text-white truncate">{product.name}</p>
        <p className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
          {product.gsm || 220} GSM · {selectedColorName} · {activeHex.toUpperCase()}
        </p>
      </div>

      {/* Top-Right Compact Interaction Hint */}
      <div className="hidden sm:flex absolute top-3.5 right-3.5 z-10 pointer-events-none items-center gap-2 rounded-lg bg-[#071426]/92 border border-white/10 px-3 py-1.5 text-[10px] font-mono text-slate-300">
        <span>Drag: Orbit 360°</span>
        <span className="text-slate-600">|</span>
        <span>Scroll: Macro Zoom</span>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[95%] max-w-[820px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="px-3.5 py-1 rounded-t-lg bg-[#102647] border border-b-0 border-white/15 text-[10px] font-bold uppercase tracking-wider text-slate-200 hover:text-white transition-colors"
        >
          {dockCollapsed ? '▴ Show Swatch Controls' : '▾ Hide Swatch Controls'}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-xl bg-[#071426]/95 border border-white/15 p-3 shadow-2xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Product Dye Swatches + Custom Pantone Dye Picker */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Dye Swatches:
                </span>
                {product.colors.map((cName) => {
                  const hex = resolveColorHex(cName);
                  const isActive = selectedColorName === cName;
                  return (
                    <button
                      key={cName}
                      type="button"
                      onClick={() => handleSelectColorSwatch(cName)}
                      title={cName}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border ${
                        isActive
                          ? 'bg-[#142A50] text-white border-[#12A9C9]'
                          : 'bg-[#0B1C34] text-slate-300 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{cName}</span>
                    </button>
                  );
                })}
                <label
                  title="Pick Custom Buyer Dye Shade"
                  className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0B1C34] border border-white/10 hover:border-[#C86D78] cursor-pointer text-[10px] font-mono text-slate-300"
                >
                  <input
                    type="color"
                    value={activeHex}
                    onChange={(e) => handleCustomHexChange(e.target.value)}
                    className="w-4 h-4 rounded border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span>Custom Dye</span>
                </label>
              </div>

              {/* Camera Angle Presets + Spin */}
              <div className="flex items-center gap-1.5">
                {(['drape', 'macro', 'sheen'] as CameraPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => triggerCameraPreset(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${
                      cameraPreset === preset
                        ? 'bg-[#C86D78] text-white border-[#C86D78]'
                        : 'bg-[#0B1C34] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    {preset === 'drape' ? '3/4 Drape' : preset === 'macro' ? 'Macro Weave' : 'Raking Light'}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAutoSpin((s) => !s)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all ${
                    autoSpin
                      ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9]'
                      : 'bg-[#0B1C34] text-slate-300 border-white/10 hover:text-white'
                  }`}
                >
                  {autoSpin ? 'Pause Spin' : '360° Spin'}
                </button>
              </div>
            </div>

            {/* Weave Texture Matrix & Inquiry CTA */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Mill Weave:
                </span>
                {(Object.keys(WEAVE_SPECS) as WeaveType[]).map((wKey) => (
                  <button
                    key={wKey}
                    type="button"
                    onClick={() => setWeaveType(wKey)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all border ${
                      weaveType === wKey
                        ? 'bg-[#12A9C9]/20 text-[#12A9C9] border-[#12A9C9]/50'
                        : 'bg-transparent text-slate-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {wKey.toUpperCase()}
                  </button>
                ))}
              </div>

              {onInquireWithSwatch && (
                <button
                  type="button"
                  onClick={() =>
                    onInquireWithSwatch(
                      `${product.brand} - ${product.name} · Swatch: ${selectedColorName} (${activeHex.toUpperCase()}, ${activeWeaveSpec.label})`
                    )
                  }
                  className="px-3 py-1 rounded-lg bg-[#C86D78] hover:bg-[#d97c88] text-white text-[10px] font-bold uppercase tracking-wider transition-all"
                >
                  Request Swatch Sample
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FabricSwatch3D;
