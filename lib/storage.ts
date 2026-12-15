import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const bucket = process.env.STORAGE_BUCKET ?? 'couple-photos';
const client = new S3Client({
  region: process.env.STORAGE_REGION,
  endpoint: process.env.STORAGE_ENDPOINT,
  credentials: { accessKeyId: process.env.STORAGE_ACCESS_KEY_ID!, secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY! },
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
});

export const photoUrl = (key: string) => `${process.env.STORAGE_ENDPOINT}/${bucket}/${key}`;
export const putPhoto = (key: string, body: Buffer, contentType: string) =>
  client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType, CacheControl: 'public, max-age=31536000, immutable' }));
export const deletePhoto = (key: string) => client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
