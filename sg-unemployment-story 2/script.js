/* The number that hides two problems – Singapore unemployment data story
   Main script: data helpers, chart framework, the nine chapter charts (D3 v7), filters, data tables and page wiring.
   Requires d3.v7.min.js and data.js to be loaded first (see index.html). */
"use strict";
/* =====================================================================
   Singapore unemployment: scroll-driven data story (D3 v7)
   Data: MOM / MOE via data.gov.sg (pre-processed into DATA)
   ===================================================================== */
const Y = DATA.years;
const AGE_NAME = ["Younger (15–29)", "Middle (30–49)", "Older (50+)"];
const AGE_SHORT = ["Younger", "Middle", "Older"];
const AC = ["#2a78d6", "#1baf7a", "#eb6834"];
const MEN = "#6a4ce2", WOMEN = "#e0a100", INK = "#171614", INK2 = "#4f4d47", MUTED = "#8a877f",
      GRID = "#e4e1d9", BAND = "#ece9e1", ACC = "#c8322a", NEUTRAL = "#b8b3a7", GOOD = "#cfe5d8", BAD = "#f6cfc4";
const EDGES = [[0,5],[5,10],[10,15],[15,20],[20,25],[25,30],[30,40],[40,52],[52,null]];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const SRC = {
  quarterly: ["Resident Unemployment Rate, Quarterly (MOM)", "https://data.gov.sg/datasets/d_d1d755e060dd6b01a8024ba60b21b831/view"],
  duration: ["Unemployed Residents by Age, Duration of Unemployment and Sex, June (MOM)", "https://data.gov.sg/datasets/d_7d2bcebab8531bc21d22f0fe360ff33a/view"],
  rate_hqa: ["Resident Unemployment Rate by Age, Highest Qualification and Sex, June (MOM)", "https://data.gov.sg/datasets/d_79699e0bd51d2d8cee7fb3f6d29dc7c4/view"],
  count_hqa: ["Unemployed Residents by Age, Highest Qualification and Sex, June (MOM)", "https://data.gov.sg/datasets/d_e20b7b436270ddb7435e269ec8855529/view"],
  ges: ["Graduate Employment Survey: NTU, NUS, SIT, SMU, SUSS and SUTD (MOE)", "https://data.gov.sg/datasets/d_3c55210de27fcccda2ed0c63fdd2b352/view"],
  u_occ: ["Unemployed Residents Who Worked Before by Age, Previous Occupation and Sex, June (MOM)", "https://data.gov.sg/datasets/d_751712fd64b5d061cf3456728734e419/view"],
  e_occ: ["Employed Residents by Occupation, Age and Sex, June (MOM)", "https://data.gov.sg/datasets/d_9392faa714d5e5809b07b10fbff2993e/view"],
  u_ind: ["Unemployed Residents Who Worked Before by Age, Previous Industry and Sex, June (MOM)", "https://data.gov.sg/datasets/d_5c869e069359247fc9d518eeeb3a32b0/view"],
  e_ind: ["Employed Residents by Industry, Age and Sex, June (MOM)", "https://data.gov.sg/datasets/d_a7ece9330c024a90b258776e69c2ae00/view"],
  vac_q: ["Job Vacancy to Unemployed Person Ratio, Quarterly (MOM)", "https://data.gov.sg/datasets/d_80c0cf251ee9a26d240808297f52c820/view"],
  vac_ind: ["Number of Job Vacancy by Industry, Annual (MOM)", "https://data.gov.sg/datasets/d_01966fdb498fa7fa2863635e25539693/view"],
  vac_occ: ["Number of Job Vacancy by Occupation, Annual (MOM)", "https://data.gov.sg/datasets/d_77a848ab5508fa38c5bbf72a956b3cf5/view"],
};
const OCC_SHORT = ["Managers & administrators", "Professionals", "Associate professionals & technicians", "Clerical support", "Service & sales", "Craft & trades", "Plant & machine operators", "Cleaners & labourers"];
const IND_SHORT = ["Manufacturing", "Construction", "Wholesale & retail", "Transport & storage", "Accommodation & food", "Info & comms", "Finance & insurance", "Real estate", "Professional services", "Admin & support", "Public admin & education", "Health & social", "Arts & recreation", "Other community services"];
const CL_SHORT = { "Arts, Design & Media": "Arts, Design & Media", "Built Environment": "Built Environment", "Business": "Business", "Education": "Education", "Engineering": "Engineering", "Health Sciences": "Health Sciences", "Humanities & Social Sciences": "Humanities & Social Sci.", "Information & Digital Technologies": "Info & Digital Tech", "Sciences": "Sciences" };

const state = { sex: "all", qual: "all", lt: 25 };
/* text scale: root font size grows on wide screens, so chart margins and label gaps grow with it */
const K = () => Math.max(1, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
const LM = (names, W) => Math.min(W * 0.42 / K(), d3.max(names, n => n.length) * (W < 560 ? 6.4 : 7.0) + 12);
const M = o => { const k = K(); return { t: o.t * k, r: o.r * k, b: o.b * k, l: o.l * k }; };
const QUAL5 = ["Below secondary", "Secondary", "Post-secondary (non-tertiary)", "Diploma & professional", "Degree"], QMAP5 = [0, 0, 1, 2, 3, 4];
const ORD5 = ["#86b6ef", "#5598e7", "#2a78d6", "#1c5cab", "#104281"];
const OCC3 = ["PMETs", "Clerical, sales & service", "Production, transport, cleaners & labourers"], OCC3_MAP = [0, 0, 0, 1, 1, 2, 2, 2], OCC3_COLOR = ["#6250d6", "#eda100", "#e34948"];
const SEXES = [["all", "All"], [0, "Male"], [1, "Female"]], QUALS3 = [["all", "All"], ["deg", "Degree"], ["non", "Non-degree"]];
const LTFROM = () => state.lt === 52 ? 8 : 5, LTLAB = () => state.lt + "+ weeks";
const qualWord = (q = state.qual) => q === "deg" ? " with a degree" : q === "non" ? " without a degree" : "";
const f1 = d3.format(".1f"), f2 = d3.format(".2f"), fc = d3.format(","), fsign = d3.format("+,");
const pct = v => v == null || isNaN(v) ? "n/a" : f1(v) + "%";
const sexWord = (s = state.sex) => s === "all" ? "residents" : s === 0 ? "men" : "women";
const mean = a => { const v = a.filter(x => x != null && !isNaN(x)); return v.length ? d3.mean(v) : null; };

/* ---------------- data helpers ---------------- */
const sexOk = (s, sex) => sex === "all" || s === sex;
const ageOk = (a, ai) => ai == null || (Array.isArray(ai) ? ai.includes(a) : a === ai);
function rateUL(y, ai = null, q = state.qual, sex = state.sex) {
  let U = 0, L = 0;
  for (const [yy, s, a, qi, u, lf] of DATA.hqa) {
    if (yy !== y || lf == null || !ageOk(a, ai) || !sexOk(s, sex)) continue;
    if (q === "deg" && qi !== 5) continue;
    if (q === "non" && qi === 5) continue;
    if (typeof q === "number" && QMAP5[qi] !== q) continue;
    U += u; L += lf;
  }
  return { U, L, r: L ? 100 * U / L : null };
}
const rate = (y, ai = null, q = state.qual, sex = state.sex) => rateUL(y, ai, q, sex).r;
function counts(years, ai, sex = state.sex) {
  const c = new Array(9).fill(0);
  for (const [y, s, a, b, u] of DATA.dur) if (years.includes(y) && a === ai && sexOk(s, sex)) c[b] += u;
  return c;
}
const sum = a => a.reduce((x, y) => x + y, 0);
const ltShare = (c, from = LTFROM()) => sum(c) ? 100 * sum(c.slice(from)) / sum(c) : null;
function medianWeeks(c) {
  const half = sum(c) / 2; let cum = 0;
  for (let i = 0; i < 9; i++) {
    if (cum + c[i] >= half) { const [lo, hi] = EDGES[i]; return hi == null ? 52 : lo + ((half - cum) / c[i]) * (hi - lo); }
    cum += c[i];
  }
  return null;
}
function sectorRate(kind, ci, ai, years, sex = state.sex) {
  let U = 0, E = 0;
  for (const [y, s, k, c, a, u, e] of DATA.sectors) {
    if (k !== kind || c !== ci || !years.includes(y) || !sexOk(s, sex) || !ageOk(a, ai)) continue;
    U += u; E += e;
  }
  return U + E ? 100 * U / (U + E) : null;
}
function allSectorRate(kind, years, sex = state.sex) {
  let U = 0, E = 0;
  for (const [y, s, k, c, a, u, e] of DATA.sectors) if (k === kind && years.includes(y) && sexOk(s, sex)) { U += u; E += e; }
  return 100 * U / (U + E);
}
function uSum(kind, ci, years, sex = state.sex) {
  let U = 0;
  for (const [y, s, k, c, a, u] of DATA.sectors) if (k === kind && c === ci && years.includes(y) && sexOk(s, sex)) U += u;
  return U;
}
const Q = DATA.quarterly.map(([p, v]) => ({ d: new Date(+p.slice(0, 4), +p.slice(5, 7) - 1, 15), v, lab: MONTHS[+p.slice(5, 7) - 1] + " " + p.slice(0, 4) }));
const VA = () => Y.map(y => ({ d: new Date(y, 6, 1), v: d3.mean(VQ.filter(q => q.d.getFullYear() === y), q => q.v), lab: String(y) }));
const VQ = DATA.vac_q.map(([p, v]) => { const yr = +p.slice(0, 4), q = +p.slice(6); return { d: new Date(yr, q * 3 - 2, 15), v, lab: p.replace("-", " ") }; });

/* ---------------- tooltip ---------------- */
const tip = d3.select("#tip");
function showTip(ev, html) {
  tip.html(html).style("opacity", 1);
  const n = tip.node(), w = n.offsetWidth, h = n.offsetHeight;
  let x = ev.clientX + 16, y = ev.clientY + 14;
  if (x + w > innerWidth - 8) x = ev.clientX - w - 16;
  if (y + h > innerHeight - 8) y = ev.clientY - h - 14;
  tip.style("left", x + "px").style("top", y + "px");
}
const hideTip = () => tip.style("opacity", 0);
const trow = (k, v, c) => `<div class="r"><span>${c ? `<span class="dot" style="background:${c}"></span>` : ""}${k}</span><b>${v}</b></div>`;

/* ---------------- drawing helpers ---------------- */
function gridY(sel, y, w, fmt, t, ticks = 5) {
  sel.classed("axis y", true).transition().duration(t)
    .call(d3.axisLeft(y).ticks(ticks).tickSize(-w).tickPadding(7).tickFormat(fmt));
  sel.select(".domain").remove();
}
function axisX(sel, x, h, t, opts = {}) {
  let ax = d3.axisBottom(x).tickSizeOuter(0).tickSize(4).tickPadding(6);
  if (opts.ticks) ax = ax.ticks(opts.ticks); if (opts.values) ax = ax.tickValues(opts.values); if (opts.fmt) ax = ax.tickFormat(opts.fmt);
  sel.classed("axis x", true).attr("transform", `translate(0,${h})`).transition().duration(t).call(ax);
}
function relax(items, gap, lo = -Infinity, hi = Infinity) { // items: {y}; sets ly, kept within [lo, hi] where possible
  items.sort((a, b) => a.y - b.y); items.forEach(d => d.ly = d.y);
  for (let k = 0; k < 80; k++) {
    let moved = false;
    for (let i = 1; i < items.length; i++) { const g = items[i].ly - items[i - 1].ly; if (g < gap) { const d = (gap - g) / 2; items[i - 1].ly -= d; items[i].ly += d; moved = true; } }
    if (!moved) break;
  }
  if (items.length) {
    const top = items[0].ly, bot = items[items.length - 1].ly;
    if (top < lo) items.forEach(d => d.ly += lo - top); else if (bot > hi) items.forEach(d => d.ly -= bot - hi);
  }
  return items;
}
const fitText = (t, px) => { const max = Math.max(4, Math.floor(px / (7.2 * K()))); return t.length > max ? t.slice(0, max - 1) + "…" : t; };
function withCrossings(pts) { // pts: {x,a,b}; insert points where a-b changes sign
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]; if (p.a == null || p.b == null) continue; out.push(p);
    const q = pts[i + 1]; if (!q || q.a == null || q.b == null) continue;
    const d0 = p.a - p.b, d1 = q.a - q.b;
    if (d0 * d1 < 0) { const t = d0 / (d0 - d1); const v = p.a + t * (q.a - p.a); out.push({ x: p.x + t * (q.x - p.x), a: v, b: v, synth: true }); }
  }
  return out;
}
function covidBand(sel, x, h, x0, x1, t, show = true, label = true) {
  sel.selectAll("rect").data([0]).join("rect").attr("y", 0).attr("fill", BAND)
    .transition().duration(t).attr("x", x(x0)).attr("width", Math.max(0, x(x1) - x(x0))).attr("height", h).attr("opacity", show ? 1 : 0);
  sel.selectAll("text").data(label ? [0] : []).join("text").attr("class", "lbl2 halo").attr("y", h - 8)
    .text("COVID-19").transition().duration(t).attr("x", x(x0) + 6).attr("opacity", show ? 1 : 0);
}
function drawIn(path, t) { // animate stroke drawing
  const L = path.node().getTotalLength();
  path.attr("stroke-dasharray", `${L} ${L}`).attr("stroke-dashoffset", L).transition("draw").duration(t).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0).on("end", function () { d3.select(this).attr("stroke-dasharray", null); });
}
const ageLegend = (extra = "") => AGE_NAME.map((n, i) => `<span class="k"><span class="sw" style="background:${AC[i]};border-radius:50%"></span>${n}</span>`).join("") + extra;

/* =====================================================================
   Chart framework: one figure per scrolly, several "views", steps map
   to (view, params). Views use keyed joins so changes animate.
   ===================================================================== */
const CHARTS = {};
function makeChart(name, def, sel) {
  const host = document.querySelector(sel || `.scrolly[data-chart="${name}"] .graphic`);
  host.innerHTML = `<figure class="fig"><div class="fig-top"><div><h3 class="fig-title"></h3><p class="fig-sub"></p></div></div>
    <div class="chips fig-chips"></div><div class="legend fig-legend"></div><div class="fig-body"><svg role="img"></svg></div>
    <div class="fig-controls"></div><div class="fig-readout"></div>
    <div class="fig-foot"><span class="fig-src"></span><button class="tbtn" type="button">▦ Show data table</button></div></figure>`;
  const q = s => host.querySelector(s);
  const C = { name, def, host, svg: d3.select(q("svg")), step: -1, view: null, p: {}, user: {}, hidden: {}, g: {}, timer: null,
    el: { title: q(".fig-title"), sub: q(".fig-sub"), chips: q(".fig-chips"), legend: q(".fig-legend"), body: q(".fig-body"), ctrl: q(".fig-controls"), read: q(".fig-readout"), src: q(".fig-src"), tbtn: q(".tbtn") } };
  C.el.tbtn.onclick = () => openTables(C);
  C.size = () => { C.W = C.el.body.clientWidth; C.H = C.el.body.clientHeight; };
  C.stop = () => { if (C.timer) { clearInterval(C.timer); C.timer = null; } };
  C.go = (i, force) => {
    if (i === C.step && !force) return;
    C.stop(); C.step = i; C.p = Object.assign({}, def.defaults || {}, C.user, def.steps[i].p || {}); C.render(true);
  };
  C.set = (patch, keepCtrl) => { Object.assign(C.p, patch); Object.assign(C.user, patch); C.render(true, keepCtrl); };
  C.on = k => !(C.hidden[C.view] && C.hidden[C.view].has(String(k)));
  C.render = (anim, keepCtrl) => {
    const vn = C.p.view || def.steps[C.step].v, V = def.views[vn], p = C.p, t = anim ? 850 : 0;
    C.view = vn;
    const pick = (k, d = "") => typeof V[k] === "function" ? V[k](p, C) : (V[k] ?? d);
    C.el.title.textContent = pick("title"); C.el.sub.textContent = pick("sub");
    C.el.chips.innerHTML = chipsHTML(pick("uses", {}));
    C.el.legend.innerHTML = pick("legend");
    C.el.legend.querySelectorAll("[data-ser]").forEach(b => b.onclick = () => {
      const H = C.hidden[vn] || (C.hidden[vn] = new Set()), k = b.dataset.ser;
      H.has(k) ? H.delete(k) : H.add(k); C.render(true, true);
    });
    if (!keepCtrl) { C.el.ctrl.innerHTML = pick("controls"); if (V.bind) V.bind(C.el.ctrl, C); }
    C.el.read.innerHTML = pick("readout");
    C.el.src.innerHTML = "Source: " + pick("src", []).map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]}</a>`).join("; ");
    C.svg.attr("aria-label", C.el.title.textContent);
    C.size(); if (!C.W || !C.H) return;
    const first = !C.g[vn] || C.shown !== vn;
    if (C.shown && C.shown !== vn && C.g[C.shown]) C.g[C.shown].interrupt().transition().duration(250).style("opacity", 0).style("pointer-events", "none");
    if (!C.g[vn]) { C.g[vn] = C.svg.append("g").attr("class", "view-" + vn).style("opacity", 0); V.setup(C.g[vn], C); }
    C.g[vn].interrupt().style("pointer-events", null).transition().duration(anim ? 450 : 0).style("opacity", 1);
    C.shown = vn;
    V.render(C.g[vn], C, p, t, first);
    if (TBL.C === C) openTables(C, true);
  };
  CHARTS[name] = C;
  return C;
}
/* filter chips: which global filters apply to the chart on screen */
function chipsHTML(u) {
  const defs = [["sex", "Sex", () => SEXES.find(d => d[0] === state.sex)[1]], ["qual", "Qualification", () => QUALS3.find(d => d[0] === state.qual)[1]], ["lt", "Long-term", LTLAB]];
  return defs.map(([k, n, f]) => u[k] === true ? `<span class="chip on">${n}: ${f()}</span>` : `<span class="chip off" title="${u[k] || "Not used by this chart"}">${n}: not used</span>`).join("");
}
const NO_SEX = "This dataset has no male/female split", NO_QUAL = "This dataset has no qualification split", NO_LT = "This chart doesn't use unemployment duration";
/* clickable legend: click an item to hide/show that series */
const serLegend = (C, items) => items.map(d => `<button type="button" class="k lgb${C.on(d.k) ? "" : " off"}" data-ser="${d.k}" title="Show or hide this line">${d.dash ? `<span class="ln dash" style="border-color:${d.c}"></span>` : d.line ? `<span class="ln" style="border-color:${d.c}"></span>` : `<span class="sw" style="background:${d.c};border-radius:50%"></span>`}${d.n}</button>`).join("") ;
const ageItems = () => [0, 1, 2].map(a => ({ k: a, n: AGE_NAME[a], c: AC[a] }));
const btns = (key, opts, cur) => opts.map(([v, l]) => `<button type="button" class="btn${String(cur) === String(v) ? " on" : ""}" data-k="${key}" data-v="${v}">${l}</button>`).join("");
const selCtl = (key, label, opts, cur) => `<label>${label} <select data-sk="${key}">${opts.map(([v, l]) => `<option value="${v}"${String(cur) === String(v) ? " selected" : ""}>${l}</option>`).join("")}</select></label>`;
const grp = (label, html) => `<span class="cg"><span class="cgl">${label}</span>${html}</span>`;
function bindBtns(el, C, parse = numOr) {
  el.querySelectorAll("button[data-k]").forEach(b => b.onclick = () => { C.stop(); C.set({ [b.dataset.k]: parse(b.dataset.v, b.dataset.k) }); });
  el.querySelectorAll("select[data-sk]").forEach(s => s.onchange = () => { C.stop(); C.set({ [s.dataset.sk]: parse(s.value, s.dataset.sk) }); });
}

/* ---------------- data table panel ---------------- */
const TBL = { C: null, tab: 0, q: "" };
function openTables(C, refresh) {
  const V = C.def.views[C.view];
  const list = [];
  if (V.table) { const [cols, rows] = V.table(C.p, C); list.push({ name: "This chart (current filters)", cols, rows }); }
  (C.def.full || []).forEach(f => list.push(f()));
  TBL.C = C; TBL.list = list; if (!refresh) { TBL.tab = 0; TBL.q = ""; }
  TBL.tab = Math.min(TBL.tab, list.length - 1);
  const m = document.getElementById("tblModal");
  m.querySelector(".tm-title").textContent = "Data behind: " + C.el.title.textContent;
  m.querySelector(".tm-tabs").innerHTML = list.map((t, i) => `<button type="button" class="btn${i === TBL.tab ? " on" : ""}" data-t="${i}">${t.name}</button>`).join("");
  m.querySelectorAll(".tm-tabs button").forEach(b => b.onclick = () => { TBL.tab = +b.dataset.t; openTables(C, true); });
  const inp = m.querySelector(".tm-q"); inp.value = TBL.q;
  drawTable();
  m.classList.add("open"); document.body.style.overflow = "hidden";
}
function drawTable() {
  const m = document.getElementById("tblModal"), t = TBL.list[TBL.tab], q = TBL.q.trim().toLowerCase();
  const rows = q ? t.rows.filter(r => r.join(" ").toLowerCase().includes(q)) : t.rows;
  const esc = v => String(v ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  m.querySelector(".tm-count").textContent = `${fc(rows.length)} of ${fc(t.rows.length)} rows`;
  m.querySelector(".tm-body").innerHTML = `<table><thead><tr>${t.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
const toCSV = t => [t.cols, ...t.rows].map(r => r.map(v => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\n");
function initTableModal() {
  document.body.insertAdjacentHTML("beforeend", `<div id="tblModal" role="dialog" aria-modal="true"><div class="tm-card">
    <div class="tm-head"><h3 class="tm-title"></h3><button type="button" class="tm-x" aria-label="Close">×</button></div>
    <div class="tm-tabs"></div>
    <div class="tm-bar"><input class="tm-q" type="search" placeholder="Filter rows, e.g. 2020 or Female or Older"><span class="tm-count"></span>
      <button type="button" class="btn tm-copy">Copy CSV</button><button type="button" class="btn tm-dl">Download CSV</button><span class="tm-msg"></span></div>
    <div class="tm-body"></div></div></div>`);
  const m = document.getElementById("tblModal"), close = () => { m.classList.remove("open"); document.body.style.overflow = ""; TBL.C = null; };
  m.querySelector(".tm-x").onclick = close; m.onclick = e => { if (e.target === m) close(); };
  addEventListener("keydown", e => { if (e.key === "Escape" && TBL.C) close(); });
  m.querySelector(".tm-q").oninput = e => { TBL.q = e.target.value; drawTable(); };
  const msg = t => { const el = m.querySelector(".tm-msg"); el.textContent = t; setTimeout(() => el.textContent = "", 2500); };
  m.querySelector(".tm-copy").onclick = async () => { try { await navigator.clipboard.writeText(toCSV(TBL.list[TBL.tab])); msg("Copied"); } catch (e) { msg("Copy not allowed here"); } };
  m.querySelector(".tm-dl").onclick = () => { try { const t = TBL.list[TBL.tab], a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([toCSV(t)], { type: "text/csv" })); a.download = (TBL.C.name + "-" + t.name).replace(/[^a-z0-9]+/gi, "_").toLowerCase() + ".csv"; document.body.appendChild(a); a.click(); a.remove(); msg("Downloading…"); } catch (e) { msg("Download blocked here: use Copy CSV"); } };
}

/* ---------------- full data tables (all years × sex × age × …) ---------------- */
const SEXN = s => s === "all" ? "All" : s === 0 ? "Male" : "Female";
const AGEN = a => a == null ? "All ages" : AGE_NAME[a];
const QN = q => q === "all" ? "All" : q === "deg" ? "Degree" : "Non-degree";
const FULL = {
  rates: () => { const rows = []; Y.forEach(y => SEXES.forEach(([s]) => [null, 0, 1, 2].forEach(a => ["all", "deg", "non"].forEach(q => { const r = rateUL(y, a, q, s); rows.push([y, SEXN(s), AGEN(a), QN(q), fc(r.U), fc(Math.round(r.L)), f2(r.r)]); }))));
    return { name: "Unemployment rate: every year × sex × age × qualification", cols: ["Year", "Sex", "Age group", "Qualification", "Unemployed", "Labour force (rebuilt)", "Unemployment rate %"], rows }; },
  rates5: () => { const rows = []; Y.forEach(y => SEXES.forEach(([s]) => [null, 0, 1, 2].forEach(a => QUAL5.forEach((qn, qi) => { const r = rateUL(y, a, qi, s); rows.push([y, SEXN(s), AGEN(a), qn, fc(r.U), fc(Math.round(r.L)), r.r == null ? "–" : f2(r.r)]); }))));
    return { name: "Unemployment rate: 5 qualification levels", cols: ["Year", "Sex", "Age group", "Qualification level", "Unemployed", "Labour force (rebuilt)", "Unemployment rate %"], rows }; },
  duration: () => { const rows = []; Y.forEach(y => SEXES.forEach(([s]) => [0, 1, 2].forEach(a => { const c = counts([y], a, s); rows.push([y, SEXN(s), AGEN(a), ...c.map(fc), fc(sum(c)), f1(ltShare(c, 5)), f1(ltShare(c, 8)), f1(medianWeeks(c))]); })));
    return { name: "Duration of unemployment: every year × sex × age", cols: ["Year", "Sex", "Age group", ...DATA.bands.map(b => b + " wks"), "Total unemployed", "% 25+ wks", "% 52+ wks", "Median weeks (est.)"], rows }; },
  quarterly: () => ({ name: "Quarterly unemployment rate", cols: ["Quarter", "Unemployment rate % (SA)"], rows: Q.map(d => [d.lab, d.v]) }),
  vacq: () => ({ name: "Quarterly vacancies per unemployed", cols: ["Quarter", "Vacancies per unemployed person"], rows: VQ.map(d => [d.lab, d.v]) }),
  sectors: kind => () => { const names = kind === 0 ? OCC_SHORT : IND_SHORT, rows = [];
    for (const [y, s, k, c, a, u, e] of DATA.sectors) if (k === kind) rows.push([y, SEXN(s), AGEN(a), names[c], fc(u), fc(e), f2(100 * u / (u + e))]);
    return { name: (kind === 0 ? "By previous job" : "By previous industry") + ": every year × sex × age", cols: ["Year", "Sex", "Age group", kind === 0 ? "Previous job" : "Previous industry", "Unemployed (worked before)", "Employed", "Unemployment rate %"], rows }; },
  vacind: () => ({ name: "Job vacancies by industry (annual)", cols: ["Year", "Industry", "Vacancies", "Unemployed residents who last worked there (June)", "Vacancies per unemployed"], rows: DATA.vac_ind.map(([y, i, v]) => { const U = uSum(1, i, [y], "all"); return [y, IND_SHORT[i], fc(v), fc(U), U ? f2(v / U) : "–"]; }) }),
  vacocc: () => ({ name: "Job vacancies by job group (annual)", cols: ["Year", "Job group", "Vacancies", "Unemployed residents who last worked in it (June)", "Vacancies per unemployed"], rows: DATA.vac_occ.map(([y, g, v]) => { const U = occ3U(g, [y]); return [y, OCC3[g], fc(v), fc(U), U ? f2(v / U) : "–"]; }) }),
  ges: () => ({ name: "Graduate Employment Survey: every degree", cols: ["Year", "University", "Cluster", "Degree", "Overall employment %", "Full-time permanent %", "Median gross monthly salary S$"], rows: DATA.ges.map(r => [r[0], r[1], r[2], r[3], r[4], r[5] ?? "–", r[6] == null ? "–" : fc(r[6])]) }),
};
const occ3U = (g, yrs, sex = "all") => sum(OCC_SHORT.map((_, c) => OCC3_MAP[c] === g ? uSum(0, c, yrs, sex) : 0));
const numOr = v => (isNaN(+v) ? v : +v);

/* =====================================================================
   0. HEADLINE
   ===================================================================== */
makeChart("headline", {
  defaults: { zoom: "all" },
  full: [FULL.quarterly, FULL.rates],
  steps: [{ v: "main", p: { reveal: 19, avg: 1, band: 0, peak: 0, end: 0, ages: 0 } }, { v: "main", p: { reveal: 27, avg: 1, band: 1, peak: 1, end: 0, ages: 0 } },
          { v: "main", p: { reveal: 43, avg: 1, band: 1, peak: 1, end: 1, ages: 0 } }, { v: "main", p: { reveal: 43, avg: 0, band: 1, peak: 0, end: 0, ages: 1 } }],
  views: { main: {
    title: p => p.ages ? "Same years, split by age group" : "Resident unemployment rate, 2015–2025",
    sub: p => p.ages ? "Unemployment rate in June of each year, % of labour force in that group" : "Quarterly, seasonally adjusted, % of resident labour force",
    uses: p => p.ages ? { sex: true, qual: true, lt: NO_LT } : { sex: "MOM's quarterly headline rate has no male/female split. Switch Show to 'By age group' to use it", qual: "The quarterly headline rate has no qualification split", lt: NO_LT },
    src: p => p.ages ? ["rate_hqa", "count_hqa"] : ["quarterly"],
    legend: (p, C) => p.ages ? serLegend(C, [...ageItems(), { k: "all", n: "All ages", c: MUTED, dash: 1 }]) : "",
    controls: p => grp("Show", btns("ages", [[0, "Quarterly headline rate"], [1, "By age group (June)"]], p.ages ? 1 : 0)) + grp("Years", btns("zoom", [["all", "2015–2025"], ["covid", "2019–2023"]], p.zoom)),
    bind(el, C) { bindBtns(el, C); el.querySelectorAll('button[data-k="ages"]').forEach(b => b.onclick = () => { const on = +b.dataset.v; C.set({ ages: on, reveal: 43, band: 1, avg: on ? 0 : 1, peak: on ? 0 : 1, end: on ? 0 : 1 }); }); },
    readout: p => p.ages ? `June 2025, ${sexWord()}: <b>${pct(rate(2025, 0))}</b> of 15–29 year-olds were unemployed, vs <b>${pct(rate(2025, 1))}</b> aged 30–49 and <b>${pct(rate(2025, 2))}</b> aged 50+.` : "",
    table: p => p.ages ? [["Year", "Sex", "Qualification", ...AGE_NAME.map(n => n + " %"), "All ages %"], Y.map(y => [y, SEXN(state.sex), QN(state.qual), ...[0, 1, 2].map(a => f2(rate(y, a))), f2(rate(y))])] : [["Quarter", "Unemployment rate % (seasonally adjusted)"], Q.map(d => [d.lab, d.v])],
    setup(g, C) {
      g.append("defs").append("clipPath").attr("id", "clip-hl").append("rect").attr("y", -10);
      g.append("g").attr("class", "band"); g.append("g").attr("class", "gy"); g.append("g").attr("class", "gx");
      g.append("line").attr("class", "avg").attr("stroke", MUTED).attr("stroke-dasharray", "4 4");
      g.append("text").attr("class", "avgt lbl2");
      g.append("path").attr("class", "q").attr("fill", "none").attr("stroke", INK).attr("stroke-width", 2.5).attr("clip-path", "url(#clip-hl)").attr("stroke-linejoin", "round");
      g.append("g").attr("class", "ages"); g.append("g").attr("class", "labs"); g.append("g").attr("class", "ann");
      g.append("line").attr("class", "hov").attr("stroke", INK2).attr("stroke-width", 1).attr("opacity", 0);
      g.append("rect").attr("class", "ov").attr("fill", "transparent");
    },
    render(g, C, p, t, first) {
      const m = M({ t: 22, r: C.W < 520 ? 92 : 128, b: 26, l: 38 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
      g.attr("transform", `translate(${m.l},${m.t})`);
      const x = p.zoom === "covid" ? d3.scaleTime([new Date(2019, 0, 1), new Date(2023, 11, 31)], [0, w]) : d3.scaleTime([new Date(2015, 0, 1), new Date(2026, 0, 20)], [0, w]);
      const YZ = p.zoom === "covid" ? Y.filter(y => y >= 2019 && y <= 2023) : Y;
      const AS = [0, 1, 2].map(a => YZ.map(y => ({ d: new Date(y, 5, 30), v: rate(y, a), y })));
      const ALL = YZ.map(y => ({ d: new Date(y, 5, 30), v: rate(y), y }));
      const yMax = p.ages ? Math.ceil(d3.max(AS.flat(), d => d.v) + 1) : 5.5;
      const y = d3.scaleLinear([0, yMax], [h, 0]);
      gridY(g.select(".gy"), y, w, d => d + "%", t);
      axisX(g.select(".gx"), x, h, t, { ticks: d3.timeYear.every(w < 420 && p.zoom !== "covid" ? 2 : 1), fmt: d3.timeFormat("%Y") });
      covidBand(g.select(".band"), x, h, new Date(2020, 1, 1), new Date(2021, 11, 31), t, !!p.band);
      const ln = d3.line().x(d => x(d.d)).y(d => y(d.v)).curve(d3.curveMonotoneX);
      const qp = g.select(".q").datum(Q);
      if (first) qp.attr("d", ln).attr("opacity", p.ages ? 0 : 1); else qp.transition().duration(t).attr("d", ln).attr("opacity", p.ages ? 0 : 1);
      const rx = Math.min(w, x(Q[p.reveal].d) + 6);
      g.select("#clip-hl rect").attr("height", h + 20).transition().duration(first ? 0 : t * 1.4).ease(d3.easeCubicInOut).attr("width", Math.max(0, rx));
      if (first) g.select("#clip-hl rect").attr("width", 0).transition().duration(1400).attr("width", rx);
      const pre = d3.mean(Q.filter(d => d.d < new Date(2020, 0, 1)), d => d.v);
      g.select(".avg").transition().duration(t).attr("x1", 0).attr("x2", x(new Date(2019, 11, 31))).attr("y1", y(pre)).attr("y2", y(pre)).attr("opacity", p.avg && !p.ages ? 1 : 0);
      g.select(".avgt").text(`2015–19 average: ${f1(pre)}%`).transition().duration(t).attr("x", 4).attr("y", y(pre) + 18).attr("opacity", p.avg && !p.ages ? 1 : 0);
      // annotations
      const pk = Q.reduce((a, b) => b.v > a.v ? b : a), last = Q[Q.length - 1];
      const anns = [];
      if (p.peak && !p.ages) anns.push({ k: "pk", d: pk, text: `Peak: ${pk.v}% (${pk.lab})`, dx: 10, dy: -8, anchor: "start" });
      if (p.end && !p.ages && p.zoom !== "covid") anns.push({ k: "end", d: last, text: `${last.v}% in ${last.lab}`, dx: 8, dy: -12, anchor: "start" });
      const an = g.select(".ann").selectAll("g.a").data(anns, d => d.k).join(en => {
        const e = en.append("g").attr("class", "a").attr("opacity", 0);
        e.append("circle").attr("r", 5).attr("fill", ACC).attr("stroke", "#fff").attr("stroke-width", 2);
        e.append("text").attr("class", "ann halo").style("font-weight", 600); return e;
      }, up => up, ex => ex.transition().duration(300).attr("opacity", 0).remove());
      an.attr("transform", d => `translate(${x(d.d.d)},${y(d.d.v)})`).transition().delay(first ? 0 : t * 0.8).duration(400).attr("opacity", 1);
      an.select("text").attr("x", d => d.dx).attr("y", d => d.dy).attr("text-anchor", d => d.anchor).text(d => d.text);
      // age lines
      const series = p.ages ? [...AS.map((s, a) => ({ k: a, s, c: AC[a], w: 2.6 })), { k: "all", s: ALL, c: MUTED, w: 1.6, dash: "5 4" }].filter(d => C.on(d.k)) : [];
      const ag = g.select(".ages").selectAll("g.s").data(series, d => d.k).join(en => {
        const e = en.append("g").attr("class", "s");
        e.append("path").attr("fill", "none").attr("stroke-linejoin", "round"); return e;
      }, up => up, ex => ex.transition().duration(300).attr("opacity", 0).remove());
      ag.select("path").attr("stroke", d => d.c).attr("stroke-width", d => d.w).attr("stroke-dasharray", d => d.dash || null)
        .each(function (d) { const s = d3.select(this), isNew = !s.attr("d"); s.datum(d).attr("d", ln(d.s)); if (isNew) drawIn(s, 1200); });
      ag.selectAll("circle").data(d => d.k === "all" ? [] : d.s.map(v => ({ ...v, c: d.c })), d => d.y).join("circle").attr("r", 3.5).attr("fill", d => d.c)
        .attr("stroke", "#fff").attr("stroke-width", 1.5).transition().duration(t).attr("cx", d => x(d.d)).attr("cy", d => y(d.v));
      const labs = p.ages ? relax(series.map(s => ({ k: s.k, y: y(s.s[s.s.length - 1].v), text: (s.k === "all" ? "All ages" : AGE_SHORT[s.k]) + " " + f1(s.s[s.s.length - 1].v) + "%", c: s.k === "all" ? INK2 : INK })), 18 * K(), 6, h) : [];
      g.select(".labs").selectAll("text").data(labs, d => d.k).join(en => en.append("text").attr("class", "lbl").attr("opacity", 0), up => up, ex => ex.remove())
        .attr("x", w + 8).text(d => d.text).style("fill", d => d.c).transition().duration(t).attr("y", d => d.ly + 4).attr("opacity", 1);
      // hover
      g.select(".ov").attr("width", w).attr("height", h).on("mouseleave", () => { hideTip(); g.select(".hov").attr("opacity", 0); })
        .on("mousemove", ev => {
          const [mx] = d3.pointer(ev), dt = x.invert(mx);
          if (p.ages) {
            const yr = Math.max(YZ[0], Math.min(YZ[YZ.length - 1], Math.round(dt.getFullYear() + dt.getMonth() / 12 - 0.5)));
            const i = YZ.indexOf(yr); g.select(".hov").attr("opacity", .5).attr("x1", x(AS[0][i].d)).attr("x2", x(AS[0][i].d)).attr("y1", 0).attr("y2", h);
            showTip(ev, `<div class="t">June ${yr} · ${sexWord()}</div>` + [0, 1, 2].map(a => trow(AGE_NAME[a], pct(AS[a][i].v), AC[a])).join("") + trow("All ages", pct(ALL[i].v)));
          } else {
            const vis = Q.slice(0, p.reveal + 1); const d = vis.reduce((a, b) => Math.abs(b.d - dt) < Math.abs(a.d - dt) ? b : a);
            g.select(".hov").attr("opacity", .5).attr("x1", x(d.d)).attr("x2", x(d.d)).attr("y1", 0).attr("y2", h);
            showTip(ev, `<div class="t">${d.lab}</div>` + trow("Unemployment rate", d.v + "%"));
          }
        });
    } } }
});

/* =====================================================================
   1. WHO
   ===================================================================== */

/* generic multi-line chart over years: series [{k,name,short,c,dash,vals:[{y,v}]}] */
function drawLines(g, C, t, S, o = {}) {
  const yrs = o.years || Y, fmt = o.fmt || (v => pct(v)), labFmt = o.labFmt || (v => f1(v) + (o.unit ?? "%"));
  const labTxt = d => { const lv = [...d.vals].reverse().find(v => v.v != null); return `${d.short || d.name} ${lv ? labFmt(lv.v) : ""}`; };
  const longest = d3.max(S.filter(d => !d.nolabel), d => labTxt(d).length) || 6;
  const m = M({ t: 22, r: Math.min(C.W * 0.34 / K(), 16 + longest * 7.2), b: 26, l: o.ml || 40 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
  g.attr("transform", `translate(${m.l},${m.t})`);
  const vals = S.flatMap(d => d.vals.map(v => v.v)).filter(v => v != null);
  const lo = o.yMin ?? 0, hi = vals.length ? d3.max(vals) * 1.12 : 1;
  const x = d3.scaleLinear([yrs[0] - 0.3, yrs[yrs.length - 1] + 0.3], [0, w]);
  const y = vals.length ? d3.scaleLinear([o.yLo ? o.yLo(vals) : lo, o.yHi ? o.yHi(vals) : (hi > 4 ? Math.ceil(hi) : hi)], [h, 0]) : d3.scaleLinear([lo, lo + 1], [h, 0]);
  gridY(g.select(".gy"), y, w, o.yTick || (d => d + (o.unit ?? "%")), t);
  axisX(g.select(".gx"), x, h, t, { values: w < 420 ? yrs.filter((v, i) => i % 2 === 0) : yrs, fmt: d3.format("d") });
  covidBand(g.select(".band"), x, h, 2019.6, 2021.4, t, true, w >= 420);
  if (o.ref != null) { g.select(".band").selectAll("line.ref").data([o.ref]).join("line").attr("class", "ref").attr("x1", 0).attr("x2", w).attr("stroke", INK2).attr("stroke-dasharray", "3 3").transition().duration(t).attr("y1", d => y(d)).attr("y2", d => y(d)); }
  else g.select(".band").selectAll("line.ref").remove();
  const ln = d3.line().defined(d => d.v != null).x(d => x(d.y)).y(d => y(d.v)).curve(d3.curveMonotoneX);
  const op = k => o.focus == null || o.focus === k ? 1 : 0.18;
  const sg = g.select(".lines").selectAll("g.s").data(S, d => d.k).join(en => { const e = en.append("g").attr("class", "s"); e.append("path").attr("fill", "none").attr("stroke-linejoin", "round").attr("d", d => ln(d.vals)).each(function () { drawIn(d3.select(this), 1200); }); return e; }, up => up, ex => ex.transition().duration(250).attr("opacity", 0).remove());
  sg.transition().duration(t).attr("opacity", d => op(d.k));
  sg.select("path").datum(d => d).attr("stroke", d => d.c).attr("stroke-width", d => d.w || 2.5).attr("stroke-dasharray", d => d.dash ? "6 4" : null).transition().duration(t).attr("d", d => ln(d.vals));
  sg.selectAll("circle").data(d => d.vals.filter(v => v.v != null).map(v => ({ ...v, c: d.c })), d => d.y).join("circle").attr("r", 3.3).attr("stroke", "#fff").attr("stroke-width", 1.5).attr("fill", d => d.c)
    .transition().duration(t).attr("cx", d => x(d.y)).attr("cy", d => y(d.v));
  const labs = relax(S.filter(d => !d.nolabel).map(d => { const lv = [...d.vals].reverse().find(v => v.v != null); return { k: d.k, y: lv ? y(lv.v) : 0, text: labTxt(d) }; }), 18 * K(), 6, h);
  g.select(".labs").selectAll("text").data(labs, d => d.k).join("text").attr("class", "lbl").attr("x", w + 8).text(d => d.text).style("font-size", null)
    .transition().duration(t).attr("y", d => d.ly + 4).attr("opacity", d => op(d.k));
  const an = g.select(".ann").selectAll("g").data(o.anns || [], d => d.k).join(en => { const e = en.append("g").attr("opacity", 0); e.append("circle").attr("r", 7).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.5); e.append("text").attr("class", "ann halo").attr("text-anchor", "middle").style("font-weight", 650); return e; }, up => up, ex => ex.remove());
  an.transition().duration(t).attr("opacity", 1).attr("transform", d => `translate(${x(d.y)},${y(d.v)})`);
  an.select("text").attr("y", d => d.dy ?? -14).attr("x", d => d.dx || 0).attr("text-anchor", d => d.anchor || "middle").text(d => d.text);
  g.select(".ov").attr("width", w).attr("height", h).on("mouseleave", hideTip).on("mousemove", ev => {
    const yr = Math.max(yrs[0], Math.min(yrs[yrs.length - 1], Math.round(x.invert(d3.pointer(ev)[0])))), i = yrs.indexOf(yr);
    showTip(ev, `<div class="t">${o.tip ? o.tip(yr) : yr}</div>` + S.map(d => trow(d.name, d.vals[i] && d.vals[i].v != null ? fmt(d.vals[i].v) : "n/a", d.c)).join(""));
  });
  return { x, y, w, h };
}
let C_who;
function whoSeries(p) {
  const V = f => Y.map(y => ({ y, v: f(y) }));
  if (p.split === "age") return [0, 1, 2].map(a => ({ k: "a" + a, name: AGE_NAME[a], short: AGE_SHORT[a], c: AC[a], vals: V(y => rate(y, a)) }));
  if (p.split === "deg") {
    const ages = p.age === "each" ? [0, 1, 2] : p.age === "all" ? [null] : [+p.age], each = p.age === "each";
    return ages.flatMap(a => [{ k: "d" + a, name: (each ? AGE_SHORT[a] + ", " : "") + "Degree", short: (each ? AGE_SHORT[a] + " " : "") + "deg.", c: each ? AC[a] : INK, vals: V(y => rate(y, a, "deg")) },
      { k: "n" + a, name: (each ? AGE_SHORT[a] + ", " : "") + "Non-degree", short: (each ? AGE_SHORT[a] + " " : "") + "non-deg.", c: each ? AC[a] : "#8f8c84", dash: 1, vals: V(y => rate(y, a, "non")) }]);
  }
  const a = p.age === "all" || p.age === "each" ? null : +p.age;
  return QUAL5.map((n, qi) => ({ k: "q" + qi, name: n, short: n.replace(" (non-tertiary)", "").replace(" & professional", ""), c: ORD5[qi], vals: V(y => rate(y, a, qi)) }));
}
C_who = makeChart("who", {
  defaults: { split: "age", age: "all" },
  full: [FULL.rates, FULL.rates5],
  steps: [{ v: "lines", p: { focus: null, split: "age" } }, { v: "lines", p: { focus: 0, split: "age" } }, { v: "dumb", p: { year: "avg" } }, { v: "dumb", p: { year: 2025 } }],
  views: {
    lines: {
      title: p => p.split === "age" ? "Unemployment rate by age group" : p.split === "deg" ? "Degree vs non-degree unemployment rate" : "Unemployment rate by qualification level",
      sub: p => `June of each year, ${sexWord()}${p.split === "age" ? qualWord() : ""}${p.split !== "age" ? ", " + (p.age === "each" ? "each age group" : AGEN(p.age === "all" ? null : +p.age).toLowerCase()) : ""}, %`,
      uses: p => ({ sex: true, qual: p.split === "age" ? true : "This view already splits by qualification", lt: NO_LT }), src: ["rate_hqa", "count_hqa"],
      legend: (p, C) => serLegend(C, whoSeries(p).map(d => ({ k: d.k, n: d.name, c: d.c, dash: d.dash, line: !!d.dash || p.split !== "age" }))),
      controls: p => grp("Lines", btns("split", [["age", "By age group"], ["deg", "Degree vs non-degree"], ["q5", "5 qualification levels"]], p.split)) +
        (p.split !== "age" ? grp("Age group", btns("age", [["all", "All ages"], ...(p.split === "deg" ? [["each", "Each group"]] : []), [0, "Younger"], [1, "Middle"], [2, "Older"]], p.age)) : ""),
      readout: p => {
        if (p.split !== "age") { const S = whoSeries(p).filter(d => C_who.on(d.k)), last = S.map(d => ({ n: d.name, v: d.vals[10].v })).filter(d => d.v != null).sort((a, b) => b.v - a.v);
          return last.length ? `June 2025, ${sexWord()}: highest is <b>${last[0].n}</b> at <b>${pct(last[0].v)}</b>, lowest is <b>${last[last.length - 1].n}</b> at <b>${pct(last[last.length - 1].v)}</b>.` : ""; }
        const yo = mean(Y.map(y => rate(y, 0))), rest = mean(Y.map(y => rate(y, [1, 2])));
        return `2015–2025 average for ${sexWord()}${qualWord()}: <b>${pct(yo)}</b> for 15–29 year-olds vs <b>${pct(rest)}</b> for everyone 30 and over, which is <b>${f1(yo / rest)}×</b> higher.`;
      },
      table: p => { const S = whoSeries(p); return [["Year", "Sex", ...(p.split === "age" ? ["Qualification"] : []), ...S.map(d => d.name + " %")], Y.map((y, i) => [y, SEXN(state.sex), ...(p.split === "age" ? [QN(state.qual)] : []), ...S.map(d => d.vals[i].v == null ? "–" : f2(d.vals[i].v))])]; },
      setup(g) { ["band", "gy", "gx", "lines", "labs", "ann"].forEach(c => g.append("g").attr("class", c)); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
      render(g, C, p, t) {
        const S = whoSeries(p).filter(d => C.on(d.k));
        const pk = p.split === "age" && S.find(d => d.k === "a0") ? S.find(d => d.k === "a0").vals.reduce((a, b) => b.v > a.v ? b : a) : null;
        drawLines(g, C, t, S, { focus: p.split === "age" && p.focus != null ? "a" + p.focus : null, anns: p.focus === 0 && pk ? [{ k: "pk", y: pk.y, v: pk.v, text: `${pct(pk.v)} in ${pk.y}`, dx: 12, dy: 5, anchor: "start" }] : [], tip: yr => `June ${yr} · ${sexWord()}` });
      } },
    dumb: {
      title: p => `Men vs women, by age: ${p.year === "avg" ? "average 2015–2025" : "June " + p.year}`, sub: () => `Unemployment rate, %${qualWord()}`, uses: { sex: "This chart shows men and women side by side", qual: true, lt: NO_LT },
      src: ["rate_hqa", "count_hqa"],
      legend: () => `<span class="k"><span class="sw" style="background:${MEN};border-radius:50%"></span>Men</span><span class="k"><span class="sw" style="background:${WOMEN};border-radius:50%"></span>Women</span>`,
      controls: p => grp("Year", btns("year", [["avg", "Avg"], ...Y.map(y => [y, "’" + String(y).slice(2)])], p.year) + ` <button type="button" class="btn" data-play>▶ Play</button>`),
      bind(el, C) {
        bindBtns(el, C, numOr);
        el.querySelector("[data-play]").onclick = () => {
          if (C.timer) { C.stop(); return; } let i = 0; C.set({ year: Y[0] });
          C.timer = setInterval(() => { i++; if (i >= Y.length) { C.stop(); return; } C.set({ year: Y[i] }); }, 1000);
        };
      },
      readout: p => {
        const v = (a, s) => p.year === "avg" ? mean(Y.map(y => rate(y, a, state.qual, s))) : rate(p.year, a, state.qual, s);
        const yw = v(0, 1), ym = v(0, 0), ow = v(2, 1), om = v(2, 0);
        return `${p.year === "avg" ? "On average" : "In " + p.year}: young women <b>${pct(yw)}</b> vs young men <b>${pct(ym)}</b>. Older men <b>${pct(om)}</b> vs older women <b>${pct(ow)}</b>.`;
      },
      table: () => [["Year", "Qualification", ...[0, 1, 2].flatMap(a => [AGE_SHORT[a] + " men %", AGE_SHORT[a] + " women %", AGE_SHORT[a] + " gap (W−M) pts"])], [...Y.map(y => [y, QN(state.qual), ...[0, 1, 2].flatMap(a => { const m = rate(y, a, state.qual, 0), f = rate(y, a, state.qual, 1); return [f2(m), f2(f), f2(f - m)]; })]), ["Avg 2015–25", QN(state.qual), ...[0, 1, 2].flatMap(a => { const m = mean(Y.map(y => rate(y, a, state.qual, 0))), f = mean(Y.map(y => rate(y, a, state.qual, 1))); return [f2(m), f2(f), f2(f - m)]; })]]],
      setup(g) { g.append("g").attr("class", "gx"); g.append("g").attr("class", "rows"); g.append("text").attr("class", "yr").attr("text-anchor", "end").style("font-family", "var(--serif)").style("font-weight", 700).style("fill", "#ece9e1"); },
      render(g, C, p, t) {
        const m = M({ t: 10, r: 24, b: 26, l: 16 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
        g.attr("transform", `translate(${m.l},${m.t})`);
        const maxAll = d3.max(Y.flatMap(y => [0, 1, 2].flatMap(a => [rate(y, a, state.qual, 0), rate(y, a, state.qual, 1)])));
        const x = d3.scaleLinear([0, Math.ceil(maxAll + 1)], [0, w]);
        const yb = d3.scaleBand([0, 1, 2], [0, h]).padding(0.25);
        g.select(".gx").attr("class", "axis grid-x gx").attr("transform", `translate(0,${h})`).transition().duration(t).call(d3.axisBottom(x).ticks(6).tickSize(-h).tickFormat(d => d + "%")).on("end", function () { d3.select(this).select(".domain").remove(); });
        g.select(".yr").attr("x", w).attr("y", h - 8).style("font-size", Math.min(110, h / 3) + "px").text(p.year === "avg" ? "" : p.year);
        const v = (a, s) => p.year === "avg" ? mean(Y.map(y => rate(y, a, state.qual, s))) : rate(p.year, a, state.qual, s);
        const rows = [0, 1, 2].map(a => ({ a, m: v(a, 0), f: v(a, 1) }));
        const r = g.select(".rows").selectAll("g.r").data(rows, d => d.a).join(en => {
          const e = en.append("g").attr("class", "r");
          e.append("text").attr("class", "lbl rn").attr("y", -18 * K());
          e.append("line").attr("class", "conn").attr("stroke", "#cfcbc1").attr("stroke-width", 6).attr("stroke-linecap", "round");
          e.append("circle").attr("class", "cm").attr("r", 9).attr("fill", MEN).attr("stroke", "#fff").attr("stroke-width", 2);
          e.append("circle").attr("class", "cf").attr("r", 9).attr("fill", WOMEN).attr("stroke", "#fff").attr("stroke-width", 2);
          e.append("text").attr("class", "lbl2 vm").attr("y", 26).attr("text-anchor", "middle");
          e.append("text").attr("class", "lbl2 vf").attr("y", 26).attr("text-anchor", "middle");
          e.append("text").attr("class", "lbl gap").attr("y", 4); return e;
        });
        r.attr("transform", d => `translate(0,${yb(d.a) + yb.bandwidth() / 2})`);
        r.select(".rn").text(d => AGE_NAME[d.a]).attr("fill", INK);
        r.select(".conn").transition().duration(t).attr("x1", d => x(d.m)).attr("x2", d => x(d.f));
        r.select(".cm").transition().duration(t).attr("cx", d => x(d.m));
        r.select(".cf").transition().duration(t).attr("cx", d => x(d.f));
        const near = d => Math.abs(x(d.m) - x(d.f)) < 60 * K(), kk = K();
        const side = (d, me) => (me === "m" ? d.m <= d.f : d.f < d.m) ? -1 : 1;
        r.select(".vm").text(d => "M " + f1(d.m)).attr("text-anchor", d => near(d) ? (side(d, "m") < 0 ? "end" : "start") : "middle")
          .transition().duration(t).attr("y", d => near(d) ? 5 * kk : 26 * kk).attr("x", d => x(d.m) + (near(d) ? side(d, "m") * 14 * kk : 0));
        r.select(".vf").text(d => "W " + f1(d.f)).attr("text-anchor", d => near(d) ? (side(d, "f") < 0 ? "end" : "start") : "middle")
          .transition().duration(t).attr("y", d => near(d) ? 5 * kk : 26 * kk).attr("x", d => x(d.f) + (near(d) ? side(d, "f") * 14 * kk : 0));
        r.select(".gap").text(d => { const g2 = d.f - d.m; return Math.abs(g2) < 0.05 ? "No gap" : (g2 > 0 ? "Women +" : "Men +") + f1(Math.abs(g2)) + " pts"; })
          .attr("y", -18 * K()).attr("text-anchor", "end").transition().duration(t).attr("x", w);
        r.on("mousemove", (ev, d) => showTip(ev, `<div class="t">${AGE_NAME[d.a]} · ${p.year === "avg" ? "2015–25 avg" : p.year}</div>` + trow("Men", pct(d.m), MEN) + trow("Women", pct(d.f), WOMEN))).on("mouseleave", hideTip);
      } }
  }
});

/* =====================================================================
   2. DURATION
   ===================================================================== */
const DUR_COL = ["#e7e3d9", "#b9b3a6", ACC];
let DUR_LAB = ["Under 5 weeks", "5–24 weeks", "25+ weeks (long-term)"];
const durLab = () => (DUR_LAB = ["Under 5 weeks", `5–${state.lt === 52 ? 51 : 24} weeks`, `${LTLAB()} (long-term)`]);
function cells100(c) {
  const F = LTFROM(), cats = [c[0], sum(c.slice(1, F)), sum(c.slice(F))], tot = sum(cats);
  const raw = cats.map(v => 100 * v / tot), fl = raw.map(Math.floor);
  let rem = 100 - sum(fl); raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rem > 0) { fl[i]++; rem--; } });
  const out = []; fl.forEach((n, k) => { for (let j = 0; j < n; j++) out.push(k); });
  return { cells: out, n: fl, raw };
}
makeChart("duration", {
  defaults: { yr: "pooled", meas: "share" },
  full: [FULL.duration],
  steps: [{ v: "waffle", p: { mode: "grey" } }, { v: "waffle", p: { mode: "color" } }, { v: "waffle", p: { mode: "long" } }, { v: "trend", p: {} }],
  views: {
    waffle: {
      title: p => p.mode === "grey" ? "100 unemployed people in each age group" : p.mode === "color" ? "How long have they been looking?" : "Out of every 100 unemployed, how many are long-term?",
      sub: p => `Each square = 1% of that group's unemployed ${sexWord()} · ${p.yr === "pooled" ? "June 2015–2025 combined" : "June " + p.yr}`,
      uses: { sex: true, qual: "MOM's duration table has no qualification split", lt: true }, src: ["duration"],
      legend: p => p.mode === "grey" ? "" : durLab().map((l, i) => `<span class="k"><span class="sw" style="background:${p.mode === "long" && i < 2 ? "#efece5" : DUR_COL[i]};${i === 0 ? "border:1px solid #d9d5ca" : ""}"></span>${l}</span>`).join(""),
      controls: p => grp("Show", btns("mode", [["grey", "Plain"], ["color", "All durations"], ["long", "Long-term only"]], p.mode)) + selCtl("yr", "Period", [["pooled", "2015–2025 combined"], ...Y.map(y => [y, "June " + y])], p.yr),
      bind: (el, C) => bindBtns(el, C),
      readout: p => {
        if (p.mode === "grey") return "";
        const yrs = p.yr === "pooled" ? Y : [p.yr];
        const r = [0, 1, 2].map(a => { const c = counts(yrs, a); return { lt: ltShare(c), med: medianWeeks(c) }; });
        return p.mode === "color" ? `Typical (median) time unemployed: about <b>${Math.round(r[0].med)}</b> weeks (younger), <b>${Math.round(r[1].med)}</b> (middle) and <b>${Math.round(r[2].med)}</b> (older).`
          : `Long-term unemployed share: <b>${pct(r[0].lt)}</b> younger · <b>${pct(r[1].lt)}</b> middle · <b>${pct(r[2].lt)}</b> older. An older jobseeker is <b>${f1(r[2].lt / r[0].lt)}×</b> as likely as a young one to be stuck for ${state.lt === 52 ? "a year or more" : "6+ months"}.`;
      },
      table: p => { const yrs = p.yr === "pooled" ? Y : [p.yr]; return [["Age group", "Sex", "Period", ...DATA.bands.map(b => b + " wks"), "Total", `% ${LTLAB()}`, "Median weeks (est.)"], [0, 1, 2].map(a => { const c = counts(yrs, a); return [AGE_NAME[a], SEXN(state.sex), p.yr === "pooled" ? "2015–2025" : p.yr, ...c.map(fc), fc(sum(c)), f1(ltShare(c)), f1(medianWeeks(c))]; })]; },
      setup(g) { g.append("g").attr("class", "grids"); },
      render(g, C, p, t, first) {
        const yrs = p.yr === "pooled" ? Y : [p.yr];
        const gap = Math.max(16, C.W * 0.05), top = 26 * K(), bottom = 70 * K();
        const s = Math.max(6, Math.min((C.W - 2 * gap) / 30, (C.H - top - bottom) / 10)), gw = s * 10;
        const x0 = (C.W - (3 * gw + 2 * gap)) / 2, oy = Math.max(top, (C.H - gw - bottom) / 2);
        const data = [0, 1, 2].map(a => { const c = counts(yrs, a); return { a, ...cells100(c), c }; });
        const G = g.select(".grids").selectAll("g.grid").data(data, d => d.a).join(en => {
          const e = en.append("g").attr("class", "grid");
          e.append("text").attr("class", "lbl gt").attr("y", -10 * K());
          e.append("text").attr("class", "bigann gn").attr("text-anchor", "middle");
          e.append("text").attr("class", "lbl2 gs").attr("text-anchor", "middle"); return e;
        });
        G.attr("transform", d => `translate(${x0 + d.a * (gw + gap)},${oy})`);
        G.select(".gt").text(d => AGE_NAME[d.a]).style("fill", d => AC[d.a]).style("font-size", null);
        const col = k => p.mode === "grey" ? "#d9d5cb" : p.mode === "long" ? (k === 2 ? ACC : "#efece5") : DUR_COL[k];
        G.each(function (d) {
          const rc = d3.select(this).selectAll("rect").data(d.cells.map((k, i) => ({ k, i, a: d.a })), c => c.i).join(en => en.append("rect").attr("rx", Math.min(3, s / 5)).attr("fill", "#d9d5cb").attr("opacity", 0));
          rc.attr("x", c => (c.i % 10) * s + 1).attr("y", c => Math.floor(c.i / 10) * s + 1).attr("width", s - 2).attr("height", s - 2)
            .transition().duration(first ? 500 : 450).delay(c => first ? c.i * 6 + d.a * 120 : c.i * 4).attr("opacity", 1).attr("fill", c => col(c.k));
          rc.on("mousemove", (ev, c) => showTip(ev, `<div class="t">${AGE_NAME[c.a]}</div>` + DUR_LAB.map((l, k) => trow(l, pct(d.raw[k]), DUR_COL[k])).join(""))).on("mouseleave", hideTip);
        });
        G.select(".gn").attr("x", gw / 2).attr("y", gw + 34 * K()).style("font-size", s < 12 ? "1.1rem" : null).text(d => p.mode === "long" ? `${d.n[2]} in 100` : p.mode === "color" ? `~${Math.round(medianWeeks(d.c))} wks` : "100")
          .style("fill", p.mode === "long" ? ACC : INK);
        G.select(".gs").attr("x", gw / 2).attr("y", gw + 58 * K()).text(s < 12 ? (p.mode === "long" ? `out ${LTLAB()}` : p.mode === "color" ? "median" : "people") : (p.mode === "long" ? `out of work ${LTLAB()}` : p.mode === "color" ? "median time unemployed" : "unemployed people"));
      } },
    trend: {
      title: p => ({ share: `Share of unemployed out of work ${LTLAB()}`, med: "Median time unemployed (estimate)", ltn: `Number of people unemployed ${LTLAB()}`, tot: "Number of unemployed residents" }[p.meas]),
      sub: p => `June of each year, ${sexWord()}${p.meas === "share" ? ", % of each age group's unemployed" : p.meas === "med" ? ", weeks" : ", people"}`,
      uses: p => ({ sex: true, qual: "MOM's duration table has no qualification split", lt: p.meas === "share" || p.meas === "ltn" ? true : "This measure doesn't depend on the long-term cut-off" }), src: ["duration"],
      legend: (p, C) => serLegend(C, ageItems()),
      controls: p => selCtl("meas", "Measure", [["share", "% long-term"], ["med", "Median weeks unemployed"], ["ltn", "Number long-term"], ["tot", "Total unemployed"]], p.meas),
      bind: (el, C) => bindBtns(el, C),
      readout: p => { const v = [0, 1, 2].map(a => ltShare(counts(Y, a))); return `2015–2025 combined, ${sexWord()}: <b>${pct(v[0])}</b> younger · <b>${pct(v[1])}</b> middle · <b>${pct(v[2])}</b> older were unemployed ${LTLAB()}.`; },
      table: p => [["Year", "Sex", ...[0, 1, 2].flatMap(a => [AGE_SHORT[a] + " total", AGE_SHORT[a] + " " + LTLAB(), AGE_SHORT[a] + " % long-term", AGE_SHORT[a] + " median wks"])], Y.map(y => [y, SEXN(state.sex), ...[0, 1, 2].flatMap(a => { const c = counts([y], a); return [fc(sum(c)), fc(sum(c.slice(LTFROM()))), f1(ltShare(c)), f1(medianWeeks(c))]; })])],
      setup(g) { ["band", "gy", "gx", "lines", "labs", "ann"].forEach(c => g.append("g").attr("class", c)); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
      render(g, C, p, t) {
        const f = { share: c => ltShare(c), med: c => medianWeeks(c), ltn: c => sum(c.slice(LTFROM())), tot: c => sum(c) }[p.meas];
        const S = [0, 1, 2].filter(a => C.on(a)).map(a => ({ k: a, name: AGE_NAME[a], short: AGE_SHORT[a], c: AC[a], vals: Y.map(y => ({ y, v: f(counts([y], a)) })) }));
        const num = p.meas === "ltn" || p.meas === "tot";
        drawLines(g, C, t, S, { ml: num ? 50 : 40, unit: p.meas === "share" ? "%" : "", fmt: v => p.meas === "share" ? pct(v) : num ? fc(Math.round(v)) : f1(v) + " wks", labFmt: v => p.meas === "share" ? f1(v) + "%" : num ? fc(Math.round(v)) : f1(v) + " wks", yTick: d => p.meas === "share" ? d + "%" : num ? d3.format("~s")(d) : d, tip: yr => `June ${yr} · ${sexWord()}` });
      } }
  }
});

/* =====================================================================
   3. DEGREE
   ===================================================================== */
makeChart("degree", {
  defaults: { meas: "rate" },
  full: [FULL.rates, FULL.rates5],
  steps: [{ v: "panels", p: { focus: null, covid: 0 } }, { v: "panels", p: { focus: 0, covid: 0 } }, { v: "panels", p: { focus: 1, covid: 0 } }, { v: "panels", p: { focus: 2, covid: 0 } }, { v: "panels", p: { focus: null, covid: 1 } }],
  views: { panels: {
    title: p => p.meas === "gap" ? "Gap: non-degree minus degree unemployment rate, by age" : "Degree holders vs everyone else, by age",
    sub: p => p.meas === "gap" ? `June, ${sexWord()}, percentage points. Above 0 = degree holders are unemployed less often.` : `June unemployment rate, ${sexWord()}, %. Non-degree includes diploma, post-secondary and below.`,
    uses: { sex: true, qual: "This chart already compares degree vs non-degree", lt: NO_LT }, src: ["rate_hqa", "count_hqa"],
    controls: p => grp("Measure", btns("meas", [["rate", "Both rates"], ["gap", "Gap (pts)"]], p.meas)) + grp("Focus", btns("focus", [["", "All ages"], [0, "Younger"], [1, "Middle"], [2, "Older"]], p.focus ?? "")) + grp("COVID years", btns("covid", [[0, "Off"], [1, "Highlight"]], p.covid ? 1 : 0)),
    bind: (el, C) => bindBtns(el, C, (v, k) => k === "focus" ? (v === "" ? null : +v) : numOr(v)),
    legend: p => (p.meas === "gap" ? `<span class="k"><span class="ln" style="border-color:${INK}"></span>Gap (non-degree − degree)</span>` : `<span class="k"><span class="ln" style="border-color:${INK}"></span>Degree</span><span class="k"><span class="ln dash" style="border-color:#8f8c84"></span>No degree</span>`) + `<span class="k"><span class="sw" style="background:${GOOD}"></span>Degree holders lower</span><span class="k"><span class="sw" style="background:${BAD}"></span>Degree holders higher</span>`,
    readout: p => {
      const avg = (a, q) => mean(Y.map(y => rate(y, a, q)));
      if (p.covid) {
        const g = [0, 1, 2].map(a => [2020, 2021].map(y => ({ y, d: rate(y, a, "non") - rate(y, a, "deg") })).reduce((m, v) => v.d > m.d ? v : m));
        return `Biggest 2020–21 gap (non-degree minus degree), ${sexWord()}: younger <b>${f1(g[0].d)} pts</b> (${g[0].y}) · middle <b>${f1(g[1].d)} pts</b> (${g[1].y}) · older <b>${f1(g[2].d)} pts</b> (${g[2].y}).`;
      }
      const a = p.focus ?? 1; return `${AGE_NAME[a]}, ${sexWord()}, 2015–25 average: degree <b>${pct(avg(a, "deg"))}</b> vs no degree <b>${pct(avg(a, "non"))}</b>.`;
    },
    table: () => [["Year", "Sex", ...[0, 1, 2].flatMap(a => [AGE_SHORT[a] + " degree %", AGE_SHORT[a] + " non-degree %", AGE_SHORT[a] + " gap pts", AGE_SHORT[a] + " ratio"])], [...Y.map(y => [y, SEXN(state.sex), ...[0, 1, 2].flatMap(a => { const d = rate(y, a, "deg"), n = rate(y, a, "non"); return [f2(d), f2(n), f2(n - d), f2(d / n)]; })]),
      ["Avg 2015–25", SEXN(state.sex), ...[0, 1, 2].flatMap(a => { const d = mean(Y.map(y => rate(y, a, "deg"))), n = mean(Y.map(y => rate(y, a, "non"))); return [f2(d), f2(n), f2(n - d), f2(d / n)]; })]]],
    setup(g) { g.append("g").attr("class", "panels"); },
    render(g, C, p, t) {
      const horiz = C.W >= 600, gap = (horiz ? 44 : 40) * K(), m = M({ t: 26, r: 10, b: 24, l: 46 });
      const w = C.W - m.l - m.r, h = C.H - m.t - m.b;
      const pw = horiz ? (w - 2 * gap) / 3 : w, ph = horiz ? h : (h - 2 * gap) / 3;
      g.attr("transform", `translate(${m.l},${m.t})`);
      const G = p.meas === "gap";
      const D = [0, 1, 2].map(a => Y.map(y => { const d = rate(y, a, "deg"), n = rate(y, a, "non"); return G ? { x: y, a: 0, b: n - d, dg: d, nd: n } : { x: y, a: d, b: n, dg: d, nd: n }; }));
      const all = D.flat().flatMap(d => [d.a, d.b]);
      const x = d3.scaleLinear([2015, 2025], [0, pw]), y = G ? d3.scaleLinear([Math.floor(d3.min(all) * 1.15), Math.ceil(d3.max(all) * 1.15)], [ph, 0]) : d3.scaleLinear([0, Math.ceil(d3.max(all) * 1.1)], [ph, 0]);
      const P = g.select(".panels").selectAll("g.p").data([0, 1, 2], d => d).join(en => {
        const e = en.append("g").attr("class", "p");
        e.append("g").attr("class", "band"); e.append("g").attr("class", "gy"); e.append("g").attr("class", "gx");
        e.append("path").attr("class", "adv").attr("fill", GOOD); e.append("path").attr("class", "pen").attr("fill", BAD);
        e.append("path").attr("class", "ld").attr("fill", "none").attr("stroke", INK).attr("stroke-width", 2.3);
        e.append("path").attr("class", "ln").attr("fill", "none").attr("stroke", "#8f8c84").attr("stroke-width", 2.3).attr("stroke-dasharray", "6 4");
        e.append("text").attr("class", "lbl pt").attr("y", -10);
        e.append("g").attr("class", "ann");
        e.append("rect").attr("class", "ov").attr("fill", "transparent"); return e;
      });
      P.attr("transform", a => horiz ? `translate(${a * (pw + gap)},0)` : `translate(0,${a * (ph + gap)})`);
      P.transition().duration(t).attr("opacity", a => p.focus == null || p.focus === a ? 1 : 0.2);
      P.each(function (a) {
        const s = d3.select(this), pts = withCrossings(D[a]);
        gridY(s.select(".gy"), y, pw, d => (horiz && a > 0) ? "" : G ? (d > 0 ? "+" : "") + d : d + "%", t, ph < 160 ? 3 : 5);
        s.select(".ld").attr("stroke", G ? "#9a968d" : INK).attr("stroke-width", G ? 1 : 2.3);
        s.select(".ln").attr("stroke", G ? INK : "#8f8c84").attr("stroke-dasharray", G ? null : "6 4");
        axisX(s.select(".gx"), x, ph, t, { values: [2015, 2020, 2025], fmt: d3.format("d") });
        covidBand(s.select(".band"), x, ph, 2019.6, 2021.4, t, !!p.covid, a === 0);
        s.select(".pt").text(AGE_NAME[a]).style("fill", AC[a]);
        const L = k => d3.line().x(d => x(d.x)).y(d => y(d[k]));
        s.select(".ld").datum(D[a]).transition().duration(t).attr("d", L("a"));
        s.select(".ln").datum(D[a]).transition().duration(t).attr("d", L("b"));
        s.select(".adv").datum(pts).transition().duration(t).attr("d", d3.area().x(d => x(d.x)).y0(d => y(d.b)).y1(d => y(Math.min(d.a, d.b))));
        s.select(".pen").datum(pts).transition().duration(t).attr("d", d3.area().x(d => x(d.x)).y0(d => y(d.a)).y1(d => y(Math.min(d.a, d.b))));
        const best = D[a].filter(d => d.x === 2020 || d.x === 2021).reduce((mm, d) => (d.b - d.a) > (mm.b - mm.a) ? d : mm);
        const anns = p.covid ? [{ k: 1, d: best }] : [];
        const an = s.select(".ann").selectAll("g").data(anns, d => d.k).join(en => { const e = en.append("g").attr("opacity", 0); e.append("line").attr("stroke", INK).attr("stroke-width", 1.2); e.append("text").attr("class", "ann halo").style("font-weight", 650); return e; }, up => up, ex => ex.remove());
        an.select("line").attr("x1", d => x(d.d.x)).attr("x2", d => x(d.d.x)).attr("y1", d => y(d.d.a)).attr("y2", d => y(d.d.b));
        an.select("text").attr("x", d => x(d.d.x) + (d.d.x === 2021 ? 6 : 6)).attr("y", d => y(Math.max(d.d.a, d.d.b)) - 8).text(d => `${d.d.b - d.d.a >= 0 ? "+" : ""}${f1(d.d.b - d.d.a)} pts`);
        an.transition().delay(400).duration(400).attr("opacity", 1);
        s.select(".ov").attr("width", pw).attr("height", ph).on("mouseleave", hideTip).on("mousemove", ev => {
          const yr = Math.max(2015, Math.min(2025, Math.round(x.invert(d3.pointer(ev)[0])))), d = D[a][Y.indexOf(yr)];
          showTip(ev, `<div class="t">${AGE_NAME[a]} · June ${yr}</div>` + trow("Degree", pct(d.dg)) + trow("No degree", pct(d.nd)) + trow("Gap", (d.nd - d.dg >= 0 ? "+" : "") + f1(d.nd - d.dg) + " pts"));
        });
      });
    } } }
});

/* =====================================================================
   4. GRADUATE EMPLOYMENT SURVEY
   ===================================================================== */
const GES_YEARS = [...new Set(DATA.ges.map(r => r[0]))].sort();
const CLUSTERS = [...new Set(DATA.ges.map(r => r[2]))].sort();
const UNIS = ["All", "NUS", "NTU", "SMU", "SIT", "SUSS", "SUTD"];
const GES_M = { notemp: ["Not employed", r => 100 - r[4]], notft: ["Not in full-time permanent job", r => r[5] == null ? null : 100 - r[5]], salary: ["Median monthly salary", r => r[6]] };
const gesFmt = (m, v) => v == null ? "n/a" : m === "salary" ? "S$" + fc(Math.round(v)) : pct(v);
function gesTable(p) {
  const cl = [...CLUSTERS, "ALL"];
  return [["Cluster", "Measure", "University", ...GES_YEARS.map(String), "Degrees in " + GES_YEARS[GES_YEARS.length - 1]], cl.map(c => [c === "ALL" ? "All degrees" : c, GES_M[p.m][0], p.uni, ...GES_YEARS.map(y => { const r = gesVal(y, c, p.m, p.uni); return r ? (p.m === "salary" ? Math.round(r.v) : f1(r.v)) : "–"; }), gesVal(GES_YEARS[GES_YEARS.length - 1], c, p.m, p.uni)?.n ?? 0])];
}
function gesVal(year, cl, m, uni) {
  const rows = DATA.ges.filter(r => r[0] === year && (cl === "ALL" || r[2] === cl) && (uni === "All" || r[1] === uni) && GES_M[m][1](r) != null);
  if (!rows.length) return null;
  return { v: d3.mean(rows, GES_M[m][1]), n: rows.length, sal: d3.median(rows.filter(r => r[6] != null), r => r[6]) };
}
makeChart("ges", {
  defaults: { cl: "Information & Digital Technologies" },
  full: [FULL.ges],
  steps: [
    { v: "bars", p: { view: "bars", ghost: null, year: 2019, m: "notemp", uni: "All", hi: ["Arts, Design & Media", "Humanities & Social Sciences", "Health Sciences", "Information & Digital Technologies"] } },
    { v: "bars", p: { view: "bars", ghost: null, year: 2020, m: "notft", uni: "All", hi: ["Arts, Design & Media", "Sciences"] } },
    { v: "bars", p: { view: "bars", ghost: null, year: 2021, m: "notemp", uni: "All", hi: ["Information & Digital Technologies"] } },
    { v: "bars", p: { view: "bars", year: 2024, m: "notemp", uni: "All", hi: ["Information & Digital Technologies"], ghost: 2021 } },
    { v: "bars", p: { view: "bars", ghost: null, year: 2024, m: "notemp", uni: "All", hi: [] } }],
  views: { bars: {
    title: p => `Fresh graduates: ${GES_M[p.m][0].toLowerCase()}, by course cluster`, sub: p => `${p.m === "salary" ? "S$ per month" : "% of graduates in the labour force"}, about 6 months after graduating · ${p.uni === "All" ? "all six universities" : p.uni} · average across degrees in each cluster`,
    uses: { sex: "The Graduate Employment Survey has no male/female split", qual: "Everyone here is a fresh degree graduate", lt: NO_LT }, src: ["ges"],
    legend: p => p.ghost ? `<span class="k"><span class="sw" style="background:${INK};width:3px;height:14px;border-radius:0"></span>${p.ghost} value</span>` : "",
    controls: p => grp("View", btns("view", [["bars", "Ranking (one year)"], ["gtrend", "Trend over years"]], "bars")) + `<button type="button" class="btn" data-play>▶ Play</button><label>Year <input type="range" min="${GES_YEARS[0]}" max="${GES_YEARS[GES_YEARS.length - 1]}" value="${p.year}" data-r="year"> <b data-yl>${p.year}</b></label>` +
      grp("Measure", btns("m", [["notemp", "Not employed"], ["notft", "Not full-time permanent"], ["salary", "Salary"]], p.m)) + selCtl("uni", "University", UNIS.map(u => [u, u]), p.uni) +
      selCtl("ghost", "Compare with", [["", "None"], ...GES_YEARS.map(y => [y, y])], p.ghost ?? ""),
    bind(el, C) {
      bindBtns(el, C, (v, k) => k === "ghost" ? (v === "" ? null : +v) : numOr(v));
      const r = el.querySelector("[data-r=year]");
      r.oninput = e => { C.stop(); el.querySelector("[data-yl]").textContent = e.target.value; C.set({ year: +e.target.value }, true); };
      el.querySelector("[data-play]").onclick = () => {
        if (C.timer) { C.stop(); return; } let i = 0; const go = () => { r.value = GES_YEARS[i]; el.querySelector("[data-yl]").textContent = GES_YEARS[i]; C.set({ year: GES_YEARS[i] }, true); };
        go(); C.timer = setInterval(() => { i++; if (i >= GES_YEARS.length) { C.stop(); return; } go(); }, 1100);
      };
    },
    readout: p => {
      const vals = CLUSTERS.filter(c => c !== "Education").map(c => ({ c, r: gesVal(p.year, c, p.m, p.uni) })).filter(d => d.r);
      if (!vals.length) return "No graduates in this selection.";
      const hi = vals.reduce((a, b) => b.r.v > a.r.v ? b : a), lo = vals.reduce((a, b) => b.r.v < a.r.v ? b : a);
      return `${p.year}: highest is <b>${CL_SHORT[hi.c]}</b> at <b>${gesFmt(p.m, hi.r.v)}</b>. Lowest (excluding Education) is <b>${CL_SHORT[lo.c]}</b> at <b>${gesFmt(p.m, lo.r.v)}</b>.`;
    },
    table: p => gesTable(p),
    setup(g) { g.append("text").attr("class", "yr").attr("text-anchor", "end").style("font-family", "var(--serif)").style("font-weight", 700).style("fill", "#eeebe4"); g.append("g").attr("class", "gx"); g.append("g").attr("class", "bars"); },
    render(g, C, p, t) {
      const narrow = C.W < 520, m = M({ t: 6, r: 46, b: 24, l: LM(CLUSTERS.map(c => CL_SHORT[c]), C.W) }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
      g.attr("transform", `translate(${m.l},${m.t})`);
      const maxV = d3.max(GES_YEARS.flatMap(y => CLUSTERS.map(c => gesVal(y, c, p.m, p.uni)?.v ?? 0)));
      const step = p.m === "salary" ? 1000 : 5, x = d3.scaleLinear([0, Math.ceil(maxV / step) * step || step], [0, w]);
      const rows = CLUSTERS.map(c => ({ c, r: gesVal(p.year, c, p.m, p.uni), gh: p.ghost ? gesVal(p.ghost, c, p.m, p.uni) : null }))
        .sort((a, b) => (b.r?.v ?? -1) - (a.r?.v ?? -1));
      const yb = d3.scaleBand(rows.map(d => d.c), [0, h]).padding(0.28);
      g.select(".yr").attr("x", w + m.r - 4).attr("y", h - 6).style("font-size", Math.min(120, h / 3.2) + "px").text(p.year);
      g.select(".gx").attr("class", "axis grid-x gx").attr("transform", `translate(0,${h})`).transition().duration(t).call(d3.axisBottom(x).ticks(5).tickSize(-h).tickFormat(d => p.m === "salary" ? "S$" + d3.format("~s")(d) : d + "%")).on("end", function () { d3.select(this).select(".domain").remove(); });
      const col = d => !d.r ? "#ddd" : p.hi && p.hi.length ? (p.hi.includes(d.c) ? ACC : NEUTRAL) : "#6f6b63";
      const B = g.select(".bars").selectAll("g.b").data(rows, d => d.c).join(en => {
        const e = en.append("g").attr("class", "b").attr("transform", d => `translate(0,${yb(d.c)})`);
        e.append("text").attr("class", "lbl nm").attr("x", -8).attr("text-anchor", "end");
        e.append("rect").attr("class", "bar").attr("height", 0).attr("rx", 3).attr("width", 0);
        e.append("line").attr("class", "gh").attr("stroke", INK).attr("stroke-width", 2.5);
        e.append("text").attr("class", "lbl2 val"); return e;
      });
      B.on("mousemove", (ev, d) => d.r && showTip(ev, `<div class="t">${d.c} · ${p.year}</div>` + trow(GES_M[p.m][0], gesFmt(p.m, d.r.v)) + trow("Degrees in cluster", d.r.n) + trow("Median monthly pay", "S$" + fc(Math.round(d.r.sal))) + (d.gh ? trow(`In ${p.ghost}`, gesFmt(p.m, d.gh.v)) : ""))).on("mouseleave", hideTip);
      B.transition().duration(t).attr("transform", d => `translate(0,${yb(d.c)})`);
      B.select(".nm").text(d => C.W < 560 ? fitText(CL_SHORT[d.c], m.l - 10) : CL_SHORT[d.c]).attr("y", yb.bandwidth() / 2 + 4).style("font-weight", d => p.hi?.includes(d.c) ? 700 : 500).style("font-size", null);
      B.select(".bar").transition().duration(t).attr("height", yb.bandwidth()).attr("width", d => d.r ? Math.max(2, x(d.r.v)) : 0).attr("fill", col);
      B.select(".val").text(d => d.r ? (p.m === "salary" ? "S$" + fc(Math.round(d.r.v)) : f1(d.r.v) + "%") : "no data").attr("y", yb.bandwidth() / 2 + 4).transition().duration(t).attr("x", d => (d.r ? x(d.r.v) : 0) + 6);
      B.select(".gh").transition().duration(t).attr("opacity", d => d.gh ? 1 : 0).attr("x1", d => d.gh ? x(d.gh.v) : 0).attr("x2", d => d.gh ? x(d.gh.v) : 0).attr("y1", -3).attr("y2", yb.bandwidth() + 3);
    } },
  gtrend: {
    title: p => `Fresh graduates: ${GES_M[p.m][0].toLowerCase()}, ${GES_YEARS[0]}–${GES_YEARS[GES_YEARS.length - 1]}`, sub: p => `${p.uni === "All" ? "All six universities" : p.uni} · highlighted: ${CL_SHORT[p.cl]} · dashed = all degrees`,
    uses: { sex: "The Graduate Employment Survey has no male/female split", qual: "Everyone here is a fresh degree graduate", lt: NO_LT }, src: ["ges"],
    legend: p => `<span class="k"><span class="ln" style="border-color:${ACC}"></span>${CL_SHORT[p.cl]}</span><span class="k"><span class="ln dash" style="border-color:${INK}"></span>All degrees</span><span class="k"><span class="ln" style="border-color:${NEUTRAL}"></span>Other clusters</span>`,
    controls: p => grp("View", btns("view", [["bars", "Ranking (one year)"], ["gtrend", "Trend over years"]], "gtrend")) + selCtl("cl", "Highlight", CLUSTERS.map(c => [c, CL_SHORT[c]]), p.cl) +
      grp("Measure", btns("m", [["notemp", "Not employed"], ["notft", "Not full-time permanent"], ["salary", "Salary"]], p.m)) + selCtl("uni", "University", UNIS.map(u => [u, u]), p.uni),
    bind: (el, C) => bindBtns(el, C, v => v),
    readout: p => { const a = gesVal(GES_YEARS[0], p.cl, p.m, p.uni) || gesVal(2014, p.cl, p.m, p.uni), b = gesVal(GES_YEARS[GES_YEARS.length - 1], p.cl, p.m, p.uni), all = gesVal(GES_YEARS[GES_YEARS.length - 1], "ALL", p.m, p.uni);
      return b ? `<b>${CL_SHORT[p.cl]}</b>: ${gesFmt(p.m, b.v)} in ${GES_YEARS[GES_YEARS.length - 1]}${a ? ` (was ${gesFmt(p.m, a.v)} in ${GES_YEARS[0]})` : ""}. All degrees: ${gesFmt(p.m, all?.v)}.` : "No data for this selection."; },
    table: p => gesTable(p),
    setup(g) { ["band", "gy", "gx", "lines", "labs", "ann"].forEach(c => g.append("g").attr("class", c)); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
    render(g, C, p, t) {
      const ser = c => GES_YEARS.map(y => ({ y, v: gesVal(y, c, p.m, p.uni)?.v ?? null }));
      const S = [...CLUSTERS.filter(c => c !== p.cl && !(c === "Education" && p.m !== "salary")).map(c => ({ k: c, name: CL_SHORT[c], short: CL_SHORT[c], c: "#cfcbc1", w: 1.4, nolabel: true, vals: ser(c) })),
        { k: "ALL", name: "All degrees", short: "All", c: INK, dash: 1, w: 2, vals: ser("ALL") }, { k: p.cl, name: CL_SHORT[p.cl], short: CL_SHORT[p.cl], c: ACC, w: 3.2, vals: ser(p.cl) }];
      const sal = p.m === "salary";
      drawLines(g, C, t, S, { years: GES_YEARS, unit: sal ? "" : "%", fmt: v => gesFmt(p.m, v), labFmt: v => sal ? "S$" + d3.format(".2~s")(v) : f1(v) + "%", yTick: d => sal ? "S$" + d3.format("~s")(d) : d + "%", yLo: sal ? (v => Math.floor(d3.min(v) / 500) * 500) : null, ml: sal ? 62 : 40, tip: yr => `${yr} graduates` });
    }
  } }
});

/* =====================================================================
   5. PEOPLE OR JOBS
   ===================================================================== */
const DPER = { all: [Y, "June 2015–2025 combined"], pre: [[2015, 2016, 2017, 2018, 2019], "June 2015–2019 (pre-COVID)"], covid: [[2020, 2021], "June 2020–2021 (COVID)"], post: [[2022, 2023, 2024, 2025], "June 2022–2025 (recovery)"] };
const dperYears = v => DPER[v] ? DPER[v][0] : [+v], dperLab = v => DPER[v] ? DPER[v][1] : "June " + v;
function dotplotView(kind, names) {
  const what = kind === 0 ? "Previous job" : "Previous industry";
  return {
    title: kind === 0 ? "Unemployment rate by previous job" : "Unemployment rate by previous industry",
    sub: p => `${dperLab(p.dper)}, ${sexWord()}. Rate = unemployed who last worked there ÷ (employed + unemployed)`,
    uses: { sex: true, qual: "MOM doesn't publish unemployment by previous job and qualification together", lt: NO_LT }, src: kind === 0 ? ["u_occ", "e_occ"] : ["u_ind", "e_ind"],
    legend: (p, C) => serLegend(C, [...ageItems(), { k: "all", n: "All ages (tick)", c: INK, line: 1 }]),
    controls: p => grp("Breakdown", btns("view", [["occ", "Previous job"], ["ind", "Previous industry"]], kind === 0 ? "occ" : "ind")) + selCtl("dper", "Period", [["all", "2015–2025"], ["pre", "2015–2019"], ["covid", "2020–2021"], ["post", "2022–2025"], ...Y.map(y => [y, String(y)])], p.dper) +
      selCtl("sort", "Sort by", [["all", "All ages"], [0, "Younger"], [1, "Middle"], [2, "Older"]], p.sort),
    bind: (el, C) => bindBtns(el, C),
    readout: p => { const yrs = dperYears(p.dper), r = names.map((n, i) => ({ n, v: sectorRate(kind, i, null, yrs) })).sort((a, b) => b.v - a.v); return `${dperLab(p.dper)}: highest <b>${r[0].n}</b> (${pct(r[0].v)}) and <b>${r[1].n}</b> (${pct(r[1].v)}). Lowest: <b>${r[r.length - 1].n}</b> (${pct(r[r.length - 1].v)}).`; },
    table: p => { const yrs = dperYears(p.dper); return [[what, "Period", "Sex", "Unemployed (all ages)", "Employed (all ages)", "All ages %", ...AGE_NAME.map(n => n + " %")], names.map((n, i) => { const U = uSum(kind, i, yrs); let E = 0; for (const [y, sx, k, c, ag, u, e] of DATA.sectors) if (k === kind && c === i && yrs.includes(y) && sexOk(sx, state.sex)) E += e; return [n, dperLab(p.dper), SEXN(state.sex), fc(U), fc(E), f2(sectorRate(kind, i, null, yrs)), ...[0, 1, 2].map(a => f2(sectorRate(kind, i, a, yrs)))]; })]; },
    setup(g) { g.append("g").attr("class", "gx"); g.append("g").attr("class", "rows"); },
    render(g, C, p, t) {
      const nar = C.W < 560 || (C.H - 26 * K()) / names.length < 36 * K(), m = M({ t: 4, r: 44, b: 22, l: nar ? LM(names, C.W) : 8 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
      g.attr("transform", `translate(${m.l},${m.t})`);
      const yrs = dperYears(p.dper), vis = [0, 1, 2].filter(a => C.on(a));
      const rows = names.map((n, i) => ({ i, n, all: sectorRate(kind, i, null, yrs), ag: [0, 1, 2].map(a => sectorRate(kind, i, a, yrs)) })).sort((a, b) => p.sort === "all" ? b.all - a.all : b.ag[p.sort] - a.ag[p.sort]);
      rows.forEach(r => { const v = vis.map(a => r.ag[a]).concat(C.on("all") ? [r.all] : []); r.lo = v.length ? d3.min(v) : r.all; r.hi = v.length ? d3.max(v) : r.all; });
      const x = d3.scaleLinear([0, Math.ceil(d3.max(rows.flatMap(r => r.ag)) * 1.05)], [0, w]);
      const yb = d3.scaleBand(rows.map(r => r.i), [0, h]).padding(0.05), rh = yb.bandwidth();
      g.select(".gx").attr("class", "axis grid-x gx").attr("transform", `translate(0,${h})`).transition().duration(t).call(d3.axisBottom(x).ticks(6).tickSize(-h).tickFormat(d => d + "%")).on("end", function () { d3.select(this).select(".domain").remove(); });
      const R = g.select(".rows").selectAll("g.r").data(rows, d => d.i).join(en => {
        const e = en.append("g").attr("class", "r").attr("opacity", 0).attr("transform", d => `translate(0,${yb(d.i)})`);
        e.append("rect").attr("class", "hit").attr("fill", "transparent");
        e.append("text").attr("class", "lbl nm").style("font-weight", 500);
        e.append("line").attr("class", "rng").attr("stroke", "#d6d2c8").attr("stroke-width", 2);
        e.append("line").attr("class", "tk").attr("stroke", INK).attr("stroke-width", 2.5);
        [0, 1, 2].forEach(a => e.append("circle").attr("class", "c" + a).attr("r", 5.5).attr("fill", AC[a]).attr("stroke", "#fff").attr("stroke-width", 1.5));
        e.append("text").attr("class", "lbl2 vv"); return e;
      });
      R.transition().duration(t).delay((d, i) => i * 25).attr("opacity", 1).attr("transform", d => `translate(0,${yb(d.i)})`);
      const cy = nar ? rh / 2 : rh * 0.68;
      R.select(".hit").attr("x", -m.l).attr("width", w + m.r + m.l).attr("height", rh);
      R.select(".nm").text(d => C.W < 560 ? fitText(d.n, m.l - 10) : d.n).attr("x", nar ? -6 : 0).attr("text-anchor", nar ? "end" : "start").attr("y", nar ? rh / 2 + 4 : Math.max(13 * K(), rh * 0.36)).style("font-size", null);
      R.select(".rng").transition().duration(t).attr("y1", cy).attr("y2", cy).attr("x1", d => x(d.lo)).attr("x2", d => x(d.hi));
      R.select(".tk").transition().duration(t).attr("opacity", C.on("all") ? 1 : 0).attr("y1", cy - 7).attr("y2", cy + 7).attr("x1", d => x(d.all)).attr("x2", d => x(d.all));
      [0, 1, 2].forEach(a => R.select(".c" + a).transition().duration(t).attr("opacity", C.on(a) ? 1 : 0).attr("cy", cy).attr("cx", d => x(d.ag[a] ?? 0)).attr("r", Math.min(5.5, rh / 4)));
      R.select(".vv").text(d => f1(d.all) + "%").attr("y", cy + 4).style("font-weight", 650).style("fill", INK).transition().duration(t).attr("x", w + 8);
      R.on("mousemove", (ev, d) => showTip(ev, `<div class="t">${d.n}</div>` + trow("All ages", pct(d.all)) + [0, 1, 2].map(a => trow(AGE_NAME[a], pct(d.ag[a]), AC[a])).join(""))).on("mouseleave", hideTip);
    }
  };
}
const PERIODS = { post: [2022, 2023, 2024, 2025], pre: [2015, 2016, 2017, 2018, 2019], covid: [2020, 2021], all: Y };
const PERLAB = { post: "2022–2025", pre: "2015–2019", covid: "2020–2021", all: "2015–2025" };
makeChart("jobs", {
  defaults: { dper: "all", sort: "all", vmode: "q", grpby: "ind" },
  full: [FULL.sectors(0), FULL.sectors(1), FULL.vacq, FULL.vacind, FULL.vacocc],
  steps: [{ v: "occ", p: { view: "occ" } }, { v: "ind", p: { view: "ind" } }, { v: "vac", p: { view: "vac" } }, { v: "scatter", p: { view: "scatter", per: "post" } }],
  views: {
    occ: dotplotView(0, OCC_SHORT), ind: dotplotView(1, IND_SHORT),
    vac: {
      title: "Job vacancies for every unemployed person", sub: p => p.vmode === "a" ? "Annual average of the quarterly ratio, whole economy" : "Quarterly, seasonally adjusted, whole economy", uses: { sex: "MOM's vacancy data has no male/female split", qual: "Vacancy data has no qualification split", lt: NO_LT }, src: ["vac_q"],
      controls: p => grp("Show", btns("view", [["vac", "Whole economy"], ["vocc", "By job group"]], "vac")) + grp("Frequency", btns("vmode", [["q", "Quarterly"], ["a", "Annual average"]], p.vmode)),
      bind: (el, C) => bindBtns(el, C, v => v),
      legend: () => `<span class="k"><span class="sw" style="background:${GOOD}"></span>More vacancies than jobseekers</span><span class="k"><span class="sw" style="background:${BAD}"></span>Fewer vacancies than jobseekers</span>`,
      readout: () => { const l = VQ[VQ.length - 1]; return `Latest (${l.lab}): <b>${l.v}</b> vacancies per unemployed person. Above 1.0 every quarter since ${VQ.find(d => d.d > new Date(2021, 0, 1) && d.v > 1).lab}.`; },
      table: p => p.vmode === "a" ? [["Year", "Average vacancies per unemployed"], VA().map(d => [d.lab, f2(d.v)])] : [["Quarter", "Vacancies per unemployed"], VQ.map(d => [d.lab, d.v])],
      setup(g) { ["band", "gy", "gx", "ar", "ref", "line", "ann"].forEach(c => g.append("g").attr("class", c)); g.append("line").attr("class", "hov").attr("stroke", INK2).attr("opacity", 0); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
      render(g, C, p, t, first) {
        const m = M({ t: 22, r: 24, b: 26, l: 36 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
        g.attr("transform", `translate(${m.l},${m.t})`);
        const x = d3.scaleTime([new Date(2015, 0, 1), new Date(2026, 6, 1)], [0, w]), y = d3.scaleLinear([0, 2.8], [h, 0]);
        gridY(g.select(".gy"), y, w, d => d.toFixed(1), t); axisX(g.select(".gx"), x, h, t, { ticks: d3.timeYear.every(w < 420 ? 2 : 1), fmt: d3.timeFormat("%Y") });
        covidBand(g.select(".band"), x, h, new Date(2020, 1, 1), new Date(2021, 11, 31), t);
        const VD = p.vmode === "a" ? VA() : VQ;
        const pts = withCrossings(VD.map(d => ({ x: +d.d, a: d.v, b: 1 })));
        const ar = g.select(".ar").selectAll("path").data(["good", "bad"]).join("path").attr("fill", d => d === "good" ? GOOD : BAD)
          .attr("d", d => d3.area().x(q => x(q.x)).y0(y(1)).y1(q => d === "good" ? y(Math.max(q.a, 1)) : y(Math.min(q.a, 1)))(pts));
        g.select(".ref").selectAll("line").data([0]).join("line").attr("x1", 0).attr("x2", w).attr("y1", y(1)).attr("y2", y(1)).attr("stroke", INK2).attr("stroke-dasharray", "3 3");
        g.select(".ref").selectAll("text").data([0]).join("text").attr("class", "lbl2 halo").attr("x", 4).attr("y", y(1) - 6).text("1 vacancy per jobseeker");
        const lp = g.select(".line").selectAll("path").data([VD]).join("path").attr("fill", "none").attr("stroke", INK).attr("stroke-width", 2.4).attr("d", d3.line().x(d => x(d.d)).y(d => y(d.v)));
        if (first) { drawIn(lp, 1600); ar.attr("opacity", 0).transition().delay(900).duration(700).attr("opacity", 1); }
        const lo = VD.reduce((a, b) => b.v < a.v ? b : a), hi = VD.reduce((a, b) => b.v > a.v ? b : a);
        const anns = [{ d: lo, t: `${f2(lo.v)} in ${lo.lab}`, dy: 20 }, { d: hi, t: `${f2(hi.v)} in ${hi.lab}`, dy: -12 }];
        const an = g.select(".ann").selectAll("g").data(anns, (d, i) => i).join(en => { const e = en.append("g"); e.append("circle").attr("r", 4.5).attr("fill", ACC).attr("stroke", "#fff").attr("stroke-width", 2); e.append("text").attr("class", "ann halo").style("font-weight", 650).attr("text-anchor", "middle"); return e; });
        an.attr("transform", d => `translate(${x(d.d.d)},${y(d.d.v)})`).select("text").attr("y", d => d.dy).text(d => d.t);
        an.attr("opacity", 0).transition().delay(first ? 1400 : 0).duration(400).attr("opacity", 1);
        g.select(".ov").attr("width", w).attr("height", h).on("mouseleave", () => { hideTip(); g.select(".hov").attr("opacity", 0); }).on("mousemove", ev => {
          const dt = x.invert(d3.pointer(ev)[0]), d = VD.reduce((a, b) => Math.abs(b.d - dt) < Math.abs(a.d - dt) ? b : a);
          g.select(".hov").attr("opacity", .5).attr("x1", x(d.d)).attr("x2", x(d.d)).attr("y1", 0).attr("y2", h);
          showTip(ev, `<div class="t">${d.lab}</div>` + trow("Vacancies per unemployed", f2(d.v)));
        });
      } },
    vocc: {
      title: "Vacancies for every unemployed person, by type of job", sub: "Annual, 2015–2025. PMET = professionals, managers, executives & technicians. Dashed line = 1 vacancy per jobseeker", uses: { sex: "MOM's vacancy data has no male/female split", qual: "Vacancy data has no qualification split", lt: NO_LT }, src: ["vac_occ", "u_occ"],
      legend: (p, C) => serLegend(C, OCC3.map((n, g) => ({ k: g, n, c: OCC3_COLOR[g], line: 1 }))),
      controls: () => grp("Show", btns("view", [["vac", "Whole economy"], ["vocc", "By job group"]], "vocc")),
      bind: (el, C) => bindBtns(el, C, v => v),
      readout: () => { const v = OCC3.map((n, g) => { const d = DATA.vac_occ.find(r => r[0] === 2025 && r[1] === g); const U = occ3U(g, [2025]); return { n, v: d && U ? d[2] / U : null }; }); return `2025: ${v.map(d => `<b>${d.n}</b> ${d.v == null ? "n/a" : f2(d.v)}`).join(" · ")} vacancies per unemployed person.`; },
      table: () => [["Year", ...OCC3.flatMap(n => [n + " vacancies", n + " unemployed", n + " ratio"])], Y.map(y => [y, ...OCC3.flatMap((n, g) => { const d = DATA.vac_occ.find(r => r[0] === y && r[1] === g), U = occ3U(g, [y]); return [d ? fc(d[2]) : "–", fc(U), d && U ? f2(d[2] / U) : "–"]; })])],
      setup(g) { ["band", "gy", "gx", "lines", "labs", "ann"].forEach(c => g.append("g").attr("class", c)); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
      render(g, C, p, t) {
        const S = OCC3.map((n, k) => ({ k, name: n, short: ["PMETs", "Clerical & service", "Production"][k], c: OCC3_COLOR[k], vals: Y.map(y => { const d = DATA.vac_occ.find(r => r[0] === y && r[1] === k), U = occ3U(k, [y]); return { y, v: d && U ? d[2] / U : null }; }) })).filter(d => C.on(d.k));
        drawLines(g, C, t, S, { unit: "", ref: 1, fmt: v => f2(v), labFmt: v => f2(v), yTick: d => d, tip: yr => String(yr) });
      } },
    scatter: {
      title: p => `${p.grpby === "occ" ? "Job groups" : "Industries"}: unemployment vs vacancies, ${PERLAB[p.per]}`, sub: () => `x: unemployment rate of people who last worked there (${sexWord()}) · y: vacancies per unemployed person (everyone) · dashed lines: average unemployment and 1 vacancy per jobseeker`,
      uses: { sex: "Applied to the unemployment rate (x axis); vacancies have no sex split", qual: NO_QUAL, lt: NO_LT }, src: ["u_ind", "e_ind", "vac_ind"],
      legend: () => `<span class="k"><span class="sw" style="background:${ACC};border-radius:50%"></span>Mismatch: jobs exist, unemployment high</span><span class="k"><span class="sw" style="background:${INK};border-radius:50%"></span>Too few jobs</span><span class="k"><span class="sw" style="background:${NEUTRAL};border-radius:50%"></span>Lower unemployment</span>`,
      controls: p => grp("Group by", btns("grpby", [["ind", "Industry"], ["occ", "Job group"]], p.grpby)) + grp("Period", btns("per", [["post", "2022–2025"], ["pre", "2015–2019"], ["covid", "2020–2021"], ["all", "2015–2025"]], p.per)), bind: (el, C) => bindBtns(el, C, v => v),
      readout: p => { const pts = scatterPts(p.per, p.grpby), mis = pts.filter(d => d.q === "mis").map(d => d.n), few = pts.filter(d => d.q === "few").map(d => d.n);
        return `<b>Mismatch</b>: ${mis.join(", ") || "none"}. <b>Too few jobs</b>: ${few.join(", ") || "none"}.`; },
      table: p => [[p.grpby === "occ" ? "Job group" : "Industry", "Period", "Sex (x axis)", "Unemployment rate %", "Avg vacancies / yr", "Avg unemployed (June, all)", "Vacancies per unemployed", "Quadrant"], scatterPts(p.per, p.grpby).map(d => [d.n, PERLAB[p.per], SEXN(state.sex), f2(d.x), fc(Math.round(d.V)), fc(Math.round(d.U)), f2(d.y), d.q === "mis" ? "Mismatch" : d.q === "few" ? "Too few jobs" : "Lower unemployment"])], _old: p => [["Industry", "Unemployment rate (%)", "Vacancies per unemployed"], scatterPts(p.per, p.grpby).map(d => [d.n, f1(d.x), f2(d.y)])],
      setup(g) { ["quad", "gy", "gx", "ref", "pts", "labs"].forEach(c => g.append("g").attr("class", c)); },
      render(g, C, p, t) {
        const m = M({ t: 14, r: 20, b: 40, l: 40 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
        g.attr("transform", `translate(${m.l},${m.t})`);
        const pts = scatterPts(p.per, p.grpby), avg = allSectorRate(p.grpby === "occ" ? 0 : 1, PERIODS[p.per]);
        const x = d3.scaleLinear([Math.floor(d3.min(pts, d => d.x) - 0.5), Math.ceil(d3.max(pts, d => d.x) + 0.5)], [0, w]);
        const y = d3.scaleLinear([0, Math.ceil(d3.max(pts, d => d.y) * 1.08 * 2) / 2], [h, 0]);
        gridY(g.select(".gy"), y, w, d => d.toFixed(1), t);
        axisX(g.select(".gx"), x, h, t, { fmt: d => d + "%", ticks: 6 });
        g.select(".gx").selectAll(".xt").data([0]).join("text").attr("class", "xt lbl2").attr("x", w).attr("y", 34).attr("text-anchor", "end").text("Unemployment rate →");
        const ref = [{ k: "v", x1: x(avg), x2: x(avg), y1: 0, y2: h, t: `All industries ${f1(avg)}%` }, { k: "h", x1: 0, x2: w, y1: y(1), y2: y(1), t: "1 vacancy per jobseeker" }];
        g.select(".ref").selectAll("line").data(ref, d => d.k).join("line").attr("stroke", INK2).attr("stroke-dasharray", "3 3").transition().duration(t).attr("x1", d => d.x1).attr("x2", d => d.x2).attr("y1", d => d.y1).attr("y2", d => d.y2);
        g.select(".ref").selectAll("text").data(ref.filter(d => d.k === "v" && C.W >= 560), d => d.k).join("text").attr("class", "lbl2 halo").text(d => d.t).transition().duration(t)
          .attr("x", d => d.k === "v" ? d.x1 - 5 : w - 4).attr("y", d => d.k === "v" ? h - 24 * K() : d.y1 + 16 * K()).attr("text-anchor", "end");
        const quads = [{ t: "MISMATCH", s: "jobs exist, people don't fit", x: w - 4, y: 14, a: "end", c: ACC }, { t: "TOO FEW JOBS", s: "", x: w - 4, y: h - 8, a: "end", c: INK }];
        g.select(".quad").selectAll("text").data(quads).join("text").attr("x", d => d.x).attr("y", d => d.y).attr("text-anchor", d => d.a).style("font-weight", 800).style("font-size", "0.875rem").style("letter-spacing", ".08em").style("fill", d => d.c).text(d => d.t + (d.s && C.W >= 560 ? " · " + d.s : ""));
        const col = d => d.q === "mis" ? ACC : d.q === "few" ? INK : NEUTRAL;
        g.select(".pts").selectAll("circle").data(pts, d => d.i).join(en => en.append("circle").attr("r", 0).attr("cx", d => x(d.x)).attr("cy", d => y(d.y)))
          .attr("stroke", "#fff").attr("stroke-width", 2).on("mousemove", (ev, d) => showTip(ev, `<div class="t">${d.n}</div>` + trow("Unemployment rate", pct(d.x)) + trow("Vacancies per unemployed", f2(d.y)) + trow("Avg vacancies / yr", fc(Math.round(d.V))) + trow("Avg unemployed (June)", fc(Math.round(d.U))))).on("mouseleave", hideTip)
          .transition().duration(t).delay((d, i) => i * 30).attr("r", 7).attr("fill", col).attr("cx", d => x(d.x)).attr("cy", d => y(d.y));
        const L = pts.filter(d => C.W >= 560 || d.q !== "ok").map(d => ({ i: d.i, n: d.n, px: x(d.x), y: y(d.y), ly: y(d.y), q: d.q }));
        const cw = 7.4 * K(), LH = 17 * K();
        L.forEach(d => { d.tw = d.n.length * cw; d.right = d.px + 10 + d.tw < w; d.x0 = d.right ? d.px + 10 : d.px - 10 - d.tw; d.x1 = d.x0 + d.tw; });
        for (let k = 0; k < 200; k++) { let moved = false;
          for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
            const A = L[a], B = L[b]; if (Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) < 2) continue;
            const g = Math.abs(A.ly - B.ly); if (g < LH) { const d = (LH - g) / 2 + 0.1, s = A.ly <= B.ly ? -1 : 1; A.ly += s * d; B.ly -= s * d; moved = true; } }
          if (!moved) break; }
        g.select(".labs").selectAll("text").data(L, d => d.i).join("text").attr("class", "lbl2 halo").text(d => d.n)
          .style("font-weight", d => d.q === "mis" ? 700 : 500).style("fill", d => d.q === "mis" ? INK : INK2)
          .attr("text-anchor", d => d.right ? "start" : "end").transition().duration(t).attr("x", d => d.px + (d.right ? 10 : -10)).attr("y", d => d.ly + 4);
      } }
  }
});
function scatterPts(per, grp = "ind") {
  const yrs = PERIODS[per], kind = grp === "occ" ? 0 : 1, avg = allSectorRate(kind, yrs);
  const groups = grp === "occ" ? ["PMETs", "Clerical, sales & service", "Production & labour"].map((n, g) => ({ n, cs: OCC_SHORT.map((_, c) => c).filter(c => OCC3_MAP[c] === g), vac: DATA.vac_occ.filter(d => d[1] === g) })) : IND_SHORT.map((n, i) => ({ n, cs: [i], vac: DATA.vac_ind.filter(d => d[1] === i) }));
  return groups.map((G, i) => {
    let U = 0, E = 0; for (const [y, s, k, c, a, u, e] of DATA.sectors) if (k === kind && G.cs.includes(c) && yrs.includes(y) && sexOk(s, state.sex)) { U += u; E += e; }
    const Uall = sum(G.cs.map(c => uSum(kind, c, yrs, "all"))), V = sum(G.vac.filter(d => yrs.includes(d[0])).map(d => d[2]));
    const xv = 100 * U / (U + E), yv = V / Uall;
    return { i, n: G.n, x: xv, y: yv, U: Uall / yrs.length, V: V / yrs.length, q: xv > avg ? (yv >= 1 ? "mis" : "few") : "ok" };
  });
}

/* =====================================================================
   6. COVID
   ===================================================================== */
makeChart("covid", {
  defaults: { base: 2019, tper: "covid", cby: "ind", cbase: 2019 },
  full: [FULL.rates, FULL.quarterly, FULL.vacq, FULL.sectors(1), FULL.sectors(0)],
  steps: [{ v: "index", p: { view: "index", focus: "old" } }, { v: "index", p: { view: "index", focus: "young" } }, { v: "twin", p: { view: "twin" } }, { v: "change", p: { view: "change", yr: 2020 } }, { v: "change", p: { view: "change", yr: 2021 } }],
  views: {
    index: {
      title: p => `Unemployment rate relative to ${p.base} (${p.base} = 100)`, sub: p => `June rate of each age group, ${sexWord()}${qualWord()}, as an index of its own ${p.base} level`,
      uses: { sex: true, qual: true, lt: NO_LT }, src: ["rate_hqa", "count_hqa"],
      legend: (p, C) => serLegend(C, ageItems()),
      controls: p => selCtl("base", "Base year", [2015, 2016, 2017, 2018, 2019].map(y => [y, String(y)]), p.base) + grp("Focus", btns("focus", [["none", "All"], ["old", "Older & middle"], ["young", "Younger"]], p.focus)),
      bind: (el, C) => bindBtns(el, C),
      readout: p => { const v = [0, 1, 2].map(a => { const b = rate(p.base, a); const pk = [2020, 2021].map(y => ({ y, v: 100 * rate(y, a) / b })).reduce((m, d) => d.v > m.v ? d : m); return { pk, end: 100 * rate(2025, a) / b }; });
        return `COVID peak vs ${p.base}: younger <b>${Math.round(v[0].pk.v)}</b> (${v[0].pk.y}), middle <b>${Math.round(v[1].pk.v)}</b> (${v[1].pk.y}), older <b>${Math.round(v[2].pk.v)}</b> (${v[2].pk.y}). By 2025: <b>${Math.round(v[0].end)}</b> · <b>${Math.round(v[1].end)}</b> · <b>${Math.round(v[2].end)}</b>.`; },
      table: p => [["Year", "Sex", "Qualification", ...AGE_NAME.map(n => n + " rate %"), ...AGE_NAME.map(n => n + ` index (${p.base}=100)`)], Y.map(y => [y, SEXN(state.sex), QN(state.qual), ...[0, 1, 2].map(a => f2(rate(y, a))), ...[0, 1, 2].map(a => f1(100 * rate(y, a) / rate(p.base, a)))])],
      setup(g) { ["band", "gy", "gx", "lines", "labs", "ann"].forEach(c => g.append("g").attr("class", c)); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
      render(g, C, p, t) {
        const S = [0, 1, 2].filter(a => C.on(a)).map(a => { const b = rate(p.base, a); return { k: a, name: AGE_NAME[a], short: AGE_SHORT[a], c: AC[a], vals: Y.map(y => ({ y, v: 100 * rate(y, a) / b })) }; });
        const pk = a => { const s = S.find(d => d.k === a); return s ? s.vals.filter(d => d.y === 2020 || d.y === 2021).reduce((m, d) => d.v > m.v ? d : m) : null; };
        const yo = S.find(d => d.k === 0), last = yo ? yo.vals[yo.vals.length - 1] : null;
        const anns = p.focus === "young" ? (last ? [{ k: "y", y: last.y, v: last.v, text: `${Math.round(last.v - 100)}% vs ${p.base}`, dy: 22, dx: -10, anchor: "end" }] : [])
          : p.focus === "old" ? [pk(2) && { k: "o", ...pk(2), text: `Older: ${Math.round(pk(2).v)} in ${pk(2).y}` }, pk(1) && { k: "m", ...pk(1), text: `Middle: ${Math.round(pk(1).v)} in ${pk(1).y}`, dx: 18, dy: C.W < 560 ? 24 : -14, anchor: "start" }].filter(Boolean) : [];
        drawLines(g, C, t, S, { unit: "", ref: 100, fmt: v => Math.round(v), labFmt: v => Math.round(v), yTick: d => d, yLo: v => Math.floor(d3.min(v) / 10) * 10 - 5, yHi: v => Math.ceil(d3.max(v) / 10) * 10 + 5,
          focus: p.focus === "young" ? 0 : null, anns, tip: yr => `${yr} vs ${p.base} (=100)` });
        if (p.focus === "old") g.select(".lines").selectAll("g.s").transition().duration(t).attr("opacity", d => d.k === 0 ? 0.35 : 1);
      } },
    twin: {
      title: p => `Unemployment vs vacancies, ${p.tper === "all" ? "2015–2025" : "2019–2023"}`, sub: "Two panels, same timeline · quarterly, seasonally adjusted", uses: { sex: "These quarterly series have no male/female split", qual: "These quarterly series have no qualification split", lt: NO_LT }, src: ["quarterly", "vac_q"],
      controls: p => grp("Years", btns("tper", [["covid", "2019–2023"], ["all", "2015–2025"]], p.tper)), bind: (el, C) => bindBtns(el, C, v => v),
      readout: () => `Unemployment peaked in <b>Sep 2020 (4.6%)</b>. Vacancies per jobseeker hit a low of <b>0.52</b> in Q2 2020 and passed 1.0 again in <b>Q2 2021</b>, while unemployment was still 3.6%.`,
      table: p => { const u = p.tper === "all" ? Q : Q.filter(d => d.d >= new Date(2019, 0, 1) && d.d < new Date(2024, 0, 1)); return [["Quarter", "Unemployment rate (%)", "Vacancies per unemployed"], u.map(d => { const v = VQ.find(q => q.d.getFullYear() === d.d.getFullYear() && Math.abs(q.d.getMonth() - d.d.getMonth()) <= 2); return [d.lab, d.v, v ? v.v : "–"]; })]; },
      setup(g) { ["top", "bot"].forEach(k => { const s = g.append("g").attr("class", k); ["band", "gy", "gx", "ref", "line", "ann"].forEach(c => s.append("g").attr("class", c)); s.append("text").attr("class", "lbl ttl"); }); g.append("line").attr("class", "hov").attr("stroke", INK2).attr("opacity", 0); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
      render(g, C, p, t, first) {
        const m = M({ t: 26, r: 20, b: 26, l: 38 }), gap = 46, w = C.W - m.l - m.r, H = C.H - m.t - m.b, h = (H - gap) / 2;
        g.attr("transform", `translate(${m.l},${m.t})`);
        const d0 = p.tper === "all" ? new Date(2015, 0, 1) : new Date(2019, 0, 1), d1 = p.tper === "all" ? new Date(2026, 6, 1) : new Date(2023, 11, 31);
        const x = d3.scaleTime([d0, d1], [0, w]);
        const panel = (k, data, dom, fmt, ttl, oy, refv) => {
          const s = g.select("." + k).attr("transform", `translate(0,${oy})`), y = d3.scaleLinear(dom, [h, 0]);
          gridY(s.select(".gy"), y, w, fmt, t, 4); axisX(s.select(".gx"), x, h, t, { ticks: d3.timeYear.every(1), fmt: d3.timeFormat("%Y") });
          covidBand(s.select(".band"), x, h, new Date(2020, 1, 1), new Date(2021, 11, 31), t, true, k === "top");
          s.select(".ttl").attr("y", -10).text(ttl);
          s.select(".ref").selectAll("line").data(refv != null ? [refv] : []).join("line").attr("x1", 0).attr("x2", w).attr("y1", y(refv)).attr("y2", y(refv)).attr("stroke", INK2).attr("stroke-dasharray", "3 3");
          const lp = s.select(".line").selectAll("path").data([data]).join("path").attr("fill", "none").attr("stroke", k === "top" ? INK : ACC).attr("stroke-width", 2.6).attr("d", d3.line().x(d => x(d.d)).y(d => y(d.v)).curve(d3.curveMonotoneX));
          if (first) drawIn(lp, 1600);
          return y;
        };
        const U = Q.filter(d => d.d >= d0 && d.d <= d1), V = VQ.filter(d => d.d >= d0 && d.d <= d1);
        const yu = panel("top", U, [2, 5], d => d + "%", "Unemployment rate (%)", 0, null);
        const yv = panel("bot", V, [0, 2.8], d => d.toFixed(1), "Vacancies per unemployed person", h + gap, 1);
        const pk = U.reduce((a, b) => b.v > a.v ? b : a), lo = V.reduce((a, b) => b.v < a.v ? b : a), cross = V.find(d => d.d > lo.d && d.v > 1);
        const addAnn = (k, list) => { const an = g.select("." + k + " .ann").selectAll("g").data(list).join(en => { const e = en.append("g"); e.append("circle").attr("r", 4.5).attr("fill", "#fff").attr("stroke", INK).attr("stroke-width", 2); e.append("text").attr("class", "ann halo").style("font-weight", 650); return e; });
          an.attr("transform", d => `translate(${x(d.d.d)},${d.y(d.d.v)})`).select("text").attr("x", 8).attr("y", d => d.dy).text(d => d.t); an.attr("opacity", 0).transition().delay(first ? 1500 : 0).duration(400).attr("opacity", 1); };
        addAnn("top", [{ d: pk, y: yu, t: `${pk.v}% · ${pk.lab}`, dy: -6 }]);
        addAnn("bot", [{ d: lo, y: yv, t: `${lo.v} · ${lo.lab}`, dy: 16 }, { d: cross, y: yv, t: `Back above 1 · ${cross.lab}`, dy: -8 }]);
        g.select(".ov").attr("width", w).attr("height", H).on("mouseleave", () => { hideTip(); g.select(".hov").attr("opacity", 0); }).on("mousemove", ev => {
          const dt = x.invert(d3.pointer(ev)[0]), u = U.reduce((a, b) => Math.abs(b.d - dt) < Math.abs(a.d - dt) ? b : a), v = V.reduce((a, b) => Math.abs(b.d - dt) < Math.abs(a.d - dt) ? b : a);
          g.select(".hov").attr("opacity", .5).attr("x1", x(u.d)).attr("x2", x(u.d)).attr("y1", 0).attr("y2", H);
          showTip(ev, `<div class="t">${u.lab}</div>` + trow("Unemployment rate", u.v + "%") + trow("Vacancies per unemployed", v.v));
        });
      } },
    change: {
      title: p => `Change in unemployed residents by previous ${p.cby === "occ" ? "job" : "industry"}, June ${p.yr} vs June ${p.cbase}`, sub: p => `Number of unemployed ${sexWord()} who last worked in each ${p.cby === "occ" ? "job type" : "industry"} (rounded to 100s)`,
      uses: { sex: true, qual: NO_QUAL, lt: NO_LT }, src: p => p.cby === "occ" ? ["u_occ"] : ["u_ind"],
      legend: p => `<span class="k"><span class="sw" style="background:${ACC}"></span>More unemployed than ${p.cbase}</span><span class="k"><span class="sw" style="background:#8f8c84"></span>Fewer than ${p.cbase}</span>`,
      controls: p => grp("Breakdown", btns("cby", [["ind", "Industry"], ["occ", "Job type"]], p.cby)) + selCtl("yr", "Year", Y.filter(y => y > 2015).map(y => [y, "June " + y]), p.yr) + selCtl("cbase", "vs", Y.filter(y => y < 2025).map(y => [y, "June " + y]), p.cbase), bind: (el, C) => bindBtns(el, C),
      readout: p => { const K = p.cby === "occ" ? 0 : 1, r = (K ? IND_SHORT : OCC_SHORT).map((n, i) => ({ n, d: uSum(K, i, [p.yr]) - uSum(K, i, [p.cbase]) })).sort((a, b) => b.d - a.d); const tot = sum(r.map(d => d.d));
        return `Total change: <b>${fsign(tot)}</b> unemployed ${sexWord()}. Biggest rises: <b>${r[0].n}</b> (${fsign(r[0].d)}), <b>${r[1].n}</b> (${fsign(r[1].d)}), <b>${r[2].n}</b> (${fsign(r[2].d)}).`; },
      table: p => { const K = p.cby === "occ" ? 0 : 1; return [[K ? "Industry" : "Job type", "Sex", ...Y.map(y => "June " + y), `Change ${p.yr} vs ${p.cbase}`], (K ? IND_SHORT : OCC_SHORT).map((n, i) => [n, SEXN(state.sex), ...Y.map(y => fc(uSum(K, i, [y]))), fsign(uSum(K, i, [p.yr]) - uSum(K, i, [p.cbase]))])]; },
      setup(g) { g.append("g").attr("class", "gx"); g.append("line").attr("class", "zero").attr("stroke", INK2); g.append("g").attr("class", "bars"); },
      render(g, C, p, t) {
        const m = M({ t: 6, r: 20, b: 24, l: 20 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
        g.attr("transform", `translate(${m.l},${m.t})`);
        const K = p.cby === "occ" ? 0 : 1, NM = K ? IND_SHORT : OCC_SHORT;
        const rows = NM.map((n, i) => ({ i: K + "-" + i, ci: i, n, d: uSum(K, i, [p.yr]) - uSum(K, i, [p.cbase]) })).sort((a, b) => b.d - a.d);
        const mx = Math.max(500, d3.max(rows.map(r => Math.abs(r.d)))) * 1.08;
        const x = d3.scaleLinear([-mx, mx], [0, w]).nice(), yb = d3.scaleBand(rows.map(r => r.i), [0, h]).padding(0.22);
        g.select(".gx").attr("class", "axis grid-x gx").attr("transform", `translate(0,${h})`).transition().duration(t).call(d3.axisBottom(x).ticks(C.W < 560 ? 4 : 6).tickSize(-h).tickFormat(d => d === 0 ? "0" : (d > 0 ? "+" : "−") + d3.format("~s")(Math.abs(d)))).on("end", function () { d3.select(this).select(".domain").remove(); });
        g.select(".zero").attr("x1", x(0)).attr("x2", x(0)).attr("y1", 0).attr("y2", h);
        const B = g.select(".bars").selectAll("g.b").data(rows, d => d.i).join(en => { const e = en.append("g").attr("class", "b").attr("transform", d => `translate(0,${yb(d.i)})`); e.append("rect").attr("rx", 3).attr("x", x(0)).attr("width", 0); e.append("text").attr("class", "lbl nm"); e.append("text").attr("class", "lbl2 val"); return e; });
        B.transition().duration(t).attr("transform", d => `translate(0,${yb(d.i)})`);
        const bh = yb.bandwidth(), fs = null;
        B.select("rect").transition().duration(t).attr("height", bh).attr("x", d => x(Math.min(0, d.d))).attr("width", d => Math.abs(x(d.d) - x(0))).attr("fill", d => d.d >= 0 ? ACC : "#8f8c84");
        B.select(".nm").text(d => C.W < 560 ? fitText(d.n, d.d >= 0 ? x(0) - 8 : w - x(0) - 8) : d.n).style("font-size", fs).style("font-weight", 500).attr("y", bh / 2 + 4).attr("text-anchor", d => d.d >= 0 ? "end" : "start").transition().duration(t).attr("x", d => d.d >= 0 ? x(0) - 6 : x(0) + 6);
        B.select(".val").text(d => fsign(d.d)).style("font-size", fs).attr("y", bh / 2 + 4).attr("text-anchor", d => d.d >= 0 ? "start" : "end").transition().duration(t).attr("x", d => d.d >= 0 ? x(d.d) + 5 : x(d.d) - 5);
        B.on("mousemove", (ev, d) => showTip(ev, `<div class="t">${d.n}</div>` + trow(`June ${p.cbase}`, fc(uSum(K, d.ci, [p.cbase]))) + trow(`June ${p.yr}`, fc(uSum(K, d.ci, [p.yr]))) + trow("Change", fsign(d.d)))).on("mouseleave", hideTip);
      } }
  }
});

/* =====================================================================
   7. SO WHAT
   ===================================================================== */
const groupStats = (sex = state.sex) => [0, 1, 2].map(a => ({ a, rate: mean(Y.map(y => rate(y, a, "all", sex))), lt: ltShare(counts(Y, a, sex)), med: mean(Y.map(y => medianWeeks(counts([y], a, sex)))) }));
makeChart("sowhat", {
  full: [FULL.rates, FULL.duration],
  steps: [{ v: "m", p: { trail: 0 } }, { v: "m", p: { trail: 1 } }],
  views: { m: {
    title: "How often vs. how long", sub: () => `Each age group, ${sexWord()}, June 2015–2025 · long-term = ${LTLAB()}`, uses: { sex: true, qual: "Not applied, so both axes describe the same people (the duration table has no qualification split)", lt: true }, src: ["rate_hqa", "count_hqa", "duration"],
    legend: (p, C) => serLegend(C, ageItems()),
    controls: p => grp("Yearly trails", btns("trail", [[0, "Hide"], [1, "Show"]], p.trail ? 1 : 0)), bind: (el, C) => bindBtns(el, C),
    readout: () => { const s = groupStats(); return `Younger: <b>${pct(s[0].rate)}</b> unemployed, <b>${pct(s[0].lt)}</b> long-term. Older: <b>${pct(s[2].rate)}</b> unemployed, but <b>${pct(s[2].lt)}</b> long-term.`; },
    table: () => [["Year", "Sex", ...[0, 1, 2].flatMap(a => [AGE_SHORT[a] + " rate %", AGE_SHORT[a] + ` % ${LTLAB()}`, AGE_SHORT[a] + " median wks"])], [...Y.map(y => [y, SEXN(state.sex), ...[0, 1, 2].flatMap(a => { const c = counts([y], a); return [f2(rate(y, a, "all")), f1(ltShare(c)), f1(medianWeeks(c))]; })]), ["2015–25", SEXN(state.sex), ...groupStats().flatMap(g => [f2(g.rate), f1(g.lt), f1(g.med)])]]],
    setup(g) { ["quad", "gy", "gx", "ref", "trails", "pts"].forEach(c => g.append("g").attr("class", c)); },
    render(g, C, p, t) {
      const m = M({ t: 14, r: 24, b: 40, l: 44 }), w = C.W - m.l - m.r, h = C.H - m.t - m.b;
      g.attr("transform", `translate(${m.l},${m.t})`);
      const T = [0, 1, 2].filter(a => C.on(a)).map(a => Y.map(y => ({ y, a, x: rate(y, a, "all"), v: ltShare(counts([y], a)) })));
      const S = groupStats().filter(d => C.on(d.a));
      const x = d3.scaleLinear([0, Math.ceil((d3.max(T.flat(), d => d.x) || 9) * 1.08)], [0, w]), y = d3.scaleLinear([0, Math.ceil((d3.max(T.flat(), d => d.v) || 30) * 1.1 / 5) * 5], [h, 0]);
      gridY(g.select(".gy"), y, w, d => d + "%", t); axisX(g.select(".gx"), x, h, t, { fmt: d => d + "%", ticks: 6 });
      g.select(".gx").selectAll(".xt").data([0]).join("text").attr("class", "xt lbl2").attr("x", w).attr("y", 34).attr("text-anchor", "end").text("How often: unemployment rate →");
      g.select(".gy").selectAll(".yt").data([0]).join("text").attr("class", "yt lbl2").attr("x", 4).attr("y", -2).attr("text-anchor", "start").text(`↑ How long: % unemployed ${LTLAB()}`);
      const qs = [{ t: "RARELY, BUT STUCK LONGER", x: 8, y: 26, a: "start" }, { t: "OFTEN, BUT BRIEFLY", x: w - 6, y: h - 10, a: "end" }];
      g.select(".quad").selectAll("text").data(qs).join("text").attr("x", d => d.x).attr("y", d => d.y).attr("text-anchor", d => d.a).style("font-weight", 800).style("font-size", "0.875rem").style("letter-spacing", ".08em").style("fill", MUTED).text(d => d.t);
      const ln = d3.line().x(d => x(d.x)).y(d => y(d.v)).curve(d3.curveCatmullRom.alpha(0.5));
      const tr = g.select(".trails").selectAll("g.t").data(T.map(s => ({ a: s[0].a, s })), d => d.a).join(en => { const e = en.append("g").attr("class", "t"); e.append("path").attr("fill", "none").attr("stroke-width", 1.6); return e; });
      tr.transition().duration(t).attr("opacity", p.trail ? 0.75 : 0);
      tr.select("path").attr("stroke", d => AC[d.a]).datum(d => d).each(function (d) { const s = d3.select(this); s.attr("d", ln(d.s)); if (p.trail && C._lastTrail !== 1) drawIn(s, 1500); });
      tr.selectAll("circle").data(d => d.s, d => d.y).join("circle").attr("r", 3).attr("fill", d => AC[d.a]).attr("cx", d => x(d.x)).attr("cy", d => y(d.v))
        .on("mousemove", (ev, d) => showTip(ev, `<div class="t">${AGE_NAME[d.a]} · ${d.y}</div>` + trow("Unemployment rate", pct(d.x)) + trow(`Out ${LTLAB()}`, pct(d.v)))).on("mouseleave", hideTip);
      tr.selectAll("text").data(d => [], d => d.y).join("text").attr("class", "lbl2 halo").style("font-size", "0.875rem").attr("x", d => x(d.x) + 5).attr("y", d => y(d.v) - 5).text(d => d.y);
      C._lastTrail = p.trail;
      const P = g.select(".pts").selectAll("g.p").data(S, d => d.a).join(en => { const e = en.append("g").attr("class", "p"); e.append("circle").attr("r", 0).attr("stroke", "#fff").attr("stroke-width", 3); e.append("text").attr("class", "lbl halo"); e.append("text").attr("class", "lbl2 halo s2"); return e; });
      P.on("mousemove", (ev, d) => showTip(ev, `<div class="t">${AGE_NAME[d.a]} · 2015–25</div>` + trow("Unemployment rate", pct(d.rate)) + trow(`Out ${LTLAB()}`, pct(d.lt)) + trow("Median weeks unemployed", Math.round(d.med)))).on("mouseleave", hideTip);
      P.transition().duration(t).attr("transform", d => `translate(${x(d.rate)},${y(d.lt)})`);
      P.select("circle").attr("fill", d => AC[d.a]).transition().duration(t).attr("r", p.trail ? 11 : 16);
      P.select(".lbl").attr("x", 22 * K()).attr("y", 0).text(d => AGE_NAME[d.a]);
      P.select(".s2").attr("x", 22 * K()).attr("y", 18 * K()).text(d => `${pct(d.rate)} · ${pct(d.lt)} long-term`);
    } } }
});


/* =====================================================================
   8. BEYOND AGE: qualification levels and headcounts
   ===================================================================== */
makeChart("explore", {
  defaults: { br: "age", meas: "rate", age: 0 },
  full: [FULL.rates, FULL.rates5, FULL.duration],
  steps: [{ v: "ex", p: { br: "q5", age: 0 } }, { v: "ex", p: { br: "q5", age: 2 } }, { v: "ex", p: { br: "age", meas: "num" } }],
  views: { ex: {
    title: p => `${{ rate: "Unemployment rate", lt: `% of unemployed out of work ${LTLAB()}`, med: "Median weeks unemployed (estimate)", num: "Number of unemployed residents" }[p.br === "age" ? p.meas : "rate"]}, ${p.br === "age" ? "by age group" : AGE_NAME[p.age] + (p.br === "q5" ? ", by qualification level" : ", degree vs non-degree")}`,
    sub: () => `June each year, 2015–2025, ${sexWord()}`,
    uses: p => ({ sex: true, qual: p.br === "age" && p.meas === "rate" ? true : p.br !== "age" ? "Use the Breakdown menu instead" : "MOM's duration table has no qualification split", lt: p.br === "age" && p.meas === "lt" ? true : NO_LT }), src: ["rate_hqa", "count_hqa", "duration"],
    legend: (p, C) => serLegend(C, exSeries(p).map(d => ({ k: d.k, n: d.name, c: d.c, dash: d.dash, line: 1 }))),
    controls: p => selCtl("br", "Breakdown", [["age", "By age group"], ["q5", "By qualification level (one age group)"], ["deg", "Degree vs non-degree (one age group)"]], p.br) +
      (p.br === "age" ? selCtl("meas", "Measure", [["rate", "How often: unemployment rate"], ["lt", "How long: % long-term"], ["med", "How long: median weeks"], ["num", "How many: number unemployed"]], p.meas) : selCtl("age", "Age group", [[0, AGE_NAME[0]], [1, AGE_NAME[1]], [2, AGE_NAME[2]]], p.age)),
    bind: (el, C) => bindBtns(el, C),
    readout: p => { const S = exSeries(p).filter(d => C_ex.on(d.k)), last = S.map(d => ({ n: d.name, v: d.vals[10].v })).filter(d => d.v != null).sort((a, b) => b.v - a.v); const f = exFmt(p);
      return (last.length ? `In 2025, for ${sexWord()}, the highest is <b>${last[0].n}</b>: <b>${f(last[0].v)}</b>. The lowest is <b>${last[last.length - 1].n}</b>: <b>${f(last[last.length - 1].v)}</b>.` : ""); },
    table: p => { const S = exSeries(p), f = exFmt(p); return [["Year", "Sex", ...S.map(d => d.name)], Y.map((y, i) => [y, SEXN(state.sex), ...S.map(d => d.vals[i].v == null ? "–" : f(d.vals[i].v))])]; },
    setup(g) { ["band", "gy", "gx", "lines", "labs", "ann"].forEach(c => g.append("g").attr("class", c)); g.append("rect").attr("class", "ov").attr("fill", "transparent"); },
    render(g, C, p, t) {
      const S = exSeries(p).filter(d => C.on(d.k)), m = p.br === "age" ? p.meas : "rate", f = exFmt(p);
      drawLines(g, C, t, S, { ml: m === "num" ? 50 : 40, unit: m === "rate" || m === "lt" ? "%" : "", fmt: f, labFmt: f, yTick: d => m === "num" ? d3.format("~s")(d) : m === "med" ? d : d + "%", tip: yr => `June ${yr} · ${sexWord()}` });
    } } }
});
let C_ex = CHARTS.explore;
function exFmt(p) { const m = p.br === "age" ? p.meas : "rate"; return m === "num" ? v => fc(Math.round(v)) : m === "med" ? v => f1(v) + " wks" : v => f1(v) + "%"; }
function exSeries(p) {
  const V = f => Y.map(y => ({ y, v: f(y) }));
  if (p.br === "q5") return QUAL5.map((n, qi) => ({ k: "q" + qi, name: n, short: n.replace(" (non-tertiary)", "").replace(" & professional", ""), c: ORD5[qi], vals: V(y => rate(y, +p.age, qi)) }));
  if (p.br === "deg") return [{ k: "d", name: "Degree", c: INK, vals: V(y => rate(y, +p.age, "deg")) }, { k: "n", name: "Non-degree", c: "#8f8c84", dash: 1, vals: V(y => rate(y, +p.age, "non")) }];
  const f = { rate: (y, a) => rate(y, a), lt: (y, a) => ltShare(counts([y], a)), med: (y, a) => medianWeeks(counts([y], a)), num: (y, a) => sum(counts([y], a)) }[p.meas];
  return [0, 1, 2].map(a => ({ k: a, name: AGE_NAME[a], short: AGE_SHORT[a], c: AC[a], vals: V(y => f(y, a)) }));
}

/* ---------------- group cards ---------------- */
function renderCards() {
  const s = groupStats();
  const txt = [
    { h: "Younger (15–29)", tag: "Often, but briefly", p: "Highest unemployment rate, mostly short spells. Young women faced the highest rates for most of the decade. Fresh graduates now face a slower market.", need: "<b>Where support should go:</b> career guidance before graduation, paid traineeships and internships, fast job matching for first-time jobseekers, and help moving from contract work into permanent jobs." },
    { h: "Middle (30–49)", tag: "The quietly squeezed", p: "Low risk overall, and degree holders had lower unemployment than non-degree holders every year. But COVID hit this group late (peak in 2021), and when they do lose work about 1 in 5 stay out half a year or more.", need: "<b>Where support should go:</b> mid-career reskilling and career-switch programmes, especially for workers in shrinking clerical and service roles, with income support while they retrain." },
    { h: "Older (50+)", tag: "Rarely, but stuck", p: "The least likely to lose a job, but the most likely to stay unemployed. Degree holders in this group do not have lower unemployment, and older graduates and professionals often have higher rates than non-graduates.", need: "<b>Where support should go:</b> sustained, one-on-one re-employment help, age-inclusive hiring incentives, recognising experience over credentials, and job redesign for later careers." }];
  document.getElementById("groupCards").innerHTML = s.map((g, i) => `<div class="gcard" style="border-color:${AC[i]}"><h3>${txt[i].h}</h3><div style="color:${INK2};font-size:0.875rem">${txt[i].tag} · ${sexWord()}</div>
    <div class="stat"><div><b>${pct(g.rate)}</b>unemployment rate</div><div><b>${pct(g.lt)}</b>out ${LTLAB()}</div><div><b>~${Math.round(g.med)}</b>median weeks</div></div>
    <p>${txt[i].p}</p><div class="need">${txt[i].need}</div></div>`).join("");
}

/* ---------------- hero ---------------- */
function renderHero() {
  const n = [0, 1, 2].map(a => sum(counts([2025], a, "all")));
  const total = sum(n), dots = n.map(v => Math.round(v / 1000));
  const svg = d3.select("#heroDots"), W = svg.node().clientWidth || 480, cols = 16, s = W / cols, rowsN = Math.ceil(sum(dots) / cols);
  svg.attr("height", rowsN * s + 4).attr("viewBox", `0 0 ${W} ${rowsN * s + 4}`);
  const arr = []; dots.forEach((k, a) => { for (let j = 0; j < k; j++) arr.push(a); });
  svg.selectAll("circle").data(arr).join("circle").attr("cx", (d, i) => (i % cols) * s + s / 2).attr("cy", (d, i) => Math.floor(i / cols) * s + s / 2)
    .attr("fill", d => AC[d]).attr("r", 0).transition().delay((d, i) => 300 + i * 18).duration(400).attr("r", s * 0.38);
  d3.select("#heroBig").transition().delay(300).duration(1600).tween("t", function () { const i = d3.interpolateRound(0, total); return t => this.textContent = fc(i(t)); });
  document.getElementById("heroLegend").innerHTML = [0, 1, 2].map(a => `<span class="k"><span class="sw" style="background:${AC[a]};border-radius:50%"></span>${AGE_NAME[a]}: <b>${fc(n[a])}</b></span>`).join("");
}

/* ---------------- notes ---------------- */
function renderNotes() {
  const v = DATA.validation.map(r => `<tr><td>${r[0]}</td><td>${fc(r[1])}</td><td>${fc(r[2])}</td><td>${r[3].toFixed(2)}</td><td>${r[4]}</td><td>${r[5] >= 0 ? "+" : ""}${r[5].toFixed(2)}</td></tr>`).join("");
  document.getElementById("notes").innerHTML = `<h2>Method, caveats and sources</h2>
  <ul>
    <li><b>Age groups.</b> Younger = 15–29, Middle = 30–49 (MOM's 30–39 and 40–49 combined), Older = 50+. MOM doesn't split 15–29 further in these tables.</li>
    <li><b>Why June data.</b> MOM's annual tables don't cross age with sex, so age-group rates are rebuilt from MOM's June Labour Force Survey tables. June figures aren't seasonally adjusted, so they run a little higher than the quarterly headline rate in the opener.</li>
    <li><b>Rebuilt labour force.</b> For each age × sex × qualification cell, labour force = unemployed ÷ rate × 100, then cells are summed. This reproduces MOM's official June rate within 0.06 percentage points every year (table below).</li>
    <li><b>Long-term unemployed</b> = unemployed 25 weeks or more (MOM definition). Median weeks are estimated by interpolating within MOM's duration bands.</li>
    <li><b>Job and industry rates.</b> Rate = unemployed who last worked in that job or industry ÷ (employed in it + those unemployed). First-time jobseekers have no previous job, so they're excluded. Rates pool 2015–2025 for stability.</li>
    <li><b>Vacancies.</b> MOM's quarterly vacancy-to-unemployed ratio is seasonally adjusted and covers the whole economy. Industry ratios divide annual-average vacancies by June unemployed residents who last worked in that industry. They are indicative only, because vacancies are also open to non-residents.</li>
    <li><b>Graduate Employment Survey.</b> Fresh graduates of NUS, NTU, SMU, SIT, SUTD and SUSS, surveyed about 6 months after final exams. "Not employed" = 100 − overall employment rate. "Not full-time permanent" = 100 − full-time permanent employment rate. Degrees were grouped into course clusters by name. Cluster values are simple averages across degrees, not weighted by graduate numbers.</li>
    <li><b>Associations, not causes.</b> The patterns here are correlations. For example, older non-graduates who lose work may leave the labour force instead of job-hunting, so they don't show up as unemployed.</li>
    <li><b>Rounding.</b> MOM rounds counts to the nearest 100, so small groups wobble from year to year.</li>
  </ul>
  <h3>Validation: rebuilt vs official June unemployment rate</h3>
  <div style="overflow-x:auto"><table><thead><tr><th>Year</th><th>Unemployed</th><th>Labour force (rebuilt)</th><th>Rebuilt rate %</th><th>Official June rate %</th><th>Difference (pts)</th></tr></thead><tbody>${v}</tbody></table></div>
  <h3>Datasets (data.gov.sg)</h3>
  <ul>${Object.values(SRC).map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join("")}</ul>`;
}

/* =====================================================================
   Wiring: scroll steps, sex filter, nav, resize
   ===================================================================== */
function initBanners() {
  const io = new IntersectionObserver(ents => ents.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -15% 0px" });
  document.querySelectorAll(".chapter-intro").forEach(el => io.observe(el));
}
function initScroll() {
  const mobile = innerWidth <= 980;
  document.querySelectorAll(".scrolly").forEach(sc => {
    const C = CHARTS[sc.dataset.chart], steps = [...sc.querySelectorAll(".step")];
    steps.forEach((el, i) => el.dataset.i = i);
    const io = new IntersectionObserver(ents => ents.forEach(e => {
      if (!e.isIntersecting) return;
      const st = mobile ? e.target.closest(".step") : e.target;
      steps.forEach(s => s.classList.toggle("on", s === st));
      C.go(+st.dataset.i);
    }), { rootMargin: mobile ? "-68% 0px -12% 0px" : "-48% 0px -48% 0px" });
    steps.forEach(s => io.observe(mobile ? s.querySelector(".card") : s));
  });
  const links = [...document.querySelectorAll("#chapnav a")];
  const secs = links.map(a => document.querySelector(a.getAttribute("href")));
  const nio = new IntersectionObserver(ents => ents.forEach(e => { if (e.isIntersecting) links.forEach(l => l.classList.toggle("on", l.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-40% 0px -55% 0px" });
  secs.forEach(s => s && nio.observe(s));
  const prog = document.getElementById("progress");
  addEventListener("scroll", () => { const h = document.documentElement; prog.style.width = (100 * h.scrollTop / (h.scrollHeight - h.clientHeight)) + "%"; }, { passive: true });
}
document.querySelectorAll(".seg[data-filter]").forEach(seg => seg.querySelectorAll("button").forEach(b => b.onclick = () => {
  const k = seg.dataset.filter, v = b.dataset.v;
  state[k] = k === "sex" ? (v === "all" ? "all" : +v) : k === "lt" ? +v : v;
  seg.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  Object.values(CHARTS).forEach(C => { if (C.step >= 0) C.render(true, true); });
  renderCards();
}));
let rT, lastW = innerWidth; addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(() => {
  if (Math.abs(innerWidth - lastW) < 2 && innerWidth <= 980) return; lastW = innerWidth;
  Object.values(CHARTS).forEach(C => { C.svg.selectAll("*").remove(); C.g = {}; C.view = null; if (C.step >= 0) C.render(false); });
}, 200); });

initTableModal(); renderHero(); renderNotes(); renderCards();
const lazy = new IntersectionObserver(ents => ents.forEach(e => { if (e.isIntersecting) { const C = CHARTS[e.target.dataset.chart]; if (C.step < 0) C.go(0); lazy.unobserve(e.target); } }), { rootMargin: "0px 0px -10% 0px" });
document.querySelectorAll(".scrolly").forEach(s => lazy.observe(s));
initScroll(); initBanners();
