// JV-2: the order of a cell, the overdue tasks and the moves inside a cell (ORD-03, TASK-07, REP-03)
import { describe, expect, it } from "vitest";
import { cellOf, moveInCell, overdueOf, sortForCell, stepInCell } from "./sortTasks";
import type { Task } from "./types";

// A pending, normal task with no date in area 1; each test only sets what matters to it
function task(id: number, fields: Partial<Task> = {}): Task {
  return {
    id,
    title: `Task ${id}`,
    description: null,
    completed: false,
    dueDate: null,
    urgent: false,
    position: id,
    areaId: 1,
    repeatsWeekly: false,
    ...fields,
  };
}

const ids = (tasks: Task[] | null) => tasks?.map((t) => t.id) ?? null;

describe("sortForCell", () => {
  it("puts pending urgent first, then pending, then done; each group by its position", () => {
    const tasks = [
      task(1, { completed: true, position: 0 }),
      task(2, { position: 2 }),
      task(3, { urgent: true, position: 5 }),
      task(4, { position: 1 }),
      task(5, { urgent: true, position: 3 }),
      task(6, { completed: true, urgent: true, position: 4 }),
    ];

    expect(ids(sortForCell(tasks))).toEqual([5, 3, 4, 2, 6, 1]);
  });

  it("does not change the list it receives", () => {
    const tasks = [task(1, { position: 2 }), task(2, { position: 1 })];

    sortForCell(tasks);

    expect(ids(tasks)).toEqual([1, 2]);
  });
});

describe("cellOf", () => {
  it("returns only the tasks of the same area and day, in the order the cell shows", () => {
    const monday = "2026-12-07";
    const tasks = [
      task(1, { dueDate: monday, position: 2 }),
      task(2, { dueDate: monday, areaId: 2 }),
      task(3, { dueDate: "2026-12-08" }),
      task(4, { dueDate: monday, position: 1 }),
      task(5),
    ];

    expect(ids(cellOf(tasks, tasks[0]))).toEqual([4, 1]);
  });

  it('groups the tasks with no date as the "Sin fecha" cell', () => {
    const tasks = [task(1), task(2, { dueDate: "2026-12-07" }), task(3)];

    expect(ids(cellOf(tasks, tasks[0]))).toEqual([1, 3]);
  });
});

describe("moveInCell", () => {
  const cell = [task(1), task(2), task(3)];

  it("puts the task where the target is, moving down or up", () => {
    expect(ids(moveInCell(cell, cell[0], cell[2]))).toEqual([2, 3, 1]);
    expect(ids(moveInCell(cell, cell[2], cell[0]))).toEqual([3, 1, 2]);
  });

  it("does not change the cell it receives", () => {
    moveInCell(cell, cell[0], cell[2]);

    expect(ids(cell)).toEqual([1, 2, 3]);
  });

  it("returns null when dropped on itself", () => {
    expect(moveInCell(cell, cell[1], cell[1])).toBeNull();
  });

  it("returns null when the task or the target is not in the cell", () => {
    expect(moveInCell(cell, task(9), cell[0])).toBeNull();
    expect(moveInCell(cell, cell[0], task(9))).toBeNull();
  });

  // ORD-03: dropping a normal task on an urgent one must not put it above the urgent ones
  it("returns null when the target is in another group", () => {
    const mixed = [task(1, { urgent: true }), task(2), task(3, { completed: true })];

    expect(moveInCell(mixed, mixed[1], mixed[0])).toBeNull();
    expect(moveInCell(mixed, mixed[0], mixed[1])).toBeNull();
    expect(moveInCell(mixed, mixed[2], mixed[1])).toBeNull();
  });
});

describe("stepInCell", () => {
  const cell = [task(1, { urgent: true }), task(2), task(3), task(4)];

  it('"Subir" and "Bajar" swap the task with its neighbor', () => {
    expect(ids(stepInCell(cell, cell[2], -1))).toEqual([1, 3, 2, 4]);
    expect(ids(stepInCell(cell, cell[2], 1))).toEqual([1, 2, 4, 3]);
  });

  it("returns null at the edges of the cell", () => {
    expect(stepInCell(cell, cell[0], -1)).toBeNull();
    expect(stepInCell(cell, cell[3], 1)).toBeNull();
  });

  // ORD-03: the first normal task can't climb above the urgent one, nor the urgent one go below it
  it("returns null at the edge of its group", () => {
    expect(stepInCell(cell, cell[1], -1)).toBeNull();
    expect(stepInCell(cell, cell[0], 1)).toBeNull();
  });

  it("returns null for a task that is not in the cell", () => {
    expect(stepInCell(cell, task(9), 1)).toBeNull();
  });
});

// TASK-07: a pending task of a past day also shows in "Hoy"
describe("overdueOf", () => {
  const today = "2026-12-04";

  it("returns the pending tasks of past days, the oldest first", () => {
    const tasks = [task(1, { dueDate: "2026-12-03" }), task(2, { dueDate: "2026-11-20" }), task(3, { dueDate: "2026-12-01" })];

    expect(ids(overdueOf(tasks, today))).toEqual([2, 3, 1]);
  });

  it("leaves out today, future days and tasks with no date", () => {
    const tasks = [task(1, { dueDate: today }), task(2, { dueDate: "2026-12-05" }), task(3)];

    expect(overdueOf(tasks, today)).toEqual([]);
  });

  it("leaves out the done tasks", () => {
    expect(overdueOf([task(1, { dueDate: "2026-12-01", completed: true })], today)).toEqual([]);
  });

  // REP-03: a repeated task is never overdue, the next week is a new chance
  it("leaves out the repeated tasks", () => {
    expect(overdueOf([task(1, { dueDate: "2026-12-01", repeatsWeekly: true })], today)).toEqual([]);
  });

  it("compares days across months and years", () => {
    const tasks = [task(1, { dueDate: "2026-11-30" }), task(2, { dueDate: "2025-12-31" })];

    expect(ids(overdueOf(tasks, "2026-12-01"))).toEqual([2, 1]);
  });
});
