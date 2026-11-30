// Procedural Himalayan terrain: fractal noise + a dominant massif, then
// droplet-based hydraulic erosion (idea from "Terrain Erosion", dandrino/terrain-erosion-3-ways,
// listed on index.opensource). Heights are mapped to metres for contour labels.

export interface Terrain { nx: number; ny: number; h: Float32Array; summit: [number, number]; lo: number; hi: number; }

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(nx: number, ny: number, rand: () => number) {
  const G = 512;
  const grid = new Float32Array(G * G).map(() => rand());
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const at = (x: number, y: number) => grid[((y & (G - 1)) * G) + (x & (G - 1))];
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const tx = smooth(x - xi), ty = smooth(y - yi);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}

export function makeTerrain(nx = 200, ny = 120, seed = 8849): Terrain {
  const rand = rng(seed);
  const noise = valueNoise(nx, ny, rand);
  const h = new Float32Array(nx * ny);
  const px = 0.66 * nx, py = 0.4 * ny; // massif centre
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      let f = 0, amp = 1, freq = 1 / 28;
      for (let o = 0; o < 6; o++) {
        // ridged noise gives sharp crests
        const n = 1 - Math.abs(noise(x * freq + 100, y * freq + 37) * 2 - 1);
        f += n * n * amp; amp *= 0.5; freq *= 2;
      }
      const dx = (x - px) / nx, dy = (y - py) / ny;
      const dist = Math.sqrt(dx * dx * 1.3 + dy * dy * 2.2);
      const massif = Math.max(0, 1 - dist * 2.1);
      h[y * nx + x] = f * 0.45 + massif * massif * 1.6 + (1 - y / ny) * 0.15;
    }
  }
  erode(h, nx, ny, rand, 45000);
  let lo = Infinity, hi = -Infinity, si = 0;
  h.forEach((v, i) => { if (v < lo) lo = v; if (v > hi) { hi = v; si = i; } });
  return { nx, ny, h, summit: [si % nx, Math.floor(si / nx)], lo, hi };
}

function erode(h: Float32Array, nx: number, ny: number, rand: () => number, drops: number) {
  const inertia = 0.05, capacityK = 4, minSlope = 0.01, erodeK = 0.3, depositK = 0.3, evap = 0.02, gravity = 4, maxSteps = 40;
  const height = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, i = yi * nx + xi;
    const a = h[i], b = h[i + 1], c = h[i + nx], d = h[i + nx + 1];
    return { v: a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy,
      gx: (b - a) * (1 - fy) + (d - c) * fy, gy: (c - a) * (1 - fx) + (d - b) * fx };
  };
  for (let n = 0; n < drops; n++) {
    let x = rand() * (nx - 2), y = rand() * (ny - 2), dx = 0, dy = 0, speed = 1, water = 1, sed = 0;
    for (let s = 0; s < maxSteps; s++) {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, i = yi * nx + xi;
      const g = height(x, y);
      dx = dx * inertia - g.gx * (1 - inertia); dy = dy * inertia - g.gy * (1 - inertia);
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      x += dx; y += dy;
      if (x < 0 || y < 0 || x >= nx - 1 || y >= ny - 1) break;
      const dh = height(x, y).v - g.v;
      const cap = Math.max(-dh, minSlope) * speed * water * capacityK;
      if (sed > cap || dh > 0) {
        const amt = dh > 0 ? Math.min(dh, sed) : (sed - cap) * depositK;
        sed -= amt;
        h[i] += amt * (1 - fx) * (1 - fy); h[i + 1] += amt * fx * (1 - fy);
        h[i + nx] += amt * (1 - fx) * fy; h[i + nx + 1] += amt * fx * fy;
      } else {
        const amt = Math.min((cap - sed) * erodeK, -dh);
        sed += amt;
        h[i] -= amt * (1 - fx) * (1 - fy); h[i + 1] -= amt * fx * (1 - fy);
        h[i + nx] -= amt * (1 - fx) * fy; h[i + nx + 1] -= amt * fx * fy;
      }
      speed = Math.sqrt(Math.max(0, speed * speed + dh * gravity));
      water *= 1 - evap;
    }
  }
}

/** Map a raw height to metres, Base Camp (5,364 m) at the low end, summit (8,849 m) at the top. */
export const toMetres = (t: Terrain, v: number) => 5364 + ((v - t.lo) / (t.hi - t.lo)) * (8849 - 5364);
export const fromMetres = (t: Terrain, m: number) => t.lo + ((m - 5364) / (8849 - 5364)) * (t.hi - t.lo);

let cached: Terrain | null = null;
export const terrain = () => (cached ??= makeTerrain());
