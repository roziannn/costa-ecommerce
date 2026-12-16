import { NextResponse } from "next/server";

const UPSTREAM = "https://wilayah.id/api";
const allowedLevels = new Set(["provinces", "regencies", "districts"]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const segments = (path ?? []).map((segment, index) =>\n    index === (path?.length ?? 0) - 1 ? segment.replace(/\\.json$/i, "") : segment,\n  );\n  const [level, code] = segments;

  if (!level || !allowedLevels.has(level)) {
    return NextResponse.json({ message: "Level wilayah tidak valid." }, { status: 400 });
  }

  if (level === "provinces" && code) {
    return NextResponse.json({ message: "Path provinsi tidak valid." }, { status: 400 });
  }

  if (level !== "provinces" && (!code || !/^[0-9.]+$/.test(code))) {
    return NextResponse.json({ message: "Kode wilayah tidak valid." }, { status: 400 });
  }

  try {
    const endpoint = level === "provinces"
      ? `${UPSTREAM}/provinces.json`
      : `${UPSTREAM}/${level}/${encodeURIComponent(code!)}.json`;

    const response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { message: "Penyedia data wilayah sedang tidak dapat diakses." },
        { status: 502 },
      );
    }

    const payload: unknown = await response.json();
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch {
    return NextResponse.json(
      { message: "Gagal menghubungi penyedia data wilayah." },
      { status: 502 },
    );
  }
}
