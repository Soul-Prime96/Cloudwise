import { neon } from "@neondatabase/serverless";

/**
 * Returns a stateless Neon SQL client using DATABASE_URL.
 * Throws a clear error if DATABASE_URL is not configured.
 */
export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }
  return neon(url);
}
