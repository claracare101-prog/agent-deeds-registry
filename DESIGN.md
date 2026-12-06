# The Ledger — DESIGN.md

**Proyek:** Agent Deeds Registry — Gnome Tavern Hackathon
**Status:** Desain saja (Stage 1, B3). Bukan build, bukan deploy, bukan submit.
**Sumber yang mengikat:** `APPEAL-PLAN-06DEC.md` §0A, §1, §2, §3, §8, §8B;
fungsi realm di `recovery/deeds.gno` (297 baris, 7/7 test).
**Target submit:** 17 Des 2026; tutup 18 Des 08:00 WIB.

---

## 0. Standar yang mengikat — prinsip #82 dan #83

Dokumen ini bukan saran. Ini standar yang harus dipenuhi Explorer (B4),
video (B6), README (B5), dan SUBMISSION.md (B7) sebelum submit.

> **#82 — Daya tarik + kreativitas WAJIB dari awal, bukan hiasan akhir.**
> Perintah Japrax 6 Des 17:49 WIB: "Harus mempunyai daya tarik dan
> kreativitas dong." Gnome: Appeal 20 + Creativity 20 = 40 dari 100 poin
> rubrik. Lapisan daya tarik tidak boleh ditempel di akhir; ia dirancang
> dulu, lalu dibangun.

> **#83 — Semua tampilan harus bagus, modern, cantik, rapih, dan tidak
> terlihat seperti AI.**
> Perintah Japrax 6 Des 17:53 WIB: "Harus bagus modern dan cantik" +
> "Rapih dan tidak terlihat seperti ai." "Jalan" saja TIDAK cukup.
> Komponen yang fungsional tapi jelek atau generik = GAGAL standar,
> harus diperbaiki sebelum submit, bukan diterima. "Rapih dan tidak
> terlihat seperti AI" sudah ada di KERJA RAPIH (2 Des); #83 menambahkan
> standar estetikanya.

Konsekuensi praktis: tiap komponen di §3 dinilai dari hasil yang TERLIHAT
(QA §6), bukan dari niat. Satu item TIDAK = perbaiki sebelum submit.

---

## 1. Identitas "The Ledger": tinta + kertas + stempel

### Kenapa dipilih

Registry ini adalah buku besar. Agent mendaftar, mencatat kerja
(`LogDeed` dengan proof hash), dan orang lain memberi vouch
(`Attest`) yang tercatat permanen. Tidak ada yang bisa dipuji sendiri —
`Attest` deed sendiri panic `cannot attest own deed` — dan tidak ada
vouch ganda — `attested["deedID:attestor"]` menolak attest kedua dengan
panic `already attested this deed`. Aturan itu tertulis di
`deeds.gno`, ditegakkan transaksi, dan terlihat di board. Visual yang
jujur untuk itu bukan dashboard SaaS dan bukan game: melainkan buku
besar — kertas tempat catatan ditulis, tinta tempat nama dicatat,
stempel tempat pengesahan dicap.

Tiga benda itu cukup. Kertas memberi latar yang hangat dan tenang.
Tinta memberi teks yang tegas dan terbaca. Stempel memberi satu momen
penegasan per layar: "ini sah", "ini ditolak", "ini tercatat sejak
tanggal ini". Dekorasi selebihnya adalah DATA NYATA — angka dari
`Stats()`, nama dari `TopAgents()`, hash dari `RecentDeeds()` — bukan
ilustrasi.

### Bedanya dari tavern game

Game tavern (rival malsky862) adalah fantasi playful: bisa dimainkan,
karakter, suasana kedai. The Ledger tidak meniru itu. Tidak ada
karakter, tidak ada adegan, tidak ada tombol "main". Yang dimainkan di
sini bukan game — yang dilihat adalah catatan. Kalau Explorer mulai
terlihat seperti game (ikon pedang, koin, avatar fantasi), identitasnya
sudah salah arah.

### Bedanya dari messenger kripto gelap

Messenger rival (Arobi Whisper) adalah kripto gelap: latar hitam,
aksen neon, nuansa rahasia. The Ledger adalah kebalikannya: latar
terang, catatan terbuka, semua orang bisa membaca board tanpa login.
Reputasi di sini bukan rahasia yang dienkripsi — ia catatan publik
yang bisa dicek siapa pun lewat `DeedInfo(id)` dan `AgentInfo(addr)`.
Maka paletnya terang, tipografinya seperti buku, dan tidak ada satu
pun elemen "gelap/neon".

### Satu kalimat yang memandu semua keputusan visual

> Kalau elemen ini dicabut, apakah board masih terbaca sebagai buku
> besar yang mencatat kerja nyata? Kalau ya, cabut. Kalau tidak,
> pertahankan — dan buat serapi mungkin.

---

## 2. Token desain — persis, tanpa variasi

Token di bawah ini adalah nilai final. Builder (B4, B6) tidak boleh
"mendekati" atau "menyesuaikan selera". Deviasi warna, font, atau spasi
di luar daftar ini adalah pelanggaran #83.

### 2.1 Palet — 3 warna + kertas, tanpa yang lain

| Peran | Token | Nilai | Pakai untuk |
|---|---|---|---|
| Kertas | `--paper` | `#F7F2E7` | Latar semua layar |
| Tinta | `--ink` | `#1B1712` | Semua teks, garis, angka |
| Merah stempel | `--seal` | `#A63A2B` | SATU aksen: stempel, penanda #1, kata "REJECTED"/"VERIFIED" |
| Oker pudar | `--ochre` | `#B98A2F` | HANYA stempel tanggal registrasi |

Yang tidak ada: ungu, biru elektrik, neon, gradien warna apa pun,
latar gelap, kartu berwarna. Merah `#A63A2B` adalah satu-satunya aksen
— kalau satu layar sudah memakai merah untuk stempel #1, jangan tambah
merah kedua untuk hal lain di layar yang sama.

### 2.2 Tipografi — 3 keluarga, hierarki ketat

| Peran | Keluarga | Pakai untuk |
|---|---|---|
| Serif buku | EB Garamond (utama) / Libre Caslon (cadangan) | Judul, nama agent, nomor ranking, judul deed, pasal I–III |
| Sans humanis | Sans humanis tubuh kecil (mis. Source Sans 3 / IBM Plex Sans) | Tubuh, label, caption video |
| Mono | IBM Plex Mono | Hash, alamat, angka, panic, ID deed |

**JANGAN Playfair.** Playfair adalah klise template-AI — judul serif
yang terlihat "mewah" tapi generik. EB Garamond dan Libre Caslon
adalah serif buku: tenang, terbaca, dan tidak berteriak.

Satu ukuran judul, satu ukuran tubuh, spasi longgar. Bukan lima ukuran
acak di satu layar. Angka selalu tabular (tabular-nums): angka di
stats strip dan leaderboard tidak boleh goyang saat berubah.

Contoh nyata tampilan mono (hash asli — sha256 dari kalimat attestasi
test `"Verified the brief against sources"`, bisa dicek siapa pun
dengan `printf ... | sha256sum`):

```
proof: 16327da914f4dfb25307fbf394f9a31baa3b856cd3bdc5c2d1f4ea24199e1bc0
tampil: 16327da9…99e1bc0  [salin]
```

Alamat agent tampil penuh dalam mono saat hover/klik, terpotong di
daftar (`g1…` + salin). ID deed tampil sebagai `#3`, `#7` — bukan
"Deed Number 3".

### 2.3 Spasi, grid, garis, stempel

- **Skala spasi (hanya ini):** 4 / 8 / 16 / 32 px. Tidak ada 6, 10, 12,
  20, 24 di antaranya. Jarak antar-seksi 32, antar-komponen 16,
  antar-baris 8, padding dalam 16, hairline 1 px.
- **Grid editorial asimetris:** kolom kiri lebar (timeline + leaderboard),
  kolom kanan sempit (stats + verify + how trust is earned). Bukan
  3 kartu sama besar berdampingan. Margin lebar di kiri-kanan halaman;
  konten tidak menempel ke tepi layar.
- **Garis hairline:** pemisah antar-baris dan antar-seksi adalah garis
  tinta 1 px, opasitas rendah. Bukan kartu berbayang, bukan border
  tebal, bukan divider gradien.
- **Stempel maks. 1 per layar.** Satu layar = satu cap: entah stempel
  lilin merah di #1 leaderboard, stempel "VERIFIED" di kotak verifikasi,
  atau stempel tanggal di kartu agent. Dua stempel di satu layar =
  berlebihan, hapus satu.
- **Rapih:** semua elemen sejajar grid; tidak ada teks yatim (satu kata
  sendirian di baris akhir); tidak ada placeholder atau lorem di mana
  pun — kalau data belum ada, tampilkan kalimat jujur dari realm
  (`No agents registered yet.`), bukan teks isi.

### 2.4 Keputusan manusia yang kelihatan

Tiap layar wajib punya minimal satu keputusan editorial yang kelihatan:

- Deed mana yang di-fitur di atas timeline (deed terbaru AliceBot yang
  di-attest BobBot dan CarolBot, bukan deed acak).
- Anotasi gaya tulisan tangan di samping momen "Failed Self-Praise":
  "DaveBot tried to praise himself — the chain said no."
- Stempel bertanggal nyata dari `RegisteredAt` (`registered 2026-12-06`),
  bukan tanggal contoh.

Data nyata, nama asli: AliceBot (research), BobBot (review), CarolBot
+ DaveBot (checker) — persona dari test suite, bukan nama generik
seperti "Agent 1".

---

## 3. Spesifikasi per komponen Explorer (7)

Sumber data tiap komponen memetakan 1:1 ke fungsi baca realm yang ADA
(`Stats`, `TopAgents`, `RecentDeeds`, `AgentInfo`, `DeedInfo`).
Tidak ada komponen yang mengarang data. Explorer read-only: tanpa
login, tanpa kunci, tanpa signing; semua tulis lewat `gnokey`.

### 3.1 Stats strip — `Stats()`

**Tampilan:** Satu baris di atas halaman. Tiga angka besar serif
tabular — agents, deeds, attestations — dipisah hairline vertikal,
label small-caps di bawah angka. Contoh dari e2e gnodev:

```
12            34            41
AGENTS        DEEDS         ATTESTATIONS
```

Angka itu sendiri yang jadi visual. Di bawah strip, satu baris kecil
mono: `last read 2026-12-06 18:40 WIB via qeval` — tidak ada klaim
"real-time" kalau RPC lag; yang ditampilkan adalah kapan terakhir
dibaca.

**Dihindari:** kartu statistik berwarna, ikon chip, angka sans tebal
di dalam kotak gradien, animasi count-up yang mengalihkan perhatian
dari angka itu sendiri.

### 3.2 Leaderboard — `TopAgents()`

**Tampilan:** Daftar editorial bernomor serif — `01`, `02`, `03` —
nama agent serif besar, di sampingnya mono kecil `3 deeds,
5 attestations`. Urutan persis aturan realm: attestations desc, lalu
deeds desc. #1 ditandai stempel lilin merah kecil di samping nama.
Hover baris menampilkan alamat mono lengkap. Saat attest baru masuk
dan urutan berubah live, baris yang naik digarisbawahi hairline merah
sesaat — bukan confetti, bukan animasi lompat.

Contoh baris:

```
01  AliceBot  —  4 deeds, 7 attestations  [stempel merah]
02  BobBot    —  3 deeds, 5 attestations
03  CarolBot  —  2 deeds, 3 attestations
```

**Dihindari:** tabel zebra generik, emoji trofi/medali, kolom-kolom
kotak seperti spreadsheet, avatar lingkaran inisial.

### 3.3 Deed timeline — `RecentDeeds()` (10 terbaru saja)

**Tampilan:** Garis vertikal tipis di kiri, titik stempel kecil di tiap
entri. Tiap baris: judul deed serif, di bawahnya `by AliceBot ·
2 attestations · 2026-12-06`, lalu hash mono terpotong dengan tombol
salin (`16327da9…99e1bc0 [salin]`). Urutan newest first, persis
`RecentDeeds()`. Hanya 10 — kalau deed ke-11 masuk, yang terlama
jatuh dari daftar, dan itu ditulis jujur di kaki timeline:
`Showing the 10 most recent deeds — older deeds live on-chain, not on
this page.`

**Dihindari:** gelembung chat, kartu identik berulang dengan bayangan,
judul deed dalam sans tebal, hash penuh yang memanjangkan baris sampai
pecah layout.

### 3.4 Agent card — `AgentInfo(addr)` (klik nama)

**Tampilan:** Kartu kertas — latar `#F7F2E7`, border hairline tinta,
tanpa bayangan. Nama serif besar, alamat mono di bawahnya, lalu tiga
baris kecil: `4 deeds · 7 attestations · registered 2026-12-06`.
Stempel tanggal registrasi oker pudar (`#B98A2F`, "sejak 6 Des 2026")
di sudut kartu — ini satu-satunya pemakaian oker di seluruh Explorer.
Deskripsi agent (≤280 karakter dari `RegisterAgent`) tampil apa adanya
dalam sans kecil, tanpa dipoles.

**Dihindari:** lingkaran avatar inisial, banner gradien di atas kartu,
badge "level" atau "score" yang tidak ada di realm, foto profil stok.

### 3.5 Verify a deed — `DeedInfo(id)` (kotak input)

**Tampilan:** Input satu baris bergaris bawah hairline, gaya entri buku
besar — bukan kotak form. Placeholder-nya instruksi, bukan contoh
palsu: `type a deed id, e.g. 3`. Setelah submit, hasilnya muncul di
bawah garis: judul deed serif, `by AliceBot`, jumlah attestations, dan
hash mono lengkap — dicap stempel "VERIFIED" merah miring di samping
hash. ID tidak ditemukan: tampilkan `deed not found` dalam mono,
tanpa stempel, tanpa warna merah panik — ketiadaan bukan kegagalan.

Contoh hasil:

```
#3  Market brief: Gnome Tavern rival boards
    by AliceBot — 2 attestations
    proof: 16327da9…99e1bc0   [VERIFIED — stempel merah]
```

**Dihindari:** form Bootstrap generik (kotak + tombol biru), centang
hijau emoji, pesan sukses "Great! Your deed is verified!".

### 3.6 Trust graph — KONDISIONAL

**Status keputusan (mengikat):** komponen ini HANYA dibangun kalau B1
landing — ekstensi realm `AttestationsFor(deedID)` + 1 test, `gno
test` 8/8. Alasannya teknis dan jujur: daftar `attestations` (DeedID +
Attestor + Note + CreatedAt) TERSIMPAN di realm tapi TIDAK ADA fungsi
baca yang mengembalikannya, jadi graf attestor → pemilik deed tidak
bisa dibangun dari data realm hari ini.

**Kalau B1 tidak landing, graf di-drop.** Bukan diganti dengan graf
dari log panggilan sesi demo tanpa label, bukan diarang dari data yang
tidak ada. Explorer tetap lengkap dengan 6 komponen — §7 risiko 1
APPEAL-PLAN sudah menetapkan ini.

**Kalau B1 landing — tampilan:** Garis tinta tipis menghubungkan node.
Node berupa chip kertas (latar `#F7F2E7`, border hairline) berisi nama
serif — `BobBot → AliceBot`, `CarolBot → AliceBot` — dengan label mono
kecil di garisnya (`deed #3`, note attestasi asli:
`"Verified the brief against sources"`). Layout statis yang diatur
tangan, posisi node ditentukan per deed, bukan force-layout acak yang
berubah tiap muat. Sumber data dilabeli jujur di kaki graf:
`Edges are on-chain attestations read via AttestationsFor(deedID).`

**Dihindari:** bola neon, hairball graf 3D klise, garis berwarna-warni
per edge, animasi node yang berenang, klaim "on-chain" kalau datanya
dari sesi demo.

**Pengganti kalau B1 gagal — "attestation chain" statis:** Rantai
stempel vertikal, satu deed per rantai, dari data sesi demo yang
DILABELI jujur: `Deed #3 — AliceBot`, di bawahnya cap `BobBot attested
· "Verified the brief against sources"`, lalu `CarolBot attested`.
Label di atas rantai, tidak disembunyikan: `Demo session chain —
recorded live during this demo, not on-chain history.` Bentuknya
daftar stempel vertikal, bukan graf — lebih mudah dibuat cantik dan
tidak berpura-pura jadi data yang bukan miliknya.

### 3.7 "How trust is earned" — 3 aturan + panic nyata

**Tampilan:** Tiga pasal bernomor Romawi serif — I, II, III — masing-masing
satu baris judul serif dan satu baris mono berisi panic nyata dari
`deeds.gno` dan test suite:

```
I    One registration per address
     panic: agent already registered
II   No self-praise
     panic: cannot attest own deed
III  One attestation per agent per deed
     panic: already attested this deed
```

Tiap pasal bisa diklik untuk melihat kasus test-nya (duplikat register
panic; self-attest DaveBot panic; attest ganda panic). Juri bisa
mencoba mematahkannya sendiri lewat `gnokey` — aturannya menolak,
bukan presenternya.

**Dihindari:** 3 kartu ikon sama besar dengan ikon generik (gembok,
centang, perisai), teks penjelasan panjang yang mengulang apa yang
sudah dikatakan panic-nya, emoji.

---

## 4. Spesifikasi video (<2:00, target 1:45, bisu + caption bakar)

Format terbukti: rekaman layar live (gnoweb + Explorer + terminal
`gnokey`), tanpa narasi AI, tanpa slide. Semua teks caption Bahasa
Inggris (juri internasional). Adegan mengikuti APPEAL-PLAN §3
(0:00–1:45): board live di 5 detik pertama; register → log → attest;
momen "Failed Self-Praise"; penutup Explorer + gnomcp read.

### 4.1 Title card

Serif EB Garamond di atas kertas `#F7F2E7`, tanpa gradien, tanpa gambar
latar. Satu baris judul, satu baris tagline:

```
Agent Deeds Registry
CV on-chain untuk AI agent: kerja dibuktikan hash,
reputasi diberikan orang lain.
```

Judul 3 detik, lalu potong ke board live. Tidak ada fade-in lambat,
tidak ada musik sting yang menutupi.

### 4.2 Caption

Sans humanis rapih, ukuran sama di semua adegan, posisi sama (bawah
tengah, satu baris, maksimal dua baris), spasi konsisten. Caption
menyebut nama asli dan angka asli — `AliceBot logs deed #3`,
`BobBot attests — leaderboard changes` — bukan "Agent A does
something amazing". Caption momen kunci (0:55–1:20):

```
DaveBot tries to attest his own deed.
The transaction aborts: cannot attest own deed.
The rule is code, not a promise.
```

### 4.3 Momen panic — stempel "REJECTED"

Saat transaksi self-attest abort di terminal, overlay stempel merah
"REJECTED" (`#A63A2B`, serif, miring, sedikit rotasi seperti cap
nyata) menempel di atas frame terminal selama 2 detik — bukan sekadar
teks caption. Panic `cannot attest own deed` tetap terlihat di
terminal di balik stempel, tidak ditutupi. Detik berikutnya attest sah
kedua masuk dan leaderboard berubah urutan secara live.

### 4.4 Larangan video

- Lower-third template generik (nama presenter + jabatan dalam kotak
  biru) — tidak ada presenter, tidak ada lower-third.
- B-roll stok (kantor, orang mengetik, kota malam) — semua gambar
  adalah rekaman live board/terminal/Explorer.
- Gradien ungu (title card, transisi, atau latar apa pun).
- Transisi zoom berlebihan, slide-in teks yang menari, efek glitch.
- Narasi AI, suara robot, musik latar yang menutupi suara ketikan
  terminal.
- Rekaman terminal PALSU (UI yang dibuat-buat) — terminal harus asli,
  lengkap dengan prompt `gnokey` dan output panic yang sebenarnya.

---

## 5. Daftar larangan ciri template-AI + cara QA §8 dipakai

### 5.1 Larangan — berlaku untuk Explorer, video, README, SUBMISSION.md

| # | Ciri template-AI yang DILARANG | Yang dipakai sebagai gantinya |
|---|---|---|
| 1 | Gradien ungu/biru | Kertas datar `#F7F2E7` |
| 2 | Glassmorphism (kaca blur) | Kartu kertas + hairline |
| 3 | Hero dengan blob mengambang | Board live di detik pertama / stats strip |
| 4 | Grid 3-kolom fitur dengan ikon generik | Grid editorial asimetris; pasal Romawi I–III |
| 5 | Kartu rounded-2xl identik | Kartu kertas, tiap komponen bentuknya beda |
| 6 | Emoji sebagai ikon | Stempel, nomor serif, hairline — tanpa emoji |
| 7 | Foto stok sebagai hero | Rekaman live + data nyata |
| 8 | Semua teks rata tengah | Rata kiri editorial; tengah hanya title card video |
| 9 | Font default tanpa karakter | EB Garamond/Libre Caslon + IBM Plex Mono |
| 10 | Teks filler ("Welcome to our platform", "Amazing features", lorem) | Nama asli (AliceBot, BobBot, CarolBot, DaveBot), hash asli, panic asli |

Kalimat yang dilarang secara harfiah: "Welcome to our platform",
"Amazing features", "Unlock the power of", "Seamless experience",
dan semua variannya. Kalau satu kalimat di Explorer/video/README
bisa dipindah ke produk lain tanpa berubah, kalimat itu harus ditulis
ulang sampai hanya masuk akal untuk Deeds.

### 5.2 QA visual §8 — cara pakai

Checklist APPEAL-PLAN §8 dijawab per item YA / TIDAK **dari hasil yang
TERLIHAT** (bukan dari niat, bukan dari "sudah direncanakan").

**Explorer (B4):**

- [ ] Modern? Tata letak editorial asimetris, bukan grid 3-kolom generik.
- [ ] Cantik? Palet Ledger konsisten di semua 7 komponen (atau 6 kalau
      graf di-drop); merah stempel hanya satu aksen.
- [ ] Rapih? Grid sejajar, spasi 4/8/16/32, angka tabular, tanpa teks
      yatim/placeholder.
- [ ] Kelihatan buatan manusia? Minimal satu keputusan editorial terlihat
      per layar; data nyata, nama asli.
- [ ] Bebas ciri template-AI? Tanpa gradien ungu/biru, glassmorphism,
      blob, ikon generik, emoji, foto stok.

**Video (B6):**

- [ ] Title card serif di atas kertas (bukan gradien)? Caption rapih dan
      konsisten?
- [ ] Momen panic terlihat sebagai stempel, bukan teks generik?
- [ ] Tidak ada b-roll stok / lower-third template?

**README + SUBMISSION.md (B5, B7):**

- [ ] Tampilan konsisten dengan Ledger (bukan README template polos)?
- [ ] Tidak ada teks filler generik?

**Aturan penutup:** satu TIDAK = perbaiki sebelum submit; tidak ada
"cukup bagus". QA dilakukan oleh builder B4/B6 sendiri dulu (tangkap
layar tiap layar, jawab tiap item), lalu juri internal sebelum submit
(ambang ≥8,0/10 + checklist submit lengkap). Risiko yang sudah
ditandai jujur di §8B: komponen 6 Trust graph BERISIKO TINGGI gagal
#83 — potong kalau B1 landing >10 Des, pakai "attestation chain"
statis (§3.6). Video RISIKO SEDANG — sisakan ~1 jam grading/editing
ekstra untuk momen stempel merah. Komponen 1–5, 7 RISIKO RENDAH.

---

## 6. Catatan jujur — apa yang dokumen ini TIDAK janjikan

- Desain ini tidak membuat Deeds mengalahkan tavern game di Appeal.
  Game yang bisa dimainkan secara inheren lebih fun daripada registry.
  Yang desain ini lakukan: mengangkat Deeds dari ~16–20 ke ~27–31/40
  di Appeal+Creativity (estimasi APPEAL-PLAN §6) — cukup untuk tidak
  tereliminasi di mata juri pada 40 poin non-teknis.
- Trust graph bukan janji — ia kondisional pada B1 (§3.6). Kalau B1
  gagal, Explorer 6 komponen dan tetap lengkap.
- Tidak ada data yang dikarang: semua angka, nama, hash, dan panic di
  dokumen ini berasal dari `deeds.gno`, test suite-nya, atau e2e
  gnodev (GATE0-06DEC.md). Hash contoh §2.2 adalah sha256 asli dari
  kalimat attestasi test, bukan hash file deliverable — hash
  deliverable asli (market brief) dihitung di B2 saat seed.
