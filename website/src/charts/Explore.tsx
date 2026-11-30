// The interactive pieces: things the viewer controls.
import React from "react";
import * as d3 from "d3";
import { useWidth } from "../hooks";
import { Figure, Tooltip, Tip, vBarPath, clampTipX } from "../components/Figure";
import { D, fmt, signed } from "../data";
import { COL, ROLES } from "./Charts";
import { WIRE } from "../variant";
import { Stamp } from "../components/Wire";

function Seg<T extends string>({ value, options, onChange, label, id }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string; id: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} id={`${id}-${v.toLowerCase().replace(/\s+/g, "-")}`} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

const Dot = ({ c }: { c: string }) => <i style={{ background: c }} />;

/* ================================================================ Q1: year slider */
export function YearExplorer() {
  const rows = D.year_stats;
  const years = rows.map((r) => r[0]);
  const [year, setYear] = React.useState(years[years.length - 1]);
  const [playing, setPlaying] = React.useState(false);
  const [ref, w] = useWidth<HTMLDivElement>();
  const h = Math.round(Math.max(260, Math.min(360, w * 0.42)));
  const m = { t: 24, r: 10, b: 34, l: 50 };
  const x = d3.scaleBand<number>().domain(years).range([m.l, w - m.r]).paddingInner(0.2);
  const y = d3.scaleLinear().domain([0, 1200]).range([h - m.b, m.t]);
  const bw = Math.min(26, x.bandwidth());

  React.useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setYear((cur) => {
        const i = years.indexOf(cur);
        if (i >= years.length - 1) { setPlaying(false); return cur; }
        return years[i + 1];
      });
    }, 110);
    return () => clearInterval(t);
  }, [playing]);

  const play = () => {
    if (playing) { setPlaying(false); return; }
    if (year === years[years.length - 1]) setYear(years[0]);
    setPlaying(true);
  };
  const pick = (e: React.PointerEvent<SVGRectElement>) => {
    const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * w;
    const i = Math.max(0, Math.min(years.length - 1, Math.floor((px - m.l) / x.step())));
    setPlaying(false);
    setYear(years[i]);
  };
  const cur = rows.find((r) => r[0] === year)!;
  const cx = x(year)! + x.bandwidth() / 2;

  return (
    <div className="explore">
      <Figure title="People on Everest each year" sub="Drag across the chart, or press play" legend={ROLES}
        table={{ caption: "People, summits and deaths on Everest by year", columns: ["Year", "Members", "Hired staff", "Summits", "Deaths"], rows: rows.filter((r) => r[1] + r[2] > 0).map((r) => [...r]) }}>
        <div className="figure__plot" ref={ref}>
          <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Stacked columns of members and hired staff on Everest per year. Selected: ${year}, ${cur[1] + cur[2]} people`}>
            {[0, 400, 800, 1200].map((t) => (
              <g key={t}><line className="gridline" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} /><text className="tick-label" x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{fmt(t)}</text></g>
            ))}
            {rows.map(([yr, a, b]) => {
              const x0 = x(yr)! + (x.bandwidth() - bw) / 2, aTop = y(a), bTop = y(a + b), r = Math.min(4, bw / 2);
              const on = yr <= year;
              return (
                <g key={yr} opacity={yr === year ? 1 : on ? 0.55 : 0.12} style={{ transition: "opacity .2s" }}>
                  {a > 0 && <path d={b > 0 ? `M${x0},${y(0)}V${aTop}H${x0 + bw}V${y(0)}Z` : vBarPath(x0, aTop, bw, y(0) - aTop, r)} fill={COL.members} />}
                  {b > 0 && <path d={vBarPath(x0, bTop, bw, Math.max(0, aTop - 2 - bTop), r)} fill={COL.staff} />}
                </g>
              );
            })}
            <line x1={cx} x2={cx} y1={m.t} y2={y(0)} stroke="var(--ink)" strokeWidth={1} strokeDasharray="3 3" />
            <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
            {[1950, 1970, 1990, 2010].map((t) => <text key={t} className="tick-label" x={x(t)! + x.bandwidth() / 2} y={h - m.b + 22} textAnchor="middle">{t}</text>)}
            <rect x={m.l} y={m.t} width={w - m.l - m.r} height={h - m.t - m.b} fill="transparent" style={{ cursor: "pointer", touchAction: "none" }}
              onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); pick(e); }}
              onPointerMove={(e) => { if (e.buttons) pick(e); }} />
          </svg>
        </div>
      </Figure>
      <div className="panel">
        <span className="panel__label">Pick a year</span>
        <div className="scrub">
          <button type="button" className="play" aria-pressed={playing} onClick={play}>{playing ? "Pause" : "▶ Play"}</button>
          <input id="year-slider" type="range" min={years[0]} max={years[years.length - 1]} step={1} value={year} aria-label="Year"
            onChange={(e) => { setPlaying(false); setYear(Number(e.target.value)); }} />
        </div>
        <div className="readout" aria-live="polite">
          <div className="big"><span>Year</span><strong>{year}</strong></div>
          <div><span><Dot c={COL.members} />Members</span><strong>{fmt(cur[1])}</strong></div>
          <div><span><Dot c={COL.staff} />Hired staff</span><strong>{fmt(cur[2])}</strong></div>
          <div><span>Summits</span><strong>{fmt(cur[3])}</strong></div>
          <div><span>Deaths</span><strong>{fmt(cur[4])}</strong></div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================ Q2: raw vs trend removed */
export function CrowdToggle() {
  const [mode, setMode] = React.useState<"raw" | "trend">("raw");
  const [tip, setTip] = React.useState<Tip | null>(null);
  const [ref, w] = useWidth<HTMLDivElement>();
  const h = Math.round(Math.max(280, Math.min(380, w * 0.46)));
  const m = { t: 30, r: 20, b: 54, l: 54 };
  const raw = D.crowd, det = D.crowd_detrended;
  const pts = raw.map((r, i) => ({ year: r[0], x: mode === "raw" ? r[1] : det[i][1], y: mode === "raw" ? r[2] : det[i][2], people: r[1], rate: r[2] }));
  const xAbs = Math.ceil(d3.max(det, (d) => Math.abs(d[1]))! / 100) * 100;
  const yAbs = Math.ceil(d3.max(det, (d) => Math.abs(d[2]))!);
  const x = mode === "raw"
    ? d3.scaleLinear().domain([0, Math.ceil(d3.max(raw, (d) => d[1])! / 200) * 200]).range([m.l, w - m.r])
    : d3.scaleLinear().domain([-xAbs, xAbs]).range([m.l, w - m.r]);
  const y = mode === "raw"
    ? d3.scaleLinear().domain([0, Math.ceil(d3.max(raw, (d) => d[2])!)]).range([h - m.b, m.t])
    : d3.scaleLinear().domain([-yAbs, yAbs]).range([h - m.b, m.t]);
  const mx = d3.mean(pts, (p) => p.x)!, my = d3.mean(pts, (p) => p.y)!;
  const slope = d3.sum(pts, (p) => (p.x - mx) * (p.y - my)) / d3.sum(pts, (p) => (p.x - mx) ** 2);
  const [x0, x1] = d3.extent(pts, (p) => p.x) as [number, number];
  const r = mode === "raw" ? D.q2.r_raw : D.q2.r_detrended;
  const named = new Set([1996, 2014, 2015, 2019]);
  const del = React.useMemo(() => d3.Delaunay.from(pts, (p) => x(p.x), (p) => y(p.y)), [w, h, mode]);

  return (
    <div className="explore">
      <Figure title={mode === "raw" ? "Each dot is a year, 1980–2019" : "Same years, time trend taken out"}
        sub={mode === "raw" ? "Crowd size vs deaths per 100 people" : "Above or below the trend, for both"}
        table={{ caption: "Crowd size and death rate", columns: ["Year", "People", "Deaths per 100", "People vs trend", "Deaths per 100 vs trend"], rows: raw.map((rr, i) => [rr[0], rr[1], rr[2], det[i][1], det[i][2]]) }}>
        <div className="figure__plot" ref={ref}>
          <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Scatter of crowd size against death rate, correlation ${r}`}>
            {y.ticks(5).map((t) => (
              <g key={`y${t}`}><line className="gridline" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} /><text className="tick-label" x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{t > 0 && mode === "trend" ? `+${t}` : t}</text></g>
            ))}
            {x.ticks(w < 520 ? 3 : 6).map((t) => <text key={`x${t}`} className="tick-label" x={x(t)} y={h - m.b + 22} textAnchor="middle">{t > 0 && mode === "trend" ? `+${fmt(t)}` : fmt(t)}</text>)}
            {mode === "trend" && <line x1={x(0)} x2={x(0)} y1={m.t} y2={h - m.b} stroke="var(--ink-2)" strokeWidth={1} />}
            <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
            <text className="axis-title" x={w - m.r} y={h - 6} textAnchor="end">{mode === "raw" ? "People on Everest that year →" : "More people than the trend →"}</text>
            <text className="axis-title" x={m.l - 46} y={m.t - 14}>{mode === "raw" ? "Deaths per 100 people" : "Deadlier than the trend ↑"}</text>
            <line x1={x(x0)} x2={x(x1)} y1={y(my + slope * (x0 - mx))} y2={y(my + slope * (x1 - mx))} stroke="var(--ink)" strokeWidth={2} />
            {pts.map((p) => (
              <g key={p.year} className="anim" style={{ transform: `translate(${x(p.x)}px, ${y(p.y)}px)` }}>
                <circle r={named.has(p.year) ? 6 : 5} fill={COL.all} stroke="var(--surface)" strokeWidth={2} />
                {named.has(p.year) && <text className="annot" x={9} dy="0.32em">{p.year}</text>}
              </g>
            ))}
            <rect x={0} y={0} width={w} height={h} fill="transparent"
              onPointerMove={(e) => {
                const b = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                const p = pts[del.find(((e.clientX - b.left) / b.width) * w, ((e.clientY - b.top) / b.height) * h)];
                setTip({ x: clampTipX(x(p.x), w), y: y(p.y) - 10, title: String(p.year), rows: [{ label: "People", value: fmt(p.people) }, { label: "Deaths per 100", value: p.rate.toFixed(1) }] });
              }}
              onPointerLeave={() => setTip(null)} />
          </svg>
          {WIRE && mode === "trend" && <Stamp style={{ right: 16, top: 0 }}>Trend removed</Stamp>}
          <Tooltip tip={tip} />
        </div>
      </Figure>
      <div className="panel">
        <span className="panel__label">Switch</span>
        <Seg id="crowd" label="View" value={mode} onChange={setMode} options={[["raw", "As measured"], ["trend", "Time trend taken out"]]} />
        <div className="rbig">r = {signed(r)}<small>crowd size vs death rate</small></div>
        {mode === "raw"
          ? <p>Busier years, fewer deaths. But both just follow time.</p>
          : <p>Take time out and the link is gone.</p>}
      </div>
    </div>
  );
}

/* ================================================================ Q2 context: the eight-thousanders */
export function PeaksExplorer() {
  type Metric = "people" | "summits";
  const [metric, setMetric] = React.useState<Metric>("people");
  const [tip, setTip] = React.useState<Tip | null>(null);
  const [ref, w] = useWidth<HTMLDivElement>();
  const idx = metric === "people" ? 5 : 6;
  const order = [...D.peaks].sort((a, b) => (b[idx] as number) - (a[idx] as number)).map((p) => p[0]);
  const rowH = 44, bar = 22;
  const narrow = w < 560;
  const m = { t: 4, r: 56, b: 30, l: narrow ? 120 : 150 };
  const h = m.t + D.peaks.length * rowH + m.b;
  const max = Math.ceil(d3.max(D.peaks, (p) => p[idx] as number)! / 5) * 5;
  const x = d3.scaleLinear().domain([0, max]).range([m.l, w - m.r]);
  return (
    <div className="explore">
      <Figure title="Deaths on the 8,000 m peaks" sub={metric === "people" ? "Per 100 people" : "Per 100 summits"}
        table={{ caption: "Eight-thousanders", columns: ["Peak", "Height (m)", "People", "Summits", "Deaths", "Per 100 people", "Per 100 summits"], rows: D.peaks.map((p) => [...p]) }}>
        <div className="figure__plot" ref={ref}>
          <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Peaks ranked by deaths per 100 ${metric}`}>
            {x.ticks(5).map((t) => <g key={t}><line className="gridline" x1={x(t)} x2={x(t)} y1={m.t} y2={h - m.b} /><text className="tick-label" x={x(t)} y={h - 8} textAnchor="middle">{t}</text></g>)}
            {D.peaks.map((p) => {
              const i = order.indexOf(p[0]);
              const v = p[idx] as number;
              const ev = p[0] === "Everest";
              return (
                <g key={p[0]} className="anim" style={{ transform: `translateY(${m.t + i * rowH}px)` }}
                  onPointerEnter={() => setTip({ x: clampTipX(x(v), w), y: m.t + i * rowH + 6, title: p[0], rows: [
                    { label: "People", value: fmt(p[2]) }, { label: "Summits", value: fmt(p[3]) }, { label: "Deaths", value: fmt(p[4]) },
                  ] })} onPointerLeave={() => setTip(null)}>
                  <rect x={0} y={0} width={w} height={rowH} fill="transparent" />
                  <text className="tick-label tick-label--cat" x={m.l - 12} y={rowH / 2} dy="0.32em" textAnchor="end" style={{ fontWeight: ev ? 700 : 400, fill: ev ? "var(--ink)" : undefined }}>{p[0]}</text>
                  <rect className="anim" x={x(0)} y={(rowH - bar) / 2} height={bar} rx={3} style={{ width: Math.max(1, x(v) - x(0)) }} fill={ev ? "var(--ink)" : COL.all} />
                  <text className="label-strong anim" y={rowH / 2} dy="0.32em" style={{ transform: `translateX(${x(v) + 8}px)` }}>{v.toFixed(1)}</text>
                </g>
              );
            })}
            <line className="baseline" x1={x(0)} x2={x(0)} y1={m.t} y2={h - m.b} />
          </svg>
          <Tooltip tip={tip} />
        </div>
      </Figure>
      <div className="panel">
        <span className="panel__label">Measure</span>
        <Seg id="peaks" label="Measure" value={metric} onChange={setMetric} options={[["people", "Per 100 people"], ["summits", "Per 100 summits"]]} />
        <p>Everest is one of the <b>safer</b> ones either way.</p>
      </div>
    </div>
  );
}

/* ================================================================ Q3: first look vs full counts */
export function RiskToggle() {
  const [mode, setMode] = React.useState<"first" | "full">("first");
  const [tip, setTip] = React.useState<Tip | null>(null);
  const [ref, w] = useWidth<HTMLDivElement>();
  const h = Math.round(Math.max(260, Math.min(360, w * 0.44)));
  const m = { t: 30, r: 10, b: 34, l: 50 };
  const rows = (mode === "first" ? D.first_look_decade : D.fair_rates);
  const yMax = mode === "first" ? Math.ceil(d3.max(D.first_look_decade, (r) => Math.max(r[1], r[2]))! / 10) * 10 : Math.ceil(d3.max(D.fair_rates, (r) => Math.max(r[1], r[2]))!);
  const x = d3.scaleBand<number>().domain(rows.map((r) => r[0])).range([m.l, w - m.r]).padding(0.22);
  const inner = d3.scaleBand<number>().domain([0, 1]).range([0, x.bandwidth()]).paddingInner(0.08);
  const y = d3.scaleLinear().domain([0, yMax]).range([h - m.b, m.t]);
  const q3 = D.q3;
  const val = (v: number) => (v >= 10 ? v.toFixed(0) : v.toFixed(1));
  return (
    <div className="explore">
      <Figure title="Deaths per 100 people, by decade" sub={mode === "first" ? "Only staff listed by name" : "Every staff member on every trip"} legend={ROLES}
        table={{ caption: "Death rates by decade and role", columns: ["Decade", "First look: members", "First look: hired staff", "Full counts: members", "Full counts: hired staff"],
          rows: D.fair_rates.map((f, i) => [`${f[0]}s`, D.first_look_decade[i][1], D.first_look_decade[i][2], f[1], f[2]]) }}>
        <div className="figure__plot" ref={ref}>
          <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Grouped bars of deaths per 100 by decade, ${mode === "first" ? "first look" : "full counts"}`}>
            {y.ticks(4).map((t) => <g key={`${mode}${t}`}><line className="gridline" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} /><text className="tick-label" x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{t}</text></g>)}
            {rows.map((r) => (
              <g key={r[0]} onPointerEnter={() => setTip({ x: clampTipX(x(r[0])! + x.bandwidth() / 2, w), y: y(Math.max(r[1], r[2])) - 10, title: `${r[0]}s`, rows: [
                { label: "Members", value: r[1].toFixed(2), color: COL.members }, { label: "Hired staff", value: r[2].toFixed(2), color: COL.staff },
              ] })} onPointerLeave={() => setTip(null)}>
                <rect x={x(r[0])! - (x.step() - x.bandwidth()) / 2} y={m.t} width={x.step()} height={h - m.t - m.b} fill="transparent" />
                {[r[1], r[2]].map((v, j) => (
                  <g key={j}>
                    <rect className="anim" x={x(r[0])! + inner(j)!} width={inner.bandwidth()} rx={3} style={{ y: y(v), height: Math.max(0, y(0) - y(v)) }} fill={j ? COL.staff : COL.members} />
                    <text className="label-strong anim" x={x(r[0])! + inner(j)! + inner.bandwidth() / 2} textAnchor="middle" style={{ transform: `translateY(${y(v) - 8}px)` }}>{val(v)}</text>
                  </g>
                ))}
                <text className="tick-label" x={x(r[0])! + x.bandwidth() / 2} y={h - m.b + 22} textAnchor="middle">{r[0]}s</text>
              </g>
            ))}
            <line className="baseline" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
          </svg>
          {WIRE && mode === "full" && <Stamp style={{ right: 16, top: 0 }}>Recounted</Stamp>}
          <Tooltip tip={tip} />
        </div>
      </Figure>
      <div className="panel">
        <span className="panel__label">Count</span>
        <Seg id="risk" label="Count" value={mode} onChange={setMode} options={[["first", "First look"], ["full", "Full counts"]]} />
        <div className="readout">
          <div><span><Dot c={COL.staff} />Staff</span><strong>{(mode === "first" ? q3.first_look_staff : q3.fair_staff).toFixed(2)}</strong></div>
          <div><span><Dot c={COL.members} />Members</span><strong>{(mode === "first" ? q3.first_look_members : q3.fair_members).toFixed(2)}</strong></div>
        </div>
        {mode === "first"
          ? <p>Before 2000, most staff were never listed by name. The ones listed were often the ones who died.</p>
          : <p>Count everyone, and staff die <b>less</b> often.</p>}
      </div>
    </div>
  );
}

/* ================================================================ Q3: where people died, with a role filter */
export function HeightsFilter({ children }: { children: (show: "both" | "Members" | "Hired staff") => React.ReactNode }) {
  const [show, setShow] = React.useState<"both" | "Members" | "Hired staff">("both");
  return (
    <div>
      <Seg id="heights" label="Show" value={show} onChange={setShow} options={[["both", "Both"], ["Members", "Members"], ["Hired staff", "Hired staff"]]} />
      <div style={{ marginTop: 14 }}>{children(show)}</div>
    </div>
  );
}
