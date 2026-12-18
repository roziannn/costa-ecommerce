import "server-only";

import { createHash, createHmac } from "node:crypto";

const algorithm = "AWS4-HMAC-SHA256";
const service = "s3";
const region = process.env.TIGRIS_REGION || "auto";

function hmac(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value).digest();
}
function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
function encodePath(value: string) {
  return value.split("/").map((part) => encodeURIComponent(part)).join("/");
}

function config() {
  const endpoint = process.env.TIGRIS_ENDPOINT || "https://t3.storage.dev";
  const bucket = process.env.TIGRIS_BUCKET;
  const accessKey = process.env.TIGRIS_ACCESS_KEY_ID;
  const secretKey = process.env.TIGRIS_SECRET_ACCESS_KEY;
  const publicBaseUrl = process.env.TIGRIS_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (!bucket || !accessKey || !secretKey || !publicBaseUrl) {
    throw new Error("Tigris storage is not configured. Set TIGRIS_BUCKET, TIGRIS_ACCESS_KEY_ID, TIGRIS_SECRET_ACCESS_KEY and TIGRIS_PUBLIC_BASE_URL.");
  }
  return { endpoint: new URL(endpoint), bucket, accessKey, secretKey, publicBaseUrl };
}

function signingKey(secret: string, date: string) {
  const dateKey = hmac(`AWS4${secret}`, date);
  const regionKey = hmac(dateKey, region);
  const serviceKey = hmac(regionKey, service);
  return hmac(serviceKey, "aws4_request");
}

export function createTigrisUploadUrl(key: string, contentType: string) {
  const cfg = config();
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const scope = `${date}/${region}/${service}/aws4_request`;
  const path = `/${encodeURIComponent(cfg.bucket)}/${encodePath(key)}`;
  const credential = `${cfg.accessKey}/${scope}`;
  const params: Record<string, string> = {
    "X-Amz-Algorithm": algorithm,
    "X-Amz-Credential": credential,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": "600",
    "X-Amz-SignedHeaders": "content-type;host",
  };
  const query = Object.entries(params).sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
  const canonicalHeaders = `content-type:${contentType.trim()}\nhost:${cfg.endpoint.host}\n`;
  const canonicalRequest = ["PUT", path, query, canonicalHeaders, "content-type;host", "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = [algorithm, amzDate, scope, sha256(canonicalRequest)].join("\n");
  const signature = createHmac("sha256", signingKey(cfg.secretKey, date)).update(stringToSign).digest("hex");
  const url = new URL(`${cfg.endpoint.origin}${path}?${query}&X-Amz-Signature=${signature}`);
  return { uploadUrl: url.toString(), publicUrl: `${cfg.publicBaseUrl}/${key.split("/").map(encodeURIComponent).join("/")}` };
}

export function getTigrisPublicUrl(key: string) {
  const cfg = config();
  return `${cfg.publicBaseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function deleteTigrisObject(key: string) {
  const cfg = config();
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const scope = `${date}/${region}/${service}/aws4_request`;
  const path = `/${encodeURIComponent(cfg.bucket)}/${encodePath(key)}`;
  const canonicalHeaders = `host:${cfg.endpoint.host}\nx-amz-content-sha256:UNSIGNED-PAYLOAD\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = ["DELETE", path, "", canonicalHeaders, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = [algorithm, amzDate, scope, sha256(canonicalRequest)].join("\n");
  const signature = createHmac("sha256", signingKey(cfg.secretKey, date)).update(stringToSign).digest("hex");
  const authorization = `${algorithm} Credential=${cfg.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const response = await fetch(`${cfg.endpoint.origin}${path}`, {
    method: "DELETE",
    headers: { Authorization: authorization, "x-amz-date": amzDate, "x-amz-content-sha256": "UNSIGNED-PAYLOAD" },
  });
  if (!response.ok && response.status !== 404) throw new Error("Unable to delete image from Tigris.");
}
