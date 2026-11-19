# BERGEMA — Portal Aspirasi Mahasiswa Anonim

> **"Suara Mahasiswa, Terjaga dan Terlacak."**

BERGEMA adalah aplikasi web modern yang memungkinkan mahasiswa menyampaikan keresahan, kritik fasilitas, dan aspirasi kampus secara **100% anonim** (tanpa login/register), dilengkapi kode tiket unik ber-prefix **`BM-`** (contoh: `BM-9X4K2`) untuk memantau linimasa progres tindak lanjut oleh dewan pengurus secara transparan.

---

## 🌟 Fitur Utama

1. **100% Anonim untuk Mahasiswa**:
   - Kirim aspirasi tanpa akun, nama, NIM, email, atau jejak identitas apa pun.
   - Tanpa form birokrasi rumit: cukup **Judul Singkat**, **Isi Aspirasi**, dan **Bukti Foto Opsional**.
   - Setiap pengiriman menghasilkan **Kode Tiket Unik** ber-prefix `BM-` diikuti 5 karakter alfanumerik non-ambigu (bebas karakter membingungkan `0, O, 1, I`).
2. **Pembersihan Metadata EXIF Foto (Zero-Knowledge Privacy)**:
   - Bukti foto lampiran diproses di API Route menggunakan `sharp` untuk merotasi orientasi dan **menghapus seluruh metadata EXIF/GPS**, sehingga anonimitas pengirim terlindungi secara mutlak.
3. **Pelacakan Status & Timeline Terbuka**:
   - Mahasiswa dapat memasukkan kode tiket `BM-XXXXX` di halaman depan atau membuka URL `/track/BM-XXXXX` untuk memantau status serta membaca balasan resmi pengurus.
4. **4 Tahap Pipeline Status (Tanpa `IN_PROGRESS`)**:
   - `PENDING` -> **Menunggu Verifikasi** (Status awal otomatis).
   - `IN_REVIEW` -> **Diterima & Diproses** (Lolos moderasi & sedang dikoordinasikan).
   - `RESOLVED` -> **Selesai / Terjawab** (Tuntas dengan solusi atau surat resmi).
   - `REJECTED` -> **Ditolak** (Tidak relevan/melanggar aturan, wajib disertai catatan alasan pengurus).
5. **Mading Aspirasi Publik (Public Wall) & Upvote**:
   - Menampilkan aspirasi yang disetujui untuk tayang publik (`is_public = true`).
   - Mahasiswa dapat memberikan dukungan (*upvote*) tanpa login (didukung kombinasi `localStorage` dan server-side rate-limiting).
6. **Autentikasi & Dashboard Khusus Admin/Pengurus**:
   - Portal login khusus (`/admin/login`) menggunakan Supabase Auth (Email & Password).
   - Statistik aspirasi (Total, Verifikasi, Diproses, Selesai, Ditolak, Tayang Mading).
   - Filter status, pencarian tiket, tombol ubah status beserta catatan resmi, toggle mading, dan fitur hapus spam.

---

## 🎨 Palet Warna Visual (Sage Green Theme)

- `sage-50`: `#F4F7F4` (Background utama)
- `sage-100`: `#E5ECE5` (Surface kartu sekunder & sorotan tiket `BM-`)
- `sage-200`: `#CBD9CB` (Border kartu & divider halus)
- `sage-300`: `#A5BEA5` (Aksen border & dekorasi)
- `sage-400`: `#7D9E7D` (Aksen sage medium)
- `sage-500`: `#5C805C` (Warna tombol utama / Primary Action)
- `sage-600`: `#476647` (Hover tombol utama)
- `sage-700`: `#395239` (Teks aksen & header)
- `sage-900`: `#1F2D1F` (Teks utama)

---

## 📁 Struktur Direktori

```text
BERGEMA/
├── supabase/
│   └── schema.sql                  # Skema DDL tabel, RLS, RPC Upvote & Storage Bucket
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.jsx            # Beranda: Hero, Lacak Cepat, Form Kirim Anonim, Modal BM-
│   │   │   ├── track/[ticket]/
│   │   │   │   └── page.jsx        # Detail status & timeline aspirasi
│   │   │   └── wall/
│   │   │       └── page.jsx        # Mading Aspirasi Publik + Dukungan Upvote
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   │   └── page.jsx        # Halaman Login Pengurus
│   │   │   └── dashboard/
│   │   │       └── page.jsx        # Dashboard Moderasi & Manajemen Status
│   │   ├── api/
│   │   │   ├── aspirations/
│   │   │   │   ├── route.js        # POST (upload + strip EXIF + insert) & GET (track & public)
│   │   │   │   └── upvote/
│   │   │   │       └── route.js    # POST upvote dengan rate-limiting ringan
│   │   │   └── admin/
│   │   │       └── update-status/
│   │   │           └── route.js    # POST status/note & DELETE spam (auth-protected)
│   │   ├── globals.css             # Tailwind base & custom sage scrollbar
│   │   └── layout.jsx              # Root Layout, Metadata, Navbar, Footer
│   ├── components/
│   │   ├── Navbar.jsx              # Navigasi utama & badge 100% Anonim
│   │   ├── Footer.jsx              # Footer, link rahasia admin & security guarantee
│   │   ├── StatusBadge.jsx         # Badge 4 status pipeline berwarna
│   │   ├── Timeline.jsx            # Stepper & riwayat kronologis tanggapan pengurus
│   │   └── UpvoteButton.jsx        # Tombol interaktif dukungan
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.js           # Supabase browser client (@supabase/ssr)
│   │   │   ├── server.js           # Supabase server client (@supabase/ssr)
│   │   │   ├── middleware.js       # Sesi auth middleware updater
│   │   │   └── admin.js            # Supabase service role client
│   │   └── utils/
│   │       ├── cn.js               # Tailwind merge utility
│   │       ├── statusHelper.js     # Mapping 4 status, warna & label Indonesia
│   │       └── ticketGenerator.js  # Generator kode tiket crypto-safe BM-XXXXX
│   └── middleware.js               # Route protection Next.js untuk /admin/dashboard
├── .env.example
├── jsconfig.json
├── next.config.mjs
├── package.json
├── postcss.config.js
└── tailwind.config.js
```

---

## 🚀 Panduan Instalasi & Menjalankan Lokal

### 1. Prasyarat
- Node.js versi 18+ (disarankan Node.js 20 atau 22)
- Akun [Supabase](https://supabase.com) (gratis)

### 2. Clone & Pasang Dependensi
```bash
git clone https://github.com/username/bergema.git
cd bergema
npm install
```

### 3. Konfigurasi Database Supabase
1. Buat project baru di [Supabase Dashboard](https://supabase.com).
2. Buka menu **SQL Editor**, salin seluruh isi file [`supabase/schema.sql`](file:///d:/Pribadi/BERGEMA/supabase/schema.sql) dan klik **Run**.
3. Buat akun Admin pertama untuk pengurus:
   - Masuk ke menu **Authentication** -> **Users** -> **Add User** -> **Create User**.
   - Masukkan email (contoh: `admin@bergema.ac.id`) dan password kuat.

### 4. Konfigurasi Variabel Lingkungan (`.env.local`)
Salin `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```
Lengkapi isinya dari menu **Project Settings -> API** di dashboard Supabase:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka browser di `http://localhost:3000`.

---

## ☁️ Panduan Deploy ke Vercel

1. Dorong (*push*) repositori proyek ke GitHub / GitLab.
2. Buka dashboard [Vercel](https://vercel.com) dan pilih **Add New...** -> **Project**.
3. Hubungkan repositori BERGEMA.
4. Di bagian **Environment Variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (URL produksi dari Vercel Anda, misal: `https://bergema.vercel.app`)
5. Klik **Deploy**. Selesai!
