import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: mocks.createAdminClient,
}));

import { getStudentDirectoryPage } from "./queries";

interface Response {
  data: unknown;
  count?: number | null;
  error: { message: string } | null;
}

interface Query extends PromiseLike<Response> {
  eq: (...args: unknown[]) => Query;
  ilike: (...args: unknown[]) => Query;
  is: (...args: unknown[]) => Query;
  not: (...args: unknown[]) => Query;
  or: (...args: unknown[]) => Query;
  order: (...args: unknown[]) => Query;
  range: (from: number, to: number) => Query;
}

function createQuery(
  response: Response,
  ranges: Array<[number, number]>,
): Query {
  const query: Query = {
    eq: () => query,
    ilike: () => query,
    is: () => query,
    not: () => query,
    or: () => query,
    order: () => query,
    range: (from, to) => {
      ranges.push([from, to]);
      return query;
    },
    then: (onfulfilled, onrejected) =>
      Promise.resolve(response).then(onfulfilled, onrejected),
  };
  return query;
}

describe("getStudentDirectoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses a stable bounded page and clamps stale page numbers", async () => {
    const ranges: Array<[number, number]> = [];
    const facets = Array.from({ length: 17 }, () => ({
      year_level: "1st Year",
      rfid_uid: "A1B2C3",
      majors: { code: "CS" },
    }));
    const student = {
      id: "student-1",
      student_id: "S-1",
      first_name: "Ada",
      last_name: "Lovelace",
      course_id: null,
      major_id: null,
      year_level: "1st",
      section: "A",
      contact_number: null,
      profile_picture_url: null,
      rfid_uid: "A1B2C3",
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z",
      profiles: null,
      courses: null,
      majors: null,
      organization_members: null,
    };

    let studentSelects = 0;
    mocks.createClient.mockResolvedValue({
      from: (table: string) => ({
        select: () => {
          if (table !== "students") throw new Error(`Unexpected table: ${table}`);
          studentSelects += 1;
          return studentSelects === 1
            ? createQuery({ data: facets, error: null }, ranges)
            : createQuery({ data: [student], count: 17, error: null }, ranges);
        },
      }),
    });

    const result = await getStudentDirectoryPage({ page: 100 });

    expect(result).toMatchObject({
      success: true,
      data: {
        total: 17,
        page: 3,
        pageCount: 3,
        students: [{ id: "student-1", firstName: "Ada" }],
        counts: { ALL: 17, CS: 17 },
        yearCounts: { all: 17, "1st": 17 },
        rfidCounts: { all: 17, linked: 17, unlinked: 0 },
      },
    });
    expect(ranges).toEqual([
      [792, 799],
      [16, 23],
    ]);
  });
});
