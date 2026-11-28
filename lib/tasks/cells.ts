import { prisma } from "@/lib/prisma/prisma";
import { addDays } from "@/lib/dates/week";


//=====JV-1: HELPERS FOR TASKS ON THE BOARD=====

// Fields the UI needs; never userId or timestamps
export const TASK_FIELDS = {
  id: true,
  title: true,
  description: true,
  completed: true,
  dueDate: true,
  urgent: true,
  position: true,
  areaId: true,
  repeatsWeekly: true,
} as const;

// "2026-10-31" → midnight UTC. The column is DATE, so Postgres keeps only the day.
export function toDateOnly(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

// A board cell is area × day (or area × "no date"). A new or moved task goes last.
export async function nextPositionInCell(
  areaId: number,
  dueDate: Date | null,
): Promise<number> {
  // JV-1 (U2.6.3): after the highest position, not the count: a day also shows the repeated tasks that started
  // in earlier weeks (another dueDate), and a deleted task leaves a gap
  const tasks = await prisma.task.findMany({
    where: {
      areaId,
      ...(dueDate === null
        ? { dueDate: null }
        : { OR: [{ repeatsWeekly: false, dueDate }, { repeatsWeekly: true, dueDate: { lte: dueDate } }] }),
    },
    select: { position: true, repeatsWeekly: true, dueDate: true },
  });
  const inCell = tasks.filter((task) => dueDate === null || !task.repeatsWeekly || repeatsOn(task, dueDate));
  return Math.max(-1, ...inCell.map((task) => task.position)) + 1;
}

// The area must exist AND belong to the user; otherwise it's "not found" for them
export async function userOwnsArea(
  userId: number,
  areaId: number,
): Promise<boolean> {
  const area = await prisma.area.findFirst({
    where: { id: areaId, userId },
    select: { id: true },
  });
  return area !== null;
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

  // getUTCDay(): 0 = Sunday … 6 = Saturday → days since Monday
  const daysSinceMonday = (task.dueDate.getUTCDay() + 6) % 7;
  const day = toDateOnly(addDays(weekStart, daysSinceMonday));

  return { ...rest, dueDate: day, completed: completions.some((done) => done.date.getTime() === day.getTime()) };
}

