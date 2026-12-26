import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { C } from '../palette';
import { DESK, GROUND, LEGS, PANEL, ROOM, SEAT, T, WIDE, groundAt } from '../story/timeline';
import { clamp01, lerp, lerpAngle, linear, ramp, sampleKeys, smooth } from '../story/math';
import { mix, sitting, standing, walking, type Pose } from './figure';
import { CLASSMATES, Person, type Cast } from './people';
import { buildBuilding, buildDoors, buildShell } from './building';
import { whiteboard, letter, monitor, otherScreen, shortlist } from './surfaces';
import * as P from './props';

const E = Math.PI / 2;

/** Phones open and close on the building seen from nearly head-on, so all of it fits a tall frame. */
const PHONE_FRONT = { pos: [-26.5, 6.8, 10.6] as const, look: [3.4, 1.4, 0] as const };

/** Light through the day: [p, sun colour, sun power, sun offset, sky, ground bounce, ambient, backdrop] */
const DAY: { p: number; sun: string; power: number; dir: [number, number, number]; sky: string; bounce: string; amb: number; back: string; lamp: number }[] = [
  { p: 0, sun: '#FFE2B8', power: 3.1, dir: [-13, 14, 11], sky: '#DCE6E6', bounce: '#B9AE92', amb: 1.15, back: '#CFDDEC', lamp: 0 },
  { p: 0.2, sun: '#FFF0D8', power: 3.1, dir: [-7, 13, 11], sky: '#E6EBE6', bounce: '#C4B899', amb: 1.25, back: '#D5E2EE', lamp: 0 },
  { p: 0.4, sun: '#FFF8EA', power: 3.0, dir: [2, 15, 10], sky: '#EDF0EA', bounce: '#CBBFA0', amb: 1.3, back: '#DAE5F0', lamp: 0 },
  { p: 0.5, sun: '#FFDCA8', power: 2.3, dir: [9, 8, 10], sky: '#C9D2CF', bounce: '#A8987A', amb: 0.95, back: '#B7C4D6', lamp: 0.2 },
  { p: 0.58, sun: '#8FA9B8', power: 0.85, dir: [8, 9, 9], sky: '#6E8A8C', bounce: '#4A4A3C', amb: 0.75, back: '#22345C', lamp: 1 },
  { p: 0.69, sun: '#8FA9B8', power: 0.8, dir: [6, 9, 9], sky: '#6E8A8C', bounce: '#4A4A3C', amb: 0.75, back: '#1E2F55', lamp: 1 },
  { p: 0.77, sun: '#FFD79C', power: 2.7, dir: [-6, 8, 11], sky: '#D8DCD2', bounce: '#B79F74', amb: 1.0, back: '#D8DCE3', lamp: 0.1 },
  { p: 1, sun: '#FFD296', power: 3.3, dir: [-12, 9, 12], sky: '#E3DFD0', bounce: '#BFA67A', amb: 1.1, back: '#E5E2DA', lamp: 0.15 },
];

/** A two-seat desk with a laptop at each seat. Sitters at x = -0.35 and 0.35, facing +z. */
function classDesk(screens: (THREE.Texture | null)[]) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.035, 0.62, 2, 0.01), P.mat('#E8E2D6', { roughness: 0.6 }));
  top.position.set(0, 0.74, 0.63);
  g.add(top);
  const steel = P.mat('#4A505A', { roughness: 0.45, metalness: 0.6 });
  for (const x of [-0.66, 0.66]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), steel);
    leg.position.set(x, 0.36, 0.63);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.56), steel);
    foot.position.set(x, 0.015, 0.63);
    g.add(leg, foot);
  }
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 0.02), P.mat(C.board, { roughness: 0.7 }));
  modesty.position.set(0, 0.52, 0.92);
  g.add(modesty);
  screens.forEach((map, i) => {
    if (!map) return;
    const x = i ? 0.35 : -0.35;
    const shell = P.mat('#9EA4AE', { roughness: 0.35, metalness: 0.65 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.018, 0.23, 2, 0.006), shell);
    base.position.set(x, 0.767, 0.5);
    const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.1), P.mat('#2A2E35', { roughness: 0.8 }));
    keys.rotation.x = -Math.PI / 2;
    keys.position.set(x, 0.777, 0.53);
    const hinge = new THREE.Group();
    hinge.position.set(x, 0.776, 0.615);
    hinge.rotation.x = -0.24;
    const lid = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.22, 0.012, 2, 0.005), shell);
    lid.position.set(0, 0.11, 0.006);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    screen.rotation.y = Math.PI;
    screen.position.set(0, 0.112, -0.001);
    screen.userData.keep = true;
    hinge.add(lid, screen);
    g.add(base, keys, hinge);
  });
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  // Pulled in toward the sitter so elbows bend at the keyboard
  g.position.z = -0.14;
  const out = new THREE.Group();
  out.add(g);
  return out;
}

export class Director {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, 1, 0.12, 140);
  private sun = new THREE.DirectionalLight('#fff', 3);
  private sky = new THREE.HemisphereLight('#fff', '#ccc', 1);
  private lamp = new THREE.PointLight('#FFD9A0', 0, 14, 1.6);
  private glow = new THREE.PointLight('#BFE3D2', 0, 2.6, 1.8);
  private shell = buildShell();
  private host!: { root: THREE.Object3D; head: THREE.Object3D; rest: THREE.Quaternion };
  private student: Person;
  private teacher: Person;
  private panel: Person;
  private crowd: { head: THREE.Object3D; rest: THREE.Quaternion; seed: number; lab: boolean }[] = [];
  private doors = buildDoors();
  private board = whiteboard();
  private screen = monitor();
  private list = shortlist();
  private pointer = new THREE.Group();
  private bagOnFloor = new THREE.Group();
  private pin = new THREE.Group();
  private paper: THREE.Mesh;
  private pendants: THREE.MeshStandardMaterial[] = [];
  private paths = LEGS.map((l) => {
    const c = new THREE.CatmullRomCurve3(l.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    c.arcLengthDivisions = 400;
    return { ...l, curve: c, length: c.getLength() };
  });
  private keys = { t: WIDE.map((k) => k.p), v: WIDE.map((k) => [...k.pos, ...k.look, k.fov]) };
  private out: number[] = [];
  private look = new THREE.Vector3();
  private at = new THREE.Vector3();
  private tan = new THREE.Vector3();
  private quat = new THREE.Quaternion();
  private euler = new THREE.Euler();
  private c1 = new THREE.Color();
  private c2 = new THREE.Color();

  constructor(private cast: Cast) {
    const { scene } = this;
    scene.background = new THREE.Color(DAY[0].back);
    scene.fog = new THREE.Fog(DAY[0].back, 80, 220);
    scene.add(this.sky, this.sun, this.sun.target, this.lamp, this.glow);
    this.sun.castShadow = true;
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    this.sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.045;
    this.sun.shadow.radius = 4;

    // The table the model stands on
    const table = new THREE.Mesh(new THREE.CircleGeometry(150, 48), new THREE.ShadowMaterial({ opacity: 0.16 }));
    table.rotation.x = -Math.PI / 2;
    table.position.y = GROUND - 0.6;
    table.receiveShadow = true;
    scene.add(table, buildBuilding(), this.shell.group);
    this.doors.forEach((d) => scene.add(d.hinge));

    const plane = (w: number, h: number, map: THREE.Texture, lit = true) =>
      new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        lit ? new THREE.MeshStandardMaterial({ map, roughness: 0.92 }) : new THREE.MeshBasicMaterial({ map, toneMapped: false }),
      );
    const board = plane(4.2, 1.35, this.board.texture);
    board.position.set(ROOM.classroom[1] - 0.128, 1.72, -1.0);
    board.rotation.y = -E;
    board.receiveShadow = true;
    const list = plane(0.86, 1.02, this.list.texture);
    list.position.set(26.6, 1.7, ROOM.back + 0.158);
    list.receiveShadow = true;
    scene.add(board, list);

    // Pin that lands on the student's row
    const brass = P.mat(C.brass, { roughness: 0.38, metalness: 0.75 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), brass);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05), brass);
    stem.rotation.x = E;
    stem.position.z = -0.03;
    this.pin.add(head, stem);
    head.castShadow = true;
    scene.add(this.pin);

    const screens = [11, 12, 13].map((s) => otherScreen(s).texture);
    // Desks, laptops and classmates. The student's seat is the front row, aisle side.
    const rows = [6.9, SEAT[0] - 1.75, SEAT[0]];
    const cols = [-3.0, -1.1, 0.8];
    const statics = new THREE.Group();
    let seed = 1;
    rows.forEach((x, r) =>
      cols.forEach((z, c) => {
        const sat = [0, 1].map((k) => (r === 2 && c === 2 && k === 1) || !(r === 0 && (c + k) % 2 === 0));
        const d = classDesk(sat.map((on, k) => (on ? screens[(r + c + k) % 3] : null)));
        d.position.set(x, 0, z);
        d.rotation.y = E;
        statics.add(d);
        [-0.35, 0.35].forEach((dz, k) => {
          const ch = P.officeChair();
          ch.position.set(x - 0.03, 0, z + dz);
          ch.rotation.y = E;
          statics.add(ch);
          const mine = r === 2 && c === 2 && k === 1;
          seed++;
          if (mine || !sat[k]) return;
          this.classmate(seed, x, z + dz, E, false);
        });
      }),
    );
    // Lab: two rows facing the back wall
    [-3.1, DESK[1]].forEach((z, r) =>
      [15.8, DESK[0], 20.6, 22.6].forEach((x, i) => {
        const mine = r === 1 && i === 1;
        const d = P.labDesk();
        d.position.set(x, 0, z);
        d.rotation.y = Math.PI;
        const s = d.getObjectByName('screen') as THREE.Mesh | undefined;
        if (s) s.material = new THREE.MeshBasicMaterial({ map: mine ? this.screen.texture : screens[(i + r) % 3], toneMapped: false });
        scene.add(d);
        const ch = P.officeChair();
        ch.position.set(x, 0, z + 0.04);
        ch.rotation.y = Math.PI;
        statics.add(ch);
        seed++;
        if (!mine && !(r === 1 && i === 2) && !(r === 0 && i === 3)) this.classmate(seed, x, z, Math.PI, true);
      }),
    );
    scene.add(P.compact(statics));

    // Pendant lamps over the lab, fans in the classroom
    for (const [x, z] of [[17, 0.2], [20.6, 0.2], [17, -2.7], [20.6, -2.7]]) {
      const l = P.pendantLamp();
      l.position.set(x, 3.25, z);
      scene.add(l);
      const bulb = l.getObjectByName('bulb') as THREE.Mesh | undefined;
      if (bulb) {
        const m = bulb.material as THREE.MeshStandardMaterial;
        m.emissive.set('#FFD08A');
        this.pendants.push(m);
      }
    }

    this.student = new Person(cast.student, { backpack: '#22314F' });
    this.teacher = new Person(cast.teacher, { glasses: true });
    this.panel = new Person(cast.panel);
    scene.add(this.student.root, this.teacher.root, this.panel.root);

    // Reception: sits facing the entrance, and turns to follow whoever walks in
    const host = new Person(cast.reception, { dupatta: ['#F6C445', '#C2255C'] });
    host.apply({ ...sitting(0.85, 0.3), lean: 0.07, lh: [0.09, 0.885, 0.32], rh: [-0.11, 0.885, 0.28] });
    host.root.position.set(3.88, 0, -1.75);
    host.root.rotation.y = -E;
    const seat = P.officeChair();
    seat.position.set(3.93, 0, -1.75);
    seat.rotation.y = -E;
    scene.add(host.root, seat);
    this.host = { root: host.root, head: host.head(), rest: host.head().quaternion.clone() };

    // Teacher's wooden pointer, held in the right hand
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 10), P.mat(C.board, { roughness: 0.4 }));
    stick.position.y = 0.05;
    stick.castShadow = true;
    this.pointer.add(stick);
    scene.add(this.pointer);

    // Bag set down beside the bench or desk while seated
    const bag = this.student.backpack!.clone(true);
    bag.position.set(0, 0.33, 0.42);
    this.bagOnFloor.add(bag);
    scene.add(this.bagOnFloor);

    this.paper = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), new THREE.MeshStandardMaterial({ map: letter().texture, roughness: 0.9, side: THREE.DoubleSide }));
    this.paper.castShadow = true;
    scene.add(this.paper);
  }

  private classmate(seed: number, x: number, z: number, heading: number, lab: boolean) {
    const f = new Person(this.cast[CLASSMATES[seed % CLASSMATES.length]]);
    const pose = lab ? sitting(0.77, 0.36) : sitting(0.775, 0.38);
    if (!lab) {
      pose.lean = 0.08 + (seed % 3) * 0.04;
      if (seed % 4 === 1) Object.assign(pose, { rh: [-0.07, 1.02, 0.3], headTilt: -0.08 });
    }
    f.apply(pose);
    f.root.position.set(x, 0, z);
    f.root.rotation.y = heading;
    this.scene.add(f.root);
    const head = f.head();
    this.crowd.push({ head, rest: head.quaternion.clone(), seed, lab });
  }

  /** Where the student is, and how they hold themselves. */
  private studentAt(p: number) {
    const s = this.student;
    let i = 0;
    while (i < this.paths.length - 1 && p >= this.paths[i + 1].from) i++;
    const leg = this.paths[i];
    const t = linear(p, leg.from, leg.to);
    // Ease out of and into each stop, with a steady stride between
    const e = 0.12;
    const u = t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - ((1 - t) * (1 - t)) / (2 * e) : t - e / 2;
    const k = u / (1 - e);
    const at = leg.curve.getPointAt(k, this.at);
    const tan = leg.curve.getTangentAt(clamp01(k), this.tan);
    let heading = Math.atan2(tan.x, tan.z);
    if (leg.startHeading !== undefined) heading = lerpAngle(leg.startHeading, heading, smooth((k * leg.length) / 0.55));
    heading = lerpAngle(heading, leg.endHeading, smooth(1 - ((1 - k) * leg.length) / 0.75));
    const amount = smooth(Math.min(t, 1 - t) / 0.07);
    const dx = Math.sin(heading);
    const y = groundAt(at.x - 0.12) * 0.5 + groundAt(at.x + 0.12) * 0.5;
    s.root.position.set(at.x, y, at.z);
    s.root.rotation.y = heading;
    let pose = walking(k * leg.length, amount, (z) => groundAt(at.x + dx * z) - y);
    let sat = 0;

    if (i === 0) {
      sat = ramp(p, T.reachSeat, T.seated);
      const seat = sitting(0.775, 0.38);
      // Listening, then writing notes
      const write = ramp(p, 0.395, 0.41);
      seat.rh = [-0.1 + Math.sin(p * 900) * 0.018 * write, 0.815, 0.44 + Math.cos(p * 610) * 0.008 * write];
      seat.headYaw = 0.32 * (1 - write);
      seat.headPitch = lerp(-0.1, 0.3, write) - 0.36 * ramp(p, 0.425, 0.44);
      seat.lean = lerp(0.1, 0.2, write);
      pose = mix(pose, seat, sat);
    } else if (i === 1) {
      if (p < T.classStands[1] + 0.02) pose = mix(sitting(0.775, 0.38), pose, ramp(p, T.classStands[1] - 0.015, T.classStands[1] + 0.006));
      sat = p < 0.52 ? 1 - ramp(p, T.classStands[1] - 0.015, T.classStands[1] + 0.006) : ramp(p, T.reachDesk, T.deskSeated);
      if (p > 0.52) {
        const typing = sitting(0.77, 0.36);
        const on = ramp(p, T.typing[0], T.typing[0] + 0.005) * (1 - ramp(p, T.codeRuns - 0.005, T.codeRuns + 0.004));
        const key = (o: number) => Math.abs(Math.sin(p * 1500 + o)) * 0.022 * on;
        typing.lh = [0.13, 0.822 + key(0), 0.42];
        typing.rh = [-0.13, 0.822 + key(1.7), 0.42];
        typing.headPitch = 0.02;
        typing.lean = 0.15 - 0.1 * ramp(p, T.codeRuns, T.codeRuns + 0.012);
        typing.headYaw = 0.55 * ramp(p, T.codeRuns + 0.022, T.codeRuns + 0.032); // looks up at the teacher when it runs
        typing.headPitch -= 0.28 * ramp(p, T.codeRuns + 0.022, T.codeRuns + 0.032);
        pose = mix(pose, typing, sat);
      }
    } else if (i === 2) {
      const up = ramp(p, T.labStands[1] - 0.012, T.labStands[1] + 0.006);
      sat = 1 - up;
      pose = mix(sitting(0.77, 0.36), pose, up);
      const look = ramp(p, T.reachBoard - 0.004, T.reachBoard + 0.01);
      pose.headYaw = -0.3 * look;
      pose.headPitch -= 0.06 * look;
      // Points at the name once it is pinned
      const point = ramp(p, T.pinned[1], T.pinned[1] + 0.008) * (1 - ramp(p, T.leaveBoard - 0.012, T.leaveBoard));
      if (point) pose = mix(pose, { ...pose, rh: s.toLocal(26.42, 1.5, -3.25), twist: -0.15 }, point);
    } else {
      const [a, b, c, d] = T.handshake;
      const shake = ramp(p, a, b) * (1 - ramp(p, c, d));
      const bob = Math.sin((p - b) * 700) * 0.022 * ramp(p, b, b + 0.003) * (1 - ramp(p, c - 0.003, c));
      const mid = (PANEL[0] + 29.4) / 2;
      const hand = s.toLocal(mid - 0.085, 1.02 + bob, PANEL[1] + 0.012);
      pose = mix(pose, { ...pose, rh: hand, lean: 0.1, headPitch: -0.02 }, shake);
      // Turns to us and lifts the letter
      const turn = ramp(p, d - 0.004, T.letterUp[0] + 0.008);
      s.root.rotation.y = lerpAngle(E, 0.12, turn);
      const lift = ramp(p, ...T.letterUp);
      pose = mix(pose, { ...pose, rh: [-0.3, 1.56, 0.26], lh: [0.25, 0.86, 0.1], headPitch: -0.06, headYaw: -0.12, lean: -0.03 }, lift);
    }
    s.apply(pose);

    // Bag on the back while walking, on the floor while seated
    s.backpack!.visible = sat < 0.5 && i < 3;
    this.bagOnFloor.visible = sat >= 0.5;
    if (i === 0 || (i === 1 && p < 0.52)) {
      this.bagOnFloor.position.set(SEAT[0] - 0.02, 0.03, SEAT[1] + 0.62);
      this.bagOnFloor.rotation.y = 0.5;
    } else {
      this.bagOnFloor.position.set(DESK[0] + 0.72, 0.03, DESK[1] + 0.1);
      this.bagOnFloor.rotation.y = -0.4;
    }
    this.paper.visible = p > T.letterUp[0] - 0.002;
    if (this.paper.visible) {
      s.palm('R', this.paper.position);
      this.paper.position.y += 0.1;
      this.paper.position.z += 0.035;
      this.paper.rotation.set(-0.08, 0.05, 0.05);
    }
  }

  private teacherAt(p: number) {
    const f = this.teacher;
    let pose: Pose = standing();
    this.pointer.visible = p < 0.52;
    if (p < 0.52) {
      f.root.position.set(13.45, 0, 1.0);
      const lesson = linear(p, ...T.lesson);
      // Points at each line as it appears, turning back to the class between ideas
      const toClass = Math.max(ramp(p, 0.4, 0.415), 0) * 0.9;
      f.root.rotation.y = lerpAngle(E + 1.0, -E + 0.15, 0.28 + toClass * 0.62);
      const line = clamp01(lesson / 0.62);
      const [tx, ty, tz] = [14.35, lerp(2.2, 1.35, line), lerp(-0.9, -0.55, Math.sin(line * 20) * 0.5 + 0.5)];
      const reach = f.toLocal(14.18, lerp(2.15, 1.4, line) - 0.06, lerp(-1.2, -0.6, Math.sin(line * 20) * 0.5 + 0.5));
      pose = mix(pose, { ...pose, rh: reach, lean: 0.04, twist: -0.12, headYaw: -0.25, headPitch: -0.02 }, 1 - toClass);
      const open = Math.sin(p * 260) * 0.05;
      pose = mix(pose, { ...pose, lh: [0.3, 1.08 + open, 0.32], rh: [-0.3, 1.0 - open, 0.26], headYaw: 0.1 }, toClass);
      f.apply(pose);
      const grip = f.palm('R');
      this.pointer.position.copy(grip);
      const aimAt = new THREE.Vector3(tx, ty, tz).sub(grip).normalize();
      const rest = new THREE.Vector3(-0.35, 0.75, 0.3).normalize();
      this.pointer.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aimAt.lerp(rest, toClass).normalize());
      return;
    }
    // Lab: stands at the student's left, leans in to point at the screen, then straightens, pleased
    f.root.position.set(DESK[0] - 0.92, 0, DESK[1] - 0.12);
    f.root.rotation.y = Math.PI - 0.75;
    const lean = ramp(p, 0.605, 0.622) * (1 - ramp(p, 0.664, 0.676));
    const tap = Math.sin(p * 420) * 0.015;
    pose.lh = [0.12, 1.02, 0.17];
    pose.rh = [-0.12, 1.0, 0.19];
    pose.headYaw = -0.35;
    pose.headPitch = 0.22;
    const point = f.toLocal(DESK[0] - 0.36, 1.2 + tap, DESK[1] - 0.52);
    pose = mix(pose, { ...pose, rh: point, lean: 0.36, hipZ: -0.05, headPitch: 0.1, lh: [0.24, 0.84, 0.16] }, lean);
    f.apply(pose);
  }

  private panelAt(p: number) {
    const f = this.panel;
    f.root.position.set(29.4, 0, PANEL[1]);
    f.root.rotation.y = -E;
    const [a, b, c, d] = T.handshake;
    const shake = ramp(p, a, b) * (1 - ramp(p, c, d));
    const bob = Math.sin((p - b) * 700) * 0.022 * ramp(p, b, b + 0.003) * (1 - ramp(p, c - 0.003, c));
    const mid = (PANEL[0] + 29.4) / 2;
    let pose = standing();
    pose.lh = [0.14, 1.0, 0.2];
    pose.rh = [-0.12, 0.98, 0.21];
    pose = mix(pose, { ...pose, rh: f.toLocal(mid + 0.085, 1.02 + bob, PANEL[1] - 0.012), lh: [0.26, 0.82, 0.06], lean: 0.08 }, shake);
    const after = ramp(p, d, d + 0.012);
    // Applause
    const clap = Math.abs(Math.sin(p * 620)) * 0.07;
    pose = mix(pose, { ...pose, lh: [0.05 + clap, 1.16, 0.27], rh: [-0.05 - clap, 1.16, 0.27], headYaw: 0.1 }, after);
    f.apply(pose);
  }

  private light(p: number, focus: THREE.Vector3) {
    let i = 0;
    while (i < DAY.length - 2 && p > DAY[i + 1].p) i++;
    const a = DAY[i];
    const b = DAY[i + 1];
    const t = ramp(p, a.p, b.p);
    const col = (x: string, y: string) => this.c1.set(x).lerp(this.c2.set(y), t);
    this.sun.color.copy(col(a.sun, b.sun));
    this.sun.intensity = lerp(a.power, b.power, t);
    this.sky.color.copy(col(a.sky, b.sky));
    this.sky.groundColor.copy(col(a.bounce, b.bounce));
    this.sky.intensity = lerp(a.amb, b.amb, t);
    (this.scene.background as THREE.Color).copy(col(a.back, b.back));
    (this.scene.fog as THREE.Fog).color.copy(this.scene.background as THREE.Color);
    const lamp = lerp(a.lamp, b.lamp, t);
    this.lamp.position.set(19, 2.75, 0.4);
    this.lamp.intensity = lamp * 17;
    this.glow.position.set(DESK[0], 1.2, DESK[1] - 0.5);
    this.glow.intensity = lamp * 1.5;
    this.pendants.forEach((m) => (m.emissiveIntensity = lamp * 2.6));

    // Fit the one shadow map to what the camera sees; snap so shadows do not shimmer
    const wide = Math.max(1 - ramp(p, 0.05, 0.11), ramp(p, 0.945, 0.985));
    const r = lerp(8.5, 25, wide);
    const cx = Math.round(lerp(focus.x, 11, wide) * 2) / 2;
    const cz = Math.round(lerp(focus.z, 0, wide) * 2) / 2;
    const cam = this.sun.shadow.camera;
    const size = Math.round(r * 2) / 2;
    if (cam.right !== size) {
      cam.left = cam.bottom = -size;
      cam.right = cam.top = size;
      cam.near = 1;
      cam.far = 90;
      cam.updateProjectionMatrix();
    }
    this.sun.target.position.set(cx, 0, cz);
    this.sun.position.set(lerp(a.dir[0], b.dir[0], t), lerp(a.dir[1], b.dir[1], t), lerp(a.dir[2], b.dir[2], t)).normalize().multiplyScalar(42).add(this.sun.target.position);
  }

  update(p: number, width: number, height: number) {
    this.studentAt(p);
    // The bungalow is whole from outside; its front wall and roof lift away once you are in
    this.shell.set(clamp01(1 - ramp(p, 0.125, 0.155) + ramp(p, 0.962, 0.988)));
    const portrait = clamp01((1.25 - width / height) / 0.6);
    const o = sampleKeys(this.keys.t, this.keys.v, p, this.out);
    const cam = this.camera;
    const look = this.look.set(o[3], o[4], o[5]);
    cam.position.set(o[0], o[1], o[2]);
    // Portrait: stand further back along the same line, and open the lens a little
    const wide = Math.max(1 - ramp(p, 0.03, 0.1), ramp(p, 0.945, 0.985));
    cam.position.sub(look).multiplyScalar(1 + portrait * lerp(0.14, 0.75, wide)).add(look);
    const open = portrait * (1 - smooth(ramp(p, 0.02, 0.095)));
    if (portrait) {
      // A narrow frame cannot hold two rooms, so follow the student between them
      const between = ramp(p, 0.465, 0.485) * (1 - ramp(p, 0.54, 0.57)) + ramp(p, 0.712, 0.728) * (1 - ramp(p, 0.76, 0.785));
      const dx = portrait * between * (this.student.root.position.x - look.x);
      look.x += dx;
      cam.position.x += dx;
      // The row of rooms is too wide for a phone, so the film ends back on the building's front
      const front = Math.max(open, portrait * smooth(ramp(p, 0.955, 0.995)));
      if (front > 0) {
        cam.position.lerp(this.at.set(...PHONE_FRONT.pos), front);
        look.lerp(this.tan.set(...PHONE_FRONT.look), front);
      }
      // Keep the reception desk in frame while they walk in
      const desk = portrait * ramp(p, 0.13, 0.155) * (1 - ramp(p, 0.19, 0.215));
      look.z -= 0.75 * desk;
    }
    if (portrait) cam.position.y = Math.max(cam.position.y, 0.6);
    cam.fov = o[6] + portrait * lerp(17, 14, wide);
    cam.aspect = width / height;
    // Slide the picture away from the caption without changing perspective
    const quiet = 1 - ramp(p, 0.955, 0.985);
    const heroShift = 1 - ramp(p, 0.045, 0.08);
    const labSide = ramp(p, 0.52, 0.57) * (1 - ramp(p, 0.695, 0.725)) + ramp(p, 0.75, 0.785) * (1 - ramp(p, 0.855, 0.88));
    const passing = ramp(p, 0.455, 0.49) * (1 - ramp(p, 0.52, 0.57)) + ramp(p, 0.695, 0.725) * (1 - ramp(p, 0.75, 0.785));
    const sx = (1 - portrait) * quiet * lerp(lerp(-0.11, 0.13, labSide), 0, passing) - (1 - portrait) * heroShift * 0.3;
    const sy = portrait * (0.15 * quiet + 0.06 * open) - (1 - portrait) * heroShift * 0.02;
    cam.setViewOffset(width, height, sx * width, sy * height, width, height);
    cam.lookAt(look);
    cam.updateProjectionMatrix();

    const ajar = ramp(p, ...T.doorsOpen);
    this.doors.forEach(({ hinge, side }) => (hinge.rotation.y = side * ajar * 1.72));
    this.board.draw(linear(p, ...T.lesson));
    this.screen.draw(p < T.codeRuns - 0.02 ? linear(p, T.typing[0], T.codeRuns - 0.02) * 0.72 : 0.72 + linear(p, T.codeRuns - 0.02, T.codeRuns + 0.02) * 0.28);
    this.list.draw(ramp(p, T.pinned[1] - 0.008, T.pinned[1] + 0.006));

    this.teacherAt(p);
    this.panelAt(p);

    const drop = ramp(p, ...T.pinned);
    this.pin.visible = drop > 0;
    this.pin.position.set(26.6 + 0.33, 1.605 + (1 - drop) * 0.25, ROOM.back + 0.21 + (1 - drop) * 0.8);

    const { root, head: face, rest: ahead } = this.host;
    const to = this.student.root.position;
    const turn = Math.atan2(to.z - root.position.z, root.position.x - to.x);
    face.quaternion.copy(ahead).multiply(this.quat.setFromEuler(this.euler.set(0.02, Math.max(-0.9, Math.min(0.9, turn)), 0)));

    // Classmates follow the teacher, and glance up as the student arrives
    const glance = ramp(p, 0.285, 0.3) * (1 - ramp(p, 0.325, 0.345));
    for (const { head, rest, seed, lab } of this.crowd) {
      const own = Math.sin(seed * 12.9 + p * 34) * 0.16;
      const yaw = lab ? own * 0.6 : own - glance * (0.45 + (seed % 3) * 0.16);
      const pitch = lab ? 0.02 : Math.sin(seed * 5.1 + p * 22) > 0.35 ? 0.24 : -0.05;
      head.quaternion.copy(rest).multiply(this.quat.setFromEuler(this.euler.set(pitch, yaw, 0)));
    }
    this.light(p, look);
  }
}
