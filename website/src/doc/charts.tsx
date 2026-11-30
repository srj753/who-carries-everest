// Open charts for the documentary design. Every mark comes from site_data.json.
import React from "react";
import * as d3 from "d3";
import { D, fmt, signed } from "../data";
import { useWidth, prefersReducedMotion } from "../hooks";
import { Toggle, Numbers, V } from "./parts";

const M = "var(--member)", S = "var(--staff)", G = "var(--carbon)";
// The slide deck sets __STAGE_H__ so charts size to the 1080px stage, not the browser window.
const vh = () => (typeof window === "undefined" ? 900 : ((window as unknown as { __STAGE_H__?: number }).__STAGE_H__ ?? window.innerHeight));
/** Keep a chart's own toggle state, but follow a value the parent pushes in (used by the slide deck). */
function useSynced<T>(pushed: T | undefined, initial: T): [T, (v: T) => void] {
  const [v, setV] = React.useState<T>(pushed ?? initial);
  React.useEffect(() => { if (pushed !== undefined) setV(pushed); }, [pushed]);
  return [v, setV];
}

function Frame({ title, sub, children, foot, legend }: { title: string; sub?: string; children: React.ReactNode; foot?: React.ReactNode; legend?: boolean }) {
  return (
    <figure className="chart">
      <figcaption className="chart__head">
        <span className="chart__title">{title}</span>
        {sub && <span className="chart__sub">{sub}</span>}
        {legend && <span className="chart__legend"><i style={{ background: M }} />Members<i style={{ background: S }} />Hired staff</span>}
      </figcaption>
      {children}
      {foot}
    </figure>
  );
}

/* ------------------------------------------------------------------ annual participants */
export function Annual({ highlight, autoplay = false, speed = 450 }: { highlight: "none" | "before" | "after"; autoplay?: boolean; speed?: number }) {
  const rows = D.year_stats;
  const years = rows.map((r) => r[0]);
  const [box, w] = useWidth<HTMLDivElement>(800);
  const h = Math.max(240, Math.min(w * 0.52, vh() - 330, 440));
  const m = { l: 52, r: 8, t: 14, b: 26 };
  const x = d3.scaleBand<number>().domain(years).range([m.l, w - m.r]).padding(0.18);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r[1] + r[2])!]).nice().range([h - m.b, m.t]);
  const [year, setYear] = React.useState(years[years.length - 1]);
  const [playing, setPlaying] = React.useState(false);
  const sel = rows.find((r) => r[0] === year)!;

  // play at a readable pace; stop when the chart leaves the screen
  React.useEffect(() => {
    if (!playing) return;
    const last = years[years.length - 1];
    const t = window.setInterval(() => setYear((v) => { if (v >= last) { setPlaying(false); return v; } return v + 1; }), speed);
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setPlaying(false); });
    if (box.current) io.observe(box.current);
    return () => { clearInterval(t); io.disconnect(); };
  }, [playing]);

  React.useEffect(() => { if (autoplay) { setYear(years[0]); setPlaying(true); } }, [autoplay]);
  const togglePlay = () => { if (!playing && year >= years[years.length - 1]) setYear(years[0]); setPlaying(!playing); };

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.max(0, Math.min(years.length - 1, Math.floor((px - m.l) / x.step())));
    setPlaying(false); setYear(years[i]);
  };
  const dim = (yr: number) => (highlight === "before" && yr >= 1990) || (highlight === "after" && yr < 1990);
  const x90 = x(1990)! - (x.step() * x.padding()) / 2;
  const tickYears = years.filter((v) => v % (w < 560 ? 20 : 10) === 0);

  return (
    <Frame title="People on Everest expeditions, each year" sub={`Person-trips, ${years[0]}–${years[years.length - 1]}. Drag across the chart to pick a year.`} legend
      foot={<Numbers cols={["Year", "Members", "Hired staff", "Summits", "Deaths"]} rows={rows} />}>
      <div ref={box} className="chart__plot">
        <svg width={w} height={h} role="img" aria-label={`Stacked bars of members and hired staff on Everest each year. ${year}: ${fmt(sel[1])} members, ${fmt(sel[2])} hired staff.`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); }}
          onPointerMove={(e) => { if (e.buttons) pick(e); }} style={{ touchAction: "pan-y" }}>
          {y.ticks(4).map((t) => (
            <g key={t}><line className="grid-l" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} /><text className="tick" x={m.l - 8} y={y(t) + 4} textAnchor="end">{fmt(t)}</text></g>
          ))}
          {rows.map(([yr, mem, st]) => (
            <g key={yr} className="annual__bar" opacity={yr === year ? 1 : dim(yr) ? 0.2 : 0.72}>
              <rect x={x(yr)} width={x.bandwidth()} y={y(mem)} height={y(0) - y(mem)} fill={M} />
              <rect x={x(yr)} width={x.bandwidth()} y={y(mem + st)} height={Math.max(0, y(mem) - y(mem + st) - 1)} fill={S} />
            </g>
          ))}
          <line className="mark-l" x1={x90} x2={x90} y1={m.t - 4} y2={h - m.b} />
          <text className="mark-t" x={x90 + 6} y={m.t + 8}>1990</text>
          <line className="cursor-l" x1={x(year)! + x.bandwidth() / 2} x2={x(year)! + x.bandwidth() / 2} y1={m.t} y2={h - m.b} />
          <line className="axis-l" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
          {tickYears.map((t) => <text key={t} className="tick" x={x(t)! + x.bandwidth() / 2} y={h - 6} textAnchor="middle">{t}</text>)}
        </svg>
      </div>
      <div className="controls">
        <button type="button" className="play" aria-pressed={playing} onClick={togglePlay}>{playing ? "Pause" : "Play"}</button>
        <label className="slider"><span>Year</span>
          <input type="range" min={years[0]} max={years[years.length - 1]} step={1} value={year}
            onChange={(e) => { setPlaying(false); setYear(+e.target.value); }} />
        </label>
        <dl className="readout" aria-live="polite">
          <div className="readout__year"><dt>Year</dt><dd>{year}</dd></div>
          <div><dt><i style={{ background: M }} />Members</dt><dd>{fmt(sel[1])}</dd></div>
          <div><dt><i style={{ background: S }} />Hired staff</dt><dd>{fmt(sel[2])}</dd></div>
          <div><dt>Summits</dt><dd>{fmt(sel[3])}</dd></div>
          <div><dt>Deaths</dt><dd>{fmt(sel[4])}</dd></div>
        </dl>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ small decade charts */
function DecadeBars({ title, sub, data, unit, color, cols }: { title: string; sub: string; data: [number, number][]; unit: string; color: string; cols: string[] }) {
  const [box, w] = useWidth<HTMLDivElement>(420);
  const onStage = (window as unknown as { __STAGE_H__?: number }).__STAGE_H__ !== undefined;
  const h = Math.min(onStage ? 440 : 260, Math.max(200, w * 0.5));
  const m = { l: 8, r: 8, t: 22, b: 24 };
  const x = d3.scaleBand<number>().domain(data.map((d) => d[0])).range([m.l, w - m.r]).padding(0.3);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => d[1])! * 1.05]).range([h - m.b, m.t]);
  return (
    <Frame title={title} sub={sub} foot={<Numbers cols={cols} rows={data.map(([d, v]) => [`${d}s`, v])} />}>
      <div ref={box} className="chart__plot">
        <svg width={w} height={h} role="img" aria-label={`${title}: ${data.map(([d, v]) => `${d}s ${v}${unit}`).join(", ")}`}>
          {data.map(([d, v]) => (
            <g key={d}>
              <rect x={x(d)} width={x.bandwidth()} y={y(v)} height={y(0) - y(v)} fill={color} />
              <text className="val" x={x(d)! + x.bandwidth() / 2} y={y(v) - 6} textAnchor="middle">{v}{unit}</text>
              <text className="tick" x={x(d)! + x.bandwidth() / 2} y={h - 6} textAnchor="middle">{`${String(d).slice(2)}s`}</text>
            </g>
          ))}
          <line className="axis-l" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
        </svg>
      </div>
    </Frame>
  );
}
export const AgencyShare = () => (
  <DecadeBars title="Expeditions run by an agency" sub="Share of Everest expeditions with a trekking agency, by decade" data={D.agency_share.map(([d, v]) => [d, Math.round(v)])} unit="%" color={G} cols={["Decade", "% of expeditions"]} />
);
export const Countries = () => (
  <DecadeBars title="Countries members came from" sub="Distinct citizenships among members, by decade" data={D.countries} unit="" color={M} cols={["Decade", "Countries"]} />
);
export const PerSummit = () => (
  <DecadeBars title="Deaths per 100 summits, by decade" sub="All deaths on Everest ÷ all summits, ×100. Not a per-person probability." data={D.per_summit} unit="" color={G} cols={["Decade", "Deaths per 100 summits"]} />
);

/* ------------------------------------------------------------------ crowding */
export function Crowd({ view }: { view?: "raw" | "trend" } = {}) {
  const [mode, setMode] = useSynced<"raw" | "trend">(view, "raw");
  const [box, w] = useWidth<HTMLDivElement>(800);
  const h = Math.max(260, Math.min(w * 0.5, vh() - 320, 420));
  const m = { l: 48, r: 16, t: 16, b: 40 };
  const raw = D.crowd.map(([yr, p, r]) => ({ yr, x: p, y: r }));
  const det = D.crowd_detrended.map(([yr, p, r]) => ({ yr, x: p, y: r }));
  const pts = mode === "raw" ? raw : det;
  const xs = d3.scaleLinear().domain(d3.extent(pts, (p) => p.x) as [number, number]).nice().range([m.l, w - m.r]);
  const ys = d3.scaleLinear().domain(d3.extent(pts, (p) => p.y) as [number, number]).nice().range([h - m.b, m.t]);
  if (mode === "raw") { xs.domain([0, xs.domain()[1]]); ys.domain([0, ys.domain()[1]]); }
  const label = new Set(w < 560 ? [1996, 2019] : [1996, 2014, 2015, 2019]);
  const r = mode === "raw" ? D.q2.r_raw : D.q2.r_detrended;
  const meta = D.crowd_meta;
  return (
    <Frame title="Crowd size and death rate, one dot per year"
      sub={mode === "raw" ? "As measured: people on Everest that year vs deaths per 100 of them" : "Trend removed: how far each year sat above or below its straight-line trend"}
      foot={<Numbers cols={["Year", "People", "Deaths per 100", "People above trend", "Deaths per 100 above trend"]} rows={D.crowd.map((c, i) => [c[0], c[1], c[2], D.crowd_detrended[i][1], D.crowd_detrended[i][2]])} />}>
      <div className="controls controls--top">
        <Toggle label="View" value={mode} options={[["raw", "As measured"], ["trend", "Trend removed"]]} onChange={setMode} />
        <dl className="readout readout--inline" aria-live="polite">
          <div><dt>Correlation</dt><dd>r = {signed(r)}</dd></div>
          <div><dt>Years</dt><dd>n = <V v={meta?.n} />{meta && <small> ({meta.start}–{meta.end})</small>}</dd></div>
        </dl>
      </div>
      <div ref={box} className="chart__plot">
        <svg width={w} height={h} role="img" aria-label={`Scatterplot, ${mode === "raw" ? "as measured" : "trend removed"}. Correlation r = ${signed(r)}.`}>
          {ys.ticks(5).map((t) => <g key={t}><line className={t === 0 ? "axis-l" : "grid-l"} x1={m.l} x2={w - m.r} y1={ys(t)} y2={ys(t)} /><text className="tick" x={m.l - 8} y={ys(t) + 4} textAnchor="end">{signed(t).replace(".00", "")}</text></g>)}
          {xs.ticks(w < 560 ? 4 : 7).map((t) => <g key={t}>{mode === "trend" && t === 0 && <line className="axis-l" x1={xs(0)} x2={xs(0)} y1={m.t} y2={h - m.b} />}<text className="tick" x={xs(t)} y={h - m.b + 18} textAnchor="middle">{mode === "trend" && t > 0 ? "+" : ""}{fmt(t).replace("-", "−")}</text></g>)}
          <text className="axis-t" x={w - m.r} y={h - 4} textAnchor="end">{mode === "raw" ? "People on Everest that year →" : "People above trend →"}</text>
          <text className="axis-t" x={m.l} y={m.t - 4}>{mode === "raw" ? "Deaths per 100 people" : "Deaths per 100, above trend"}</text>
          {pts.map((p) => (
            <g key={p.yr} className="dot" style={{ transform: `translate(${xs(p.x)}px, ${ys(p.y)}px)` }}>
              <circle r={label.has(p.yr) ? 5.5 : 4.5} className={label.has(p.yr) ? "dot--key" : ""}><title>{`${p.yr}`}</title></circle>
              {label.has(p.yr) && (xs(p.x) > w - 50 ? <text x={-8} y={-8} textAnchor="end" className="val">{p.yr}</text> : <text x={8} y={4} className="val">{p.yr}</text>)}
            </g>
          ))}
        </svg>
      </div>
      <p className="chart__note">Each dot keeps its year in both views. A correlation, not a cause: crowds and death rates both moved with time.</p>
    </Frame>
  );
}

/* ------------------------------------------------------------------ other 8,000 m peaks */
export function Peaks({ by }: { by?: "people" | "summits" } = {}) {
  const [metric, setMetric] = useSynced<"people" | "summits">(by, "people");
  const [box, w] = useWidth<HTMLDivElement>(700);
  const rowH = 38, m = { l: w < 560 ? 124 : 160, r: w < 560 ? 52 : 230, t: 6 };
  const rows = D.peaks.map((p) => ({ name: p[0], people: p[2], summits: p[3], deaths: p[4], v: metric === "people" ? p[5] : p[6] }))
    .sort((a, b) => b.v - a.v);
  const order = D.peaks.map((p) => p[0]);
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.v)!]).range([m.l, w - m.r]);
  const h = m.t + rows.length * rowH;
  return (
    <Frame title="Everest next to the other 8,000 m peaks" sub={`${D.peaks_meta?.rule ?? ""}, ${D.peaks_meta?.start ?? ""}–${D.peaks_meta?.end ?? ""}. Same rule for every peak.`}
      foot={<Numbers cols={["Peak", "Person-trips", "Summits", "Deaths", "Per 100 person-trips", "Per 100 summits"]} rows={D.peaks.map((p) => [p[0], p[2], p[3], p[4], p[5], p[6]])} />}>
      <div className="controls controls--top">
        <Toggle label="Deaths" value={metric} options={[["people", "Per 100 person-trips"], ["summits", "Per 100 summits"]]} onChange={setMetric} />
      </div>
      <div ref={box} className="chart__plot">
        <svg width={w} height={h} role="img" aria-label={`Deaths ${metric === "people" ? "per 100 person-trips" : "per 100 summits"}: ${rows.map((r) => `${r.name} ${r.v}`).join(", ")}`}>
          {order.map((name) => {
            const i = rows.findIndex((r) => r.name === name), r = rows[i], ev = name === "Everest";
            return (
              <g key={name} className="peak-row" style={{ transform: `translateY(${m.t + i * rowH}px)` }}>
                <text className={"cat" + (ev ? " cat--key" : "")} x={m.l - 10} y={rowH / 2 + 4} textAnchor="end">{name}</text>
                <rect x={m.l} y={rowH / 2 - 8} height={16} width={Math.max(1, x(r.v) - m.l)} fill={ev ? G : "var(--khaki)"} />
                <text className="val" x={x(r.v) + 8} y={rowH / 2 + 4}>{metric === "people" ? r.v.toFixed(2) : r.v.toFixed(1)}</text>
                {w >= 560 && <text className="tick" x={w - m.r + 70} y={rowH / 2 + 4}>n = {fmt(metric === "people" ? r.people : r.summits)} {metric === "people" ? "trips" : "summits"}</text>}
              </g>
            );
          })}
          <line className="axis-l" x1={m.l} x2={m.l} y1={0} y2={h} />
        </svg>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ who was counted */
export function Undercount() {
  const data = D.undercount;
  const [box, w] = useWidth<HTMLDivElement>(700);
  const h = Math.max(240, Math.min(w * 0.46, vh() - 320, 380));
  const m = { l: 48, r: 8, t: 22, b: 26 };
  const x = d3.scaleBand<number>().domain(data.map((d) => d[0])).range([m.l, w - m.r]).padding(0.28);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => Math.max(d[1], d[2]))!]).nice().range([h - m.b, m.t]);
  return (
    <Frame title="Hired staff: counted on the trip vs listed by name" sub="Expeditions table counts every staff member; the members table lists only some, before 2000"
      foot={<Numbers cols={["Decade", "Listed by name", "Counted on the trip"]} rows={data.map(([d, a, b]) => [`${d}s`, a, b])} />}>
      <p className="chart__legend chart__legend--row"><i className="sw-out" />Counted on the trip<i style={{ background: S }} />Listed by name</p>
      <div ref={box} className="chart__plot">
        <svg width={w} height={h} role="img" aria-label={data.map(([d, a, b]) => `${d}s: ${a} listed of ${b} counted`).join("; ")}>
          {y.ticks(4).map((t) => <g key={t}><line className="grid-l" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} /><text className="tick" x={m.l - 8} y={y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}
          {data.map(([d, listed, counted]) => {
            const bx = x(d)!, bw = x.bandwidth();
            return (
              <g key={d}>
                <rect x={bx} width={bw} y={y(counted)} height={y(0) - y(counted)} className="bar-out" />
                <rect x={bx + bw * 0.22} width={bw * 0.56} y={y(listed)} height={y(0) - y(listed)} fill={S} />
                <text className="val" x={bx + bw / 2} y={y(Math.max(listed, counted)) - 6} textAnchor="middle">{counted ? Math.round((listed / counted) * 100) : 0}%{w >= 560 ? " listed" : ""}</text>
                <text className="tick" x={bx + bw / 2} y={h - 6} textAnchor="middle">{d}s</text>
              </g>
            );
          })}
          <line className="axis-l" x1={m.l} x2={w - m.r} y1={y(0)} y2={y(0)} />
        </svg>
      </div>
    </Frame>
  );
}

export function RoleRates({ count }: { count?: "first" | "full" } = {}) {
  const rr = D.role_rates;
  const [mode, setMode] = useSynced<"first" | "full">(count, "first");
  const [box, w] = useWidth<HTMLDivElement>(700);
  if (!rr) return <p className="na">Role rates are not in the export.</p>;
  const pick = (md: string, role: string) => rr.find((r) => r.mode === md && r.role === role)!;
  const max = d3.max(rr, (r) => r.rate)! * 1.08;
  const narrow = w < 560;
  const m = { l: narrow ? 8 : 120, r: narrow ? 64 : 80 };
  const x = d3.scaleLinear().domain([0, max]).range([m.l, w - m.r]);
  const roles: ["Hired staff" | "Members", string][] = [["Hired staff", S], ["Members", M]];
  const rowH = narrow ? 92 : 78, h = roles.length * rowH;
  const ticks = x.ticks(4);
  const cur = roles.map(([role]) => pick(mode, role));
  return (
    <Frame title="Deaths per 100 person-trips on Everest, by role" sub={`Source: ${cur[0].source}`}
      foot={<Numbers cols={["Count", "Role", "Deaths", "Person-trips", "Per 100"]} rows={rr.map((r) => [r.mode === "first" ? "First look" : "Full counts", r.role, r.deaths, r.trips, r.rate])} />}>
      <div className="controls controls--top">
        <Toggle label="Count" value={mode} options={[["first", "First look"], ["full", "Full counts"]]} onChange={setMode} />
      </div>
      <div ref={box} className="chart__plot">
        <svg width={w} height={h + 22} role="img" aria-label={cur.map((r) => `${r.role}: ${r.rate} per 100, ${r.deaths} deaths in ${r.trips} person-trips`).join(". ")}>
          {ticks.map((t) => <g key={t}><line className={t === 0 ? "axis-l" : "grid-l"} x1={x(t)} x2={x(t)} y1={0} y2={h} /><text className="tick" x={x(t)} y={h + 16} textAnchor="middle">{t}</text></g>)}
          {roles.map(([role, col], i) => {
            const r = pick(mode, role), y0 = i * rowH;
            return (
              <g key={role}>
                <text className="cat cat--key" x={narrow ? 0 : m.l - 12} y={narrow ? y0 + 16 : y0 + rowH / 2 - 4} textAnchor={narrow ? "start" : "end"}>{role}</text>
                <rect className="rr-bar" x={m.l} y={narrow ? y0 + 26 : y0 + rowH / 2 - 22} height={26} width={x(r.rate) - m.l} fill={col} />
                <text className="rr-val" x={x(r.rate) + 10} y={narrow ? y0 + 46 : y0 + rowH / 2 - 2}>{r.rate.toFixed(2)}</text>
                <text className="tick" x={m.l} y={narrow ? y0 + 70 : y0 + rowH / 2 + 22}>{fmt(r.deaths)} deaths ÷ {fmt(r.trips)} person-trips</text>
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ elevation */
export function Elevation({ only }: { only?: "both" | "Members" | "Hired staff" } = {}) {
  const H = D.death_heights;
  const n = D.elevation_n;
  const [show, setShow] = useSynced<"both" | "Members" | "Hired staff">(only, "both");
  const [box, w] = useWidth<HTMLDivElement>(560);
  const h = Math.max(380, Math.min(vh() - 300, 680));
  const m = { l: 84, r: 8, t: 46, b: 12 };
  const lo = 4200, hi = 8900, bin = 100;
  const y = d3.scaleLinear().domain([lo, hi]).range([h - m.b, m.t]);
  const colW = (w - m.l - m.r) / 2;
  const roles: ["Members" | "Hired staff", string, number][] = [["Members", M, m.l], ["Hired staff", S, m.l + colW]];
  const maxCount = d3.max(roles, ([r]) => d3.max(d3.rollups(H[r], (v) => v.length, (v) => Math.floor(v / bin)), (d) => d[1])!)!;
  const step = Math.min(7, (colW - 24) / maxCount);
  const rad = Math.max(1.8, Math.min(3.2, step / 2 - 0.3));
  const dy = Math.abs(y(lo + bin) - y(lo));
  const ticks = d3.range(4500, 8901, 500);
  return (
    <Frame title="Where people died on Everest" sub="One dot per death with a recorded height, in 100 m bands"
      foot={<Numbers cols={["Role", "Median height (m)", "Deaths with height", "Missing height"]} rows={roles.map(([r]) => [r, d3.median(H[r])!, n?.[r].with_height ?? "n/a", n?.[r].missing ?? "n/a"])} />}>
      <div className="controls controls--top">
        <Toggle label="Show" value={show} options={[["both", "Both"], ["Members", "Members"], ["Hired staff", "Hired staff"]]} onChange={setShow} />
      </div>
      <div ref={box} className="chart__plot">
        <svg width={w} height={h} role="img" aria-label={roles.map(([r]) => `${r}: median ${fmt(d3.median(H[r])!)} m`).join("; ")}>
          <rect className="band" x={m.l} width={w - m.l - m.r} y={y(6100)} height={y(5400) - y(6100)} />
          <text className="band-t" x={m.l + colW - 8} y={y(6100) + 14} textAnchor="end">Khumbu Icefall</text>
          <rect className="band" x={m.l} width={w - m.l - m.r} y={y(hi)} height={y(8000) - y(hi)} />
          <text className="band-t" x={w - m.r - 6} y={y(8000) + 16} textAnchor="end">Above 8,000 m</text>
          {ticks.map((t) => <g key={t}><line className="grid-l" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} /><text className="tick" x={m.l - 8} y={y(t) + 4} textAnchor="end">{fmt(t)} m</text></g>)}
          {roles.map(([role, col, x0]) => {
            const on = show === "both" || show === role;
            const bins = d3.groups(H[role], (v) => Math.floor(v / bin));
            const med = d3.median(H[role])!;
            return (
              <g key={role} className="elev-col" opacity={on ? 1 : 0.12}>
                <text className="cat cat--key" x={x0 + 8} y={18}>{role}</text>
                <text className="tick" x={x0 + 8} y={34}>n = <V v={n?.[role].with_height} />{n && n[role].missing > 0 ? `, ${n[role].missing} missing` : ""}</text>
                {bins.map(([b, vals]) => vals.map((_, k) => (
                  <circle key={`${b}-${k}`} cx={x0 + 10 + k * step + rad} cy={y(b * bin + bin / 2)} r={Math.min(rad, dy / 2 - 0.2)} fill={col} />
                )))}
                <line className="median-l" x1={x0 + 4} x2={x0 + colW - 6} y1={y(med)} y2={y(med)} />
                <text className="median-t" x={x0 + colW - 8} y={y(med) - 6} textAnchor="end">Median {fmt(med)} m</text>
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

export const reduced = prefersReducedMotion;
