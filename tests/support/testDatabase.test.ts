// JV-2 (2.2): the safety brake stops any database that is not a local "*_test" one
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { assertTestDatabase, loadTestEnv } from "./testDatabase";

const LOCAL_TEST = "postgresql://postgres:secret@localhost:5432/jarvis_test?schema=public";

describe("assertTestDatabase", () => {
  it("accepts a local database whose name ends in _test", () => {
    expect(assertTestDatabase(LOCAL_TEST)).toBe(LOCAL_TEST);
    expect(() => assertTestDatabase("postgres://u:p@127.0.0.1/jarvis_test")).not.toThrow();
    expect(() => assertTestDatabase("postgresql://u:p@[::1]:5432/jarvis_test")).not.toThrow();
  });

  it("stops the development database", () => {
    expect(() => assertTestDatabase(LOCAL_TEST.replace("jarvis_test", "jarvis_db"))).toThrow(/"jarvis_db"/);
  });

  it("stops a database that only contains _test somewhere else in its name", () => {
    expect(() => assertTestDatabase(LOCAL_TEST.replace("jarvis_test", "jarvis_test_old"))).toThrow(/must end in "_test"/);
  });

  it("stops a remote database even if its name ends in _test", () => {
    expect(() =>
      assertTestDatabase("postgresql://u:p@ep-cool-name.neon.tech/jarvis_test?sslmode=require"),
    ).toThrow(/must be on localhost/);
  });

  it("stops a missing, invalid or non-PostgreSQL URL", () => {
    expect(() => assertTestDatabase(undefined)).toThrow(/missing/);
    expect(() => assertTestDatabase("")).toThrow(/missing/);
    expect(() => assertTestDatabase("not a url")).toThrow(/not a valid URL/);
    expect(() => assertTestDatabase("mysql://u:p@localhost/jarvis_test")).toThrow(/not a PostgreSQL URL/);
  });

  it("never shows the password in its message", () => {
    expect(() => assertTestDatabase(LOCAL_TEST.replace("jarvis_test", "jarvis_db"))).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("secret") }),
    );
  });
});

describe("loadTestEnv", () => {
  const dir = mkdtempSync(join(tmpdir(), "jarvis-env-"));
  const write = (name: string, text: string) => {
    const file = join(dir, name);
    writeFileSync(file, text);
    return file;
  };

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("reads both variables, with quotes and Windows line breaks", () => {
    const file = write("ok.env", `DATABASE_URL="${LOCAL_TEST}"\r\nJWT_SECRET="abc"\r\n`);
    expect(loadTestEnv(file)).toEqual({ DATABASE_URL: LOCAL_TEST, JWT_SECRET: "abc" });
  });

  it("stops when the file points to another database", () => {
    const file = write("dev.env", `DATABASE_URL=${LOCAL_TEST.replace("jarvis_test", "jarvis_db")}\nJWT_SECRET=abc\n`);
    expect(() => loadTestEnv(file)).toThrow(/"jarvis_db"/);
  });

  it("stops when the file or JWT_SECRET is missing", () => {
    expect(() => loadTestEnv(join(dir, "nope.env"))).toThrow(/not found/);
    expect(() => loadTestEnv(write("nojwt.env", `DATABASE_URL=${LOCAL_TEST}\n`))).toThrow(/JWT_SECRET/);
  });
});
