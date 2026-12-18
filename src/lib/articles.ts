export type Article = {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  image: string;
  imageAlt: string;
  featured?: boolean;
  intro: string;
  sections: { heading: string; paragraphs: string[] }[];
};

export const articles: Article[] = [
  {
    slug: "menciptakan-ruang-yang-terasa-seperti-rumah",
    category: "Living",
    title: "Menciptakan ruang yang terasa seperti rumah",
    excerpt: "Ruang yang nyaman tidak selalu tentang ukuran atau banyaknya dekorasi. Sering kali, semuanya dimulai dari pilihan sederhana yang terasa personal.",
    date: "12 Desember 2026",
    readTime: "5 menit membaca",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Interior ruang keluarga bernuansa hangat dan natural",
    featured: true,
    intro: "Rumah adalah tempat kita kembali, beristirahat, dan menjadi diri sendiri. Karena itu, ruang yang terasa seperti rumah bukanlah ruang yang harus selalu sempurna, melainkan ruang yang mendukung keseharian dan menyimpan cerita.",
    sections: [
      { heading: "Mulai dari hal yang paling sering digunakan", paragraphs: ["Perhatikan aktivitas yang paling sering dilakukan di rumah. Sudut untuk membaca, meja untuk menikmati kopi, atau tempat menyimpan barang sehari-hari bisa menjadi titik awal menata ruang.", "Pilih benda yang benar-benar membantu rutinitas. Ketika fungsi terasa tepat, ruangan akan lebih mudah dijaga tetap rapi dan nyaman."] },
      { heading: "Pilih warna dan tekstur yang menenangkan", paragraphs: ["Warna netral, material alami, dan tekstur yang lembut dapat membuat ruangan terasa lebih seimbang. Tidak perlu menggunakan semuanya sekaligus; satu detail seperti linen, kayu, atau keramik sudah bisa memberi karakter.", "Biarkan cahaya alami menjadi bagian dari suasana. Tirai ringan dan penataan furnitur yang tidak menghalangi jendela dapat membuat ruang terasa lebih lapang."] },
      { heading: "Sisakan ruang untuk cerita", paragraphs: ["Tidak semua sudut perlu diisi. Sisakan ruang kosong agar mata bisa beristirahat dan benda-benda yang memiliki makna mendapat tempatnya sendiri.", "Pada akhirnya, rumah yang baik adalah rumah yang terasa nyaman untuk dijalani, bukan hanya terlihat menarik dalam foto."] }
    ]
  },
  {
    slug: "seni-memilih-benda-esensial-sehari-hari",
    category: "Everyday Edit",
    title: "Seni memilih benda esensial sehari-hari",
    excerpt: "Lebih sedikit bukan berarti membatasi diri. Kenali cara memilih barang yang fungsional, tahan digunakan, dan benar-benar cocok dengan rutinitas.",
    date: "10 Desember 2026",
    readTime: "4 menit membaca",
    image: "https://images.unsplash.com/photo-1490312278390-ab64016e0aa9?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Benda-benda esensial dengan penataan minimalis",
    intro: "Barang yang kita gunakan setiap hari punya pengaruh lebih besar daripada yang sering kita sadari. Memilihnya dengan lebih cermat bisa membuat rutinitas terasa lebih sederhana.",
    sections: [
      { heading: "Utamakan fungsi sebelum tren", paragraphs: ["Sebelum membeli sesuatu, pikirkan kapan dan seberapa sering benda itu akan digunakan. Fungsi yang jelas membantu kita membedakan kebutuhan dari keinginan sesaat.", "Desain yang sederhana biasanya lebih mudah dipadukan dan tidak cepat terasa usang."] },
      { heading: "Perhatikan material dan detail", paragraphs: ["Material, jahitan, finishing, dan kemudahan perawatan adalah detail kecil yang menentukan pengalaman penggunaan. Luangkan waktu membaca spesifikasi dan memahami cara merawatnya.", "Barang yang tepat bukan selalu yang paling mahal, tetapi yang sesuai dengan kebutuhan dan dapat menemani aktivitas sehari-hari."] }
    ]
  },
  {
    slug: "menata-meja-kecil-agar-lebih-produktif",
    category: "Workspace",
    title: "Menata meja kecil agar lebih produktif",
    excerpt: "Area kerja yang ringkas tetap bisa terasa lega. Beberapa penyesuaian sederhana dapat membantu fokus tanpa membuat meja penuh.",
    date: "7 Desember 2026",
    readTime: "3 menit membaca",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Meja kerja minimalis dengan pencahayaan alami",
    intro: "Tidak semua orang memiliki ruang kerja khusus. Bahkan sebuah meja kecil di sudut ruangan bisa menjadi tempat yang nyaman untuk menyelesaikan pekerjaan jika ditata dengan tepat.",
    sections: [
      { heading: "Buat zona berdasarkan aktivitas", paragraphs: ["Tempatkan benda yang paling sering digunakan dalam jangkauan. Simpan perlengkapan lain di dalam organizer atau laci agar permukaan meja tidak terasa sesak.", "Jika meja digunakan untuk beberapa aktivitas, gunakan tray atau wadah kecil untuk memisahkan perlengkapan kerja dan barang personal."] },
      { heading: "Jaga pencahayaan dan kenyamanan", paragraphs: ["Usahakan meja mendapat cahaya yang cukup dan posisi duduk yang nyaman. Lampu meja dapat membantu ketika cahaya alami tidak mencukupi.", "Rapikan meja beberapa menit sebelum selesai bekerja. Kebiasaan kecil ini membuat area siap digunakan kembali keesokan hari."] }
    ]
  },
  {
    slug: "merawat-barang-favorit-agar-lebih-awet",
    category: "Care Guide",
    title: "Merawat barang favorit agar lebih awet",
    excerpt: "Perawatan sederhana dapat memperpanjang usia pakai barang. Kenali kebiasaan kecil yang membuat koleksi favorit tetap dalam kondisi baik.",
    date: "4 Desember 2026",
    readTime: "4 menit membaca",
    image: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Objek personal yang dirawat dan ditata dengan rapi",
    intro: "Barang yang menemani keseharian layak mendapatkan perhatian. Merawatnya tidak harus rumit; yang terpenting adalah memahami karakter material dan mengikuti petunjuk perawatan.",
    sections: [
      { heading: "Kenali kebutuhan setiap material", paragraphs: ["Kayu, kain, kulit, logam, dan keramik memiliki cara perawatan yang berbeda. Hindari menggunakan satu produk pembersih untuk semua permukaan tanpa memeriksa petunjuknya.", "Bersihkan noda sesegera mungkin dengan metode yang sesuai dan uji produk perawatan pada area kecil terlebih dahulu."] },
      { heading: "Simpan dengan cara yang tepat", paragraphs: ["Pastikan barang benar-benar kering sebelum disimpan. Hindari paparan matahari langsung atau kelembapan berlebih jika materialnya rentan.", "Penyimpanan yang teratur juga membantu barang lebih mudah ditemukan dan mengurangi risiko kerusakan akibat tertumpuk."] }
    ]
  },
  {
    slug: "sentuhan-kecil-yang-mengubah-suasana-ruang",
    category: "Inspiration",
    title: "Sentuhan kecil yang mengubah suasana ruang",
    excerpt: "Mengubah suasana rumah tidak selalu membutuhkan renovasi. Cahaya, tekstil, dan penataan ulang bisa memberi nuansa baru.",
    date: "1 Desember 2026",
    readTime: "3 menit membaca",
    image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Ruang tinggal dengan dekorasi minimal dan tekstil lembut",
    intro: "Ada kalanya kita ingin suasana baru tanpa mengubah terlalu banyak hal. Mengatur ulang beberapa elemen yang sudah dimiliki bisa menjadi cara sederhana untuk menyegarkan ruangan.",
    sections: [
      { heading: "Atur ulang sebelum menambah", paragraphs: ["Coba pindahkan posisi kursi, meja kecil, atau lampu. Perubahan alur ruang dapat memberi pengalaman yang berbeda tanpa harus membeli benda baru.", "Kelompokkan dekorasi dalam jumlah ganjil dan variasikan tinggi benda agar tampilan terasa lebih natural."] },
      { heading: "Gunakan aksen dengan bijak", paragraphs: ["Bantal, vas, buku, atau pencahayaan hangat dapat menjadi aksen yang memberi karakter. Pilih satu atau dua warna pendamping agar keseluruhan ruang tetap harmonis.", "Perubahan terbaik adalah yang membuat ruang terasa lebih nyaman untuk digunakan setiap hari."] }
    ]
  },
  {
    slug: "belanja-lebih-sadar-untuk-keseharian",
    category: "Mindful Living",
    title: "Belanja lebih sadar untuk keseharian",
    excerpt: "Membangun koleksi barang yang tepat dimulai dari mengenali kebutuhan, mempertimbangkan kualitas, dan memberi waktu sebelum memutuskan.",
    date: "28 November 2026",
    readTime: "4 menit membaca",
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Suasana toko lifestyle dengan pilihan produk tertata",
    intro: "Belanja yang lebih sadar bukan tentang tidak membeli apa pun. Ini tentang membuat keputusan yang terasa tepat, baik untuk kebutuhan sekarang maupun penggunaan jangka panjang.",
    sections: [
      { heading: "Mulai dengan daftar kebutuhan", paragraphs: ["Catat apa yang benar-benar dibutuhkan dan tentukan prioritas. Cara ini membantu menjaga fokus ketika ada banyak pilihan menarik.", "Berikan jeda sebelum checkout untuk memastikan barang tersebut memang akan digunakan dan sesuai dengan anggaran."] },
      { heading: "Pilih kualitas yang sesuai", paragraphs: ["Bandingkan material, fungsi, garansi, dan kemudahan perawatan. Ulasan pengguna bisa menjadi referensi tambahan, tetapi tetap sesuaikan dengan kebutuhan sendiri.", "Dengan memilih secara lebih terarah, setiap barang punya alasan untuk hadir dalam keseharian."] }
    ]
  }
];

export const articleCategories = ["All", ...Array.from(new Set(articles.map((article) => article.category)))];
