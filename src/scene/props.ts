/**
 * Props for the architectural miniature: furniture and objects built from rounded
 * primitives and lathes, matte paint, a little brass.
 *
 * Conventions: metres, y up, origin on the floor at the object's centre, front faces +z.
 * Exceptions are documented per builder (wall pieces, fan, pendant).
 * Every builder returns compact(group): one mesh per material, plus any `userData.keep` children.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { C } from '../palette';

type V3 = readonly [number, number, number];
type Pt = readonly [number, number];
type Rng = () => number;

const O: V3 = [0, 0, 0];
const UP = new THREE.Vector3(0, 1, 0);
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ colour */

const _a = new THREE.Color();
const _b = new THREE.Color();

/** Blend two palette colours. */
export function mix(a: string, b: string, t: number): string {
  return '#' + _a.set(a).lerp(_b.set(b), t).getHexString();
}

/** Small tint of a palette colour: positive towards chalk, negative towards ink. */
export function tint(c: string, amt: number): string {
  return amt >= 0 ? mix(c, C.chalk, amt) : mix(c, C.ink, -amt);
}

/* ---------------------------------------------------------------- materials */

export interface MatOpts {
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  depthWrite?: boolean;
  side?: THREE.Side;
  emissive?: string;
  emissiveIntensity?: number;
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();

/** Shared, cached MeshStandardMaterial. Do not mutate the result; make your own material if you need to animate it. */
export function mat(color: string, opts: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = color.toLowerCase() + JSON.stringify(opts, Object.keys(opts).sort());
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.82,
      metalness: opts.metalness ?? 0,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1,
      depthWrite: opts.depthWrite ?? true,
      side: opts.side ?? THREE.FrontSide,
    });
    if (opts.emissive) {
      m.emissive.set(opts.emissive);
      m.emissiveIntensity = opts.emissiveIntensity ?? 1;
    }
    m.name = key;
    matCache.set(key, m);
  }
  return m;
}

export function brass(): THREE.MeshStandardMaterial {
  return mat(C.brass, { roughness: 0.38, metalness: 0.75 });
}

/* ------------------------------------------------------------------- random */

function rngFrom(seed: number): Rng {
  let s = (Math.floor(seed * 9973) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length) % arr.length] as T;
}

function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

function lerp3(a: V3, b: V3, t: number): V3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/* --------------------------------------------------------------- primitives */

function applyShadow(o: THREE.Object3D): void {
  if (o instanceof THREE.Mesh) {
    const ms: THREE.Material[] = Array.isArray(o.material) ? o.material : [o.material];
    // Transparent glass would block the sun completely in three.js shadows, so it only receives.
    o.castShadow = !ms.some((x) => x.transparent);
    o.receiveShadow = true;
  }
}

function mesh(geo: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh {
  const me = new THREE.Mesh(geo, m);
  applyShadow(me);
  return me;
}

function put<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, pos: V3 = O, rot: V3 = O): T {
  o.position.set(pos[0], pos[1], pos[2]);
  o.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(o);
  return o;
}

/** Rounded box centred on pos. */
function rbox(p: THREE.Object3D, s: V3, pos: V3, m: THREE.Material, r = 0.006, rot: V3 = O): THREE.Mesh {
  const rr = Math.min(r, Math.min(s[0], s[1], s[2]) * 0.45);
  const geo = rr < 0.0008 ? new THREE.BoxGeometry(s[0], s[1], s[2]) : new RoundedBoxGeometry(s[0], s[1], s[2], 1, rr);
  return put(p, mesh(geo, m), pos, rot);
}

/** Plain box (for tiny or numerous parts). */
function box(p: THREE.Object3D, s: V3, pos: V3, m: THREE.Material, rot: V3 = O): THREE.Mesh {
  return put(p, mesh(new THREE.BoxGeometry(s[0], s[1], s[2]), m), pos, rot);
}

function cyl(p: THREE.Object3D, rt: number, rb: number, h: number, pos: V3, m: THREE.Material, seg = 14, rot: V3 = O): THREE.Mesh {
  return put(p, mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1), m), pos, rot);
}

/** Cylinder whose axis is z (faces +z). */
function disc(p: THREE.Object3D, r: number, h: number, pos: V3, m: THREE.Material, seg = 24): THREE.Mesh {
  return cyl(p, r, r, h, pos, m, seg, [Math.PI / 2, 0, 0]);
}

function sph(p: THREE.Object3D, r: number, pos: V3, m: THREE.Material, scale: V3 = [1, 1, 1], ws = 12, hs = 8): THREE.Mesh {
  const me = put(p, mesh(new THREE.SphereGeometry(r, ws, hs), m), pos);
  me.scale.set(scale[0], scale[1], scale[2]);
  return me;
}

/** Tube from a to b, radius ra at a and rb at b. */
function rod(p: THREE.Object3D, a: V3, b: V3, ra: number, m: THREE.Material, seg = 8, rb = ra): THREE.Mesh {
  const A = new THREE.Vector3(a[0], a[1], a[2]);
  const B = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = B.clone().sub(A);
  const len = dir.length();
  const me = mesh(new THREE.CylinderGeometry(rb, ra, len, seg, 1), m);
  me.position.copy(A).add(B).multiplyScalar(0.5);
  me.quaternion.setFromUnitVectors(UP, dir.divideScalar(len || 1));
  p.add(me);
  return me;
}

/** Lathe from (radius, y) points ordered so the visible side is on the right of travel (bottom to top = outside). */
function lathe(p: THREE.Object3D, pts: readonly Pt[], pos: V3, m: THREE.Material, seg = 18): THREE.Mesh {
  const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  return put(p, mesh(geo, m), pos);
}

/** Torus in the XY plane unless rotated. */
function torus(
  p: THREE.Object3D, R: number, tube: number, pos: V3, m: THREE.Material,
  radial = 6, tubular = 32, arc = TAU, rot: V3 = O, scale: V3 = [1, 1, 1],
): THREE.Mesh {
  const me = put(p, mesh(new THREE.TorusGeometry(R, tube, radial, tubular, arc), m), pos, rot);
  me.scale.set(scale[0], scale[1], scale[2]);
  return me;
}

function flatGeo(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  return g;
}

/** Faceted foam clump, like model-maker's foliage. Deterministic per rng. */
function blobGeo(r: number, rng: Rng): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(r, 1);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const ox = rng() * 100;
  const oy = rng() * 100;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = hash3(Math.round((v.x / r) * 1000) + ox, Math.round((v.y / r) * 1000) + oy, Math.round((v.z / r) * 1000));
    v.multiplyScalar(0.86 + n * 0.28);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ compact */

const KEEP_ATTRS = new Set(['position', 'normal', 'uv']);

function flipWinding(g: THREE.BufferGeometry): void {
  for (const name of Object.keys(g.attributes)) {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    const n = a.itemSize;
    const arr = a.array;
    for (let v = 0; v + 2 < a.count; v += 3) {
      for (let k = 0; k < n; k++) {
        const i1 = (v + 1) * n + k;
        const i2 = (v + 2) * n + k;
        const t = arr[i1] as number;
        arr[i1] = arr[i2] as number;
        arr[i2] = t;
      }
    }
    a.needsUpdate = true;
  }
}

function prepGeometry(src: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src.clone();
  for (const name of Object.keys(g.attributes)) if (!KEEP_ATTRS.has(name)) g.deleteAttribute(name);
  g.morphAttributes = {};
  g.clearGroups();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
  }
  g.applyMatrix4(m);
  if (m.determinant() < 0) flipWinding(g);
  return g;
}

/**
 * Bake every descendant mesh into one mesh per material. Children (at any depth) with
 * `userData.keep = true` are moved across untouched, keeping name and local transform.
 * The input group's own transform is dropped; returns a new group with its name and userData.
 */
export function compact(group: THREE.Group): THREE.Group {
  group.updateMatrixWorld(true);
  const toLocal = group.matrixWorld.clone().invert();
  const rel = (o: THREE.Object3D) => new THREE.Matrix4().multiplyMatrices(toLocal, o.matrixWorld);
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const kept: Array<{ obj: THREE.Object3D; m: THREE.Matrix4 }> = [];

  const walk = (o: THREE.Object3D): void => {
    for (const child of o.children) {
      if (child.userData.keep === true || (child instanceof THREE.Mesh && Array.isArray(child.material))) {
        kept.push({ obj: child, m: rel(child) });
        continue;
      }
      if (child instanceof THREE.Mesh) {
        const material = child.material as THREE.Material;
        const list = buckets.get(material) ?? [];
        list.push(prepGeometry(child.geometry, rel(child)));
        buckets.set(material, list);
      }
      walk(child);
    }
  };
  walk(group);

  const out = new THREE.Group();
  out.name = group.name;
  out.userData = { ...group.userData };
  let i = 0;
  for (const [material, list] of buckets) {
    const merged = mergeGeometries(list, false);
    for (const geo of list) geo.dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();
    const me = new THREE.Mesh(merged, material);
    me.name = `${group.name || 'prop'}:${i++}`;
    applyShadow(me);
    me.matrixAutoUpdate = false;
    me.updateMatrix();
    out.add(me);
  }
  for (const { obj, m } of kept) {
    obj.removeFromParent();
    m.decompose(obj.position, obj.quaternion, obj.scale);
    obj.traverse(applyShadow);
    out.add(obj);
  }
  return out;
}

/* -------------------------------------------------------------------- books */

const BOOK_COLOURS: string[] = [
  C.board,
  tint(C.board, 0.22),
  C.woodDark,
  C.wood,
  mix(C.brass, C.wood, 0.4),
  tint(C.steel, -0.18),
  tint(C.leaf, 0.06),
  tint(C.ink, 0.2),
  C.stone,
  mix(C.chalk, C.brass, 0.28),
  mix(C.board, C.steel, 0.5),
];

function bookMat(rng: Rng): THREE.MeshStandardMaterial {
  return mat(pick(rng, BOOK_COLOURS), { roughness: 0.86 });
}

function pageMat(): THREE.MeshStandardMaterial {
  return mat(mix(C.chalk, C.woodLight, 0.14), { roughness: 0.92 });
}

/** A closed book lying flat; pos is the centre of its underside, spine towards local -x. */
function lyingBook(p: THREE.Object3D, w: number, t: number, d: number, pos: V3, yaw: number, cover: THREE.Material): void {
  const b = put(p, new THREE.Group(), pos, [0, yaw, 0]);
  const c = 0.0035;
  box(b, [w, c, d], [0, c / 2, 0], cover);
  box(b, [w, c, d], [0, t - c / 2, 0], cover);
  box(b, [c, t, d], [-w / 2 + c / 2, t / 2, 0], cover);
  const pw = w - c - 0.005;
  box(b, [pw, t - 2 * c, d - 0.009], [-w / 2 + c + pw / 2, t / 2, 0], pageMat());
}

function stackInto(p: THREE.Object3D, rng: Rng, n: number, pos: V3, maxW = 0.24, spread = 0.3): void {
  const sizes = Array.from({ length: n }, () => ({
    w: 0.15 + rng() * (maxW - 0.15),
    d: 0.2 + rng() * 0.07,
    t: 0.018 + rng() * 0.03,
  }));
  sizes.sort((a, b) => b.w * b.d - a.w * a.d);
  let y = pos[1];
  for (const s of sizes) {
    lyingBook(p, s.w, s.t, s.d, [pos[0] + (rng() - 0.5) * 0.02, y, pos[2] + (rng() - 0.5) * 0.02], (rng() - 0.5) * spread, bookMat(rng));
    y += s.t;
  }
}

export function stackOfBooks(seed = 1): THREE.Group {
  const g = new THREE.Group();
  g.name = 'stackOfBooks';
  const rng = rngFrom(seed);
  stackInto(g, rng, 4 + Math.floor(rng() * 3), O);
  return compact(g);
}

/* ---------------------------------------------------------------- classroom */

/** Two-seat Indian desk-bench. Sitters face +z; desk top y 0.76 over z 0.30..0.72, seat y 0.45 over z -0.28..0.12. */
export function classBench(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'classBench';
  const topM = mat(C.wood, { roughness: 0.7 });
  const plankM = mat(tint(C.wood, 0.07), { roughness: 0.78 });
  const shelfM = mat(C.woodDark, { roughness: 0.85 });
  const frameM = mat(tint(C.board, 0.14), { roughness: 0.62 });
  const footM = mat(C.ink, { roughness: 0.9 });
  const inlayM = mat(tint(C.woodDark, -0.25), { roughness: 0.9 });
  const W = 1.5;

  rbox(g, [W, 0.035, 0.42], [0, 0.7425, 0.51], topM, 0.008);
  box(g, [W * 0.68, 0.003, 0.014], [0, 0.7605, 0.675], inlayM); // pen groove
  for (const x of [-0.6, 0.6]) cyl(g, 0.017, 0.017, 0.003, [x, 0.7605, 0.675], inlayM, 16); // inkwell recesses

  rbox(g, [W, 0.04, 0.4], [0, 0.43, -0.08], plankM, 0.01);
  rbox(g, [W, 0.11, 0.022], [0, 0.77, -0.262], plankM, 0.006, [-0.06, 0, 0]);
  rbox(g, [1.38, 0.016, 0.34], [0, 0.59, 0.52], shelfM, 0.004);
  rbox(g, [1.38, 0.15, 0.016], [0, 0.65, 0.7], shelfM, 0.004);

  const sq = 0.03;
  const post = (x: number, z: number, y0: number, y1: number) =>
    rbox(g, [sq, y1 - y0, sq], [x, (y0 + y1) / 2, z], frameM, 0.006);
  const rail = (x: number, y: number, z0: number, z1: number) =>
    rbox(g, [sq, sq, z1 - z0], [x, y, (z0 + z1) / 2], frameM, 0.006);
  for (const s of [-1, 1]) {
    const x = s * 0.705;
    rail(x, 0.03, -0.29, 0.7);
    post(x, 0.62, 0.045, 0.725);
    post(x, -0.24, 0.045, 0.83);
    post(x, 0.08, 0.045, 0.41);
    rail(x, 0.395, -0.26, 0.1);
    rail(x, 0.71, 0.32, 0.7);
    rail(x, 0.567, 0.36, 0.7);
    rail(x, 0.22, 0.08, 0.62);
    for (const z of [-0.27, 0.68]) rbox(g, [0.04, 0.016, 0.05], [x, 0.008, z], footM, 0.004);
  }
  rbox(g, [1.41, sq, sq], [0, 0.22, 0.62], frameM, 0.006);
  rbox(g, [1.41, sq, sq], [0, 0.22, -0.24], frameM, 0.006);
  return compact(g);
}

/** 1.5 m teacher's table. Teacher stands on the -z side (drawer); the modesty panel is the +z front. */
export function teacherTable(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'teacherTable';
  const rng = rngFrom(21);
  const woodM = mat(C.wood, { roughness: 0.68 });
  const darkM = mat(C.woodDark, { roughness: 0.8 });
  const T = 0.76;

  rbox(g, [1.5, 0.04, 0.75], [0, 0.74, 0], woodM, 0.01);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(g, [0.055, 0.72, 0.055], [sx * 0.69, 0.36, sz * 0.32], darkM, 0.006);
  for (const sz of [-1, 1]) rbox(g, [1.33, 0.09, 0.022], [0, 0.675, sz * 0.33], darkM, 0.004);
  for (const sx of [-1, 1]) rbox(g, [0.022, 0.09, 0.59], [sx * 0.69, 0.675, 0], darkM, 0.004);
  rbox(g, [1.33, 0.36, 0.018], [0, 0.45, 0.33], darkM, 0.004);
  rbox(g, [0.46, 0.07, 0.014], [0.32, 0.675, -0.346], woodM, 0.004);
  sph(g, 0.011, [0.32, 0.675, -0.358], brass());

  stackInto(g, rng, 3, [-0.46, T, 0.05]);

  // attendance register with a pen on it
  lyingBook(g, 0.34, 0.03, 0.24, [0.02, T, -0.1], 0.12, mat(tint(C.board, -0.12), { roughness: 0.9 }));
  rod(g, [-0.07, T + 0.0345, -0.15], [0.07, T + 0.0345, -0.11], 0.0045, mat(C.ink, { roughness: 0.6 }), 6);

  // open chalk box
  const card = mat(mix(C.chalk, C.stone, 0.45), { roughness: 0.92 });
  const chalkM = mat(C.chalk, { roughness: 0.95 });
  const cb = put(g, new THREE.Group(), [0.46, T, 0.12], [0, -0.2, 0]);
  const bw = 0.13;
  const bh = 0.065;
  const bd = 0.09;
  const wt = 0.004;
  box(cb, [bw, wt, bd], [0, wt / 2, 0], card);
  for (const s of [-1, 1]) {
    box(cb, [bw, bh, wt], [0, bh / 2, s * (bd / 2 - wt / 2)], card);
    box(cb, [wt, bh, bd], [s * (bw / 2 - wt / 2), bh / 2, 0], card);
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 5; j++) {
      if (rng() < 0.22) continue;
      cyl(cb, 0.0055, 0.0055, 0.06, [-bw / 2 + 0.0135 + i * 0.0147, wt + 0.03 + rng() * 0.004, -bd / 2 + 0.0125 + j * 0.0162], chalkM, 6);
    }
  }
  cyl(g, 0.0055, 0.0055, 0.07, [0.33, T + 0.0055, 0.25], chalkM, 6, [0, 0.5, Math.PI / 2]);
  cyl(g, 0.0055, 0.0055, 0.028, [0.27, T + 0.0055, 0.21], chalkM, 6, [0, -0.9, Math.PI / 2]);

  // duster
  const felt = mat(tint(C.stone, -0.12), { roughness: 0.95 });
  rbox(g, [0.13, 0.012, 0.055], [0.22, T + 0.006, -0.24], felt, 0.003, [0, 0.3, 0]);
  rbox(g, [0.13, 0.035, 0.055], [0.22, T + 0.0295, -0.24], woodM, 0.008, [0, 0.3, 0]);
  return compact(g);
}

/* ---------------------------------------------------------------------- lab */

/**
 * Computer desk for a sitter at the origin facing +z. Top y 0.74 over z 0.32..0.98.
 * Child 'screen' (keep): PlaneGeometry 0.56 x 0.34 facing -z, centre (0, 1.14, 0.80), own MeshBasicMaterial.
 */
export function labDesk(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'labDesk';
  const topM = mat(C.woodLight, { roughness: 0.7 });
  const edgeM = mat(C.woodDark, { roughness: 0.75 });
  const carcassM = mat(tint(C.stone, -0.06), { roughness: 0.85 });
  const caseM = mat(tint(C.ink, 0.1), { roughness: 0.62 });
  const standM = mat(tint(C.steel, -0.25), { roughness: 0.6 });
  const keyM = mat(tint(C.stone, 0.14), { roughness: 0.75 });
  const cableM = mat(C.ink, { roughness: 0.8 });

  rbox(g, [1.35, 0.03, 0.66], [0, 0.725, 0.65], topM, 0.006);
  rbox(g, [1.352, 0.032, 0.008], [0, 0.725, 0.322], edgeM, 0.003);
  for (const s of [-1, 1]) rbox(g, [0.025, 0.71, 0.62], [s * 0.655, 0.355, 0.65], carcassM, 0.005);
  rbox(g, [1.285, 0.42, 0.018], [0, 0.5, 0.95], carcassM, 0.004);

  // keyboard, centre (0, 0.76, 0.46)
  rbox(g, [0.44, 0.022, 0.145], [0, 0.751, 0.46], caseM, 0.006);
  for (const z of [0.506, 0.479, 0.452]) {
    for (let i = 0; i < 15; i++) box(g, [0.022, 0.008, 0.022], [-0.182 + i * 0.026, 0.765, z], keyM);
  }
  box(g, [0.16, 0.008, 0.022], [0, 0.765, 0.425], keyM);
  for (const x of [-0.182, -0.156, -0.13, 0.13, 0.156, 0.182]) box(g, [0.022, 0.008, 0.022], [x, 0.765, 0.425], keyM);

  // mouse on its pad, cables to the back
  box(g, [0.22, 0.003, 0.19], [0.34, 0.7415, 0.47], mat(tint(C.board, -0.12), { roughness: 0.95 }));
  const mouse = put(g, mesh(new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI / 2), caseM), [0.34, 0.743, 0.46]);
  mouse.scale.set(0.031, 0.02, 0.052);
  rod(g, [0.34, 0.745, 0.51], [0.31, 0.7445, 0.6], 0.0025, cableM, 5);
  rod(g, [0.31, 0.7445, 0.6], [0.14, 0.7445, 0.9], 0.0025, cableM, 5);
  rod(g, [0, 0.745, 0.532], [0.05, 0.7445, 0.9], 0.0025, cableM, 5);

  // monitor
  rbox(g, [0.24, 0.014, 0.17], [0, 0.747, 0.86], standM, 0.006);
  rbox(g, [0.055, 0.33, 0.026], [0, 0.92, 0.875], standM, 0.006);
  rbox(g, [0.4, 0.24, 0.04], [0, 1.13, 0.845], caseM, 0.015);
  rbox(g, [0.6, 0.38, 0.026], [0, 1.14, 0.814], caseM, 0.008);

  const screenMat = new THREE.MeshBasicMaterial({ color: C.screen, toneMapped: false });
  const screen = put(g, mesh(new THREE.PlaneGeometry(0.56, 0.34), screenMat), [0, 1.14, 0.8], [0, Math.PI, 0]);
  screen.name = 'screen';
  screen.userData.keep = true;

  // CPU tower under the desk, front panel towards the sitter
  const tx = 0.42;
  rbox(g, [0.19, 0.42, 0.42], [tx, 0.225, 0.6], caseM, 0.008);
  rbox(g, [0.192, 0.42, 0.012], [tx, 0.225, 0.388], mat(tint(C.ink, 0.2), { roughness: 0.7 }), 0.004);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(g, 0.012, 0.012, 0.015, [tx + sx * 0.07, 0.0075, 0.6 + sz * 0.17], cableM, 8);
  box(g, [0.13, 0.03, 0.004], [tx, 0.37, 0.381], cableM);
  disc(g, 0.012, 0.004, [tx, 0.3, 0.381], keyM, 14);
  for (let i = 0; i < 5; i++) box(g, [0.12, 0.005, 0.003], [tx, 0.08 + i * 0.022, 0.3815], cableM);
  return compact(g);
}

/** Armless task chair, seat top y 0.45, sitter faces +z. */
export function officeChair(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'officeChair';
  const fabric = mat(tint(C.ink, 0.16), { roughness: 0.95 });
  const plastic = mat(tint(C.ink, 0.06), { roughness: 0.7 });
  const metal = mat(C.steel, { roughness: 0.6 });

  cyl(g, 0.04, 0.045, 0.06, [0, 0.09, 0], plastic, 14);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 5;
    const tx = Math.cos(a) * 0.29;
    const tz = Math.sin(a) * 0.29;
    rod(g, [0, 0.09, 0], [tx, 0.065, tz], 0.017, plastic, 6);
    rbox(g, [0.034, 0.03, 0.034], [tx, 0.055, tz], plastic, 0.008);
    cyl(g, 0.025, 0.025, 0.024, [tx, 0.025, tz], plastic, 12, [0, Math.PI / 2 - a, Math.PI / 2]);
  }
  cyl(g, 0.03, 0.03, 0.15, [0, 0.19, 0], plastic, 14);
  cyl(g, 0.02, 0.02, 0.12, [0, 0.31, 0], metal, 12);
  rbox(g, [0.22, 0.04, 0.22], [0, 0.36, 0], plastic, 0.008);
  rbox(g, [0.46, 0.015, 0.44], [0, 0.375, 0.01], plastic, 0.006);
  rbox(g, [0.48, 0.07, 0.46], [0, 0.415, 0.01], fabric, 0.03);
  rbox(g, [0.06, 0.02, 0.14], [0, 0.365, -0.19], plastic, 0.006);
  rbox(g, [0.06, 0.32, 0.02], [0, 0.52, -0.265], plastic, 0.006, [-0.08, 0, 0]);
  rbox(g, [0.44, 0.46, 0.06], [0, 0.83, -0.28], fabric, 0.03, [-0.1, 0, 0]);
  rod(g, [0.08, 0.35, 0.05], [0.2, 0.34, 0.12], 0.006, plastic, 6);
  return compact(g);
}

/* ---------------------------------------------------------------- placement */

/**
 * Framed baize board. Origin at the board's centre in x/y, back face on z = 0 (wall-mounted), front +z.
 * Papers sit in the outer ring; the central 60% is empty. userData.listArea = { width, height, z } for the list.
 */
export function noticeBoard(w = 1.4, h = 1): THREE.Group {
  const g = new THREE.Group();
  g.name = 'noticeBoard';
  const rng = rngFrom(Math.round(w * 100 + h * 7));
  const frameM = mat('#B9C0C9', { roughness: 0.4, metalness: 0.5 });
  const baizeM = mat(C.board, { roughness: 0.95 });
  const pinM = mat(mix(C.steel, C.ink, 0.35), { roughness: 0.6 });
  const papers = [
    mat(C.chalk, { roughness: 0.92 }),
    mat(mix(C.chalk, C.brass, 0.12), { roughness: 0.92 }),
    mat(mix(C.chalk, C.stone, 0.45), { roughness: 0.92 }),
  ];
  const b = 0.045;
  const d = 0.035;
  rbox(g, [w, b, d], [0, h / 2 - b / 2, d / 2], frameM, 0.006);
  rbox(g, [w, b, d], [0, -h / 2 + b / 2, d / 2], frameM, 0.006);
  for (const s of [-1, 1]) rbox(g, [b, h - 2 * b, d], [s * (w / 2 - b / 2), 0, d / 2], frameM, 0.006);
  box(g, [w - 2 * b + 0.01, h - 2 * b + 0.01, 0.014], [0, 0, 0.011], baizeM);

  const ix = 0.3 * w;
  const iy = 0.3 * h;
  const ox = w / 2 - b - 0.015;
  const oy = h / 2 - b - 0.015;
  const zP = 0.0195;
  const tile = (x0: number, x1: number, y0: number, y1: number, horizontal: boolean): void => {
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw < 0.05 || bh < 0.05) return;
    const pw = horizontal ? Math.min(0.2, bh * 0.9) * 0.74 : Math.min(0.17, bw * 0.88);
    const ph = horizontal ? Math.min(0.2, bh * 0.9) : Math.min(pw * 1.35, 0.24, bh);
    const along = horizontal ? bw : bh;
    const size = horizontal ? pw : ph;
    const gap = 0.03;
    const n = Math.max(1, Math.floor((along + gap) / (size + gap)));
    const start = (horizontal ? x0 : y0) + (along - (n * (size + gap) - gap)) / 2 + size / 2;
    for (let i = 0; i < n; i++) {
      if (rng() < 0.2) continue;
      const a = start + i * (size + gap);
      const sx = pw * (0.88 + rng() * 0.12);
      const sy = ph * (0.88 + rng() * 0.12);
      const cx = horizontal ? a : (x0 + x1) / 2 + (rng() - 0.5) * (bw - sx) * 0.5;
      const cy = horizontal ? (y0 + y1) / 2 + (rng() - 0.5) * (bh - sy) * 0.5 : a;
      box(g, [sx, sy, 0.002], [cx, cy, zP], pick(rng, papers), [0, 0, (rng() - 0.5) * 0.08]);
      sph(g, 0.007, [cx, cy + sy / 2 - 0.016, zP + 0.004], pinM, [1, 1, 0.7], 8, 6);
    }
  };
  tile(-ox, ox, iy + 0.01, oy, true);
  tile(-ox, ox, -oy, -iy - 0.01, true);
  tile(-ox, -ix - 0.01, -iy, iy, false);
  tile(ix + 0.01, ox, -iy, iy, false);

  g.userData.listArea = { width: 0.6 * w, height: 0.6 * h, z: 0.021 };
  return compact(g);
}

/** 1.7 m interview table with manila folder, pen stand and a glass of water. No modesty panel: knees fit both sides. */
export function interviewTable(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'interviewTable';
  const woodM = mat(C.woodDark, { roughness: 0.66 });
  const legM = mat(tint(C.woodDark, -0.1), { roughness: 0.75 });
  const T = 0.76;

  rbox(g, [1.7, 0.045, 0.85], [0, 0.7375, 0], woodM, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(g, [0.06, 0.715, 0.06], [sx * 0.79, 0.3575, sz * 0.36], legM, 0.008);
  for (const sz of [-1, 1]) rbox(g, [1.52, 0.09, 0.022], [0, 0.67, sz * 0.36], legM, 0.004);
  for (const sx of [-1, 1]) rbox(g, [0.022, 0.09, 0.66], [sx * 0.79, 0.67, 0], legM, 0.004);
  rbox(g, [0.62, 0.004, 0.4], [0.05, 0.762, -0.17], mat(tint(C.board, -0.08), { roughness: 0.9 }), 0.002);

  // folder with papers
  const manila = mat(mix(C.stone, C.brass, 0.32), { roughness: 0.9 });
  const paperM = mat(C.chalk, { roughness: 0.92 });
  const f = put(g, new THREE.Group(), [-0.12, T, 0.14], [0, 0.07, 0]);
  box(f, [0.32, 0.003, 0.24], [0, 0.0015, 0], manila);
  box(f, [0.3, 0.008, 0.225], [0.006, 0.007, 0.004], paperM);
  box(f, [0.32, 0.003, 0.24], [-0.004, 0.0125, -0.003], manila, [0, -0.015, 0]);

  // pen stand
  const px = 0.58;
  const pz = -0.2;
  lathe(g, [[0, 0], [0.036, 0], [0.036, 0.1], [0.031, 0.1], [0.031, 0.012], [0, 0.012]], [px, T, pz], legM, 18);
  [C.ink, C.board, C.steel].forEach((c, i) => {
    const a = i * 2.1 + 0.4;
    rod(g, [px + Math.cos(a) * 0.008, T + 0.015, pz + Math.sin(a) * 0.008], [px + Math.cos(a) * 0.03, T + 0.15, pz + Math.sin(a) * 0.03], 0.0045, mat(c, { roughness: 0.6 }), 6);
  });

  // glass of water on a coaster
  const gx = 0.42;
  const gz = 0.1;
  const glassM = mat(mix(C.chalk, C.board, 0.06), { transparent: true, opacity: 0.3, roughness: 0.6, depthWrite: false });
  const waterM = mat(mix(C.chalk, C.board, 0.25), { transparent: true, opacity: 0.4, roughness: 0.6, depthWrite: false });
  cyl(g, 0.045, 0.045, 0.004, [gx, T + 0.002, gz], legM, 20);
  cyl(g, 0.031, 0.0275, 0.07, [gx, T + 0.045, gz], waterM, 18);
  lathe(g, [[0, 0], [0.03, 0], [0.036, 0.11], [0.033, 0.11], [0.028, 0.006], [0, 0.006]], [gx, T + 0.004, gz], glassM, 20);
  return compact(g);
}

/** Wooden armless chair with a cane seat, seat top y 0.45, sitter faces +z. */
export function visitorChair(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'visitorChair';
  const frameM = mat(C.woodDark, { roughness: 0.72 });
  const caneM = mat(mix(C.woodLight, C.chalk, 0.18), { roughness: 0.92 });
  const lean: V3 = [-0.065, 0, 0];

  rbox(g, [0.44, 0.035, 0.42], [0, 0.4275, 0], frameM, 0.006);
  box(g, [0.36, 0.008, 0.34], [0, 0.447, 0.01], caneM);
  for (const s of [-1, 1]) {
    rbox(g, [0.035, 0.41, 0.035], [s * 0.19, 0.205, 0.17], frameM, 0.005);
    rbox(g, [0.035, 0.922, 0.035], [s * 0.19, 0.46, -0.22], frameM, 0.005, lean);
    rbox(g, [0.02, 0.022, 0.36], [s * 0.19, 0.16, -0.02], frameM, 0.004);
  }
  rbox(g, [0.36, 0.05, 0.02], [0, 0.385, 0.17], frameM, 0.004);
  rbox(g, [0.36, 0.05, 0.02], [0, 0.385, -0.196], frameM, 0.004);
  rbox(g, [0.36, 0.022, 0.02], [0, 0.13, 0.17], frameM, 0.004);
  rbox(g, [0.4, 0.09, 0.024], [0, 0.84, -0.245], frameM, 0.006, lean);
  rbox(g, [0.36, 0.04, 0.02], [0, 0.64, -0.232], frameM, 0.005, lean);
  for (const x of [-0.07, 0.07]) rbox(g, [0.024, 0.16, 0.016], [x, 0.73, -0.238], frameM, 0.004, lean);
  return compact(g);
}

/* ---------------------------------------------------------------- furniture */

/** Wooden bookshelf, height 1.85, depth 0.32, full of varied books. */
export function bookshelf(w = 1, seed = 7): THREE.Group {
  const g = new THREE.Group();
  g.name = 'bookshelf';
  const rng = rngFrom(seed);
  const H = 1.85;
  const D = 0.32;
  const t = 0.022;
  const carcassM = mat(C.wood, { roughness: 0.72 });
  const darkM = mat(C.woodDark, { roughness: 0.8 });
  const bandM = mat(mix(C.brass, C.chalk, 0.3), { roughness: 0.7 });

  for (const side of [-1, 1]) rbox(g, [t, H, D], [side * (w / 2 - t / 2), H / 2, 0], carcassM, 0.004);
  rbox(g, [w + 0.03, 0.035, D + 0.025], [0, H + 0.0175, 0.005], carcassM, 0.006);
  rbox(g, [w - 2 * t, 0.08, 0.02], [0, 0.04, D / 2 - 0.03], darkM, 0.003);
  box(g, [w - 2 * t, H, 0.008], [0, H / 2, -D / 2 + 0.004], darkM);
  rbox(g, [w - 2 * t, t, D - 0.01], [0, 0.08 + t / 2, 0], carcassM, 0.003);

  const y0 = 0.08 + t;
  const n = Math.max(3, Math.round((H - y0) / 0.34));
  const sp = (H - y0) / n;
  for (let k = 1; k < n; k++) rbox(g, [w - 2 * t, t, D - 0.012], [0, y0 + k * sp - t / 2, 0.002], carcassM, 0.003);

  const x0 = -w / 2 + t + 0.008;
  const x1 = w / 2 - t - 0.008;
  const front = D / 2 - 0.018;
  for (let k = 0; k < n; k++) {
    const base = y0 + k * sp;
    const maxH = sp - t - 0.02;
    const limit = x0 + (x1 - x0) * (0.72 + rng() * 0.26);
    let x = x0 + (rng() < 0.3 ? rng() * 0.08 : 0);
    while (x < limit) {
      const r = rng();
      if (r < 0.07 && limit - x > 0.26) {
        stackInto(g, rng, 2 + Math.floor(rng() * 3), [x + 0.125, base, 0], 0.22, 0.08);
        x += 0.26;
        continue;
      }
      if (r < 0.11) {
        x += 0.02 + rng() * 0.04;
        continue;
      }
      const series = r < 0.3 ? 3 + Math.floor(rng() * 3) : 1;
      const m = bookMat(rng);
      const th = 0.018 + rng() * 0.03;
      const hb = maxH * (0.6 + rng() * 0.38);
      const db = 0.17 + rng() * 0.08;
      const banded = rng() < 0.45;
      const bandY = 0.75 + rng() * 0.12;
      let placed = 0;
      for (let i = 0; i < series && x + th < limit; i++) {
        box(g, [th, hb, db], [x + th / 2, base + hb / 2, front - db / 2], m);
        if (banded) box(g, [th + 0.001, 0.01, 0.002], [x + th / 2, base + hb * bandY, front + 0.0005], bandM);
        x += th + 0.0012;
        placed++;
      }
      if (placed === 0) break;
    }
    if (rng() < 0.5 && x1 - x > 0.2) {
      const th = 0.02 + rng() * 0.02;
      const hb = maxH * (0.7 + rng() * 0.2);
      const db = 0.18 + rng() * 0.06;
      const ang = 0.22 + rng() * 0.2;
      const cx = x + (th / 2) * Math.cos(ang) + (hb / 2) * Math.sin(ang);
      const cy = base + (th / 2) * Math.sin(ang) + (hb / 2) * Math.cos(ang);
      box(g, [th, hb, db], [cx, cy, front - db / 2], bookMat(rng), [0, 0, ang]);
    }
  }
  return compact(g);
}

/** Leafy pot plant in a cement pot, about 0.95 tall. */
export function plant(seed = 11): THREE.Group {
  const g = new THREE.Group();
  g.name = 'plant';
  const rng = rngFrom(seed);
  const potM = mat(tint(C.stone, -0.04), { roughness: 0.92 });
  lathe(g, [[0, 0.012], [0.098, 0.012], [0.102, 0.024], [0.126, 0.25], [0.143, 0.256], [0.145, 0.29], [0.13, 0.296], [0.124, 0.272]], O, potM, 24);
  cyl(g, 0.118, 0.11, 0.012, [0, 0.006, 0], mat(tint(C.stone, -0.14), { roughness: 0.9 }), 24);
  cyl(g, 0.123, 0.123, 0.01, [0, 0.268, 0], mat(C.woodDark, { roughness: 0.95 }), 20);

  const stemM = mat(tint(C.leaf, -0.25), { roughness: 0.85 });
  const leafMs = [
    mat(C.leaf, { roughness: 0.8 }),
    mat(tint(C.leaf, -0.15), { roughness: 0.8 }),
    mat(mix(C.leaf, C.brass, 0.15), { roughness: 0.8 }),
  ];
  const leafGeo = new THREE.SphereGeometry(1, 10, 6);
  const n = 17;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + rng() * 0.3;
    const k = i / n;
    const reach = 0.05 + (1 - k) * 0.2 + rng() * 0.04;
    const tip: V3 = [Math.cos(a) * reach, 0.36 + k * 0.42 + rng() * 0.06, Math.sin(a) * reach];
    rod(g, [Math.cos(a) * 0.02, 0.27, Math.sin(a) * 0.02], tip, 0.006, stemM, 5, 0.004);
    const lg = put(g, new THREE.Group(), tip);
    lg.rotation.set(-0.7 + (1 - k) * 1.1 + rng() * 0.2, Math.PI / 2 - a, 0, 'YXZ');
    const leaf = put(lg, mesh(leafGeo, pick(rng, leafMs)), [0, 0, 0.085]);
    leaf.scale.set(0.042, 0.01, 0.09);
  }
  return compact(g);
}

/** Neem-like tree: flared trunk, spreading limbs, clustered faceted canopy. Top about h. */
export function tree(h = 4.5, seed = 3): THREE.Group {
  const g = new THREE.Group();
  g.name = 'tree';
  const rng = rngFrom(seed);
  const barkM = mat(mix(C.woodDark, C.steel, 0.3), { roughness: 0.95 });
  const leaves = [
    mat(tint(C.leaf, -0.16), { roughness: 0.92 }),
    mat(C.leaf, { roughness: 0.92 }),
    mat(mix(C.leaf, C.brass, 0.14), { roughness: 0.92 }),
    mat(tint(C.leaf, 0.1), { roughness: 0.92 }),
  ];
  const r0 = 0.03 * h;
  const ht = 0.45 * h;
  lathe(g, [
    [r0 * 1.6, 0], [r0 * 1.2, 0.04 * h], [r0, 0.1 * h], [r0 * 0.86, 0.3 * h],
    [r0 * 0.72, ht], [r0 * 0.45, ht + 0.05 * h], [0, ht + 0.06 * h],
  ], O, barkM, 12);

  const top: V3 = [0, ht - 0.02 * h, 0];
  const ends: V3[] = [];
  const nL = 4 + Math.floor(rng() * 2);
  for (let i = 0; i < nL; i++) {
    const a = (i * TAU) / nL + rng() * 0.7;
    const R = (0.2 + rng() * 0.12) * h;
    const end: V3 = [Math.cos(a) * R, ht + (0.16 + rng() * 0.12) * h, Math.sin(a) * R];
    rod(g, top, end, r0 * 0.5, barkM, 7, r0 * 0.2);
    ends.push(end);
    const mid = lerp3(top, end, 0.5);
    const a2 = a + (rng() - 0.5) * 1.4;
    const end2: V3 = [mid[0] + Math.cos(a2) * 0.14 * h, mid[1] + 0.18 * h, mid[2] + Math.sin(a2) * 0.14 * h];
    rod(g, mid, end2, r0 * 0.28, barkM, 6, r0 * 0.12);
    ends.push(end2);
  }
  ends.push([0, 0.8 * h, 0]);

  for (const e of ends) {
    const k = 4 + Math.floor(rng() * 3);
    for (let j = 0; j < k; j++) {
      const r = (0.08 + rng() * 0.05) * h;
      const cx = e[0] + (rng() - 0.5) * 0.22 * h;
      const cy = Math.min(e[1] + (rng() - 0.35) * 0.14 * h, h - r * 0.8);
      const cz = e[2] + (rng() - 0.5) * 0.22 * h;
      const band = (cy - ht) / (h - ht) + (rng() - 0.5) * 0.5;
      const mi = Math.max(0, Math.min(leaves.length - 1, Math.floor(band * leaves.length)));
      const blob = put(g, mesh(blobGeo(r, rng), leaves[mi] as THREE.Material), [cx, cy, cz]);
      blob.scale.set(1, 0.78, 1);
    }
  }
  return compact(g);
}

/** Clipped but leafy hedge, length along x, about 0.7 tall. Clumps overhang the ends by ~0.05. */
export function hedge(len = 2, seed = 5): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hedge';
  const rng = rngFrom(seed);
  const dark = mat(tint(C.leaf, -0.2), { roughness: 0.93 });
  const leaves = [
    mat(tint(C.leaf, -0.08), { roughness: 0.92 }),
    mat(C.leaf, { roughness: 0.92 }),
    mat(mix(C.leaf, C.brass, 0.1), { roughness: 0.92 }),
  ];
  rbox(g, [len, 0.56, 0.4], [0, 0.28, 0], dark, 0.12);
  const margin = 0.16;
  const span = Math.max(0, len - 2 * margin);
  const n = Math.max(1, Math.round(span / 0.2));
  for (let i = 0; i <= n; i++) {
    const x = -len / 2 + margin + (span * i) / n;
    const topBlob = put(g, mesh(blobGeo(0.14 + rng() * 0.04, rng), pick(rng, leaves)), [x + (rng() - 0.5) * 0.05, 0.54 + rng() * 0.04, (rng() - 0.5) * 0.08]);
    topBlob.scale.set(1, 0.7, 1);
    for (const s of [-1, 1]) {
      const side = put(g, mesh(blobGeo(0.13 + rng() * 0.04, rng), pick(rng, leaves)), [x + (rng() - 0.5) * 0.08, 0.26 + rng() * 0.16, s * 0.17]);
      side.scale.set(1, 1, 0.65);
    }
  }
  for (const s of [-1, 1]) {
    const e = put(g, mesh(blobGeo(0.17, rng), pick(rng, leaves)), [s * (len / 2 - 0.08), 0.35, 0]);
    e.scale.set(0.6, 1, 1);
  }
  return compact(g);
}

/* --------------------------------------------------------------- fixtures */

/** Set the kept clock hands. */
export function setClockTime(clock: THREE.Object3D, hours: number, minutes: number): void {
  const hh = clock.getObjectByName('hourHand');
  const mm = clock.getObjectByName('minuteHand');
  if (mm) mm.rotation.z = -(minutes / 60) * TAU;
  if (hh) hh.rotation.z = -(((hours % 12) + minutes / 60) / 12) * TAU;
}

/** Round wall clock. Centre at the origin in x/y, back on z = 0, face +z. Kept children 'hourHand', 'minuteHand'. Default 10:10. */
export function wallClock(d = 0.32): THREE.Group {
  const g = new THREE.Group();
  g.name = 'wallClock';
  const R = d / 2;
  const caseM = mat(C.woodDark, { roughness: 0.7 });
  const faceM = mat(C.chalk, { roughness: 0.85 });
  const inkM = mat(C.ink, { roughness: 0.7 });
  disc(g, R, 0.045, [0, 0, 0.0225], caseM, 36);
  disc(g, R - 0.012, 0.004, [0, 0, 0.046], faceM, 36);
  torus(g, R - 0.009, 0.007, [0, 0, 0.048], brass(), 6, 48);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    const long = i % 3 === 0;
    const len = long ? 0.028 : 0.014;
    const r = R - 0.03 - len / 2;
    box(g, [long ? 0.008 : 0.005, len, 0.002], [Math.sin(a) * r, Math.cos(a) * r, 0.049], inkM, [0, 0, -a]);
  }
  const hand = (name: string, len: number, width: number, z: number): void => {
    const geo = new THREE.BoxGeometry(width, len, 0.002);
    geo.translate(0, len / 2 - 0.014, 0);
    const m = put(g, mesh(geo, inkM), [0, 0, z]);
    m.name = name;
    m.userData.keep = true;
  };
  hand('hourHand', 0.075, 0.009, 0.0515);
  hand('minuteHand', 0.115, 0.005, 0.0535);
  disc(g, 0.008, 0.004, [0, 0, 0.056], brass(), 12);
  const out = compact(g);
  setClockTime(out, 10, 10);
  return out;
}

/** Three-blade ceiling fan. Origin at the blade hub; ceiling at y +0.42 (userData.ceilingOffset). Kept child 'blades' spins about y. */
export function ceilingFan(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ceilingFan';
  const bodyM = mat(tint(C.plaster, 0.06), { roughness: 0.7 });
  const bladeM = mat(mix(C.plaster, C.stone, 0.5), { roughness: 0.75 });
  cyl(g, 0.011, 0.011, 0.34, [0, 0.23, 0], bodyM, 10);
  lathe(g, [[0, 0.36], [0.03, 0.36], [0.058, 0.385], [0.065, 0.42], [0, 0.42]], O, bodyM, 20);
  cyl(g, 0.02, 0.026, 0.03, [0, 0.085, 0], bodyM, 14);

  const blades = new THREE.Group();
  blades.name = 'blades';
  blades.userData.keep = true;
  lathe(blades, [[0, -0.065], [0.045, -0.068], [0.095, -0.055], [0.118, -0.025], [0.12, 0.015], [0.1, 0.045], [0.05, 0.068], [0.015, 0.075]], O, bodyM, 24);
  torus(blades, 0.119, 0.006, [0, -0.005, 0], brass(), 6, 36, TAU, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) {
    const arm = put(blades, new THREE.Group(), O, [0, (i * TAU) / 3, 0]);
    rbox(arm, [0.22, 0.012, 0.04], [0.19, -0.004, 0], bodyM, 0.004);
    rbox(arm, [0.42, 0.007, 0.115], [0.43, -0.0135, 0], bladeM, 0.003, [0.12, 0, 0]);
  }
  g.add(compact(blades));
  g.userData.ceilingOffset = 0.42;
  return compact(g);
}

/** Enamel pendant lamp. Origin at the ceiling; hangs down by `drop` to the top of the shade. Kept child 'bulb' with its own material. */
export function pendantLamp(drop = 0.7): THREE.Group {
  const g = new THREE.Group();
  g.name = 'pendantLamp';
  const outerM = mat(C.board, { roughness: 0.6 });
  const innerM = mat(C.chalk, { roughness: 0.7 });
  const yT = -drop;
  const yR = yT - 0.15;
  lathe(g, [[0, -0.03], [0.04, -0.03], [0.05, -0.015], [0.05, 0]], O, mat(C.plaster, { roughness: 0.9 }), 16);
  cyl(g, 0.004, 0.004, drop - 0.06, [0, -0.03 - (drop - 0.06) / 2, 0], mat(C.ink, { roughness: 0.8 }), 6);
  cyl(g, 0.024, 0.024, 0.05, [0, yT + 0.02, 0], brass(), 14);
  const prof: Pt[] = [[0.175, yR], [0.162, yR + 0.02], [0.11, yR + 0.07], [0.05, yR + 0.13], [0.022, yR + 0.15]];
  lathe(g, prof, O, outerM, 24);
  lathe(g, [...prof].reverse().map(([r, y]) => [r * 0.95, y - 0.003] as const), O, innerM, 24);
  torus(g, 0.172, 0.006, [0, yR, 0], outerM, 6, 40, TAU, [Math.PI / 2, 0, 0]);
  cyl(g, 0.02, 0.02, 0.05, [0, yR + 0.1, 0], mat(C.steel, { roughness: 0.6 }), 12);
  const bulbM = new THREE.MeshStandardMaterial({ color: C.chalk, emissive: new THREE.Color(mix(C.chalk, C.brass, 0.35)), emissiveIntensity: 0.5, roughness: 0.6 });
  const bulb = sph(g, 0.042, [0, yR + 0.05, 0], bulbM, [1, 1.15, 1], 14, 10);
  bulb.name = 'bulb';
  bulb.userData.keep = true;
  return compact(g);
}

/** Painted wooden window with muntins and pale glass. Origin at its centre (also centred in depth), faces +z; sill projects to +z. */
export function windowFrame(w = 1.2, h = 1.4): THREE.Group {
  const g = new THREE.Group();
  g.name = 'windowFrame';
  const frameM = mat(tint(C.board, 0.16), { roughness: 0.66 });
  const glassM = mat(mix(C.chalk, C.board, 0.12), { transparent: true, opacity: 0.24, roughness: 0.6, depthWrite: false });
  const b = 0.06;
  const d = 0.09;
  rbox(g, [w, b, d], [0, h / 2 - b / 2, 0], frameM, 0.006);
  rbox(g, [w, b, d], [0, -h / 2 + b / 2, 0], frameM, 0.006);
  for (const s of [-1, 1]) rbox(g, [b, h - 2 * b, d], [s * (w / 2 - b / 2), 0, 0], frameM, 0.006);
  const iw = w - 2 * b;
  const ih = h - 2 * b;
  const cols = Math.max(2, Math.round(iw / 0.36));
  const rows = Math.max(2, Math.round(ih / 0.42));
  for (let i = 1; i < cols; i++) {
    const meet = cols % 2 === 0 && i === cols / 2;
    rbox(g, [meet ? 0.045 : 0.026, ih, meet ? 0.06 : 0.04], [-iw / 2 + (iw * i) / cols, 0, 0], frameM, 0.004);
  }
  for (let j = 1; j < rows; j++) rbox(g, [iw, 0.026, 0.04], [0, -ih / 2 + (ih * j) / rows, 0], frameM, 0.004);
  box(g, [iw, ih, 0.004], O, glassM);
  rbox(g, [w + 0.12, 0.04, 0.17], [0, -h / 2 - 0.02, 0.04], mat(C.stone, { roughness: 0.9 }), 0.008);
  if (cols % 2 === 0) rbox(g, [0.012, 0.05, 0.012], [0.03, 0, 0.035], brass(), 0.003);
  return compact(g);
}

/* ---------------------------------------------------------------- outdoors */

/**
 * Indian roadster, side-on along x, front wheel at +x, chain side +z. Parked upright on its rear
 * double stand (the authentic way), wheels on the floor. 28" wheels, rod brakes, carrier, chain case, brass bell.
 */
export function bicycle(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'bicycle';
  const paint = mat(C.ink, { roughness: 0.6 });
  const tyre = mat(mix(C.ink, C.steel, 0.15), { roughness: 0.92 });
  const chrome = mat(tint(C.steel, 0.25), { roughness: 0.6 });
  const leather = mat(C.woodDark, { roughness: 0.75 });
  const rubber = mat(mix(C.ink, C.woodDark, 0.4), { roughness: 0.9 });
  const WR = 0.355;
  const RX = -0.575;
  const FX = 0.575;
  const AY = WR;

  const wheel = (cx: number): void => {
    torus(g, WR - 0.02, 0.02, [cx, AY, 0], tyre, 8, 44);
    torus(g, WR - 0.038, 0.007, [cx, AY, 0], chrome, 4, 44);
    cyl(g, 0.022, 0.022, 0.1, [cx, AY, 0], chrome, 10, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 28; i++) {
      const a = (i * TAU) / 28;
      const s = i % 2 === 0 ? 1 : -1;
      const ar = a + s * 0.12;
      const rr = WR - 0.042;
      rod(g, [cx + Math.cos(a) * 0.02, AY + Math.sin(a) * 0.02, s * 0.035], [cx + Math.cos(ar) * rr, AY + Math.sin(ar) * rr, 0], 0.0018, chrome, 3);
    }
  };
  wheel(RX);
  wheel(FX);

  // frame
  const BB: V3 = [-0.08, 0.28, 0];
  rod(g, BB, [-0.29, 0.86, 0], 0.016, paint);
  rod(g, [-0.282, 0.815, 0], [0.405, 0.875, 0], 0.015, paint);
  rod(g, [0.4, 0.9, 0], [0.457, 0.735, 0], 0.021, paint);
  rod(g, [0.45, 0.765, 0], BB, 0.017, paint);
  cyl(g, 0.028, 0.028, 0.07, BB, paint, 12, [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) {
    rod(g, [-0.1, 0.28, s * 0.025], [RX, AY, s * 0.055], 0.01, paint);
    rod(g, [-0.285, 0.8, s * 0.02], [RX + 0.01, AY + 0.01, s * 0.055], 0.009, paint);
    rod(g, [0.462, 0.72, s * 0.045], [FX, AY, s * 0.05], 0.011, paint);
  }
  rbox(g, [0.04, 0.025, 0.12], [0.46, 0.725, 0], paint, 0.008, [0, 0, 0.33]);

  // stem, swept-back bars, grips, levers, bell
  rod(g, [0.398, 0.9, 0], [0.385, 1.0, 0], 0.012, chrome);
  rod(g, [0.385, 1.0, -0.19], [0.385, 1.0, 0.19], 0.011, chrome);
  for (const s of [-1, 1]) {
    sph(g, 0.011, [0.385, 1.0, s * 0.19], chrome, [1, 1, 1], 8, 6);
    sph(g, 0.011, [0.33, 1.0, s * 0.25], chrome, [1, 1, 1], 8, 6);
    rod(g, [0.385, 1.0, s * 0.19], [0.33, 1.0, s * 0.25], 0.011, chrome);
    rod(g, [0.33, 1.0, s * 0.25], [0.2, 0.99, s * 0.285], 0.011, chrome);
    rod(g, [0.27, 0.996, s * 0.27], [0.185, 0.99, s * 0.29], 0.016, rubber);
    rod(g, [0.335, 0.985, s * 0.25], [0.255, 0.97, s * 0.275], 0.005, chrome);
  }
  sph(g, 0.024, [0.37, 1.022, -0.12], brass(), [1, 0.6, 1], 12, 6);
  cyl(g, 0.004, 0.004, 0.02, [0.37, 1.008, -0.12], chrome, 6);

  // rod brakes with stirrups pressing the inner rim
  rod(g, [0.37, 0.985, 0.04], [0.53, 0.665, 0.04], 0.0045, chrome, 6);
  rod(g, [0.53, 0.66, -0.05], [0.53, 0.66, 0.05], 0.005, chrome, 6);
  rod(g, [0.34, 0.975, 0.03], [-0.27, 0.84, 0.03], 0.0045, chrome, 6);
  rod(g, [-0.27, 0.84, 0.03], [-0.44, 0.6, 0.03], 0.0045, chrome, 6);
  rod(g, [-0.44, 0.6, -0.05], [-0.44, 0.6, 0.05], 0.005, chrome, 6);

  // seat post, sprung leather saddle
  rod(g, [-0.29, 0.86, 0], [-0.305, 0.935, 0], 0.011, chrome);
  rod(g, [-0.305, 0.935, 0], [-0.39, 0.945, 0], 0.008, chrome);
  rod(g, [-0.305, 0.935, 0], [-0.22, 0.97, 0], 0.006, chrome);
  for (const s of [-1, 1]) cyl(g, 0.014, 0.014, 0.045, [-0.385, 0.9625, s * 0.05], chrome, 8);
  rbox(g, [0.15, 0.045, 0.21], [-0.38, 0.995, 0], leather, 0.02);
  rbox(g, [0.1, 0.04, 0.13], [-0.29, 0.993, 0], leather, 0.018);
  rbox(g, [0.11, 0.032, 0.065], [-0.21, 0.99, 0], leather, 0.014);

  // carrier
  for (const s of [-1, 1]) {
    rod(g, [-0.34, 0.8, s * 0.07], [-0.83, 0.8, s * 0.07], 0.006, paint, 6);
    rod(g, [-0.8, 0.8, s * 0.07], [RX + 0.01, AY + 0.02, s * 0.065], 0.006, paint, 6);
    rod(g, [-0.34, 0.8, s * 0.07], [-0.3, 0.76, s * 0.03], 0.006, paint, 6);
  }
  for (const x of [-0.4, -0.52, -0.64, -0.76, -0.83]) rod(g, [x, 0.8, -0.07], [x, 0.8, 0.07], 0.005, paint, 6);

  // mudguards and stays
  torus(g, 0.385, 0.02, [RX, AY, 0], paint, 4, 22, 2.9, [0, 0, 0.6], [1, 1, 1.9]);
  torus(g, 0.385, 0.02, [FX, AY, 0], paint, 4, 22, 2.85, [0, 0, -0.15], [1, 1, 1.9]);
  for (const s of [-1, 1]) {
    rod(g, [FX, AY, s * 0.05], [FX + Math.cos(0.35) * 0.38, AY + Math.sin(0.35) * 0.38, s * 0.04], 0.004, chrome, 5);
    rod(g, [RX, AY, s * 0.055], [RX + Math.cos(3.3) * 0.38, AY + Math.sin(3.3) * 0.38, s * 0.04], 0.004, chrome, 5);
  }

  // full chain case on the +z side
  const shape = new THREE.Shape();
  shape.moveTo(BB[0], BB[1] + 0.115);
  shape.absarc(BB[0], BB[1], 0.115, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(RX, AY - 0.055);
  shape.absarc(RX, AY, 0.055, -Math.PI / 2, Math.PI / 2, true);
  shape.closePath();
  put(g, mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false, curveSegments: 10 }), paint), [0, 0, 0.068]);

  // cranks and block pedals
  const ca = -1.95;
  for (const s of [1, -1]) {
    const a = s === 1 ? ca : ca + Math.PI;
    const ex = BB[0] + Math.cos(a) * 0.17;
    const ey = BB[1] + Math.sin(a) * 0.17;
    rbox(g, [0.17, 0.024, 0.012], [BB[0] + Math.cos(a) * 0.085, BB[1] + Math.sin(a) * 0.085, s * 0.088], chrome, 0.005, [0, 0, a]);
    rbox(g, [0.085, 0.024, 0.095], [ex, ey, s * 0.14], rubber, 0.006);
    rod(g, [ex, ey, s * 0.085], [ex, ey, s * 0.19], 0.005, chrome, 6);
  }

  // rear double stand, down
  const fx = RX - 0.16;
  for (const s of [-1, 1]) rod(g, [RX + 0.01, AY - 0.01, s * 0.07], [fx, 0.012, s * 0.09], 0.008, paint, 6);
  rod(g, [fx, 0.012, -0.09], [fx, 0.012, 0.09], 0.008, paint, 6);

  // headlamp on the head tube
  cyl(g, 0.038, 0.034, 0.06, [0.5, 0.825, 0], chrome, 14, [0, 0, -Math.PI / 2]);
  cyl(g, 0.032, 0.032, 0.004, [0.531, 0.825, 0], mat(C.chalk, { roughness: 0.6 }), 14, [0, 0, -Math.PI / 2]);
  rod(g, [0.44, 0.82, 0], [0.47, 0.825, 0], 0.006, chrome, 6);
  return compact(g);
}

/** Square plastered gate pillar on a stone plinth, about 2.34 tall. */
export function gatePost(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'gatePost';
  const stoneM = mat(C.stone, { roughness: 0.92 });
  const plasterM = mat(C.plaster, { roughness: 0.95 });
  const capM = mat(tint(C.stone, -0.06), { roughness: 0.9 });
  const panelM = mat(tint(C.plaster, -0.05), { roughness: 0.95 });
  rbox(g, [0.62, 0.22, 0.62], [0, 0.11, 0], stoneM, 0.015);
  rbox(g, [0.5, 1.7, 0.5], [0, 1.07, 0], plasterM, 0.01);
  for (const s of [-1, 1]) {
    rbox(g, [0.34, 0.9, 0.016], [0, 1.05, s * 0.251], panelM, 0.004);
    rbox(g, [0.016, 0.9, 0.34], [s * 0.251, 1.05, 0], panelM, 0.004);
  }
  rbox(g, [0.56, 0.06, 0.56], [0, 1.95, 0], stoneM, 0.01);
  rbox(g, [0.66, 0.08, 0.66], [0, 2.02, 0], capM, 0.012);
  put(g, mesh(flatGeo(new THREE.ConeGeometry(0.4, 0.16, 4)), capM), [0, 2.14, 0], [0, Math.PI / 4, 0]);
  cyl(g, 0.03, 0.045, 0.05, [0, 2.225, 0], stoneM, 12);
  sph(g, 0.07, [0, 2.27, 0], stoneM, [1, 1, 1], 14, 10);
  return compact(g);
}

/** Cast-iron lamp post painted deep green, lantern on top. Kept child 'bulb' with its own material. */
export function lampPost(h = 3.2): THREE.Group {
  const g = new THREE.Group();
  g.name = 'lampPost';
  const iron = mat(tint(C.board, -0.18), { roughness: 0.7 });
  lathe(g, [[0, 0], [0.17, 0], [0.17, 0.04], [0.15, 0.05], [0.14, 0.1], [0.115, 0.13], [0.11, 0.32], [0.085, 0.36], [0.095, 0.4], [0.06, 0.46], [0.052, 0.5]], O, iron, 20);
  const yL = h - 0.44;
  cyl(g, 0.036, 0.05, yL - 0.56, [0, 0.5 + (yL - 0.56) / 2, 0], iron, 14);
  for (const y of [1.15, yL - 0.32]) cyl(g, 0.055, 0.055, 0.03, [0, y, 0], iron, 16);
  rod(g, [-0.22, yL - 0.28, 0], [0.22, yL - 0.28, 0], 0.012, iron);
  for (const s of [-1, 1]) sph(g, 0.022, [s * 0.22, yL - 0.28, 0], iron);
  lathe(g, [[0.036, yL - 0.06], [0.07, yL - 0.02], [0.085, yL], [0, yL]], O, iron, 16);

  const glassM = mat(mix(C.chalk, C.brass, 0.18), { transparent: true, opacity: 0.35, roughness: 0.6, depthWrite: false });
  rbox(g, [0.2, 0.03, 0.2], [0, yL + 0.015, 0], iron, 0.006);
  box(g, [0.17, 0.26, 0.17], [0, yL + 0.16, 0], glassM);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(g, [0.016, 0.27, 0.016], [sx * 0.086, yL + 0.16, sz * 0.086], iron, 0.004);
  rbox(g, [0.21, 0.025, 0.21], [0, yL + 0.3, 0], iron, 0.006);
  put(g, mesh(flatGeo(new THREE.ConeGeometry(0.17, 0.11, 4)), iron), [0, yL + 0.365, 0], [0, Math.PI / 4, 0]);
  sph(g, 0.022, [0, yL + 0.43, 0], iron);

  const bulbM = new THREE.MeshStandardMaterial({ color: C.chalk, emissive: new THREE.Color(mix(C.chalk, C.brass, 0.35)), emissiveIntensity: 0.4, roughness: 0.6 });
  const bulb = sph(g, 0.045, [0, yL + 0.14, 0], bulbM, [1, 1.2, 1], 14, 10);
  bulb.name = 'bulb';
  bulb.userData.keep = true;
  return compact(g);
}

/** Stainless institute water cooler with three push taps, drip tray and a steel tumbler. */
export function waterCooler(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'waterCooler';
  const body = mat(tint(C.steel, 0.42), { roughness: 0.6 });
  const dark = mat(tint(C.steel, -0.05), { roughness: 0.65 });
  const tapM = mat(tint(C.steel, 0.22), { roughness: 0.6 });
  rbox(g, [0.58, 0.035, 0.48], [0, 0.0175, 0], mat(C.ink, { roughness: 0.9 }), 0.006);
  rbox(g, [0.62, 1.05, 0.52], [0, 0.56, 0], body, 0.014);
  rbox(g, [0.64, 0.03, 0.54], [0, 1.1, 0], body, 0.01);
  rbox(g, [0.48, 0.32, 0.012], [0, 0.8, 0.262], dark, 0.006);
  for (const x of [-0.14, 0, 0.14]) {
    cyl(g, 0.018, 0.018, 0.07, [x, 0.9, 0.295], tapM, 12, [Math.PI / 2, 0, 0]);
    cyl(g, 0.008, 0.006, 0.04, [x, 0.875, 0.318], tapM, 8);
    rbox(g, [0.03, 0.018, 0.02], [x, 0.922, 0.31], tapM, 0.005);
  }
  rbox(g, [0.5, 0.03, 0.12], [0, 0.66, 0.31], dark, 0.006);
  for (let i = 0; i < 7; i++) box(g, [0.006, 0.004, 0.1], [-0.18 + i * 0.06, 0.677, 0.31], tapM);
  for (let i = 0; i < 6; i++) box(g, [0.42, 0.012, 0.01], [0, 0.16 + i * 0.04, 0.262], dark);
  rbox(g, [0.16, 0.05, 0.004], [0, 1.0, 0.262], mat(C.chalk, { roughness: 0.85 }), 0.002);
  lathe(g, [[0, 0], [0.028, 0], [0.033, 0.09], [0.03, 0.09], [0.025, 0.005], [0, 0.005]], [0.16, 0.675, 0.31], tapM, 16);
  return compact(g);
}
