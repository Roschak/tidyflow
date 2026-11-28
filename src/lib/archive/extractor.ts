import AdmZip from "adm-zip";
import crypto from "crypto";
import { ArchiveValidator, ValidatedArchiveEntry } from "./validator";

export interface ExtractedArchiveFile {
  originalPath: string;
  sanitizedPath: string;
  name: string;
  extension: string;
  size: number;
  contentHash: string;
  buffer: Buffer;
}

export class ArchiveExtractor {
  /**
   * Safely extracts files from a validated ZIP buffer.
   */
  static extract(zipBuffer: Buffer): ExtractedArchiveFile[] {
    const validation = ArchiveValidator.validate(zipBuffer);
    if (!validation.valid) {
      throw new Error(`Archive extraction aborted due to security validation failure: ${validation.error}`);
    }

    const zip = new AdmZip(zipBuffer);
    const results: ExtractedArchiveFile[] = [];

    for (const entry of validation.entries) {
      const zipEntry = zip.getEntry(entry.originalPath);
      if (!zipEntry || zipEntry.isDirectory) continue;

      const buffer = zipEntry.getData();
      const contentHash = crypto.createHash("sha256").update(buffer).digest("hex");

      results.push({
        originalPath: entry.originalPath,
        sanitizedPath: entry.sanitizedPath,
        name: entry.name,
        extension: entry.extension,
        size: entry.uncompressedSize,
        contentHash,
        buffer,
      });
    }

    return results;
  }
}
