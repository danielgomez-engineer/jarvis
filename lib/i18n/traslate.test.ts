// JV-2: the texts the UI shows from a code or a template
import { describe, expect, it } from "vitest";
import type { ErrorCode } from "@/lib/errors/codes";
import { es } from "@/lib/i18n/es";
import { translateError, translateFieldError, translateText } from "@/lib/i18n/traslate";

describe("translateError", () => {
  it("gives the text of a known code", () => {
    expect(translateError("TASK_NOT_FOUND")).toBe(es.errors.TASK_NOT_FOUND);
  });

  it('falls back to "Error inesperado" with no code or an unknown one', () => {
    expect(translateError(undefined)).toBe(es.errors.ERROR_UNEXPECTED);
    expect(translateError("SOMETHING_NEW" as ErrorCode)).toBe(es.errors.ERROR_UNEXPECTED);
  });

  // A server answer could carry any string: names every object inherits must not be read as texts
  it("ignores the names every object has, like toString", () => {
    expect(translateError("toString" as ErrorCode)).toBe(es.errors.ERROR_UNEXPECTED);
    expect(translateError("constructor" as ErrorCode)).toBe(es.errors.ERROR_UNEXPECTED);
  });
});

describe("translateText", () => {
  it("fills each {key} with its value, numbers included", () => {
    expect(translateText("Mínimo {min} de {max}", { min: 8, max: 72 })).toBe("Mínimo 8 de 72");
  });

  it("fills a key every time it appears", () => {
    expect(translateText("{x} y {x}", { x: "a" })).toBe("a y a");
  });

  it("leaves the text as it is without values, and keeps a key with no value", () => {
    expect(translateText("Sin cambios")).toBe("Sin cambios");
    expect(translateText("Hola {name}", {})).toBe("Hola {name}");
  });

  // JV-3: the person's text is never read as part of the template
  it("does not fill a {key} that came inside a value", () => {
    expect(translateText("{title} sobre {cell}", { title: "Leer {cell}", cell: "Inglés, mié 9" })).toBe(
      "Leer {cell} sobre Inglés, mié 9",
    );
    expect(translateText("{area}, {day}", { area: "Casa {day}", day: "hoy" })).toBe("Casa {day}, hoy");
  });
});

describe("translateFieldError", () => {
  it("gives the field's message with its limit", () => {
    expect(translateFieldError("TOO_SHORT", { min: 8 })).toBe("Mínimo 8 caracteres");
    expect(translateFieldError("TOO_LONG", { max: 120 })).toBe("Máximo 120 caracteres");
    expect(translateFieldError("REQUIRED")).toBe(es.fieldErrors.REQUIRED);
  });

  it("gives no message when the field has no error", () => {
    expect(translateFieldError(undefined)).toBeUndefined();
  });
});
