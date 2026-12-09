import { prisma } from "@/lib/prisma/prisma";
import { repeatsOn } from "@/lib/tasks/days";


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

// JV-3: the position of a task that enters a cell: last there. A repeated task enters a cell in EVERY week
// (its weekday) with one position for all of them, so it goes after every task of its area: last in all those
// cells, whatever week is on screen, and without the client having to send the day it sees.
export async function nextPosition(areaId: number, dueDate: Date | null, repeats: boolean): Promise<number> {
  if (!repeats) return nextPositionInCell(areaId, dueDate);

  const { _max } = await prisma.task.aggregate({ where: { areaId }, _max: { position: true } });
  return (_max.position ?? -1) + 1;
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
