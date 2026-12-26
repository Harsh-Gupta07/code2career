import * as THREE from 'three';

/**
 * A wrapped dastar as one surface: folds rise to a point over the forehead and fall behind the ears.
 * Origin is midway between the eyes, z forward; the head it covers is centred about 9 cm behind.
 */
export function turban(color: string) {
  const AROUND = 128;
  const UP = 90;
  const FOLDS = 6;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= UP; j++) {
    const t = j / UP;
    for (let i = 0; i <= AROUND; i++) {
      const a = (i / AROUND) * Math.PI * 2 - Math.PI; // 0 = forehead
      const off = Math.abs(a) / Math.PI;
      // Rim: a peak at the forehead, down over the tops of the ears, lowest at the nape
      const peak = 0.062 - 0.075 * Math.min(1, off * 1.9) - 0.03 * Math.max(0, off - 0.5);
      const y = peak + (0.172 - peak) * Math.pow(Math.sin((t * Math.PI) / 2), 0.92);
      // Swells out from the rim, then closes over the crown
      const swell = 0.95 + 0.27 * Math.sin(Math.min(1, t * 2) * Math.PI * 0.5);
      const close = Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.5)));
      const f = (t * FOLDS + off * 2.6) % 1; // slants down from the front, so folds meet in a V
      const fold = 0.007 * (1 - f) * Math.min(1, f * 6) * (1 - Math.pow(t, 6));
      const r = swell * close;
      pos.push(Math.sin(a) * (0.092 * r + fold), y, -0.09 + Math.cos(a) * (0.116 * r + fold));
    }
  }
  const row = AROUND + 1;
  for (let j = 0; j < UP; j++)
    for (let i = 0; i < AROUND; i++) {
      const k = j * row + i;
      idx.push(k, k + 1, k + row, k + 1, k + row + 1, k + row);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.88, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Moustache with upturned ends. Origin on the upper lip, z forward. */
export function moustache(color: string) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  for (const s of [1, -1]) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.006, 0), new THREE.Vector3(s * 0.014, 0.004, -0.001), new THREE.Vector3(s * 0.03, -0.003, -0.011),
      new THREE.Vector3(s * 0.043, 0.002, -0.021), new THREE.Vector3(s * 0.05, 0.014, -0.025),
    ]);
    const tube = new THREE.TubeGeometry(c, 24, 1, 8);
    const p = tube.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i <= 24; i++) {
      const at = c.getPointAt(i / 24);
      const w = 0.0062 * Math.pow(1 - i / 24, 0.6) + 0.0006;
      for (let k = 0; k <= 8; k++) {
        const n = i * 9 + k;
        v.fromBufferAttribute(p, n).sub(at).multiplyScalar(w).add(at);
        p.setXYZ(n, v.x, v.y, v.z);
      }
    }
    g.add(new THREE.Mesh(tube, mat));
  }
  return g;
}
