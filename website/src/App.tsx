import React from "react";
import { D, fmt, signed } from "./data";
import { Rail } from "./components/Rail";
import { MapHero, TelegramHero } from "./components/Heroes";
import { Strips, Note } from "./components/Wire";
import { Line, Bars, DeathHeights, COL } from "./charts/Charts";
import { YearExplorer, CrowdToggle, PeaksExplorer, RiskToggle, HeightsFilter } from "./charts/Explore";
import { V, MAPLOOK, WIRE } from "./variant";

const dec = (d: number) => `${d}s`;

/** A finding: a typed telegram strip in the wire designs, a plain line on the map. */
function Find({ wire, children }: { wire: string[]; children: React.ReactNode }) {
  return WIRE ? <Strips lines={wire} /> : <p className="find">{children}</p>;
}

function Head({ camp, alt, q, children }: { camp: string; alt: number; q?: string; children: React.ReactNode }) {
  return (
    <div className="head">
      <p className="head__camp">{q && <b>{q}</b>}<span>{camp}</span><span className="head__alt">{alt.toLocaleString("en-US")} m</span></p>
      <h2>{children}</h2>
    </div>
  );
}

export function App() {
  const { q1, q2, q3, totals } = D;
  React.useEffect(() => { document.body.classList.add(`v-${V}`); if (MAPLOOK) document.body.classList.add("has-rail"); }, []);
  return (
    <>
      {MAPLOOK && <Rail />}
      {MAPLOOK ? <MapHero /> : <TelegramHero />}
      <main className="page">
        <section className="frame" id="icefall">
          <Head camp="Khumbu Icefall" alt={5600}>We all grew up in Nepal. Three questions:</Head>
          <ol className="qs">
            <li>When did climbing Everest become an industry?</li>
            <li>Did the crowds make it more dangerous?</li>
            <li>Who takes the risk: members, or the staff they hire?</li>
          </ol>
        </section>

        <section className="frame" id="camp-1">
          <Head camp="Camp I" alt={6065}>The Himalayan Database</Head>
          <div className="stats">
            <div className="stat"><strong>{fmt(totals.roster_entries)}</strong><span>climbers</span></div>
            <div className="stat"><strong>{fmt(totals.expeditions)}</strong><span>expeditions</span></div>
            <div className="stat"><strong>{totals.first_year}–{totals.last_year}</strong><span>Nepal side</span></div>
          </div>
          <p className="steps"><span>pandas</span><i>→</i><span>keep Everest</span><i>→</i><span>member or staff</span><i>→</i><span>count by year</span><i>→</i><span>rates</span><i>→</i><span>double-check</span></p>
        </section>

        <section className="frame" id="camp-2">
          <Head camp="Camp II" alt={6400} q="Q1">When did it become an industry?</Head>
          <Find wire={[`THE 1990S STOP`, `${q1.share_since_1990} PCT OF EVERYONE WHO EVER WENT WENT AFTER 1990 STOP`]}>
            <b>The 1990s.</b> {q1.share_since_1990}% of everyone who ever went, went after 1990.
          </Find>
          <YearExplorer />
          {WIRE && <Note style={{ position: "absolute", right: "4%", top: "14%" }}>press play ↓</Note>}
        </section>

        <section className="frame">
          <div className="pair">
            <Line title="Trips run by an agency" pts={D.agency_share} color={COL.all} yMax={100} yTicks={[0, 50, 100]} unit="%"
              xTicks={D.agency_share.map((d) => d[0])} xFmt={dec} label={(v) => `${Math.round(v)}%`} tableCols={["Decade", "% run by an agency"]} />
            <Bars title="Countries members came from" data={D.countries.map(([d, v]) => [dec(d), v])} color={COL.members}
              yMax={150} yTicks={[0, 50, 100, 150]} label={(v) => String(v)} tableCols={["Decade", "Countries"]} />
          </div>
        </section>

        <section className="frame" id="camp-3">
          <Head camp="Camp III" alt={7160} q="Q2">Did crowds make it deadlier?</Head>
          <Find wire={["WE THOUGHT YES STOP", "DATA SAYS NO STOP DEATHS FELL AS CROWDS GREW STOP"]}>
            <s>We thought yes.</s> <b>No.</b> Deaths fell as the crowds grew.
          </Find>
          <CrowdToggle />
        </section>

        <section className="frame">
          <div className="pair">
            <Bars title="Deaths per 100 summits" data={D.per_summit.map(([d, v]) => [dec(d), v])} color={COL.all}
              yMax={40} yTicks={[0, 20, 40]} label={(v) => v.toFixed(1)} tableCols={["Decade", "Deaths per 100 summits"]} />
            <PeaksExplorer />
          </div>
        </section>

        <section className="frame" id="camp-4">
          <Head camp="South Col" alt={7906} q="Q3">Who takes the risk?</Head>
          <Find wire={["WE THOUGHT THE STAFF STOP", "FIRST LOOK WAS WRONG STOP FLIP IT STOP"]}>
            <s>We thought the staff.</s> <b>Per trip, it isn’t.</b> Our first look was wrong. Flip it.
          </Find>
          <RiskToggle />
          {WIRE && <Note style={{ position: "absolute", right: "4%", top: "16%" }}>our pitch said<br />the opposite!</Note>}
        </section>

        <section className="frame">
          <Find wire={["BUT THEY DIE ELSEWHERE STOP", "LOW IN THE ICEFALL STOP OFTEN MANY AT ONCE STOP"]}>
            <b>But they die somewhere else.</b> Low in the icefall, often many at once.
          </Find>
          <div className="explore">
            <HeightsFilter>{(show) => <DeathHeights heights={D.death_heights} show={show} />}</HeightsFilter>
            <div className="panel">
              <div className="readout">
                <div><span><i style={{ background: COL.staff }} />Staff, median</span><strong>{fmt(q3.height_staff)} m</strong></div>
                <div><span><i style={{ background: COL.members }} />Members, median</span><strong>{fmt(q3.height_members)} m</strong></div>
                <div><span>Staff deaths, avalanches</span><strong>{q3.avalanche_staff}%</strong></div>
                <div><span>Staff deaths, 2014</span><strong>{q3.staff_2014}</strong></div>
              </div>
            </div>
          </div>
        </section>

        <section className="frame" id="balcony">
          <Head camp="The Balcony" alt={8400}>What we found</Head>
          <div className="verdicts">
            <div className="verdict"><p className="verdict__q">Industry?</p><p className="verdict__a"><b>The 1990s.</b> Agency trips went from {q1.agency_1970s}% to {q1.agency_1990s}%.</p></div>
            <div className="verdict"><p className="verdict__q">Crowds made it deadlier?</p><p className="verdict__a"><b>No.</b> r = {signed(q2.r_detrended)} once time is taken out.</p></div>
            <div className="verdict"><p className="verdict__q">Staff take more risk?</p><p className="verdict__a"><b>Per trip, no.</b> {q3.fair_staff.toFixed(2)} vs {q3.fair_members.toFixed(2)} deaths per 100. But theirs is the icefall.</p></div>
          </div>
          <p className="fine">Limits: Nepal side only · ends {totals.last_year} · one row is one person on one trip, so a staff member’s career risk is likely higher</p>
        </section>

        <section className="frame frame--end" id="summit">
          <Head camp="Summit" alt={8848}>Thank you.</Head>
          {WIRE ? <Strips big lines={["THANK YOU STOP", "DHANYABAD STOP", "QUESTIONS STOP"]} /> : <p className="dev">धन्यवाद</p>}
          <p className="fine">Data: The Himalayan Database, via TidyTuesday 2020-09-22 · Python, pandas, matplotlib · React, D3 · {MAPLOOK ? "map style after Bradford Washburn’s 1988 Everest map" : "after Elizabeth Hawley’s telegrams from Kathmandu"}</p>
        </section>
      </main>
    </>
  );
}
