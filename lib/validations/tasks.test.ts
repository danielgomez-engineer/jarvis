// JV-2: what the tasks API accepts (TASK-02, ORD-07)
import { describe, expect, it } from "vitest";
import { createTaskSchema, daySchema, reorderTasksSchema, taskWeekQuerySchema, updateTaskSchema } from "./tasks";
import { DB_INT_MAX, TASK_DESCRIPTION_MAX, TASK_TITLE_MAX } from "./limits";

describe("daySchema", () => {
  it('accepts a real day as "YYYY-MM-DD", leap days included', () => {
    expect(daySchema.safeParse("2026-12-05").success).toBe(true);
    expect(daySchema.safeParse("2028-02-29").success).toBe(true);
  });

  it.each(["2026-02-30", "2026-02-29", "2026-13-01", "2026-2-3", "2026-12-05T00:00:00Z", "05/12/2026", ""])(
    'rejects "%s"',
    (day) => {
      expect(daySchema.safeParse(day).success).toBe(false);
    },
  );
});

describe("createTaskSchema", () => {
  it("only needs a title and an area; the title is trimmed", () => {
    expect(createTaskSchema.parse({ title: "  Leer  ", areaId: 1 })).toEqual({ title: "Leer", areaId: 1 });
  });

  // TASK-02
  it(`accepts a title of up to ${TASK_TITLE_MAX} characters, never an empty one`, () => {
    expect(createTaskSchema.safeParse({ title: "a".repeat(TASK_TITLE_MAX), areaId: 1 }).success).toBe(true);
    expect(createTaskSchema.safeParse({ title: "a".repeat(TASK_TITLE_MAX + 1), areaId: 1 }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: "", areaId: 1 }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: "   ", areaId: 1 }).success).toBe(false);
  });

  it(`accepts a note of up to ${TASK_DESCRIPTION_MAX} characters`, () => {
    const task = { title: "Leer", areaId: 1 };

    expect(createTaskSchema.safeParse({ ...task, description: "a".repeat(TASK_DESCRIPTION_MAX) }).success).toBe(true);
    expect(createTaskSchema.safeParse({ ...task, description: "a".repeat(TASK_DESCRIPTION_MAX + 1) }).success).toBe(false);
  });

  it('accepts a day, or null for "Sin fecha"', () => {
    expect(createTaskSchema.parse({ title: "Leer", areaId: 1, dueDate: "2026-12-05" }).dueDate).toBe("2026-12-05");
    expect(createTaskSchema.parse({ title: "Leer", areaId: 1, dueDate: null }).dueDate).toBeNull();
    expect(createTaskSchema.safeParse({ title: "Leer", areaId: 1, dueDate: "2026-02-30" }).success).toBe(false);
  });

  it("needs a valid area id", () => {
    expect(createTaskSchema.safeParse({ title: "Leer" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ title: "Leer", areaId: 0 }).success).toBe(false);
    // A bigger number would make Prisma throw a 500 instead of answering 400
    expect(createTaskSchema.safeParse({ title: "Leer", areaId: DB_INT_MAX + 1 }).success).toBe(false);
  });
});

describe("updateTaskSchema", () => {
  it("accepts a single field", () => {
    expect(updateTaskSchema.parse({ urgent: true })).toEqual({ urgent: true });
    expect(updateTaskSchema.parse({ dueDate: null })).toEqual({ dueDate: null });
  });

  it("rejects an empty change, or one with only unknown fields", () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
    expect(updateTaskSchema.safeParse({ userId: 2 }).success).toBe(false);
  });

  it("never lets the user be changed: unknown fields are dropped", () => {
    expect(updateTaskSchema.parse({ urgent: true, userId: 2 })).toEqual({ urgent: true });
  });

  it("rejects a negative or too big position", () => {
    expect(updateTaskSchema.safeParse({ position: -1 }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ position: DB_INT_MAX + 1 }).success).toBe(false);
  });
});

// ORD-07 is checked in the route (missing, extra, repeated or foreign ids need the database); here, only the shape
describe("reorderTasksSchema", () => {
  it('accepts a cell of a day or of "Sin fecha"', () => {
    expect(reorderTasksSchema.safeParse({ areaId: 1, dueDate: "2026-12-05", ids: [2, 1] }).success).toBe(true);
    expect(reorderTasksSchema.safeParse({ areaId: 1, dueDate: null, ids: [2, 1] }).success).toBe(true);
  });

  // Without dueDate it would be unclear which cell is meant, so null has to be said
  it("needs the day, even when it's null", () => {
    expect(reorderTasksSchema.safeParse({ areaId: 1, ids: [2, 1] }).success).toBe(false);
  });

  it("rejects an empty list or a wrong id", () => {
    expect(reorderTasksSchema.safeParse({ areaId: 1, dueDate: null, ids: [] }).success).toBe(false);
    expect(reorderTasksSchema.safeParse({ areaId: 1, dueDate: null, ids: [0] }).success).toBe(false);
  });
});

describe("taskWeekQuerySchema", () => {
  it("needs weekStart; today is optional", () => {
    expect(taskWeekQuerySchema.safeParse({ weekStart: "2026-11-30" }).success).toBe(true);
    expect(taskWeekQuerySchema.safeParse({ weekStart: "2026-11-30", today: "2026-12-05" }).success).toBe(true);
  });

  // The route reads the URL with searchParams.get(), which gives null for a missing parameter
  it("rejects a missing or wrong weekStart", () => {
    expect(taskWeekQuerySchema.safeParse({ weekStart: null }).success).toBe(false);
    expect(taskWeekQuerySchema.safeParse({ weekStart: "hoy" }).success).toBe(false);
  });
});
