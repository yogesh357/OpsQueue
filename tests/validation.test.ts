import { describe, expect, it } from "vitest";
import { createRequestSchema } from "@/lib/validation/request.schema";

describe("createRequestSchema validation", () => {
  it("accepts a valid request payload and trims the title", () => {
    const result = createRequestSchema.safeParse({
      title: "  Fix checkout latency  ",
      priority: 1,
      skill: "api",
      effortPoints: 3,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Fix checkout latency");
    }
  });

  it("rejects invalid request titles", () => {
    const cases = ["", "ab", "   ", "x".repeat(121), 123, null];
    for (const title of cases) {
      const result = createRequestSchema.safeParse({
        title,
        priority: 2,
        skill: "ui",
        effortPoints: 2,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects invalid priorities", () => {
    const cases = [0, 4, -1, 1.5, "1", null, undefined];
    for (const priority of cases) {
      const result = createRequestSchema.safeParse({
        title: "Valid request",
        priority,
        skill: "api",
        effortPoints: 2,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects invalid skills", () => {
    const cases = ["devops", "backend", "", 42, null, undefined];
    for (const skill of cases) {
      const result = createRequestSchema.safeParse({
        title: "Valid request",
        priority: 1,
        skill,
        effortPoints: 2,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects invalid effort points", () => {
    const cases = [0, 6, -2, 2.5, "3", null, undefined];
    for (const effortPoints of cases) {
      const result = createRequestSchema.safeParse({
        title: "Valid request",
        priority: 1,
        skill: "data",
        effortPoints,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects malformed request bodies", () => {
    const cases = [null, undefined, "string", 42, [], {}];
    for (const payload of cases) {
      const result = createRequestSchema.safeParse(payload);
      expect(result.success).toBe(false);
    }
  });
});
