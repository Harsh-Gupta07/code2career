import * as THREE from 'three';
import { C } from '../palette';
import { clamp01 } from '../story/math';

export type Surface = { texture: THREE.CanvasTexture; draw: (t: number) => void };

function surface(w: number, h: number, steps: number, paint: (g: CanvasRenderingContext2D, t: number) => void): Surface {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  let last = -1;
  return {
    texture,
    draw(t) {
      const step = Math.round(clamp01(t) * steps);
      if (step === last) return; // only repaint and re-upload when something changed
      last = step;
      paint(g, step / steps);
      texture.needsUpdate = true;
    },
  };
}

/** Deterministic noise for chalk dust and paper. */
const rand = (seed: number) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

export const BOARD_LINES = ['class Student {', '  int skill = 0;', '', '  void practise() {', '    skill++;', '  }', '}'];
const BOARD_CHARS = BOARD_LINES.join('').length;

/** Whiteboard, 4.2 x 1.35 m. Code in marker first, then a recursion tree on the right. */
export function whiteboard(): Surface {
  const W = 1680;
  const H = 540;
  return surface(W, H, 90, (g, t) => {
    g.fillStyle = '#F6F7F9';
    g.fillRect(0, 0, W, H);
    const r = rand(7);
    for (let i = 0; i < 26; i++) {
      // old wiped chalk
      const x = r() * W, y = r() * H, l = 150 + r() * 380;
      const grad = g.createLinearGradient(x, y, x + l, y + 30);
      grad.addColorStop(0, 'rgba(120,130,150,0)');
      grad.addColorStop(0.5, `rgba(120,130,150,${0.025 + r() * 0.04})`);
      grad.addColorStop(1, 'rgba(120,130,150,0)');
      g.fillStyle = grad;
      g.fillRect(x, y, l, 26 + r() * 60);
    }
    let left = Math.floor(clamp01(t / 0.62) * BOARD_CHARS);
    g.font = '70px Kalam, cursive';
    g.textBaseline = 'alphabetic';
    BOARD_LINES.forEach((line, i) => {
      const shown = line.slice(0, left);
      left = Math.max(0, left - line.length);
      const indent = line.length - line.trimStart().length;
      g.fillStyle = line.includes('++') ? '#D91E2E' : '#1B3570';
      g.fillText(shown.trimStart(), 74 + indent * 30, 86 + i * 70);
    });

    // Tree
    const k = clamp01((t - 0.6) / 0.4);
    const nodes: [number, number, string][] = [
      [1230, 100, 'f(4)'], [1065, 250, 'f(3)'], [1395, 250, 'f(2)'], [965, 410, 'f(2)'], [1160, 410, 'f(1)'], [1310, 410, 'f(1)'], [1490, 410, 'f(0)'],
    ];
    const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.strokeStyle = '#2F6DB5';
    nodes.forEach(([x, y, label], i) => {
      const a = clamp01(k * 7.6 - i);
      if (!a) return;
      const e = edges.find((q) => q[1] === i);
      if (e) {
        const [px, py] = nodes[e[0]];
        const d = Math.hypot(x - px, y - py);
        const ux = (x - px) / d, uy = (y - py) / d;
        const len = (d - 104) * a;
        g.beginPath();
        g.moveTo(px + ux * 52, py + uy * 52);
        g.lineTo(px + ux * (52 + len), py + uy * (52 + len));
        g.stroke();
      }
      g.beginPath();
      g.arc(x, y, 49, -1.4, -1.4 + Math.PI * 2.03 * a);
      g.stroke();
      if (a > 0.8) {
        g.fillStyle = '#2F6DB5';
        g.font = '40px Kalam, cursive';
        g.textAlign = 'center';
        g.fillText(label, x, y + 14);
        g.textAlign = 'left';
      }
    });
  });
}

const CODE: [string, string][] = [
  ['@RestController', '#FBD00A'],
  ['class ProjectController {', '#F3F2EC'],
  ['  @GetMapping("/projects")', '#FBD00A'],
  ['  List<Project> all() {', '#F3F2EC'],
  ['    return repo.findAll();', '#7FD1F5'],
  ['  }', '#F3F2EC'],
  ['}', '#F3F2EC'],
];
const CODE_CHARS = CODE.reduce((n, [l]) => n + l.length, 0);

/** The student's monitor: code is typed, then the project runs. t 0..0.72 types, after that it is live. */
export function monitor(): Surface {
  const W = 896;
  const H = 544;
  return surface(W, H, 110, (g, t) => {
    g.fillStyle = C.screen;
    g.fillRect(0, 0, W, H);
    const live = clamp01((t - 0.78) / 0.12);
    g.fillStyle = '#1B2A4D';
    g.fillRect(0, 0, W, 46);
    g.fillStyle = '#F3F2EC';
    g.font = '500 24px "Plus Jakarta Sans Variable", sans-serif';
    g.fillText('ProjectController.java', 24, 32);
    let left = Math.floor(clamp01(t / 0.72) * CODE_CHARS);
    g.font = '30px ui-monospace, Menlo, Consolas, monospace';
    CODE.forEach(([line, color], i) => {
      const y = 104 + i * 50;
      g.fillStyle = 'rgba(243,242,236,0.32)';
      g.fillText(String(i + 1), 26, y);
      const shown = line.slice(0, left);
      g.fillStyle = color;
      g.fillText(shown, 74, y);
      if (left > 0 && left < line.length) g.fillRect(74 + g.measureText(shown).width + 3, y - 25, 14, 32);
      left = Math.max(0, left - line.length);
    });
    if (t > 0.73) {
      g.fillStyle = '#0A1228';
      g.fillRect(0, 462, W, 82);
      g.fillStyle = '#7FD1F5';
      g.font = '26px ui-monospace, Menlo, Consolas, monospace';
      g.fillText('Started Application on port 8080', 26, 512);
    }
    if (live > 0) {
      // The running page slides up over the editor
      const y = 58 + (1 - live) * (1 - live) * 500;
      g.save();
      g.translate(300, y);
      g.fillStyle = '#F3F2EC';
      g.fillRect(0, 0, 560, 392);
      g.fillStyle = '#D9D6C9';
      g.fillRect(0, 0, 560, 40);
      g.fillStyle = C.ink;
      g.font = '500 21px "Plus Jakarta Sans Variable", sans-serif';
      g.fillText('localhost:8080/projects', 20, 28);
      g.font = '700 34px "Bricolage Grotesque Variable", sans-serif';
      g.fillText('My projects', 28, 100);
      ['Campus platform', 'Support desk with RAG', 'Industry capstone'].forEach((label, i) => {
        const yy = 128 + i * 82;
        g.fillStyle = C.board;
        g.fillRect(28, yy, 504, 66);
        g.fillStyle = C.yellow;
        g.fillRect(28, yy, 8, 66);
        g.fillStyle = C.chalk;
        g.font = '600 28px "Plus Jakarta Sans Variable", sans-serif';
        g.fillText(label, 56, yy + 43);
      });
      g.restore();
    }
  });
}

/** Editor on everyone else's screen: anonymous coloured bars. */
export function otherScreen(seed: number): Surface {
  const s = surface(280, 170, 1, (g) => {
    const r = rand(seed);
    g.fillStyle = C.screen;
    g.fillRect(0, 0, 280, 170);
    const colors = ['#FBD00A', '#7FD1F5', '#F3F5F9'];
    for (let y = 16; y < 160; y += 13) {
      let x = 14 + Math.floor(r() * 4) * 12;
      for (let k = 0; k < 1 + r() * 3; k++) {
        const w = 18 + r() * 52;
        g.fillStyle = colors[Math.floor(r() * 3)];
        g.globalAlpha = 0.75;
        g.fillRect(x, y, w, 5);
        x += w + 8;
      }
    }
    g.globalAlpha = 1;
  });
  s.draw(1);
  return s;
}

/** The shortlist. Other rows are deliberately unreadable: we do not invent students. */
export function shortlist(): Surface {
  const W = 640;
  const H = 760;
  const row = 4;
  return surface(W, H, 30, (g, t) => {
    g.fillStyle = '#FBFAF5';
    g.fillRect(0, 0, W, H);
    g.fillStyle = C.ink;
    g.font = '800 62px "Bricolage Grotesque Variable", sans-serif';
    g.fillText('Shortlisted', 48, 104);
    g.fillStyle = C.board;
    g.fillRect(48, 136, W - 96, 6);
    const r = rand(23);
    for (let i = 0; i < 8; i++) {
      const y = 196 + i * 68;
      if (i === row) {
        g.fillStyle = '#FBD00A';
        g.fillRect(36, y - 40, (W - 72) * t, 62);
        g.fillStyle = C.ink;
        g.font = '700 50px "Plus Jakarta Sans Variable", sans-serif';
        g.fillText('You', 60, y + 9);
      } else {
        g.strokeStyle = 'rgba(20,33,28,0.42)';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        const end = 230 + r() * 190;
        for (let x = 60; x < end; x += 9) {
          const yy = y - 6 + Math.sin(x * 0.42 + i * 2) * (5 + r() * 7);
          if (x === 60) g.moveTo(x, yy);
          else g.lineTo(x, yy);
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(20,33,28,0.16)';
      g.fillRect(48, y + 24, W - 96, 2);
    }
  });
}

/** Letter the student holds up. */
export function letter(): Surface {
  const s = surface(300, 400, 1, (g) => {
    g.fillStyle = '#FBFAF5';
    g.fillRect(0, 0, 300, 400);
    g.fillStyle = C.ink;
    g.font = '800 34px "Bricolage Grotesque Variable", sans-serif';
    g.fillText('Selected', 34, 70);
    g.fillStyle = C.brick;
    g.fillRect(34, 90, 232, 5);
    g.fillStyle = 'rgba(20,33,28,0.35)';
    [130, 156, 182, 208, 250, 276].forEach((y, i) => g.fillRect(34, y, i % 3 === 2 ? 150 : 232, 7));
    g.fillStyle = C.board;
    g.beginPath();
    g.arc(230, 336, 28, 0, 7);
    g.fill();
  });
  s.draw(1);
  return s;
}
