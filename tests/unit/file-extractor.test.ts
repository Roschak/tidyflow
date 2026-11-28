import { describe, it, expect } from "vitest";
import { FileExtractor } from "@/lib/extraction/extractors";

describe("FileExtractor", () => {
  it("should extract plain text and markdown", () => {
    const content = "# Sample Markdown\nThis is a sample text file.";
    const buffer = Buffer.from(content, "utf8");
    const result = FileExtractor.extract("README.md", ".md", buffer);

    expect(result.isSupported).toBe(true);
    expect(result.textSample).toBe(content);
    expect(result.mimeType).toBe("text/markdown");
    expect(result.isTruncated).toBe(false);
  });

  it("should extract source code", () => {
    const code = "function test() { return 42; }";
    const buffer = Buffer.from(code, "utf8");
    const result = FileExtractor.extract("main.ts", ".ts", buffer);

    expect(result.isSupported).toBe(true);
    expect(result.textSample).toBe(code);
    expect(result.isTruncated).toBe(false);
  });

  it("should handle unsupported binary files safely without crashing", () => {
    const binary = Buffer.from([0x00, 0x01, 0x02, 0xff, 0xfe]);
    const result = FileExtractor.extract("image.png", ".png", binary);

    expect(result.isSupported).toBe(false);
    expect(result.textSample).toBeUndefined();
    expect(result.mimeType).toBe("image/png");
  });
});
