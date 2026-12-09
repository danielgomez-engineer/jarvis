//=====JV-1: DAYS AND WEEKS FOR THE BOARD=====
// A day is always a "YYYY-MM-DD" string, like the dueDate the API receives.
// The math is done in UTC so the time zone can never move a day to the next one.

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

function formatDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Today in the person's own time zone (not UTC: at 8 p.m. in Colombia it's already tomorrow in UTC)
export function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function addDays(day: string, amount: number): string {
  return formatDay(new Date(parseDay(day).getTime() + amount * DAY_MS));
}

// JV-3: the weekday as the board counts it: 0 = Monday … 6 = Sunday (spec 4.2: the week starts on Monday).
// getUTCDay() counts 0 = Sunday … 6 = Saturday
export function daysSinceMonday(day: string): number {
  return (parseDay(day).getUTCDay() + 6) % 7;
}

export function startOfWeek(day: string): string {
  return addDays(day, -daysSinceMonday(day));
}

// JV-1 (U2.5.2): the day of `weekOf`'s week that falls on `day`'s weekday.
// ("2026-11-02", "2026-11-18") → "2026-11-04": same week as the 2nd, a Wednesday like the 18th
export function sameWeekdayIn(weekOf: string, day: string): string {
  return addDays(startOfWeek(weekOf), daysSinceMonday(day));
}

export function weekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

const weekdayFormat = new Intl.DateTimeFormat("es", { weekday: "short", timeZone: "UTC" });
const weekdayLetterFormat = new Intl.DateTimeFormat("es", { weekday: "narrow", timeZone: "UTC" });
const dayMonthFormat = new Intl.DateTimeFormat("es", { day: "numeric", month: "short", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("es", { month: "short", timeZone: "UTC" });

// "2026-10-28" → "mié 28"
export function formatDayLabel(day: string): string {
  const date = parseDay(day);
  return `${weekdayFormat.format(date)} ${date.getUTCDate()}`;
}

// JV-1 (U2.4.4): "2026-11-04" → "X" (the phone's day strip: L M X J V S D)
export function formatWeekdayLetter(day: string): string {
  return weekdayLetterFormat.format(parseDay(day));
}

// "2026-11-04" → 4
export function dayOfMonth(day: string): number {
  return parseDay(day).getUTCDate();
}

// "2026-11-09" → "lun 9 nov": for days outside this week, where "lun 9" alone is ambiguous
export function formatDayMonthLabel(day: string): string {
  return `${formatDayLabel(day)} ${monthFormat.format(parseDay(day))}`;
}

// "2026-10-26" → "26 oct – 1 nov"
export function formatWeekRange(weekStart: string): string {
  return `${dayMonthFormat.format(parseDay(weekStart))} – ${dayMonthFormat.format(parseDay(addDays(weekStart, 6)))}`;
}
