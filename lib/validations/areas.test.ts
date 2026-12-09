// JV-2: what the areas API accepts (AREA-02, AREA-06)
import { describe, expect, it } from "vitest";
import { createAreaSchema, reorderAreasSchema } from "./areas";
import { AREA_COLOR_COUNT, AREA_NAME_MAX, DB_INT_MAX } from "./limits";

describe("createAreaSchema", () => {
  it("accepts a name and trims its spaces", () => {
    expect(createAreaSchema.parse({ name: "  Inglés  " })).toEqual({ name: "Inglés" });
  });

  it(`accepts up to ${AREA_NAME_MAX} characters and rejects one more`, () => {
    expect(createAreaSchema.safeParse({ name: "a".repeat(AREA_NAME_MAX) }).success).toBe(true);
    expect(createAreaSchema.safeParse({ name: "a".repeat(AREA_NAME_MAX + 1) }).success).toBe(false);
  });

  it("rejects an empty name, only spaces or no name", () => {
    expect(createAreaSchema.safeParse({ name: "" }).success).toBe(false);
    expect(createAreaSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(createAreaSchema.safeParse({}).success).toBe(false);
  });

  it(`accepts the colors 1 to ${AREA_COLOR_COUNT}, or none`, () => {
    expect(createAreaSchema.safeParse({ name: "QA", color: 1 }).success).toBe(true);
    expect(createAreaSchema.safeParse({ name: "QA", color: AREA_COLOR_COUNT }).success).toBe(true);
    expect(createAreaSchema.parse({ name: "QA" }).color).toBeUndefined();
  });

  it("rejects a color out of range or not whole", () => {
    expect(createAreaSchema.safeParse({ name: "QA", color: 0 }).success).toBe(false);
    expect(createAreaSchema.safeParse({ name: "QA", color: AREA_COLOR_COUNT + 1 }).success).toBe(false);
    expect(createAreaSchema.safeParse({ name: "QA", color: 1.5 }).success).toBe(false);
  });
});

// Who owns the ids and whether the list is complete is checked in the route (it needs the database)
describe("reorderAreasSchema", () => {
  it("accepts a list of ids", () => {
    expect(reorderAreasSchema.safeParse({ ids: [3, 1, 2] }).success).toBe(true);
  });

  it("rejects an empty list", () => {
    expect(reorderAreasSchema.safeParse({ ids: [] }).success).toBe(false);
  });

  it.each([0, -1, 1.5, DB_INT_MAX + 1, "1"])("rejects the id %s", (id) => {
    expect(reorderAreasSchema.safeParse({ ids: [id] }).success).toBe(false);
  });
});
