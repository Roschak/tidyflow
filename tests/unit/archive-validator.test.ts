import { describe, it, expect } from "vitest";
import AdmZip from "adm-zip";
import { ArchiveValidator } from "@/lib/archive/validator";

describe("ArchiveValidator", () => {
  it("should validate a safe ZIP archive", () => {
    const zip = new AdmZip();
    zip.addFile("documents/notes.txt", Buffer.from("Hello world, safe document."));
    zip.addFile("code/index.ts", Buffer.from("console.log('hello');"));
    const zipBuffer = zip.toBuffer();

    const result = ArchiveValidator.validate(zipBuffer);
    expect(result.valid).toBe(true);
    expect(result.entryCount).toBe(2);
    expect(result.error).toBeUndefined();
  });

  it("should reject an invalid/corrupted archive", () => {
    const corruptedBuffer = Buffer.from("This is not a valid zip archive");
    const result = ArchiveValidator.validate(corruptedBuffer);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Malformed or unreadable ZIP archive");
  });
});
