import { useEffect, useState } from "react";
import {
  Active,
  CollisionDetection,
  DndContext,
  DndContextProps,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  MeasuringStrategy,
  MouseSensor,
  Over,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { es } from "@/lib/i18n/es";
import { translateText } from "@/lib/i18n/traslate";
import { formatDayLabel, weekDays } from "@/lib/dates/week";
import AreaLane from "./AreaLane";
import { useBoard } from "./BoardContext";
import { DragData, dragDataOf, dropCellOf, moveFor } from "./dragAndDrop";
import { cellOf, moveInCell, sameGroup } from "./sortTasks";
import { TaskCardPreview } from "./TaskCard";
import { Area, Task } from "./types";

type BoardGridProps = {
  areas: Area[];
  tasks: Task[];
  weekStart: string;
  today: string;
  onAddTask: (areaId: number) => void;
};

// The 2px bottom border is always there (transparent) so "Hoy" can turn it cyan without moving anything
const COLUMN_HEADER = "border-b-2 px-1.5 pb-1 text-xs font-medium uppercase tracking-wide tabular-nums";

// JV-1 (U2.6.2): the drag starts once the mouse moves 5px, so a plain click on a card is still a click
const MOUSE_OPTIONS = { activationConstraint: { distance: 5 } };

// JV-1 (U2.6.2): below ~1150px the board scrolls sideways inside its box, and dnd-kit scrolls it on its own
// when the card nears an edge. The cells are measured again as it scrolls, so the one under the mouse stays right.
const MEASURING = { droppable: { strategy: MeasuringStrategy.Always } };

// JV-1 (U2.6.2): the target is the cell under the mouse. A repeated task always needs a day,
// so "Sin fecha" never takes it (same rule as the menu and the API)
// JV-1 (U2.6.3): inside its own cell, the target is the closest card of its same group instead: that's the place
// it would take. Cards of another group are never a target (a normal card dropped among urgent ones stays normal).
const cellUnderMouse: CollisionDetection = (args) => {
  const drag = dragDataOf(args.active);
  const cells = args.droppableContainers.filter((container) => {
    const cell = dropCellOf(container);
    return cell !== undefined && !(drag?.task.repeatsWeekly && cell.dueDate === null);
  });
  const hits = pointerWithin({ ...args, droppableContainers: cells });

  if (drag && !drag.showOverdue && hits[0]?.id === drag.fromCell) {
    const sameGroupCards = args.droppableContainers.filter((container) => {
      const card = dragDataOf(container);
      return card !== undefined && card.fromCell === drag.fromCell && sameGroup(card.task, drag.task);
    });
    const closest = closestCenter({ ...args, droppableContainers: sameGroupCards });
    // Alone in its group: the cell itself, where dropping changes nothing
    if (closest.length > 0) return closest;
  }

  return hits;
};

const titleOf = (active: Active) => dragDataOf(active)?.task.title ?? "";

// JV-1 (U2.6.3): "puesto 2 de 4" while a card is over a card of its own cell (dnd-kit's sortable data)
const placeOf = (over: Over) => {
  const sortable = over.data.current?.sortable as { index: number; items: unknown[] } | undefined;
  return sortable ? { position: sortable.index + 1, total: sortable.items.length } : undefined;
};

// JV-1 (U2.6.2): what a screen reader hears while dragging, in Spanish (dnd-kit's defaults are in English)
const DRAG_ACCESSIBILITY: DndContextProps["accessibility"] = {
  // Never read (cards don't get dnd-kit's attributes, see TaskCard); set so no English text lands in the page
  screenReaderInstructions: { draggable: es.dashboard.board.dragInstructions },
  announcements: {
    onDragStart: ({ active }) => translateText(es.dashboard.board.dragStart, { title: titleOf(active) }),
    // Only over a cell: the gaps between cells would announce "outside" at every step
    onDragOver: ({ active, over }) => {
      const place = over ? placeOf(over) : undefined;
      if (place) return translateText(es.dashboard.board.dragOverPlace, { title: titleOf(active), ...place });

      const cell = dropCellOf(over);
      return cell ? translateText(es.dashboard.board.dragOver, { title: titleOf(active), cell: cell.label }) : undefined;
    },
    onDragEnd: ({ active, over }) => {
      const place = over ? placeOf(over) : undefined;
      if (place) return translateText(es.dashboard.board.dragDroppedPlace, { title: titleOf(active), position: place.position });

      const cell = dropCellOf(over);
      return cell
        ? translateText(es.dashboard.board.dragDropped, { title: titleOf(active), cell: cell.label })
        : translateText(es.dashboard.board.dragCancel, { title: titleOf(active) });
    },
    onDragCancel: ({ active }) => translateText(es.dashboard.board.dragCancel, { title: titleOf(active) }),
  },
};

//=====JV-1: THE WEEKLY BOARD: one lane per area × ("Sin fecha" + Monday…Sunday)=====
export default function BoardGrid({ areas, tasks, weekStart, today, onAddTask }: BoardGridProps) {
  const { taskActions } = useBoard();
  const days = weekDays(weekStart);
  // JV-1 (U2.6.2): mouse only. The phone shows PhoneBoard instead, and the keyboard moves cards with "Mover a…"
  const sensors = useSensors(useSensor(MouseSensor, MOUSE_OPTIONS));
  // The card being dragged, drawn floating under the mouse
  const [dragged, setDragged] = useState<DragData | null>(null);

  const handleDragStart = ({ active }: DragStartEvent) => setDragged(dragDataOf(active) ?? null);

  // JV-1 (U2.6.2): dropping a card on a cell is the same move as "Mover a…" (page.tsx):
  // optimistic, with "Deshacer", and back to its place with a toast if the server says no
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDragged(null);

    const drag = dragDataOf(active);
    // Dropped outside the cells
    if (!drag || !over) return;

    // JV-1 (U2.6.3): dropped on a card of its own cell (cellUnderMouse only gives those) = a new order for that cell
    const target = dragDataOf(over);
    if (target) {
      const ordered = moveInCell(cellOf(tasks, drag.task), drag.task, target.task);
      if (ordered) taskActions.onReorder(drag.task, ordered);
      return;
    }

    const cell = dropCellOf(over);
    const move = cell ? moveFor(drag, String(over.id), cell) : null;
    if (move) taskActions.onMove(drag.task, move, "drag");
  };

  // JV-1 (U2.6.2): while a card is dragged, the whole page shows the closed hand (app/globals.css).
  // The floating copy is inert, so the cursor would otherwise come from whatever is under it.
  useEffect(() => {
    if (!dragged) return;

    const root = document.documentElement;
    root.setAttribute("data-dragging", "");
    return () => root.removeAttribute("data-dragging");
  }, [dragged]);

  return (
    <DndContext
      // Always the same sensors: dnd-kit sets them up in an effect that breaks if their number changes.
      // While another week loads, each card is disabled instead (BoardContext's dragDisabled, TaskCard)
      sensors={sensors}
      collisionDetection={cellUnderMouse}
      measuring={MEASURING}
      accessibility={DRAG_ACCESSIBILITY}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setDragged(null)}
    >
      {/* The board scrolls sideways inside its box, never the whole page. Below 640px the page shows PhoneBoard instead. */}
      <div className="overflow-x-auto pb-2">
        {/* "Sin fecha" is the inbox, so it gets more room than a single day */}
        <div className="grid min-w-[72rem] grid-cols-[10rem_minmax(0,1.4fr)_repeat(7,minmax(0,1fr))] gap-1.5">
          {/* Header row: empty corner + column names */}
          <div />
          <div className={`${COLUMN_HEADER} border-transparent text-foreground-secondary`}>{es.dashboard.board.noDate}</div>
          {days.map((day) => (
            // Today: the one cyan line of the column, once on its header instead of on every lane
            <div key={day} className={`${COLUMN_HEADER} ${day === today ? "border-accent text-accent-strong" : "border-transparent text-foreground-secondary"}`}>
              {formatDayLabel(day)}
              {day === today && ` · ${es.dashboard.board.todaySuffix}`}
            </div>
          ))}

          {areas.map((area) => (
            <AreaLane key={area.id} area={area} tasks={tasks.filter((task) => task.areaId === area.id)} days={days} today={today} onAddTask={onAddTask} />
          ))}
        </div>
      </div>

      {/* JV-1 (U2.6.2): no drop animation, on purpose: when the mouse is released the card is already drawn in its
          new cell (optimistic), so a flight there would show it twice. It also leaves nothing to reduce for reduced motion. */}
      <DragOverlay dropAnimation={null}>
        {dragged && <TaskCardPreview task={dragged.task} showOverdue={dragged.showOverdue} />}
      </DragOverlay>
    </DndContext>
  );
}
