import { describe, it, expect, beforeEach } from "vitest";
import { MemoryStorageProvider } from "@/lib/storage/memory-storage";

describe("MemoryStorageProvider", () => {
  let storage: MemoryStorageProvider;

  beforeEach(() => {
    storage = new MemoryStorageProvider();
  });

  it("should upload and download data correctly", async () => {
    const key = "test/file.txt";
    const data = Buffer.from("Hello storage world");
    await storage.upload(key, data, "text/plain");

    const exists = await storage.exists(key);
    expect(exists).toBe(true);

    const downloaded = await storage.download(key);
    expect(downloaded.toString("utf8")).toBe("Hello storage world");
  });

  it("should delete keys correctly", async () => {
    const key = "test/delete-me.txt";
    await storage.upload(key, Buffer.from("temp"));
    expect(await storage.exists(key)).toBe(true);

    const deleted = await storage.delete(key);
    expect(deleted).toBe(true);
    expect(await storage.exists(key)).toBe(false);
  });

  it("should generate signed upload and download URLs", async () => {
    const uploadUrl = await storage.getSignedUploadUrl("test/upload.zip", "application/zip");
    expect(uploadUrl).toContain("key=test%2Fupload.zip");

    const downloadUrl = await storage.getSignedDownloadUrl("test/download.zip");
    expect(downloadUrl).toContain("key=test%2Fdownload.zip");
  });
});
