import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SectionEyebrow } from './ui/AsteriskMark';
import { SplitHeading } from './ui/SplitHeading';
import { AOA_IMAGES } from '../config/images';

gsap.registerPlugin(ScrollTrigger);

class CanvasErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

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

// Reusable module-scope math helpers (zero GC inside useFrame)
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _currentTarget = new THREE.Vector3(0, 0.48, 0.1);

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

/**
 * Procedural RoomEnvironment IBL setup with clean disposal.
 */
const StudioEnvironment: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const renderTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = renderTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      renderTarget.dispose();
    };
  }, [gl, scene]);

  return null;
};

/**
 * Sculpted multi-part procedural hypercar (used when /public/models/car.glb is absent)
 * OR dynamically mounted glTF sports car when present.
 */
const CarStage: React.FC<{
  gltfScene: THREE.Group | null;
  progressRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
  turboActive: boolean;
  blueprintMode: boolean;
}> = ({ gltfScene, progressRef, velocityRef, turboActive, blueprintMode }) => {
  const { camera } = useThree();
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const gltfWheelRefs = useRef<THREE.Object3D[]>([]);
  const headlightMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const headlightSpotLeftRef = useRef<THREE.SpotLight | null>(null);
  const headlightSpotRightRef = useRef<THREE.SpotLight | null>(null);
  const spinAngleRef = useRef(0);

  // Extract wheels if custom glTF car is loaded
  useEffect(() => {
    gltfWheelRefs.current = [];
    if (!gltfScene) return;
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
  }, [gltfScene]);

  // Procedural beveled hypercar body silhouette (ExtrudeGeometry)
  const bodyGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    // Side profile in X-Y (length along X, height along Y), extruded along Z
    shape.moveTo(-2.22, 0.24);
    shape.lineTo(-2.15, 0.44);
    shape.quadraticCurveTo(-1.55, 0.64, -0.75, 0.68);
    shape.quadraticCurveTo(-0.22, 1.04, 0.48, 1.02);
    shape.quadraticCurveTo(1.18, 0.88, 1.92, 0.66);
    shape.lineTo(2.24, 0.56);
    shape.lineTo(2.22, 0.26);
    shape.lineTo(1.75, 0.22);
    shape.lineTo(-1.85, 0.22);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.76,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.11,
      bevelSegments: 4,
      curveSegments: 16,
    });
    geo.translate(0, 0, -0.88);
    // Rotate so car nose (+X in shape -> +Z forward in Three.js)
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  const canopyGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.62, 0.64);
    shape.quadraticCurveTo(-0.18, 1.06, 0.44, 1.02);
    shape.quadraticCurveTo(0.95, 0.86, 1.24, 0.65);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
      curveSegments: 14,
    });
    geo.translate(0, 0, -0.62);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      bodyGeometry.dispose();
      canopyGeometry.dispose();
    };
  }, [bodyGeometry, canopyGeometry]);

  // Pre-build CatmullRom curves for silky smooth camera flight across the 6 stops
  const { posCurve, targetCurve } = useMemo(() => {
    const posPoints = CAMERA_STOPS.map((s) => new THREE.Vector3(...s.position));
    const targetPoints = CAMERA_STOPS.map((s) => new THREE.Vector3(...s.target));
    return {
      posCurve: new THREE.CatmullRomCurve3(posPoints, false, 'catmullrom', 0.45),
      targetCurve: new THREE.CatmullRomCurve3(targetPoints, false, 'catmullrom', 0.45),
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);

    // Sample camera curve & smooth damp
    posCurve.getPointAt(p, _desiredPos);
    targetCurve.getPointAt(p, _desiredTarget);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredPos.x, 6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredPos.y, 6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredPos.z, 6, dt);

    _currentTarget.x = THREE.MathUtils.damp(_currentTarget.x, _desiredTarget.x, 6, dt);
    _currentTarget.y = THREE.MathUtils.damp(_currentTarget.y, _desiredTarget.y, 6, dt);
    _currentTarget.z = THREE.MathUtils.damp(_currentTarget.z, _desiredTarget.z, 6, dt);
    camera.lookAt(_currentTarget);

    // Widen FOV during Turbo Mode
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const persp = camera as THREE.PerspectiveCamera;
      const targetFov = turboActive ? 64 : 45;
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        persp.fov = THREE.MathUtils.damp(persp.fov, targetFov, 7, dt);
        persp.updateProjectionMatrix();
      }
    }

    // Rotate wheels with scroll distance + turbo spin boost
    const speedFactor = Math.min(1.6, Math.abs(velocityRef.current) / 24);
    const turboSpin = turboActive ? dt * 18 : 0;
    spinAngleRef.current += turboSpin;
    const wheelRot = p * 22 + spinAngleRef.current;

    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.x = wheelRot;
    });
    gltfWheelRefs.current.forEach((w) => {
      w.rotation.x = wheelRot;
    });

    // Headlights glow brighter with scroll speed + turbo
    const glowLevel = 1.6 + speedFactor * 4.5 + (turboActive ? 5.5 : 0);
    if (headlightMatRef.current) {
      headlightMatRef.current.emissiveIntensity = THREE.MathUtils.damp(
        headlightMatRef.current.emissiveIntensity,
        glowLevel,
        8,
        dt
      );
    }
    const spotInt = 4 + speedFactor * 14 + (turboActive ? 18 : 0);
    if (headlightSpotLeftRef.current) headlightSpotLeftRef.current.intensity = spotInt;
    if (headlightSpotRightRef.current) headlightSpotRightRef.current.intensity = spotInt;
  });

  const wheelCoords: { pos: [number, number, number]; isRight: boolean }[] = [
    { pos: [0.9, 0.34, 1.38], isRight: true },
    { pos: [-0.9, 0.34, 1.38], isRight: false },
    { pos: [0.92, 0.36, -1.34], isRight: true },
    { pos: [-0.92, 0.36, -1.34], isRight: false },
  ];

  const wire = blueprintMode;

  return (
    <>
      <color attach="background" args={[blueprintMode ? '#071A38' : '#0D0D0C']} />
      <fog attach="fog" args={[blueprintMode ? '#071A38' : '#0D0D0C', 9, 24]} />

      <StudioEnvironment />

      {/* Three-Point + Racing-Orange Rim Lighting */}
      <hemisphereLight args={['#dce6f2', '#1a1512', 0.65]} />
      <directionalLight
        position={[5.5, 7.5, 4.5]}
        intensity={2.2}
        color="#fff6eb"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      {/* Racing-Orange Rim Lights */}
      <spotLight
        position={[-4.5, 3.2, -4.2]}
        intensity={34}
        distance={18}
        angle={0.55}
        penumbra={0.7}
        color="#F45116"
      />
      <pointLight position={[3.8, 1.6, -3.5]} intensity={14} distance={14} color="#F45116" />

      {/* Studio Showroom Floor Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow={!isSoftwareGl}>
        <circleGeometry args={[12, 64]} />
        <meshStandardMaterial
          color={blueprintMode ? '#092249' : '#121110'}
          roughness={0.32}
          metalness={0.55}
          wireframe={wire}
        />
      </mesh>
      {/* Subtle orange showroom perimeter ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <ringGeometry args={[3.15, 3.2, 72]} />
        <meshBasicMaterial color={blueprintMode ? '#60A5FA' : '#F45116'} transparent opacity={0.65} />
      </mesh>

      {gltfScene ? (
        <primitive object={gltfScene} />
      ) : (
        <group>
          {/* 1. Main Sculpted Clearcoat Body */}
          <mesh geometry={bodyGeometry} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <meshPhysicalMaterial
              color={blueprintMode ? '#1E40AF' : '#1A1918'}
              metalness={0.86}
              roughness={0.2}
              clearcoat={1}
              clearcoatRoughness={0.08}
              wireframe={wire}
            />
          </mesh>

          {/* 2. Dark Tinted Teardrop Canopy */}
          <mesh geometry={canopyGeometry} position={[0, 0.04, 0]}>
            <meshPhysicalMaterial
              color={blueprintMode ? '#93C5FD' : '#0B0C0E'}
              metalness={0.1}
              roughness={0.08}
              clearcoat={1}
              transparent
              opacity={wire ? 0.85 : 0.92}
              wireframe={wire}
            />
          </mesh>

          {/* 3. Carbon Front Splitter */}
          <mesh position={[0, 0.19, 2.18]} castShadow={!isSoftwareGl}>
            <boxGeometry args={[1.92, 0.05, 0.42]} />
            <meshStandardMaterial color="#111111" roughness={0.45} metalness={0.3} wireframe={wire} />
          </mesh>

          {/* 4. Racing-Orange Center Aero Stripe & Side Skirts */}
          <mesh position={[0, 0.72, 1.32]}>
            <boxGeometry args={[0.14, 0.018, 1.4]} />
            <meshStandardMaterial
              color="#F45116"
              emissive="#F45116"
              emissiveIntensity={0.45}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0.93, 0.2, 0]}>
            <boxGeometry args={[0.08, 0.05, 2.25]} />
            <meshStandardMaterial color="#F45116" roughness={0.35} metalness={0.4} />
          </mesh>
          <mesh position={[-0.93, 0.2, 0]}>
            <boxGeometry args={[0.08, 0.05, 2.25]} />
            <meshStandardMaterial color="#F45116" roughness={0.35} metalness={0.4} />
          </mesh>

          {/* 5. Underfloor Venturi Diffuser & Twin Titanium Exhaust */}
          <mesh position={[0, 0.2, -2.05]}>
            <boxGeometry args={[1.76, 0.09, 0.55]} />
            <meshStandardMaterial color="#151514" roughness={0.55} metalness={0.4} wireframe={wire} />
          </mesh>
          {[-0.24, 0.24].map((ex, i) => (
            <mesh key={i} position={[ex, 0.34, -2.26]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.075, 0.085, 0.16, 20]} />
              <meshStandardMaterial color="#9CA3AF" metalness={0.95} roughness={0.18} />
            </mesh>
          ))}

          {/* 6. Active Rear Wing + Swan-Neck Pylons */}
          <mesh position={[0, 1.08, -1.96]}>
            <boxGeometry args={[1.88, 0.045, 0.34]} />
            <meshStandardMaterial color="#141413" metalness={0.5} roughness={0.28} wireframe={wire} />
          </mesh>
          {[-0.42, 0.42].map((px, i) => (
            <mesh key={i} position={[px, 0.88, -1.92]} rotation={[0.25, 0, 0]}>
              <boxGeometry args={[0.04, 0.38, 0.14]} />
              <meshStandardMaterial color="#272624" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}

          {/* 7. Headlights + Scroll-Speed Reactive Spotlights */}
          {[-0.68, 0.68].map((hx, i) => (
            <mesh key={i} position={[hx, 0.48, 2.18]}>
              <boxGeometry args={[0.32, 0.055, 0.08]} />
              <meshStandardMaterial
                ref={i === 0 ? headlightMatRef : undefined}
                color="#FFF7ED"
                emissive={turboActive ? '#FFFFFF' : '#FF7E3D'}
                emissiveIntensity={2.2}
                toneMapped={false}
              />
            </mesh>
          ))}
          <spotLight
            ref={headlightSpotLeftRef}
            position={[-0.68, 0.5, 2.26]}
            angle={0.42}
            penumbra={0.65}
            intensity={8}
            distance={12}
            color="#FF8E4D"
          />
          <spotLight
            ref={headlightSpotRightRef}
            position={[0.68, 0.5, 2.26]}
            angle={0.42}
            penumbra={0.65}
            intensity={8}
            distance={12}
            color="#FF8E4D"
          />

          {/* 8. Full-Width Horizon Tail Light Bar */}
          <mesh position={[0, 0.64, -2.23]}>
            <boxGeometry args={[1.64, 0.04, 0.05]} />
            <meshStandardMaterial
              color="#F45116"
              emissive="#F45116"
              emissiveIntensity={3.2}
              toneMapped={false}
            />
          </mesh>

          {/* 9. Four Multi-Part Forged Wheel + Ceramic Brake Assemblies */}
          {wheelCoords.map((w, idx) => (
            <group key={idx} position={w.pos}>
              {/* Rotating Tire + Alloy Spokes */}
              <group
                ref={(el) => {
                  wheelRefs.current[idx] = el;
                }}
              >
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow={!isSoftwareGl}>
                  <cylinderGeometry args={[0.34, 0.34, 0.28, 32]} />
                  <meshStandardMaterial color="#101010" roughness={0.85} metalness={0.05} wireframe={wire} />
                </mesh>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.23, 0.23, 0.29, 24]} />
                  <meshStandardMaterial color="#8E9299" metalness={0.92} roughness={0.16} wireframe={wire} />
                </mesh>
                {[0, 1, 2, 3, 4].map((spoke) => (
                  <mesh
                    key={spoke}
                    rotation={[(spoke * Math.PI) / 2.5, 0, 0]}
                    position={[w.isRight ? 0.14 : -0.14, 0, 0]}
                  >
                    <boxGeometry args={[0.025, 0.42, 0.035]} />
                    <meshStandardMaterial color="#E5E7EB" metalness={0.95} roughness={0.14} />
                  </mesh>
                ))}
                {/* Center-lock orange hub nut */}
                <mesh position={[w.isRight ? 0.155 : -0.155, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.055, 0.055, 0.03, 16]} />
                  <meshStandardMaterial color="#F45116" metalness={0.8} roughness={0.25} />
                </mesh>
              </group>

              {/* Non-rotating Racing-Orange 6-Piston Brake Caliper */}
              <mesh position={[w.isRight ? 0.07 : -0.07, 0.08, -0.12]}>
                <boxGeometry args={[0.07, 0.16, 0.1]} />
                <meshStandardMaterial color="#F45116" roughness={0.35} metalness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </>
  );
};

interface Machine3DSectionProps {
  scrollVelocityRef: React.MutableRefObject<number>;
  turboActive: boolean;
  blueprintMode: boolean;
}

/**
 * THE MACHINE: Scroll-driven Three.js / React Three Fiber studio showroom.
 * Attempts to load /public/models/car.glb; cleanly renders procedural AOA-01 composite car if absent.
 */
export const Machine3DSection: React.FC<Machine3DSectionProps> = ({
  scrollVelocityRef,
  turboActive,
  blueprintMode,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef(0);
  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const [gltfScene, setGltfScene] = useState<THREE.Group | null>(null);
  const [usingFallback, setUsingFallback] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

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
        {!reducedMotion ? (
          <CanvasErrorBoundary
            fallback={
              <div className="w-full h-full flex items-center justify-center bg-[#0D0D0C] px-6">
                <img
                  src={AOA_IMAGES.collection.supercar.src}
                  alt="AOA flagship machine studio profile"
                  className="max-h-[70vh] rounded-3xl object-cover opacity-85"
                />
              </div>
            }
          >
            <Canvas
              shadows={!isSoftwareGl}
              dpr={isSoftwareGl ? 1 : [1, 2]}
              camera={{ fov: 45, near: 0.1, far: 60, position: [3.65, 1.32, 4.15] }}
              gl={{
                antialias: !isSoftwareGl,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.15,
              }}
            >
              <CarStage
                gltfScene={gltfScene}
                progressRef={progressRef}
                velocityRef={scrollVelocityRef}
                turboActive={turboActive}
                blueprintMode={blueprintMode}
              />
            </Canvas>
          </CanvasErrorBoundary>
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
