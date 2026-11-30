import React from "react";
import { PHOTOS } from "./photos";

export const CHAPTERS = [
  { id: "prologue", n: "00", t: "Prologue" },
  { id: "industry", n: "01", t: "An industry" },
  { id: "crowds", n: "02", t: "Crowds & mortality" },
  { id: "counted", n: "03", t: "Who was counted?" },
  { id: "risks", n: "04", t: "Different risks" },
  { id: "limits", n: "05", t: "Limits" },
  { id: "closing", n: "06", t: "Closing" },
];

/** Sticky chapter index with a thin progress rule. */
export function Nav() {
  const [active, setActive] = React.useState(0);
  const [prog, setProg] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let a = 0;
      CHAPTERS.forEach((c, i) => { const el = document.getElementById(c.id); if (el && el.getBoundingClientRect().top < line) a = i; });
      setActive(a);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProg(max > 0 ? window.scrollY / max : 0);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <nav className="nav" aria-label="Chapters">
      <div className="nav__in">
        <a className="nav__title" href="#prologue">Who carries Everest?</a>
        <ol className="nav__list">
          {CHAPTERS.map((c, i) => (
            <li key={c.id}>
              <a href={`#${c.id}`} aria-current={i === active ? "true" : undefined}><span>{c.n}</span>{c.t}</a>
            </li>
          ))}
        </ol>
      </div>
      <div className="nav__rule" style={{ transform: `scaleX(${prog})` }} aria-hidden="true" />
    </nav>
  );
}

/** A photo, or a neutral placeholder that says what belongs there. */
export function Photo({ slot, className = "", caption }: { slot: keyof typeof PHOTOS; className?: string; caption?: string }) {
  const p = PHOTOS[slot];
  return (
    <figure className={"photo " + className}>
      {p.src
        ? <img src={p.src} alt={p.alt} loading={slot === "hero" ? "eager" : "lazy"} style={{ objectPosition: p.pos }} />
        : <div className="photo__ph" role="img" aria-label={`Placeholder for a photograph: ${p.want}`}><span>Photo to add</span><span>{p.want}</span></div>}
      {(caption || p.credit) && (
        <figcaption>{caption}{p.credit && <span className="photo__credit">{p.credit}{p.license ? `, ${p.license}` : ""}</span>}</figcaption>
      )}
    </figure>
  );
}

export function Opener({ n, title, children, dark = false }: { n: string; title: string; children?: React.ReactNode; dark?: boolean }) {
  return (
    <header className={"opener grid" + (dark ? " on-dark" : "")}>
      <p className="opener__n">Chapter {n}</p>
      <h2 className="opener__t">{title}</h2>
      {children && <div className="opener__lede">{children}</div>}
    </header>
  );
}

/** Two-state or three-state switch made of real buttons. */
export function Toggle<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="toggle" role="group" aria-label={label}>
      <span className="toggle__label">{label}</span>
      <div className="toggle__btns">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

/** Numbers behind a chart, for anyone who can't read the graphic. */
export function Numbers({ cols, rows }: { cols: string[]; rows: (string | number)[][] }) {
  return (
    <details className="numbers">
      <summary>Numbers</summary>
      <div className="numbers__wrap">
        <table>
          <thead><tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{typeof v === "number" ? v.toLocaleString("en-US") : v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

/** Shows a value, or says plainly that it isn't in the export. Zero stays zero. */
export function V({ v, f = (x: number) => x.toLocaleString("en-US") }: { v: number | null | undefined; f?: (x: number) => string }) {
  return v === null || v === undefined || Number.isNaN(v) ? <span className="na">not in export</span> : <>{f(v)}</>;
}
