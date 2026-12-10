// Frontier AI compute is outgrowing government oversight. DSC 106 final project, built with D3.
// One colour rule across the page: blue is compute or a model covered by a binding government duty; slate is not;
// orange marks open-weight models. Every chart is labelled directly, renders statically and changes only when the reader acts.
// The page's own tokens: ink, warm greys, and its crimson accent extended into one light-to-dark ramp (rocket).
const ROCKET = d3.interpolateRgbBasis(["#faebdd", "#f6b48e", "#f37651", "#e13342", "#ad1759", "#701f57", "#35193e"]), R = t => ROCKET(Math.max(0, Math.min(1, t)));
const BLUE = "#121317", BLUE_L = "#c9c2ba", BLUE_BG = "#f3efe9", SLATE = R(0.66), ORANGE = R(0.42), ORANGE_L = "#fbe3d6";
const INK = "#121317", MID = "#6b645c", SOFT = "#8a8279", G2 = "#c9c2ba", G1 = "#e0dad3", G0 = "#ece8e3", LAND = "#efebe6", BG = "#f8f6f3";
const UTILK = 989e12 * 0.4 * 86400 * 100;          // operations one H100-equivalent performs in 100 days at 40% utilisation
const THRESH_H = 1e20 / 1.979e15;                  // former US cluster threshold in H100-equivalents at 8-bit precision (~50,500)
const NOW = new Date(2026, 10, 30);
const EO = [new Date(2024, 0, 29), new Date(2025, 0, 20)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const D = {};
const fmtH = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n));
const pct = (x, d = 0) => (100 * x).toFixed(d) + "%";
const mdate = d3.timeFormat("%b %Y");
const SUP = { "-": "⁻", ".": "·", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const pow10 = e => "10" + String(e).split("").map(c => SUP[c] || c).join("");
const sci = v => { const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(1) + "×" + pow10(e); };
const qEnd = q => { const [y, n] = q.split(" Q"); return new Date(+y, +n * 3, 0); };
const covered = (f, t, p) => p >= 1e20 && f.country === "United States" && t >= EO[0] && t < EO[1];
const CK = `<span class="ck"><svg viewBox="0 0 12 12"><path d="M2.5 6.2 5 8.6 9.6 3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
const PLAY = '<svg viewBox="0 0 16 16"><path d="M5 3l8 5-8 5z"/></svg>', PAUSE = '<svg viewBox="0 0 16 16"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>';

/* ---------------- chart kit ---------------- */
const tip = d3.select("#tip");
function showTip(e, html) { tip.html(html).style("opacity", 1); const pad = 14, w = tip.node().offsetWidth, h = tip.node().offsetHeight; let x = e.clientX + pad, y = e.clientY + pad; if (x + w > innerWidth - 8) x = e.clientX - w - pad; if (y + h > innerHeight - 8) y = e.clientY - h - pad; tip.style("left", x + "px").style("top", y + "px"); }
const hideTip = () => tip.style("opacity", 0);
const trow = (k, v) => `<div class="tt-kv"><span>${k}</span><b>${v}</b></div>`;
function responsive(sel, draw) { const el = document.querySelector(sel); if (!el) return; let w = 0; const run = () => { const nw = el.clientWidth; if (nw && Math.abs(nw - w) > 4) { w = nw; try { draw(w); } catch (e) { console.error(sel, e); } } }; new ResizeObserver(run).observe(el); run(); }
function sized(id, w, h) { const s = d3.select("#" + id).attr("width", w).attr("height", h).attr("viewBox", `0 0 ${w} ${h}`); s.selectAll("*").remove(); return s; }
function legend(sel, items) { const el = d3.select(sel).html("").append("div").attr("class", "lg lg-items"); items.forEach(it => { const s = el.append("span").attr("class", "lg-item"), i = s.append("i").attr("class", "lg-" + it.type); if (it.type === "line" || it.type === "dash") i.style("border-color", it.color); else if (it.type === "spike") i.style("color", it.color); else if (!["hatch", "outline"].includes(it.type)) i.style("background", it.color); s.append("span").text(it.label); }); }
function hatch(svg, id, color) { const p = svg.append("defs").append("pattern").attr("id", id).attr("patternUnits", "userSpaceOnUse").attr("width", 5).attr("height", 5).attr("patternTransform", "rotate(45)"); p.append("rect").attr("width", 5).attr("height", 5).attr("fill", "#fff"); p.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 5).attr("stroke", color).attr("stroke-width", 1.6); return `url(#${id})`; }
function gridY(g, y, w, ticks, fmt) { ticks.forEach(v => { g.append("line").attr("class", "grid").attr("x1", 0).attr("x2", w).attr("y1", y(v)).attr("y2", y(v)); g.append("text").attr("class", "ax").attr("x", -10).attr("y", y(v)).attr("dy", "0.32em").attr("text-anchor", "end").text(fmt(v)); }); }
function yearsX(g, x, h, from, to, every = 1) { d3.timeYear.range(from, to).forEach(d => { if (d.getFullYear() % every) return; g.append("line").attr("class", "tick").attr("x1", x(d)).attr("x2", x(d)).attr("y1", h).attr("y2", h + 5); g.append("text").attr("class", "ax").attr("x", x(d)).attr("y", h + 19).attr("text-anchor", "middle").text(d.getFullYear()); }); }
// a short annotation: leader line from a point to a label
function note(g, x0, y0, x1, y1, lines, cls = "ann", anchor = "start") { g.append("path").attr("class", "leader").attr("d", `M${x0},${y0}L${x1},${y1}`); const t = g.append("text").attr("class", cls).attr("x", x1 + (anchor === "start" ? 4 : anchor === "end" ? -4 : 0)).attr("y", y1).attr("text-anchor", anchor); lines.forEach((l, i) => t.append("tspan").attr("x", x1 + (anchor === "start" ? 4 : anchor === "end" ? -4 : 0)).attr("dy", i ? "1.25em" : "0.32em").html(l)); return t; }
// axis titles, drawn the same way on every chart: x centred beneath the tick labels, y vertical to the left of the tick labels and centred on the axis (yAt = [x, top, bottom]); sentence case, units in brackets
function axTitles(g, o) { if (o.x) g.append("text").attr("class", "axt").attr("x", o.xAt[0]).attr("y", o.xAt[1]).attr("text-anchor", "middle").text(o.x); if (o.y) g.append("text").attr("class", "axt").attr("transform", `translate(${o.yAt[0]},${(o.yAt[1] + o.yAt[2]) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("dy", "0.35em").text(o.y); }
// titles that change with the reader's choices: a grey lead, then the live value
const liveTitle = (sel, lead, val) => d3.select(sel).html(`<span class="t-lead">${lead}:</span> ${val}`);
// the illustrations' camera: glide the drawing's viewBox to a new frame
function vbTo(svg, vb, ms = 1000) { const v0 = (svg.attr("viewBox") || "").split(/[ ,]+/).map(Number); svg.interrupt("vb").transition("vb").duration(reduceMotion ? 0 : ms).ease(d3.easeCubicInOut).attrTween("viewBox", () => t => v0.map((a, i) => a + (vb[i] - a) * t).join(" ")); }
function seg(id, opts, cur, on) { const s = d3.select("#" + id); s.selectAll("button").data(opts).join("button").text(d => d[1]).classed("on", d => d[0] === cur).on("click", (e, d) => { s.selectAll("button").classed("on", x => x[0] === d[0]); on(d[0]); }); }
function capAt(f, t) { const T = f._t || (f._t = f.t.map(p => [new Date(p[0] + "T00:00:00"), p[1], p[2] || 0])); let v = [0, 0]; for (const p of T) { if (p[0] <= t) v = [p[1], p[2]]; else break; } return v; }

function derive() {
  D.months = d3.timeMonth.range(new Date(2023, 0, 1), new Date(2030, 0, 1));
  const duty = new Map(D.models.map(m => [m.name, m.duties]));
  D.runs = D.allmodels.map(([name, date, c, open, org]) => ({ name, dt: new Date(date + "T12:00:00"), c, open: !!open, org, duties: duty.get(name) || [] }));
  D.world = D.coverage.map(d => ({ ...d, end: qEnd(d.q), rep: d.reportable / d.world, cov: d.covered / d.world }));
  D.feats = topojson.feature(D.w50, D.w50.objects.countries).features.filter(f => f.properties.name !== "Antarctica");
}

/* ---------------- header illustration: an isometric frontier data-centre campus ---------------- */
function hero() {
  if (!document.getElementById("hero-map")) return;
  // a frontier AI campus, drawn in the page's illustration style: six data halls (one cut open to its racks), a seventh going up under a crane,
  // cooling towers, a substation fed by transmission lines with power flowing in, generators, offices, parking and trees. Pieces settle in on load.
  const VW = 760, VH = 470, svg = d3.select("#hero-map").attr("viewBox", `0 0 ${VW} ${VH}`).attr("preserveAspectRatio", "xMidYMid meet"), s = 8, ox = 296, oy = 70;
  svg.selectAll("*").remove();
  const P = (x, y, z = 0) => [ox + (x - y) * s * 0.866, oy + (x + y) * s * 0.5 - z * s], pp = (x, y, z) => P(x, y, z).join(",");
  const poly = pts => "M" + pts.map(q => pp(...q)).join("L") + "Z";
  const C = { roof: "#fbf9f6", left: "#e4ddd3", right: "#cfc5b9", edge: "rgba(69,64,58,.22)", ground: "#f1ede7", gside: "#ddd5ca", road: "#fbf9f6", ink: "#121317" };
  const items = [], add = (k, draw) => items.push({ k, draw });
  const box = (g, x, y, z, w, d, h, c = {}) => {
    g.append("path").attr("d", poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])).attr("fill", c.left || C.left).attr("stroke", C.edge).attr("stroke-width", 0.4);
    g.append("path").attr("d", poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])).attr("fill", c.right || C.right).attr("stroke", C.edge).attr("stroke-width", 0.4);
    if (!c.open) g.append("path").attr("d", poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])).attr("fill", c.top || C.roof).attr("stroke", C.edge).attr("stroke-width", 0.5); };
  const line = (g, a, b, st, w, cls) => g.append("path").attr("d", `M${pp(...a)}L${pp(...b)}`).attr("stroke", st).attr("stroke-width", w).attr("fill", "none").attr("stroke-linecap", "round").attr("class", cls || null);
  const root = svg.append("g");
  // ground: a slab with a cut edge, a ring road and the roads between the halls
  root.append("path").attr("d", poly([[0, 40, 0], [56, 40, 0], [56, 40, -1], [0, 40, -1]])).attr("fill", C.gside);
  root.append("path").attr("d", poly([[56, 0, 0], [56, 40, 0], [56, 40, -1], [56, 0, -1]])).attr("fill", "#cbc2b6");
  root.append("path").attr("d", poly([[0, 0, 0], [56, 0, 0], [56, 40, 0], [0, 40, 0]])).attr("fill", C.ground);
  [[[2, 2], [54, 2]], [[54, 2], [54, 38]], [[2, 38], [54, 38]], [[2, 2], [2, 38]], [[2, 14.2], [54, 14.2]], [[2, 26.2], [54, 26.2]], [[16.8, 2], [16.8, 38]], [[30.8, 2], [30.8, 26.2]], [[44.6, 2], [44.6, 38]]]
    .forEach(([a1, b1]) => root.append("path").attr("d", `M${pp(a1[0], a1[1], 0)}L${pp(b1[0], b1[1], 0)}`).attr("stroke", C.road).attr("stroke-width", 6).attr("stroke-linecap", "round"));
  // power under the roads, from the substation to every hall, in the page's crimson
  const feed = [[[47, 31], [44.6, 31], [44.6, 26.2], [16.8, 26.2], [16.8, 14.2], [2.6, 14.2]], [[44.6, 26.2], [44.6, 14.2], [30.8, 14.2], [30.8, 3]]];
  feed.forEach(f => { const d = "M" + f.map(q => pp(q[0], q[1], 0.02)).join("L"); root.append("path").attr("d", d).attr("stroke", R(0.28)).attr("stroke-width", 1.6).attr("fill", "none"); root.append("path").attr("d", d).attr("class", "pflow").attr("stroke", R(0.62)).attr("stroke-width", 1.6).attr("fill", "none"); });
  // a chilled-water loop: supply and return pipes from the cooling towers along the west road to every hall, coolant moving
  [[0.3, R(0.0), "#8fb3c4"], [-0.3, R(0.0), "#c9a090"]].forEach(([o, _, col], k) => { const d = "M" + [[13, 32.5 + o], [3.2 + o, 32.5 + o], [3.2 + o, 3.2], [43.6, 3.2 + o * 0], [43.6, 15.4 + o]].map(q => pp(q[0], q[1], 0.03)).join("L");
    root.append("path").attr("d", d).attr("stroke", "#9a9187").attr("stroke-width", 3.2).attr("fill", "none").attr("stroke-linejoin", "round");
    root.append("path").attr("d", d).attr("class", k ? "cflow-r" : "cflow-s").attr("stroke", col).attr("stroke-width", 1.6).attr("fill", "none").attr("stroke-linejoin", "round"); });
  // a fibre trunk along the middle road, with data pulses
  { const d = `M${pp(2.6, 14.6, 0.03)}L${pp(54, 14.6, 0.03)}`; root.append("path").attr("d", d).attr("stroke", "#6b645c").attr("stroke-width", 1).attr("fill", "none"); root.append("path").attr("d", d).attr("class", "dflow").attr("stroke", "#121317").attr("stroke-width", 1.6).attr("fill", "none"); }
  // the halls
  const halls = [[4, 5], [18.4, 5], [32.4, 5], [4, 17], [18.4, 17], [32.4, 17]], HW = 11, HD = 7, HH = 2.8;
  halls.forEach(([x, y], hi) => {
    const cut = hi === 5;
    add(x + y + HW / 2 + HD / 2, g => {
      if (!cut) {
        box(g, x, y, 0, HW, HD, HH);
        for (let i = 1; i < 11; i++) line(g, [x + i, y + HD, 0.15], [x + i, y + HD, HH - 0.15], "rgba(69,64,58,.12)", 0.6);
        [2.5, 6.5].forEach(i => g.append("path").attr("d", poly([[x + i, y + HD, 0], [x + i + 1.2, y + HD, 0], [x + i + 1.2, y + HD, 1.2], [x + i, y + HD, 1.2]])).attr("fill", "#b9afa3"));
        // rooftop air handlers, each with a fan turning
        for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const ax = x + 0.7 + i * 1.75, ay = y + 0.8 + j * 2.1; box(g, ax, ay, HH, 1.2, 1.2, 0.5, { top: "#efe9e1", left: "#d8d0c5", right: "#c4baae" });
          const [cx, cy] = P(ax + 0.6, ay + 0.6, HH + 0.5); g.append("ellipse").attr("cx", cx).attr("cy", cy).attr("rx", 3.9).attr("ry", 2.2).attr("fill", "#b7ada1");
          const f = g.append("g").attr("transform", `translate(${cx},${cy}) scale(1,0.56)`); const r = f.append("g").attr("class", "fan").style("animation-delay", `${-((i * 3 + j) * 0.13) % 1.4}s`);
          r.append("path").attr("d", "M-3.3,0H3.3M0,-3.3V3.3").attr("stroke", "#8a8279").attr("stroke-width", 1.1); }
      } else {
        // this hall is cut open: the floor, the back walls and rows of accelerator racks with their lights
        g.append("path").attr("d", poly([[x, y, 0.02], [x + HW, y, 0.02], [x + HW, y + HD, 0.02], [x, y + HD, 0.02]])).attr("fill", "#e9e3da");
        g.append("path").attr("d", poly([[x, y, 0], [x + HW, y, 0], [x + HW, y, HH], [x, y, HH]])).attr("fill", "#d9d1c6");
        g.append("path").attr("d", poly([[x, y, 0], [x, y + HD, 0], [x, y + HD, HH], [x, y, HH]])).attr("fill", "#e6dfd6");
        for (let r = 0; r < 4; r++) { const ry = y + 1 + r * 1.55; for (let c = 0; c < 9; c++) { const rx = x + 0.8 + c * 1.08; box(g, rx, ry, 0.02, 0.8, 0.7, 1.7, { top: "#4a4540", left: "#2f2b27", right: "#24211e" });
          for (let k = 0; k < 3; k++) { const [lx, ly] = P(rx + 0.25, ry + 0.7, 0.4 + k * 0.45); g.append("circle").attr("cx", lx).attr("cy", ly).attr("r", 0.9).attr("fill", R(0.5 + 0.15 * ((c + k + r) % 3))).attr("class", (c + k + r) % 4 === 0 ? "led" : null).style("animation-delay", `${-((c * 7 + r * 3 + k) % 10) * 0.12}s`); } }
          line(g, [x + 0.5, ry + 0.35, 2.2], [x + HW - 0.5, ry + 0.35, 2.2], C.ink, 1.1); }
        // the low front and side walls, so the inside reads as a section
        g.append("path").attr("d", poly([[x, y + HD, 0], [x + HW, y + HD, 0], [x + HW, y + HD, 0.7], [x, y + HD, 0.7]])).attr("fill", C.left).attr("stroke", C.edge).attr("stroke-width", 0.4);
        g.append("path").attr("d", poly([[x + HW, y, 0], [x + HW, y + HD, 0], [x + HW, y + HD, 0.7], [x + HW, y, 0.7]])).attr("fill", C.right).attr("stroke", C.edge).attr("stroke-width", 0.4);
        [[[x, y + HD, HH], [x + HW, y + HD, HH]], [[x + HW, y, HH], [x + HW, y + HD, HH]], [[x, y + HD, 0.7], [x, y + HD, HH]], [[x + HW, y + HD, 0.7], [x + HW, y + HD, HH]], [[x + HW, y, 0.7], [x + HW, y, HH]]].forEach(([a1, b1]) => line(g, a1, b1, "#a39a8f", 0.9).attr("stroke-dasharray", "2 2"));
      }
    });
    // a row of generators along each hall
    for (let i = 0; i < 7; i++) add(x + 0.5 + i * 1.5 + y + HD + 1.5, g => { box(g, x + 0.5 + i * 1.5, y + HD + 0.9, 0, 1.0, 1.4, 0.8, { top: "#e9e3da", left: "#d2c9bd", right: "#bdb3a7" }); const [ex, ey] = P(x + 0.8 + i * 1.5, y + HD + 1.3, 0.8); g.append("rect").attr("x", ex - 0.9).attr("y", ey - 4).attr("width", 1.8).attr("height", 4).attr("fill", "#8a8279"); });
  });
  // a seventh hall going up: steel frame, part of its slab and roof, and a tower crane
  { const x = 46.4, y = 17, w = 6.4, d = 7;
    add(x + y + 2, g => { g.append("path").attr("d", poly([[x, y, 0.05], [x + w, y, 0.05], [x + w, y + d, 0.05], [x, y + d, 0.05]])).attr("fill", "#e2dbd1");
      g.append("path").attr("d", poly([[x, y, HH], [x + w * 0.55, y, HH], [x + w * 0.55, y + d, HH], [x, y + d, HH]])).attr("fill", "#f3eee7").attr("stroke", C.edge).attr("stroke-width", 0.4);
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 3; j++) line(g, [x + i * w / 4, y + j * d / 3, 0], [x + i * w / 4, y + j * d / 3, HH], "#8a8279", 1);
      for (let j = 0; j <= 3; j++) line(g, [x, y + j * d / 3, HH], [x + w, y + j * d / 3, HH], "#8a8279", 0.9);
      for (let i = 0; i <= 4; i++) line(g, [x + i * w / 4, y, HH], [x + i * w / 4, y + d, HH], "#8a8279", 0.9); });
    add(x + y + d + 3, g => { const mx = x + w + 1.2, my = y + 1.5, top = 9.5, jib = 10;
      line(g, [mx, my, 0], [mx, my, top], C.ink, 2.2); for (let k = 0; k < 9; k++) line(g, [mx - 0.25, my, k + 0.3], [mx + 0.25, my, k + 0.8], C.ink, 0.6);
      line(g, [mx, my - 3, top], [mx, my + jib, top], C.ink, 1.6); line(g, [mx, my, top + 1.6], [mx, my + jib * 0.7, top], C.ink, 0.6); line(g, [mx, my, top + 1.6], [mx, my - 3, top], C.ink, 0.6);
      box(g, mx - 0.4, my - 3.4, top - 0.9, 0.8, 0.9, 0.8, { top: "#8a8279", left: "#6b645c", right: "#55504a" });
      const hk = g.append("g").attr("class", "hoist"); line(hk, [mx, my + 6.5, top], [mx, my + 6.5, 4.2], C.ink, 0.6); box(hk, mx - 0.6, my + 6.1, 3.6, 1.2, 0.8, 0.6, { top: R(0.4), left: R(0.6), right: R(0.75) });
      const [bx, by] = P(mx, my - 3, top + 0.2); g.append("circle").attr("cx", bx).attr("cy", by).attr("r", 2).attr("fill", R(0.62)).attr("class", "led"); }); }
  // battery storage: three rows of containers with status lights, an inverter at the end of each row
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = 46.6 + c * 1.9, y = 3.4 + r * 3.4;
    add(x + y + 1.2, g => { box(g, x, y, 0, 1.5, 2.6, 1.1, { top: "#f6f2ec", left: "#ddd5ca", right: "#c9bfb3" }); for (let k = 0; k < 3; k++) { const [lx, ly] = P(x + 1.5, y + 0.5 + k * 0.8, 0.75); g.append("circle").attr("cx", lx).attr("cy", ly).attr("r", 0.9).attr("fill", (r + c + k) % 3 ? "#7fb08a" : R(0.62)).attr("class", (r * 4 + c + k) % 4 === 0 ? "led" : null).style("animation-delay", `${-((r * 5 + c * 3 + k) % 9) * 0.13}s`); } }); }
  for (let r = 0; r < 3; r++) add(54.3 + 4.6 + r * 3.4, g => box(g, 54.1, 3.9 + r * 3.4, 0, 0.9, 1.4, 0.8, { top: "#e4ddd3", left: "#cfc5b9", right: "#b9afa3" }));
  // cooling towers
  [[5.5, 30.5], [10, 30.5], [5.5, 35], [10, 35]].forEach(([x, y], i) => add(x + y + 1, g => { const [cx, cy] = P(x, y, 0), r = 14, h = 26;
    g.append("ellipse").attr("cx", cx + 3).attr("cy", cy + 2).attr("rx", r + 3).attr("ry", (r + 3) * 0.5).attr("fill", "#45403a").attr("opacity", 0.08);
    g.append("path").attr("d", `M${cx - r},${cy}C${cx - r + 5},${cy - h * 0.55} ${cx - r + 6},${cy - h * 0.75} ${cx - r + 3},${cy - h}L${cx + r - 3},${cy - h}C${cx + r - 6},${cy - h * 0.75} ${cx + r - 5},${cy - h * 0.55} ${cx + r},${cy}Z`).attr("fill", "url(#hero-ct)");
    g.append("ellipse").attr("cx", cx).attr("cy", cy - h).attr("rx", r - 3).attr("ry", (r - 3) * 0.48).attr("fill", "#efe9e1").attr("stroke", "#c4baae").attr("stroke-width", 0.6);
    g.append("ellipse").attr("cx", cx).attr("cy", cy - h + 0.8).attr("rx", r - 6).attr("ry", (r - 6) * 0.44).attr("fill", "#8a8279");
    g.append("ellipse").attr("cx", cx).attr("cy", cy - h - 6).attr("rx", 7).attr("ry", 4).attr("fill", "#fff").attr("opacity", 0.7).attr("class", "steam").style("animation-delay", `${-i * 0.9}s`); }));
  // offices with glass fronts, and the car park
  add(18.5 + 29 + 4, g => { box(g, 18.5, 29, 0, 9, 5, 2.2, { top: "#f6f2ec" }); for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) g.append("path").attr("d", poly([[19.1 + i * 1.05, 34, 0.35 + k * 0.95], [19.8 + i * 1.05, 34, 0.35 + k * 0.95], [19.8 + i * 1.05, 34, 1.05 + k * 0.95], [19.1 + i * 1.05, 34, 1.05 + k * 0.95]])).attr("fill", "#a9c1cf").attr("opacity", 0.85); });
  add(30 + 31, g => { g.append("path").attr("d", poly([[30.5, 28.6, 0.02], [42.6, 28.6, 0.02], [42.6, 36.4, 0.02], [30.5, 36.4, 0.02]])).attr("fill", "#e7e1d8");
    const rnd = d3.randomLcg(3); for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) { if (rnd() < 0.35) continue; const cx0 = 31 + i * 1.05, cy0 = 29.4 + j * 2.5; box(g, cx0, cy0, 0.02, 0.7, 1.4, 0.45, { top: ["#121317", "#ffffff", "#8a8279", R(0.55)][Math.floor(rnd() * 4)], left: "#6b645c", right: "#55504a" }); } });
  // the substation: transformers in the page's crimson inside a fence, with gantries
  { const x = 47, y = 28.5;
    add(x + y + 3, g => { g.append("path").attr("d", poly([[x, y, 0.03], [x + 6.6, y, 0.03], [x + 6.6, y + 8.8, 0.03], [x, y + 8.8, 0.03]])).attr("fill", "#e3ddd4").attr("stroke", "#a39a8f").attr("stroke-width", 0.8).attr("stroke-dasharray", "2.5 2");
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) box(g, x + 0.8 + i * 3, y + 0.8 + j * 2.7, 0.03, 1.8, 1.7, 1.3, { top: R(0.36), left: R(0.56), right: R(0.72) });
      [[x + 0.5, y + 0.4], [x + 0.5, y + 8.4], [x + 6.1, y + 0.4], [x + 6.1, y + 8.4]].forEach(([a1, b1]) => line(g, [a1, b1, 0], [a1, b1, 3.2], "#6b645c", 1));
      line(g, [x + 0.5, y + 0.4, 3.2], [x + 6.1, y + 0.4, 3.2], "#6b645c", 1); line(g, [x + 0.5, y + 8.4, 3.2], [x + 6.1, y + 8.4, 3.2], "#6b645c", 1); }); }
  // transmission towers bringing power in from beyond the site, with current running along the lines
  add(200, g => { const tw = [[52, 33], [60, 30.5], [68, 28]], tops = tw.map(([x, y]) => { const b = P(x, y, 0), t = P(x, y, 7), arm = P(x, y, 6);
      g.append("path").attr("d", `M${b[0] - 5},${b[1]}L${t[0]},${t[1]}L${b[0] + 5},${b[1]}M${b[0] - 3.2},${b[1] - 18}L${b[0] + 3.2},${b[1] - 18}M${b[0] - 4},${b[1] - 9}L${b[0] + 4},${b[1] - 9}`).attr("stroke", "#6b645c").attr("stroke-width", 1.1).attr("fill", "none");
      g.append("path").attr("d", `M${arm[0] - 10},${arm[1]}H${arm[0] + 10}`).attr("stroke", "#6b645c").attr("stroke-width", 1.4); g.append("circle").attr("cx", t[0]).attr("cy", t[1] - 1).attr("r", 1.8).attr("fill", R(0.62)).attr("class", "led").style("animation-delay", `${-x * 0.07}s`); return arm; });
    tops.slice(0, -1).forEach((b1, i) => { const a1 = tops[i + 1]; [-9, 9].forEach(dx => { const d = `M${a1[0] + dx},${a1[1]}Q${(a1[0] + b1[0]) / 2 + dx},${(a1[1] + b1[1]) / 2 + 8} ${b1[0] + dx},${b1[1]}`;
      g.append("path").attr("d", d).attr("stroke", "#a39a8f").attr("stroke-width", 0.9).attr("fill", "none"); g.append("path").attr("d", d).attr("class", "pflow").attr("stroke", R(0.62)).attr("stroke-width", 1.2).attr("fill", "none"); }); });
    const s0 = P(50, 33, 3.2); [-9, 9].forEach(dx => { const d = `M${tops[0][0] + dx},${tops[0][1]}Q${(tops[0][0] + s0[0]) / 2 + dx},${(tops[0][1] + s0[1]) / 2 + 6} ${s0[0] + dx * 0.4},${s0[1]}`;
      g.append("path").attr("d", d).attr("stroke", "#a39a8f").attr("stroke-width", 0.9).attr("fill", "none"); g.append("path").attr("d", d).attr("class", "pflow").attr("stroke", R(0.62)).attr("stroke-width", 1.2).attr("fill", "none"); }); });
  // trees along the boundary
  const rnd = d3.randomLcg(11);
  for (let i = 0; i < 70; i++) { const side = i % 3, t = rnd(), x = side === 0 ? 1 + t * 43 : side === 1 ? 0.7 : 1 + t * 52, y = side === 0 ? 39.2 : side === 1 ? 1 + t * 37 : 0.7, r = 0.55 + rnd() * 0.55;
    if (side === 0 && x > 44) continue;
    add(x + y + 0.3, g => { const [cx, cy] = P(x, y, r); g.append("ellipse").attr("cx", cx + 2.5).attr("cy", cy + r * s * 0.95).attr("rx", r * s * 0.95).attr("ry", r * s * 0.42).attr("fill", "#45403a").attr("opacity", 0.08);
      g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", r * s).attr("fill", rnd() < 0.5 ? "#bdb5aa" : "#a69e93"); g.append("circle").attr("cx", cx - r * 2).attr("cy", cy - r * 2).attr("r", r * s * 0.45).attr("fill", "#d6cec3").attr("opacity", 0.7); }); }
  const defs = svg.insert("defs", ":first-child"), ct = defs.append("linearGradient").attr("id", "hero-ct").attr("x1", 0).attr("x2", 1);
  [[0, "#ddd5ca"], [0.45, "#f3eee7"], [1, "#c9bfb3"]].forEach(([o, c]) => ct.append("stop").attr("offset", o).attr("stop-color", c));
  // paint back to front; each piece settles in, nearest last
  items.sort((a1, b1) => a1.k - b1.k).forEach((it, i) => { const g = root.append("g").attr("class", "pop").style("animation-delay", `${Math.min(1400, it.k * 14)}ms`); it.draw(g); });
  // frame the drawing tightly so it fills its card
  const bb = root.node().getBBox(); svg.attr("viewBox", `${bb.x - 8} ${bb.y - 16} ${bb.width + 16} ${bb.height + 26}`);
  // an access road comes in from a highway off the east edge; lorries run to the hall under construction, cars turn into the car park
  { const dx = s * 0.866, dy = s * 0.5, q = (x, y, z) => [(x - y) * dx, (x + y) * dy - z * s].join(",");
    root.insert("path", ":first-child").attr("d", `M${pp(56, 26.2, 0)}L${pp(70, 26.2, 0)}`).attr("stroke", "#e7e1d8").attr("stroke-width", 7).attr("stroke-linecap", "round");
    root.insert("path", ":first-child").attr("d", `M${pp(70, 10, 0)}L${pp(70, 44, 0)}`).attr("stroke", "#e7e1d8").attr("stroke-width", 9).attr("stroke-linecap", "round");
    const routes = {
      build: `M${pp(70, 8, 0)}L${pp(70, 26.2, 0)}L${pp(54.6, 26.2, 0)}L${pp(54.6, 24.8, 0)}L${pp(54.6, 26.2, 0)}L${pp(70, 26.2, 0)}L${pp(70, 46, 0)}`,
      park: `M${pp(70, 44, 0)}L${pp(70, 26.2, 0)}L${pp(44.6, 26.2, 0)}L${pp(44.6, 32.5, 0)}L${pp(42.4, 32.5, 0)}`,
      road: `M${pp(70, 6, 0)}L${pp(70, 46, 0)}`, road2: `M${pp(70, 46, 0)}L${pp(70, 6, 0)}` };
    const veh = (len, col, route, dur, delay, fade) => { const g = root.append("g"), l = len, w = 0.9, h = len > 2 ? 1.0 : 0.6;
      g.append("path").attr("d", `M${q(-l / 2, w / 2, 0)}L${q(l / 2, w / 2, 0)}L${q(l / 2, w / 2, h)}L${q(-l / 2, w / 2, h)}Z`).attr("fill", d3.color(col).darker(0.5));
      g.append("path").attr("d", `M${q(l / 2, -w / 2, 0)}L${q(l / 2, w / 2, 0)}L${q(l / 2, w / 2, h)}L${q(l / 2, -w / 2, h)}Z`).attr("fill", d3.color(col).darker(0.9));
      g.append("path").attr("d", `M${q(-l / 2, -w / 2, h)}L${q(l / 2, -w / 2, h)}L${q(l / 2, w / 2, h)}L${q(-l / 2, w / 2, h)}Z`).attr("fill", col);
      g.append("animateMotion").attr("dur", dur + "s").attr("begin", -delay + "s").attr("repeatCount", "indefinite").attr("path", routes[route]).attr("rotate", "0").attr("calcMode", "linear");
      if (fade) g.append("animate").attr("attributeName", "opacity").attr("values", "0;1;1;1;0").attr("keyTimes", "0;0.06;0.5;0.94;1").attr("dur", dur + "s").attr("begin", -delay + "s").attr("repeatCount", "indefinite"); };
    veh(2.6, "#f3eee7", "build", 14, 0, true); veh(2.6, "#e4ddd3", "build", 14, 7, true);
    veh(1.3, "#121317", "park", 9, 2, true); veh(1.3, R(0.55), "park", 9, 6.5, true);
    veh(1.3, "#ffffff", "road", 6, 1, true); veh(2.6, "#cfc5b9", "road2", 7.5, 3, true); veh(1.3, "#6b645c", "road2", 6.5, 5.5, true); }
  // people walking the site roads between the halls and the offices
  [[[16.8, 34], [16.8, 26.2], [30.8, 26.2], [30.8, 14.6]], [[44.6, 34], [44.6, 26.2], [30.8, 26.2]], [[2.6, 26.2], [16.8, 26.2], [16.8, 14.6], [30.8, 14.6]]].forEach((rt, i) => {
    const d = "M" + rt.map(q => pp(q[0], q[1], 0.25)).join("L"), back = "M" + rt.slice().reverse().map(q => pp(q[0], q[1], 0.25)).join("L");
    [d, back].forEach((path, k) => { const w = root.append("g"); w.append("circle").attr("r", 1.7).attr("fill", k ? "#121317" : R(0.62)); w.append("rect").attr("x", -0.9).attr("y", -5.2).attr("width", 1.8).attr("height", 3.4).attr("rx", 0.9).attr("fill", k ? "#121317" : R(0.62));
      w.append("animateMotion").attr("dur", (18 + i * 4) + "s").attr("begin", -(i * 5 + k * 9) + "s").attr("repeatCount", "indefinite").attr("path", path); }); });
  // cloud shadows drift slowly across the campus
  { const defs = svg.select("defs"), cl = defs.append("clipPath").attr("id", "hero-clip"); cl.append("path").attr("d", poly([[0, 0, 0], [56, 0, 0], [56, 40, 0], [0, 40, 0]]));
    const rg = defs.append("radialGradient").attr("id", "hero-cloud"); rg.append("stop").attr("offset", 0).attr("stop-color", "#45403a").attr("stop-opacity", 0.16); rg.append("stop").attr("offset", 1).attr("stop-color", "#45403a").attr("stop-opacity", 0);
    const sh = root.append("g").attr("clip-path", "url(#hero-clip)").style("pointer-events", "none");
    [[-160, 40, 150, 70, 26], [-320, 200, 190, 85, 34], [-60, 300, 130, 60, 30]].forEach(([x0, y0, rx, ry, dur], i) => { const e = sh.append("ellipse").attr("cx", 0).attr("cy", 0).attr("rx", rx).attr("ry", ry).attr("fill", "url(#hero-cloud)");
      e.append("animateTransform").attr("attributeName", "transform").attr("type", "translate").attr("values", `${x0},${y0}; ${x0 + 900},${y0 + 120}`).attr("dur", dur + "s").attr("begin", -(i * dur / 3) + "s").attr("repeatCount", "indefinite"); }); }
}

/* ---------------- rules over time ---------------- */
const RULES = [
  ["US Executive Order 14110", "US EO 14110", EO[0], EO[1], "b", "Report clusters above 10²⁰ op/s and training runs above 10²⁶ operations"],
  ["China generative AI measures", "China rules", new Date(2023, 7, 15), null, "b", "Security assessment and filing for services offered in China"],
  ["EU AI Act, general-purpose AI", "EU AI Act", new Date(2025, 7, 2), null, "b", "Notify models above 10²⁵, evaluate them and report incidents; enforceable from 2 August 2026"],
  ["California SB 53", "California SB 53", new Date(2026, 0, 1), null, "b", "Publish safety frameworks; report critical incidents (above 10²⁶)"],
  ["Korea AI Basic Act", "Korea AI Act", new Date(2026, 0, 22), null, "b", "Risk management for models above 10²⁶"],
  ["US order of June 2026", "US order, 2026", new Date(2026, 5, 2), null, "v", "Opt-in 30-day review before release"],
  ["New York RAISE Act", "New York RAISE", new Date(2027, 0, 1), null, "b", "Report safety incidents within 72 hours"]];
function timeline(W) {
  const narrow = W < 640, rh = 30, H = 26 + RULES.length * rh + 50, svg = sized("timeline", W, H);
  const probe = svg.append("g"), lw = Math.ceil(d3.max(RULES, r => probe.append("text").attr("class", "lab").text(narrow ? r[1] : r[0]).node().getComputedTextLength())) + 46; probe.remove();
  const w = W - lw - (narrow ? 26 : 6), pat = hatch(svg, "tl-h", SOFT);
  const x = d3.scaleTime().domain([new Date(2023, 0, 1), new Date(2027, 5, 30)]).range([0, w]), g = svg.append("g").attr("transform", `translate(${lw},22)`);
  d3.timeYear.range(new Date(2023, 0, 1), new Date(2027, 1, 1)).forEach(d => { g.append("line").attr("class", "grid").attr("x1", x(d)).attr("x2", x(d)).attr("y1", 0).attr("y2", RULES.length * rh); g.append("text").attr("class", "ax").attr("x", x(d) + 4).attr("y", RULES.length * rh + 18).text(d.getFullYear()); });
  RULES.forEach(([name, short, s, e, kind, what], i) => {
    const yy = i * rh, x0 = x(s), x1 = x(e || x.domain()[1]);
    g.append("text").attr("class", "lab").attr("x", -12).attr("y", yy + rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").text(narrow ? short : name);
    g.append("rect").attr("x", x0).attr("width", Math.max(2, x1 - x0)).attr("y", yy + 8).attr("height", rh - 16).attr("rx", 2).attr("fill", kind === "v" ? pat : BLUE).attr("stroke", kind === "v" ? SOFT : "none")
      .on("mousemove", ev => showTip(ev, `<b>${name}</b>${trow("In force", mdate(s) + (e ? " to " + mdate(e) : " onwards"))}<div class="t-muted">${what}${kind === "v" ? ". Voluntary." : "."}</div>`)).on("mouseleave", hideTip);
  });
  g.append("line").attr("x1", x(NOW)).attr("x2", x(NOW)).attr("y1", -6).attr("y2", RULES.length * rh).attr("stroke", INK).attr("stroke-dasharray", "2 3");
  g.append("text").attr("class", "ax").attr("x", x(NOW)).attr("y", -10).attr("text-anchor", "middle").style("fill", INK).text("Today");
  axTitles(g, { x: "Year", xAt: [w / 2, RULES.length * rh + 42], y: "Rule", yAt: [-lw + 8, 0, RULES.length * rh] });
}

/* ================================================================
   Figure 2: where US frontier compute sits and who holds it. The
   county map, the three largest states up close, every site by month
   with the page's slider, and operators, labs and chip designers.
   Black is compute reporting to a government, as on every figure.
   ================================================================ */
const ownName = f => ((f.owner || "").replace(/ \((likely|speculative)\)/, "").replace("SpaceXAI", "xAI")) || "Operator not reported";
const F1_ABBR = { Alabama: "AL", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT", Delaware: "DE", "District of Columbia": "DC", Florida: "FL", Georgia: "GA", Idaho: "ID", Illinois: "IL", Indiana: "IN", Iowa: "IA", Kansas: "KS", Kentucky: "KY", Louisiana: "LA", Maine: "ME", Maryland: "MD", Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO", Montana: "MT", Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA", "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT", Vermont: "VT", Virginia: "VA", Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY" };
// grid region of each facility (from the P3 grid-region table), shown under shorter names
const F1_GRID = {"Colossus 2": "Southeast (TVA)", "OpenAI Stargate Abilene": "ERCOT", "Anthropic-Amazon New Carlisle": "PJM", "Microsoft Fairwater Atlanta": "Southeast (Southern Co.)", "Google Pryor (North)": "SPP", "Meta Prometheus": "PJM", "Microsoft Fairwater Wisconsin": "MISO", "Google Columbus": "PJM", "Google New Albany": "PJM", "Anthropic Lake Mariner": "NYISO", "Google Mesa": "West (non-RTO)", "Colossus 1": "Southeast (TVA)", "Google Council Bluffs (East)": "MISO", "CoreWeave Denton TX": "ERCOT", "QTS Richmond 1": "PJM", "Meta Rosemount": "MISO", "Amazon Madison Mega Site": "MISO", "Google Bristow": "PJM", "Microsoft Goodyear": "West (non-RTO)", "Meta Jeffersonville": "MISO", "Google Kansas City East": "SPP", "Meta Temple": "ERCOT", "AWS New Albany": "PJM", "Google Omaha": "SPP", "Google Lincoln": "SPP", "QTS Richmond 2": "PJM", "Google The Dalles": "West (non-RTO)", "QTS Richmond 3": "PJM", "Meta Montgomery": "Southeast (Southern Co.)", "Meta Kuna": "West (non-RTO)", "Meta Cheyenne": "West (non-RTO)", "Amazon Ridgeland": "MISO", "Meta Huntsville": "Southeast (TVA)", "Coreweave Helios": "ERCOT", "Microsoft Project Osmium": "MISO", "Meta Eagle Mountain": "West (non-RTO)", "Meta Aiken": "Southeast (other)", "Google Midlothian": "ERCOT", "Google Storey County": "West (non-RTO)", "Meta Los Lunas": "West (non-RTO)", "Google Lancaster": "PJM", "Meta-QTS Hillsboro 2": "West (non-RTO)", "Google Arcola": "PJM", "Google Red Oak": "ERCOT", "Google Papillion": "SPP", "Meta Gallatin": "Southeast (TVA)", "CoreWeave Ellendale ND": "MISO", "Meta Sarpy": "SPP", "CoreWeave Chester VA": "PJM", "AWS Berwick": "PJM", "CoreWeave Marble NC": "Southeast (other)", "Core42 Lake Mariner": "NYISO", "Microsoft SAT40": "ERCOT", "STACK Infrastructure NVA02": "PJM", "Microsoft-Nebius New Jersey": "PJM", "Stream Phoenix": "West (non-RTO)", "Microsoft SAT14": "ERCOT", "Vantage TX1": "ERCOT", "CoreWeave Dalton 1 & 2": "Southeast (Southern Co.)", "xAI QTS Atlanta": "Southeast (Southern Co.)", "Anthropic Barber Lake": "ERCOT", "CoreWeave Lancaster Greenfield site": "PJM", "CoreWeave Muskogee OK": "SPP", "Crusoe Abilene Expansion": "ERCOT", "Goodnight": "SPP", "Google Cedar Rapids": "MISO", "Google Fort Wayne": "PJM", "Meta Bowling Green": "PJM", "Meta Hyperion": "MISO", "OpenAI Stargate Lordstown": "PJM", "OpenAI Stargate Michigan": "MISO", "OpenAI Stargate Milam": "ERCOT", "OpenAI Stargate New Mexico": "West (non-RTO)", "OpenAI Stargate Shackelford": "ERCOT", "OpenAI Stargate Wisconsin": "MISO", "QTS Cedar Rapids": "MISO", "QTS Eagle Mountain": "West (non-RTO)"}, F1_REG = {"ERCOT": ["Texas"], "SPP": ["Kansas", "Oklahoma", "Nebraska", "South Dakota"], "MISO": ["North Dakota", "Minnesota", "Iowa", "Wisconsin", "Michigan", "Illinois", "Indiana", "Missouri", "Arkansas", "Louisiana", "Mississippi"], "PJM": ["Ohio", "Pennsylvania", "New Jersey", "Delaware", "Maryland", "District of Columbia", "Virginia", "West Virginia", "Kentucky"], "NYISO": ["New York"], "ISO-NE": ["Maine", "New Hampshire", "Vermont", "Massachusetts", "Rhode Island", "Connecticut"], "Southeast": ["Tennessee", "Alabama", "Georgia", "South Carolina", "North Carolina", "Florida"], "West": ["Washington", "Oregon", "California", "Nevada", "Arizona", "Utah", "Idaho", "Montana", "Wyoming", "Colorado", "New Mexico"]};
const F1_GRIDN = { "Southeast (TVA)": "TVA", "Southeast (Southern Co.)": "Southern Co.", "Southeast (other)": "Other Southeast", "West (non-RTO)": "West, no ISO" };
// share of each site's computing power by chip designer, from Epoch's chip counts at each site weighted by H100-equivalents
const F1_DES = {"AWS Berwick": {"Amazon": 1.0}, "AWS New Albany": {"Amazon": 0.051, "Nvidia": 0.949}, "Amazon Madison Mega Site": {"Amazon": 1.0}, "Amazon Ridgeland": {"Amazon": 1.0}, "Anthropic Abernathy": {"Google": 1.0}, "Anthropic Barber Lake": {"Google": 1.0}, "Anthropic Lake Mariner": {"Google": 1.0}, "Anthropic River Bend": {"Google": 1.0}, "Anthropic-Amazon New Carlisle": {"Amazon": 1.0}, "Colossus 1": {"Nvidia": 1.0}, "Colossus 2": {"Nvidia": 1.0}, "Core42 Lake Mariner": {"Nvidia": 1.0}, "CoreWeave Chester VA": {"Nvidia": 1.0}, "CoreWeave Dalton 1 & 2": {"Nvidia": 1.0}, "CoreWeave Denton TX": {"Nvidia": 1.0}, "CoreWeave Ellendale ND": {"Nvidia": 1.0}, "CoreWeave Marble NC": {"Nvidia": 1.0}, "CoreWeave Muskogee OK": {"Nvidia": 1.0}, "Coreweave Helios": {"Nvidia": 1.0}, "Goodnight": {"Nvidia": 1.0}, "Google Arcola": {"Google": 1.0}, "Google Bristow": {"Google": 1.0}, "Google Columbus": {"Google": 1.0}, "Google Council Bluffs (East)": {"Google": 1.0}, "Google Lancaster": {"Google": 1.0}, "Google Lincoln": {"Google": 1.0}, "Google Mesa": {"Google": 1.0}, "Google Midlothian": {"Google": 1.0}, "Google New Albany": {"Google": 1.0}, "Google Omaha": {"Google": 1.0}, "Google Papillion": {"Google": 1.0}, "Google Pryor (North)": {"Google": 1.0}, "Google Red Oak": {"Google": 1.0}, "Google Storey County": {"Google": 1.0}, "Google The Dalles": {"Google": 1.0}, "Meta Aiken": {"Nvidia": 1.0}, "Meta Bowling Green": {"Nvidia": 1.0}, "Meta Cheyenne": {"Nvidia": 1.0}, "Meta Eagle Mountain": {"Nvidia": 1.0}, "Meta Gallatin": {"Nvidia": 1.0}, "Meta Huntsville": {"Nvidia": 1.0}, "Meta Hyperion": {"Nvidia": 1.0}, "Meta Jeffersonville": {"Nvidia": 1.0}, "Meta Kuna": {"Nvidia": 1.0}, "Meta Los Lunas": {"Nvidia": 1.0}, "Meta Montgomery": {"Nvidia": 1.0}, "Meta Prometheus": {"Nvidia": 1.0}, "Meta Rosemount": {"Nvidia": 1.0}, "Meta Sarpy": {"Nvidia": 1.0}, "Meta Temple": {"Nvidia": 1.0}, "Meta-QTS Hillsboro 2": {"Nvidia": 1.0}, "Microsoft Fairwater Atlanta": {"Nvidia": 1.0}, "Microsoft Fairwater Wisconsin": {"Nvidia": 1.0}, "Microsoft Goodyear": {"Nvidia": 1.0}, "Microsoft Project Osmium": {"Nvidia": 1.0}, "Microsoft SAT14": {"Nvidia": 1.0}, "Microsoft SAT40": {"Nvidia": 1.0}, "Microsoft-Nebius New Jersey": {"Nvidia": 1.0}, "OpenAI Stargate Abilene": {"Nvidia": 1.0}, "QTS Cedar Rapids": {"Nvidia": 1.0}, "QTS Eagle Mountain": {"Nvidia": 1.0}, "STACK Infrastructure NVA02": {"Nvidia": 1.0}, "Stream Phoenix": {"Nvidia": 1.0}, "Vantage TX1": {"Nvidia": 1.0}, "xAI QTS Atlanta": {"Nvidia": 1.0}};
const F1_DESN = { Nvidia: "Nvidia", Google: "Google TPU", Amazon: "Amazon Trainium", Huawei: "Huawei" };
const F1_LAB = { Google: "Google DeepMind", AWS: "Amazon", SpaceXAI: "xAI" };
const KW_H100 = 1.4, NR = "Not reported";
const F1_ROWS = [{ k: "op", label: "Operators" }, { k: "lab", label: "AI labs using it" }, { k: "des", label: "Chip designers" }];
const F1_LOGO = { Google: "google.com", Meta: "meta.com", Microsoft: "microsoft.com", xAI: "x.ai", Amazon: "amazon.com", Oracle: "oracle.com", CoreWeave: "coreweave.com", Nebius: "nebius.com", Core42: "core42.ai", Softbank: "softbank.jp", "Cipher Mining": "ciphermining.com",
  Anthropic: "anthropic.com", OpenAI: "openai.com", "Google DeepMind": "deepmind.google", Cursor: "cursor.com", G42: "g42.ai", Reflection: "reflection.ai", Nvidia: "nvidia.com", "Google TPU": "google.com", "Amazon Trainium": "aws.amazon.com" };
// developers' own site icons, by organisation name as Epoch records it
const ORG_LOGO = { OpenAI: "openai.com", Anthropic: "anthropic.com", "Google DeepMind": "deepmind.google", Google: "google.com", Alibaba: "qwen.ai", "Meta AI": "meta.com", Meta: "meta.com", "Microsoft Research": "microsoft.com", Microsoft: "microsoft.com", DeepSeek: "deepseek.com", Moonshot: "kimi.com", "Z.ai (Zhipu AI)": "z.ai", xAI: "x.ai", "Mistral AI": "mistral.ai" };
Object.assign(ORG_LOGO, { Cursor: "cursor.com", Nvidia: "nvidia.com", "Thinking Machines": "thinkingmachines.ai", "Meituan Inc": "meituan.com", Huawei: "huawei.com", ByteDance: "bytedance.com", "Saudi Aramco": "aramco.com", "Inflection AI": "inflection.ai",
  "Alibaba (Qwen)": "qwen.ai", "Ant Group": "antgroup.com", Baidu: "baidu.com", MiniMax: "minimax.io", Tencent: "tencent.com", Xiaomi: "mi.com", "Zhipu (Z.ai)": "z.ai" });
const PROV_LOGO = { DeepInfra: "deepinfra.com", Alibaba: "alibabacloud.com", SiliconFlow: "siliconflow.com", Parasail: "parasail.io", Venice: "venice.ai", Fireworks: "fireworks.ai", InferenceNet: "inference.net", BaseTen: "baseten.co", Together: "together.ai", StreamLake: "streamlake.ai", "Z.AI": "z.ai", CoreWeave: "coreweave.com", Featherless: "featherless.ai", Baidu: "baidu.com", DigitalOcean: "digitalocean.com", Nebius: "nebius.com", Relace: "relace.ai", Novita: "novita.ai", PrimeIntellect: "primeintellect.ai", "Amazon Bedrock": "aws.amazon.com", Tencent: "tencent.com", Reka: "reka.ai", Modal: "modal.com", Chutes: "chutes.ai", Morph: "morphllm.com", "Moonshot AI": "kimi.com", Tenstorrent: "tenstorrent.com", Cloudflare: "cloudflare.com", Cohere: "cohere.com", Mistral: "mistral.ai", Crusoe: "crusoe.ai", Groq: "groq.com", Cerebras: "cerebras.ai", SambaNova: "sambanova.ai", Hyperbolic: "hyperbolic.xyz", Lambda: "lambda.ai", GMICloud: "gmicloud.ai", AtlasCloud: "atlascloud.ai", "Google Vertex": "cloud.google.com", Azure: "azure.microsoft.com", Nvidia: "nvidia.com", NVIDIA: "nvidia.com", OpenRouter: "openrouter.ai", "Ant Digital": "antgroup.com" };
const favUrl = d => `https://www.google.com/s2/favicons?domain=${d}&sz=64`;
const logoUrl = org => ORG_LOGO[org] ? `https://www.google.com/s2/favicons?domain=${ORG_LOGO[org]}&sz=64` : null;
const F1_ORDER = ["West", "ERCOT", "SPP", "MISO", "Southeast", "PJM", "NYISO"];
const F1_COL = ["#f1ede7"].concat(d3.range(10).map(i => R(0.04 + 0.085 * i)));
const F1_CELL = [[1e4, R(0.22)], [3e4, R(0.36)], [1e5, R(0.5)], [3e5, R(0.62)], [1e6, R(0.74)], [Infinity, R(0.86)]];
// Figure 2: the county map with every data centre as a square (black while it reported to a government), the three states with
// the most computing power at that moment drawn up close in circles like Figures 4 and 8, every site by month grouped by grid
// region with the page's slider, and the operators, labs and chip designers drawn like Figures 9 and 10
const F1 = {
  init() {
    this.mon = d3.timeMonth.range(new Date(2024, 0, 1), new Date(2026, 10, 2)); this.tf = this.mon.length - 1;
    d3.select("#f1-play").html(PLAY).on("click", () => this.timer ? this.stop() : this.play());
    legend("#f1-legend", [{ type: "ramp", color: `linear-gradient(90deg, ${F1_COL.slice(1).map((c, i, a) => `${c} ${100 * i / a.length}%, ${c} ${100 * (i + 1) / a.length}%`).join(",")})`, label: "Computing power nearby, low to high" }, { type: "sq", color: INK, label: "Reporting to a government" }, { type: "sq", color: R(0.55), label: "Not reporting" }, { type: "hatch", color: R(0.55), label: "All others" }]);
    const states = D.states ? topojson.feature(D.states, D.states.objects.states).features.filter(f => !["02", "15", "72", "60", "66", "69", "78"].includes(f.id)) : [];
    const stOf = f => { const p = [f.lon, f.lat], s = states.find(g => d3.geoContains(g, p)); return s ? s.properties.name : null; };
    const regOfSt = new Map(Object.entries(F1_REG).flatMap(([r, ss]) => ss.map(s => [s, r])));
    const proj = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]);
    this.fs = D.facilities.filter(f => f.country === "United States").map(f => {
      const op = ownName(f), labs = (f.users || "").split(",").map(s => s.replace(/\((likely|speculative|confident)\)/, "").trim()).filter(Boolean).map(s => F1_LAB[s] || s);
      const des = F1_DES[f.name] || (op === "Google" ? { Google: 1 } : null), st = stOf(f), g = F1_GRID[f.name];
      const reg = g ? (g.startsWith("Southeast") ? "Southeast" : g.startsWith("West") ? "West" : g) : (regOfSt.get(st) || "West");
      const v = [], c = []; this.mon.forEach(m => { const [h, pk] = capAt(f, m); v.push(h); c.push(covered(f, m, pk) ? 1 : 0); });
      return { f, name: f.name, op, st, reg: F1_ORDER.includes(reg) ? reg : "West", v, c, p: proj([f.lon, f.lat]),
        m: { st: [[st || "Other", 1]], grid: [[g ? F1_GRIDN[g] || g : "Other", 1]], op: [[op === "Operator not reported" ? NR : op, 1]],
          lab: labs.length ? [...new Set(labs)].map((s, i, a) => [s, 1 / a.length]) : [[NR, 1]], des: des ? Object.entries(des).map(([k, w]) => [F1_DESN[k] || k, w]) : [[NR, 1]] } };
    }).filter(d => d.p);
    this.tot = this.mon.map((m, j) => d3.sum(this.fs, d => d.v[j]));
    this.cov = this.mon.map((m, j) => d3.sum(this.fs, d => d.v[j] * d.c[j]));
    let smax = 0; this.mon.forEach((m, j) => F1_ROWS.forEach(r => { const mm = new Map(); this.fs.forEach(d => d.m[r.k].forEach(([n, w]) => mm.set(n, (mm.get(n) || 0) + d.v[j] * w))); if (this.tot[j]) smax = Math.max(smax, d3.max([...mm.values()]) / this.tot[j]); }));
    this.smax = Math.min(1, Math.ceil(smax * 4) / 4);
    const last = this.mon.length - 1;
    d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3/counties-albers-10m.json").then(topo => {
      const skip = ["02", "15", "72", "60", "66", "69", "78"], stName = new Map(topo.objects.states.geometries.map(g => [g.id, g.properties.name])), path = d3.geoPath();
      const feats = topojson.feature(topo, topo.objects.counties).features.filter(f => !skip.includes(f.id.slice(0, 2)));
      this.cs = feats.map(f => { const c = path.centroid(f), ll = proj.invert(c); return { d: path(f), name: f.properties.name, st: stName.get(f.id.slice(0, 2)), ll }; }).filter(d => d.st && d.ll && isFinite(d.ll[0]));
      this.cs.forEach(d => { d.w = []; this.fs.forEach((q, i) => { const w = Math.exp(-d3.geoDistance(d.ll, [q.f.lon, q.f.lat]) * 6371 / 120); if (w > 0.002) d.w.push(i, w); }); });
      const vmax = d3.max(this.cs, c => { let v = 0; for (let k = 0; k < c.w.length; k += 2) v += c.w[k + 1] * this.fs[c.w[k]].v[last]; return v; });
      this.bins = d3.range(10).map(i => vmax * Math.pow(10, -2.5 + 2.4 * i / 9));
      this.cs.forEach((c, i) => c.i = i); this.cval = this.mon.map((m, j) => Float32Array.from(this.cs, c => { let v = 0; for (let k = 0; k < c.w.length; k += 2) v += c.w[k + 1] * this.fs[c.w[k]].v[j]; return v; }));
      this.cbin = this.cval.map(V => Uint8Array.from(V, v => { let ni = 0; while (ni < 10 && v >= this.bins[ni]) ni++; return ni; }));
      const l48 = topo.objects.states.geometries.filter(g => !skip.includes(g.id)), regOf = g => regOfSt.get(g.properties.name) || "West";
      this.stMesh = path(topojson.mesh(topo, { type: "GeometryCollection", geometries: l48 }, (a, b) => a !== b));
      this.regMesh = path(topojson.mesh(topo, { type: "GeometryCollection", geometries: l48 }, (a, b) => a !== b && regOf(a) !== regOf(b)));
      this.nation = path(topojson.merge(topo, l48));
      this.stF = new Map(topojson.feature(topo, { type: "GeometryCollection", geometries: l48 }).features.map(f => [f.properties.name, f]));
      this.path = path;
      responsive("#f1-wrap", w => this.draw(w));
    }).catch(e => console.error("counties", e));
  },
  draw(W) {
    const narrow = W < 640, n = this.mon.length, svg = sized("f1-svg", W, 10), defs = svg.append("defs"); this.svg = svg;
    hatch(svg, "f1-h", R(0.55)); hatch(svg, "f1-nr", MID);
    // the timeline: a track with a tick for every month, black up to the selected month, the page's date pill and handle
    const tlH = 64, tl0 = 14, tl1 = W - 14, tx = j => tl0 + j * (tl1 - tl0) / (n - 1), ty = 38;
    svg.append("line").attr("x1", tl0).attr("x2", tl1).attr("y1", ty).attr("y2", ty).attr("stroke", G1).attr("stroke-width", 4).attr("stroke-linecap", "round");
    this.tlFill = svg.append("line").attr("x1", tl0).attr("y1", ty).attr("y2", ty).attr("stroke", INK).attr("stroke-width", 4).attr("stroke-linecap", "round");
    this.mon.forEach((m, j) => { const yr = m.getMonth() === 0; svg.append("line").attr("x1", tx(j)).attr("x2", tx(j)).attr("y1", ty + 6).attr("y2", ty + (yr ? 12 : 9)).attr("stroke", yr ? WG.w5 : G2); if (yr) svg.append("text").attr("class", "ax").attr("x", tx(j)).attr("y", ty + 25).attr("text-anchor", j ? "middle" : "start").text(m.getFullYear()); });
    const tat = px => Math.max(0, Math.min(n - 1, (px - tl0) / (tl1 - tl0) * (n - 1)));
    svg.append("rect").attr("x", 0).attr("y", 0).attr("width", W).attr("height", tlH).attr("fill", "transparent").style("cursor", "ew-resize").style("touch-action", "none")
      .call(d3.drag().on("start drag", e => { this.stop(); this.set(tat(e.x)); }));
    const hd = (this.hd = svg.append("g").style("cursor", "ew-resize").style("touch-action", "none"));
    const kn = hd.append("g").attr("transform", `translate(0,${ty})`); kn.append("circle").attr("r", 11).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 2); kn.append("path").attr("d", "M-7,0l4,-4v8zM7,0l-4,-4v8z").attr("fill", INK);
    this.pill = hd.append("g").attr("transform", `translate(0,${ty - 26})`); this.pillR = this.pill.append("rect").attr("y", -12).attr("height", 24).attr("rx", 12).attr("fill", INK); this.pillT = this.pill.append("text").attr("class", "pill-t").attr("text-anchor", "middle").attr("dy", "0.34em").style("font-size", "12px");
    hd.call(d3.drag().on("start drag", e => { this.stop(); this.set(tat(e.x)); }));
    svg.attr("tabindex", 0).on("keydown", ev => { if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { ev.preventDefault(); this.stop(); this.set(Math.max(0, Math.min(n - 1, Math.round(this.tf) + (ev.key === "ArrowRight" ? 1 : -1)))); } });
    this.TL = { tx, tl0 };
    // the map
    const mw = narrow ? W : Math.round(W * 0.64), ms = mw / 975, mh = 610 * ms, my = tlH + 8;
    // the counties live in their own layer beneath, so the moving squares never repaint them
    const base = sized("f1-base", W, Math.ceil(my + mh)), all = base.append("g").attr("transform", `translate(0,${my}) scale(${ms})`);
    const mg = svg.append("g").attr("transform", `translate(0,${my}) scale(${ms})`);
    all.append("path").attr("d", this.nation).attr("fill", F1_COL[0]);
    this.cP = all.append("g").selectAll("path").data(this.cs).join("path").attr("d", d => d.d).attr("fill", F1_COL[0]).attr("stroke", "#fff").attr("stroke-width", 0.25).attr("vector-effect", "non-scaling-stroke");
    all.append("path").attr("d", this.stMesh).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 1.2).attr("vector-effect", "non-scaling-stroke");
    all.append("path").attr("d", this.regMesh).attr("fill", "none").attr("stroke", WG.w5).attr("stroke-width", 0.9).attr("stroke-dasharray", "4 3").attr("vector-effect", "non-scaling-stroke");
    this.cP.on("pointermove", (e, d) => showTip(e, `<b>${d.name}, ${F1_ABBR[d.st] || d.st}</b>${trow("Computing power nearby", fmtH(d.val || 0) + " H100e")}`)).on("pointerleave", hideTip);
    this.hlSt = mg.append("path").attr("fill", "none").attr("stroke", INK).attr("stroke-width", 2).attr("vector-effect", "non-scaling-stroke").style("pointer-events", "none");
    this.pulseG = mg.append("g").style("pointer-events", "none");
    const zs = d3.scaleSqrt().domain([0, d3.max(this.fs, d => d3.max(d.v))]).range([4, narrow ? 11 : 14]);
    this.sq = mg.append("g").selectAll("rect").data(this.fs.slice().sort((a, b) => b.v[n - 1] - a.v[n - 1])).join("rect").attr("stroke-width", 1.1).attr("vector-effect", "non-scaling-stroke").style("cursor", "default")
      .on("pointerenter pointermove", (e, d) => this.hoverSite(e, d)).on("pointerleave", () => this.clear());
    this.M = { ms, zs, mw, mh, my };
    // the three states with the most computing power, up close: a ring on the map, a dashed leader, a circle beside it
    const r = narrow ? Math.min(58, (W - 40) / 6) : Math.min(68, (mh - 12) / 4.6, (W - mw - 20) / 4.2), lx = mw + 8;
    const slots = (narrow ? [0, 1, 2].map(i => [W * (i + 0.5) / 3, mh + 26 + r]) : [[lx + r + 2, r + 4], [W - r - 4, mh / 2], [lx + r + 2, mh - r - 4]]).map(([x, y]) => [x, y + my]);
    this.leadG = svg.append("g").style("pointer-events", "none");
    this.lens = slots.map(([cx, cy], i) => {
      const id = "f1-lens-" + i, g = svg.append("g").style("cursor", "default");
      defs.append("clipPath").attr("id", id).append("circle").attr("cx", cx).attr("cy", cy).attr("r", r);
      const sp = defs.append("clipPath").attr("id", id + "s").append("path");
      g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", r + 3).attr("fill", "#fff");
      const inner = g.append("g").attr("clip-path", `url(#${id})`);
      inner.append("rect").attr("x", cx - r).attr("y", cy - r).attr("width", 2 * r).attr("height", 2 * r).attr("fill", WG.w1);
      const zg = inner.append("g"); zg.append("path").attr("d", this.nation).attr("fill", G0); zg.append("path").attr("d", this.stMesh).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 1).attr("vector-effect", "non-scaling-stroke");
      const cg = zg.append("g");
      const ol = inner.append("path").attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.2).attr("vector-effect", "non-scaling-stroke");
      const sqG = inner.append("g");
      g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", r).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.5);
      const lab = g.append("text").attr("class", "f1-ll").attr("x", cx).attr("y", cy + r - 13).attr("text-anchor", "middle");
      g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", r).attr("fill", "transparent")
        .on("pointerenter pointermove", ev => { const L = this.lens[i]; if (!L.st) return; if (!this.hov || this.hov.k !== "st" || this.hov.n !== L.st) { this.hov = { k: "st", n: L.st }; this.paint(); } const sites = this.fs.filter(d => d.st === L.st), tot = d3.sum(this.fs, d => d.h), v = d3.sum(sites, d => d.h); showTip(ev, `<b>${L.st}</b>${trow(mdate(this.mon[Math.round(this.tf)]), fmtH(v) + " H100e")}${trow("Share of tracked US compute", pct(tot ? v / tot : 0, 1))}${trow("Data centres", sites.filter(d => d.h > 0).length)}`); })
        .on("pointerleave", () => this.clear());
      return { cx, cy, r, sp, zg, cg, ol, sqG, lab, st: null, cty: null };
    });
    // operators, labs and chip designers beneath the map, drawn like Figures 9 and 10, each name with its logo
    const y0 = narrow ? my + mh + 26 + 2 * r + 18 : my + mh + 22, ncol = narrow ? 1 : 3, cg = 30, ccw = (W - (ncol - 1) * cg) / ncol, lw = 136, vw = 34, bw = ccw - lw - vw, rh = 16, nrow = 5, gH = 20 + nrow * rh + 46;
    this.xs = d3.scaleLinear().domain([0, this.smax]).range([0, bw]); this.rh = rh; this.nshow = 3;
    this.cols = F1_ROWS.map((rw2, i) => {
      const cx = (i % ncol) * (ccw + cg), cy = y0 + Math.floor(i / ncol) * gH, g = svg.append("g").attr("transform", `translate(${cx},${cy})`);
      g.append("text").attr("class", "f1-ch").attr("x", 0).attr("y", 11).text(rw2.label);
      const gg = g.append("g").attr("transform", `translate(${lw},20)`), hb = nrow * rh;
      d3.range(0, this.smax + 1e-9, 0.25).forEach(v => { gg.append("line").attr("class", "grid").attr("x1", this.xs(v)).attr("x2", this.xs(v)).attr("y1", 0).attr("y2", hb); gg.append("line").attr("class", "tick").attr("x1", this.xs(v)).attr("x2", this.xs(v)).attr("y1", hb).attr("y2", hb + 5); gg.append("text").attr("class", "ax").attr("x", this.xs(v)).attr("y", hb + 18).attr("text-anchor", "middle").text(pct(v)); });
      gg.append("line").attr("x1", 0).attr("x2", bw).attr("y1", hb).attr("y2", hb).attr("stroke", G2);
      if (i === Math.floor(ncol / 2) || narrow) axTitles(gg, { x: "Share of US computing power", xAt: [bw / 2, hb + 36] });
      return { ...rw2, rows: gg.append("g"), lw, ypos: new Map() };
    });
    const H = y0 + Math.ceil(F1_ROWS.length / ncol) * gH; svg.attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);
    this.hov = null; this.prevV = null; this.gk = null; this.paint(true);
  },
  at(d, tf) { const j = Math.floor(tf), j2 = Math.min(d.v.length - 1, j + 1), fr = tf - j; return d.v[j] + (d.v[j2] - d.v[j]) * fr; },
  members(n) { return n && n.startsWith("__oth:") ? new Set(n.slice(6).split("|")) : new Set([n]); },
  paint(snap) {
    if (!this.svg || !this.cP) return;
    const tf = this.tf, j0 = Math.round(tf), hv = this.hov, M = this.M;
    this.fs.forEach(d => { d.h = this.at(d, tf); d.cv = d.c[j0]; });
    const tot = d3.sum(this.fs, d => d.h), live = this.fs.filter(d => d.h > 0).length;
    const sel = hv && !hv.site ? this.members(hv.n) : null, inSel = d => !hv || (hv.site ? d === hv.site : d.m[hv.k].some(([q]) => sel.has(q)));
    // counties
    const H = this.fs.map(d => d.h);
    if (this.cj !== j0) { this.cj = j0; const B = this.cbin[j0], V = this.cval[j0]; this.cs.forEach(c => c.val = V[c.i]);
      this.cP.each(function (c) { const b = B[c.i]; if (c.ni !== b) { c.ni = b; this.setAttribute("fill", F1_COL[b]); } });
      this.lens.forEach(L => L.cty && L.cty.each(function (c) { const b = B[c.i]; if (this.__b !== b) { this.__b = b; this.setAttribute("fill", F1_COL[b]); } })); }
    const hs = hv && hv.k === "st" ? hv.n : hv && hv.site ? hv.site.st : null;
    this.hlSt.attr("d", hs && this.stF.get(hs) ? this.path(this.stF.get(hs)) : null);
    // squares; a ring wherever a site switches on
    const fillOf = d => d.cv ? INK : R(0.55);
    this.sq.each(function (d) { const z = d.h > 0 ? M.zs(d.h) / M.ms : 0, on = inSel(d); d3.select(this).attr("x", d.p[0] - z / 2).attr("y", d.p[1] - z / 2).attr("width", z).attr("height", z).attr("fill", fillOf(d)).attr("stroke", "#fff").attr("opacity", on ? 1 : 0.2); });
    if (this.prevV && !reduceMotion) this.fs.forEach((d, i) => { if (this.prevV[i] <= 0 && d.h > 0) this.pulseG.append("rect").attr("x", d.p[0] - 3).attr("y", d.p[1] - 3).attr("width", 6).attr("height", 6).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4).attr("vector-effect", "non-scaling-stroke").transition().duration(1400).ease(d3.easeCubicOut).attr("x", d.p[0] - 22).attr("y", d.p[1] - 22).attr("width", 44).attr("height", 44).attr("stroke-opacity", 0).remove(); });
    this.prevV = H.slice();
    // the three states with the most computing power now, ordered north to south so the leaders do not cross
    const byS = d3.rollups(this.fs.filter(d => d.st && d.h > 0), v => ({ v: d3.sum(v, d => d.h), x: d3.sum(v, d => d.h * d.p[0]) / d3.sum(v, d => d.h), y: d3.sum(v, d => d.h * d.p[1]) / d3.sum(v, d => d.h) }), d => d.st).sort((a, b) => b[1].v - a[1].v).slice(0, 3);
    const top3 = byS.slice().sort((a, b) => a[1].y - b[1].y), dur = snap || reduceMotion ? 0 : 700;
    const leads = [];
    this.lens.forEach((L, i) => {
      const e = top3[i];
      if (!e) { L.st = null; L.lab.text(""); L.sqG.selectAll("*").remove(); return; }
      const [st, s] = e;
      if (L.st !== st) {
        L.st = st; const f = this.stF.get(st), b = this.path.bounds(f), bw = b[1][0] - b[0][0], bh = b[1][1] - b[0][1], k = (L.r * 1.55) / Math.max(bw, bh), mx = (b[0][0] + b[1][0]) / 2, my = (b[0][1] + b[1][1]) / 2;
        L.k = k; L.ox = L.cx - mx * k; L.oy = L.cy - my * k - L.r * 0.06;
        const tr = `translate(${L.ox},${L.oy}) scale(${k})`, d = this.path(f);
        const B = this.cbin[j0]; L.cty = L.cg.selectAll("path").data(this.cs.filter(c => c.st === st), c => c.i).join("path").attr("d", c => c.d).attr("stroke", "#fff").attr("stroke-width", 0.4).attr("vector-effect", "non-scaling-stroke").each(function (c) { this.__b = B[c.i]; this.setAttribute("fill", F1_COL[B[c.i]]); });
        [L.zg, L.ol].forEach(q => (dur ? q.transition().duration(dur).ease(d3.easeCubicInOut) : q).attr("transform", tr));
        L.ol.attr("d", d);
      }
      const sites = this.fs.filter(d => d.st === st && d.h > 0);
      L.sqG.selectAll("rect").data(sites, d => d.name).join("rect").attr("stroke", "#fff").attr("stroke-width", 1.2)
        .each(function (d) { const z = Math.max(6, M.zs(d.h) * 1.35), x = L.ox + d.p[0] * L.k, y = L.oy + d.p[1] * L.k; d3.select(this).attr("x", x - z / 2).attr("y", y - z / 2).attr("width", z).attr("height", z).attr("fill", fillOf(d)).attr("opacity", inSel(d) ? 1 : 0.25); });
      L.lab.html(`<tspan class="b">${st}</tspan> <tspan class="v">${fmtH(s.v)}</tspan>`);
      leads.push({ L, x: s.x * M.ms, y: s.y * M.ms + M.my, st });
    });
    // rings on the map and dashed leaders to the circles
    this.leadG.selectAll("g").data(leads, q => q.st).join(en => { const q = en.append("g"); q.append("circle").attr("r", 9).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4); q.append("path").attr("fill", "none").attr("stroke", INK).attr("stroke-dasharray", "3 3"); return q; })
      .each(function (q) { const a = Math.atan2(q.L.cy - q.y, q.L.cx - q.x), g = d3.select(this);
        g.select("circle").attr("cx", q.x).attr("cy", q.y);
        g.select("path").attr("d", `M${q.x + 9 * Math.cos(a)},${q.y + 9 * Math.sin(a)}L${q.L.cx - (q.L.r + 3) * Math.cos(a)},${q.L.cy - (q.L.r + 3) * Math.sin(a)}`); });
    // the timeline
    const hx = this.TL.tx(tf); this.hd.attr("transform", `translate(${hx},0)`); this.tlFill.attr("x2", hx);
    const lbl = mdate(this.mon[j0]); this.pillT.text(lbl); const pw = lbl.length * 7.2 + 22; this.pillR.attr("x", -pw / 2).attr("width", pw);
    // operators, labs, chip designers
    const xs = this.xs, rh = this.rh;
    this.cols.forEach(col => {
      const mm = new Map(); this.fs.forEach(d => d.m[col.k].forEach(([q, w]) => { const e = mm.get(q) || { n: q, cv: 0, uc: 0 }; e.cv += d.h * d.cv * w; e.uc += d.h * (1 - d.cv) * w; mm.set(q, e); }));
      const ents = [...mm.values()].map(e => (e.v = e.cv + e.uc, e)).filter(e => e.v > 0), named = ents.filter(e => e.n !== NR).sort((a, b) => b.v - a.v), nr = ents.find(e => e.n === NR);
      const shown = named.slice(0, this.nshow), rest = named.slice(this.nshow), list = shown.map(e => ({ ...e, key: e.n, kind: "n" }));
      if (rest.length) list.push({ n: `${rest.length} ${rest.length === 1 ? "other" : "others"}`, key: "__oth", hk: "__oth:" + rest.map(e => e.n).join("|"), cv: d3.sum(rest, e => e.cv), uc: d3.sum(rest, e => e.uc), kind: "o" });
      if (nr) list.push({ ...nr, n: "Not reported", key: NR, kind: "r" });
      list.forEach((e, i) => { e.v = e.cv + e.uc; e.y = i * rh; });
      const hit = e => hv && (hv.site ? hv.site.m[col.k].some(([q]) => e.kind === "o" ? this.members(e.hk).has(q) : q === e.n || (e.kind === "r" && q === NR)) : hv.k === col.k && hv.n === (e.hk || (e.kind === "r" ? NR : e.n)));
      const rs = col.rows.selectAll("g.f1-r").data(list, e => e.key).join(en => { const q = en.append("g").attr("class", "f1-r").style("cursor", "default");
          q.append("rect").attr("class", "f1-hit").attr("x", -col.lw).attr("width", col.lw + xs.range()[1] + 34).attr("height", rh).attr("fill", "transparent");
          q.append("image").attr("class", "f1-logo").attr("x", -col.lw).attr("y", rh / 2 - 6).attr("width", 12).attr("height", 12).attr("preserveAspectRatio", "xMidYMid meet");
          q.append("text").attr("class", "f1-emo").attr("x", -col.lw + 6).attr("y", rh / 2).attr("dy", "0.35em").attr("text-anchor", "middle");
          q.append("text").attr("class", "lab-xs f1-rn").attr("x", -col.lw + 18).attr("y", rh / 2).attr("dy", "0.32em");
          q.append("rect").attr("class", "f1-uc").attr("y", 3).attr("height", rh - 6).attr("rx", 2);
          q.append("rect").attr("class", "f1-cv").attr("y", 3).attr("height", rh - 6).attr("rx", 2).attr("fill", INK);
          q.append("text").attr("class", "lab-xs f1-rv").attr("y", rh / 2).attr("dy", "0.32em"); return q; })
        .attr("transform", e => `translate(0,${e.y})`).attr("opacity", e => !hv || hit(e) ? 1 : 0.35)
        .on("pointerenter pointermove", (ev, e) => this.hoverRow(ev, col, e)).on("pointerleave", () => this.clear());
      rs.select(".f1-logo").attr("href", e => { const d = e.kind === "n" && F1_LOGO[e.n]; return d ? `https://www.google.com/s2/favicons?domain=${d}&sz=64` : null; }).attr("display", e => e.kind === "n" && F1_LOGO[e.n] ? null : "none");
      rs.select(".f1-emo").text(e => e.kind === "o" ? "➕" : e.kind === "r" ? "❓" : "");
      rs.select(".f1-rn").html(e => `<tspan class="${e.kind === "n" ? "b" : ""}">${this.fit(e.n, col.lw - 22)}</tspan>`);
      rs.select(".f1-uc").attr("width", e => xs(e.v / (tot || 1))).attr("fill", e => e.kind === "o" ? "url(#f1-h)" : e.kind === "r" ? "url(#f1-nr)" : R(0.55)).attr("stroke", e => e.kind === "o" ? R(0.55) : e.kind === "r" ? MID : "none");
      rs.select(".f1-cv").attr("width", e => e.cv > 0 ? Math.max(2, xs(e.cv / (tot || 1))) : 0);
      rs.select(".f1-rv").attr("x", e => xs(e.v / (tot || 1)) + 5).html(e => tot ? `<tspan class="b">${pct(e.v / tot)}</tspan>` : "");
    });
  },
  short(n) { return n.replace("OpenAI Stargate ", "Stargate ").replace("Anthropic-Amazon ", "").replace("Microsoft Fairwater ", "Fairwater ").replace(" (North)", ""); },
  fit(t, w) { return t.length * 7.2 <= w ? t : t.slice(0, Math.max(3, Math.floor(w / 7.2) - 1)) + "…"; },
  hoverSite(e, d) {
    if (!this.hov || this.hov.site !== d) { this.hov = { site: d }; this.paint(); }
    showTip(e, `<b>${d.name}</b><div class="t-muted">${d.st ? d.st + " · " : ""}${d.reg}</div>${trow(mdate(this.mon[Math.round(this.tf)]), fmtH(d.h) + " H100e")}${trow("Operator", d.m.op[0][0])}${trow("Used by", d.m.lab.map(x => x[0]).join(", "))}${trow("Reporting to a government", d.cv ? "yes" : "no")}`);
  },
  hoverRow(ev, col, e) {
    const key = e.hk || (e.kind === "r" ? NR : e.n); if (!this.hov || this.hov.k !== col.k || this.hov.n !== key) { this.hov = { k: col.k, n: key }; this.paint(); }
    const sel = this.members(key), n = this.fs.filter(d => d.h > 0 && d.m[col.k].some(([q]) => sel.has(q))).length, tot = d3.sum(this.fs, d => d.h);
    showTip(ev, `<b>${e.n}</b>${trow(mdate(this.mon[Math.round(this.tf)]), fmtH(e.v) + " H100e")}${trow("Share", pct(e.v / tot, 1))}${trow("Data centres", n)}`);
  },
  clear() { hideTip(); if (this.hov) { this.hov = null; this.paint(); } },
  set(tf) { this.tf = tf; this.paint(); },
  play() {
    const n = this.mon.length - 1; if (this.tf >= n - 0.01) this.tf = 0; this.prevV = null;
    d3.select("#f1-play").html(PAUSE).attr("aria-label", "Pause");
    const t0 = performance.now(), f0 = this.tf; this.timer = d3.timer(() => { const f = Math.min(n, f0 + (performance.now() - t0) / 300); this.set(f); if (f >= n) this.stop(); });
  },
  stop() { if (this.timer) this.timer.stop(); this.timer = null; }
};

/* ================================================================
   Aerial view. Archived satellite imagery of two of the largest sites,
   before construction and today, with a draggable divider.
   Imagery: Esri World Imagery Wayback (Maxar, Earthstar Geographics).
   ================================================================ */
const SAT_LOGOS = { abilene: ["openai.com", "oracle.com"], carlisle: ["anthropic.com", "amazon.com"], pryor: ["google.com"], newalbany: ["meta.com", "google.com", "amazon.com"], fairwater: ["microsoft.com"], colossus: ["x.ai"] };
const SAT_SITES = [
  { key: "abilene", name: "OpenAI Stargate Abilene", short: "Abilene", place: "Abilene, Texas", lat: 32.5005, lon: -99.778, z: 16, facs: ["OpenAI Stargate Abilene"] },
  { key: "carlisle", name: "Anthropic-Amazon New Carlisle", short: "New Carlisle", place: "New Carlisle, Indiana", lat: 41.6879, lon: -86.4696, z: 15, facs: ["Anthropic-Amazon New Carlisle"] },
  { key: "pryor", name: "Google Pryor", short: "Pryor", place: "Pryor, Oklahoma", lat: 36.2445, lon: -95.327, z: 15, facs: ["Google Pryor (North)"] },
  { key: "newalbany", name: "New Albany cluster", short: "New Albany", place: "New Albany, Ohio", lat: 40.0665, lon: -82.7598, z: 15, facs: ["Meta Prometheus", "Google New Albany", "AWS New Albany"] },
  { key: "fairwater", name: "Microsoft Fairwater Wisconsin", short: "Fairwater", place: "Mount Pleasant, Wisconsin", lat: 42.6735, lon: -87.901, z: 16, facs: ["Microsoft Fairwater Wisconsin"] },
  { key: "colossus", name: "xAI Colossus 1", short: "Colossus 1", place: "Memphis, Tennessee", lat: 35.0604, lon: -90.1557, z: 16, facs: ["Colossus 1"] }];
// the sites' computing power today, their operators, and the earliest date any of them crossed the former threshold
const satStats = s => { const fs = s.facs.map(n => D.facilities.find(q => q.name === n)).filter(Boolean), cr = fs.map(f => f.cross).filter(Boolean).sort()[0];
  return { h: d3.sum(fs, f => capAt(f, new Date(2026, 10, 1))[0]), ops: [...new Set(fs.map(ownName))].join(", "), cross: cr }; };
// the Wayback releases in which each site's imagery changed, found by comparing tiles release by release from June 2021
const SAT_FRAMES = {"abilene": [[48376, "2021-06-09"], [26120, "2021-12-21"], [44988, "2022-10-12"], [25982, "2023-06-13"], [56102, "2023-12-07"], [49849, "2024-11-18"], [64001, "2026-02-26"]], "carlisle": [[48376, "2021-06-09"], [42663, "2022-01-12"], [57965, "2023-02-23"], [25982, "2023-06-13"], [60013, "2024-03-07"], [16453, "2024-12-12"], [64001, "2026-02-26"], [22869, "2026-03-26"]], "pryor": [[48376, "2021-06-09"], [26120, "2021-12-21"], [44988, "2022-10-12"], [25982, "2023-06-13"], [56102, "2023-12-07"], [49849, "2024-11-18"], [64001, "2026-02-26"]], "newalbany": [[48376, "2021-06-09"], [42663, "2022-01-12"], [57965, "2023-02-23"], [25982, "2023-06-13"], [60013, "2024-03-07"], [36557, "2025-01-30"], [49999, "2025-07-31"], [64001, "2026-02-26"]], "fairwater": [[48376, "2021-06-09"], [5314, "2022-05-18"], [46399, "2023-05-03"], [1034, "2023-10-11"], [25285, "2025-05-29"]], "colossus": [[48376, "2021-06-09"], [10321, "2022-03-16"], [17825, "2022-08-10"], [25982, "2023-06-13"], [48925, "2025-06-26"], [32246, "2026-06-30"]]};
// Esri Wayback tiles covering a W x H window centred on a site, as one absolutely positioned layer
function satLayer(wrap, s, W, H, z, rel, cls) {
  const n = 2 ** z, lr = s.lat * Math.PI / 180, cx = (s.lon + 180) / 360 * n * 256, cy = (1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2 * n * 256;
  const x0 = cx - W / 2, y0 = cy - H / 2, L = wrap.append("div").attr("class", "sat-layer " + cls);
  for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W) / 256); tx++) for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H) / 256); ty++)
    L.append("img").attr("alt", "").attr("draggable", "false").attr("src", `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/${rel}/${z}/${ty}/${tx}`).style("left", (tx * 256 - x0) + "px").style("top", (ty * 256 - y0) + "px");
  return L;
}
const satDate = d => new Date(d + "T00:00:00"), satMon = d3.timeFormat("%b %Y");
const SAT = {
  // before and after: the ground in 2021 left of the line, the latest image right of it. Opening a site sweeps the line across to reveal
  // what was built; play tours all six sites that way. The six sites sit as previews beside the image
  init() {
    this.site = SAT_SITES[0]; this.frac = 0.5;
    d3.select("#sat-play").html(PLAY).on("click", () => { this.touched = true; this.timer ? this.stop() : this.play(); });
    responsive("#sat-wrap", w => { this.W = w; this.draw(); this.side(); });
  },
  frames(s) { return SAT_FRAMES[s.key]; },
  draw() {
    const W = this.W, narrow = W < 560, H = (this.H = Math.round(W * (narrow ? 0.62 : 0.52))), s = this.site, F = this.frames(s), wrap = d3.select("#sat-wrap").style("height", H + "px").html("");
    satLayer(wrap, s, W, H, s.z, F[0][0], "before");
    const after = satLayer(wrap, s, W, H, s.z, F[F.length - 1][0], "after");
    const handle = wrap.append("div").attr("class", "sat-handle").html('<i></i><b><svg viewBox="-15 -15 30 30"><circle r="13" fill="#fff" stroke="#121317" stroke-width="2"/><path d="M-8,0l4.5,-4.5v9zM8,0l-4.5,-4.5v9z" fill="#121317"/></svg></b>');
    this.setFrac = f => { this.frac = Math.max(0, Math.min(1, f)); const X = this.frac * W; after.style("clip-path", `inset(0 0 0 ${X}px)`); handle.style("left", X + "px"); };
    wrap.call(d3.drag().on("start drag", ev => { this.touched = true; this.stop(); d3.select(wrap.node()).interrupt("sweep"); this.setFrac(ev.x / W); }));
    this.setFrac(this.frac);
    const foot = d3.select("#sat-foot").html(""), fs = foot.append("svg").attr("width", W).attr("height", 24).attr("viewBox", `0 0 ${W} 24`);
    fs.append("text").attr("class", "ax").attr("x", 0).attr("y", 16).text(`← ${d3.timeFormat("%B %Y")(satDate(F[0][1]))}`);
    fs.append("text").attr("class", "ax").attr("x", W).attr("y", 16).attr("text-anchor", "end").text(`${d3.timeFormat("%B %Y")(satDate(F[F.length - 1][1]))} →`);
    liveTitle("#sat-date", "Previewing site", s.name + `<span class="t-logos">${(SAT_LOGOS[s.key] || []).map(dm => `<img src="https://www.google.com/s2/favicons?domain=${dm}&sz=64" alt="">`).join("")}</span>`);
  },
  // the six sites as previews: the latest image of each, in a column beside the main image (a row beneath it on phones)
  side() {
    // the six sites as a row of previews beneath the image, spanning its full width
    const box = d3.select("#sat-side").html("").style("height", null), cols = innerWidth <= 560 ? 3 : 6, gap = innerWidth <= 560 ? 8 : 12, tw = Math.floor((this.W - gap * (cols - 1)) / cols), th = Math.round(tw * 0.64);
    box.style("grid-template-columns", `repeat(${cols}, ${tw}px)`).style("gap", gap + "px");
    const b = box.selectAll("button").data(SAT_SITES).join("button").attr("class", "sat-pv").classed("on", d => d === this.site).attr("aria-label", d => d.name).on("click", (e, d) => { this.touched = true; this.stop(); this.open(d, 0.5); });
    b.each(function (d) { const q = d3.select(this), im = q.append("div").attr("class", "sat-mini").style("width", tw + "px").style("height", th + "px"), F = SAT_FRAMES[d.key];
      satLayer(im, d, tw, th, d.z - 1, F[0][0], "before"); satLayer(im, d, tw, th, d.z - 1, F[F.length - 1][0], "after").style("clip-path", `inset(0 0 0 ${tw / 2}px)`);
      im.append("i").attr("class", "sat-mini-div");
      q.append("span").attr("class", "sat-pv-n").text(d.short); });
  },
  // open a site: draw it with the line at the right edge (all 2021), then sweep the line to f1, revealing the build-out
  open(d, f1, then) {
    this.site = d; this.frac = 1; this.draw(); d3.selectAll("#sat-side button").classed("on", q => q === d);
    const node = d3.select("#sat-wrap").node();
    if (reduceMotion) { this.setFrac(f1); if (then) then(); return; }
    d3.select(node).interrupt("sweep").transition("sweep").delay(350).duration(1600).ease(d3.easeCubicInOut).tween("f", () => { const i = d3.interpolate(1, f1); return t => this.setFrac(i(t)); }).on("end", () => then && then());
  },
  play() {
    d3.select("#sat-play").html(PAUSE).attr("aria-label", "Pause");
    let i = SAT_SITES.indexOf(this.site); const start = i;
    const next = first => { if (!this.timer) return; if (!first) i = (i + 1) % SAT_SITES.length; if (!first && i === start) return this.stop();
      this.open(SAT_SITES[i], 0, () => { this.timer = this.timer && d3.timeout(() => next(false), 1500); }); };
    this.timer = true; next(true);
  },
  stop() { if (this.timer && this.timer.stop) this.timer.stop(); this.timer = null; },
};







/* ================================================================
   Figure: every facility that crossed the former threshold, placed at
   the day it crossed and sized by its computing power. Behind them, the
   total computing power above the threshold. Facilities that crossed
   while the reporting duty applied are black.
   ================================================================ */
const F2 = {
  init() {
    this.size = "now"; this.op = null;
    this.fs = D.facilities.filter(f => f.cross && new Date(f.cross + "T00:00:00") <= NOW).map(f => { const dt = new Date(f.cross + "T00:00:00"), h0 = capAt(f, dt)[0], h1 = capAt(f, NOW)[0]; return { f, op: ownName(f), dt, h0, h1, rep: f.country === "United States" && dt >= EO[0] && dt < EO[1] }; });
    this.mon = d3.timeMonth.range(new Date(2024, 3, 1), new Date(2026, 10, 2)).concat([NOW]);
    this.tot = this.mon.map(m => ({ m, v: d3.sum(D.facilities, f => { const [h, p] = capAt(f, m); return p >= 1e20 ? h : 0; }), r: d3.sum(D.facilities, f => { const [h, p] = capAt(f, m); return covered(f, m, p) ? h : 0; }) }));
    seg("f2-size", [["now", "Size today"], ["then", "Size when it crossed"]], this.size, v => { this.size = v; this.layout(true); });
    responsive("#f2-wrap", w => this.draw(w));
    legend("#f2-legend", [{ type: "ring", color: R(0.8), label: "Facility, sized by computing power" }, { type: "dot", color: INK, label: "Crossed while reporting was required" }, { type: "ramp", color: `linear-gradient(90deg, ${d3.range(0, 1.01, 0.25).map(t => R(0.03 + 0.5 * t)).join(",")})`, label: "Where computing power crossed" }]);
  },
  draw(W) {
    // two panels on one time axis: each facility on the day it crossed (above), and the computing power above the threshold (below)
    const narrow = W < 640, ml = narrow ? 50 : 64, mr = narrow ? 50 : 62, top = 40, hB = narrow ? 320 : 400, gap = 0, hA = 0, H = top + hB + 56, svg = sized("f2", W, H);
    const x = d3.scaleTime().domain([new Date(2024, 3, 1), NOW]).range([ml, W - mr]), yA0 = top + hB + gap, yA1 = yA0 + hA;
    const ya = d3.scaleLinear().domain([0, d3.max(this.tot, d => d.v) * 1.06]).range([yA1, yA0]);
    Object.assign(this, { svg, x, ya, narrow, top, hB, yA0, yA1, cy: top + hB / 2 });
    const defs = svg.append("defs"), rg = defs.append("radialGradient").attr("id", "f2g");
    [[0, R(0.85), 0.42], [0.6, R(0.65), 0.14], [1, R(0.5), 0]].forEach(([o, c, op]) => rg.append("stop").attr("offset", o).attr("stop-color", c).attr("stop-opacity", op));
    const ag = defs.append("linearGradient").attr("id", "f2a").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1); ag.append("stop").attr("offset", 0).attr("stop-color", R(0.5)).attr("stop-opacity", 0.38); ag.append("stop").attr("offset", 1).attr("stop-color", R(0.12)).attr("stop-opacity", 0.06);
    const [X0, X1] = x.range();
    // time axis
    svg.append("line").attr("x1", X0).attr("x2", X1).attr("y1", yA1 + 0.5).attr("y2", yA1 + 0.5).attr("stroke", G2);
    d3.timeMonth.range(x.domain()[0], NOW, 3).forEach(d => svg.append("line").attr("x1", x(d)).attr("x2", x(d)).attr("y1", yA1).attr("y2", yA1 + (d.getMonth() ? 4 : 8)).attr("stroke", G2));
    [2025, 2026].forEach(yv => svg.append("text").attr("class", "ax").attr("x", x(new Date(yv, 0, 1))).attr("y", yA1 + 24).attr("text-anchor", "middle").text(yv));
    axTitles(svg, { x: "Date the facility crossed the threshold", xAt: [(X0 + X1) / 2, yA1 + 46], y: "Facilities, sized by computing power", yAt: [8, top, top + hB] });
    // the revocation, through both panels, numbered and explained in the key
    { const xr = x(EO[1]); svg.append("line").attr("x1", xr).attr("x2", xr).attr("y1", top + 6).attr("y2", yA1).attr("stroke", INK).attr("stroke-width", 0.9).attr("stroke-dasharray", "2 4").attr("opacity", 0.6); chartMark(svg, xr, top + 6, xr + 18, top - 14); }
    chartKey("#f2-key", "US reporting duty revoked, 20 January 2025.", "Facilities to the left of the line crossed the threshold while it applied; the nine in black reported. None to the right has had to.");
    // upper panel: the facilities
    this.dimg = svg.append("image").attr("x", X0).attr("y", top).attr("width", X1 - X0).attr("height", hB).attr("preserveAspectRatio", "none").style("pointer-events", "none");
    this.diso = svg.append("g").attr("transform", `translate(${X0},${top})`).attr("fill", "none").attr("stroke", R(0.75)).attr("stroke-opacity", 0.35).style("pointer-events", "none");
    this.glow = d3.selectAll([]);
    this.dots = svg.append("g").attr("class", "f2-dots").selectAll("circle").data(this.fs).join("circle").style("cursor", "pointer").attr("stroke-width", 1.4)
      .on("mousemove", (ev, d) => { this.focus(d.op); showTip(ev, `<b>${d.f.name}</b><div class="t-muted">${d.op} · ${d.f.country}</div>${trow("Crossed the threshold", d3.timeFormat("%-d %b %Y")(d.dt))}${trow("Computing power then", fmtH(d.h0) + " H100e")}${trow("Computing power today", fmtH(d.h1) + " H100e")}${trow("Reported to a government", d.rep ? "yes, until January 2025" : "no")}`); })
      .on("mouseleave", () => { this.focus(null); hideTip(); });
    this.labs = svg.append("g").style("pointer-events", "none");
    // readout where the slider meets the lower panel
    this.rd = svg.append("g").style("pointer-events", "none");
    this.rdDot = this.rd.attr("display", "none").append("circle").attr("r", 4.5).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 2);
    this.rdT = { attr() { return this; }, text() { return this; } };
    // the slider: a line through both panels, a date pill on top, the handle on the axis; drawn like Figure 9's
    const at = px => x.invert(Math.max(X0, Math.min(X1, px)));
    svg.insert("rect", ":first-child").attr("x", X0).attr("y", top).attr("width", X1 - X0).attr("height", yA1 - top).attr("fill", "transparent").style("cursor", "ew-resize").call(d3.drag().on("start drag", ev => this.count(at(ev.x))));
    const hd = (this.hd = svg.append("g").style("cursor", "ew-resize").style("touch-action", "none"));
    hd.append("rect").attr("x", -14).attr("y", top - 16).attr("width", 28).attr("height", yA1 - top + 32).attr("fill", "transparent");
    hd.append("line").attr("y1", top - 4).attr("y2", yA1).attr("stroke", INK).attr("stroke-width", 2);
    const kn = hd.append("g").attr("transform", `translate(0,${yA1})`); kn.append("circle").attr("r", 13).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 2); kn.append("path").attr("d", "M-8,0l4.5,-4.5v9zM8,0l-4.5,-4.5v9z").attr("fill", INK);
    this.pill = hd.append("g").attr("transform", `translate(0,${top - 16})`); this.pillR = this.pill.append("rect").attr("y", -13).attr("height", 26).attr("rx", 13).attr("fill", INK); this.pillT = this.pill.append("text").attr("class", "pill-t").attr("text-anchor", "middle").attr("dy", "0.34em").style("font-size", "12.5px");
    hd.call(d3.drag().on("start drag", ev => this.count(at(ev.x))));
    svg.attr("tabindex", 0).on("keydown", ev => { if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { ev.preventDefault(); this.count(d3.timeMonth.offset(this.t, ev.key === "ArrowRight" ? 1 : -1)); } });
    linkKey("#f2", "#f2-key", n => { const on = n != null; this.keyOn = on; this.dots.style("filter", d => on && d.rep ? "drop-shadow(0 0 3px rgba(173,23,89,.6))" : null).attr("opacity", d => on ? (d.rep ? 1 : 0.18) : (d.dt <= (this.t || NOW) ? 1 : 0.12)); });
    this.layout(false); this.count(this.t || NOW);
  },
  layout(anim) {
    const { x, cy, top, hB, narrow } = this, now = this.size === "now", rMax = narrow ? 20 : 34, hm = d3.max(this.fs, d => d.h1);
    const r = d => Math.max(2.5, Math.sqrt((now ? d.h1 : d.h0) / hm) * rMax);
    const ns = this.fs.map(d => ({ d, x: x(d.dt), y: cy, r: r(d) }));
    const sim = d3.forceSimulation(ns).force("x", d3.forceX(n => x(n.d.dt)).strength(0.9)).force("y", d3.forceY(cy).strength(0.07)).force("c", d3.forceCollide(n => n.r + 1.2).iterations(3)).stop();
    for (let k = 0; k < 260; k++) sim.tick();
    ns.forEach(n => { n.y = Math.max(top + n.r + 14, Math.min(top + hB - n.r - 6, n.y)); n.d.n = n; });
    const dur = anim && !reduceMotion ? 700 : 0, tr = q => dur ? q.transition().duration(dur).ease(d3.easeCubicInOut) : q;
    tr(this.glow).attr("cx", d => d.n.x).attr("cy", d => d.n.y).attr("r", d => d.n.r * 1.45);
    tr(this.dots).attr("cx", d => d.n.x).attr("cy", d => d.n.y).attr("r", d => d.n.r).attr("fill", d => d.rep ? INK : "rgba(255,255,255,0.5)").attr("stroke", d => d.rep ? "#fff" : R(0.85)).attr("stroke-width", d => d.rep ? 1.4 : 1.6);
    this._gmax = d3.max(this.grid(() => true)); this._sk = null; this.surf();
    this.labs.selectAll("*").remove();
    const short = n => n.replace(/^(OpenAI Stargate|Anthropic-Amazon|Meta|xAI|Google|Microsoft|AWS|Oracle) /, "");
    const show = () => this.fs.filter(d => d.n.r >= (narrow ? 17 : 25)).forEach(d => { const n = d.n, nm = short(d.f.name); if (nm.length * 6.2 > n.r * 2 - 6) return;
      const t = this.labs.append("text").attr("x", n.x).attr("y", n.y - 3).attr("text-anchor", "middle"); t.append("tspan").attr("class", "bub-n").text(nm); t.append("tspan").attr("class", "bub-v").attr("x", n.x).attr("dy", "1.25em").text(fmtH(now ? d.h1 : d.h0)); });
  },
  count(t) {
    const { x, ya } = this; t = new Date(Math.max(+x.domain()[0], Math.min(+NOW, +t))); this.t = t;
    const k = this.fs.filter(d => d.dt <= t).length, px = x(t), lbl = `◀  ${mdate(t)}  ▶`, pw = lbl.length * 7.4 + 28;
    this.hd.attr("transform", `translate(${px},0)`); const tk = mdate(t) + k; if (tk !== this._tk) { this._tk = tk; liveTitle("#f2-size-name", `Above the threshold by ${mdate(t)}`, `${k} facilities`); }
    this.pillR.attr("x", -pw / 2).attr("width", pw); this.pillT.attr("x", 0).text(lbl);
    // the computing power at the slider's date
    const i = d3.bisector(d => d.m).right(this.tot, t) - 1, d = this.tot[Math.max(0, i)], yy = ya(d.v), right = px < x.range()[1] - 150;
    this.rdDot.attr("cx", px).attr("cy", yy);
    this.rdT.attr("x", px + (right ? -10 : -10)).attr("y", Math.max(this.yA0 + 6, yy - 14)).attr("text-anchor", "end").text(`${fmtH(d.v)} H100e${d.r > 0 ? `, ${fmtH(d.r)} reporting` : ""}`);
    this.dots.attr("opacity", q => this.keyOn ? (q.rep ? 1 : 0.18) : q.dt <= t && (!this.op || q.op === this.op) ? 1 : 0.12); this.surf();
  },
  grid(keep) {
    const [X0, X1] = this.x.range(), cell = 3, gw = Math.ceil((X1 - X0) / cell), gh = Math.ceil(this.hB / cell), sig = (this.narrow ? 12 : 17) / cell, rad = Math.ceil(sig * 3), ker = d3.range(-rad, rad + 1).map(i => Math.exp(-(i * i) / (2 * sig * sig))), G = new Float32Array(gw * gh);
    this.fs.forEach(d => { if (!d.n || !keep(d)) return; const wt = d.n.r * d.n.r, cx = Math.round((d.n.x - X0) / cell), cy = Math.round((d.n.y - this.top) / cell);
      for (let dy = -rad; dy <= rad; dy++) { const yy = cy + dy; if (yy < 0 || yy >= gh) continue; for (let dx = -rad; dx <= rad; dx++) { const xx = cx + dx; if (xx < 0 || xx >= gw) continue; G[yy * gw + xx] += wt * ker[dy + rad] * ker[dx + rad]; } } });
    G.gw = gw; G.gh = gh; G.cell = cell; return G;
  },
  surf() {
    if (!this.dimg) return; const t = this.t || NOW, keep = d => d.dt <= t && (!this.op || d.op === this.op), key = this.fs.filter(keep).length + "|" + this.size + "|" + (this.op || "");
    if (key === this._sk) return; this._sk = key;
    const G = this.grid(keep), { gw, gh, cell } = G, gmax = this._gmax || 1, cv = document.createElement("canvas"); cv.width = gw; cv.height = gh; const ctx = cv.getContext("2d"), im = ctx.createImageData(gw, gh);
    for (let i = 0; i < G.length; i++) { const v = Math.pow(Math.min(1, G[i] / gmax), 0.6); if (v < 0.03) continue; const c = d3.rgb(R(0.03 + 0.5 * v)); im.data[i * 4] = c.r; im.data[i * 4 + 1] = c.g; im.data[i * 4 + 2] = c.b; im.data[i * 4 + 3] = Math.round(255 * Math.min(1, v * 1.8) * 0.75); }
    ctx.putImageData(im, 0, 0); this.dimg.attr("href", cv.toDataURL());
    const proj = d3.geoPath(d3.geoTransform({ point(px, py) { this.stream.point(px * cell, py * cell); } }));
    this.diso.selectAll("path").data(d3.contours().size([gw, gh]).thresholds(d3.range(1, 7).map(k => gmax * Math.pow(k / 7, 1.6)))(G)).join("path").attr("d", proj).attr("stroke-width", 0.8);
  },
  focus(op) { this.op = op; this.surf(); const t = this.t || NOW; this.dots.attr("opacity", d => d.dt <= t && (!op || d.op === op) ? 1 : 0.12); this.glow.attr("opacity", d => d.dt <= t && (!op || d.op === op) ? 1 : 0.08); },
};

/* ---------------- shared isometric drawing helpers for the illustrations ---------------- */
function isoKit(svg, s, ox, oy) {
  const P = (x, y, z = 0) => [ox + (x - y) * s * 0.866, oy + (x + y) * s * 0.5 - z * s], poly = pts => "M" + pts.map(p => P(...p).join(",")).join("L") + "Z";
  const defs = svg.append("defs"), uid = svg.attr("id");
  defs.append("filter").attr("id", uid + "-soft").attr("x", "-50%").attr("y", "-50%").attr("width", "200%").attr("height", "200%").append("feGaussianBlur").attr("stdDeviation", 3.5);
  const grad = (id, a, b, vertical = true) => { const g = defs.append("linearGradient").attr("id", uid + id).attr("x1", 0).attr("y1", 0).attr("x2", vertical ? 0 : 1).attr("y2", vertical ? 1 : 0); g.append("stop").attr("offset", "0%").attr("stop-color", a); g.append("stop").attr("offset", "100%").attr("stop-color", b); return `url(#${uid + id})`; };
  const box = (g, x, y, z, w, d, h, c, edge = "rgba(69,64,58,.18)") => { const q = g.append("g");
    q.append("path").attr("d", poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])).attr("fill", c[1]).attr("stroke", edge).attr("stroke-width", 0.4);
    q.append("path").attr("d", poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])).attr("fill", c[2]).attr("stroke", edge).attr("stroke-width", 0.4);
    q.append("path").attr("d", poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])).attr("fill", c[0]).attr("stroke", edge).attr("stroke-width", 0.5); return q; };
  const shadow = (g, x, y, w, d, op = 0.16) => g.append("path").attr("d", poly([[x + 0.3, y + 0.3, 0], [x + w + 0.7, y + 0.3, 0], [x + w + 0.7, y + d + 0.7, 0], [x + 0.3, y + d + 0.7, 0]])).attr("fill", "#45403a").attr("opacity", op).attr("filter", `url(#${uid}-soft)`);
  const line = (g, a, b, stroke, wdt, dash) => { const p = P(...a), q = P(...b); return g.append("path").attr("d", `M${p[0]},${p[1]}L${q[0]},${q[1]}`).attr("stroke", stroke).attr("stroke-width", wdt).attr("stroke-linecap", "round").attr("fill", "none").attr("stroke-dasharray", dash || null); };
  return { P, poly, box, shadow, line, grad };
}
/* numbered markers on an illustration, keyed to a list beneath it; hovering either isolates the part */
function partsKey(svg, listSel, items, focus) {
  const g = svg.append("g");
  const marks = items.map((it, i) => { const q = g.append("g").attr("class", "pmark").attr("transform", `translate(${it.at[0]},${it.at[1]})`).style("cursor", "pointer");
    if (it.to) q.append("path").attr("d", `M0,0L${it.to[0]},${it.to[1]}`).attr("stroke", "#8a8279").attr("stroke-width", 0.9).attr("fill", "none");
    const b = q.append("g").attr("transform", `translate(${it.to ? it.to[0] : 0},${it.to ? it.to[1] : 0})`);
    b.append("circle").attr("r", 10.5).attr("fill", INK).attr("stroke", "#fff").attr("stroke-width", 2);
    b.append("text").attr("class", "pmark-t").attr("text-anchor", "middle").attr("dy", "0.35em").text(i + 1);
    if (it.to) q.append("circle").attr("r", 3).attr("fill", INK).attr("stroke", "#fff").attr("stroke-width", 1.2);
    return q; });
  const li = d3.select(listSel).html("").selectAll("li").data(items).join("li").html((it, i) => `<span class="pk-n">${i + 1}</span><span><b>${it.head}</b> ${it.body}</span>`);
  const set = k => { marks.forEach((q, i) => q.attr("opacity", k == null || items[i].key === k ? 1 : 0.25)); li.classed("on", it => k != null && it.key === k).classed("dim", it => k != null && it.key !== k); focus(k); };
  marks.forEach(q => q.style("cursor", "default")); li.style("cursor", "default");
  return set;
}
// page palette for illustrations: warm greys with the crimson accent
const WG = { w0: "#fbf9f6", w1: "#f3efe9", w2: "#e7e1d8", w3: "#d6cec3", w4: "#c2b9ad", w5: "#a39a8f", w6: "#8a8279", w7: "#6b645c", w8: "#55504a" };

/* ================================================================
   Illustration: anatomy of a cluster, with one server pulled out in a
   detail view. Numbered markers are keyed to the list beneath; hover
   either to isolate a component.
   ================================================================ */
const CLU = {
  init() { responsive("#cluster-wrap", w => this.draw(w)); },
  draw(W) {
    const VW = 1040, VH = 600, svg = d3.select("#cluster").attr("viewBox", `0 0 ${VW} ${VH}`).attr("width", W).attr("height", W * VH / VW); svg.selectAll("*").remove();
    const K = isoKit(svg, 12.5, 400, 110), { P, poly, box, shadow, line } = K, g = svg.append("g"), parts = {};
    const part = key => parts[key] || (parts[key] = g.append("g").attr("data-k", key));
    const rackFront = K.grad("rf", WG.w5, WG.w7), rackSide = K.grad("rs", WG.w6, WG.w8);
    const NR = 5, NC = 12, RX = 2.4, RY = 4.2, X0 = 3, Y0 = 2.6;
    // hall shell: tiled floor, two cut walls, pilasters
    const shell = part("shell");
    shell.append("path").attr("d", poly([[1, 1, -0.9], [37, 1, -0.9], [37, 28, -0.9], [1, 28, -0.9]])).attr("fill", "#45403a").attr("opacity", 0.12).attr("filter", `url(#${svg.attr("id")}-soft)`);
    shell.append("path").attr("d", poly([[0, 0, 0], [35, 0, 0], [35, 25, 0], [0, 25, 0]])).attr("fill", WG.w1);
    for (let i = 1; i < 35; i++) line(shell, [i, 0, 0], [i, 25, 0], i % 2 ? "#ece6de" : "#e6dfd6", 0.5);
    for (let j = 1; j < 25; j++) line(shell, [0, j, 0], [35, j, 0], j % 2 ? "#ece6de" : "#e6dfd6", 0.5);
    // perforated tiles in the cold aisles, where chilled air rises to the rack fronts
    [1, 3].forEach(r => { const y1 = Y0 + r * RY + 1.5, y2 = Y0 + (r + 1) * RY; for (let c = 0; c < NC; c++) { const x = X0 + c * RX + 0.1;
      shell.append("path").attr("d", poly([[x, y1 + 0.35, 0], [x + 1.6, y1 + 0.35, 0], [x + 1.6, y2 - 0.35, 0], [x, y2 - 0.35, 0]])).attr("fill", "#fff").attr("stroke", WG.w3).attr("stroke-width", 0.5);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const p = P(x + 0.25 + a * 0.37, y1 + 0.55 + b * (y2 - y1 - 1.1) / 3, 0); shell.append("circle").attr("cx", p[0]).attr("cy", p[1]).attr("r", 0.7).attr("fill", WG.w4); } } });
    shell.append("path").attr("d", poly([[0, 25, 0], [35, 25, 0], [35, 25, -0.8], [0, 25, -0.8]])).attr("fill", WG.w3);
    shell.append("path").attr("d", poly([[35, 0, 0], [35, 25, 0], [35, 25, -0.8], [35, 0, -0.8]])).attr("fill", WG.w4);
    shell.append("path").attr("d", poly([[0, 0, 0], [35, 0, 0], [35, 0, 8], [0, 0, 8]])).attr("fill", WG.w0).attr("stroke", WG.w2);
    shell.append("path").attr("d", poly([[0, 0, 0], [0, 25, 0], [0, 25, 8], [0, 0, 8]])).attr("fill", "#f0ebe4").attr("stroke", WG.w2);
    for (let i = 5; i < 35; i += 5) line(shell, [i, 0, 8], [i, 0, 0], WG.w2, 1);
    for (let j = 5; j < 25; j += 5) line(shell, [0, j, 8], [0, j, 0], WG.w2, 1);
    // fire-suppression mains along the ceiling
    for (let j = 4; j < 25; j += 7) { line(shell, [0.2, j, 7.4], [34.5, j, 7.4], WG.w4, 1); for (let i = 3; i < 34; i += 4) { const p = P(i, j, 7.4); shell.append("path").attr("d", `M${p[0]},${p[1]}v4`).attr("stroke", WG.w4).attr("stroke-width", 1); } }
    // power: overhead busways along each row, PDUs at row ends, substation outside
    const power = part("power");
    for (let r = 0; r < NR; r++) { const y = Y0 + r * RY - 0.35; line(power, [X0 - 0.6, y, 6.0], [X0 + NC * RX + 0.2, y, 6.0], WG.w4, 3.2); for (let c = 0; c < NC; c++) line(power, [X0 + c * RX + 1.4, y, 6.0], [X0 + c * RX + 1.4, y + 0.35, 4.8], WG.w5, 0.8); }
    // racks: shadows, cabinets, server faces with crimson status lights
    const racks = part("racks");
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) shadow(racks, X0 + c * RX, Y0 + r * RY, 1.85, 1.5);
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const x = X0 + c * RX, y = Y0 + r * RY, q = racks.append("g"), yf = y + 1.5;
      if (c === 0) { const sx = X0 - 1.75; const sq = racks.insert("g", () => q.node()); shadow(sq, sx, y, 1.4, 1.5); box(sq, sx, y, 0, 1.4, 1.5, 4.8, [WG.w4, "#3a3632", "#2a2724"]);
        for (let u = 0; u < 12; u++) for (let k = 0; k < 5; k++) { const c0 = P(sx + 0.2 + k * 0.25, yf, 0.35 + u * 0.36); sq.append("circle").attr("cx", c0[0]).attr("cy", c0[1]).attr("r", 0.6).attr("fill", (u * 5 + k + r) % 7 === 0 ? R(0.5) : (u + k) % 3 ? "#cfc8bf" : "#fff"); } }
      box(q, x, y, 0, 1.85, 1.5, 4.8, [WG.w3, rackFront, rackSide]);
      for (let u = 0; u < 4; u++) { const z0 = 0.22 + u * 0.95;
        q.append("path").attr("d", poly([[x + 0.13, yf, z0], [x + 1.56, yf, z0], [x + 1.56, yf, z0 + 0.86], [x + 0.13, yf, z0 + 0.86]])).attr("fill", WG.w7).attr("stroke", WG.w8).attr("stroke-width", 0.4);
        for (let f = 0; f < 4; f++) { const c0 = P(x + 0.45 + f * 0.31, yf, z0 + 0.5); q.append("circle").attr("cx", c0[0]).attr("cy", c0[1]).attr("r", 1.2).attr("fill", WG.w5).attr("stroke", WG.w8).attr("stroke-width", 0.3); }
        const l0 = P(x + 0.24, yf, z0 + 0.2); q.append("circle").attr("cx", l0[0]).attr("cy", l0[1]).attr("r", 0.8).attr("fill", (u + c + r) % 5 === 0 ? "#fff" : R(0.5)); }
      for (let k = 0; k < 2; k++) { const z0 = 4.12 + k * 0.28; line(q, [x + 0.15, yf, z0], [x + 1.5, yf, z0], "#2a2724", 2.6);
        for (let pp = 0; pp < 6; pp++) { const c0 = P(x + 0.3 + pp * 0.22, yf, z0); q.append("circle").attr("cx", c0[0]).attr("cy", c0[1]).attr("r", 0.5).attr("fill", (pp + k + r + c) % 3 ? R(0.35) : "#fff"); } }
      const a1 = P(x + 1.62, y + 1.5, 0.3), a2 = P(x + 1.62, y + 1.5, 4.5); q.append("line").attr("x1", a1[0]).attr("y1", a1[1]).attr("x2", a2[0]).attr("y2", a2[1]).attr("stroke", R(0.45)).attr("stroke-width", 1.6).attr("stroke-linecap", "round").attr("opacity", 0.85); }
    // hot-aisle containment: translucent panels capping the aisle behind each pair of rows
    const cool = part("cool");
    for (let r = 0; r < NR - 1; r += 2) { const y1 = Y0 + r * RY + 1.5, y2 = Y0 + (r + 1) * RY;
      cool.append("path").attr("d", poly([[X0, y1, 4.8], [X0 + NC * RX - 0.55, y1, 4.8], [X0 + NC * RX - 0.55, y2, 4.8], [X0, y2, 4.8]])).attr("fill", R(0.12)).attr("opacity", 0.55).attr("stroke", R(0.35)).attr("stroke-width", 0.6);
      for (let c = 1; c < NC; c++) line(cool, [X0 + c * RX - 0.27, y1, 4.8], [X0 + c * RX - 0.27, y2, 4.8], R(0.3), 0.5);
      cool.append("path").attr("d", poly([[X0 + NC * RX - 0.55, y1, 0], [X0 + NC * RX - 0.55, y2, 0], [X0 + NC * RX - 0.55, y2, 4.8], [X0 + NC * RX - 0.55, y1, 4.8]])).attr("fill", R(0.1)).attr("opacity", 0.5).attr("stroke", R(0.35)).attr("stroke-width", 0.6); }
    for (let r = 0; r < NR; r++) { const y = Y0 + r * RY + 1.85; line(cool, [X0 - 0.2, y, 0.1], [X0 + NC * RX + 0.6, y, 0.1], R(0.55), 2); box(cool, X0 + NC * RX + 0.6, y - 1, 0, 1.1, 1.5, 2.4, [WG.w1, WG.w3, WG.w4]); }
    line(cool, [X0 + NC * RX + 1.2, Y0 + 1.85, 0.1], [X0 + NC * RX + 1.2, Y0 + (NR - 1) * RY + 1.85, 0.1], R(0.55), 3.2);
    line(cool, [X0 + NC * RX + 1.2, Y0 + 1.85, 0.1], [37.5, Y0 + 1.85, 0.1], R(0.55), 3.2);
    for (let i = 0; i < 4; i++) { shadow(cool, 37.5, 1.5 + i * 3.2, 2.8, 2.6, 0.12); box(cool, 37.5, 1.5 + i * 3.2, 0, 2.8, 2.6, 1.7, [WG.w0, WG.w2, WG.w3]); [0.9, 2].forEach(dx => { const c = P(37.5 + dx, 2.8 + i * 3.2, 1.7); cool.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 7).attr("ry", 4).attr("fill", WG.w4); cool.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 2).attr("ry", 1.2).attr("fill", WG.w6); }); }
    const fence = (a, b) => { line(power, [a[0], a[1], 0.95], [b[0], b[1], 0.95], WG.w5, 0.7); line(power, [a[0], a[1], 0.45], [b[0], b[1], 0.45], WG.w4, 0.5);
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; line(power, [x, y, 0], [x, y, 0.95], WG.w5, 0.6); } };
    fence([37.2, 15], [40.5, 15]); fence([37.2, 15], [37.2, 23.9]);
    for (let i = 0; i < 3; i++) { shadow(power, 37.8, 15.5 + i * 2.8, 2.1, 2, 0.14); box(power, 37.8, 15.5 + i * 2.8, 0, 2.1, 2, 1.7, [R(0.3), R(0.52), R(0.68)]); const f = P(38.85, 16.5 + i * 2.8, 1.7); for (let k = -2; k <= 2; k++) power.append("line").attr("x1", f[0] + k * 3).attr("x2", f[0] + k * 3).attr("y1", f[1] - 4).attr("y2", f[1] + 4).attr("stroke", R(0.2)).attr("stroke-width", 0.8); }
    fence([40.5, 15], [40.5, 23.9]); fence([37.2, 23.9], [40.5, 23.9]);
    const t0 = P(40.8, 25, 0), t1 = P(40.8, 25, 5.4); power.append("path").attr("d", `M${t0[0] - 7},${t0[1]}L${t1[0]},${t1[1]}L${t0[0] + 7},${t0[1]}M${t1[0] - 9},${t1[1] + 8}H${t1[0] + 9}M${t1[0] - 6},${t1[1] + 16}H${t1[0] + 6}`).attr("stroke", WG.w6).attr("fill", "none");
    [-8, 8].forEach(dx => power.append("path").attr("d", `M${t1[0] + dx},${t1[1] + 8}Q${t1[0] + dx + 40},${t1[1] + 46} ${t1[0] + dx + 92},${t1[1] + 80}`).attr("stroke", WG.w5).attr("fill", "none").attr("stroke-width", 0.8));
    cool.selectAll("path").filter(function () { return this.getAttribute("stroke") === R(0.55); }).classed("flow", true);
    [1, 3].forEach(r => { const y1 = Y0 + r * RY + 1.6, y2 = Y0 + (r + 1) * RY - 0.2; for (let c = 0; c < NC; c++) for (let k = 0; k < 2; k++) { const h = P(X0 + c * RX + 0.5 + k * 0.8, y1 + (y2 - y1) * (0.3 + k * 0.4), 0.3);
      cool.append("path").attr("class", "cold").attr("d", `M${h[0] - 3},${h[1] + 2}L${h[0]},${h[1] - 1.5}L${h[0] + 3},${h[1] + 2}`).attr("stroke", "#7fa9be").attr("stroke-width", 1.2).attr("fill", "none").attr("stroke-linecap", "round").style("animation-delay", `${-((c * 0.41 + k * 0.9 + r * 0.2) % 2.2).toFixed(2)}s`); } });
    [0, 2].forEach(r => { const ym = Y0 + r * RY + 2.85; for (let c = 0; c < NC; c++) for (let k = 0; k < 2; k++) { const h = P(X0 + c * RX + 0.6 + k * 0.9, ym + (k ? 0.5 : -0.5), 5.25);
      cool.append("path").attr("class", "heat").attr("d", `M${h[0] - 3},${h[1]}q1.5,-2.4 3,0t3,0`).attr("stroke", R(0.45)).attr("stroke-width", 0.9).attr("fill", "none").style("animation-delay", `${-((c * 0.53 + k * 1.1 + r * 0.3) % 2.6).toFixed(2)}s`); } });
    power.selectAll("path").filter(function () { return this.getAttribute("stroke") === WG.w5 && +this.getAttribute("stroke-width") < 1; }).classed("flow flow-p", true);
    // network: overhead fabric trays with cable drops to every rack, joined at a spine
    const net = part("net");
    for (let r = 0; r < NR; r++) { const y = Y0 + r * RY + 0.75; line(net, [X0 - 0.4, y, 6.6], [X0 + NC * RX + 0.4, y, 6.6], INK, 2.4);
      for (let c = 0; c < NC; c++) { const p = P(X0 + c * RX + 0.92, y, 6.6), q2 = P(X0 + c * RX + 0.92, y, 4.8); net.append("path").attr("d", `M${p[0]},${p[1]}C${p[0] + 3},${(p[1] + q2[1]) / 2} ${q2[0] - 3},${(p[1] + q2[1]) / 2} ${q2[0]},${q2[1]}`).attr("stroke", INK).attr("stroke-width", 0.8).attr("fill", "none"); }
      line(net, [X0 + NC * RX + 0.4, y, 6.6], [X0 + NC * RX + 1.8, y, 6.6], INK, 2.4); }
    line(net, [X0 + NC * RX + 1.8, Y0 + 0.75, 6.6], [X0 + NC * RX + 1.8, Y0 + (NR - 1) * RY + 0.75, 6.6], INK, 4);
    for (let r = 0; r < NR; r++) { const y = Y0 + r * RY + 0.75; line(net, [X0 - 1.05, y, 4.8], [X0 - 1.05, y, 6.6], INK, 1.6); line(net, [X0 - 1.05, y, 6.6], [X0 - 0.4, y, 6.6], INK, 2.4);
      [0, 1].forEach(k => line(net, k ? [X0 + NC * RX + 1.8, y, 6.6] : [X0 - 1.05, y, 6.6], k ? [X0 - 1.05, y, 6.6] : [X0 + NC * RX + 1.8, y, 6.6], R(0.62), 3.2).classed("pkt", true).style("animation-delay", `${-(r * 0.37 + k * 0.8).toFixed(2)}s`).style("animation-duration", `${1.5 + k * 0.4}s`)); }
    line(net, [X0 + NC * RX + 1.8, Y0 + 0.75, 6.6], [X0 + NC * RX + 1.8, Y0 + (NR - 1) * RY + 0.75, 6.6], R(0.62), 3.6).classed("pkt", true);
    // diesel generators and a fuel tank beyond the chillers, drawn in front of them
    const gen = part("power_gen");
    for (let i = 0; i < 3; i++) { const y = 2 + i * 2.9; shadow(gen, 41.3, y, 1.9, 2.3, 0.14); box(gen, 41.3, y, 0, 1.9, 2.3, 1.5, [WG.w2, WG.w4, WG.w5]);
      for (let k = 0; k < 4; k++) line(gen, [41.3 + 1.9, y + 0.35 + k * 0.5, 0.35], [41.3 + 1.9, y + 0.35 + k * 0.5, 1.15], WG.w6, 0.8);
      const a = P(41.8, y + 0.6, 1.5), b = P(41.8, y + 0.6, 2.6); gen.append("line").attr("x1", a[0]).attr("y1", a[1]).attr("x2", b[0]).attr("y2", b[1]).attr("stroke", WG.w7).attr("stroke-width", 2.6).attr("stroke-linecap", "round"); }
    { const c = P(42.2, 11.6, 0), r = 1.1 * 12.5; gen.append("ellipse").attr("cx", c[0]).attr("cy", c[1] - 9).attr("rx", r).attr("ry", r * 0.5).attr("fill", WG.w4); gen.append("rect").attr("x", c[0] - r).attr("y", c[1] - 22).attr("width", 2 * r).attr("height", 13).attr("fill", WG.w3); gen.append("ellipse").attr("cx", c[0]).attr("cy", c[1] - 22).attr("rx", r).attr("ry", r * 0.5).attr("fill", WG.w1).attr("stroke", WG.w4).attr("stroke-width", 0.6); }
    // light strips over every aisle
    const lights = part("shell_l");
    for (let r = 0; r <= NR; r++) { const y = r < NR ? Y0 + r * RY - 1.35 : Y0 + NR * RY - 1.2; line(lights, [X0 - 0.3, y, 7.7], [X0 + NC * RX, y, 7.7], "#fff", 2.4); line(lights, [X0 - 0.3, y, 7.62], [X0 + NC * RX, y, 7.62], WG.w4, 0.5); }
    // the slab cut open along the front edge: coolant pipes and cable conduits beneath the floor
    for (let x = 1.2; x < 34.5; x += 1.15) { const c = P(x, 25, -0.42), cool = Math.round(x / 1.15) % 3 === 0; lights.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", cool ? 2.3 : 1.5).attr("fill", cool ? R(0.5) : WG.w6).attr("stroke", "#fff").attr("stroke-width", 0.5); }
    // two people in the front aisle, for scale (about 1.75 m against 2.2 m racks)
    const front = g.append("g"), skin = "#d8bfa6", person = (x, y, flip, shirt, pose) => { const pp = P(x, y, 0), q = front.append("g").attr("transform", `translate(${pp[0]},${pp[1]}) scale(${flip ? -1 : 1},1)`);
      q.append("ellipse").attr("cx", 2).attr("cy", 0.5).attr("rx", 9).attr("ry", 2.6).attr("fill", "#45403a").attr("opacity", 0.18);
      q.append("path").attr("d", pose ? "M-4.2,0L-3.4,-22.5L-0.5,-22.5L-0.9,0Z" : "M-5.5,-0.4L-3.4,-22.5L-0.5,-22.5L-2.6,0Z").attr("fill", WG.w8);
      q.append("path").attr("d", pose ? "M0.9,0L0.5,-22.5L3.4,-22.5L4.2,0Z" : "M1.6,0L0.5,-22.5L3.4,-22.5L5.4,-0.6Z").attr("fill", "#4a4540");
      q.append("path").attr("d", "M-5.6,0.3h4.6v-1.8h-4zM0.9,0.3h4.8l-0.4,-1.8h-4.2z").attr("fill", "#2f2b27");
      q.append("path").attr("d", "M-4.9,-21.5C-5.6,-28 -5.8,-33.5 -4.6,-37.4Q0,-39.2 4.6,-37.4C5.8,-33.5 5.6,-28 4.9,-21.5Z").attr("fill", shirt);
      q.append("path").attr("d", pose ? "M-4.4,-36.6L-6.6,-29L-3.2,-25.6L-2.4,-27L-4.4,-29.6L-2.9,-34Z" : "M-4.4,-36.6L-6.4,-24.4L-4.9,-23.8L-3.1,-33.6Z").attr("fill", d3.color(shirt).darker(0.35));
      q.append("path").attr("d", pose ? "M4.4,-36.6L6.6,-29L3.2,-25.6L2.4,-27L4.4,-29.6L2.9,-34Z" : "M4.4,-36.6L6.7,-25L5.2,-24.3L3.1,-33.6Z").attr("fill", d3.color(shirt).darker(0.35));
      if (pose) q.append("rect").attr("x", -3.6).attr("y", -30.2).attr("width", 7.2).attr("height", 5).attr("rx", 0.8).attr("fill", "#2f2b27").attr("transform", "rotate(-12,0,-27.7)");
      q.append("rect").attr("x", -1.1).attr("y", -40).attr("width", 2.2).attr("height", 3).attr("fill", skin);
      q.append("ellipse").attr("cx", 0.3).attr("cy", -43.4).attr("rx", 3.3).attr("ry", 3.9).attr("fill", skin);
      q.append("path").attr("d", "M-3.1,-43.6C-3.6,-48 3.8,-48.6 3.7,-43.8C3,-45.6 -1.2,-46.2 -3.1,-43.6Z").attr("fill", "#3b342e"); };
    person(10, 23.4, false, WG.w6, true); person(24, 23.2, true, R(0.55), false);
    // detail view: one server, drawn from above
    const srv = part("server"), cx = 170, cy = 472, rr = 104, src = P(X0 + 1 * RX + 0.9, Y0 + 4 * RY + 1.5, 2.5);
    srv.append("circle").attr("cx", src[0]).attr("cy", src[1]).attr("r", 7).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4);
    const ang = Math.atan2(src[1] - cy, src[0] - cx); srv.append("path").attr("d", `M${src[0] - 7 * Math.cos(ang)},${src[1] - 7 * Math.sin(ang)}L${cx + rr * Math.cos(ang)},${cy + rr * Math.sin(ang)}`).attr("stroke", INK).attr("stroke-dasharray", "3 3");
    svg.select("defs").append("clipPath").attr("id", "srv-clip").append("circle").attr("cx", cx).attr("cy", cy).attr("r", rr);
    srv.append("circle").attr("cx", cx).attr("cy", cy).attr("r", rr + 3).attr("fill", "#fff");
    const iv = srv.append("g").attr("clip-path", "url(#srv-clip)").append("g").attr("transform", `translate(${cx},${cy})`);
    iv.append("rect").attr("x", -rr).attr("y", -rr).attr("width", 2 * rr).attr("height", 2 * rr).attr("fill", WG.w1);
    iv.append("rect").attr("x", -92).attr("y", -66).attr("width", 184).attr("height", 132).attr("rx", 4).attr("fill", WG.w7);
    for (let i = 0; i < 9; i++) iv.append("line").attr("x1", -88 + i * 22).attr("x2", -88 + i * 22).attr("y1", -62).attr("y2", 62).attr("stroke", WG.w6).attr("stroke-width", 0.6);
    const gx = [-80, -46, -12, 22], gy = [-56, 20];
    gy.forEach(y => gx.forEach(x => { iv.append("rect").attr("x", x).attr("y", y).attr("width", 28).attr("height", 30).attr("rx", 2).attr("fill", WG.w2).attr("stroke", WG.w4);
      for (let f = 0; f < 6; f++) iv.append("line").attr("x1", x + 3).attr("x2", x + 25).attr("y1", y + 4 + f * 4.4).attr("y2", y + 4 + f * 4.4).attr("stroke", WG.w4).attr("stroke-width", 0.8);
      iv.append("rect").attr("x", x + 8).attr("y", y + 9).attr("width", 12).attr("height", 12).attr("fill", R(0.62)); }));
    gy.forEach(y => iv.append("path").attr("d", `M-88,${y + 15}H${gx[3] + 28}`).attr("stroke", R(0.45)).attr("stroke-width", 2.4).attr("fill", "none").attr("stroke-linecap", "round"));
    [-72, -38, -4, 30].forEach(x => iv.append("rect").attr("x", x).attr("y", -14).attr("width", 13).attr("height", 22).attr("rx", 1.5).attr("fill", INK));
    [[58, -50], [58, 14]].forEach(([x, y]) => { iv.append("rect").attr("x", x).attr("y", y).attr("width", 26).attr("height", 26).attr("rx", 2).attr("fill", WG.w4); for (let k = 0; k < 4; k++) iv.append("rect").attr("x", x - 1 + k * 7.5).attr("y", y + 30).attr("width", 4).attr("height", 14).attr("fill", WG.w3); });
    srv.append("circle").attr("cx", cx).attr("cy", cy).attr("r", rr).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.5);
    const evO = part("elev"), ex = 22, ey = 18, ew = 84, eh = 236, U = 220 / 42, rk = P(X0 + 0.92, Y0 + 4 * RY + 1.5, 2.4), ek = 0.82, etx = 24.5, ety = 25.8, eT = (x, y) => [etx + ek * x, ety + ek * y];
    evO.append("circle").attr("cx", rk[0]).attr("cy", rk[1]).attr("r", 7).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4);
    { const st = eT(ex + ew + 8, ey + eh - 40), a = Math.atan2(rk[1] - st[1], rk[0] - st[0]); evO.append("path").attr("d", `M${st[0]},${st[1]}L${rk[0] - 7 * Math.cos(a)},${rk[1] - 7 * Math.sin(a)}`).attr("stroke", INK).attr("stroke-dasharray", "3 3"); }
    const ev = evO.append("g").attr("transform", `translate(${etx},${ety}) scale(${ek})`);
    ev.append("rect").attr("x", ex - 8).attr("y", ey - 8).attr("width", ew + 16).attr("height", eh + 16).attr("rx", 8).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 1.5);
    ev.append("rect").attr("x", ex).attr("y", ey).attr("width", ew).attr("height", eh).attr("rx", 3).attr("fill", WG.w8);
    ev.append("rect").attr("x", ex + 10).attr("y", ey + 8).attr("width", 64).attr("height", 220).attr("fill", "#2f2b27");
    [ex + 3, ex + 76].forEach(px => { ev.append("rect").attr("x", px).attr("y", ey + 8).attr("width", 5).attr("height", 220).attr("rx", 1.5).attr("fill", R(0.55));
      for (let k = 0; k < 24; k++) ev.append("rect").attr("x", px + 1.3).attr("y", ey + 12 + k * 9).attr("width", 2.4).attr("height", 3).attr("rx", 0.6).attr("fill", "#fff").attr("opacity", 0.85); });
    let eu = 0; const slot = (n, draw) => { const y = ey + 8 + eu * U, h = n * U; eu += n; draw(ex + 10, y, 64, h); };
    slot(1, (x, y, w, h) => { ev.append("rect").attr("x", x + 1).attr("y", y + 0.5).attr("width", w - 2).attr("height", h - 1).attr("fill", WG.w5); for (let k = 0; k < 16; k++) ev.append("rect").attr("x", x + 4 + k * 3.6).attr("y", y + 1.6).attr("width", 2).attr("height", 2).attr("fill", "#2f2b27"); });
    [0, 1].forEach(j => slot(1, (x, y, w, h) => { ev.append("rect").attr("x", x + 1).attr("y", y + 0.5).attr("width", w - 2).attr("height", h - 1).attr("fill", "#1d1b19"); for (let k = 0; k < 16; k++) ev.append("rect").attr("x", x + 4 + k * 3.6).attr("y", y + 1.4).attr("width", 2.2).attr("height", 2.4).attr("fill", (k + j) % 4 ? R(0.45) : "#fff"); }));
    slot(1, (x, y, w, h) => { ev.append("rect").attr("x", x + 1).attr("y", y + 0.5).attr("width", w - 2).attr("height", h - 1).attr("fill", WG.w6); for (let k = 0; k < 8; k++) ev.append("circle").attr("cx", x + 6 + k * 4).attr("cy", y + h / 2).attr("r", 0.9).attr("fill", k % 3 ? WG.w3 : "#fff"); });
    slot(2, (x, y, w, h) => { ev.append("rect").attr("x", x + 1).attr("y", y + 0.5).attr("width", w - 2).attr("height", h - 1).attr("fill", WG.w7); for (let k = 0; k < 10; k++) ev.append("line").attr("x1", x + 4 + k * 6).attr("x2", x + 4 + k * 6).attr("y1", y + 2).attr("y2", y + h - 2).attr("stroke", WG.w6).attr("stroke-width", 0.6); });
    for (let d = 0; d < 4; d++) slot(8, (x, y, w, h) => { ev.append("rect").attr("x", x + 1).attr("y", y + 0.8).attr("width", w - 2).attr("height", h - 1.6).attr("rx", 1.5).attr("fill", WG.w6);
      ev.append("rect").attr("x", x + 3).attr("y", y + 3).attr("width", w - 6).attr("height", h - 16).attr("rx", 1).attr("fill", WG.w7);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 9; b++) ev.append("circle").attr("cx", x + 7.5 + b * 6.1 + (a % 2) * 3).attr("cy", y + 7.5 + a * 7.6).attr("r", 2.4).attr("fill", "#3d3935").attr("stroke", WG.w5).attr("stroke-width", 0.4);
      for (let k = 0; k < 8; k++) { ev.append("rect").attr("x", x + 3 + k * 6.6).attr("y", y + h - 11).attr("width", 5.6).attr("height", 8).attr("rx", 0.8).attr("fill", WG.w4); ev.append("circle").attr("cx", x + 5.8 + k * 6.6).attr("cy", y + h - 9.2).attr("r", 0.8).attr("fill", (k + d) % 3 ? R(0.5) : "#fff"); }
      ev.append("circle").attr("cx", x + w - 6).attr("cy", y + h - 7).attr("r", 2).attr("fill", R(0.62)).attr("stroke", "#fff").attr("stroke-width", 0.6); });
    slot(4, (x, y, w, h) => { for (let k = 0; k < 3; k++) ev.append("path").attr("d", `M${x + 4},${y + 4 + k * 5}Q${x + w / 2},${y + 9 + k * 5} ${x + w - 4},${y + 4 + k * 5}`).attr("stroke", k === 1 ? R(0.4) : WG.w5).attr("stroke-width", 1.4).attr("fill", "none"); });
    const focus = k => Object.entries(parts).forEach(([kk, el]) => { const on = k != null && kk.split("_")[0] === k; el.style("filter", on && kk !== "server" && kk !== "elev" ? "drop-shadow(0 0 2.5px rgba(173,23,89,.55))" : null); el.transition().duration(reduceMotion ? 0 : 250).attr("opacity", k == null || on ? 1 : kk.startsWith("shell") ? 0.85 : 0.42); });
    const set = partsKey(svg, "#cluster-parts", [
      { key: "racks", at: P(X0 + 0.9, Y0, 4.8), to: [-34, -44], head: "Accelerator racks.", body: "Sixty racks of four eight-accelerator servers, about 2,000 chips, with a spine-switch rack closing each row. A cluster at the former threshold needs some 25 halls like this." },
      { key: "elev", at: eT(ex + ew + 6, ey - 6), head: "One rack.", body: "Four DGX H100 servers, each eight chips in eight units of rack space, under two leaf switches, with power strips down both sides: about 41 kW in a 42-unit cabinet, several times an ordinary server rack." },
      { key: "net", at: P(X0 + 14, Y0 + 0.75, 6.6), to: [14, -54], head: "Network fabric.", body: "Overhead trays carry fibre to every rack, at 400 Gb/s per accelerator, so all of them can train one model. The former rule counted only clusters on such a network." },
      { key: "cool", at: P(39, 2, 1.7), to: [44, -44], head: "Cooling.", body: "Chilled air rises through perforated tiles; heat leaves through contained hot aisles, and liquid loops carry it through distribution units to chillers outside." },
      { key: "power", at: P(38.9, 18.3, 1.7), to: [52, 36], head: "Power.", body: "Busways feed each row from a fenced on-site substation, with diesel generators and a fuel tank for outages. Each server draws up to 10.2 kW, so a rack of four takes about 40 kW and this hall about 2.5 MW; 50,000 H100s draw on the order of 60 MW." },
      { key: "server", at: [cx + 76, cy - 76], head: "One server.", body: "Eight H100s under cold plates, joined by four NVSwitch chips, with two host processors and their memory." }], focus);
    this.set = set; this.keys = ["racks", "elev", "net", "cool", "power", "server"]; this.cur = null;
    // the cluster the former threshold described: about 50,000 H100s in 25 halls like this one. Zooming out shrinks this hall into
    // the middle of a campus, and the other 24 rise around it, ring by ring
    const marks = d3.select(svg.node().lastChild), s2 = 2.9, ox2 = 457, oy2 = 48, P2 = (x, y, z = 0) => [ox2 + (x - y) * s2 * 0.866, oy2 + (x + y) * s2 * 0.5 - z * s2], poly2 = pts => "M" + pts.map(q => P2(...q).join(",")).join("L") + "Z";
    const campus = svg.insert("g", () => g.node()).style("pointer-events", "none"), HC = 12, GX = 41, GY = 31, HH = 8, startT = this.mode === "campus" ? 1 : 0; this.T = null;
    const pad = campus.append("g");
    pad.append("path").attr("d", poly2([[-6, -6, -0.6], [208, -6, -0.6], [208, 158, -0.6], [-6, 158, -0.6]])).attr("fill", "#45403a").attr("opacity", 0.1).attr("filter", `url(#${svg.attr("id")}-soft)`);
    pad.append("path").attr("d", poly2([[-8, -8, 0], [205, -8, 0], [205, 155, 0], [-8, 155, 0]])).attr("fill", WG.w1).attr("stroke", WG.w3).attr("stroke-width", 0.8);
    for (let k = 1; k < 5; k++) pad.append("path").attr("d", `M${P2(k * GX - 3, -8)}L${P2(k * GX - 3, 155)}M${P2(-8, k * GY - 3)}L${P2(205, k * GY - 3)}`).attr("stroke", "#fff").attr("stroke-width", 2.2);
    // the substation that would feed it, about 60 MW, in a fenced yard beside the site
    pad.append("path").attr("d", poly2([[209, 54, 0], [224, 54, 0], [224, 94, 0], [209, 94, 0]])).attr("fill", "none").attr("stroke", WG.w5).attr("stroke-dasharray", "2 2");
    for (let k = 0; k < 4; k++) { const bx = 212, by = 57 + k * 9, H = 3.4;
      pad.append("path").attr("d", poly2([[bx, by + 6, 0], [bx + 8, by + 6, 0], [bx + 8, by + 6, H], [bx, by + 6, H]])).attr("fill", R(0.52));
      pad.append("path").attr("d", poly2([[bx + 8, by, 0], [bx + 8, by + 6, 0], [bx + 8, by + 6, H], [bx + 8, by, H]])).attr("fill", R(0.68));
      pad.append("path").attr("d", poly2([[bx, by, H], [bx + 8, by, H], [bx + 8, by + 6, H], [bx, by + 6, H]])).attr("fill", R(0.3)); }
    const B = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) B.push({ bx: c * GX, by: r * GY, i: r * 5 + c, d: Math.abs(r - 2) + Math.abs(c - 2) });
    B.forEach(b => pad.append("path").attr("d", poly2([[b.bx, b.by, 0], [b.bx + 35, b.by, 0], [b.bx + 35, b.by + 25, 0], [b.bx, b.by + 25, 0]])).attr("fill", "none").attr("stroke", WG.w4).attr("stroke-width", 0.7).attr("stroke-dasharray", "3 3"));
    const bld = campus.append("g");
    B.slice().sort((a, b) => (a.bx + a.by) - (b.bx + b.by)).forEach(b => { const hi = b.i === HC, q = b.q = bld.append("g").attr("display", "none");
      b.el = { sh: q.append("path").attr("fill", "#45403a").attr("opacity", 0.12), fr: q.append("path").attr("fill", hi ? R(0.3) : WG.w3), sd: q.append("path").attr("fill", hi ? R(0.45) : WG.w4),
        rf: q.append("path").attr("fill", hi ? R(0.1) : WG.w0).attr("stroke", hi ? R(0.6) : WG.w3).attr("stroke-width", hi ? 1.6 : 0.6),
        u: d3.range(4).map(() => [q.append("path").attr("fill", hi ? R(0.2) : WG.w1), q.append("path").attr("fill", hi ? R(0.4) : WG.w3), q.append("path").attr("fill", hi ? R(0.55) : WG.w4)]) }; });
    const grow = (b, h) => { b.h = h; b.q.attr("display", h < 0.05 ? "none" : null); if (h < 0.05) return; const { bx, by } = b, e = b.el, o = h * 0.3;
      e.sh.attr("d", poly2([[bx + 35, by, 0], [bx + 35 + o, by + o, 0], [bx + 35 + o, by + 25 + o, 0], [bx + o, by + 25 + o, 0], [bx, by + 25, 0], [bx + 35, by + 25, 0]]));
      e.fr.attr("d", poly2([[bx, by + 25, 0], [bx + 35, by + 25, 0], [bx + 35, by + 25, h], [bx, by + 25, h]]));
      e.sd.attr("d", poly2([[bx + 35, by, 0], [bx + 35, by + 25, 0], [bx + 35, by + 25, h], [bx + 35, by, h]]));
      e.rf.attr("d", poly2([[bx, by, h], [bx + 35, by, h], [bx + 35, by + 25, h], [bx, by + 25, h]]));
      e.u.forEach(([t, f, sd], k) => { const x = bx + 4 + k * 8, y = by + 9, u = 1.4;
        t.attr("d", poly2([[x, y, h + u], [x + 5, y, h + u], [x + 5, y + 7, h + u], [x, y + 7, h + u]]));
        f.attr("d", poly2([[x, y + 7, h], [x + 5, y + 7, h], [x + 5, y + 7, h + u], [x, y + 7, h + u]]));
        sd.attr("d", poly2([[x + 5, y, h], [x + 5, y + 7, h], [x + 5, y + 7, h + u], [x + 5, y, h + u]])); }); };
    // zoom about the point that carries this hall onto the middle block, so the drawing shrinks straight into place
    const kz = s2 / 12.5, hc = B[HC], h0 = P2(hc.bx, hc.by), F = [(h0[0] - kz * 400) / (1 - kz), (h0[1] - kz * 110) / (1 - kz)];
    const clamp = v => Math.max(0, Math.min(1, v)), eo = d3.easeCubicOut;
    const frame = T => { this.T = T; const z = d3.easeCubicInOut(clamp(T / 0.42)), k = Math.pow(kz, z);
      g.attr("transform", z ? `translate(${F[0] * (1 - k)},${F[1] * (1 - k)}) scale(${k})` : null).attr("opacity", 1 - clamp((T - 0.36) / 0.1)).style("pointer-events", T > 0.05 ? "none" : null);
      marks.attr("opacity", 1 - clamp(T / 0.12)).style("pointer-events", T > 0.05 ? "none" : null);
      pad.attr("opacity", clamp((T - 0.12) / 0.25));
      let n = 0;
      B.forEach(b => { if (b.i === HC) { if (b.h !== HH) grow(b, HH); b.q.attr("display", T > 0.36 ? null : "none").attr("opacity", clamp((T - 0.36) / 0.1)); if (T > 0.46) n++; return; }
        const st = 0.44 + b.d * 0.1, h = HH * eo(clamp((T - st) / 0.14)); if (h !== b.h) grow(b, h); if (h > HH - 0.05) n++; });
      liveTitle("#cluster-name", "Showing", T < 0.3 ? "one hall, about 2,000 H100s" : n >= 25 ? "the former threshold, about 50,000 H100s in 25 halls" : `${Math.max(1, n)} ${n > 1 ? "halls" : "hall"}, about ${(Math.max(1, n) * 2000).toLocaleString("en-US")} H100s`); };
    const view = m => { const big = m === "campus", to = big ? 1 : 0, T0 = this.T == null ? to : this.T; this.mode = m;
      if (big) { set(null); this.cur = null; }
      d3.select("#cluster-parts").style("opacity", big ? 0.35 : null);
      const dur = reduceMotion ? 0 : (big ? 3200 : 2100) * Math.abs(to - T0);
      svg.interrupt("zoom"); if (!dur) return frame(to);
      svg.transition("zoom").duration(dur).ease(d3.easeLinear).tween("T", () => t => frame(T0 + (to - T0) * t)); };
    this.view = view;
    const LIFT = { shell_l: -175, net: -135, power: -95, cool: -50, racks: 0, shell: 34, power_gen: 34 };
    const explode = on => { Object.entries(parts).forEach(([k, el]) => { if (k === "server" || k === "elev") return; el.interrupt("x").transition("x").duration(reduceMotion ? 0 : 1100).ease(d3.easeCubicInOut).attr("transform", on ? `translate(0,${LIFT[k] || 0})` : null); });
      marks.transition().duration(400).attr("opacity", on ? 0 : 1); marks.style("pointer-events", on ? "none" : null);
      ["server", "elev"].forEach(k => parts[k] && parts[k].transition().duration(500).attr("opacity", on ? 0 : 1)); };
    const view3 = m => { explode(m === "x"); if (m === "x") { if (this.T) view("hall"); this.mode = "x"; vbTo(svg, [0, -150, VW, VH + 150], 1100); setTimeout(() => liveTitle("#cluster-name", "Showing", "one hall, taken apart: lights, network, power, cooling, racks, floor"), this.T ? 1500 : 40); return; }
      if (m === "rack") { if (this.T) view("hall"); this.mode = "rack"; vbTo(svg, [0, 0, 520, 300], 1200); setTimeout(() => liveTitle("#cluster-name", "Showing", "one rack, four servers of eight H100s"), this.T ? 1500 : 40); }
      else { vbTo(svg, [0, 0, VW, VH], 1000); view(m); } };
    seg("cluster-view", [["rack", "One rack"], ["hall", "One hall"], ["campus", "The threshold"]], startT ? "campus" : "hall", view3);
    frame(startT);
  },
};

/* ================================================================
   Illustration: inside one H100 SXM module, pulled apart into its
   layers like a technical drawing. Numbered markers are keyed to the
   list beneath; hover either to isolate a layer.
   ================================================================ */
const CHIP = {
  init() { responsive("#chip-wrap", w => this.draw(w)); },
  draw(W) {
    const VW = 880, VH = 640, svg = d3.select("#chip").attr("viewBox", `0 0 ${VW} ${VH}`).attr("width", W).attr("height", W * VH / VW); svg.selectAll("*").remove();
    const K = isoKit(svg, 17, 404, 316), { P, poly, box, shadow, line } = K;
    const metal = K.grad("mt", WG.w0, WG.w3), dieG = K.grad("dg", R(0.5), R(0.78)), pcb = K.grad("pb", WG.w6, WG.w7), sub = K.grad("sb", WG.w5, WG.w6);
    const layers = [], LX = { board: 0, sub: 120, die: 210, tim: 272, lid: 330 }, LA = { board: 0, sub: 8, die: 16, tim: 21, lid: 27 }, lift = { ...LX };
    const layer = (key, draw, name = key) => { const g = svg.append("g").attr("transform", `translate(0,${-lift[name]})`); draw(g); layers.push({ key, name, g }); return g; };
    const guides = svg.append("g");
    [[2.2, 1.4], [11.8, 1.4], [11.8, 8.6], [2.2, 8.6]].forEach(([x, y]) => { const a = P(x, y, 0.5), b = P(x, y, 0.8); guides.append("line").attr("x1", a[0]).attr("y1", a[1] - lift.sub + 6).attr("x2", b[0]).attr("y2", b[1] - lift.lid).attr("stroke", WG.w4).attr("stroke-dasharray", "3 4"); });
    layer("board", g => { shadow(g, -3, -3, 20, 15, 0.2);
      box(g, -3, -3, -0.9, 3.2, 2.2, 0.9, [WG.w6, WG.w7, WG.w8]); box(g, 12.8, 10.8, -0.9, 3.2, 2.2, 0.9, [WG.w6, WG.w7, WG.w8]);
      box(g, -3, -3, 0, 20, 15, 0.45, [pcb, WG.w7, WG.w8]);
      for (let i = 0; i < 18; i++) line(g, [-2.6 + i * 1.1, -2.6, 0.45], [-2.6 + i * 1.1, 11.6, 0.45], WG.w5, 0.45);
      for (let j = 0; j < 4; j++) line(g, [-2.6, -2 + j * 4.2, 0.45], [16.6, -2 + j * 4.2, 0.45], WG.w5, 0.45);
      const vr = []; [-2.4, -1.3, 14.2, 15.3].forEach((x, ci) => { for (let i = 0; i < 10; i++) vr.push([x, -0.6 + i * 1.15, ci === 1 || ci === 2]); });
      vr.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach(([x, y, st]) => { if (st) { box(g, x, y + 0.1, 0.7, 0.65, 0.45, 0.22, [WG.w7, WG.w8, "#3d3935"]); const c = P(x + 0.35, y + 0.42, 0.67); g.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 0.9).attr("fill", R(0.45)); }
        else { box(g, x, y, 0.45, 0.85, 0.85, 0.55, [WG.w3, WG.w5, WG.w6]); const c = P(x + 0.42, y + 0.42, 1.0); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 3.4).attr("ry", 1.8).attr("fill", "none").attr("stroke", WG.w5).attr("stroke-width", 0.7); } });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 28; i++) box(g, 0.8 + i * 0.45, -2.5 + j * 0.45, 0.45, 0.28, 0.2, 0.12, (i + j) % 5 ? [WG.w1, WG.w4, WG.w5] : [WG.w5, WG.w6, WG.w7], "rgba(69,64,58,.12)");
      for (let i = 0; i < 16; i++) { const c = P(0 + i * 0.9, 11.4, 0.45); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 3).attr("ry", 1.8).attr("fill", WG.w2); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1] - 2).attr("rx", 3).attr("ry", 1.8).attr("fill", WG.w0); }
      [[-2.3, -2.3], [16.3, -2.3], [-2.3, 11.3], [16.3, 11.3]].forEach(([x, y]) => { const c = P(x + 0.3, y + 0.3, 0.45); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 5.5).attr("ry", 3.2).attr("fill", WG.w2).attr("stroke", WG.w5); }); });
    layer("sub", g => { shadow(g, 1, 0.5, 12, 9, 0.18);
      for (let j = 0; j < 13; j++) { const c = P(13, 0.85 + j * 0.68, -0.08); g.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 1.9).attr("fill", WG.w3).attr("stroke", WG.w6).attr("stroke-width", 0.4); }
      for (let i = 0; i < 17; i++) { const c = P(1.35 + i * 0.68, 9.5, -0.08); g.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 1.9).attr("fill", WG.w3).attr("stroke", WG.w6).attr("stroke-width", 0.4); }
      box(g, 1, 0.5, 0, 12, 9, 0.55, [sub, WG.w6, WG.w7]);
      const cp = []; for (let i = 0; i < 17; i++) cp.push([1.35 + i * 0.66, 0.72], [1.35 + i * 0.66, 9.0]); for (let j = 1; j < 12; j++) cp.push([1.25, 0.72 + j * 0.69], [12.45, 0.72 + j * 0.69]);
      cp.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach(([x, y], k) => box(g, x, y, 0.55, 0.32, 0.24, 0.16, k % 6 ? [WG.w1, WG.w3, WG.w4] : [WG.w5, WG.w6, WG.w7], "rgba(69,64,58,.12)"));
      for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { if ((i + j) % 2) continue; const c = P(1.5 + i, 1 + j, 0.55); g.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 1).attr("fill", WG.w4); } });
    layer("die", g => { box(g, 2.4, 1.6, 0, 9.2, 6.8, 0.25, [WG.w2, WG.w3, WG.w4]);
      [1.85, 8.15].forEach(y => { for (let i = 0; i < 26; i++) { const c = P(2.6 + i * 0.35, y, 0.25); g.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 0.55).attr("fill", WG.w5); } });
      [[2.2, 1], [4.2, 1], [6.2, 1], [2.2, -1], [4.2, -1]].forEach(([y, sd], i) => { for (let k = 0; k < 6; k++) { const yy = y + 0.2 + k * 0.24, a = sd > 0 ? 4.2 : 9.6, b = sd > 0 ? 4.8 : 9.2;
        line(g, [a, yy, 0.26], [b, yy, 0.26], R(0.28), 0.9); line(g, k % 2 ? [b, yy, 0.26] : [a, yy, 0.26], k % 2 ? [a, yy, 0.26] : [b, yy, 0.26], R(0.7), 1.1).classed("bus", true).style("animation-delay", `${-(k * 0.13 + i * 0.21).toFixed(2)}s`); } });
      box(g, 4.8, 2.3, 0.25, 4.4, 5.4, 0.45, [dieG, R(0.7), R(0.82)], "rgba(0,0,0,.15)");
      for (let i = 1; i < 8; i++) line(g, [4.8 + i * 0.55, 2.3, 0.7], [4.8 + i * 0.55, 7.7, 0.7], R(0.32), 0.5);
      for (let j = 1; j < 10; j++) line(g, [4.8, 2.3 + j * 0.54, 0.7], [9.2, 2.3 + j * 0.54, 0.7], R(0.32), 0.5);
      g.append("path").attr("d", poly([[4.8, 4.72, 0.7], [9.2, 4.72, 0.7], [9.2, 5.28, 0.7], [4.8, 5.28, 0.7]])).attr("fill", R(0.24)).attr("opacity", 0.9);
      [4.72, 5.28].forEach(y => line(g, [4.8, y, 0.7], [9.2, y, 0.7], R(0.9), 0.9)); [5.9, 7.0, 8.1].forEach(x => { line(g, [x, 2.3, 0.7], [x, 4.72, 0.7], R(0.9), 0.9); line(g, [x, 5.28, 0.7], [x, 7.7, 0.7], R(0.9), 0.9); });
      [[4.8, 5.02], [8.98, 9.2]].forEach(([a, b]) => g.append("path").attr("d", poly([[a, 2.3, 0.7], [b, 2.3, 0.7], [b, 7.7, 0.7], [a, 7.7, 0.7]])).attr("fill", R(0.9)));
      { const a = P(5.2, 5, 0.7), b = P(8.8, 5, 0.7); g.append("path").attr("class", "pkt").attr("d", `M${a[0]},${a[1]}L${b[0]},${b[1]}`).attr("stroke", "#fff").attr("stroke-width", 2.2).attr("stroke-linecap", "round").attr("fill", "none"); }
      [[2.9, 2.2], [2.9, 4.2], [2.9, 6.2], [9.6, 2.2], [9.6, 4.2], [9.6, 6.2]].forEach(([x, y], i) => { const off = i === 5, q = box(g, x, y, 0.25, 1.3, 1.6, 0.78, off ? [WG.w1, WG.w2, WG.w3] : [WG.w5, WG.w7, WG.w8]);
        for (let L = 1; L < 8; L++) { const z = 0.25 + L * 0.0975; line(q, [x, y + 1.6, z], [x + 1.3, y + 1.6, z], off ? WG.w3 : WG.w4, 0.5); line(q, [x + 1.3, y, z], [x + 1.3, y + 1.6, z], off ? WG.w3 : WG.w5, 0.5); }
        if (!off) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) { const c = P(x + 0.25 + a * 0.4, y + 0.25 + b * 0.37, 1.03); q.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 0.6).attr("fill", WG.w4); } }); });
    // thermal interface material between the package and the cold plate, shown once the layers part
    let timIn; layer("lid", g => { timIn = g.append("g"); box(timIn, 2.8, 2.1, 0, 8.4, 5.8, 0.08, [R(0.16), R(0.3), R(0.38)], "rgba(173,23,89,.25)");
      for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { const c = P(3.1 + i * 0.58, 2.4 + j * 0.62, 0.08); timIn.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 0.7).attr("fill", "#fff").attr("opacity", 0.45); } }, "tim");
    layer("lid", g => { shadow(g, 2.2, 1.4, 9.6, 7.2, 0.1); box(g, 2.2, 1.4, 0, 9.6, 7.2, 0.8, [metal, WG.w2, WG.w3]);
      for (let i = 0; i < 12; i++) line(g, [2.6 + i * 0.8, 1.7, 0.8], [2.6 + i * 0.8, 8.3, 0.8], WG.w3, 1.3);
      for (let i = 0; i < 11; i++) line(g, [3.0 + i * 0.8, i % 2 ? 8.2 : 1.8, 0.8], [3.0 + i * 0.8, i % 2 ? 1.8 : 8.2, 0.8], R(0.5), 1.2).classed("cflow", true).attr("opacity", 0.75);
      [3.2, 5.2].forEach((x, k) => { const c = P(x + 0.45, 0.1, 0.52), m = P(x + 0.45, -1.1, 0.5), e = P(x + 0.45, -2.2, 1.8), d = `M${c[0]},${c[1]}Q${m[0]},${m[1]} ${e[0]},${e[1]}`;
        g.append("path").attr("d", d).attr("stroke", R(0.42)).attr("stroke-width", 6).attr("stroke-linecap", "round").attr("fill", "none");
        g.append("path").attr("d", k ? `M${e[0]},${e[1]}Q${m[0]},${m[1]} ${c[0]},${c[1]}` : d).attr("class", "cflow").attr("stroke", R(0.75)).attr("stroke-width", 1.6).attr("fill", "none");
        box(g, x, 0.1, 0.25, 0.9, 1.3, 0.55, [R(0.35), R(0.55), R(0.68)]); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 3.5).attr("ry", 2.2).attr("fill", R(0.2)); }); });
    const icx = 112, icy = 520, ir = 90, ins = svg.append("g"), dieAt = P(7, 5, 0.7);
    const lead = ins.append("path").attr("stroke", INK).attr("stroke-dasharray", "3 3").attr("fill", "none");
    svg.select("defs").append("clipPath").attr("id", "die-clip").append("circle").attr("cx", icx).attr("cy", icy).attr("r", ir);
    ins.append("circle").attr("cx", icx).attr("cy", icy).attr("r", ir + 3).attr("fill", "#fff");
    const iv = ins.append("g").attr("clip-path", "url(#die-clip)").append("g").attr("transform", `translate(${icx},${icy})`);
    iv.append("rect").attr("x", -ir).attr("y", -ir).attr("width", 2 * ir).attr("height", 2 * ir).attr("fill", R(0.08));
    iv.append("rect").attr("x", -74).attr("y", -58).attr("width", 148).attr("height", 116).attr("rx", 3).attr("fill", R(0.18)).attr("stroke", R(0.5)).attr("stroke-width", 0.8);
    iv.append("rect").attr("x", -70).attr("y", -6).attr("width", 140).attr("height", 12).attr("rx", 2).attr("fill", WG.w3);
    [-2.5, 2.5].forEach((y, k) => iv.append("path").attr("class", "pkt").attr("d", k ? `M68,${y}H-68` : `M-68,${y}H68`).attr("stroke", R(0.62)).attr("stroke-width", 2.6).attr("stroke-linecap", "round").attr("fill", "none").style("animation-delay", `${-k * 0.7}s`));
    [-1, 1].forEach(sd => [-50, -15, 20].forEach((y, k) => { iv.append("rect").attr("x", sd < 0 ? -86 : 78).attr("y", y).attr("width", 8).attr("height", 30).attr("rx", 1.5).attr("fill", sd > 0 && k === 2 ? WG.w2 : WG.w5);
      for (let L = 1; L < 8; L++) iv.append("line").attr("x1", sd < 0 ? -86 : 78).attr("x2", sd < 0 ? -78 : 86).attr("y1", y + L * 3.75).attr("y2", y + L * 3.75).attr("stroke", WG.w3).attr("stroke-width", 0.5); }));
    let off = 0; const OFF = new Set([5, 22, 39, 47, 60, 77, 88, 101, 112, 120, 131, 140]);
    [-1, 1].forEach(side => [0, 1, 2, 3].forEach(gq => { const gx0 = -70 + gq * 35.5, gy0 = side < 0 ? -54 : 10;
      iv.append("rect").attr("x", gx0).attr("y", gy0).attr("width", 32).attr("height", 44).attr("rx", 2).attr("fill", "none").attr("stroke", R(0.55)).attr("stroke-width", 0.7);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { const on = !OFF.has(off++), pick = side < 0 && gq === 1 && a === 1 && b === 0; iv.append("rect").attr("x", gx0 + 2.5 + a * 9.4).attr("y", gy0 + 2.5 + b * 6.8).attr("width", 8.2).attr("height", 5.6).attr("rx", 1).attr("fill", on ? R(0.62) : WG.w3).attr("stroke", pick ? INK : null).attr("stroke-width", pick ? 1.4 : null); } }));
    ins.append("circle").attr("cx", icx).attr("cy", icy).attr("r", ir).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.5);
    layers.push({ key: "sm", g: ins, fixed: true });
    const scx = 112, scy = 296, sr = 76, ins2 = svg.append("g"), from = [icx - 22.6 + 4.1, icy - 51.5 + 2.8], a2 = Math.atan2(from[1] - scy, from[0] - scx);
    ins2.append("path").attr("d", `M${from[0]},${from[1] - 3}L${scx + sr * Math.cos(a2)},${scy + sr * Math.sin(a2)}`).attr("stroke", INK).attr("stroke-dasharray", "3 3").attr("fill", "none");
    svg.select("defs").append("clipPath").attr("id", "sm-clip").append("circle").attr("cx", scx).attr("cy", scy).attr("r", sr);
    ins2.append("circle").attr("cx", scx).attr("cy", scy).attr("r", sr + 3).attr("fill", "#fff");
    const sv = ins2.append("g").attr("clip-path", "url(#sm-clip)").append("g").attr("transform", `translate(${scx},${scy})`);
    sv.append("rect").attr("x", -sr).attr("y", -sr).attr("width", 2 * sr).attr("height", 2 * sr).attr("fill", R(0.08));
    sv.append("rect").attr("x", -52).attr("y", -52).attr("width", 104).attr("height", 104).attr("rx", 3).attr("fill", "#fff").attr("stroke", R(0.5)).attr("stroke-width", 0.8);
    sv.append("rect").attr("x", -48).attr("y", -48).attr("width", 96).attr("height", 6).attr("rx", 1).attr("fill", WG.w4);
    for (let qi = 0; qi < 4; qi++) { const qx = qi % 2 ? 1 : -48, qy = qi < 2 ? -39 : -2;
      sv.append("rect").attr("x", qx).attr("y", qy).attr("width", 47).attr("height", 35).attr("rx", 1.5).attr("fill", WG.w0).attr("stroke", WG.w3).attr("stroke-width", 0.6);
      sv.append("rect").attr("x", qx + 2).attr("y", qy + 2).attr("width", 43).attr("height", 4).attr("rx", 1).attr("fill", WG.w5);
      sv.append("rect").attr("x", qx + 2).attr("y", qy + 8).attr("width", 43).attr("height", 5).attr("fill", WG.w3);
      for (let k = 1; k < 11; k++) sv.append("line").attr("x1", qx + 2 + k * 3.9).attr("x2", qx + 2 + k * 3.9).attr("y1", qy + 8).attr("y2", qy + 13).attr("stroke", WG.w4).attr("stroke-width", 0.5);
      for (let cc = 0; cc < 4; cc++) for (let rr2 = 0; rr2 < 3; rr2++) sv.append("rect").attr("x", qx + 2 + cc * 6.2).attr("y", qy + 15 + rr2 * 5.6).attr("width", 5).attr("height", 4.4).attr("rx", 0.6).attr("fill", WG.w2).attr("stroke", WG.w4).attr("stroke-width", 0.4);
      sv.append("rect").attr("class", "tc").attr("x", qx + 28).attr("y", qy + 15).attr("width", 17).attr("height", 16).attr("rx", 1.2).attr("fill", R(0.62)).style("animation-delay", `${-qi * 0.35}s`);
      for (let k = 1; k < 4; k++) { sv.append("line").attr("x1", qx + 28 + k * 4.25).attr("x2", qx + 28 + k * 4.25).attr("y1", qy + 15).attr("y2", qy + 31).attr("stroke", R(0.4)).attr("stroke-width", 0.5); sv.append("line").attr("x1", qx + 28).attr("x2", qx + 45).attr("y1", qy + 15 + k * 4).attr("y2", qy + 15 + k * 4).attr("stroke", R(0.4)).attr("stroke-width", 0.5); }
      for (let k = 0; k < 8; k++) sv.append("rect").attr("x", qx + 2 + k * 5.4).attr("y", qy + 31.8).attr("width", 4.6).attr("height", 2.2).attr("fill", WG.w4); }
    sv.append("rect").attr("x", -48).attr("y", 36).attr("width", 96).attr("height", 8).attr("rx", 1).attr("fill", R(0.2)).attr("stroke", R(0.5)).attr("stroke-width", 0.6);
    sv.append("path").attr("class", "pkt").attr("d", "M-45,40H45").attr("stroke", R(0.62)).attr("stroke-width", 2.4).attr("stroke-linecap", "round").attr("fill", "none");
    for (let k = 0; k < 4; k++) sv.append("rect").attr("x", -48 + k * 24.5).attr("y", 46).attr("width", 22).attr("height", 4).attr("rx", 0.8).attr("fill", WG.w3);
    ins2.append("circle").attr("cx", scx).attr("cy", scy).attr("r", sr).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.5);
    layers.push({ key: "smx", g: ins2, fixed: true });
    const up = (p, k) => [p[0], p[1] - lift[k]];
    const focus = k => { layers.forEach(l => { const on = k != null && l.key === k; l.g.style("filter", on ? "drop-shadow(0 0 2.5px rgba(173,23,89,.55))" : null); l.g.transition().duration(reduceMotion ? 0 : 250).attr("opacity", k == null || on ? 1 : 0.4); }); guides.attr("opacity", k ? 0.4 : 1); };
    const set = partsKey(svg, "#chip-parts", [
      { key: "lid", at: up(P(11.8, 5, 0.8), "lid"), to: [62, 0], head: "Cold plate.", body: "Coolant runs between its fins and out through two hoses, carrying away up to 700 W; a layer of thermal interface material bonds it to the package." },
      { key: "die", at: up(P(6, 3.4, 0.7), "die"), to: [-150, -40], head: "Processor and memory.", body: "A die of 80 billion transistors on TSMC's 4N process, beside five active stacks of HBM3, each eight memory layers joined by vertical vias: 80 GB at 3.35 TB/s. The sixth stack is a disabled spare." },
      { key: "die", at: up(P(11.6, 5, 0.25), "die"), to: [70, 26], head: "Silicon interposer.", body: "Thousands of microscopic wires carry data between processor and memory in TSMC's CoWoS packaging, the step that has limited supply." },
      { key: "sub", at: up(P(13, 5, 0.55), "sub"), to: [62, 0], head: "Package substrate.", body: "Fans thousands of connections out to the board through a grid of solder balls, with capacitors around its edge to steady the supply." },
      { key: "board", at: up(P(17, 5, 0.45), "board"), to: [56, 0], head: "Module board.", body: "Columns of power stages and inductors bring the server's supply down to the roughly one volt the processor runs on, beside capacitors and the connectors that join eight modules in one server." },
      { key: "sm", at: [icx + 64, icy - 64], head: "Inside the die.", body: "144 compute units in eight clusters around a shared cache; 132 are switched on in the H100, each with four tensor cores. This is where the 989 trillion operations a second happen." },
      { key: "smx", at: [scx + 54, scy - 54], head: "One compute unit.", body: "Each streaming multiprocessor splits into four partitions, each with its own scheduler, register file and a tensor core that multiplies small matrices in a single step; the four share 256 KB of fast memory." }], focus);
    this.set = set; this.keys = ["lid", "die", "sub", "board", "sm", "smx"]; this.cur = null;
    // markers ride with their layers, so the drawing can be pulled apart and pushed back together
    svg.selectAll(".pmark").each(function (d, i) { const k = ["lid", "die", "die", "sub", "board", "sm", "smx"][i], L = layers.find(l => l.name === k); if (!L || L.fixed) return;
      const t = this.getAttribute("transform").match(/translate\(([-\d.]+),([-\d.]+)\)/); L.g.node().appendChild(this); d3.select(this).attr("transform", `translate(${+t[1]},${+t[2] + LX[k]})`); });
    const guideXY = [[2.2, 1.4], [11.8, 1.4], [11.8, 8.6], [2.2, 8.6]];
    const setF = f => { this.f = f = Math.max(0, Math.min(1, f)); Object.keys(LX).forEach(k => { lift[k] = LA[k] + (LX[k] - LA[k]) * f; });
      layers.forEach(l => { if (!l.fixed) l.g.attr("transform", `translate(0,${-lift[l.name]})`); });
      timIn.style("opacity", Math.max(0, Math.min(1, (f - 0.2) / 0.4)));
      guides.selectAll("line").each(function (d, i) { const [x, y] = guideXY[i], a = P(x, y, 0.5), b = P(x, y, 0.8); d3.select(this).attr("y1", a[1] - lift.sub + 6).attr("y2", b[1] - lift.lid); });
      guides.attr("display", f < 0.15 ? "none" : null);
      const dx = dieAt[0], dy = dieAt[1] - lift.die, ang = Math.atan2(dy - icy, dx - icx); lead.attr("d", `M${dx},${dy}L${icx + ir * Math.cos(ang)},${icy + ir * Math.sin(ang)}`);
      if (!this.cv) liveTitle("#chip-name", "One H100 module", f > 0.5 ? "pulled apart" : "assembled");
      d3.selectAll("#chip-view button").classed("on", d => d[0] === (this.cv || (f > 0.5 ? "x" : "a"))); };
    this.setF = setF; setF(this.f == null ? 1 : this.f);
    const tweenF = to => { const f0 = this.f; d3.transition().duration(reduceMotion ? 0 : 900).ease(d3.easeCubicInOut).tween("f", () => t => setF(f0 + (to - f0) * t)); };
    this.cv = null;
    // the cross-section: the package cut through its middle, every layer to scale of its neighbours, heat rising from the die into the cold plate,
    // coolant crossing the plate's channels, data crossing the interposer between memory and processor, power climbing up from the board
    const sec = svg.append("g").attr("opacity", 0).style("pointer-events", "none"), cx0 = 150, cx1 = 690;
    { const S = sec, L = (x, y, w, h, f, o = {}) => S.append("rect").attr("x", x).attr("y", y).attr("width", w).attr("height", h).attr("fill", f).attr("rx", o.rx || 0).attr("stroke", o.st || null).attr("stroke-width", o.sw || null);
      const sd = svg.select("defs"), mg = sd.append("linearGradient").attr("id", "sec-metal").attr("x1", 0).attr("x2", 0).attr("y1", 0).attr("y2", 1); [[0, "#f3eee7"], [1, "#cfc5b9"]].forEach(([o, c]) => mg.append("stop").attr("offset", o).attr("stop-color", c));
      const dg = sd.append("linearGradient").attr("id", "sec-die").attr("x1", 0).attr("x2", 0).attr("y1", 0).attr("y2", 1); [[0, R(0.5)], [1, R(0.82)]].forEach(([o, c]) => dg.append("stop").attr("offset", o).attr("stop-color", c));
      // module board, with copper planes and vias
      L(cx0 - 40, 520, cx1 - cx0 + 80, 44, WG.w7, { rx: 3 }); for (let k = 1; k < 5; k++) S.append("line").attr("x1", cx0 - 36).attr("x2", cx1 + 36).attr("y1", 520 + k * 8.8).attr("y2", 520 + k * 8.8).attr("stroke", "#a8875f").attr("stroke-width", 1).attr("opacity", 0.6);
      for (let x = cx0 - 20; x < cx1 + 30; x += 26) S.append("line").attr("x1", x).attr("x2", x).attr("y1", 522).attr("y2", 562).attr("stroke", "#c9a770").attr("stroke-width", 1.4).attr("opacity", 0.55);
      // solder balls
      for (let x = cx0 + 32; x <= cx1 - 32; x += 19) S.append("circle").attr("cx", x).attr("cy", 512).attr("r", 7).attr("fill", WG.w3).attr("stroke", WG.w6).attr("stroke-width", 0.6);
      // package substrate with its routing layers
      L(cx0 + 20, 470, cx1 - cx0 - 40, 34, WG.w6, { rx: 2 }); for (let k = 1; k < 5; k++) S.append("line").attr("x1", cx0 + 24).attr("x2", cx1 - 24).attr("y1", 470 + k * 6.8).attr("y2", 470 + k * 6.8).attr("stroke", "#c9a770").attr("stroke-width", 0.8).attr("opacity", 0.7);
      // C4 bumps
      for (let x = cx0 + 58; x <= cx1 - 58; x += 11) S.append("circle").attr("cx", x).attr("cy", 465).attr("r", 4).attr("fill", WG.w4);
      // silicon interposer: through-silicon vias and the wiring between memory and processor
      L(cx0 + 50, 440, cx1 - cx0 - 100, 21, WG.w2, { rx: 1, st: WG.w4, sw: 0.6 }); for (let x = cx0 + 60; x < cx1 - 54; x += 14) S.append("line").attr("x1", x).attr("x2", x).attr("y1", 442).attr("y2", 459).attr("stroke", WG.w5).attr("stroke-width", 1);
      [[cx0 + 140, 330], [460, cx1 - 140]].forEach(([a1, b1], i) => [445, 449, 453].forEach((y, k) => { S.append("line").attr("x1", a1).attr("x2", b1).attr("y1", y).attr("y2", y).attr("stroke", R(0.3)).attr("stroke-width", 1.2); S.append("line").attr("x1", k % 2 ? b1 : a1).attr("x2", k % 2 ? a1 : b1).attr("y1", y).attr("y2", y).attr("stroke", R(0.75)).attr("stroke-width", 1.6).attr("class", "sec-data").style("animation-delay", `${-(i + k) * 0.17}s`); }));
      // micro-bumps
      for (let x = cx0 + 72; x <= cx1 - 72; x += 6) S.append("circle").attr("cx", x).attr("cy", 437).attr("r", 1.8).attr("fill", WG.w5);
      // the GPU die: its active transistor layer at the bottom, its metal stack above
      L(345, 386, 150, 48, "url(#sec-die)", { rx: 2 }); L(345, 428, 150, 6, R(0.9)); for (let k = 1; k < 6; k++) S.append("line").attr("x1", 349).attr("x2", 491).attr("y1", 428 - k * 5).attr("y2", 428 - k * 5).attr("stroke", R(0.35)).attr("stroke-width", 0.8).attr("opacity", 0.8);
      // HBM stacks either side: a base die and eight DRAM layers threaded by vias
      [[cx0 + 75, 110], [cx1 - 185, 110]].forEach(([x, w]) => { L(x, 424, w, 10, WG.w5); for (let k = 0; k < 8; k++) L(x, 386 + k * 4.6, w, 3.6, k % 2 ? WG.w6 : WG.w7); for (let t = x + 10; t < x + w; t += 14) S.append("line").attr("x1", t).attr("x2", t).attr("y1", 386).attr("y2", 434).attr("stroke", "#fff").attr("stroke-width", 0.8).attr("opacity", 0.55); });
      // thermal interface, then the cold plate: base, fins, cover, with coolant crossing between the fins
      L(cx0 + 70, 378, cx1 - cx0 - 140, 8, R(0.3)); L(cx0 + 30, 350, cx1 - cx0 - 60, 28, "url(#sec-metal)", { rx: 2, st: WG.w4, sw: 0.6 });
      for (let x = cx0 + 42; x < cx1 - 36; x += 16) L(x, 300, 7, 50, WG.w3);
      L(cx0 + 30, 282, cx1 - cx0 - 60, 20, "url(#sec-metal)", { rx: 2, st: WG.w4, sw: 0.6 });
      for (let k = 0; k < 3; k++) S.append("line").attr("x1", cx0 + 34).attr("x2", cx1 - 34).attr("y1", 312 + k * 12).attr("y2", 312 + k * 12).attr("stroke", R(0.6)).attr("stroke-width", 2).attr("class", "sec-cool").style("animation-delay", `${-k * 0.3}s`);
      [[cx0 + 6, 300], [cx1 - 6, 300]].forEach(([x, y], i) => { L(i ? x - 24 : x, y - 6, 24, 30, R(0.45), { rx: 3 }); S.append("path").attr("d", i ? `M${x},${y + 8}h40` : `M${x},${y + 8}h-40`).attr("stroke", R(0.45)).attr("stroke-width", 9).attr("stroke-linecap", "round"); S.append("path").attr("d", i ? `M${x},${y + 8}h40` : `M${x - 40},${y + 8}h40`).attr("stroke", R(0.8)).attr("stroke-width", 2).attr("class", "sec-cool"); });
      // heat rising from the die through the interface into the plate
      for (let k = 0; k < 6; k++) { const x = 362 + k * 24; S.append("path").attr("d", `M${x},382 q6,-10 0,-20 q-6,-10 0,-20 q6,-10 0,-20`).attr("stroke", R(0.62)).attr("stroke-width", 2).attr("fill", "none").attr("stroke-linecap", "round").attr("class", "sec-heat").style("animation-delay", `${-k * 0.25}s`); }
      // power climbing from the board to the die
      for (let k = 0; k < 4; k++) { const x = 372 + k * 32; S.append("line").attr("x1", x).attr("x2", x).attr("y1", 560).attr("y2", 436).attr("stroke", "#c9a770").attr("stroke-width", 1.6).attr("class", "sec-pow").style("animation-delay", `${-k * 0.2}s`); }
      // the layers named, engineering-drawing style, with leaders to the right
      [["Cold plate", 300], ["Thermal interface", 378], ["HBM3 stack", 398], ["Processor die", 422], ["Silicon interposer", 450], ["Package substrate", 487], ["Solder balls", 512], ["Module board", 540]].forEach(([t, y], i) => {
        const lx = cx1 + 50, ax = i === 3 ? 495 : i === 2 ? cx1 - 75 : cx1 - 40; S.append("path").attr("d", `M${ax},${y}H${lx - 6}`).attr("stroke", "#a39a8f").attr("stroke-width", 0.8); S.append("circle").attr("cx", ax).attr("cy", y).attr("r", 2.2).attr("fill", INK);
        S.append("text").attr("class", "sec-l").attr("x", lx).attr("y", y).attr("dy", "0.32em").text(t); });
      S.append("text").attr("class", "sec-k").attr("x", cx0 - 40).attr("y", 236).text("CROSS-SECTION THROUGH THE CENTRE OF THE PACKAGE · NOT TO SCALE"); }
    const others = () => svg.selectAll(":scope > g").filter(function () { return this !== sec.node(); });
    const showSec = on => { sec.transition().duration(reduceMotion ? 0 : 700).attr("opacity", on ? 1 : 0); others().transition().duration(reduceMotion ? 0 : 500).attr("opacity", on ? 0 : 1); others().style("pointer-events", on ? "none" : null); };
    seg("chip-view", [["a", "Assembled"], ["x", "Pulled apart"], ["d", "Inside the die"]], "x", v => { const was = this.cv; this.cv = v === "d" || v === "c" ? v : null;
      if (v === "c") { vbTo(svg, [0, 0, VW, VH], 900); showSec(true); liveTitle("#chip-name", "Cut through the middle", "eight layers from board to cold plate"); return; }
      if (was === "c") showSec(false);
      if (v === "d") { tweenF(1); vbTo(svg, [0, 205, 564, 410], 1200); liveTitle("#chip-name", "Inside the die", "144 compute units, and one of them"); } else { vbTo(svg, [0, 0, VW, VH], 1000); tweenF(v === "x" ? 1 : 0); } });
    // drag up or down on the drawing to pull the layers apart or press them together
    let f0 = 1, y0 = 0; svg.style("touch-action", "pan-x").call(d3.drag().filter(ev => !ev.target.closest(".pmark")).on("start", ev => { f0 = this.f; y0 = ev.y; }).on("drag", ev => setF(f0 + (y0 - ev.y) / 260)));
  },
};

/* ================================================================
   Figure: every training run since 2018, over a smooth surface of
   where runs cluster. The largest runs glow; pick a rule to fill in
   the ones it reached.
   ================================================================ */
const F3R = [
  { k: "any", label: "Any binding rule" },
  { k: "eo14110", label: "US EO 14110", s: EO[0], e: EO[1], t: 1e26 },
  { k: "euai", label: "EU AI Act", s: new Date(2025, 7, 2), t: 1e25 },
  { k: "sb53", label: "California SB 53", s: new Date(2026, 0, 1), t: 1e26 },
  { k: "korea", label: "Korea AI Act", s: new Date(2026, 0, 22), t: 1e26 },
  { k: "china", label: "China", s: new Date(2023, 7, 15), t: 1e25 }];
const F3 = {
  // Figure 6: training runs by date and compute, zoomed on where they meet the legal thresholds. Smaller runs are quiet grey dots; every run
  // above 10^25 operations is a badge with its developer's logo, ringed black when the selected rule reached it at release and crimson when not;
  // the selected rule's reach is a shaded region named in place; the black line is the largest run to date
  init() {
    this.sel = "any";
    seg("f3-pick", F3R.map(r => [r.k, r.label]), this.sel, v => { this.sel = v; this.focus(true); });
    responsive("#f3-wrap", w => this.draw(w));
    legend("#f3-legend", [{ type: "ring", color: R(0.8), label: "Run above 10²⁵, with its developer's logo" }, { type: "dot", color: INK, label: "Reached by the selected rule" }, { type: "ramp", color: `linear-gradient(90deg, ${d3.range(0, 1.01, 0.25).map(t => R(0.03 + 0.5 * t)).join(",")})`, label: "Where training runs cluster" }, { type: "line", color: INK, label: "Largest run to date" }]);

  },
  draw(W) {
    const narrow = W < 640, m = { l: 56, r: 12, t: 30, b: 46 }, H = narrow ? 440 : 520, svg = sized("f3", W, H), w = W - m.l - m.r, h = H - m.t - m.b;
    const g = svg.append("g").attr("transform", `translate(${m.l},${m.t})`), x = d3.scaleTime().domain([new Date(2019, 0, 1), new Date(2027, 0, 1)]).range([0, w]), y = d3.scaleLog().domain([1e20, 5e27]).range([h, 0]).clamp(true);
    Object.assign(this, { g, x, y, w, h, narrow });
    const pts = D.runs.filter(r => r.c >= 1e20 && r.dt >= x.domain()[0]), large = D.runs.filter(r => r.c >= 1e25);
    // grid, axes
    { const cell = 3, gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), sig = (narrow ? 13 : 18) / cell, rad = Math.ceil(sig * 3), ker = d3.range(-rad, rad + 1).map(i => Math.exp(-(i * i) / (2 * sig * sig))), G = new Float32Array(gw * gh);
      pts.forEach(r => { const cx = Math.round(x(r.dt) / cell), cy = Math.round(y(r.c) / cell); for (let dy = -rad; dy <= rad; dy++) { const yy = cy + dy; if (yy < 0 || yy >= gh) continue; for (let dx = -rad; dx <= rad; dx++) { const xx = cx + dx; if (xx < 0 || xx >= gw) continue; G[yy * gw + xx] += ker[dy + rad] * ker[dx + rad]; } } });
      const gmax = d3.max(G), cv = document.createElement("canvas"); cv.width = gw; cv.height = gh; const ctx = cv.getContext("2d"), im = ctx.createImageData(gw, gh);
      for (let i = 0; i < G.length; i++) { const v = Math.pow(G[i] / gmax, 0.7); if (v < 0.04) continue; const c = d3.rgb(R(0.03 + 0.5 * v)); im.data[i * 4] = c.r; im.data[i * 4 + 1] = c.g; im.data[i * 4 + 2] = c.b; im.data[i * 4 + 3] = Math.round(255 * Math.min(1, v * 1.6) * 0.7); }
      ctx.putImageData(im, 0, 0); g.append("image").attr("href", cv.toDataURL()).attr("width", w).attr("height", h).attr("preserveAspectRatio", "none");
      g.append("g").attr("transform", `scale(${cell})`).attr("fill", "none").attr("stroke", R(0.7)).attr("stroke-opacity", 0.4).attr("stroke-width", 0.8 / cell).attr("stroke-dasharray", `${2 / cell} ${3 / cell}`).selectAll("path").data(d3.contours().size([gw, gh]).thresholds([0.12, 0.3, 0.55].map(t => gmax * t))(G)).join("path").attr("d", d3.geoPath()); }
    [1e20, 1e22, 1e24, 1e26].forEach(v => { g.append("text").attr("class", "ax").attr("x", -8).attr("y", y(v)).attr("dy", "0.32em").attr("text-anchor", "end").text(pow10(Math.round(Math.log10(v)))); });
    yearsX(g, x, h, new Date(2019, 0, 1), new Date(2026, 11, 31), narrow ? 2 : 1);
    g.append("line").attr("x1", 0).attr("x2", w).attr("y1", h + 0.5).attr("y2", h + 0.5).attr("stroke", G2);
    axTitles(g, { x: "Release date", xAt: [w / 2, h + 40], y: "Training compute (operations)", yAt: [-m.l + 8, 0, h] });
    // the selected rule's reach, under everything
    this.reach = g.append("path").attr("fill", INK).attr("fill-opacity", 0.035).attr("stroke", INK).attr("stroke-opacity", 0.55).attr("stroke-dasharray", "1 3").attr("stroke-width", 1);
    this.mark = g.append("g");
    // the two thresholds, named in the margin
    [[1e25, "EU AI Act, China"], [1e26, "Former US rule, California, Korea"]].forEach(([v, lab]) => {
      g.append("line").attr("x1", 0).attr("x2", w).attr("y1", y(v)).attr("y2", y(v)).attr("stroke", INK).attr("stroke-width", 1).attr("stroke-dasharray", "1 3");
      const t = g.append("text").attr("class", "ax").attr("x", 4).attr("y", y(v) - 6).style("fill", "#3c4043");
      t.append("tspan").style("font-weight", 500).text(pow10(Math.round(Math.log10(v))));
      if (!narrow) t.append("tspan").text("  " + lab); });
    // smaller runs
    g.append("g").selectAll("circle").data(pts.filter(r => r.c < 1e25)).join("circle").attr("cx", r => x(r.dt)).attr("cy", r => y(r.c)).attr("r", narrow ? 1.2 : 1.6).attr("fill", INK).attr("fill-opacity", 0.32);
    // the largest run to date
    let mx = 0; const fr = D.runs.slice().sort((a, b) => a.dt - b.dt).map(r => { mx = Math.max(mx, r.c); return { dt: r.dt, c: mx, r }; }).filter(d => d.c >= 1e20 && d.dt >= x.domain()[0]); fr.unshift({ dt: x.domain()[0], c: fr[0].c }); fr.push({ dt: NOW, c: mx });
    g.append("path").attr("d", d3.line().x(d => x(d.dt)).y(d => y(d.c)).curve(d3.curveStepAfter)(fr)).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4);
    // badges for the large runs, eased apart so none hides another, each tied to its true position
    const br = narrow ? 7.5 : 10.5, nodes = large.map(r => ({ r, x0: x(r.dt), y0: y(r.c), x: x(r.dt), y: y(r.c) }));
    const sim = d3.forceSimulation(nodes).force("x", d3.forceX(d => d.x0).strength(0.35)).force("y", d3.forceY(d => d.y0).strength(0.35)).force("c", d3.forceCollide(br + 1.6)).stop();
    for (let i = 0; i < 220; i++) sim.tick();
    nodes.forEach(n => { n.x = Math.max(br, Math.min(w - br, n.x)); n.y = Math.max(br, Math.min(h - br, n.y)); });
    const bg = g.append("g");
    bg.selectAll("line").data(nodes.filter(n => Math.hypot(n.x - n.x0, n.y - n.y0) > 3)).join("line").attr("x1", n => n.x0).attr("y1", n => n.y0).attr("x2", n => n.x).attr("y2", n => n.y).attr("stroke", R(0.8)).attr("stroke-width", 0.8).attr("stroke-opacity", 0.6);
    bg.selectAll("circle.true").data(nodes).join("circle").attr("class", "true").attr("cx", n => n.x0).attr("cy", n => n.y0).attr("r", 1.6).attr("fill", INK);
    this.badge = bg.selectAll("g.bd").data(nodes).join("g").attr("class", "bd").attr("transform", n => `translate(${n.x},${n.y})`).style("cursor", "default")
      .on("mousemove", (ev, n) => { const r = n.r; showTip(ev, `<b>${r.name}</b>${r.org ? `<div class="t-muted">${r.org}</div>` : ""}${trow("Released", mdate(r.dt))}${trow("Training compute", sci(r.c) + " operations")}${trow("Weights", r.open ? "open" : "closed")}${trow("Rules that applied", r.duties.length ? r.duties.map(k => (F3R.find(q => q.k === k) || { label: k }).label).join(", ") : "none")}`); d3.select(ev.currentTarget).raise(); })
      .on("mouseleave", hideTip);
    this.badge.append("circle").attr("class", "bd-o").attr("r", br).attr("stroke-width", 1.6);
    this.badge.append("circle").attr("r", br * 0.66).attr("fill", "#fff");
    this.badge.filter(n => ORG_LOGO[n.r.org]).append("image").attr("href", n => logoUrl(n.r.org)).attr("x", -br * 0.5).attr("y", -br * 0.5).attr("width", br).attr("height", br).style("pointer-events", "none");
    this.badge.filter(n => !ORG_LOGO[n.r.org]).append("circle").attr("r", br * 0.3).attr("fill", R(0.8));
    // the frontier's end, named
    // hover any smaller run for its name
    const del = d3.Delaunay.from(pts, r => x(r.dt), r => y(r.c)), ring = g.append("circle").attr("r", 6).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.3).attr("opacity", 0).style("pointer-events", "none");
    g.insert("rect", ":first-child").attr("width", w).attr("height", h).attr("fill", "transparent").on("mousemove", ev => { const [px, py] = d3.pointer(ev), r = pts[del.find(px, py)]; if (!r || Math.hypot(x(r.dt) - px, y(r.c) - py) > 14) { ring.attr("opacity", 0); hideTip(); return; }
      ring.attr("cx", x(r.dt)).attr("cy", y(r.c)).attr("opacity", 1); showTip(ev, `<b>${r.name}</b>${r.org ? `<div class="t-muted">${r.org}</div>` : ""}${trow("Released", mdate(r.dt))}${trow("Training compute", sci(r.c) + " operations")}`); })
      .on("mouseleave", () => { ring.attr("opacity", 0); hideTip(); });
    this.focus(false);
  },
  focus(anim) {
    if (!this.g) return;
    const R0 = F3R.find(r => r.k === this.sel), { x, y, w } = this, hit = r => R0.k === "any" ? r.duties.length > 0 : r.duties.includes(R0.k), dur = anim && !reduceMotion ? 450 : 0, end = new Date(2027, 0, 1);
    (dur ? this.badge.select(".bd-o").transition().duration(dur) : this.badge.select(".bd-o")).attr("fill", n => hit(n.r) ? INK : "#fbeae6").attr("stroke", n => hit(n.r) ? "#fff" : R(0.8));
    const rs = R0.k === "any" ? F3R.filter(r => r.s) : [R0];
    let d = "", lx = 0, ly = 0;
    if (R0.k === "any") {
      const ms = d3.timeMonth.range(x.domain()[0], end).concat([end]), th = mo => d3.min(rs.filter(r => r.s <= mo && (!r.e || mo < r.e)), r => r.t), pts = [];
      ms.forEach((mo, i) => { const t = th(mo), prev = i ? th(ms[i - 1]) : undefined; if (t !== prev) { if (prev !== undefined) pts.push([x(mo), y(prev)]); pts.push([x(mo), t !== undefined ? y(t) : 0]); } });
      if (th(ms[ms.length - 1]) !== undefined) pts.push([w, y(th(ms[ms.length - 1]))]);
      if (pts.length) { d = `M${pts[0][0]},0` + pts.map(p => `L${p[0]},${p[1]}`).join("") + `L${pts[pts.length - 1][0]},0Z`; lx = pts[0][0]; ly = 0; }
    } else { const x0 = Math.max(0, x(R0.s)), x1 = Math.min(w, x(R0.e || end)); d = `M${x0},0H${x1}V${y(R0.t)}H${x0}Z`; lx = x0; ly = 0; }
    this.reach.attr("d", d); if (dur) this.reach.attr("opacity", 0).transition().duration(dur).attr("opacity", 1);
    this.mark.selectAll("*").remove(); chartMark(this.mark, lx, 0, Math.max(14, lx - 26), -16, 1);
    const sup = v => pow10(Math.round(Math.log10(v))), DESC = {
      any: ["Where any binding rule applies.", "The lowest threshold in force at each date, across the US executive order, the EU AI Act, California, Korea and China."],
      eo14110: ["US Executive Order 14110.", `Required reporting of training runs above ${sup(1e26)} operations, January 2024 to January 2025.`],
      euai: ["EU AI Act.", `Providers must notify the Commission of models trained above ${sup(1e25)} operations, from August 2025.`],
      sb53: ["California SB 53.", `Obligations for developers of models trained above ${sup(1e26)} operations, from January 2026.`],
      korea: ["Korea AI Basic Act.", `Obligations for models trained above ${sup(1e26)} operations, from January 2026.`],
      china: ["China's generative AI measures.", `Apply to services offered in China; we count runs above ${sup(1e25)} operations from August 2023.`] };
    chartKeys("#f3-key", [[1, ...DESC[R0.k]]]);
    const L = D.runs.filter(r => r.c >= 1e25), k = L.filter(hit).length;
    liveTitle("#f3-pick-name", R0.k === "any" ? "Any binding rule" : R0.label, `reached ${k} of ${L.length} runs above 10²⁵`);
  },
};

/* ================================================================
   Figure: the threshold ladder. One row per date; one dot per tracked
   facility, placed at the largest training run it could perform in
   100 days. Drag the threshold to count the facilities beyond it.
   ================================================================ */
const F4 = {
  // drawn like Figure 10: one row per quarter; the solid crimson bar counts the facilities that could train beyond the chosen legal
  // threshold within 100 days, the hatched bar the rest of those tracked; one label after each bar gives "beyond of all"
  init() {
    this.qs = d3.timeMonth.every(3).range(new Date(2023, 0, 1), new Date(2026, 10, 2)).concat([new Date(2026, 10, 1)]);
    this.rows = this.qs.map(t => { const ops = D.facilities.map(f => capAt(f, t)[0] * UTILK).filter(v => v > 0); return { t, n: ops.length, e25: ops.filter(o => o >= 1e25).length, e26: ops.filter(o => o >= 1e26).length }; });
    this.th = 1e26;
    seg("f4-th", [["1e25", "EU AI Act"], ["1e26", "Former US rule, California, Korea"]], "1e26", v => this.move(+v, true));
    responsive("#f4-wrap", w => this.draw(w));
    legend("#f4-legend", [{ type: "sq", color: R(0.55), label: "Could train beyond the threshold within 100 days" }, { type: "hatch", color: INK, label: "Tracked, but below it" }]);
  },
  draw(W) {
    const narrow = W < 640, lw = narrow ? 96 : 112, rw = narrow ? 62 : 96, rh = 24, m = { t: 14, b: 52 }, n = this.rows.length, hh = n * rh, H = m.t + hh + m.b, svg = sized("f4", W, H), w = W - lw - rw, pat = hatch(svg, "f4h", R(0.55));
    const N = d3.max(this.rows, r => r.n), x = d3.scaleLinear().domain([0, N]).nice().range([0, w]), g = svg.append("g").attr("transform", `translate(${lw},${m.t})`);
    Object.assign(this, { x });
    x.ticks(5).forEach(v => { g.append("line").attr("class", "grid").attr("x1", x(v)).attr("x2", x(v)).attr("y1", -4).attr("y2", hh); g.append("text").attr("class", "ax").attr("x", x(v)).attr("y", hh + 18).attr("text-anchor", "middle").text(v); });
    axTitles(g, { x: "Facilities", xAt: [w / 2, hh + 40], y: "Quarter", yAt: [-lw + 8, 0, hh] });
    this.rowG = g.selectAll("g.rw").data(this.rows).join("g").attr("class", "rw").attr("transform", (d, i) => `translate(0,${i * rh})`).style("cursor", "pointer");
    this.rowG.append("rect").attr("x", -lw).attr("width", W).attr("height", rh).attr("fill", "transparent");
    this.rowG.append("text").attr("class", "lab-xs").attr("x", -10).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").html(d => `<tspan class="b">${d3.timeFormat("%b")(d.t)} ${d.t.getFullYear()}</tspan>`);
    this.rowG.append("rect").attr("x", 0).attr("y", 5).attr("height", rh - 10).attr("rx", 2).attr("width", d => Math.max(0, x(d.n))).attr("fill", pat).attr("stroke", R(0.55));
    this.bar = this.rowG.append("rect").attr("x", 0).attr("y", 5).attr("height", rh - 10).attr("rx", 2).attr("fill", R(0.55)).attr("width", 0);
    this.lab = this.rowG.append("text").attr("class", "lab-xs").attr("x", d => x(d.n) + 6).attr("y", rh / 2).attr("dy", "0.32em");
    this.rowG.on("mousemove", (ev, d) => { this.rowG.attr("opacity", q => q === d ? 1 : 0.35); showTip(ev, `<b>${mdate(d.t)}</b>${trow("Facilities tracked", d.n)}${trow("Could train beyond 10²⁵", d.e25)}${trow("Could train beyond 10²⁶", d.e26)}`); })
      .on("mouseleave", () => { this.rowG.attr("opacity", 1); hideTip(); });
    this.move(this.th, false);
  },
  move(v, anim) {
    this.th = v = v >= 3e25 ? 1e26 : 1e25; const { x } = this, k = d => v === 1e26 ? d.e26 : d.e25, dur = anim && !reduceMotion ? 600 : 0;
    (dur ? this.bar.transition().duration(dur).ease(d3.easeCubicInOut) : this.bar).attr("width", d => x(k(d)));
    this.lab.html(d => `<tspan class="b">${k(d)}</tspan><tspan fill="#8a8279"> of ${d.n}</tspan>`);
    const last = this.rows[this.rows.length - 1];
    liveTitle("#f4-name", `Beyond ${v === 1e26 ? "10²⁶" : "10²⁵"} today`, `${k(last)} of ${last.n}`);
    d3.selectAll("#f4-th button").classed("on", d => +d[0] === v);
  },
};








/* ================================================================
   Figure: how long open-weight models take to catch up. Each row is a
   new closed-model record on the Capabilities Index; the bar runs to
   the month an open model matched it.
   ================================================================ */
const F5A = {
  init() {
    const E = D.eci_models.map(m => ({ ...m, dt: new Date(m.date + "T12:00:00") })).sort((a, b) => a.dt - b.dt);
    let best = 0; this.recs = [];
    E.forEach(m => { if (!m.open && m.eci > best + 0.5) { best = m.eci; if (m.dt >= new Date(2023, 0, 1)) { const o = E.find(q => q.open && q.eci >= m.eci && q.dt >= m.dt); this.recs.push({ c: m, o, lag: (o ? o.dt - m.dt : NOW - m.dt) / (30.44 * 864e5) }); } } });
    this.order = "date";
    seg("f5a-sort", [["date", "In release order"], ["lag", "By wait"]], this.order, v => { this.order = v; this.layout(true); }); d3.select("#f5a-sort-name").text("Each closed-model record");
    responsive("#f5a-wrap", w => this.draw(w));
    legend("#f5a-legend", [{ type: "sq", color: R(0.55), label: "Months until an open model matched the record" }, { type: "hatch", color: INK, label: "⏳ Not yet matched: months so far" }]);
  },
  draw(W) {
    const narrow = W < 640, lw = narrow ? 168 : 236, rw = narrow ? 34 : 172, rh = 24, m = { t: 30, b: 52 }, H = m.t + this.recs.length * rh + m.b, svg = sized("f5a", W, H), w = W - lw - rw, pat = hatch(svg, "f5ah", R(0.55));
    const x = d3.scaleLinear().domain([0, 16]).range([0, w]), g = svg.append("g").attr("transform", `translate(${lw},${m.t})`), hh = this.recs.length * rh;
    Object.assign(this, { g, rh });
    [0, 4, 8, 12, 16].forEach(v => { g.append("line").attr("class", "grid").attr("x1", x(v)).attr("x2", x(v)).attr("y1", -6).attr("y2", hh); g.append("text").attr("class", "ax").attr("x", x(v)).attr("y", hh + 18).attr("text-anchor", "middle").text(v); });
    axTitles(g, { x: narrow ? "Months until matched" : "Months until an open-weight model matched the record", xAt: [w / 2, hh + 40], y: narrow ? "Closed-model record" : "Closed-model record (release date)", yAt: [-lw + 8, 0, hh] });
    const med = d3.median(this.recs.filter(d => d.o && d.c.dt >= new Date(2024, 0, 1)), d => d.lag);
    g.append("line").attr("x1", x(med)).attr("x2", x(med)).attr("y1", -4).attr("y2", hh).attr("stroke", INK).attr("stroke-dasharray", "4 3");
    { const t = `Median ${med.toFixed(1)} mo`, pw = t.length * 6.6 + 18, q = g.append("g").attr("transform", `translate(${x(med)},-14)`); q.append("rect").attr("x", -pw / 2).attr("y", -10).attr("width", pw).attr("height", 20).attr("rx", 10).attr("fill", INK); q.append("text").attr("class", "pill-t").attr("text-anchor", "middle").attr("dy", "0.34em").text(t); }
    this.rows = g.selectAll("g.rw").data(this.recs).join("g").attr("class", "rw").style("cursor", "pointer");
    this.rows.append("rect").attr("x", -lw).attr("width", W).attr("y", 0).attr("height", rh).attr("fill", "transparent");
    this.rows.append("image").attr("x", -22).attr("y", rh / 2 - 7).attr("width", 14).attr("height", 14).attr("href", d => logoUrl(d.c.org)).style("pointer-events", "none");
    if (!narrow) this.rows.append("text").attr("class", "lab-xs").attr("x", -30).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").attr("fill", "#8a8279").text(d => d3.timeFormat("%b %Y")(d.c.dt));
    this.rows.append("text").attr("class", "lab-xs").attr("x", narrow ? -30 : -96).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").html(d => `<tspan class="b">${d.c.name.replace(/ \((\w+ \d{4})\)/, "")}</tspan>`);
    this.rows.append("rect").attr("class", "bar").attr("x", 0).attr("y", 5).attr("height", rh - 10).attr("rx", 2).attr("width", d => x(Math.min(16, d.lag))).attr("fill", d => d.o ? R(0.55) : pat).attr("stroke", d => d.o ? "none" : R(0.55));
    this.rows.append("text").attr("class", "bar-v").attr("x", d => x(Math.min(16, d.lag)) - 6).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").style("fill", d => d.o ? "#fff" : R(0.75)).text(d => x(Math.min(16, d.lag)) > 30 ? d.lag.toFixed(0) : "");
    this.rows.filter(d => d.o && !narrow).append("image").attr("x", d => x(Math.min(16, d.lag)) + 7).attr("y", rh / 2 - 7).attr("width", 14).attr("height", 14).attr("href", d => logoUrl(d.o.org)).style("pointer-events", "none");
    this.rows.append("text").attr("class", "lab-xs").attr("x", d => x(Math.min(16, d.lag)) + (d.o && !narrow ? 26 : 6)).attr("y", rh / 2).attr("dy", "0.32em").html(d => d.o ? (narrow ? "" : d.o.name.replace(/ \((\w+ \d{4})\)/, "")) : `<tspan class="f5a-wait">⏳</tspan>`);
    this.rows.on("mousemove", (ev, d) => { this.rows.attr("opacity", q => q === d ? 1 : 0.35).style("filter", q => q === d ? "drop-shadow(0 0 2.5px rgba(173,23,89,.55))" : null); showTip(ev, `<b>${d.c.name}</b> · ${d.c.org}<div class="t-muted">New closed-model record, ${mdate(d.c.dt)}: ECI ${d.c.eci.toFixed(1)}</div>${d.o ? trow("First open model to match", d.o.name + " · " + d.o.org) + trow("Matched", mdate(d.o.dt)) + trow("Wait", d.lag.toFixed(1) + " months") : `<div class="t-muted">Not matched yet, ${d.lag.toFixed(1)} months on</div>`}`); }).on("mouseleave", () => { this.rows.attr("opacity", 1).style("filter", null); hideTip(); });
    this.layout(false);
  },
  layout(anim) {
    const key = this.order === "date" ? (a, b) => a.c.dt - b.c.dt : (a, b) => b.lag - a.lag;
    this.recs.slice().sort(key).forEach((d, i) => { d.ri = i; });
    (anim && !reduceMotion ? this.rows.transition().duration(700).ease(d3.easeCubicInOut) : this.rows).attr("transform", d => `translate(0,${d.ri * this.rh})`);
  },
};

/* ================================================================
   Figure: open-weight delay on every benchmark, month by month.
   ================================================================ */
const F5_STEP = [0.5, 2, 4, 6, 9, 12, 15], F5_COL = d3.range(8).map(i => R(0.06 + i * 0.085));
const F5 = {
  init() {
    this.rows = D.bench_lag.filter(r => r.released >= "2023-06-01");
    this.mon = d3.timeMonth.range(new Date(2024, 0, 1), new Date(2026, 11, 1)).map(d3.timeFormat("%Y-%m"));
    this.col = v => { if (v == null) return "#f3efe9"; const i = F5_STEP.findIndex(t => v < t); return F5_COL[i < 0 ? F5_COL.length - 1 : i]; };
    this.sort = "median";
    seg("f5-sort", [["median", "By median delay"], ["released", "By release date"], ["latest", "By latest delay"]], this.sort, v => { this.sort = v; this.sortRows(true); }); d3.select("#f5-sort-name").text("Months behind, by benchmark");
    responsive("#f5-wrap", w => this.draw(w));
    legend("#f5-legend", [{ type: "ramp", color: `linear-gradient(90deg, ${F5_COL.map((c, i, a) => `${c} ${100 * i / a.length}%, ${c} ${100 * (i + 1) / a.length}%`).join(",")})`, label: "Months the best open-weight model trails, 0 to 15+" }, { type: "sq", color: "#f3efe9", label: "No comparison that month" }]);
  },
  draw(W) {
    const narrow = W < 640, lw = narrow ? 120 : 212, rw = narrow ? 70 : 84, rh = narrow ? 12 : 15, n = this.mon.length, w = W - lw - rw, H = 26 + this.rows.length * rh + 52, svg = sized("f5", W, H), cw = w / n;
    const gb = svg.append("g").attr("transform", `translate(${lw},22)`), self = this;
    gb.append("text").attr("class", "ax").attr("x", w + 6).attr("y", -8).text(narrow ? "Med." : "Median");
    this.brow = gb.selectAll("g.r").data(this.rows).join("g").attr("class", "r");
    const vcol = gb.append("rect").attr("y", -4).attr("height", this.rows.length * rh + 8).attr("width", Math.max(2, cw)).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1).attr("opacity", 0).style("pointer-events", "none"); this.vcol = vcol;
    this.brow.append("text").attr("class", "lab-xs").attr("x", -8).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").style("font-size", narrow ? "10px" : null).text(r => { const L = narrow ? 17 : 30; return r.benchmark.length > L ? r.benchmark.slice(0, L - 1) + "…" : r.benchmark; });
    this.brow.each(function (r) { const s = new Map((D.bench_series[r.benchmark] || []).map(([d, v]) => [d.slice(0, 7), v]));
      d3.select(this).selectAll("rect.c").data(self.mon).join("rect").attr("class", "c").attr("x", (mm, j) => j * cw + 0.8).attr("y", 1.2).attr("width", Math.max(1, cw - 1.6)).attr("height", rh - 2.4).attr("rx", 1.5).attr("fill", mm => self.col(s.has(mm) ? s.get(mm) : null))
        .on("mousemove", (ev, mm) => { self.brow.attr("opacity", q => q === r ? 1 : 0.45); self.vcol.attr("x", self.mon.indexOf(mm) * cw).attr("opacity", 0.8); showTip(ev, `<b>${r.benchmark}</b>${trow(mdate(new Date(mm + "-15")), s.has(mm) ? (s.get(mm) <= 0.05 ? "open models level" : s.get(mm).toFixed(1) + " months behind") : "no data")}${trow("Median since 2025", r.median_lag.toFixed(1) + " months")}${trow("Released", r.released)}${trow("Models tested", `${r.n_open} open · ${r.n_closed} closed`)}`); })
        .on("mouseleave", () => { self.brow.attr("opacity", 1); self.vcol.attr("opacity", 0); hideTip(); }); });
    const mb = d3.scaleLinear().domain([0, 22]).range([0, narrow ? 18 : 44]).clamp(true);
    this.brow.append("rect").attr("x", w + 8).attr("y", rh / 2 - 3).attr("height", 6).attr("rx", 2).attr("width", r => Math.max(1.5, mb(Math.max(0, r.median_lag)))).attr("fill", R(0.55));
    this.brow.append("text").attr("class", "ax").attr("x", r => w + 12 + mb(Math.max(0, r.median_lag))).attr("y", rh / 2).attr("dy", "0.32em").text(r => r.median_lag.toFixed(1));
    this.mon.forEach((mm, j) => { if (mm.endsWith("-01")) gb.append("text").attr("class", "ax").attr("x", j * cw).attr("y", this.rows.length * rh + 18).text(mm.slice(0, 4)); });
    axTitles(gb, { x: "Month", xAt: [w / 2, this.rows.length * rh + 40], y: "Benchmark", yAt: [-lw + 8, 0, this.rows.length * rh] });
    this.rh = rh; this.cw = cw; this.sortRows(false);
  },
  sortRows(anim) {
    const key = { median: (a, b) => a.median_lag - b.median_lag, released: (a, b) => d3.ascending(a.released, b.released), latest: (a, b) => a.last_lag - b.last_lag }[this.sort];
    this.rows.slice().sort(key).forEach((r, i) => { r.ri = i; });
    (anim && !reduceMotion ? this.brow.transition().duration(900).delay(r => r.ri * 12).ease(d3.easeCubicInOut) : this.brow).attr("transform", r => `translate(0,${r.ri * this.rh})`);
  },
};

/* ================================================================
   Figure. Who serves open models: every company hosting Chinese
   open-weight models on OpenRouter, packed by headquarters and sized
   by the number of endpoints it runs.
   ================================================================ */
const F6K = ["US-headquartered", "Chinese parent company", "Other country", "Headquarters not listed"], F6C = [R(0.72), R(0.45), R(0.24), G2];
const F6 = {
  // Figure 13: every provider as a badge with its logo, packed by where it is headquartered; beneath, each Chinese developer's endpoints split the same way
  init() { responsive("#f6-wrap", w => this.draw(w)); legend("#f6-legend", F6K.map((k, i) => ({ type: "sq", color: F6C[i], label: ["US-headquartered", "Chinese-owned", "Other countries", "Not listed"][i] }))); },
  draw(W) {
    const narrow = W < 640, gap = narrow ? 14 : 34, names = ["US-headquartered", "Chinese-owned", "Other countries", "Not listed"];
    const groups = F6K.map((k, gi) => { const ps = D.providers.filter(p => p.cat === k); return { k, gi, ps, n: d3.sum(ps, p => p.n) }; });
    const unit = groups.map(gr => 2 * Math.sqrt(gr.n)), sc = Math.min((W - 8 - gap * 3) / d3.sum(unit), (narrow ? 200 : 236) / d3.max(unit)), rMax = d3.max(unit) * sc / 2, totW = d3.sum(unit) * sc + gap * 3;
    const base = 2 * rMax + 6, TG = { "US-headquartered providers": 0, "Chinese-owned providers": 1, "Other countries": 2, "Headquarters not listed": 3 };
    const devs = d3.rollups(D.flows, v => d3.sum(v, f => f.v), f => f.s).map(([s, v]) => ({ s, v, seg: [0, 1, 2, 3].map(gi => d3.sum(D.flows.filter(f => f.s === s && TG[f.t] === gi), f => f.v)) })).sort((a, b) => a.s.startsWith("Other") - b.s.startsWith("Other") || b.v - a.v);
    const rh = 24, by0 = base + 92, lw = narrow ? 120 : 190, vw = 40, bw = W - lw - vw, H = by0 + devs.length * rh + 52, svg = sized("f6", W, H), defs = svg.append("defs");
    // the packs
    let x0 = (W - totW) / 2;
    groups.forEach((gr, gi) => { const R0 = unit[gi] * sc / 2, cx = x0 + R0, cy = base - R0; x0 += 2 * R0 + gap;
      const root = d3.hierarchy({ children: gr.ps.map(p => ({ ...p })) }).sum(d => d.n || 0).sort((a, b) => b.value - a.value);
      d3.pack().size([2 * R0, 2 * R0]).padding(narrow ? 1.2 : 2)(root);
      const pg = svg.append("g").attr("transform", `translate(${cx - R0},${cy - R0})`);
      pg.append("circle").attr("cx", R0).attr("cy", R0).attr("r", R0 + 3).attr("fill", "#f6f3ef").attr("stroke", G1);
      const leaf = pg.selectAll("g").data(root.leaves()).join("g").attr("transform", d => `translate(${d.x},${d.y})`).style("cursor", "default")
        .on("mousemove", (ev, d) => { d3.select(ev.currentTarget).select("circle").attr("stroke", INK).attr("stroke-width", 2); showTip(ev, `<b>${d.data.provider}</b><div class="t-muted">${names[gi]}</div>${trow("Endpoints serving Chinese models", d.data.n)}`); })
        .on("mouseleave", ev => { d3.select(ev.currentTarget).select("circle").attr("stroke", "#fff").attr("stroke-width", 1); hideTip(); });
      leaf.append("circle").attr("r", d => d.r).attr("fill", F6C[gi]).attr("stroke", "#fff").attr("stroke-width", 1);
      leaf.filter(d => d.r >= (narrow ? 7 : 9) && PROV_LOGO[d.data.provider]).each(function (d, i) { const q = d3.select(this), id = `f6c-${gi}-${i}`, rr = d.r * 0.72;
        defs.append("clipPath").attr("id", id).append("circle").attr("r", rr);
        q.append("circle").attr("r", rr).attr("fill", "#fff");
        q.append("image").attr("href", favUrl(PROV_LOGO[d.data.provider])).attr("x", -rr * 0.78).attr("y", -rr * 0.78).attr("width", rr * 1.56).attr("height", rr * 1.56).attr("clip-path", `url(#${id})`).style("pointer-events", "none"); });
      const t = svg.append("text").attr("x", cx).attr("y", base + 26).attr("text-anchor", "middle");
      t.append("tspan").attr("class", "pk-big").text(gr.n);
      t.append("tspan").attr("class", "pk-cap").attr("x", cx).attr("dy", "1.4em").style("font-size", narrow ? "11px" : null).text(narrow ? ["US", "Chinese", "Other", "Not listed"][gi] : names[gi]); });
    // whose models: one stacked bar per developer, split by the kind of company serving it
    const xs = d3.scaleLinear().domain([0, d3.max(devs, d => d.v)]).nice().range([0, bw]), bg = svg.append("g").attr("transform", `translate(${lw},${by0})`), hh = devs.length * rh;
    svg.append("text").attr("class", "f1-ch").attr("x", 0).attr("y", by0 - 16).text("Whose models they serve");
    xs.ticks(5).forEach(v => { bg.append("line").attr("class", "grid").attr("x1", xs(v)).attr("x2", xs(v)).attr("y1", -4).attr("y2", hh); bg.append("text").attr("class", "ax").attr("x", xs(v)).attr("y", hh + 16).attr("text-anchor", "middle").text(v); });
    axTitles(bg, { x: narrow ? "Endpoints" : "Endpoints serving the developer's open-weight models", xAt: [bw / 2, hh + 38] });
    const row = bg.selectAll("g.dv").data(devs).join("g").attr("class", "dv").attr("transform", (d, i) => `translate(0,${i * rh})`);
    row.filter(d => ORG_LOGO[d.s]).append("image").attr("href", d => logoUrl(d.s)).attr("x", -lw).attr("y", rh / 2 - 7).attr("width", 14).attr("height", 14);
    row.filter(d => !ORG_LOGO[d.s]).append("text").attr("x", -lw + 7).attr("y", rh / 2).attr("dy", "0.35em").attr("text-anchor", "middle").style("font-size", "11px").text("➕");
    row.append("text").attr("class", "lab-xs").attr("x", -lw + 20).attr("y", rh / 2).attr("dy", "0.32em").html(d => `<tspan class="b">${narrow ? d.s.replace(/ \(.*\)/, "").replace("Other Chinese developers", "Others") : d.s.replace("Other Chinese developers", "Other developers")}</tspan>`);
    row.each(function (d) { let c = 0; const q = d3.select(this); d.seg.forEach((v, gi) => { if (!v) return; q.append("rect").attr("x", xs(c) + (c ? 1 : 0)).attr("y", 5).attr("height", rh - 10).attr("rx", 2).attr("width", Math.max(1, xs(c + v) - xs(c) - (c ? 1 : 0))).attr("fill", F6C[gi])
        .on("mousemove", ev => showTip(ev, `<b>${d.s}</b><div class="t-muted">served by ${names[gi]} providers</div>${trow("Endpoints", v)}${trow("Share of its endpoints", pct(v / d.v))}`)).on("mouseleave", hideTip); c += v; });
      q.append("text").attr("class", "lab-xs").attr("x", xs(d.v) + 6).attr("y", rh / 2).attr("dy", "0.32em").html(`<tspan class="b">${d.v}</tspan>`); });
  },
};

/* ================================================================
   Figure: what each jurisdiction's rules reach, stage by stage, at the
   end of 2024 and today. Switch the date to see what changed.
   ================================================================ */
const F7L = ["Chip exports", "Compute clusters", "Training runs", "Pre-release testing", "Incident reporting", "Open-weight release"];
const F7J = ["US federal", "EU", "California", "Korea", "China", "New York"];
const F7I = [
  { j: "US federal", name: "US export controls on advanced chips", s: new Date(2022, 9, 7), e: null, duties: { 0: 2 }, note: { 0: "Licences required to export the most advanced AI chips to China and other destinations; tightened in 2023 and 2024." } },
  { j: "US federal", name: "AI Diffusion Rule", s: new Date(2025, 0, 15), e: new Date(2025, 4, 13), never: true, gone: "Rescinded", duties: { 0: 2, 5: 1 }, note: { 0: "Would have capped advanced-chip exports worldwide by country tier. Rescinded on 13 May 2025, before compliance was due.", 5: "Would have controlled exports of the weights of the most capable closed models; open weights were exempt. Never took effect." } },
  { j: "US federal", name: "Executive Order 14110", s: EO[0], e: EO[1], gone: "Revoked", duties: { 1: 2, 2: 2, 3: 1 }, note: { 1: "Report clusters above 10²⁰ op/s and their location to Commerce.", 2: "Report training runs above 10²⁶ operations.", 3: "Report the results of red-team testing." } },
  { j: "US federal", name: "US order of June 2026", s: new Date(2026, 5, 2), e: null, voluntary: true, duties: { 3: 1 }, note: { 3: "Opt-in 30-day review before release; no obligation." } },
  { j: "EU", name: "EU AI Act, general-purpose AI", s: new Date(2025, 7, 2), e: null, enf: new Date(2026, 7, 2), duties: { 2: 2, 3: 2, 4: 2, 5: 1 }, note: { 2: "Notify the Commission within two weeks of crossing 10²⁵ operations.", 3: "Evaluate models, including adversarial testing.", 4: "Report serious incidents to the AI Office.", 5: "Systemic-risk models get no open-source exemption, but release itself is not reviewed." } },
  { j: "California", name: "California SB 53", s: new Date(2026, 0, 1), e: null, duties: { 3: 1, 4: 2 }, note: { 3: "Publish a safety framework and a transparency report at release.", 4: "Report critical safety incidents to the state within 15 days." } },
  { j: "Korea", name: "Korea AI Basic Act", s: new Date(2026, 0, 22), e: null, duties: { 3: 1, 4: 1 }, note: { 3: "Identify, assess and mitigate risks for models above 10²⁶ operations.", 4: "Monitor and respond to safety incidents." } },
  { j: "China", name: "China generative AI measures", s: new Date(2023, 7, 15), e: null, duties: { 3: 2, 4: 1 }, note: { 3: "Security assessment and algorithm filing before public service in China.", 4: "Remedy and report unlawful content." } },
  { j: "New York", name: "New York RAISE Act", s: new Date(2027, 0, 1), e: null, duties: { 3: 1, 4: 2 }, note: { 3: "Publish safety protocols.", 4: "Report safety incidents within 72 hours." } }];
const F7 = {
  init() {
    this.when = "now"; this.T = { y2024: new Date(2024, 11, 31), now: NOW };
    seg("f7-t", [["y2024", "Before the revocation"], ["now", "Today"]], this.when, v => { this.when = v; this.update(true); });
    responsive("#f7-wrap", w => this.draw(w));
    legend("#f7-legend", [{ type: "sq", color: INK, label: "Binding duty" }, { type: "sq", color: R(0.16), label: "Partial or voluntary" }, { type: "outline", color: INK, label: "Revoked or rescinded" }]);
  },
  state(j, li, T) {
    const its = F7I.filter(i => i.j === j && i.duties[li]); if (!its.length) return { k: "none", its };
    const act = its.filter(i => !i.never && i.s <= T && (!i.e || T < i.e));
    if (act.some(i => i.duties[li] === 2 && !i.voluntary && !(i.enf && T < i.enf))) return { k: "bind", its, label: "Binding" };
    if (act.length) return { k: "part", its, label: act.some(i => i.voluntary) ? "Voluntary" : act.some(i => i.enf && T < i.enf) ? "Not yet enforced" : "Partial" };
    const past = its.filter(i => i.s <= T || i.never); if (past.length) return { k: "gone", its, label: past[0].gone || "Lapsed" };
    return { k: "soon", its, label: `From ${d3.min(its, i => i.s).getFullYear()}` };
  },
  draw(W) {
    const narrow = W < 640, lw = narrow ? 104 : 170, rw = narrow ? 24 : 70, cw = (W - lw - rw) / F7J.length, rh = narrow ? 48 : 60, top = 62, H = top + F7L.length * rh + 6, svg = sized("f7", W, H);
    Object.assign(this, { narrow });
    axTitles(svg, { x: "Jurisdiction", xAt: [lw + (W - lw - rw) / 2, top - 40], y: narrow ? "Stage" : "Stage of frontier AI", yAt: [7, top, top + F7L.length * rh] });
    F7J.forEach((j, c) => svg.append("text").attr("class", "colh").attr("x", lw + c * cw + cw / 2).attr("y", top - 16).attr("text-anchor", "middle").text(narrow ? j.replace("US federal", "US").replace("California", "Calif.").replace("New York", "NY") : j));
    if (!narrow) svg.append("text").attr("class", "colh").attr("x", W - 4).attr("y", top - 16).attr("text-anchor", "end").text("Binding");
    const SHORTL = { "Chip exports": "Chip exports", "Compute clusters": "Clusters", "Training runs": "Training", "Pre-release testing": "Testing", "Incident reporting": "Incidents", "Open-weight release": "Open weights" };
    F7L.forEach((L, r) => svg.append("text").attr("class", "lab b").attr("x", 20).attr("y", top + r * rh + rh / 2).attr("dy", "0.32em").style("font-size", narrow ? "11.5px" : null).text(narrow ? SHORTL[L] || L : L));
    const cells = []; F7L.forEach((L, r) => F7J.forEach((j, c) => cells.push({ r, c, j, L })));
    const pad = narrow ? 3 : 5, iw = cw - 2 * pad, ih = rh - 2 * pad;
    this.cell = svg.append("g").selectAll("g").data(cells).join("g").attr("transform", d => `translate(${lw + d.c * cw + pad},${top + d.r * rh + pad})`);
    this.cell.append("rect").attr("width", iw).attr("height", ih).attr("rx", 8);
    this.cell.append("text").attr("class", "gc-t").attr("x", iw / 2).attr("y", ih / 2).attr("dy", "0.32em").attr("text-anchor", "middle");
    this.cell.on("mousemove", (ev, d) => { const st = this.state(d.j, d.r, this.T[this.when]); showTip(ev, `<b>${d.j} · ${d.L}</b>${st.its.length ? st.its.map(i => `<div style="margin-top:6px"><b style="font-weight:500">${i.name}</b><div class="t-muted">${mdate(i.s)}${i.e ? " to " + mdate(i.e) : " onwards"}${i.never ? ", never in force" : i.voluntary ? ", voluntary" : ""}</div>${i.note[d.r]}</div>`).join("") : '<div class="t-muted">No duty at this stage</div>'}`); }).on("mouseleave", hideTip);
    this.tally = svg.append("g").selectAll("text").data(F7L).join("text").attr("class", "tally").attr("x", W - 4).attr("y", (L, r) => top + r * rh + rh / 2).attr("dy", "0.32em").attr("text-anchor", "end");
    this.update(false);
  },
  update(anim) {
    liveTitle('#f7-t-name', "Rules in force", this.when === 'now' ? 'November 2026' : 'end of 2024');
    const T = this.T[this.when], dur = anim && !reduceMotion ? 450 : 0, st = d => this.state(d.j, d.r, T);
    this.cell.select("rect").transition().duration(dur).attr("fill", d => ({ bind: INK, part: R(0.16), gone: "#fff", soon: "#fff", none: "#f6f3ef" })[st(d).k]).attr("stroke", d => ({ bind: "none", part: "none", gone: "#8a8279", soon: G2, none: "none" })[st(d).k]).attr("stroke-dasharray", d => st(d).k === "gone" ? "4 3" : st(d).k === "soon" ? "2 3" : null).attr("stroke-width", 1.2);
    const SHORT = { Binding: "Bind", Partial: "Part", Voluntary: "Vol.", "Not yet enforced": "Soon", Revoked: "Rev.", Rescinded: "Resc.", Lapsed: "Lapsed" }, lab = l => !this.narrow ? l : SHORT[l] || (l.startsWith("From 20") ? "’" + l.slice(7) : l.slice(0, 5));
    this.cell.select("text").text(d => { const s = st(d); return s.k === "none" ? "" : lab(s.label); }).style("fill", d => ({ bind: "#fff", part: R(0.85), gone: "#6b645c", soon: "#8a8279", none: INK })[st(d).k]).style("font-size", this.narrow ? "10px" : null);
    this.tally.text((L, r) => F7J.filter(j => this.state(j, r, T).k === "bind").length).classed("zero", (L, r) => !F7J.some(j => this.state(j, r, T).k === "bind"));
  },
};

/* ---------------- numbered markers on charts, keyed to a list beneath, in the style of the illustrations ---------------- */
function chartMark(g, x, y, bx, by, n = 1) {
  const q = g.append("g").attr("class", "cmark").attr("data-n", n).style("cursor", "pointer");
  q.append("line").attr("x1", x).attr("y1", y).attr("x2", bx).attr("y2", by).attr("stroke", "#8a8279").attr("stroke-width", 0.9);
  q.append("circle").attr("cx", x).attr("cy", y).attr("r", 3).attr("fill", INK).attr("stroke", "#fff").attr("stroke-width", 1.2);
  const bw = String(n).length > 1 ? String(n).length * 7 + 12 : 21; q.append("rect").attr("x", bx - bw / 2).attr("y", by - 10.5).attr("width", bw).attr("height", 21).attr("rx", 10.5).attr("fill", INK).attr("stroke", "#fff").attr("stroke-width", 2);
  q.append("text").attr("class", "pmark-t").attr("x", bx).attr("y", by).attr("dy", "0.35em").attr("text-anchor", "middle").text(n);
  return q;
}
const chartKey = (sel, head, body, n = 1) => d3.select(sel).html(`<li data-n="${n}"><span class="pk-n">${n}</span><span><b>${head}</b> ${body}</span></li>`);
const chartKeys = (sel, items) => d3.select(sel).html(items.map(([n, head, body]) => `<li data-n="${n}"><span class="pk-n">${n}</span><span><b>${head}</b> ${body}</span></li>`).join(""));
// pair a chart's numbered markers with its key, exactly as the illustrations do; onFocus(n) lets the chart highlight what the entry refers to
function linkKey(svgSel, listSel, onFocus = () => {}) {
  const marks = d3.select(svgSel).selectAll(".cmark"), li = d3.select(listSel).selectAll("li");
  const covers = (mn, n) => mn === n || (String(mn).includes("–") && n != null);
  const set = n => { marks.attr("opacity", function () { return n == null || covers(this.getAttribute("data-n"), n) || covers(n, this.getAttribute("data-n")) ? 1 : 0.25; });
    li.classed("on", function () { const k = this.getAttribute("data-n"); return n != null && (k === String(n) || String(n).includes("–")); }).classed("dim", function () { const k = this.getAttribute("data-n"); return n != null && !(k === String(n) || String(n).includes("–")); });
    onFocus(n); };
  marks.on("mouseenter", function () { set(this.getAttribute("data-n")); }).on("mouseleave", () => set(null));
  li.style("cursor", "default").on("mouseenter", function () { set(this.getAttribute("data-n")); }).on("mouseleave", () => set(null));
}

/* ---------------- idle loops: a figure animates back and forth while it is on screen and nobody is using it ---------------- */
function idleLoop(sel, tick, every = 30, onPlay = null) {
  const el = document.querySelector(sel); if (!el) return; const fig = el.closest("figure") || el;
  let timer = null, seen = false, busy = false, wake = null, t0 = 0, last = -1e9, px = null, py = null, playing = !reduceMotion;
  // a play button in the figure's toolbar, unless the figure already has its own
  // the figure's play button: its own if it has one (taken over, so one button runs all its motion), otherwise a new one
  const tb = fig.querySelector(".fig-toolbar"); let btn = tb ? tb.querySelector(".play") : null;
  if (btn) { const nb = btn.cloneNode(true); btn.replaceWith(nb); btn = nb; } else if (tb) { btn = document.createElement("button"); btn.className = "play"; tb.prepend(btn); }
  const icon = () => { if (btn) { btn.innerHTML = playing ? PAUSE : PLAY; btn.setAttribute("aria-label", playing ? "Pause" : "Play"); } };
  const run = () => { if (timer || !seen || busy || !playing) return; const start = performance.now() - t0; last = -1e9; timer = d3.timer(() => { const e = performance.now() - start; t0 = e; if (e - last < every) return; last = e; tick(e); }); };
  const halt = () => { if (timer) timer.stop(); timer = null; };
  const engage = () => { busy = true; halt(); clearTimeout(wake); wake = setTimeout(() => { busy = false; if (playing) run(); }, 2000); };
  const stop = () => { if (!btn) return engage(); playing = false; icon(); halt(); };
  if (btn) btn.addEventListener("click", () => { playing = !playing; if (playing && onPlay) onPlay(); icon(); busy = false; clearTimeout(wake); playing ? run() : halt(); });
  fig.addEventListener("pointermove", ev => { if (px !== null && Math.hypot(ev.clientX - px, ev.clientY - py) > 2) engage(); px = ev.clientX; py = ev.clientY; }, { passive: true });
  fig.addEventListener("pointerleave", () => { px = py = null; });
  ["pointerdown", "touchstart", "keydown"].forEach(ev => fig.addEventListener(ev, e => { if (btn && e.target.closest && e.target.closest(".play") === btn) return; stop(); }, { passive: true }));
  new IntersectionObserver(es => es.forEach(e => { seen = e.isIntersecting; seen ? run() : halt(); }), { threshold: 0.15 }).observe(fig);
  LOOPS.push({ run: () => { busy = false; run(); }, halt: () => { busy = true; halt(); } });
  icon();
}
const LOOPS = [];
// Figures 4 and 8 step through their views and back while playing; any click, drag or key on the figure stops the tour until play is pressed
function tour(wrap, segId, btnId, per) {
  const el = document.querySelector(wrap), btn = d3.select("#" + btnId); if (!el || btn.empty()) return; const fig = el.closest("figure") || el;
  let playing = !reduceMotion, seen = false, timer = null, k = 0;
  const icon = () => btn.html(playing ? PAUSE : PLAY).attr("aria-label", playing ? "Pause" : "Play");
  const step = () => { const bs = [...document.querySelectorAll(`#${segId} button`)]; if (bs.length < 2) return; const cur = bs.findIndex(b => b.classList.contains("on")); k++; const i = Math.round(pingpong(k, bs.length - 1)); if (i !== cur) bs[i].click(); };
  const sync = () => { clearInterval(timer); timer = null; if (playing && seen) { const bs = [...document.querySelectorAll(`#${segId} button`)]; k = Math.max(0, bs.findIndex(b => b.classList.contains("on"))); timer = setInterval(step, per); } };
  btn.on("click", () => { playing = !playing; icon(); sync(); if (playing) step(); });
  ["pointerdown", "keydown", "wheel"].forEach(ev => fig.addEventListener(ev, e => { if (e.target.closest && e.target.closest("#" + btnId)) return; if (playing) { playing = false; icon(); sync(); } }, { passive: true }));
  new IntersectionObserver(es => es.forEach(e => { seen = e.isIntersecting; sync(); }), { threshold: 0.2 }).observe(fig);
  icon();
}
const pingpong = (t, n) => { const k = t % (2 * n); return k <= n ? k : 2 * n - k; };
function quietIllustrations() {
  d3.selectAll("#hero-map [filter], #cluster [filter], #chip [filter]").attr("filter", null);
  ["hero-map", "cluster", "chip"].forEach(id => { const el = document.getElementById(id); if (!el) return;
    new IntersectionObserver(es => es.forEach(e => { el.classList.toggle("anim-off", !e.isIntersecting); try { e.isIntersecting ? el.unpauseAnimations() : el.pauseAnimations(); } catch (x) {} }), { rootMargin: "100px" }).observe(el); });
}
function loops() {
  quietIllustrations();
  const cycle = (o, per) => e => { if (!o.set || !o.keys) return; const k = Math.floor(pingpong(e / per, o.keys.length - 1) + 0.5); if (k !== o.cur) { o.cur = k; o.set(o.keys[k]); } };
  idleLoop("#f2-wrap", e => { if (F2.hd) { const a = +new Date(2024, 3, 1), f = 0.5 + 0.5 * Math.cos(e / 2609); F2.count(new Date(a + (+NOW - a) * f)); } }, 60);
  const stepper = (sel, per, fn) => { let last = -1; idleLoop(sel, e => { const k = Math.floor(e / per); if (k !== last) { last = k; fn(k); } }, 200); };
  tour("#cluster-wrap", "cluster-view", "cluster-play", 3600);
  tour("#chip-wrap", "chip-view", "chip-play", 2800);
  stepper("#f3-wrap", 2600, k => { if (!F3.g) return; const r = F3R[(F3R.findIndex(q => q.k === F3.sel) + 1) % F3R.length]; F3.sel = r.k; d3.selectAll("#f3-pick button").classed("on", d => d[0] === r.k); F3.focus(true); });
  stepper("#f5a-wrap", 3600, k => { if (!F5A.layout) return; F5A.order = F5A.order === "date" ? "lag" : "date"; d3.selectAll("#f5a-sort button").classed("on", d => d[0] === F5A.order); F5A.layout(true); });
  idleLoop("#f5-wrap", e => { if (!F5.vcol || !F5.cw) return; const j = Math.floor(e / 260) % F5.mon.length; F5.vcol.attr("x", j * F5.cw).attr("opacity", 0.8); }, 260);
  stepper("#f7-wrap", 3200, k => { if (!F7.update) return; F7.when = F7.when === "now" ? "y2024" : "now"; d3.selectAll("#f7-t button").classed("on", d => d[0] === F7.when); F7.update(true); });
  stepper("#f4-wrap", 3200, k => { if (F4.rowG) F4.move(k % 2 ? 1e25 : 1e26, true); });
  idleLoop("#f1-wrap", e => { if (!F1.timer && F1.svg && !F1.hov) F1.set(pingpong(e / 330 + F1.mon.length - 1, F1.mon.length - 1)); }, 90, () => F1.stop());
  idleLoop("#sat-wrap", e => { if (SAT.setFrac && !SAT.timer && !SAT.touched) SAT.setFrac(0.5 - 0.38 * Math.cos(e / 1913 + Math.PI / 2)); }, 30, () => { SAT.stop(); SAT.touched = false; });
}

/* ---------------- reading mode: the full explorable article, or the figures with their captions ---------------- */
// the dashboard: the opening illustration and all 14 figures on one screen, each drawn at article width and scaled into its cell,
// live; a click opens one at full size with its controls, legend and caption
function viewToggle() {
  const MODES = innerWidth < 560 ? [["article", "Article"], ["figures", "Figures"]] : [["article", "Explorable article"], ["figures", "Figures with captions"]];
  let mode = "article";
  try { const q = new URLSearchParams(location.search).get("view"); mode = q === "figures" || q === "visuals" ? "figures" : localStorage.getItem("oversight-view2") || "article"; } catch (e) {}
  if (!MODES.some(m => m[0] === mode)) mode = "article";
  const apply = m => {
    document.body.classList.toggle("vis-only", m === "figures"); mode = m;
    try { localStorage.setItem("oversight-view2", m); } catch (e) {}
    window.dispatchEvent(new CustomEvent("oversight-view-change", { detail: m }));
  };
  seg("view-toggle", MODES, mode, apply);
  apply(mode);
}

/* ---------------- a QR code in the header that opens this page on a phone ---------------- */
function qrCode() {
  const btn = document.getElementById("qr-btn"), pop = document.getElementById("qr-pop"), el = document.getElementById("qr-code");
  if (!btn || !pop || !el || typeof qrcode === "undefined") { if (btn) btn.style.display = "none"; return; }
  const q = qrcode(0, "M"); q.addData("https://vsinha99.github.io/dsc106-final-project/"); q.make();
  el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  const open = on => { pop.hidden = !on; document.body.classList.toggle("qr-open", on); if (on) pop.querySelector(".qr-x").focus(); else btn.focus(); };
  btn.addEventListener("click", () => open(true));
  pop.addEventListener("click", e => { if (e.target === pop || e.target.closest(".qr-x")) open(false); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) open(false); });
}

/* ---------------- appendix table, contents, share, init ---------------- */
function lawTable() { d3.select("#law-table tbody").selectAll("tr").data(D.laws).join("tr").html(l => `<td>${l.name}</td><td>${l.start}${l.end ? " to " + l.end : " onwards"}${l.id === "usvol" ? " (voluntary)" : ""}</td><td>${l.rule}. <a href="${l.src}">Source</a></td>`); }
function toc() {
  const links = d3.selectAll(".toc a");
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.classed("on", function () { return this.getAttribute("href") === "#" + e.target.id; }); }), { rootMargin: "-35% 0px -60% 0px" });
  document.querySelectorAll("main section[id]").forEach(s => io.observe(s));
  d3.select("#share-link").on("click", ev => { ev.preventDefault(); navigator.clipboard && navigator.clipboard.writeText(location.href.split("#")[0]); d3.select("#share-link span").text("Link copied"); });
}
/* ---------------- YouTube-style HTML5 overview video player ---------------- */
function overviewVideo() {
  const box = document.getElementById("overview-box");
  const v = document.getElementById("overview-video");
  if (!box || !v) return;
  const big = box.querySelector(".ov-big"), toggle = box.querySelector(".ov-toggle"), fs = box.querySelector(".ov-fs");
  const time = box.querySelector(".ov-time"), track = box.querySelector(".ov-track");
  const fill = box.querySelector(".ov-fill"), knob = box.querySelector(".ov-knob");
  let dragging = false, timer = null;
  v.muted = false;
  const fmt = x => { x = Math.max(0, Math.floor(x || 0)); return Math.floor(x / 60) + ":" + ("0" + (x % 60)).slice(-2); };
  const play = () => { v.muted = false; const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const flip = () => { if (v.paused || v.ended) play(); else v.pause(); };
  const draw = () => {
    const d = v.duration || 120, k = Math.min(1, (v.currentTime || 0) / d);
    fill.style.width = k * 100 + "%"; knob.style.left = k * 100 + "%";
    time.textContent = fmt(v.currentTime) + " / " + fmt(d);
  };
  const state = () => box.classList.toggle("is-playing", !v.paused && !v.ended);
  const hide = () => { if (!dragging && !v.paused) { box.classList.remove("show-ui"); box.classList.add("idle"); } };
  const wake = () => { box.classList.add("show-ui"); box.classList.remove("idle"); clearTimeout(timer); timer = setTimeout(hide, 2500); };
  big.addEventListener("click", play);
  toggle.addEventListener("click", flip);
  v.addEventListener("click", flip);
  v.addEventListener("play", () => { box.classList.add("started"); state(); wake(); });
  v.addEventListener("pause", () => { clearTimeout(timer); box.classList.remove("idle"); state(); });
  v.addEventListener("ended", state);
  ["timeupdate", "loadedmetadata", "seeked"].forEach(e => v.addEventListener(e, draw));
  const seekTo = ev => {
    const r = track.getBoundingClientRect();
    const k = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
    if (v.duration) { v.currentTime = k * v.duration; draw(); }
  };
  track.addEventListener("pointerdown", ev => { dragging = true; track.classList.add("dragging"); track.setPointerCapture(ev.pointerId); seekTo(ev); });
  track.addEventListener("pointermove", ev => { if (dragging) seekTo(ev); });
  const stop = () => { dragging = false; track.classList.remove("dragging"); wake(); };
  track.addEventListener("pointerup", stop);
  track.addEventListener("pointercancel", stop);
  track.addEventListener("keydown", ev => {
    if (ev.key === "ArrowRight") v.currentTime = Math.min(v.duration || 120, v.currentTime + 5);
    if (ev.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
  });
  fs.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (box.requestFullscreen) box.requestFullscreen();
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
  });
  box.addEventListener("mousemove", wake);
  box.addEventListener("touchstart", wake, { passive: true });
  box.addEventListener("mouseleave", () => { if (!dragging && !v.paused) { clearTimeout(timer); box.classList.remove("show-ui"); } });
  draw();
}
overviewVideo();

function topShare() {
  const btn = document.getElementById("top-share");
  if (!btn) return;
  const label = btn.querySelector("span");
  let timer = null;
  btn.addEventListener("click", async () => {
    const url = location.href.split("#")[0];
    if (navigator.share && window.matchMedia("(max-width: 700px)").matches) {
      try { await navigator.share({ title: document.title, url }); return; } catch (e) {}
    }
    try { await navigator.clipboard.writeText(url); } catch (e) {}
    if (label) label.textContent = "Copied";
    clearTimeout(timer);
    timer = setTimeout(() => { if (label) label.textContent = "Share"; }, 1800);
  });
}

/* ---------------- guided walkthrough in whichever reading mode is active ---------------- */
function walkthrough() {
  const btn = document.getElementById("tour-btn");
  if (!btn) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const bar = document.createElement("div");
  bar.className = "walk-bar";
  bar.hidden = true;
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Guided walkthrough controls");
  bar.innerHTML =
    '<button type="button" class="wb-main" aria-label="Pause walkthrough"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 3.5h2.5v9H4.5zm4.5 0h2.5v9H9z" fill="currentColor"/></svg></button>' +
    '<div class="walk-info"><span class="walk-step"></span><span class="walk-label"></span></div>' +
    '<div class="wb-grp" role="group" aria-label="Walkthrough controls">' +
      '<button type="button" class="wb-prev" aria-label="Previous stop">&#8249;</button>' +
      '<button type="button" class="wb-next" aria-label="Next stop">&#8250;</button>' +
      '<button type="button" class="wb-spd" aria-label="Playback speed">1&times;</button>' +
      '<button type="button" class="wb-close" aria-label="Close walkthrough">&times;</button>' +
    '</div>' +
    '<div class="walk-prog"><i></i></div>';
  document.body.appendChild(bar);

  const elPrev = bar.querySelector(".wb-prev");
  const elMain = bar.querySelector(".wb-main");
  const elNext = bar.querySelector(".wb-next");
  const elStep = bar.querySelector(".walk-step");
  const elLabel = bar.querySelector(".walk-label");
  const elSpd = bar.querySelector(".wb-spd");
  const elClose = bar.querySelector(".wb-close");
  const elProg = bar.querySelector(".walk-prog i");

  const IC_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L13 8z" fill="currentColor"/></svg>';
  const IC_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 3.5h2.5v9H4.5zm4.5 0h2.5v9H9z" fill="currentColor"/></svg>';

  const SPEEDS = [1, 1.5, 0.75];
  let spdIdx = 0;
  let stops = [];
  let idx = 0;
  let active = false;
  let playing = false;
  let raf = null;
  let stepStart = 0;
  let elapsedBeforePause = 0;
  let autoScrollingUntil = 0;

  const isVisible = el => !!(el && el.offsetParent !== null && el.getBoundingClientRect().height > 10);

  function buildStops() {
    const figsOnly = document.body.classList.contains("vis-only");
    const list = [];
    if (figsOnly) {
      document.querySelectorAll("main figure.fig").forEach((fig, i) => {
        if (!isVisible(fig)) return;
        const k = fig.querySelector(".fig-k")?.textContent.trim() || `Figure ${i + 1}`;
        const t = fig.querySelector(".rp-date")?.textContent.trim();
        list.push({ el: fig, label: t ? `${k} · ${t}` : k, ms: 7200 });
      });
    } else {
      const lede = document.querySelector("main > p.lede");
      if (isVisible(lede)) list.push({ el: lede, label: "Overview", ms: 5500 });
      document.querySelectorAll("main section[id]").forEach(sec => {
        if (sec.id === "appendix" || sec.id === "method") return;
        const h2 = sec.querySelector(":scope > h2");
        if (isVisible(h2)) list.push({ el: h2, label: h2.textContent.trim(), ms: 4800 });
        sec.querySelectorAll(":scope > figure.fig, :scope > h2.sec").forEach(node => {
          if (!isVisible(node)) return;
          if (node.tagName === "H2") {
            list.push({ el: node, label: node.textContent.trim(), ms: 4600 });
          } else {
            const k = node.querySelector(".fig-k")?.textContent.trim() || "Figure";
            const t = node.querySelector(".rp-date")?.textContent.trim();
            list.push({ el: node, label: t ? `${k} · ${t}` : k, ms: 7000 });
          }
        });
      });
    }
    return list;
  }

  function nearestStopIndex(list) {
    const y = window.scrollY + 110;
    let best = 0;
    for (let i = 0; i < list.length; i++) {
      const top = list[i].el.getBoundingClientRect().top + window.scrollY;
      if (top <= y + 80) best = i;
    }
    return best >= list.length - 1 ? 0 : best;
  }

  function scrollToStop(stop) {
    const topbarH = document.querySelector(".topbar")?.offsetHeight || 64;
    const rect = stop.el.getBoundingClientRect();
    const targetY = Math.max(0, rect.top + window.scrollY - topbarH - 18);
    autoScrollingUntil = performance.now() + 950;
    window.scrollTo({ top: targetY, behavior: reduced ? "auto" : "smooth" });
  }

  function renderUI() {
    const btnSpan = btn.querySelector(".tp-txt");
    btn.classList.toggle("on", playing);
    btn.setAttribute("aria-pressed", String(playing));
    if (btnSpan) btnSpan.textContent = playing ? "Pause" : "Walkthrough";
    elMain.innerHTML = playing ? IC_PAUSE : IC_PLAY;
    elMain.setAttribute("aria-label", playing ? "Pause walkthrough" : "Resume walkthrough");
    if (stops[idx]) {
      elStep.textContent = `${idx + 1}/${stops.length}`;
      elLabel.textContent = stops[idx].label;
    }
    elSpd.textContent = `${SPEEDS[spdIdx]}×`;
  }

  function goTo(newIdx, resetProgress = true) {
    if (!stops.length) return;
    idx = Math.max(0, Math.min(stops.length - 1, newIdx));
    if (resetProgress) { elapsedBeforePause = 0; stepStart = performance.now(); elProg.style.width = "0%"; }
    scrollToStop(stops[idx]);
    renderUI();
  }

  function tick(now) {
    if (!playing || !stops[idx]) return;
    const dur = stops[idx].ms / SPEEDS[spdIdx];
    const elapsed = elapsedBeforePause + (now - stepStart);
    const frac = Math.min(1, elapsed / dur);
    elProg.style.width = `${(frac * 100).toFixed(1)}%`;
    if (elapsed >= dur) {
      if (idx + 1 < stops.length) {
        goTo(idx + 1, true);
      } else {
        pause(false);
        elProg.style.width = "100%";
        return;
      }
    }
    raf = requestAnimationFrame(tick);
  }

  function play(startFresh) {
    stops = buildStops();
    if (!stops.length) return;
    active = true;
    bar.hidden = false;
    if (startFresh) {
      idx = nearestStopIndex(stops);
      goTo(idx, true);
    } else {
      if (idx >= stops.length - 1 && parseFloat(elProg.style.width) >= 99) goTo(0, true);
      else stepStart = performance.now();
    }
    playing = true;
    renderUI();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function pause(keepElapsed = true) {
    if (playing && keepElapsed) elapsedBeforePause += performance.now() - stepStart;
    playing = false;
    cancelAnimationFrame(raf);
    renderUI();
  }

  function close() {
    pause(false);
    active = false;
    elapsedBeforePause = 0;
    bar.hidden = true;
    elProg.style.width = "0%";
    renderUI();
  }

  btn.addEventListener("click", () => {
    if (playing) pause(true);
    else play(!active);
  });
  elMain.addEventListener("click", () => playing ? pause(true) : play(false));
  elPrev.addEventListener("click", () => goTo(idx > 0 ? idx - 1 : stops.length - 1, true));
  elNext.addEventListener("click", () => goTo(idx + 1 < stops.length ? idx + 1 : 0, true));
  elSpd.addEventListener("click", () => {
    if (playing) { elapsedBeforePause += performance.now() - stepStart; stepStart = performance.now(); }
    spdIdx = (spdIdx + 1) % SPEEDS.length;
    renderUI();
  });
  elClose.addEventListener("click", close);

  // Gracefully pause if the user manually scrolls or hits Escape
  window.addEventListener("wheel", () => { if (playing && performance.now() > autoScrollingUntil) pause(true); }, { passive: true });
  window.addEventListener("touchstart", () => { if (playing && performance.now() > autoScrollingUntil) pause(true); }, { passive: true });
  window.addEventListener("keydown", e => { if (e.key === "Escape" && active) close(); });

  // Adapt live if reading mode changes while walkthrough is open
  window.addEventListener("oversight-view-change", () => {
    if (!active) return;
    const wasPlaying = playing;
    stops = buildStops();
    if (!stops.length) { close(); return; }
    idx = nearestStopIndex(stops);
    goTo(idx, true);
    if (wasPlaying) { playing = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    renderUI();
  });
}

Promise.all([d3.json("data/oversight.json"), d3.json("vendor/countries-50m.json"), d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json").catch(() => null)]).then(([data, w50, states]) => {
  Object.assign(D, data); D.w50 = w50; D.states = states; derive();
  [hero, () => responsive("#timeline-wrap", timeline), () => F1.init(), () => SAT.init(), () => CLU.init(), () => F2.init(), () => F3.init(), () => CHIP.init(), () => F4.init(), () => F5A.init(), () => F5.init(), () => F6.init(), () => F7.init(), lawTable, toc, loops, viewToggle, qrCode, topShare, walkthrough].forEach(f => { try { f(); } catch (e) { console.error(e); } });
});
