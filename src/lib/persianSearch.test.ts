import { describe, expect, it } from "vitest";
import { normalizePersianSearch, searchDocument } from "./persianSearch";

describe("Persian search normalization", () => {
  it("normalizes Yeh, Kaf, ZWNJ and digits on query and stored text", () => {
    expect(normalizePersianSearch("سالن زيبايي")).toBe(normalizePersianSearch("سالن زیبایی"));
    expect(normalizePersianSearch("كتاب")).toBe(normalizePersianSearch("کتاب"));
    expect(normalizePersianSearch("مي\u200cکند")).toBe(normalizePersianSearch("میکند"));
    expect(normalizePersianSearch("سالن ۱۲")).toBe("سالن 12");
    expect(searchDocument("کلينيک", ["مشاوره ۱۲"])).toContain(normalizePersianSearch("کلینیک"));
  });
});
