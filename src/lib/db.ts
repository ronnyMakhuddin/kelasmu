import { Pool } from "pg";

const g = globalThis as unknown as { __lmsPool?: Pool };

export const pool: Pool =
  g.__lmsPool ??
  (g.__lmsPool = new Pool({ connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL, max: 5, idleTimeoutMillis: 10_000 }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function q<T = any>(text: string, params: unknown[] = []): Promise<T[]> {
  const r = await pool.query(text, params);
  return r.rows as T[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function one<T = any>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}
