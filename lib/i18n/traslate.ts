import { ErrorCode, FieldErrorCode } from "../errors/codes";
import { es } from "./es";

export const translateError = (error: ErrorCode | undefined): string => {
  if(!error) {
    return es.errors.ERROR_UNEXPECTED;
  }
  if (Object.hasOwn(es.errors, error)) {
    return es.errors[error];
  }

  return es.errors.ERROR_UNEXPECTED;
};

type TranslationParams = Record<string, string | number>;

// JV-3: one pass over the template. Filling one key at a time also filled keys INSIDE a value already put in:
// a task called "Leer {cell}" was announced as "Leer Inglés, mié 9 sobre Inglés, mié 9"
export const translateText = (
  template: string,
  params: TranslationParams = {},
): string =>
  template.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(params, key) ? String(params[key]) : placeholder,
  );

// Field codes are translated with the field's limits,
// e.g. TOO_SHORT + { min: 8 } → "Mínimo 8 caracteres". No code → no message.
export const translateFieldError = (
  code: FieldErrorCode | undefined,
  limits: TranslationParams = {},
): string | undefined => {
  if (!code) {
    return undefined;
  }

  return translateText(es.fieldErrors[code], limits);
};
