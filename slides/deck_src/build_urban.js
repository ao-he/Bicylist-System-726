// Urban Data final presentation: data-first version.
// Run: NODE_PATH=./node_modules node build_urban.js <out.pptx>
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const SKILL = process.env.PPTX_SKILL_DIR || "/root/.claude/skills/synced/cf65d24a-187e-461f-9d70-a35bb9445015_bb58e431-93e6-43d9-a785-350c7298433e/pptx";
const { applyTheme } = require(path.join(SKILL, "scripts/apply_theme.js"));
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));
const DATA = require("./data.json");
const RO = require("./real.js");
const META = require("./img/raw_meta.json");
const IMG = (f) => path.join(__dirname, "img", f);
const OUT = process.argv[2] || path.join(__dirname, "urban.pptx");
const SRC = "Source: outputs_new/all_locations_summary.csv, pipeline v16";

const THEME = {
  name: "Bike Lane",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B2428", lt1: "FFFFFF", dk2: "4A585E", lt2: "EEF2F1",
    accent1: "1E8E5A", accent2: "2A78D6", accent3: "E8590C",
    accent4: "8A9499", accent5: "F2B705", accent6: "0F5C3A",
    hlink: "2A78D6", folHlink: "4A585E",
  },
};
const H = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Where cyclists ride, and which way: from trail-camera stills to street-level cycling data";
pres.subject = "URP6295 Urban Data Structure Basics, final project";
pres.author = "Ao He";
const C = pres.SchemeColor;
const S = pres.shapes;

const W = 13.33, M = 0.6, CW = W - 2 * M;
const TOP = 1.95, BOTTOM = 6.6, CH = BOTTOM - TOP;
const FOOT = "Ao He  |  URP6295 Urban Data Structure Basics  |  Final project";
const JOIN = require("./img/roi_join.json");
const NB = " ", MINUS = "−", LE = "≤", GE = "≥", TIMES = "×", NDASH = "–";

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: H.dk1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.0, w: 6.1, h: 1.9, fontSize: 40, bold: true, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.0, w: 6.1, h: 1.1, fontSize: 18, color: C.background2, align: "left", valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION_DARK",
  background: { color: H.dk1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 2.7, w: CW, h: 1.2, fontSize: 44, bold: true, color: C.background1, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.0, w: 9.5, h: 1.2, fontSize: 20, color: C.background2, align: "left", valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: H.lt1 },
  margin: [0.5, M, 0.9, M],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.82, w: CW, h: 0.85, fontSize: 36, bold: true, color: C.text1, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 0.42, w: CW, h: 0.34, fontSize: 12, bold: true, color: C.accent1, charSpacing: 2, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { text: { text: FOOT, options: { x: M, y: 6.95, w: 8, h: 0.3, fontSize: 10, color: C.text2, margin: 0, isTextBox: true } } },
  ],
  slideNumber: { x: W - M - 0.6, y: 6.95, w: 0.6, h: 0.3, fontSize: 10, color: H.dk2, align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT_DARK",
  background: { color: H.dk1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.82, w: CW, h: 0.85, fontSize: 36, bold: true, color: C.background1, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 0.42, w: CW, h: 0.34, fontSize: 12, bold: true, color: C.accent5, charSpacing: 2, align: "left", valign: "middle", margin: 0 }, text: "" } },
  ],
});

// ---------- helpers ----------
let nameCount = 0;
const nm = (base) => `${base} ${++nameCount}`;
const STAGES = ["INPUT", "DETECT", "CLEAN", "STRUCTURE", "OUTPUT", "CHECK", "INSIGHT"];
let curSection = null;
function sec(name) { if (name !== curSection) { pres.addSection({ title: name }); curSection = name; } }
function content(section, eyebrow, title) {
  sec(section);
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  if (STAGES.includes(eyebrow)) {
    const runs = [];
    STAGES.forEach((st, i) => {
      const on = st === eyebrow;
      runs.push({ text: `${i + 1} ${st}`, options: { color: on ? C.accent1 : C.accent4, bold: true } });
      if (i < STAGES.length - 1) runs.push({ text: "   \u203A   ", options: { color: C.accent4, bold: false } });
    });
    s.addText(runs, { placeholder: "body" });
  } else {
    s.addText(eyebrow, { placeholder: "body" });
  }
  s.addText(title, { placeholder: "title" });
  return s;
}
function divider(section, num, title, sub, notes) {
  pres.addSection({ title: section });
  const s = pres.addSlide({ masterName: "SECTION_DARK", sectionTitle: section });
  pill(s, num, M, 2.05, 0.9, C.accent1);
  s.addText(title, { placeholder: "title" });
  s.addText(sub, { placeholder: "body" });
  s.addNotes(notes);
  return s;
}
function card(s, x, y, w, h, fill) {
  s.addShape(S.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill || C.background2 }, line: { type: "none" }, objectName: nm("Card") });
}
function text(s, t, o) {
  s.addText(t, Object.assign({ isTextBox: true, margin: 0, color: C.text1, fontSize: 14, valign: "top", align: "left", objectName: nm("Text") }, o));
}
function bullets(s, items, o) {
  text(s, items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < items.length - 1 } })), Object.assign({ paraSpaceAfter: 6 }, o));
}
function badge(s, n, x, y, d, fill) {
  s.addShape(S.OVAL, { x, y, w: d, h: d, fill: { color: fill || C.accent1 }, line: { type: "none" }, objectName: nm("Badge") });
  s.addText(String(n), { x, y, w: d, h: d, isTextBox: true, margin: 0, align: "center", valign: "middle", fontSize: Math.round(d * 36), bold: true, color: C.background1, objectName: nm("Badge number") });
}
function pill(s, label, x, y, w, fill, txt, h) {
  const ph = h || 0.4;
  s.addShape(S.ROUNDED_RECTANGLE, { x, y, w, h: ph, rectRadius: ph / 2, fill: { color: fill }, line: { type: "none" }, objectName: nm("Pill") });
  s.addText(label, { x, y, w, h: ph, isTextBox: true, margin: 0, align: "center", valign: "middle", fontSize: 13, bold: true, color: txt || C.background1, objectName: nm("Pill label") });
}
function chevron(s, x, y) {
  s.addShape(S.CHEVRON, { x, y, w: 0.22, h: 0.36, fill: { color: C.accent4 }, line: { type: "none" }, objectName: nm("Arrow") });
}
function statCard(s, x, y, w, h, num, desc, detail, color, numW) {
  const nw = numW || 1.75;
  card(s, x, y, w, h);
  text(s, num, { x: x + 0.2, y, w: nw, h, fontSize: 32, bold: true, color: color || C.text1, valign: "middle" });
  const runs = [{ text: desc, options: { color: C.text1, breakLine: !!detail } }];
  if (detail) runs.push({ text: detail, options: { color: C.text2, fontSize: 12 } });
  text(s, runs, { x: x + nw + 0.3, y: y + 0.1, w: w - nw - 0.5, h: h - 0.2, fontSize: 14, valign: "middle", paraSpaceAfter: 4 });
}
function statTile(s, x, y, w, h, num, label, color) {
  card(s, x, y, w, h);
  text(s, num, { x: x + 0.1, y: y + 0.15, w: w - 0.2, h: 0.75, fontSize: 32, bold: true, align: "center", valign: "middle", color: color || C.accent1 });
  text(s, label, { x: x + 0.2, y: y + 0.95, w: w - 0.4, h: h - 1.05, fontSize: 14, align: "center", color: C.text2 });
}
function darkNote(s, x, y, w, h, head, body, size) {
  card(s, x, y, w, h, C.text1);
  text(s, [{ text: head + " ", options: { bold: true, color: C.accent5 } }, { text: body, options: { color: C.background1 } }], { x: x + 0.25, y: y + 0.08, w: w - 0.5, h: h - 0.16, fontSize: size || 15, valign: "middle" });
}
function source(s, t, y) {
  text(s, t, { x: M, y: y || 6.35, w: CW, h: 0.25, fontSize: 11, color: C.text2, valign: "middle" });
}
// table: header row dark, zebra body
function dataTable(s, hdr, rows, o) {
  const al = o.align || hdr.map((_, j) => (j === 0 ? "left" : "right"));
  const fsz = o.fontSize || 12;
  const cell = (t, j, extra) => ({ text: String(t), options: Object.assign({ align: al[j], fontSize: fsz, color: C.text1, valign: "middle" }, extra) });
  const t = [hdr.map((h, j) => cell(h, j, { bold: true, color: C.background1, fill: { color: C.text1 } }))];
  rows.forEach((r, i) => t.push(r.map((v, j) => cell(v, j, Object.assign({ fill: { color: i % 2 ? C.background1 : C.background2 } }, (o.bold && o.bold(i)) ? { bold: true } : {})))));
  s.addTable(t, { x: o.x, y: o.y, w: o.w, colW: o.colW, rowH: o.rowH, margin: o.margin || [0.03, 0.1, 0.03, 0.1], border: { type: "none" }, autoPage: false, objectName: nm("Table") });
}
const AX = { fontFace: "+mn-lt", color: H.dk2, size: 12 };
const GRID = { color: "DDE3E1", size: 0.75 };
const pct = (v) => Math.round(v * 1000) / 10;
const imgH = (w, px, py) => w * py / px;


{
  sec("Intro");
  const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Intro" });
  s.addImage({ path: IMG("roi_title.jpg"), x: W - 6.1, y: 0, w: 6.1, h: 7.5, altText: "Camera view with the sidewalk, bike lane and travel lane marked as coloured polygons", objectName: "Annotated camera view" });
  pill(s, "URP6295  |  FINAL PROJECT", M, 1.2, 3.0, C.accent1);
  s.addText("Where cyclists ride, and which way", { placeholder: "title" });
  s.addText("Turning 5,094 trail-camera stills into street-level cycling data", { placeholder: "body" });
  text(s, [{ text: "Ao He", options: { bold: true, breakLine: true } }, { text: "University of Florida", options: { breakLine: true } }, { text: "URP6295 Urban Data Structure Basics" }], { x: M, y: 5.45, w: 6.1, h: 1.1, fontSize: 16, color: C.background2 });
  s.addNotes("This project is about data. The raw material is still images from cheap trail cameras on Tempe streets. I will show what that raw data looks like, every step that turns it into a table you can analyse, how I checked that table against a full hand count, and what the data say about where cyclists ride and which way they go.");
}
{
  const s = content("Intro", "BACKGROUND AND SIGNIFICANCE", "Why this project: a lane built is not a lane used");
  const tiles = [
    ["$1.44B", "a year of federal money for bicycle and pedestrian projects, nearly double the level before 2021", C.accent1],
    ["13.6%", "of California's fatal and serious-injury bicycle crashes in 2023 list \"wrong side of road\" as the primary factor", C.accent3],
    ["64%", "of cyclists in a Changsha video study rode outside an available bike lane: 44% in the travel lane, 20% on the sidewalk", C.accent2],
  ];
  const gap = 0.3, tw = (CW - 2 * gap) / 3, th = 3.0;
  tiles.forEach((t, i) => {
    const x = M + i * (tw + gap);
    card(s, x, TOP, tw, th);
    text(s, t[0], { x: x + 0.3, y: TOP + 0.25, w: tw - 0.6, h: 1.0, fontSize: 54, bold: true, color: t[2], valign: "middle" });
    text(s, t[1], { x: x + 0.3, y: TOP + 1.4, w: tw - 0.6, h: th - 1.55, fontSize: 15, color: C.text2 });
  });
  const y2 = TOP + th + 0.3;
  darkNote(s, M, y2, CW, BOTTOM - y2, "Building a lane is not the same as using it.", "Agencies rarely measure where cyclists ride or which way they go. This project gives planners a low-cost screen for places where riding has moved to the sidewalk, before crash records reveal them.", 17);
  s.addNotes("Why study this? Cities are spending more on bicycle facilities than ever: federal money for bicycle and pedestrian projects is about 1.44 billion dollars a year, nearly double the level before 2021. But building a lane is not the same as people using it. In California, riding on the wrong side of the road is the primary factor in 13.6 percent of serious bicycle crashes, and in one video study 64 percent of cyclists rode outside an available bike lane. So the significance is this: if we can measure where and which way cyclists ride, at many places and cheaply, planners can find the places where riding has moved to the sidewalk and wrong-way riding follows, before crash records reveal them.");
}
{
  const s = content("Intro", "RESEARCH BACKGROUND AND QUESTIONS", "Research questions, and the data they need");
  const lw = 4.3, gap = 0.35, qh = (CH - 0.25) / 2;
  const qs = [
    ["Q1", "Do cyclists use the facilities that are there?", "Data needed: the facility of every passing cyclist, at many locations."],
    ["Q2", "More bike lane use, less wrong-way riding?", "Data needed: facility and travel direction of every cyclist, at many locations."],
  ];
  qs.forEach((q, i) => {
    const y = TOP + i * (qh + 0.25);
    card(s, M, y, lw, qh);
    pill(s, q[0], M + 0.25, y + 0.25, 0.7, C.accent1, null, 0.36);
    text(s, q[1], { x: M + 0.25, y: y + 0.72, w: lw - 0.5, h: 0.75, fontSize: 17, bold: true, valign: "top" });
    text(s, q[2], { x: M + 0.25, y: y + 1.45, w: lw - 0.5, h: qh - 1.55, fontSize: 14, color: C.text2, valign: "top" });
  });
  const rx = M + lw + gap, rw = CW - lw - gap, labW = 2.25, cw = (rw - labW) / 4, hh = 0.8, rg = 0.09, rh = 0.6;
  text(s, "WHAT EXISTING DATA CAN GIVE", { x: rx, y: TOP, w: labW, h: hh, fontSize: 11, bold: true, color: C.text2, charSpacing: 1.5, valign: "bottom" });
  const cols = [["Many sites", "Q1  Q2"], ["Which facility", "Q1  Q2"], ["Which direction", "Q2"], ["No video needed", "cost"]];
  cols.forEach((c, j) => {
    const x = rx + labW + j * cw;
    text(s, c[0], { x, y: TOP, w: cw, h: 0.42, fontSize: 13, bold: true, align: "center", valign: "bottom" });
    text(s, c[1], { x, y: TOP + 0.44, w: cw, h: 0.3, fontSize: 12, bold: true, color: c[1] === "cost" ? C.text2 : C.accent1, align: "center", valign: "middle" });
  });
  const rows = [["Counting studies", "volumes at fixed stations", [1, 0, 0, 1]], ["Video observation", "one street or a few segments", [0, 1, 1, 0]], ["GPS traces", "routes, not the lane", [1, 0, 1, 1]], ["This project", "19 deployments of still cameras", [1, 1, 1, 1]]];
  rows.forEach((r, i) => {
    const y = TOP + hh + 0.1 + i * (rh + rg), last = i === 3;
    card(s, rx, y, rw, rh, last ? C.text1 : C.background2);
    text(s, [{ text: r[0], options: { bold: true, fontSize: 14, color: last ? C.background1 : C.text1, breakLine: true } }, { text: r[1], options: { fontSize: 11, color: last ? C.background2 : C.text2 } }], { x: rx + 0.2, y, w: labW - 0.25, h: rh, valign: "middle" });
    r[2].forEach((v, j) => {
      const d = 0.3, cx = rx + labW + j * cw + (cw - d) / 2, cy = y + (rh - d) / 2;
      if (v) s.addShape(S.OVAL, { x: cx, y: cy, w: d, h: d, fill: { color: last ? C.accent5 : C.accent1 }, line: { type: "none" }, objectName: nm("Covered") });
      else s.addShape(S.OVAL, { x: cx, y: cy, w: d, h: d, fill: { color: C.background1 }, line: { color: C.accent4, width: 1.5 }, objectName: nm("Not covered") });
    });
  });
  const ny = TOP + hh + 0.1 + 4 * (rh + rg) + 0.12;
  darkNote(s, rx, ny, rw, BOTTOM - ny, "The data gap:", "no existing source gives facility and direction at many sites. This project builds that dataset from cheap still cameras.", 14);
  s.addNotes("Cities spend heavily on bike lanes but rarely measure where cyclists ride or which way they go, and wrong-way riding is a leading crash factor. My two questions: do cyclists use the facilities that are there, and does more bike lane use go with less wrong-way riding? Both need the facility and direction of every cyclist, at many locations. The table shows what existing data give: counts cover many sites but only volumes, video covers one street at a time, and GPS cannot tell the bike lane from the sidewalk. No source gives both, so this project builds that dataset from cheap still cameras.");
}
{
  const s = content("Input", "THE RAW DATA", "The raw data: what the cameras wrote to disk");
  const G = require("./img/raw_gallery.json");
  const gw = 8.4, cols = 4, gg = 0.1, tw = (gw - (cols - 1) * gg) / cols, th = imgH(tw, 960, 544);
  G.forEach((g, i) => {
    const x = M + (i % cols) * (tw + gg), y = TOP + Math.floor(i / cols) * (th + gg);
    s.addImage({ path: IMG(g.file), x, y, w: tw, h: th, altText: `Raw trail-camera frame from Loc ${g.loc}, ${g.dt}`, objectName: nm("Raw frame") });
    pill(s, `Loc ${g.loc}  ${g.dt.slice(5, 10).replace(":", "/")}`, x + 0.06, y + 0.06, 1.35, C.text1, null, 0.26);
  });
  const ty = TOP + 2 * (th + gg) + 0.1;
  text(s, "FIRST TABLE BUILT FROM THE RAW FILES: capture_index.csv", { x: M, y: ty, w: gw, h: 0.3, fontSize: 11, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  dataTable(s, ["img", "img_num", "ts (EXIF time)"], [["IM_21654.JPG", "21654", "2023-03-27 15:54:23"], ["IM_21655.JPG", "21655", "2023-03-27 15:54:26"], ["IM_24976.JPG", "24976", "2023-03-28 09:13:46"], ["IM_24977.JPG", "24977", "2023-03-28 09:13:49"]], { x: M, y: ty + 0.34, w: gw, colW: [2.8, 2.0, gw - 4.8], rowH: 0.27, fontSize: 11, align: ["left", "right", "left"] });
  source(s, "Eight cameras, one reference frame each, as written by the camera. Table rows: Loc 04, times as stamped on the images.");
  const rx = M + gw + 0.3, rw = CW - gw - 0.3;
  card(s, rx, TOP, rw, CH - 0.35, C.text1);
  text(s, "The raw archive", { x: rx + 0.25, y: TOP + 0.15, w: rw - 0.5, h: 0.4, fontSize: 16, bold: true, color: C.accent5, valign: "middle" });
  const facts = [["29", "deployments at 25 locations; 19 analyzed"], [RO.fmt(RO.TOTALS.img), "JPEG images in the analyzed set"], ["1920 " + TIMES + " 1088", "pixels, about 0.5 MB, one EXIF time each"], ["2", "stills per motion trigger"], ["0", "labels, IDs or tracks: everything else is built"]];
  facts.forEach((f, i) => {
    const y = TOP + 0.65 + i * 0.72;
    text(s, [{ text: f[0], options: { bold: true, fontSize: 20, color: C.background1, breakLine: true } }, { text: f[1], options: { fontSize: 12, color: C.background2 } }], { x: rx + 0.25, y, w: rw - 0.5, h: 0.68, valign: "top" });
  });
  s.addNotes("This is the raw data as the cameras wrote it: one frame from eight cameras. Each file is a JPEG, 1920 by 1088 pixels, with a time in its header. The 19 deployments I analyse hold 5,094 images. The raw data have no labels, no IDs and no tracks; everything else is built. The first table I build is an index: one row per image, with its file name and time.");
}
{
  const s = content("Input", "THE RAW DATA", "Raw metadata: what one file carries");
  const m = META.raw_loc17;
  const iw = 7.4, ih = imgH(iw, 1920, 1088);
  s.addImage({ path: IMG("raw_loc17.jpg"), x: M, y: TOP, w: iw, h: ih, altText: "Raw trail-camera image of a residential street with a bike lane, with the camera status bar along the bottom", objectName: "Raw capture" });
  text(s, "The status bar is burned into the pixels: moon phase, battery, date and time, temperature, camera model.", { x: M, y: TOP + ih + 0.12, w: iw, h: 0.5, fontSize: 13, color: C.text2 });
  const rx = M + iw + 0.35, rw = CW - iw - 0.35;
  text(s, "EXIF METADATA OF THIS FILE", { x: rx, y: TOP, w: rw, h: 0.3, fontSize: 12, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  const exp = "1/" + Math.round(1 / m.exposure) + " s";
  const rows = [["Make", m.make], ["Model", m.model], ["Firmware", m.fw.replace("DSPVER:", "")], ["Taken", m.dt], ["Size", `${m.w} ${TIMES} ${m.h} px`], ["Exposure", `${exp}, f/${m.fnum}, ISO ${m.iso}`], ["File size", Math.round(m.bytes / 1024) + " KB"]];
  dataTable(s, ["Field", "Value"], rows, { x: rx, y: TOP + 0.38, w: rw, colW: [1.35, rw - 1.35], rowH: 0.36, fontSize: 13, align: ["left", "left"] });
  const y2 = TOP + 0.38 + 0.36 * 8 + 0.25;
  darkNote(s, rx, y2, rw, BOTTOM - y2, "What I use:", "the pixels and the time. Nothing else.", 15);
  s.addNotes("Here is one raw file up close. Next to the pixels, each JPEG carries metadata in its EXIF header: the camera model, the time it was taken, the image size and the exposure. The camera also burns a status bar into the pixels: moon phase, battery, date, time and temperature. Of all of this, I use only two things: the pixels and the time. Everything else in the project is built from them.");
}
{
  const s = content("Intro", "PROJECT SETTING", "Where the data come from: 19 cameras in Tempe");
  const mw = 7.2, mh = mw / (1264 / 661);
  s.addImage({ path: IMG("map.jpg"), x: M, y: TOP, w: mw, h: mh, altText: "OpenStreetMap of Tempe, Arizona, with the camera locations marked. Blue markers are analyzed deployments, grey markers are set aside", objectName: "Camera location map" });
  const pins = [["11", 0.329, 0.240, "raw_11.jpg", "21 Mar 2023"], ["10", 0.504, 0.504, "raw_10.jpg", "1 Apr 2023"], ["23", 0.645, 0.698, "raw_23.jpg", "26 Mar 2023"], ["17", 0.381, 0.966, "raw_17.jpg", "4 Apr 2023"]];
  const bd = 0.3;
  pins.forEach((p, i) => {
    const px = M + p[1] * mw, py = TOP + p[2] * mh;
    s.addShape(S.OVAL, { x: px - 0.1 - bd, y: py - bd / 2, w: bd, h: bd, fill: { color: C.accent5 }, line: { color: C.text1, width: 1 }, objectName: nm("Map badge") });
    text(s, String(i + 1), { x: px - 0.1 - bd, y: py - bd / 2, w: bd, h: bd, fontSize: 12, bold: true, color: C.text1, align: "center", valign: "middle", margin: 0 });
  });
  text(s, "Map: OpenStreetMap, camera locations marked by me. Blue: analyzed. Grey: set aside. Numbers: the photos on the right.", { x: M, y: TOP + mh + 0.04, w: mw, h: 0.26, fontSize: 10, color: C.text2, valign: "middle" });
  const fy = TOP + mh + 0.36, fh = BOTTOM - fy, gap = 0.4, fw = (mw - 2 * gap) / 3;
  [["29", "deployments at 25 locations"], ["10", "set aside"], ["19", "analyzed, at 17 locations"]].forEach((f, i) => {
    const x = M + i * (fw + gap), last = i === 2;
    card(s, x, fy, fw, fh, last ? C.accent1 : C.background2);
    text(s, f[0], { x: x + 0.12, y: fy, w: 0.6, h: fh, fontSize: 22, bold: true, color: last ? C.background1 : C.text1, valign: "middle" });
    text(s, f[1], { x: x + 0.74, y: fy + 0.02, w: fw - 0.82, h: fh - 0.04, fontSize: 12, color: last ? C.background1 : C.text2, valign: "middle" });
    if (i < 2) chevron(s, x + fw + (gap - 0.22) / 2, fy + fh / 2 - 0.18);
  });
  const rx = M + mw + 0.3, rw = CW - mw - 0.3, g = 0.15, pw = (rw - g) / 2, ph = pw * 544 / 960, cellH = ph + 0.32;
  pins.forEach((p, i) => {
    const x = rx + (i % 2) * (pw + g), y = TOP + Math.floor(i / 2) * (cellH + g);
    s.addImage({ path: IMG(p[3]), x, y, w: pw, h: ph, altText: `Raw camera still at Loc ${p[0]}, ${p[4]}`, objectName: nm("Location photo") });
    s.addShape(S.OVAL, { x: x + 0.06, y: y + 0.06, w: bd, h: bd, fill: { color: C.accent5 }, line: { color: C.text1, width: 1 }, objectName: nm("Photo badge") });
    text(s, String(i + 1), { x: x + 0.06, y: y + 0.06, w: bd, h: bd, fontSize: 12, bold: true, color: C.text1, align: "center", valign: "middle", margin: 0 });
    text(s, [{ text: "Loc " + p[0], options: { bold: true, color: C.text1 } }, { text: "   " + p[4], options: { color: C.text2 } }], { x, y: y + ph + 0.02, w: pw, h: 0.28, fontSize: 11, valign: "middle", margin: 0 });
  });
  const dy = TOP + 2 * (cellH + g), dh = BOTTOM - dy;
  darkNote(s, rx, dy, rw, dh, "Jan" + NDASH + "Apr 2023, day and night.", "10 deployments set aside: 6 face a street crossing, 3 could not be annotated reliably, 1 had no usable captures.", 12);
  s.addNotes("The data come from motion-triggered trail cameras that an Arizona State University project placed at 25 locations in Tempe, from January to April 2023. Some cameras were moved, which gives 29 deployments. I set ten aside: six face a street crossing, where direction is not defined, three could not be annotated, and one has no usable photos. That leaves 19 deployments at 17 locations, the blue markers.");
}
{
  const s = content("Intro", "PROJECT SETTING", "The 10 deployments set aside, and why");
  const pw = 2.68, ph = pw * 544 / 960, gx = (CW - 4 * pw) / 3, hh = 0.36, cap = 0.26;
  const rowH = hh + 0.06 + ph + cap, y2 = BOTTOM - rowH;
  const rows = [
    [TOP, [["05", "excl_05.jpg"], ["05-2", "excl_05-2.jpg"], ["07", "excl_07.jpg"], ["07-2", "excl_07-2.jpg"]]],
    [y2, [["01", "excl_01.jpg"], ["20", "excl_20.jpg"], ["22", "excl_22.jpg"], ["14", "excl_14.jpg"]]],
  ];
  const head = (x, y, w, t, b, fill) => {
    card(s, x, y, w, hh, fill);
    text(s, [{ text: t, options: { bold: true, color: C.background1 } }, { text: b, options: { color: C.background2 } }], { x: x + 0.12, y, w: w - 0.24, h: hh, fontSize: 12, valign: "middle", margin: 0 });
  };
  head(M, TOP, CW, "Street crossing (6):  ", "riders mostly cross the street, so with or against traffic is undefined. Loc 03 and 09 not shown.", C.accent3);
  head(M, y2, 3 * pw + 2 * gx, "No reliable street map (3):  ", "the facilities could not be annotated reliably.", C.text2);
  head(M + 3 * (pw + gx), y2, pw, "No usable captures (1)", "", C.text1);
  rows.forEach(([y, ps]) => ps.forEach((p, i) => {
    const x = M + i * (pw + gx), yy = y + hh + 0.06;
    s.addImage({ path: IMG(p[1]), x, y: yy, w: pw, h: ph, altText: `Reference camera view at Loc ${p[0]}, a deployment set aside`, objectName: nm("Excluded view") });
    text(s, "Loc " + p[0], { x, y: yy + ph, w: pw, h: cap, fontSize: 11, bold: true, color: C.text1, valign: "middle", margin: 0 });
  }));
  s.addNotes("Ten deployments were set aside, and each one has a written reason. Six, like these four, mostly show people crossing the street. For a crossing, with or against traffic has no meaning, so the direction column cannot be filled. Three could not be annotated reliably, so there was no trustworthy street map to join. And one camera produced no usable photos. In data terms, dropping rows is a decision: it is written down with its reason, not done silently.");
}
{
  const s = content("Intro", "THE ANNOTATION LAYER", "What is an ROI? A map on each camera view");
  const iw = 7.3, ih = iw * 1088 / 1920;
  s.addImage({ path: IMG("roi.jpg"), x: M, y: TOP, w: iw, h: ih, altText: "Camera view at Loc 04 with the ROI drawn on it: sidewalk in blue, bike lane in green, travel lane in red, and a black arrow for the direction of traffic", objectName: "ROI example" });
  [["Sidewalk", 0.13, 0.80, C.accent2], ["Bike lane", 0.40, 0.84, C.accent1], ["Travel lane", 0.70, 0.70, C.accent3], ["Traffic direction", 0.20, 0.43, C.text1]].forEach((p) => {
    const w = p[0].length > 12 ? 1.75 : 1.25;
    pill(s, p[0], M + p[1] * iw, TOP + p[2] * ih, w, p[3], null, 0.32);
  });
  text(s, "Loc 04, drawn once on the camera's own view. 19 cameras, 19 maps.", { x: M, y: TOP + ih + 0.06, w: iw, h: 0.28, fontSize: 11, color: C.text2, valign: "middle" });
  const rx = M + iw + 0.3, rw = CW - iw - 0.3, h1 = 1.55;
  card(s, rx, TOP, rw, h1);
  text(s, [{ text: "ROI = region of interest", options: { bold: true, fontSize: 15, breakLine: true } }, { text: "Three shapes mark where the sidewalk, bike lane and travel lane are in the picture. One arrow marks which way traffic goes, set from moving cars.", options: { fontSize: 12, color: C.text2 } }], { x: rx + 0.2, y: TOP + 0.06, w: rw - 0.4, h: h1 - 0.12, valign: "middle", paraSpaceAfter: 3 });
  const y2 = TOP + h1 + 0.18, h2 = 1.95;
  card(s, rx, y2, rw, h2, C.text1);
  const code = ['loc_04.json', '{ "location_id": "loc_04",', '  "rois": {', '    "sidewalk":  13 points,', '    "bike_lane": 10 points,', '    "roadway":   10 points },', '  "flow": arrow (525,587) to (1357,873) }'];
  text(s, code.map((l, i) => ({ text: l, options: { breakLine: i < code.length - 1, color: i === 0 ? C.accent5 : C.background1, bold: i === 0 } })), { x: rx + 0.2, y: y2 + 0.08, w: rw - 0.4, h: h2 - 0.16, fontSize: 11, fontFace: "Courier New", valign: "middle" });
  const y3 = y2 + h2 + 0.18;
  card(s, rx, y3, rw, BOTTOM - y3);
  text(s, [{ text: "Why: ", options: { bold: true, color: C.accent1 } }, { text: "a computer sees only pixels. The ROI turns a pixel into a place, and a movement into with or against traffic.", options: { color: C.text1 } }], { x: rx + 0.2, y: y3 + 0.04, w: rw - 0.4, h: BOTTOM - y3 - 0.08, fontSize: 12, valign: "middle" });
  s.addNotes("Before the workflow, one more thing I made by hand: the ROI, or region of interest. For each camera I drew three shapes on its own view: where the sidewalk is, in blue, the bike lane, in green, and the travel lane, in red. The black arrow is the direction of traffic, which I set by watching the cars. The file behind it is small: a list of points for each shape and two points for the arrow. Why do we need it? A computer only sees pixels. This map is what turns a pixel into a place, and a movement into with or against traffic.");
}
{
  const s = content("Intro", "ROADMAP", "Workflow: seven steps, in the order of this talk");
  const steps = [
    ["INPUT", "Index the raw stills and their EXIF time.", "capture_index.csv", "an image"],
    ["DETECT", "Find bicycles in every image.", "detections_raw.csv", "a box"],
    ["CLEAN", "Check clocks; remove parked bikes, duplicates, false positives.", "detections_riders.csv", "a clean box"],
    ["STRUCTURE", "Link boxes into riders; join the ROI map for facility and direction.", "riders.csv", "a rider event"],
    ["OUTPUT", "Group rider events by camera.", "all_locations_summary.csv", "a camera"],
    ["CHECK", "Join to the hand count on the camera key and compare.", "summary + hand count", "a camera"],
    ["INSIGHT", "Shares and rates by facility and location.", "findings", ""],
  ];
  const gap = 0.08, y0 = TOP + 0.34, rh = (BOTTOM - y0 - 6 * gap) / 7;
  text(s, "STEP", { x: M + 0.1, y: TOP, w: 2.4, h: 0.28, fontSize: 11, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  text(s, "WHAT HAPPENS", { x: M + 2.75, y: TOP, w: 6, h: 0.28, fontSize: 11, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  text(s, "TABLE OUT", { x: M + CW - 5.0, y: TOP, w: 3.0, h: 0.28, fontSize: 11, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  text(s, "ONE ROW IS", { x: M + CW - 1.85, y: TOP, w: 1.75, h: 0.28, fontSize: 11, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  steps.forEach((st, i) => {
    const y = y0 + i * (rh + gap), out = false;
    card(s, M, y, CW, rh, out ? C.text1 : C.background2);
    badge(s, i + 1, M + 0.15, y + (rh - 0.42) / 2, 0.42, out ? C.accent1 : C.text1);
    text(s, st[0], { x: M + 0.75, y, w: 1.9, h: rh, fontSize: 15, bold: true, color: out ? C.background1 : C.text1, valign: "middle", charSpacing: 1 });
    text(s, st[1], { x: M + 2.75, y, w: CW - 7.9, h: rh, fontSize: 13, color: out ? C.background2 : C.text2, valign: "middle" });
    text(s, st[2], { x: M + CW - 5.0, y, w: 3.05, h: rh, fontSize: 12, bold: true, color: out ? C.accent5 : C.accent6, valign: "middle", fontFace: /\.csv$/.test(st[2]) ? "Courier New" : undefined });
    text(s, st[3], { x: M + CW - 1.85, y, w: 1.75, h: rh, fontSize: 13, bold: true, valign: "middle" });
  });
  s.addNotes("This is the workflow, and the order of the talk. Each step takes a table in and gives a table out, and the last column says what one row is: an image, a box, a rider event, a camera. That change of unit is the data structure of this project. The step we are in is highlighted at the top of each slide.");
}
{
  const s = content("Intro", "THE WORKFLOW ON ONE RIDER", "Follow one rider: from photo to a row of data");
  const gap = 0.3, pw = (CW - 4 * gap) / 5, ph = 3.75, iw = pw - 0.24;
  const panels = [
    ["Find the bicycle", "2 DETECT", "roi_zoom_raw.jpg", 840, 456, "A detector draws a box around it. So far it is only pixel coordinates.", "box = 252,547,331,713"],
    ["Which part of the street?", "4 STRUCTURE", "roi_zoom_join.jpg", 840, 456, "Lay the street map over it: all 5 points under the box are on the sidewalk.", "facility = sidewalk"],
    ["Same person?", "4 STRUCTURE", "r86_pair.jpg", 850, 340, "Two photos 3 s apart (15:54:23, 15:54:26), same clothing colours: one rider.", "rider_id = 86"],
    ["Which way?", "4 STRUCTURE", "r86_arrows.jpg", 1050, 535, "Pink: the rider's movement. Orange: the traffic direction. Opposite ways: wrong-way.", "direction = against"],
  ];
  panels.forEach((p, i) => {
    const x = M + i * (pw + gap);
    card(s, x, TOP, pw, ph);
    badge(s, i + 1, x + 0.12, TOP + 0.12, 0.38, C.text1);
    text(s, p[0], { x: x + 0.58, y: TOP + 0.1, w: pw - 0.66, h: 0.42, fontSize: 13, bold: true, valign: "middle" });
    text(s, p[1], { x: x + 0.12, y: TOP + 0.56, w: pw - 0.24, h: 0.24, fontSize: 10, bold: true, color: C.accent1, charSpacing: 1, valign: "middle" });
    s.addImage({ path: IMG(p[2]), x: x + 0.12, y: TOP + 0.86, w: iw, h: imgH(iw, p[3], p[4]), altText: p[5], objectName: nm("Journey image") });
    text(s, p[5], { x: x + 0.12, y: TOP + 2.08, w: pw - 0.24, h: 1.0, fontSize: 12, color: C.text2, valign: "top" });
    s.addShape(S.RECTANGLE, { x: x + 0.12, y: TOP + ph - 0.62, w: pw - 0.24, h: 0.5, fill: { color: C.background1 }, line: { color: C.accent1, width: 1 }, objectName: nm("Adds chip") });
    text(s, [{ text: "ADDS TO THE ROW", options: { fontSize: 8, bold: true, color: C.accent1, charSpacing: 1, breakLine: true } }, { text: p[6], options: { fontSize: 10, fontFace: "Courier New", bold: true, color: C.text1 } }], { x: x + 0.18, y: TOP + ph - 0.6, w: pw - 0.36, h: 0.46, valign: "middle", margin: 0 });
    chevron(s, x + pw + (gap - 0.22) / 2, TOP + 1.3);
  });
  const x5 = M + 4 * (pw + gap);
  card(s, x5, TOP, pw, ph, C.text1);
  badge(s, 5, x5 + 0.12, TOP + 0.12, 0.38, C.accent1);
  text(s, "One row of data", { x: x5 + 0.58, y: TOP + 0.1, w: pw - 0.66, h: 0.42, fontSize: 13, bold: true, color: C.background1, valign: "middle" });
  text(s, "riders.csv", { x: x5 + 0.12, y: TOP + 0.56, w: pw - 0.24, h: 0.24, fontSize: 10, bold: true, color: C.accent5, fontFace: "Courier New", valign: "middle" });
  const kv = [["rider_id", "86"], ["facility", "sidewalk"], ["time apart", "3.0 s"], ["moved", "501 px"], ["direction", "against"], ["wrong_way", "True"]];
  kv.forEach((r, j) => {
    const y = TOP + 0.95 + j * 0.42;
    text(s, r[0], { x: x5 + 0.12, y, w: 1.1, h: 0.36, fontSize: 10, color: C.background2, fontFace: "Courier New", valign: "middle", margin: 0 });
    text(s, r[1], { x: x5 + 1.2, y, w: pw - 1.28, h: 0.36, fontSize: 12, bold: true, color: j === 5 ? C.accent5 : C.background1, valign: "middle", margin: 0 });
  });
  const by = TOP + ph + 0.2;
  darkNote(s, M, by, CW, BOTTOM - by, "The same steps, for every rider:", `${RO.fmt(RO.TOTALS.ev)} rows like this one, from ${RO.fmt(RO.TOTALS.img)} photos at 19 cameras. Real images from Loc 04; the box and arrows are drawn by the pipeline.`, 14);
  s.addNotes("Here is the workflow on one real rider at location 4. One: the detector draws a box around the bicycle, which is only pixel coordinates. Two: my street map laid over the photo puts all five points under the box on the sidewalk. Three: a second photo three seconds later shows the same clothes, so it is one rider. Four: the rider moves in pink, traffic flows in orange, opposite ways, so this is wrong-way riding. Five: all of that becomes one row of data. The pipeline does this for every rider: 1,823 rows from 5,094 photos.");
}
{
  const s = content("Clean", "CLEAN", "Raw to clean: what is removed, and why");
  const stg = RO.deckData("stage_counts_new.csv");
  const sum = (k) => (stg ? RO.fmt(stg.reduce((a, r) => a + +r[k], 0)) : null);
  const steps = [
    ["Out-of-window images", "Taken outside the study period.", "dropped before detection", "files deleted from the archive", "29 images at Loc 08", "remove"],
    ["Duplicate boxes", "Two boxes on one bicycle would count it twice.", "overlap > 70%, or 60% contained", "rule, applied the same everywhere", null, "remove"],
    ["Parked bicycles", "A motion camera re-shoots a parked bike every time someone passes.", "same spot, " + GE + " 6 captures over " + GE + " 5 min, in most photos", "stationary_objects.csv", stg ? sum("stationary") + " boxes" : null, "remove"],
    ["Fixed false positives", "Night infrared turned tree leaves into a bicycle at Loc 10.", "zone confirmed by eye", "excluded_zone_dets.csv", (stg ? sum("excluded_zone") : "56") + " boxes", "remove"],
    ["Missed second still", "The rider was found in one still of a pair but not the other.", "re-detect at 0.05; keep only if position and colour match", "second_pass_dets.csv", stg ? sum("second_pass_added") + " boxes" : null, "add"],
  ];
  const gap = 0.22, cw = (CW - 4 * gap) / 5, ch = 3.55;
  steps.forEach((st, i) => {
    const x = M + i * (cw + gap), add = st[5] === "add";
    card(s, x, TOP, cw, ch);
    pill(s, add ? "+ ADD BACK" : String.fromCharCode(8722) + " REMOVE", x + 0.15, TOP + 0.15, 1.45, add ? C.accent1 : C.accent3, null, 0.32);
    text(s, st[0], { x: x + 0.15, y: TOP + 0.55, w: cw - 0.3, h: 0.62, fontSize: 15, bold: true, valign: "middle" });
    text(s, [{ text: "Why  ", options: { bold: true } }, { text: st[1], options: { color: C.text2 } }], { x: x + 0.15, y: TOP + 1.2, w: cw - 0.3, h: 0.95, fontSize: 12 });
    text(s, [{ text: "Rule  ", options: { bold: true } }, { text: st[2], options: { color: C.text2 } }], { x: x + 0.15, y: TOP + 2.15, w: cw - 0.3, h: 0.68, fontSize: 12 });
    text(s, st[4] || st[3], { x: x + 0.15, y: TOP + ch - 0.6, w: cw - 0.3, h: 0.45, fontSize: st[4] ? 16 : 10, bold: !!st[4], color: st[4] ? (add ? C.accent1 : C.accent3) : C.text2, valign: "middle", fontFace: st[4] ? undefined : "Courier New" });
    if (i < 4) chevron(s, x + cw + (gap - 0.22) / 2 + 0.0, TOP + ch / 2 - 0.18);
  });
  const y2 = TOP + ch + 0.3;
  card(s, M, y2, CW, BOTTOM - y2, C.text1);
  text(s, [{ text: "Result  ", options: { bold: true, color: C.accent5 } }, { text: "detections_riders.csv: clean bicycle boxes. ", options: { color: C.background1, bold: true } }, { text: "Every removed or added box is a row in an audit file, so any cleaning decision can be re-checked.", options: { color: C.background2 } }], { x: M + 0.3, y: y2, w: CW - 0.6, h: BOTTOM - y2, fontSize: 15, valign: "middle" });
  s.addNotes("Cleaning works on the box table, in order, and every step has a reason and an audit file. Images outside the study window go first, 29 at location 8. Then duplicate boxes on one bicycle. Then parked bicycles, which a motion camera photographs again whenever someone walks past. Then fixed false positives, like tree leaves at night at location 10, 56 boxes. One step adds rows back: a rider found in one still of a pair is searched for again in the other. The result is the clean box table.");
}
{
  const s = content("Structure", "STRUCTURE", "The ROI join: how a box gets its facility");
  const G = require("./img/roi_annot.json"), [IW, IH] = G.img;
  const iw = 7.6, ih = imgH(iw, IW, IH), ix = M, iy = TOP;
  s.addImage({ path: IMG("roi_annot.jpg"), x: ix, y: iy, w: iw, h: ih, altText: "Loc 04 camera view with the sidewalk, bike lane and travel lane polygons, the traffic flow arrow, and a cyclist on the sidewalk with a detection box and five points along its bottom edge", objectName: "Annotated ROI view" });
  const zw = 2.6, zh = imgH(zw, G.inset_size[0], G.inset_size[1]), zx = ix + 0.1, zy = iy + 0.1;
  s.addImage({ path: IMG("roi_inset.jpg"), x: zx, y: zy, w: zw, h: zh, altText: "Close-up of the cyclist: the body overlaps the bike lane and road polygons while the wheels are on the sidewalk", objectName: "ROI zoom" });
  s.addShape(S.RECTANGLE, { x: zx, y: zy, w: zw, h: zh, fill: { type: "none" }, line: { color: H.lt1, width: 2 }, objectName: "Zoom frame" });
  pill(s, "ZOOM", zx + 0.08, zy + 0.08, 0.7, C.text1, null, 0.26);
  const rx = ix + iw + 0.3, rw = M + CW - rx, sg = 0.15, sh = (ih - 2 * sg) / 3;
  [["Use the bottom of the box", "The wheels touch the ground. The body overlaps the lanes behind it, so it would mislead."],
   ["Look up 5 points in the ROI", "Each point takes the label of the shape it falls in."],
   ["The majority wins", "Here 5 of 5 points are on the sidewalk."]].forEach((t, i) => {
    const y = iy + i * (sh + sg);
    card(s, rx, y, rw, sh);
    badge(s, i + 1, rx + 0.15, y + 0.15, 0.38, C.accent1);
    text(s, [{ text: t[0], options: { bold: true, fontSize: 15, breakLine: true } }, { text: t[1], options: { fontSize: 13, color: C.text2 } }], { x: rx + 0.65, y: y + 0.08, w: rw - 0.8, h: sh - 0.16, valign: "middle", paraSpaceAfter: 3 });
  });
  const by = iy + ih + 0.18, J = JOIN.R86_second.box;
  darkNote(s, M, by, CW, BOTTOM - by, "Result:", `box (${J[0]}, ${J[1]})${NDASH}(${J[2]}, ${J[3]}) px  ${String.fromCharCode(8594)}  facility = sidewalk. A map adds a column to the table: a spatial join.`, 15);
  s.addNotes("Now the ROI is used. The detector only gives a box in pixels. I take the bottom edge of the box, because that is where the wheels touch the ground; the body overlaps the lanes behind the rider and would mislead. Five points on that edge look up the ROI, and the majority wins. Here all five are on the sidewalk, so this row gets facility equals sidewalk. In data terms, a map adds a column to the table: a spatial join.");
}
{
  const s = content("Output", "OUTPUT", "Data model: six tables, their units and keys");
  const T = RO.TOTALS;
  const top = [
    ["capture_index.csv", "an image", "location, img", RO.fmt(T.img) + " rows", "raw_17.jpg"],
    ["detections_riders.csv", "a clean bicycle box", "location, img, box", "rider_id links up", "roi_zoom_raw.jpg"],
    ["riders.csv", "a rider event", "location, rider_id", RO.fmt(T.ev) + " rows", "r86_pair.jpg"],
    ["all_locations_summary.csv", "a camera", "location", "19 rows", "roi.jpg"],
  ];
  const gap = 0.62, bw = (CW - 3 * gap) / 4, y = TOP;
  const boxAt = (b, x, yy, fill, dark, bh) => {
    card(s, x, yy, bw, bh, fill);
    let o = 0.1;
    if (b[4]) { s.addImage({ path: IMG(b[4]), x: x + 0.12, y: yy + 0.12, w: bw - 0.24, h: 0.75, sizing: { type: "cover", w: bw - 0.24, h: 0.75 }, altText: "Example of one row: " + b[1], objectName: nm("Row example") }); o = 0.95; }
    text(s, b[0].replace(/_/g, "_\u200B"), { x: x + 0.15, y: yy + o, w: bw - 0.3, h: 0.42, fontSize: 12, bold: true, fontFace: "Courier New", color: dark ? C.accent5 : C.accent6, valign: "middle" });
    text(s, [{ text: "one row = ", options: { color: dark ? C.background2 : C.text2 } }, { text: b[1], options: { bold: true, color: dark ? C.background1 : C.text1 } }], { x: x + 0.15, y: yy + o + 0.43, w: bw - 0.3, h: 0.32, fontSize: 13, valign: "middle" });
    text(s, [{ text: "key  ", options: { color: dark ? C.background2 : C.text2 } }, { text: b[2], options: { fontFace: "Courier New", color: dark ? C.background1 : C.text1 } }], { x: x + 0.15, y: yy + o + 0.76, w: bw - 0.3, h: 0.3, fontSize: 12, valign: "middle" });
    text(s, b[3], { x: x + 0.15, y: yy + bh - 0.38, w: bw - 0.3, h: 0.3, fontSize: 13, bold: true, color: dark ? C.background1 : C.accent1, valign: "middle" });
  };
  const bh = 2.5;
  top.forEach((b, i) => {
    const x = M + i * (bw + gap);
    boxAt(b, x, y, i === 3 ? C.text1 : C.background2, i === 3, bh);
    if (i < 3) {
      s.addShape(S.LINE, { x: x + bw + 0.05, y: y + bh / 2, w: gap - 0.1, h: 0, line: { color: H.dk2, width: 1.5, endArrowType: "triangle" }, objectName: nm("Relation") });
      text(s, ["1 : N", "N : 1", "N : 1"][i], { x: x + bw, y: y + bh / 2 - 0.42, w: gap, h: 0.3, fontSize: 12, bold: true, color: C.text2, align: "center", valign: "middle" });
    }
  });
  const y2 = y + bh + 0.5, sx = M + 3 * (bw + gap), bh2 = BOTTOM - y2;
  const side = [
    ["loc_XX.json (ROI)", "a camera's street map", "location_id", "19 files", M + 2 * (bw + gap), "joined in for facility and direction"],
    ["manual_counts_new.csv", "a camera", "loc = \"04\"", "19 rows", sx, "joined 1 : 1 to check the output"],
  ];
  side.forEach((b) => {
    boxAt(b.slice(0, 4), b[4], y2, C.background2, false, bh2);
    s.addShape(S.LINE, { x: b[4] + bw / 2, y: y + bh + 0.05, w: 0, h: 0.4, line: { color: H.dk2, width: 1.5, dashType: "dash", beginArrowType: "triangle" }, objectName: nm("Join") });
    text(s, b[5], { x: b[4] + bw / 2 + 0.08, y: y + bh + 0.04, w: bw / 2 + gap - 0.1, h: 0.44, fontSize: 11, color: C.text2, valign: "middle" });
  });
  card(s, M, y2, 2 * bw + gap, bh2, C.background2);
  text(s, [
    { text: "How to read it", options: { bold: true, fontSize: 14, breakLine: true } },
    { text: "Each arrow is a grouping: many boxes per image, many boxes per rider, many riders per camera. The dashed tables join on the camera. ", options: { fontSize: 12, color: C.text2 } },
    { text: "location", options: { fontSize: 12, fontFace: "Courier New", bold: true } },
    { text: " comes from the folder name, not from the files.", options: { fontSize: 12, color: C.text2 } },
  ], { x: M + 0.25, y: y2 + 0.06, w: 2 * bw + gap - 0.5, h: bh2 - 0.12, valign: "middle", paraSpaceAfter: 2 });
  s.addNotes("This is the data model: six tables, each with a unit and a key. The top chain goes from fine to coarse: 5,094 images, then bicycle boxes, then 1,823 rider events, then 19 cameras. The pictures show what one row of each looks like. Two side tables join on the camera: the street map and my hand count. The location is not in the raw files; it comes from the folder name, so I add it before stacking anything.");
}
{
  const s = content("Output", "OUTPUT", "Table contract: riders.csv");
  const lw = 7.7;
  card(s, M, TOP, lw, 1.05);
  text(s, [{ text: "Unit of observation  ", options: { bold: true } }, { text: "one rider event: one cyclist passing one camera view once. Not a trip, a person or a road segment.", options: { color: C.text2 } }], { x: M + 0.2, y: TOP, w: lw - 0.4, h: 1.05, fontSize: 14, valign: "middle" });
  card(s, M, TOP + 1.2, lw, 1.05);
  text(s, [{ text: "Key  ", options: { bold: true } }, { text: "(location, rider_id)", options: { fontFace: "Courier New", bold: true } }, { text: "  rider_id repeats across cameras. Check: no duplicates, and rows per camera equal the summary's ", options: { color: C.text2 } }, { text: "riders", options: { fontFace: "Courier New" } }, { text: " column (220 for loc_04).", options: { color: C.text2 } }], { x: M + 0.2, y: TOP + 1.2, w: lw - 0.4, h: 1.05, fontSize: 14, valign: "middle" });
  const rows = [
    ["dominant_space", "category", "No: count shares"],
    ["direction_displacement", "category", "No"],
    ["wrong_way_displacement", "nullable bool", "Yes, non-null only"],
    ["dwell_s", "float, s", "Median, skip NaN"],
    ["disp_px", "float, px", "No: px differ by camera"],
    ["cos_to_flow", "float, −1 to 1", "No"],
  ];
  dataTable(s, ["column", "dtype", "safe to average?"], rows, { x: M, y: TOP + 2.4, w: lw, colW: [3.0, 1.9, 2.8], rowH: (BOTTOM - TOP - 2.4) / 7, fontSize: 12, align: ["left", "left", "left"] });
  const rx = M + lw + 0.35, rw = CW - lw - 0.35;
  card(s, rx, TOP, rw, CH, C.text1);
  text(s, "Missing-value rules", { x: rx + 0.25, y: TOP + 0.15, w: rw - 0.5, h: 0.4, fontSize: 16, bold: true, color: C.accent5, valign: "middle" });
  bullets(s, [
    "No measured direction is the string \"unknown\", not NaN.",
    "wrong_way is empty for unknown and for crossing. Rate = against / (along + against). Never fill with False.",
    "dominant_space \"unknown\": no box inside any polygon. Count it, keep it out of shares.",
    "dwell_s is NaN with fewer than two timed boxes.",
    "orientation is always empty: drop it.",
  ], { x: rx + 0.25, y: TOP + 0.65, w: rw - 0.5, h: CH - 0.8, fontSize: 13, color: C.background1, paraSpaceAfter: 8 });
  s.addNotes("This is the contract for the main table, riders.csv. One row is one cyclist passing one camera once; the same person passing twice is two rows. The key is location plus rider id, because ids restart in every camera. The column table says what is safe to average: pixel distances are not, since a pixel means a different distance in every camera. And the missing-value rules matter: an unknown direction is the word unknown, and filling empty wrong-way flags with false would quietly lower the rate.");
}
{
  const s = content("Output", "OUTPUT", "Group by camera: what the pipeline produced");
  const T = RO.TOTALS;
  const steps = [[RO.fmt(T.img), "images processed"], [RO.fmt(T.ev), "rider events built"], [RO.fmt(T.dk), "events with a with-flow or wrong-way call"], [RO.fmt(T.ag), "wrong-way calls, every one confirmed by eye"]];
  const gap = 0.45, bw = (CW - 3 * gap) / 4, bh = 1.6;
  steps.forEach((st, i) => {
    const x = M + i * (bw + gap), last = i === 3;
    card(s, x, TOP, bw, bh, last ? C.accent1 : C.background2);
    text(s, st[0], { x: x + 0.15, y: TOP + 0.15, w: bw - 0.3, h: 0.7, fontSize: 32, bold: true, align: "center", valign: "middle", color: last ? C.background1 : C.text1 });
    text(s, st[1], { x: x + 0.2, y: TOP + 0.85, w: bw - 0.4, h: bh - 0.95, fontSize: 13, align: "center", color: last ? C.background1 : C.text2 });
    if (i < 3) chevron(s, x + bw + (gap - 0.22) / 2, TOP + bh / 2 - 0.18);
  });
  const cy = TOP + bh + 0.35, y1 = 6.3, chh = y1 - cy, cw2 = (CW - 0.3) / 2;
  const bars = [
    ["Main facility of each event", [["Bike lane", T.bl, C.accent1], ["Sidewalk", T.sw, C.accent2], ["Travel lane", T.rd, C.accent4]]],
    ["Direction of each event", [["With flow", T.al, C.accent1], ["Wrong-way", T.ag, C.accent3], ["Crossing", T.cr, C.text2], ["Unknown", T.unk, C.accent4]]],
  ];
  bars.forEach((b, i) => {
    const x = M + i * (cw2 + 0.3), bx = x + 0.25, bwid = cw2 - 0.5, by = cy + 0.62;
    card(s, x, cy, cw2, chh);
    text(s, b[0], { x: bx, y: cy + 0.15, w: bwid, h: 0.35, fontSize: 15, bold: true, valign: "middle" });
    const tot = b[1].reduce((a, v) => a + v[1], 0);
    let sx = bx;
    b[1].forEach((seg) => {
      const w = Math.max(0.03, (bwid * seg[1]) / tot);
      s.addShape(S.RECTANGLE, { x: sx, y: by, w: Math.max(0.03, w - 0.02), h: 0.42, fill: { color: seg[2] }, line: { type: "none" }, objectName: nm("Share segment") });
      sx += w;
    });
    b[1].forEach((seg, j) => {
      const lx = bx + (j % 2) * (bwid / 2), ly = by + 0.65 + Math.floor(j / 2) * 0.4;
      s.addShape(S.RECTANGLE, { x: lx, y: ly + 0.1, w: 0.18, h: 0.18, fill: { color: seg[2] }, line: { type: "none" }, objectName: nm("Legend key") });
      text(s, [{ text: seg[0] + "  ", options: { bold: true } }, { text: `${RO.fmt(seg[1])} (${RO.pctStr((100 * seg[1]) / tot)})`, options: { color: C.text2 } }], { x: lx + 0.28, y: ly, w: bwid / 2 - 0.3, h: 0.38, fontSize: 13, valign: "middle" });
    });
  });
  source(s, SRC, y1 + 0.05);
  s.addNotes(`Step five aggregates. Across the 19 deployments the pipeline processed ${RO.fmt(T.img)} images and built ${RO.fmt(T.ev)} rider events. ${T.dk} got a with-flow or wrong-way call, ${T.ag} of them wrong-way, and I checked all ${T.ag} by eye. By main facility, ${RO.fmt(T.bl)} events were in the bike lane, ${T.sw} on the sidewalk and ${T.rd} in the travel lane. The big grey block on the right is the events with no automated direction, mostly because the second still is missing from the raw data.`);
}
{
  const s = content("Check", "CHECK", "Join: one camera, four spellings");
  const lw = 6.3;
  text(s, "HOW EACH SOURCE WRITES THE SAME DEPLOYMENT", { x: M, y: TOP, w: lw, h: 0.3, fontSize: 11, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  dataTable(s, ["source", "writes"], [
    ["pipeline output", "loc_04"], ["hand count", "04"], ["raw reference photos", "Loc_4.jpg"], ["older ROI files", "loc_4-2.json"], ["a repositioned camera", "Loc_5-1.jpg  =  loc_05-2"],
  ], { x: M, y: TOP + 0.36, w: lw, colW: [2.8, lw - 2.8], rowH: 0.5, fontSize: 14, align: ["left", "left"] });
  const by = TOP + 0.36 + 0.5 * 6 + 0.25;
  darkNote(s, M, by, lw, BOTTOM - by, "Rule:", "loc_ + two digits + optional -2. Read IDs as text, so 04 never becomes 4.", 14);
  const rx = M + lw + 0.35, rw = CW - lw - 0.35;
  card(s, rx, TOP, rw, 2.15, C.text1);
  const code = ['m = pd.read_csv("manual_counts_new.csv",', '                dtype={"loc": str})', 'm["location"] = "loc_" + m["loc"]', 'j = summary.merge(m, on="location",', '        how="outer", indicator=True,', '        validate="1:1")'];
  text(s, code.map((l, i) => ({ text: l, options: { breakLine: i < code.length - 1 } })), { x: rx + 0.22, y: TOP + 0.15, w: rw - 0.44, h: 1.85, fontSize: 12, fontFace: "Courier New", color: C.background1, valign: "middle" });
  const half = (rw - 0.25) / 2, ty = TOP + 2.35, th = BOTTOM - ty;
  [["0", "rows match on the raw keys", C.accent3], ["19 / 19", "rows match after normalising, one to one", C.accent1]].forEach((t, i) => {
    const x = rx + i * (half + 0.25);
    card(s, x, ty, half, th);
    text(s, t[0], { x: x + 0.15, y: ty + 0.2, w: half - 0.3, h: 0.8, fontSize: 36, bold: true, color: t[2], align: "center", valign: "middle" });
    text(s, t[1], { x: x + 0.2, y: ty + 1.05, w: half - 0.4, h: th - 1.15, fontSize: 13, color: C.text2, align: "center" });
  });
  s.addNotes("To check the output I join it to my hand count, and that is where the classic merge failure shows up. The same deployment is written four ways: loc_04, 04, Loc_4, and one moved camera is 5-1 in one file and 05-2 in another. Joined on the raw keys, the tables match zero rows. After normalising to loc_, two digits and an optional suffix, read as text so 04 never becomes 4, all 19 rows match one to one.");
}
{
  const s = content("Check", "CHECK", "Check: the derived data against a full hand count");
  const rows = DATA.rows.slice().sort((a, b) => b.full - a.full);
  const cw = 6.9;
  s.addChart(pres.charts.BAR, [
    { name: "Hand count", labels: rows.map((r) => r.loc), values: rows.map((r) => r.full) },
    { name: "Pipeline", labels: rows.map((r) => r.loc), values: rows.map((r) => r.pipe) },
  ], {
    x: M, y: TOP, w: cw, h: CH - 0.4, barDir: "col", barGrouping: "clustered", barGapWidthPct: 60, chartColors: [H.dk1, H.accent1],
    showTitle: true, title: "Cycling events per camera deployment", titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: H.dk1,
    showLegend: true, legendPos: "t", legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: H.dk2,
    catAxisLabelFontFace: AX.fontFace, catAxisLabelColor: AX.color, catAxisLabelFontSize: AX.size,
    valAxisLabelFontFace: AX.fontFace, valAxisLabelColor: AX.color, valAxisLabelFontSize: AX.size,
    valGridLine: GRID, catGridLine: { style: "none" },
    altText: "Column chart comparing the hand count and the pipeline count at each of the 19 camera deployments", objectName: "Count validation chart",
  });
  source(s, "Ground truth: every capture reviewed by hand, 1,963 events (data/manual_counts_new.csv). It checks the output and never tunes it.");
  const ag = RO.agreement(DATA.rows);
  const rx = M + cw + 0.35, rw = CW - cw - 0.35, gap = 0.16, sh = (CH - 0.4 - 3 * gap) / 4;
  const items = [
    ["92.9%", "Counts", `1,823${NB}of${NB}1,963 events; r${NB}=${NB}0.99 across cameras`, C.text1],
    [ag.r.toFixed(2), "Facility shares", `correlation with the hand count; error about ${Math.round(ag.mae * 100)} points`, C.accent1],
    [`${ag.typeHits}/19`, "Location types", "reproduced from the pipeline's own shares", C.accent1],
    ["49/49", "Wrong-way calls", `confirmed by eye; pooled rate 18.3% vs 21.5%`, C.accent3],
  ];
  items.forEach((it, i) => {
    const y = TOP + i * (sh + gap);
    card(s, rx, y, rw, sh);
    text(s, it[0], { x: rx + 0.2, y, w: 1.55, h: sh, fontSize: 28, bold: true, color: it[3], valign: "middle" });
    text(s, [{ text: it[1], options: { bold: true, breakLine: true } }, { text: it[2], options: { color: C.text2, fontSize: 12 } }], { x: rx + 1.85, y: y + 0.05, w: rw - 2.0, h: sh - 0.1, fontSize: 14, valign: "middle", paraSpaceAfter: 2 });
  });
  s.addNotes(`With the keys aligned, every derived number can be checked against my hand count of 1,963 events, which never tuned anything. Counts: the pipeline finds 92.9 percent, with a correlation of 0.99 by camera. Facility shares agree at ${ag.r.toFixed(2)}, and the location types match at ${ag.typeHits} of 19 cameras. All 49 wrong-way calls were correct, but only 14.7 percent of events get an automated direction, so the direction results come from the hand count.`);
}
{
  const s = content("Insight", "INSIGHT", "What the data show: a sidewalk story");
  const lw = 7.6, rh = 1.25, gap = 0.22, tx = M + 1.95, tw = lw - 2.1 - 1.6;
  [["Bike lane", C.accent1, 0.046, "4.6%", `55${NB}of${NB}1,195 riders`], ["Sidewalk", C.accent2, 0.496, "49.6%", `360${NB}of${NB}726 riders`]].forEach((r, i) => {
    const y = TOP + i * (rh + gap);
    card(s, M, y, lw, rh);
    pill(s, r[0], M + 0.2, y + 0.3, 1.5, r[1]);
    s.addShape(S.ROUNDED_RECTANGLE, { x: tx, y: y + 0.32, w: tw, h: 0.36, rectRadius: 0.06, fill: { color: C.background1 }, line: { type: "none" }, objectName: nm("Track") });
    s.addShape(S.ROUNDED_RECTANGLE, { x: tx, y: y + 0.32, w: tw * r[2], h: 0.36, rectRadius: 0.06, fill: { color: C.accent3 }, line: { type: "none" }, objectName: nm("Wrong-way share") });
    text(s, r[4] + " went against the flow", { x: tx, y: y + 0.76, w: tw + 1.5, h: 0.36, fontSize: 13, color: C.text2, valign: "middle" });
    text(s, r[3], { x: M + lw - 1.75, y, w: 1.55, h: rh, fontSize: 36, bold: true, color: C.accent3, align: "right", valign: "middle" });
  });
  const y3 = TOP + 2 * (rh + gap);
  const ch3 = BOTTOM - y3;
  card(s, M, y3, lw, ch3);
  text(s, "Location types from the facility shares", { x: M + 0.2, y: y3 + 0.06, w: lw - 0.4, h: 0.32, fontSize: 13, bold: true, valign: "middle" });
  const tw3 = (lw - 0.4 - 2 * 0.15) / 3, th3 = ch3 - 0.55;
  [["type_17.jpg", "9 bike-lane dominant", "Loc 17", C.accent1], ["type_10.jpg", "6 sidewalk dominant", "Loc 10", C.accent2], ["type_04.jpg", "4 mixed", "Loc 04", C.accent4]].forEach((t, i) => {
    const x = M + 0.2 + i * (tw3 + 0.15), yy = y3 + 0.42;
    s.addImage({ path: IMG(t[0]), x, y: yy, w: tw3, h: th3, sizing: { type: "cover", w: tw3, h: th3 }, altText: `Camera view at ${t[2]}, an example of a ${t[1]} location`, objectName: nm("Type photo") });
    pill(s, t[1], x + 0.06, yy + 0.06, tw3 - 0.12, t[3], null, 0.3);
    text(s, t[2], { x: x + 0.08, y: yy + th3 - 0.3, w: 1.0, h: 0.26, fontSize: 11, bold: true, color: C.background1, valign: "middle" });
  });
  const rx = M + lw + 0.35, rw = CW - lw - 0.35, sg = 0.2, sh = (CH - 2 * sg) / 3;
  statCard(s, rx, TOP, rw, sh, "0.87", "rank correlation, sidewalk share vs wrong-way rate", "16 cameras with 10+ events", C.accent2, 1.25);
  statCard(s, rx, TOP + sh + sg, rw, sh, "0.79", "the same in an independent dataset", "TBAG 2024 volunteer count, 16 intersections", C.accent3, 1.25);
  darkNote(s, rx, TOP + 2 * (sh + sg), rw, sh, "From my hand count of 1,943 events.", "Measured behaviour, not violations: rider age cannot be read from a still.", 12);
  s.addNotes("With the data built and checked, the answer is short. In the bike lane, 4.6 percent of riders went against traffic; on the sidewalk, 49.6 percent, close to a coin flip. These numbers come from my hand count, not the pipeline. The more sidewalk riding at a location, the more wrong-way riding, with a rank correlation of 0.87, and an independent dataset shows 0.79. So wrong-way riding is mainly a facility-use problem. The photos show the three location types the shares give: nine bike-lane, six sidewalk and four mixed.");
}
{
  sec("Close");
  const s = pres.addSlide({ masterName: "CONTENT_DARK", sectionTitle: "Close" });
  s.addText("SUMMARY", { placeholder: "body" });
  s.addText("Three takeaways", { placeholder: "title" });
  const items = [
    ["Image " + String.fromCharCode(8594) + " camera", "Structure is a change of unit.", "Six tables: image, box, rider event, camera. 5,094 rows become 1,823, then 19."],
    ["0 " + String.fromCharCode(8594) + " 19 / 19", "Keys before joins.", "One camera, four spellings. Normalised and read as text, the join matches one to one."],
    ["92.9%", "Check before you trust.", "The pipeline found 92.9% of the 1,963 hand-counted events. The hand count checks it and never tunes it."],
  ];
  const gap = 0.3, cw = (CW - 2 * gap) / 3, ch = 3.75;
  items.forEach((it, i) => {
    const x = M + i * (cw + gap);
    s.addShape(S.ROUNDED_RECTANGLE, { x, y: TOP, w: cw, h: ch, rectRadius: 0.08, fill: { color: C.text2 }, line: { type: "none" }, objectName: nm("Takeaway card") });
    text(s, it[0], { x: x + 0.3, y: TOP + 0.25, w: cw - 0.6, h: 0.8, fontSize: 30, bold: true, color: C.accent5, valign: "middle" });
    text(s, it[1], { x: x + 0.3, y: TOP + 1.2, w: cw - 0.6, h: 0.75, fontSize: 18, bold: true, color: C.background1 });
    text(s, it[2], { x: x + 0.3, y: TOP + 2.05, w: cw - 0.6, h: ch - 2.25, fontSize: 16, color: C.background2 });
  });
  text(s, "Questions?", { x: M, y: TOP + ch + 0.35, w: 6, h: 0.7, fontSize: 30, bold: true, color: C.background1, valign: "middle" });
  text(s, "aohe@ufl.edu", { x: M + 6, y: TOP + ch + 0.35, w: CW - 6, h: 0.7, fontSize: 16, color: C.background2, align: "right", valign: "middle" });
  s.addNotes("Three takeaways, all about data. One: the data structure of this project is a change of unit, from image to box to rider event to camera, with a defined key at every step. Two: check keys before joins. The same camera was written four ways, and only after normalising did the join match 19 of 19. Three: check derived data before you trust it. The pipeline found 92.9 percent of the events in my full hand count, and the hand count only checks it, it never tunes it. Thank you.");
}
{
  const s = content("Backup", "BACKUP", "Backup: timeline, when each camera was recording");
  const daily = RO.deckData("capture_daily_new.csv");
  const span = RO.deckData("capture_span_new.csv");
  const order = { BL: 0, SW: 1, MX: 2 };
  let rows = DATA.rows.slice().sort((a, b) => order[a.type] - order[b.type] || b.total - a.total).map((r) => "loc_" + r.loc);
  let d0 = new Date(Date.UTC(2023, 0, 1)), d1 = new Date(Date.UTC(2023, 4, 1));
  const byLoc = {};
  if (daily && span) {
    daily.forEach((r) => { (byLoc[r.location] = byLoc[r.location] || []).push({ d: new Date(r.date + "T00:00:00Z"), n: +r.images }); });
    const firsts = span.filter((r) => r.first).map((r) => new Date(r.first.slice(0, 10) + "T00:00:00Z"));
    const lasts = span.filter((r) => r.last).map((r) => new Date(r.last.slice(0, 10) + "T00:00:00Z"));
    const mn = new Date(Math.min(...firsts)), mx = new Date(Math.max(...lasts));
    d0 = new Date(Date.UTC(mn.getUTCFullYear(), mn.getUTCMonth(), 1));
    d1 = new Date(Date.UTC(mx.getUTCFullYear(), mx.getUTCMonth() + 1, 1));
    const first = Object.fromEntries(span.map((r) => [r.location, r.first]));
    rows = rows.filter((l) => first[l]).sort((a, b) => first[a].localeCompare(first[b]));
  }
  const day = 86400000, nDays = (d1 - d0) / day;
  const lx = M, lw = 1.0, tx = M + lw + 0.1, tw = CW - lw - 0.1;
  const ry0 = TOP + 0.05, rh = 0.198, n = rows.length;
  const X = (d) => tx + tw * ((d - d0) / day) / nDays;
  // month grid
  for (let d = new Date(d0); d <= d1; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) {
    s.addShape(S.LINE, { x: X(d), y: ry0, w: 0, h: n * rh, line: { color: "DDE3E1", width: 0.75 }, objectName: nm("Month line") });
    if (d < d1) {
      const nxt = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
      text(s, d.toLocaleString("en-US", { month: "long", timeZone: "UTC" }) + " " + d.getUTCFullYear(), { x: X(d), y: ry0 + n * rh + 0.05, w: X(nxt) - X(d), h: 0.28, fontSize: 12, color: C.text2, align: "center", valign: "middle" });
    }
  }
  const maxN = daily ? Math.max(...daily.map((r) => +r.images)) : 1;
  rows.forEach((loc, i) => {
    const y = ry0 + i * rh;
    text(s, "Loc " + loc.replace("loc_", ""), { x: lx, y, w: lw, h: rh, fontSize: 11, color: C.text2, valign: "middle" });
    s.addShape(S.RECTANGLE, { x: tx, y: y + 0.035, w: tw, h: rh - 0.07, fill: { color: C.background2 }, line: { type: "none" }, objectName: nm("Track") });
    (byLoc[loc] || []).forEach((p) => {
      s.addShape(S.RECTANGLE, { x: X(p.d), y: y + 0.035, w: Math.max(0.02, tw / nDays), h: rh - 0.07, fill: { color: C.accent1, transparency: Math.round(80 * (1 - p.n / maxN)) }, line: { type: "none" }, objectName: nm("Day") });
    });
  });
  const by = ry0 + n * rh + 0.4;
  if (daily && span) {
    const imgs = span.reduce((a, r) => a + +r.images, 0);
    const days = new Set(daily.map((r) => r.date)).size;
    source(s, `Each row is one camera deployment; darker = more images that day. ${RO.fmt(imgs)} images over ${days} calendar days. Source: outputs_new/deck_data/capture_daily_new.csv (EXIF dates).`, by);
  } else {
    s.addShape(S.ROUNDED_RECTANGLE, { x: tx + tw * 0.12, y: ry0 + n * rh * 0.28, w: tw * 0.76, h: n * rh * 0.44, rectRadius: 0.08, fill: { color: C.accent3 }, line: { type: "none" }, objectName: "Data needed banner" });
    text(s, [
      { text: "Real capture dates go here", options: { bold: true, fontSize: 18, breakLine: true } },
      { text: "Run scripts/export_deck_data_new.py where outputs_new/ lives, then add outputs_new/deck_data/ to the repo.", options: { fontSize: 14 } },
    ], { x: tx + tw * 0.12 + 0.3, y: ry0 + n * rh * 0.28, w: tw * 0.76 - 0.6, h: n * rh * 0.44, color: C.background1, valign: "middle", align: "center" });
    source(s, "Each row will be one camera deployment, shaded by images per day. Study window from the paper: January to April 2023.", by);
  }
  s.addNotes("This is the time dimension of the raw data. Each row is one camera deployment, and the shading shows how many images it took each day, darker meaning more. It tells you when each place was observed and for how long, which matters when you compare places: a camera that ran for a week and one that ran for a month are not directly comparable in raw counts, which is why I compare shares and rates, not totals.");
}
{
  const s = content("Backup", "BACKUP", "Backup: what goes in, what comes out");
  const ph = 4.35, lw = 5.3, gap = 0.5;
  card(s, M, TOP, lw, ph);
  pill(s, "INPUT", M + 0.25, TOP + 0.2, 1.2, C.text1, null, 0.36);
  text(s, "raw, as the camera wrote it", { x: M + 1.6, y: TOP + 0.2, w: lw - 1.85, h: 0.36, fontSize: 13, color: C.text2, valign: "middle" });
  const iw = (lw - 0.5 - 0.15) / 2, ih = imgH(iw, 1050, 569), iy = TOP + 0.72;
  [["still_a.jpg", "IM_24976.JPG  09:13:46"], ["still_b.jpg", "IM_24977.JPG  09:13:49"]].forEach((f, i) => {
    const x = M + 0.25 + i * (iw + 0.15);
    s.addImage({ path: IMG(f[0]), x, y: iy, w: iw, h: ih, altText: "Trail-camera still of one cyclist, " + f[1], objectName: nm("Input still") });
    text(s, f[1], { x, y: iy + ih + 0.04, w: iw, h: 0.28, fontSize: 11, color: C.text2, fontFace: "Courier New", valign: "middle" });
  });
  const jy = iy + ih + 0.45, jh = TOP + ph - 0.2 - jy;
  card(s, M + 0.25, jy, lw - 0.5, jh, C.text1);
  const js = ["loc_04.json  (one per camera)", '"sidewalk":  polygon, 13 points', '"bike_lane": polygon, 10 points', '"roadway":   polygon, 10 points', '"flow": arrow (525, 587) to (1357, 873)'];
  text(s, js.map((l, i) => ({ text: l, options: { breakLine: i < js.length - 1, bold: i === 0, color: i === 0 ? C.accent5 : C.background1 } })), { x: M + 0.45, y: jy + 0.08, w: lw - 0.9, h: jh - 0.16, fontSize: 11, fontFace: "Courier New", valign: "middle" });
  chevron(s, M + lw + (gap - 0.22) / 2, TOP + ph / 2 - 0.18);
  const ox = M + lw + gap, ow = CW - lw - gap;
  card(s, ox, TOP, ow, ph);
  pill(s, "OUTPUT", ox + 0.25, TOP + 0.2, 1.3, C.accent1, null, 0.36);
  text(s, "tables, ready to analyse", { x: ox + 1.7, y: TOP + 0.2, w: ow - 1.95, h: 0.36, fontSize: 13, color: C.text2, valign: "middle" });
  const tw = (ow - 0.5 - 0.2) / 2, ty = TOP + 0.72;
  const r = RO.REAL.loc_04, ci = `${Math.round(r.ww_rate * 100)}% (${Math.round(r.ww_lo * 100)}${NDASH}${Math.round(r.ww_hi * 100)})`;
  const tabs = [
    ["One rider\nriders.csv", [["rider_id", "173"], ["img_first", "IM_24976.JPG"], ["img_last", "IM_24977.JPG"], ["dwell_s", "3.0"], ["disp_px", "857"], ["cos_to_flow", "1.00"], ["direction", "along_flow"]]],
    ["One camera\nall_locations_summary.csv", [["location", "loc_04"], ["images", RO.fmt(r.captures)], ["rider events", r.riders], ["walk / lane / road", `${r.dom_sidewalk} / ${r.dom_bike_lane} / ${r.dom_roadway}`], ["direction known", r.dir_known], ["with / against", `${r.along} / ${r.against}`], ["wrong-way rate", ci]]],
  ];
  tabs.forEach((t, i) => {
    const x = ox + 0.25 + i * (tw + 0.2);
    text(s, t[0], { x, y: ty - 0.04, w: tw, h: 0.46, fontSize: 12, bold: true, valign: "middle" });
    dataTable(s, ["Field", "Value"], t[1], { x, y: ty + 0.46, w: tw, colW: [1.45, tw - 1.45], rowH: 0.38, fontSize: 12, align: ["left", "left"] });
  });
  source(s, "Rider 173 and camera loc_04 are real rows from the pipeline output. The next slide shows the steps in between.", TOP + ph + 0.15);
  s.addNotes("Here is the whole project on one slide. On the left, what goes in: two JPEGs from one trigger, and one small JSON map per camera. On the right, what comes out: tables. One row per rider, like rider 173, three seconds and 857 pixels with the traffic. And one row per camera, like location 4: 889 images, 220 rider events, the facility split and the wrong-way rate. The next slide is the path in between.");
}
{
  const s = content("Backup", "BACKUP", "Backup: detect, pixels become records");
  const iw = 5.6, ih = imgH(iw, 1050, 569);
  s.addImage({ path: IMG("ww_a.jpg"), x: M, y: TOP, w: iw, h: ih, altText: "A still with an orange detection box around a bicycle on the sidewalk", objectName: "Detection example" });
  text(s, "The orange box is one detection. It becomes one row of a table.", { x: M, y: TOP + ih + 0.1, w: iw, h: 0.35, fontSize: 13, color: C.text2, valign: "middle" });
  const y2 = TOP + ih + 0.55;
  card(s, M, y2, iw, BOTTOM - y2, C.background2);
  text(s, [
    { text: "The technology, in one line. ", options: { bold: true } },
    { text: "YOLOv8s is a pretrained object detector: it already learned 80 everyday object types, bicycle among them, from a large public photo collection. Image in, list of boxes out. I use it as is, with no training on my images.", options: { color: C.text2 } },
  ], { x: M + 0.22, y: y2 + 0.08, w: iw - 0.44, h: BOTTOM - y2 - 0.16, fontSize: 13, valign: "middle" });
  const rx = M + iw + 0.35, rw = CW - iw - 0.35;
  text(s, "OUTPUT TABLE: detections_raw.csv", { x: rx, y: TOP, w: rw, h: 0.3, fontSize: 12, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  const rows = [["img, img_num", "which image"], ["ts", "EXIF capture time"], ["x1, y1, x2, y2", "box corners in pixels"], ["score", "detector confidence, 0 to 1"], ["cls", "object class (1 = bicycle)"], ["app", "80-number colour fingerprint of the box"]];
  dataTable(s, ["Column", "Meaning"], rows, { x: rx, y: TOP + 0.38, w: rw, colW: [1.9, rw - 1.9], rowH: 0.38, fontSize: 13, align: ["left", "left"] });
  const y3 = TOP + 0.38 + 0.38 * 7 + 0.25;
  card(s, rx, y3, rw, BOTTOM - y3, C.text1);
  text(s, [
    { text: "Two settings, and why", options: { bold: true, color: C.accent5, breakLine: true } },
    { text: "Confidence 0.10: keep faint, small and night-time bicycles; later steps remove false ones.", options: { color: C.background1, breakLine: true } },
    { text: "Input 1,280 px: far-away cyclists stay large enough to see.", options: { color: C.background1 } },
  ], { x: rx + 0.22, y: y3 + 0.08, w: rw - 0.44, h: BOTTOM - y3 - 0.16, fontSize: 13, valign: "middle", paraSpaceAfter: 5 });
  s.addNotes("Detection turns pixels into the first real table. The model, YOLOv8s, already knows what a bicycle looks like from a public photo collection, and I use it as is. What matters here is the output: one row per box, with the image, the time, the box corners, a confidence score, the class and a colour fingerprint. I keep the threshold low and clean afterwards, with rules I can audit.");
}
{
  const s = content("Backup", "BACKUP", "Backup: clock check, dates hold, clock times do not");
  const frames = [["clock_19", "Loc 19"], ["clock_7-2", "Loc 07-2"], ["clock_22", "Loc 22"], ["clock_25", "Loc 25"]];
  const gw = 0.2, iw = 3.45, ih = imgH(iw, 1920, 1088);
  frames.forEach((f, i) => {
    const x = M + (i % 2) * (iw + gw), y = TOP + Math.floor(i / 2) * (ih + gw);
    s.addImage({ path: IMG(f[0] + ".jpg"), x, y, w: iw, h: ih, altText: `${f[1]} reference frame in full daylight, stamped ${META[f[0]].dt}`, objectName: nm("Clock frame") });
    pill(s, `${f[1]}  stamped ${META[f[0]].dt.slice(11, 16)}`, x + 0.12, y + 0.12, 2.35, C.text1, null, 0.36);
  });
  const rx = M + 2 * iw + gw + 0.35, rw = CW - (rx - M), gap = 0.2, chh = (2 * ih + gw - 2 * gap) / 3;
  const items = [
    ["4 of 16", "reference frames with an EXIF time are stamped at night but show full daylight", C.accent3],
    ["Dates hold", "the moon-phase icon matches the calendar: empty at the 22 March new moon, nearly full on 4 April", C.accent1],
    ["Times do not", "some camera clocks are hours off, so no hour-of-day result is drawn from these data", C.text1],
  ];
  items.forEach((it, i) => {
    const y = TOP + i * (chh + gap);
    card(s, rx, y, rw, chh);
    text(s, [{ text: it[0], options: { bold: true, fontSize: 20, color: it[2], breakLine: true } }, { text: it[1], options: { fontSize: 13, color: C.text2 } }], { x: rx + 0.22, y: y + 0.06, w: rw - 0.44, h: chh - 0.12, valign: "middle", paraSpaceAfter: 3 });
  });
  s.addNotes("Before using any timestamp I checked it against the image. Each camera has one reference frame in my repository. Four of the sixteen with an EXIF time are stamped at night, at 1:54, 3:31, 8:31 and 8:51 in the evening, yet all four are in full daylight. So some camera clocks are hours off. The dates look right: the moon-phase icon in the status bar is empty on 22 March, which was a new moon, and almost full on 4 April. What this means for the analysis: I never use clock time. I only use differences of a few seconds within one camera, which an offset does not change. And I do not report any hour-of-day pattern, because these data cannot support it without correcting each clock first.");
}
{
  const s = content("Backup", "BACKUP", "Backup: link, time turns two stills into one rider");
  const iw = 3.4, ih = imgH(iw, 1050, 569), iy = TOP;
  const xa = M, xb = M + 3.8;
  s.addImage({ path: IMG("still_a.jpg"), x: xa, y: iy, w: iw, h: ih, altText: "First still: a cyclist far down the street", objectName: "Still A" });
  s.addImage({ path: IMG("still_b.jpg"), x: xb, y: iy, w: iw, h: ih, altText: "Second still three seconds later: the same cyclist close to the camera", objectName: "Still B" });
  text(s, [{ text: "09:13:46  ", options: { bold: true } }, { text: "IM_24976.JPG", options: { color: C.text2, fontFace: "Courier New" } }], { x: xa, y: iy + ih + 0.06, w: iw, h: 0.3, fontSize: 13, valign: "middle" });
  text(s, [{ text: "09:13:49  ", options: { bold: true } }, { text: "IM_24977.JPG", options: { color: C.text2, fontFace: "Courier New" } }], { x: xb, y: iy + ih + 0.06, w: iw, h: 0.3, fontSize: 13, valign: "middle" });
  const rx = M + 7.55, rw = CW - 7.55;
  card(s, rx, iy, rw, ih + 0.36, C.text1);
  text(s, [{ text: "+3 seconds", options: { bold: true, fontSize: 28, color: C.accent5, breakLine: true } }, { text: "One motion trigger gives two stills. Nothing else connects them: no video, no tracking. The EXIF time is the link.", options: { fontSize: 14, color: C.background1 } }], { x: rx + 0.25, y: iy + 0.1, w: rw - 0.5, h: ih + 0.16, valign: "middle", paraSpaceAfter: 6 });
  const by = iy + ih + 0.62, bh = 0.42;
  const bands = [[7.2, C.accent1, LE + " 4 s apart", "Same double shot: the movement between the stills gives the direction."], [3.0, C.accent2, LE + " 30 s, " + LE + " 3 frames", "Possibly the same rider: linked only if the colours match."], [CW - 10.2, C.accent4, "> 30 s", "A new event."]];
  let bx = M;
  bands.forEach((b) => {
    s.addShape(S.RECTANGLE, { x: bx, y: by, w: b[0] - 0.04, h: bh, fill: { color: b[1] }, line: { type: "none" }, objectName: nm("Time band") });
    text(s, b[2], { x: bx + 0.15, y: by, w: b[0] - 0.3, h: bh, fontSize: 14, bold: true, color: C.background1, valign: "middle" });
    text(s, b[3], { x: bx, y: by + bh + 0.08, w: b[0] - 0.2, h: 0.5, fontSize: 13, color: C.text2 });
    bx += b[0];
  });
  const cy = by + bh + 0.68, chh = BOTTOM - cy, gap = 0.3, cw = (CW - 2 * gap) / 3;
  [["File numbers are not time", "Neighbouring numbers can be minutes apart. Only the EXIF time can tell."], [`${RO.UNKNOWN.values[0]}% of unknown directions`, "have no second still within 4 s on disk. The gap is in the raw data."], ["Only differences are used", "Seconds within one camera, which a wrong clock does not change."]].forEach((c, i) => {
    const x = M + i * (cw + gap);
    card(s, x, cy, cw, chh);
    text(s, [{ text: c[0], options: { bold: true, fontSize: 14, breakLine: true } }, { text: c[1], options: { fontSize: 12, color: C.text2 } }], { x: x + 0.2, y: cy + 0.05, w: cw - 0.4, h: chh - 0.1, valign: "middle", paraSpaceAfter: 2 });
  });
  s.addNotes(`Structure starts with linking, and the key is time. One trigger gives two stills, here three seconds apart. Within four seconds they are one double shot, and the movement between them gives the direction. Within 30 seconds and three frames, two boxes may be the same rider, and I link them only if their colours match. Beyond that, a new event. I only use time differences inside one camera, so the offset clocks do not matter. ${RO.UNKNOWN.values[0]} percent of events with unknown direction simply have no second still on disk.`);
}
{
  const s = content("Backup", "BACKUP", "Backup: what a table cannot hold, two graphs");
  const hw = (CW - 0.35) / 2;
  [["Inside the data: linking is a graph", "Boxes are nodes. An edge joins two boxes that pass all three gates. Each rider event is a chain of edges, so riders.csv is the result of a graph step, not a column."], ["Around the data: the street network", "Is the bike lane at Loc 08 connected to where riders come from? How far along the street to the next gap? That is a path on a network of segments and intersections."]].forEach((p, i) => {
    const x = M + i * (hw + 0.35);
    card(s, x, TOP, hw, CH);
    text(s, p[0], { x: x + 0.25, y: TOP + 0.15, w: hw - 0.5, h: 0.45, fontSize: 16, bold: true, valign: "middle" });
    text(s, p[1], { x: x + 0.25, y: TOP + CH - 1.45, w: hw - 0.5, h: 1.3, fontSize: 13, color: C.text2, valign: "top" });
  });
  // left schematic: two chains on a time line
  const gx = M + 0.4, gw = hw - 0.8, gy = TOP + 0.9, gh = 1.9;
  s.addShape(S.LINE, { x: gx, y: gy + gh, w: gw, h: 0, line: { color: H.accent4, width: 1 }, objectName: "Time axis" });
  text(s, "time", { x: gx + gw - 0.6, y: gy + gh + 0.03, w: 0.6, h: 0.25, fontSize: 11, color: C.text2, align: "right" });
  const nodes = [[0.05, 0.35, 0], [0.17, 0.35, 0], [0.3, 0.35, 0], [0.62, 0.7, 1], [0.74, 0.7, 1], [0.45, 0.85, 2]];
  const cols = [C.accent1, C.accent2, C.accent4];
  const P = (n) => [gx + n[0] * gw, gy + n[1] * gh * 0.9];
  [[0, 1], [1, 2], [3, 4]].forEach((e) => {
    const [x1, y1] = P(nodes[e[0]]), [x2, y2] = P(nodes[e[1]]);
    s.addShape(S.LINE, { x: x1, y: y1, w: x2 - x1, h: 0.001, line: { color: cols[nodes[e[0]][2]], width: 2.5 }, objectName: nm("Edge") });
  });
  nodes.forEach((n) => { const [x, y] = P(n); s.addShape(S.OVAL, { x: x - 0.13, y: y - 0.13, w: 0.26, h: 0.26, fill: { color: cols[n[2]] }, line: { color: H.lt1, width: 1.5 }, objectName: nm("Node") }); });
  text(s, "rider A", { x: P(nodes[0])[0], y: P(nodes[0])[1] - 0.45, w: 1.2, h: 0.28, fontSize: 11, bold: true, color: C.accent1 });
  text(s, "rider B", { x: P(nodes[3])[0], y: P(nodes[3])[1] - 0.45, w: 1.2, h: 0.28, fontSize: 11, bold: true, color: C.accent2 });
  text(s, "no edge: colours differ", { x: P(nodes[5])[0] - 0.6, y: P(nodes[5])[1] + 0.17, w: 1.9, h: 0.28, fontSize: 11, color: C.text2 });
  // right schematic: a small street network with a bike lane gap
  const rx = M + hw + 0.35 + 0.4, rw = hw - 0.8, ry = TOP + 0.85, rhh = 1.95;
  const I = [[0, 0.2], [0.35, 0.2], [0.7, 0.2], [1, 0.2], [0.35, 0.9], [0.7, 0.9]];
  const Q = (k) => [rx + I[k][0] * rw, ry + I[k][1] * rhh];
  const E = [[0, 1, 1], [1, 2, 1], [2, 3, 0], [1, 4, 0], [2, 5, 1], [4, 5, 0]];
  E.forEach((e) => {
    const [x1, y1] = Q(e[0]), [x2, y2] = Q(e[1]);
    s.addShape(S.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(0.001, Math.abs(x2 - x1)), h: Math.max(0.001, Math.abs(y2 - y1)), line: { color: e[2] ? H.accent1 : H.accent4, width: e[2] ? 5 : 2, dashType: e[2] ? "solid" : "dash" }, objectName: nm("Street") });
  });
  I.forEach((p, k) => { const [x, y] = Q(k); s.addShape(S.OVAL, { x: x - 0.11, y: y - 0.11, w: 0.22, h: 0.22, fill: { color: H.dk1 }, line: { type: "none" }, objectName: nm("Intersection") }); });
  const [cx, cy] = Q(1);
  pill(s, "Loc 08", cx - 0.45, cy - 0.55, 0.9, C.accent2, null, 0.3);
  text(s, "bike lane", { x: rx, y: ry + rhh + 0.05, w: 1.2, h: 0.25, fontSize: 11, bold: true, color: C.accent1 });
  text(s, "no bike lane", { x: rx + 1.3, y: ry + rhh + 0.05, w: 1.4, h: 0.25, fontSize: 11, color: C.text2 });
  text(s, "Schematics, not to scale.", { x: M, y: BOTTOM + 0.02, w: 4, h: 0.25, fontSize: 10, color: C.text2 });
  s.addNotes("Some relationships in this project do not fit in a table, however many columns I add. The first is inside the data: linking boxes into riders is a graph. Each box is a node, an edge joins two boxes that pass the time, frame and colour gates, and a rider is a chain of edges. The second is around the data: the street network. At location 8, 69 percent of riders use the sidewalk beside a bike lane. Maybe the lane ends a block away, or does not connect to where they come from. Whether you can reach campus without leaving a bike lane is a path question on a network of street segments and intersections, not a column. That is the natural next data structure for this project.");
}
{
  const s = content("Backup", "BACKUP", "Backup: limits");
  const lw = 6.2;
  card(s, M, TOP, lw, 1.05, C.accent3);
  text(s, "14.7%", { x: M + 0.25, y: TOP, w: 1.9, h: 1.05, fontSize: 34, bold: true, color: C.background1, valign: "middle" });
  text(s, `of events get an automated direction (268${NB}of${NB}1,823). The rest are unknown.`, { x: M + 2.2, y: TOP + 0.08, w: lw - 2.4, h: 0.9, fontSize: 14, color: C.background1, valign: "middle" });
  s.addChart(pres.charts.BAR, [{ name: "Share of unknown-direction events", labels: RO.UNKNOWN.labels, values: RO.UNKNOWN.values }], {
    x: M, y: TOP + 1.2, w: lw, h: CH - 1.2, barDir: "bar", barGapWidthPct: 55, chartColors: [H.accent4],
    showTitle: true, title: `Why the direction is unknown (% of ${RO.fmt(RO.UNKNOWN.n)} events)`, titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: H.dk1,
    showLegend: false, showValue: true, dataLabelPosition: "outEnd", dataLabelFontFace: "+mn-lt", dataLabelFontSize: 12, dataLabelColor: H.dk1, dataLabelFormatCode: '0"%"',
    catAxisOrientation: "maxMin", catAxisLabelFontFace: AX.fontFace, catAxisLabelColor: AX.color, catAxisLabelFontSize: AX.size,
    valAxisHidden: true, valAxisMaxVal: 60, valAxisMinVal: 0, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    altText: "Bar chart of why direction is unknown: " + RO.UNKNOWN.labels.map((l, i) => `${l} ${RO.UNKNOWN.values[i]} percent`).join(", "), objectName: "Unknown direction chart",
  });
  const rx = M + lw + 0.35, rw = CW - lw - 0.35, h1 = 2.55;
  card(s, rx, TOP, rw, h1);
  text(s, "Other limits", { x: rx + 0.25, y: TOP + 0.12, w: rw - 0.5, h: 0.4, fontSize: 16, bold: true, valign: "middle" });
  bullets(s, ["One city, one season (Tempe, Jan" + NDASH + "Apr 2023)", "Some camera clocks are offset", "One person did the hand count", "Only the near side of the street"], { x: rx + 0.25, y: TOP + 0.6, w: rw - 0.5, h: h1 - 0.75, fontSize: 14, color: C.text2, paraSpaceAfter: 5 });
  const y2 = TOP + h1 + 0.2;
  card(s, rx, y2, rw, BOTTOM - y2, C.text1);
  text(s, "Next", { x: rx + 0.25, y: y2 + 0.12, w: rw - 0.5, h: 0.4, fontSize: 16, bold: true, color: C.accent5, valign: "middle" });
  bullets(s, ["Read heading from a single still", "Correct each clock, then study time of day", "Repeat in other cities"], { x: rx + 0.25, y: y2 + 0.6, w: rw - 0.5, h: BOTTOM - y2 - 0.75, fontSize: 14, color: C.background1, paraSpaceAfter: 5 });
  s.addNotes(`The biggest limit is a gap in the raw data itself. Only 14.7 percent of events get an automated direction. The diagnostic file says why: ${RO.UNKNOWN.values[0]} percent of the unknown ones simply have no second still on disk, ${RO.UNKNOWN.values[1]} percent have the pair but the rider was missed in one still, ${RO.UNKNOWN.values[2]} percent were held back on purpose, and ${RO.UNKNOWN.values[3]} percent moved too little. I tried trusting the held-back pairs and it failed, because two riders in a queue swap places between stills. Other limits: one city and one season, offset clocks, a single hand counter, and only the near side of the street. Next: read heading from a single image, correct each clock, and repeat in other cities.`);
}
{
  const s = content("Backup", "BACKUP", "Backup: direction from the flow arrow");
  const iw = 6.9, ih = iw / (2100 / 1208);
  s.addImage({ path: IMG("figure3.jpg"), x: M, y: TOP, w: iw, h: ih, altText: "Two events. Top: a cyclist riding with the flow. Bottom: a cyclist riding against the flow on the sidewalk", objectName: "Two verification images" });
  text(s, "Pink: the rider's movement between the stills. Orange: the flow arrow. Top cosine +1.00, bottom " + MINUS + "0.94.", { x: M, y: TOP + ih + 0.1, w: iw, h: 0.4, fontSize: 12, color: C.text2, valign: "middle" });
  const rx = M + iw + 0.4, rw = CW - iw - 0.4;
  text(s, "Cosine between movement and flow arrow", { x: rx, y: TOP, w: rw, h: 0.5, fontSize: 16, bold: true, valign: "middle" });
  const sy = TOP + 0.65, shh = 0.62;
  let sx = rx;
  [["Wrong-way", 0.25, C.accent3], ["Crossing", 0.5, C.accent4], ["With flow", 0.25, C.accent1]].forEach((g) => {
    const w = rw * g[1];
    s.addShape(S.RECTANGLE, { x: sx, y: sy, w: w - 0.03, h: shh, fill: { color: g[2] }, line: { type: "none" }, objectName: nm("Scale segment") });
    text(s, g[0], { x: sx, y: sy, w: w - 0.03, h: shh, fontSize: 13, bold: true, color: C.background1, align: "center", valign: "middle" });
    sx += w;
  });
  [[MINUS + "1", 0, "left", 0], [MINUS + "0.5", 0.25, "center", -0.4], ["+0.5", 0.75, "center", -0.4], ["+1", 1, "right", -0.8]].forEach((t) => text(s, t[0], { x: rx + rw * t[1] + t[3], y: sy + shh + 0.05, w: 0.8, h: 0.3, fontSize: 12, color: C.text2, align: t[2], valign: "middle" }));
  const cy = sy + shh + 0.55, cg = 0.2, chh = (BOTTOM - cy - 2 * cg) / 3;
  [["Only inside one double shot", "Why: across triggers, two riders get mixed up."], ["Only with real movement", "Why: under 40 px, jitter decides the sign."], ["Otherwise: unknown", "The event still counts and keeps its facility."]].forEach((c, i) => {
    const y = cy + i * (chh + cg), last = i === 2;
    card(s, rx, y, rw, chh, last ? C.text1 : C.background2);
    text(s, [{ text: c[0], options: { bold: true, fontSize: 15, color: last ? C.accent5 : C.text1, breakLine: true } }, { text: c[1], options: { fontSize: 13, color: last ? C.background1 : C.text2 } }], { x: rx + 0.25, y, w: rw - 0.5, h: chh, valign: "middle", paraSpaceAfter: 2 });
  });
  s.addNotes("The last variable is direction. I take the rider's movement between the two stills, the pink arrow, and compare it with the flow arrow from the ROI, in orange, using a cosine. Near plus one is with the flow, near minus one is against it, and in between the rider is crossing the street. Two conditions, each with a reason: only inside one double shot, because across triggers two different riders get mixed up; and only with at least 40 pixels of movement, because below that, jitter decides the sign. Everything else is labelled unknown, but still counts and keeps its facility.");
}
{
  const s = content("Backup", "BACKUP", "Backup: three location types");
  const groups = [
    ["Bike-lane dominant", "BL", (a, b) => b.bl - a.bl, C.accent1, "9 deployments, 924 events", "Mean wrong-way rate 0.11"],
    ["Mixed", "MX", (a, b) => b.bl - a.bl, C.accent4, "4 deployments, 425 events", "Mean wrong-way rate 0.33"],
    ["Sidewalk dominant", "SW", (a, b) => a.sw - b.sw, C.accent2, "6 deployments, 594 events", "Mean wrong-way rate 0.34"],
  ];
  const lw = 2.75, cx = M + lw + 0.15, cw = 5.9, g = 0.14, unit = (CH - 2 * g) / 19;
  let y = TOP;
  groups.forEach((gr) => {
    const rows = DATA.rows.filter((r) => r.type === gr[1]).sort(gr[2]);
    const h = unit * rows.length, small = rows.length < 5;
    card(s, M, y, lw, h, gr[3]);
    text(s, small ? [{ text: gr[0], options: { bold: true, fontSize: 15, breakLine: true } }, { text: gr[4], options: { fontSize: 12 } }]
      : [{ text: gr[0], options: { bold: true, fontSize: 15, breakLine: true } }, { text: gr[4], options: { fontSize: 12, breakLine: true } }, { text: gr[5], options: { fontSize: 12 } }],
      { x: M + 0.2, y, w: lw - 0.4, h, color: C.background1, valign: "middle", paraSpaceAfter: 2 });
    const labels = rows.map((r) => "Loc " + r.loc);
    s.addChart(pres.charts.BAR, [
      { name: "Sidewalk", labels, values: rows.map((r) => r.sw) },
      { name: "Bike lane", labels, values: rows.map((r) => r.bl) },
      { name: "Travel lane", labels, values: rows.map((r) => r.rd) },
    ], {
      x: cx, y, w: cw, h, barDir: "bar", barGrouping: "percentStacked", barGapWidthPct: 35, chartColors: [H.accent2, H.accent1, H.accent4],
      layout: { x: 0.17, y: 0.02, w: 0.81, h: 0.96 }, showLegend: false, showTitle: false,
      catAxisOrientation: "maxMin", catAxisLabelFontFace: AX.fontFace, catAxisLabelColor: AX.color, catAxisLabelFontSize: 11,
      valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
      altText: `Stacked bars of sidewalk, bike lane and travel lane shares for the ${rows.length} ${gr[0].toLowerCase()} deployments`, objectName: nm("Shares chart"),
    });
    y += h + g;
  });
  const rx = cx + cw + 0.3, rw = M + CW - rx;
  text(s, "Share of riders by facility", { x: rx, y: TOP, w: rw, h: 0.35, fontSize: 14, bold: true, valign: "middle" });
  pill(s, "Sidewalk", rx, TOP + 0.45, rw, C.accent2);
  pill(s, "Bike lane", rx, TOP + 0.95, rw, C.accent1);
  pill(s, "Travel lane", rx, TOP + 1.45, rw, C.accent4);
  const ry = TOP + 2.1;
  card(s, rx, ry, rw, BOTTOM - ry, C.text1);
  text(s, [
    { text: "The rule", options: { bold: true, color: C.accent5, fontSize: 15, breakLine: true } },
    { text: "Dominant if the top share is at least 0.6 and leads the next by 0.2. Otherwise mixed.", options: { color: C.background1, fontSize: 13, breakLine: true } },
    { text: "K-means on the same shares gives the identical grouping.", options: { color: C.background2, fontSize: 13 } },
  ], { x: rx + 0.2, y: ry + 0.1, w: rw - 0.4, h: BOTTOM - ry - 0.2, valign: "middle", paraSpaceAfter: 6 });
  s.addNotes("Each bar is one deployment, split into the share of riders on the sidewalk, in the bike lane and in the travel lane. A simple rule turns that into a location type: a facility is dominant if it has at least 0.6 of riders and leads the next by 0.2. Nine deployments are bike-lane dominant, six sidewalk dominant, four mixed. Travel-lane riding is rare everywhere. And presence is not use: 18 of the 19 deployments have a bike lane in view, yet six are sidewalk dominant. The grouping is stable: K-means on the same shares gives exactly the same three groups.");
}
{
  const s = content("Backup", "BACKUP", "Backup: wrong-way by facility");
  const rowsD = [["Bike lane", C.accent1, 0.046, "4.6%", `55${NB}of${NB}1,195 bike lane riders went against the flow`], ["Sidewalk", C.accent2, 0.496, "49.6%", `360${NB}of${NB}726 sidewalk riders went against the near-side flow`]];
  const rh = 1.55, gap = 0.3, tx = M + 2.0, tw = 7.1;
  rowsD.forEach((r, i) => {
    const y = TOP + i * (rh + gap);
    card(s, M, y, CW, rh);
    pill(s, r[0], M + 0.25, y + 0.3, 1.5, r[1]);
    s.addShape(S.ROUNDED_RECTANGLE, { x: tx, y: y + 0.3, w: tw, h: 0.4, rectRadius: 0.06, fill: { color: C.background1 }, line: { type: "none" }, objectName: nm("Track") });
    s.addShape(S.ROUNDED_RECTANGLE, { x: tx, y: y + 0.3, w: tw * r[2], h: 0.4, rectRadius: 0.06, fill: { color: C.accent3 }, line: { type: "none" }, objectName: nm("Wrong-way share") });
    text(s, r[4], { x: tx, y: y + 0.85, w: tw, h: 0.45, fontSize: 14, color: C.text2, valign: "middle" });
    text(s, r[3], { x: tx + tw + 0.2, y, w: CW - (tx - M) - tw - 0.4, h: rh, fontSize: 48, bold: true, color: C.accent3, align: "right", valign: "middle" });
  });
  const y3 = TOP + 2 * (rh + gap), h3 = BOTTOM - y3, hw = (CW - 0.3) / 2;
  darkNote(s, M, y3, hw, h3, "Close to a coin flip.", "A sidewalk carries no direction markings, so half of its riders oppose the traffic beside them.", 14);
  card(s, M + hw + 0.3, y3, hw, h3);
  text(s, [{ text: "Measured behaviour, not violations. ", options: { bold: true } }, { text: "Rider age and local exemptions cannot be read from a still image.", options: { color: C.text2 } }], { x: M + hw + 0.55, y: y3 + 0.08, w: hw - 0.5, h: h3 - 0.16, fontSize: 14, valign: "middle" });
  s.addNotes("The main result, from the hand count. Riders in the bike lane went against traffic in 4.6 percent of cases, 55 of 1,195. Riders on the sidewalk did so in 49.6 percent, 360 of 726, close to a coin flip, which is what you expect on a facility with no direction markings. I report it as measured behaviour, not violations, because the rules depend on things like rider age that a still image cannot show.");
}
{
  const s = content("Backup", "BACKUP", "Backup: it holds across locations");
  const sub = DATA.rows.filter((r) => r.total >= 10);
  const xs = sub.map((r) => pct(r.sw)).concat(DATA.tbag_sw);
  const y1 = sub.map((r) => pct(r.ww)).concat(DATA.tbag_sw.map(() => null));
  const y2 = sub.map(() => null).concat(DATA.tbag_ww);
  const cw = 7.5;
  s.addChart(pres.charts.SCATTER, [{ name: "Sidewalk share (%)", values: xs }, { name: "This project, 16 deployments", values: y1 }, { name: "Volunteer count 2024, 16 intersections", values: y2 }], {
    x: M, y: TOP, w: cw, h: CH, lineSize: 0, lineDataSymbol: "circle", lineDataSymbolSize: 10, chartColors: [H.accent2, H.accent3],
    showLegend: true, legendPos: "t", legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: H.dk2,
    showCatAxisTitle: true, catAxisTitle: "Sidewalk share of riders (%)", catAxisTitleFontFace: "+mn-lt", catAxisTitleFontSize: 12, catAxisTitleColor: H.dk2,
    showValAxisTitle: true, valAxisTitle: "Wrong-way rate (%)", valAxisTitleFontFace: "+mn-lt", valAxisTitleFontSize: 12, valAxisTitleColor: H.dk2,
    catAxisLabelFontFace: AX.fontFace, catAxisLabelColor: AX.color, catAxisLabelFontSize: AX.size,
    valAxisLabelFontFace: AX.fontFace, valAxisLabelColor: AX.color, valAxisLabelFontSize: AX.size,
    valAxisMinVal: 0, valAxisMaxVal: 50, catAxisMinVal: 0, catAxisMaxVal: 100, valGridLine: GRID, catGridLine: GRID,
    altText: "Scatter plot of sidewalk share against wrong-way rate. Both this project's deployments and the volunteer count's intersections rise from lower left to upper right", objectName: "Sidewalk share scatter",
  });
  const rx = M + cw + 0.4, rw = CW - cw - 0.4, gap = 0.2, sh = (CH - 2 * gap) / 3;
  statCard(s, rx, TOP, rw, sh, "0.87", "rank correlation, sidewalk share and wrong-way rate", `This project, p${NB}<${NB}0.001`, C.accent2);
  statCard(s, rx, TOP + sh + gap, rw, sh, "0.79", "the same correlation in an independent volunteer count", "Tempe Bicycle Action Group, 2024", C.accent3);
  darkNote(s, rx, TOP + 2 * (sh + gap), rw, sh, "Two datasets, one pattern.", "Different observers, years and methods agree.", 15);
  s.addNotes("Location by location, the more riders on the sidewalk, the higher the wrong-way rate, with a rank correlation of 0.87. The orange points are a completely separate dataset: the Tempe Bicycle Action Group's 2024 volunteer count at 16 intersections, collected by people standing at corners in peak hours. Same pattern, correlation 0.79. Two independent datasets agree.");
}
{
  const s = content("Backup", "BACKUP", "Backup: five datasets, one raw");
  const hdr = ["Dataset", "Role", "One record is", "Size", "Coverage"];
  const rows = [
    ["Trail-camera stills", "Raw input", "one JPEG, 1920 " + TIMES + " 1088 px, with an EXIF timestamp", "5,094 images in the 19 analyzed deployments", "29 deployments at 25 locations, Jan" + NDASH + "Apr 2023"],
    ["Facility annotation", "Derived, by me", "one JSON per camera view: polygons and a flow arrow", "19 views", "drawn once per view"],
    ["Hand count", "Ground truth, by me", "one tally per deployment: facility " + TIMES + " direction", "1,963 events", "every capture at the 19 deployments"],
    ["Pipeline output", "Derived", "one row per rider event; one row per camera", "1,823 events, 19 rows", "same images as the stills"],
    ["TBAG volunteer count", "External check", "one row per intersection: sidewalk and wrong-way shares", "16 intersections", "2024, peak-hour windows"],
  ];
  dataTable(s, hdr, rows, { x: M, y: TOP, w: CW, colW: [2.3, 1.85, 3.4, 2.3, 2.28], rowH: 0.62, fontSize: 13, align: ["left", "left", "left", "left", "left"] });
  const y2 = TOP + 0.62 * 6 + 0.3;
  darkNote(s, M, y2, CW, BOTTOM - y2, "Only the stills are raw.", "Everything else is made from them, or made to check them.", 16);
  s.addNotes("There are five datasets in this project, and only one of them is raw. The raw input is the trail-camera stills: 5,094 images in the 19 deployments I analysed. The facility annotation is a small layer I drew on top of each camera view. The hand count is my ground truth: I went through every capture and tallied each cyclist by facility and direction. The pipeline output is what my code derives from the stills. And the Tempe Bicycle Action Group volunteer count is an external dataset I use as an independent check.");
}
{
  const s = content("Backup", "BACKUP", "Backup: what the raw data give, and what I built");
  const lw = 6.6;
  const qs = [
    ["1", "Do cyclists use the facilities that are there?", "Needs: the facility of every passing cyclist, at many locations."],
    ["2", "More bike lane use, less wrong-way riding?", "Needs: the facility and the travel direction of every cyclist."],
  ];
  const qh = (CH - 0.25) / 2;
  qs.forEach((q, i) => {
    const y = TOP + i * (qh + 0.25);
    card(s, M, y, lw, qh);
    badge(s, q[0], M + 0.3, y + 0.35, 0.56);
    text(s, q[1], { x: M + 1.15, y: y + 0.3, w: lw - 1.4, h: 0.66, fontSize: 18, bold: true, valign: "middle" });
    text(s, q[2], { x: M + 1.15, y: y + 1.05, w: lw - 1.4, h: qh - 1.2, fontSize: 15, color: C.text2 });
  });
  const rx = M + lw + 0.4, rw = CW - lw - 0.4;
  card(s, rx, TOP, rw, CH, C.text1);
  text(s, "What the raw data give", { x: rx + 0.35, y: TOP + 0.25, w: rw - 0.7, h: 0.4, fontSize: 17, bold: true, color: C.accent5, valign: "middle" });
  bullets(s, ["Pixels", "A timestamp per image"], { x: rx + 0.35, y: TOP + 0.75, w: rw - 0.7, h: 0.85, fontSize: 15, color: C.background1 });
  text(s, "What I had to build from them", { x: rx + 0.35, y: TOP + 1.85, w: rw - 0.7, h: 0.4, fontSize: 17, bold: true, color: C.accent5, valign: "middle" });
  bullets(s, ["Which pixels are a cyclist", "Which stills show the same cyclist", "Which facility each cyclist used", "Which way each cyclist went", "One row per camera to compare places"], { x: rx + 0.35, y: TOP + 2.35, w: rw - 0.7, h: CH - 2.55, fontSize: 15, color: C.background1 });
  s.addNotes("So I ask two questions. Do cyclists use the facilities that are there? And where more of them use the bike lane, is there less wrong-way riding? To answer them I need, for every passing cyclist, the facility and the travel direction, at many locations. The raw data give me neither. They give me pixels and a timestamp per image. Everything on the right I had to build, and that is what most of this talk is about.");
}
{
  const s = content("Backup", "BACKUP", "Backup: raw-data issues and fixes");
  const hdr = ["Quirk in the raw data", "Example", "What it would break", "What I do"];
  const rows = [
    ["Two stills per trigger, no video", "about 2" + NDASH + "3 s apart", "no continuous track", "link stills by time and colour"],
    ["File numbers are not time", "neighbours minutes apart", "false links", "link only within 30 s of EXIF time"],
    ["Many events lack a second still", `${RO.UNKNOWN.values[0]}% of unknown-direction events`, "automated direction", "hand count carries direction"],
    ["Parked bikes trigger again and again", "same spot, many captures", "over-counting", "stationary filter, every removal logged"],
    ["Night infrared frames", "leaves read as a bicycle at Loc 10", "over-counting", "exclusion zone: 56 detections removed"],
    ["Camera clocks offset", "daylight stamped 03:31", "time-of-day analysis", "use time differences only"],
    ["Views facing a street crossing", "6 deployments", "with or against flow undefined", "excluded from direction analysis"],
    ["Images outside the study window", "29 at Loc 08", "over-counting", "removed before analysis"],
  ];
  dataTable(s, hdr, rows, { x: M, y: TOP, w: CW, colW: [3.5, 3.0, 2.55, 3.08], rowH: CH / 9, fontSize: 13, align: ["left", "left", "left", "left"] });
  s.addNotes("This table is the data-quality ledger of the project. Each row is a property of the raw data, an example, what it would break if ignored, and what I did about it. Most of the processing that follows exists because of one of these rows. For example, parked bikes would be counted again every time someone walks by, and at one location the camera read tree leaves as a bicycle at night, 56 false detections that I removed with a zone I confirmed by eye.");
}
{
  const s = content("Backup", "BACKUP", "Backup: linking boxes into rider events");
  text(s, "TWO BOXES BELONG TO ONE RIDER ONLY IF ALL THREE HOLD", { x: M, y: TOP, w: CW, h: 0.3, fontSize: 12, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  const gates = [[LE + " 3", "frames apart", "Why: neighbours in the capture sequence."], [LE + " 30 s", "apart by EXIF time", "Why: file numbers can hide gaps of minutes."], ["Match", "of colour fingerprints", "Why: two riders can pass the same spot. A histogram of hue, saturation and brightness keeps a white shirt from linking to a dark jacket."]];
  const gap = 0.3, gw = (CW - 2 * gap) / 3, gy = TOP + 0.4, gh = 1.85;
  gates.forEach((g, i) => {
    const x = M + i * (gw + gap);
    card(s, x, gy, gw, gh);
    text(s, [{ text: g[0] + "  ", options: { fontSize: 32, bold: true, color: C.accent1 } }, { text: g[1], options: { fontSize: 15, bold: true } }], { x: x + 0.25, y: gy + 0.12, w: gw - 0.5, h: 0.75, valign: "middle" });
    text(s, g[2], { x: x + 0.25, y: gy + 0.95, w: gw - 0.5, h: gh - 1.05, fontSize: 13, color: C.text2 });
  });
  const y2 = gy + gh + 0.3;
  text(s, "OUTPUT TABLE: riders.csv, one row per rider event", { x: M, y: y2, w: CW, h: 0.3, fontSize: 12, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  const hdr = ["rider_id", "img_first", "img_last", "dwell_s", "disp_px", "cos_to_flow", "direction"];
  const ex = [["86", "IM_21654.JPG", "IM_21655.JPG", "3.0", "501", MINUS + "0.94", "against_flow"], ["173", "IM_24976.JPG", "IM_24977.JPG", "3.0", "857", "1.00", "along_flow"]];
  dataTable(s, hdr, ex, { x: M, y: y2 + 0.38, w: CW, colW: [1.3, 2.3, 2.3, 1.3, 1.3, 1.6, 2.03], rowH: 0.4, fontSize: 13, align: ["left", "left", "left", "right", "right", "right", "left"] });
  source(s, "Riders 86 and 173 at Loc 04, values as printed on their review images. The table also holds n_obs, the facility columns and the direction source.", y2 + 0.38 + 1.2 + 0.1);
  s.addNotes("Structuring starts by turning boxes into people. Two boxes belong to the same rider only if they pass three tests, and each has a reason. At most three frames apart, because they must be neighbours in the sequence. At most 30 seconds apart by the EXIF clock, because file numbers can hide gaps of minutes. And similar colours, because two different riders can pass the same spot. The output is the riders table, one row per rider event. These two rows are real riders at location 4.");
}
{
  const s = content("Backup", "BACKUP", "Backup: the ROI file");
  const iw = 6.9, ih = iw / (1920 / 1088);
  s.addImage({ path: IMG("roi.jpg"), x: M, y: TOP, w: iw, h: ih, altText: "Camera view with the sidewalk in blue, the bike lane in green, the travel lane in red and a black arrow for the traffic direction", objectName: "Annotated camera view" });
  const py = TOP + ih + 0.2;
  pill(s, "Sidewalk", M, py, 1.5, C.accent2);
  pill(s, "Bike lane", M + 1.65, py, 1.5, C.accent1);
  pill(s, "Travel lane", M + 3.3, py, 1.6, C.accent3);
  pill(s, "Arrow: traffic flow", M + 5.05, py, 1.85, C.text1);
  const cx = M + iw + 0.4, cw = CW - iw - 0.4;
  card(s, cx, TOP, cw, ih, C.text1);
  const code = ['{', ' "location_id": "loc_04",', ' "image_size": {"w": 1920, "h": 1088},', ' "rois": {', '  "sidewalk":  [[[181.7, 496.3], ...]],', '  "bike_lane": [[...]],', '  "roadway":   [[...]],', '  "crosswalk": []', ' },', ' "flow": {"type": "arrow",', '  "vector": {"x1": 524.6, "y1": 586.8,', '             "x2": 1357.1, "y2": 872.7}}', '}'];
  text(s, code.map((l, i) => ({ text: l, options: { breakLine: i < code.length - 1 } })), { x: cx + 0.22, y: TOP + 0.2, w: cw - 0.44, h: ih - 0.4, fontFace: "Courier New", fontSize: 12, color: C.background1, valign: "middle" });
  text(s, "configs/locations_new/loc_04.json. Drawn once per view; the arrow follows how vehicles actually move.", { x: cx, y: py - 0.08, w: cw, h: 0.6, fontSize: 13, color: C.text2, valign: "middle" });
  s.addNotes("The stills do not know what a sidewalk is, so I added one small spatial layer per camera. I drew polygons for the sidewalk, the bike lane and the travel lane, and one arrow for the traffic direction in the lane nearest the camera, and saved it as JSON. It is the urban-data equivalent of joining a street-network layer to point data, except the coordinates are in pixels. I set the arrow from how vehicles move in the images, not from a map: an earlier version had one arrow backwards, and it flipped every direction label at that site.");
}
{
  const s = content("Backup", "BACKUP", "Backup: the ROI join, before and after");
  const J = JOIN.R86_second, [bx1, by1, bx2, by2] = J.box;
  const iw = 3.65, ih = imgH(iw, 840, 456), g = 0.2;
  [["roi_zoom_raw.jpg", "What the detector gives"], ["roi_zoom_join.jpg", "Joined with the ROI"]].forEach((f, i) => {
    const x = M + i * (iw + g);
    s.addImage({ path: IMG(f[0]), x, y: TOP, w: iw, h: ih, altText: i ? "The same still with the sidewalk, bike lane and travel lane polygons drawn over it and five points along the bottom edge of the box" : "Close-up of a cyclist on the sidewalk with a detection box", objectName: nm("ROI join image") });
    pill(s, f[1], x + 0.12, TOP + 0.12, 2.3, C.text1, null, 0.34);
  });
  const ty = TOP + ih + 0.25, tw = 2 * iw + g;
  text(s, "THE JOIN ADDS ONE COLUMN TO THE DETECTION ROW", { x: M, y: ty, w: tw, h: 0.3, fontSize: 12, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
  const votes = J.votes.filter((v) => v === "sidewalk").length;
  dataTable(s, ["", "img", "x1", "y1", "x2", "y2", "facility"], [["before", "IM_21655.JPG", bx1, by1, bx2, by2, "?"], ["after", "IM_21655.JPG", bx1, by1, bx2, by2, `sidewalk (${votes} of 5 points)`]], { x: M, y: ty + 0.36, w: tw, colW: [0.85, 1.6, 0.62, 0.62, 0.62, 0.62, tw - 4.93], rowH: 0.4, fontSize: 12, align: ["left", "left", "right", "right", "right", "right", "left"] });
  source(s, "Rider 86, second still. Box read from the review image (about " + String.fromCharCode(177) + "2 px), polygons from loc_04.json.", ty + 0.36 + 1.2 + 0.05);
  const rx = M + tw + 0.35, rw = CW - tw - 0.35;
  card(s, rx, TOP, rw, 3.0);
  text(s, "Three questions the pixels cannot answer", { x: rx + 0.25, y: TOP + 0.15, w: rw - 0.5, h: 0.5, fontSize: 15, bold: true, valign: "middle" });
  const qs = [["Where is the bike lane in this image?", "the polygons"], ["Which way does traffic go here?", "the flow arrow"], ["Which part of the frame do we study?", "only what the polygons cover"]];
  qs.forEach((q, i) => {
    const y = TOP + 0.75 + i * 0.72;
    text(s, [{ text: q[0], options: { breakLine: true } }, { text: String.fromCharCode(8594) + " " + q[1], options: { bold: true, color: C.accent1 } }], { x: rx + 0.25, y, w: rw - 0.5, h: 0.66, fontSize: 13 });
  });
  darkNote(s, rx, TOP + 3.2, rw, BOTTOM - TOP - 3.2, "A spatial join,", "in pixel coordinates: points from the boxes, polygons from the ROI. Without it the boxes are only coordinates.", 14);
  s.addNotes(`Why do we need a region of interest at all? Because a detector gives coordinates, not places. On the left is what the detector says about rider 86: a box from about x ${bx1} to ${bx2} and y ${by1} to ${by2} pixels. That is all. It does not know where the bike lane is, which way traffic goes, or which part of the frame matters. The ROI answers those three questions. When I join the box to the polygons, the five points along the bottom of the box all fall inside the sidewalk polygon, so the detection row gains one column: facility equals sidewalk. In data terms it is a point-in-polygon spatial join, just in pixel coordinates instead of latitude and longitude. Notice also that the rider's body overlaps the bike lane and the road behind them. That is why the next slide uses the bottom of the box.`);
}
{
  const s = content("Backup", "BACKUP", "Backup: six tables, from pixels to places");
  const stg = RO.deckData("stage_counts_new.csv");
  const sum = (k) => (stg ? stg.reduce((a, r) => a + +r[k], 0) : null);
  const T = RO.TOTALS;
  const boxes = [
    ["Raw stills", "JPEG + EXIF", RO.fmt(T.img) + " images", "INPUT"],
    ["capture_index.csv", "one row per image: name, number, time", RO.fmt(T.img) + " rows", "INPUT"],
    ["detections_raw.csv", "one row per bicycle box", stg ? RO.fmt(sum("detections_raw")) + " rows" : "one per box", "DETECT"],
    ["detections_riders.csv", "clean boxes with rider id and facility", stg ? RO.fmt(sum("detections_final")) + " rows" : "after cleaning", "CLEAN"],
    ["riders.csv", "one row per rider event", RO.fmt(T.ev) + " rows", "STRUCTURE"],
    ["all_locations_summary.csv", "one row per camera", "19 rows", "OUTPUT"],
  ];
  const gap = 0.3, bw = (CW - 5 * gap) / 6, bh = 2.3, y = TOP;
  boxes.forEach((b, i) => {
    const x = M + i * (bw + gap), last = i === 5, first = i === 0;
    card(s, x, y, bw, bh, last ? C.accent1 : first ? C.text1 : C.background2);
    const dark = last || first;
    text(s, b[3], { x: x + 0.12, y: y + 0.1, w: bw - 0.24, h: 0.26, fontSize: 10, bold: true, charSpacing: 1, color: dark ? C.accent5 : C.accent1, valign: "middle" });
    text(s, b[0].replace(/_/g, "_\u200B"), { x: x + 0.12, y: y + 0.4, w: bw - 0.24, h: 0.55, fontSize: 12, bold: true, color: dark ? C.background1 : C.text1, valign: "middle" });
    text(s, b[1], { x: x + 0.12, y: y + 1.0, w: bw - 0.24, h: 0.75, fontSize: 12, color: dark ? C.background2 : C.text2 });
    text(s, b[2], { x: x + 0.12, y: y + bh - 0.48, w: bw - 0.24, h: 0.36, fontSize: 15, bold: true, color: last ? C.background1 : first ? C.accent5 : C.accent6, valign: "middle" });
    if (i < 5) chevron(s, x + bw + (gap - 0.22) / 2, y + bh / 2 - 0.18);
  });
  const y2 = y + bh + 0.35, h2 = BOTTOM - y2, w3 = (CW - 2 * 0.3) / 3;
  [["Joined in: the ROI", "Polygons and the flow arrow turn box coordinates into facility and direction."], ["Written alongside: audit files", "stationary_objects.csv, excluded_zone_dets.csv, second_pass_dets.csv: every box removed or added."], ["Checked against: the hand count", "manual_counts_new.csv checks the output and never tunes it."]].forEach((c, i) => {
    const x = M + i * (w3 + 0.3);
    card(s, x, y2, w3, h2);
    text(s, [{ text: c[0], options: { bold: true, fontSize: 15, breakLine: true } }, { text: c[1], options: { fontSize: 13, color: C.text2 } }], { x: x + 0.22, y: y2 + 0.08, w: w3 - 0.44, h: h2 - 0.16, valign: "middle", paraSpaceAfter: 4 });
  });
  s.addNotes("Before the results, a recap of the data lineage. Six tables in a row, each one the output of a stage you have just seen: an index of every image with its time, one row per bicycle box, the clean boxes with rider ids and facilities, one row per rider, and finally one row per camera. Three things sit beside the chain: the ROI joined in to give facility and direction, the audit files for every cleaning decision, and the hand count, which checks the output but never tunes it.");
}
{
  const s = content("Backup", "BACKUP", "Backup: pipeline output, one row per camera");
  RO.drawRealTable(s, { C, M, CW, TOP, DATA, y1: 6.3 });
  source(s, SRC + ". Per-camera wrong-way rates rest on few direction calls, so only the pooled rate is compared with the hand count.");
  s.addNotes("And this is the usable dataset, the actual output file: one row per camera. Images, events, the facility split, how many events got a direction, and the pipeline's own wrong-way rate. Notice how wide the intervals in the last column are. Most cameras have only a handful of direction calls, so I do not use those per-camera rates. The facility columns cover every event, and those I use.");
}
{
  const s = content("Backup", "BACKUP", "Backup: the hand-count table");
  const order = { BL: 0, SW: 1, MX: 2 };
  const csv = RO.readCsv(path.join("..", "manual.csv"));
  const byLoc = Object.fromEntries(csv.map((r) => [r.loc, r]));
  const rows = DATA.rows.slice().sort((a, b) => order[a.type] - order[b.type] || b.total - a.total).map((r) => {
    const m = byLoc[r.loc];
    return ["Loc " + r.loc, m.fwd_bl, m.fwd_sw, m.fwd_rd, m.ww_bl, m.ww_sw, m.ww_rd, m.total];
  });
  const sumc = (k) => csv.reduce((a, r) => a + +r[k], 0);
  rows.push(["Total", ...["fwd_bl", "fwd_sw", "fwd_rd", "ww_bl", "ww_sw", "ww_rd", "total"].map((k) => RO.fmt(sumc(k)))]);
  const lw = 8.2;
  dataTable(s, ["Deployment", "With, lane", "With, walk", "With, road", "Wrong, lane", "Wrong, walk", "Wrong, road", "Events"], rows, { x: M, y: TOP, w: lw, colW: [1.2, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0], rowH: (6.3 - TOP) / (rows.length + 1), fontSize: 10, margin: [0.01, 0.08, 0.01, 0.08], bold: (i) => i === rows.length - 1 });
  source(s, "Source: data/manual_counts_new.csv. Lane = bike lane, walk = sidewalk, road = travel lane.");
  const rx = M + lw + 0.35, rw = CW - lw - 0.35, gap = 0.2, ch = (4.35 - 2 * gap) / 3;
  const items = [
    ["How it was made", "I reviewed every capture at the 19 deployments and tallied each cyclist by facility and direction."],
    ["1,963 " + String.fromCharCode(8594) + " 1,943", "20 street crossings have no with or against, so they leave the direction analysis."],
    ["One-way use", "It checks the pipeline. It never sets a threshold."],
  ];
  items.forEach((it, i) => {
    const y = TOP + i * (ch + gap), last = i === 2;
    card(s, rx, y, rw, ch, last ? C.text1 : C.background2);
    text(s, [{ text: it[0], options: { bold: true, fontSize: 17, color: last ? C.accent5 : C.text1, breakLine: true } }, { text: it[1], options: { fontSize: 13, color: last ? C.background1 : C.text2 } }], { x: rx + 0.22, y: y + 0.06, w: rw - 0.44, h: ch - 0.12, valign: "middle", paraSpaceAfter: 3 });
  });
  s.addNotes("This is the ground-truth dataset, also a real file. I reviewed every capture at the 19 deployments and tallied each cyclist by facility, bike lane, sidewalk or travel lane, and by direction, with or against the flow. That gives 1,963 events; the 20 that were crossing the street have no with or against, which leaves 1,943. The rule I kept: this table only checks the pipeline. It was never used to choose a threshold, otherwise the check would be circular.");
}
{
  const s = content("Backup", "BACKUP", "Backup: facility shares, pipeline vs hand count");
  const ag = RO.agreement(DATA.rows);
  const rows = DATA.rows.filter((r) => r.total >= 10).sort((a, b) => b.sw - a.sw);
  const cw = 7.5;
  s.addChart(pres.charts.BAR, [
    { name: "Hand count", labels: rows.map((r) => r.loc), values: rows.map((r) => Math.round(r.sw * 100)) },
    { name: "Pipeline", labels: rows.map((r) => r.loc), values: rows.map((r) => Math.round(RO.pipeShares(r.loc).sw * 100)) },
  ], {
    x: M, y: TOP, w: cw, h: CH, barDir: "col", barGrouping: "clustered", barGapWidthPct: 60, chartColors: [H.dk1, H.accent2],
    showTitle: true, title: "Share of events with the sidewalk as main facility (%)", titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: H.dk1,
    showLegend: true, legendPos: "t", legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: H.dk2,
    catAxisLabelFontFace: AX.fontFace, catAxisLabelColor: AX.color, catAxisLabelFontSize: AX.size,
    valAxisLabelFontFace: AX.fontFace, valAxisLabelColor: AX.color, valAxisLabelFontSize: AX.size, valAxisMinVal: 0, valAxisMaxVal: 100,
    valGridLine: GRID, catGridLine: { style: "none" },
    altText: "Column chart comparing the sidewalk share from the hand count and from the pipeline at the 16 cameras with at least 10 events", objectName: "Facility share validation chart",
  });
  const rx = M + cw + 0.4, rw = CW - cw - 0.4, gap = 0.2, sh = (CH - 2 * gap) / 3;
  statCard(s, rx, TOP, rw, sh, ag.r.toFixed(2), "correlation of facility shares, pipeline vs hand count", "All three shares, 16 cameras with 10+ events", C.accent1);
  statCard(s, rx, TOP + sh + gap, rw, sh, ag.mae.toFixed(2), "mean absolute error per share", "About five points of share", C.accent1);
  statCard(s, rx, TOP + 2 * (sh + gap), rw, sh, `${ag.typeHits} of 19`, "location types reproduced from the pipeline's own shares", `Misses: ${ag.misses.map((l) => "Loc " + l).join(" and ")}, 6 hand-counted events or fewer`, C.accent1, 2.0);
  s.addNotes(`Second check, the facility variable. The sidewalk share from the pipeline and from my hand count line up closely. Across all three shares the correlation is ${ag.r.toFixed(2)} and the average error is about five points. Running my classification rule on the pipeline's shares gives the same location type at ${ag.typeHits} of 19 cameras; the two misses are the smallest ones.`);
}
{
  const s = content("Backup", "BACKUP", "Backup: every wrong-way call checked");
  const gap = 0.3, tw = (CW - 2 * gap) / 3, th = 1.85;
  [["49 of 49", "wrong-way calls confirmed by eye against their review image", C.accent1], ["18.3% vs 21.5%", "wrong-way rate: pipeline (49 of 268) against the hand count (418 of 1,943)", C.text1], ["14.7%", "of events get an automated direction at all", C.accent3]].forEach((t, i) => statTile(s, M + i * (tw + gap), TOP, tw, th, t[0], t[1], t[2]));
  const y2 = TOP + th + 0.3, h2 = BOTTOM - y2, iw = h2 * (2100 / 595);
  s.addImage({ path: IMG("event_wrong_way.jpg"), x: M, y: y2, w: iw, h: h2, altText: "Review image exported for one wrong-way call, showing both stills, the movement arrow and the flow arrow", objectName: "Review image" });
  const rx = M + iw + 0.3, rw = CW - iw - 0.3;
  card(s, rx, y2, rw, h2, C.text1);
  text(s, [{ text: "Read this carefully", options: { bold: true, color: C.accent5, fontSize: 15, breakLine: true } }, { text: "Events with a clean pair are not a random sample. This checks agreement in aggregate, not event by event.", options: { color: C.background1, fontSize: 13 } }], { x: rx + 0.25, y: y2 + 0.1, w: rw - 0.5, h: h2 - 0.2, valign: "middle", paraSpaceAfter: 4 });
  s.addNotes("Third check, direction. Every wrong-way call is exported as a review image like this one, and all 49 were correct. The pooled rate agrees with the hand count, 18.3 against 21.5 percent. But only 14.7 percent of events get an automated direction, and they are not a random sample, so the direction results that follow come from the hand count.");
}
{
  const s = content("Backup", "BACKUP", "Backup: presence is not use");
  const rows = DATA.rows.filter((r) => r.type === "SW" && r.loc !== "21").sort((a, b) => b.sw - a.sw);
  const cw = 6.6;
  s.addChart(pres.charts.BAR, [{ name: "Sidewalk share", labels: rows.map((r) => "Loc " + r.loc), values: rows.map((r) => Math.round(r.sw * 100)) }], {
    x: M, y: TOP, w: cw, h: CH, barDir: "bar", barGapWidthPct: 55, chartColors: [H.accent2],
    showTitle: true, title: "Riders on the sidewalk, at locations that have a bike lane (%)", titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: H.dk1,
    showLegend: false, showValue: true, dataLabelPosition: "outEnd", dataLabelFontFace: "+mn-lt", dataLabelFontSize: 12, dataLabelColor: H.dk1, dataLabelFormatCode: '0"%"',
    catAxisOrientation: "maxMin", catAxisLabelFontFace: AX.fontFace, catAxisLabelColor: AX.color, catAxisLabelFontSize: AX.size,
    valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 100, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    altText: "Bar chart of the sidewalk share at the five sidewalk-dominant deployments that have a bike lane, from 69 to 81 percent", objectName: "Sidewalk share chart",
  });
  const rx = M + cw + 0.4, rw = CW - cw - 0.4, gap = 0.2, sh = (CH - 2 * gap) / 3;
  statCard(s, rx, TOP, rw, sh, "18 of 19", "deployments have a bike lane in view", "Six of the 19 are still sidewalk dominant", C.accent1, 2.0);
  statCard(s, rx, TOP + sh + gap, rw, sh, "69%", "of riders at Loc 08 stayed on the sidewalk beside a bike lane", `148${NB}of${NB}214 events`, C.accent2, 2.0);
  darkNote(s, rx, TOP + 2 * (sh + gap), rw, sh, "Necessary, not sufficient.", "An inventory would mark all of these streets as served.", 15);
  s.addNotes("This is what an infrastructure inventory cannot show. Eighteen of the 19 deployments have a bike lane in view, and six are still sidewalk dominant. At these five, between 69 and 81 percent of riders use the sidewalk anyway. At location 8, 69 percent of 214 riders stayed on the sidewalk right next to a bike lane. A facility is necessary for its use, but not sufficient.");
}
{
  const s = content("Backup", "BACKUP", "Backup: hand-count shares for all 19 deployments");
  const typeName = { BL: "Bike-lane dominant", SW: "Sidewalk dominant", MX: "Mixed" };
  const order = { BL: 0, SW: 1, MX: 2 };
  const rows = DATA.rows.slice().sort((a, b) => order[a.type] - order[b.type] || b.total - a.total).map((r) => ["Loc " + r.loc, typeName[r.type], r.total, r.pipe, r.sw.toFixed(2), r.bl.toFixed(2), r.rd.toFixed(2), `${r.ww.toFixed(2)} (${r.ww_n}/${r.total})`]);
  dataTable(s, ["Location", "Type", "Events", "Pipeline", "Sidewalk", "Bike lane", "Travel lane", "Wrong-way rate"], rows, { x: M, y: TOP, w: CW, colW: [1.4, 2.5, 1.2, 1.2, 1.3, 1.3, 1.43, 1.8], rowH: CH / 20, fontSize: 10, align: ["left", "left", "right", "right", "right", "right", "right", "right"] });
  s.addNotes("Backup: the full table from the hand count. Rates at deployments with fewer than ten events, locations 2, 21 and 25, should be read with caution.");
}
{
  const s = content("Backup", "BACKUP", "Backup: robustness checks");
  const items = [["Thresholds", "0 changes", "Moving the dominance threshold to 0.55 or 0.65 and the gap to 0.15 or 0.25 changes no assignment."], ["Clustering", "19 of 19", "K-means with three clusters on the same shares gives the identical grouping."], ["Repeated views", "2 of 2", "Both pairs of repeated camera positions get the same type and similar shares."], ["Independence", "0.87", "Dropping the second view of each repeated pair leaves the correlation unchanged (14 deployments)."], ["History", "16.6 to 21.9%", "Wrong-way share in the 2011 to 2018 volunteer counts. This project: 21.5%."], ["Small samples", "3 excluded", "Deployments with fewer than 10 events are kept out of the correlation."]];
  const gap = 0.3, cw = (CW - 2 * gap) / 3, ch = (CH - gap) / 2;
  items.forEach((it, i) => {
    const x = M + (i % 3) * (cw + gap), y = TOP + Math.floor(i / 3) * (ch + gap);
    card(s, x, y, cw, ch);
    text(s, it[0].toUpperCase(), { x: x + 0.25, y: y + 0.15, w: cw - 0.5, h: 0.3, fontSize: 12, bold: true, color: C.text2, charSpacing: 1.5, valign: "middle" });
    text(s, it[1], { x: x + 0.25, y: y + 0.5, w: cw - 0.5, h: 0.65, fontSize: 28, bold: true, color: C.accent1, valign: "middle" });
    text(s, it[2], { x: x + 0.25, y: y + 1.2, w: cw - 0.5, h: ch - 1.3, fontSize: 13, color: C.text2 });
  });
  s.addNotes("Backup: the type assignments and the correlation survive threshold changes, clustering, repeated views and dropping small samples.");
}
{
  const s = content("Backup", "BACKUP", "Backup: not only composition");
  const cw = 6.6;
  s.addChart(pres.charts.BAR, [{ name: "Wrong-way rate inside the bike lane", labels: ["Loc 17", "All bike lane riders", "Loc 19-2", "Loc 19"], values: [1.0, 4.6, 16.1, 19.4] }], {
    x: M, y: TOP, w: cw, h: CH, barDir: "bar", barGapWidthPct: 55, chartColors: [H.accent3],
    showTitle: true, title: "Wrong-way rate among bike lane riders only (%)", titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: H.dk1,
    showLegend: false, showValue: true, dataLabelPosition: "outEnd", dataLabelFontFace: "+mn-lt", dataLabelFontSize: 12, dataLabelColor: H.dk1, dataLabelFormatCode: '0.0"%"',
    catAxisOrientation: "maxMin", catAxisLabelFontFace: AX.fontFace, catAxisLabelColor: AX.color, catAxisLabelFontSize: AX.size,
    valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 25, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    altText: "Bar chart: wrong-way rate among bike lane riders is 1.0 percent at Loc 17, 4.6 percent overall, 16.1 percent at Loc 19-2 and 19.4 percent at Loc 19", objectName: "Bike lane wrong-way chart",
  });
  const rx = M + cw + 0.4, rw = CW - cw - 0.4, gap = 0.2, sh = (CH - 2 * gap) / 3;
  statCard(s, rx, TOP, rw, sh, "4x", "the overall bike lane rate, at one location", `Loc 19: 12${NB}of${NB}62. Loc 17: 4${NB}of${NB}417`, C.accent3, 1.2);
  statCard(s, rx, TOP + sh + gap, rw, sh, "2", "camera positions at that location give the same answer", "Loc 19 and its repeat view Loc 19-2", C.accent1, 1.2);
  darkNote(s, rx, TOP + 2 * (sh + gap), rw, sh, "A sidewalk screen would miss it.", "Only 5% of riders at Loc 19 use the sidewalk.", 15);
  s.addNotes("Backup: inside the bike lane alone, the wrong-way rate ranges from 1 percent at location 17 to 19 percent at location 19, and both views of location 19 agree. So it is not only composition.");
}

async function dropEmptyChartPoints(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  let n = 0;
  for (const name of Object.keys(zip.files)) {
    if (!/^ppt\/charts\/chart\d+\.xml$/.test(name)) continue;
    const xml = await zip.file(name).async("string");
    const out = xml.replace(/<c:pt idx="\d+"><c:v><\/c:v><\/c:pt>/g, () => { n++; return ""; });
    if (out !== xml) zip.file(name, out);
  }
  fs.writeFileSync(file, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  return n;
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  const dropped = await dropEmptyChartPoints(OUT);
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT, "| empty chart points dropped:", dropped, "| timeline data:", RO.deckData("capture_daily_new.csv") ? "yes" : "no");
})().catch((e) => { console.error(e.stack || e); process.exit(1); });
