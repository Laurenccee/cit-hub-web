const phDateFormatter = new Intl.DateTimeFormat("en-PH", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

const shortMonthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
});

const dayDateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "short",
  day: "numeric",
});

export function formatDate(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "Invalid Date";
  return phDateFormatter.format(d);
}

/** The dateline printed under every public masthead. */
export function mastheadDateline(date: Date = new Date()) {
  return date
    .toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    .toUpperCase();
}

export function formatDayDate(
  date: Date | string,
  type: "long" | "short" | "dd" | "MMM" = "long",
) {
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";

  if (type === "dd") {
    return d.getDate().toString().padStart(2, "0");
  }

  if (type === "MMM") {
    return shortMonthFormatter.format(d);
  }

  return dayDateFormatter.format(d);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatRange(start: string, end?: string) {
  const format = (value: string) =>
    new Date(value).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  const startLabel = format(start);
  if (!end) return startLabel;
  return `${startLabel} – ${format(end)}`;
}

export function formatFullDate(start: string, end?: string) {
  const dateFmt = new Date(start).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const timeFmt = formatRange(start, end);
  return `${dateFmt} • ${timeFmt}`;
}

export function formatDateShort(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

/**
 * The academic year label for a date, running August → July, e.g. `2026–27`.
 * Keeps the header stamp honest instead of hardcoding a stale school year.
 */
export function academicYearLabel(date: Date = new Date()) {
  const startYear = date.getMonth() >= 7 ? date.getFullYear() : date.getFullYear() - 1;
  const endYear = (startYear + 1) % 100;
  return `${startYear}–${endYear.toString().padStart(2, "0")}`;
}

/**
 * Every spelling of one academic year, so a roster stored as `2026-2027` still
 * matches the `2026–27` label the app prints. Hyphen and en dash, short and
 * long end year.
 */
export function academicYearAliases(date: Date = new Date()) {
  const startYear = date.getMonth() >= 7 ? date.getFullYear() : date.getFullYear() - 1;
  const endShort = ((startYear + 1) % 100).toString().padStart(2, "0");
  const endFull = `${startYear + 1}`;
  return [
    `${startYear}–${endShort}`,
    `${startYear}-${endShort}`,
    `${startYear}–${endFull}`,
    `${startYear}-${endFull}`,
  ];
}
