import { Environment, Float, Lightformer, Sparkles, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const MODEL = `${import.meta.env.BASE_URL}models/modu.glb`;
const CYCLE = 4.2; // seconds: question goes out, answers come back

type Satellite = { node: string; color: string; phase: number; scale: number };

const SATELLITES: Satellite[] = [
  { node: "Cube", color: "#3b82ff", phase: 0, scale: 0.62 },
  { node: "Star", color: "#8b5cf6", phase: (Math.PI * 2) / 3, scale: 0.62 },
  { node: "Bubble", color: "#ffc21a", phase: (Math.PI * 4) / 3, scale: 0.5 },
];

const ORBIT = { rx: 2.15, ry: 0.95, rz: 1.3, tilt: 0.22 };

function orbitPoint(phase: number, t: number, out: THREE.Vector3) {
  const a = phase + t * 0.32;
  out.set(Math.cos(a) * ORBIT.rx, Math.sin(a) * ORBIT.ry, Math.sin(a) * ORBIT.rz);
  out.applyAxisAngle(new THREE.Vector3(1, 0, 0), ORBIT.tilt);
  return out;
}

/** Blender exports Z-up; turn each node so its front face looks at the camera. */
function useNode(name: string) {
  const { nodes } = useGLTF(MODEL);
  return useMemo(() => {
    const src = nodes[name];
    const copy = src.clone(true);
    copy.position.set(0, 0, 0);
    copy.rotation.set(Math.PI / 2, 0, 0);
    return copy;
  }, [nodes, name]);
}

function Core() {
  const obj = useNode("Core");
  const ref = useRef<THREE.Group>(null);
  const { pointer } = useThree();
  useFrame((state, dt) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    // Lean toward the pointer, breathe a little when the question leaves.
    g.rotation.y = THREE.MathUtils.damp(
      g.rotation.y,
      pointer.x * 0.5 + Math.sin(t * 0.4) * 0.15,
      3,
      dt,
    );
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -pointer.y * 0.35, 3, dt);
    const k = (t % CYCLE) / CYCLE;
    const pulse = 1 + Math.exp(-k * 18) * 0.08;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, pulse, 12, dt));
  });
  return (
    <group ref={ref}>
      <primitive object={obj} />
    </group>
  );
}

function SatelliteBody({ s }: { s: Satellite }) {
  const obj = useNode(s.node);
  const ref = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    orbitPoint(s.phase, t, v);
    ref.current?.position.copy(v);
    if (spin.current) {
      spin.current.rotation.y += dt * 0.6;
      spin.current.rotation.z = Math.sin(t + s.phase) * 0.25;
      // Glow a bit when the answer leaves the satellite.
      const k = (t % CYCLE) / CYCLE;
      const hit = Math.exp(-((k - 0.45) ** 2) / 0.003);
      spin.current.scale.setScalar(s.scale * (1 + hit * 0.18));
    }
  });
  return (
    <group ref={ref}>
      <group ref={spin} scale={s.scale}>
        <primitive object={obj} />
      </group>
      <pointLight color={s.color} intensity={6} distance={2.4} />
    </group>
  );
}

/** A thin beam plus two travelling sparks: the question (white) out, the answer (colored) back. */
function Beam({ s }: { s: Satellite }) {
  const out = useRef<THREE.Mesh>(null);
  const back = useRef<THREE.Mesh>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const geo = useMemo(
    () => new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    [],
  );
  const mat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: s.color,
        transparent: true,
        opacity: 0.35,
        toneMapped: false,
      }),
    [s.color],
  );
  const lineObj = useMemo(() => new THREE.Line(geo, mat), [geo, mat]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    orbitPoint(s.phase, t, v);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(1, v.x, v.y, v.z);
    pos.needsUpdate = true;
    const k = (t % CYCLE) / CYCLE;
    const goK = THREE.MathUtils.clamp(k / 0.4, 0, 1);
    const backK = THREE.MathUtils.clamp((k - 0.5) / 0.4, 0, 1);
    if (out.current) {
      out.current.position.copy(v).multiplyScalar(THREE.MathUtils.smoothstep(goK, 0, 1));
      out.current.visible = k < 0.4;
    }
    if (back.current) {
      back.current.position.copy(v).multiplyScalar(1 - THREE.MathUtils.smoothstep(backK, 0, 1));
      back.current.visible = k > 0.5 && k < 0.9;
    }
    mat.opacity =
      0.18 + 0.3 * Math.max(Math.exp(-((k - 0.2) ** 2) / 0.01), Math.exp(-((k - 0.7) ** 2) / 0.01));
  });
  return (
    <>
      <primitive object={lineObj} />
      <mesh ref={out}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <mesh ref={back}>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color={new THREE.Color(s.color).multiplyScalar(3)} toneMapped={false} />
      </mesh>
    </>
  );
}

function OrbitRing() {
  const obj = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const v = new THREE.Vector3();
    for (let i = 0; i <= 128; i++) pts.push(orbitPoint((i / 128) * Math.PI * 2, 0, v).clone());
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const m = new THREE.LineDashedMaterial({
      color: "#8fa6ff",
      dashSize: 0.08,
      gapSize: 0.12,
      transparent: true,
      opacity: 0.25,
    });
    const l = new THREE.Line(g, m);
    l.computeLineDistances();
    return l;
  }, []);
  return <primitive object={obj} />;
}

function Rig({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const { pointer, size } = useThree();
  const narrow = size.width < 640;
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.12, 2, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -pointer.y * 0.08, 2, dt);
  });
  return (
    <group ref={ref} scale={narrow ? 0.8 : 1.18}>
      {children}
    </group>
  );
}

export default function HeroScene({
  reduced = false,
  active = true,
  dark = true,
}: {
  reduced?: boolean;
  active?: boolean;
  dark?: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.3, 7.4], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={reduced || !active ? "demand" : "always"}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} />
      <directionalLight position={[-4, -2, 2]} intensity={0.6} color="#8b5cf6" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[8, 2, 1]} />
        <Lightformer
          form="rect"
          intensity={2}
          color="#6d8cff"
          position={[-5, 0, 2]}
          scale={[2, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2}
          color="#ffc21a"
          position={[5, -1, 2]}
          scale={[2, 4, 1]}
        />
        <Lightformer form="ring" intensity={1.5} color="#8b5cf6" position={[0, -3, -4]} scale={4} />
      </Environment>
      <Rig>
        <Float speed={1.4} rotationIntensity={0.2} floatIntensity={0.6}>
          <Core />
        </Float>
        <OrbitRing />
        {SATELLITES.map((s) => (
          <group key={s.node}>
            <Beam s={s} />
            <SatelliteBody s={s} />
          </group>
        ))}
        <Sparkles
          count={70}
          scale={[9, 5, 4]}
          size={2.2}
          speed={0.35}
          opacity={0.6}
          color={dark ? "#c7d2fe" : "#6d7fe0"}
        />
      </Rig>
      {/* Bloom brightens the transparent backdrop into a white haze on a light page. */}
      {dark && (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.6} luminanceSmoothing={0.2} />
        </EffectComposer>
      )}
    </Canvas>
  );
}

useGLTF.preload(MODEL);
