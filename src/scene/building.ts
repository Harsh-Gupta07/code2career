import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { C } from '../palette';
import { GROUND, ROOM, STEPS } from '../story/timeline';
import * as P from './props';
import { groundSign, receptionSign } from './signs';

const { mat } = P;
const WALL = 0.16;

export function buildBuilding() {
  const s = new THREE.Group(); // everything static, merged at the end
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, r = 0.012, rough = 0.9) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat(color, { roughness: rough }));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    s.add(m);
    return m;
  };
  const put = (o: THREE.Object3D, x: number, y: number, z: number, ry = 0, scale = 1) => {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.scale.setScalar(scale);
    s.add(o);
    return o;
  };
  const [len, H, back, front] = [ROOM.placement[1], ROOM.height, ROOM.back, ROOM.front];
  const depth = front - back;

  // Model base: a wooden plinth, the site, the floor slab
  box(47, 0.5, 17, 11.2, GROUND - 0.36, 0, '#2A2D34', 0.06, 0.65);
  box(46.5, 0.12, 16.5, 11.2, GROUND - 0.06, 0, '#A9CB7C', 0.03, 1); // lawn
  box(10.4, 0.03, 2.9, -6.9, GROUND + 0.002, 0, C.stone, 0.01, 0.95);
  for (let i = 0; i < 8; i++) box(0.02, 0.012, 2.9, -11.4 + i * 1.28, GROUND + 0.014, 0, '#AAA692', 0.003);
  box(len + 0.5, -GROUND, depth + 0.5, len / 2, GROUND / 2 - 0.004, 0, C.stone, 0.03);
  const floors = [['lobby', '#E4E7EC'], ['classroom', '#C6A47B'], ['lab', '#CBD1D9'], ['placement', '#9AA6B8']] as const;
  for (const [k, c] of floors) {
    const [a, b] = ROOM[k];
    box(b - a, 0.02, depth, (a + b) / 2, 0.0, 0, c, 0.004, 0.75);
    if (k === 'classroom')
      for (let z = back + 0.45; z < front; z += 0.45) box(b - a - 0.1, 0.006, 0.012, (a + b) / 2, 0.0105, z, '#8E6A46', 0.002);
    else for (let x = a + 1; x < b; x += 1) box(0.012, 0.006, depth - 0.1, x, 0.0105, 0, '#A9A593', 0.002);
  }

  // Back wall and end wall, with a skirting and a painted dado the colour of the board
  const wallRun = (x0: number, x1: number, z: number) => {
    box(x1 - x0, H, WALL, (x0 + x1) / 2, H / 2, z, C.plaster, 0.0005);
    box(x1 - x0, 0.95, 0.02, (x0 + x1) / 2, 0.48, z + WALL / 2 + 0.008, '#D9E1EC', 0.004);
    box(x1 - x0, 0.045, 0.04, (x0 + x1) / 2, 0.97, z + WALL / 2 + 0.014, C.board, 0.006, 0.6);
    box(x1 - x0 + 0.04, 0.07, WALL + 0.06, (x0 + x1) / 2, H + 0.03, z, C.board, 0.01, 0.6);
  };
  wallRun(0, len, back);
  box(WALL, H, depth, len, H / 2, 0, C.plaster, 0.0005);
  box(WALL + 0.06, 0.07, depth, len, H + 0.03, 0, C.board, 0.01, 0.6);
  box(0.02, 0.95, depth - 0.1, len - WALL / 2 - 0.008, 0.48, 0, '#D9E1EC', 0.004);
  // Low kerb where the model is cut open
  box(len, 0.09, 0.1, len / 2, 0.045, front, C.board, 0.01, 0.6);

  // Partitions with a doorway on the student's lane
  for (const x of [ROOM.lobby[1], ROOM.classroom[1], ROOM.lab[1]]) {
    const o0 = 2.15, o1 = 3.65, top = 2.35;
    box(WALL, H, o0 - back, x, H / 2, (back + o0) / 2, C.plaster, 0.0005);
    box(WALL, H, front - o1, x, H / 2, (front + o1) / 2, C.plaster, 0.0005);
    box(WALL, H - top, o1 - o0, x, (H + top) / 2, (o0 + o1) / 2, C.plaster, 0.0005);
    box(WALL + 0.06, 0.07, depth, x, H + 0.03, 0, C.board, 0.01, 0.6);
    for (const z of [o0, o1]) box(WALL + 0.08, top, 0.07, x, top / 2, z, C.board, 0.01, 0.6);
    box(WALL + 0.08, 0.08, o1 - o0 + 0.14, x, top, (o0 + o1) / 2, C.board, 0.01, 0.6);
    for (const side of [-1, 1]) box(0.02, 0.95, o0 - back - 0.1, x + side * (WALL / 2 + 0.008), 0.48, (back + o0) / 2 - 0.03, '#D9E1EC', 0.004);
  }

  // Entrance block: one storey, glass front, the navy sign band, a white canopy over the steps
  const FD = 1.3; // depth of the entrance block, x from -FD to 0
  const FH = 4.4;
  const glassMat = new THREE.MeshStandardMaterial({ color: '#A9C3DD', roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false });
  const plane = (w: number, h: number, x: number, y: number, z: number, material: THREE.Material, ry = -Math.PI / 2) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.userData.keep = true;
    s.add(m);
    return m;
  };
  for (const z of [-1, 1]) box(FD, FH, 0.34, -FD / 2, FH / 2, z * (front - 0.17), C.chalk, 0.01);
  box(FD + 0.24, 0.18, depth + 0.2, -FD / 2 - 0.08, FH + 0.09, 0, C.chalk, 0.01);
  for (const z of [-1, 1]) {
    plane(front - 1.45, 2.95, -0.06, 1.5, z * (front + 1.15) / 2 - z * 0.15, glassMat);
    for (let k = 0; k <= 3; k++) box(0.1, 3.0, 0.07, -0.06, 1.5, z * (1.15 + k * ((front - 1.45) / 3)), C.board, 0.004);
  }
  box(0.14, 0.12, depth - 0.3, -0.06, 3.02, 0, C.board, 0.004);
  box(0.16, 0.12, 2.4, -0.06, 2.81, 0, C.board, 0.004);
  // The sign band, as on the academy itself
  box(0.6, 1.0, depth + 0.1, -FD - 0.08, 3.68, 0, C.board, 0.01);
  plane(depth - 0.2, 0.82, -FD - 0.385, 3.68, -0.1, new THREE.MeshBasicMaterial({ map: groundSign(), toneMapped: false }));
  // Canopy, cantilevered over the steps, with a strip of light under it
  box(1.7, 0.16, 4.6, -FD - 0.95, 3.1, 0, C.chalk, 0.02);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 4.3), new THREE.MeshBasicMaterial({ color: '#FFF4D6', toneMapped: false }));
  strip.position.set(-FD - 1.6, 3.01, 0);
  strip.userData.keep = true;
  s.add(strip);
  // Steps up to the doors
  STEPS.forEach((x, i) => box(-x - FD + 0.02, 0.15, 4.6 - i * 0.12, (x - FD) / 2, GROUND + 0.075 + i * 0.15 - 0.002, 0, i % 2 ? '#D8DCE2' : C.stone, 0.015));
  box(FD, 0.06, 2.4, -FD / 2, 0.0, 0, '#D8DCE2', 0.01);

  // Garden and street: steel gates, hedges, neem trees
  for (const z of [1.85, -1.85]) {
    box(0.16, 2.3, 0.16, -11.2, GROUND + 1.15, z, '#23262C', 0.01, 0.5);
    for (let i = 0; i < 9; i++) {
      const bar = box(0.03, 1.9, 0.03, -11.2 - Math.sin(1.1) * i * 0.17, GROUND + 0.98, z - Math.sign(z) * (0.12 + Math.cos(1.1) * i * 0.17), '#23262C', 0.005, 0.5);
      bar.castShadow = true;
    }
    for (const y of [0.18, 1.85]) {
      const rail = box(0.04, 0.05, 1.6, -11.2 - Math.sin(1.1) * 0.7, GROUND + y, z - Math.sign(z) * (0.12 + Math.cos(1.1) * 0.7), '#23262C', 0.005, 0.5);
      rail.rotation.y = Math.sign(z) * (Math.PI / 2 - 1.1);
    }
  }
  for (const z of [1, -1]) {
    put(P.hedge(4.6), -11.2, GROUND, z * 4.55, Math.PI / 2);
    put(P.hedge(5.4), -7.0, GROUND, z * 1.95);
  }
  put(P.tree(5.2), -6.2, GROUND, -6.9);
  put(P.tree(4.4), 3.2, GROUND, -6.6);
  put(P.tree(4.0), 9, GROUND, -6.5, 2);
  put(P.tree(4.5), 20.5, GROUND, -6.6, 0.7);
  put(P.tree(3.6), 30.2, GROUND, -6.9, 2.4);
  box(5.4, 0.03, 2.7, -6.6, GROUND + 0.004, -3.75, '#C9CDD3', 0.01);
  for (let i = 0; i < 2; i++) box(0.08, 0.012, 2.4, -9.2 + i * 5.2, GROUND + 0.022, -3.75, '#FFFFFF', 0.003);
  put(car('#E8202F'), -6.4, GROUND + 0.02, -3.75, Math.PI / 2);


  // Lobby
  // Reception desk, open at the back for whoever sits there
  box(0.06, 0.8, 2.3, 3.12, 0.4, -1.95, C.chalk, 0.01);
  for (const z of [-3.07, -0.83]) box(0.56, 0.8, 0.06, 3.4, 0.4, z, C.chalk, 0.01);
  box(0.66, 0.05, 2.36, 3.4, 0.825, -1.95, C.board, 0.01);
  box(0.03, 0.56, 2.1, 3.08, 0.4, -1.95, C.board, 0.004);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.78), new THREE.MeshBasicMaterial({ map: receptionSign(), transparent: true, toneMapped: false }));
  // On the wall you face as you walk in, behind reception
  sign.scale.setScalar(1.3);
  sign.position.set(ROOM.lobby[1] - WALL / 2 - 0.012, 2.45, -1.6);
  sign.rotation.y = -Math.PI / 2;
  sign.userData.keep = true;
  s.add(sign);
  put(P.bookshelf(1.2), 1.0, 0, back + 0.3);
  put(P.plant(), 0.65, 0, -3.8);
  put(P.plant(), 4.5, 0, 1.55, 1);
  put(P.waterCooler(), 4.4, 0, back + 0.4);
  put(P.wallClock(), 4.2, 2.6, back + WALL / 2 + 0.02);

  // Classroom
  const bx = ROOM.classroom[1];
  box(0.05, 1.49, 4.36, bx - WALL / 2 - 0.02, 1.72, -1.0, '#B9C0C9', 0.012, 0.35);
  box(0.1, 0.03, 4.2, bx - WALL / 2 - 0.08, 0.985, -1.0, '#B9C0C9', 0.008, 0.35);
  put(P.teacherTable(), 13.05, 0, -3.35, -Math.PI / 2);
  for (const x of [6.1, 8.3, 10.6, 12.9]) put(P.windowFrame(1.3, 1.35), x, 1.9, back + WALL / 2 + 0.02);
  put(P.bookshelf(1.2), 5.28, 0, -3.4, Math.PI / 2);

  // Lab
  for (const x of [16.2, 18.9, 21.6]) put(P.windowFrame(1.6, 1.2), x, 2.15, back + WALL / 2 + 0.02);
  put(P.plant(), 23.45, 0, -3.95);
  put(P.stackOfBooks(), 16.95, 0.745, -1.12);

  // Placement room
  put(P.interviewTable(), 30.35, 0, -1.4, -Math.PI / 2);
  put(P.officeChair(), 31.1, 0, -1.4, -Math.PI / 2);
  put(P.visitorChair(), 29.5, 0, -2.95, -0.4);
  put(P.visitorChair(), 24.7, 0, back + 0.5);
  put(P.windowFrame(1.7, 1.45), 30.2, 1.95, back + WALL / 2 + 0.02);
  put(P.plant(), 31.4, 0, -3.9, 2);
  put(P.bookshelf(1.4), 31.65, 0, 1.6, -Math.PI / 2);
  put(P.noticeBoard(2.4, 1.6), 26.6, 1.72, back + WALL / 2 + 0.03);
  put(P.wallClock(), 28.45, 2.5, back + WALL / 2 + 0.02);
  return P.compact(s);
}

/** Two glass doors in navy frames, hinged at the jambs. */
export function buildDoors() {
  const glass = new THREE.MeshStandardMaterial({ color: '#B8CDE2', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.3, depthWrite: false });
  return [1, -1].map((side) => {
    const hinge = new THREE.Group();
    const w = 1.09;
    const frame = (bw: number, h: number, y: number, z: number) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.06, h, bw, 2, 0.008), mat(C.board, { roughness: 0.45 }));
      m.position.set(0, y, z);
      m.castShadow = true;
      hinge.add(m);
    };
    frame(0.07, 2.74, 1.37, -side * 0.035);
    frame(0.07, 2.74, 1.37, -side * (w - 0.035));
    frame(w, 0.08, 0.04, -side * (w / 2));
    frame(w, 0.08, 2.7, -side * (w / 2));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, 2.58), glass);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(0, 1.37, -side * (w / 2));
    hinge.add(pane);
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.9, 10), mat('#C9CED6', { roughness: 0.25, metalness: 0.9 }));
    pull.position.set(-0.07, 1.2, -side * (w - 0.16));
    hinge.add(pull);
    hinge.position.set(-0.06, 0.015, side * 1.1);
    return { hinge, side };
  });
}

/** A small modern hatchback, about 3.9 m long, facing +z. */
export function car(paint: string) {
  const g = new THREE.Group();
  const body = mat(paint, { roughness: 0.28, metalness: 0.35 });
  const glass = mat('#0E131B', { roughness: 0.18, metalness: 0.15 });
  const black = mat('#17181C', { roughness: 0.8 });
  const rb = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, r = 0.08) => {
    const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  rb(1.72, 0.62, 3.9, 0, 0.56, 0, body, 0.16);
  rb(1.42, 0.52, 2.0, 0, 1.1, -0.3, glass, 0.2);
  rb(1.36, 0.06, 1.7, 0, 1.38, -0.35, body, 0.03);
  for (const x of [-0.76, 0.76]) rb(0.03, 0.5, 0.08, x, 1.12, 0.68, body, 0.01);
  rb(1.76, 0.2, 0.2, 0, 0.32, 1.9, black, 0.06);
  rb(1.76, 0.2, 0.2, 0, 0.32, -1.9, black, 0.06);
  const lamp = (x: number, z: number, color: string) => {
    const l = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.1, 0.05, 2, 0.02), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    l.position.set(x, 0.72, z);
    g.add(l);
  };
  for (const x of [-0.6, 0.6]) {
    lamp(x, 1.95, '#F7F3E4');
    lamp(x, -1.95, '#D3202C');
  }
  rb(0.5, 0.12, 0.02, 0, 0.42, 2.01, mat('#FFFFFF', { roughness: 0.5 }), 0.01);
  const tyre = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 24);
  const rim = new THREE.CylinderGeometry(0.2, 0.2, 0.24, 18);
  for (const x of [-0.78, 0.78])
    for (const z of [-1.25, 1.25]) {
      const t = new THREE.Mesh(tyre, black);
      t.rotation.z = Math.PI / 2;
      t.position.set(x, 0.32, z);
      t.castShadow = true;
      const r = new THREE.Mesh(rim, mat('#B8BEC8', { roughness: 0.3, metalness: 0.8 }));
      r.rotation.z = Math.PI / 2;
      r.position.set(x, 0.32, z);
      g.add(t, r);
    }
  return g;
}

/** Front wall and roof of the bungalow. They hide while the camera is inside, so they have their own materials. */
export function buildShell() {
  const g = new THREE.Group();
  const materials: THREE.MeshStandardMaterial[] = [];
  const own = new Map<string, THREE.MeshStandardMaterial>();
  const m = (color: string, rough = 0.85, metal = 0) => {
    const k = color + rough;
    if (!own.has(k)) {
      const x = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      own.set(k, x);
      materials.push(x);
    }
    return own.get(k)!;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, r = 0.01, rough = 0.85) => {
    const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m(color, rough));
    o.position.set(x, y, z);
    o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const [len, H, back, front] = [ROOM.placement[1], ROOM.height, ROOM.back, ROOM.front];
  const depth = front - back;
  const z = front - WALL / 2;
  // Windows, a run of them per room, kept clear of the partitions
  const wins: [number, number][] = [[2.6, 2.4], [7.0, 2.0], [9.75, 2.0], [12.5, 2.0], [16.9, 2.0], [19.25, 2.0], [21.6, 2.0], [26.4, 2.0], [29.4, 2.4]];
  const sill = 0.85;
  const head = 2.55;
  box(len, sill, WALL, len / 2, sill / 2, z, C.chalk, 0.0005);
  box(len, H - head, WALL, len / 2, (H + head) / 2, z, C.chalk, 0.0005);
  let x0 = 0;
  for (const [cx, w] of [...wins, [len + 1, 2] as [number, number]]) {
    const a = Math.min(cx - w / 2, len);
    if (a > x0) box(a - x0, head - sill, WALL, (x0 + a) / 2, (sill + head) / 2, z, C.chalk, 0.0005);
    x0 = cx + w / 2;
  }
  const glass = new THREE.MeshStandardMaterial({ color: '#B4CBE2', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.32, depthWrite: false });
  materials.push(glass);
  for (const [cx, w] of wins) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, head - sill), glass);
    pane.position.set(cx, (sill + head) / 2, front + 0.002);
    g.add(pane);
    box(w + 0.08, 0.07, 0.09, cx, sill, front + 0.02, C.board, 0.005);
    box(w + 0.08, 0.07, 0.09, cx, head, front + 0.02, C.board, 0.005);
    for (const dx of [-w / 2, 0, w / 2]) box(0.06, head - sill, 0.08, cx + dx, (sill + head) / 2, front + 0.02, C.board, 0.005);
    box(w + 0.3, 0.05, 0.22, cx, sill - 0.03, front + 0.1, '#D8DCE2', 0.01);
  }
  // A dark plinth band and navy pilasters where the rooms meet, so the long front has a rhythm
  box(len, 0.42, 0.06, len / 2, 0.21, front + 0.03, '#2A2D34', 0.005);
  for (const px of [ROOM.lobby[1], ROOM.classroom[1], ROOM.lab[1], len - 0.2]) box(0.4, H, 0.3, px, H / 2, front + 0.1, C.board, 0.01);
  // Roof slab, a navy fascia with the name, and a white parapet
  box(len + 0.2, 0.24, depth + 0.2, len / 2, H + 0.12, 0, '#E9ECF0', 0.01);
  box(len + 0.3, 0.8, 0.22, len / 2, H + 0.4, front + 0.08, C.board, 0.01);
  box(0.22, 0.8, depth + 0.3, len + 0.08, H + 0.4, 0, C.board, 0.01);
  box(len + 0.3, 0.8, 0.22, len / 2, H + 0.4, back - 0.08, C.board, 0.01);
  box(len + 0.34, 0.1, 0.3, len / 2, H + 0.85, front + 0.08, C.chalk, 0.01);
  box(0.3, 0.1, depth + 0.34, len + 0.08, H + 0.85, 0, C.chalk, 0.01);
  box(len + 0.34, 0.1, 0.3, len / 2, H + 0.85, back - 0.08, C.chalk, 0.01);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.7), new THREE.MeshBasicMaterial({ map: groundSign(), toneMapped: false, transparent: true }));
  sign.position.set(16, H + 0.4, front + 0.2);
  g.add(sign);
  // On the roof: a black water tank and a row of solar panels
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 28), m('#1B1D22', 0.6));
  tank.position.set(29.5, H + 0.84, -2.6);
  g.add(tank);
  for (let i = 0; i < 6; i++) {
    const p = box(1.9, 0.05, 1.05, 8.5 + i * 2.1, H + 0.6, -1.6, '#1F3A6B', 0.005, 0.25);
    p.rotation.x = -0.32;
  }
  const out = P.compact(g);
  /** 1 shows the whole bungalow; 0 takes the front wall and roof away. */
  const set = (v: number) => {
    out.visible = v > 0.001;
    for (const x of materials) {
      const t = v < 0.999;
      if (x.userData.base === undefined) x.userData.base = x.transparent ? x.opacity : 1;
      if (x !== glass && x.transparent !== t) {
        x.transparent = t;
        x.depthWrite = !t;
        x.needsUpdate = true;
      }
      x.opacity = (x.userData.base as number) * v;
    }
    (sign.material as THREE.MeshBasicMaterial).opacity = v;
  };
  return { group: out, set };
}
