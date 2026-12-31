// The weather over the fleet on the morning of June 4. See "Light and weather" in the timeline.
export const WEATHER = {
  cover: .8,                 // eight-tenths. Documented (Nagumo, carrier air reports).
  coverMidway: .15,          // one to two tenths over Midway. Documented (same).
  base: [500, 900],          // cloud base in metres; reported as 500 to 1,000. Documented.
  thick: 800,                // greatest depth of a cloud. Invented: no source gives the tops.
  visibility: 40000,         // metres. Documented.
  windFrom: 160, wind: 2,    // degrees and metres per second at launch. Reported (P 177).
  swellFrom: 320,            // leftover swell from the storm to the northwest. Inferred:
                             // P calls the sea "somewhat rough", but the wind was too light for whitecaps.
};
export const TILE = [30000, 19000]; // metres covered by one tile of cloud pattern; its shapes are invented

// A repeating noise picture. r: where cloud is, spread evenly from 0 to 1, so that "r > 0.2"
// covers exactly 80%. g: small billows. b: slow variation in the cloud base.
export function cloudNoise(N = 512) {
  let seed = 1942; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grid = n => { const a = new Float32Array(n * n).map(rnd); return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    const at = (p, q) => a[((q % n + n) % n) * n + (p % n + n) % n];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
  const layer = (n0, oct, gain, fold) => { const gs = Array.from({ length: oct }, (_, k) => [n0 << k, grid(n0 << k)]), out = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0, w = 1, t = 0;
      for (const [n, g] of gs) { const v = g(i / N * n, j / N * n); s += w * (fold ? 1 - Math.abs(2 * v - 1) : v); t += w; w *= gain; } out[j * N + i] = s / t; } return out; };
  const even = a => { const o = Uint32Array.from(a.keys()).sort((p, q) => a[p] - a[q]), r = new Float32Array(a.length); o.forEach((p, k) => { r[p] = k / a.length; }); return r; };
  const r = even(layer(7, 5, .52)), g = even(layer(8, 5, .6, true)), b = even(layer(3, 2, .4)), d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { d[i * 4] = r[i] * 255; d[i * 4 + 1] = g[i] * 255; d[i * 4 + 2] = b[i] * 255; d[i * 4 + 3] = 255; }
  return { N, d };
}

// Moon: height and bearing in degrees, 63% lit, waning. Calculated.
export function moonAt(t) { const k = Math.min(1, Math.max(0, (t - 14400) / 3600)); return [44 + 4.5 * k, 155 + 20 * k]; }
