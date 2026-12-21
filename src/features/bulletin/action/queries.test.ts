import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

import { getBulletinListingPage } from "./queries";

interface Response {
  data: unknown;
  count: number | null;
  error: { message: string } | null;
}

interface Query extends PromiseLike<Response> {
  eq: (...args: unknown[]) => Query;
  ilike: (...args: unknown[]) => Query;
  or: (...args: unknown[]) => Query;
  order: (...args: unknown[]) => Query;
  range: (from: number, to: number) => Query;
}

function createQuery(
  response: Response,
  calls: { ranges: Array<[number, number]>; filters: string[] },
): Query {
  const query: Query = {
    eq: () => query,
    ilike: () => query,
    or: (filter) => {
      calls.filters.push(String(filter));
      return query;
    },
    order: () => query,
    range: (from, to) => {
      calls.ranges.push([from, to]);
      return query;
    },
    then: (onfulfilled, onrejected) =>
      Promise.resolve(response).then(onfulfilled, onrejected),
  };
  return query;
}

describe("getBulletinListingPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("applies server filters and bounds the requested page", async () => {
    const calls = { ranges: [] as Array<[number, number]>, filters: [] as string[] };
    const newsResponse: Response = {
      data: [
        {
          id: "news-1",
          title: "Campus dispatch",
          description: "A new lab opens",
          image_url: "",
          image_alt: "",
          slug: "campus-dispatch",
          content_type_id: "type-1",
          is_published: true,
          is_featured: false,
          created_at: "2026-12-01T00:00:00.000Z",
          updated_at: null,
          content_type: { label: "Campus News" },
        },
      ],
      count: 20,
      error: null,
    };

    mocks.createClient.mockResolvedValue({
      from: (table: string) => ({
        select: () =>
          createQuery(
            table === "content_types"
              ? { data: [{ id: "type-1" }], count: null, error: null }
              : newsResponse,
            calls,
          ),
      }),
    });

    const result = await getBulletinListingPage({
      search: "campus",
      contentTypeId: "type-1",
      sort: "oldest",
      page: 2,
    });

    expect(result).toMatchObject({
      success: true,
      data: { total: 20, page: 2, pageCount: 4, items: [{ id: "news-1" }] },
    });
    expect(calls.ranges).toEqual([[6, 11]]);
    expect(calls.filters).toHaveLength(1);
    expect(calls.filters[0]).toContain("title.ilike.");
    expect(calls.filters[0]).toContain("content_type_id.eq.type-1");
  });
});
