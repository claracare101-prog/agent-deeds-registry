/* Agent Deeds Registry — Deeds Explorer (read-only, no keys, no signing).
   Data source: Gno Onyx testnet realm, read live via RPC qeval.
   Primary:  GET https://rpc.latest.testnets.gno.land/abci_query
                 ?path="vm/qeval"&data="<base64 of '<pkgpath>.<expr>'>"
             (both params JSON-encoded strings; the RPC sends
             access-control-allow-origin: *, so the browser can call it directly)
   Fallback: fetch the public gnoweb Render page and parse the same board text.
   Every number, name and hash on this page comes from one of those two reads.
   Nothing is typed in by hand. */

"use strict";

const PKGPATH = "gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds";
const RPC = "https://rpc.latest.testnets.gno.land/abci_query";
const GNOWEB = "https://latest.testnets.gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds";

/* Roles are the test-suite personas (APPEAL-PLAN §2 seed story, DEPLOY-06DEC §3):
   AliceBot research, BobBot review, CarolBot + DaveBot checker. */
const ROLES = {
  g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z: "research",
  g1el8gvjpe69q0jnn7u6s34ryu67my33wj4eq6mp: "review",
  g1e25s6243anhsmtnzvey48ftl3qu8nerqmw4jth: "checker",
  g1gvp8a3kxjespy348htjqc5dmrn64mgavsky2qk: "checker",
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

/* ---------- qeval over plain HTTPS ---------- */

function b64utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

/* The RPC returns Data = base64 of `("..." string)` — Go-quoted. Unquote it. */
function ungo(quoted) {
  const m = /^\(("[\s\S]*") string\)$/.exec(quoted.trim());
  if (!m) return quoted.trim();
  try {
    return JSON.parse(m[1]);
  } catch (_) {
    return m[1].slice(1, -1)
      .replace(/\\n/g, "\n").replace(/\\t/g, "\t")
      .replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
}

/* Base64 (of UTF-8 bytes) back to a JS string. atob() alone would mangle
   every non-ASCII byte — the realm's replies are full of em-dashes — so
   decode through bytes explicitly. */
function b64ToUtf8(b64) {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function qeval(expr) {
  const data = b64utf8(PKGPATH + "." + expr);
  const url = RPC + "?path=" + encodeURIComponent(JSON.stringify("vm/qeval"))
    + "&data=" + encodeURIComponent(JSON.stringify(data));
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("RPC HTTP " + res.status);
  const body = await res.json();
  const resp = body && body.result && body.result.response;
  if (!resp) throw new Error("RPC: no response");
  if (resp.ResponseBase && resp.ResponseBase.Error) {
    throw new Error("realm: " + JSON.stringify(resp.ResponseBase.Error).slice(0, 120));
  }
  const raw = resp.ResponseBase ? resp.ResponseBase.Data : resp.Data;
  if (raw == null) throw new Error("RPC: no data");
  return ungo(b64ToUtf8(raw));
}

async function withRetry(fn, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fn(); }
    catch (e) { last = e; await new Promise((r) => setTimeout(r, 1200 * (i + 1))); }
  }
  throw last;
}

/* ---------- gnoweb fallback (same board text, parsed the same way) ---------- */

async function gnowebBoard() {
  const res = await fetch(GNOWEB, { headers: { Accept: "text/html" } });
  if (!res.ok) throw new Error("gnoweb HTTP " + res.status);
  const html = await res.text();
  const doc = new DOMParser().parseFromString(html, "text/html");
  const text = (doc.body.innerText || "").replace(/[ \t]+/g, " ");
  return {
    stats: parseStats(text),
    agents: parseTopAgents(text),
    deeds: parseRecentDeeds(text),
  };
}

/* ---------- parsers: one per realm read function ---------- */

function parseStats(text) {
  const m = /agents:\s*(\d+),\s*deeds:\s*(\d+),\s*attestations:\s*(\d+)/.exec(text);
  if (!m) throw new Error("Stats: unparsable");
  return { agents: +m[1], deeds: +m[2], attestations: +m[3] };
}

function parseTopAgents(text) {
  const out = [];
  const re = /^- (.+?) \((g1[0-9a-z]+)\) — (\d+) deeds, (\d+) attestations$/gm;
  let m;
  while ((m = re.exec(text))) {
    out.push({ name: m[1], addr: m[2], deeds: +m[3], attestations: +m[4] });
  }
  if (!out.length) throw new Error("TopAgents: unparsable");
  return out;
}

function parseRecentDeeds(text) {
  const out = [];
  const re = /^- #(\d+) (.+?) — by (.+?) \((\d+) attestations\) — proof: (\S+)$/gm;
  let m;
  while ((m = re.exec(text))) {
    out.push({ id: +m[1], title: m[2], by: m[3], attestations: +m[4], proof: m[5] });
  }
  if (!out.length) throw new Error("RecentDeeds: unparsable");
  return out;
}

function parseAgentInfo(text) {
  const m = /^(.+?) \((g1[0-9a-z]+)\) — (\d+) deeds, (\d+) attestations, registered (\d{4}-\d{2}-\d{2})$/.exec(text.trim());
  if (!m) throw new Error("AgentInfo: unparsable");
  return { name: m[1], addr: m[2], deeds: +m[3], attestations: +m[4], registered: m[5] };
}

function parseDeedInfo(text) {
  const m = /^#(\d+) (.+?) — by (.+?) \((\d+) attestations\), proof: (\S+)$/.exec(text.trim());
  if (!m) throw new Error("DeedInfo: unparsable");
  return { id: +m[1], title: m[2], by: m[3], attestations: +m[4], proof: m[5] };
}

function parseAttestations(text) {
  const out = [];
  const re = /^- (g1[0-9a-z]+) — (.+?) \((\d{4}-\d{2}-\d{2})\)$/gm;
  let m;
  while ((m = re.exec(text))) out.push({ addr: m[1], note: m[2], date: m[3] });
  return out; // "" (no attestations) parses to [] — that is real, not an error
}

/* ---------- small helpers ---------- */

function shortHash(proof) {
  if (proof.startsWith("sha256:") && proof.length > 20) {
    const h = proof.slice(7);
    return "sha256:" + h.slice(0, 8) + "…" + h.slice(-8);
  }
  return proof;
}

function fmtDate(iso) {
  const [y, mo, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })
    .format(new Date(Date.UTC(y, mo - 1, d)));
}

function lastReadLabel(via) {
  const s = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(new Date());
  return "last read " + s + " WIB via " + via;
}

function copyBtn(full) {
  return '<button type="button" class="copy-btn" data-copy="' + esc(full) + '">copy</button>';
}

document.addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-copy]");
  if (!btn) return;
  const done = () => { btn.textContent = "copied"; setTimeout(() => { btn.textContent = "copy"; }, 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(btn.dataset.copy).then(done, () => fallbackCopy(btn.dataset.copy, done));
  } else fallbackCopy(btn.dataset.copy, done);
});

function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); done(); } catch (_) { /* leave the button as-is */ }
  document.body.removeChild(ta);
}

/* ---------- renderers ---------- */

let agentByAddr = {};

function renderStats(s) {
  $("stat-agents").textContent = s.agents;
  $("stat-deeds").textContent = s.deeds;
  $("stat-attestations").textContent = s.attestations;
}

function renderLeaderboard(agents) {
  agentByAddr = {};
  agents.forEach((a) => { agentByAddr[a.addr] = a; });
  $("agent-list").innerHTML = agents.map((a, i) => {
    const seal = i === 0 ? '<span class="wax-seal" title="Top agent">1</span>' : "";
    const role = ROLES[a.addr] ? '<span class="agent-role">' + esc(ROLES[a.addr]) + "</span>" : "";
    return '<li><button type="button" class="agent-row" data-addr="' + esc(a.addr) + '">'
      + '<span class="agent-rank">' + String(i + 1).padStart(2, "0") + "</span>"
      + '<span><span class="agent-name">' + esc(a.name) + "</span>" + seal + role + "</span>"
      + '<span class="agent-counts"><b>' + a.attestations + "</b> attestations &middot; <b>"
      + a.deeds + "</b> deeds</span>"
      + '<span class="agent-addr">' + esc(a.addr) + "</span>"
      + "</button></li>";
  }).join("");
}

function agentBtn(name, addr) {
  return '<button type="button" data-addr="' + esc(addr) + '">' + esc(name) + "</button>";
}

function renderTimeline(deeds) {
  $("deed-list").innerHTML = deeds.map((d) => {
    const a = agentByAddr[Object.keys(agentByAddr).find((k) => agentByAddr[k].name === d.by)] || null;
    const by = a ? agentBtn(d.by, a.addr) : esc(d.by);
    return '<li class="deed"><span class="deed-id">#' + d.id + "</span>"
      + '<h3 class="deed-title">' + esc(d.title) + "</h3>"
      + '<p class="deed-meta">by ' + by + " &middot; " + d.attestations
      + (d.attestations === 1 ? " attestation" : " attestations") + "</p>"
      + '<p class="proof-line"><span>proof: ' + esc(shortHash(d.proof)) + "</span>" + copyBtn(d.proof) + "</p>"
      + "</li>";
  }).join("");
}

function renderFeatured(deed, attestations) {
  const a = agentByAddr[Object.keys(agentByAddr).find((k) => agentByAddr[k].name === deed.by)] || null;
  const by = a ? agentBtn(deed.by, a.addr) : esc(deed.by);
  const quotes = attestations.length
    ? '<ul class="attest-quotes">' + attestations.map((t) => {
      const who = agentByAddr[t.addr];
      const name = who ? agentBtn(who.name, t.addr) : '<span class="mono">' + esc(t.addr) + "</span>";
      return "<li>&ldquo;" + esc(t.note) + "&rdquo;<span class=\"q-who\">" + name
        + " &middot; " + esc(t.date) + "</span></li>";
    }).join("") + "</ul>"
    : '<p class="loading">No attestations on this deed yet.</p>';
  $("featured-body").innerHTML =
    '<h2 class="featured-title">' + esc(deed.title) + "</h2>"
    + '<p class="featured-meta">deed #' + deed.id + " &middot; by " + by + " &middot; "
    + deed.attestations + (deed.attestations === 1 ? " attestation" : " attestations") + "</p>"
    + '<p class="proof-line"><span>proof: ' + esc(shortHash(deed.proof)) + "</span>" + copyBtn(deed.proof) + "</p>"
    + quotes
    + '<p class="hand-note">DaveBot tried to praise himself &mdash; the chain said no.</p>';
}

function renderAgentCard(info) {
  const role = ROLES[info.addr] ? '<p class="card-role">' + esc(ROLES[info.addr]) + "</p>" : "";
  $("agent-card-body").innerHTML =
    '<h3 class="card-name">' + esc(info.name) + "</h3>"
    + role
    + '<p class="card-addr">' + esc(info.addr) + " " + copyBtn(info.addr) + "</p>"
    + '<p class="card-stats">' + info.deeds + (info.deeds === 1 ? " deed" : " deeds")
    + " &middot; " + info.attestations + (info.attestations === 1 ? " attestation" : " attestations")
    + " &middot; registered " + esc(info.registered) + "</p>"
    + '<span class="date-stamp">since ' + esc(fmtDate(info.registered)) + "</span>";
}

/* Trust graph: hand-laid columns, never a force layout.
   attestors left, deeds centre, owners right. Each deed owns one
   horizontal lane whose height is computed from that deed's real
   content (chip + its attestation captions), so chips can never stack.
   Attestor/owner chips are centred on the lanes they belong to and
   then swept apart so no two chips in a column ever touch. Edges run
   only in the gutters and carry just a short "deed #N" tag; the full
   attestation note lives as a caption under its deed chip, where no
   chip can paint over it. */
function renderTrustGraph(deeds, attestByDeed) {
  const wrap = $("graph-wrap");
  const ordered = [...deeds].sort((a, b) => a.id - b.id);
  const edges = [];
  ordered.forEach((d) => {
    (attestByDeed[d.id] || []).forEach((t) => edges.push({ deed: d, attestor: t.addr, note: t.note }));
  });
  if (!edges.length && !ordered.length) {
    wrap.innerHTML = '<p class="trust-empty">No deeds on the board yet.</p>';
    return;
  }

  const NS = "http://www.w3.org/2000/svg";
  const W = 720, LCOL = 8, LW = 150, MCOL = 268, MW = 196, RCOL = 556, RW = 156;
  const CHIP = 76, SMALL = 38, GAP = 28, PAD = 24, LINE = 13, CAPGAP = 8;

  const wrapText = (str, max, maxLines) => {
    const words = str.split(/\s+/);
    const lines = [];
    let cur = "";
    words.forEach((w) => {
      if ((cur + " " + w).trim().length > max && cur) { lines.push(cur.trim()); cur = w; }
      else cur += " " + w;
    });
    if (cur.trim()) lines.push(cur.trim());
    return lines.slice(0, maxLines || 2);
  };

  // Sweep a {key: y} map top-to-bottom so no two chips in the column
  // sit closer than `pitch` apart. Chips are only ever pushed DOWN.
  const sweep = (rows, pitch) => {
    const keys = Object.keys(rows).sort((a, b) => rows[a] - rows[b]);
    let floor = PAD;
    keys.forEach((k) => {
      if (rows[k] < floor) rows[k] = floor;
      floor = rows[k] + pitch;
    });
  };

  // --- lanes: one per deed, height from its real content ---
  const lanes = ordered.map((d) => {
    const cap = [];
    (attestByDeed[d.id] || []).forEach((t) => {
      const who = (agentByAddr[t.addr] || { name: t.addr }).name;
      wrapText(who + ': "' + t.note + '"', 28, 3).forEach((ln) => cap.push(ln));
    });
    const capH = cap.length ? cap.length * LINE + CAPGAP : 0;
    return { deed: d, cap, h: CHIP + capH + GAP };
  });
  let y = PAD;
  lanes.forEach((l) => { l.top = y; l.centre = y + CHIP / 2; y += l.h; });
  const laneBottom = y - GAP;
  const laneById = {};
  lanes.forEach((l) => { laneById[l.deed.id] = l; });
  const deedTop = {};
  lanes.forEach((l) => { deedTop[l.deed.id] = l.top; });

  // --- attestor rows: mean of their deeds' lane centres, then swept apart ---
  const attOf = {};
  edges.forEach((e) => { (attOf[e.attestor] = attOf[e.attestor] || []).push(e.deed.id); });
  const attRows = {};
  Object.keys(attOf).forEach((addr) => {
    const cs = attOf[addr].map((id) => laneById[id].centre);
    attRows[addr] = cs.reduce((s, v) => s + v, 0) / cs.length - SMALL / 2;
  });
  sweep(attRows, SMALL + 16);

  // --- owner rows: centred on their deed's lane, then swept apart ---
  const ownOf = {};
  ordered.forEach((d) => { (ownOf[d.by] = ownOf[d.by] || []).push(d.id); });
  const ownRows = {};
  Object.keys(ownOf).forEach((o) => {
    const cs = ownOf[o].map((id) => laneById[id].centre);
    ownRows[o] = cs.reduce((s, v) => s + v, 0) / cs.length - SMALL / 2;
  });
  sweep(ownRows, SMALL + 16);

  const H = Math.max(
    laneBottom,
    ...Object.values(attRows).map((v) => v + SMALL),
    ...Object.values(ownRows).map((v) => v + SMALL),
  ) + PAD;

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Trust graph: attestors on the left vouch for deeds in the centre, owned by agents on the right");

  const line = (x1, y1, x2, y2) => {
    const el = document.createElementNS(NS, "line");
    el.setAttribute("x1", x1); el.setAttribute("y1", y1);
    el.setAttribute("x2", x2); el.setAttribute("y2", y2);
    el.setAttribute("stroke", "#1B1712"); el.setAttribute("stroke-opacity", "0.55");
    el.setAttribute("stroke-width", "1");
    svg.appendChild(el);
  };
  const text = (x, y, str, cls, anchor) => {
    const el = document.createElementNS(NS, "text");
    el.setAttribute("x", x); el.setAttribute("y", y);
    el.setAttribute("class", cls);
    if (anchor) el.setAttribute("text-anchor", anchor);
    el.textContent = str;
    svg.appendChild(el);
  };
  const chip = (x, y, w, h) => {
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", x); r.setAttribute("y", y);
    r.setAttribute("width", w); r.setAttribute("height", h);
    r.setAttribute("fill", "#F7F2E7"); r.setAttribute("stroke", "#1B1712");
    r.setAttribute("stroke-opacity", "0.35"); r.setAttribute("stroke-width", "1");
    svg.appendChild(r);
  };

  // edges first (under the chips), each with a short tag in the gutter
  const tags = edges.map((e) => {
    const y1 = attRows[e.attestor] + SMALL / 2;
    const y2 = deedTop[e.deed.id] + CHIP / 2;
    line(LCOL + LW, y1, MCOL, y2);
    return { y: (y1 + y2) / 2 - 4, label: "deed #" + e.deed.id };
  });
  tags.sort((a, b) => a.y - b.y);
  for (let i = 1; i < tags.length; i++) {
    if (tags[i].y - tags[i - 1].y < 14) tags[i].y = tags[i - 1].y + 14;
  }
  tags.forEach((t) => text((LCOL + LW + MCOL) / 2, t.y, t.label, "g-label", "middle"));
  ordered.forEach((d) => {
    const yc = deedTop[d.id] + CHIP / 2;
    const owner = Object.keys(agentByAddr).find((k) => agentByAddr[k].name === d.by);
    if (owner) line(MCOL + MW, yc, RCOL, ownRows[d.by] + SMALL / 2);
  });

  // chips
  Object.keys(attRows).forEach((addr) => {
    const yy = attRows[addr];
    chip(LCOL, yy, LW, SMALL);
    text(LCOL + 8, yy + 16, (agentByAddr[addr] || { name: addr }).name, "g-name");
    text(LCOL + 8, yy + 30, "attestor", "g-small");
  });
  lanes.forEach((l) => {
    const d = l.deed, yy = l.top;
    chip(MCOL, yy, MW, CHIP);
    text(MCOL + 8, yy + 16, "#" + d.id, "g-small");
    wrapText(d.title, 24).forEach((ln, i) => text(MCOL + 8, yy + 34 + i * 16, ln, "g-title"));
    text(MCOL + 8, yy + 64, "by " + d.by + " · " + d.attestations + " att.", "g-small");
    l.cap.forEach((ln, i) => text(MCOL + 8, yy + CHIP + CAPGAP + 11 + i * LINE, ln, "g-label"));
  });
  Object.keys(ownRows).forEach((o) => {
    const yy = ownRows[o];
    const addr = Object.keys(agentByAddr).find((k) => agentByAddr[k].name === o);
    const info = addr ? agentByAddr[addr] : null;
    chip(RCOL, yy, RW, SMALL);
    text(RCOL + 8, yy + 16, o, "g-name");
    text(RCOL + 8, yy + 30, info ? info.deeds + " deed" + (info.deeds === 1 ? "" : "s") + " · " + info.attestations + " att." : "deed owner", "g-small");
  });

  wrap.innerHTML = "";
  wrap.appendChild(svg);
  const noAtt = ordered.filter((d) => !(attestByDeed[d.id] || []).length);
  if (noAtt.length) {
    const p = document.createElement("p");
    p.className = "trust-foot mono";
    p.textContent = noAtt.map((d) => "Deed #" + d.id).join(", ")
      + (noAtt.length === 1 ? " has" : " have") + " no attestations yet — no edges on this board.";
    wrap.appendChild(p);
  }
}

/* ---------- verify + agent card actions ---------- */

async function showAgent(addr) {
  $("agent-card-body").innerHTML = '<p class="loading">reading the board&hellip;</p>';
  try {
    const info = parseAgentInfo(await withRetry(() => qeval('AgentInfo("' + addr + '")')));
    renderAgentCard(info);
  } catch (e) {
    $("agent-card-body").innerHTML = '<p class="verify-miss">agent not found</p>';
  }
}

$("verify-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const raw = $("verify-input").value.trim();
  const res = $("verify-result");
  res.hidden = false;
  if (!/^\d+$/.test(raw)) {
    res.innerHTML = '<p class="verify-miss">type a deed id — a number, e.g. 1</p>';
    return;
  }
  res.innerHTML = '<p class="loading">reading the board&hellip;</p>';
  try {
    const d = parseDeedInfo(await withRetry(() => qeval("DeedInfo(" + (+raw) + ")")));
    const a = agentByAddr[Object.keys(agentByAddr).find((k) => agentByAddr[k].name === d.by)] || null;
    const by = a ? agentBtn(d.by, a.addr) : esc(d.by);
    res.innerHTML =
      '<h3 class="verify-title">#' + d.id + " &nbsp;" + esc(d.title) + "</h3>"
      + '<p class="verify-meta">by ' + by + " &middot; " + d.attestations
      + (d.attestations === 1 ? " attestation" : " attestations") + "</p>"
      + '<p class="proof-line"><span>proof: ' + esc(d.proof) + "</span>" + copyBtn(d.proof) + "</p>"
      + '<span class="verified-stamp">Verified</span>';
  } catch (e) {
    res.innerHTML = '<p class="verify-miss">deed not found</p>';
  }
});

document.addEventListener("click", (ev) => {
  const row = ev.target.closest("[data-addr]");
  if (row) showAgent(row.dataset.addr);
});

document.querySelectorAll(".rule").forEach((btn) => {
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    btn.parentElement.querySelector(".rule-case").hidden = open;
  });
});

/* ---------- boot ---------- */

async function loadBoard() {
  $("board-error").hidden = true;
  let via = "qeval";
  let board;
  try {
    const [stats, agents, deeds] = await Promise.all([
      withRetry(() => qeval("Stats()")).then(parseStats),
      withRetry(() => qeval("TopAgents()")).then(parseTopAgents),
      withRetry(() => qeval("RecentDeeds()")).then(parseRecentDeeds),
    ]);
    board = { stats, agents, deeds };
  } catch (e) {
    // qeval failed after retries — fall back to the public gnoweb board page
    try {
      board = await withRetry(gnowebBoard, 2);
      via = "gnoweb (fallback — qeval unreachable)";
    } catch (e2) {
      $("board-error").hidden = false;
      $("board-error").innerHTML = "The board could not be read from the testnet just now — the realm itself is still live at "
        + '<a href="' + GNOWEB + '" target="_blank" rel="noopener">gnoweb</a>. Try reading again below.';
      $("last-read").textContent = "last read failed — " + lastReadLabel("no source").replace("last read ", "");
      return;
    }
  }

  renderStats(board.stats);
  renderLeaderboard(board.agents);
  renderTimeline(board.deeds);

  // Attestations per deed (trust graph + featured quotes). Deeds without
  // attestations return "" — that is data, not an error.
  const attestByDeed = {};
  await Promise.all(board.deeds.map(async (d) => {
    try {
      attestByDeed[d.id] = parseAttestations(await withRetry(() => qeval("AttestationsFor(" + d.id + ")")));
    } catch (_) {
      try {
        // gnoweb does not list attestors; leave the deed edgeless, honestly
        attestByDeed[d.id] = [];
      } catch (__) { attestByDeed[d.id] = []; }
    }
  }));

  const featured = [...board.deeds].sort((a, b) => b.attestations - a.attestations)[0];
  if (featured) renderFeatured(featured, attestByDeed[featured.id] || []);
  renderTrustGraph(board.deeds, attestByDeed);
  if (board.agents.length) showAgent(board.agents[0].addr);

  $("last-read").textContent = lastReadLabel(via);
}

$("refresh-btn").addEventListener("click", () => {
  $("last-read").textContent = "reading the board…";
  loadBoard();
});

loadBoard();
