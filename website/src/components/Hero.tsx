import React from "react";
import ridge from "../assets/everest-range-ink.svg?raw";
import flags from "../assets/prayer-flags.svg?raw";
import { makeTerrain } from "../terrain";
import { D, row } from "../data";
import { GROUP } from "../group";
import { prefersReducedMotion } from "../hooks";

const W = 1920, H = 420;
const PER_DOT = 20;

/** The Everest skyline, computed the same way as the ink drawing. */
function everestRidge(): [number, number][] {
  const t = makeTerrain();
  const { nx, ny, h } = t;
  const raw: number[] = [];
  for (let x = 0; x < nx; x++) { let m = -Infinity; for (let y = 0; y < ny; y++) m = Math.max(m, h[y * nx + x]); raw.push((m - t.lo) / (t.hi - t.lo)); }
  return raw.map((_, x) => {
    let s = 0, n = 0;
    for (let d = -2; d <= 2; d++) { const v = raw[x + d]; if (v !== undefined) { s += v; n++; } }
    return [x * W / (nx - 1), H - 8 - (s / n) * 330];
  });
}

/** The 2019 queue: one dot per 20 people, walking up the ridge to the summit. */
function Queue() {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const pts = everestRidge();
    let si = 0; pts.forEach((p, i) => { if (p[1] < pts[si][1]) si = i; });
    // route: from the col below, up to the summit, densified so dots move evenly
    const route: [number, number][] = [];
    for (let i = Math.max(0, si - 45); i < si; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2);
      for (let k = 0; k < n; k++) route.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n - 5]);
    }
    const y19 = row(D.boom, 2019);
    const nm = Math.round(y19[1] / PER_DOT), ns = Math.round(y19[2] / PER_DOT);
    const who: number[] = [];
    let a = 0, b = 0;
    while (a < nm || b < ns) { if (b >= ns || (a < nm && a / nm <= b / ns)) { who.push(0); a++; } else { who.push(1); b++; } }
    const css = getComputedStyle(document.documentElement);
    const col = [css.getPropertyValue("--clients").trim(), css.getPropertyValue("--staff").trim()];
    let raf = 0, off = 0, last = 0, visible = true;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = c.clientWidth, ch = c.clientHeight;
      if (c.width !== Math.round(cw * dpr)) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); }
      ctx.setTransform((cw / W) * dpr, 0, 0, (ch / H) * dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const gap = route.length / who.length;
      who.forEach((wv, i) => {
        const [x, y] = route[Math.floor((i * gap + off) % route.length)];
        ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fillStyle = col[wv]; ctx.fill();
      });
    };
    const loop = (t: number) => {
      if (t - last > 40) { off += 0.6; last = t; draw(); }
      if (visible) raf = requestAnimationFrame(loop);
    };
    draw();
    const still = prefersReducedMotion();
    if (!still) raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && !still) raf = requestAnimationFrame(loop);
    });
    io.observe(c);
    const ro = new ResizeObserver(draw); ro.observe(c);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" />;
}

const SUMMIT = { x: 1206 / W, y: 97 / H };

export function Range({ queue = false }: { queue?: boolean }) {
  return (
    <div className="hero__range" aria-hidden="true">
      <div dangerouslySetInnerHTML={{ __html: ridge }} />
      <div className="hero__flags" dangerouslySetInnerHTML={{ __html: flags }} />
      {queue && <Queue />}
      <i className="hero__summit" style={{ left: `${SUMMIT.x * 100}%`, top: `${SUMMIT.y * 100}%` }} />
      <span className="hero__name" style={{ right: `${(1 - SUMMIT.x) * 100 + 1.2}%`, top: `${SUMMIT.y * 100}%` }}>सगरमाथा · 8,848 m</span>
    </div>
  );
}

export function Hero() {
  return (
    <header className="hero" id="base-camp">
      <div className="hero__inner">
        <p className="label"><b>Base Camp · 5,364 m</b><span>DS 256</span></p>
        <h1>Who carries Everest?</h1>
        <p className="hero__group">{GROUP.members.join(" · ")}</p>
      </div>
      <Range queue />
      <p className="hero__key">2019, one dot per {PER_DOT} people <span className="k-clients">members</span><span className="k-staff">hired staff</span></p>
    </header>
  );
}
