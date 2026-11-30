import React from "react";
import * as d3 from "d3";
import { useWidth } from "../hooks";
import { Figure, Tooltip, Tip, vBarPath, hBarPath, clampTipX, LegendItem } from "../components/Figure";
import { fmt } from "../data";

export const COL = { members: "var(--clients)", staff: "var(--staff)", all: "var(--all)" };
export const ROLES: LegendItem[] = [{ label: "Members", color: COL.members }, { label: "Hired staff", color: COL.staff }];

type Fmt = (v: number) => string;
const plain: Fmt = (v) => fmt(v);

function useBox(ratio: number, min = 280, max = 460) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const h = Math.round(Math.max(min, Math.min(max, w * ratio)));
  return { ref, w, h };
}

function YGrid({ y, ticks, x0, x1, f = plain, unit = "" }: { y: d3.ScaleLinear<number, number>; ticks: number[]; x0: number; x1: number; f?: Fmt; unit?: string }) {
  return (
    <>
      {ticks.map((t) => (
        <g key={t}>
          <line className="gridline" x1={x0} x2={x1} y1={y(t)} y2={y(t)} />
          <text className="tick-label" x={x0 - 8} y={y(t)} dy="0.32em" textAnchor="end">{f(t)}{unit}</text>
        </g>
      ))}
    </>
  );
}

/* ---------- stacked columns by year (members bottom, staff on top) ---------- */
export interface Note { at: number; total: number; lines: [string, string?]; }
export function StackedYears({ title, sub, rows, yMax, yTicks, xTicks, highlight, note, tableName }: {
  title: string; sub?: string; rows: [number, number, number][]; yMax: number; yTicks: number[]; xTicks: number[];
  highlight?: [number, number] | null; note?: Note | null; tableName: [string, string];
}) {
  const { ref, w, h } = useBox(0.58, 300, 460);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const m = { t: 64, r: 10, b: 34, l: 50 };
  const x = d3.scaleBand<number>().domain(rows.map((d) => d[0])).range([m.l, w - m.r]).paddingInner(0.2);
  const y = d3.scaleLinear().domain([0, yMax]).range([h - m.b, m.t]);
  const bw = Math.min(26, x.bandwidth());
  const on = (yr: number) => !highlight || (yr >= highlight[0] && yr <= highlight[1]);
  const nx = note ? x(note.at)! + bw / 2 : 0;
  const left = nx > w * 0.6;
  return (
    <Figure title={title} sub={sub} legend={ROLES}
      table={{ caption: title, columns: ["Year", tableName[0], tableName[1]], rows: rows.filter((r) => r[1] + r[2] > 0).map((r) => [r[0], r[1], r[2]]) }}>
      <div className="figure__plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title}>
          <YGrid y={y} ticks={yTicks} x0={m.l} x1={w - m.r} />
          {rows.map(([yr, a, b]) => {
            const x0 = x(yr)! + (x.bandwidth() - bw) / 2, aTop = y(a), bTop = y(a + b);
            const r = Math.min(4, bw / 2), gap = a && b ? 2 : 0;
            return (
              <g key={yr} className="mark" opacity={on(yr) ? 1 : 0.18}>
                {a > 0 && <path d={b > 0 ? `M${x0},${y(0)}V${aTop}H${x0 + bw}V${y(0)}Z` : vBarPath(x0, aTop, bw, y(0) - aTop, r)} fill={COL.members} />}
                {b > 0 && <path d={vBarPath(x0, bTop, bw, Math.max(0, (a ? aTop - gap : y(0)) - bTop), r)} fill={COL.staff} />}
              </g>
            );
          })}
          <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
          {xTicks.map((t) => <text key={t} className="tick-label" x={x(t)! + x.bandwidth() / 2} y={h - m.b + 22} textAnchor="middle">{t}</text>)}
          {note && (
            <g key={note.at}>
              <line className="annot-line" x1={nx} x2={nx} y1={m.t - 8} y2={y(note.total) - 6} />
              <text className="annot" x={left ? nx - 10 : nx + 10} y={m.t - 40} textAnchor={left ? "end" : "start"}>
                <tspan fontWeight={600}>{note.lines[0]}</tspan>
                {note.lines[1] && <tspan className="annot--muted" x={left ? nx - 10 : nx + 10} dy="1.3em">{note.lines[1]}</tspan>}
              </text>
            </g>
          )}
          <rect x={m.l} y={m.t} width={w - m.l - m.r} height={h - m.t - m.b} fill="transparent"
            onPointerMove={(e) => {
              const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
              const px = ((e.clientX - r.left) / r.width) * w;
              const d = rows[Math.max(0, Math.min(rows.length - 1, Math.floor((px - m.l) / x.step())))];
              setTip({ x: clampTipX(x(d[0])! + bw / 2, w), y: y(d[1] + d[2]) - 4, title: String(d[0]), rows: [
                { label: tableName[1], value: fmt(d[2]), color: COL.staff },
                { label: tableName[0], value: fmt(d[1]), color: COL.members },
              ] });
            }}
            onPointerLeave={() => setTip(null)} />
        </svg>
        <Tooltip tip={tip} />
      </div>
    </Figure>
  );
}

/* ---------- one line over time ---------- */
export function Line({ title, sub, pts, color, yMax, yTicks, yFmt = plain, unit = "", xTicks, xFmt = String, ref1, label, tableCols, ratio = 0.55 }: {
  title: string; sub?: string; pts: [number, number][]; color: string; yMax: number; yTicks: number[]; yFmt?: Fmt; unit?: string;
  xTicks: number[]; xFmt?: (v: number) => string; ref1?: { y: number; label: string }; label: (v: number) => string; tableCols: [string, string];
  ratio?: number;
}) {
  const { ref, w, h } = useBox(ratio, ratio < 0.4 ? 180 : 260, 400);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const [hx, setHx] = React.useState<number | null>(null);
  const m = { t: 24, r: 56, b: 34, l: 50 };
  const x = d3.scaleLinear().domain(d3.extent(pts, (d) => d[0]) as [number, number]).range([m.l + 6, w - m.r]);
  const y = d3.scaleLinear().domain([0, yMax]).range([h - m.b, m.t]);
  const line = d3.line<[number, number]>().x((d) => x(d[0])).y((d) => y(d[1]));
  const first = pts[0], last = pts[pts.length - 1];
  return (
    <Figure title={title} sub={sub} table={{ caption: title, columns: tableCols, rows: pts.map((p) => [xFmt(p[0]), p[1]]) }}>
      <div className="figure__plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${title}: from ${label(first[1])} to ${label(last[1])}`}>
          <YGrid y={y} ticks={yTicks} x0={m.l} x1={w - m.r} f={yFmt} unit={unit} />
          {ref1 && (
            <>
              <line x1={m.l} x2={w - m.r} y1={y(ref1.y)} y2={y(ref1.y)} stroke="var(--ink-2)" strokeDasharray="4 4" />
              <text className="annot annot--muted" x={m.l + 8} y={y(ref1.y) - 8}>{ref1.label}</text>
            </>
          )}
          {hx !== null && <line className="gridline" x1={x(hx)} x2={x(hx)} y1={m.t} y2={y(0)} stroke="var(--ink-2)" />}
          <path d={line(pts)!} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {pts.map((p) => <circle key={p[0]} cx={x(p[0])} cy={y(p[1])} r={p === last || p === first ? 5.5 : 3.5} fill={color} stroke="var(--surface)" strokeWidth={2} />)}
          <text className="label-strong" x={x(last[0]) + 10} y={y(last[1])} dy="0.32em">{label(last[1])}</text>
          <text className="label-strong" x={x(first[0])} y={y(first[1]) - 14} textAnchor="middle">{label(first[1])}</text>
          <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
          {(w < 560 ? xTicks.filter((_, i) => i % 2 === 0 || i === xTicks.length - 1 && xTicks.length % 2 === 1) : xTicks).map((t) => <text key={t} className="tick-label" x={x(t)} y={h - m.b + 22} textAnchor="middle">{xFmt(t)}</text>)}
          <rect x={m.l} y={m.t} width={w - m.l - m.r} height={h - m.t - m.b} fill="transparent"
            onPointerMove={(e) => {
              const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
              const v = x.invert(((e.clientX - r.left) / r.width) * w);
              const p = pts.reduce((a, b) => (Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a));
              setHx(p[0]);
              setTip({ x: clampTipX(x(p[0]), w), y: y(p[1]) - 8, title: xFmt(p[0]), rows: [{ label: tableCols[1], value: label(p[1]) }] });
            }}
            onPointerLeave={() => { setTip(null); setHx(null); }} />
        </svg>
        <Tooltip tip={tip} />
      </div>
    </Figure>
  );
}

/* ---------- single-series columns with labels on top ---------- */
export function Bars({ title, sub, data, color, yMax, yTicks, label, xTitle, tableCols, emphasize }: {
  title: string; sub?: string; data: [string, number][]; color: string; yMax: number; yTicks: number[];
  label: (v: number) => string; xTitle?: string; tableCols: [string, string]; emphasize?: string[];
}) {
  const { ref, w, h } = useBox(0.55, 260, 400);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const m = { t: 30, r: 10, b: xTitle ? 58 : 34, l: 50 };
  const x = d3.scaleBand<string>().domain(data.map((d) => d[0])).range([m.l, w - m.r]).padding(0.28);
  const y = d3.scaleLinear().domain([0, yMax]).range([h - m.b, m.t]);
  return (
    <Figure title={title} sub={sub} table={{ caption: title, columns: tableCols, rows: data.map((d) => [d[0], d[1]]) }}>
      <div className="figure__plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title}>
          <YGrid y={y} ticks={yTicks} x0={m.l} x1={w - m.r} />
          {data.map(([k, v], i) => {
            const strong = !emphasize || emphasize.includes(k);
            const showX = w >= 560 || data.length <= 5 || i % 2 === 0;
            return (
              <g key={k} onPointerEnter={() => setTip({ x: clampTipX(x(k)! + x.bandwidth() / 2, w), y: y(v) - 8, title: k, rows: [{ label: tableCols[1], value: label(v) }] })}
                onPointerLeave={() => setTip(null)}>
                <rect x={x(k)! - (x.step() - x.bandwidth()) / 2} y={m.t} width={x.step()} height={h - m.t - m.b} fill="transparent" />
                <path d={vBarPath(x(k)!, y(v), x.bandwidth(), y(0) - y(v))} fill={color} opacity={strong ? 1 : 0.4} />
                {strong && <text className="label-strong" x={x(k)! + x.bandwidth() / 2} y={y(v) - 8} textAnchor="middle">{label(v)}</text>}
                {showX && <text className="tick-label" x={x(k)! + x.bandwidth() / 2} y={h - (xTitle ? 58 : 34) + 22} textAnchor="middle">{k}</text>}
              </g>
            );
          })}
          <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
          {xTitle && <text className="axis-title" x={(m.l + w - m.r) / 2} y={h - 8} textAnchor="middle">{xTitle}</text>}
        </svg>
        <Tooltip tip={tip} />
      </div>
    </Figure>
  );
}

/* ---------- two series side by side per category ---------- */
export function Grouped({ title, sub, cats, a, b, names, colors, yMax, yTicks, label, legend }: {
  title: string; sub?: string; cats: string[]; a: number[]; b: number[]; names: [string, string]; colors: [string, string];
  yMax: number; yTicks: number[]; label: (v: number) => string; legend: LegendItem[];
}) {
  const { ref, w, h } = useBox(0.55, 280, 420);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const m = { t: 30, r: 10, b: 34, l: 54 };
  const x = d3.scaleBand<string>().domain(cats).range([m.l, w - m.r]).padding(0.22);
  const inner = d3.scaleBand<number>().domain([0, 1]).range([0, x.bandwidth()]).paddingInner(0.08);
  const y = d3.scaleLinear().domain([0, yMax]).range([h - m.b, m.t]);
  return (
    <Figure title={title} sub={sub} legend={legend}
      table={{ caption: title, columns: ["", names[0], names[1]], rows: cats.map((c, i) => [c, a[i], b[i]]) }}>
      <div className="figure__plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title}>
          <YGrid y={y} ticks={yTicks} x0={m.l} x1={w - m.r} f={(v) => label(v)} />
          {cats.map((c, i) => (
            <g key={c} onPointerEnter={() => setTip({ x: clampTipX(x(c)! + x.bandwidth() / 2, w), y: y(Math.max(a[i], b[i])) - 8, title: c, rows: [
              { label: names[0], value: label(a[i]), color: colors[0] }, { label: names[1], value: label(b[i]), color: colors[1] },
            ] })} onPointerLeave={() => setTip(null)}>
              <rect x={x(c)! - (x.step() - x.bandwidth()) / 2} y={m.t} width={x.step()} height={h - m.t - m.b} fill="transparent" />
              {[a[i], b[i]].map((v, j) => (
                <path key={j} d={vBarPath(x(c)! + inner(j)!, y(v), inner.bandwidth(), y(0) - y(v))} fill={colors[j]} />
              ))}
              <text className="tick-label" x={x(c)! + x.bandwidth() / 2} y={h - m.b + 22} textAnchor="middle">{c}</text>
            </g>
          ))}
          <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
        </svg>
        <Tooltip tip={tip} />
      </div>
    </Figure>
  );
}

/* ---------- one dot per year: crowd size vs death rate ---------- */
export function CrowdScatter({ data, r }: { data: [number, number, number][]; r: number }) {
  const { ref, w, h } = useBox(0.62, 300, 460);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const [hover, setHover] = React.useState<number | null>(null);
  const m = { t: 34, r: 20, b: 52, l: 50 };
  const xMax = Math.ceil(d3.max(data, (d) => d[1])! / 200) * 200;
  const yMax = Math.ceil(d3.max(data, (d) => d[2])!);
  const x = d3.scaleLinear().domain([0, xMax]).range([m.l, w - m.r]);
  const y = d3.scaleLinear().domain([0, yMax]).range([h - m.b, m.t]);
  const mx = d3.mean(data, (d) => d[1])!, my = d3.mean(data, (d) => d[2])!;
  const slope = d3.sum(data, (d) => (d[1] - mx) * (d[2] - my)) / d3.sum(data, (d) => (d[1] - mx) ** 2);
  const fy = (v: number) => my + slope * (v - mx);
  const xs = [d3.min(data, (d) => d[1])!, d3.max(data, (d) => d[1])!];
  const named = new Set([1996, 2014, 2015, 2019]);
  const del = React.useMemo(() => d3.Delaunay.from(data, (d) => x(d[1]), (d) => y(d[2])), [w, h]);
  return (
    <Figure title="Each dot is one year on Everest" sub={`1980–2019. Line: straight-line trend. Correlation r = ${r.toFixed(2).replace("-", "−")}`}
      table={{ caption: "People and death rate by year", columns: ["Year", "People", "Deaths per 100"], rows: data.map((d) => [d[0], d[1], d[2]]) }}>
      <div className="figure__plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Scatter of people per year against deaths per 100, sloping down, r ${r}`}>
          <YGrid y={y} ticks={d3.range(0, yMax + 1, 2)} x0={m.l} x1={w - m.r} />
          {x.ticks(w < 520 ? 3 : 6).map((t) => <text key={t} className="tick-label" x={x(t)} y={h - m.b + 22} textAnchor="middle">{fmt(t)}</text>)}
          <text className="axis-title" x={w - m.r} y={h - 6} textAnchor="end">People on Everest that year →</text>
          <text className="axis-title" x={m.l - 40} y={m.t - 16}>Deaths per 100 people</text>
          <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
          <line x1={x(xs[0])} x2={x(xs[1])} y1={y(fy(xs[0]))} y2={y(fy(xs[1]))} stroke="var(--ink)" strokeWidth={1.5} />
          {data.map((d) => (
            <circle key={d[0]} cx={x(d[1])} cy={y(d[2])} r={hover === d[0] ? 7 : 5} fill={COL.all} stroke="var(--surface)" strokeWidth={2} opacity={named.has(d[0]) || hover === d[0] ? 1 : 0.75} />
          ))}
          {data.filter((d) => named.has(d[0])).map((d) => {
            const right = x(d[1]) < w * 0.78;
            return <text key={d[0]} className="annot" x={x(d[1]) + (right ? 11 : -11)} y={y(d[2])} dy="0.32em" textAnchor={right ? "start" : "end"}>{d[0]}</text>;
          })}
          <rect x={0} y={0} width={w} height={h} fill="transparent"
            onPointerMove={(e) => {
              const b = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
              const d = data[del.find(((e.clientX - b.left) / b.width) * w, ((e.clientY - b.top) / b.height) * h)];
              setHover(d[0]);
              setTip({ x: clampTipX(x(d[1]), w), y: y(d[2]) - 8, title: String(d[0]), rows: [{ label: "People", value: fmt(d[1]) }, { label: "Deaths per 100", value: d[2].toFixed(1) }] });
            }}
            onPointerLeave={() => { setTip(null); setHover(null); }} />
        </svg>
        <Tooltip tip={tip} />
      </div>
    </Figure>
  );
}

/* ---------- where people died: height bands, two roles side by side ---------- */
export function DeathHeights({ heights, show = "both" }: { heights: { Members: number[]; "Hired staff": number[] }; show?: "both" | "Members" | "Hired staff" }) {
  const { ref, w, h } = useBox(0.58, 300, 440);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const m = { t: 40, r: 10, b: 52, l: 46 };
  const edges = d3.range(5000, 9001, 250);
  const bins = (arr: number[]) => edges.slice(0, -1).map((e0, i) => arr.filter((v) => v >= e0 && (v < edges[i + 1] || (i === edges.length - 2 && v <= edges[i + 1]))).length);
  const a = bins(heights.Members), b = bins(heights["Hired staff"]);
  const x = d3.scaleLinear().domain([5000, 9000]).range([m.l, w - m.r]);
  const yMax = Math.ceil((d3.max([...a, ...b])! + 2) / 10) * 10;
  const y = d3.scaleLinear().domain([0, yMax]).range([h - m.b, m.t]);
  const bandW = x(5250) - x(5000), bw = Math.max(2, bandW / 2 - 2);
  const medA = d3.median(heights.Members)!, medB = d3.median(heights["Hired staff"])!;
  return (
    <Figure title="Where people died on Everest" sub="Number of deaths in each 250 m band of height" legend={ROLES}
      table={{ caption: "Deaths by height", columns: ["Height band", "Members", "Hired staff"], rows: edges.slice(0, -1).map((e0, i) => [`${fmt(e0)}–${fmt(edges[i + 1])} m`, a[i], b[i]]) }}>
      <div className="figure__plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Histogram of death heights. Hired staff mostly between 5,400 and 6,100 m, median ${medB} m; members mostly above 7,800 m, median ${medA} m`}>
          <rect x={x(5400)} y={m.t - 26} width={x(6100) - x(5400)} height={h - m.b - m.t + 26} fill="var(--staff)" opacity={0.08} />
          <text className="annot" x={(x(5400) + x(6100)) / 2} y={m.t - 10} textAnchor="middle" fontWeight={600}>Khumbu Icefall</text>
          <rect x={x(8000)} y={m.t - 26} width={x(9000) - x(8000)} height={h - m.b - m.t + 26} fill="var(--clients)" opacity={0.07} />
          <text className="annot" x={(x(8000) + x(9000)) / 2} y={m.t - 10} textAnchor="middle" fontWeight={600}>Death zone</text>
          <YGrid y={y} ticks={d3.range(0, yMax + 1, 10)} x0={m.l} x1={w - m.r} />
          {edges.slice(0, -1).map((e0, i) => (
            <g key={e0} onPointerEnter={() => setTip({ x: clampTipX(x(e0 + 125), w), y: y(Math.max(a[i], b[i])) - 8, title: `${fmt(e0)}–${fmt(edges[i + 1])} m`, rows: [
              { label: "Members", value: String(a[i]), color: COL.members }, { label: "Hired staff", value: String(b[i]), color: COL.staff },
            ] })} onPointerLeave={() => setTip(null)}>
              <rect x={x(e0)} y={m.t} width={bandW} height={h - m.t - m.b} fill="transparent" />
              {a[i] > 0 && <path d={vBarPath(x(e0) + 1, y(a[i]), bw, y(0) - y(a[i]), 3)} fill={COL.members} opacity={show === "Hired staff" ? 0.12 : 1} style={{ transition: "opacity .3s" }} />}
              {b[i] > 0 && <path d={vBarPath(x(e0) + 1 + bw + 2, y(b[i]), bw, y(0) - y(b[i]), 3)} fill={COL.staff} opacity={show === "Members" ? 0.12 : 1} style={{ transition: "opacity .3s" }} />}
            </g>
          ))}
          <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
          {d3.range(5000, 9001, w < 560 ? 1000 : 500).map((t) => <text key={t} className="tick-label" x={x(t)} y={h - m.b + 22} textAnchor="middle">{fmt(t)}</text>)}
          <text className="axis-title" x={w - m.r} y={h - 6} textAnchor="end">Height (m) →</text>
          {show !== "both" && (
            <text className="annot" x={m.l + 6} y={m.t + 14} fontWeight={600}>
              {show}: median {fmt(show === "Members" ? medA : medB)} m
            </text>
          )}
        </svg>
        <Tooltip tip={tip} />
      </div>
    </Figure>
  );
}

/* ---------- causes of death: horizontal, two roles per cause ---------- */
export function Causes({ rows }: { rows: [string, number, number][] }) {
  const { ref, w } = useBox(0.5);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const rowH = 46, bar = 15;
  const narrow = w < 560;
  const m = { t: 6, r: 50, b: 30, l: narrow ? 140 : 170 };
  const h = m.t + rows.length * rowH + m.b;
  const xMax = Math.ceil(d3.max(rows, (r) => Math.max(r[1], r[2]))! / 10) * 10;
  const x = d3.scaleLinear().domain([0, xMax]).range([m.l, w - m.r]);
  return (
    <Figure title="How people died on Everest" sub="Share of each group’s deaths, by cause" legend={ROLES}
      table={{ caption: "Causes of death", columns: ["Cause", "Members %", "Hired staff %"], rows: rows.map((r) => [r[0], r[1], r[2]]) }}>
      <div className="figure__plot" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Avalanches cause most hired staff deaths; falls and altitude sickness cause most member deaths">
          {x.ticks(4).map((t) => (
            <g key={t}><line className="gridline" x1={x(t)} x2={x(t)} y1={m.t} y2={h - m.b} /><text className="tick-label" x={x(t)} y={h - 8} textAnchor="middle">{t}%</text></g>
          ))}
          {rows.map(([c, a, b], i) => {
            const cy = m.t + i * rowH + rowH / 2;
            return (
              <g key={c} onPointerEnter={() => setTip({ x: clampTipX(x(Math.max(a, b)), w), y: cy - bar - 4, title: c, rows: [
                { label: "Members", value: `${a}%`, color: COL.members }, { label: "Hired staff", value: `${b}%`, color: COL.staff },
              ] })} onPointerLeave={() => setTip(null)}>
                <rect x={0} y={cy - rowH / 2} width={w} height={rowH} fill="transparent" />
                <text className="tick-label tick-label--cat" x={m.l - 12} y={cy} dy="0.32em" textAnchor="end">{c}</text>
                <path d={hBarPath(x(0), cy - bar - 1, Math.max(1, x(a) - x(0)), bar, 3)} fill={COL.members} />
                <path d={hBarPath(x(0), cy + 1, Math.max(1, x(b) - x(0)), bar, 3)} fill={COL.staff} />
                {i < 2 && <>
                  <text className="label-strong" x={x(a) + 8} y={cy - bar / 2 - 1} dy="0.32em">{Math.round(a)}%</text>
                  <text className="label-strong" x={x(b) + 8} y={cy + bar / 2 + 1} dy="0.32em">{Math.round(b)}%</text>
                </>}
              </g>
            );
          })}
          <line className="baseline" x1={x(0)} x2={x(0)} y1={m.t} y2={h - m.b} />
        </svg>
        <Tooltip tip={tip} />
      </div>
    </Figure>
  );
}

/* ---------- two big numbers ---------- */
export function BigPair({ title, sub, a, b, foot }: { title: string; sub: string; a: { label: string; v: string; cls: string }; b: { label: string; v: string; cls: string }; foot?: React.ReactNode }) {
  return (
    <Figure title={title} sub={sub} foot={foot}>
      <div className="bigpair">
        {[a, b].map((s) => (
          <div key={s.label}>
            <div className="bigpair__v">{s.v}</div>
            <div className="bigpair__l"><span className={s.cls}>{s.label}</span></div>
          </div>
        ))}
      </div>
    </Figure>
  );
}
