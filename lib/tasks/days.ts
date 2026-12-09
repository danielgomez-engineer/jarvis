import { addDays, daysSinceMonday } from "@/lib/dates/week";

//=====JV-1: THE DAY OF A TASK ON THE SERVER=====
// JV-2: split from cells.ts so the unit tests can load it without Prisma or a database.
// Nothing here may import Prisma: the queries stay in cells.ts.

// "2026-10-31" → midnight UTC. The column is DATE, so Postgres keeps only the day.
export function toDateOnly(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

// The API answers with the same day format it receives: "2026-10-31", not "2026-10-31T00:00:00.000Z".
// That way the UI never builds a Date from it and the time zone can't move the task to another day.
export function serializeTask<T extends { dueDate: Date | null }>(task: T) {
  return {
    ...task,
    dueDate: task.dueDate ? task.dueDate.toISOString().slice(0, 10) : null,
  };
}

// JV-1 (U2.5.1): a repeated task shows up on a day if it falls on its weekday and isn't before its first day (dueDate).
// Shared by the completions route (U2.5.1) and the cell order route (U2.6.3)
export function repeatsOn(task: { repeatsWeekly: boolean; dueDate: Date | null }, day: Date): boolean {
  return (
    task.repeatsWeekly &&
    task.dueDate !== null &&
    day.getTime() >= task.dueDate.getTime() &&
    day.getUTCDay() === task.dueDate.getUTCDay()
  );
}

// JV-1 (U2.5.1): a repeated task seen from one week. Its dueDate (the first day) becomes this week's day
// with the same weekday, and it's done only if that day has a completion. The board then treats it like any task.
export function placeInWeek<
  T extends { repeatsWeekly: boolean; dueDate: Date | null; completed: boolean; completions: { date: Date }[] },
>(task: T, weekStart: string) {
  const { completions, ...rest } = task;
  if (!task.repeatsWeekly || task.dueDate === null) return rest;

  // JV-3: its weekday with the board's one rule (daysSinceMonday), the same one the menu and the toasts use
  const day = toDateOnly(addDays(weekStart, daysSinceMonday(task.dueDate.toISOString().slice(0, 10))));

  return { ...rest, dueDate: day, completed: completions.some((done) => done.date.getTime() === day.getTime()) };
}
