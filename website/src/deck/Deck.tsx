// Slide version of the documentary site. Same data, same charts, same photos.
// Arrow keys, space, Page Up/Down (clickers) or the buttons move through it. Each slide can have build steps.
import React from "react";
import { D, fmt, signed } from "../data";
import { GROUP } from "../group";
import { PHOTOS } from "../doc/photos";
import { Annual, AgencyShare, Countries, PerSummit, Crowd, Peaks, Undercount, RoleRates, Elevation } from "../doc/charts";
import { prefersReducedMotion } from "../hooks";

const W = 1920, H = 1080;
(window as unknown as { __STAGE_H__: number }).__STAGE_H__ = H;
const { totals, q1, q2, q3 } = D;
const rr = (mode: string, role: string) => D.role_rates?.find((r) => r.mode === mode && r.role === role);

/* ---------- small pieces ---------- */
function Bg({ slot, shade = 0.5, pos }: { slot: keyof typeof PHOTOS; shade?: number; pos?: string }) {
  const p = PHOTOS[slot];
  return (
    <div className="bg" aria-hidden={!p.alt}>
      {p.src ? <img src={p.src} alt={p.alt} style={{ objectPosition: pos ?? p.pos }} /> : <div className="bg__ph" />}
      <div className="bg__shade" style={{ opacity: shade }} />
    </div>
  );
}
function Pic({ slot, className = "" }: { slot: keyof typeof PHOTOS; className?: string }) {
  const p = PHOTOS[slot];
  return p.src ? <img className={"pic " + className} src={p.src} alt={p.alt} style={{ objectPosition: p.pos }} /> : <div className={"pic pic--ph " + className} />;
}
/** Counts up to a number when the slide appears. */
function Count({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [v, setV] = React.useState(prefersReducedMotion() ? to : 0);
  React.useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0; const t0 = performance.now(), dur = 1100;
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / dur); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{fmt(v)}{suffix}</>;
}
/** Text that changes with the build step; the new line fades in. */
function Say({ step, lines }: { step: number; lines: React.ReactNode[] }) {
  return (
    <div className="say">
      {lines.map((l, i) => (
        <div key={i} className={"say__line" + (i <= step ? " is-on" : "") + (i === step ? " is-now" : "")}>{l}</div>
      ))}
    </div>
  );
}

interface Slide { ch: string; dark?: boolean; steps?: number; render: (step: number) => React.ReactNode }

/* ---------- the slides ---------- */
const SLIDES: Slide[] = [
  { ch: "Prologue", dark: true, render: () => (
    <>
      <Bg slot="hero" shade={0.5} />
      <div className="s-title">
        <p className="kick rise">Gettysburg College / DS 256 <span>Nepal / {totals.first_year}–{totals.last_year}</span></p>
        <h1 className="title rise">Who<br />carries<br />Everest?</h1>
        <p className="lede rise">Everest became an industry. We looked at who does the work, and who takes the risk.</p>
        <p className="names rise">{GROUP.members.join(" · ")}</p>
      </div>
    </>
  ) },
  { ch: "Prologue", steps: 3, render: (s) => (
    <div className="s-qs">
      <p className="label rise">Three questions</p>
      <ol>
        {["When did climbing Everest become an industry?", "Did the crowds make it deadlier?", "Who takes the risk: members, or the staff they hire?"].map((q, i) => (
          <li key={i} className={i <= s ? "is-on" : ""}><span>{`0${i + 1}`}</span>{q}</li>
        ))}
      </ol>
    </div>
  ) },
  { ch: "Prologue", render: () => (
    <div className="s-data">
      <h2 className="h rise">The Himalayan Database</h2>
      <p className="narr rise">Every expedition in the Nepal Himalaya, recorded by Elizabeth Hawley and her team. One row is one person on one expedition: a person-trip.</p>
      <dl className="stats rise">
        <div><dt>Person-trips, all peaks</dt><dd><Count to={totals.roster_entries} /></dd></div>
        <div><dt>Expeditions</dt><dd><Count to={totals.expeditions} /></dd></div>
        <div><dt>Person-trips on Everest</dt><dd><Count to={totals.everest_roster} /></dd></div>
      </dl>
      <p className="filters rise"><b>Where</b> Nepal side only <b>When</b> {totals.first_year}–{totals.last_year} <b>Tools</b> Python, pandas, matplotlib</p>
    </div>
  ) },
  { ch: "01 An industry", dark: true, render: () => (
    <>
      <Bg slot="industry" shade={0.35} />
      <div className="s-opener">
        <p className="chap rise">Chapter 01</p>
        <h2 className="op rise">An industry</h2>
        <p className="lede rise">When did climbing Everest turn into something you could buy?</p>
      </div>
    </>
  ) },
  { ch: "01 An industry", steps: 4, render: (s) => (
    <div className="s-split">
      <Say step={s} lines={[
        <p className="narr">Each bar is one year. Blue are members. Rust are the hired staff who went with them.</p>,
        <p className="narr">Before 1990: <b>{fmt(q1.before_1990)}</b> person-trips in total.</p>,
        <p className="narr">From 1990 on: <b>{fmt(q1.since_1990)}</b>.</p>,
        <p className="narr">Watch it grow, year by year.</p>,
      ]} />
      <div className="chart-slot"><Annual highlight={s === 1 ? "before" : s === 2 ? "after" : "none"} autoplay={s === 3} speed={110} /></div>
    </div>
  ) },
  { ch: "01 An industry", render: () => (
    <div className="s-big">
      <p className="big rise"><Count to={q1.share_since_1990} suffix="%" /></p>
      <p className="narr rise">of every person-trip on Everest happened after 1990.</p>
    </div>
  ) },
  { ch: "01 An industry", render: () => (
    <div className="s-pair">
      <div className="pair-row rise"><AgencyShare /><Countries /></div>
      <p className="narr rise">Agency trips went from <b>{q1.agency_1970s}%</b> in the 1970s to <b>{q1.agency_1990s}%</b> in the 1990s. That's when it became an industry.</p>
    </div>
  ) },
  { ch: "02 Crowds & mortality", render: () => (
    <div className="s-split">
      <div className="say">
        <p className="chap rise">Chapter 02</p>
        <h2 className="op op--sm rise">Crowds &amp; mortality</h2>
        <p className="narr rise">We expected crowds to make it deadlier. Deaths per 100 summits fell from {D.per_summit.find((d) => d[0] === 1970)?.[1]} in the 1970s to {q2.per_summit_2010s} in the 2010s.</p>
      </div>
      <div className="chart-slot rise"><PerSummit /></div>
    </div>
  ) },
  { ch: "02 Crowds & mortality", steps: 2, render: (s) => (
    <div className="s-split">
      <Say step={s} lines={[
        <p className="narr">Busier years had fewer deaths per person: <b>r = {signed(q2.r_raw)}</b>. But both moved with time.</p>,
        <p className="narr">Take the time trend out of both and the link nearly disappears: <b>r = {signed(q2.r_detrended)}</b>. No sign that crowds made it deadlier.</p>,
      ]} />
      <div className="chart-slot"><Crowd view={s === 0 ? "raw" : "trend"} /></div>
    </div>
  ) },
  { ch: "02 Crowds & mortality", steps: 2, render: (s) => (
    <div className="s-split">
      <Say step={s} lines={[
        <p className="narr">Next to the other 8,000 m peaks, Everest is one of the safer ones.</p>,
        <p className="narr">Per summit too. Same rule for every peak.</p>,
      ]} />
      <div className="chart-slot"><Peaks by={s === 0 ? "people" : "summits"} /></div>
    </div>
  ) },
  { ch: "03 Who was counted?", dark: true, render: () => (
    <>
      <Bg slot="workers" shade={0.45} pos="70% 35%" />
      <div className="s-opener">
        <p className="chap rise">Chapter 03</p>
        <h2 className="op rise">Who was<br />counted?</h2>
        <p className="lede rise">Our pitch said hired staff die more often. Our first look agreed. Then we checked who was in the records.</p>
      </div>
    </>
  ) },
  { ch: "03 Who was counted?", render: () => (
    <div className="s-split">
      <div className="say">
        <p className="narr rise">Before 2000, most hired staff were never listed by name.</p>
        <p className="body rise">The ones who were listed were often the ones who died. That pushes the first-look staff rate up.</p>
      </div>
      <div className="chart-slot rise"><Undercount /></div>
    </div>
  ) },
  { ch: "03 Who was counted?", steps: 2, render: (s) => {
    const sf = rr("first", "Hired staff"), sF = rr("full", "Hired staff"), mf = rr("first", "Members"), mF = rr("full", "Members");
    return (
      <div className="s-split">
        <Say step={s} lines={[
          <p className="narr">First look: staff <b>{sf?.rate.toFixed(2)}</b>, members <b>{mf?.rate.toFixed(2)}</b> deaths per 100 trips.</p>,
          <p className="narr">Count everyone on the trip. Same deaths, bigger denominator: staff {fmt(sf?.trips ?? 0)} → {fmt(sF?.trips ?? 0)} trips, members {fmt(mf?.trips ?? 0)} → {fmt(mF?.trips ?? 0)}. Now staff <b>{sF?.rate.toFixed(2)}</b>, members <b>{mF?.rate.toFixed(2)}</b>.</p>,
        ]} />
        <div className="chart-slot chart-slot--mid"><RoleRates count={s === 0 ? "first" : "full"} /></div>
      </div>
    );
  } },
  { ch: "04 Different risks", steps: 2, render: (s) => (
    <div className="s-elev">
      <Pic slot="icefall" className="rise" />
      <div className="say">
        <p className="chap rise">Chapter 04</p>
        <h2 className="op op--sm rise">Different risks</h2>
        <Say step={s} lines={[
          <p className="narr">Staff die less often per trip. But they die somewhere else.</p>,
          <p className="narr">Median staff death: <b>{fmt(q3.height_staff)} m</b>, the Khumbu Icefall. Members: <b>{fmt(q3.height_members)} m</b>.</p>,
        ]} />
      </div>
      <div className="chart-slot"><Elevation only={s === 0 ? "both" : "Hired staff"} /></div>
    </div>
  ) },
  { ch: "04 Different risks", render: () => (
    <div className="s-big s-big--pic">
      <div>
        <p className="big rise"><Count to={q3.avalanche_staff} suffix="%" /></p>
        <p className="narr rise">of hired staff deaths were avalanches or icefall collapses. For members: {q3.avalanche_members}%.</p>
        <p className="body rise">In 2014, {q3.staff_2014} hired staff died on Everest and {q3.members_2014} members did. Most were killed by one ice avalanche in the icefall that April.</p>
      </div>
      <Pic slot="ladder" className="rise" />
    </div>
  ) },
  { ch: "05 Limits", render: () => (
    <div className="s-limits">
      <h2 className="op op--sm rise">Limits</h2>
      <ul className="rise">
        <li><b>Coverage.</b> Nepal side only. Data ends in {totals.last_year}.</li>
        <li><b>Person-trips, not people.</b> Someone who went five times counts five times.</li>
        <li><b>Exposure.</b> Staff make many more trips, so their lifetime risk is likely higher than the per-trip rate.</li>
        <li><b>Missing records.</b> Staff before 2000 are mostly unnamed. Death height is missing for {D.elevation_n?.Members.missing} member and {D.elevation_n?.["Hired staff"].missing} staff deaths.</li>
        <li><b>Causes.</b> All correlation. We don't claim crowds have no effect.</li>
      </ul>
    </div>
  ) },
  { ch: "06 Closing", dark: true, steps: 2, render: (s) => (
    <>
      <Bg slot="closing" shade={0.6} />
      <div className="s-close">
        <p className="statement rise">The summit is only part of the story. Everest became an industry, and its risks make no sense without counting the people who make the expeditions possible.</p>
        <dl className={"recap" + (s >= 1 ? " is-on" : "")}>
          <div><dt>Industry?</dt><dd>The 1990s. Agency trips {q1.agency_1970s}% → {q1.agency_1990s}%.</dd></div>
          <div><dt>Crowds deadlier?</dt><dd>No sign of it. r = {signed(q2.r_detrended)} with the trend removed.</dd></div>
          <div><dt>Staff take more risk?</dt><dd>Per trip, no: {q3.fair_staff.toFixed(2)} vs {q3.fair_members.toFixed(2)}. But theirs is in the icefall.</dd></div>
        </dl>
      </div>
    </>
  ) },
  { ch: "06 Closing", render: () => (
    <div className="s-end">
      <h2 className="title title--end rise">Thank you.</h2>
      <p className="dev rise" lang="ne">धन्यवाद</p>
      <p className="names names--dark rise">{GROUP.members.join(" · ")}</p>
      <p className="body rise">Data: The Himalayan Database, via TidyTuesday (2020-09-22). Python, pandas, matplotlib. Every number comes from our notebook.</p>
    </div>
  ) },
];

/* ---------- the player ---------- */
function readHash(): [number, number] {
  const m = /^#s(\d+)(?:-(\d+))?$/.exec(location.hash);
  if (!m) return [0, 0];
  return [Math.min(SLIDES.length - 1, Math.max(0, +m[1] - 1)), m[2] ? +m[2] - 1 : 0];
}

export function App() {
  const [[i, step], setPos] = React.useState<[number, number]>(readHash);
  const [scale, setScale] = React.useState(1);
  const slide = SLIDES[i];
  const nSteps = slide.steps ?? 1;

  React.useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit(); window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  React.useEffect(() => { try { history.replaceState(null, "", `#s${i + 1}${step ? `-${step + 1}` : ""}`); } catch { /* ignore */ } }, [i, step]);
  React.useEffect(() => { const on = () => setPos(readHash()); window.addEventListener("hashchange", on); return () => window.removeEventListener("hashchange", on); }, []);

  const next = React.useCallback(() => setPos(([a, b]) => {
    const n = SLIDES[a].steps ?? 1;
    if (b < n - 1) return [a, b + 1];
    return a < SLIDES.length - 1 ? [a + 1, 0] : [a, b];
  }), []);
  const prev = React.useCallback(() => setPos(([a, b]) => {
    if (b > 0) return [a, b - 1];
    return a > 0 ? [a - 1, (SLIDES[a - 1].steps ?? 1) - 1] : [a, b];
  }), []);

  React.useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT")) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) { e.preventDefault(); next(); }
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === "Home") setPos([0, 0]);
      else if (e.key === "End") setPos([SLIDES.length - 1, 0]);
      else if (e.key === "f" || e.key === "F") { const d = document.documentElement; if (!document.fullscreenElement) d.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.().catch(() => {}); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [next, prev]);

  const total = SLIDES.reduce((a, s) => a + (s.steps ?? 1), 0);
  const done = SLIDES.slice(0, i).reduce((a, s) => a + (s.steps ?? 1), 0) + step + 1;

  return (
    <div className="viewport">
      <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <section key={i} className={"slide" + (slide.dark ? " slide--dark" : "")} aria-roledescription="slide" aria-label={`${i + 1} of ${SLIDES.length}: ${slide.ch}`}>
          {slide.render(step)}
        </section>
        <footer className={"bar" + (slide.dark ? " bar--dark" : "")}>
          <span className="bar__t">Who carries Everest?</span>
          <span className="bar__ch">{slide.ch}</span>
          <span className="bar__n">{i + 1} / {SLIDES.length}</span>
          <span className="bar__btns">
            <button type="button" onClick={prev} aria-label="Previous">←</button>
            <button type="button" onClick={next} aria-label="Next">→</button>
          </span>
          <span className="bar__rule" style={{ transform: `scaleX(${done / total})` }} />
        </footer>
      </div>
    </div>
  );
}
