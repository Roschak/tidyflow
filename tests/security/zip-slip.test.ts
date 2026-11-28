import { describe, it, expect } from "vitest";
import AdmZip from "adm-zip";
import { ArchiveValidator } from "@/lib/archive/validator";

describe("Security: Zip-Slip & Path Traversal Defense", () => {
  it("should detect and reject Zip-Slip path traversal with ../", () => {
    const zip = new AdmZip();
    zip.addFile("dummy.txt", Buffer.from("root:x:0:0:..."));
    zip.getEntries()[0].entryName = "../../etc/passwd";
    const buffer = zip.toBuffer();

    const result = ArchiveValidator.validate(buffer);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Zip-Slip detected");
  });

  it("should detect and reject absolute paths starting with /", () => {
    const zip = new AdmZip();
    zip.addFile("dummy.txt", Buffer.from("#!/bin/sh\nrm -rf /"));
    zip.getEntries()[0].entryName = "/var/www/malicious.sh";
    const buffer = zip.toBuffer();

    const result = ArchiveValidator.validate(buffer);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Zip-Slip detected");
  });

  it("should detect and reject Windows drive letter paths", () => {
    const zip = new AdmZip();
    zip.addFile("dummy.txt", Buffer.from("malware"));
    zip.getEntries()[0].entryName = "C:/Windows/System32/calc.exe";
    const buffer = zip.toBuffer();

    const result = ArchiveValidator.validate(buffer);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Zip-Slip detected");
  });
});
