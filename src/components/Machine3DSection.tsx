import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { AOA_IMAGES } from '../config/images';

gsap.registerPlugin(ScrollTrigger);

interface CameraStop {
  id: string;
  num: string;
  title: string;
  caption: string;
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_STOPS: CameraStop[] = [
  {
    id: 'front-34',
    num: '01',
    title: 'Front 3/4 View',
    caption: 'Sculpted front aero intake & razor LED light signature.',
    position: [3.65, 1.32, 4.15],
    target: [0, 0.48, 0.1],
  },
  {
    id: 'side-profile',
    num: '02',
    title: 'Side Profile',
    caption: 'Cab-forward monocoque silhouette with low drag canopy.',
    position: [5.2, 0.9, 0.05],
    target: [0, 0.45, 0],
  },
  {
    id: 'wheel-closeup',
    num: '03',
    title: 'Forged Wheel & Caliper',
    caption: '21-inch forged alloy spokes over 420 mm ceramic rotors.',
    position: [2.05, 0.48, 1.85],
    target: [0.9, 0.34, 1.38],
  },
  {
    id: 'under-chassis',
    num: '04',
    title: 'Under-Chassis Diffuser',
    caption: 'Ground-effect carbon Venturi tunnels & titanium exhaust.',
    position: [1.85, 0.22, -3.15],
    target: [0, 0.28, 0.2],
  },
  {
    id: 'cockpit',
    num: '05',
    title: 'Cockpit Canopy',
    caption: 'Teardrop glass greenhouse over the central driver cell.',
    position: [0.95, 1.58, 0.35],
    target: [0, 0.68, -0.25],
  },
  {
    id: 'wide-shot',
    num: '06',
    title: 'Wide Studio Stance',
    caption: 'Full three-dimensional stance under racing-orange rim light.',
    position: [-4.8, 1.85, 5.1],
    target: [0, 0.45, 0],
  },
];

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

interface Machine3DSectionProps {
  scrollVelocityRef: React.MutableRefObject<number>;
  turboActive: boolean;
  blueprintMode: boolean;
}

interface SceneRefs {
  scene: THREE.Scene;
  fog: THREE.Fog;
  floorMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  bodyMat: THREE.MeshPhysicalMaterial;
  canopyMat: THREE.MeshPhysicalMaterial;
  splitterMat: THREE.MeshStandardMaterial;
  diffuserMat: THREE.MeshStandardMaterial;
  wingMat: THREE.MeshStandardMaterial;
  tireMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  turboRef: boolean;
  blueprintRef: boolean;
}

function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

/**
 * THE MACHINE: Scroll-driven Three.js studio showroom using native WebGLRenderer + THREE.Timer
 * (zero deprecated THREE.Clock or removed PCFSoftShadowMap warnings on Three.js r183+).
 * Attempts to load /public/models/car.glb; cleanly renders procedural AOA-01 composite car if absent.
 */
export const Machine3DSection: React.FC<Machine3DSectionProps> = ({
  scrollVelocityRef,
  turboActive,
  blueprintMode,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(0);
  const turboRef = useRef(turboActive);
  const blueprintRef = useRef(blueprintMode);
  const sceneRefsRef = useRef<SceneRefs | null>(null);
  const gltfWheelRefs = useRef<THREE.Object3D[]>([]);
  const proceduralGroupRef = useRef<THREE.Group | null>(null);
  const gltfRootRef = useRef<THREE.Group | null>(null);

  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const [gltfScene, setGltfScene] = useState<THREE.Group | null>(null);
  const [usingFallback, setUsingFallback] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  turboRef.current = turboActive;
  blueprintRef.current = blueprintMode;

  useEffect(() => {
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  // Safely check for /models/car.glb (served from /public/models/car.glb)
  useEffect(() => {
    let cancelled = false;
    const checkAndLoadGltf = async () => {
      try {
        const res = await fetch('/models/car.glb', { method: 'HEAD' });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || contentType.includes('text/html')) {
          if (!cancelled) setUsingFallback(true);
          return;
        }
        const loader = new GLTFLoader();
        loader.load(
          '/models/car.glb',
          (gltf) => {
            if (cancelled) return;
            const root = gltf.scene;
            const box = new THREE.Box3().setFromObject(root);
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const targetScale = 4.4 / maxDim;
            root.scale.setScalar(targetScale);

            const scaledBox = new THREE.Box3().setFromObject(root);
            const center = scaledBox.getCenter(new THREE.Vector3());
            root.position.set(-center.x, -scaledBox.min.y, -center.z);

            setGltfScene(root);
            setUsingFallback(false);
          },
          undefined,
          () => {
            if (!cancelled) setUsingFallback(true);
          }
        );
      } catch {
        if (!cancelled) setUsingFallback(true);
      }
    };
    checkAndLoadGltf();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync blueprint/turbo material states live without recreating the WebGL context
  useEffect(() => {
    const refs = sceneRefsRef.current;
    if (!refs) return;
    const wire = blueprintMode;
    const bgColor = blueprintMode ? '#071A38' : '#0D0D0C';
    refs.scene.background = new THREE.Color(bgColor);
    refs.fog.color.set(bgColor);

    refs.floorMat.color.set(blueprintMode ? '#092249' : '#121110');
    refs.floorMat.wireframe = wire;
    refs.ringMat.color.set(blueprintMode ? '#60A5FA' : '#F45116');
    refs.bodyMat.color.set(blueprintMode ? '#1E40AF' : '#1A1918');
    refs.bodyMat.wireframe = wire;
    refs.canopyMat.color.set(blueprintMode ? '#93C5FD' : '#0B0C0E');
    refs.canopyMat.opacity = wire ? 0.85 : 0.92;
    refs.canopyMat.wireframe = wire;
    refs.splitterMat.wireframe = wire;
    refs.diffuserMat.wireframe = wire;
    refs.wingMat.wireframe = wire;
    refs.tireMat.wireframe = wire;
    refs.rimMat.wireframe = wire;
    refs.headlightMat.emissive.set(turboActive ? '#FFFFFF' : '#FF7E3D');
  }, [blueprintMode, turboActive]);

  // Swap procedural car with loaded glTF model if present
  useEffect(() => {
    const refs = sceneRefsRef.current;
    const procedural = proceduralGroupRef.current;
    if (!refs || !procedural) return;

    if (gltfRootRef.current) {
      refs.scene.remove(gltfRootRef.current);
      gltfRootRef.current = null;
    }
    gltfWheelRefs.current = [];

    if (gltfScene) {
      procedural.visible = false;
      gltfScene.traverse((obj) => {
        if (obj.name && /wheel|tire|rim/i.test(obj.name)) {
          gltfWheelRefs.current.push(obj);
        }
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = !isSoftwareGl;
        }
      });
      refs.scene.add(gltfScene);
      gltfRootRef.current = gltfScene;
    } else {
      procedural.visible = true;
    }
  }, [gltfScene]);

  // Mount native Three.js scene with THREE.Timer & THREE.PCFShadowMap
  useEffect(() => {
    if (reducedMotion) return;
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const castShadows = !isSoftwareGl;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = castShadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const width = host.clientWidth || 1;
    const height = host.clientHeight || 1;
    renderer.setSize(width, height, false);

    const scene = new THREE.Scene();
    const initialBg = blueprintRef.current ? '#071A38' : '#0D0D0C';
    scene.background = new THREE.Color(initialBg);
    const fog = new THREE.Fog(initialBg, 9, 24);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    camera.position.set(3.65, 1.32, 4.15);

    // Procedural RoomEnvironment IBL setup
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Three-Point + Racing-Orange Rim Lighting
    scene.add(new THREE.HemisphereLight('#dce6f2', '#1a1512', 0.65));

    const keyLight = new THREE.DirectionalLight('#fff6eb', 2.2);
    keyLight.position.set(5.5, 7.5, 4.5);
    keyLight.castShadow = castShadows;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const rimSpot = new THREE.SpotLight('#F45116', 34, 18, 0.55, 0.7);
    rimSpot.position.set(-4.5, 3.2, -4.2);
    scene.add(rimSpot);

    const rimPoint = new THREE.PointLight('#F45116', 14, 14);
    rimPoint.position.set(3.8, 1.6, -3.5);
    scene.add(rimPoint);

    // Studio Showroom Floor Disc
    const floorMat = new THREE.MeshStandardMaterial({
      color: blueprintRef.current ? '#092249' : '#121110',
      roughness: 0.32,
      metalness: 0.55,
      wireframe: blueprintRef.current,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.receiveShadow = castShadows;
    scene.add(floor);

    const ringMat = new THREE.MeshBasicMaterial({
      color: blueprintRef.current ? '#60A5FA' : '#F45116',
      transparent: true,
      opacity: 0.65,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.15, 3.2, 72), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.003;
    scene.add(ring);

    // Procedural hypercar group
    const carGroup = new THREE.Group();
    proceduralGroupRef.current = carGroup;
    scene.add(carGroup);

    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.22, 0.24);
    bodyShape.lineTo(-2.15, 0.44);
    bodyShape.quadraticCurveTo(-1.55, 0.64, -0.75, 0.68);
    bodyShape.quadraticCurveTo(-0.22, 1.04, 0.48, 1.02);
    bodyShape.quadraticCurveTo(1.18, 0.88, 1.92, 0.66);
    bodyShape.lineTo(2.24, 0.56);
    bodyShape.lineTo(2.22, 0.26);
    bodyShape.lineTo(1.75, 0.22);
    bodyShape.lineTo(-1.85, 0.22);
    bodyShape.closePath();

    const bodyGeometry = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 1.76,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.11,
      bevelSegments: 4,
      curveSegments: 16,
    });
    bodyGeometry.translate(0, 0, -0.88);
    bodyGeometry.rotateY(-Math.PI / 2);
    bodyGeometry.computeVertexNormals();

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: blueprintRef.current ? '#1E40AF' : '#1A1918',
      metalness: 0.86,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      wireframe: blueprintRef.current,
    });
    const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMat);
    bodyMesh.castShadow = castShadows;
    bodyMesh.receiveShadow = castShadows;
    carGroup.add(bodyMesh);

    const canopyShape = new THREE.Shape();
    canopyShape.moveTo(-0.62, 0.64);
    canopyShape.quadraticCurveTo(-0.18, 1.06, 0.44, 1.02);
    canopyShape.quadraticCurveTo(0.95, 0.86, 1.24, 0.65);
    canopyShape.closePath();

    const canopyGeometry = new THREE.ExtrudeGeometry(canopyShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
      curveSegments: 14,
    });
    canopyGeometry.translate(0, 0, -0.62);
    canopyGeometry.rotateY(-Math.PI / 2);
    canopyGeometry.computeVertexNormals();

    const canopyMat = new THREE.MeshPhysicalMaterial({
      color: blueprintRef.current ? '#93C5FD' : '#0B0C0E',
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1,
      transparent: true,
      opacity: blueprintRef.current ? 0.85 : 0.92,
      wireframe: blueprintRef.current,
    });
    const canopyMesh = new THREE.Mesh(canopyGeometry, canopyMat);
    canopyMesh.position.set(0, 0.04, 0);
    carGroup.add(canopyMesh);

    // Front splitter
    const splitterMat = new THREE.MeshStandardMaterial({
      color: '#111111',
      roughness: 0.45,
      metalness: 0.3,
      wireframe: blueprintRef.current,
    });
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.05, 0.42), splitterMat);
    splitter.position.set(0, 0.19, 2.18);
    splitter.castShadow = castShadows;
    carGroup.add(splitter);

    // Racing-orange center aero stripe & side skirts
    const stripeMat = new THREE.MeshStandardMaterial({
      color: '#F45116',
      emissive: '#F45116',
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 1.4), stripeMat);
    stripe.position.set(0, 0.72, 1.32);
    carGroup.add(stripe);

    const skirtMat = new THREE.MeshStandardMaterial({
      color: '#F45116',
      roughness: 0.35,
      metalness: 0.4,
    });
    const skirtGeo = new THREE.BoxGeometry(0.08, 0.05, 2.25);
    const rightSkirt = new THREE.Mesh(skirtGeo, skirtMat);
    rightSkirt.position.set(0.93, 0.2, 0);
    const leftSkirt = new THREE.Mesh(skirtGeo, skirtMat);
    leftSkirt.position.set(-0.93, 0.2, 0);
    carGroup.add(rightSkirt, leftSkirt);

    // Diffuser & twin titanium exhausts
    const diffuserMat = new THREE.MeshStandardMaterial({
      color: '#151514',
      roughness: 0.55,
      metalness: 0.4,
      wireframe: blueprintRef.current,
    });
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.09, 0.55), diffuserMat);
    diffuser.position.set(0, 0.2, -2.05);
    carGroup.add(diffuser);

    const exhaustMat = new THREE.MeshStandardMaterial({
      color: '#9CA3AF',
      metalness: 0.95,
      roughness: 0.18,
    });
    const exhaustGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.16, 20);
    [-0.24, 0.24].forEach((ex) => {
      const pipe = new THREE.Mesh(exhaustGeo, exhaustMat);
      pipe.position.set(ex, 0.34, -2.26);
      pipe.rotation.x = Math.PI / 2;
      carGroup.add(pipe);
    });

    // Rear wing + swan-neck pylons
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#141413',
      metalness: 0.5,
      roughness: 0.28,
      wireframe: blueprintRef.current,
    });
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.045, 0.34), wingMat);
    wing.position.set(0, 1.08, -1.96);
    carGroup.add(wing);

    const pylonMat = new THREE.MeshStandardMaterial({
      color: '#272624',
      metalness: 0.85,
      roughness: 0.25,
    });
    const pylonGeo = new THREE.BoxGeometry(0.04, 0.38, 0.14);
    [-0.42, 0.42].forEach((px) => {
      const pylon = new THREE.Mesh(pylonGeo, pylonMat);
      pylon.position.set(px, 0.88, -1.92);
      pylon.rotation.x = 0.25;
      carGroup.add(pylon);
    });

    // Headlights + spotlights
    const headlightMat = new THREE.MeshStandardMaterial({
      color: '#FFF7ED',
      emissive: turboRef.current ? '#FFFFFF' : '#FF7E3D',
      emissiveIntensity: 2.2,
      toneMapped: false,
    });
    const headlightGeo = new THREE.BoxGeometry(0.32, 0.055, 0.08);
    [-0.68, 0.68].forEach((hx) => {
      const lamp = new THREE.Mesh(headlightGeo, headlightMat);
      lamp.position.set(hx, 0.48, 2.18);
      carGroup.add(lamp);
    });

    const headlightSpotLeft = new THREE.SpotLight('#FF8E4D', 8, 12, 0.42, 0.65);
    headlightSpotLeft.position.set(-0.68, 0.5, 2.26);
    const headlightSpotRight = new THREE.SpotLight('#FF8E4D', 8, 12, 0.42, 0.65);
    headlightSpotRight.position.set(0.68, 0.5, 2.26);
    carGroup.add(headlightSpotLeft, headlightSpotRight);

    // Full-width tail light bar
    const tailMat = new THREE.MeshStandardMaterial({
      color: '#F45116',
      emissive: '#F45116',
      emissiveIntensity: 3.2,
      toneMapped: false,
    });
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.04, 0.05), tailMat);
    tailBar.position.set(0, 0.64, -2.23);
    carGroup.add(tailBar);

    // Wheels & calipers
    const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.28, 32);
    const tireMat = new THREE.MeshStandardMaterial({
      color: '#101010',
      roughness: 0.85,
      metalness: 0.05,
      wireframe: blueprintRef.current,
    });
    const rimGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.29, 24);
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#8E9299',
      metalness: 0.92,
      roughness: 0.16,
      wireframe: blueprintRef.current,
    });
    const spokeGeo = new THREE.BoxGeometry(0.025, 0.42, 0.035);
    const spokeMat = new THREE.MeshStandardMaterial({
      color: '#E5E7EB',
      metalness: 0.95,
      roughness: 0.14,
    });
    const hubGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.03, 16);
    const hubMat = new THREE.MeshStandardMaterial({
      color: '#F45116',
      metalness: 0.8,
      roughness: 0.25,
    });
    const caliperGeo = new THREE.BoxGeometry(0.07, 0.16, 0.1);

    const wheelCoords: { pos: [number, number, number]; isRight: boolean }[] = [
      { pos: [0.9, 0.34, 1.38], isRight: true },
      { pos: [-0.9, 0.34, 1.38], isRight: false },
      { pos: [0.92, 0.36, -1.34], isRight: true },
      { pos: [-0.92, 0.36, -1.34], isRight: false },
    ];
    const wheelSpinGroups: THREE.Group[] = [];

    wheelCoords.forEach((w) => {
      const assembly = new THREE.Group();
      assembly.position.set(...w.pos);

      const spinner = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = castShadows;
      spinner.add(tire);

      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.z = Math.PI / 2;
      spinner.add(rim);

      for (let s = 0; s < 5; s += 1) {
        const spoke = new THREE.Mesh(spokeGeo, spokeMat);
        spoke.rotation.x = (s * Math.PI) / 2.5;
        spoke.position.x = w.isRight ? 0.14 : -0.14;
        spinner.add(spoke);
      }

      const hub = new THREE.Mesh(hubGeo, hubMat);
      hub.position.x = w.isRight ? 0.155 : -0.155;
      hub.rotation.z = Math.PI / 2;
      spinner.add(hub);

      assembly.add(spinner);
      wheelSpinGroups.push(spinner);

      const caliper = new THREE.Mesh(caliperGeo, skirtMat);
      caliper.position.set(w.isRight ? 0.07 : -0.07, 0.08, -0.12);
      assembly.add(caliper);

      carGroup.add(assembly);
    });

    sceneRefsRef.current = {
      scene,
      fog,
      floorMat,
      ringMat,
      bodyMat,
      canopyMat,
      splitterMat,
      diffuserMat,
      wingMat,
      tireMat,
      rimMat,
      headlightMat,
      turboRef: turboRef.current,
      blueprintRef: blueprintRef.current,
    };

    // Camera flight curves
    const posCurve = new THREE.CatmullRomCurve3(
      CAMERA_STOPS.map((s) => new THREE.Vector3(...s.position)),
      false,
      'catmullrom',
      0.45
    );
    const targetCurve = new THREE.CatmullRomCurve3(
      CAMERA_STOPS.map((s) => new THREE.Vector3(...s.target)),
      false,
      'catmullrom',
      0.45
    );

    const desiredPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();
    const currentTarget = new THREE.Vector3(0, 0.48, 0.1);
    let spinAngle = 0;

    // Resize observer keeps aspect ratio crisp on desktop/mobile
    const resizeObserver = new ResizeObserver(() => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(host);

    // THREE.Timer replaces deprecated THREE.Clock on Three.js r183+
    const timer = new THREE.Timer();
    timer.connect(document);

    let rafId = 0;
    const renderLoop = (timestamp: number) => {
      rafId = window.requestAnimationFrame(renderLoop);
      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), 0.05);
      const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);

      posCurve.getPointAt(p, desiredPos);
      targetCurve.getPointAt(p, desiredTarget);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x, 6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y, 6, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, 6, dt);

      currentTarget.x = THREE.MathUtils.damp(currentTarget.x, desiredTarget.x, 6, dt);
      currentTarget.y = THREE.MathUtils.damp(currentTarget.y, desiredTarget.y, 6, dt);
      currentTarget.z = THREE.MathUtils.damp(currentTarget.z, desiredTarget.z, 6, dt);
      camera.lookAt(currentTarget);

      const isTurbo = turboRef.current;
      const targetFov = isTurbo ? 64 : 45;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
        camera.updateProjectionMatrix();
      }

      const speedFactor = Math.min(1.6, Math.abs(scrollVelocityRef.current) / 24);
      spinAngle += isTurbo ? dt * 18 : 0;
      const wheelRot = p * 22 + spinAngle;

      wheelSpinGroups.forEach((w) => {
        w.rotation.x = wheelRot;
      });
      gltfWheelRefs.current.forEach((w) => {
        w.rotation.x = wheelRot;
      });

      const glowLevel = 1.6 + speedFactor * 4.5 + (isTurbo ? 5.5 : 0);
      headlightMat.emissiveIntensity = THREE.MathUtils.damp(
        headlightMat.emissiveIntensity,
        glowLevel,
        8,
        dt
      );
      const spotInt = 4 + speedFactor * 14 + (isTurbo ? 18 : 0);
      headlightSpotLeft.intensity = spotInt;
      headlightSpotRight.intensity = spotInt;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      timer.dispose();
      if (gltfRootRef.current) {
        scene.remove(gltfRootRef.current);
        gltfRootRef.current = null;
      }
      disposeObject3D(scene);
      scene.environment = null;
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      sceneRefsRef.current = null;
      proceduralGroupRef.current = null;
    };
  }, [reducedMotion, scrollVelocityRef]);

  // Scrubbed ScrollTrigger camera path on desktop
  useEffect(() => {
    if (reducedMotion) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top top',
          end: '+=210%',
          pin: true,
          scrub: 0.75,
          anticipatePin: 1,
          onUpdate: (self) => {
            progressRef.current = self.progress;
            const idx = Math.min(
              CAMERA_STOPS.length - 1,
              Math.round(self.progress * (CAMERA_STOPS.length - 1))
            );
            setActiveStopIdx(idx);
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const handleManualStop = (idx: number) => {
    setActiveStopIdx(idx);
    progressRef.current = idx / (CAMERA_STOPS.length - 1);
  };

  const activeStop = CAMERA_STOPS[activeStopIdx];

  return (
    <section
      id="machine"
      ref={sectionRef}
      data-section-index="07"
      className="relative min-h-[100svh] bg-[#0D0D0C] text-[#F5F1EA] overflow-hidden flex flex-col justify-between py-20 lg:py-24"
    >
      {/* Full-Section 3D Canvas Container */}
      <div className="absolute inset-0 z-0">
        {!reducedMotion && !webglFailed ? (
          <div ref={canvasHostRef} className="w-full h-full" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#0D0D0C] px-6">
            <img
              src={AOA_IMAGES.collection.supercar.src}
              alt="AOA flagship machine studio profile"
              className="max-h-[70vh] rounded-3xl object-cover opacity-85"
            />
          </div>
        )}
      </div>

      {/* Top Editorial Header Overlay */}
      <div className="relative z-10 max-w-[1440px] mx-auto w-full px-5 sm:px-8 lg:px-12 pointer-events-none">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <SectionEyebrow label="THE MACHINE" dark partIcon="spoiler" className="mb-3" />
            <SplitHeading
              as="h2"
              outlineToFill
              dark
              className="font-display font-extrabold text-[clamp(2rem,3.6vw,3.35rem)] leading-[1.03] tracking-[-0.035em] text-[#F5F1EA]"
              lines={[
                { tokens: [{ text: 'Sculpted in' }, { text: 'Three Dimensions.', accent: true }] },
              ]}
            />
          </div>

          {usingFallback && (
            <div className="max-w-xs rounded-2xl bg-black/55 border border-white/12 px-4 py-2.5 text-[11px] text-[#F5F1EA]/75 pointer-events-auto">
              <span className="font-mono-tabular text-[#F45116] font-bold block">
                AOA-01 Procedural Prototype
              </span>
              Add a custom glTF model at{' '}
              <code className="text-white">/public/models/car.glb</code> to override.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Camera Stop Caption & Mobile/Manual Selector */}
      <div className="relative z-10 max-w-[1440px] mx-auto w-full px-5 sm:px-8 lg:px-12 mt-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 rounded-[24px] bg-black/55 border border-white/12 px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono-tabular text-xs font-bold text-[#F45116]">
                {activeStop.num} / 0{CAMERA_STOPS.length}
              </span>
              <span className="text-xs uppercase tracking-[0.16em] text-[#F5F1EA]/60">
                Camera Angle
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-white mt-0.5">
              {activeStop.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#F5F1EA]/75 mt-0.5">
              {activeStop.caption}
            </p>
          </div>

          {/* Interactive Stop Buttons (useful on mobile & quick jump) */}
          <div className="flex flex-wrap items-center gap-2">
            {CAMERA_STOPS.map((stop, idx) => (
              <button
                key={stop.id}
                type="button"
                onClick={() => handleManualStop(idx)}
                data-cursor="interactive"
                className={`px-3 py-1.5 rounded-full font-mono-tabular text-xs transition-colors cursor-pointer ${
                  activeStopIdx === idx
                    ? 'bg-[#F45116] text-white font-bold'
                    : 'bg-white/10 text-[#F5F1EA]/75 hover:bg-white/20 hover:text-white'
                }`}
              >
                {stop.num}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
