// JV-1: what the board receives from /api/areas and /api/tasks

export type Area = {
  id: number;
  name: string;
  color: number;
  position: number;
};

export type Task = {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
  // "YYYY-MM-DD" or null ("Sin fecha")
  dueDate: string | null;
  urgent: boolean;
  position: number;
  areaId: number;
  // JV-1 (U2.5.1): shows up every week on the weekday of its dueDate
  repeatsWeekly: boolean;
};

// JV-1 (U2.6.1): where a task goes. Only the keys that change: { dueDate }, { areaId } or both (a drag, U2.6.2)
export type TaskMove = {
  dueDate?: string | null;
  areaId?: number;
};

// JV-1 (U2.4.4): the one column the phone shows: "Sin fecha" or a day of the week (0 = Monday … 6 = Sunday).
// An index and not a date, so changing the week keeps the same weekday.
export type DaySlot = "noDate" | number;

// JV-1: what a card can do. The page owns the logic; the cards get it from BoardContext
export type TaskActions = {
  onToggleCompleted: (task: Task) => void;
  onToggleUrgent: (task: Task) => void;
  onToggleRepeat: (task: Task) => void;
  // JV-1 (U2.6.2): `by` says where the move came from; only "Mover a…" moves the keyboard focus with the card
  onMove: (task: Task, move: TaskMove, by?: "menu" | "drag") => void;
  // JV-1 (U2.6.3): one step up (-1) or down (1) inside its cell ("Subir" / "Bajar" in the menu)
  onStep: (task: Task, step: -1 | 1) => void;
  // JV-1 (U2.6.3): save a cell's whole new order (a drag inside the cell). `ordered` = every task of that cell
  onReorder: (task: Task, ordered: Task[]) => void;
  onDelete: (task: Task) => void;
};
