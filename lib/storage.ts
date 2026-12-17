import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

// Vercel дээр утгыг хашилттай/шинэ мөртэй хуулсан байсан ч ажиллахаар цэвэрлэнэ.
const env = (k: string) => (process.env[k] ?? '').trim().replace(/^["']+|["']+$/g, '').trim();

const bucket = env('STORAGE_BUCKET') || 'couple-photos';
const endpoint = env('STORAGE_ENDPOINT');
const client = new S3Client({
  region: env('STORAGE_REGION') || 'auto',
  endpoint,
  credentials: { accessKeyId: env('STORAGE_ACCESS_KEY_ID'), secretAccessKey: env('STORAGE_SECRET_ACCESS_KEY') },
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
});

export const photoUrl = (key: string) => `${endpoint}/${bucket}/${key}`;
export const putPhoto = (key: string, body: Buffer, contentType: string) =>
  client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType, CacheControl: 'public, max-age=31536000, immutable' }));
export const deletePhoto = (key: string) => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
