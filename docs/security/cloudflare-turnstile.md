# Cloudflare Turnstile CAPTCHA

## Tujuan

Cloudflare Turnstile melindungi formulir autentikasi Costa dari otomatisasi/bot. Turnstile melengkapi Redis rate limiting; CAPTCHA bukan pengganti rate limit.

Dokumentasi resmi:
- [Get started](https://developers.cloudflare.com/turnstile/get-started/)
- [Server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)

## Cakupan implementasi Costa

Turnstile dipasang pada:
- Customer login: `POST /api/auth/customer/login` (action `login`).
- Customer registration: `POST /api/auth/customer/register` (action `register`).
- Customer forgot password: `POST /api/auth/customer/forgot-password` (action `forgot_password`).

Reset password tidak menampilkan widget karena alurnya memakai one-time token dari email. Endpoint tersebut tetap dilindungi oleh Redis rate limit dan validasi token.

Implementasi:
- Widget ditampilkan di komponen `src/components/auth/customer-auth-form.tsx` menggunakan **explicit rendering** Cloudflare Turnstile (`render=explicit`).
- Komponen menunggu script Turnstile siap, lalu membuat widget untuk halaman/form aktif. Saat navigasi client-side antara sign-in, sign-up, dan forgot-password, widget lama dibersihkan dan widget baru dirender dengan action halaman yang sesuai. Pengguna tidak perlu me-refresh browser.
- Token diterima melalui callback widget dan disimpan di state komponen. Tombol submit dinonaktifkan sampai token tersedia.
- Setelah request dikirim, widget di-reset dan token lokal dikosongkan agar token sekali pakai tidak digunakan ulang. Jika token kedaluwarsa atau verifikasi gagal, pengguna menyelesaikan CAPTCHA kembali.
- Validasi server-side berada di `src/lib/security/turnstile.ts`.
- Setiap route yang dilindungi memverifikasi CAPTCHA sebelum menjalankan proses autentikasi.
- Verifikasi mencocokkan `success`, `action`, dan `hostname` dengan konfigurasi yang diizinkan.
- Jika token kosong/tidak valid, hostname/action tidak cocok, atau Siteverify gagal, request ditolak.
- Secret key hanya digunakan di server. Jangan pernah menaruhnya di variabel `NEXT_PUBLIC_*`.

## 1. Buat widget di Cloudflare

1. Buka [Cloudflare Turnstile dashboard](https://dash.cloudflare.com/?to=/:account/turnstile).
2. Pilih **Add widget**.
3. Beri nama, misalnya `Costa Ecommerce`.
4. Pilih mode **Managed**.
5. Pada Hostname Management, masukkan hostname yang benar-benar digunakan:
   - `localhost` untuk development lokal.
   - Domain production Costa, misalnya `shop.example.com`.
   - Domain Vercel Preview yang akan digunakan, jika ingin menguji Preview.
6. Simpan widget.
7. Salin **Site Key** dan **Secret Key**.

Masukkan hostname saja, tanpa `https://`, path, atau trailing slash. Jangan menambahkan domain contoh sebelum diganti dengan domain Costa yang sebenarnya. Gunakan hanya hostname yang dikuasai tim.

## 2. Environment variables

Tambahkan ke `.env.local`:

```env
NEXT_PUBLIC_TURNSTILE_SITE_KEY=site_key_dari_cloudflare
TURNSTILE_SECRET_KEY=secret_key_dari_cloudflare
TURNSTILE_HOSTNAMES=localhost,127.0.0.1,shop.example.com,project-preview.vercel.app
```

Ketentuan:
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: public site key untuk browser.
- `TURNSTILE_SECRET_KEY`: private secret untuk backend; jangan commit ke Git dan jangan expose ke browser.
- `TURNSTILE_HOSTNAMES`: daftar hostname yang diizinkan, dipisahkan koma, harus cocok dengan hostname hasil Siteverify.
- Ganti `shop.example.com` dan `project-preview.vercel.app` dengan hostname aktual Costa. Hapus hostname yang tidak digunakan.

Tambahkan variabel yang sama di **Vercel → Project → Settings → Environment Variables** untuk environment yang akan diuji (Preview dan Production). Gunakan widget/key terpisah per environment bila memungkinkan. Setelah mengubah environment variables, lakukan redeploy/restart agar nilai baru terbaca.

## 3. Development dan testing

Cloudflare menyediakan test credentials resmi agar integrasi dapat diuji tanpa challenge sungguhan:

- Test sitekey (selalu pass): `1x00000000000000000000AA`
- Test secret (selalu pass): `1x0000000000000000000000000000000AA`
- Test sitekey (selalu fail): `2x00000000000000000000AB`
- Test secret (selalu fail): `2x0000000000000000000000000000000AA`

Gunakan pasangan test key hanya pada environment development/test. Jangan pernah gunakan test key di Production. Pastikan `TURNSTILE_HOSTNAMES` tetap mencakup hostname yang digunakan.

Jalankan aplikasi:

```bash
git checkout dev-update
git pull origin dev-update
pnpm install
pnpm dev
```

Buka halaman sign-in, sign-up, dan forgot-password. Widget harus muncul pada ketiga halaman tersebut. Dengan test key always-pass, submit harus melewati verifikasi CAPTCHA; dengan test key always-fail, backend harus menolak request dengan HTTP 403.

## 4. Cara kerja verifikasi

1. Browser memuat widget Cloudflare dan memperoleh token setelah verifikasi.
2. Form mengirim token bersama payload ke endpoint Costa.
3. Backend mengirim token dan secret key ke `https://challenges.cloudflare.com/turnstile/v0/siteverify`.
4. Backend hanya melanjutkan jika `success === true`, action sesuai form, dan hostname termasuk dalam `TURNSTILE_HOSTNAMES`.
5. Jika validasi gagal, endpoint mengembalikan HTTP 403.

Token Turnstile berlaku selama 5 menit dan hanya dapat digunakan satu kali. Setiap submit pada login, registrasi, dan forgot-password memerlukan token baru dengan action masing-masing; satu verifikasi tidak berlaku untuk ketiga fitur sekaligus. Saat berpindah halaman, widget dirender ulang tanpa refresh penuh. Jika token kedaluwarsa, sudah digunakan, atau submit selesai, widget di-reset sehingga pengguna perlu menyelesaikan verifikasi lagi sebelum submit berikutnya.



## 5. Pengujian otomatis

Dua script tersedia di folder `scripts/`:

### A. API smoke test Costa

File: `scripts/test-turnstile.mjs`

Jalankan aplikasi lokal di terminal pertama:

```powershell
pnpm dev
```

Di terminal kedua:

```powershell
$env:BASE_URL="http://localhost:3000"
node scripts/test-turnstile.mjs
```

Script mengirim request tanpa `captchaToken` ke endpoint login, register, dan forgot-password. Ketiganya diharapkan mengembalikan HTTP 403. Request ditolak sebelum proses autentikasi, pembuatan akun, atau pengiriman email dijalankan.

### B. Siteverify integration test

File: `scripts/test-turnstile-siteverify.mjs`

Script ini menghubungi Cloudflare Siteverify secara langsung, bukan endpoint bisnis Costa. Jalankan:

```powershell
node scripts/test-turnstile-siteverify.mjs
```

Token pengujian dimasukkan sebagai environment variable pada terminal PowerShell yang sama. Gunakan token baru yang diambil dari widget dengan key dan hostname yang sesuai:

```powershell
$env:TURNSTILE_TEST_TOKEN_LOGIN = "token-login"
$env:TURNSTILE_TEST_TOKEN_REGISTER = "token-register"
$env:TURNSTILE_TEST_TOKEN_FORGOT = "token-forgot-password"
$env:TURNSTILE_TEST_TOKEN_ACTION_MISMATCH = "token-login-tambahan"
$env:TURNSTILE_TEST_TOKEN_REPLAY = "token-khusus-replay"
$env:TURNSTILE_TEST_TOKEN_EXPIRED = "token-yang-sudah-kedaluwarsa"
```

Jangan menaruh token atau secret key di repository, file yang di-commit, screenshot, atau chat. Hindari menampilkan isi token saat memeriksa environment variable. Contoh pemeriksaan aman:

```powershell
if ([string]::IsNullOrWhiteSpace($env:TURNSTILE_TEST_TOKEN_LOGIN)) {
  "TOKEN KOSONG"
} else {
  "TOKEN TERISI: $($env:TURNSTILE_TEST_TOKEN_LOGIN.Length) karakter"
}
```

Catatan:
- Setiap token hanya boleh diverifikasi satu kali. Untuk tes replay, script sengaja mengirim token yang sama dua kali; verifikasi pertama harus berhasil dan kedua harus ditolak.
- Untuk tes expired, ambil token baru lalu tunggu sampai melewati masa berlaku sebelum menjalankan script.
- Tes fake token harus menghasilkan `success=false`; ini adalah PASS karena token palsu memang harus ditolak.
- Tes action/hostname valid harus memakai key Cloudflare asli untuk hostname yang diuji. Test credentials Cloudflare khusus dapat mengembalikan `success=true` dengan `action` kosong dan hostname `example.com`; hasil tersebut tidak membuktikan pemeriksaan action/hostname aplikasi.
- Tes action mismatch pada script memeriksa action yang dikembalikan Siteverify terhadap action yang diharapkan. Itu bukan pengganti pengujian end-to-end pada route Costa.
- Baris `SKIP` berarti token terkait belum diberikan dan skenario tersebut belum diuji; jangan dihitung sebagai PASS.

### Hasil pengujian yang sudah dilakukan

Pengujian yang telah dilaporkan:
- API smoke test: 3/3 PASS — login, register, dan forgot-password menolak request tanpa token dengan HTTP 403.
- Siteverify: fake token ditolak (PASS).
- Siteverify: token login dari widget dengan key asli berhasil diverifikasi dengan `success=true`, `action=login`, dan `hostname=localhost` (PASS).

Register, forgot-password, expired, replay, dan action mismatch masih perlu diuji jika ingin menyatakan semua skenario tersebut telah terverifikasi.


## 6. Checklist pengujian

- [ ] Site Key dan Secret Key development terpasang.
- [ ] Hostname lokal dan/atau Preview terdaftar di widget Cloudflare.
- [ ] `TURNSTILE_HOSTNAMES` cocok dengan hostname aktual.
- [ ] Widget tampil pada login, registrasi, dan forgot password.
- [ ] Berpindah login ↔ registrasi ↔ forgot password melalui navigasi aplikasi menampilkan widget tanpa refresh browser.
- [ ] Action widget sesuai dengan form aktif (`login`, `register`, `forgot_password`).
- [ ] Setelah submit, token lama di-reset dan submit berikutnya membutuhkan token baru.
- [ ] Submit tanpa token ditolak dengan HTTP 403.
- [ ] Token valid dan action yang benar diterima oleh Siteverify.
- [ ] Token invalid/expired/reused ditolak.
- [ ] Token dengan action atau hostname yang tidak cocok ditolak.
- [ ] Rate limiting Redis tetap aktif setelah CAPTCHA berhasil.
- [ ] Production memakai key production, bukan test key.
- [ ] Secret Key tidak muncul di browser, log, atau repository.

## 7. Troubleshooting

| Gejala | Pemeriksaan |
|---|---|
| Widget tidak muncul | Periksa Site Key, script Cloudflare, hostname widget, dan browser console. Pastikan script berhasil memuat dan callback `onReady` terpanggil. |
| Widget tidak muncul setelah pindah halaman tanpa refresh | Pastikan explicit rendering tetap digunakan dan effect komponen membuat ulang widget ketika pathname/action berubah. |
| Pesan konfigurasi belum tersedia | Pastikan ketiga environment variables terisi dan aplikasi sudah direstart/redeploy. |
| HTTP 403 verifikasi gagal | Pastikan token terkirim, belum kedaluwarsa/dipakai, serta action dan hostname cocok. |
| Berfungsi lokal tetapi gagal di Preview/Production | Tambahkan hostname deployment yang benar ke widget dan `TURNSTILE_HOSTNAMES`; periksa environment variables pada environment Vercel tersebut. |
| Setelah submit selalu gagal | Periksa log server untuk error Siteverify tanpa mencatat secret key atau token. |

## 8. Catatan keamanan dan operasional

- Turnstile dapat digunakan tanpa memindahkan DNS atau meng-host website di Cloudflare.
- Jangan pernah menerima hasil verifikasi dari browser sebagai bukti; backend wajib memanggil Siteverify.
- Jangan log secret key atau token CAPTCHA.
- Gunakan hostname allowlist sesempit mungkin.
- Pantau Turnstile Analytics dan Redis rate-limit metrics untuk mendeteksi lonjakan request.
- CAPTCHA dan rate limiting harus tetap digunakan bersama-sama.
