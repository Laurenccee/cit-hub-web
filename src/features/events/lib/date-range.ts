export type EventDateTab = "all" | "upcoming" | "week" | "month";

const CAMPUS_UTC_OFFSET_MINUTES = 8 * 60;

export function getEventDateBounds(tab: EventDateTab, now: Date) {
  if (tab === "upcoming") return { from: now.toISOString() };
  if (tab === "all") return null;

  const campusNow = new Date(
    now.getTime() + CAMPUS_UTC_OFFSET_MINUTES * 60_000,
  );
  let start: number;
  let end: number;

  if (tab === "week") {
    const daysSinceMonday = (campusNow.getUTCDay() + 6) % 7;
    const monday = Date.UTC(
      campusNow.getUTCFullYear(),
      campusNow.getUTCMonth(),
      campusNow.getUTCDate() - daysSinceMonday,
    );
    start = monday;
    end = monday + 7 * 24 * 60 * 60 * 1000;
  } else {
    start = Date.UTC(
      campusNow.getUTCFullYear(),
      campusNow.getUTCMonth(),
      1,
    );
    end = Date.UTC(
      campusNow.getUTCFullYear(),
      campusNow.getUTCMonth() + 1,
      1,
    );
  }

  const offsetMs = CAMPUS_UTC_OFFSET_MINUTES * 60_000;
  return {
    from: new Date(start - offsetMs).toISOString(),
    until: new Date(end - offsetMs).toISOString(),
  };
}
