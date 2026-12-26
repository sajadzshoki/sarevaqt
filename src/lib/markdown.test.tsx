import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "@/components/base/Markdown";
import { parseMarkdown, safeMarkdownUrl } from "./markdown";

describe("safe Markdown", () => {
  it("renders the allowlisted blocks and inline formatting", () => {
    const html = renderToStaticMarkup(<Markdown source={"## Title\n\n- **one**\n- [site](https://example.com)"} />);
    expect(html).toContain("<h2");
    expect(html).toContain("<strong");
    expect(html).toContain("https://example.com");
    expect(parseMarkdown("1. first\n2. second")[0]).toMatchObject({ type: "list", ordered: true });
  });

  it("does not render raw HTML or unsafe link protocols", () => {
    const html = renderToStaticMarkup(<Markdown source={"<script>alert(1)</script>\n\n[bad](javascript:alert(1))"} />);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("bad");
    expect(safeMarkdownUrl("data:text/html,test")).toBeNull();
    expect(safeMarkdownUrl("/profile")).toBe("/profile");
  });
});
