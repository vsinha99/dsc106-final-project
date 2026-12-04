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
  const VW = 720, VH = 440, svg = d3.select("#hero-map").attr("viewBox", `0 0 ${VW} ${VH}`).attr("preserveAspectRatio", "xMidYMid meet"), s = 9.6, ox = 302, oy = 34;
  const P = (x, y, z = 0) => [ox + (x - y) * s * 0.866, oy + (x + y) * s * 0.5 - z * s];
  const poly = pts => "M" + pts.map(p => P(...p).join(",")).join("L") + "Z";
  const C = { roof: "#fbf9f6", left: "#e2dbd1", right: "#c9bfb3", edge: "#c4bab0", ground: "#efebe6", gside: "#e1dad0", road: "#f9f7f4", tree: "#a69e93", treeHi: "#bdb5aa", ink: "#121317" };
  const items = [];
  const box = (x, y, z, w, d, h, o = {}) => items.push({ k: x + w / 2 + y + d / 2 + z * 0.01 + (o.bias || 0), draw: g => {
    g.append("path").attr("d", poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])).attr("fill", o.left || C.left);
    g.append("path").attr("d", poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])).attr("fill", o.right || C.right);
    g.append("path").attr("d", poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])).attr("fill", o.top || C.roof).attr("stroke", C.edge).attr("stroke-width", 0.4);
    if (o.after) o.after(g); } });
  const g = svg.append("g");
  // ground slab and roads
  const G = [0, 0, 46, 32];
  g.append("path").attr("d", poly([[0, 32, 0], [46, 32, 0], [46, 32, -0.8], [0, 32, -0.8]])).attr("fill", C.gside);
  g.append("path").attr("d", poly([[46, 0, 0], [46, 32, 0], [46, 32, -0.8], [46, 0, -0.8]])).attr("fill", "#d6cec3");
  g.append("path").attr("d", poly([[0, 0, 0], [46, 0, 0], [46, 32, 0], [0, 32, 0]])).attr("fill", C.ground);
  [[[2, 2], [44, 2]], [[44, 2], [44, 30]], [[2, 30], [44, 30]], [[2, 2], [2, 30]], [[20.5, 2], [20.5, 30]], [[2, 13.5], [44, 13.5]]].forEach(([a, b]) => g.append("path").attr("d", `M${P(a[0], a[1]).join(",")}L${P(b[0], b[1]).join(",")}`).attr("stroke", C.road).attr("stroke-width", 5).attr("stroke-linecap", "round"));
  // four data halls in an H, each with rooftop air handlers and a yard of generators
  const halls = [[5, 4, 13, 7.5], [23, 4, 13, 7.5], [5, 16, 13, 7.5], [23, 16, 13, 7.5]];
  halls.forEach(([x, y, w, d], hi) => {
    box(x, y, 0, w, d, 2.4);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) box(x + 0.7 + i * 1.55, y + 0.9 + j * 2.25, 2.4, 1.0, 1.0, 0.42, { top: "#ece6de", left: "#d9d1c6", right: "#c7bdb1", after: gg => { const [cx, cy] = P(x + 1.2 + i * 1.55, y + 1.4 + j * 2.25, 2.82); gg.append("ellipse").attr("cx", cx).attr("cy", cy).attr("rx", 3.6).attr("ry", 2.1).attr("fill", "#b9afa3"); } });
    for (let i = 0; i < 8; i++) box(x + 0.6 + i * 1.6, y + d + 0.7, 0, 1.1, 1.5, 0.9, { top: "#e4ddd3", left: "#d0c7bb", right: "#bdb3a6" });
  });
  // central spine
  box(19, 5.5, 0, 3, 16.5, 1.6, { top: "#f6f2ec" });
  // substation with transformers marked in the page accent
  box(38.5, 19, 0, 5.5, 8.5, 0.05, { top: "#e6e0d7", left: C.gside, right: C.gside });
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) box(39.4 + i * 2.5, 20 + j * 2.6, 0, 1.4, 1.4, 1.1, { top: R(0.35), left: R(0.55), right: R(0.7) });
  // transmission towers carrying power in from the edge of the site
  const towers = [[45.2, 28], [45.2, 31.5]];
  items.push({ k: 999, draw: gg => {
    const tw = (x, y) => { const b = P(x, y, 0), t = P(x, y, 4.6), a = P(x, y, 3.9); gg.append("path").attr("d", `M${b[0] - 4},${b[1]}L${t[0]},${t[1]}L${b[0] + 4},${b[1]}`).attr("fill", "none").attr("stroke", "#8a8279").attr("stroke-width", 1); gg.append("path").attr("d", `M${a[0] - 7},${a[1]}H${a[0] + 7}`).attr("stroke", "#8a8279").attr("stroke-width", 1); return a; };
    const tops = [[41.2, 24], ...towers].map(([x, y]) => tw(x, y));
    for (let i = 0; i < tops.length - 1; i++) [-6, 6].forEach(dx => gg.append("path").attr("d", `M${tops[i][0] + dx},${tops[i][1]}Q${(tops[i][0] + tops[i + 1][0]) / 2 + dx},${(tops[i][1] + tops[i + 1][1]) / 2 + 6} ${tops[i + 1][0] + dx},${tops[i + 1][1]}`).attr("fill", "none").attr("stroke", "#a39b91").attr("stroke-width", 0.7));
  } });
  // trees along the boundary
  const rnd = d3.randomLcg(7);
  for (let i = 0; i < 46; i++) { const side = i % 3, t = rnd() * (side ? 30 : 44), x = side === 0 ? 1 + t : side === 1 ? 0.6 : 1 + t * 0.4, y = side === 0 ? 31.2 : side === 1 ? 1 + t : 0.6 + rnd() * 0.3; const r = 0.55 + rnd() * 0.5;
    items.push({ k: x + y + 0.2, draw: gg => { const [cx, cy] = P(x, y, r); gg.append("ellipse").attr("cx", cx + 2).attr("cy", cy + r * s * 0.9).attr("rx", r * s * 0.9).attr("ry", r * s * 0.4).attr("fill", "#e2dbd1"); gg.append("circle").attr("cx", cx).attr("cy", cy).attr("r", r * s * 0.8).attr("fill", C.tree); gg.append("circle").attr("cx", cx - 2).attr("cy", cy - 2).attr("r", r * s * 0.4).attr("fill", C.treeHi); } }); }
  items.sort((a, b) => a.k - b.k).forEach(it => it.draw(g));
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
  const narrow = W < 640, rh = 30, lw = narrow ? 104 : 196, H = 26 + RULES.length * rh + 28, svg = sized("timeline", W, H), w = W - lw - (narrow ? 26 : 6), pat = hatch(svg, "tl-h", SOFT);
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
}

/* ================================================================
   Figure: the map. A smooth surface of computing power with contour
   lines; every data centre as a spike whose height is its power; each
   company's sites linked to its largest. Beneath, each company's share
   of the total, and a scrubber whose bars are the capacity added in
   each month.
   ================================================================ */
const ownName = f => ((f.owner || "").replace(/ \((likely|speculative)\)/, "").replace("SpaceXAI", "xAI")) || "Operator not reported";
const F1 = {
  init() {
    this.mon = d3.timeMonth.range(new Date(2023, 0, 1), new Date(2026, 10, 2));
    this.t = this.mon.length - 1; this.view = "us"; this.op = null;
    this.tot = this.mon.map(m => d3.sum(D.facilities, f => capAt(f, m)[0]));
    this.add = this.tot.map((v, j) => Math.max(0, v - (j ? this.tot[j - 1] : 0)));
    seg("f1-view", [["us", "United States"], ["world", "World"]], this.view, v => { this.view = v; this.draw(this.W, true); });
    d3.select("#f1-play").html(PLAY).on("click", () => this.timer ? this.stop() : this.play());
    responsive("#f1-wrap", w => { this.W = w; this.draw(w); });
    legend("#f1-legend", [{ type: "ramp", color: `linear-gradient(90deg, ${d3.range(0, 1.01, 0.2).map(t => R(0.06 + 0.9 * t)).join(",")})`, label: "Concentration of computing power" }, { type: "ring", color: R(0.85), label: "Data centre, sized by computing power" }, { type: "dot", color: INK, label: "Reporting to a government" }]);
  },
  draw(W, fade) {
    const us = this.view === "us" && D.states, narrow = W < 560;
    const feats = us ? topojson.feature(D.states, D.states.objects.states).features.filter(f => !["02", "15", "72", "60", "66", "69", "78"].includes(f.id)) : D.feats, fc = { type: "FeatureCollection", features: feats };
    const top = narrow ? 12 : 20, proj = us ? d3.geoAlbersUsa().fitWidth(W, fc) : d3.geoEqualEarth().fitWidth(W, fc);
    proj.translate([proj.translate()[0], proj.translate()[1] + top]);
    const path = d3.geoPath(proj), H = Math.ceil(path.bounds(fc)[1][1] + 6), svg = sized("f1", W, H);
    Object.assign(this, { svg, us, W, H, narrow, cell: 2, spMax: (us ? 30 : 18) * (narrow ? 0.65 : 1) });
    const defs = svg.append("defs"), rg = defs.append("radialGradient").attr("id", "dc");
    [[0, R(0.92), 0.85], [0.5, R(0.72), 0.4], [1, R(0.5), 0]].forEach(([o, c, op]) => rg.append("stop").attr("offset", o).attr("stop-color", c).attr("stop-opacity", op));
    const lin = (id, a, b) => { const g = defs.append("linearGradient").attr("id", id).attr("x1", 0).attr("y1", 1).attr("x2", 0).attr("y2", 0); g.append("stop").attr("offset", 0).attr("stop-color", a); g.append("stop").attr("offset", 1).attr("stop-color", b); };
    const land = defs.append("linearGradient").attr("id", "land").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1); land.append("stop").attr("offset", 0).attr("stop-color", "#f3efe9"); land.append("stop").attr("offset", 1).attr("stop-color", "#e8e2d9");
    svg.append("g").selectAll("path").data(feats).join("path").attr("d", path).attr("fill", "#ecebe9").attr("stroke", "#fff").attr("stroke-width", us ? 1 : 0.5);
    this.img = svg.append("image").attr("width", W).attr("height", H).attr("preserveAspectRatio", "none").style("pointer-events", "none");
    this.iso = svg.append("g").style("pointer-events", "none").attr("fill", "none").attr("stroke", R(0.85)).attr("stroke-opacity", 0.3);
    if (us) svg.append("path").datum(topojson.mesh(D.states, D.states.objects.states, (a, b) => a !== b)).attr("d", path).attr("fill", "none").attr("stroke", "#fff").attr("stroke-width", 0.7).attr("stroke-opacity", 0.6).style("pointer-events", "none");
    this.pts = D.facilities.map(f => ({ f, op: ownName(f), p: proj([f.lon, f.lat]) })).filter(d => d.p);
    this.pulse = svg.append("g").style("pointer-events", "none"); this.live0 = null;
    this.glow = svg.append("g").style("pointer-events", "none").selectAll("circle").data(this.pts).join("circle").attr("cx", d => d.p[0]).attr("cy", d => d.p[1]).attr("fill", "url(#dc)").style("mix-blend-mode", "multiply");
    const sp = (this.spg = svg.append("g")).selectAll("g").data(this.pts).join("g").attr("transform", d => `translate(${d.p[0]},${d.p[1]})`).style("cursor", "pointer")
      .on("mousemove", (e, d) => { const s = this.st.get(d); if (!s.h) return; this.focus(d.op); showTip(e, `<b>${d.f.name}</b><div class="t-muted">${d.op} · ${d.f.country}</div>${trow(mdate(this.mon[this.t]), fmtH(s.h) + " H100e")}${trow(`${d.op} sites operating`, this.pts.filter(q => q.op === d.op && this.st.get(q).h > 0).length)}${trow("Above the former reporting threshold", s.p >= 1e20 ? "yes" : "no")}${trow("Reporting to a government", s.lit ? "yes" : "no")}`); })
      .on("mouseleave", () => { this.focus(null); hideTip(); });
    this.spk = sp.append("circle");
    this.labs = svg.append("g").style("pointer-events", "none");
    this.gw = Math.ceil(W / this.cell); this.gh = Math.ceil(H / this.cell); this.cv = document.createElement("canvas"); this.cv.width = this.gw; this.cv.height = this.gh;
    const sig = (us ? 13 : 6) * Math.max(0.55, Math.min(1, W / 840)) / this.cell, rad = Math.ceil(sig * 3); this.ker = { rad, k: d3.range(-rad, rad + 1).map(i => Math.exp(-(i * i) / (2 * sig * sig))) };
    this.hmax = d3.max(D.facilities, f => capAt(f, this.mon[this.mon.length - 1])[0]);
    this.dmax = d3.max(this.grid(d => capAt(d.f, this.mon[this.mon.length - 1])[0]));
    this.scrubber(W); this.set(this.t);
    if (fade && !reduceMotion) svg.style("opacity", 0).transition().duration(450).style("opacity", 1);
  },
  grid(wt) {
    const { gw, gh, cell } = this, { rad, k } = this.ker, G = new Float32Array(gw * gh);
    this.pts.forEach(d => { const w = wt(d); if (!(w > 0)) return; const cx = Math.round(d.p[0] / cell), cy = Math.round(d.p[1] / cell);
      for (let dy = -rad; dy <= rad; dy++) { const y = cy + dy; if (y < 0 || y >= gh) continue; const ky = k[dy + rad] * w; for (let dx = -rad; dx <= rad; dx++) { const x = cx + dx; if (x < 0 || x >= gw) continue; G[y * gw + x] += ky * k[dx + rad]; } } });
    return G;
  },
  scrubber(W) {
    const H = 158, svg = sized("f1-tl", W, H), n = this.mon.length, x0 = 2, bw = (W - 2 * x0) / n, x = j => x0 + j * bw, base = 130, hs = d3.scaleSqrt().domain([0, d3.max(this.add)]).range([0, 42]);
    svg.append("text").attr("class", "lab-xs b").attr("x", 0).attr("y", 10).text("Share of the computing power on the map, by company");
    this.share = svg.append("g").attr("transform", "translate(0,20)");
    svg.append("text").attr("class", "lab-xs b").attr("x", 0).attr("y", 66).text("Capacity added each month · drag to scrub");
    this.tx = j => x(j) + bw / 2;
    this.bars = svg.append("g").selectAll("rect").data(this.add).join("rect").attr("x", (v, j) => x(j) + 0.5).attr("width", Math.max(1, bw - 1.5)).attr("y", v => base - hs(v)).attr("height", v => Math.max(1, hs(v))).attr("rx", Math.min(2, bw / 3));
    svg.append("line").attr("x1", 0).attr("x2", W).attr("y1", base + 0.5).attr("y2", base + 0.5).attr("stroke", G2);
    this.mon.forEach((m, j) => { if (m.getMonth() === 0) { svg.append("line").attr("x1", x(j)).attr("x2", x(j)).attr("y1", base).attr("y2", base + 5).attr("stroke", G2); svg.append("text").attr("class", "ax").attr("x", x(j) + 3).attr("y", base + 19).text(m.getFullYear()); } });
    this.head = svg.append("g").style("pointer-events", "none");
    this.head.append("line").attr("y1", 72).attr("y2", base + 4).attr("stroke", INK).attr("stroke-width", 1.5);
    this.head.append("circle").attr("cy", base + 4).attr("r", 6.5).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 2.2);
    this.headT = this.head.append("text").attr("class", "lab-xs b").attr("y", 82);
    const at = px => Math.max(0, Math.min(n - 1, Math.floor((px - x0) / bw)));
    svg.append("rect").attr("y", 64).attr("width", W).attr("height", H - 64).attr("fill", "transparent").style("cursor", "ew-resize").style("touch-action", "none")
      .on("mousemove", ev => { const j = at(d3.pointer(ev)[0]); showTip(ev, `<b>${mdate(this.mon[j])}</b>${trow("Capacity added", fmtH(this.add[j]) + " H100e")}${trow("Total on the map", fmtH(this.tot[j]) + " H100e")}`); })
      .on("mouseleave", hideTip).call(d3.drag().on("start drag", ev => { hideTip(); this.stop(); this.set(at(ev.x)); }));
  },
  set(tf) {
    const n = this.mon.length; tf = Math.max(0, Math.min(n - 1, tf)); const j = Math.floor(tf), fr = tf - j, j2 = Math.min(n - 1, j + 1), m = this.mon[j], m2 = this.mon[j2], sq = d3.scaleSqrt().domain([0, this.hmax]).range([0, this.spMax]);
    this.t = j; this.tf = tf;
    this.st = new Map(this.pts.map(d => { const [h0, p] = capAt(d.f, m), h = h0 + (capAt(d.f, m2)[0] - h0) * fr; return [d, { h, p, lit: covered(d.f, m, p), sh: h > 0 ? Math.max(h0 > 0 ? 2.5 : 2.5 * Math.min(1, fr * 3), sq(h)) : 0 }]; }));
    const st = this.st, G = this.grid(d => st.get(d).h), ctx = this.cv.getContext("2d"), im = ctx.createImageData(this.gw, this.gh);
    for (let i = 0; i < G.length; i++) { const v = Math.pow(Math.min(1, G[i] / this.dmax), 0.5); if (v < 0.015) continue; const c = d3.rgb(R(0.05 + 0.85 * v)); im.data[i * 4] = c.r; im.data[i * 4 + 1] = c.g; im.data[i * 4 + 2] = c.b; im.data[i * 4 + 3] = Math.round(255 * Math.min(1, v * 2.4) * 0.8); }
    ctx.putImageData(im, 0, 0); this.img.attr("href", this.cv.toDataURL());
    const cs = d3.contours().size([this.gw, this.gh]).thresholds(d3.range(1, 9).map(k => this.dmax * Math.pow(k / 9, 2)))(G);
    this.iso.attr("transform", `scale(${this.cell})`).selectAll("path").data(cs).join("path").attr("d", d3.geoPath()).attr("stroke-width", 0.7 / this.cell);
    const live = this.pts.filter(d => st.get(d).h > 0);
    if (this.live0 && !reduceMotion && tf > (this.tf0 ?? -1) && tf - (this.tf0 ?? 0) < 2) live.forEach(d => { if (!this.live0.has(d)) this.pulse.append("circle").attr("cx", d.p[0]).attr("cy", d.p[1]).attr("r", 3).attr("fill", "none").attr("stroke", R(0.7)).attr("stroke-width", 2).attr("opacity", 0.9).transition().duration(1300).ease(d3.easeCubicOut).attr("r", this.us ? 34 : 20).attr("opacity", 0).remove(); });
    this.live0 = new Set(live); this.tf0 = tf;
    this.glow.attr("r", d => st.get(d).sh * 2); this.spg.selectAll("g").sort((a, b) => st.get(b).h - st.get(a).h);
    this.spk.attr("r", d => st.get(d).sh).attr("fill", d => st.get(d).lit ? INK : "rgba(255,255,255,0.22)").attr("stroke", d => { const s = st.get(d); return s.lit ? "#fff" : s.p >= 1e20 ? R(0.92) : R(0.62); }).attr("stroke-width", d => st.get(d).p >= 1e20 ? 1.5 : 0.9);
    // labels on the largest spikes
    this.labs.selectAll("*").remove(); const boxes = [];
    live.slice().sort((a, b) => st.get(b).h - st.get(a).h).slice(0, this.us && !this.narrow ? 3 : 2).forEach(d => { const s = st.get(d), wd = d.f.name.length * 6.8 + 10, side = d.p[0] + wd > this.W ? -1 : 1, x1 = side > 0 ? d.p[0] : d.p[0] - wd; let y = d.p[1] - s.sh - 20;
      while (boxes.some(b => x1 < b[0] + b[1] && b[0] < x1 + wd && Math.abs(b[2] - y) < 32)) y -= 32; boxes.push([x1, wd, y]);
      const tx = d.p[0] + side * 8;
      this.labs.append("path").attr("d", `M${d.p[0]},${d.p[1] - s.sh}V${y}H${tx - side * 3}`).attr("fill", "none").attr("stroke", "#8a8279").attr("stroke-width", 0.8);
      const t = this.labs.append("text").attr("class", "map-lab").attr("x", tx).attr("y", y - 4).attr("text-anchor", side > 0 ? "start" : "end").style("font-size", this.narrow ? "11px" : "12.5px").style("stroke-width", "4px");
      t.append("tspan").text(d.f.name); t.append("tspan").attr("x", tx).attr("dy", "1.2em").style("font-weight", 400).style("fill", "#6b645c").text(`${fmtH(s.h)} H100e`); });
    // share bar
    const tot = d3.sum(live, d => st.get(d).h) || 1, ops = d3.rollups(live, v => d3.sum(v, d => st.get(d).h), d => d.op).sort((a, b) => b[1] - a[1]);
    const tops = ops.filter(o => o[0] !== "Operator not reported").slice(0, this.narrow ? 4 : 7), rest = tot - d3.sum(tops, o => o[1]);
    let acc = 0; this.segs = tops.concat(rest > 1 ? [["Other companies", rest]] : []).map(([op, v]) => { const s = { op, v, x: acc / tot * this.W, w: v / tot * this.W }; acc += v; return s; });
    const g = this.share.selectAll("g").data(this.segs, s => s.op).join(e => { const g = e.append("g").style("cursor", "pointer"); g.append("rect").attr("height", 14).attr("rx", 3); g.append("text").attr("class", "lab-xs").attr("y", 30); return g; })
      .on("mousemove", (ev, s) => { this.focus(s.op === "Other companies" ? null : s.op); showTip(ev, `<b>${s.op}</b>${trow(mdate(this.mon[this.t]), fmtH(s.v) + " H100e")}${trow("Share of the map", pct(s.v / tot))}`); }).on("mouseleave", () => { this.focus(null); hideTip(); });
    g.attr("transform", s => `translate(${s.x},0)`); g.select("rect").attr("width", s => Math.max(0, s.w - 2));
    g.select("text").text(s => s.w > s.op.length * 6.4 + 34 ? `${s.op} ${pct(s.v / tot)}` : s.w > 34 ? pct(s.v / tot) : "");
    this.bars.attr("fill", (v, k) => k <= j ? R(0.3 + 0.6 * Math.min(1, v / d3.max(this.add) * 1.5)) : G1);
    const hx = this.tx(j) + (this.tx(j2) - this.tx(j)) * fr, flip = hx > this.W - 90; this.head.attr("transform", `translate(${hx},0)`); this.headT.attr("x", flip ? -8 : 8).attr("text-anchor", flip ? "end" : "start").text(mdate(m));
    d3.select("#f1-date").text(mdate(m));
    this.focus(this.op);
  },
  focus(op) {
    this.op = op; const on = d => !op || d.op === op;
    this.spk.attr("opacity", d => on(d) ? 1 : 0.15); this.glow.attr("opacity", d => on(d) ? 1 : 0.2);
    this.share.selectAll("rect").attr("fill", s => op && s.op === op ? INK : s.op === "Other companies" ? G2 : R(0.72));
  },
  play() { const n = this.mon.length - 1; if (this.tf >= n) this.set(0); const t0 = this.tf || 0, per = reduceMotion ? 40 : 209; let last = -1e9;
    this.timer = d3.timer(el => { const tf = t0 + el / per; if (tf >= n) { this.set(n); return this.stop(); } if (el - last < 30) return; last = el; this.set(tf); }); d3.select("#f1-play").html(PAUSE); },
  stop() { if (this.timer) this.timer.stop(); this.timer = null; d3.select("#f1-play").html(PLAY); },
};

/* ================================================================
   Aerial view. Archived satellite imagery of two of the largest sites,
   before construction and today, with a draggable divider.
   Imagery: Esri World Imagery Wayback (Maxar, Earthstar Geographics).
   ================================================================ */
const SAT_SITES = [
  { key: "abilene", name: "OpenAI Stargate Abilene", place: "Abilene, Texas", lat: 32.5005, lon: -99.778, z: 16, before: [11475, "January 2023"], after: [3692, "November 2026"] },
  { key: "carlisle", name: "Anthropic-Amazon New Carlisle", place: "New Carlisle, Indiana", lat: 41.6879, lon: -86.4696, z: 15, before: [11475, "January 2023"], after: [3692, "November 2026"] }];
const SAT = {
  init() {
    this.site = SAT_SITES[0]; this.frac = 0.5;
    seg("sat-site", SAT_SITES.map(s => [s.key, s.name.replace("Anthropic-Amazon ", "").replace("OpenAI ", "")]), this.site.key, k => { this.site = SAT_SITES.find(s => s.key === k); this.draw(); });
    responsive("#sat-wrap", w => { this.W = w; this.draw(); });
  },
  draw() {
    const W = this.W, H = Math.round(W * 0.56), s = this.site, wrap = d3.select("#sat-wrap").style("height", H + "px").html("");
    const n = 2 ** s.z, lr = s.lat * Math.PI / 180, cx = (s.lon + 180) / 360 * n * 256, cy = (1 - Math.log(Math.tan(lr) + 1 / Math.cos(lr)) / Math.PI) / 2 * n * 256;
    const x0 = cx - W / 2, y0 = cy - H / 2, tx0 = Math.floor(x0 / 256), ty0 = Math.floor(y0 / 256), tx1 = Math.floor((x0 + W) / 256), ty1 = Math.floor((y0 + H) / 256);
    const layer = (rel, cls) => { const L = wrap.append("div").attr("class", "sat-layer " + cls);
      for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) L.append("img").attr("alt", "").attr("draggable", "false").attr("src", `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/${rel}/${s.z}/${ty}/${tx}`).style("left", (tx * 256 - x0) + "px").style("top", (ty * 256 - y0) + "px");
      return L; };
    layer(s.before[0], "before"); const after = layer(s.after[0], "after");
    const mpp = 156543.03 * Math.cos(lr) / n, bar = 500 / mpp, ov = wrap.append("svg").attr("class", "sat-ov").attr("width", W).attr("height", H);
    const lb = { attr: () => lb }, la = lb;
    const sn = W < 560, fy = sn ? 18 : 0, foot = d3.select("#sat-foot").html(""), fs = foot.append("svg").attr("width", W).attr("height", 30 + fy).attr("viewBox", `0 0 ${W} ${30 + fy}`);
    fs.append("text").attr("class", "ax").attr("x", 0).attr("y", 14).text(`← ${s.before[1]}`);
    fs.append("text").attr("class", "ax").attr("x", W).attr("y", 14).attr("text-anchor", "end").text(`${s.after[1]} →`);
    fs.append("rect").attr("x", W / 2 - bar / 2).attr("y", 8 + fy).attr("width", bar).attr("height", 3).attr("fill", INK);
    [W / 2 - bar / 2, W / 2 + bar / 2].forEach(x => fs.append("rect").attr("x", x - 0.75).attr("y", 5 + fy).attr("width", 1.5).attr("height", 9).attr("fill", INK));
    fs.append("text").attr("class", "ax").attr("x", W / 2).attr("y", 27 + fy).attr("text-anchor", "middle").text("500 m");
    const f = D.facilities.find(q => q.name === s.name), [h] = f ? capAt(f, new Date(2026, 10, 1)) : [0];
    d3.select("#sat-name").text(s.place);
    const handle = wrap.append("div").attr("class", "sat-handle").html('<i></i><b><svg viewBox="-15 -15 30 30"><circle r="13" fill="#fff" stroke="#121317" stroke-width="2"/><path d="M-8,0l4.5,-4.5v9zM8,0l-4.5,-4.5v9z" fill="#121317"/></svg></b>');
    const set = fr => { this.frac = Math.max(0, Math.min(1, fr)); const X = this.frac * W; after.style("clip-path", `inset(0 0 0 ${X}px)`); handle.style("left", X + "px"); };
    wrap.call(d3.drag().on("start drag", ev => set(ev.x / W))); wrap.on("click", ev => set(d3.pointer(ev)[0] / W)); this.setFrac = set;
    set(this.frac);
  },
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
    legend("#f2-legend", [{ type: "ring", color: R(0.8), label: "Facility, sized by computing power" }, { type: "dot", color: INK, label: "Crossed while reporting was required" }, { type: "ramp", color: `linear-gradient(90deg, ${R(0.12)}, ${R(0.5)})`, label: "Computing power not reporting" }, { type: "sq", color: INK, label: "Computing power reporting" }]);
  },
  draw(W) {
    // two panels on one time axis: each facility on the day it crossed (above), and the computing power above the threshold (below)
    const narrow = W < 640, ml = narrow ? 40 : 54, mr = narrow ? 50 : 62, top = 40, hB = narrow ? 250 : 300, gap = 34, hA = narrow ? 130 : 160, H = top + hB + gap + hA + 44, svg = sized("f2", W, H);
    const x = d3.scaleTime().domain([new Date(2024, 3, 1), NOW]).range([ml, W - mr]), yA0 = top + hB + gap, yA1 = yA0 + hA;
    const ya = d3.scaleLinear().domain([0, d3.max(this.tot, d => d.v)]).nice(3).range([yA1, yA0]);
    Object.assign(this, { svg, x, ya, narrow, top, hB, yA0, yA1, cy: top + hB / 2 });
    const defs = svg.append("defs"), rg = defs.append("radialGradient").attr("id", "f2g");
    [[0, R(0.85), 0.42], [0.6, R(0.65), 0.14], [1, R(0.5), 0]].forEach(([o, c, op]) => rg.append("stop").attr("offset", o).attr("stop-color", c).attr("stop-opacity", op));
    const ag = defs.append("linearGradient").attr("id", "f2a").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1); ag.append("stop").attr("offset", 0).attr("stop-color", R(0.5)).attr("stop-opacity", 0.38); ag.append("stop").attr("offset", 1).attr("stop-color", R(0.12)).attr("stop-opacity", 0.06);
    const [X0, X1] = x.range();
    // panel titles, in the axis type
    // lower panel: gridlines, then reporting (black) under not reporting (crimson)
    ya.ticks(3).forEach(v => { if (!v) return; svg.append("line").attr("class", "grid").attr("x1", X0).attr("x2", X1).attr("y1", ya(v)).attr("y2", ya(v)); svg.append("text").attr("class", "ax").attr("x", X0 - 8).attr("y", ya(v)).attr("dy", "0.32em").attr("text-anchor", "end").text(fmtH(v)); });
    const ar = d3.area().x(d => x(d.m)).curve(d3.curveMonotoneX);
    svg.append("path").attr("d", ar.y0(d => ya(d.r)).y1(d => ya(d.v))(this.tot)).attr("fill", "url(#f2a)");
    svg.append("path").attr("d", d3.line().x(d => x(d.m)).y(d => ya(d.v)).curve(d3.curveMonotoneX)(this.tot)).attr("fill", "none").attr("stroke", R(0.62)).attr("stroke-width", 1.6);
    svg.append("path").attr("d", d3.area().x(d => x(d.m)).y0(yA1).y1(d => ya(d.r)).curve(d3.curveMonotoneX)(this.tot)).attr("fill", INK).attr("opacity", 0.85);
    // shared time axis
    svg.append("line").attr("x1", X0).attr("x2", X1).attr("y1", yA1 + 0.5).attr("y2", yA1 + 0.5).attr("stroke", G2);
    d3.timeMonth.range(x.domain()[0], NOW, 3).forEach(d => svg.append("line").attr("x1", x(d)).attr("x2", x(d)).attr("y1", yA1).attr("y2", yA1 + (d.getMonth() ? 4 : 8)).attr("stroke", G2));
    [2025, 2026].forEach(yv => svg.append("text").attr("class", "ax").attr("x", x(new Date(yv, 0, 1))).attr("y", yA1 + 34).attr("text-anchor", "middle").text(yv));
    svg.append("line").attr("x1", X0).attr("x2", X1).attr("y1", top + hB + 0.5).attr("y2", top + hB + 0.5).attr("stroke", G1);
    // the revocation, through both panels, numbered and explained in the key
    { const xr = x(EO[1]); svg.append("line").attr("x1", xr).attr("x2", xr).attr("y1", top + 6).attr("y2", yA1).attr("stroke", INK).attr("stroke-width", 0.9).attr("stroke-dasharray", "2 4").attr("opacity", 0.6); chartMark(svg, xr, top + 6, xr + 18, top - 14); }
    chartKey("#f2-key", "US reporting duty revoked, 20 January 2025.", "Facilities to the left of the line crossed the threshold while it applied; the nine in black reported. Below, the black band of reporting compute ends there, while the crimson wash keeps growing.");
    // upper panel: the facilities
    this.glow = svg.append("g").style("pointer-events", "none").selectAll("circle").data(this.fs).join("circle").attr("fill", "url(#f2g)").style("mix-blend-mode", "multiply");
    this.dots = svg.append("g").attr("class", "f2-dots").selectAll("circle").data(this.fs).join("circle").style("cursor", "pointer").attr("stroke-width", 1.4)
      .on("mousemove", (ev, d) => { this.focus(d.op); showTip(ev, `<b>${d.f.name}</b><div class="t-muted">${d.op} · ${d.f.country}</div>${trow("Crossed the threshold", d3.timeFormat("%-d %b %Y")(d.dt))}${trow("Computing power then", fmtH(d.h0) + " H100e")}${trow("Computing power today", fmtH(d.h1) + " H100e")}${trow("Reported to a government", d.rep ? "yes, until January 2025" : "no")}`); })
      .on("mouseleave", () => { this.focus(null); hideTip(); });
    this.labs = svg.append("g").style("pointer-events", "none");
    // readout where the slider meets the lower panel
    this.rd = svg.append("g").style("pointer-events", "none");
    this.rdDot = this.rd.append("circle").attr("r", 4.5).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 2);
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
    tr(this.dots).attr("cx", d => d.n.x).attr("cy", d => d.n.y).attr("r", d => d.n.r).attr("fill", d => d.rep ? INK : "rgba(255,255,255,0.6)").attr("stroke", d => d.rep ? "#fff" : R(0.8));
    this.labs.selectAll("*").remove();
    const short = n => n.replace(/^(OpenAI Stargate|Anthropic-Amazon|Meta|xAI|Google|Microsoft|AWS|Oracle) /, "");
    const show = () => this.fs.filter(d => d.n.r >= (narrow ? 17 : 25)).forEach(d => { const n = d.n, nm = short(d.f.name); if (nm.length * 6.2 > n.r * 2 - 6) return;
      const t = this.labs.append("text").attr("x", n.x).attr("y", n.y - 3).attr("text-anchor", "middle"); t.append("tspan").attr("class", "bub-n").text(nm); t.append("tspan").attr("class", "bub-v").attr("x", n.x).attr("dy", "1.25em").text(fmtH(now ? d.h1 : d.h0)); });
  },
  count(t) {
    const { x, ya } = this; t = new Date(Math.max(+x.domain()[0], Math.min(+NOW, +t))); this.t = t;
    const k = this.fs.filter(d => d.dt <= t).length, px = x(t), lbl = `◀  ${mdate(t)}  ▶`, pw = lbl.length * 7.4 + 28;
    this.hd.attr("transform", `translate(${px},0)`); d3.select("#f2-size-name").text(`${k} facilities above the threshold`);
    this.pillR.attr("x", -pw / 2).attr("width", pw); this.pillT.attr("x", 0).text(lbl);
    // the computing power at the slider's date
    const i = d3.bisector(d => d.m).right(this.tot, t) - 1, d = this.tot[Math.max(0, i)], yy = ya(d.v), right = px < x.range()[1] - 150;
    this.rdDot.attr("cx", px).attr("cy", yy);
    this.rdT.attr("x", px + (right ? -10 : -10)).attr("y", Math.max(this.yA0 + 6, yy - 14)).attr("text-anchor", "end").text(`${fmtH(d.v)} H100e${d.r > 0 ? `, ${fmtH(d.r)} reporting` : ""}`);
    this.dots.attr("opacity", q => this.keyOn ? (q.rep ? 1 : 0.18) : q.dt <= t && (!this.op || q.op === this.op) ? 1 : 0.12); this.glow.attr("opacity", q => q.dt <= t ? 1 : 0.08);
  },
  focus(op) { this.op = op; const t = this.t || NOW; this.dots.attr("opacity", d => d.dt <= t && (!op || d.op === op) ? 1 : 0.12); this.glow.attr("opacity", d => d.dt <= t && (!op || d.op === op) ? 1 : 0.08); },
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
  marks.forEach((q, i) => q.on("mouseenter", () => set(items[i].key)).on("mouseleave", () => set(null)));
  li.on("mouseenter", (e, it) => set(it.key)).on("mouseleave", () => set(null));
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
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const x = X0 + c * RX, y = Y0 + r * RY, q = racks.append("g");
      box(q, x, y, 0, 1.85, 1.5, 4.8, [WG.w3, rackFront, rackSide]);
      for (let t = 0; t < 9; t++) { const z = 0.4 + t * 0.48; line(q, [x + 0.15, y + 1.5, z], [x + 1.7, y + 1.5, z], t % 3 === 2 ? WG.w7 : WG.w6, 2.4);
        const a = P(x + 0.32, y + 1.5, z), b = P(x + 0.52, y + 1.5, z); q.append("circle").attr("cx", a[0]).attr("cy", a[1]).attr("r", 0.95).attr("fill", t % 4 === 0 ? "#fff" : R(0.45)); if (t % 2) q.append("circle").attr("cx", b[0]).attr("cy", b[1]).attr("r", 0.8).attr("fill", R(0.25)); }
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
    for (let i = 0; i < 3; i++) { shadow(power, 37.8, 15.5 + i * 2.8, 2.1, 2, 0.14); box(power, 37.8, 15.5 + i * 2.8, 0, 2.1, 2, 1.7, [R(0.3), R(0.52), R(0.68)]); const f = P(38.85, 16.5 + i * 2.8, 1.7); for (let k = -2; k <= 2; k++) power.append("line").attr("x1", f[0] + k * 3).attr("x2", f[0] + k * 3).attr("y1", f[1] - 4).attr("y2", f[1] + 4).attr("stroke", R(0.2)).attr("stroke-width", 0.8); }
    const t0 = P(40.8, 25, 0), t1 = P(40.8, 25, 5.4); power.append("path").attr("d", `M${t0[0] - 7},${t0[1]}L${t1[0]},${t1[1]}L${t0[0] + 7},${t0[1]}M${t1[0] - 9},${t1[1] + 8}H${t1[0] + 9}M${t1[0] - 6},${t1[1] + 16}H${t1[0] + 6}`).attr("stroke", WG.w6).attr("fill", "none");
    [-8, 8].forEach(dx => power.append("path").attr("d", `M${t1[0] + dx},${t1[1] + 8}Q${t1[0] + dx + 40},${t1[1] + 46} ${t1[0] + dx + 92},${t1[1] + 80}`).attr("stroke", WG.w5).attr("fill", "none").attr("stroke-width", 0.8));
    cool.selectAll("path").filter(function () { return this.getAttribute("stroke") === R(0.55); }).classed("flow", true);
    power.selectAll("path").filter(function () { return this.getAttribute("stroke") === WG.w5 && +this.getAttribute("stroke-width") < 1; }).classed("flow flow-p", true);
    // network: overhead fabric trays with cable drops to every rack, joined at a spine
    const net = part("net");
    for (let r = 0; r < NR; r++) { const y = Y0 + r * RY + 0.75; line(net, [X0 - 0.4, y, 6.6], [X0 + NC * RX + 0.4, y, 6.6], INK, 2.4);
      for (let c = 0; c < NC; c++) { const p = P(X0 + c * RX + 0.92, y, 6.6), q2 = P(X0 + c * RX + 0.92, y, 4.8); net.append("path").attr("d", `M${p[0]},${p[1]}C${p[0] + 3},${(p[1] + q2[1]) / 2} ${q2[0] - 3},${(p[1] + q2[1]) / 2} ${q2[0]},${q2[1]}`).attr("stroke", INK).attr("stroke-width", 0.8).attr("fill", "none"); }
      line(net, [X0 + NC * RX + 0.4, y, 6.6], [X0 + NC * RX + 1.8, y, 6.6], INK, 2.4); }
    line(net, [X0 + NC * RX + 1.8, Y0 + 0.75, 6.6], [X0 + NC * RX + 1.8, Y0 + (NR - 1) * RY + 0.75, 6.6], INK, 4);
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
    const focus = k => Object.entries(parts).forEach(([kk, el]) => { const on = k != null && kk.split("_")[0] === k; el.style("filter", on && kk !== "server" ? "drop-shadow(0 0 2.5px rgba(173,23,89,.55))" : null); el.transition().duration(reduceMotion ? 0 : 250).attr("opacity", k == null || on ? 1 : kk.startsWith("shell") ? 0.85 : 0.42); });
    const set = partsKey(svg, "#cluster-parts", [
      { key: "racks", at: P(X0 + 0.9, Y0, 4.8), to: [-34, -44], head: "Accelerator racks.", body: "Sixty racks of four eight-accelerator servers, about 2,000 chips. A cluster at the former threshold needs some 25 halls like this." },
      { key: "net", at: P(X0 + 14, Y0 + 0.75, 6.6), to: [14, -54], head: "Network fabric.", body: "Overhead trays carry fibre to every rack, so all the accelerators can train one model. The former rule counted only clusters on such a network." },
      { key: "cool", at: P(39, 2, 1.7), to: [44, -44], head: "Cooling.", body: "Chilled air rises through perforated tiles; contained hot aisles and liquid loops carry the heat to chillers outside." },
      { key: "power", at: P(38.9, 18.3, 1.7), to: [52, 36], head: "Power.", body: "Busways feed each row from an on-site substation, with diesel generators and a fuel tank for outages. Each server draws up to 10.2 kW, so a rack of four takes about 40 kW and this hall about 2.5 MW; 50,000 H100s draw on the order of 60 MW." },
      { key: "server", at: [cx + 76, cy - 76], head: "One server.", body: "Eight H100s under cold plates, joined by four NVSwitch chips, with two host processors and their memory." }], focus);
    this.set = set; this.keys = ["racks", "net", "cool", "power", "server"]; this.cur = null;
    Object.entries(parts).filter(([k]) => !k.startsWith("shell")).forEach(([k, el]) => el.style("cursor", "pointer").on("mouseenter", () => set(k.split("_")[0])).on("mouseleave", () => set(null)));
    // the cluster the former threshold described: about 50,000 H100s, 25 halls like this one
    const marks = d3.select(svg.node().lastChild), s2 = 2.9, ox2 = 457, oy2 = 48, P2 = (x, y, z = 0) => [ox2 + (x - y) * s2 * 0.866, oy2 + (x + y) * s2 * 0.5 - z * s2], poly2 = pts => "M" + pts.map(q => P2(...q).join(",")).join("L") + "Z";
    const campus = svg.insert("g", () => g.node()).attr("opacity", 0).style("pointer-events", "none");
    const blocks = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) blocks.push([c * 41, r * 31, r * 5 + c]);
    blocks.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach(([bx, by, i]) => { const q = campus.append("g").attr("class", "hall-b").attr("data-i", i), hgt = 8;
      q.append("path").attr("d", poly2([[bx + 1, by + 1, -0.6], [bx + 37, by + 1, -0.6], [bx + 37, by + 28, -0.6], [bx + 1, by + 28, -0.6]])).attr("fill", "#45403a").attr("opacity", 0.1);
      q.append("path").attr("d", poly2([[bx, by + 25, 0], [bx + 35, by + 25, 0], [bx + 35, by + 25, hgt], [bx, by + 25, hgt]])).attr("fill", WG.w3);
      q.append("path").attr("d", poly2([[bx + 35, by, 0], [bx + 35, by + 25, 0], [bx + 35, by + 25, hgt], [bx + 35, by, hgt]])).attr("fill", WG.w4);
      q.append("path").attr("d", poly2([[bx, by, hgt], [bx + 35, by, hgt], [bx + 35, by + 25, hgt], [bx, by + 25, hgt]])).attr("fill", i === 0 ? R(0.1) : WG.w1).attr("stroke", i === 0 ? R(0.6) : WG.w3).attr("stroke-width", i === 0 ? 1.6 : 0.6);
      for (let k = 1; k < 5; k++) { const a = P2(bx + 2, by + k * 5, hgt), b = P2(bx + 33, by + k * 5, hgt); q.append("line").attr("x1", a[0]).attr("y1", a[1]).attr("x2", b[0]).attr("y2", b[1]).attr("stroke", i === 0 ? R(0.45) : WG.w3).attr("stroke-width", 0.8); }
      for (let k = 0; k < 3; k++) { const c0 = P2(bx + 6 + k * 10, by + 12, hgt); q.append("ellipse").attr("cx", c0[0]).attr("cy", c0[1]).attr("rx", 5).attr("ry", 2.6).attr("fill", i === 0 ? R(0.3) : WG.w2); } });
    const kz = s2 / 12.5, zoomT = `translate(${ox2 - kz * 400},${oy2 - kz * 110}) scale(${kz})`;
    const view = m => { this.mode = m; const dur = reduceMotion ? 0 : 1100, big = m === "campus";
      d3.select("#cluster-name").text(big ? "The former threshold: about 50,000 H100s in 25 halls" : "One hall: about 2,000 H100s");
      if (big) { set(null); this.cur = null; }
      g.transition().duration(dur).ease(d3.easeCubicInOut).attr("transform", big ? zoomT : null).attr("opacity", big ? 0 : 1);
      marks.transition().duration(dur / 2).attr("opacity", big ? 0 : 1); marks.style("pointer-events", big ? "none" : null);
      campus.transition().delay(big ? dur * 0.35 : 0).duration(dur * 0.65).attr("opacity", big ? 1 : 0);
      campus.selectAll(".hall-b").attr("opacity", 0).transition().delay(d => 0).delay(function () { return big ? dur * 0.4 + (+this.getAttribute("data-i")) * 35 : 0; }).duration(300).attr("opacity", 1);
      d3.select("#cluster-parts").style("opacity", big ? 0.35 : null); };
    this.view = view;
    seg("cluster-view", [["hall", "One hall"], ["campus", "The threshold"]], this.mode || "hall", view);
    view(this.mode || "hall");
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
    const layers = [], LX = { board: 0, sub: 120, die: 210, lid: 330 }, LA = { board: 0, sub: 8, die: 16, lid: 27 }, lift = { ...LX };
    const layer = (key, draw) => { const g = svg.append("g").attr("transform", `translate(0,${-lift[key]})`); draw(g); layers.push({ key, g }); return g; };
    const guides = svg.append("g");
    [[2.2, 1.4], [11.8, 1.4], [11.8, 8.6], [2.2, 8.6]].forEach(([x, y]) => { const a = P(x, y, 0.5), b = P(x, y, 0.8); guides.append("line").attr("x1", a[0]).attr("y1", a[1] - lift.sub + 6).attr("x2", b[0]).attr("y2", b[1] - lift.lid).attr("stroke", WG.w4).attr("stroke-dasharray", "3 4"); });
    layer("board", g => { shadow(g, -3, -3, 20, 15, 0.2);
      box(g, -3, -3, -0.9, 3.2, 2.2, 0.9, [WG.w6, WG.w7, WG.w8]); box(g, 12.8, 10.8, -0.9, 3.2, 2.2, 0.9, [WG.w6, WG.w7, WG.w8]);
      box(g, -3, -3, 0, 20, 15, 0.45, [pcb, WG.w7, WG.w8]);
      for (let i = 0; i < 18; i++) line(g, [-2.6 + i * 1.1, -2.6, 0.45], [-2.6 + i * 1.1, 11.6, 0.45], WG.w5, 0.45);
      for (let j = 0; j < 4; j++) line(g, [-2.6, -2 + j * 4.2, 0.45], [16.6, -2 + j * 4.2, 0.45], WG.w5, 0.45);
      for (let i = 0; i < 10; i++) [[-2.4, -0.6 + i * 1.15], [15.3, -0.6 + i * 1.15]].forEach(([x, y]) => box(g, x, y, 0.45, 0.85, 0.85, 0.55, [WG.w3, WG.w5, WG.w6]));
      for (let i = 0; i < 16; i++) { const c = P(0 + i * 0.9, 11.4, 0.45); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 3).attr("ry", 1.8).attr("fill", WG.w2); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1] - 2).attr("rx", 3).attr("ry", 1.8).attr("fill", WG.w0); }
      [[-2.3, -2.3], [16.3, -2.3], [-2.3, 11.3], [16.3, 11.3]].forEach(([x, y]) => { const c = P(x + 0.3, y + 0.3, 0.45); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 5.5).attr("ry", 3.2).attr("fill", WG.w2).attr("stroke", WG.w5); }); });
    layer("sub", g => { shadow(g, 1, 0.5, 12, 9, 0.18); box(g, 1, 0.5, 0, 12, 9, 0.55, [sub, WG.w6, WG.w7]);
      for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { if ((i + j) % 2) continue; const c = P(1.5 + i, 1 + j, 0.55); g.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", 1).attr("fill", WG.w4); } });
    layer("die", g => { box(g, 2.4, 1.6, 0, 9.2, 6.8, 0.25, [WG.w2, WG.w3, WG.w4]);
      box(g, 4.8, 2.3, 0.25, 4.4, 5.4, 0.45, [dieG, R(0.7), R(0.82)], "rgba(0,0,0,.15)");
      for (let i = 1; i < 8; i++) line(g, [4.8 + i * 0.55, 2.3, 0.7], [4.8 + i * 0.55, 7.7, 0.7], R(0.32), 0.5);
      for (let j = 1; j < 10; j++) line(g, [4.8, 2.3 + j * 0.54, 0.7], [9.2, 2.3 + j * 0.54, 0.7], R(0.32), 0.5);
      [[2.9, 2.2], [2.9, 4.2], [2.9, 6.2], [9.6, 2.2], [9.6, 4.2], [9.6, 6.2]].forEach(([x, y], i) => { const q = box(g, x, y, 0.25, 1.3, 1.6, 0.78, i === 5 ? [WG.w1, WG.w2, WG.w3] : [WG.w5, WG.w7, WG.w8]);
        if (i !== 5) for (let L = 1; L < 8; L++) line(q, [x, y + 1.6, 0.25 + L * 0.095], [x + 1.3, y + 1.6, 0.25 + L * 0.095], WG.w4, 0.5); }); });
    layer("lid", g => { shadow(g, 2.2, 1.4, 9.6, 7.2, 0.1); box(g, 2.2, 1.4, 0, 9.6, 7.2, 0.8, [metal, WG.w2, WG.w3]);
      for (let i = 0; i < 12; i++) line(g, [2.6 + i * 0.8, 1.7, 0.8], [2.6 + i * 0.8, 8.3, 0.8], WG.w3, 1.3);
      [3.2, 5.2].forEach(x => { box(g, x, 0.1, 0.25, 0.9, 1.3, 0.55, [R(0.35), R(0.55), R(0.68)]); const c = P(x + 0.45, 0.1, 0.52); g.append("ellipse").attr("cx", c[0]).attr("cy", c[1]).attr("rx", 3.5).attr("ry", 2.2).attr("fill", R(0.2)); }); });
    const icx = 112, icy = 520, ir = 90, ins = svg.append("g"), dieAt = P(7, 5, 0.7);
    const lead = ins.append("path").attr("stroke", INK).attr("stroke-dasharray", "3 3").attr("fill", "none");
    svg.select("defs").append("clipPath").attr("id", "die-clip").append("circle").attr("cx", icx).attr("cy", icy).attr("r", ir);
    ins.append("circle").attr("cx", icx).attr("cy", icy).attr("r", ir + 3).attr("fill", "#fff");
    const iv = ins.append("g").attr("clip-path", "url(#die-clip)").append("g").attr("transform", `translate(${icx},${icy})`);
    iv.append("rect").attr("x", -ir).attr("y", -ir).attr("width", 2 * ir).attr("height", 2 * ir).attr("fill", R(0.08));
    iv.append("rect").attr("x", -74).attr("y", -58).attr("width", 148).attr("height", 116).attr("rx", 3).attr("fill", R(0.18)).attr("stroke", R(0.5)).attr("stroke-width", 0.8);
    iv.append("rect").attr("x", -70).attr("y", -6).attr("width", 140).attr("height", 12).attr("rx", 2).attr("fill", WG.w3);
    let off = 0; const OFF = new Set([5, 22, 39, 47, 60, 77, 88, 101, 112, 120, 131, 140]);
    [-1, 1].forEach(side => [0, 1, 2, 3].forEach(gq => { const gx0 = -70 + gq * 35.5, gy0 = side < 0 ? -54 : 10;
      iv.append("rect").attr("x", gx0).attr("y", gy0).attr("width", 32).attr("height", 44).attr("rx", 2).attr("fill", "none").attr("stroke", R(0.55)).attr("stroke-width", 0.7);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 6; b++) { const on = !OFF.has(off++); iv.append("rect").attr("x", gx0 + 2.5 + a * 9.4).attr("y", gy0 + 2.5 + b * 6.8).attr("width", 8.2).attr("height", 5.6).attr("rx", 1).attr("fill", on ? R(0.62) : WG.w3); } }));
    ins.append("circle").attr("cx", icx).attr("cy", icy).attr("r", ir).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.5);
    layers.push({ key: "sm", g: ins, fixed: true });
    const up = (p, k) => [p[0], p[1] - lift[k]];
    const focus = k => { layers.forEach(l => { const on = k != null && l.key === k; l.g.style("filter", on ? "drop-shadow(0 0 2.5px rgba(173,23,89,.55))" : null); l.g.transition().duration(reduceMotion ? 0 : 250).attr("opacity", k == null || on ? 1 : 0.4); }); guides.attr("opacity", k ? 0.4 : 1); };
    const set = partsKey(svg, "#chip-parts", [
      { key: "lid", at: up(P(11.8, 5, 0.8), "lid"), to: [62, 0], head: "Cold plate.", body: "Coolant flows through fins over the package, carrying away up to 700 W." },
      { key: "die", at: up(P(6, 3.4, 0.7), "die"), to: [-150, -40], head: "Processor and memory.", body: "A die of 80 billion transistors on TSMC's 4N process, beside five active stacks of HBM3: 80 GB at 3.35 TB/s." },
      { key: "die", at: up(P(11.6, 5, 0.25), "die"), to: [70, 26], head: "Silicon interposer.", body: "Wires the processor to its memory in TSMC's CoWoS packaging, the step that has limited supply." },
      { key: "sub", at: up(P(13, 5, 0.55), "sub"), to: [62, 0], head: "Package substrate.", body: "Fans thousands of connections out to the board." },
      { key: "board", at: up(P(17, 5, 0.45), "board"), to: [56, 0], head: "Module board.", body: "Power stages, capacitors and the connectors that join eight modules in one server." },
      { key: "sm", at: [icx + 64, icy - 64], head: "Inside the die.", body: "144 compute units in eight clusters around a shared cache; 132 are switched on in the H100, each with four tensor cores. This is where the 989 trillion operations a second happen." }], focus);
    this.set = set; this.keys = ["lid", "die", "sub", "board", "sm"]; this.cur = null;
    layers.forEach(l => l.g.style("cursor", "pointer").on("mouseenter", () => set(l.key)).on("mouseleave", () => set(null)));
    // markers ride with their layers, so the drawing can be pulled apart and pushed back together
    svg.selectAll(".pmark").each(function (d, i) { const k = ["lid", "die", "die", "sub", "board", "sm"][i], L = layers.find(l => l.key === k); if (!L || L.fixed) return;
      const t = this.getAttribute("transform").match(/translate\(([-\d.]+),([-\d.]+)\)/); L.g.node().appendChild(this); d3.select(this).attr("transform", `translate(${+t[1]},${+t[2] + LX[k]})`); });
    const guideXY = [[2.2, 1.4], [11.8, 1.4], [11.8, 8.6], [2.2, 8.6]];
    const setF = f => { this.f = f = Math.max(0, Math.min(1, f)); Object.keys(LX).forEach(k => { lift[k] = LA[k] + (LX[k] - LA[k]) * f; });
      layers.forEach(l => { if (!l.fixed) l.g.attr("transform", `translate(0,${-lift[l.key]})`); });
      guides.selectAll("line").each(function (d, i) { const [x, y] = guideXY[i], a = P(x, y, 0.5), b = P(x, y, 0.8); d3.select(this).attr("y1", a[1] - lift.sub + 6).attr("y2", b[1] - lift.lid); });
      guides.attr("display", f < 0.15 ? "none" : null);
      const dx = dieAt[0], dy = dieAt[1] - lift.die, ang = Math.atan2(dy - icy, dx - icx); lead.attr("d", `M${dx},${dy}L${icx + ir * Math.cos(ang)},${icy + ir * Math.sin(ang)}`);
      d3.select("#chip-name").text(f > 0.5 ? "One H100 module, pulled apart" : "One H100 module, assembled");
      d3.selectAll("#chip-view button").classed("on", d => (d[0] === "x") === (f > 0.5)); };
    this.setF = setF; setF(this.f == null ? 1 : this.f);
    const tweenF = to => { const f0 = this.f; d3.transition().duration(reduceMotion ? 0 : 900).ease(d3.easeCubicInOut).tween("f", () => t => setF(f0 + (to - f0) * t)); };
    seg("chip-view", [["x", "Pulled apart"], ["a", "Assembled"]], "x", v => tweenF(v === "x" ? 1 : 0));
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
  init() {
    this.sel = "any";
    seg("f3-pick", F3R.map(r => [r.k, r.label]), this.sel, v => { this.sel = v; this.focus(true); });
    responsive("#f3-wrap", w => this.draw(w));
    legend("#f3-legend", [{ type: "ramp", color: `linear-gradient(90deg, ${d3.range(0, 1.01, 0.25).map(t => R(0.04 + 0.6 * t)).join(",")})`, label: "Density of training runs" }, { type: "ring", color: R(0.85), label: "Run above 10²⁵ operations" }, { type: "dot", color: INK, label: "Reached by the selected rule" }, { type: "outline", color: INK, label: "Where each rule applies (numbered)" }, { type: "line", color: INK, label: "Largest run to date" }]);
  },
  draw(W) {
    const narrow = W < 640, m = { l: 40, r: 10, t: 40, b: 30 }, H = narrow ? 450 : 552, svg = sized("f3", W, H), w = W - m.l - m.r, h = H - m.t - m.b;
    const g = svg.append("g").attr("transform", `translate(${m.l},${m.t})`), x = d3.scaleTime().domain([new Date(2018, 0, 1), new Date(2027, 0, 1)]).range([0, w]), y = d3.scaleLog().domain([1e18, 3e27]).range([h, 0]).clamp(true);
    Object.assign(this, { g, x, y, w, h, narrow });
    const pts = D.runs.filter(r => r.c >= 1e18), large = pts.filter(r => r.c >= 1e25);
    const defs = svg.append("defs"), rg = defs.append("radialGradient").attr("id", "f3g");
    [[0, R(0.9), 0.8], [0.55, R(0.7), 0.3], [1, R(0.5), 0]].forEach(([o, c, op]) => rg.append("stop").attr("offset", o).attr("stop-color", c).attr("stop-opacity", op));
    // density surface: a gaussian kernel on a coarse grid, coloured along the page ramp
    const cell = 3, gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), sig = (narrow ? 14 : 20) / cell, rad = Math.ceil(sig * 3), ker = d3.range(-rad, rad + 1).map(i => Math.exp(-(i * i) / (2 * sig * sig))), G = new Float32Array(gw * gh);
    pts.forEach(r => { const cx = Math.round(x(r.dt) / cell), cy = Math.round(y(r.c) / cell); for (let dy = -rad; dy <= rad; dy++) { const yy = cy + dy; if (yy < 0 || yy >= gh) continue; for (let dx = -rad; dx <= rad; dx++) { const xx = cx + dx; if (xx < 0 || xx >= gw) continue; G[yy * gw + xx] += ker[dy + rad] * ker[dx + rad]; } } });
    const gmax = d3.max(G), cv = document.createElement("canvas"); cv.width = gw; cv.height = gh; const ctx = cv.getContext("2d"), im = ctx.createImageData(gw, gh);
    for (let i = 0; i < G.length; i++) { const v = Math.pow(G[i] / gmax, 0.7); if (v < 0.03) continue; const c = d3.rgb(R(0.03 + 0.5 * v)); im.data[i * 4] = c.r; im.data[i * 4 + 1] = c.g; im.data[i * 4 + 2] = c.b; im.data[i * 4 + 3] = Math.round(255 * Math.min(1, v * 1.8) * 0.75); }
    ctx.putImageData(im, 0, 0);
    this.img = g.append("image").attr("href", cv.toDataURL()).attr("width", w).attr("height", h).attr("preserveAspectRatio", "none");
    g.append("g").attr("transform", `scale(${cell})`).attr("fill", "none").attr("stroke", R(0.75)).attr("stroke-opacity", 0.35).attr("stroke-width", 0.8 / cell).selectAll("path").data(d3.contours().size([gw, gh]).thresholds(d3.range(1, 7).map(k => gmax * Math.pow(k / 7, 1.4)))(G)).join("path").attr("d", d3.geoPath());
    [1e18, 1e20, 1e22, 1e24].forEach(v => g.append("text").attr("class", "ax").attr("x", -8).attr("y", y(v)).attr("dy", "0.32em").attr("text-anchor", "end").text(pow10(Math.round(Math.log10(v)))));
    yearsX(g, x, h, new Date(2018, 0, 1), new Date(2026, 11, 31), narrow ? 2 : 1);
    g.append("line").attr("x1", 0).attr("x2", w).attr("y1", h + 0.5).attr("y2", h + 0.5).attr("stroke", G2);
    [[1e25, "10²⁵"], [1e26, "10²⁶"]].forEach(([v, l]) => { g.append("line").attr("x1", 0).attr("x2", w).attr("y1", y(v)).attr("y2", y(v)).attr("stroke", INK).attr("stroke-width", 0.8).attr("stroke-dasharray", "2 4").attr("opacity", 0.6); g.append("text").attr("class", "ax").attr("x", -8).attr("y", y(v)).attr("dy", "0.32em").attr("text-anchor", "end").style("fill", INK).text(l); });
    this.small = g.append("g").selectAll("circle").data(pts.filter(r => r.c < 1e25)).join("circle").attr("cx", r => x(r.dt)).attr("cy", r => y(r.c)).attr("r", narrow ? 1.2 : 1.6).attr("fill", INK).attr("fill-opacity", 0.42);
    let mx = 0; const fr = D.runs.slice().sort((a, b) => a.dt - b.dt).map(r => { mx = Math.max(mx, r.c); return { dt: r.dt, c: mx }; }).filter(d => d.c >= 1e18); fr.push({ dt: NOW, c: mx });
    g.append("path").attr("d", d3.line().x(d => x(d.dt)).y(d => y(d.c)).curve(d3.curveStepAfter)(fr)).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.3);
    // the selected rule: its window along the top, its threshold drawn solid within the window
    this.ruleBox = g.append("path").attr("fill", INK).attr("fill-opacity", 0.035).attr("stroke", INK).attr("stroke-opacity", 0.45).attr("stroke-width", 1).attr("stroke-linejoin", "round").style("pointer-events", "none"); this.ruleMark = g.append("g");
    this.glows = g.append("g").style("pointer-events", "none").selectAll("circle").data(large).join("circle").attr("cx", r => x(r.dt)).attr("cy", r => y(r.c)).attr("r", narrow ? 11 : 16).attr("fill", "url(#f3g)").style("mix-blend-mode", "multiply");
    this.big = g.append("g").selectAll("circle").data(large).join("circle").attr("cx", r => x(r.dt)).attr("cy", r => y(r.c)).attr("r", narrow ? 4.5 : 6).attr("stroke-width", 1.6);
    const ring = g.append("circle").attr("r", 10).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4).attr("opacity", 0).style("pointer-events", "none"), tag = g.append("text").attr("class", "map-lab").style("font-size", "12px").style("pointer-events", "none");
    const names = { eo14110: "US EO 14110", euai: "EU AI Act", sb53: "California SB 53", korea: "Korea AI Act", china: "China" };
    const del = d3.Delaunay.from(pts, r => x(r.dt), r => y(r.c));
    g.append("rect").attr("width", w).attr("height", h).attr("fill", "transparent").on("mousemove", ev => { const [px, py] = d3.pointer(ev), r = pts[del.find(px, py)]; if (Math.hypot(x(r.dt) - px, y(r.c) - py) > 18) { ring.attr("opacity", 0); tag.text(""); return hideTip(); }
        const left = x(r.dt) > w - 160; ring.attr("cx", x(r.dt)).attr("cy", y(r.c)).attr("opacity", 1); tag.attr("x", x(r.dt) + (left ? -14 : 14)).attr("y", y(r.c) - 10).attr("text-anchor", left ? "end" : "start").text(r.name);
        showTip(ev, `<b>${r.name}</b>${r.org ? `<div class="t-muted">${r.org}</div>` : ""}${trow("Released", mdate(r.dt))}${trow("Training compute", sci(r.c) + " operations")}${trow("Weights", r.open ? "open" : "closed or unreleased")}${r.c >= 1e25 ? trow("Binding rules at release", r.duties.length ? r.duties.map(k => names[k]).join(", ") : "none") : ""}`); })
      .on("mouseleave", () => { ring.attr("opacity", 0); tag.text(""); hideTip(); });
    this.focus(false);
  },
  focus(anim) {
    if (!this.g) return;
    const R0 = F3R.find(r => r.k === this.sel), { x, y, w } = this, hit = r => R0.k === "any" ? r.duties.length > 0 : r.duties.includes(R0.k), dur = anim && !reduceMotion ? 400 : 0;
    this.big.transition().duration(dur).attr("fill", r => hit(r) ? INK : "rgba(255,255,255,0.4)").attr("stroke", r => hit(r) ? "#fff" : R(0.85));
    // each rule's reach as a quiet box (from the day it took effect, above its threshold) with its own number, explained in the key beneath
    const end = new Date(2027, 0, 1), sup = v => pow10(Math.round(Math.log10(v))), NUM = { eo14110: 1, euai: 2, sb53: 3, korea: 4, china: 5 };
    const rs = R0.k === "any" ? F3R.filter(r => r.s) : [R0];
    const boxOf = r => ({ r, x0: Math.max(0, x(r.s)), x1: Math.min(w, x(r.e || end)), yT: y(r.t) });
    const bs = rs.map(boxOf);
    if (R0.k === "any") {   // the combined reach as one outline: the lowest threshold in force at each date
      const ms = d3.timeMonth.range(new Date(2018, 0, 1), end).concat([end]), th = m => d3.min(rs.filter(r => r.s <= m && (!r.e || m < r.e)), r => r.t), pts = [];
      ms.forEach((m, i) => { const t = th(m), prev = i ? th(ms[i - 1]) : undefined; if (t !== prev) { if (prev !== undefined) pts.push([x(m), y(prev)]); pts.push([x(m), t !== undefined ? y(t) : 0]); } });
      if (th(ms[ms.length - 1]) !== undefined) pts.push([w, y(th(ms[ms.length - 1]))]);
      this._anyX0 = pts.length ? pts[0][0] : 0;
      this.ruleBox.attr("d", pts.length ? `M${pts[0][0]},0` + pts.map(p => `L${p[0]},${p[1]}`).join("") + `L${pts[pts.length - 1][0]},0Z` : "");
    } else this.ruleBox.attr("d", bs.map(b => `M${b.x0},0H${b.x1}V${b.yT}H${b.x0}Z`).join(""));
    this.ruleMark.selectAll("*").remove();
    // where each number sits: off the box edge, in a direction that keeps the five apart
    const SPOT = { eo14110: b => [(b.x0 + b.x1) / 2, 0, 0, -1], euai: b => [b.x0, b.yT * 0.32, -1, 0], sb53: b => [b.x0, 0, -1, -1], korea: b => [b.x0 + 26, 0, 1, -1], china: b => [b.x0, b.yT * 0.5, -1, 0] };
    if (R0.k === "any") { const ax = this._anyX0, ay = y(1e25) * 0.5; chartMark(this.ruleMark, ax, ay, Math.max(22, ax - 30), ay, "1–5"); }
    else bs.forEach(b => { const [ax, ay, dx, dy] = SPOT[b.r.k](b), bx = Math.max(12, Math.min(w - 12, ax + dx * 24)), by = ay + (dy ? dy * 22 : 0) + (dx && !dy ? 0 : 0);
      chartMark(this.ruleMark, ax, ay, dx ? bx : bx + 0, dy ? by : ay - 0.01, NUM[b.r.k]); });
    const DESC = {
      eo14110: ["US Executive Order 14110.", `Required reporting of training runs above ${sup(1e26)} operations, January 2024 to January 2025.`],
      euai: ["EU AI Act.", `Providers must notify the Commission of models trained above ${sup(1e25)} operations, from August 2025.`],
      sb53: ["California SB 53.", `Obligations for developers of models trained above ${sup(1e26)} operations, from January 2026.`],
      korea: ["Korea AI Basic Act.", `Obligations for models trained above ${sup(1e26)} operations, from January 2026.`],
      china: ["China's generative AI measures.", `Apply to services offered in China; we count runs above ${sup(1e25)} operations from August 2023.`] };
    chartKeys("#f3-key", rs.map(r => [NUM[r.k], ...DESC[r.k]]));
    linkKey("#f3", "#f3-key", n => this.ruleBox.style("filter", n != null ? "drop-shadow(0 0 3px rgba(173,23,89,.6))" : null).attr("stroke-opacity", n != null ? 0.9 : 0.45));
    if (dur) this.ruleBox.attr("opacity", 0).transition().duration(dur).attr("opacity", 1);
    d3.select('#f3-pick-name').text(R0.label);
    const L = D.runs.filter(r => r.c >= 1e25), k = L.filter(hit).length;
  },
};

/* ================================================================
   Figure: the threshold ladder. One row per date; one dot per tracked
   facility, placed at the largest training run it could perform in
   100 days. Drag the threshold to count the facilities beyond it.
   ================================================================ */
const F4 = {
  init() {
    this.rowsT = [[new Date(2023, 0, 1), "January 2023"], [new Date(2024, 0, 1), "January 2024"], [new Date(2025, 0, 1), "January 2025"], [new Date(2026, 0, 1), "January 2026"], [new Date(2026, 10, 1), "November 2026"]];
    const runs = D.runs.slice().sort((a, b) => a.dt - b.dt);
    this.rows = this.rowsT.map(([t, l]) => { const fs = D.facilities.map(f => ({ f, ops: capAt(f, t)[0] * UTILK })).filter(d => d.ops > 0); let fr = null; runs.forEach(r => { if (r.dt <= t && (!fr || r.c > fr.c)) fr = r; }); return { t, l, fs, fr }; });
    this.th = 1e26;
    seg("f4-th", [["1e25", "EU AI Act"], ["1e26", "Former US rule, California, Korea"]], "1e26", v => this.move(+v, true));
    responsive("#f4-wrap", w => this.draw(w));
    legend("#f4-legend", [{ type: "ramp", color: `linear-gradient(90deg, ${d3.range(0, 1.01, 0.25).map(t => R(0.12 + 0.8 * t)).join(",")})`, label: "Facility beyond the threshold, shaded by run size" }, { type: "dot", color: G2, label: "Facility below it" }, { type: "dia", color: INK, label: "Largest run released by that date" }]);
  },
  draw(W) {
    const narrow = W < 640, m = { l: narrow ? 8 : 128, r: narrow ? 8 : 70, t: 70, b: 60 }, rowH = narrow ? 72 : 86, H = m.t + this.rows.length * rowH + m.b, svg = sized("f4", W, H), w = W - m.l - m.r;
    const g = svg.append("g").attr("transform", `translate(${m.l},${m.t})`), x = d3.scaleLog().domain([6e23, 4e27]).range([0, w]).clamp(true), hh = this.rows.length * rowH;
    Object.assign(this, { g, x, w, hh, rowH, narrow, col: d3.scaleLog().domain([6e23, 4e27]).range([0.12, 0.92]).clamp(true) });
    [24, 25, 26, 27].forEach(e => { g.append("line").attr("class", "grid").attr("x1", x(10 ** e)).attr("x2", x(10 ** e)).attr("y1", 0).attr("y2", hh); g.append("text").attr("class", "ax").attr("x", x(10 ** e)).attr("y", hh + 26).attr("text-anchor", "middle").text(pow10(e)); });
    g.append("text").attr("class", "ax").attr("x", 0).attr("y", hh + 48).text(narrow ? "Largest run in 100 days (operations)" : "Largest training run each facility could perform within 100 days (operations)");
    // the legal thresholds as fixed ticks on the axis; click one to move the line there
    [[1e25, "EU"], [1e26, narrow ? "US, CA, KR" : "Former US, California, Korea"]].forEach(([v, l]) => { const q = g.append("g").style("cursor", "pointer").on("click", () => this.move(v, true));
      q.append("line").attr("x1", x(v)).attr("x2", x(v)).attr("y1", 0).attr("y2", hh).attr("stroke", INK).attr("stroke-width", 0.9).attr("stroke-dasharray", "2 4").attr("opacity", 0.55);
    });
    this.nodes = [];
    this.rows.forEach((r, i) => { const cy = i * rowH + rowH / 2;
      g.append("line").attr("x1", 0).attr("x2", w).attr("y1", cy).attr("y2", cy).attr("stroke", G0);
      if (!narrow) g.append("text").attr("class", "lab b").attr("x", -14).attr("y", cy).attr("dy", "0.32em").attr("text-anchor", "end").text(r.l);
      else g.append("text").attr("class", "lab b").attr("x", 0).attr("y", cy - rowH / 2 + 10).text(r.l);
      const ns = r.fs.map(d => ({ ...d, row: i, x: x(d.ops), y: cy, x0: x(d.ops) }));
      const sim = d3.forceSimulation(ns).force("x", d3.forceX(n => n.x0).strength(1)).force("y", d3.forceY(cy).strength(0.12)).force("c", d3.forceCollide(4.2)).stop(); for (let k = 0; k < 140; k++) sim.tick();
      ns.forEach(n => { n.y = Math.max(cy - rowH / 2 + 8, Math.min(cy + rowH / 2 - 8, n.y)); }); this.nodes.push(...ns);
      if (r.fr) { const fx = x(r.fr.c); g.append("path").attr("d", `M${fx},${cy - 8}l7,8l-7,8l-7,-8z`).attr("fill", INK).attr("stroke", "#fff").attr("stroke-width", 1.5); } });
    this.trail = g.append("path").attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4).style("pointer-events", "none");
    this.dots = g.append("g").selectAll("circle").data(this.nodes).join("circle").attr("cx", n => n.x).attr("cy", n => n.y).attr("r", 3.6).attr("stroke", "#fff").attr("stroke-width", 0.8).style("cursor", "pointer")
      .on("mousemove", (ev, n) => { const same = this.nodes.filter(q => q.f === n.f).sort((a, b) => a.row - b.row); this.trail.attr("d", d3.line().x(q => q.x).y(q => q.y)(same)); this.dots.attr("opacity", q => q.f === n.f ? 1 : 0.25).attr("r", q => q.f === n.f ? 5.2 : 3.6);
        showTip(ev, `<b>${n.f.name}</b><div class="t-muted">${ownName(n.f)} · ${n.f.country}</div>${trow(this.rows[n.row].l, fmtH(n.ops / UTILK) + " H100e")}${trow("Largest run in 100 days", sci(n.ops) + " operations")}`); })
      .on("mouseleave", () => { this.trail.attr("d", null); this.dots.attr("opacity", 1).attr("r", 3.6); hideTip(); });
    // the draggable threshold, with a count for each row and a sweep of the region beyond it
    this.beyond = g.insert("rect", ":first-child").attr("y", 0).attr("height", hh).attr("fill", "#faf3ee");
    const hd = (this.hd = g.append("g").style("cursor", "ew-resize").style("touch-action", "none"));
    hd.append("rect").attr("x", -12).attr("y", -46).attr("width", 24).attr("height", hh + 46).attr("fill", "transparent");
    hd.append("line").attr("y1", -30).attr("y2", hh).attr("stroke", INK).attr("stroke-width", 2);
    const knob = hd.append("g").attr("transform", `translate(0,${hh})`); knob.append("circle").attr("r", 13).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 2); knob.append("path").attr("d", "M-8,0l4.5,-4.5v9zM8,0l-4.5,-4.5v9z").attr("fill", INK);
    hd.on("mouseenter", () => knob.select("circle").attr("fill", G0)).on("mouseleave", () => knob.select("circle").attr("fill", "#fff"));
    this.hdT = hd.append("g").attr("transform", "translate(0,-38)"); this.hdR = this.hdT.append("rect").attr("y", -13).attr("height", 26).attr("rx", 13).attr("fill", INK); this.hdTx = this.hdT.append("text").attr("class", "pill-t").attr("text-anchor", "middle").attr("dy", "0.34em").style("font-size", "12.5px");
    this.pills = this.rows.map((r, i) => { const p = hd.append("g").attr("transform", `translate(0,${i * rowH + 13})`); p.append("rect").attr("class", "cnt-r").attr("x", 6).attr("y", -10).attr("height", 20).attr("rx", 10).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 1.4); p.append("text").attr("class", "cnt-t").attr("x", 14).attr("dy", "0.34em"); p.datum({ n: 0 }); return p; });
    hd.call(d3.drag().on("start drag", ev => this.move(x.invert(Math.max(0, Math.min(w, ev.x))))));
    svg.attr("tabindex", 0).on("keydown", ev => { if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { ev.preventDefault(); this.move(this.th * (ev.key === "ArrowRight" ? 1.12 : 1 / 1.12)); } });
    this.move(this.th, false);
  },
  move(v, anim) {
    const { x, w } = this; let px = x(Math.max(6e23, Math.min(4e27, v)));
    [1e25, 1e26].forEach(s => { if (Math.abs(x(s) - px) < 8) px = x(s); });
    this.th = x.invert(px); const th = this.th, dur = anim && !reduceMotion ? 400 : 0;
    (dur ? this.hd.transition().duration(dur) : this.hd).attr("transform", `translate(${px},0)`);
    this.beyond.attr("x", px).attr("width", w - px);
    const e = Math.log10(th), lbl = `${(th / 10 ** Math.floor(e)).toFixed(1).replace(".0", "")}×${pow10(Math.floor(e))} ops · ${fmtH(th / UTILK)} H100s`;
    const pl = "\u25C0  " + lbl + "  \u25B6"; this.hdTx.text(pl); this.hdR.attr("x", -(pl.length * 3.6 + 14)).attr("width", pl.length * 7.2 + 28);
    const flip = px > w - 60;
    this.pills.forEach((p, i) => { const n = this.rows[i].fs.filter(d => d.ops >= th).length, t = `${n} beyond`, wd = t.length * 7.4 + 18;
      p.select("rect").attr("x", flip ? -wd - 6 : 6).attr("width", wd).attr("fill", n ? INK : "#fff");
      const tx = p.select("text").attr("x", flip ? -wd + 2 : 14).style("fill", n ? "#fff" : INK), from = p.datum().n; p.datum({ n });
      if (from === n || reduceMotion) tx.text(t); else tx.transition().duration(300).tween("text", function () { const f = d3.interpolateRound(from, n); return k => { this.textContent = `${f(k)} beyond`; }; }); });
    this.dots.attr("fill", n => n.ops >= th ? R(this.col(n.ops)) : G2);
    d3.select("#f4-name").text(`More than ${lbl.split(" ops")[0]} operations`); d3.selectAll("#f4-th button").classed("on", d => Math.abs(Math.log10(th) - Math.log10(+d[0])) < 0.01);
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
    legend("#f5a-legend", [{ type: "sq", color: R(0.55), label: "Months until an open model matched the record" }, { type: "hatch", color: INK, label: "Not yet matched: months so far" }]);
  },
  draw(W) {
    const narrow = W < 640, lw = narrow ? 120 : 210, rw = narrow ? 30 : 150, rh = 24, m = { t: 26, b: 46 }, H = m.t + this.recs.length * rh + m.b, svg = sized("f5a", W, H), w = W - lw - rw, pat = hatch(svg, "f5ah", R(0.55));
    const x = d3.scaleLinear().domain([0, 16]).range([0, w]), g = svg.append("g").attr("transform", `translate(${lw},${m.t})`), hh = this.recs.length * rh;
    Object.assign(this, { g, rh });
    [0, 4, 8, 12, 16].forEach(v => { g.append("line").attr("class", "grid").attr("x1", x(v)).attr("x2", x(v)).attr("y1", -6).attr("y2", hh); g.append("text").attr("class", "ax").attr("x", x(v)).attr("y", hh + 18).attr("text-anchor", "middle").text(v); });
    g.append("text").attr("class", "ax").attr("x", narrow ? -lw : 0).attr("y", hh + 34).text(narrow ? "Months until an open model matched" : "Months until an open-weight model matched the record");
    const med = d3.median(this.recs.filter(d => d.o && d.c.dt >= new Date(2024, 0, 1)), d => d.lag);
    g.append("line").attr("x1", x(med)).attr("x2", x(med)).attr("y1", -4).attr("y2", hh).attr("stroke", INK).attr("stroke-dasharray", "4 3");
    { const t = `Median ${med.toFixed(1)} mo`, pw = t.length * 6.6 + 18, q = g.append("g").attr("transform", `translate(${x(med)},-14)`); q.append("rect").attr("x", -pw / 2).attr("y", -10).attr("width", pw).attr("height", 20).attr("rx", 10).attr("fill", INK); q.append("text").attr("class", "pill-t").attr("text-anchor", "middle").attr("dy", "0.34em").text(t); }
    this.rows = g.selectAll("g.rw").data(this.recs).join("g").attr("class", "rw").style("cursor", "pointer");
    this.rows.append("rect").attr("x", -lw).attr("width", W).attr("y", 0).attr("height", rh).attr("fill", "transparent");
    this.rows.append("text").attr("class", "lab-xs").attr("x", -10).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").html(d => `<tspan class="b">${d.c.name.replace(/ \((\w+ \d{4})\)/, "")}</tspan>${narrow ? "" : ` <tspan fill="#8a8279">${d3.timeFormat("%b %Y")(d.c.dt)}</tspan>`}`);
    this.rows.append("rect").attr("class", "bar").attr("x", 0).attr("y", 5).attr("height", rh - 10).attr("rx", 2).attr("width", d => x(Math.min(16, d.lag))).attr("fill", d => d.o ? R(0.55) : pat).attr("stroke", d => d.o ? "none" : R(0.55));
    this.rows.append("text").attr("class", "bar-v").attr("x", d => x(Math.min(16, d.lag)) - 6).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").style("fill", d => d.o ? "#fff" : R(0.75)).text(d => x(Math.min(16, d.lag)) > 30 ? d.lag.toFixed(0) : "");
    this.rows.append("text").attr("class", "lab-xs").attr("x", d => x(Math.min(16, d.lag)) + 6).attr("y", rh / 2).attr("dy", "0.32em").html(d => d.o ? (narrow ? "" : d.o.name.replace(/ \((\w+ \d{4})\)/, "")) : `<tspan fill="#8a8279">not yet matched</tspan>`);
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
const F5 = {
  init() {
    this.rows = D.bench_lag.filter(r => r.released >= "2023-06-01");
    this.mon = d3.timeMonth.range(new Date(2024, 0, 1), new Date(2026, 11, 1)).map(d3.timeFormat("%Y-%m"));
    this.col = v => v == null ? "#f8f6f3" : R(0.04 + 0.92 * Math.min(1, Math.max(0, v) / 15));
    this.sort = "median";
    seg("f5-sort", [["median", "By median delay"], ["released", "By release date"], ["latest", "By latest delay"]], this.sort, v => { this.sort = v; this.sortRows(true); }); d3.select("#f5-sort-name").text("Months behind, by benchmark");
    responsive("#f5-wrap", w => this.draw(w));
    legend("#f5-legend", [{ type: "ramp", color: `linear-gradient(90deg, ${d3.range(0, 1.01, 0.25).map(t => R(0.04 + 0.92 * t)).join(",")})`, label: "Months the best open-weight model trails, 0 to 15+" }, { type: "sq", color: "#f8f6f3", label: "No comparison that month" }]);
  },
  draw(W) {
    const narrow = W < 640, lw = narrow ? 118 : 200, rw = narrow ? 44 : 54, rh = narrow ? 12 : 15, n = this.mon.length, w = W - lw - rw, H = 26 + this.rows.length * rh + 30, svg = sized("f5", W, H), cw = w / n;
    const gb = svg.append("g").attr("transform", `translate(${lw},22)`), self = this;
    gb.append("text").attr("class", "ax").attr("x", w + 6).attr("y", -8).text(narrow ? "Med." : "Median");
    this.brow = gb.selectAll("g.r").data(this.rows).join("g").attr("class", "r");
    const vcol = gb.append("rect").attr("y", -4).attr("height", this.rows.length * rh + 8).attr("width", Math.max(2, cw)).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1).attr("opacity", 0).style("pointer-events", "none"); this.vcol = vcol;
    this.brow.append("text").attr("class", "lab-xs").attr("x", -8).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").style("font-size", narrow ? "10px" : null).text(r => { const L = narrow ? 17 : 30; return r.benchmark.length > L ? r.benchmark.slice(0, L - 1) + "…" : r.benchmark; });
    this.brow.each(function (r) { const s = new Map((D.bench_series[r.benchmark] || []).map(([d, v]) => [d.slice(0, 7), v]));
      d3.select(this).selectAll("rect.c").data(self.mon).join("rect").attr("class", "c").attr("x", (mm, j) => j * cw).attr("y", 0.7).attr("width", cw + 0.3).attr("height", rh - 1.4).attr("fill", mm => self.col(s.has(mm) ? s.get(mm) : null))
        .on("mousemove", (ev, mm) => { self.brow.attr("opacity", q => q === r ? 1 : 0.45); self.vcol.attr("x", self.mon.indexOf(mm) * cw).attr("opacity", 0.8); showTip(ev, `<b>${r.benchmark}</b>${trow(mdate(new Date(mm + "-15")), s.has(mm) ? (s.get(mm) <= 0.05 ? "open models level" : s.get(mm).toFixed(1) + " months behind") : "no data")}${trow("Median since 2025", r.median_lag.toFixed(1) + " months")}${trow("Released", r.released)}${trow("Models tested", `${r.n_open} open · ${r.n_closed} closed`)}`); })
        .on("mouseleave", () => { self.brow.attr("opacity", 1); self.vcol.attr("opacity", 0); hideTip(); }); });
    this.brow.append("text").attr("class", "ax").attr("x", w + 8).attr("y", rh / 2).attr("dy", "0.32em").text(r => r.median_lag.toFixed(1));
    this.mon.forEach((mm, j) => { if (mm.endsWith("-01")) gb.append("text").attr("class", "ax").attr("x", j * cw).attr("y", this.rows.length * rh + 18).text(mm.slice(0, 4)); });
    this.rh = rh; this.sortRows(false);
  },
  sortRows(anim) {
    const key = { median: (a, b) => a.median_lag - b.median_lag, released: (a, b) => d3.ascending(a.released, b.released), latest: (a, b) => a.last_lag - b.last_lag }[this.sort];
    this.rows.slice().sort(key).forEach((r, i) => { r.ri = i; });
    (anim && !reduceMotion ? this.brow.transition().duration(700).ease(d3.easeCubicInOut) : this.brow).attr("transform", r => `translate(0,${r.ri * this.rh})`);
  },
};

/* ================================================================
   Figure. Who serves open models: every company hosting Chinese
   open-weight models on OpenRouter, packed by headquarters and sized
   by the number of endpoints it runs.
   ================================================================ */
const F6K = ["US-headquartered", "Chinese parent company", "Other country", "Headquarters not listed"], F6C = [R(0.72), R(0.45), R(0.24), G2];
const F6 = {
  init() { responsive("#f6-wrap", w => this.draw(w)); },
  draw(W) {
    const narrow = W < 640, gap = narrow ? 14 : 34, groups = F6K.map(k => ({ k, ps: D.providers.filter(p => p.cat === k) })), unit = groups.map(gr => 2 * Math.sqrt(d3.sum(gr.ps, p => p.n)));
    const sc = (W - 8 - gap * (groups.length - 1)) / d3.sum(unit), rMax = d3.max(unit) * sc / 2, H = Math.ceil(2 * rMax + 66), svg = sized("f6", W, H), base = 2 * rMax + 10;
    const names = { "US-headquartered": "US-headquartered", "Chinese parent company": "Chinese parent company", "Other country": "Other countries", "Headquarters not listed": "Not listed" };
    let x0 = 4;
    groups.forEach((gr, gi) => { const R0 = unit[gi] * sc / 2, cx = x0 + R0, cy = base - R0; x0 += 2 * R0 + gap;
      const root = d3.hierarchy({ children: gr.ps.map(p => ({ ...p })) }).sum(d => d.n || 0).sort((a, b) => b.value - a.value);
      d3.pack().size([2 * R0, 2 * R0]).padding(narrow ? 1.5 : 2.5)(root);
      const g = svg.append("g").attr("transform", `translate(${cx - R0},${cy - R0})`);
      g.append("circle").attr("cx", R0).attr("cy", R0).attr("r", R0 + 3).attr("fill", "#f6f3ef").attr("stroke", G1);
      const leaf = g.selectAll("g").data(root.leaves()).join("g").attr("transform", d => `translate(${d.x},${d.y})`);
      leaf.append("circle").attr("r", d => d.r).attr("fill", F6C[gi]).attr("stroke", "#fff").attr("stroke-width", 1).style("cursor", "pointer")
        .on("mousemove", (ev, d) => { d3.select(ev.currentTarget).attr("stroke", INK).attr("stroke-width", 2).style("filter", "drop-shadow(0 0 3px rgba(173,23,89,.6))"); showTip(ev, `<b>${d.data.provider}</b>${trow("Endpoints serving Chinese models", d.data.n)}${trow("Headquarters", d.data.hq || "not listed")}${d.data.dcs && d.data.dcs.length ? trow("Data centres listed", d.data.dcs.slice(0, 5).join(", ")) : ""}`); })
        .on("mouseleave", ev => { d3.select(ev.currentTarget).attr("stroke", "#fff").attr("stroke-width", 1).style("filter", null); hideTip(); });
      const fits = d => d.r >= 20 && d.data.provider.length * 6.3 < 2 * d.r - 10, ink = gi === 0 ? "#fff" : INK;
      leaf.filter(fits).append("text").attr("class", "pk-l").attr("text-anchor", "middle").attr("dy", "-0.1em").style("fill", ink).text(d => d.data.provider);
      leaf.filter(fits).append("text").attr("class", "pk-n").attr("text-anchor", "middle").attr("dy", "1.15em").style("fill", ink).text(d => d.data.n);
      const t = svg.append("text").attr("x", cx).attr("y", base + 22).attr("text-anchor", "middle");
      t.append("tspan").attr("class", "pk-big").text(d3.sum(gr.ps, p => p.n));
      t.append("tspan").attr("class", "pk-cap").attr("x", cx).attr("dy", "1.45em").style("font-size", narrow ? "11px" : null).text(narrow ? ({ "US-headquartered": "US", "Chinese parent company": "Chinese", "Other country": "Other", "Headquarters not listed": "Unlisted" })[gr.k] : names[gr.k]); });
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
    const narrow = W < 640, lw = narrow ? 92 : 170, rw = narrow ? 28 : 70, cw = (W - lw - rw) / F7J.length, rh = narrow ? 48 : 60, top = 40, H = top + F7L.length * rh + 6, svg = sized("f7", W, H);
    Object.assign(this, { narrow });
    F7J.forEach((j, c) => svg.append("text").attr("class", "colh").attr("x", lw + c * cw + cw / 2).attr("y", top - 16).attr("text-anchor", "middle").text(narrow ? j.replace("US federal", "US").replace("California", "Calif.").replace("New York", "NY") : j));
    if (!narrow) svg.append("text").attr("class", "colh").attr("x", W - 4).attr("y", top - 16).attr("text-anchor", "end").text("Binding");
    const SHORTL = { "Chip exports": "Chip exports", "Compute clusters": "Clusters", "Training runs": "Training", "Pre-release testing": "Testing", "Incident reporting": "Incidents", "Open-weight release": "Open weights" };
    F7L.forEach((L, r) => svg.append("text").attr("class", "lab b").attr("x", 0).attr("y", top + r * rh + rh / 2).attr("dy", "0.32em").style("font-size", narrow ? "11.5px" : null).text(narrow ? SHORTL[L] || L : L));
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
    d3.select('#f7-t-name').text(this.when === 'now' ? 'November 2026' : 'End of 2024');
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
function idleLoop(sel, tick, every = 30) {
  const el = document.querySelector(sel); if (!el || reduceMotion) return; const fig = el.closest("figure") || el;
  let timer = null, seen = false, busy = false, wake = null, t0 = 0, last = -1e9, px = null, py = null;
  const run = () => { if (timer || !seen || busy) return; const start = performance.now() - t0; last = -1e9; timer = d3.timer(() => { const e = performance.now() - start; t0 = e; if (e - last < every) return; last = e; tick(e); }); };
  const halt = () => { if (timer) timer.stop(); timer = null; };
  const engage = () => { busy = true; halt(); clearTimeout(wake); wake = setTimeout(() => { busy = false; run(); }, 2000); };
  fig.addEventListener("pointermove", ev => { if (px !== null && Math.hypot(ev.clientX - px, ev.clientY - py) > 2) engage(); px = ev.clientX; py = ev.clientY; }, { passive: true });
  fig.addEventListener("pointerleave", () => { px = py = null; });
  ["pointerdown", "touchstart", "keydown"].forEach(ev => fig.addEventListener(ev, engage, { passive: true }));
  new IntersectionObserver(es => es.forEach(e => { seen = e.isIntersecting; seen ? run() : halt(); }), { threshold: 0.15 }).observe(fig);
}
const pingpong = (t, n) => { const k = t % (2 * n); return k <= n ? k : 2 * n - k; };
function loops() {
  idleLoop("#f1-wrap", e => { if (!F1.timer && F1.mon) F1.set(pingpong(e / 226 + F1.mon.length - 1, F1.mon.length - 1)); });
  idleLoop("#sat-wrap", e => SAT.setFrac && SAT.setFrac(0.5 - 0.38 * Math.cos(e / 1913 + Math.PI / 2)));
  const cycle = (o, per) => e => { if (!o.set || !o.keys) return; const k = Math.floor(pingpong(e / per, o.keys.length - 1) + 0.5); if (k !== o.cur) { o.cur = k; o.set(o.keys[k]); } };
  idleLoop("#cluster-wrap", e => { if (CLU.mode !== "campus") cycle(CLU, 1478)(e); }, 100);
  idleLoop("#chip-wrap", e => { if (CHIP.setF) CHIP.setF(0.5 + 0.5 * Math.cos(e / 2200)); }, 40);
  idleLoop("#f2-wrap", e => { if (F2.hd) { const a = +new Date(2024, 3, 1), f = 0.5 + 0.5 * Math.cos(e / 2609); F2.count(new Date(a + (+NOW - a) * f)); } }, 60);
  const stepper = (sel, per, fn) => { let last = -1; idleLoop(sel, e => { const k = Math.floor(e / per); if (k !== last) { last = k; fn(k); } }, 200); };
  stepper("#f3-wrap", 2600, k => { if (!F3.g) return; const r = F3R[(F3R.findIndex(q => q.k === F3.sel) + 1) % F3R.length]; F3.sel = r.k; d3.selectAll("#f3-pick button").classed("on", d => d[0] === r.k); F3.focus(true); });
  stepper("#f5a-wrap", 3600, k => { if (!F5A.layout) return; F5A.order = F5A.order === "date" ? "lag" : "date"; d3.selectAll("#f5a-sort button").classed("on", d => d[0] === F5A.order); F5A.layout(true); });
  stepper("#f5-wrap", 3600, k => { if (!F5.sortRows) return; const o = ["median", "released", "latest"], n = o[(o.indexOf(F5.sort) + 1) % 3]; F5.sort = n; d3.selectAll("#f5-sort button").classed("on", d => d[0] === n); F5.sortRows(true); });
  stepper("#f7-wrap", 3200, k => { if (!F7.update) return; F7.when = F7.when === "now" ? "y2024" : "now"; d3.selectAll("#f7-t button").classed("on", d => d[0] === F7.when); F7.update(true); });
  idleLoop("#f4-wrap", e => { if (F4.move) F4.move(10 ** (24.7 + 2.3 * (0.5 - 0.5 * Math.cos(e / 2261 + 1.7)))); }, 60);
}

/* ---------------- reading mode: the full explorable article, or the figures alone ---------------- */
function viewToggle() {
  let mode = "article"; try { mode = new URLSearchParams(location.search).get("view") === "visuals" ? "visuals" : localStorage.getItem("oversight-view") || "article"; } catch (e) {}
  const apply = (m, keep) => {
    // keep the figure the reader is looking at in the same place on screen
    const anchor = keep ? [...document.querySelectorAll("main figure")].find(f => f.getBoundingClientRect().bottom > 80) : null, top = anchor ? anchor.getBoundingClientRect().top : 0;
    document.body.classList.toggle("vis-only", m === "visuals"); mode = m;
    try { localStorage.setItem("oversight-view", m); } catch (e) {}
    if (anchor && anchor.offsetParent) window.scrollBy(0, anchor.getBoundingClientRect().top - top);
  };
  seg("view-toggle", [["article", "Explorable article"], ["visuals", "Visuals only"]], mode, m => apply(m, true));
  apply(mode, false);
}

/* ---------------- appendix table, contents, share, init ---------------- */
function lawTable() { d3.select("#law-table tbody").selectAll("tr").data(D.laws).join("tr").html(l => `<td>${l.name}</td><td>${l.start}${l.end ? " to " + l.end : " onwards"}${l.id === "usvol" ? " (voluntary)" : ""}</td><td>${l.rule}. <a href="${l.src}">Source</a></td>`); }
function toc() {
  const links = d3.selectAll(".toc a");
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.classed("on", function () { return this.getAttribute("href") === "#" + e.target.id; }); }), { rootMargin: "-35% 0px -60% 0px" });
  document.querySelectorAll("main section[id]").forEach(s => io.observe(s));
  d3.select("#share-link").on("click", ev => { ev.preventDefault(); navigator.clipboard && navigator.clipboard.writeText(location.href.split("#")[0]); d3.select("#share-link span").text("Link copied"); });
}
Promise.all([d3.json("data/oversight.json"), d3.json("vendor/countries-50m.json"), d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json").catch(() => null)]).then(([data, w50, states]) => {
  Object.assign(D, data); D.w50 = w50; D.states = states; derive();
  [hero, () => responsive("#timeline-wrap", timeline), () => F1.init(), () => SAT.init(), () => CLU.init(), () => F2.init(), () => F3.init(), () => CHIP.init(), () => F4.init(), () => F5A.init(), () => F5.init(), () => F6.init(), () => F7.init(), lawTable, toc, loops, viewToggle].forEach(f => { try { f(); } catch (e) { console.error(e); } });
});
