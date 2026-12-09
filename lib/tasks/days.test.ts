// JV-2: the day of a task on the server, and where a repeated task falls in each week (REP-01, REP-02, REP-06)
import { afterEach, describe, expect, it } from "vitest";
import { placeInWeek, repeatsOn, serializeTask, toDateOnly } from "@/lib/tasks/days";

// 2026-11-01 is a Sunday, 2026-11-04 a Wednesday and 2026-12-07 a Monday
const day = (value: string) => toDateOnly(value);

const originalTimeZone = process.env.TZ;

afterEach(() => {
  if (originalTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimeZone;
});

describe("toDateOnly", () => {
  it("is midnight UTC of that day, whatever the time zone", () => {
    process.env.TZ = "America/Bogota";

    expect(toDateOnly("2026-10-31").toISOString()).toBe("2026-10-31T00:00:00.000Z");
  });
});

describe("serializeTask", () => {
  it('answers the day as "YYYY-MM-DD" and keeps the other fields', () => {
    expect(serializeTask({ id: 7, title: "Leer", dueDate: day("2026-10-31") })).toEqual({
      id: 7,
      title: "Leer",
      dueDate: "2026-10-31",
    });
  });

  it("keeps a task with no date as null", () => {
    expect(serializeTask({ id: 7, dueDate: null }).dueDate).toBeNull();
  });

  // In Colombia (UTC−5) the same instant is still the day before: the answer must not depend on it
  it("does not move the day in a time zone behind UTC", () => {
    process.env.TZ = "America/Bogota";

    expect(serializeTask({ dueDate: day("2026-11-01") }).dueDate).toBe("2026-11-01");
  });
});

// REP-06 starts here: the completions route answers 400 when this is false
describe("repeatsOn", () => {
  const wednesday = { repeatsWeekly: true, dueDate: day("2026-11-04") };

  it("is true on its first day and on the same weekday of later weeks, across the year", () => {
    expect(repeatsOn(wednesday, day("2026-11-04"))).toBe(true);
    expect(repeatsOn(wednesday, day("2026-11-11"))).toBe(true);
    expect(repeatsOn(wednesday, day("2027-01-06"))).toBe(true);
  });

  it("is false on another weekday", () => {
    expect(repeatsOn(wednesday, day("2026-11-05"))).toBe(false);
  });

  it("is false before its first day", () => {
    expect(repeatsOn(wednesday, day("2026-10-28"))).toBe(false);
  });

  it("is false for a task that doesn't repeat, or has no date", () => {
    expect(repeatsOn({ repeatsWeekly: false, dueDate: day("2026-11-04") }, day("2026-11-04"))).toBe(false);
    expect(repeatsOn({ repeatsWeekly: true, dueDate: null }, day("2026-11-04"))).toBe(false);
  });

  it("works with a Sunday, which is day 0 for JavaScript", () => {
    expect(repeatsOn({ repeatsWeekly: true, dueDate: day("2026-11-01") }, day("2026-11-08"))).toBe(true);
  });
});

describe("placeInWeek", () => {
  const repeated = (fields: { dueDate?: Date | null; completed?: boolean; completions?: { date: Date }[] } = {}) => ({
    id: 1,
    repeatsWeekly: true,
    dueDate: day("2026-11-04"),
    completed: false,
    completions: [],
    ...fields,
  });

  // REP-01: one row in the database, shown in every later week on its weekday
  it("moves a repeated task to the same weekday of the week shown", () => {
    expect(placeInWeek(repeated(), "2026-12-07").dueDate).toEqual(day("2026-12-09"));
  });

  it("puts a task that started on a Sunday at the end of the week", () => {
    expect(placeInWeek(repeated({ dueDate: day("2026-11-01") }), "2026-12-07").dueDate).toEqual(day("2026-12-13"));
  });

  // REP-02: done this week, pending the next one
  it("is done only if that week's day has a completion", () => {
    const doneThisWeek = repeated({ completions: [{ date: day("2026-12-09") }] });
    const doneTheFirstWeek = repeated({ completions: [{ date: day("2026-11-04") }] });

    expect(placeInWeek(doneThisWeek, "2026-12-07").completed).toBe(true);
    expect(placeInWeek(doneTheFirstWeek, "2026-12-07").completed).toBe(false);
  });

  it("ignores the completed column of a repeated task", () => {
    expect(placeInWeek(repeated({ completed: true }), "2026-12-07").completed).toBe(false);
  });

  it("never sends the completions to the board", () => {
    expect(placeInWeek(repeated(), "2026-12-07")).not.toHaveProperty("completions");
  });

  it("leaves a task that doesn't repeat as it is, without its completions", () => {
    const once = { id: 2, repeatsWeekly: false, dueDate: day("2026-11-04"), completed: true, completions: [] };

    expect(placeInWeek(once, "2026-12-07")).toEqual({
      id: 2,
      repeatsWeekly: false,
      dueDate: day("2026-11-04"),
      completed: true,
    });
  });

  it("leaves a repeated task with no date as it is", () => {
    expect(placeInWeek(repeated({ dueDate: null }), "2026-12-07").dueDate).toBeNull();
  });

  it("does not change the task it receives", () => {
    const task = repeated();

    placeInWeek(task, "2026-12-07");

    expect(task.dueDate).toEqual(day("2026-11-04"));
    expect(task.completions).toEqual([]);
  });
});
