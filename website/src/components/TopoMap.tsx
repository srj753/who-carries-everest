// A Swiss-style topographic sheet of the (simulated) Everest massif, after Washburn's
// 1988 National Geographic map: relief shading, brown contours, blue glacier contours,
// a red route with camps, and the 2019 crowd walking it.
import React from "react";
import * as d3 from "d3";
import { terrain, toMetres, fromMetres, Terrain } from "../terrain";
import { D, row } from "../data";
import { prefersReducedMotion } from "../hooks";

const GLACIER = 5800; // contours above this are drawn as glacier (blue)
const CAMPS = [
  { name: "Base Camp", m: 5364 }, { name: "Camp I", m: 6065 }, { name: "Camp II", m: 6400 },
  { name: "Camp III", m: 7160 }, { name: "South Col", m: 7906 },
];

/* ---------- relief shading: light from the north-west, Swiss blue-grey shadows ---------- */
function reliefImage(t: Terrain) {
  const k = 3, W = t.nx * k, H = t.ny * k;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d")!, img = ctx.createImageData(W, H);
  const at = (x: number, y: number) => {
    const xi = Math.max(0, Math.min(t.nx - 2, Math.floor(x))), yi = Math.max(0, Math.min(t.ny - 2, Math.floor(y)));
    const fx = x - xi, fy = y - yi, i = yi * t.nx + xi, h = t.h;
    return h[i] * (1 - fx) * (1 - fy) + h[i + 1] * fx * (1 - fy) + h[i + t.nx] * (1 - fx) * fy + h[i + t.nx + 1] * fx * fy;
  };
  const z = 9 / (t.hi - t.lo);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = px / k, y = py / k;
    const gx = (at(x + 0.5, y) - at(x - 0.5, y)) * z, gy = (at(x, y + 0.5) - at(x, y - 0.5)) * z;
    const shade = (gx * 0.6 + gy * 0.6 + 1) / Math.hypot(gx, gy, 1) / 1.56; // 0 dark .. 1 light
    const m = toMetres(t, at(x, y));
    const o = (py * W + px) * 4;
    if (shade < 0.66) {
      // shadow: cool blue-grey, stronger high up
      const a = Math.min(0.85, (0.66 - shade) * 2.6) * (0.6 + 0.4 * Math.min(1, (m - 5300) / 3000));
      img.data[o] = 92; img.data[o + 1] = 110; img.data[o + 2] = 132; img.data[o + 3] = a * 255;
    } else {
      // sunlit: faint warm tint
      const a = Math.min(1, (shade - 0.66) * 1.6) * 0.3;
      img.data[o] = 246; img.data[o + 1] = 236; img.data[o + 2] = 196; img.data[o + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

/* ---------- glacier: gentle ground high up holds ice, steep faces are bare rock ---------- */
function blur(a: Float32Array, nx: number, ny: number, passes: number) {
  let src = a;
  for (let p = 0; p < passes; p++) {
    const out = new Float32Array(src.length);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      let sum = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue;
        sum += src[yy * nx + xx]; n++;
      }
      out[y * nx + x] = sum / n;
    }
    src = out;
  }
  return src;
}
function iceMasks(t: Terrain) {
  const { nx, ny, h } = t, N = nx * ny;
  const m = new Float32Array(N), slope = new Float32Array(N);
  for (let i = 0; i < N; i++) m[i] = toMetres(t, h[i]);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const l = m[y * nx + Math.max(0, x - 1)], r = m[y * nx + Math.min(nx - 1, x + 1)];
    const u = m[Math.max(0, y - 1) * nx + x], d = m[Math.min(ny - 1, y + 1) * nx + x];
    slope[y * nx + x] = Math.hypot(r - l, d - u) / 2;
  }
  const high = Array.from(slope).filter((_, i) => m[i] > GLACIER).sort((a, b) => a - b);
  const cut = high[Math.floor(high.length * 0.55)] ?? 0;
  const raw = new Float32Array(N);
  for (let i = 0; i < N; i++) raw[i] = m[i] > GLACIER && slope[i] < cut ? 1 : (m[i] < 5500 && slope[i] < cut * 0.7 ? 1 : 0);
  const v = blur(raw, nx, ny, 2);
  const paint = (ice: boolean) => {
    const c = document.createElement("canvas"); c.width = nx; c.height = ny;
    const ctx = c.getContext("2d")!, img = ctx.createImageData(nx, ny);
    for (let i = 0; i < N; i++) {
      const a = Math.min(1, Math.max(0, (v[i] - 0.3) / 0.4));
      const g = (ice ? a : 1 - a) * 255;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  };
  return { ice: paint(true), rock: paint(false) };
}

/* ---------- route: cheapest climb from a low valley to the summit ---------- */
function route(t: Terrain) {
  const { nx, ny, h } = t;
  const [sx, sy] = t.summit;
  // base camp: a low cell south-west of the summit
  let start = 0, best = Infinity;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const m = toMetres(t, h[y * nx + x]);
    if (m < 5330 || m > 5520) continue;
    const d = Math.hypot(x - (sx - 55), y - (sy + 38));
    if (d < best) { best = d; start = y * nx + x; }
  }
  const goal = sy * nx + sx, N = nx * ny;
  const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1);
  const heap: [number, number][] = [];
  const push = (d: number, i: number) => { heap.push([d, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let p = 0; for (;;) { const l = 2 * p + 1, r = l + 1; let m = p; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === p) break; [heap[p], heap[m]] = [heap[m], heap[p]]; p = m; } } return top; };
  dist[start] = 0; push(0, start);
  const scale = 400 / (t.hi - t.lo);
  while (heap.length) {
    const [d, i] = pop();
    if (i === goal) break;
    if (d > dist[i]) continue;
    const x = i % nx, y = (i / nx) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue;
      const j = yy * nx + xx, run = Math.hypot(dx, dy);
      const rise = (h[j] - h[i]) * scale, slope = Math.abs(rise) / run;
      const cost = run * (1 + 6 * slope * slope) + (rise < 0 ? 1.5 * -rise : 0);
      if (d + cost < dist[j]) { dist[j] = d + cost; prev[j] = i; push(d + cost, j); }
    }
  }
  const path: [number, number][] = [];
  for (let i = goal; i !== -1; i = prev[i]) path.push([i % nx + 0.5, ((i / nx) | 0) + 0.5]);
  path.reverse();
  // smooth the grid steps
  const sm = path.map((p, i) => {
    let ax = 0, ay = 0, n = 0;
    for (let k = -2; k <= 2; k++) { const q = path[i + k]; if (q) { ax += q[0]; ay += q[1]; n++; } }
    return [ax / n, ay / n] as [number, number];
  });
  sm[sm.length - 1] = [sx + 0.5, sy + 0.5];
  return sm;
}

function heightAt(t: Terrain, x: number, y: number) {
  const xi = Math.max(0, Math.min(t.nx - 1, Math.floor(x))), yi = Math.max(0, Math.min(t.ny - 1, Math.floor(y)));
  return toMetres(t, t.h[yi * t.nx + xi]);
}

export function TopoMap({ children }: { children?: React.ReactNode }) {
  const t = terrain();
  const box = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [size, setSize] = React.useState<[number, number]>([1440, 900]);
  React.useLayoutEffect(() => {
    const el = box.current!;
    const set = () => setSize([el.clientWidth, el.clientHeight]);
    set();
    const ro = new ResizeObserver(set); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [W, H] = size;

  const geo = React.useMemo(() => {
    const steps = d3.range(5400, 8849, 100);
    const smooth = Array.from(blur(t.h, t.nx, t.ny, 1));
    const cs = d3.contours().size([t.nx, t.ny]).thresholds(steps.map((m) => fromMetres(t, m)))(smooth);
    const gp = d3.geoPath();
    const contours = cs.map((c, i) => {
      c.coordinates = c.coordinates.filter((poly) => Math.abs(d3.polygonArea(poly[0] as [number, number][])) > 10);
      return { d: gp(c) ?? "", m: steps[i] };
    });
    const path = route(t);
    const camps = CAMPS.map((c) => {
      const i = path.findIndex((p) => heightAt(t, p[0], p[1]) >= c.m);
      return { ...c, p: path[Math.max(0, i)] };
    });
    return { contours, path, camps, masks: iceMasks(t), relief: reliefImage(t) };
  }, [t]);

  // fit the summit right of centre, cover the box
  const s = Math.max(W / t.nx, H / t.ny) * 1.0;
  const clamp = (v: number, lo: number) => Math.min(0, Math.max(lo, v));
  const tx = clamp(W * (W < 700 ? 0.36 : 0.62) - (t.summit[0] + 0.5) * s, W - t.nx * s);
  let ty = clamp(H * (W < 700 ? 0.22 : 0.4) - (t.summit[1] + 0.5) * s, H - t.ny * s);
  const bcY = geo.path[0][1] * s + ty;
  if (W >= 700 && bcY > H - 90) ty = clamp(ty - (bcY - (H - 70)), H - t.ny * s);
  const P = (p: [number, number]) => [p[0] * s + tx, p[1] * s + ty] as [number, number];
  const line = d3.line().curve(d3.curveCatmullRom)(geo.path.map(P))!;
  const summit = P([t.summit[0] + 0.5, t.summit[1] + 0.5]);

  // the 2019 queue walks the last stretch, South Col to the summit
  React.useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const c3 = geo.camps[3].p;
    const i3 = geo.path.findIndex((p) => p === c3);
    const seg = geo.path.slice(Math.max(0, i3)).map(P);
    const dense: [number, number][] = [];
    for (let i = 0; i < seg.length - 1; i++) {
      const [x0, y0] = seg[i], [x1, y1] = seg[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5));
      for (let k = 0; k < n; k++) dense.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
    }
    const y19 = row(D.boom, 2019);
    const nm = Math.round(y19[1] / 20), ns = Math.round(y19[2] / 20);
    const who: number[] = []; let a = 0, b = 0;
    while (a < nm || b < ns) { if (b >= ns || (a < nm && a / nm <= b / ns)) { who.push(0); a++; } else { who.push(1); b++; } }
    const css = getComputedStyle(document.documentElement);
    const colr = [css.getPropertyValue("--clients").trim(), css.getPropertyValue("--staff").trim()];
    let raf = 0, off = 0, last = 0, started = 0;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const gap = dense.length / who.length;
      who.forEach((wv, i) => {
        const [x, y] = dense[Math.floor((i * gap + off) % dense.length)];
        ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = colr[wv]; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = "#ffffff"; ctx.stroke();
      });
    };
    const still = prefersReducedMotion();
    const loop = (tm: number) => {
      if (!started) started = tm;
      if (tm - started > 1800 && tm - last > 40) { off += 0.5; last = tm; draw(); }
      raf = requestAnimationFrame(loop);
    };
    draw();
    if (!still) raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [W, H, geo]);

  const g = `translate(${tx},${ty}) scale(${s})`;
  const labelCamp = (c: { name: string; m: number; p: [number, number] }, i: number) => {
    const [x, y] = P(c.p);
    const left = i % 2 === 1;
    return (
      <g key={c.name} className="camp" style={{ animationDelay: `${1.1 + i * 0.12}s` }}>
        <rect x={x - 4} y={y - 4} width={8} height={8} />
        <text x={left ? x - 9 : x + 9} y={y + 4} textAnchor={left ? "end" : "start"}>{c.name} <tspan className="alt">{c.m.toLocaleString("en-US")}</tspan></text>
      </g>
    );
  };

  return (
    <div className="topo" ref={box}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-label="Topographic map of the Everest massif with the climbing route from Base Camp to the summit" role="img">
        <g transform={g}>
          <defs>
            <mask id="m-ice" maskUnits="userSpaceOnUse" x={0} y={0} width={t.nx} height={t.ny}><image href={geo.masks.ice} width={t.nx} height={t.ny} preserveAspectRatio="none" /></mask>
            <mask id="m-rock" maskUnits="userSpaceOnUse" x={0} y={0} width={t.nx} height={t.ny}><image href={geo.masks.rock} width={t.nx} height={t.ny} preserveAspectRatio="none" /></mask>
          </defs>
          <rect width={t.nx} height={t.ny} className="glacier" mask="url(#m-ice)" />
          <image href={geo.relief} x={0} y={0} width={t.nx} height={t.ny} preserveAspectRatio="none" />
          <g mask="url(#m-rock)">{geo.contours.map((c) => <path key={c.m} d={c.d} className={"c-earth" + (c.m % 500 === 0 ? " c-index" : "")} vectorEffect="non-scaling-stroke" />)}</g>
          <g mask="url(#m-ice)">{geo.contours.map((c) => <path key={c.m} d={c.d} className={"c-ice" + (c.m % 500 === 0 ? " c-index" : "")} vectorEffect="non-scaling-stroke" />)}</g>
        </g>
        <path d={line} className="route" />
        <path d={line} className="route-draw" pathLength={1} />
        {geo.camps.map(labelCamp)}
        <g className="peak">
          <path d={`M${summit[0]},${summit[1] - 9} l7,12 h-14z`} />
          <text x={summit[0] + 14} y={summit[1] - 2} className="peak__name">MOUNT EVEREST</text>
          <text x={summit[0] + 14} y={summit[1] + 18} className="peak__alt">Sagarmatha · सगरमाथा · 8848</text>
        </g>
        {W >= 700 && (
          <g className="north" transform={`translate(${W - 74},${H - 120})`}>
            <path d="M0,-34 L9,6 L0,0 L-9,6Z" />
            <text y={-42} textAnchor="middle">N</text>
            <text y={34} textAnchor="end" x={40} className="north__ci">Contour interval 100 m</text>
          </g>
        )}
        <text className="ice-label" x={P(geo.camps[1].p)[0] - 40} y={P(geo.camps[1].p)[1] + 46}>Khumbu Glacier</text>
      </svg>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
