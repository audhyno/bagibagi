# Patungan

Pencatat patungan & split bill buat teman, kost, kantor, atau trip. Semua jalan di browser, tidak ada data yang dikirim ke server.

## Fitur

- **Daftar orang** dinamis: tambah/hapus nama, saldo tiap orang langsung terlihat
- **Catat pengeluaran**: judul, jumlah (Rp), siapa yang bayar, dibagi ke siapa saja (bisa pilih sebagian), catatan, hitung otomatis "Rp X per orang"
- **Siapa bayar ke siapa**: algoritma greedy max-debtor → max-creditor, hasil transfer paling sedikit. Tiap orang cukup transfer sekali
- **Saldo tiap orang** jelas: plus = masih diterima, minus = masih harus bayar
- **Bagikan link**: data patungan di-encode base64 ke URL, buka di HP teman langsung lihat hasilnya. Ada tombol Web Share (share sheet HP) + fallback salin link
- **Unduh JSON** (backup / impor ulang), **Cetak / PDF** (tabel pengeluaran + daftar transfer)
- Auto-save ke localStorage, dark/light mode, responsif mobile (target sentuh 44px)

## Cara kerja hitungan

Tiap pengeluaran dibagi rata ke daftar peserta yang dipilih. Saldo = total yang dia bayar − total bagiannya. Sisanya diselesaikan dengan: orang paling boncos bayar ke orang paling surplus sebesar nilai terkecil di antara keduanya, ulangi sampai semua mendekati nol (toleransi Rp1). Ini menghasilkan jumlah transfer mendekati minimum.

## Jalankan lokal

```bash
npm install
npm run dev
```

Buka http://localhost:3000

## Tes logika

`lib/check.ts` berisi assert self-check untuk `balances`, `settle`, dan `parseState`. Jalankan dengan compile cepat lewat `tsc`:

```bash
npx tsc lib/check.ts --ignoreConfig --outDir temp_check --module nodenext --target es2022 --moduleResolution nodenext --skipLibCheck --types node && node temp_check/check.js
```

## Build & deploy

```bash
npm run build
npx vercel --prod
```

Atau import repo di vercel.com (framework auto-detect Next.js, tanpa env var).

## Privasi

Tidak ada backend, database, atau API key. Data tersimpan di localStorage browser kamu. Link bagikan memuat data di dalam URL (base64) — siapa pun yang pegang link bisa melihat isinya.

## Stack

Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · TypeScript · lucide-react
