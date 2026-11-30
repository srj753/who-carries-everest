"""
Data prep for "Who Carries Everest?"

Reads the Himalayan Database (TidyTuesday 2020-09-22 release, 1905-2019)
and writes every number the website charts into ../src/data/story.json.

Run:  python3 prepare.py
"""
import json
from pathlib import Path

import pandas as pd

HERE = Path(__file__).parent
BASE = "https://raw.githubusercontent.com/rfordatascience/tidytuesday/main/data/2020/2020-09-22/"


def load(name: str) -> pd.DataFrame:
    local = HERE / f"{name}.csv"
    return pd.read_csv(local if local.exists() else BASE + f"{name}.csv")


members = load("members")
expeditions = load("expeditions")
peaks = load("peaks")

# One row = one person on one expedition roster.
members["role"] = members["hired"].map({True: "staff", False: "clients"})
everest = members[members["peak_name"] == "Everest"]
out = {}

# ---------------------------------------------------------------- headline
out["totals"] = {
    "people": int(len(members)),
    "expeditions": int(len(expeditions)),
    "peaks": int(members["peak_id"].nunique()),
    "firstYear": int(members["year"].min()),
    "lastYear": int(members["year"].max()),
    "everestPeople": int(len(everest)),
}

# ---------------------------------------------------------------- 1. the boom
by_year = (
    everest[everest["year"] >= 1950]
    .groupby(["year", "role"])
    .agg(n=("died", "size"), deaths=("died", "sum"), summits=("success", "sum"))
    .unstack("role", fill_value=0)
)
years = range(1950, 2020)
boom = []
for y in years:
    row = by_year.loc[y] if y in by_year.index else None
    get = lambda col, role: int(row[(col, role)]) if row is not None else 0
    boom.append({
        "year": y,
        "clients": get("n", "clients"),
        "staff": get("n", "staff"),
        "deathsClients": get("deaths", "clients"),
        "deathsStaff": get("deaths", "staff"),
        "summits": get("summits", "clients") + get("summits", "staff"),
    })
out["boom"] = boom

# ---------------------------------------------------------------- 2. crowds vs deaths
recent = everest[everest["year"] >= 1980].groupby("year").agg(
    climbers=("died", "size"), deaths=("died", "sum"), summitRate=("success", "mean")
)
recent["deathRate"] = recent["deaths"] / recent["climbers"] * 100
out["crowd"] = [
    {"year": int(y), "climbers": int(r.climbers), "deaths": int(r.deaths),
     "deathRate": round(r.deathRate, 2), "summitRate": round(r.summitRate * 100, 1)}
    for y, r in recent.iterrows()
]
out["crowdCorr"] = round(recent["climbers"].corr(recent["deathRate"]), 2)

# ---------------------------------------------------------------- 3. who carries the risk
def risk(df: pd.DataFrame) -> list:
    g = df.groupby("role").agg(n=("died", "size"), deaths=("died", "sum"),
                               summitRate=("success", "mean"))
    return [{"role": role, "n": int(r.n), "deaths": int(r.deaths),
             "deathRate": round(r.deaths / r.n * 100, 2),
             "summitRate": round(r.summitRate * 100, 1)}
            for role, r in g.iterrows()]

out["risk"] = {"everest": risk(everest), "all": risk(members)}

# How the dead died: share of deaths by cause, clients vs staff (all peaks)
dead = members[members["died"]].copy()
top = ["Avalanche", "Fall", "AMS", "Illness (non-AMS)", "Exposure / frostbite",
       "Exhaustion", "Disappearance (unexplained)", "Falling rock / ice",
       "Icefall collapse", "Crevasse"]
dead["cause"] = dead["death_cause"].where(dead["death_cause"].isin(top), "Other")
# fold small, related causes so the chart stays readable
fold = {"Icefall collapse": "Avalanche or icefall", "Avalanche": "Avalanche or icefall",
        "Falling rock / ice": "Falling rock or ice", "Crevasse": "Fall or crevasse",
        "Fall": "Fall or crevasse", "AMS": "Altitude sickness",
        "Illness (non-AMS)": "Other illness", "Exposure / frostbite": "Cold exposure",
        "Disappearance (unexplained)": "Disappeared", "Exhaustion": "Exhaustion",
        "Other": "Other or unknown"}
dead["cause"] = dead["cause"].map(fold)
causes = (dead.groupby(["cause", "role"]).size().unstack("role", fill_value=0))
share = causes / causes.sum() * 100
order = share.sort_values("staff", ascending=False).index
out["causes"] = [
    {"cause": c, "clients": round(share.loc[c, "clients"], 1),
     "staff": round(share.loc[c, "staff"], 1),
     "nClients": int(causes.loc[c, "clients"]), "nStaff": int(causes.loc[c, "staff"])}
    for c in order
]
out["deathsTotal"] = {"clients": int(causes["clients"].sum()),
                      "staff": int(causes["staff"].sum())}

# ---------------------------------------------------------------- 4. the eight-thousanders
eight = peaks[peaks["height_metres"] >= 8000]
rows = []
for _, pk in eight.iterrows():
    d = members[members["peak_id"] == pk.peak_id]
    if len(d) < 500:
        continue
    rows.append({
        "peak": pk.peak_name, "height": int(pk.height_metres),
        "climbers": int(len(d)), "deaths": int(d["died"].sum()),
        "summits": int(d["success"].sum()),
        "deathRate": round(d["died"].mean() * 100, 2),
        "deathsPer100Summits": round(d["died"].sum() / max(d["success"].sum(), 1) * 100, 1),
        "firstAscent": None if pd.isna(pk.first_ascent_year) else int(pk.first_ascent_year),
    })
out["peaks"] = sorted(rows, key=lambda r: -r["deathRate"])

# ---------------------------------------------------------------- 5. oxygen + staff ratio
ox = everest.groupby("oxygen_used")["success"].mean() * 100
out["oxygen"] = {"with": round(ox[True], 1), "without": round(ox[False], 1)}
ox_all = members.groupby("oxygen_used")["success"].mean() * 100
out["oxygenAll"] = {"with": round(ox_all[True], 1), "without": round(ox_all[False], 1)}

ev_ex = expeditions[(expeditions["peak_name"] == "Everest") & (expeditions["year"] >= 1960)]
ev_ex = ev_ex.assign(decade=(ev_ex["year"] // 5) * 5)
ratio = ev_ex.groupby("decade").agg(staff=("hired_staff", "sum"), clients=("members", "sum"),
                                     expeditions=("expedition_id", "size"))
ratio["perClient"] = ratio["staff"] / ratio["clients"]
ratio["teamSize"] = (ratio["staff"] + ratio["clients"]) / ratio["expeditions"]
out["staffRatio"] = [
    {"period": int(p), "label": f"{p}–{str(p + 4)[-2:]}",
     "perClient": round(r.perClient, 2), "teamSize": round(r.teamSize, 1)}
    for p, r in ratio.iterrows()
]

# ---------------------------------------------------------------- who the clients are
cl = everest[(everest["role"] == "clients") & (everest["year"] >= 2010)]
top_c = cl["citizenship"].value_counts().head(8)
out["clientCountries"] = [{"country": c, "n": int(n)} for c, n in top_c.items()]
st = everest[(everest["role"] == "staff") & (everest["year"] >= 2010)]
out["staffNepalShare"] = round((st["citizenship"] == "Nepal").mean() * 100, 1)

# ---------------------------------------------------------------- moments
def year_row(y):
    return next(r for r in boom if r["year"] == y)

out["moments"] = {y: year_row(y) for y in [1953, 1982, 1996, 2014, 2015, 2019]}

dst = HERE.parent / "src" / "data" / "story.json"
dst.parent.mkdir(parents=True, exist_ok=True)
dst.write_text(json.dumps(out, indent=1, default=int))
print("wrote", dst)
print(json.dumps({k: out[k] for k in ["totals", "crowdCorr", "risk", "oxygen", "staffNepalShare"]}, indent=1))
print(pd.DataFrame(out["peaks"]))
print(pd.DataFrame(out["causes"]))
print(pd.DataFrame(out["staffRatio"]))
print(out["clientCountries"])
print(out["moments"])
