// Real v16 pipeline outputs (outputs_new/*.csv from the repo), shared by both decks.
const fs = require("fs");
const path = require("path");

function readCsv(f) {
  const [h, ...ls] = fs.readFileSync(path.join(__dirname, "real", f), "utf8").trim().split(/\r?\n/);
  const k = h.split(",");
  return ls.map((l) => { const v = l.split(","); return Object.fromEntries(k.map((x, i) => [x, v[i]])); });
}
const REAL = Object.fromEntries(readCsv("all_locations_summary.csv").map((r) => [r.location, r]));
const DIAG = readCsv("pair_diagnostic.csv");
const sumR = (k) => Object.values(REAL).reduce((a, r) => a + Number(r[k] || 0), 0);
const sumD = (k) => DIAG.reduce((a, r) => a + Number(r[k] || 0), 0);
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const pctStr = (p) => (p < 1 ? p.toFixed(1) : String(Math.round(p))) + "%";

function wilson(k, n, z = 1.96) {
  const p = k / n, d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [c - h, c + h];
}

const TOTALS = {
  img: sumR("captures"), ev: sumR("riders"),
  sw: sumR("dom_sidewalk"), bl: sumR("dom_bike_lane"), rd: sumR("dom_roadway"),
  dk: sumR("dir_known"), al: sumR("along"), ag: sumR("against"), cr: sumR("cross"),
};
TOTALS.unk = TOTALS.ev - TOTALS.al - TOTALS.ag - TOTALS.cr;

// Why direction is unknown, as integer percents of the unknown events.
const UNKNOWN = (() => {
  const u = sumD("unknown");
  const parts = [["No second still exists", "no_pair_on_disk"], ["Rider missed in one still", "pair_missed"], ["Held back by safety gates", "rescue_distrusted"], ["Moved too little", "too_little_motion"]];
  return { n: u, labels: parts.map((p) => p[0]), values: parts.map((p) => Math.round((sumD(p[1]) / u) * 100)) };
})();

// Pipeline shares and type per deployment, plus agreement with the hand count.
function pipeShares(loc) {
  const a = REAL["loc_" + loc], n = Number(a.riders);
  return { sw: a.dom_sidewalk / n, bl: a.dom_bike_lane / n, rd: a.dom_roadway / n };
}
function typeOf(sh) {
  const v = Object.values(sh).sort((x, y) => y - x);
  if (v[0] >= 0.6 && v[0] - v[1] >= 0.2) return { sw: "SW", bl: "BL", rd: "RD" }[Object.keys(sh).reduce((a, b) => (sh[a] >= sh[b] ? a : b))];
  return "MX";
}
function agreement(rows) {
  const h = [], p = [];
  rows.filter((r) => r.total >= 10).forEach((r) => { const s = pipeShares(r.loc); ["sw", "bl", "rd"].forEach((k) => { h.push(r[k]); p.push(s[k]); }); });
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const mh = mean(h), mp = mean(p);
  const cov = h.reduce((a, x, i) => a + (x - mh) * (p[i] - mp), 0);
  const r = cov / Math.sqrt(h.reduce((a, x) => a + (x - mh) ** 2, 0) * p.reduce((a, x) => a + (x - mp) ** 2, 0));
  const mae = mean(h.map((x, i) => Math.abs(x - p[i])));
  const typeHits = rows.filter((x) => typeOf(pipeShares(x.loc)) === x.type).length;
  const misses = rows.filter((x) => typeOf(pipeShares(x.loc)) !== x.type).map((x) => x.loc);
  return { r, mae, typeHits, misses };
}

// Full-width table of all_locations_summary.csv, one row per deployment plus a total row.
function drawRealTable(s, ctx) {
  const { C, M, CW, TOP, DATA, y1, fontSize } = ctx;
  const order = { BL: 0, SW: 1, MX: 2 };
  const rows = DATA.rows.slice().sort((a, b) => order[a.type] - order[b.type] || b.total - a.total);
  const hdr = ["Location", "Images", "Events", "On sidewalk", "In bike lane", "In travel lane", "Direction known", "With flow", "Wrong-way", "Crossing", "Wrong-way rate (95% CI)"];
  const al = ["left"].concat(Array(10).fill("right"));
  const fs = fontSize || 10;
  const cell = (t, j, o) => ({ text: String(t), options: Object.assign({ align: al[j], fontSize: fs, color: C.text1, valign: "middle" }, o) });
  const ci = (lo, hi) => `${Math.round(lo * 100)}–${Math.round(hi * 100)}`;
  const table = [hdr.map((h, j) => cell(h, j, { bold: true, color: C.background1, fill: { color: C.text1 } }))];
  rows.forEach((r, i) => {
    const a = REAL["loc_" + r.loc];
    const ww = a.ww_rate === "" ? "n/a" : `${Math.round(a.ww_rate * 100)}% (${ci(+a.ww_lo, +a.ww_hi)})`;
    const vals = ["Loc " + r.loc].concat([a.captures, a.riders, a.dom_sidewalk, a.dom_bike_lane, a.dom_roadway, a.dir_known, a.along, a.against, a.cross].map((v) => fmt(v)), [ww]);
    table.push(vals.map((v, j) => cell(v, j, { fill: { color: i % 2 ? C.background1 : C.background2 } })));
  });
  const T = TOTALS, [lo, hi] = wilson(T.ag, T.dk);
  const tot = ["Total", fmt(T.img), fmt(T.ev), fmt(T.sw), fmt(T.bl), fmt(T.rd), fmt(T.dk), fmt(T.al), fmt(T.ag), fmt(T.cr), `${(100 * T.ag / T.dk).toFixed(1)}% (${ci(lo, hi)})`];
  table.push(tot.map((v, j) => cell(v, j, { bold: true, fill: { color: C.background2 } })));
  const colW = [1.1, 0.9, 0.9, 0.95, 0.95, 1.05, 1.25, 0.95, 1.0, 0.9, 2.18];
  s.addTable(table, { x: M, y: TOP, w: CW, colW, rowH: (y1 - TOP) / table.length, margin: [0.02, 0.08, 0.02, 0.08], border: { type: "none" }, autoPage: false, objectName: "Pipeline output table" });
}

// Optional tables exported on the user's machine by scripts/export_deck_data_new.py.
function deckData(name) {
  const f = path.join(process.env.DECK_DATA_DIR || path.join(__dirname, "..", "..", "outputs_new", "deck_data"), name);
  if (!fs.existsSync(f)) return null;
  const [h, ...ls] = fs.readFileSync(f, "utf8").trim().split(/\r?\n/);
  const k = h.split(",");
  return ls.map((l) => { const v = l.split(","); return Object.fromEntries(k.map((x, i) => [x, v[i]])); });
}

module.exports = { REAL, DIAG, TOTALS, UNKNOWN, fmt, pctStr, wilson, pipeShares, typeOf, agreement, drawRealTable, readCsv, deckData };
