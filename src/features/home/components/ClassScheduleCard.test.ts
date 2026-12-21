import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ClassScheduleCard from "./ClassScheduleCard";
import type { ScheduleItemProps } from "../types";

const classItem: ScheduleItemProps = {
  id: "1",
  class: "Programming",
  type: "Lecture",
  room: "101",
  course: "BSIT",
  major: "",
  year: "1",
  section: "A",
  dayOfWeek: 1,
  startTime: "08:00",
  endTime: "09:00",
  status: "Upcoming",
};

describe("ClassScheduleCard", () => {
  it.each([{ schedule: [] }, { schedule: [classItem] }])(
    "links to the full timetable whether or not today's classes exist",
    ({ schedule }) => {
      const html = renderToStaticMarkup(createElement(ClassScheduleCard, { schedule }));
      expect(html).toMatch(/<a\b[^>]*href="\/schedule"[^>]*>View Full Schedule<\/a>/);
    },
  );
});
