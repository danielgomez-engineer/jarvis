"use client";

import { useEffect, useState } from "react";
import {
  Active,
  CollisionDetection,
  DndContext,
  DndContextProps,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  MouseSensor,
  Over,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { es } from "@/lib/i18n/es";
import { translateText } from "@/lib/i18n/traslate";
import { useIsPhone } from "@/lib/ui/useIsPhone";
import { AREA_NAME_MAX } from "@/lib/validations/limits";
import AreaDot from "./AreaDot";
import AreaOrderMenu from "./AreaOrderMenu";
import { Area } from "./types";

type AreaSelectorProps = {
  areas: Area[];
  // null = every area is visible
  selectedAreaId: number | null;
  onSelect: (areaId: number | null) => void;
  // Resolves true when the area was created, so the field can close
  onCreateArea: (name: string) => Promise<boolean>;
  // JV-1 (U2.6.3): the areas in their new order
  onReorder: (ordered: Area[]) => void;
  // True while another week loads: no chip can be dragged and "Ordenar" waits
  reorderDisabled: boolean;
};

// Phone: 44px tall so a chip is easy to hit with a thumb (ESTILOS §3.3)
const CHIP = "flex shrink-0 items-center gap-2 border-b-2 px-1 py-2 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent max-sm:min-h-11";
const CHIP_ACTIVE = "border-accent text-foreground";
const CHIP_INACTIVE = "border-transparent text-foreground-secondary hover:text-foreground";
const TEXT_BUTTON =
  "shrink-0 rounded-control px-2 py-1 text-sm max-sm:min-h-11 text-foreground-secondary transition-colors duration-150 hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

// JV-1 (U2.6.3): like the task cards (BoardGrid): mouse only, and only after 5px, so a click still picks the filter.
// The phone reorders with "Ordenar" (AreaOrderMenu)
const MOUSE_OPTIONS = { activationConstraint: { distance: 5 } };
// Released away from the row of chips = cancelled (closestCenter alone always finds one, however far the mouse is)
const ROW_MARGIN = 24;
const chipNearMouse: CollisionDetection = (args) => {
  const y = args.pointerCoordinates?.y;
  const nearRow =
    y !== undefined &&
    [...args.droppableRects.values()].some((rect) => y >= rect.top - ROW_MARGIN && y <= rect.bottom + ROW_MARGIN);
  return nearRow ? closestCenter(args) : [];
};
// While a chip floats under the mouse, its place stays as a dashed outline of the same size (ESTILOS §4.C).
// Drawn inside the chip: the row scrolls sideways, so anything outside it is cut off (the focus ring of CHIP too)
const CHIP_HOLE = "rounded-control outline-1 -outline-offset-1 outline-dashed outline-line-strong text-transparent *:invisible";
// 150ms like the task cards (TaskCard); with reduced motion the chips jump instead
const SORT_TRANSITION = { duration: 150, easing: "ease" };
const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// JV-1 (U2.6.3): what a screen reader hears while dragging a chip, in Spanish (dnd-kit's defaults are in English)
const nameOf = (item: Active | Over) => (item.data.current as { name?: string } | undefined)?.name ?? "";
const positionOf = (over: Over) => {
  const sortable = over.data.current?.sortable as { index: number; items: unknown[] } | undefined;
  return sortable ? { position: sortable.index + 1, total: sortable.items.length } : undefined;
};
const DRAG_ACCESSIBILITY: DndContextProps["accessibility"] = {
  screenReaderInstructions: { draggable: es.dashboard.areas.orderHint },
  announcements: {
    onDragStart: ({ active }) => translateText(es.dashboard.areas.dragStart, { name: nameOf(active) }),
    onDragOver: ({ active, over }) => {
      const place = over ? positionOf(over) : undefined;
      return place ? translateText(es.dashboard.areas.place, { name: nameOf(active), ...place }) : undefined;
    },
    onDragEnd: ({ active, over }) => {
      const place = over ? positionOf(over) : undefined;
      return place
        ? translateText(es.dashboard.areas.dropped, { name: nameOf(active), position: place.position })
        : translateText(es.dashboard.areas.dragCancel, { name: nameOf(active) });
    },
    onDragCancel: ({ active }) => translateText(es.dashboard.areas.dragCancel, { name: nameOf(active) }),
  },
};

//=====JV-1: AREA SELECTOR (works as a filter, ESTILOS §4.E)=====
export default function AreaSelector({ areas, selectedAreaId, onSelect, onCreateArea, onReorder, reorderDisabled }: AreaSelectorProps) {
  const isPhone = useIsPhone();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  // JV-1 (U2.6.3): the chip being dragged, drawn floating under the mouse
  const [dragged, setDragged] = useState<Area | null>(null);
  const sensors = useSensors(useSensor(MouseSensor, MOUSE_OPTIONS));

  const closeForm = () => {
    setAdding(false);
    setName("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    const created = await onCreateArea(name);
    setSaving(false);

    if (created) closeForm();
  };

  const handleDragStart = ({ active }: DragStartEvent) => setDragged(areas.find((area) => area.id === active.id) ?? null);

  // JV-1 (U2.6.3): dropped on another chip = this area takes that place
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDragged(null);
    if (!over || over.id === active.id) return;

    const from = areas.findIndex((area) => area.id === active.id);
    const to = areas.findIndex((area) => area.id === over.id);
    if (from >= 0 && to >= 0) onReorder(arrayMove(areas, from, to));
  };

  // Same closed hand on the whole page as when dragging a card (app/globals.css). It also turns the board's
  // shortcuts off meanwhile (page.tsx reads data-dragging)
  useEffect(() => {
    if (!dragged) return;

    const root = document.documentElement;
    root.setAttribute("data-dragging", "");
    return () => root.removeAttribute("data-dragging");
  }, [dragged]);

  const chipClass = (selected: boolean) => `${CHIP} ${selected ? CHIP_ACTIVE : CHIP_INACTIVE}`;

  return (
    <nav aria-label={es.dashboard.areas.selectorLabel} className="flex items-center gap-4 overflow-x-auto">
      <button type="button" aria-pressed={selectedAreaId === null} onClick={() => onSelect(null)} className={chipClass(selectedAreaId === null)}>
        {es.dashboard.areas.all}
      </button>

      <DndContext
        sensors={sensors}
        collisionDetection={chipNearMouse}
        accessibility={DRAG_ACCESSIBILITY}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDragged(null)}
      >
        <SortableContext items={areas.map((area) => area.id)} strategy={horizontalListSortingStrategy}>
          {areas.map((area) => (
            <SortableChip
              key={area.id}
              area={area}
              className={chipClass(selectedAreaId === area.id)}
              selected={selectedAreaId === area.id}
              disabled={reorderDisabled}
              onSelect={onSelect}
            />
          ))}
        </SortableContext>

        {/* No drop animation, like the cards: when the mouse is released the chip is already in its new place */}
        <DragOverlay dropAnimation={null}>
          {dragged && (
            <span className={`${chipClass(selectedAreaId === dragged.id)} w-max rounded-control bg-surface px-2 shadow-float`}>
              <AreaDot color={dragged.color} />
              {dragged.name}
            </span>
          )}
        </DragOverlay>
      </DndContext>

      {adding ? (
        <form onSubmit={handleSubmit} className="shrink-0">
          <label htmlFor="new-area-name" className="sr-only">
            {es.dashboard.areas.nameLabel}
          </label>
          <input
            id="new-area-name"
            autoFocus
            value={name}
            maxLength={AREA_NAME_MAX}
            disabled={saving}
            placeholder={es.dashboard.areas.namePlaceholder}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && closeForm()}
            onBlur={() => !name.trim() && closeForm()}
            className="w-40 rounded-control border border-line-strong max-sm:min-h-11 bg-surface px-2 py-1 text-base sm:text-sm text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:bg-surface-sunken disabled:text-foreground-muted"
          />
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={TEXT_BUTTON}>
          {es.dashboard.areas.add}
        </button>
      )}

      {/* JV-1 (U2.6.3): phone only (Daniel, 2026-11-28): with a mouse the chips are dragged. One area = nothing to order */}
      {isPhone && areas.length > 1 && <AreaOrderMenu areas={areas} onReorder={onReorder} disabled={reorderDisabled} className={TEXT_BUTTON} />}
    </nav>
  );
}

type SortableChipProps = {
  area: Area;
  className: string;
  selected: boolean;
  disabled: boolean;
  onSelect: (areaId: number) => void;
};

//=====JV-1 (U2.6.3): AN AREA CHIP: a click filters by it; dragged with the mouse, it changes place=====
// Only one of dnd-kit's attributes: aria-describedby, so a screen reader hears the hint (orderHint). The rest
// (role, tabIndex…) would turn the filter into another kind of control
function SortableChip({ area, className, selected, disabled, onSelect }: SortableChipProps) {
  const { setNodeRef, attributes, listeners, isDragging, transform, transition } = useSortable({
    id: area.id,
    data: { name: area.name },
    disabled,
    transition: prefersReducedMotion() ? null : SORT_TRANSITION,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      aria-pressed={selected}
      aria-describedby={attributes["aria-describedby"]}
      onClick={() => onSelect(area.id)}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${className} ${disabled ? "" : "cursor-grab"} ${isDragging ? CHIP_HOLE : ""}`}
    >
      <AreaDot color={area.color} />
      {area.name}
    </button>
  );
}
