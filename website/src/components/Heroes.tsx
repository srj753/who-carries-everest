import React from "react";
import { D, fmt } from "../data";
import { GROUP } from "../group";
import { TopoMap } from "./TopoMap";
import { Strips, Note } from "./Wire";
import { V } from "../variant";

/** Map sheet: the topo map fills the screen, the title sits in a map cartouche. */
export function MapHero() {
  return (
    <header className="hero hero--map" id="base-camp">
      <TopoMap>
        <div className="cartouche">
          {V === "mix"
            ? <Strips big lines={["WHO CARRIES EVEREST STOP"]} />
            : <h1>Who carries<br />Everest?</h1>}
          <p className="cartouche__by">{GROUP.members.join(" · ")}</p>
          <div className="legend-box">
            <span><i className="lg-route" />Route</span>
            <span><i className="lg-ice" />Glacier</span>
            <span><i className="lg-con" />Contour, 100 m</span>
            <span><i className="lg-dot m" /><i className="lg-dot s" />2019 crowd, 1 dot = 20 people</span>
          </div>
          <p className="cartouche__fine">Schematic relief · DS 256 · Data: The Himalayan Database, {D.totals.first_year}–{D.totals.last_year}</p>
        </div>
      </TopoMap>
    </header>
  );
}

/** Telegram form: the title arrives as a dispatch from Kathmandu. */
export function TelegramHero() {
  return (
    <header className="hero hero--wire" id="base-camp">
      <div className="form">
        <div className="form__head">
          <span className="form__word">TELEGRAM</span>
          <span className="form__meta">Office of origin<b>KATHMANDU</b></span>
          <span className="form__meta">Records<b>{fmt(D.totals.roster_entries)}</b></span>
        </div>
        <div className="form__fields">
          <span>TO</span><b>DS 256</b>
          <span>FROM</span><b>{GROUP.members.join(", ").toUpperCase()}</b>
          <span>VIA</span><b>THE HIMALAYAN DATABASE</b>
        </div>
        <Strips big lines={["URGENT PRESS STOP", "WHO CARRIES EVEREST STOP"]} />
        <Strips lines={[`${GROUP.members.join(" ")} STOP`]} />
        <Note style={{ position: "absolute", right: "5%", bottom: "4%", margin: 0 }}>every number here comes<br />from Hawley’s records ↓</Note>
      </div>
    </header>
  );
}
