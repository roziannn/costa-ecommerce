# RBAC Permission Convention

## Tujuan

Dokumen ini menetapkan standar penamaan dan penggunaan permission pada admin Costa agar setiap modul memakai pola yang konsisten. Permission harus diperiksa di server untuk setiap operasi yang dilindungi; menyembunyikan tombol di UI bukan kontrol keamanan.

## Standar aksi

| Suffix | Makna | Contoh | Operasi yang diizinkan |
|---|---|---|---|
| `.read` | Membaca data | `products.read` | Melihat daftar, detail, dan data modul |
| `.create` | Membuat data baru | `products.create` | Menambahkan record baru |
| `.update` | Mengubah data yang ada | `products.update` | Mengedit atau memperbarui record |
| `.delete` | Menghapus data | `products.delete` | Menghapus atau menonaktifkan record jika aksi tersebut memang didefinisikan sebagai penghapusan |

Gunakan pola `<module>.<action>`, seluruhnya huruf kecil, dengan nama modul yang konsisten dan tunggal/plural mengikuti katalog yang sudah digunakan.

## Contoh permission per modul

| Modul | Read | Create | Update | Delete |
|---|---|---|---|---|
| Products | `products.read` | `products.create` | `products.update` | `products.delete` |
| Categories | `categories.read` | `categories.create` | `categories.update` | `categories.delete` |
| Orders | `orders.read` | — | `orders.update` | — |
| Customers | `customers.read` | — | `customers.update` | — |
| Payments | `payments.read` | — | `payments.update` | — |
| Vouchers | `vouchers.read` | `vouchers.create` | `vouchers.update` | `vouchers.delete` |
| Articles | `articles.read` | `articles.create` | `articles.update` | `articles.delete` |
| Reviews | `reviews.read` | — | `reviews.update` | `reviews.delete` |
| Notifications | `notifications.read` | — | `notifications.update` | — |
| Settings | `settings.read` | — | `settings.update` | — |
| Roles | `roles.read` | `roles.create` | `roles.update` | `roles.delete` |
| Backup | `backup.read` | `backup.create` | — | — |

Tanda — berarti aksi tersebut tidak disediakan sebagai permission generik untuk modul itu. Aksi khusus seperti refund, cancel, export, atau restore harus memiliki permission khusus (misalnya `payments.refund`, `orders.cancel`, `analytics.export`, `backup.restore`) dan tidak otomatis dianggap tercakup oleh `.update`.

## Aturan implementasi

### 1. Read

- Halaman daftar/detail dan query data harus memerlukan permission `.read`.
- Contoh: `requireStorePermission("notifications.read")`.
- Jangan memakai permission `.update` hanya untuk menampilkan halaman yang dapat dibaca.

### 2. Create

- Server action/API yang membuat record harus memerlukan `.create`.
- Validasi input tetap wajib dilakukan setelah pemeriksaan akses.
- Contoh: `requireStorePermission("products.create")`.

### 3. Update

- Server action/API yang mengubah record harus memerlukan `.update`.
- Contoh: `requireStorePermission("settings.update")`.
- Jangan menganggap `.read` cukup untuk menyimpan perubahan.

### 4. Delete

- Server action/API yang menghapus record harus memerlukan `.delete`.
- Pastikan record berada dalam store yang sama dengan store pada sesi aktif.
- Operasi destruktif harus memvalidasi dependensi dan aturan bisnis sebelum menghapus.

### 5. Server-side enforcement

Gunakan helper otorisasi server yang sudah ada:

```ts
const { store, user } = await requireStorePermission("products.update");
```

Pemeriksaan harus dilakukan di dalam server action atau API handler yang benar-benar menjalankan operasi. Pemeriksaan akses pada layout, menu, atau komponen UI hanya untuk pengalaman pengguna dan tidak menggantikan pemeriksaan server.

Untuk operasi lintas store, pastikan query data juga dibatasi dengan `store.id` dari hasil otorisasi. Jangan menerima `storeId` dari form sebagai sumber otoritas.

### 6. UI dan navigasi

- Tombol tambah ditampilkan jika role memiliki permission `.create`.
- Tombol edit ditampilkan jika role memiliki permission `.update`.
- Tombol hapus ditampilkan jika role memiliki permission `.delete`.
- Halaman dan menu baca ditampilkan jika role memiliki permission `.read`.
- UI boleh menyembunyikan aksi yang tidak diizinkan, tetapi server tetap wajib menolak request tanpa permission.

## Aturan katalog dan migrasi

1. Katalog permission disimpan pada tabel `CORE_Permissions`.
2. Relasi role-permission disimpan pada `CORE_RolePermissions`.
3. Jangan membuat pasangan permission duplikat seperti `notifications.view` dan `notifications.read`.
4. Gunakan `.read` sebagai standar baca. Alias lama `.view` harus dimigrasikan ke permission kanonis, termasuk seluruh grant role, sebelum record lama dihapus.
5. Jangan menghapus atau mengganti kode permission yang sudah dipakai aplikasi tanpa menelusuri semua pemanggilan `requireStorePermission`, API, server action, menu, seed, dan relasi database.
6. Perubahan katalog harus dibuat sebagai migration SQL baru yang aman dijalankan dan terdaftar di journal Drizzle. Jangan mengubah migration yang sudah pernah dijalankan di lingkungan bersama.

## Checklist saat menambah modul

- [ ] Tentukan nama modul kanonis.
- [ ] Tambahkan permission yang memang dibutuhkan ke katalog.
- [ ] Tambahkan migration dan journal Drizzle.
- [ ] Terapkan pemeriksaan permission pada setiap server action/API.
- [ ] Batasi query/mutasi berdasarkan store aktif.
- [ ] Sesuaikan visibilitas menu dan tombol berdasarkan permission.
- [ ] Pastikan role Admin yang berwenang mendapat grant yang diperlukan.
- [ ] Uji role read-only: dapat membaca, tetapi tidak dapat create/update/delete.
- [ ] Uji role tanpa read: tidak dapat membuka data melalui URL/API langsung.
- [ ] Uji role dengan izin aksi: operasi yang diizinkan berhasil.
- [ ] Pastikan aksi khusus (refund, cancel, export, restore) memakai permission khusus.

## Catatan kompatibilitas Costa

Katalog saat ini memiliki beberapa permission khusus yang tidak mengikuti CRUD generik, misalnya `store.read`, `store.update`, `products.manage`, `roles.manage`, dan `payments.manage`. Permission tersebut tidak boleh dianggap otomatis setara dengan `.read`, `.create`, `.update`, atau `.delete`.

Sebelum mengganti permission khusus tersebut, lakukan audit pemanggilan kode dan migrasikan grant role secara terencana. Untuk pengaturan website yang menggunakan `store.update`, pertahankan pemeriksaan tersebut sampai ada keputusan migrasi terpisah yang menyelaraskan katalog dan seluruh pemanggilannya.

## Prinsip utama

**Least privilege:** berikan hanya permission minimum yang diperlukan oleh suatu role. Role yang hanya perlu melihat data cukup diberi `.read`; jangan memberikan `.create`, `.update`, atau `.delete tanpa kebutuhan operasional yang jelas.
