import { Task } from "./types";

// JV-1: shared by the desktop lanes and the phone sections, so both show a cell in the same order

// Inside a cell: pending before done (done ones sink to the bottom), then urgent first, then the manual order (spec 4.2)
export function sortForCell(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) => Number(a.completed) - Number(b.completed) || Number(b.urgent) - Number(a.urgent) || a.position - b.position,
  );
}

//=====JV-1 (U2.6.3): REORDER INSIDE A CELL=====
// The tasks that share this task's cell (same area and same day, or both "Sin fecha"), in the order the cell shows them.
// Repeated tasks already carry the visible week's day (placeInWeek / showInWeek), so the day compares as is.
export function cellOf(tasks: Task[], task: Task): Task[] {
  return sortForCell(tasks.filter((other) => other.areaId === task.areaId && other.dueDate === task.dueDate));
}

// Pending urgent → pending → done: a task only moves inside its own group (dragging a normal one above
// an urgent one must not make it urgent, and a done one stays below the pending ones)
export const sameGroup = (a: Task, b: Task) => a.completed === b.completed && a.urgent === b.urgent;

// The cell's new order after putting `task` where `target` is (the drag inside a cell, day 3).
// null = nothing to save: it's the same card, a card of another group, or not in this cell.
export function moveInCell(cell: Task[], task: Task, target: Task): Task[] | null {
  const from = cell.findIndex((other) => other.id === task.id);
  const to = cell.findIndex((other) => other.id === target.id);
  if (from < 0 || to < 0 || from === to || !sameGroup(task, target)) return null;

  const next = [...cell];
  next.splice(from, 1);
  next.splice(to, 0, task);
  return next;
}

// One step up (-1) or down (1): "Subir" / "Bajar" in the menu. The same rule as the drag, with the neighbor as target.
// null = it can't: it is already the first or the last of its group.
export function stepInCell(cell: Task[], task: Task, step: -1 | 1): Task[] | null {
  const neighbor = cell[cell.findIndex((other) => other.id === task.id) + step];
  return neighbor ? moveInCell(cell, task, neighbor) : null;
}

// Overdue = a past day and not done (spec 4.2). Calculated here, never stored.
// A repeated task is never overdue: next week is a new chance, so a missed day doesn't pile up (U2.5.2).
// "YYYY-MM-DD" strings sort like dates, so the oldest overdue task goes first
export function overdueOf(tasks: Task[], today: string): Task[] {
  return tasks
    .filter((task) => task.dueDate !== null && task.dueDate < today && !task.completed && !task.repeatsWeekly)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
}
