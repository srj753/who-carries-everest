import React from "react";
import * as d3 from "d3";
import { useWidth } from "../hooks";
import { Figure } from "./Figure";

// South Col route, Nepal side. Heights are standard published figures; spacing is schematic.
const STOPS = [
  { name: "Base Camp", alt: 5364, d: 0 },
  { name: "Khumbu Icefall", alt: 5800, d: 1.1, skipLabel: true },
  { name: "Camp I", alt: 6065, d: 2 },
  { name: "Camp II", alt: 6400, d: 3.1 },
  { name: "Camp III", alt: 7160, d: 4.3 },
  { name: "South Col", alt: 7906, d: 5.5 },
  { name: "Balcony", alt: 8400, d: 6.3, minor: true },
  { name: "Summit", alt: 8848, d: 7.2 },
];

export function RouteProfile() {
  const [ref, w] = useWidth<HTMLDivElement>();
  const h = Math.max(320, Math.min(400, w * 0.5));
  const m = { t: 24, r: 24, b: 30, l: 52 };
  const x = d3.scaleLinear().domain([0, 7.2]).range([m.l + 10, w - m.r - 10]);
  const y = d3.scaleLinear().domain([5000, 9000]).range([h - m.b, m.t]);
  const line = d3.line<(typeof STOPS)[number]>().x((s) => x(s.d)).y((s) => y(s.alt)).curve(d3.curveMonotoneX);
  const area = d3.area<(typeof STOPS)[number]>().x((s) => x(s.d)).y0(h - m.b).y1((s) => y(s.alt)).curve(d3.curveMonotoneX);
  const icefall = STOPS.slice(0, 3);
  const narrow = w < 560;

  return (
    <Figure
      title="The route up from Nepal"
      sub="South Col route. Heights in metres are to scale; distance along the route is not"
      foot={<span>Camp heights: standard published figures</span>}
    >
      <div className="figure__plot route" ref={ref}>
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Elevation profile from Base Camp at 5,364 m through the Khumbu Icefall, Camps I to III, the South Col at 7,906 m, to the summit at 8,849 m">
          <defs>
            <pattern id="dz" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="7" stroke="var(--staff)" strokeWidth="1" opacity="0.28" />
            </pattern>
          </defs>
          <rect x={m.l} y={y(9000)} width={w - m.l - m.r} height={y(8000) - y(9000)} fill="url(#dz)" />
          <text className="annot" x={m.l + 8} y={y(8000) - 8} style={{ fontWeight: 600 }}>Death zone, above 8,000 m</text>
          {[5000, 6000, 7000, 8000, 9000].map((t) => (
            <g key={t}>
              <line className="gridline" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} />
              <text className="tick-label" x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end">{t.toLocaleString("en-US")}</text>
            </g>
          ))}
          <path d={area(STOPS)!} fill="var(--all)" opacity={0.12} />
          <path d={line(STOPS)!} fill="none" stroke="var(--all)" strokeWidth={2} strokeLinejoin="round" />
          <path d={line(icefall)!} fill="none" stroke="var(--staff)" strokeWidth={4} strokeLinecap="round" />
          {STOPS.map((s, i) => {
            if (s.skipLabel || (narrow && s.minor)) return null;
            const end = s.d > 6.5;
            const above = i % 2 === 0 || end;
            // on phones, tight stops sit beside the point instead of above or below
            const side = narrow && (s.name === "Camp III" ? "left" : s.name === "South Col" || s.name === "Base Camp" ? "right" : null);
            const lx = side === "left" ? x(s.d) - 10 : side === "right" ? x(s.d) + (i === 0 ? -6 : 10) : x(s.d) + (end ? -8 : 0);
            const ly = side === "left" ? y(s.alt) - 4 : side === "right" ? y(s.alt) + 18 : y(s.alt) + (above ? -26 : 22);
            const anchor = side === "left" || end ? "end" : side === "right" ? "start" : "middle";
            return (
              <g key={s.name}>
                <circle cx={x(s.d)} cy={y(s.alt)} r={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
                <text className="camp-label" x={lx} y={ly} textAnchor={anchor}>{s.name}</text>
                <text className="camp-alt" x={lx} y={ly + 14} textAnchor={anchor}>{s.alt.toLocaleString("en-US")} m</text>
              </g>
            );
          })}
          <text className="annot" x={x(1.1) + 10} y={y(5800) + 34} style={{ fontWeight: 600 }}>Khumbu Icefall</text>
          {!narrow && <text className="annot annot--muted" x={x(1.1) + 10} y={y(5800) + 50}>staff cross it again and again</text>}
          <line className="baseline" x1={m.l} x2={w - m.r} y1={h - m.b} y2={h - m.b} />
        </svg>
      </div>
    </Figure>
  );
}
