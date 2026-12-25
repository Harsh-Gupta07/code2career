import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { compact, mat } from './props';
import { C } from '../palette';
import { frac, lerp, smooth } from '../story/math';

/**
 * A jointed wooden-figure person. Local space: feet on y = 0, facing +z, about 1.7 m tall.
 * Hands and feet are targets; elbows and knees are solved, so feet plant and hands meet objects.
 */
export type Pose = {
  hipY: number; hipZ: number; hipX: number; hipRoll: number;
  lean: number; twist: number; side: number;
  headYaw: number; headPitch: number; headTilt: number;
  /** wrist targets, local space */
  lh: [number, number, number]; rh: [number, number, number];
  /** ankle targets [x, y, z, pitch] */
  lf: [number, number, number, number]; rf: [number, number, number, number];
};

const UPPER_ARM = 0.265;
const FOREARM = 0.235;
const THIGH = 0.41;
const SHIN = 0.4;
const ANKLE = 0.075;
const HIP = 0.9;

export const standing = (): Pose => ({
  hipY: HIP, hipZ: 0, hipX: 0, hipRoll: 0, lean: 0.02, twist: 0, side: 0, headYaw: 0, headPitch: 0, headTilt: 0,
  lh: [0.255, 0.84, 0.05], rh: [-0.255, 0.84, 0.05],
  lf: [0.095, ANKLE, 0.0, 0], rf: [-0.095, ANKLE, 0.0, 0],
});

export const sitting = (deskTop = 0.76, reach = 0.4): Pose => ({
  ...standing(), hipY: 0.56, hipZ: -0.06, lean: 0.12, headPitch: 0.04,
  lh: [0.16, deskTop + 0.035, reach], rh: [-0.16, deskTop + 0.035, reach],
  lf: [0.11, ANKLE, 0.36, 0], rf: [-0.11, ANKLE, 0.33, 0],
});

const mixArr = <A extends number[]>(a: A, b: A, t: number) => a.map((v, i) => lerp(v, b[i], t)) as A;
export function mix(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const out = {} as Record<string, unknown>;
  for (const k of Object.keys(a) as (keyof Pose)[]) {
    const x = a[k];
    const y = b[k];
    out[k] = typeof x === 'number' ? lerp(x, y as number, t) : mixArr(x as number[], y as number[], t);
  }
  return out as Pose;
}

/** Walk cycle keyed to metres travelled. `floor(z)` gives ground height at a local forward offset. */
const CYCLE = 1.22;
const STANCE = 0.6;
export function walking(distance: number, amount: number, floor: (z: number) => number): Pose {
  const pose = standing();
  const phase = distance / CYCLE;
  const half = (CYCLE * STANCE) / 2;
  const foot = (offset: number, x: number): [number, number, number, number] => {
    const u = frac(phase + offset);
    let z: number, y: number, pitch: number;
    if (u < STANCE) {
      const s = u / STANCE;
      z = half - s * 2 * half;
      const off = smooth((s - 0.62) / 0.38); // heel lifts before toe-off
      pitch = off * 0.55 - smooth(1 - s / 0.16) * 0.3;
      y = off * 0.075;
    } else {
      const w = (u - STANCE) / (1 - STANCE);
      z = -half + smooth(w) * 2 * half;
      y = Math.sin(w * Math.PI) * 0.1 + (1 - w) * 0.075;
      pitch = lerp(0.55, -0.3, smooth(w));
    }
    z *= amount;
    return [x, ANKLE + y * amount + floor(z), z, pitch * amount];
  };
  pose.lf = foot(0, 0.085);
  pose.rf = foot(0.5, -0.085);
  const a = phase * Math.PI * 2;
  const swing = Math.sin(a + 0.35) * amount;
  pose.hipY = HIP - amount * (0.058 + 0.016 * Math.cos(a * 2 - 0.6)) + Math.min(0, Math.min(floor(half), floor(-half)));
  pose.hipX = Math.sin(a + 0.4) * 0.016 * amount;
  pose.hipRoll = Math.sin(a + 0.4) * 0.03 * amount;
  pose.lean = 0.02 + 0.025 * amount;
  pose.twist = swing * 0.12;
  pose.lh = [0.26, 0.835 + Math.abs(swing) * 0.05, 0.05 - swing * 0.24];
  pose.rh = [-0.26, 0.835 + Math.abs(swing) * 0.05, 0.05 + swing * 0.24];
  return pose;
}

export type Look = {
  shirt: string; trousers: string; skin: string; hair: string;
  hairStyle?: 'short' | 'bun' | 'long' | 'parted';
  glasses?: boolean; backpack?: string; longSleeves?: boolean; vest?: string; collar?: string; moustache?: boolean;
};

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const FORWARD = new THREE.Vector3(0, 0, 1);

function taper(rTop: number, rBottom: number, length: number) {
  // Rounded-end tapered limb hanging down from the origin.
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.sin(a) * rBottom), -length - Math.cos(a) * rBottom));
  }
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * rTop), Math.sin(a) * rTop));
  }
  return new THREE.LatheGeometry(pts, 14);
}
const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, roughness = 0.82) => {
  const m = new THREE.Mesh(g, mat(color, { roughness }));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

export class Figure {
  root = new THREE.Group();
  hips = new THREE.Group();
  spine = new THREE.Group();
  neck = new THREE.Group();
  backpack?: THREE.Object3D;
  private arms: { upper: THREE.Group; lower: THREE.Group; hand: THREE.Group }[] = [];
  private legs: { upper: THREE.Group; lower: THREE.Group; foot: THREE.Group }[] = [];
  handL: THREE.Group;
  handR: THREE.Group;

  constructor(look: Look) {
    const { root, hips, spine, neck } = this;
    root.add(hips);
    hips.add(spine);
    spine.position.y = 0.05;

    // Trousers seat
    const seat = add(hips, new THREE.SphereGeometry(0.155, 18, 14), look.trousers, 0, -0.035, 0);
    seat.scale.set(0.98, 0.72, 0.68);

    // Torso: one lathe, flattened front to back
    const profile = [
      [0.0001, -0.125], [0.158, -0.125], [0.166, -0.105], [0.16, 0.0], [0.158, 0.12], [0.172, 0.24],
      [0.183, 0.33], [0.176, 0.385], [0.145, 0.425], [0.09, 0.45], [0.055, 0.465], [0.0001, 0.47],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const torso = add(spine, new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(30), 26), look.shirt);
    torso.scale.set(1.08, 1, 0.68);
    if (look.vest) {
      const v = add(spine, new THREE.LatheGeometry(new THREE.SplineCurve(profile.slice(1, 10)).getPoints(24), 26, 0.32, Math.PI * 2 - 0.64), look.vest);
      v.scale.set(1.13, 1.0, 0.74);
      (v.material as THREE.Material) = mat(look.vest, { roughness: 0.85, side: THREE.DoubleSide });
    } else {
      for (let i = 0; i < 4; i++) add(spine, new THREE.SphereGeometry(0.0075, 8, 6), look.collar ?? C.chalk, 0, 0.05 + i * 0.09, 0.11 + i * 0.0045);
    }
    // Collar
    const collar = add(spine, new THREE.TorusGeometry(0.066, 0.018, 8, 20), look.collar ?? look.shirt, 0, 0.455, 0.004);
    collar.rotation.x = Math.PI / 2 - 0.18;
    collar.scale.set(1, 0.92, 1.3);

    // Head
    neck.position.set(0, 0.45, 0);
    spine.add(neck);
    add(neck, new THREE.CylinderGeometry(0.048, 0.054, 0.12, 14), look.skin, 0, 0.035, 0);
    this.buildHead(look);

    // Limbs
    const sleeve = look.longSleeves ? look.shirt : look.skin;
    for (let i = 0; i < 2; i++) {
      const upper = new THREE.Group();
      const lower = new THREE.Group();
      const hand = new THREE.Group();
      add(upper, taper(0.056, 0.039, UPPER_ARM), look.longSleeves ? look.shirt : look.skin);
      if (!look.longSleeves) add(upper, taper(0.064, 0.056, 0.13), look.shirt);
      add(lower, taper(0.04, 0.03, FOREARM), sleeve);
      if (look.longSleeves) add(lower, new THREE.CylinderGeometry(0.035, 0.036, 0.03, 14), look.collar ?? C.chalk, 0, -FOREARM - 0.004, 0);
      const palm = add(hand, new THREE.SphereGeometry(0.043, 14, 12), look.skin, 0, -0.05, 0.002);
      palm.scale.set(0.58, 1.05, 0.86);
      const fingers = add(hand, new RoundedBoxGeometry(0.036, 0.075, 0.062, 3, 0.016), look.skin, 0, -0.105, 0.004);
      fingers.rotation.x = -0.12;
      const thumb = add(hand, taper(0.0135, 0.011, 0.045), look.skin, 0, -0.035, 0.034);
      thumb.rotation.x = -0.6;
      root.add(upper, lower, hand);
      this.arms.push({ upper, lower, hand });

      const thigh = new THREE.Group();
      const shin = new THREE.Group();
      const foot = new THREE.Group();
      add(thigh, taper(0.083, 0.06, THIGH), look.trousers);
      add(shin, taper(0.061, 0.047, SHIN - 0.03), look.trousers);
      const shoe = add(foot, new RoundedBoxGeometry(0.092, 0.075, 0.235, 4, 0.034), C.ink, 0, -0.027, 0.055);
      shoe.scale.y = 0.95;
      add(foot, new RoundedBoxGeometry(0.098, 0.022, 0.245, 2, 0.01), C.chalk, 0, -0.063, 0.055);
      root.add(thigh, shin, foot);
      this.legs.push({ upper: thigh, lower: shin, foot });
    }
    this.handL = this.arms[0].hand;
    this.handR = this.arms[1].hand;

    if (look.backpack) {
      const b = new THREE.Group();
      add(b, new RoundedBoxGeometry(0.29, 0.38, 0.145, 5, 0.06), look.backpack, 0, 0.22, -0.185);
      add(b, new RoundedBoxGeometry(0.22, 0.17, 0.06, 4, 0.028), look.backpack, 0, 0.13, -0.262);
      add(b, new RoundedBoxGeometry(0.17, 0.012, 0.012, 1, 0.004), C.brass, 0, 0.205, -0.287, 0.45);
      for (const s of [1, -1]) {
        const strap = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.1, 0.37, -0.12), new THREE.Vector3(s * 0.115, 0.442, -0.03), new THREE.Vector3(s * 0.12, 0.4, 0.085),
          new THREE.Vector3(s * 0.125, 0.25, 0.122), new THREE.Vector3(s * 0.155, 0.1, 0.07), new THREE.Vector3(s * 0.13, 0.06, -0.12),
        ]);
        add(b, new THREE.TubeGeometry(strap, 24, 0.014, 8), look.backpack);
      }
      spine.add(b);
      this.backpack = b;
    }
    this.apply(standing());
  }

  private buildHead(look: Look) {
    const head = new THREE.Group();
    head.position.set(0, 0.215, 0.012);
    this.neck.add(head);
    const skull = add(head, new THREE.SphereGeometry(0.14, 26, 22), look.skin);
    skull.scale.set(0.93, 1.13, 0.98);
    const jaw = add(head, new THREE.SphereGeometry(0.098, 20, 16), look.skin, 0, -0.077, 0.024);
    jaw.scale.set(0.98, 0.82, 0.98);
    for (const s of [1, -1]) {
      const ear = add(head, new THREE.SphereGeometry(0.03, 12, 10), look.skin, s * 0.13, -0.015, -0.004);
      ear.scale.set(0.45, 1.1, 0.8);
      const eye = add(head, new THREE.SphereGeometry(0.0145, 12, 10), C.ink, s * 0.048, 0.004, 0.1265, 0.35);
      eye.scale.set(0.85, 1.25, 0.5);
      const glint = add(head, new THREE.SphereGeometry(0.004, 6, 6), C.chalk, s * 0.048 + 0.004, 0.011, 0.1335, 0.3);
      glint.castShadow = false;
      const brow = add(head, new THREE.CapsuleGeometry(0.0055, 0.034, 3, 8), look.hair, s * 0.049, 0.043, 0.125);
      brow.rotation.set(0, s * 0.3, Math.PI / 2 - s * 0.12);
      if (look.glasses) add(head, new THREE.TorusGeometry(0.031, 0.0036, 6, 22), C.ink, s * 0.047, 0.003, 0.142, 0.4);
    }
    if (look.glasses) add(head, new THREE.CapsuleGeometry(0.003, 0.03, 3, 6), C.ink, 0, 0.007, 0.146).rotation.z = Math.PI / 2;
    const nose = add(head, new THREE.SphereGeometry(0.0165, 12, 10), look.skin, 0, -0.026, 0.139);
    nose.scale.set(0.85, 1.1, 0.95);
    const smile = add(head, new THREE.TorusGeometry(0.032, 0.0042, 6, 16, Math.PI * 0.62), '#5E2F25', 0, -0.05, 0.1245);
    smile.rotation.set(0.22, 0, Math.PI + Math.PI * 0.19);
    if (look.moustache) {
      const m = add(head, new THREE.CapsuleGeometry(0.0095, 0.046, 4, 8), look.hair, 0, -0.051, 0.134);
      m.rotation.z = Math.PI / 2;
    }

    // Hair: one shell, tilted back so it clears the brow and reaches the nape, plus soft volume on top
    const shell = (r: number, theta: number, tilt: number, sx: number, sy: number, sz: number, y: number, z: number) => {
      const m = add(head, new THREE.SphereGeometry(r, 30, 20, 0, Math.PI * 2, 0, theta), look.hair, 0, y, z, 0.95);
      m.scale.set(sx, sy, sz);
      m.rotation.x = tilt;
      return m;
    };
    shell(0.148, Math.PI * 0.63, -0.78, 0.975, 1.04, 1.09, 0.006, -0.008);
    const lump = (x: number, y: number, z: number, r: number, sx = 1, sy = 1, sz = 1) =>
      add(head, new THREE.SphereGeometry(r, 18, 14), look.hair, x, y, z, 0.95).scale.set(sx, sy, sz);
    switch (look.hairStyle ?? 'short') {
      case 'short': // swept up at the front
        shell(0.148, Math.PI * 0.4, -0.12, 0.98, 1.13, 1.0, 0.018, 0.004);
        lump(0.028, 0.118, 0.082, 0.056, 1.5, 0.72, 0.85);
        lump(-0.05, 0.112, 0.074, 0.048, 1.2, 0.75, 0.9);
        break;
      case 'parted':
        shell(0.148, Math.PI * 0.38, -0.1, 0.985, 1.1, 1.0, 0.014, 0.0);
        lump(0.05, 0.102, 0.075, 0.06, 1.15, 0.72, 0.85);
        break;
      case 'bun':
        shell(0.148, Math.PI * 0.42, -0.1, 0.985, 1.09, 0.99, 0.012, 0.0);
        lump(0, 0.055, -0.178, 0.062);
        break;
      case 'long':
        shell(0.148, Math.PI * 0.42, -0.1, 0.99, 1.1, 1.0, 0.012, 0.0);
        lump(0, -0.1, -0.088, 0.11, 1.12, 1.6, 0.62);
        break;
    }
  }

  apply(p: Pose) {
    const { hips, spine, neck } = this;
    hips.position.set(p.hipX, p.hipY, p.hipZ);
    hips.rotation.set(0, 0, p.hipRoll);
    spine.rotation.set(p.lean, p.twist, p.side, 'YXZ');
    neck.rotation.set(p.headPitch - p.lean * 0.7, p.headYaw - p.twist * 0.7, p.headTilt, 'YXZ');
    hips.updateMatrix();
    spine.updateMatrix();
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      const h = i === 0 ? p.lh : p.rh;
      v1.set(s * 0.178, 0.365, 0).applyMatrix4(spine.matrix).applyMatrix4(hips.matrix);
      v2.set(h[0], h[1], h[2]);
      v3.set(s * 0.55, -0.75, -0.6);
      const arm = this.arms[i];
      this.limb(arm.upper, arm.lower, arm.hand, UPPER_ARM, FOREARM);
      arm.hand.quaternion.copy(arm.lower.quaternion);

      const f = i === 0 ? p.lf : p.rf;
      v1.set(s * 0.085, -0.02, 0).applyMatrix4(hips.matrix);
      v2.set(f[0], f[1], f[2]);
      v3.set(s * 0.1, 0.15, 1);
      const leg = this.legs[i];
      this.limb(leg.upper, leg.lower, leg.foot, THIGH, SHIN);
      leg.foot.rotation.set(f[3], s * 0.09, 0);
    }
  }

  /** Two-bone solve from v1 to v2, bending toward pole v3. */
  private limb(a: THREE.Group, b: THREE.Group, end: THREE.Group, l1: number, l2: number) {
    const dir = v2.clone().sub(v1);
    const d = Math.min(Math.max(dir.length(), Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.9985);
    dir.normalize();
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    const along = l1 * cos;
    const out = l1 * Math.sqrt(Math.max(0, 1 - cos * cos));
    const pole = v3.clone().addScaledVector(dir, -v3.dot(dir)).normalize();
    const joint = v1.clone().addScaledVector(dir, along).addScaledVector(pole, out);
    const tip = v1.clone().addScaledVector(dir, d);
    a.position.copy(v1);
    b.position.copy(joint);
    end.position.copy(tip);
    aim(a, joint.clone().sub(v1).normalize());
    aim(b, tip.clone().sub(joint).normalize());
  }

  /** World point to this figure's local space, for reaching at things. */
  toLocal(x: number, y: number, z: number): [number, number, number] {
    this.root.updateMatrixWorld();
    const v = this.root.worldToLocal(new THREE.Vector3(x, y, z));
    return [v.x, v.y, v.z];
  }

  /** Collapse a background figure to a few draw calls. The head stays free to turn. */
  freeze() {
    const at = new THREE.Group();
    at.position.copy(this.root.position);
    at.rotation.copy(this.root.rotation);
    this.root.position.set(0, 0, 0);
    this.root.rotation.set(0, 0, 0);
    this.root.updateMatrixWorld(true);
    const m = this.neck.matrixWorld.clone();
    this.spine.remove(this.neck);
    const pivot = new THREE.Group();
    m.decompose(pivot.position, pivot.quaternion, pivot.scale);
    this.neck.position.set(0, 0, 0);
    this.neck.rotation.set(0, 0, 0);
    pivot.add(compact(this.neck));
    at.add(compact(this.root), pivot);
    return { object: at, head: pivot, rest: pivot.quaternion.clone() };
  }
}

/** Point a limb's -y down `dir`, keeping its front consistently forward. */
const mtx = new THREE.Matrix4();
function aim(g: THREE.Object3D, dir: THREE.Vector3) {
  const y = dir.clone().negate();
  let z = FORWARD.clone().addScaledVector(y, -FORWARD.dot(y));
  if (z.lengthSq() < 0.02) z = new THREE.Vector3(0, 1, 0).addScaledVector(y, -y.y); // limb points straight ahead
  z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  mtx.makeBasis(x, y, z);
  g.quaternion.setFromRotationMatrix(mtx);
}
