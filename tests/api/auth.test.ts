// JV-2 (2.3): account API: AUTH-01, 02, 04, 05 and 09 (catalog in the JV-2 plan)
import jwt from "jsonwebtoken";
import { afterEach, describe, expect, it } from "vitest";
import { api, createTestUser, db, deleteTestUser, newTestEmail, testEnv } from "./helpers";

const PASSWORD = "qa-password-123";
const ONE_DAY_S = 60 * 60 * 24;

// Users made by hand in a test (not with createTestUser) are deleted after it, by email
const madeEmails: string[] = [];
afterEach(async () => {
  const users = await db.user.findMany({
    where: { email: { in: madeEmails.splice(0), mode: "insensitive" } },
    select: { id: true },
  });
  for (const user of users) await deleteTestUser(user);
});

function register(email: string, password = PASSWORD) {
  // Saved without the spaces around it, so it is looked up the same way
  madeEmails.push(email.trim());
  return api("/api/auth/register", { method: "POST", body: { email, password } });
}

function login(email: string, password = PASSWORD) {
  return api("/api/auth/login", { method: "POST", body: { email, password } });
}

// The "token" Set-Cookie line of a response, or undefined
function tokenCookie(headers: Headers): string | undefined {
  return headers.getSetCookie().find((cookie) => cookie.startsWith("token="));
}

function base64url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

describe("AUTH-01 · register", () => {
  it("creates the account in lowercase, with the password hashed, and it can log in", async () => {
    const email = newTestEmail();
    const typed = `  ${email.toUpperCase()} `;

    const response = await register(typed);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({});

    const saved = await db.user.findUniqueOrThrow({ where: { email }, select: { password: true } });
    expect(saved.password).not.toBe(PASSWORD);
    expect(saved.password).toMatch(/^\$2[aby]\$10\$/);

    expect((await login(email)).status).toBe(200);
  });
});

describe("AUTH-02 · register with an email already in use", () => {
  it("answers 409, also when only the capitals change, and keeps a single account", async () => {
    const email = newTestEmail();
    expect((await register(email)).status).toBe(201);

    for (const again of [email, email.toUpperCase()]) {
      const response = await register(again);
      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: "USER_ALREADY_EXISTS" });
    }
    expect(await db.user.count({ where: { email: { equals: email, mode: "insensitive" } } })).toBe(1);
  });

  it("answers 409 for an old account saved with capitals (before 2026-11-09)", async () => {
    const lower = newTestEmail();
    const old = lower.toUpperCase();
    madeEmails.push(old);
    await db.user.create({ data: { email: old, password: "not-a-real-hash" } });

    const response = await register(lower);
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: "USER_ALREADY_EXISTS" });
  });
});

describe("AUTH-04 · login", () => {
  it("answers the user and opens the session with a 1-day httpOnly cookie", async () => {
    const user = await createTestUser();
    try {
      // Typed with capitals and spaces: still the same account
      const response = await login(`  ${user.email.toUpperCase()} `, user.password);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ user: { id: user.id, email: user.email, name: null } });

      const cookie = tokenCookie(response.headers);
      expect(cookie).toBeDefined();
      const attributes = cookie!.toLowerCase();
      expect(attributes).toContain("httponly");
      expect(attributes).toContain("secure");
      expect(attributes).toContain("samesite=lax");
      expect(attributes).toContain("path=/");
      expect(attributes).toContain(`max-age=${ONE_DAY_S}`);

      // The cookie opens the session, and the token lasts one day
      const session = cookie!.split(";")[0];
      const me = await api("/api/auth/me", { cookie: session });
      expect(me.status).toBe(200);

      const token = jwt.decode(session.slice("token=".length), { complete: true });
      expect(token?.header.alg).toBe("HS256");
      const payload = token?.payload as jwt.JwtPayload;
      expect(payload.userId).toBe(user.id);
      expect(payload.exp! - payload.iat!).toBe(ONE_DAY_S);
    } finally {
      await deleteTestUser(user);
    }
  });
});

describe("AUTH-05 · wrong login", () => {
  it("answers the same 401 for a wrong password and an unknown email, without a cookie", async () => {
    const user = await createTestUser();
    try {
      const wrongPassword = await login(user.email, "wrong-password-123");
      const unknownEmail = await login(newTestEmail(), user.password);
      // A short password is "wrong", not "too short": login never applies the register rules
      const shortPassword = await login(user.email, "abc");

      for (const response of [wrongPassword, unknownEmail, shortPassword]) {
        expect(response.status).toBe(401);
        expect(response.body).toEqual({ code: "INVALID_CREDENTIALS" });
        expect(tokenCookie(response.headers)).toBeUndefined();
      }
    } finally {
      await deleteTestUser(user);
    }
  });
});

describe("AUTH-09 · the token", () => {
  it("never comes in the login body", async () => {
    const user = await createTestUser();
    try {
      const response = await login(user.email, user.password);
      const token = tokenCookie(response.headers)!.split(";")[0].slice("token=".length);
      expect(JSON.stringify(response.body)).not.toContain(token);
      expect(Object.keys(response.body as object)).toEqual(["user"]);
    } finally {
      await deleteTestUser(user);
    }
  });

  it("answers 401 to a missing, altered, foreign, expired or wrongly signed token", async () => {
    const [user, other] = [await createTestUser(), await createTestUser()];
    try {
      const token = user.cookie.slice("token=".length);
      const [header, , signature] = token.split(".");
      const payload = { userId: user.id, email: user.email };

      const bad: Record<string, string | undefined> = {
        missing: undefined,
        garbage: "token=not-a-jwt",
        // Same signature, payload changed to another user: the classic impersonation attempt
        altered: `token=${header}.${base64url({ ...payload, userId: other.id })}.${signature}`,
        otherSecret: `token=${jwt.sign(payload, "another-secret-with-enough-length")}`,
        // Right secret, but only HS256 is accepted
        hs512: `token=${jwt.sign(payload, testEnv.JWT_SECRET, { algorithm: "HS512" })}`,
        unsigned: `token=${base64url({ alg: "none", typ: "JWT" })}.${base64url(payload)}.`,
        expired: `token=${jwt.sign({ ...payload, exp: Math.floor(Date.now() / 1000) - 60 }, testEnv.JWT_SECRET)}`,
        // Signed right, but userId is not a number
        textUserId: `token=${jwt.sign({ userId: String(user.id) }, testEnv.JWT_SECRET)}`,
      };

      for (const [name, cookie] of Object.entries(bad)) {
        for (const path of ["/api/auth/me", "/api/areas"]) {
          const response = await api(path, { cookie });
          expect({ name, path, status: response.status, body: response.body }).toEqual({
            name,
            path,
            status: 401,
            body: { code: "UNAUTHORIZED" },
          });
        }
      }

      // The control: the real token does open both
      for (const path of ["/api/auth/me", "/api/areas"]) {
        expect((await api(path, { cookie: user.cookie })).status).toBe(200);
      }
    } finally {
      await deleteTestUser(user);
      await deleteTestUser(other);
    }
  });
});
