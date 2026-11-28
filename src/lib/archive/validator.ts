import path from "path";
import AdmZip from "adm-zip";
import { env } from "../env";

export interface ArchiveValidationResult {
  valid: boolean;
  error?: string;
  entryCount: number;
  totalUncompressedBytes: number;
  entries: ValidatedArchiveEntry[];
}

export interface ValidatedArchiveEntry {
  originalPath: string;
  sanitizedPath: string;
  name: string;
  extension: string;
  uncompressedSize: number;
  isDirectory: boolean;
}

export class ArchiveValidator {
  /**
   * Validates a ZIP buffer against Zip-Slip, decompression bombs, and quota limits.
   */
  static validate(zipBuffer: Buffer): ArchiveValidationResult {
    let zip: AdmZip;
    try {
      zip = new AdmZip(zipBuffer);
    } catch (err) {
      return {
        valid: false,
        error: `Malformed or unreadable ZIP archive: ${err instanceof Error ? err.message : String(err)}`,
        entryCount: 0,
        totalUncompressedBytes: 0,
        entries: [],
      };
    }

    const zipEntries = zip.getEntries();
    const entryCount = zipEntries.length;

    // Check entry count limit
    if (entryCount > env.MAX_FILE_COUNT) {
      return {
        valid: false,
        error: `Archive contains too many files (${entryCount}). Maximum allowed is ${env.MAX_FILE_COUNT}.`,
        entryCount,
        totalUncompressedBytes: 0,
        entries: [],
      };
    }

    let totalUncompressedBytes = 0;
    const validatedEntries: ValidatedArchiveEntry[] = [];

    for (const entry of zipEntries) {
      const rawPath = entry.entryName;

      // 1. Path Traversal & Zip Slip Prevention
      if (
        rawPath.includes("..") ||
        rawPath.startsWith("/") ||
        rawPath.startsWith("\\") ||
        /^[a-zA-Z]:/.test(rawPath) // Windows drive letter
      ) {
        return {
          valid: false,
          error: `Security violation (Zip-Slip detected): Archive entry contains dangerous path traversal pattern: "${rawPath}"`,
          entryCount,
          totalUncompressedBytes,
          entries: [],
        };
      }

      // Normalize path
      const normalizedPath = path.normalize(rawPath).replace(/\\/g, "/");
      if (normalizedPath.startsWith("../") || normalizedPath === "..") {
        return {
          valid: false,
          error: `Security violation (Zip-Slip detected): Normalized path escapes root directory: "${rawPath}"`,
          entryCount,
          totalUncompressedBytes,
          entries: [],
        };
      }

      const uncompressedSize = entry.header.size;
      totalUncompressedBytes += uncompressedSize;

      // Check total uncompressed size quota
      if (totalUncompressedBytes > env.MAX_DECOMPRESSED_SIZE_BYTES) {
        return {
          valid: false,
          error: `Decompressed size quota exceeded (> ${env.MAX_DECOMPRESSED_SIZE_BYTES} bytes). Potential zip bomb.`,
          entryCount,
          totalUncompressedBytes,
          entries: [],
        };
      }

      // Check compression ratio (Zip bomb check)
      const compressedSize = Math.max(entry.header.compressedSize, 1);
      const ratio = uncompressedSize / compressedSize;
      if (ratio > env.MAX_COMPRESSION_RATIO && uncompressedSize > 10 * 1024 * 1024) {
        return {
          valid: false,
          error: `Abnormal compression ratio detected for entry "${rawPath}" (${ratio.toFixed(1)}:1). Potential zip bomb.`,
          entryCount,
          totalUncompressedBytes,
          entries: [],
        };
      }

      if (!entry.isDirectory) {
        const basename = path.basename(normalizedPath);
        const ext = path.extname(basename).toLowerCase();
        validatedEntries.push({
          originalPath: rawPath,
          sanitizedPath: normalizedPath,
          name: basename,
          extension: ext,
          uncompressedSize,
          isDirectory: false,
        });
      }
    }

    return {
      valid: true,
      entryCount: validatedEntries.length,
      totalUncompressedBytes,
      entries: validatedEntries,
    };
  }
}
