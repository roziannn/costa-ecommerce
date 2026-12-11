
require("dotenv").config({ path: ".env.local" });

const postgres = require("postgres");

const sql = postgres(process.env.DATABASE_URL, {
  prepare: false,
  connect_timeout: 10,
});

async function main() {
  try {
    const result = await sql`
      SELECT
        current_database() AS database,
        current_schema() AS schema,
        to_regclass('public."CORE_Stores"') IS NOT NULL AS core_stores_exists,
        to_regclass('public."__drizzle_migrations"') IS NOT NULL AS migration_history_exists,
        (
          SELECT count(*)
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name LIKE 'CORE_%'
        ) AS core_table_count
    `;

    console.log("DATABASE CHECK:");
    console.table(result);
  } catch (error) {
    console.error("DATABASE ERROR:", error.code, error.message);
  } finally {
    await sql.end();
  }
}

main();
