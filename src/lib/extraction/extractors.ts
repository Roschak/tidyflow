import { env } from "../env";

export interface ExtractionResult {
  textSample?: string;
  extractedChars: number;
  isTruncated: boolean;
  mimeType: string;
  isSupported: boolean;
}

export class FileExtractor {
  private static textExtensions = new Set([
    ".txt", ".md", ".markdown", ".csv", ".json", ".xml", ".yaml", ".yml",
    ".cs", ".ts", ".tsx", ".js", ".jsx", ".py", ".rs", ".go", ".cpp", ".c",
    ".h", ".java", ".html", ".css", ".scss", ".sql", ".sh", ".bash", ".env",
    ".dockerfile", ".ini", ".conf", ".log"
  ]);

  /**
   * Extracts bounded text and metadata from file buffer.
   */
  static extract(filename: string, extension: string, buffer: Buffer): ExtractionResult {
    const ext = extension.toLowerCase();
    const maxBytes = env.MAX_TEXT_EXTRACTION_BYTES;

    // 1. Text & Code files
    if (this.textExtensions.has(ext)) {
      const isTruncated = buffer.length > maxBytes;
      const slice = buffer.subarray(0, maxBytes);
      const text = slice.toString("utf8");

      return {
        textSample: text,
        extractedChars: text.length,
        isTruncated,
        mimeType: this.guessMimeType(ext),
        isSupported: true,
      };
    }

    // 2. PDF Files (heuristic text extraction from uncompressed stream text objects)
    if (ext === ".pdf") {
      try {
        const raw = buffer.toString("binary");
        const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
        let extracted = "";
        let match;
        while ((match = streamRegex.exec(raw)) !== null && extracted.length < maxBytes) {
          const chunk = match[1];
          // Simple ASCII printable filter
          const cleaned = chunk.replace(/[^\x20-\x7E\r\n\t]/g, " ");
          if (cleaned.trim().length > 10) {
            extracted += cleaned + "\n";
          }
        }

        const isTruncated = extracted.length > maxBytes;
        const textSample = extracted.slice(0, maxBytes);

        return {
          textSample: textSample || undefined,
          extractedChars: textSample.length,
          isTruncated,
          mimeType: "application/pdf",
          isSupported: true,
        };
      } catch {
        return {
          extractedChars: 0,
          isTruncated: false,
          mimeType: "application/pdf",
          isSupported: false,
        };
      }
    }

    // 3. DOCX Files (ZIP package containing word/document.xml)
    if (ext === ".docx") {
      try {
        const AdmZip = require("adm-zip");
        const docxZip = new AdmZip(buffer);
        const docEntry = docxZip.getEntry("word/document.xml");
        if (docEntry) {
          const xml = docEntry.getData().toString("utf8");
          // Strip XML tags
          const text = xml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
          const isTruncated = text.length > maxBytes;
          const textSample = text.slice(0, maxBytes);
          return {
            textSample,
            extractedChars: textSample.length,
            isTruncated,
            mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            isSupported: true,
          };
        }
      } catch {
        // Fallback
      }
      return {
        extractedChars: 0,
        isTruncated: false,
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        isSupported: false,
      };
    }

    // 4. Unsupported or binary formats (Images, audio, executables)
    return {
      extractedChars: 0,
      isTruncated: false,
      mimeType: this.guessMimeType(ext),
      isSupported: false,
    };
  }

  private static guessMimeType(ext: string): string {
    switch (ext) {
      case ".txt": return "text/plain";
      case ".md": return "text/markdown";
      case ".json": return "application/json";
      case ".csv": return "text/csv";
      case ".html": return "text/html";
      case ".pdf": return "application/pdf";
      case ".png": return "image/png";
      case ".jpg":
      case ".jpeg": return "image/jpeg";
      case ".svg": return "image/svg+xml";
      case ".zip": return "application/zip";
      default: return "application/octet-stream";
    }
  }
}
