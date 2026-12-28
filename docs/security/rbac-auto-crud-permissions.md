# Pengaturan RBAC Otomatis untuk Modul Admin

## Tujuan

Dokumen ini menjelaskan standar agar setiap modul/menu baru di Admin Costa memiliki empat permission CRUD secara konsisten. Dengan mekanisme ini, pengembang tidak perlu menambahkan empat baris permission secara manual setiap kali mendaftarkan modul admin baru.

Prinsip utamanya:

- Satu menu admin mewakili satu modul permission.
- Nama route menjadi kode modul.
- Sistem memastikan empat permission CRUD tersedia di `CORE_Permissions`.
- Hak akses tetap diberikan per role melalui `CORE_RolePermissions`.
- Setiap halaman, server action, dan API tetap wajib memeriksa permission yang sesuai di sisi server.

## Standar permission

Format kode:

```text
<module>.<action>
```

Empat action standar:

| Action | Fungsi | Contoh |
|---|---|---|
| `read` | Melihat daftar dan detail | `pages.read` |
| `create` | Membuat data | `pages.create` |
| `update` | Mengubah data | `pages.update` |
| `delete` | Menghapus data | `pages.delete` |

Contoh hasil untuk menu:

| Menu admin | Permission yang dibuat |
|---|---|
| Products (`/admin/products`) | `products.read`, `products.create`, `products.update`, `products.delete` |
| Articles (`/admin/articles`) | `articles.read`, `articles.create`, `articles.update`, `articles.delete` |
| Pages (`/admin/pages`) | `pages.read`, `pages.create`, `pages.update`, `pages.delete` |
| Campaigns (`/admin/campaigns`) | `campaigns.read`, `campaigns.create`, `campaigns.update`, `campaigns.delete` |

Kode modul mengikuti segmen route terakhir. Gunakan nama route yang stabil, sederhana, huruf kecil, dan konsisten.

## Alur otomatis

1. Pengembang mendaftarkan menu/modul baru pada konfigurasi menu Admin.
2. Saat Admin Layout memuat konfigurasi menu, fungsi `ensureMenuCrudPermissions()` membaca route setiap menu.
3. Fungsi membentuk empat kode permission: `.read`, `.create`, `.update`, dan `.delete`.
4. Permission dimasukkan ke `CORE_Permissions` hanya jika belum tersedia. Kode yang sudah ada tidak ditimpa.
5. Permission baru tersedia di halaman pengaturan Roles & Permissions dan dapat diberikan kepada role yang membutuhkan.
6. Role `store_admin` memperoleh grant untuk permission yang dihasilkan agar administrator utama tetap memiliki akses.

Proses insert menggunakan konflik pada kode permission sebagai kondisi aman agar pemuatan halaman berulang tidak membuat permission duplikat.

## Implementasi di kode

Komponen utama:

| File | Tanggung jawab |
|---|---|
| `src/lib/auth/admin-permissions.ts` | Membentuk dan memastikan empat permission CRUD dari menu admin |
| `src/app/admin/layout.tsx` | Memanggil sinkronisasi permission berdasarkan menu admin |
| `src/lib/auth/authorization.ts` | Menyediakan helper pemeriksaan permission |
| `src/app/admin/roles/[roleId]/permissions/page.tsx` | Menampilkan katalog permission pada pengaturan role |

### Helper guard modul

Gunakan helper `requireModulePermission()` agar pemeriksaan permission konsisten:

```ts
import { requireModulePermission } from "@/lib/auth/authorization";

// Halaman daftar
const { store } = await requireModulePermission("pages", "read");

// Server action untuk membuat data
const { store } = await requireModulePermission("pages", "create");

// Server action untuk mengubah data
const { store } = await requireModulePermission("pages", "update");

// Server action untuk menghapus data
const { store } = await requireModulePermission("pages", "delete");
```

Nama modul dan action harus sesuai dengan kode yang dihasilkan. Contohnya, menu `/admin/campaigns` menggunakan `requireModulePermission("campaigns", "read")` untuk akses baca.

## Aturan penerapan guard

Pembuatan permission di katalog **tidak otomatis mengamankan halaman atau endpoint**. Setiap bagian aplikasi harus menerapkan guard secara eksplisit.

| Lokasi | Permission |
|---|---|
| Halaman daftar/detail | `<module>.read` |
| Form/halaman tambah | `<module>.create` |
| Form/halaman edit | `<module>.update` |
| Server action hapus | `<module>.delete` |
| API baca | `<module>.read` |
| API create/update/delete | Permission sesuai operasi |

Ketentuan keamanan:

- Letakkan pemeriksaan pada server page, server action, atau API handler yang menjalankan operasi.
- Jangan hanya menyembunyikan tombol atau menu di frontend.
- Validasi bahwa record yang dibaca atau diubah berasal dari store aktif.
- Jangan menggunakan `storeId` dari form sebagai sumber otoritas.
- Untuk upload file, gunakan permission create/update sesuai konteks penggunaannya.
- Jangan memberi akses CRUD kepada semua role secara otomatis. Permission hanya ditambahkan ke katalog; administrator utama adalah pengecualian yang memperoleh grant otomatis.

## Permission khusus

Tidak semua operasi cocok dipaksakan ke CRUD. Operasi bisnis khusus tetap memakai permission khusus, misalnya:

- `orders.cancel`
- `orders.refund`
- `payments.refund`
- `analytics.export`
- `backup.restore`

Permission khusus tidak otomatis digantikan oleh `.update`. Pertahankan permission lama seperti `cms.manage`, `products.manage`, atau `payments.manage` sampai seluruh pemanggil dan grant role terkait selesai diaudit dan dimigrasikan. Jangan menghapus permission hanya karena pola CRUD tersedia.

## Cara menambahkan modul admin baru

1. Buat halaman dan route baru, misalnya `/admin/campaigns`.
2. Daftarkan menu Campaigns pada konfigurasi menu Admin.
3. Pastikan route yang digunakan sebagai sumber kode modul adalah `campaigns`.
4. Buka Admin agar sinkronisasi katalog berjalan.
5. Buka Roles & Permissions dan pastikan empat permission berikut muncul:
   - `campaigns.read`
   - `campaigns.create`
   - `campaigns.update`
   - `campaigns.delete`
6. Terapkan `requireModulePermission("campaigns", action)` pada setiap server page, server action, dan API sesuai operasinya.
7. Berikan permission yang diperlukan kepada role terkait.
8. Uji akses role yang memiliki izin dan role yang tidak memilikinya.

## Checklist pengujian

- [ ] Menu baru terdaftar di konfigurasi Admin.
- [ ] Empat permission CRUD dibuat otomatis di `CORE_Permissions`.
- [ ] Membuka Admin berulang kali tidak menghasilkan permission duplikat.
- [ ] Permission tampil pada halaman Roles & Permissions.
- [ ] Role tanpa `.read` ditolak saat membuka halaman atau API baca.
- [ ] Role read-only dapat membaca, tetapi ditolak saat create, update, dan delete.
- [ ] Role dengan permission create dapat membuat data.
- [ ] Role dengan permission update dapat mengubah data.
- [ ] Role dengan permission delete dapat menghapus data.
- [ ] Request langsung ke server action/API tanpa izin tetap ditolak.
- [ ] Data tetap dibatasi pada store aktif.
- [ ] Permission khusus seperti refund, cancel, export, dan restore tetap diuji terpisah.

## Catatan implementasi saat ini

Sinkronisasi permission dipanggil ketika Admin Layout dimuat dan ketika halaman Roles & Permissions dibuka. Karena itu, menu baru perlu terdaftar dalam konfigurasi menu yang dibaca sistem agar permission-nya dapat dibuat.

Mekanisme ini mengotomatisasi **pembuatan katalog permission**, bukan pembuatan guard pada source code. Pengembang tetap harus memasang helper guard pada route dan operasi server yang baru. Build dan pengujian runtime perlu dijalankan setelah perubahan modul sebelum dinyatakan lolos audit.

## Prinsip utama

**Permission tersedia otomatis, tetapi akses tidak diberikan otomatis kepada semua role.** Terapkan least privilege: setiap role hanya menerima izin minimum yang dibutuhkan untuk pekerjaannya.
