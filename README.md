# EduCourse API
REST API platform kursus online (projek akhir Pengembangan Web Service).

## Link
- API: https://0159-edu-course-pws.vercel.app
- Swagger: https://0159-edu-course-pws.vercel.app/api-docs

## Teknologi
Express, Sequelize, PostgreSQL (Supabase), JWT, Swagger, Vercel

## Role
- admin: mengelola kategori
- instructor: mengelola kursus, materi, tugas, dan nilai
- student: enroll dan mengumpulkan tugas

## Fitur
CRUD dan search: categories, courses, lessons, assignments, submissions

## Cara menjalankan
1. npm install
2. Buat .env: DATABASE_URL, DB_SSL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET
3. npx sequelize-cli db:migrate
4. npm run dev

## Hasil Pengujian (Lokal)

### 1. Validasi nilai (400 Bad Request)
Dosen memberi nilai 150 lewat `PUT /submissions/1`. Sistem menolaknya karena nilai maksimal adalah 100.
![alt text](<Screenshot 2026-12-28 150909.png>)

### 2. Melihat nilai pengumpulan (200 OK)
Dosen membuka `GET /submissions/1`. Data pengumpulan tampil lengkap dengan nilai 90.
![alt text](<Screenshot 2026-12-28 151041.png>)

### 3. Akses ditolak (403 Forbidden)
Siswa mencoba membuat kursus lewat `POST /courses`. Sistem menolaknya karena hanya dosen dan admin yang berhak.
![alt text](<Screenshot 2026-12-28 151406.png>)

### 4. Data tidak ditemukan (404 Not Found)
Siswa mengakses `GET /courses/999`. Sistem memberi tahu bahwa kursus dengan ID tersebut tidak ada.
![alt text](<Screenshot 2026-12-28 151452.png>)

### 5. Pendaftaran ganda ditolak (409 Conflict)
Siswa mendaftar lagi ke kursus yang sudah diikuti lewat `POST /courses/8/enroll`. Sistem menolaknya agar data tidak ganda.
![alt text](<Screenshot 2026-12-28 151550.png>)

### 6. Akses tanpa token (401 Unauthorized)
Pengguna yang belum login mengakses `GET /courses`. Sistem menolaknya karena token tidak ada.
![alt text](<Screenshot 2026-12-28 151713.png>)