import { describe, it, expect } from "vitest";
import { MockAIProvider } from "@/lib/ai/mock-provider";
import { SYSTEM_CATEGORIES } from "@/domain/types";

describe("MockAIProvider", () => {
  const provider = new MockAIProvider();
  const allowedCategories = SYSTEM_CATEGORIES.map((c, i) => ({
    id: `cat_${c.slug}`,
    name: c.name,
    slug: c.slug,
    description: c.description,
  }));

  it("should categorize novel chapters correctly", async () => {
    const result = await provider.classifyFile({
      fileId: "f1",
      filename: "Chapter_1_The_Beginning.txt",
      extension: ".txt",
      size: 5000,
      extractedTextSample: "Once upon a time, in a distant realm...",
      allowedCategories,
    });

    expect(result.categoryId).toBe("cat_novel-writing");
    expect(result.confidence).toBeGreaterThanOrEqual(0.85);
    expect(result.tags).toContain("fiction");
  });

  it("should categorize academic research papers correctly", async () => {
    const result = await provider.classifyFile({
      fileId: "f2",
      filename: "quantum_physics_paper.pdf",
      extension: ".pdf",
      size: 15000,
      extractedTextSample: "Abstract: We investigate quantum entanglement. Methodology: ...",
      allowedCategories,
    });

    expect(result.categoryId).toBe("cat_academic-research");
    expect(result.tags).toContain("academic");
  });

  it("should categorize source code correctly", async () => {
    const result = await provider.classifyFile({
      fileId: "f3",
      filename: "server.ts",
      extension: ".ts",
      size: 2000,
      extractedTextSample: "import express from 'express'; export const app = express();",
      allowedCategories,
    });

    expect(result.categoryId).toBe("cat_software-development");
    expect(result.tags).toContain("code");
  });

  it("should categorize invoices as business & finance", async () => {
    const result = await provider.classifyFile({
      fileId: "f4",
      filename: "invoice_2026_01.pdf",
      extension: ".pdf",
      size: 8000,
      extractedTextSample: "Invoice Number: INV-1002. Total Amount Due: $500.",
      allowedCategories,
    });

    expect(result.categoryId).toBe("cat_business-finance");
    expect(result.tags).toContain("invoice");
  });
});
