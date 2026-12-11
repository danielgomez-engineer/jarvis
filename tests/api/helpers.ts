// JV-2 (2.2): what every API test needs: the app's address, the test database and throwaway users
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { loadTestEnv } from "../support/testDatabase";

export const API_PORT = 3100;
// 127.0.0.1 and not "localhost": the app listens on IPv4 only, and "localhost" can resolve to ::1
export const API_URL = `http://127.0.0.1:${API_PORT}`;

// Every test user's email looks like this, so a crashed run can be cleaned up later
export const QA_EMAIL_PREFIX = "qa-";
export const QA_EMAIL_DOMAIN = "@example.com";

// The brake runs again here: each test file works in its own process
export const testEnv = loadTestEnv();
export const db = new PrismaClient({ datasourceUrl: testEnv.DATABASE_URL });

// JV-2 (2.3): a unique email in the test users' format
export function newTestEmail(): string {
  return `${QA_EMAIL_PREFIX}${randomUUID()}${QA_EMAIL_DOMAIN}`;
}

export type ApiResponse = { status: number; body: unknown; headers: Headers };

// A real HTTP request to the running app, like Postman. The cookie is sent by hand.
export async function api(
  path: string,
  {
    method = "GET",
    body,
    rawBody,
    cookie,
  }: {
    method?: string;
    body?: unknown;
    // JV-2 (2.4): sent as is, to try a body that is not valid JSON
    rawBody?: string;
    cookie?: string;
  } = {},
): Promise<ApiResponse> {
  const sent = rawBody ?? (body === undefined ? undefined : JSON.stringify(body));
  const headers: Record<string, string> = {};
  if (sent !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${API_URL}${path}`, { method, headers, body: sent });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null, headers: response.headers };
}

export type TestUser = { id: number; email: string; password: string; cookie: string };

// Registers and logs in a brand-new user through the API; the cookie opens their session
export async function createTestUser(): Promise<TestUser> {
  const email = newTestEmail();
  const password = "qa-password-123";

  const register = await api("/api/auth/register", { method: "POST", body: { email, password } });
  if (register.status !== 201) throw new Error(`createTestUser: register answered ${register.status}`);

  const login = await api("/api/auth/login", { method: "POST", body: { email, password } });
  const token = login.headers.getSetCookie().find((cookie) => cookie.startsWith("token="));
  if (login.status !== 200 || !token) throw new Error(`createTestUser: login answered ${login.status}`);

  const user = await db.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
  return { id: user.id, email, password, cookie: token.split(";")[0] };
}

// Deletes the user with everything they created. Tasks go first: a task blocks deleting its area.
export async function deleteTestUser(user: Pick<TestUser, "id">): Promise<void> {
  await db.$transaction([
    db.task.deleteMany({ where: { userId: user.id } }),
    db.area.deleteMany({ where: { userId: user.id } }),
    db.user.deleteMany({ where: { id: user.id } }),
  ]);
}

// Safety net after the whole run: removes test users a crashed test left behind
export async function deleteLeftoverTestUsers(): Promise<number> {
  const users = await db.user.findMany({
    // Any capitalization: some tests save old-style accounts with capitals ("QA-…@EXAMPLE.COM")
    where: { email: { startsWith: QA_EMAIL_PREFIX, endsWith: QA_EMAIL_DOMAIN, mode: "insensitive" } },
    select: { id: true },
  });
  const ids = users.map((user) => user.id);
  await db.$transaction([
    db.task.deleteMany({ where: { userId: { in: ids } } }),
    db.area.deleteMany({ where: { userId: { in: ids } } }),
    db.user.deleteMany({ where: { id: { in: ids } } }),
  ]);
  return ids.length;
}
