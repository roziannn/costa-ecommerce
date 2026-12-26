# Redis untuk Security Rate Limiting — Costa Ecommerce

Dokumen ini menjelaskan peran Redis, arsitektur integrasi, konfigurasi, dan rencana penerapan distributed rate limiting pada Costa Ecommerce.

> **Status:** Fondasi dan rate limiting endpoint autentikasi customer serta native admin sudah diimplementasikan pada branch `dev-update`; checkout, shipping, analytics, CAPTCHA, dan pengujian production masih belum diterapkan.  
> **Layanan yang direncanakan:** Upstash Redis  
> **Hosting aplikasi:** Vercel  
> **Database utama:** Neon PostgreSQL

---

## 1. Tujuan

Redis akan digunakan sebagai penyimpanan sementara untuk mencatat jumlah request dari alamat IP dan identitas akun dalam periode tertentu.

Tujuan penerapannya:

- Mengurangi risiko brute-force dan credential stuffing pada login.
- Mengurangi spam pada register dan forgot password.
- Membatasi penyalahgunaan endpoint checkout, shipping, dan analytics.
- Menyediakan counter bersama untuk seluruh instance aplikasi.
- Mengembalikan HTTP `429 Too Many Requests` ketika batas request terlampaui.

Redis **bukan** pengganti autentikasi, otorisasi, validasi bisnis, atau database utama.

## Analogi sederhana

Bayangkan Costa Ecommerce seperti sebuah rumah:

- **Vercel** adalah rumah tempat aplikasi Costa tinggal dan bekerja.
- **Redis (Upstash)** adalah buku catatan yang disimpan di rumah sebelah.
- **Environment variables** adalah alamat dan kunci agar Vercel bisa menghubungi Redis.

Saat customer mencoba login, Vercel bertanya kepada Redis:

> "IP dan akun ini sudah berapa kali mencoba login?"

Redis menjawab, misalnya:

> "Sudah 5 kali dalam periode ini."

Setelah menerima jawaban, Vercel yang mengambil keputusan:

- Jika masih dalam batas, request boleh lanjut ke proses login.
- Jika sudah melewati batas, Vercel menghentikan request dan mengirim HTTP `429 Too Many Requests`.

**Intinya:**
- Vercel adalah pihak yang menjalankan aplikasi dan mengambil keputusan.
- Redis adalah pencatat jumlah percobaan dan pemberi informasi counter.
- Redis tidak memeriksa password atau menentukan apakah akun valid. Itu tetap tugas aplikasi Costa.

Redis membantu Vercel membatasi percobaan tanpa menjadikan database utama PostgreSQL tempat menyimpan counter sementara.

## 2. Peran Redis dalam arsitektur Costa

Redis adalah penyimpanan data in-memory yang cepat. Pada implementasi ini, Redis berfungsi sebagai tempat menyimpan counter request dan masa kedaluwarsanya (*time to live* / TTL).

| Komponen | Tanggung jawab |
|---|---|
| Vercel / Next.js | Menjalankan aplikasi, memanggil rate limiter, dan memutuskan apakah request boleh diteruskan |
| Upstash Redis | Menyimpan dan memperbarui counter rate limit secara terpusat |
| Neon PostgreSQL | Menyimpan data utama seperti user, produk, order, dan transaksi |

Redis tidak memeriksa password dan tidak menentukan apakah akun valid. Pemeriksaan kredensial tetap dilakukan oleh proses autentikasi Costa Ecommerce.

## 3. Arsitektur dan alur request

```text
Customer / Admin
       |
       v
Vercel — Costa Ecommerce (Next.js API)
       |
       v
Rate Limiter
       |
       | cek counter berdasarkan IP dan/atau identitas akun
       v
Upstash Redis
       |
       | mengembalikan hasil pengecekan
       v
Vercel / Next.js API
       |
       +---- Limit terlampaui ---> HTTP 429 Too Many Requests
       |
       +---- Masih diizinkan ----> Jalankan autentikasi / proses bisnis
                                      |
                                      v
                                Neon PostgreSQL
```

Alur:

1. Request masuk ke endpoint Costa Ecommerce.
2. Server mengambil IP dari sumber proxy yang tepercaya dan identitas akun jika tersedia.
3. Server memanggil rate limiter.
4. Rate limiter membaca atau memperbarui counter di Redis.
5. Jika limit terlampaui, server menghentikan proses dan mengembalikan HTTP `429`.
6. Jika masih diizinkan, request diteruskan ke autentikasi atau proses bisnis.

**Penting:** Rate limit harus diperiksa di server. Pemeriksaan di frontend saja tidak cukup karena request dapat dikirim langsung ke API.

## 4. Mengapa Redis terpusat?

Aplikasi serverless dapat berjalan pada beberapa instance. Jika counter disimpan di memori masing-masing instance, setiap instance memiliki hitungan sendiri dan batas dapat dilewati ketika request berpindah instance.

Dengan Redis terpusat, seluruh instance aplikasi menggunakan counter yang sama. Redis juga mendukung operasi atomik dan TTL sehingga counter dapat diperbarui dengan aman dan kedaluwarsa otomatis sesuai kebijakan.

## 5. Layanan yang direncanakan: Upstash Redis

Implementasi awal menggunakan **Upstash Redis** sebagai layanan Redis terkelola.

Redis berada di infrastruktur Upstash, **bukan dipasang di dalam Vercel**. Vercel hanya menyimpan konfigurasi koneksi agar kode server dapat mengakses Redis.

Keuntungannya:

- Tidak perlu memasang atau mengelola server Redis sendiri.
- Dapat diakses oleh aplikasi Next.js yang berjalan di Vercel.
- Menyediakan REST API dan token untuk koneksi dari server.
- Data rate limit tetap tersedia lintas instance aplikasi.

## 6. Konfigurasi environment

Tambahkan konfigurasi berikut pada environment server:

```env
COSTA_REDIS_KV_REST_API_URL=https://<your-database>.upstash.io
COSTA_REDIS_KV_REST_API_TOKEN=<secret-token>
```

Lokasi konfigurasi:

- Development: `.env.local` menggunakan nama `COSTA_REDIS_KV_REST_API_URL` dan `COSTA_REDIS_KV_REST_API_TOKEN`.
- Preview dan Production: Vercel Environment Variables yang dibuat oleh integrasi Upstash dengan prefix `COSTA_REDIS`.
- `COSTA_REDIS_KV_REST_API_READ_ONLY_TOKEN` tidak digunakan oleh rate limiter karena limiter perlu menulis counter.

Aturan keamanan:

- Jangan menggunakan prefix `NEXT_PUBLIC_` untuk credential Redis.
- Jangan commit `.env.local` atau token ke Git.
- Jangan mengirim token ke browser atau memasukkannya ke response API.
- Batasi akses credential dan rotasi token jika terindikasi bocor.
- Setelah mengubah environment variables di Vercel, lakukan redeploy jika diperlukan agar deployment baru memuat konfigurasi.

## 7. Package yang direncanakan

Untuk implementasi Node.js / Next.js, package yang direncanakan:

```bash
pnpm add @upstash/redis @upstash/ratelimit
```

- `@upstash/redis`: koneksi ke Upstash Redis.
- `@upstash/ratelimit`: helper algoritma rate limiting.

Versi package dan kompatibilitasnya perlu diverifikasi terhadap versi Next.js dan runtime project saat implementasi.

## 8. Cakupan endpoint

Rate limit diterapkan pada endpoint berikut. Angka limit final harus ditentukan setelah memeriksa route yang sebenarnya, pola penggunaan normal, dan kebutuhan bisnis.

| Fitur | Kunci pembatasan yang direncanakan | Catatan |
|---|---|---|
| Login admin | IP dan identitas akun | Proteksi brute-force; jangan membocorkan keberadaan akun |
| Login customer | IP dan identitas akun | Proteksi brute-force dan credential stuffing |
| Register | IP dan identitas email | Tambahkan CAPTCHA |
| Forgot password | IP dan identitas email | Tambahkan CAPTCHA; response tidak boleh mengungkap apakah email terdaftar |
| Checkout | IP dan user ID / session | Cegah request berlebihan dan duplikasi proses |
| Shipping | IP dan user ID | Batasi endpoint perubahan atau pelacakan sesuai fungsi route |
| Analytics | IP dan user ID / role | Sesuaikan dengan hak akses dan beban query |

Identitas akun sebaiknya dinormalisasi dan di-hash sebelum digunakan sebagai bagian key Redis. Hindari menyimpan email mentah sebagai key atau log.

Contoh pola key:

```text
rate-limit:login:ip:<ip-hash>
rate-limit:login:account:<account-hash>
rate-limit:register:ip:<ip-hash>
rate-limit:forgot-password:account:<account-hash>
rate-limit:checkout:user:<user-id>
```

Kunci berdasarkan IP dan akun harus diperiksa sebagai batas terpisah. Dengan demikian, satu IP tidak dapat bebas mencoba banyak akun dan satu akun tidak dapat bebas diserang dari banyak IP.

## 9. Respons ketika limit terlampaui

Gunakan HTTP status `429 Too Many Requests` dan sertakan header `Retry-After` dalam satuan detik jika waktu tunggu dapat ditentukan.

Contoh:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 60
Content-Type: application/json
```

```json
{
  "success": false,
  "message": "Terlalu banyak percobaan. Silakan coba kembali beberapa saat lagi.",
  "retryAfter": 60
}
```

Ketentuan:

- Nilai `Retry-After` harus sesuai waktu reset yang dihitung limiter.
- Jangan mengembalikan detail internal Redis, key, atau informasi sensitif.
- Untuk forgot password, gunakan pesan generik agar keberadaan email tidak dapat ditebak.
- Client boleh menampilkan waktu tunggu, tetapi jangan melakukan retry otomatis tanpa batas.
- Untuk checkout dan shipping, jangan mengulang operasi yang dapat mengubah data atau membuat transaksi tanpa perlindungan idempotensi.

## 10. CAPTCHA

CAPTCHA merupakan lapisan tambahan dan bukan pengganti rate limiting.

Rencana penerapan:

- Register customer: CAPTCHA ditampilkan sesuai kebijakan proteksi.
- Forgot password: CAPTCHA ditampilkan sesuai kebijakan proteksi.
- Login: CAPTCHA dapat dimunculkan secara adaptif ketika aktivitas mencurigakan terdeteksi.

Token CAPTCHA wajib diverifikasi di backend menggunakan secret provider. Jangan hanya memeriksa hasil dari frontend.

## 11. Keamanan IP dan proxy

Aplikasi yang berjalan di belakang proxy atau platform hosting tidak boleh mempercayai sembarang nilai `X-Forwarded-For` dari client.

Implementasi harus:

- Menggunakan mekanisme IP forwarding yang didokumentasikan oleh platform hosting.
- Memastikan header IP berasal dari proxy tepercaya.
- Tidak menerima IP arbitrer yang dikirim langsung oleh pengguna.
- Memiliki fallback yang aman jika IP tidak tersedia.
- Menghindari satu nilai IP bersama yang menyebabkan semua pengguna terkena limit yang sama.

## 12. Penanganan kegagalan Redis

Kebijakan ketika Redis tidak dapat diakses harus ditentukan per endpoint.

Rekomendasi awal:

- Endpoint autentikasi sensitif (login, register, forgot password): jangan diam-diam melewati rate limit. Catat kegagalan dan gunakan kebijakan fail-closed atau mekanisme proteksi cadangan yang disetujui.
- Endpoint operasional (checkout, shipping, analytics): tentukan kebijakan berdasarkan dampak bisnis dan risiko keamanan. Jangan sampai kegagalan limiter menyebabkan transaksi ganda.
- Berikan response yang aman dan jangan menampilkan detail koneksi atau credential.
- Tambahkan logging dan monitoring untuk kegagalan Redis, tanpa mencatat password, token, atau data sensitif.

Keputusan fail-open atau fail-closed harus diuji dan didokumentasikan sebelum production.

## 13. Rencana struktur kode

Struktur berikut merupakan usulan; sesuaikan dengan struktur folder aktual project:

```text
src/
└── lib/
    └── security/
        ├── redis.ts
        ├── rate-limit.ts
        ├── rate-limit-config.ts
        └── client-identity.ts
```

Tanggung jawab:

- `redis.ts`: inisialisasi client Redis di sisi server.
- `rate-limit.ts`: helper untuk menjalankan pemeriksaan rate limit.
- `rate-limit-config.ts`: konfigurasi limit per kategori endpoint.
- `client-identity.ts`: pengambilan IP tepercaya dan identitas akun.

Jangan menginisialisasi client Redis atau membaca secret di komponen client/browser.

## 14. Status implementasi dan tahapan berikutnya

Sudah diterapkan pada branch `dev-update`:

- `src/lib/security/redis.ts`: Redis client server-only dengan environment variable prefix `COSTA_REDIS`.
- `src/lib/security/rate-limit.ts`: sliding-window limiter, hash untuk key, IP/account limiter, `Retry-After`, dan fail-closed (`503`) ketika Redis tidak tersedia.
- Customer login: 20 request/IP dan 8 request/account per 15 menit.
- Customer register: 5 request/IP per jam.
- Forgot password: 5 request/IP dan 3 request/account per jam.
- Reset password: 10 request/IP per 15 menit.
- Native admin demo login: 10 request/IP dan 5 request/account per 15 menit.

Batas tersebut merupakan baseline awal dan perlu disesuaikan setelah pengujian trafik normal. Key identitas di-hash sebelum dikirim ke Redis. Endpoint autentikasi yang dilindungi fail-closed jika Redis gagal: request ditolak dengan HTTP `503` (atau redirect error untuk native admin form login), bukan melewati limiter.

Belum diterapkan:

- Clerk-hosted admin sign-in (perlu evaluasi kontrol yang sesuai dengan alur Clerk yang digunakan).
- Checkout, shipping, analytics.
- CAPTCHA dan verifikasi token CAPTCHA di backend.
- Integration test untuk request paralel, proxy/IP, limit reset, dan gangguan Redis.

Tahapan berikutnya:

1. Jalankan `pnpm typecheck`, `pnpm lint`, dan `pnpm build`.
2. Uji login/register/forgot/reset dengan Redis lokal dan pastikan respons `429` serta `Retry-After`.
3. Uji fail-closed dengan environment variable Redis tidak tersedia.
4. Integrasikan checkout dan shipping dengan limit yang tidak mengganggu transaksi normal.
5. Evaluasi CAPTCHA untuk register dan forgot password.
6. Terapkan dan pantau di Preview sebelum Production.

## 15. Kriteria penerimaan / checklist

- [ ] Redis terkelola telah dibuat untuk development.
- [ ] Environment variables tersimpan di server dan tidak terekspos ke browser.
- [ ] Semua instance aplikasi menggunakan counter Redis yang sama.
- [ ] Rate limit berdasarkan IP diterapkan.
- [ ] Rate limit berdasarkan identitas akun diterapkan.
- [ ] Counter menggunakan operasi yang aman terhadap request bersamaan.
- [ ] TTL dan reset counter berjalan sesuai kebijakan.
- [ ] Endpoint yang melewati limit mengembalikan HTTP `429`.
- [ ] Header `Retry-After` sesuai waktu reset.
- [ ] Register dan forgot password memverifikasi CAPTCHA di backend.
- [ ] IP diambil dari sumber proxy yang tepercaya.
- [ ] Kegagalan Redis ditangani sesuai kebijakan per endpoint.
- [ ] Logging tidak menyimpan password, token, atau data sensitif.
- [ ] Pengujian lintas instance dan concurrent request berhasil.
- [ ] Dokumentasi limit final tersedia dan disetujui sebelum production.

---

## Referensi

- Upstash Redis: https://upstash.com/docs/redis/overall/getstarted
- Upstash Ratelimit: https://upstash.com/docs/redis/sdks/ratelimit
- Upstash Redis SDK: https://upstash.com/docs/redis/sdks/ts/overview
- Vercel Environment Variables: https://vercel.com/docs/projects/environment-variables

**Catatan:** Dokumen ini merupakan rancangan teknis. Nilai limit, algoritma final, provider CAPTCHA, dan kebijakan saat Redis gagal harus diputuskan setelah audit endpoint serta pengujian pada project Costa Ecommerce.
