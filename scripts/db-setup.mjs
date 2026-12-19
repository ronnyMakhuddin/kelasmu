// Membuat skema "lms" dan data awal. Jalankan: DATABASE_URL=... npm run db:setup
import fs from "node:fs";
import pg from "pg";
const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL belum diisi"); process.exit(1); }
const client = new pg.Client({ connectionString: url });
await client.connect();
for (const f of ["db/schema.sql", "db/seed.sql"]) {
  await client.query(fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
  console.log("✓", f);
}
await client.end();
