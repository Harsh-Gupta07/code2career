import * as THREE from 'three';

/**
 * A dupatta draped in a U across the chest and back over both shoulders. The cloth is laid on the body by
 * casting inwards at the rest-pose mesh, so it follows her shape. Returned in rest-pose space.
 */
export function dupatta(body: THREE.BufferGeometry, centre: THREE.Vector3, color: string, border: string) {
  const AROUND = 56;
  const WIDE = 12;
  // The clothes only: hair and face would push the cloth out of shape
  const only = new THREE.BufferGeometry();
  only.setAttribute('position', body.attributes.position);
  const [part] = body.groups;
  only.setIndex(new THREE.BufferAttribute((body.index!.array as Uint16Array).slice(part.start, part.start + part.count), 1));
  const solid = new THREE.Mesh(only, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const dir = new THREE.Vector3();
  const reach: number[][] = [];
  const dirs: THREE.Vector3[][] = [];
  for (let j = 0; j <= WIDE; j++) {
    reach.push([]);
    dirs.push([]);
    for (let i = 0; i <= AROUND; i++) {
      const a = -Math.PI + (i / AROUND) * Math.PI * 2; // 0 = front
      const front = Math.pow((1 + Math.cos(a)) / 2, 2.6);
      const top = THREE.MathUtils.lerp(0.7, 0.2, front);
      const low = THREE.MathUtils.lerp(0.22, -0.95, front);
      const up = THREE.MathUtils.lerp(top, low, j / WIDE);
      dir.set(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up));
      ray.set(centre.clone().addScaledVector(dir, 0.45), dir.clone().negate());
      ray.far = 0.45;
      const hit = ray.intersectObject(solid)[0];
      reach[j].push(hit ? Math.min(0.2, 0.45 - hit.distance) : 0.1);
      dirs[j].push(dir.clone());
    }
  }
  // Cloth bridges small dips instead of falling into them
  for (let n = 0; n < 6; n++)
    for (let j = 0; j <= WIDE; j++)
      for (let i = 0; i <= AROUND; i++) {
        const l = reach[j][(i + AROUND - 1) % AROUND];
        const r = reach[j][(i + 1) % AROUND];
        const u = reach[Math.max(0, j - 1)][i];
        const d = reach[Math.min(WIDE, j + 1)][i];
        reach[j][i] = Math.max(reach[j][i], (l + r + u + d) / 4);
      }
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color(color);
  const e = new THREE.Color(border);
  for (let j = 0; j <= WIDE; j++)
    for (let i = 0; i <= AROUND; i++) {
      const pleat = 0.004 * Math.cos(j * Math.PI); // folds run along the length
      const p = dirs[j][i].clone().multiplyScalar(reach[j][i] + 0.02 + pleat).add(centre);
      pos.push(p.x, p.y, p.z);
      const k = j === WIDE || j === 0 ? e : c;
      col.push(k.r, k.g, k.b);
    }
  const row = AROUND + 1;
  for (let j = 0; j < WIDE; j++)
    for (let i = 0; i < AROUND; i++) {
      const k = j * row + i;
      idx.push(k, k + row, k + 1, k + 1, k + row, k + row + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
