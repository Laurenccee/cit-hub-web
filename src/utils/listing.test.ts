import { describe, expect, it } from "vitest";
import {
  buildListingHref,
  getPageNumbers,
  paginate,
  parsePageNumber,
  postgrestContains,
  postgrestOr,
} from "./listing";

describe("paginate", () => {
  const items = Array.from({ length: 19 }, (_, i) => i + 1);

  it("slices a page and reports its range", () => {
    expect(paginate(items, 2, 8)).toMatchObject({
      rows: [9, 10, 11, 12, 13, 14, 15, 16],
      page: 2,
      pageCount: 3,
      from: 9,
      to: 16,
    });
  });

  it("clamps out-of-range pages and handles empty lists", () => {
    expect(paginate(items, 99, 8)).toMatchObject({ page: 3, from: 17, to: 19 });
    expect(paginate([], 1, 8)).toMatchObject({ rows: [], page: 1, pageCount: 1, from: 0, to: 0 });
  });
});

describe("listing query helpers", () => {
  it.each([
    [undefined, 1],
    ["0", 1],
    ["-2", 1],
    ["2.5", 1],
    ["4", 4],
    [["3", "5"], 3],
  ])("normalizes page %j to %i", (value, expected) => {
    expect(parsePageNumber(value as string | string[] | undefined)).toBe(expected);
  });

  it("omits empty query values when building a listing URL", () => {
    expect(
      buildListingHref("/events", {
        q: "robotics",
        page: 2,
        category: "",
        ignored: undefined,
      }),
    ).toBe("/events?q=robotics&page=2");
  });

  it("keeps pagination controls bounded for large result sets", () => {
    expect(getPageNumbers(50, 1000)).toEqual([1, 2, "gap", 49, 50, 51, "gap", 999, 1000]);
  });

  it("quotes and escapes user input in a PostgREST OR expression", () => {
    expect(
      postgrestOr([
        postgrestContains("title", 'a,b"c%'),
        postgrestContains("description", "a,b"),
      ]),
    ).toBe('title.ilike."%a,b\\"c\\%%",description.ilike."%a,b%"');
  });
});
