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