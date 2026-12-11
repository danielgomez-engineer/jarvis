// JV-2 (2.2): safety brake for every test that writes to a database.
// The tests create and delete users, so they may only run against a local database
// whose name ends in "_test": never Neon (production) nor jarvis_db (development).
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export type TestEnv = { DATABASE_URL: string; JWT_SECRET: string };

// Throws unless the URL points to a local PostgreSQL database named "*_test".
// The messages never include the URL: it carries the password.
export function assertTestDatabase(url: string | undefined): string {
  if (!url) throw new Error("Safety brake: DATABASE_URL is missing in .env.test");

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Safety brake: DATABASE_URL in .env.test is not a valid URL");
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    throw new Error("Safety brake: DATABASE_URL in .env.test is not a PostgreSQL URL");
  }
  if (!LOCAL_HOSTS.has(parsed.hostname)) {
    throw new Error(`Safety brake: the test database must be on localhost, not on "${parsed.hostname}"`);
  }

  const database = decodeURIComponent(parsed.pathname.slice(1));
  if (!database.endsWith("_test")) {
    throw new Error(`Safety brake: the test database name must end in "_test", not "${database}"`);
  }

  return url;
}

// Reads the test variables from their own file (git ignores .env*) and checks them with the brake
export function loadTestEnv(file = ".env.test"): TestEnv {
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    throw new Error(`Safety brake: ${file} not found (copy .env and point it to jarvis_test)`);
  }

  const vars = parseEnv(text);
  if (!vars.JWT_SECRET) throw new Error(`Safety brake: JWT_SECRET is missing in ${file}`);

  return { DATABASE_URL: assertTestDatabase(vars.DATABASE_URL), JWT_SECRET: vars.JWT_SECRET };
}
