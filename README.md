<div align="center">

<h1>Frontier AI Compute Is Outgrowing Government Oversight</h1>

<p>
  <strong>Valmik Nahata</strong> &middot;
  <strong>Varun Sinha</strong> &middot;
  <strong>Rishab Kolan</strong> &middot;
  <strong>Rishil Chintalapati</strong>
</p>

<p>
  <em>UC San Diego &mdash; DSC 106: Data Visualization (Fall 2026)</em>
</p>

<p>
  <a href="https://vsinha99.github.io/dsc106-final-project/">
    <img src="https://img.shields.io/badge/Interactive_Article-Live_Site-c81e30?style=for-the-badge" alt="Interactive Article">
  </a>
  <a href="https://www.youtube.com/watch?v=W1NAzpRBFnE">
    <img src="https://img.shields.io/badge/Demo_Video-Watch_on_YouTube-121317?style=for-the-badge&logo=youtube&logoColor=white" alt="Demo Video">
  </a>
  <a href="https://vsinha99.github.io/dsc106-final-project/prototype/">
    <img src="https://img.shields.io/badge/Earlier_Prototype-Where_AI_Chips_Go-5f6368?style=for-the-badge" alt="Earlier Prototype">
  </a>
</p>

</div>

---

### Abstract

The world's AI computing power has grown more than twentyfold since the end of 2023—from roughly 1.2 million to 27.4 million H100-equivalents by mid-2026—and concentrated in a few dozen large data centres. Combining Epoch AI's chip-import estimates, satellite-tracked frontier facilities, dated model training runs, benchmark lag series, OpenRouter hosting records, and a coding of seven regulatory instruments, this interactive article measures how much frontier compute and capability binding government rules can actually see. Visible compute under mandatory cluster reporting fell from **13%** at the end of 2024 to **0%** after the revocation of US Executive Order 14110, while the model-level duties that remain attach at release—roughly **six months** before open-weight models match those capabilities and are hosted outside binding regimes.

| Global AI Compute | Compute Under Binding Rules | Facilities Capable of &ge;10<sup>26</sup> FLOP | Median Open-Weight Lag |
| :---: | :---: | :---: | :---: |
| **1.2M &rarr; 27.4M H100e**<br><sub>&gt;20&times; growth (late 2023 &ndash; mid-2026)</sub> | **13% &rarr; 0%**<br><sub>End of 2024 vs. post-EO 14110 revocation</sub> | **4 &rarr; 75 sites**<br><sub>Within 100 days (Jan 2024 &ndash; Nov 2026)</sub> | **5.9 months**<br><sub>Capabilities Index since 2025 (624 unreg. endpoints)</sub> |

---

### Figures &amp; Interactive Architecture

The article is built in vanilla JavaScript and D3.js with an animated isometric SVG hero campus, an **Explorable article / Figures with captions** reading-mode toggle (also selectable via `?view=figures`), a mobile QR code dialog, a scroll-spy table of contents, and idle auto-tours that pause on user interaction.

| # | Figure | Visual Encoding &amp; Interaction |
| :-: | :--- | :--- |
| **1** | **Satellite before/after comparison** | Esri World Imagery Wayback tiles (2021 vs. latest) across six major US campuses (Abilene, New Carlisle, Pryor, New Albany, Fairwater, Colossus 1) with a draggable divider, site previews, and sweep playback. |
| **2** | **US frontier compute explorer** | Animated county-level US map and multi-panel breakdown of tracked US sites (Jan 2024 – Nov 2026) with timeline scrubber, top-state callouts, and views by state, grid region, operator, lab, and chip designer. |
| **3** | **Regulatory timeline (2023–2027)** | Timeline comparing binding and voluntary compute and model rules across jurisdictions. |
| **4** | **Anatomy of a 10<sup>20</sup> FLOP/s cluster** | Interactive isometric cutaway of a data hall and server detail view, toggleable to the 25-hall threshold scale with a hover-linked numbered parts key. |
| **5** | **Facilities crossing the former US threshold** | All 65 facilities crossing 10<sup>20</sup> FLOP/s by Nov 2026 plotted over total capacity above the threshold, highlighting the 9 that reported under EO 14110, with a time slider and current vs. crossing-day sizing toggle. |
| **6** | **Training runs vs. legal thresholds** | Log-scale scatter of 1,232 dated models since 2019 over a density surface, with developer badges above 10<sup>25</sup> FLOP and a rule selector showing coverage at release (13 of 28 runs). |
| **7** | **Four Nvidia H100 accelerators** | Reference photograph grounding the H100-equivalent compute unit (Wikimedia Commons, CC BY 3.0). |
| **8** | **Inside one Nvidia H100** | Interactive exploded isometric diagram of an H100 SXM package (module board, substrate, interposer, die/HBM, cold plate) with drag/toggle layer separation and a hover-linked parts key. |
| **9** | **Thresholds overtaken over time** | Quarterly bar chart (Jan 2023 – Nov 2026) of tracked facilities able to complete a run beyond the EU (10<sup>25</sup>) or former US / CA / KR (10<sup>26</sup>) threshold within 100 days at 40% utilisation. |
| **10** | **Open-weight catch-up waits** | Horizontal bars showing months until an open-weight model matched each closed-model record on Epoch's Capabilities Index since 2023, sortable by date or wait. |
| **11** | **Open-weight delay by benchmark** | Sortable month-by-month heatmap of open-weight lag across 32 benchmarks released since mid-2023 (median 7.1 months). |
| **12** | **Inside a data centre** | Reference photograph of commercial server racks at CERN's computer centre (Wikimedia Commons, CC BY-SA 4.0). |
| **13** | **Who hosts Chinese open-weight models** | Packed logo badges of companies hosting Chinese open-weight models on OpenRouter (29 Nov 2026; 624 endpoints) grouped by headquarters jurisdiction, plus per-developer splits. |
| **14** | **Governance coverage matrix** | Stage-by-jurisdiction grid across six lifecycle stages, toggleable between the end of 2024 and today. |

---

### Data &amp; Legal Corpus

All datasets consumed by the client are precompiled into [`data/oversight.json`](data/oversight.json):

| Component | Primary Source | Coverage |
| :--- | :--- | :--- |
| **AI chip imports** | [Epoch AI, Data on AI chip imports](https://epoch.ai/data/ai-chip-imports) (12 Nov 2026, CC BY 4.0) | 18 quarters (2022 Q1–2026 Q2), 220 destinations, 5–95% uncertainty ranges |
| **Frontier facilities** | [Epoch AI, Frontier Data Centers Hub](https://epoch.ai/data/ai-data-centers) | 99 geocoded sites with time-series capacity and performance estimates |
| **Models &amp; benchmarks** | [Epoch AI, Data on AI models](https://epoch.ai/data/ai-models) &amp; [Capabilities Index](https://epoch.ai/benchmarks) | 1,232 dated training runs, Capabilities Index records, 39 benchmark lag series |
| **Open-weight hosting** | [OpenRouter](https://openrouter.ai/) public provider API (retrieved 29 Nov 2026) | 66 providers, 624 endpoints serving Chinese open-weight models |
| **Legal coding** | Public legal summaries (detailed in the article Appendix) | 7 instruments: US EO 14110, China Interim Measures, EU AI Act, CA SB 53, Korea AI Basic Act, US June 2026 voluntary EO, NY RAISE Act |

---

### Running Locally

No build step or package installation is required. Serve the repository root over HTTP (opening `index.html` over `file://` will block fetching `data/oversight.json`):

```bash
python3 -m http.server 8790 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8790/>. GitHub Pages deploys statically from `main` at `/` (with `.nojekyll`).

- **Bundled in `vendor/`:** D3 v7 (`d3.v7.min.js`), `topojson-client`, and Natural Earth 50m country outlines (`countries-50m.json`).
- **Loaded at runtime:** US state/county TopoJSON (`cdn.jsdelivr.net/npm/us-atlas@3/`), Esri World Imagery Wayback tiles, two Wikimedia Commons photographs, Google Fonts (`Google Sans Flex`), `qrcode-generator` (`cdnjs`), and organisation favicons.

---

### Repository Structure

```text
.
├── index.html          # Article prose, figure containers, appendix, references, navigation
├── js/oversight.js     # D3 visualisations, isometric illustrations, satellite viewer, controls
├── css/                # Article typography, layout, responsive and figures-only stylesheets
├── data/oversight.json # Preprocessed datasets for all 14 figures and appendix table
├── img/team/           # Author portraits
├── vendor/             # Vendored D3 v7, topojson-client, and Natural Earth outlines
└── prototype/          # Archived Nov 18 initial prototype ("Where AI Chips Go") + test suite
```

To run the archived prototype's Node test suite, run `npm test` inside `prototype/`.
