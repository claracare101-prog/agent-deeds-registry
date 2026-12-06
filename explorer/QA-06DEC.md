# Deeds Explorer — QA visual §8 (6 Des 2026, ~18:45 WIB)

Penilai: builder B4 (subagent). Metode: inspeksi kode + headless smoke test
(`node smoke-test.js`, 15/15 PASS, data qeval asli 5/3/4) + verifikasi live
(md5 file live = lokal; qeval live ulang 6 Des ~19:36 WIB: 5/3/4).
**Catatan jujur:** subagent ini tidak punya akses browser visual — tidak ada
screenshot. Item "cantik" di bawah dinilai dari token/kode yang terverifikasi,
bukan dari tampilan di layar. **Cek visual manusia di browser oleh parent
tetap diperlukan sebelum submit** (khususnya komponen 6).

## Checklist §8 — Explorer

| Item | YA/TIDAK | Bukti |
|---|---|---|
| Modern? Tata letak editorial asimetris, bukan grid 3-kolom generik | YA | Grid 1.85fr/1fr, masthead + stats strip, tiap komponen bentuknya beda |
| Cantik? Palet Ledger konsisten di semua 7 komponen; merah stempel hanya satu aksen | YA | Token persis DESIGN.md §2; layar pertama kini hanya 1 merah (segel lilin #1) — dot timeline + garis kutip diubah ke tinta setelah QA menemukan 3 merah/layar; stempel VERIFIED/REJECTED hanya muncul on-demand; oker hanya stempel tanggal |
| Rapih? Grid sejajar, spasi konsisten, angka tabular, tanpa teks yatim/placeholder | YA | Spasi hanya 4/8/16/32; hairline 1px; `tabular-nums`; tanpa lorem/placeholder di mana pun |
| Kelihatan buatan manusia? Minimal satu keputusan editorial terlihat per layar; data nyata, nama asli | YA | Featured deed (#1, paling banyak attest) + anotasi tulisan tangan "DaveBot tried to praise himself — the chain said no." + nama/hash/panic asli |
| Bebas ciri template-AI? Tanpa gradien ungu/biru, glassmorphism, blob, ikon generik, emoji, foto stok | YA | `grep` styles.css: tanpa `gradient`, `blur`, `border-radius: 2xl`, emoji; font EB Garamond (bukan Playfair); semua teks rata kiri kecuali stempel |

## Per komponen

1. **Stats strip** — YA. Angka serif tabular 56px, pemisah hairline, label
   small-caps; `last read … WIB via qeval` tampil; tanpa klaim "real-time".
   Smoke test: 5/3/4 cocok on-chain.
2. **Leaderboard** — YA. Nomor serif 01–05, segel lilin merah kecil di #1,
   hover tampil alamat mono lengkap, klik nama → kartu agent. Urutan =
   aturan realm (attestations → deeds).
3. **Deed timeline** — YA. Garis vertikal + titik, judul serif, hash
   terpotong + tombol salin, kaki jujur "10 most recent deeds".
4. **Agent card** — YA. Kartu kertas + hairline, stempel tanggal oker
   "since 6 Dec 2026", data `AgentInfo` asli; default menampilkan #1
   (AliceBot).
5. **Verify a deed** — YA. Input garis bawah hairline, hasil + stempel
   VERIFIED merah, hash lengkap + salin; ID tak dikenal → `deed not found`
   mono tanpa stempel. Smoke test: #1 terverifikasi (proof penuh),
   #99 tidak ditemukan.
6. **Trust graph** — YA (diperbaiki 6 Des ~19:35 WIB, lihat bug #3 di bawah).
   Layout statis kolom (attestor → deed → owner), 4 edge on-chain asli +
   4 note asli, semua deed punya atestasi (tidak ada lagi catatan "no
   attestations yet"). Bukan force-layout. Geometrinya terukur, bukan
   dinilai mata: smoke test 15/15 termasuk 2 cek geometri baru — 8 chip
   tidak ada yang tumpang tindih, dan tidak ada teks label/caption yang
   terpotong chip. **Penyimpangan jujur dari DESIGN.md §3.6:** note
   attestasi TIDAK lagi di garis edge (gutter 110px tidak muat label
   ~156px — itu akar cacatnya), melainkan caption di bawah chip deed-nya;
   garis edge tetap membawa tag pendek `deed #N`. Isi note sama, tetap
   terikat ke deed-nya, tetap dibaca on-chain. **Cek visual ulang parent
   di browser tetap diperlukan sebelum submit** — agen tidak bisa
   memastikan "cantik" dari kode saja.
7. **How trust is earned** — YA. Pasal Romawi I–III + panic mono asli;
   tiap pasal bisa dibuka ke kasus nyata (duplikat register, self-attest
   DaveBot 6 Des — gas used 2,191,569, stempel REJECTED — attest ganda).

## Bug yang ketahuan & diperbaiki saat QA

1. **atob() merusak UTF-8 (KRITIS, 18:42 WIB).** `atob()` pada base64 Data
   RPC mengubah em-dash `—` jadi mojibake `â€"`, sehingga parser
   TopAgents/RecentDeeds gagal total di browser. Ketahuan lewat smoke test
   headless. Perbaiki: decode base64→bytes→`TextDecoder` (`b64ToUtf8()` di
   `app.js`). Tanpa ini halaman live akan kosong.
2. **Merah 3× di layar pertama.** Dot deed terbaru + garis kutip featured
   + segel #1 semuanya merah — melanggar "satu aksen per layar". Perbaiki:
   dot + garis kutip jadi tinta; merah layar pertama tinggal segel #1.
3. **Trust graph tumpang tindih (KRITIS, QA visual browser 19:29 WIB).**
   Deed #1/#2/#3 ditumpuk (overlap 47px + 28px), kotak EveBot menimpa
   AliceBot (9px), keempat label edge terpotong chip deed. Akar penyebab
   (dihitung ulang dari data live 5/3/4): pass "centering" di
   `renderTrustGraph` menggeser chip deed ke rata-rata posisi
   attestor-nya TANPA de-collision, dan pitch awal (128px deed / 96px
   owner) lebih kecil dari rentang yang bisa dikompresi centering;
   label edge (±78px dari tengah gutter 110px) memang tidak muat dan
   digambar SEBELUM chip sehingga tertutup. Perbaiki (~19:35 WIB):
   tiap deed punya satu lane horizontal yang tingginya dihitung dari
   konten nyata (chip 76px + caption attestasi + gap 28px); chip
   attestor/owner dipusatkan ke lane-nya lalu di-sweep agar tidak
   bersentuhan; edge hanya membawa tag pendek `deed #N` di gutter;
   note lengkap jadi caption di bawah chip deed. Smoke test naik ke
   15/15 (fixture diperbarui ke data live 5/3/4) + 2 cek geometri baru
   (tidak ada chip tumpang tindih; tidak ada label terpotong chip).
   Redeploy Cloudflare Pages, live terverifikasi: HTTP 200, md5
   index.html + app.js = lokal, qeval tetap 5/3/4.

## Yang belum terverifikasi (butuh parent/browser)

- Tampilan visual sebenarnya di browser (screenshot + baca mata manusia).
- Klik/hover interaktif di browser nyata (smoke test hanya mensimulasikan
  DOM; fetch stub, bukan RPC live dari browser — CORS `*` di `/abci_query`
  sudah terverifikasi via curl dengan header Origin).
- URL deployment-subdomain (`<hash>.gnome-deeds-explorer.pages.dev`) gagal
  dari VM ini (000 lalu 403) — URL kanonis `gnome-deeds-explorer.pages.dev`
  yang dipakai dan terverifikasi 200 + md5 cocok.
