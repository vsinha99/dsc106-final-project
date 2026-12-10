# Frontier AI compute is outgrowing government oversight

UC San Diego DSC 106 final project by **Valmik Nahata**, **Varun Sinha**, **Rishab Kolan**, and **Rishil Chintalapati**.

- [Live site](https://vsinha99.github.io/dsc106-final-project/)
- [Demo video (YouTube)](https://www.youtube.com/watch?v=W1NAzpRBFnE)
- [Repository](https://github.com/vsinha99/dsc106-final-project)
- [Earlier prototype, "Where AI Chips Go"](https://vsinha99.github.io/dsc106-final-project/prototype/) (archived in `prototype/`)
- [Course assignment](https://dsc106.com/projects/final_project/)

## Overview

Since the end of 2023, the world's AI computing power has grown more than twentyfold—from about 1.2 million to 27.4 million H100-equivalents by mid-2026—and concentrated in a few dozen large data centres. Combining Epoch AI's chip-import estimates, satellite-tracked frontier data centres, dated model training runs, benchmark lags, OpenRouter provider records, and a coding of seven regulatory instruments, this interactive D3.js explorable article measures how much frontier compute and capability binding government rules actually reach.

Key findings explored in the article:

- **Compute visibility fell from 13% to 0%.** Under US Executive Order 14110 (effective January 2024 – January 2025), mandatory cluster reporting above 10²⁰ FLOP/s reached 9 facilities holding 13% of global AI compute by the end of 2024. After EO 14110 was revoked on 20 January 2025, the share of world compute above that threshold tripled to 43% (65 facilities by November 2026), while the share reporting to any government dropped to zero.
- **Model-level rules arrived after most large runs and fixed thresholds are rapidly overtaken.** Of 28 training runs above 10²⁵ FLOP, 13 faced a binding duty at release. By November 2026, 75 tracked facilities could perform a 10²⁶-FLOP run within 100 days (up from 4 at the start of 2024), and 77 could exceed the EU's 10²⁵ threshold.
- **Open-weight models close the gap in ~6 months and run outside binding regimes.** On Epoch's Capabilities Index, open-weight models have trailed closed records by a median of 5.9 months since 2025 (7.1 months across 32 benchmarks released since mid-2023). On 29 November 2026, 624 OpenRouter endpoints served Chinese open-weight models (391 run by US-headquartered companies, 146 by Chinese-parent companies), none under a binding hosting regime.

## Interactive features & figures

The article includes an animated isometric SVG hero illustration of a frontier AI data-centre campus, a top-bar **Explorable article / Figures with captions** reading-mode toggle (also accessible via `?view=figures`), a **QR code** dialog for opening the page on mobile, a sticky table of contents with scroll-spy highlighting, one-click link sharing, and idle auto-tours that pause on user interaction:

1. **Figure 1 — Satellite before/after comparison:** Six major US frontier AI campuses (OpenAI Stargate Abilene, Anthropic-Amazon New Carlisle, Google Pryor, New Albany cluster, Microsoft Fairwater Wisconsin, xAI Colossus 1) comparing 2021 vs. latest Esri World Imagery Wayback tiles with a draggable divider, site previews, and play/pause sweep.
2. **Figure 2 — US frontier compute explorer:** Animated county-level US map and multi-panel breakdown of tracked US frontier AI data centres (Jan 2024 – Nov 2026), with timeline playback, top-state callouts, and views by state, grid region, operator, AI lab, and chip designer.
3. **Figure 3 — Rules on frontier compute and models (2023–2027):** Timeline of binding and voluntary regulatory instruments across jurisdictions.
4. **Figure 4 — Anatomy of a 10²⁰ FLOP/s cluster:** Interactive isometric cutaway of a data hall and server detail view, with a scale toggle to the 25-hall threshold campus and a hover-linked numbered parts key.
5. **Figure 5 — Facilities crossing the former US threshold:** All 65 facilities that crossed 10²⁰ FLOP/s by November 2026 plotted by crossing date over total compute capacity, highlighting the 9 that reported under EO 14110, with a time slider and current vs. crossing-day sizing toggle.
6. **Figure 6 — Training runs vs. legal thresholds:** Log-scale scatter of 1,232 dated models since 2019 over a density surface, with developer logos for runs above 10²⁵ FLOP and a rule selector showing which runs each instrument reached at release.
7. **Figure 7 — Four Nvidia H100 accelerators:** Reference photograph illustrating the H100-equivalent compute unit.
8. **Figure 8 — Inside one Nvidia H100:** Interactive exploded isometric diagram of an H100 SXM package (module board, substrate, interposer, die/HBM, cold plate) with drag/toggle layer separation and a hover-linked parts key.
9. **Figure 9 — Facilities able to exceed legal thresholds (2023–2026):** Quarterly horizontal bar chart of tracked facilities capable of completing a training run beyond a threshold within 100 days at 40% utilisation, toggleable between the EU (10²⁵) and former US / California / Korea (10²⁶) thresholds.
10. **Figure 10 — Open-weight catch-up waits:** Bar chart of every closed-model record on Epoch's Capabilities Index since 2023 and the months until an open-weight model matched it, sortable by date or wait length.
11. **Figure 11 — Open-weight delay by benchmark:** Sortable month-by-month heatmap of open-weight lag across 32 benchmarks released since mid-2023.
12. **Figure 12 — Inside a data centre:** Reference photograph of commercial server racks (CERN Computer Centre) illustrating open-weight model hosting.
13. **Figure 13 — Who hosts Chinese open-weight models:** Packed logo badges of companies serving Chinese open-weight models on OpenRouter (29 November 2026), grouped by headquarters jurisdiction, plus per-developer endpoint splits.
14. **Figure 14 — What each rule reaches:** Stage-by-jurisdiction coverage matrix across chip exports, compute clusters, training runs, pre-release testing, incident reporting, and open-weight release, toggleable between the end of 2024 and today.

## Data sources

All precomputed datasets read by the client live in `data/oversight.json`:

- **Chip imports:** [Epoch AI, Data on AI chip imports](https://epoch.ai/data/ai-chip-imports) (12 November 2026 release, CC BY 4.0) — 18 quarters (2022 Q1–2026 Q2) across 220 destinations with 5–95% uncertainty ranges.
- **Data centres:** [Epoch AI, Frontier Data Centers Hub](https://epoch.ai/data/ai-data-centers) — 99 geocoded frontier facilities with time-series capacity and performance estimates.
- **Models & benchmarks:** [Epoch AI, Data on AI models](https://epoch.ai/data/ai-models) and [Epoch Capabilities Index](https://epoch.ai/benchmarks) — 1,232 dated training runs, Capabilities Index trajectories, and benchmark lag series.
- **Open-weight hosting:** [OpenRouter](https://openrouter.ai/) public model and provider records (retrieved 29 November 2026; 66 providers, 624 endpoints).
- **Legal coding:** Seven regulatory instruments coded from public legal summaries (US EO 14110, China Interim Measures, EU AI Act, California SB 53, Korea AI Basic Act, US June 2026 voluntary EO, and New York RAISE Act), documented in the article's Appendix.

## Run locally

There is no build step or package installation required for the article. Serve the repository root over HTTP (opening `index.html` directly via `file://` will block fetching `data/oversight.json`):

```bash
python3 -m http.server 8790 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8790/>.

GitHub Pages serves the site statically from `main` at `/` (with `.nojekyll`).

### Bundled and runtime assets

- **Bundled in `vendor/`:** D3 v7 (`d3.v7.min.js`), `topojson-client`, and Natural Earth 50m country outlines (`countries-50m.json`).
- **Loaded at runtime from public hosts:** US state and county TopoJSON (`cdn.jsdelivr.net/npm/us-atlas@3/`), Esri World Imagery Wayback satellite tiles, two Wikimedia Commons photographs (Figures 7 and 12), Google Fonts (`Google Sans Flex`), `qrcode-generator` (`cdnjs`), and organisation favicons for developer/host badges.

## Repository layout

- `index.html` — Article text, figure containers, appendix, references, and navigation.
- `js/oversight.js` — All D3 visualisations, animated isometric illustrations, satellite viewer, reading-mode toggle, QR modal, and auto-tours.
- `css/oversight.css`, `css/p3.css` — Layout, typography, responsive styling, and figures-only mode styles.
- `data/oversight.json` — Preprocessed datasets powering every figure and appendix table.
- `img/team/` — Author portraits for the header.
- `vendor/` — Vendored D3, `topojson-client`, and Natural Earth TopoJSON.
- `prototype/` — Archived November 18 initial prototype ("Where AI Chips Go"), including its original CSV snapshot (`prototype/data/ai_chip_trade_by_country.csv`), audit notes (`prototype/PROTOTYPE_AUDIT.md`), and Node/browser test suite (`npm test` inside `prototype/`).
