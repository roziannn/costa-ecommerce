import { NextRequest, NextResponse } from "next/server";

const BASE_URL = "https://rajaongkir.komerce.id/api/v1";

export async function GET(request: NextRequest) {
  const apiKey = process.env.RAJAONGKIR_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ message: "RAJAONGKIR_API_KEY belum dikonfigurasi di server." }, { status: 503 });
  }

  const search = request.nextUrl.searchParams.get("search")?.trim();
  if (!search || search.length < 3 || search.length > 100) {
    return NextResponse.json({ message: "Masukkan minimal 3 karakter untuk mencari alamat." }, { status: 400 });
  }

  try {
    const url = new URL(`${BASE_URL}/destination/domestic-destination`);
    url.searchParams.set("search", search);
    url.searchParams.set("limit", "100");
    url.searchParams.set("offset", "0");

    const response = await fetch(url, {
      headers: { key: apiKey, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const payload = await response.json();

    if (!response.ok) {
      return NextResponse.json({ message: payload?.meta?.message ?? "Pencarian alamat gagal." }, { status: response.status });
    }

    return NextResponse.json({ data: Array.isArray(payload?.data) ? payload.data : [] }, {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch {
    return NextResponse.json({ message: "Tidak dapat menghubungi layanan RajaOngkir." }, { status: 502 });
  }
}
