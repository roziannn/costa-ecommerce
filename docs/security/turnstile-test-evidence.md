# Test Evidence — Cloudflare Turnstile

Dokumen ini mencatat bukti pengujian implementasi Cloudflare Turnstile pada Costa Ecommerce.

- Repository branch: `dev-update`
- Test environment yang sudah dilaporkan: local development (`localhost:3000`)
- Tanggal pencatatan: 2026-12-28
- Script API smoke test: `scripts/test-turnstile.mjs`
- Script Siteverify test: `scripts/test-turnstile-siteverify.mjs`

> Catatan: simpan screenshot terminal/browser pada folder bukti internal tim. Jangan menyimpan CAPTCHA token, Secret Key, cookie, password, atau data pribadi dalam screenshot/log yang dibagikan.

## 1. Ringkasan hasil aktual

| ID | Skenario | Hasil aktual | Status |
|---|---|---|---|
| TS-API-01 | Login tanpa captchaToken | HTTP 403 | PASS |
| TS-API-02 | Register tanpa captchaToken | HTTP 403 | PASS |
| TS-API-03 | Forgot password tanpa captchaToken | HTTP 403 | PASS |
| TS-SV-01 | Fake token dikirim ke Siteverify | `success=false`, `invalid-input-response` | PASS |
| TS-SV-02 | Token login valid dari widget | `success=true`, `action=login`, `hostname=localhost` | PASS |
| TS-SV-03 | Token register valid | Belum dijalankan | PENDING |
| TS-SV-04 | Token forgot-password valid | Belum dijalankan | PENDING |
| TS-SV-05 | Action mismatch | Belum dijalankan | PENDING |
| TS-SV-06 | Token expired | Belum dijalankan | PENDING |
| TS-SV-07 | Token replay / digunakan dua kali | Belum dijalankan | PENDING |
| TS-UI-01 | Navigasi login/register/forgot tanpa full refresh | Belum ada bukti hasil yang dicatat | PENDING |

### Kesimpulan sementara

Bukti yang sudah tersedia menunjukkan:
- Ketiga endpoint menolak request tanpa CAPTCHA dengan HTTP 403.
- Cloudflare Siteverify menolak fake token.
- Token login valid berhasil diverifikasi dan metadata action serta hostname sesuai.

Pengujian belum mencakup semua skenario. Jangan menyatakan seluruh pengujian Turnstile lulus sebelum skenario berstatus PENDING selesai diuji.

## 2. Bukti terminal yang perlu disimpan

Simpan screenshot terminal berikut sebagai lampiran bukti:

| Nama file bukti | Isi yang harus terlihat |
|---|---|
| `TS-API-01-to-03-smoke-test.png` | Output script smoke test dengan 3/3 checks passed |
| `TS-SV-01-fake-token.png` | Output fake token ditolak dengan `invalid-input-response` |
| `TS-SV-02-valid-login.png` | Output token login valid dengan `success=true`, `action=login`, `hostname=localhost` |

Sebelum screenshot:
1. Pastikan terminal tidak menampilkan token mentah, secret, atau kredensial.
2. Jalankan script dari branch dan commit yang sedang diuji.
3. Pastikan output dan nama script terlihat.
4. Catat tanggal, environment, dan commit SHA pada catatan pengujian.

## 3. Cara mengambil bukti

### A. API smoke test

Jalankan aplikasi pada terminal pertama:

```powershell
pnpm dev
```

Jalankan pada terminal kedua:

```powershell
$env:BASE_URL="http://localhost:3000"
node scripts/test-turnstile.mjs
```

Ekspektasi: ketiga endpoint menghasilkan HTTP 403 saat `captchaToken` tidak dikirim.

### B. Siteverify fake token

```powershell
node scripts/test-turnstile-siteverify.mjs
```

Pastikan fake token menghasilkan `success=false`. Ini adalah hasil PASS karena token palsu harus ditolak.

### C. Siteverify token login valid

Ambil token baru dari widget login pada browser lokal, lalu masukkan ke environment variable PowerShell. Jangan menulis token ke dokumen atau screenshot.

```powershell
$env:TURNSTILE_TEST_TOKEN_LOGIN = Read-Host "Paste token CAPTCHA"
node scripts/test-turnstile-siteverify.mjs
```

Ekspektasi dengan key asli dan hostname yang terdaftar: `success=true`, `action=login`, dan hostname sesuai allowlist. Token hanya dapat diverifikasi satu kali.

## 4. Form catatan untuk setiap pengujian lanjutan

Salin bagian ini untuk setiap skenario yang belum diuji:

- Test ID:
- Tanggal/waktu:
- Tester:
- Branch:
- Commit SHA:
- Environment / hostname:
- Prasyarat dan konfigurasi key (tanpa mencatat secret):
- Langkah pengujian:
- Hasil yang diharapkan:
- Hasil aktual:
- Status: PASS / FAIL / BLOCKED
- Nama file screenshot/log:
- Catatan atau tindak lanjut:

## 5. Aturan penyimpanan bukti

- Simpan bukti di lokasi internal yang aksesnya dibatasi, misalnya folder evidence pada dokumentasi audit tim.
- Jangan commit token CAPTCHA, Secret Key, file `.env.local`, cookies, session, password, atau data customer.
- Screenshot yang menunjukkan token harus diambil ulang atau disunting sebelum dibagikan.
- Untuk setiap perbaikan kode, catat commit SHA yang diuji agar bukti dapat ditelusuri.
- Jika pengujian diulang, simpan hasil terbaru dengan tanggal/waktu yang berbeda; jangan menimpa hasil lama tanpa catatan.
