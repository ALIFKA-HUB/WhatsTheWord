# Landing Page Hairline Redesign (`dossier`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengganti figure `/anatomy` (`RoleDispenserFigure`) di section `#mekanisme` landing page *What's The Word* dengan figure isometrik **Hairline `dossier`**, menyelaraskan styling section `#mekanisme` ke tema kertas terang bergaya garis tipis, dan menghapus file `/anatomy` serta `components/iso` yang tidak terpakai.

**Architecture:**
1. Bangun figure `dossier.js` murni di atas engine resmi `/hairline-create` (`kernel.js` + `bench.html`) dan rakit `hairline-dossier.html` agar 100% patuh 10 aturan Hairline serta tervalidasi oleh `validate.mjs` & `look.mjs`.
2. Ekstrak helper murni pembagian peran (`PLAYER_PRESETS`, `DEFAULT_PLAYERS`, `roleBreakdownFor`, `seatRolesFor`) ke `client/src/landing/roleBalance.ts`.
3. Bungkus engine Hairline (`kernel.js` yang tidak dimodifikasi) + figure `dossier` ke komponen React `client/src/landing/hairline/DossierFigure.tsx` dengan `hairline.css` bertema kertas terang (`--paper`, `--cardstock`, `--ink`) yang me-mount SVG langsung ke DOM tanpa React re-render per frame, sinkron dengan `players` (4–12), `withMrWhite`, dan tombol **Putar Tour**.
4. Perbarui `SetupMechanismSection.tsx` untuk menggunakan `DossierFigure` dan `roleBalance.ts`, hapus `client/src/landing/anatomy/*` dan `client/src/components/iso/*`, lalu perbarui unit test `LandingSections.test.ts`.

**Tech Stack:** React 18, TypeScript, Vite 6, Vitest 3, `@lucasmarkes/hairline` kernel (`kernel.js`), Tailwind CSS + CSS custom properties (`tokens.css` / `landing.css`).

## Global Constraints
- Tidak boleh ada teks/angka/huruf di dalam SVG figure Hairline (Rule 10); semua identitas peran/kursi hanya lewat geometri dan `read.textContent`.
- Tidak boleh ada warna fill/glow/shadow di dalam figure Hairline (Rule 04); hanya satu stroke dalam 4 bobot (`sil`, `cr`, `lo`/`dim`, `hi`).
- Hit test wajib terhadap posisi istirahat (*rest pose*), bukan posisi animasi saat ini (Rule 01).
- Tidak boleh menggunakan `transition: all`, `transition-all`, `Sparkle`, `tracking-widest`, atau `uppercase` di folder `client/src/landing/` (`LandingPage.test.ts`).
- `prefers-reduced-motion` wajib dihormati (animasi langsung mendarat tanpa loop).
- `kernel.js` dari `/hairline-create` tidak boleh diedit; dipakai apa adanya.

---

### Task 1: Ekstrak Modul Murni `roleBalance.ts` + Unit Test

**Files:**
- Create: `client/src/landing/roleBalance.ts`
- Create: `client/src/tests/RoleBalance.test.ts`

**Interfaces:**
- Produces:
  - `PLAYER_PRESETS: readonly [4, 6, 8, 10, 12]`
  - `DEFAULT_PLAYERS: 6`
  - `RoleKind = 'civilian' | 'undercover' | 'mrwhite'`
  - `roleBreakdownFor(players: number, withMrWhite: boolean): { civilians: number; undercover: number; mrWhite: number; undercoverPct: number }`
  - `seatRolesFor(players: number, withMrWhite: boolean): RoleKind[]`

- [ ] **Step 1: Tulis unit test `client/src/tests/RoleBalance.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import {
  PLAYER_PRESETS,
  DEFAULT_PLAYERS,
  roleBreakdownFor,
  seatRolesFor,
} from '../landing/roleBalance';

describe('roleBalance', () => {
  it('exposes standard presets and default player count', () => {
    expect(PLAYER_PRESETS).toEqual([4, 6, 8, 10, 12]);
    expect(DEFAULT_PLAYERS).toBe(6);
  });

  it('computes balanced breakdown with and without Mr. White', () => {
    expect(roleBreakdownFor(6, true)).toEqual({
      civilians: 4,
      undercover: 1,
      mrWhite: 1,
      undercoverPct: 33,
    });
    expect(roleBreakdownFor(10, false)).toEqual({
      civilians: 8,
      undercover: 2,
      mrWhite: 0,
      undercoverPct: 20,
    });
  });

  it('produces deterministic seat role sequence matching breakdown counts', () => {
    const seats = seatRolesFor(6, true);
    expect(seats).toHaveLength(6);
    expect(seats.filter((r) => r === 'civilian')).toHaveLength(4);
    expect(seats.filter((r) => r === 'undercover')).toHaveLength(1);
    expect(seats.filter((r) => r === 'mrwhite')).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Implementasikan `client/src/landing/roleBalance.ts`**

```ts
export const PLAYER_PRESETS = [4, 6, 8, 10, 12] as const;
export type PlayerPreset = (typeof PLAYER_PRESETS)[number];
export const DEFAULT_PLAYERS = 6;

export type RoleKind = 'civilian' | 'undercover' | 'mrwhite';

export function impostorCountFor(players: number): number {
  if (players >= 10) return 2;
  return players >= 3 ? 1 : 0;
}

export function roleBreakdownFor(players: number, withMrWhite: boolean) {
  const undercover = impostorCountFor(players);
  const mrWhite = withMrWhite && players >= 4 ? 1 : 0;
  const civilians = Math.max(1, players - undercover - mrWhite);
  const undercoverPct = Math.round(((undercover + mrWhite) / Math.max(1, players)) * 100);
  return { civilians, undercover, mrWhite, undercoverPct };
}

/**
 * Distributes roles deterministically across seats (back-to-front)
 * so undercover and Mr. White sit naturally separated among civilians.
 */
export function seatRolesFor(players: number, withMrWhite: boolean): RoleKind[] {
  const { undercover, mrWhite } = roleBreakdownFor(players, withMrWhite);
  const seats: RoleKind[] = Array.from({ length: players }, () => 'civilian');

  const undercoverIdx = Math.min(players - 1, Math.max(1, Math.floor(players * 0.45)));
  seats[undercoverIdx] = 'undercover';
  if (undercover > 1) {
    const secondIdx = Math.min(players - 1, Math.max(0, players - 2));
    seats[secondIdx] = 'undercover';
  }
  if (mrWhite > 0) {
    let mwIdx = Math.min(players - 1, Math.max(0, Math.floor(players * 0.78)));
    if (seats[mwIdx] !== 'civilian') {
      mwIdx = seats.findIndex((r) => r === 'civilian');
    }
    if (mwIdx >= 0) seats[mwIdx] = 'mrwhite';
  }
  return seats;
}
```

- [ ] **Step 3: Verifikasi test lulus**
  Run: `npm test --prefix client -- RoleBalance.test.ts`

---

### Task 2: Bangun & Validasi Figure Hairline `dossier` (`/hairline-create`)

**Files:**
- Create: `dossier.js` (di root project atau `client/src/landing/hairline/dossier.js` untuk build standalone `hairline-dossier.html`)
- Build output: `hairline-dossier.html` (via `build.mjs` / `look.mjs` dari skill `/hairline-create`)

**Interfaces:**
- Consumes: `HL` dari `C:\Users\ASUS\.gemini\config\plugins\hairline\skills\hairline-create\kernel.js`
- Produces: `hairline({ name: "dossier", means, rules: [1, 2, 4, 5, 8, 10], range: [0, 38, 85], tour, mount })`

- [ ] **Step 1: Tulis `dossier.js` mengikuti seluruh 10 aturan Hairline**
  - Objek: Rak meja (*card tray*) berkaki rendah dengan dinding depan-belakang terpisah (`far` sebelum amplop, `near` sesudah amplop, Rule 06) dan takik jari di sisi depan.
  - Amplop: 6 amplop kata rahasia (default standalone) miring `REST = -12°`, masing-masing memiliki siluet amplop ber-fillet dengan lipatan tutup segitiga (*V-flap crease*) dan takik/dot kode:
    - **Warga (`civilian`):** 2 garis petunjuk tipis di muka amplop + dot segel `dot off`.
    - **Penyamar (`undercover`):** tab indeks menonjol di sisi atas + 1 garis petunjuk miring/pendek + dot segel `dot m` (dan menyala `hi` saat *rest* sebagai titik fokus awal, lalu melepas `hi` saat pointer memilih amplop lain — Rule 04 & Rule 05).
    - **Mr. White (`mrwhite`):** muka amplop kosong bersih (tanpa garis kata) dengan segel tipis di puncak flap.
  - Hit test: `hit([x, y])` menggunakan band statis di sepanjang tepi atas posisi istirahat (Rule 01).
  - Gerakan: `tween` 700ms ease-out dengan stagger `Math.abs(i - from) * stag` (Rule 02 & Rule 08); amplop terpilih tegak (`0°`) dan terangkat (`LIFT = 17`), amplop di belakang miring `-24°`, amplop di depan miring `+20°`.
  - Read-out: `kursi 01 · warga`, `kursi 04 · penyamar`, `kursi 06 · mr. white`, atau `rest`.
  - Tour: 3 titik viewBox yang mengunjungi amplop Warga, Penyamar, dan Mr. White, lalu `null`.

- [ ] **Step 2: Rakit & validasi dengan script resmi `/hairline-create`**
  - Run `node C:\Users\ASUS\.gemini\config\plugins\hairline\skills\hairline-create\build.mjs dossier.js`
  - Run `node C:\Users\ASUS\.gemini\config\plugins\hairline\skills\hairline-create\validate.mjs hairline-dossier.html`
  - Run `node C:\Users\ASUS\.gemini\config\plugins\hairline\skills\hairline-create\look.mjs dossier.js --answer ... --edge ...` (jika Chromium/Playwright tersedia) dan periksa lembar `hairline-dossier-look.png`.

---

### Task 3: Bungkus Figure `dossier` ke React (`client/src/landing/hairline/`)

**Files:**
- Create: `client/src/landing/hairline/kernel.ts` (salinan persis engine `kernel.js` diekspor sebagai modul ES `HL`, tanpa mengubah logika inti)
- Create: `client/src/landing/hairline/dossierFigure.ts` (adapter `mountDossier({ stage, svg, read, players, withMrWhite, onSelectRole })` yang mendukung jumlah pemain dinamis `4–12` dan `withMrWhite`, serta mengembalikan `{ destroy, playTour, stopTour }`)
- Create: `client/src/landing/hairline/hairline.css` (styling stroke 4 bobot Hairline bertema kertas terang selaras `tokens.css`: `--paper`, `--cardstock`, `--ink`, `--ink-muted`, `--teal-dark`)
- Create: `client/src/landing/hairline/DossierFigure.tsx` (komponen React yang me-mount SVG ke DOM via `useRef` + `useEffect`, menampilkan caption, read-out, hint interaksi, dan tombol **Putar Tour**)

**Interfaces:**
- Consumes: `seatRolesFor`, `RoleKind` dari `../roleBalance`
- Produces: `DossierFigure: React.FC<{ players: number; withMrWhite: boolean; onHoverRole?: (role: RoleKind | null) => void }>`

- [ ] **Step 1: Buat `client/src/landing/hairline/kernel.ts`** — export `HL` langsung dari `kernel.js` resmi.
- [ ] **Step 2: Buat `client/src/landing/hairline/dossierFigure.ts`** — menerima `players` (4–12) & `withMrWhite`, menghitung `seatRolesFor(players, withMrWhite)`, mengatur jarak slot `G` dan skala kamera `S` otomatis agar 4 sampai 12 amplop selalu muat proporsional di viewBox `400 × 320`, serta menghitung titik `tour` dinamis untuk Warga, Penyamar, dan Mr. White.
- [ ] **Step 3: Buat `client/src/landing/hairline/hairline.css`** — mendefinisikan class `.hl-stage`, `.hl-svg`, `.sil`, `.lo`, `.hi`, `.nf`, `.fo`, `.dash`, `.dot`, `.dot.m`, `.dot.off` dengan warna tinta gelap di atas kanvas terang (`var(--cardstock)` / `var(--paper)`), tanpa `transition: all`.
- [ ] **Step 4: Buat `client/src/landing/hairline/DossierFigure.tsx`** — mount/unmount bersih via `destroy()`, tombol **Putar Tour** / **Hentikan Tour**, read-out `aria-live="polite"`, dan fallback statis saat `prefers-reduced-motion`.

---

### Task 4: Integrasikan ke `SetupMechanismSection.tsx`, Hapus `/anatomy` & `components/iso`, dan Perbarui Test

**Files:**
- Modify: `client/src/landing/SetupMechanismSection.tsx`
- Modify: `client/src/tests/LandingSections.test.ts`
- Delete: `client/src/landing/anatomy/` (semua 7 file)
- Delete: `client/src/components/iso/` (semua 5 file)

- [ ] **Step 1: Perbarui `client/src/landing/SetupMechanismSection.tsx`**
  - Ganti impor `RoleDispenserFigure` dan `./anatomy/model` dengan `DossierFigure` (`./hairline/DossierFigure`) dan `./roleBalance`.
  - Selaraskan styling kartu & bingkai `#mekanisme` agar bersih dengan garis tipis (*hairline border* `1px solid var(--rule)`), tanpa bayangan berat yang bertabrakan dengan estetika garis tipis Hairline.
  - Hubungkan `onHoverRole` (opsional saat pengguna mengarahkan kursor ke amplop tertentu, indikator peran di tab ikut terasa hidup atau tetap terkontrol oleh klik pengguna).
- [ ] **Step 2: Hapus `client/src/landing/anatomy/*` dan `client/src/components/iso/*`**
  - Pastikan tidak ada file lain di `client/src/` yang masih mengimpor `anatomy/` atau `components/iso/`.
- [ ] **Step 3: Perbarui `client/src/tests/LandingSections.test.ts`**
  - Ubah test `SetupMechanismSection` untuk memverifikasi `DossierFigure`, `id="mekanisme"`, `scaleX`, `roleBreakdownFor`, `ROLE_GUIDES`, serta memastikan `SetupMechanismSection.tsx` tidak lagi menyebut `RoleDispenserFigure` atau `./anatomy/`.

---

### Task 5: Verifikasi Akhir End-to-End

- [ ] **Step 1:** Jalankan `npm run typecheck` — 0 error.
- [ ] **Step 2:** Jalankan `npm test --prefix client` — seluruh test lulus (termasuk `RoleBalance.test.ts`, `LandingSections.test.ts`, `LandingPage.test.ts`).
- [ ] **Step 3:** Jalankan `npm run build:client` — build Vite sukses.
- [ ] **Step 4:** Verifikasi visual & interaktif di browser pada section `#mekanisme` (hover amplop, ganti preset 4–12 pemain, toggle Mr. White, klik Putar Tour, cek console bersih).
