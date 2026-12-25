export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
/** 0 before a, 1 after b, eased between. */
export const ramp = (p: number, a: number, b: number) => smooth((p - a) / (b - a));
/** Same, without easing. */
export const linear = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const frac = (t: number) => t - Math.floor(t);
/** Interpolate angles the short way round. */
export const lerpAngle = (a: number, b: number, t: number) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
};

/** Smooth curve through unevenly spaced keys (non-uniform cubic Hermite). */
export function sampleKeys(times: number[], values: number[][], t: number, out: number[]) {
  const n = times.length;
  let i = 0;
  while (i < n - 2 && t > times[i + 1]) i++;
  const t0 = times[i];
  const h = times[i + 1] - t0;
  const u = clamp01((t - t0) / h);
  const u2 = u * u;
  const u3 = u2 * u;
  const slope = (j: number, k: number) => {
    if (j === 0 || j === n - 1) return 0;
    const l = (values[j][k] - values[j - 1][k]) / (times[j] - times[j - 1]);
    const r = (values[j + 1][k] - values[j][k]) / (times[j + 1] - times[j]);
    // Harmonic mean: never overshoots, so the camera cannot swing into a wall.
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
  };
  for (let k = 0; k < values[0].length; k++) {
    out[k] =
      (2 * u3 - 3 * u2 + 1) * values[i][k] +
      (u3 - 2 * u2 + u) * h * slope(i, k) +
      (-2 * u3 + 3 * u2) * values[i + 1][k] +
      (u3 - u2) * h * slope(i + 1, k);
  }
  return out;
}
