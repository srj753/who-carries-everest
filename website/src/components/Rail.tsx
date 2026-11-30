import React from "react";

export const CAMPS = [
  { id: "base-camp", name: "Base Camp", alt: 5364 },
  { id: "icefall", name: "Khumbu Icefall", alt: 5600 },
  { id: "camp-1", name: "Camp I", alt: 6065 },
  { id: "camp-2", name: "Camp II", alt: 6400 },
  { id: "camp-3", name: "Camp III", alt: 7160 },
  { id: "camp-4", name: "South Col", alt: 7906 },
  { id: "balcony", name: "The Balcony", alt: 8400 },
  { id: "summit", name: "Summit", alt: 8848 },
];
const LO = 5364, HI = 8848;
const pct = (alt: number) => ((alt - LO) / (HI - LO)) * 100;

/** Fixed altimeter: interpolates altitude between chapters as you scroll. */
export function Rail() {
  const [alt, setAlt] = React.useState(LO);
  const [away, setAway] = React.useState(false);
  React.useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const mid = window.innerHeight * 0.5;
      const els = CAMPS.map((c) => document.getElementById(c.id)).filter(Boolean) as HTMLElement[];
      let a = LO;
      for (let i = 0; i < els.length; i++) {
        const top = els[i].getBoundingClientRect().top;
        const nextTop = i + 1 < els.length ? els[i + 1].getBoundingClientRect().top : top + els[i].offsetHeight;
        if (top <= mid) {
          const t = Math.min(1, Math.max(0, (mid - top) / Math.max(1, nextTop - top)));
          const next = CAMPS[Math.min(i + 1, CAMPS.length - 1)].alt;
          a = CAMPS[i].alt + (next - CAMPS[i].alt) * t;
        }
      }
      setAlt(Math.round(a));
      setAway(window.scrollY > window.innerHeight * 0.7);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);

  const current = [...CAMPS].reverse().find((c) => alt >= c.alt) ?? CAMPS[0];
  return (
    <nav className={"rail" + (away ? "" : " is-hidden")} aria-label="Altitude">
      <div className="rail__readout">
        <small>{current.name}</small>
        {alt.toLocaleString("en-US")} m
      </div>
      <div className="rail__line" />
      {CAMPS.map((c) => (
        <div key={c.id} className={"rail__camp" + (alt >= c.alt ? " is-passed" : "")} style={{ bottom: `${pct(c.alt)}%` }}>
          {c.name}
        </div>
      ))}
      <div className="rail__marker" style={{ bottom: `${pct(alt)}%` }} />
    </nav>
  );
}
