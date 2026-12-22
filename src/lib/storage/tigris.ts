import "server-only";

import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function config() {
  const endpoint = process.env.TIGRIS_ENDPOINT || "https://fly.storage.tigris.dev";
  const bucket = process.env.TIGRIS_BUCKET;
  const accessKey = process.env.TIGRIS_ACCESS_KEY_ID;
  const secretKey = process.env.TIGRIS_SECRET_ACCESS_KEY;
  const publicBaseUrl = process.env.TIGRIS_PUBLIC_BASE_URL?.replace(/\/$/, "");

  if (!bucket || !accessKey || !secretKey || !publicBaseUrl) {
    throw new Error(
      "Tigris storage is not configured. Set TIGRIS_BUCKET, TIGRIS_ACCESS_KEY_ID, TIGRIS_SECRET_ACCESS_KEY and TIGRIS_PUBLIC_BASE_URL.",
    );
  }

  return { endpoint, bucket, accessKey, secretKey, publicBaseUrl };
}

function createClient() {
  const cfg = config();

  return new S3Client({
    endpoint: cfg.endpoint,
    region: process.env.TIGRIS_REGION || "auto",
    forcePathStyle: false,
    credentials: {
      accessKeyId: cfg.accessKey,
      secretAccessKey: cfg.secretKey,
    },
  });
}

export async function createTigrisUploadUrl(key: string, contentType: string) {
  const cfg = config();
  const client = createClient();
  const command = new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 600 });

  return {
    uploadUrl,
    publicUrl: `${cfg.publicBaseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`,
    key,
    contentType,
  };
}

export async function uploadTigrisObject(key: string, contentType: string, body: Uint8Array) {
  const cfg = config();
  const client = createClient();
  await client.send(new PutObjectCommand({ Bucket: cfg.bucket, Key: key, ContentType: contentType, Body: body }));
  return getTigrisPublicUrl(key);
}

export function getTigrisPublicUrl(key: string) {
  const cfg = config();
  return `${cfg.publicBaseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function deleteTigrisObject(key: string) {
  const cfg = config();
  const client = createClient();

  await client.send(new DeleteObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
  }));
}
