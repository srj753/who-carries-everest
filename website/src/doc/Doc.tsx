import React from "react";
import { D, fmt, signed } from "../data";
import { GROUP } from "../group";
import { useActiveStep } from "../hooks";
import { Nav, Photo, Opener, V } from "./parts";
import { Annual, AgencyShare, Countries, PerSummit, Crowd, Peaks, Undercount, RoleRates, Elevation } from "./charts";
import { PHOTOS } from "./photos";

const { totals, q1, q2, q3 } = D;
const rr = (mode: string, role: string) => D.role_rates?.find((r) => r.mode === mode && r.role === role);

/** Narrative steps scroll on the left while the chart stays pinned on the right. */
function Pinned({ steps, chart }: { steps: React.ReactNode[]; chart: (active: number) => React.ReactNode }) {
  const [refs, active] = useActiveStep(steps.length);
  return (
    <div className="pinned grid">
      <div className="pinned__graphic">{chart(active)}</div>
      <div className="pinned__steps">
        {steps.map((s, i) => (
          <div key={i} className={"step" + (i === active ? " is-active" : "")} ref={(el) => { refs.current[i] = el; }}>{s}</div>
        ))}
      </div>
    </div>
  );
}

export function App() {
  React.useEffect(() => { document.body.classList.add("doc"); }, []);
  const first = (D.year_stats[0] ?? [])[0];
  const staffFirst = rr("first", "Hired staff"), staffFull = rr("full", "Hired staff");
  const memFirst = rr("first", "Members"), memFull = rr("full", "Members");
  return (
    <>
      <a className="skip" href="#industry">Skip to chapter 1</a>

      {/* 00 PROLOGUE */}
      <section id="prologue" className="act act--night">
        <div className="hero">
          <Photo slot="hero" className="hero__photo" />
          <div className="hero__text grid">
            <p className="kicker">Gettysburg College / DS 256</p>
            <p className="kicker kicker--r">Nepal / {totals.first_year}–{totals.last_year}</p>
            <h1 className="title">Who<br />carries<br />Everest?</h1>
            <p className="hero__lede">Everest became an industry. We looked at who does the work, and who takes the risk.</p>
            <p className="hero__by">{GROUP.members.join(" · ")}</p>
          </div>
        </div>
      </section>

      <Nav />

      <main>
        <section className="act act--paper" aria-labelledby="db-h">
          <div className="grid intro">
            <h2 id="db-h" className="section-h">The Himalayan Database</h2>
            <p className="narr">Elizabeth Hawley and her team recorded every expedition in the Nepal Himalaya. One row is one person on one expedition: a person-trip.</p>
            <dl className="stats">
              <div><dt>Person-trips, all peaks</dt><dd>{fmt(totals.roster_entries)}</dd></div>
              <div><dt>Expeditions</dt><dd>{fmt(totals.expeditions)}</dd></div>
              <div><dt>Person-trips on Everest</dt><dd>{fmt(totals.everest_roster)}</dd></div>
            </dl>
            <ul className="filters">
              <li><b>Where</b> Nepal side only</li>
              <li><b>When</b> {totals.first_year}–{totals.last_year}</li>
              <li><b>Who</b> members (paying clients and team climbers) and hired staff</li>
              <li><b>Tools</b> Python, pandas, matplotlib</li>
            </ul>
          </div>
        </section>

        {/* 01 AN INDUSTRY */}
        <section id="industry" className="act act--paper">
          <Opener n="01" title="An industry">
            <p>When did climbing Everest turn into something you could buy?</p>
          </Opener>
          <div className="spread grid">
            <Photo slot="industry" className="spread__photo" />
            <p className="spread__text narr">For decades only a few expeditions went each year. Then the numbers changed, and so did who ran the trips.</p>
          </div>
          <Pinned
            steps={[
              <><p className="narr">Each bar is one year. Blue are members. Rust are the hired staff who went with them.</p><p className="body">Press play or drag the slider. The counts update for the year you pick.</p></>,
              <><p className="narr">Before 1990: <b>{fmt(q1.before_1990)}</b> person-trips in total.</p></>,
              <><p className="narr">From 1990 on: <b>{fmt(q1.since_1990)}</b>.</p><p className="body">Staff and members grew together. Both share the same scale.</p></>,
            ]}
            chart={(a) => <Annual highlight={a === 1 ? "before" : a === 2 ? "after" : "none"} />}
          />
          <div className="interlude grid">
            <p className="big">{q1.share_since_1990}%</p>
            <p className="narr interlude__t">of every person-trip on Everest happened after 1990.</p>
          </div>
          <div className="pair grid">
            <div className="pair__a"><AgencyShare /></div>
            <div className="pair__b"><Countries /></div>
            <p className="pair__note body">Agency trips went from {q1.agency_1970s}% in the 1970s to {q1.agency_1990s}% in the 1990s. The 1990s is when it became an industry.</p>
          </div>
        </section>

        {/* 02 CROWDS & MORTALITY */}
        <section id="crowds" className="act act--chalk">
          <Opener n="02" title="Crowds & mortality">
            <p>We expected the crowds to make Everest deadlier. The data does not show that.</p>
          </Opener>
          <div className="analysis grid">
            <div className="analysis__text">
              <p className="narr">Deaths per 100 summits fell from {D.per_summit.find((d) => d[0] === 1970)?.[1] ?? "n/a"} in the 1970s to {q2.per_summit_2010s} in the 2010s.</p>
              <p className="body">That counts deaths against summits, so it is a rate per success, not a chance per person.</p>
            </div>
            <div className="analysis__graphic"><PerSummit /></div>
          </div>
          <div className="analysis grid">
            <div className="analysis__text">
              <p className="narr">Busier years had fewer deaths per person: r = {signed(q2.r_raw)}.</p>
              <p className="body">But both moved with time. Take the straight-line trend out of each and the link nearly disappears: r = {signed(q2.r_detrended)}.</p>
              <p className="body">So we found no sign that crowds made it deadlier. That is not proof that they had no effect.</p>
            </div>
            <div className="analysis__graphic"><Crowd /></div>
          </div>
          <div className="analysis grid">
            <div className="analysis__text">
              <p className="narr">Next to the other 8,000 m peaks, Everest is one of the safer ones.</p>
              <p className="body">Same years, same rule, same rate for every peak. Switch between deaths per person-trip and per summit.</p>
            </div>
            <div className="analysis__graphic"><Peaks /></div>
          </div>
        </section>

        {/* 03 WHO WAS COUNTED? */}
        <section id="counted" className="act act--paper">
          <div className="act--night cut">
            <Opener n="03" title="Who was counted?" dark>
              <p>Our pitch said hired staff die more often. Our first look agreed. Then we checked who was in the records.</p>
            </Opener>
            <div className="spread spread--r grid">
              <Photo slot="workers" className="spread__photo" />
            </div>
          </div>
          <div className="analysis grid">
            <div className="analysis__text">
              <p className="narr">Before 2000, most hired staff were never listed by name.</p>
              <p className="body">The ones who were listed were often the ones who died. That pushes the first-look staff rate up.</p>
            </div>
            <div className="analysis__graphic"><Undercount /></div>
          </div>
          <div className="analysis grid">
            <div className="analysis__text">
              <p className="narr">Count everyone on the trip, and the order flips.</p>
              <p className="body">
                The deaths stay the same. Only the denominator changes: staff go from <V v={staffFirst?.trips} /> to <V v={staffFull?.trips} /> person-trips,
                members from <V v={memFirst?.trips} /> to <V v={memFull?.trips} />. The correction is almost all on the staff side.
              </p>
              <p className="body">Per trip, staff die less often: {q3.fair_staff.toFixed(2)} vs {q3.fair_members.toFixed(2)} per 100.</p>
            </div>
            <div className="analysis__graphic"><RoleRates /></div>
          </div>
        </section>

        {/* 04 DIFFERENT RISKS */}
        <section id="risks" className="act act--paper">
          <Opener n="04" title="Different risks">
            <p>Staff die less often per trip. But they die somewhere else.</p>
          </Opener>
          <div className="landscape grid">
            <Photo slot="icefall" className="landscape__photo" caption="Photo is context only. It is not placed on the height axis." />
            <div className="landscape__graphic"><Elevation /></div>
          </div>
          <div className="interlude grid">
            <p className="big">{q3.avalanche_staff}%</p>
            <p className="narr interlude__t">of hired staff deaths were avalanches or icefall collapses. For members: {q3.avalanche_members}%.</p>
            <p className="body interlude__n">In 2014, {q3.staff_2014} hired staff died on Everest and {q3.members_2014} members did. Most of them were killed by one ice avalanche in the icefall that April.</p>
            <Photo slot="ladder" className="interlude__photo" caption="Ladder crossings like this are part of every trip through the icefall." />
          </div>
        </section>

        {/* 05 LIMITS */}
        <section id="limits" className="act act--paper">
          <Opener n="05" title="Limits" />
          <div className="limits grid">
            <ul>
              <li><b>Coverage.</b> Nepal side only. Climbs from Tibet are not here.</li>
              <li><b>Period.</b> The data ends in {totals.last_year}.</li>
              <li><b>Person-trips, not people.</b> Someone who went five times counts five times. There is no ID that follows one person.</li>
              <li><b>Exposure.</b> Staff make many more trips over a career, so a staff member's lifetime risk is likely higher than the per-trip rate. We make no claim that staff face less lifetime risk.</li>
            </ul>
            <ul>
              <li><b>Missing records.</b> Staff before 2000 are mostly unnamed. Death height is missing for <V v={D.elevation_n?.Members.missing} /> member and <V v={D.elevation_n?.["Hired staff"].missing} /> staff deaths.</li>
              <li><b>Rates.</b> Deaths per summit is not a per-person probability.</li>
              <li><b>Causes.</b> All of this is correlation. We do not claim crowds have no effect.</li>
              <li><b>Avalanche share.</b> {D.avalanche_def ?? "Avalanche and icefall collapse deaths"}.</li>
            </ul>
          </div>
        </section>

        {/* 06 CLOSING */}
        <section id="closing" className="act act--night">
          <div className="closing">
            <Photo slot="closing" className="closing__photo" />
            <div className="closing__text grid">
              <p className="statement">The summit is only part of the story. Everest became an industry, and its risks make no sense without counting the people who make the expeditions possible.</p>
              <dl className="recap">
                <div><dt>Industry?</dt><dd>The 1990s. Agency trips went from {q1.agency_1970s}% to {q1.agency_1990s}%.</dd></div>
                <div><dt>Crowds deadlier?</dt><dd>No sign of it. r = {signed(q2.r_detrended)} with the trend removed.</dd></div>
                <div><dt>Staff take more risk?</dt><dd>Per trip, no: {q3.fair_staff.toFixed(2)} vs {q3.fair_members.toFixed(2)}. But theirs is in the icefall.</dd></div>
              </dl>
            </div>
          </div>
        </section>

        <footer className="credits act act--paper">
          <div className="grid">
            <p className="section-h credits__thanks">Thank you. <span lang="ne">धन्यवाद</span></p>
            <p className="body credits__who">{GROUP.members.join(" · ")}</p>
            <details className="methods">
              <summary>Methods, data and notebook</summary>
              <ul className="body">
                <li>Data: The Himalayan Database, cleaned copy from TidyTuesday (2020-09-22). Coverage {totals.first_year}–{totals.last_year}{first ? `; annual chart from ${first}` : ""}.</li>
                <li>Everest: {fmt(totals.everest_roster)} person-trips, <V v={D.everest_summits} /> summits, <V v={D.everest_deaths} /> deaths.</li>
                <li>First-look rates use the members table. Full counts use the expeditions table, which records every member and hired staff member on each trip.</li>
                <li>Trend removal: {D.crowd_meta?.trend ?? "not in export"}, {D.crowd_meta ? `${D.crowd_meta.start}–${D.crowd_meta.end}` : ""}.</li>
                <li>Peaks: {D.peaks_meta?.rule ?? "not in export"}.</li>
                <li>Every number and chart on this page is read from site_data.json, which the notebook everest_analysis.ipynb writes.</li>
                <li>Photos: supplied by the group{Object.values(PHOTOS).some((p) => p.credit) ? `: ${Object.values(PHOTOS).filter((p) => p.credit).map((p) => `${p.credit}${p.license ? ` (${p.license})` : ""}`).join("; ")}` : ""}. Photos are context only; no data is read from them.</li>
              </ul>
            </details>
          </div>
        </footer>
      </main>
    </>
  );
}
