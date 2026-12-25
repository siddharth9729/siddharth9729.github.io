# siddharth9729.github.io

Portfolio for Siddharth Singh — live at https://siddharth9729.github.io/

Hand-written static site: no frameworks, no build step, no tracking. Hosted on GitHub Pages.

## Contents

- `index.html` — single page: hero, selected work (interactive data explorer + mini-project tabs), toolbox, background, contact
- `styles.css` — warm editorial theme, dark mode via `prefers-color-scheme` / toggle, responsive layout
- `app.js` — scroll interactions, theme toggle, canvas scatter plot, charts
- `assets/data.js` — real aggregates generated from the project CSVs:
  - water-quality dataset (3,000 region-year records, 6 plottable variables + all 18 correlations)
  - Netflix release years and totals
  - IPL top run-scorers, team wins, toss stats
- `assets/fonts/` — Instrument Serif, Inter, IBM Plex Mono (self-hosted, OFL)
- `resume.pdf` — current resume

## Source data

- https://github.com/siddharth9729/water-pollution-infant-mortality
- https://github.com/siddharth9729/data-analysis-mini-projects

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```
