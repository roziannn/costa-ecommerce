import { NextRequest, NextResponse } from "next/server";

const BASE_URL = "https://rajaongkir.komerce.id/api/v1";

export async function POST(request: NextRequest) {
  const apiKey = process.env.RAJAONGKIR_API_KEY;
  const origin = process.env.RAJAONGKIR_ORIGIN_ID;
  if (!apiKey) {
    return NextResponse.json({ message: "RAJAONGKIR_API_KEY belum dikonfigurasi di server." }, { status: 503 });
  }
  if (!origin || !/^\d+$/.test(origin)) {
    return NextResponse.json({ message: "RAJAONGKIR_ORIGIN_ID belum dikonfigurasi. ID asal gudang perlu diverifikasi dari pencarian RajaOngkir." }, { status: 503 });
  }

  let body: { destinationId?: number; weight?: number; courier?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Format permintaan tidak valid." }, { status: 400 });
  }

  const destinationId = Number(body.destinationId);
  const weight = Number(body.weight);
  const courier = String(body.courier ?? "").trim().toLowerCase();
  const allowedCouriers = new Set(["jne", "jnt", "sicepat", "pos", "tiki", "anteraja", "ninja", "lion", "ide", "sap", "sentral", "rex"]);

  if (!Number.isInteger(destinationId) || destinationId <= 0) {
    return NextResponse.json({ message: "Pilih alamat tujuan yang valid." }, { status: 400 });
  }
  if (!Number.isInteger(weight) || weight < 1 || weight > 50000) {
    return NextResponse.json({ message: "Berat paket harus 1–50.000 gram." }, { status: 400 });
  }
  if (!allowedCouriers.has(courier)) {
    return NextResponse.json({ message: "Kode kurir belum didukung." }, { status: 400 });
  }

  try {
    const form = new URLSearchParams({
      origin,
      destination: String(destinationId),
      weight: String(weight),
      courier,
    });
    const response = await fetch(`${BASE_URL}/calculate/domestic-cost`, {
      method: "POST",
      headers: {
        key: apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json();

    if (!response.ok || payload?.meta?.status === "error") {
      return NextResponse.json({ message: payload?.meta?.message ?? "Ongkos kirim tidak tersedia untuk rute ini." }, { status: response.ok ? 422 : response.status });
    }

    const rates = Array.isArray(payload?.data) ? payload.data.map((item: {
      name?: string; code?: string; service?: string; description?: string; cost?: number; etd?: string;
    }) => ({
      courierName: item.name ?? courier.toUpperCase(),
      courierCode: item.code ?? courier,
      service: item.service ?? "Reguler",
      description: item.description ?? "",
      cost: Number(item.cost ?? 0),
      etd: item.etd ?? "",
    })).filter((item: { cost: number }) => Number.isFinite(item.cost) && item.cost >= 0) : [];

    return NextResponse.json({ data: rates });
  } catch {
    return NextResponse.json({ message: "Tidak dapat menghitung ongkos kirim saat ini." }, { status: 502 });
  }
}
