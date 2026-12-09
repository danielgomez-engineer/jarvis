"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CalendarDaysIcon,
  ChevronRightIcon,
  EllipsisHorizontalIcon,
  ExclamationCircleIcon,
  InboxIcon,
  SunIcon,
  TagIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { es } from "@/lib/i18n/es";
import { translateText } from "@/lib/i18n/traslate";
import { addDays, daysSinceMonday } from "@/lib/dates/week";
import AreaDot from "./AreaDot";
import { useBoard } from "./BoardContext";
import { MENU_ITEM, MENU_PANEL, MENU_SECTION_LABEL, MENU_SEPARATOR, keepTabInside, menuItems, placeMenu } from "./menu";
import { cellOf, stepInCell } from "./sortTasks";
import { Task } from "./types";

// What the card can ask the menu to do (the "m" shortcut opens it)
export type TaskMenuHandle = { open: () => void };

type TaskMenuProps = {
  task: Task;
  ref?: React.Ref<TaskMenuHandle>;
  // JV-1 (U2.6.3): false on the overdue copy in "Hoy": its place in the order belongs to its own day's cell
  reorderable?: boolean;
};

type View = "main" | "pickDay" | "pickArea";


//=====JV-1 (U2.6.1): TASK MENU "⋯" — MOVE, URGENT, DELETE (ESTILOS §4.F)=====
// Native popover: it renders on top of everything (the board's sideways scroll can't cut it),
// and Escape or a click outside close it without extra code.
export default function TaskMenu({ task, ref, reorderable = true }: TaskMenuProps) {
  const { areas, tasks, today, taskActions, dragDisabled } = useBoard();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("main");
  const [pickedDay, setPickedDay] = useState("");
  const menuId = useId();
  const dayInputId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useImperativeHandle(ref, () => ({ open: () => menuRef.current?.showPopover() }), []);

  // Every time the menu opens or changes view, the focus goes to its first option (keyboard users start there)
  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>("button, input")?.focus();
  }, [open, view]);

  // While open on desktop, follow the button if the page or the board scrolls
  useEffect(() => {
    if (!open) return;

    const follow = () => {
      if (menuRef.current && triggerRef.current) placeMenu(menuRef.current, triggerRef.current);
    };

    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
    };
  }, [open]);

  const close = () => {
    if (menuRef.current?.matches(":popover-open")) menuRef.current.hidePopover();
  };

  // Close first and give the focus back to "⋯", then act: the card may move to another cell,
  // and the confirmation dialog needs to know where the focus has to return
  const closeAndRun = (action: () => void) => {
    close();
    triggerRef.current?.focus({ preventScroll: true });
    action();
  };

  // ↑/↓ move between options, and Tab stays inside while the menu is open
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = menuItems(menuRef.current);
    const index = items.indexOf(document.activeElement as HTMLElement);
    const inDateField = (e.target as HTMLElement).tagName === "INPUT";

    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !inDateField) {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else {
      keepTabInside(e, items);
    }
  };

  const tomorrow = addDays(today, 1);
  // JV-3: moving a repeated task only changes its weekday. A day with its same weekday ("Hoy" while another week
  // is on screen) would change nothing, so it's hidden like every option that changes nothing
  const changesDay = (day: string) =>
    task.repeatsWeekly && task.dueDate ? daysSinceMonday(day) !== daysSinceMonday(task.dueDate) : day !== task.dueDate;
  const otherAreas = areas.filter((area) => area.id !== task.areaId);
  // JV-1 (U2.6.3): only while the menu is open (every card has a menu; no need to sort each cell for closed ones)
  // Not while another week loads (dragDisabled): its answer would bring the old order back, like with a drag
  const cell = open && reorderable && !dragDisabled ? cellOf(tasks, task) : [];
  const canStepUp = stepInCell(cell, task, -1) !== null;
  const canStepDown = stepInCell(cell, task, 1) !== null;

  const openPickDay = () => {
    setPickedDay(task.dueDate ?? today);
    setView("pickDay");
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        popoverTarget={menuId}
        aria-expanded={open}
        aria-label={translateText(es.dashboard.board.menuButton, { title: task.title })}
        title={es.dashboard.board.menuHint}
        // The page looks for it after a move, to give the keyboard focus back to the card
        data-task-trigger={task.id}
        // JV-1 (U2.7.1): with a mouse it floats over the card's corner, so its hidden place doesn't narrow the title
        className="-m-1 shrink-0 rounded-control p-1 sm:[@media(hover:hover)]:absolute sm:[@media(hover:hover)]:right-2 sm:[@media(hover:hover)]:top-1.5 sm:[@media(hover:hover)]:bg-surface text-foreground-secondary transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent max-sm:m-0 max-sm:flex max-sm:size-11 max-sm:items-center max-sm:justify-center max-sm:focus-visible:-outline-offset-2 aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100"
      >
        <EllipsisHorizontalIcon aria-hidden="true" className="size-4" />
      </button>

      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="dialog"
        aria-label={translateText(es.dashboard.board.menuLabel, { title: task.title })}
        onBeforeToggle={(e) => {
          if (e.newState === "open" && menuRef.current && triggerRef.current) placeMenu(menuRef.current, triggerRef.current);
        }}
        onToggle={(e) => {
          const isOpen = e.newState === "open";
          setOpen(isOpen);
          if (isOpen) return;

          setView("main");
          // Closed with Escape or a click on nothing focusable: the focus goes back to "⋯"
          const active = document.activeElement;
          if (!active || active === document.body || menuRef.current?.contains(active)) {
            triggerRef.current?.focus({ preventScroll: true });
          }
        }}
        onKeyDown={handleKeyDown}
        className={MENU_PANEL}
      >
        {view === "main" && (
          <>
            {/* The task itself on top: with the note, which the card doesn't show (only its mark) */}
            <div className="border-b border-line px-3 pb-2 pt-1">
              <p className="break-words text-sm font-medium text-foreground">{task.title}</p>
              {task.description && (
                <p className="mt-1 max-h-32 overflow-y-auto whitespace-pre-line break-words text-xs text-foreground-secondary">
                  {task.description}
                </p>
              )}
            </div>

            <p className={MENU_SECTION_LABEL}>{es.dashboard.board.moveTo}</p>
            {/* Options that would change nothing are hidden (e.g. "Hoy" for a task that is already today) */}
            {changesDay(today) && (
              <button type="button" className={MENU_ITEM} onClick={() => closeAndRun(() => taskActions.onMove(task, { dueDate: today }))}>
                <SunIcon aria-hidden="true" className="size-4 shrink-0" />
                {es.dashboard.board.moveToday}
              </button>
            )}
            {changesDay(tomorrow) && (
              <button type="button" className={MENU_ITEM} onClick={() => closeAndRun(() => taskActions.onMove(task, { dueDate: tomorrow }))}>
                <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
                {es.dashboard.board.moveTomorrow}
              </button>
            )}
            <button type="button" className={MENU_ITEM} onClick={openPickDay}>
              <CalendarDaysIcon aria-hidden="true" className="size-4 shrink-0" />
              <span className="flex-1">{es.dashboard.board.movePickDay}</span>
              <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-foreground-secondary" />
            </button>
            {/* A repeated task always needs a day (the API answers 400), so it can't go to "Sin fecha" */}
            {task.dueDate !== null && !task.repeatsWeekly && (
              <button type="button" className={MENU_ITEM} onClick={() => closeAndRun(() => taskActions.onMove(task, { dueDate: null }))}>
                <InboxIcon aria-hidden="true" className="size-4 shrink-0" />
                {es.dashboard.board.moveNoDate}
              </button>
            )}
            {otherAreas.length > 0 && (
              <button type="button" className={MENU_ITEM} onClick={() => setView("pickArea")}>
                <TagIcon aria-hidden="true" className="size-4 shrink-0" />
                <span className="flex-1">{es.dashboard.board.moveOtherArea}</span>
                <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-foreground-secondary" />
              </button>
            )}

            {/* JV-1 (U2.6.3): the keyboard and phone way to reorder (ESTILOS §3.7). Hidden at the edge of its group,
                like the other options that would change nothing */}
            {(canStepUp || canStepDown) && <div role="separator" className={MENU_SEPARATOR} />}
            {canStepUp && (
              <button type="button" className={MENU_ITEM} onClick={() => closeAndRun(() => taskActions.onStep(task, -1))}>
                <ArrowUpIcon aria-hidden="true" className="size-4 shrink-0" />
                {es.dashboard.board.stepUp}
              </button>
            )}
            {canStepDown && (
              <button type="button" className={MENU_ITEM} onClick={() => closeAndRun(() => taskActions.onStep(task, 1))}>
                <ArrowDownIcon aria-hidden="true" className="size-4 shrink-0" />
                {es.dashboard.board.stepDown}
              </button>
            )}

            <div role="separator" className={MENU_SEPARATOR} />
            <button type="button" className={MENU_ITEM} onClick={() => closeAndRun(() => taskActions.onToggleUrgent(task))}>
              <ExclamationCircleIcon aria-hidden="true" className="size-4 shrink-0" />
              {task.urgent ? es.dashboard.board.unmarkUrgent : es.dashboard.board.markUrgent}
            </button>
            {/* JV-1 (U2.5.2): only a task with a day can repeat (its weekday is the one it repeats on).
                A done task can't start repeating: from then on each week has its own check, so it would show as pending. */}
            {task.dueDate !== null && (task.repeatsWeekly || !task.completed) && (
              <button type="button" className={MENU_ITEM} onClick={() => closeAndRun(() => taskActions.onToggleRepeat(task))}>
                <ArrowPathIcon aria-hidden="true" className="size-4 shrink-0" />
                {task.repeatsWeekly ? es.dashboard.board.stopRepeatAction : es.dashboard.board.repeatAction}
              </button>
            )}

            <div role="separator" className={MENU_SEPARATOR} />
            {/* Red = delete (ESTILOS §2.1). It still asks before deleting (C1). */}
            <button type="button" className={`${MENU_ITEM} text-danger`} onClick={() => closeAndRun(() => taskActions.onDelete(task))}>
              <TrashIcon aria-hidden="true" className="size-4 shrink-0" />
              {es.dashboard.board.deleteAction}
            </button>

            {/* Phone bottom sheet: a clear way out at the end (ESTILOS §4.F) */}
            <button type="button" className={`${MENU_ITEM} mt-1 justify-center font-medium sm:hidden`} onClick={close}>
              {es.dashboard.board.closeMenu}
            </button>
          </>
        )}

        {view === "pickDay" && (
          <form
            className="space-y-3 p-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (pickedDay) closeAndRun(() => taskActions.onMove(task, { dueDate: pickedDay }));
            }}
          >
            <p className="text-sm font-medium text-foreground">{es.dashboard.board.pickDayTitle}</p>
            <div className="space-y-1">
              <label htmlFor={dayInputId} className="text-xs text-foreground-secondary">
                {es.dashboard.board.pickDayLabel}
              </label>
              {/* The native date field already gives "YYYY-MM-DD", the same day format as the API */}
              <input
                id={dayInputId}
                type="date"
                required
                value={pickedDay}
                onChange={(e) => setPickedDay(e.target.value)}
                className="w-full rounded-control border border-line-strong bg-surface px-2 py-1.5 font-mono text-base tabular-nums text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 sm:text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setView("main")}
                className="rounded-control border border-line bg-surface px-3 py-1.5 text-sm font-medium text-foreground transition-colors duration-150 hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-sm:min-h-11"
              >
                {es.dashboard.board.back}
              </button>
              <button
                type="submit"
                disabled={!pickedDay || !changesDay(pickedDay)}
                className="rounded-control bg-accent-strong px-3 py-1.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-accent-strong-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-sm:min-h-11"
              >
                {es.dashboard.board.pickDaySubmit}
              </button>
            </div>
          </form>
        )}

        {view === "pickArea" && (
          <>
            <p className={MENU_SECTION_LABEL}>{es.dashboard.board.pickAreaTitle}</p>
            {otherAreas.map((area) => (
              <button
                key={area.id}
                type="button"
                className={MENU_ITEM}
                onClick={() => closeAndRun(() => taskActions.onMove(task, { areaId: area.id }))}
              >
                <AreaDot color={area.color} />
                <span className="min-w-0 flex-1 truncate">{area.name}</span>
              </button>
            ))}
            <div role="separator" className={MENU_SEPARATOR} />
            <button type="button" className={`${MENU_ITEM} text-foreground-secondary`} onClick={() => setView("main")}>
              {es.dashboard.board.back}
            </button>
          </>
        )}
      </div>
    </>
  );
}
