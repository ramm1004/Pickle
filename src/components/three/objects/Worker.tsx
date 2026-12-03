"use client";
import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { fabric, mats } from "./materials";
import { Basket } from "./Basket";

export interface WorkerPose {
  x: number;
  z: number;
  rotY: number;
  /** 0 = idle, 1 = full walk cycle */
  walk: number;
  /** 0 = upright, 1 = bent down picking */
  bend: number;
  /** 0 = arms down, 1 = arms raised supporting a head basket */
  carry: number;
}

interface WorkerProps {
  palette: { top: string; bottom: string; scarf: string; head: string };
  /** Called every frame to drive the pose (scroll- or time-based). */
  drive: (time: number, out: WorkerPose) => void;
  /** Render a filled basket balanced on the head. */
  headBasket?: boolean;
  turban?: boolean;
}

/**
 * Procedural stylised orchard worker with a full walk cycle, picking bend and
 * head-carry pose. Garments use the GPU cloth/wind deformation so the saree /
 * lungi hems and the scarf flutter naturally. Swap in a rigged GLB via
 * `useDracoGLTF` for photoreal characters without changing the drive API.
 */
export function Worker({ palette, drive, headBasket = false, turban = false }: WorkerProps) {
  const root = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const foreL = useRef<THREE.Group>(null);
  const foreR = useRef<THREE.Group>(null);
  const basket = useRef<THREE.Group>(null);
  const skirt = useRef<THREE.Group>(null);
  const pose = useRef<WorkerPose>({ x: 0, z: 0, rotY: 0, walk: 0, bend: 0, carry: 0 });
  const phase = useRef(Math.random() * 10);
  const last = useRef(new THREE.Vector2());

  useFrame((state, dt) => {
    const p = pose.current;
    drive(state.clock.elapsedTime, p);
    if (!root.current || !torso.current) return;
    // Advance the gait phase by actual distance travelled → no foot sliding.
    const moved = Math.hypot(p.x - last.current.x, p.z - last.current.y);
    last.current.set(p.x, p.z);
    phase.current += Math.min(moved, 0.2) * 7 + p.walk * dt * 4;
    const s = Math.sin(phase.current);
    const swing = 0.55 * p.walk;

    root.current.position.set(p.x, Math.abs(Math.cos(phase.current)) * 0.03 * p.walk, p.z);
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, p.rotY, 6, dt);
    legL.current!.rotation.x = s * swing - p.bend * 0.5;
    legR.current!.rotation.x = -s * swing - p.bend * 0.5;
    torso.current.rotation.x = p.bend * 1.05;
    if (skirt.current) {
      skirt.current.rotation.x = p.bend * 0.45;
      skirt.current.position.y = 0.97 - p.bend * 0.22;
    }
    torso.current.position.y = 0.95 - p.bend * 0.25;
    // Arms: swing while walking, reach down while picking, up when carrying
    const carry = p.carry;
    armL.current!.rotation.x = THREE.MathUtils.lerp(-s * swing * 0.8 - p.bend * 0.6, -Math.PI * 0.95, carry);
    armR.current!.rotation.x = THREE.MathUtils.lerp(s * swing * 0.8 - p.bend * 0.6, -Math.PI * 0.95, carry);
    armL.current!.rotation.z = THREE.MathUtils.lerp(0.08, 0.35, carry);
    armR.current!.rotation.z = THREE.MathUtils.lerp(-0.08, -0.35, carry);
    foreL.current!.rotation.x = THREE.MathUtils.lerp(-0.25, -0.5, carry);
    foreR.current!.rotation.x = THREE.MathUtils.lerp(-0.25, -0.5, carry);
    if (basket.current) {
      basket.current.visible = carry > 0.5;
      basket.current.rotation.z = Math.sin(phase.current * 0.5) * 0.04 * p.walk;
    }
  });

  const top = fabric(palette.top, 0.04, 0.3);
  const bottom = fabric(palette.bottom, 0.12, 0.42);
  const scarf = fabric(palette.scarf, 0.3, 0.45);
  const skin = mats.skin();

  return (
    <group ref={root}>
      <Leg x={-0.09} r={legL} skin={skin} />
      <Leg x={0.09} r={legR} skin={skin} />
      {/* Lungi / saree skirt — flutters at the hem */}
      <group ref={skirt} position-y={0.97}>
        <mesh material={bottom} position-y={-0.42} castShadow>
          <cylinderGeometry args={[0.19, 0.27, 0.84, 18, 6, true]} />
        </mesh>
      </group>
      <group ref={torso} position-y={0.95}>
        <mesh material={top} position-y={0.3} castShadow>
          <capsuleGeometry args={[0.17, 0.32, 6, 12]} />
        </mesh>
        <mesh material={skin} position-y={0.7} castShadow>
          <sphereGeometry args={[0.13, 20, 16]} />
        </mesh>
        <mesh material={skin} position-y={0.58}>
          <cylinderGeometry args={[0.05, 0.06, 0.1, 8]} />
        </mesh>
        {turban ? (
          <mesh material={fabric(palette.head, 0, 0)} position-y={0.79} scale={[1, 0.65, 1]}>
            <torusGeometry args={[0.1, 0.07, 10, 20]} />
          </mesh>
        ) : (
          <mesh material={mats.darkWood()} position={[0, 0.74, -0.03]} scale={[1, 0.9, 1]}>
            <sphereGeometry args={[0.135, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          </mesh>
        )}
        {/* Dupatta / scarf draped over the shoulder */}
        <mesh material={scarf} position={[0.05, 0.25, -0.17]} rotation={[0.15, 0, 0.25]}>
          <planeGeometry args={[0.22, 0.9, 2, 8]} />
        </mesh>
        <Arm x={-0.24} r={armL} f={foreL} top={top} skin={skin} />
        <Arm x={0.24} r={armR} f={foreR} top={top} skin={skin} />
        {headBasket && (
          <group ref={basket} position-y={0.86}>
            {/* coiled cloth pad (chumbal) that cushions the head */}
            <mesh material={fabric(palette.scarf, 0, 0)} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.1, 0.035, 8, 16]} />
            </mesh>
            <Basket filled={9} scale={0.85} />
          </group>
        )}
      </group>
    </group>
  );
}

type GroupRef = RefObject<THREE.Group | null>;

function Leg({ x, r, skin }: { x: number; r: GroupRef; skin: THREE.Material }) {
  return (
    <group ref={r} position={[x, 0.9, 0]}>
      <mesh material={skin} position-y={-0.42} castShadow>
        <capsuleGeometry args={[0.065, 0.7, 4, 8]} />
      </mesh>
      <mesh material={mats.darkWood()} position={[0, -0.86, 0.05]}>
        <boxGeometry args={[0.1, 0.05, 0.22]} />
      </mesh>
    </group>
  );
}

function Arm({ x, r, f, top, skin }: { x: number; r: GroupRef; f: GroupRef; top: THREE.Material; skin: THREE.Material }) {
  return (
    <group ref={r} position={[x, 0.55, 0]}>
      <mesh material={top} position-y={-0.15} castShadow>
        <capsuleGeometry args={[0.06, 0.22, 4, 8]} />
      </mesh>
      <group ref={f} position-y={-0.32}>
        <mesh material={skin} position-y={-0.14} castShadow>
          <capsuleGeometry args={[0.05, 0.22, 4, 8]} />
        </mesh>
      </group>
    </group>
  );
}
