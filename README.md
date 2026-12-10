# Frontier AI compute is outgrowing government oversight

An interactive D3.js article measuring how much of the world's frontier AI computing power and model capabilities binding government rules can see. Built for UC San Diego's DSC 106 (Fall 2026) by Valmik Nahata, Varun Sinha, Rishab Kolan, and Rishil Chintalapati.

**[Read the article](https://vsinha99.github.io/dsc106-final-project/)** · **[Watch the 2-minute demo](https://www.youtube.com/watch?v=W1NAzpRBFnE)** · **[Course assignment](https://dsc106.com/projects/final_project/)**

---

## Key findings

| Metric | Finding |
| :--- | :--- |
| **Global AI compute** | Grew more than twentyfold from ~1.2M H100-equivalents at the end of 2023 to 27.4M by mid-2026, with 44% concentrated in 99 satellite-tracked facilities. |
| **Compute under binding rules** | Fell from **13%** at the end of 2024 (9 US facilities under Executive Order 14110) to **0%** after revocation in January 2025, even as compute above the same threshold tripled to 43% (65 facilities by November 2026). |
| **Model-level thresholds** | Only 13 of 28 training runs above 10<sup>25</sup> FLOP faced a binding duty at release. By November 2026, 75 tracked facilities could complete a 10<sup>26</sup>-FLOP run within 100 days (up from 4 in January 2024). |
| **Open-weight diffusion** | Open-weight models have trailed closed records on Epoch's Capabilities Index by a median of **5.9 months** since 2025 (7.1 months across 32 benchmarks). On 29 November 2026, 624 OpenRouter endpoints served Chinese open-weight models outside any binding hosting regime. |

## Figures

The page includes an animated isometric SVG hero campus, an **Explorable article / Figures with captions** reading-mode toggle (`?view=figures`), a mobile QR code dialog, scroll-spy navigation, and auto-tours that pause on interaction.

| # | Figure | Description |
| :-: | :--- | :--- |
| 1 | **Satellite before/after comparison** | Esri World Imagery Wayback tiles (2021 vs. latest) across six major US campuses (Abilene, New Carlisle, Pryor, New Albany, Fairwater, Colossus 1) with a draggable divider, site previews, and sweep playback. |
| 2 | **US frontier compute explorer** | Animated county-level US map and breakdown of tracked US sites (Jan 2024 to Nov 2026) with timeline playback, top-state callouts, and views by state, grid region, operator, lab, and chip designer. |
| 3 | **Regulatory timeline (2023 to 2027)** | Binding and voluntary rules on frontier compute and models across jurisdictions over time. |
| 4 | **Anatomy of a 10<sup>20</sup> FLOP/s cluster** | Interactive isometric cutaway of a data hall and server detail view, with a scale toggle to the 25-hall threshold campus and a linked numbered parts key. |
| 5 | **Facilities crossing the former US threshold** | All 65 facilities crossing 10<sup>20</sup> FLOP/s by Nov 2026 plotted over total capacity above the threshold, highlighting the 9 that reported under EO 14110, with a time slider and current vs. crossing-day sizing. |
| 6 | **Training runs vs. legal thresholds** | Log-scale scatter of 1,232 dated models since 2019 over a density surface, with developer badges above 10<sup>25</sup> FLOP and a rule selector showing coverage at release. |
| 7 | **Four Nvidia H100 accelerators** | Reference photograph grounding the H100-equivalent compute unit (Wikimedia Commons, CC BY 3.0). |
| 8 | **Inside one Nvidia H100** | Interactive exploded isometric diagram of an H100 SXM package (module board, substrate, interposer, die/HBM, cold plate) with drag/toggle layer separation and a linked parts key. |
| 9 | **Thresholds overtaken over time** | Quarterly bar chart (Jan 2023 to Nov 2026) of tracked facilities able to complete a run beyond the EU (10<sup>25</sup>) or former US / CA / KR (10<sup>26</sup>) threshold within 100 days at 40% utilisation. |
| 10 | **Open-weight catch-up waits** | Horizontal bars showing months until an open-weight model matched each closed-model record on Epoch's Capabilities Index since 2023, sortable by date or wait. |
| 11 | **Open-weight delay by benchmark** | Sortable month-by-month heatmap of open-weight lag across 32 benchmarks released since mid-2023. |
| 12 | **Inside a data centre** | Reference photograph of commercial server racks at CERN's computer centre (Wikimedia Commons, CC BY-SA 4.0). |
| 13 | **Who hosts Chinese open-weight models** | Packed logo badges of companies hosting Chinese open-weight models on OpenRouter (29 Nov 2026, 624 endpoints) grouped by headquarters jurisdiction, plus per-developer splits. |
| 14 | **Governance coverage matrix** | Stage-by-jurisdiction grid across six lifecycle stages, toggleable between the end of 2024 and today. |

## Data sources

All datasets read by the client are precompiled into [`data/oversight.json`](data/oversight.json):

| Dataset | Source | Coverage |
| :--- | :--- | :--- |
| **AI chip imports** | [Epoch AI, Data on AI chip imports](https://epoch.ai/data/ai-chip-imports) (12 Nov 2026, CC BY 4.0) | 18 quarters (2022 Q1 to 2026 Q2), 220 destinations, 5% to 95% uncertainty ranges |
| **Frontier facilities** | [Epoch AI, Frontier Data Centers Hub](https://epoch.ai/data/ai-data-centers) | 99 geocoded sites with time-series capacity and performance estimates |
| **Models and benchmarks** | [Epoch AI, Data on AI models](https://epoch.ai/data/ai-models) and [Capabilities Index](https://epoch.ai/benchmarks) | 1,232 dated training runs, Capabilities Index records, 39 benchmark lag series |
| **Open-weight hosting** | [OpenRouter](https://openrouter.ai/) public provider API (29 Nov 2026) | 66 providers, 624 endpoints serving Chinese open-weight models |
| **Legal coding** | Public legal summaries (documented in the article Appendix) | 7 instruments: US EO 14110, China Interim Measures, EU AI Act, CA SB 53, Korea AI Basic Act, US June 2026 voluntary EO, NY RAISE Act |

## Run locally

There is no build step or package installation. Serve the repository root over HTTP (opening `index.html` over `file://` will block fetching `data/oversight.json`):

```bash
python3 -m http.server 8790 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8790/>. GitHub Pages deploys statically from `main` at `/` (with `.nojekyll`).

- **Bundled in `vendor/`:** D3 v7 (`d3.v7.min.js`), `topojson-client`, and Natural Earth 50m country outlines (`countries-50m.json`).
- **Loaded at runtime:** US state and county TopoJSON (`cdn.jsdelivr.net/npm/us-atlas@3/`), Esri World Imagery Wayback tiles, two Wikimedia Commons photographs, Google Fonts (`Google Sans Flex`), `qrcode-generator` (`cdnjs`), and organisation favicons.

## Files

- `index.html`: article text, figure containers, appendix, references, and navigation
- `js/oversight.js`: D3 visualisations, animated isometric illustrations, satellite viewer, and controls
- `css/oversight.css`, `css/p3.css`: layout, typography, responsive styling, and figures-only mode styles
- `data/oversight.json`: preprocessed datasets for all 14 figures and the appendix table
- `img/team/`: author portraits
- `vendor/`: vendored D3 v7, `topojson-client`, and Natural Earth country outlines
