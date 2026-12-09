// JV-2: zod's errors become our field codes, the ones the UI shows under each field (AUTH-03, TASK-02)
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { getFieldErrors } from "./fieldErrors";
import { registerSchema } from "./auth";
import { createTaskSchema, updateTaskSchema } from "./tasks";
import { TASK_TITLE_MAX, USER_EMAIL_MAX, USER_PASSWORD_MAX, USER_PASSWORD_MIN } from "./limits";

// The field codes of an input the schema rejects
function fieldErrorsOf(schema: z.ZodType, input: unknown) {
  const result = schema.safeParse(input);
  if (result.success) throw new Error("The schema accepted the input");
  return getFieldErrors(result.error);
}

describe("getFieldErrors", () => {
  it("gives one code per field", () => {
    expect(fieldErrorsOf(registerSchema, { email: "ana@", password: "corta" })).toEqual({
      email: "INVALID_FORMAT",
      password: "TOO_SHORT",
    });
  });

  // "Completa este campo" reads better than "Mínimo 1 caracteres"
  it("says REQUIRED for an empty text or a missing field", () => {
    expect(fieldErrorsOf(createTaskSchema, { title: "  " })).toEqual({ title: "REQUIRED", areaId: "REQUIRED" });
  });

  it("says TOO_LONG for a text over its limit", () => {
    expect(fieldErrorsOf(createTaskSchema, { title: "a".repeat(TASK_TITLE_MAX + 1), areaId: 1 })).toEqual({
      title: "TOO_LONG",
    });
  });

  // The byte limit comes from a refine (a "custom" error in zod)
  it("says TOO_LONG for a password over its bytes", () => {
    expect(fieldErrorsOf(registerSchema, { email: "ana@example.com", password: "ñ".repeat(USER_PASSWORD_MAX) })).toEqual({
      password: "TOO_LONG",
    });
  });

  // A long address with no "@" breaks two rules (format and length): the field shows only the first one
  it("keeps only the first error of a field", () => {
    expect(fieldErrorsOf(registerSchema, { email: "a".repeat(USER_EMAIL_MAX + 1), password: "a".repeat(USER_PASSWORD_MIN) })).toEqual({
      email: "INVALID_FORMAT",
    });
  });

  // A zod error missing from the table (here "invalid_value") still gives the field a message
  it("says INVALID_FORMAT for any other error", () => {
    expect(fieldErrorsOf(z.object({ theme: z.enum(["light", "dark"]) }), { theme: "blue" })).toEqual({
      theme: "INVALID_FORMAT",
    });
  });

  // The "at least one field" rule of PATCH belongs to no field: the route still answers VALIDATION_ERROR
  it("leaves out errors that are not tied to a field", () => {
    expect(fieldErrorsOf(updateTaskSchema, {})).toEqual({});
  });
});
