"use client";

import { useEffect, useId, useRef, useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { ArrowsUpDownIcon, ChevronDownIcon, ChevronUpIcon } from "@heroicons/react/24/outline";
import { es } from "@/lib/i18n/es";
import { translateText } from "@/lib/i18n/traslate";
import AreaDot from "./AreaDot";
import { MENU_ITEM, MENU_PANEL, MENU_SECTION_LABEL, keepTabInside, menuItems, placeMenu } from "./menu";
import { Area } from "./types";

type AreaOrderMenuProps = {
  areas: Area[];
  // The whole list in its new order (PUT /api/areas/order)
  onReorder: (ordered: Area[]) => void;
  // True while another week loads (its answer would bring the old order back)
  disabled: boolean;
  // Same look as the "+ Área" button next to it
  className: string;
};

// 44px on a phone (ESTILOS §3.3)
const STEP_BUTTON =
  "rounded-control p-1.5 text-foreground-secondary transition-colors duration-150 hover:bg-surface-sunken hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent max-sm:flex max-sm:size-11 max-sm:items-center max-sm:justify-center";

//=====JV-1 (U2.6.3): "ORDENAR": THE AREAS IN ORDER, WITH ↑/↓ (phone; on desktop the chips are dragged)=====
// Same native popover as the task menu (TaskMenu): a floating box on desktop, a bottom sheet on a phone.
export default function AreaOrderMenu({ areas, onReorder, disabled, className }: AreaOrderMenuProps) {
  const [open, setOpen] = useState(false);
  // What a screen reader hears after each move ("Jarvis, puesto 1 de 3")
  const [announcement, setAnnouncement] = useState("");
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // The focus goes to the first button that works when it opens
  useEffect(() => {
    if (open) menuItems(menuRef.current)[0]?.focus();
  }, [open]);

  // While open on desktop, follow the button if the page scrolls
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

  const step = (index: number, by: -1 | 1) => {
    const area = areas[index];
    const to = index + by;
    onReorder(arrayMove(areas, index, to));
    setAnnouncement(translateText(es.dashboard.areas.place, { name: area.name, position: to + 1, total: areas.length }));

    // The row is drawn again in its new place, so keep the focus on the same arrow of the same area.
    // At the edge that arrow is disabled (e.g. "Subir" on the first one): then the other arrow of that row.
    requestAnimationFrame(() => {
      const row = menuRef.current?.querySelector(`[data-area-row="${area.id}"]`);
      const same = row?.querySelector<HTMLButtonElement>(`[data-step="${by}"]`);
      const other = row?.querySelector<HTMLButtonElement>(`[data-step="${-by}"]`);
      (same && !same.disabled ? same : other)?.focus();
    });
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        popoverTarget={menuId}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="dialog"
        disabled={disabled}
        className={`flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <ArrowsUpDownIcon aria-hidden="true" className="size-4" />
        {es.dashboard.areas.orderButton}
      </button>

      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="dialog"
        aria-label={es.dashboard.areas.orderTitle}
        onBeforeToggle={(e) => {
          if (e.newState === "open" && menuRef.current && triggerRef.current) placeMenu(menuRef.current, triggerRef.current);
        }}
        onToggle={(e) => {
          const isOpen = e.newState === "open";
          setOpen(isOpen);
          if (isOpen) return;

          setAnnouncement("");
          // Closed with Escape or a click on nothing focusable: the focus goes back to "Ordenar"
          const active = document.activeElement;
          if (!active || active === document.body || menuRef.current?.contains(active)) {
            triggerRef.current?.focus({ preventScroll: true });
          }
        }}
        onKeyDown={(e) => keepTabInside(e, menuItems(menuRef.current))}
        className={MENU_PANEL}
      >
        <p className={MENU_SECTION_LABEL}>{es.dashboard.areas.orderTitle}</p>
        <ol>
          {areas.map((area, index) => (
            <li key={area.id} data-area-row={area.id} className="flex items-center gap-2 py-0.5 pl-3 pr-1 max-sm:py-0">
              <AreaDot color={area.color} />
              <span className="min-w-0 flex-1 truncate text-sm">{area.name}</span>
              <button
                type="button"
                data-step={-1}
                disabled={disabled || index === 0}
                aria-label={translateText(es.dashboard.areas.moveUp, { name: area.name })}
                onClick={() => step(index, -1)}
                className={STEP_BUTTON}
              >
                <ChevronUpIcon aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                data-step={1}
                disabled={disabled || index === areas.length - 1}
                aria-label={translateText(es.dashboard.areas.moveDown, { name: area.name })}
                onClick={() => step(index, 1)}
                className={STEP_BUTTON}
              >
                <ChevronDownIcon aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ol>

        {/* Phone bottom sheet: a clear way out at the end (ESTILOS §4.F). Every move is already saved */}
        <button
          type="button"
          className={`${MENU_ITEM} mt-1 justify-center font-medium sm:hidden`}
          onClick={() => menuRef.current?.hidePopover()}
        >
          {es.dashboard.areas.orderDone}
        </button>

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>
    </>
  );
}
