import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { es } from "@/lib/i18n/es";
import { translateText } from "@/lib/i18n/traslate";
import { DropCell, cardId, cellId, dragDataOf, moveFor } from "./dragAndDrop";
import TaskCard, { DraggableTaskCard } from "./TaskCard";
import { Task } from "./types";

type BoardCellProps = {
  // Already sorted: pending first, done at the bottom
  tasks: Task[];
  // Only the "Hoy" cell has them: pending tasks from past days, shown on top
  overdueTasks?: Task[];
  isToday: boolean;
  // Read by screen readers, e.g. "Inglés, mié 28"
  label: string;
  // JV-1: in "Sin fecha" the done tasks fold away. A day keeps them: they are that day's record,
  // but the inbox would only grow, week after week.
  foldDone?: boolean;
  // JV-1 (U2.6.2): desktop only, set by DroppableCell: this cell takes dropped cards and its cards can be dragged
  dropId?: string;
  dropRef?: (element: HTMLElement | null) => void;
  // A dragged card is over this cell and dropping it here would move it
  dropTarget?: boolean;
};

//=====JV-1: ONE CELL = ONE AREA × ONE DAY (or × "Sin fecha")=====
export default function BoardCell({ tasks, overdueTasks = [], isToday, label, foldDone = false, dropId, dropRef, dropTarget = false }: BoardCellProps) {
  const [showDone, setShowDone] = useState(false);

  const pendingTasks = foldDone ? tasks.filter((task) => !task.completed) : tasks;
  const doneTasks = foldDone ? tasks.filter((task) => task.completed) : [];
  const listed = [...pendingTasks, ...(showDone ? doneTasks : [])];

  // "overdue-" prefix: the same task can also be in its own day, so the keys must differ.
  // JV-1 (U2.6.2): on desktop every card can be dragged out of this cell; the phone keeps plain cards.
  const card = (task: Task, overdue: boolean) => {
    const key = overdue ? `overdue-${task.id}` : String(task.id);
    return dropId ? (
      <DraggableTaskCard key={key} task={task} showOverdue={overdue} fromCell={dropId} />
    ) : (
      <TaskCard key={key} task={task} showOverdue={overdue} />
    );
  };

  return (
    <div
      ref={dropRef}
      aria-label={label}
      role="group"
      // "Hoy" is only the soft background here; its cyan line lives once, on the column header (BoardGrid).
      // Fixed height only on desktop, where empty cells keep the grid even; the phone only draws cells with tasks.
      // JV-1 (U2.6.2): the drop target gets an accent outline drawn inside the cell, so nothing moves (ESTILOS §4.D)
      className={`space-y-1 sm:min-h-16 rounded-panel p-1.5 ${isToday ? "bg-accent-soft" : "bg-surface-sunken"} ${dropTarget ? "outline-2 -outline-offset-2 outline-accent" : ""}`}
    >
      {/* An empty cell stays empty: a "Nada para hoy" in every lane was noise (the phone shows it once per day, PhoneBoard) */}
      {(overdueTasks.length > 0 || listed.length > 0) && (
        <ul className="space-y-1">
          {overdueTasks.map((task) => card(task, true))}
          {/* JV-1 (U2.6.3): desktop only, the cell's own cards can be put in another order (the overdue copies can't) */}
          {dropId ? (
            <SortableContext items={listed.map((task) => cardId(task.id, false))} strategy={verticalListSortingStrategy}>
              {listed.map((task) => card(task, false))}
            </SortableContext>
          ) : (
            listed.map((task) => card(task, false))
          )}
        </ul>
      )}

      {doneTasks.length > 0 && (
        <button
          type="button"
          aria-expanded={showDone}
          onClick={() => setShowDone((current) => !current)}
          // JV-1 (U2.7.1): main text color: the secondary one only reached 4.39:1 on the sunken cell (needs 4.5:1).
          // The chevron keeps the secondary color, so the toggle still reads as a quiet control
          className="flex items-center gap-1 rounded-control px-1 py-0.5 text-xs max-sm:min-h-11 text-foreground transition-colors duration-150 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        >
          <ChevronDownIcon
            aria-hidden="true"
            className={`size-3.5 text-foreground-secondary transition-transform duration-150 motion-reduce:transition-none ${showDone ? "rotate-180" : ""}`}
          />
          {showDone
            ? es.dashboard.board.hideDone
            : doneTasks.length === 1
              ? es.dashboard.board.showDoneOne
              : translateText(es.dashboard.board.showDoneMany, { count: doneTasks.length })}
        </button>
      )}
    </div>
  );
}

type DroppableCellProps = Omit<BoardCellProps, "dropId" | "dropRef" | "dropTarget"> & {
  areaId: number;
  // null = "Sin fecha"
  dueDate: string | null;
};

//=====JV-1 (U2.6.2): A DESKTOP CELL THAT TAKES DROPPED CARDS=====
// A wrapper, so the phone (which also draws BoardCell) never touches dnd-kit
export function DroppableCell({ areaId, dueDate, ...cellProps }: DroppableCellProps) {
  const id = cellId(areaId, dueDate);
  const data: DropCell = { areaId, dueDate, label: cellProps.label };
  const { setNodeRef, isOver, active } = useDroppable({ id, data });
  const drag = active ? dragDataOf(active) : undefined;
  // Lights up only where dropping would change something: never the cell the card came from
  const dropTarget = isOver && drag !== undefined && moveFor(drag, id, data) !== null;

  return <BoardCell {...cellProps} dropId={id} dropRef={setNodeRef} dropTarget={dropTarget} />;
}
