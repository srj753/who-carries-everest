import React from "react";

export interface TipRow { label: string; value: string; color?: string; }
export interface Tip { x: number; y: number; title: string; rows: TipRow[]; }

export function Tooltip({ tip }: { tip: Tip | null }) {
  if (!tip) return null;
  return (
    <div className="tooltip" style={{ left: tip.x, top: tip.y }} role="status">
      <b>{tip.title}</b>
      {tip.rows.map((r) => (
        <div className="row" key={r.label}>
          <span>{r.color && <i style={{ background: r.color }} />}{r.label}</span>
          <span>{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Keeps a tooltip inside the plot box horizontally. */
export function clampTipX(x: number, width: number, pad = 80) {
  return Math.max(pad, Math.min(width - pad, x));
}

export interface LegendItem { label: string; color: string; }

export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <div className="legend" aria-hidden="true">
      {items.map((i) => (
        <span key={i.label}><i style={{ background: i.color }} />{i.label}</span>
      ))}
    </div>
  );
}

interface TableProps { columns: string[]; rows: (string | number)[][]; caption: string; }

export function TableView({ columns, rows, caption }: TableProps) {
  return (
    <details className="table-view">
      <summary>Numbers</summary>
      <div className="table-wrap">
        <table>
          <caption className="sr-only" style={{ position: "absolute", left: -9999 }}>{caption}</caption>
          <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>{r.map((v, j) => <td key={j}>{typeof v === "number" ? v.toLocaleString("en-US") : v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

interface FigureProps {
  title: string;
  sub?: React.ReactNode;
  legend?: LegendItem[];
  foot?: React.ReactNode;
  children: React.ReactNode;
  table?: TableProps;
  controls?: React.ReactNode;
}

export function Figure({ title, sub, legend, foot, children, table, controls }: FigureProps) {
  return (
    <figure className="figure">
      <h3 className="figure__title">{title}</h3>
      {sub && <p className="figure__sub">{sub}</p>}
      {controls}
      {legend && <Legend items={legend} />}
      {children}
      {foot && <div className="figure__foot">{foot}</div>}
      {table && <TableView {...table} />}
    </figure>
  );
}

/** Path for a bar with 4px rounded data end and a square baseline. */
export function vBarPath(x: number, y: number, w: number, h: number, r = 4) {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}
export function hBarPath(x: number, y: number, w: number, h: number, r = 4) {
  if (w <= 0) return "";
  const rr = Math.min(r, h / 2, w);
  return `M${x},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h - rr}Q${x + w},${y + h} ${x + w - rr},${y + h}H${x}Z`;
}
