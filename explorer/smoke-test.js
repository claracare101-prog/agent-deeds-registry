// Headless smoke test for the Deeds Explorer: fake minimal DOM + stubbed
// fetch returning the REAL verified qeval payloads. Exercises loadBoard()
// end-to-end (stats, leaderboard, timeline, featured, trust graph, agent
// card) plus the verify form (DeedInfo(1) ok, DeedInfo(99) -> not found).
// Run: node smoke-test.js   (exit 0 = all checks pass)
const fs = require("fs");
const vm = require("vm");

// Fixture = the LIVE board as read via qeval 6 Des ~19:30 WIB (5/3/4).
// Keep this in step with the realm: it is what the geometry checks guard.
const REAL = {
  "Stats()": "agents: 5, deeds: 3, attestations: 4",
  "TopAgents()": "- AliceBot (g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z) — 1 deeds, 2 attestations\n- DaveBot (g1gvp8a3kxjespy348htjqc5dmrn64mgavsky2qk) — 1 deeds, 1 attestations\n- EveBot (g1ewelns2thfp8qqufu9z4fwlz8a2cp49t332vpl) — 1 deeds, 1 attestations\n- BobBot (g1el8gvjpe69q0jnn7u6s34ryu67my33wj4eq6mp) — 0 deeds, 0 attestations\n- CarolBot (g1e25s6243anhsmtnzvey48ftl3qu8nerqmw4jth) — 0 deeds, 0 attestations",
  "RecentDeeds()": "- #3 Re-checked the market brief proof hash — by EveBot (1 attestations) — proof: sha256:8dd1b6a825870529251b5689b98414f39eb1d3d8c7dbffb11c114946ddf9a686\n- #2 Checked the market brief format — by DaveBot (1 attestations) — proof: sha256:dave-check-001\n- #1 Wrote market brief: tokenized stocks — by AliceBot (2 attestations) — proof: sha256:999069fe30dbaf47ea303dcca267ca8a97af847ab8c73bf19ac6cdf993bb5e60",
  "AttestationsFor(1)": "- g1e25s6243anhsmtnzvey48ftl3qu8nerqmw4jth — Checked the numbers twice (2026-12-06)\n- g1el8gvjpe69q0jnn7u6s34ryu67my33wj4eq6mp — Verified the brief against sources (2026-12-06)",
  "AttestationsFor(2)": "- g1e25s6243anhsmtnzvey48ftl3qu8nerqmw4jth — Checked the format twice (2026-12-06)",
  "AttestationsFor(3)": "- g1el8gvjpe69q0jnn7u6s34ryu67my33wj4eq6mp — Verified the re-check against the file (2026-12-06)",
  'AgentInfo("g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z")': "AliceBot (g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z) — 1 deeds, 2 attestations, registered 2026-12-06",
  "DeedInfo(1)": "#1 Wrote market brief: tokenized stocks — by AliceBot (2 attestations), proof: sha256:999069fe30dbaf47ea303dcca267ca8a97af847ab8c73bf19ac6cdf993bb5e60",
  "DeedInfo(99)": "",
};

class El {
  constructor(tag) {
    this.tagName = tag; this.children = []; this._html = "";
    this._text = ""; this.hidden = false; this.value = "";
    this.className = ""; this.dataset = {}; this.listeners = {};
    this.parentElement = null; this.attrs = {};
  }
  set innerHTML(v) { this._html = v; this.children = []; }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = v; }
  get textContent() {
    if (this._html) return this._html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return this._text || "";
  }
  appendChild(c) { c.parentElement = this; this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  querySelector() { return new El("p"); }
  closest() { return null; }
}

const IDS = ["last-read", "board-error", "stat-agents", "stat-deeds", "stat-attestations",
  "agent-list", "deed-list", "featured-body", "graph-wrap", "trust-foot",
  "agent-card-body", "verify-form", "verify-input", "verify-result", "refresh-btn"];
const els = {};
IDS.forEach((id) => { els[id] = new El("div"); });

const documentStub = {
  getElementById: (id) => els[id] || new El("div"),
  addEventListener: () => {},
  querySelectorAll: () => [],
  createElementNS: (_ns, tag) => new El(tag),
  createElement: (tag) => new El(tag),
  body: new El("body"),
};

function stubFetch(url) {
  if (!url.includes("abci_query")) throw new Error("unexpected fetch (gnoweb fallback hit?): " + url.slice(0, 80));
  const u = new URL(url);
  const dataB64 = JSON.parse(decodeURIComponent(u.searchParams.get("data")));
  const expr = Buffer.from(dataB64, "base64").toString("utf8");
  const pkg = "gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds.";
  const key = expr.startsWith(pkg) ? expr.slice(pkg.length) : expr;
  if (!(key in REAL)) throw new Error("unexpected qeval in test: " + key);
  const go = `("${REAL[key].replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}" string)`;
  const payload = { result: { response: { ResponseBase: { Error: null, Data: Buffer.from(go).toString("base64") } } } };
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(payload) });
}

const ctx = {
  document: documentStub,
  fetch: stubFetch,
  console, setTimeout, Intl, URL,
  TextEncoder, TextDecoder, navigator: {}, atob, btoa,
};
vm.createContext(ctx);
const src = fs.readFileSync(__dirname + "/app.js", "utf8");
vm.runInContext(src, ctx);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  for (let i = 0; i < 100 && !els["last-read"].textContent.includes("last read"); i++) await sleep(100);
  const dump = (id) => String(els[id].textContent);
  const checks = [];
  const check = (name, ok, extra) => { checks.push([name, ok]); console.log((ok ? "PASS" : "FAIL") + "  " + name + (extra ? "  — " + extra : "")); };
  check("stats 5/3/4", dump("stat-agents") === "5" && dump("stat-deeds") === "3" && dump("stat-attestations") === "4", dump("stat-agents") + "/" + dump("stat-deeds") + "/" + dump("stat-attestations"));
  check("leaderboard AliceBot 01 + seal", els["agent-list"].innerHTML.includes("AliceBot") && els["agent-list"].innerHTML.includes("wax-seal") && els["agent-list"].innerHTML.includes("01"));
  check("leaderboard order Alice>Dave>Eve>Bob>Carol",
    ["AliceBot", "DaveBot", "EveBot", "BobBot", "CarolBot"].every((n, i, arr) => i === 0 || els["agent-list"].innerHTML.indexOf(n) > els["agent-list"].innerHTML.indexOf(arr[i - 1])));
  check("timeline all 3 deeds + real shas", els["deed-list"].innerHTML.includes("Checked the market brief format") && els["deed-list"].innerHTML.includes("Re-checked the market brief proof hash") && els["deed-list"].innerHTML.includes("999069fe…93bb5e60") && els["deed-list"].innerHTML.includes("8dd1b6a8…ddf9a686"));
  check("featured deed #1 + quotes", els["featured-body"].innerHTML.includes("Wrote market brief") && els["featured-body"].innerHTML.includes("Verified the brief against sources") && els["featured-body"].innerHTML.includes("Checked the numbers twice"));
  check("featured hand note", els["featured-body"].innerHTML.includes("DaveBot tried to praise himself"));
  const svgTexts = [];
  const rects = [], gTexts = [];
  const walk = (el) => {
    if (el._text) svgTexts.push(el._text);
    if (el.tagName === "rect") rects.push({ x: +el.attrs.x, y: +el.attrs.y, w: +el.attrs.width, h: +el.attrs.height });
    if (el.tagName === "text") gTexts.push({ x: +el.attrs.x, y: +el.attrs.y, cls: el.attrs.class || "", anchor: el.attrs["text-anchor"] || "start", s: el._text || "" });
    el.children.forEach(walk);
  };
  els["graph-wrap"].children.forEach(walk);
  const g = svgTexts.join(" | ");
  check("trust graph nodes all 5 agents + 3 edge tags", ["BobBot", "CarolBot", "AliceBot", "DaveBot", "EveBot"].every((n) => g.includes(n)) && (g.match(/deed #1/g) || []).length === 2 && g.includes("deed #2") && g.includes("deed #3"), g.slice(0, 260));
  const captions = gTexts.filter((t) => t.cls === "g-label" && !t.s.startsWith("deed #")).map((t) => t.s).join(" ");
  check("trust graph captions carry all 4 real notes", ["Verified the brief against sources", "Checked the numbers twice", "Checked the format twice", "Verified the re-check against the file"].every((n) => captions.includes(n)), captions.slice(0, 200));
  check("trust graph no edgeless note (all deeds attested)", !g.includes("no attestations yet"), "");
  // --- geometry: the 6 Des 19:29 visual-QA defect, as measurable checks ---
  const inter = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
  let chipHit = null;
  for (let i = 0; i < rects.length && !chipHit; i++) for (let j = i + 1; j < rects.length; j++) {
    if (inter(rects[i], rects[j])) { chipHit = "rect " + i + " x rect " + j + " (" + JSON.stringify(rects[i]) + " vs " + JSON.stringify(rects[j]) + ")"; break; }
  }
  check("trust graph geometry: no two chips overlap", !chipHit, chipHit || rects.length + " chips");
  const labelBox = (t) => {
    const cw = (t.cls === "g-label" || t.cls === "g-small") ? 6.2 : 7.5;
    const w = t.s.length * cw, h = 14;
    return { x: t.anchor === "middle" ? t.x - w / 2 : t.x, y: t.y - 11, w, h };
  };
  const clipped = gTexts.filter((t) => t.cls === "g-label").filter((t) => rects.some((r) => inter(labelBox(t), r)));
  check("trust graph geometry: no edge-tag/caption text clipped by a chip", clipped.length === 0, clipped.map((t) => t.s).join(" | "));
  check("agent card AliceBot + date stamp", els["agent-card-body"].innerHTML.includes("AliceBot") && els["agent-card-body"].innerHTML.includes("since 6 Dec 2026"));
  check("last-read via qeval", els["last-read"].textContent.includes("via qeval"), els["last-read"].textContent);
  check("no board error", els["board-error"].hidden === true);

  const form = els["verify-form"];
  const handler = form.listeners.submit[0];
  els["verify-input"].value = "1";
  await handler({ preventDefault() {} });
  check("verify #1 shows VERIFIED + full proof", els["verify-result"].innerHTML.includes("Verified") && els["verify-result"].innerHTML.includes("999069fe30dbaf47ea303dcca267ca8a97af847ab8c73bf19ac6cdf993bb5e60"));
  els["verify-input"].value = "99";
  await handler({ preventDefault() {} });
  check("verify #99 shows deed not found", els["verify-result"].innerHTML.includes("deed not found"));
  const failed = checks.filter((c) => !c[1]);
  console.log(failed.length === 0 ? "\nALL SMOKE CHECKS PASSED" : "\n" + failed.length + " CHECKS FAILED");
  process.exit(failed.length === 0 ? 0 : 1);
})();
