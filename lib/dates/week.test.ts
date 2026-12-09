// JV-2: days and weeks of the board, with the clock and the time zone fixed
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addDays,
  dayOfMonth,
  daysSinceMonday,
  formatDayLabel,
  formatDayMonthLabel,
  formatWeekRange,
  formatWeekdayLetter,
  sameWeekdayIn,
  startOfWeek,
  today,
  weekDays,
} from "@/lib/dates/week";

// Each test sets its own time zone: this computer is in Colombia, GitHub Actions runs in UTC
const originalTimeZone = process.env.TZ;

function useTimeZone(timeZone: string) {
  process.env.TZ = timeZone;
}

afterEach(() => {
  vi.useRealTimers();
  if (originalTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimeZone;
});

describe("today", () => {
  it("is the person's own day, not UTC's: at 8 p.m. in Colombia UTC is already tomorrow", () => {
    useTimeZone("America/Bogota");
    vi.useFakeTimers({ now: new Date("2026-12-05T01:00:00Z") });

    expect(today()).toBe("2026-12-04");
  });

  it("is ahead of UTC where the day starts earlier (7 a.m. in Tokyo)", () => {
    useTimeZone("Asia/Tokyo");
    vi.useFakeTimers({ now: new Date("2026-12-04T22:00:00Z") });

    expect(today()).toBe("2026-12-05");
  });

  it('pads the month and the day: "2027-01-05"', () => {
    useTimeZone("UTC");
    vi.useFakeTimers({ now: new Date("2027-01-05T12:00:00Z") });

    expect(today()).toBe("2027-01-05");
  });
});

describe("addDays", () => {
  it("moves forward and back", () => {
    expect(addDays("2026-12-04", 1)).toBe("2026-12-05");
    expect(addDays("2026-12-04", -3)).toBe("2026-12-01");
    expect(addDays("2026-12-04", 0)).toBe("2026-12-04");
  });

  it("crosses months and years", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("knows the leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
  });

  // The math is in UTC, so a daylight saving change (New York, 2026-03-08) can't skip or repeat a day
  it("is not moved by the time zone or a daylight saving change", () => {
    useTimeZone("America/New_York");

    expect(addDays("2026-03-07", 1)).toBe("2026-03-08");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
  });
});

// JV-3: the index of the board's weekday, Monday first (it picks "los lunes" … "los domingos")
describe("daysSinceMonday", () => {
  it("counts 0 for Monday up to 6 for Sunday", () => {
    expect(weekDays("2026-12-07").map(daysSinceMonday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("is not moved by the time zone", () => {
    useTimeZone("Pacific/Kiritimati");

    expect(daysSinceMonday("2026-12-13")).toBe(6);
  });
});

describe("startOfWeek", () => {
  it("returns the Monday of the week", () => {
    expect(startOfWeek("2026-12-04")).toBe("2026-11-30");
  });

  it("keeps a Monday as it is", () => {
    expect(startOfWeek("2026-12-07")).toBe("2026-12-07");
  });

  // Sunday is day 0 for JavaScript, but the last day of the week for the board
  it("sends a Sunday back to the Monday before it", () => {
    expect(startOfWeek("2026-12-13")).toBe("2026-12-07");
  });

  it("crosses the year", () => {
    expect(startOfWeek("2027-01-01")).toBe("2026-12-28");
  });
});

// JV-1 (U2.5.2): where a repeated task falls in the visible week
describe("sameWeekdayIn", () => {
  it("returns the day of that week with the same weekday", () => {
    expect(sameWeekdayIn("2026-11-02", "2026-11-18")).toBe("2026-11-04");
  });

  it("works with any day of the week, not only its Monday", () => {
    expect(sameWeekdayIn("2026-11-06", "2026-11-18")).toBe("2026-11-04");
  });

  it("puts a Sunday at the end of the week, not at the start", () => {
    expect(sameWeekdayIn("2026-12-07", "2026-03-08")).toBe("2026-12-13");
  });

  it("also goes back to a past week", () => {
    expect(sameWeekdayIn("2026-11-02", "2026-12-18")).toBe("2026-11-06");
  });
});

describe("weekDays", () => {
  it("returns the 7 days from Monday to Sunday, across the month", () => {
    expect(weekDays("2026-11-30")).toEqual([
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });
});

describe("labels", () => {
  it('formatDayLabel: "2026-10-28" → "mié 28"', () => {
    expect(formatDayLabel("2026-10-28")).toBe("mié 28");
  });

  it("formatWeekdayLetter: the phone's strip reads L M X J V S D", () => {
    expect(weekDays("2026-12-07").map(formatWeekdayLetter)).toEqual(["L", "M", "X", "J", "V", "S", "D"]);
  });

  it("dayOfMonth: the number of the day", () => {
    expect(dayOfMonth("2026-11-04")).toBe(4);
    expect(dayOfMonth("2026-12-31")).toBe(31);
  });

  it('formatDayMonthLabel: "2026-11-09" → "lun 9 nov"', () => {
    expect(formatDayMonthLabel("2026-11-09")).toBe("lun 9 nov");
  });

  it("formatWeekRange: the week across months and across years", () => {
    expect(formatWeekRange("2026-10-26")).toBe("26 oct – 1 nov");
    expect(formatWeekRange("2026-12-28")).toBe("28 dic – 3 ene");
  });

  // A label never shows the day before, wherever the person is (UTC−5 and UTC+14)
  it.each(["America/Bogota", "Pacific/Kiritimati"])("shows the same day in %s", (timeZone) => {
    useTimeZone(timeZone);

    expect(formatDayLabel("2026-11-01")).toBe("dom 1");
    expect(formatWeekdayLetter("2026-11-01")).toBe("D");
    expect(dayOfMonth("2026-11-01")).toBe(1);
  });
});
