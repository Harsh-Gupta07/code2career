import * as THREE from 'three';
import { C } from '../palette';

/** Signage and window interiors for the facade, painted once on canvas. */
const HEAD = '"Bricolage Grotesque Variable", "Arial Black", sans-serif';
const BODY = '"Plus Jakarta Sans Variable", Arial, sans-serif';

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, after?: (redraw: () => void) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const redraw = () => {
    g.clearRect(0, 0, w, h);
    draw(g);
    t.needsUpdate = true;
  };
  redraw();
  after?.(redraw);
  return t;
}

const logo = new Image();
const logoReady = new Promise<void>((done) => {
  logo.onload = () => done();
  logo.onerror = () => done();
});
logo.src = './logo.webp';
const drawLogo = (g: CanvasRenderingContext2D, x: number, y: number, h: number) => {
  if (logo.naturalWidth) g.drawImage(logo, x, y, (h * logo.naturalWidth) / logo.naturalHeight, h);
};

const rand = (seed: number) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

/** A lit floor seen through glass: ceiling lights, white walls, people at desks with screens. */
export function interior(seed: number) {
  return paint(1024, 256, (g) => {
    const r = rand(seed * 31 + 7);
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#E9E4D8');
    grad.addColorStop(0.18, '#F7F2E6');
    grad.addColorStop(0.75, '#E2DCCD');
    grad.addColorStop(1, '#B9B09C');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 256);
    for (let x = 40; x < 1024; x += 86) {
      const spot = g.createRadialGradient(x, 14, 1, x, 14, 26);
      spot.addColorStop(0, '#FFFFFF');
      spot.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = spot;
      g.fillRect(x - 30, 0, 60, 44);
    }
    // A poster or two on the far wall
    for (let i = 0; i < 2; i++) {
      g.fillStyle = C.board;
      const x = 150 + r() * 700;
      g.fillRect(x, 70, 58, 74);
      g.fillStyle = '#5B9BD5';
      g.fillRect(x + 8, 82, 42, 26);
    }
    for (let x = 30; x < 1000; x += 120 + r() * 60) {
      const y = 168;
      g.fillStyle = '#2E2A26';
      g.fillRect(x, y + 22, 120, 8);
      g.fillStyle = '#1D2A44';
      g.fillRect(x + 30, y - 18, 52, 34);
      g.fillStyle = 'rgba(120,180,255,0.9)';
      g.fillRect(x + 34, y - 15, 44, 27);
      for (const dx of [8, 92]) {
        if (r() < 0.25) continue;
        g.fillStyle = ['#3B4356', '#6B4B3A', '#2F3E5F', '#7A6A5A', '#24324F'][Math.floor(r() * 5)];
        g.beginPath();
        g.ellipse(x + dx + 12, y + 8, 17, 30, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#1C1816';
        g.beginPath();
        g.arc(x + dx + 12, y - 30, 11, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
}

export function band(text: string) {
  return paint(1024, 156, (g) => {
    g.fillStyle = '#FFFFFF';
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 5;
    g.strokeRect(40, 46, 58, 58);
    g.fillRect(56, 62, 26, 26);
    g.font = `700 54px ${BODY}`;
    g.textBaseline = 'middle';
    g.fillText(text, 128, 80);
  });
}

export function groundSign() {
  return paint(2048, 200, (g) => {
    g.fillStyle = C.board;
    g.fillRect(0, 0, 2048, 200);
    g.fillStyle = '#FFFFFF';
    g.fillRect(70, 22, 470, 156);
    drawLogo(g, 86, 34, 132);
    g.font = `800 96px ${HEAD}`;
    g.textBaseline = 'middle';
    g.fillStyle = '#FFFFFF';
    g.fillText('SHARMA COMPUTER ACADEMY', 590, 104, 1400);
  }, (redraw) => logoReady.then(redraw));
}

export function topSign() {
  return paint(1600, 492, (g) => {
    g.fillStyle = C.board;
    g.fillRect(0, 0, 1600, 492);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = 'rgba(34,211,238,0.75)';
    g.shadowBlur = 26;
    g.fillStyle = '#2FE0F5';
    g.font = `800 150px ${HEAD}`;
    g.fillText('SHARMA COMPUTER', 800, 150, 1520);
    g.shadowColor = 'rgba(255,255,255,0.55)';
    g.fillStyle = '#FFFFFF';
    g.fillText('ACADEMY', 800, 345, 1100);
  });
}

export function receptionSign() {
  return paint(1200, 390, (g) => {
    g.fillStyle = '#FFFFFF';
    g.fillRect(0, 0, 1200, 390);
    drawLogo(g, 120, 40, 310);
  }, (redraw) => logoReady.then(redraw));
}
