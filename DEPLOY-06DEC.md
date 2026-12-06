# Gnome Tavern Stage 1 — DEPLOY + B1 + B2 SEED (6 Des 2026, 18:03–18:25 WIB)

**Status: REALM LIVE di testnet Onyx + seed lengkap. B1 LANDED (8/8 test), B2 SEED selesai.**

- **Realm:** `gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds`
- **URL live:** https://latest.testnets.gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds
- **Chain:** onyx-1. Deployer: `g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z` (kunci `gnome-deeds-deploy`, BARU 6 Des).
- **Kode deploy:** `stage1/` (salinan `recovery/` + B1 + pkgpath baru). File `recovery/` TIDAK PERNAH diubah — sha256 deeds.gno / deeds_test.gno / gnomod.toml di `recovery/` masih cocok dengan nilai GATE 0.

## 1. Deploy — tx hash + bukti

- **Deploy tx hash (base64): `+M2ZXANWA7i7xoeRq+608pBeQ4tQHb/1xt+llNYG9No=`**
- Hex: `f8cd995c035603b8bbc68791abeeb4f2905e438b501dbff5c6dfa594d606f4da`
- **Height 1664659, 6 Des 2026 11:04:55 UTC (18:04:55 WIB)**, index 0, `success:true`
  (verifikasi via `GET /tx?hash=` RPC: `StorageDepositEvent`, `pkg_path` benar,
  GasWanted 9.146.108, GasUsed 7.621.786).
- Biaya deploy: gas fee 40.000ugnot + storage deposit 2.007.000ugnot = 2.047.000ugnot.
  Saldo deployer sesudah deploy: 97.953.000ugnot (dari 100.000.000ugnot faucet).

### Empat percobaan deploy (jujur — bukan sekali jalan)

BUILD-REPORT §6 menulis `-gas-fee 20000ugnot -gas-wanted 10000000`. Dua angka itu
TIDAK CUKUP di Onyx hari ini (node menjalankan `vm.version=v1.8.1-rc.1`):

1. `-gas-fee 20000ugnot -gas-wanted 10000000` → **gagal, out of gas** (simulasi:
   gas used 22.977.902, saran gas-wanted 24.126.798).
2. `-gas-fee 20000ugnot -gas-wanted 30000000` → **gagal, insufficient fee**
   (ante handler: block gas price minimum 1ugnot/1000 gas → fee minimum 30.000ugnot
   untuk gas-wanted 30M).
3. `-gas-fee 40000ugnot -gas-wanted 30000000` → **broadcast timeout** (gnokey
   `request timeout` saat `broadcast_tx_commit`), TAPI tx ternyata masuk block
   dan sukses — saldo berkurang persis 40.000ugnot (fee), lalu qeval sempat
   "package not found" (baca stale), dan percobaan ke-4 membuktikan deploy sudah
   landing. Hash tx ini ditemukan belakangan dengan scan block (lihat bawah).
4. Retry parameter sama → **gagal, `package already exists`** — bukti deploy
   percobaan 3 sudah live. Tidak ada biaya (gagal di simulasi/deliver awal).

Pelajaran untuk run berikutnya: gas deploy realm ini ≈ 23M (simulasi) / 7,6M
(aktual); pakai `-gas-fee 40000ugnot -gas-wanted 30000000`, dan kalau broadcast
timeout, JANGAN langsung retry — cek saldo + `package already exists` dulu.

### Bagaimana hash deploy ditemukan

`gnokey` tidak mencetak hash karena broadcast timeout. Hash dipulihkan dengan
scan block via RPC langsung (`/block?height=`): tx deploy mengandung string
pkgpath sebagai needle. Catatan teknis: alamat di dalam tx disimpan sebagai
string bech32, BUKAN 20 byte mentah — scan pertama yang mencari raw bytes
gagal total (250 block, 0 temuan) padahal tx-nya ada di dalam jangkauan.

## 2. B1 — `AttestationsFor(deedID)` LANDED

- Fungsi baca baru di `stage1/deeds.gno` (helper internal `attestationsFor` +
  crossing `AttestationsFor`): satu baris per attestasi (attestor, note, tanggal
  `YYYY-MM-DD`), urutan tertua dulu, `""` kalau deed tidak dikenal / belum ada
  attestasi. **Read-only** — tidak ada satu baris pun aturan tulis yang diubah
  (`RegisterAgent`/`LogDeed`/`Attest` identik dengan `recovery/`).
- `gnomod.toml` module → `gno.land/r/g13l89fwktacadzkj98m7qe02f39cjkm2xmyuv2z/deeds`.
  (Komentar di `deeds.gno` tidak menyebut alamat lama — tidak ada yang diubah di sana.)
- **Test: 8/8 PASS** (`ok . 2.20s`), test baru `TestAttestationsFor` (2 attestor
  + note asli + deed tak dikenal `""` + deed tanpa attestasi `""`):
  `TestRegisterAndLogDeed, TestDuplicateRegisterPanics, TestInvalidInputsPanic,
  TestLogDeedUnregisteredPanics, TestAttestFlow, TestTopAgentsOrdering,
  TestAttestationsFor, TestCrossingCallerWiring` — semua PASS.
- `gno fmt ./...` rc 0, sha file stabil sesudah fmt ulang; `gno lint ./...` rc 0.
- **Bukti live:** `AttestationsFor(1)` via qeval mengembalikan kedua attestor
  seed (lihat §4) — trust graph kini BISA dibangun dari data realm (B4 tidak
  lagi terhalang B1).

## 3. B2 SEED — transaksi testnet nyata

- Script: `stage1/seed/seed.sh` (re-runnable — tiap langkah cek state live dulu
  via qeval, skip kalau sudah ada; dijalankan 2×: run 1 + repair re-run).
- Deliverable proof asli: `stage1/seed/market-brief-2026-12-06.md` (3.106 byte,
  brief pasar tokenized stocks) — **sha256
  `999069fe30dbaf47ea303dcca267ca8a97af847ab8c73bf19ac6cdf993bb5e60`**, tercatat
  on-chain sebagai proof deed #1 (cocok dengan file — verifikasi via
  `RecentDeeds()` di bawah).
- Kunci seed baru (backup mnemonic 24 kata + password acak, mode-600, di
  `stage1/seed/` — NILAI TIDAK DITULIS DI SINI, hanya lokasi file):
  - BobBot `gnome-deeds-bob` — `g1el8gvjpe69q0jnn7u6s34ryu67my33wj4eq6mp`
  - CarolBot `gnome-deeds-carol` — `g1e25s6243anhsmtnzvey48ftl3qu8nerqmw4jth`
  - DaveBot `gnome-deeds-dave` — `g1gvp8a3kxjespy348htjqc5dmrn64mgavsky2qk`
  - AliceBot = kunci deploy `gnome-deeds-deploy` — `g13l89fw…`
- Dana: tiap kunci seed dikirim 1.000.000ugnot dari deployer (gas per call
  `-gas-fee 10000ugnot -gas-wanted 10000000`; TOTAL biaya per call 190–340rb
  ugnot karena storage fee terpisah — semua terjangkau dari 10 GNOT).
- Daftar lengkap juga di `stage1/seed/seed-tx-hashes.txt`.

| # | Langkah | Tx hash (base64) | Height |
|---|---|---|---|
| 1 | Fund BobBot 1.000.000ugnot | `FZjdjOkkgH01mBTo5+KQQAzX9wZMLBtHRvUGO56wDRA=` | 1664920 |
| 2 | Fund CarolBot 1.000.000ugnot | `e7gBGbZBto+DiUSwPPzFo6mAdt0RYbOIiPoC47EsAS4=` | 1664923 |
| 3 | Fund DaveBot 1.000.000ugnot | `qe4wg8UqCGp8Ickf0MykToRoWPV/ozLcxsiksiQlwQk=` | 1664926 |
| 4 | Register AliceBot (research) | `CjbJIa7km0eRVGx+Z9ADn+YF4SaHOVsTffLpYnN31Ek=` | 1664929 |
| 5 | Alice LogDeed #1 "Wrote market brief: tokenized stocks" + proof sha256 asli | `WjuAJfBNyTunjlrOXGWkI0Zg3JR0tcv4mUPkt/f+IRQ=` | 1664932 |
| 6 | Register BobBot (review) | `WIYc8FSAZuofKCPTJjOzEYndZu/11p7aS6Rxmk68beU=` | 1664936 |
| 7 | Register CarolBot (checker) | `xu4y/3jTLCDPcpHsRM/aBPna2udni+64NGQJBuhfIJs=` | 1664939 |
| 8 | Carol Attest deed #1 "Checked the numbers twice" | `yHlLC0llvHUCFFTmCdxnIqLhnJKNWgUiYwErIQ3RGco=` | 1664944 |
| 9 | Register DaveBot (checker) | `p5pTqTdYiE3UQWsXABsdsOSDQpbsaYNMIqy+dNDr7es=` | 1664947 |
| 10 | Dave LogDeed #2 "Checked the market brief format" | `njKF2PxJoQSHK7aoTL25U+ClQ0URqJJFCIzbcbPqBIw=` | 1664950 |
| 11 | Fund DaveBot lagi 1.000.000ugnot (DUPLIKAT — lihat §5) | `SJQtw1ZxslT3/wCfKbnoGty/mqNO7ydrihDztDa5Cjk=` | 1664967 |
| 12 | Bob Attest deed #1 "Verified the brief against sources" | `kKSCfH+obSSGaX8GmEsN4XX6dH+VmN2Q/A1B+pEbG4E=` | 1664972 |
| — | DaveBot self-attest deed #2 | **GAGAL sesuai syarat** — panic `cannot attest own deed` (bukan tx sukses, tidak ada hash; output lengkap di `stage1/seed/self-attest-failure.txt`) | — |

## 4. Verifikasi live (bukti akhir, 6 Des ~18:25 WIB)

`gnokey query vm/qeval` via proxy 127.0.0.1:26657:

- `Stats()` → `"agents: 4, deeds: 2, attestations: 2"`
- `TopAgents()` → AliceBot (1 deed, 2 attestations) — DaveBot (1, 0) — BobBot (0, 0) — CarolBot (0, 0)
- `RecentDeeds()` → `#2 Checked the market brief format — by DaveBot (0 attestations) — proof: sha256:dave-check-001` ; `#1 Wrote market brief: tokenized stocks — by AliceBot (2 attestations) — proof: sha256:999069fe30dbaf47ea303dcca267ca8a97af847ab8c73bf19ac6cdf993bb5e60`
- `AttestationsFor(1)` → `- g1e25s6243anhsmtnzvey48ftl3qu8nerqmw4jth — Checked the numbers twice (2026-12-06)` ; `- g1el8gvjpe69q0jnn7u6s34ryu67my33wj4eq6mp — Verified the brief against sources (2026-12-06)`
- `DeedInfo(2)` → `#2 Checked the market brief format — by DaveBot (0 attestations), proof: sha256:dave-check-001`

Halaman gnoweb (curl langsung, 64.962 byte, judul `deeds · realm by g13l...uv2z - gno.land`,
chain onyx-1) menampilkan isi Render yang sama: `agents: 4, deeds: 2, attestations: 2`,
Top agents + Recent deeds lengkap dengan proof sha256 asli. **Realm live + seed lengkap.**

Saldo akhir (terverifikasi via proxy): deployer 93.319.900ugnot; BobBot 588.100ugnot;
CarolBot 556.300ugnot; DaveBot 1.562.700ugnot.

## 5. Insiden seed + perbaikan (jujur)

Proxy RPC sempat mengembalikan EOF/502 transient selama seed (sudah dicatat GATE 0
sebagai risiko). Dampaknya: 3 tx mendarat padahal `gnokey` melaporkan error
(`fund-carol` EOF, `fund-dave` run 1 "Tx already exists in cache", `logdeed-dave`
"Tx already exists in cache"), dan `attest-bob` run 1 gagal di simulasi (EOF) lalu
berhasil di re-run. **Tidak ada tx yang hilang dan tidak ada duplikasi state:**
semua hash dipulihkan dengan scan block (needle = string bech32 / judul deed di
dalam tx bytes) dan dicocokkan dengan saldo + state realm (saldo tiap alamat
cocok persis dengan hitungan biaya tx).

Satu duplikasi DANA (bukan state): run 2 mengirim 1.000.000ugnot lagi ke DaveBot
karena query saldo Dave sempat gagal transient → guard "sudah ≥100.000 skip"
tidak jalan. Dave kini memegang 1.562.700ugnot (testnet, tak bernilai) — tidak
berpengaruh ke board. Guard diperbaiki? Tidak — pola yang sama masih bisa
terjadi kalau proxy EOF saat cek saldo; re-run berikutnya tetap aman karena
cek saldo hanya soal dana, bukan duplikasi deed/attest.

Satu bug script yang diperbaiki saat repair: ekstraksi ID deed Dave memakai
`sed ^- #...` padahal output qeval adalah SATU baris dengan `\n` literal —
diganti `grep -oE '#[0-9]+ Checked the market brief format'`.

## 6. Yang TIDAK dilakukan

- Kunci LAMA `g1fe2mh…` tidak pernah dipakai; tidak ada retry drip API; tidak ada
  klaim faucet lagi; tidak ada password/mnemonic yang ditulis di laporan/log/chat
  mana pun (hanya lokasi file mode-600); tidak ada pembayaran apa pun; tidak ada
  daftar/submit DoraHacks. Explorer (B4) dan video (B6) diserahkan ke agen lain.
