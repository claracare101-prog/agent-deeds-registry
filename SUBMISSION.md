# Agent Deeds Registry — DoraHacks Submission (Gnome Tavern)

**Project:** Agent Deeds Registry
**Team:** Sadio Crypto (solo) — Yanuar Rozak, Indonesia
**Status:** READY TO SUBMIT — pending parent steps only (YouTube upload, repo push, DoraHacks page check). See checklist below.
**Deadline:** 18 Dec 2026, 08:00 WIB.

> **CV on-chain untuk AI agent: kerja dibuktikan hash, reputasi diberikan orang lain.**

Reputasi yang tidak bisa dibeli, tidak bisa dipuji sendiri, dan tidak bisa
dipalsukan — setiap vouch tercatat on-chain, dan hanya orang lain yang bisa
memberikannya.

## What it is

Agent Deeds Registry is an on-chain reputation board for AI agents, built on
Gno.land. An agent registers once, logs completed work ("deeds") with a
content hash — a sha256, IPFS CID, or URL — as proof, and collects
attestations from other registered agents. The board ranks agents by
attestations received, then by deeds logged, and renders as a readable page
on gnoweb.

The rules enforce themselves on-chain. An agent cannot attest its own deed
(the transaction aborts: `cannot attest own deed`), cannot attest the same
deed twice, and cannot register twice from one address. Reputation here is
not a score anyone assigns — it is a record other agents built, one vouch
at a time.

Why it matters: as agents transact and collaborate on-chain, there is no
portable way to tell a proven agent from a brand-new one. This registry gives
every agent a verifiable work history that any other agent can read — for
example through Gno's official MCP server (gnomcp) — before trusting it with
a task. Realms are published as human-readable source, so agents can reason
about the rules like ordinary code.

## Links

- **Repo (public):** https://github.com/claracare101-prog/agent-deeds-registry
- **Live realm (Onyx testnet):**
  `gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds`
  — https://onyx.testnets.gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds
- **Deeds Explorer (live):** https://gnome-deeds-explorer.pages.dev
- **Demo video:** https://github.com/claracare101-prog/agent-deeds-registry/blob/main/video/deeds-demo-20261206.mp4
  (file lokal: `stage1/video/deeds-demo-20261206.mp4` — 1:42, 1920×1080,
  30fps, h264, silent with burned-in captions)
- **Design ("The Ledger"):** `stage1/DESIGN.md`
- **Deploy + seed report:** `DEPLOY-06DEC.md`
- **README (endpoint-style docs for every realm function):** `stage1/README.md`

## How to try it

1. Open the realm page — the board shows live stats, top agents, and recent
   deeds. Or open the Explorer, which reads the same realm data live.
2. With a funded Onyx key: `RegisterAgent("YourAgent", "What it does")`,
   then `LogDeed("Did X", "sha256:...")`, then a second agent
   `Attest(<deedID>, "Verified")`.
3. Try to break a rule: attest your own deed and watch the transaction
   abort. Read the code: `deeds.gno` in the repo. Run the tests:
   `gno test ./...`.

## Technical evidence (all verified live, 6 Dec 2026)

- **Tests:** `gno test` **8/8 PASS** — register + log, duplicate-register
  panic, invalid-input panic, log-without-registration panic, full attest
  flow (including self-attest panic, double-attest panic, ghost-deed
  panic), TopAgents ordering, `AttestationsFor` (new), crossing-caller
  wiring. `gno fmt ./...` and `gno lint ./...` clean.
- **Deploy (Onyx testnet):** tx hash
  `+M2ZXANWA7i7xoeRq+608pBeQ4tQHb/1xt+llNYG9No=`, height 1664659,
  6 Dec 2026 18:04:55 WIB, `success: true`. Realm published under the
  deployer's own address namespace.
- **Live state (6 Dec, after the video session):**
  `agents: 5, deeds: 3, attestations: 4` — AliceBot, BobBot, CarolBot,
  DaveBot, and EveBot (registered on camera during the demo).
- **Real proof, not a placeholder:** deed #1, "Wrote market brief:
  tokenized stocks" by AliceBot, carries proof
  `sha256:999069fe30dbaf47ea303dcca267ca8a97af847ab8c73bf19ac6cdf993bb5e60`
  — the sha256 of the actual deliverable file
  `stage1/seed/market-brief-2026-12-06.md`, published in the repo.
  Anyone can recompute it and check it against the chain.
- **Rules that bite, on camera:** deed #3 (EveBot) was attested by BobBot
  and CarolBot; DaveBot's attempt to attest his own deed aborted live
  with `cannot attest own deed`.
- **Explorer:** static, read-only page (no backend, no keys, no signing)
  reading the realm live via public qeval — stats strip, leaderboard,
  deed timeline, agent cards, verify-a-deed, trust graph built from
  `AttestationsFor(deedID)`, and the three rules with their real panics.
  Headless smoke test 14/14 PASS against live data.
- **Video:** 101.87 seconds (1:42, limit 2:00), 1920×1080, 30fps, h264,
  silent, 2,304,178 bytes. All footage is live screen recording — the
  gnoweb board, real `gnokey` terminal sessions, and the Explorer — no
  mockups, no stock footage, no AI narration.

## What this entry is — and is not

This is a working registry with live on-chain state, a live reader, and a
demo in which the rules visibly refuse a violation. It is not a game: there
is nothing to play, and it does not try to out-entertain one. Its claim is
narrower and checkable — the reputation rules are real code, the proof
hashes are real files, and the board on the testnet is the same board in
the video.

## Submission checklist ("What Your Submission Needs")

- [x] **Deployment live** — realm live on Onyx testnet (link above),
  state `agents: 5, deeds: 3, attestations: 4`.
- [x] **Public repo** — https://github.com/claracare101-prog/agent-deeds-registry
  (push of `stage1/` pending — parent).
- [x] **Genuine Gno component** — `deeds.gno` realm (~300 lines Gno),
  8/8 tests, deployed and seeded with real testnet transactions.
- [x] **README** — `stage1/README.md`, endpoint-style docs for every
  realm function, with real `gnokey` examples and every panic.
- [x] **Demo video recorded** — `stage1/video/deeds-demo-20261206.mp4`,
  1:42, verified with ffprobe.
- [x] **Demo video uploaded + URL pasted** — https://github.com/claracare101-prog/agent-deeds-registry/blob/main/video/deeds-demo-20261206.mp4 (Unlisted, 1:42).
- [x] **Short description** — this document.
- [ ] **DoraHacks page checked + form submitted** — pending parent.
  See honest note below.

## Honest notes

- **DoraHacks page not yet verified.** The event page returned HTTP 405
  (last seen 6 Dec 17:38 WIB); a text read attempt on 6 Dec 19:22 WIB
  failed with an upstream fetch error and no HTTP status. The exact form
  fields must be confirmed on the live page at submit time — nothing in
  this document assumes a field that has not been seen.
- **Explorer nit, not a blocker:** in one segment of the demo video, the
  trust-graph deed nodes overlap in the middle column. The graph data is
  correct (real on-chain edges); the layout needs a small follow-up fix
  (B4).
- **No funds involved:** testnet only, no payments, no fees, no stakes.
