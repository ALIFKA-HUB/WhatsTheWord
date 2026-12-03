# Landing Page Redesign: Mengganti `/anatomy` dengan Hairline `dossier`

**Tanggal:** 2026-12-03
**Repo:** `C:\Users\ASUS\Documents\ALIFKA\PROJECT\WebApp\whatstheword`

## 1. Tujuan & Alasan
Mengganti penerapan skill `/anatomy` (`RoleDispenserFigure` di section `#mekanisme`) pada halaman landing *What's The Word* dengan figure isometrik garis tipis (**Hairline**) yang dirancang melalui proses `using-superpowers`, `brainstorming`, `grill-me`, dan `hairline-create`.

## 2. Ruang Lingkup
### Masuk Ruang Lingkup (In Scope)
- Merancang dan memverifikasi figure Hairline **`dossier`** (`dossier.js` + `hairline-dossier.html`) memakai engine resmi `/hairline-create` (`kernel.js`, `validate.mjs`, `look.mjs`).
- Membungkus figure Hairline `dossier` menjadi komponen React (`client/src/landing/hairline/DossierFigure.tsx` + `hairline.css` + `kernel.ts`/`dossier.ts`) yang men-mount SVG langsung ke DOM (60fps tanpa React re-render per frame).
- Menyinkronkan figure dengan kontrol di `SetupMechanismSection.tsx`:
  - Jumlah amplop mengikuti preset pemain (`4, 6, 8, 10, 12`) dan toggle `Mr. White`.
  - Hover/pointer mengangkat amplop di bawah kursor dan menggeser amplop tetangganya (*riffle*), menyorot tepi dengan stroke `hi`, serta memperbarui read-out (`kursi 03 · penyamar`, `kursi 06 · mr. white`, `rest`).
  - Menyediakan tombol **Putar Tour** (memutar lap tour otomatis di Warga → Penyamar → Mr. White → rest) dan menghormati `prefers-reduced-motion`.
- Menyelaraskan tampilan section `#mekanisme` (`SetupMechanismSection.tsx`) ke tema kertas terang bergaya garis tipis Hairline (tinta gelap di atas kanvas terang, bingkai hairline bersih).
- Memindahkan helper murni `roleBreakdownFor`, `PLAYER_PRESETS`, `DEFAULT_PLAYERS` ke modul ringkas `client/src/landing/roleBalance.ts`.
- Menghapus seluruh file `/anatomy` (`client/src/landing/anatomy/*`) dan kit `/anatomy` (`client/src/components/iso/*`) yang tidak lagi dipakai.
- Memperbarui unit test (`client/src/tests/LandingSections.test.ts`) agar memverifikasi `DossierFigure` dan memastikan tidak ada sisa impor `/anatomy`.

### Di Luar Ruang Lingkup (Non-Goals)
- Tidak merombak section landing lain (`HeroDeal`, `LandingMarquee`, `RoundPinned`, `ModeSwitcher`, `WordPackShowcase`, `LandingClose`, `LandingFooter`).
- Tidak mengubah logika permainan inti, halaman `/play`, atau backend Socket.IO.

### Anti-Goals
- Tidak menambahkan label teks/angka di dalam gambar SVG (semua teks nama/status hanya di `read.textContent`, patuh Rule 10 Hairline).
- Tidak memakai warna blok/fill atau glow di dalam figure Hairline (hanya satu stroke dalam 4 bobot garis: `sil`, `cr`, `dim`, `hi`, patuh Rule 04).
- Tidak menggunakan `transition: all` / `uppercase` / `tracking-widest` (patuh `LandingPage.test.ts`).

## 3. Pendekatan yang Dipertimbangkan
1. **Option A (Dipilih):** Bangun & verifikasi `dossier.js` memakai engine resmi `/hairline-create` (`kernel.js` + `validate.mjs` / `look.mjs`), lalu bungkus ke komponen React `DossierFigure.tsx` dengan tema kertas terang yang menyatu dengan landing page.
   - *Alasan:* Menjamin kepatuhan 100% terhadap 10 aturan Hairline, performa 60fps tanpa re-render React, dan keselarasan visual dengan palet kertas *What's The Word*.
2. **Option B:** Engine Hairline yang sama tetapi panggung gelap kontras di tengah halaman terang.
   - *Trade-off:* Kontras terlalu keras dibanding estetika kertas hangat di sekelilingnya.
3. **Option C:** Tulis ulang manual di React/TS tanpa `kernel.js` dan tanpa validator Hairline.
   - *Trade-off:* Rawan menyimpang dari proyeksi/stroke Hairline dan kehilangan verifikasi otomatis.

## 4. Desain Figure Hairline: `dossier`
- **Objek:** Rak meja berkaki rendah (*card tray*) dengan dua rel pemandu dan deretan amplop kata rahasia (1 amplop per pemain, 4–12). Tiap amplop memiliki takik jari (*index notch*) dan lipatan tutup (*flap crease*); amplop Penyamar sedikit bergeser/menonjol tipis, dan amplop Mr. White memiliki profil tipis khas tanpa isi ganda — tetap terbaca hanya lewat geometri tanpa warna.
- **Gestur Pointer:** Pointer di atas rak memilih amplop terdekat berdasarkan posisi istirahatnya (*rest pose*, Rule 01); amplop terpilih terangkat vertikal dengan tepi `hi`, sementara amplop tetangganya memisah keluar secara berurutan (*staggered riffle*, seperti `examples/riffle.js`).
- **Read-out:** Ringkas dan faktual: `kursi 01 · warga`, `kursi 04 · penyamar`, `kursi 06 · mr. white`, dan `rest` saat idle.
- **Slider / Range (pada standalone HTML):** Jarak pisah (*stagger/spread*) amplop tetangga, 3 titik searah.
- **Tour:** 3 pemberhentian yang menunjukkan tiga peran berbeda (Warga → Penyamar → Mr. White) lalu `null` (kembali ke `rest`).

## 5. Rencana Verifikasi
1. `validate.mjs` & `look.mjs` (jika browser tersedia) pada `hairline-dossier.html` — nol error konsol, nol pelanggaran validator, inspeksi visual lembar `look.png`.
2. `npm run typecheck` (`client` + `server`) — lulus tanpa error.
3. `npm test --prefix client` — seluruh unit test (termasuk `LandingSections.test.ts` & `LandingPage.test.ts`) lulus.
4. `npm run build:client` — build produksi Vite bersih.
5. Verifikasi tampilan & interaksi langsung di browser pada section `#mekanisme`.
