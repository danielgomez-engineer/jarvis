// JV-2: what register and login accept (AUTH-02, AUTH-03, AUTH-05)
import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth";
import { USER_EMAIL_MAX, USER_NAME_MAX, USER_PASSWORD_MAX, USER_PASSWORD_MIN } from "./limits";

const password = "a".repeat(USER_PASSWORD_MIN);

// An address of exactly `length` characters
const emailOfLength = (length: number) => `${"a".repeat(length - "@example.com".length)}@example.com`;

describe("registerSchema", () => {
  // AUTH-02: "Ana@x.com" and "ana@x.com" are the same account
  it("trims the email and saves it in lowercase", () => {
    expect(registerSchema.parse({ email: "  Ana@Example.COM ", password }).email).toBe("ana@example.com");
  });

  it("rejects an email that is badly written or empty", () => {
    expect(registerSchema.safeParse({ email: "ana@", password }).success).toBe(false);
    expect(registerSchema.safeParse({ email: "ana.example.com", password }).success).toBe(false);
    expect(registerSchema.safeParse({ email: "  ", password }).success).toBe(false);
  });

  it(`accepts an email of up to ${USER_EMAIL_MAX} characters and rejects one more`, () => {
    expect(registerSchema.safeParse({ email: emailOfLength(USER_EMAIL_MAX), password }).success).toBe(true);
    expect(registerSchema.safeParse({ email: emailOfLength(USER_EMAIL_MAX + 1), password }).success).toBe(false);
  });

  it(`needs a password of at least ${USER_PASSWORD_MIN} characters`, () => {
    expect(registerSchema.safeParse({ email: "ana@example.com", password: password.slice(1) }).success).toBe(false);
    expect(registerSchema.safeParse({ email: "ana@example.com", password }).success).toBe(true);
  });

  // bcrypt only reads the first 72 bytes: anything after them would be ignored without a warning
  it(`counts the password's limit in bytes, not characters (${USER_PASSWORD_MAX})`, () => {
    const email = "ana@example.com";
    const half = USER_PASSWORD_MAX / 2;

    expect(registerSchema.safeParse({ email, password: "a".repeat(USER_PASSWORD_MAX) }).success).toBe(true);
    expect(registerSchema.safeParse({ email, password: "a".repeat(USER_PASSWORD_MAX + 1) }).success).toBe(false);
    // "ñ" takes 2 bytes: 36 of them fit, 37 don't, although they are fewer than 72 characters
    expect(registerSchema.safeParse({ email, password: "ñ".repeat(half) }).success).toBe(true);
    expect(registerSchema.safeParse({ email, password: "ñ".repeat(half + 1) }).success).toBe(false);
  });

  it("makes the name optional, trims it and checks its length", () => {
    const base = { email: "ana@example.com", password };

    expect(registerSchema.parse(base).name).toBeUndefined();
    expect(registerSchema.parse({ ...base, name: "  Ana  " }).name).toBe("Ana");
    expect(registerSchema.safeParse({ ...base, name: "   " }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, name: "a".repeat(USER_NAME_MAX + 1) }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  // AUTH-05: a short wrong password must answer "invalid credentials", not "minimum 8"
  it("accepts a password shorter than the register minimum", () => {
    expect(loginSchema.safeParse({ email: "ana@example.com", password: "a" }).success).toBe(true);
  });

  it("rejects an empty password or one over the byte limit", () => {
    expect(loginSchema.safeParse({ email: "ana@example.com", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "ana@example.com", password: "ñ".repeat(USER_PASSWORD_MAX) }).success).toBe(false);
  });

  it("trims the email before checking it", () => {
    expect(loginSchema.parse({ email: " ana@example.com ", password: "a" }).email).toBe("ana@example.com");
  });
});
