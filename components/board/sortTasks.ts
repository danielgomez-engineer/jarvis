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
const sameGroup = (a: Task, b: Task) => a.completed === b.completed && a.urgent === b.urgent;

// The cell's new order after moving `task` one step up (-1) or down (1) inside its group.
// null = it can't: it is already the first or the last of its group.
export function stepInCell(cell: Task[], task: Task, step: -1 | 1): Task[] | null {
  const index = cell.findIndex((other) => other.id === task.id);
  const neighbor = cell[index + step];
  if (index < 0 || !neighbor || !sameGroup(task, neighbor)) return null;

  const next = [...cell];
  next[index] = neighbor;
  next[index + step] = task;
  return next;
}

// Overdue = a past day and not done (spec 4.2). Calculated here, never stored.
// A repeated task is never overdue: next week is a new chance, so a missed day doesn't pile up (U2.5.2).
// "YYYY-MM-DD" strings sort like dates, so the oldest overdue task goes first
export function overdueOf(tasks: Task[], today: string): Task[] {
  return tasks
    .filter((task) => task.dueDate !== null && task.dueDate < today && !task.completed && !task.repeatsWeekly)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""));
}
