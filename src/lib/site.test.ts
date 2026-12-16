import { describe, expect, it } from "vitest";
import { SITE, absoluteUrl } from "./site";

describe("site", () => {
  it("builds absolute URLs without double slashes", () => {
    expect(absoluteUrl("/pricing")).toBe(`${SITE.url}/pricing`);
    expect(absoluteUrl("pricing")).toBe(`${SITE.url}/pricing`);
    expect(absoluteUrl()).toBe(`${SITE.url}/`);
    expect(SITE.url.endsWith("/")).toBe(false);
  });
});
