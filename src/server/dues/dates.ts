const managuaDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Managua",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

function calendarParts(date: Date) {
  const parts = managuaDate.formatToParts(date);
  const value = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day") };
}

/** Calendar-day boundaries in Nicaragua (UTC−06:00; no DST in the current operating period). */
export function dueDateWindow(now: Date) {
  const { year, month, day } = calendarParts(now);
  const today = new Date(Date.UTC(year, month - 1, day, 6));
  const afterSevenDays = new Date(today);
  afterSevenDays.setUTCDate(afterSevenDays.getUTCDate() + 7);
  return { today, afterSevenDays };
}

/** Day serial number of a date on the Nicaragua calendar, for day-to-day arithmetic. */
export function managuaDayNumber(date: Date): number {
  const { year, month, day } = calendarParts(date);
  return Date.UTC(year, month - 1, day);
}
