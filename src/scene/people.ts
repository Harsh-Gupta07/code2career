import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Pose } from './figure';
import { moustache, turban } from './turban';

/**
 * Real, photo-textured people from Microsoft Rocketbox (MIT licence), converted by tools/convert-people.cjs.
 * A Person takes the same Pose as the old wooden figure: hand and ankle targets in its own space, solved with IK.
 */
export type Kit = {
  geometry: THREE.BufferGeometry;
  materials: THREE.Material[];
  bones: { name: string; at: THREE.Vector3 }[];
  marks: Record<string, THREE.Vector3>;
};

const PEOPLE = {
  student: { height: 1.75, normals: true },
  teacher: { height: 1.71, normals: true },
  panel: { height: 1.66, normals: true },
  reception: { height: 1.8, normals: true },
  m09: { height: 1.74 }, m17: { height: 1.7 }, m08: { height: 1.77 },
  f08: { height: 1.62 }, f12: { height: 1.6 }, f09: { height: 1.64 },
} as const;
export type PersonName = keyof typeof PEOPLE;
export const CLASSMATES: PersonName[] = ['m09', 'f08', 'm17', 'f12', 'm08', 'f09'];

const loader = new THREE.TextureLoader();
const tex = (url: string, color: boolean) =>
  loader.loadAsync(url).then((t) => {
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });

async function loadOne(base: string, name: PersonName): Promise<Kit> {
  const spec = PEOPLE[name] as { height: number; normals?: boolean };
  const buf = await fetch(`${base}people/${name}.bin`).then((r) => {
    if (!r.ok) throw new Error(`people/${name}.bin ${r.status}`);
    return r.arrayBuffer();
  });
  const hl = new Uint32Array(buf, 0, 1)[0];
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) as {
    verts: number; index: number; ranges: [string, number, number][]; bones: [string, number, number, number][];
    height: number; marks: Record<string, [number, number, number]>;
  };
  const n = head.verts;
  let o = 4 + hl;
  const take = <T extends ArrayBufferView>(make: (b: ArrayBuffer, at: number, len: number) => T, bytes: number, len: number) => {
    const a = make(buf, o, len);
    o += bytes + ((4 - (bytes % 4)) % 4);
    return a;
  };
  const pos = take((b, at, l) => new Int16Array(b, at, l), n * 6, n * 3);
  const nor = take((b, at, l) => new Int8Array(b, at, l), n * 4, n * 4);
  const uv = take((b, at, l) => new Int16Array(b, at, l), n * 4, n * 2);
  const si = take((b, at, l) => new Uint8Array(b, at, l), n * 4, n * 4);
  const sw = take((b, at, l) => new Uint8Array(b, at, l), n * 4, n * 4);
  const index = take((b, at, l) => new Uint16Array(b, at, l), head.index * 2, head.index);

  const s = spec.height / head.height;
  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  const U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      P[i * 3 + k] = (pos[i * 3 + k] / 1000) * s;
      N[i * 3 + k] = nor[i * 4 + k] / 127;
    }
    U[i * 2] = uv[i * 2] / 8192;
    U[i * 2 + 1] = uv[i * 2 + 1] / 8192;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(si), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(sw), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1));
  head.ranges.forEach(([, start, count], i) => g.addGroup(start, count, i));
  g.computeBoundingSphere();

  const materials = await Promise.all(
    head.ranges.map(async ([part]) => {
      const map = await tex(`${base}people/${name}-${part}.webp`, true);
      if (part === 'opacity')
        return new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
      const normalMap = spec.normals ? await tex(`${base}people/${name}-${part}-n.webp`, false) : null;
      return new THREE.MeshStandardMaterial({ map, normalMap, roughness: part === 'head' ? 0.62 : 0.82 });
    }),
  );
  const v = (a: number[]) => new THREE.Vector3(a[0] * s, a[1] * s, a[2] * s);
  return {
    geometry: g,
    materials,
    bones: head.bones.map(([name, x, y, z]) => ({ name, at: v([x, y, z]) })),
    marks: Object.fromEntries(Object.entries(head.marks).map(([k, m]) => [k, v(m)])),
  };
}

export type Cast = Record<PersonName, Kit>;
export async function loadCast(base: string): Promise<Cast> {
  const names = Object.keys(PEOPLE) as PersonName[];
  const kits = await Promise.all(names.map((n) => loadOne(base, n)));
  return Object.fromEntries(names.map((n, i) => [n, kits[i]])) as Cast;
}

const parentOf = (name: string): string | null => {
  if (name === 'Pelvis') return null;
  if (name === 'Spine') return 'Pelvis';
  if (name === 'Spine1') return 'Spine';
  if (name === 'Spine2') return 'Spine1';
  if (name === 'Neck') return 'Spine2';
  if (name === 'Head') return 'Neck';
  const m = name.match(/^([LR])_(.+)$/)!;
  const [, side, part] = m;
  const f = part.match(/^Finger(\d)(\d)?$/);
  if (f) return f[2] === undefined ? `${side}_Hand` : f[2] === '1' ? `${side}_Finger${f[1]}` : `${side}_Finger${f[1]}1`;
  const chain: Record<string, string> = {
    Thigh: 'Pelvis', Calf: 'Thigh', Foot: 'Calf', Toe0: 'Foot', Clavicle: 'Neck', UpperArm: 'Clavicle', Forearm: 'UpperArm', Hand: 'Forearm',
  };
  const p = chain[part];
  return p === 'Pelvis' || p === 'Neck' ? p : `${side}_${p}`;
};

const PUPPET_HIP = 0.9;
const PUPPET_ANKLE = 0.075;
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpC = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const eul = new THREE.Euler();

export type Extra = { backpack?: string; glasses?: boolean; turban?: string };

export class Person {
  root = new THREE.Group();
  backpack?: THREE.Object3D;
  private bones = new Map<string, THREE.Bone>();
  private rest = new Map<string, THREE.Vector3>(); // root space, rest pose
  private offset = new Map<string, THREE.Vector3>(); // from parent, rest pose
  private order: string[] = [];
  private rq = new Map<string, THREE.Quaternion>();
  private rp = new Map<string, THREE.Vector3>();
  private len: Record<string, number> = {};
  private restDir = new Map<string, THREE.Vector3>();
  private curl = new Map<string, THREE.Quaternion>();
  private pelvisY: number;
  private ankleY: number;
  mesh: THREE.SkinnedMesh;

  constructor(kit: Kit, extra: Extra = {}) {
    const rig = new THREE.Group();
    this.root.add(rig);
    for (const b of kit.bones) this.rest.set(b.name, b.at.clone());
    // Parents before children
    const names = kit.bones.map((b) => b.name);
    const depth = (n: string): number => (parentOf(n) ? 1 + depth(parentOf(n)!) : 0);
    this.order = [...names].sort((a, b) => depth(a) - depth(b));
    for (const name of this.order) {
      const bone = new THREE.Bone();
      bone.name = name;
      const parent = parentOf(name);
      const off = this.rest.get(name)!.clone().sub(parent ? this.rest.get(parent)! : new THREE.Vector3());
      this.offset.set(name, off);
      bone.position.copy(off);
      (parent ? this.bones.get(parent)! : rig).add(bone);
      this.bones.set(name, bone);
      this.rq.set(name, new THREE.Quaternion());
      this.rp.set(name, new THREE.Vector3());
    }
    this.root.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(names.map((n) => this.bones.get(n)!));
    this.mesh = new THREE.SkinnedMesh(kit.geometry, kit.materials);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
    this.mesh.bind(skeleton, new THREE.Matrix4());

    const R = (n: string) => this.rest.get(n)!;
    for (const side of ['L', 'R']) {
      const seg = (a: string, b: string) => {
        this.len[`${side}_${a}`] = R(`${side}_${b}`).distanceTo(R(`${side}_${a}`));
        this.restDir.set(`${side}_${a}`, R(`${side}_${b}`).clone().sub(R(`${side}_${a}`)).normalize());
      };
      seg('UpperArm', 'Forearm');
      seg('Forearm', 'Hand');
      seg('Thigh', 'Calf');
      seg('Calf', 'Foot');
      // Relaxed hand: fingers curl about the axis across the knuckles
      const across = R(`${side}_Finger1`).clone().sub(R(`${side}_Finger4`)).normalize();
      for (const n of names) {
        const f = n.match(new RegExp(`^${side}_Finger(\\d)(\\d)?$`));
        if (!f) continue;
        const thumb = f[1] === '0';
        const amount = thumb ? 0.12 : f[2] === undefined ? 0.28 : 0.42;
        this.curl.set(n, new THREE.Quaternion().setFromAxisAngle(across, (side === 'L' ? -1 : 1) * amount * (thumb ? 0.5 : 1)));
      }
    }
    this.pelvisY = R('Pelvis').y;
    this.ankleY = R('L_Foot').y;

    const head = this.bones.get('Head')!;
    if (extra.glasses) {
      const frame = new THREE.MeshStandardMaterial({ color: '#2A2420', roughness: 0.35, metalness: 0.4 });
      const g = new THREE.Group();
      const l = kit.marks.LEye.clone().sub(R('Head'));
      const r = kit.marks.REye.clone().sub(R('Head'));
      for (const e of [l, r]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0022, 6, 24), frame);
        rim.scale.y = 0.82;
        rim.position.set(e.x, e.y - 0.002, e.z + 0.028);
        g.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, l.x - r.x - 0.036, 6), frame);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set(0, l.y + 0.004, l.z + 0.03);
      g.add(bridge);
      for (const e of [l, r]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.1, 6), frame);
        arm.rotation.x = Math.PI / 2;
        arm.position.set(e.x + Math.sign(e.x) * 0.033, e.y + 0.002, e.z - 0.02);
        g.add(arm);
      }
      head.add(g);
    }
    if (extra.turban) {
      const { LEye, REye, MUpperLip } = kit.marks;
      const wrap = turban(extra.turban);
      wrap.position.copy(LEye).add(REye).multiplyScalar(0.5).sub(R('Head'));
      const hair = moustache('#17110E');
      hair.position.copy(MUpperLip).sub(R('Head'));
      head.add(wrap, hair);
    }
    if (extra.backpack) this.backpack = this.buildBackpack(extra.backpack);
    this.apply({
      hipY: PUPPET_HIP, hipZ: 0, hipX: 0, hipRoll: 0, lean: 0.02, twist: 0, side: 0, headYaw: 0, headPitch: 0, headTilt: 0,
      lh: [0.24, 0.84, 0.03], rh: [-0.24, 0.84, 0.03], lf: [0.095, PUPPET_ANKLE, 0, 0], rf: [-0.095, PUPPET_ANKLE, 0, 0],
    });
  }

  private buildBackpack(color: string) {
    const spine = this.bones.get('Spine2')!;
    const at = this.rest.get('Spine2')!;
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
    const trim = new THREE.MeshStandardMaterial({ color: '#1A1F2B', roughness: 0.8 });
    const b = new THREE.Group();
    const piece = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      b.add(mesh);
      return mesh;
    };
    piece(new RoundedBoxGeometry(0.3, 0.42, 0.15, 5, 0.06), m, 0, -0.08, -0.235);
    piece(new RoundedBoxGeometry(0.23, 0.17, 0.06, 4, 0.026), m, 0, -0.18, -0.318);
    piece(new RoundedBoxGeometry(0.2, 0.014, 0.014, 1, 0.005), trim, 0, -0.095, -0.345);
    for (const s of [1, -1]) {
      const strap = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.085, 0.1, -0.17), new THREE.Vector3(s * 0.09, 0.17, -0.07), new THREE.Vector3(s * 0.1, 0.14, 0.06),
        new THREE.Vector3(s * 0.11, 0.02, 0.115), new THREE.Vector3(s * 0.13, -0.16, 0.09), new THREE.Vector3(s * 0.12, -0.26, -0.15),
      ]);
      piece(new THREE.TubeGeometry(strap, 28, 0.013, 8), m, 0, 0, 0);
    }
    b.position.set(-at.x, 0, 0);
    spine.add(b);
    return b;
  }

  /** Solve the whole body for a pose given in the person's own space. */
  apply(p: Pose) {
    const { rq, rp } = this;
    const sit = Math.min(1, Math.max(0, (p.hipY - 0.6) / 0.3));
    const set = (name: string, q: THREE.Quaternion) => {
      rq.get(name)!.copy(q);
      const parent = parentOf(name);
      if (parent) rp.get(name)!.copy(this.offset.get(name)!).applyQuaternion(rq.get(parent)!).add(rp.get(parent)!);
    };
    rp.get('Pelvis')!.set(p.hipX, p.hipY + (this.pelvisY - PUPPET_HIP) * sit, p.hipZ);
    set('Pelvis', tmpQ.setFromEuler(eul.set(0, 0, p.hipRoll)));
    const third = tmpQ.clone().setFromEuler(eul.set(p.lean / 3, p.twist / 3, p.side / 3, 'YXZ'));
    set('Spine', rq.get('Pelvis')!.clone().multiply(third));
    set('Spine1', rq.get('Spine')!.clone().multiply(third));
    set('Spine2', rq.get('Spine1')!.clone().multiply(third));
    const nod = (k: number) =>
      new THREE.Quaternion().setFromEuler(eul.set((p.headPitch - p.lean * 0.7) * k, (p.headYaw - p.twist * 0.7) * k, p.headTilt * k, 'YXZ'));
    set('Neck', rq.get('Spine2')!.clone().multiply(nod(0.4)));
    set('Head', rq.get('Neck')!.clone().multiply(nod(0.6)));

    for (const side of ['L', 'R'] as const) {
      const s = side === 'L' ? 1 : -1;
      set(`${side}_Clavicle`, rq.get('Neck')!);
      set(`${side}_UpperArm`, rq.get(`${side}_Clavicle`)!);
      const hand = side === 'L' ? p.lh : p.rh;
      this.limb(`${side}_UpperArm`, `${side}_Forearm`, `${side}_Hand`, tmpC.set(hand[0], hand[1], hand[2]), new THREE.Vector3(s * 0.55, -0.75, -0.6), set);
      set(`${side}_Hand`, rq.get(`${side}_Forearm`)!);
      for (const name of this.order) {
        const c = this.curl.get(name);
        if (c && name.startsWith(side)) set(name, rq.get(parentOf(name)!)!.clone().multiply(c));
      }
      set(`${side}_Thigh`, rq.get('Pelvis')!);
      const f = side === 'L' ? p.lf : p.rf;
      this.limb(`${side}_Thigh`, `${side}_Calf`, `${side}_Foot`, tmpC.set(f[0], f[1] - PUPPET_ANKLE + this.ankleY, f[2]), new THREE.Vector3(s * 0.1, 0.15, 1), set);
      set(`${side}_Foot`, tmpQ.setFromEuler(eul.set(f[3], s * 0.09, 0)));
      if (this.bones.has(`${side}_Toe0`)) set(`${side}_Toe0`, rq.get(`${side}_Foot`)!);
    }
    for (const name of this.order) {
      const bone = this.bones.get(name)!;
      const parent = parentOf(name);
      if (parent) bone.quaternion.copy(rq.get(parent)!).invert().multiply(rq.get(name)!);
      else {
        bone.quaternion.copy(rq.get(name)!);
        bone.position.copy(rp.get(name)!);
      }
    }
  }

  /** Two-bone solve from the joint `a` (already placed) toward `target`, bending toward `pole`. */
  private limb(a: string, b: string, end: string, target: THREE.Vector3, pole: THREE.Vector3, set: (n: string, q: THREE.Quaternion) => void) {
    const l1 = this.len[a];
    const l2 = this.len[b];
    const start = this.rp.get(a)!;
    const dir = tmpA.copy(target).sub(start);
    const d = Math.min(Math.max(dir.length(), Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.999);
    dir.normalize();
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    const bend = pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const joint = tmpB.copy(start).addScaledVector(dir, l1 * cos).addScaledVector(bend, l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));
    const tip = start.clone().addScaledVector(dir, d);
    set(a, new THREE.Quaternion().setFromUnitVectors(this.restDir.get(a)!, joint.clone().sub(start).normalize()));
    set(b, new THREE.Quaternion().setFromUnitVectors(this.restDir.get(b)!, tip.sub(joint).normalize()));
    void end;
  }

  /** Middle of the palm, in world space. */
  palm(side: 'L' | 'R', out = new THREE.Vector3()) {
    const h = this.rp.get(`${side}_Hand`)!;
    const off = this.offset.get(`${side}_Finger2`) ?? new THREE.Vector3();
    out.copy(off).multiplyScalar(0.55).applyQuaternion(this.rq.get(`${side}_Hand`)!).add(h);
    this.root.updateMatrixWorld();
    return this.root.localToWorld(out);
  }

  /** World direction the forearm points. */
  forearm(side: 'L' | 'R', out = new THREE.Vector3()) {
    out.copy(this.restDir.get(`${side}_Forearm`)!).applyQuaternion(this.rq.get(`${side}_Forearm`)!);
    return out.applyQuaternion(this.root.quaternion);
  }

  toLocal(x: number, y: number, z: number): [number, number, number] {
    this.root.updateMatrixWorld();
    const v = this.root.worldToLocal(new THREE.Vector3(x, y, z));
    return [v.x, v.y, v.z];
  }

  /** The head bone, for classmates who only turn their heads after being posed once. */
  head() {
    return this.bones.get('Head')!;
  }
}
