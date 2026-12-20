# Rancangan Sistem: **RentC** — Car & Bus Rental Booking System

> **Peran & Prinsip Desain:** Dokumen ini disusun dengan gaya *Senior Engineer → Junior Engineer*. Tujuannya agar arsitektur **RentC** tetap **rapi, aman, dan sesuai seluruh spesifikasi sekolah**, tetapi **sederhana, tidak ribet (*no over-engineering*), dan mudah kamu pahami saat presentasi**.

Dokumen ini disesuaikan dengan project Next.js 16 yang sudah ada di folder `rental-mobil`.

---

## 1. Keputusan Utama (Sudah Disepakati)

| Bagian | Pilihan | Keterangan Singkat |
| :--- | :--- | :--- |
| **Nama Aplikasi** | **RentC** | Rental Mobil & Bus Online |
| **Framework** | **Next.js 16 (App Router) + TypeScript + Tailwind v4** | Satu project untuk tampilan (frontend) dan API (backend) |
| **Database** | **PostgreSQL** | Kuat, rapi untuk transaksi, dan bagus untuk anti bentrok kursi/jadwal |
| **ORM (Penghubung DB)** | **Prisma ORM** | Menulis query pakai TypeScript yang mudah dibaca, otomatis aman dari SQL Injection |
| **Pembayaran** | **Mode Ganda:** Transfer Manual + Midtrans Sandbox | Bisa diaktifkan salah satu atau keduanya lewat file `.env` |
| **WhatsApp** | **Mode Ganda:** `wa.me` / Simulasi Log + Fonnte API | Tetap bisa didemokan meski belum punya token API Fonnte |
| **Anti-Bot / CAPTCHA** | **Cloudflare Turnstile** *(dengan mode test lokal)* | Mudah dipasang dan gratis |
| **Validasi Form & API** | **Zod** | Satu aturan validasi dipakai di frontend & backend |
| **Auth Admin** | **Cookie `HttpOnly` + `bcryptjs`** | Customer **tidak perlu login**; hanya Admin yang login |

> [!TIP]
> **Kenapa kita tidak pakai tools yang terlalu rumit (seperti Redis, Docker berlapis, atau Microservices)?**
> Untuk skala project sekolah dan portofolio junior engineer, satu project Next.js + PostgreSQL sudah sangat cukup, jauh lebih mudah di-debug, dan gampang dijelaskan ke penguji.

---

## 2. Pengaturan Mode Ganda lewat `.env`

Agar kamu bisa mencoba lokal tanpa ribet sekaligus siap demo integrasi API sungguhan, kita pakai konsep **saklar di file `.env`**:

```env
# Database PostgreSQL
DATABASE_URL="postgresql://postgres:password@localhost:5432/rentc_db"

# Rahasia Login Admin (acak, jangan di-upload ke GitHub)
AUTH_SECRET="ganti-dengan-teks-acak-panjang"

# Mode Pembayaran: "manual" | "midtrans" | "both"
PAYMENT_MODE="both"
MIDTRANS_SERVER_KEY=""
MIDTRANS_CLIENT_KEY=""
MIDTRANS_IS_PRODUCTION="false"

# Mode WhatsApp: "simulation" | "fonnte"
WHATSAPP_MODE="simulation"
FONNTE_API_TOKEN=""

# CAPTCHA (kosongkan/pakai dummy key Cloudflare saat dev lokal)
TURNSTILE_SITE_KEY=""
TURNSTILE_SECRET_KEY=""
```

> [!CAUTION]
> File `.env` **wajib** ada di `.gitignore`. Yang boleh di-push ke GitHub hanya `.env.example` (tanpa password/token asli).

---

## 3. Alur Aplikasi (Mudah Dibaca)

### A. Alur Customer (Tanpa Login)

```mermaid
flowchart TD
    A["Buka RentC"] --> B{"Pilih Layanan"}
    B -->|Rental Mobil| C["Pilih Mobil, Tanggal & Lokasi Jemput"]
    B -->|Bus / Travel| D["Pilih Rute, Tanggal, Jadwal & Nomor Kursi"]
    C --> E["Isi Data Pemesan, No. WA Aktif, KTP & CAPTCHA"]
    D --> E
    E --> F["Checkout → Dapat Kode Booking Unik"]
    F --> G{"Pilih Pembayaran"}
    G -->|Transfer Manual| H["Upload Bukti Transfer → Admin Verifikasi"]
    G -->|Midtrans Sandbox| I["Bayar Sandbox → Status Update Otomatis"]
    H --> J["Pesanan Terkonfirmasi (CONFIRMED)"]
    I --> J
    J --> K["Notifikasi WhatsApp + E-Ticket QR Code"]
```

### B. Alur Status Pesanan (*Simple State Machine*)

Cukup pahami 6 status inti (+ 2 status batal/kedaluwarsa):

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Booking dibuat
    PENDING_PAYMENT --> WAITING_VERIFICATION: Upload bukti transfer
    PENDING_PAYMENT --> CONFIRMED: Midtrans Sandbox lunas
    PENDING_PAYMENT --> EXPIRED: Batas waktu habis
    WAITING_VERIFICATION --> CONFIRMED: Admin setujui
    WAITING_VERIFICATION --> REJECTED: Admin tolak
    CONFIRMED --> ONGOING: Perjalanan dimulai
    ONGOING --> COMPLETED: Selesai
```

> [!NOTE]
> Jika status menjadi `EXPIRED`, `REJECTED`, atau `CANCELLED`, **kursi bus / jadwal mobil otomatis bebas lagi** untuk dipesan orang lain.

---

## 4. Rancangan Database PostgreSQL (Dikelompokkan per Fungsi)

Supaya tidak terasa banyak, kita bagi tabel menjadi **4 kelompok inti** + **1 kelompok bonus**:

### Ringkasan Tabel

- **Kelompok 1 — Admin & Master Armada**
  - `admin_users` : Akun admin untuk login ke dashboard (`name`, `email`, `password_hash`, `role`).
  - `service_categories` : Jenis layanan (`Mobil Lepas Kunci`, `Mobil + Sopir`, `Bus Pariwisata`, `Bus AKAP`).
  - `vehicles` : Data mobil & bus (`name`, `plate_number`, `capacity`, `base_price`, `facilities`, `images`, `status`).
  - `vehicle_seats` : Daftar nomor kursi khusus bus (`1A`, `1B`, `2A`, dst., beserta posisi baris/kolom untuk denah kursi).
- **Kelompok 2 — Rute & Jadwal Bus**
  - `routes` : Rute perjalanan (`origin`, `destination`, `estimated_minutes`, `base_fare`).
  - `schedules` : Jadwal keberangkatan bus (`vehicle_id`, `route_id`, `departure_at`, `arrival_at`, `seat_price`, `status`).
- **Kelompok 3 — Pelanggan & Transaksi**
  - `customers` : Data pemesan dari form checkout (`full_name`, `ktp_number`, `whatsapp_number`, `email`).
  - `bookings` : Transaksi utama (`booking_code`, `customer_id`, `vehicle_id`, `schedule_id`, `start_at`, `end_at`, `pickup_location`, `dropoff_location`, `total_amount`, `booking_status`, `ticket_token`, `expires_at`).
  - `booking_seats` : Kursi bus yang dipesan (`booking_id`, `schedule_id`, `vehicle_seat_id`, `passenger_name`, `lock_key` unik).
  - `payments` : Pembayaran (`booking_id`, `method`, `amount`, `status`, `proof_image_url`, `gateway_order_id`, `verified_by`, `paid_at`).
- **Kelompok 4 — WhatsApp**
  - `whatsapp_templates` : Template pesan yang bisa diedit admin (misal `{{nama}}`, `{{kode_booking}}`, `{{total}}`).
  - `whatsapp_logs` : Catatan riwayat pesan yang terkirim / disimulasikan.
- **Kelompok 5 — Fitur Bonus (dikerjakan setelah MVP jadi)**
  - `vouchers` : Kode promo/diskon.
  - `reviews` : Rating & ulasan pelanggan setelah transaksi `COMPLETED`.

### Diagram Relasi (ERD)

```mermaid
erDiagram
    ADMIN_USERS ||--o{ PAYMENTS : verifies
    SERVICE_CATEGORIES ||--o{ VEHICLES : has
    VEHICLES ||--o{ VEHICLE_SEATS : layout
    VEHICLES ||--o{ SCHEDULES : runs
    ROUTES ||--o{ SCHEDULES : for
    CUSTOMERS ||--o{ BOOKINGS : creates
    VEHICLES ||--o{ BOOKINGS : booked
    SCHEDULES ||--o{ BOOKINGS : used_by
    BOOKINGS ||--o{ BOOKING_SEATS : picks
    VEHICLE_SEATS ||--o{ BOOKING_SEATS : reserved
    BOOKINGS ||--o| PAYMENTS : has
    BOOKINGS ||--o{ WHATSAPP_LOGS : logs

    ADMIN_USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
    }
    SERVICE_CATEGORIES {
        int id PK
        string name
        string vehicle_type "CAR | BUS"
        string slug UK
    }
    VEHICLES {
        int id PK
        int category_id FK
        string name
        string plate_number UK
        int capacity
        decimal base_price
        json facilities
        json images
        string status
    }
    VEHICLE_SEATS {
        int id PK
        int vehicle_id FK
        string seat_number
        int row_index
        int col_index
        boolean is_aisle
    }
    ROUTES {
        int id PK
        string origin
        string destination
        decimal base_fare
    }
    SCHEDULES {
        int id PK
        int vehicle_id FK
        int route_id FK
        datetime departure_at
        datetime arrival_at
        decimal seat_price
        string status
    }
    CUSTOMERS {
        int id PK
        string full_name
        string ktp_number
        string whatsapp_number
        string email
    }
    BOOKINGS {
        int id PK
        string booking_code UK
        int customer_id FK
        int vehicle_id FK
        int schedule_id FK "NULL utk mobil"
        datetime start_at
        datetime end_at
        string pickup_location
        string dropoff_location
        decimal total_amount
        string booking_status
        string ticket_token UK
        datetime expires_at
    }
    BOOKING_SEATS {
        int id PK
        int booking_id FK
        int schedule_id FK
        int vehicle_seat_id FK
        string passenger_name
        string lock_key UK "NULL jika batal"
    }
    PAYMENTS {
        int id PK
        int booking_id FK
        string method
        decimal amount
        string status
        string proof_image_url
        string gateway_order_id
        int verified_by FK
    }
    WHATSAPP_TEMPLATES {
        int id PK
        string code UK
        string title
        text body
    }
    WHATSAPP_LOGS {
        int id PK
        int booking_id FK
        string recipient_phone
        text message_body
        string status
    }
```

### Trik Anti Bentrok yang Wajib Kamu Tahu (Pertanyaan Favorit Penguji!)

1. **Anti Kursi Bus Bentrok:** Saat booking aktif, kita isi `lock_key = "{schedule_id}-{vehicle_seat_id}"` dengan aturan `UNIQUE` di PostgreSQL. Jika booking batal/expired, `lock_key` diubah jadi `NULL`. Jadi tidak mungkin 2 orang dapat kursi yang sama!
2. **Anti Mobil Bentrok:** Saat simpan booking mobil di dalam `prisma.$transaction(...)`, kita cek dulu apakah ada booking aktif pada `vehicle_id` yang sama dengan tanggal bertabrakan (`start_at < req.end_at AND end_at > req.start_at`). Jika ada, transaksi langsung ditolak.

---

## 5. Daftar Halaman RentC

### Halaman Customer (Tanpa Login)
| URL | Fungsi |
| :--- | :--- |
| `/` | Beranda RentC (hero, cari mobil/bus cepat, armada pilihan, tombol cek booking) |
| `/mobil` | Daftar mobil + filter ketersediaan tanggal |
| `/mobil/[id]` | Detail mobil (foto, fasilitas, harga/hari) + pilih tanggal & lokasi |
| `/bus` | Cari jadwal bus berdasarkan rute asal, tujuan & tanggal |
| `/bus/jadwal/[id]` | Denah kursi interaktif (hijau = kosong, biru = dipilih, abu-abu = terisi) |
| `/checkout` | Form data pelanggan, ringkasan biaya, CAPTCHA, tombol pesan |
| `/pembayaran/[code]` | Pilih metode bayar (Transfer Manual / Midtrans Sandbox) & upload bukti |
| `/cek-booking` | Cek pesanan pakai **Kode Booking + No. WA** |
| `/tiket/[code]` | E-Ticket & Invoice digital siap cetak PDF + **QR Code** |

### Halaman Admin (Wajib Login)
| URL | Fungsi |
| :--- | :--- |
| `/admin/login` | Login admin |
| `/admin` | Dashboard ringkas (statistik pesanan, pendapatan, menunggu verifikasi) |
| `/admin/kendaraan` | Tambah, edit, hapus mobil & bus |
| `/admin/kategori` | Kelola kategori layanan |
| `/admin/kursi` | Atur denah kursi bus |
| `/admin/rute` | Kelola rute perjalanan |
| `/admin/jadwal` | Kelola jadwal keberangkatan bus |
| `/admin/pemesanan` | Daftar & filter pesanan, verifikasi bayar, terima/tolak, ubah status perjalanan |
| `/admin/pemesanan/[id]` | Detail pesanan + preview bukti bayar + tombol **Kirim Konfirmasi WA** |
| `/admin/pelanggan` | Data pelanggan dari riwayat booking |
| `/admin/laporan` | Laporan transaksi & pendapatan + cetak/CSV |
| `/admin/whatsapp` | Template pesan WA & riwayat kirim |

---

## 6. Keamanan Wajib (Versi Sederhana & Praktis)

- **Tampilan terpisah Customer & Admin:** Jangan tampilkan tombol/link login admin di halaman publik customer. Admin memiliki area tersendiri di `/admin/login` dan `/admin/*`.
- **Gambar wajib per unit:** Setiap kendaraan (mobil maupun bus) wajib memiliki foto unit agar pelanggan bisa melihat kondisi/jenis kendaraan dengan jelas (diunggah dari panel admin ke `public/uploads/vehicles/`).
- **Validasi ganda (FE + BE):** Semua form divalidasi dengan **Zod** di browser dan di API server.
- **CAPTCHA:** Cloudflare Turnstile pada form checkout & cek booking (ada *test key* lokal agar gampang dites).
- **Rate Limiting:** Fungsi sederhana di `src/lib/security/rate-limit.ts` untuk membatasi spam (contoh: maks 5 booking per 10 menit per IP, maks 5 gagal login per 15 menit).
- **Kode Booking Acak:** Format `RTC-YYYYMMDD-XXXXXX` memakai `crypto.randomBytes` agar tidak mudah ditebak.
- **Privasi Cek Booking:** Wajib cocokkan `Kode Booking` + `No. WA` sebelum menampilkan detail pesanan (NIK disamarkan sebagian di halaman publik).
- **Upload Bukti Aman:** Cek ekstensi & MIME (`jpg/png/webp`), batas maks **2 MB**, dan ganti nama file menjadi UUID acak.
- **Password & Status Aman:** Password admin di-hash `bcryptjs`; status `PAID` hanya bisa diubah oleh Admin terautentikasi atau callback Midtrans yang lolos cek *signature*.

---

## 7. Struktur Folder Sederhana di `rental-mobil/`

```text
rental-mobil/
├── docs/
│   └── RANCANGAN.md         # Salinan rancangan ini (ikut masuk GitHub)
├── prisma/
│   ├── schema.prisma        # Definisi tabel PostgreSQL
│   └── seed.ts              # Data contoh awal (admin demo, mobil, bus, rute, jadwal)
├── public/
│   └── uploads/             # Folder upload lokal saat development
└── src/
    ├── app/
    │   ├── (public)/        # Halaman customer
    │   ├── admin/           # Halaman admin
    │   └── api/             # API backend (publik & admin)
    ├── components/          # Komponen UI (reusable, customer, admin)
    └── lib/
        ├── db.ts            # Koneksi Prisma
        ├── auth.ts          # Login, hash password, cek sesi admin
        ├── validators.ts    # Semua aturan validasi Zod (rapi di satu tempat dulu)
        ├── payment.ts       # Adapter Transfer Manual + Midtrans Sandbox
        ├── whatsapp.ts      # Adapter wa.me / Simulasi Log + Fonnte API
        └── security.ts      # Rate limit, Turnstile, generator kode booking
```

---

## 8. Tahapan Kerja Kita (Senior Memandu, Junior Mudah Ikuti)

Kita kerjakan **satu tahap per satu tahap** dan selalu dites sebelum lanjut ke tahap berikutnya:

1. **Tahap 1 — Fondasi:** Cek PostgreSQL lokal, pasang Prisma + paket inti, buat `schema.prisma`, migrasi tabel, dan `seed.ts` (data demo).
2. **Tahap 2 — Login & Admin CRUD:** Buat login admin, proteksi `/admin`, lalu CRUD kategori, kendaraan, kursi bus, rute, dan jadwal.
3. **Tahap 3 — Tampilan & Booking Customer:** Landing page **RentC**, katalog mobil, jadwal & denah kursi bus, form checkout tanpa login (lengkap dengan validasi, CAPTCHA, rate limit & anti bentrok).
4. **Tahap 4 — Pembayaran (Mode Ganda):** Transfer manual (upload bukti + verifikasi admin) **dan** adapter Midtrans Sandbox + webhook.
5. **Tahap 5 — Cek Booking, E-Ticket QR & WhatsApp:** Halaman cek status terverifikasi, tiket digital PDF + QR Code, template WA + kirim via simulasi/`wa.me`/Fonnte.
6. **Tahap 6 — Uji Coba & Bonus:** Tes skenario bentrok kursi/mobil, cek `npm run build`, tambahkan bonus (voucher/ulasan/grafik) kalau masih ada waktu, dan siapkan panduan presentasi.

---

## 9. Kebiasaan Bagus untuk Junior Engineer (Tips Mentoring)

- **Commit Git setiap selesai 1 tahap kecil** (contoh: `feat: setup prisma schema dan seed data`), supaya kalau ada salah mudah balik lagi.
- **Jangan asal copy-paste:** Setiap file penting yang saya buat nanti akan saya jelaskan fungsinya secara singkat supaya kamu benar-benar paham.
- **Test setiap selesai fitur:** Kita jalankan `npm run lint` / `npm run build` dan uji langsung di browser setiap tahap selesai.
- **Cek dokumen Next.js 16 lokal:** Sebelum mulai coding, kita ikuti aturan di `AGENTS.md` agar kode 100% cocok dengan versi Next.js yang terpasang.

> Apabila nanti ada perubahan ide atau aturan baru dari guru/sekolah, cukup beri tahu saja — kita akan perbarui dokumen ini bersama.
