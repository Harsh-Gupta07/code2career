/**
 * The whole film, as a function of one scroll progress value p in [0, 1].
 * World: metres, y up. The student travels along +x; the building is open on its +z side.
 */
export const T = {
  setOff: 0.03,
  doorsOpen: [0.105, 0.15],
  reachSeat: 0.315,
  seated: 0.335,
  lesson: [0.27, 0.45],
  classStands: [0.455, 0.475],
  reachDesk: 0.565,
  deskSeated: 0.585,
  typing: [0.585, 0.69],
  codeRuns: 0.655,
  labStands: [0.695, 0.712],
  reachBoard: 0.79,
  pinned: [0.8, 0.825],
  leaveBoard: 0.85,
  reachPanel: 0.88,
  handshake: [0.882, 0.9, 0.918, 0.928],
  letterUp: [0.925, 0.945],
} as const;

export const ROOM = {
  lobby: [0, 5],
  classroom: [5, 14.5],
  lab: [14.5, 24],
  placement: [24, 32],
  back: -4.5,
  front: 4.5,
  height: 3.3,
  lane: 2.9,
} as const;

/** Where the student sits or stands: [x, z]. */
export const SEAT: [number, number] = [10.4, 1.15];
export const DESK: [number, number] = [18.2, -0.4];
export const LIST: [number, number] = [26.05, -2.75];
export const PANEL: [number, number] = [28.45, -1.4];

/** Outside steps rise to the entrance floor at y = 0. */
export const GROUND = -0.45;
export const STEPS = [-2.6, -2.25, -1.9];
export const groundAt = (x: number) => {
  let y = GROUND;
  for (const s of STEPS) if (x > s) y += 0.15;
  return Math.min(y, 0);
};

export type Leg = { from: number; to: number; points: [number, number][]; startHeading?: number; endHeading: number };
const E = Math.PI / 2; // facing +x
const N = Math.PI; //     facing -z
export const LEGS: Leg[] = [
  {
    from: T.setOff, to: T.reachSeat, endHeading: E, startHeading: E,
    points: [[-7.0, 0], [-4, 0], [0, 0], [2.4, 0.3], [4, 2.4], [5.6, ROOM.lane], [8.4, ROOM.lane], [10.0, 2.3], SEAT],
  },
  {
    from: T.classStands[1], to: T.reachDesk, startHeading: E, endHeading: N,
    points: [SEAT, [10.7, 2.1], [12.2, ROOM.lane], [15.4, ROOM.lane], [18, 2.3], [19.05, 0.9], [18.95, -0.1], DESK],
  },
  {
    from: T.labStands[1], to: T.reachBoard, startHeading: N, endHeading: N,
    points: [DESK, [18.95, 0.1], [19.8, 1.9], [21.6, ROOM.lane], [24.5, ROOM.lane], [25.7, 1.6], [26.05, -0.8], LIST],
  },
  { from: T.leaveBoard, to: T.reachPanel, startHeading: N, endHeading: E, points: [LIST, [26.7, -2.0], [27.4, -1.5], PANEL] },
];

type Shot = { p: number; pos: [number, number, number]; look: [number, number, number]; fov: number };
export const WIDE: Shot[] = [
  { p: 0, pos: [-16.5, 4.4, 14.5], look: [5, 1.5, 0.5], fov: 40 },
  { p: 0.055, pos: [-14.5, 2.9, 8.5], look: [-1.5, 2.0, 0], fov: 40 },
  { p: 0.1, pos: [-8.6, 1.9, 2.4], look: [-0.6, 1.75, 0], fov: 40 },
  { p: 0.15, pos: [-4.0, 1.9, 0.5], look: [3.4, 1.35, 0.6], fov: 44 },
  { p: 0.19, pos: [2.0, 1.9, 3.7], look: [4.6, 1.45, -0.6], fov: 48 },
  { p: 0.23, pos: [3.3, 1.85, 2.75], look: [11, 1.4, 1.5], fov: 48 },
  { p: 0.275, pos: [5.7, 1.95, 3.15], look: [13.4, 1.4, -0.2], fov: 44 },
  { p: 0.33, pos: [7.9, 1.9, 3.0], look: [13.6, 1.4, -0.4], fov: 42 },
  { p: 0.37, pos: [8.7, 1.75, 2.7], look: [14, 1.45, -0.5], fov: 42 },
  { p: 0.43, pos: [13.3, 1.7, 4.4], look: [10, 0.95, 0.3], fov: 40 },
  { p: 0.5, pos: [15.6, 3.2, 9.2], look: [14.8, 1.2, 0.6], fov: 40 },
  { p: 0.56, pos: [20.3, 2.2, 5.0], look: [18.4, 1.1, -0.4], fov: 40 },
  { p: 0.61, pos: [20.4, 1.55, 1.1], look: [18.0, 1.08, -0.7], fov: 42 },
  { p: 0.66, pos: [19.1, 1.72, 0.85], look: [18.12, 1.12, -1.2], fov: 42 },
  { p: 0.69, pos: [19.4, 1.95, 2.2], look: [18.2, 1.1, -0.9], fov: 42 },
  { p: 0.74, pos: [23.8, 3.0, 8.8], look: [23.6, 1.2, 0.4], fov: 40 },
  { p: 0.79, pos: [28.2, 2.0, 0.6], look: [26.5, 1.55, -4.2], fov: 42 },
  { p: 0.83, pos: [27.5, 1.75, -1.5], look: [26.6, 1.66, -4.4], fov: 40 },
  { p: 0.87, pos: [28.5, 1.7, 2.6], look: [28.6, 1.2, -1.6], fov: 40 },
  { p: 0.91, pos: [28.9, 1.55, 2.2], look: [28.85, 1.22, -1.5], fov: 38 },
  { p: 0.945, pos: [28.7, 1.6, 2.4], look: [28.6, 1.3, -1.5], fov: 38 },
  { p: 0.97, pos: [24, 5.5, 15], look: [21, 1.0, -0.5], fov: 38 },
  { p: 1, pos: [-15.5, 5.8, 19], look: [7, 1.6, 0], fov: 40 },
];

export type Beat = { id: string; from: number; to: number; side: 'left' | 'right'; title: string; text: string };
export const BEATS: Beat[] = [
  {
    id: 'enter', from: 0.075, to: 0.2, side: 'left', title: 'You walk in',
    text: 'One batch, 25 to 30 students. Small enough that your mentor knows who you are and where you are stuck.',
  },
  {
    id: 'class', from: 0.25, to: 0.445, side: 'left', title: 'You learn it from a teacher',
    text: 'Two hours of class a day, from core Java to Spring AI. Someone at the board, and room to ask why.',
  },
  {
    id: 'lab', from: 0.57, to: 0.695, side: 'right', title: 'Then you build it yourself',
    text: 'Practical sessions, checked assignments and weekly tests. By the end, three projects are live on the internet.',
  },
  {
    id: 'list', from: 0.775, to: 0.858, side: 'right', title: 'Your name goes on the list',
    text: 'Resume, GitHub, mock interviews and company-specific preparation, so you are ready to be shortlisted.',
  },
  {
    id: 'placed', from: 0.875, to: 0.952, side: 'left', title: 'And you walk into the interview prepared',
    text: 'You have built it, deployed it and defended it in a viva. The questions are not new to you.',
  },
];
export const HERO_END = 0.045;
