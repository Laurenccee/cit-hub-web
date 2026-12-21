import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: mocks.createAdminClient,
}));

import { getPioneerCorps } from "./queries";

function mockOrganizationLookup(
  response: { data: { id: number } | null; error: { message: string; code?: string } | null },
) {
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => response,
  };
  mocks.createAdminClient.mockReturnValue({
    from: () => query,
  });
}

describe("getPioneerCorps", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns an empty roster when the Pioneer organization is not configured", async () => {
    mockOrganizationLookup({ data: null, error: null });

    await expect(getPioneerCorps()).resolves.toEqual({
      success: true,
      data: [],
    });
  });

  it("preserves organization lookup failures", async () => {
    const error = { message: "Organization lookup failed.", code: "XX000" };
    mockOrganizationLookup({ data: null, error });

    await expect(getPioneerCorps()).resolves.toEqual({
      success: false,
      error,
    });
  });
});
