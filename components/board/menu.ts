import type { KeyboardEvent } from "react";
import { PHONE_QUERY } from "@/lib/ui/media";

//=====JV-1: FLOATING MENUS OF THE BOARD (ESTILOS §4.F)=====
// Shared by the task menu "⋯" (U2.6.1) and the area order panel (U2.6.3), so both open, look and sit the same way.

// w-56 in MENU_PANEL; used to keep the menu inside the screen
const MENU_WIDTH = 224;
const GAP = 4;
const EDGE = 8;
// If there is less room than this below the button, it opens upwards (when above has more room)
const PREFERRED_HEIGHT = 340;

// Desktop: a floating box next to its button. Phone: a bottom sheet (placeMenu leaves it without coordinates)
export const MENU_PANEL =
  "fixed m-0 w-56 overflow-y-auto rounded-control border border-line bg-surface p-1 text-foreground shadow-float transition-[opacity,translate,display,overlay] duration-200 transition-discrete starting:opacity-0 motion-reduce:transition-none max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[80vh] max-sm:w-full max-sm:rounded-b-none max-sm:rounded-t-panel max-sm:border-x-0 max-sm:border-b-0 max-sm:p-2 max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-sm:starting:translate-y-4 max-sm:backdrop:bg-black/30";
export const MENU_ITEM =
  "flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent max-sm:min-h-11";
export const MENU_SECTION_LABEL = "px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-foreground-secondary";
export const MENU_SEPARATOR = "my-1 border-t border-line";

// What the keyboard can reach inside a menu, in order
export const menuItems = (menu: HTMLElement | null) =>
  Array.from(menu?.querySelectorAll<HTMLElement>("button:not(:disabled), input") ?? []);

// Tab stays inside while the menu is open: from the last option it goes back to the first, and the other way round
export function keepTabInside(e: KeyboardEvent, items: HTMLElement[]) {
  if (e.key !== "Tab" || items.length === 0) return;

  const index = items.indexOf(document.activeElement as HTMLElement);
  const last = items.length - 1;
  if (!e.shiftKey && index === last) {
    e.preventDefault();
    items[0].focus();
  } else if (e.shiftKey && index <= 0) {
    e.preventDefault();
    items[last].focus();
  }
}

// Desktop: next to the button, below it or above if it doesn't fit, never off-screen.
// Phone: no coordinates; the classes turn it into a bottom sheet.
export function placeMenu(menu: HTMLElement, trigger: HTMLElement) {
  if (window.matchMedia(PHONE_QUERY).matches) {
    menu.style.cssText = "";
    return;
  }

  const rect = trigger.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom - GAP - EDGE;
  const spaceAbove = rect.top - GAP - EDGE;
  const openBelow = spaceBelow >= PREFERRED_HEIGHT || spaceBelow >= spaceAbove;
  const left = Math.min(Math.max(EDGE, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - EDGE);

  Object.assign(menu.style, {
    left: `${left}px`,
    right: "auto",
    top: openBelow ? `${rect.bottom + GAP}px` : "auto",
    bottom: openBelow ? "auto" : `${window.innerHeight - rect.top + GAP}px`,
    maxHeight: `${openBelow ? spaceBelow : spaceAbove}px`,
  });
}
