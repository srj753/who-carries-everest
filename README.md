# Who carries Everest?

DS 256 final project, Gettysburg College, Fall 2026.
Agrima Joshi, Pranu Bhandari, Srijan Sapkota.

**Live site:** https://srj753.github.io/who-carries-everest/

We used the Himalayan Database to ask three questions:

1. When did climbing Everest become an industry?
2. Did the crowds make it deadlier?
3. Who takes the risk: paying members or the staff they hire?

## What's here

| Folder | What it is |
| --- | --- |
| `index.html` | The presentation site (one file, works offline) |
| `analysis/` | Jupyter notebook, the data, figures, and `site_data.json` the site reads |
| `website/` | Source for the site (React, D3, Vite) |
| `slides/` | The same story as a slide deck (arrow keys or a clicker to move) |
| `designs/` | Three other design versions of the same site: map, telegram, mix |

## Data

The Himalayan Database, cleaned copy from TidyTuesday (2020-09-22), Nepal side, 1905–2019.
Every number on the site comes from `analysis/site_data.json`, which the notebook writes.

## Run it

```
cd website
npm install
VARIANT=doc npm run dev
```

Photos were supplied by the group; sources to be credited.
