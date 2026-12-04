import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "@/lib/slug";

describe("slugify", () => {
  it("removes accents and normalizes separators", () => {
    expect(slugify("Développeur Web Full-Stack à Dakar")).toBe(
      "developpeur-web-full-stack-a-dakar",
    );
  });

  it("trims leading and trailing separators", () => {
    expect(slugify("  --Stage   Marketing--  ")).toBe("stage-marketing");
  });

  it("limits the slug length", () => {
    expect(slugify("a".repeat(200))).toHaveLength(80);
  });
});

describe("uniqueSlug", () => {
  it("adds a random suffix and falls back when the title is empty", () => {
    const slug = uniqueSlug("!!!");
    expect(slug).toMatch(/^stage-[a-z0-9]{6}$/);
  });

  it("generates different values for the same title", () => {
    expect(uniqueSlug("Stage marketing")).not.toBe(uniqueSlug("Stage marketing"));
  });
});
