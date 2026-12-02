# Backend Cena — Book Store API

REST API untuk mengelola katalog buku. Pengguna terdaftar mengelola daftar buku miliknya sendiri (judul, penulis, deskripsi, harga, dan cover), dan setiap pengguna hanya dapat mengakses data miliknya.

Dokumentasi endpoint tersedia dalam format OpenAPI (`open-api.yaml`) dan dapat dibuka lewat Swagger UI di `/api-docs` saat aplikasi berjalan.

## Konteks Proyek

Proyek kelompok mata kuliah [nama mata kuliah]. Rancangan awalnya terdiri dari aplikasi mobile untuk mengelola produk dan situs web untuk menampilkan katalog, yang terhubung ke satu backend. Repo ini adalah bagian backend, yang saya bangun dari awal. Aplikasi mobile dikerjakan oleh anggota kelompok lain di repo terpisah. Situs web katalog belum dibuat.

## Teknologi

- Node.js (ES Modules) dan Express 4
- MySQL dengan Prisma ORM
- Joi (validasi input), bcrypt (hash password), multer (upload file), winston (logging)
- Swagger UI (dokumentasi API)
- Jest dan Supertest (pengujian)

## Fitur

- Registrasi, login (email atau username), logout, serta lihat dan ubah profil pengguna
- CRUD data buku (judul, penulis, deskripsi, harga) dengan upload cover opsional (JPEG, PNG, atau WebP, maksimal 2 MB)
- Validasi input di setiap endpoint dan penanganan error yang seragam (`{ "errors": "..." }`)
- Pemeriksaan kepemilikan data: buku milik pengguna lain dibalas `404`

## Struktur Proyek

```
src/
  application/   konfigurasi app, koneksi database, logger
  route/         definisi route (publik dan terautentikasi)
  controller/    menerima request dan membentuk response
  service/       logika bisnis dan akses database
  validation/    skema validasi Joi
  middleware/    autentikasi, upload file, penanganan error
  error/         kelas error aplikasi
  utils/         fungsi bantu (file, URL cover)
prisma/          skema database dan migrasi
test/            pengujian
open-api.yaml    dokumentasi API
```

## Menjalankan di Lokal

Prasyarat: Node.js dan MySQL.

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` sesuai database MySQL Anda.
3. Terapkan migrasi database:
   ```bash
   npx prisma migrate deploy
   ```
4. Jalankan aplikasi dari folder root proyek:
   ```bash
   npm run dev     # dengan nodemon
   npm start       # tanpa nodemon
   ```

Aplikasi berjalan di `http://localhost:3000` dan dokumentasi API di `http://localhost:3000/api-docs`.

## Autentikasi

Login menghasilkan token acak (UUID) yang disimpan di database. Kirim token pada setiap request terautentikasi:

```
Authorization: Bearer <token>
```

Login baru menggantikan token lama, dan logout menghapus token.

## Pengujian

```bash
npm test
```

`test/error-middleware.test.js` tidak membutuhkan database. Tes lainnya membutuhkan database MySQL yang sudah dimigrasi. **Gunakan database terpisah untuk pengujian** (atur `DATABASE_URL` di `.env`), karena tes membuat dan menghapus data pengguna serta produk.

## Keterbatasan dan Rencana Perbaikan

- Token belum memiliki masa berlaku. Rencana: migrasi ke JWT dengan expiry.
- Mengubah username atau email menjadi nilai yang sudah dipakai pengguna lain masih menghasilkan `500`, seharusnya `400`.
- `GET /api/products` belum mendukung pagination.
- Port masih tetap `3000`.
- `harga` disimpan sebagai string (`VARCHAR(10)`), belum sebagai tipe numerik.
