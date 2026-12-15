# Хосын цомог

Next.js + Neon (Postgres, Auth, Object Storage). Нийтийн галерей + админ хэсэг.

## Ажиллуулах
1. `cp .env.example .env.local` ба утгуудыг бөглөнө (доорх жагсаалт).
2. `npm install && npm run dev`
3. `/auth/sign-up` дээр админ имэйлээрээ бүртгүүлнэ (имэйл нь `admins` хүснэгтэд байх ёстой).

## Хувьсагчид
- `DATABASE_URL`: Neon Console -> Connect -> pooled connection string
- `NEON_AUTH_BASE_URL`: `https://ep-misty-frog-bi7m25qo.neonauth.c-5.ap-southeast-1.aws.neon.tech/neondb/auth`
- `NEON_AUTH_COOKIE_SECRET`: `openssl rand -base64 32`
- `STORAGE_ENDPOINT`: салбарын storage endpoint (Neon API: GET /projects/{id}/branches/{id}/storage -> s3_endpoint)
- `STORAGE_ACCESS_KEY_ID` / `STORAGE_SECRET_ACCESS_KEY`: `storage:read` + `storage:write` credential
- `STORAGE_REGION=ap-southeast-1`, `STORAGE_BUCKET=couple-photos`

## Vercel дээр нийтлэх
Дээрх хувьсагчдыг Vercel -> Settings -> Environment Variables-д нэмнэ. Deploy хийсний дараа Vercel домэйнээ
Neon Auth-ийн trusted domains-д нэмнэ, эс бөгөөс нэвтрэхэд `Invalid origin` алдаа гарна.
