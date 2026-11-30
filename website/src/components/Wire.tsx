// Telegram pieces, after Elizabeth Hawley's Reuters dispatches from Kathmandu:
// strips of teleprinter tape typed out line by line, rubber stamps, notes in the margin.
import React from "react";
import { prefersReducedMotion } from "../hooks";

/** Strips of tape that type themselves out when they scroll into view. */
export function Strips({ lines, big = false }: { lines: string[]; big?: boolean }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const full = lines.map((l) => l.toUpperCase());
  const total = full.reduce((a, l) => a + l.length, 0);
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (prefersReducedMotion()) { setN(total); return; }
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || timer) return;
      timer = window.setInterval(() => setN((v) => { if (v >= total) { clearInterval(timer); return v; } return v + 1; }), 22);
    }, { threshold: 0.4 });
    io.observe(ref.current!);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [total]);
  let left = n;
  return (
    <div className={"strips" + (big ? " strips--big" : "")} ref={ref} aria-label={full.join(" ")}>
      {full.map((l, i) => {
        const shown = l.slice(0, Math.max(0, left));
        left -= l.length;
        return (
          <p key={i} className="strip" style={{ transform: `rotate(${[-0.4, 0.3, -0.2, 0.5][i % 4]}deg)` }} aria-hidden="true">
            <span>{shown}</span><span className="strip__ghost">{l.slice(shown.length)}</span>
          </p>
        );
      })}
    </div>
  );
}

export function Stamp({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <span className="stamp" style={style} role="note">{children}</span>;
}

export function Note({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <p className="note" style={style}>{children}</p>;
}
