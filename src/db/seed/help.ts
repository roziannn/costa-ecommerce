import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { helpFaqs, stores } from "@/db/schema";

const faqSeeds = [
  {
    category: "Pesanan & Pembayaran",
    items: [
      ["Bagaimana cara melakukan pemesanan di Costa?", "Pilih produk yang ingin dibeli, tambahkan ke keranjang, lalu lanjutkan ke checkout. Isi alamat pengiriman dan pilih metode pembayaran yang tersedia. Setelah pesanan dikonfirmasi, kamu dapat melihat statusnya melalui halaman akun."],
      ["Metode pembayaran apa saja yang tersedia?", "Metode pembayaran yang tersedia akan ditampilkan saat checkout. Pilih metode yang paling nyaman, lalu ikuti instruksi pembayaran sampai selesai."],
      ["Bagaimana jika pembayaran saya belum terverifikasi?", "Pastikan pembayaran sudah berhasil dan nominalnya sesuai dengan tagihan. Tunggu beberapa saat untuk proses verifikasi otomatis. Jika status belum berubah, hubungi tim bantuan dengan menyertakan nomor pesanan dan bukti pembayaran."],
      ["Apakah pesanan bisa dibatalkan?", "Pembatalan dapat diajukan selama pesanan belum diproses atau dikirim. Hubungi tim bantuan secepatnya dengan menyertakan nomor pesanan. Pesanan yang sudah dikirim mungkin tidak dapat dibatalkan."],
    ],
  },
  {
    category: "Pengiriman",
    items: [
      ["Kapan pesanan saya dikirim?", "Pesanan akan diproses setelah pembayaran terverifikasi. Waktu penyiapan dapat berbeda tergantung ketersediaan produk dan jam operasional."],
      ["Bagaimana cara melacak pengiriman?", "Buka detail pesanan pada akun kamu untuk melihat informasi pengiriman. Jika nomor resi sudah tersedia, gunakan nomor tersebut pada situs atau aplikasi jasa pengiriman terkait."],
      ["Apakah bisa mengubah alamat setelah checkout?", "Alamat hanya dapat diubah sebelum pesanan diproses untuk pengiriman. Segera hubungi tim bantuan dan sertakan nomor pesanan serta alamat yang benar."],
      ["Apa yang harus dilakukan jika paket belum diterima?", "Periksa status resi terlebih dahulu. Jika status menyatakan terkirim tetapi paket belum diterima, tanyakan kepada penerima di alamat atau pihak kurir, lalu hubungi tim bantuan jika masih belum ditemukan."],
    ],
  },
  {
    category: "Produk",
    items: [
      ["Apakah produk yang ditampilkan tersedia?", "Informasi ketersediaan ditampilkan pada halaman produk. Stok dapat berubah sewaktu-waktu, sehingga ketersediaan akhir mengikuti proses konfirmasi pesanan."],
      ["Bagaimana cara mengetahui spesifikasi produk?", "Buka halaman detail produk untuk melihat deskripsi, spesifikasi, foto, dan informasi lain yang tersedia. Jika ada detail yang belum tercantum, silakan hubungi tim bantuan sebelum memesan."],
      ["Apakah foto produk sama dengan barang yang diterima?", "Foto digunakan sebagai referensi produk. Tampilan warna dapat sedikit berbeda karena pencahayaan atau pengaturan layar. Informasi dan varian produk mengikuti keterangan pada halaman produk."],
      ["Apa yang harus dilakukan jika produk yang diterima rusak atau tidak sesuai?", "Dokumentasikan kondisi paket dan produk saat diterima, termasuk foto label pengiriman. Segera hubungi tim bantuan dengan nomor pesanan dan bukti foto agar dapat ditinjau lebih lanjut."],
    ],
  },
  {
    category: "Pengembalian & Penukaran",
    items: [
      ["Apakah produk bisa dikembalikan atau ditukar?", "Pengajuan pengembalian atau penukaran akan ditinjau berdasarkan kondisi produk dan ketentuan yang berlaku. Hubungi tim bantuan sebelum mengirimkan produk kembali."],
      ["Bagaimana cara mengajukan komplain produk?", "Hubungi tim bantuan dengan menyertakan nomor pesanan, kronologi singkat, serta foto atau video kondisi produk dan kemasannya."],
      ["Berapa lama proses pengajuan pengembalian?", "Durasi peninjauan bergantung pada kelengkapan informasi dan hasil pemeriksaan pengajuan. Tim bantuan akan memberikan informasi lanjutan setelah pengajuan diterima."],
    ],
  },
  {
    category: "Akun",
    items: [
      ["Bagaimana cara membuat akun Costa?", "Pilih menu akun atau masuk, kemudian ikuti proses pendaftaran yang tersedia. Gunakan alamat email aktif agar kamu dapat menerima informasi terkait akun dan pesanan."],
      ["Saya lupa kata sandi. Bagaimana cara mengaturnya ulang?", "Gunakan opsi lupa kata sandi pada halaman masuk, lalu ikuti instruksi yang dikirim ke email terdaftar. Periksa juga folder spam jika email belum terlihat."],
      ["Bagaimana cara mengubah data akun?", "Masuk ke akun Costa, buka pengaturan atau profil, lalu ubah informasi yang ingin diperbarui jika fitur tersebut tersedia. Pastikan data kontak tetap aktif."],
    ],
  },
  {
    category: "Promo & Voucher",
    items: [
      ["Bagaimana cara menggunakan kode voucher?", "Masukkan kode voucher pada kolom promo saat checkout, lalu terapkan kode tersebut. Pastikan voucher masih berlaku dan pesanan memenuhi syarat penggunaannya."],
      ["Mengapa voucher saya tidak bisa digunakan?", "Periksa masa berlaku, minimum transaksi, produk atau kategori yang memenuhi syarat, serta ketentuan penggunaan voucher. Beberapa voucher memiliki batas penggunaan atau tidak dapat digabungkan."],
      ["Apakah satu pesanan bisa menggunakan lebih dari satu voucher?", "Ketentuan penggabungan voucher mengikuti informasi pada masing-masing promo. Sistem akan menampilkan voucher yang dapat digunakan pada pesanan kamu."],
    ],
  },
  {
    category: "Lainnya",
    items: [
      ["Bagaimana cara menghubungi tim Customer Support?", "Gunakan kanal kontak yang tercantum pada halaman Kontak atau Pusat Bantuan Costa. Sertakan informasi yang relevan agar tim dapat membantu lebih cepat."],
      ["Jam berapa layanan bantuan beroperasi?", "Jam operasional layanan bantuan mengikuti informasi terbaru yang ditampilkan pada halaman Kontak Costa."],
      ["Informasi yang saya cari tidak ada di FAQ. Apa yang harus dilakukan?", "Kamu dapat menghubungi tim bantuan dan menjelaskan kendala atau pertanyaan secara rinci. Sertakan nomor pesanan jika pertanyaan berkaitan dengan transaksi."],
    ],
  },
] as const;

async function main() {
  const [store] = await db
    .select({ id: stores.id })
    .from(stores)
    .where(and(eq(stores.slug, "costa-demo"), eq(stores.status, "active")))
    .limit(1);

  if (!store) {
    throw new Error('Store "costa-demo" tidak ditemukan atau tidak aktif.');
  }

  let inserted = 0;
  let skipped = 0;
  let sortOrder = 1;

  for (const group of faqSeeds) {
    for (const [question, answer] of group.items) {
      const [existing] = await db
        .select({ id: helpFaqs.id })
        .from(helpFaqs)
        .where(
          and(
            eq(helpFaqs.storeId, store.id),
            eq(helpFaqs.category, group.category),
            eq(helpFaqs.question, question),
          ),
        )
        .limit(1);

      if (existing) {
        skipped += 1;
      } else {
        await db.insert(helpFaqs).values({
          storeId: store.id,
          category: group.category,
          question,
          answer,
          sortOrder,
          isActive: true,
        });
        inserted += 1;
      }

      sortOrder += 1;
    }
  }

  console.log(`Seed FAQ selesai. Ditambahkan: ${inserted}, dilewati (sudah ada): ${skipped}.`);
}

main().catch((error) => {
  console.error("Gagal menjalankan seed FAQ:", error);
  process.exitCode = 1;
});
