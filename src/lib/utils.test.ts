import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("keeps custom font-size tokens alongside text colours", () => {
    expect(cn("text-2xs", "text-primary")).toBe("text-2xs text-primary");
    expect(cn("text-label", "text-primary-foreground")).toBe(
      "text-label text-primary-foreground",
    );
  });

  it("still resolves conflicting font sizes", () => {
    expect(cn("text-2xs", "text-xs")).toBe("text-xs");
    expect(cn("text-xs", "text-2xs")).toBe("text-2xs");
  });
});
