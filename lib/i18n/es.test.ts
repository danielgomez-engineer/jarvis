// JV-2: every error code must have its Spanish text
import { describe, expect, it } from "vitest";
import { API_ERROR_CODES, UI_ERROR_CODES } from "@/lib/errors/codes";
import { es } from "@/lib/i18n/es";

// tsc does not catch a missing text: translateError falls back to "Error inesperado" without a warning
describe("es.errors", () => {
  const codes = [...Object.values(API_ERROR_CODES), ...Object.values(UI_ERROR_CODES)];

  it.each(codes)("has a text for %s", (code) => {
    expect(Object.hasOwn(es.errors, code)).toBe(true);
    expect(es.errors[code].trim()).not.toBe("");
  });
});

// JV-3: picked by daysSinceMonday (0 = Monday … 6 = Sunday): a missing one would show "movida a undefined"
describe("es.dashboard.board.repeatWeekdays", () => {
  it("has one text per weekday, Monday first", () => {
    const weekdays = es.dashboard.board.repeatWeekdays;

    expect(weekdays).toHaveLength(7);
    expect(weekdays[0]).toBe("los lunes");
    expect(weekdays[6]).toBe("los domingos");
  });
});
