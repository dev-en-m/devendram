import { describe, expect, test } from "bun:test";
import { excerpt, renderBody, slugify } from "../src/essay-text.js";

describe("renderBody", () => {
  test("splits paragraphs on blank lines and keeps single line breaks", () => {
    expect(renderBody("One\n\nTwo\nline two")).toBe("<p>One</p>\n<p>Two<br>\nline two</p>");
  });
  test("handles Windows line endings and extra blank lines", () => {
    expect(renderBody("One\r\n\r\n\r\n\r\nTwo")).toBe("<p>One</p>\n<p>Two</p>");
  });
  test("escapes html so an essay cannot run script", () => {
    expect(renderBody(`<script>alert(1)</script> "q" 'a' & b`)).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt; &quot;q&quot; &#39;a&#39; &amp; b</p>"
    );
  });
  test("turns http and https links into anchors and keeps trailing punctuation outside", () => {
    expect(renderBody("See https://x.com/a?b=1&c=2. Then (http://y.org/z).")).toBe(
      '<p>See <a href="https://x.com/a?b=1&amp;c=2" rel="noopener noreferrer">https://x.com/a?b=1&amp;c=2</a>. Then (<a href="http://y.org/z" rel="noopener noreferrer">http://y.org/z</a>).</p>'
    );
  });
  test("a link inside quotes does not swallow the quote", () => {
    expect(renderBody('"https://a.com"')).toBe(
      '<p>&quot;<a href="https://a.com" rel="noopener noreferrer">https://a.com</a>&quot;</p>'
    );
  });
  test("does not link other schemes", () => {
    expect(renderBody("javascript:alert(1) and ftp://a.com")).toBe("<p>javascript:alert(1) and ftp://a.com</p>");
  });
  test("an empty text gives an empty string", () => {
    expect(renderBody("  \n\n ")).toBe("");
  });
});

describe("slugify", () => {
  test("makes a lowercase slug from a title", () => {
    expect(slugify("How to Think, Slowly!")).toBe("how-to-think-slowly");
  });
  test("removes accents and trims dashes", () => {
    expect(slugify("  Café -- Déjà vu  ")).toBe("cafe-deja-vu");
  });
  test("cuts a long title at 60 characters without a trailing dash", () => {
    const slug = slugify("word ".repeat(30));
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith("-")).toBe(false);
  });
  test("falls back to essay when nothing is left", () => {
    expect(slugify("!!!")).toBe("essay");
  });
});

describe("excerpt", () => {
  test("collapses white space and cuts long text", () => {
    expect(excerpt("a  b\n\nc")).toBe("a b c");
    expect(excerpt("x".repeat(200), 10)).toBe("xxxxxxxxxx…");
  });
});
