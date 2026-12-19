import cron from "node-cron";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const port = process.env.PORT || "3000";
const secret = process.env.CRON_SECRET;

if (!secret) {
  console.error("[LOCAL CRON] CRON_SECRET belum tersedia di .env.local.");
  process.exit(1);
}

let isRunning = false;

async function runReservationCleanup() {
  if (isRunning) {
    console.log("[LOCAL CRON] Eksekusi sebelumnya masih berjalan, melewati jadwal ini.");
    return;
  }

  isRunning = true;
  try {
    const response = await fetch(
      `http://localhost:${port}/api/cron/release-expired-reservations`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${secret}` },
        signal: AbortSignal.timeout(60_000),
      },
    );

    const body = await response.text();
    console.log(
      `[LOCAL CRON] ${new Date().toLocaleString("id-ID")} | HTTP ${response.status} | ${body}`,
    );
  } catch (error) {
    console.error("[LOCAL CRON] Gagal memanggil endpoint:", error);
  } finally {
    isRunning = false;
  }
}

console.log(`[LOCAL CRON] Aktif. Endpoint: http://localhost:${port}/api/cron/release-expired-reservations`);
console.log("[LOCAL CRON] Pemeriksaan reservasi dijalankan setiap 1 menit.");

cron.schedule("* * * * *", runReservationCleanup, {
  timezone: "Asia/Jakarta",
});
