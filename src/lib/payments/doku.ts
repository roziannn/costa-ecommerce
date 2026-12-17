import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const CHECKOUT_PATH = "/checkout/v1/payment";

type DokuConfig = {
  clientId: string;
  secretKey: string;
  baseUrl: string;
};

export type DokuCheckoutRequest = {
  order: {
    amount: number;
    invoice_number: string;
    currency?: "IDR";
    callback_url?: string;
    callback_url_result?: string;
    auto_redirect?: boolean;
    language?: "ID" | "EN";
  };
  payment?: {
    payment_due_date?: number;
    payment_method_types?: string[];
  };
  customer?: {
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: "ID";
  };
  shipping_address?: {
    first_name?: string;
    last_name?: string;
    address?: string;
    city?: string;
    postal_code?: string;
    phone?: string;
    country_code?: "IDN";
  };
};

export type DokuCheckoutResponse = {
  response?: {
    payment?: { url?: string };
    order?: { invoice_number?: string; amount?: string | number; session_id?: string };
    uuid?: string | number;
  };
  message?: string[];
};

function getConfig(): DokuConfig {
  const clientId = process.env.DOKU_CLIENT_ID;
  const secretKey = process.env.DOKU_SECRET_KEY;
  if (!clientId || !secretKey) {
    throw new Error("DOKU_CLIENT_ID dan DOKU_SECRET_KEY wajib dikonfigurasi.");
  }

  const environment = (process.env.DOKU_ENV ?? "sandbox").toLowerCase();
  if (environment !== "sandbox" && environment !== "production") {
    throw new Error("DOKU_ENV hanya boleh bernilai sandbox atau production.");
  }

  return {
    clientId,
    secretKey,
    baseUrl: environment === "production"
      ? "https://api.doku.com"
      : "https://api-sandbox.doku.com",
  };
}

function sha256Base64(value: string) {
  return createHash("sha256").update(value, "utf8").digest("base64");
}

function sign(secretKey: string, component: string) {
  return `HMACSHA256=${createHmac("sha256", secretKey).update(component, "utf8").digest("base64")}`;
}

function signatureComponent(input: {
  clientId: string;
  requestId: string;
  timestamp: string;
  target: string;
  digest: string;
}) {
  return [
    `Client-Id:${input.clientId}`,
    `Request-Id:${input.requestId}`,
    `Request-Timestamp:${input.timestamp}`,
    `Request-Target:${input.target}`,
    `Digest:${input.digest}`,
  ].join("\n");
}

export async function createDokuCheckout(payload: DokuCheckoutRequest) {
  const config = getConfig();
  if (!Number.isSafeInteger(payload.order.amount) || payload.order.amount < 1) {
    throw new Error("Nominal pembayaran DOKU tidak valid.");
  }
  if (!payload.order.invoice_number || payload.order.invoice_number.length > 64) {
    throw new Error("Nomor invoice DOKU tidak valid.");
  }

  const body = JSON.stringify(payload);
  const requestId = randomUUID();
  const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const digest = sha256Base64(body);
  const signature = sign(config.secretKey, signatureComponent({
    clientId: config.clientId,
    requestId,
    timestamp,
    target: CHECKOUT_PATH,
    digest,
  }));

  const response = await fetch(`${config.baseUrl}${CHECKOUT_PATH}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Client-Id": config.clientId,
      "Request-Id": requestId,
      "Request-Timestamp": timestamp,
      Signature: signature,
    },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });

  const result = await response.json().catch(() => null) as DokuCheckoutResponse | null;
  if (!response.ok) {
    throw new Error(result?.message?.join(", ") || `DOKU menolak permintaan pembayaran (HTTP ${response.status}).`);
  }

  const paymentUrl = result?.response?.payment?.url
    ?? (result?.response as { order?: { url?: string } } | undefined)?.order?.url;
  if (!paymentUrl || !/^https:\/\//i.test(paymentUrl)) {
    throw new Error("DOKU tidak mengembalikan URL checkout yang valid.");
  }

  return { paymentUrl, requestId, response: result };
}

export function verifyDokuNotification(input: {
  rawBody: string;
  requestId: string | null;
  requestTimestamp: string | null;
  signature: string | null;
  requestTarget: string;
}) {
  const config = getConfig();
  if (!input.requestId || !input.requestTimestamp || !input.signature) return false;

  const expected = sign(config.secretKey, signatureComponent({
    clientId: config.clientId,
    requestId: input.requestId,
    timestamp: input.requestTimestamp,
    target: input.requestTarget,
    digest: sha256Base64(input.rawBody),
  }));

  const actualBuffer = Buffer.from(input.signature);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length
    && timingSafeEqual(actualBuffer, expectedBuffer);
}
