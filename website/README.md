# Who carries Everest? (website)

DS 256 group project. The site is the presentation; the notebook is the analysis.

## Run it

```
npm install
npm run dev                 # local preview (map design by default)
VARIANT=doc npm run dev     # the documentary design
npm run build               # builds dist/map, dist/telegram, dist/mix, dist/doc
```

Each build is one self-contained `index.html`. React and D3 load from cdnjs, fonts from Google Fonts.

## Where the numbers come from

1. Run `everest_analysis.ipynb` (in the analysis folder). Its last cell writes `site_data.json`.
2. Copy that file to `src/data/site_data.json`.
3. Rebuild.

No number is typed into the site. Every label, bar, dot and total is read from `site_data.json`.
If a field is missing, the page says "not in export" instead of guessing.

Fields the documentary design uses beyond the original export:
`role_rates` (deaths, person-trips and rate per role, first look and full counts),
`elevation_n` (deaths with and without a recorded height), `crowd_meta` (years and trend method),
`peaks_meta` (peak inclusion rule), `avalanche_def`, `everest_deaths`, `everest_summits`.

## Photos

`src/doc/photos.ts` has five photo slots (hero, industry, workers, icefall, closing).
Until a slot has a real, licensed photo it shows a neutral placeholder that says what belongs there.
To add one, put the file in `src/doc/img/`, import it in `photos.ts`, and fill in `alt`, `credit` and `license`.
Do not use generated images.

## Still to fill in

- Group name and member names: `src/group.ts`
- Photos: `src/doc/photos.ts`
- Speaker assignments
