![Frontier AI compute is outgrowing government oversight](img/hero_title.png)

[![Interactive article](https://img.shields.io/badge/Interactive-article-2E6B4F.svg)](https://vsinha99.github.io/dsc106-final-project/) [![Demo video](https://img.shields.io/badge/Demo-video-b31b1b.svg)](https://www.youtube.com/watch?v=W1NAzpRBFnE) [![Data: Epoch AI](https://img.shields.io/badge/Data-Epoch%20AI%20CC%20BY%204.0-555555.svg)](https://epoch.ai/data/ai-chip-imports)

Interactive article and compiled data for the UC San Diego [DSC 106](https://dsc106.com/projects/final_project/) final project. Valmik Nahata, Varun Sinha, Rishab Kolan, and Rishil Chintalapati.

## What the analysis shows

Most proposals for governing frontier AI assume that a government can identify who is able to train the most capable models. We combine Epoch AI's estimates of AI chip imports across 220 destinations, satellite records of 99 frontier data centres, 1,232 dated model training runs, benchmark lag series, OpenRouter's public provider directory, and our coding of seven binding and voluntary legal instruments to measure how much frontier compute and capability current rules actually reach.

1. **Compute grew twentyfold while binding visibility fell to zero.** Global AI computing power rose from about 1.2 million H100-equivalents at the end of 2023 to 27.4 million by mid-2026, with 44% placed in 99 satellite-tracked facilities. Under US Executive Order 14110, mandatory cluster reporting above 10<sup>20</sup> operations per second reached 9 facilities holding 13% of world compute by the end of 2024. After the order was revoked on 20 January 2025, the share of global compute above that threshold tripled to 43% (65 facilities holding 15.7 million H100-equivalents by November 2026), while the share reporting to any government fell to zero.
2. **Model-level rules reached under half of the largest training runs.** Across 1,232 dated models since 2018, 28 runs exceed 10<sup>25</sup> operations and 13 faced a binding notification or evaluation duty at release, chiefly under the EU AI Act after August 2025. None of the four runs above 10<sup>26</sup> operations was released while the US reporting duty applied, and only GPT-6 Astra falls under the EU, Californian, and Korean rules.
3. **Fixed compute thresholds are overtaken within months.** At 40% utilisation, a 10<sup>26</sup>-operation run requires about 29,000 H100-equivalents over 100 days. Four tracked facilities had that capacity at the start of 2024; by November 2026, 75 did, and 77 exceeded the EU threshold of 10<sup>25</sup> operations.
4. **Capabilities reach open-weight models in about six months and run outside every regime.** On Epoch's Capabilities Index, open-weight models have trailed closed-model records by a median of 5.9 months since 2025 (7.1 months across 32 benchmarks released since mid-2023). On 29 November 2026, 624 endpoints on OpenRouter served Chinese open-weight models (391 run by US-headquartered companies and 146 by companies with Chinese parents), none under a binding hosting duty.

## Figures

The article is built in D3.js with an embedded two-minute overview video in the hero, an **Explorable article / Figures with captions** reading-mode toggle (`?view=figures`), a top-bar QR code dialog, scroll-spy navigation, and auto-tours that pause on user interaction.

| # | Figure | Contents |
| :-: | :--- | :--- |
| 1 | Satellite before/after comparison | Esri World Imagery Wayback tiles (2021 vs. latest) for six US campuses (Abilene, New Carlisle, Pryor, New Albany, Fairwater, Colossus 1) with a draggable divider, site previews, and sweep playback. |
| 2 | US frontier compute explorer | Animated county-level US map and breakdowns of tracked US sites (Jan 2024 to Nov 2026) by state, grid region, operator, AI lab, and chip designer. |
| 3 | Regulatory timeline (2023 to 2027) | Binding and voluntary rules on frontier compute and models over the periods each applies. |
| 4 | Anatomy of a 10<sup>20</sup> FLOP/s cluster | Interactive isometric cutaway of a data hall and server detail view, with a toggle to the 25-hall threshold scale and a linked numbered parts key. |
| 5 | Facilities crossing the former US threshold | All 65 facilities crossing 10<sup>20</sup> FLOP/s by Nov 2026 plotted over total capacity above the threshold, highlighting the 9 that reported under EO 14110, with a time slider and current vs. crossing-day sizing. |
| 6 | Training runs vs. legal thresholds | Log-scale scatter of 1,232 dated models since 2019 over a density surface, with developer badges above 10<sup>25</sup> FLOP and a rule selector showing coverage at release. |
| 7 | Four Nvidia H100 accelerators | Reference photograph grounding the H100-equivalent compute unit (Wikimedia Commons, CC BY 3.0). |
| 8 | Inside one Nvidia H100 | Interactive exploded isometric diagram of an H100 SXM package (module board, substrate, interposer, die/HBM, cold plate) with drag/toggle layer separation and a linked parts key. |
| 9 | Thresholds overtaken over time | Quarterly bar chart (Jan 2023 to Nov 2026) of tracked facilities able to complete a run beyond the EU (10<sup>25</sup>) or former US / CA / KR (10<sup>26</sup>) threshold within 100 days at 40% utilisation. |
| 10 | Open-weight catch-up waits | Horizontal bars showing months until an open-weight model matched each closed-model record on Epoch's Capabilities Index since 2023, sortable by date or wait. |
| 11 | Open-weight delay by benchmark | Sortable month-by-month heatmap of open-weight lag across 32 benchmarks released since mid-2023. |
| 12 | Inside a data centre | Reference photograph of server racks at CERN's computer centre (Wikimedia Commons, CC BY-SA 4.0). |
| 13 | Who hosts Chinese open-weight models | Packed logo badges of companies hosting Chinese open-weight models on OpenRouter (29 Nov 2026, 624 endpoints) grouped by headquarters jurisdiction, plus per-developer splits. |
| 14 | Governance coverage matrix | Stage-by-jurisdiction grid across six lifecycle stages, toggleable between the end of 2024 and today. |

## Data and legal coding

All datasets read by the client are precompiled into [`data/oversight.json`](data/oversight.json):

- **AI chip imports:** [Epoch AI, Data on AI chip imports](https://epoch.ai/data/ai-chip-imports) (12 Nov 2026, CC BY 4.0), 18 quarters (2022 Q1 to 2026 Q2) across 220 destinations with 5% to 95% uncertainty ranges.
- **Frontier facilities:** [Epoch AI, Frontier Data Centers Hub](https://epoch.ai/data/ai-data-centers), 99 geocoded sites with time-series capacity and performance estimates.
- **Models and benchmarks:** [Epoch AI, Data on AI models](https://epoch.ai/data/ai-models) and [Capabilities Index](https://epoch.ai/benchmarks), 1,232 dated training runs, Capabilities Index records, and 39 benchmark lag series.
- **Open-weight hosting:** [OpenRouter](https://openrouter.ai/) public provider API (retrieved 29 Nov 2026), 66 providers and 624 endpoints serving Chinese open-weight models.
- **Legal coding:** Seven instruments coded from public legal summaries (US EO 14110, China Interim Measures, EU AI Act, California SB 53, Korea AI Basic Act, US June 2026 voluntary EO, and New York RAISE Act), documented in the article's Appendix.

## Running locally

There is no build step or package installation. Serve the repository root over HTTP (opening `index.html` via `file://` blocks fetching `data/oversight.json`):

```bash
python3 -m http.server 8790 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8790/>. GitHub Pages deploys statically from `main` at `/` (with `.nojekyll`).

- **Bundled in `vendor/`:** D3 v7 (`d3.v7.min.js`), `topojson-client`, and Natural Earth 50m country outlines (`countries-50m.json`).
- **Loaded at runtime:** US state and county TopoJSON (`cdn.jsdelivr.net/npm/us-atlas@3/`), Esri World Imagery Wayback tiles, two Wikimedia Commons photographs, Google Fonts (`Google Sans Flex`), `qrcode-generator` (`cdnjs`), and organisation favicons.

## Files

- `index.html`: article prose, figure containers, appendix, references, and navigation
- `js/oversight.js`: D3 visualisations, animated isometric illustrations, satellite viewer, and controls
- `css/oversight.css`, `css/p3.css`: typography, layout, responsive styling, and figures-only mode
- `data/oversight.json`: compiled datasets for all 14 figures and the appendix table
- `img/team/`: author portraits
- `video/`: embedded two-minute overview video and poster frame
- `vendor/`: vendored D3 v7, `topojson-client`, and Natural Earth outlines
