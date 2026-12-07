<h1 align="center">Who Carries Everest?</h1>

<p align="center">
  <b>Who does the work on the world's highest mountain, and who takes the risk?</b><br>
  DS 256 · Gettysburg College · Fall 2026<br>
  Agrima Joshi · Pranu Bhandari · Srijan Sapkota
</p>

<p align="center">
  <a href="https://github.com/srj753/who-carries-everest/releases/latest"><b>▶ Watch the presentation</b></a>
  &nbsp;·&nbsp;
  <a href="slides/who-carries-everest.pptx">Slides</a>
  &nbsp;·&nbsp;
  <a href="analysis/everest_analysis.ipynb">Notebook</a>
</p>

<p align="center">
  <img src="images/people-per-year.png" alt="Stacked bar chart of members and hired staff on Everest each year from 1950 to 2019, rising sharply after 1990" width="100%">
</p>

---

## The short version

All three of us grew up in Nepal. When people talk about Everest, they talk about the climbers. But every expedition brings people who are paid to carry loads, fix ropes and lead the way. In 2019, **553 climbers** went up Everest, and **530 hired staff** went with them.

We asked three questions:

| | Question | We find… |
|---|---|---|
| 1 | When did climbing Everest become an industry? | **In the 1990s.** Agency-run trips went from 3% of expeditions in the 1970s to 92% in the 1990s. |
| 2 | Did the crowds make it deadlier? | **We found no sign of it.** Once the time trend is removed, crowd size and death rate are not related (r = −0.07). |
| 3 | Who takes the risk? | **Per trip, the climbers. But staff die somewhere else.** Staff die at 0.94 per 100 trips vs 1.22 for climbers, but mostly in the Khumbu Icefall (median 5,800 m vs 8,200 m). Same pattern on 6 of the 8 big peaks. |

---

## What we believed going in

- **More crowds, more deaths.** The 2019 photos of climbers lining up near the summit made it look obvious.
- **Hired staff die more often** than the climbers they work for, because they do the hardest work.

The data proved us wrong on both counts, but not in the way we expected.

---

## 1. Everest became an industry in the 1990s

86% of all Everest person-trips in the data happened from 1990 on. Over the same years, Everest trips went from almost never being run by a company to almost always, and climbers started coming from far more countries (7 in the 1950s, 135 in the 2010s).

<p align="center">
  <img src="images/agency.png" alt="Bar chart: share of Everest expeditions run by a company, 3% in the 1970s rising to 92% in the 1990s and 98% after" width="60%">
</p>

## 2. The crowds didn't make it deadlier

At first, busier years look *safer* (r = −0.49). That's because both numbers follow time: more people came every year, and better gear and forecasts made it safer every year. When we take the time trend out of both, the link is basically gone.

<table>
  <tr>
    <td><img src="images/crowd-vs-death-rate.png" alt="Scatterplot of people on Everest per year vs deaths per 100 people, with a negative trend"></td>
    <td><img src="images/crowd-trend-removed.png" alt="The same scatterplot with the time trend removed, showing no clear pattern"></td>
  </tr>
  <tr>
    <td align="center">As measured: r = −0.49</td>
    <td align="center">Time trend removed: r = −0.07</td>
  </tr>
</table>

Compared with the other 8,000 m peaks, Everest is one of the safer ones: 1.40 deaths per 100 person-trips, against 4.31 on Annapurna I.

## 3. Staff die less often per trip, but in a different place

Our first look said staff die more often (1.78 vs 1.23 per 100). Then we noticed that before 2000, most hired staff were never listed by name in the records. The ones who were listed were often the ones who died.

<p align="center">
  <img src="images/counted-vs-listed.png" alt="Grouped bar chart by decade: hired staff counted on trips vs hired staff listed by name, with very few listed before 2000" width="60%">
</p>

When we count everyone who actually went, the deaths stay the same but the staff count almost doubles. **Per trip, staff die less often (0.94 vs 1.22).** Our pitch was wrong.

We checked if this was just an Everest thing by running the same full counts on the other 8,000 m peaks. It isn't. Staff die less often per trip on 6 of the 8 peaks. Makalu is the clear exception (2.08 for staff vs 1.48 for climbers), and Dhaulagiri I is about even. On all the other peaks put together, it's 1.32 for staff vs 1.56 for climbers.

<p align="center">
  <img src="images/staff-vs-members-by-peak.png" alt="Grouped bar chart of deaths per 100 person-trips for members and hired staff on eight 8,000 m peaks. Members are higher on six peaks, staff are higher on Makalu, and Dhaulagiri I is about even" width="60%">
</p>

But they die lower on the mountain, in the Khumbu Icefall, which staff cross again and again to carry loads and fix ladders. **58% of staff deaths were avalanches or icefall collapses, compared with 12% for climbers.** That is why one event can kill many of them at once. In 2014, 17 hired staff died on Everest and no climbers did. In 2015, the year of the earthquake, 11 staff and 3 climbers died.

<p align="center">
  <img src="images/death-height.png" alt="Overlapping histograms of the height where members and hired staff died, with staff deaths clustered near 5,800 m and member deaths near 8,200 m" width="60%">
</p>

---

## How we did it

1. Loaded the Himalayan Database (three CSV files) with pandas.
2. Kept only Everest and split people into **members** (climbers) and **hired staff**.
3. Counted people by year and decade to find when Everest became an industry.
4. Compared crowd size with death rate year by year, then removed the time trend from both and checked again.
5. Compared death rates using two tables: the members table (people listed by name) and the expeditions table (everyone counted on each trip). Then ran the same comparison on the other 8,000 m peaks.
6. Looked at where and how people died.

Everything is in [`analysis/everest_analysis.ipynb`](analysis/everest_analysis.ipynb). It uses pandas and matplotlib, and every number in the presentation comes out of it.

## Run it yourself

```bash
pip install pandas matplotlib jupyter
cd analysis
jupyter notebook everest_analysis.ipynb
```

Then run all cells from top to bottom. The notebook reads the CSV files from `analysis/data/`.

## Data

**The Himalayan Database**, Elizabeth Hawley's record of expeditions in the Nepal Himalaya, in the cleaned version published by [TidyTuesday on 2020-09-22](https://github.com/rfordatascience/tidytuesday/tree/main/data/2020/2020-09-22).

- Covers 1905 to 2019, Nepal side only
- 76,519 person-trips across 10,364 expeditions
- 21,813 person-trips on Everest

A **person-trip** is one person on one expedition. Someone who climbed Everest five times counts five times.

## Limits

- Nepal side only. Climbs from Tibet aren't included.
- The data ends in 2019.
- One row is one trip, not one person. Staff make many more trips over a career, so a staff member's lifetime risk is probably higher than the per-trip rate.
- Old records are missing many hired staff.
- Everything here is correlation, not cause.

## What's in this repo

```
├── analysis/
│   ├── everest_analysis.ipynb   the analysis
│   └── data/                    members, expeditions and peaks CSVs
├── slides/
│   └── who-carries-everest.pptx the presentation slides
└── images/                      charts used in this README
```

---

<p align="center">
  <i>Next time you see a summit photo, think about who carried it there.</i><br><br>
  धन्यवाद
</p>
