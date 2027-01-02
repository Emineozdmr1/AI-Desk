
import { describe, expect, it } from "vitest";
import * as yazl from "yazl";
import { validateDocumentFile } from "../src/modules/documents/document.validation.js";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

async function createZip(
  entries: { name: string; content: string }[],
): Promise<Buffer> {
  const zip = new yazl.ZipFile();
  const chunks: Buffer[] = [];

  return new Promise((resolve, reject) => {
    zip.outputStream.on("data", (chunk: Buffer) => {
      chunks.push(Buffer.from(chunk));
    });

    zip.outputStream.on("error", reject);
    zip.outputStream.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    for (const entry of entries) {
      zip.addBuffer(Buffer.from(entry.content), entry.name);
    }

    zip.end();
  });
}

describe("Document validation", () => {
  it("should accept a valid DOCX archive structure", async () => {
    const buffer = await createZip([
      {
        name: "[Content_Types].xml",
        content: '<?xml version="1.0"?><Types></Types>',
      },
      {
        name: "word/document.xml",
        content: '<?xml version="1.0"?><document></document>',
      },
    ]);

    await expect(
      validateDocumentFile(buffer, "sample.docx", DOCX_MIME),
    ).resolves.toBeUndefined();
  });

  it("should reject a ZIP archive that is not a DOCX file", async () => {
    const buffer = await createZip([
      {
        name: "example.txt",
        content: "This is not a Word document.",
      },
    ]);

    await expect(
      validateDocumentFile(buffer, "fake.docx", DOCX_MIME),
    ).rejects.toThrow("Geçerli bir DOCX dosyası yükleyin.");
  });

  it("should reject a DOCX archive missing document.xml", async () => {
    const buffer = await createZip([
      {
        name: "[Content_Types].xml",
        content: "<Types></Types>",
      },
    ]);

    await expect(
      validateDocumentFile(buffer, "incomplete.docx", DOCX_MIME),
    ).rejects.toThrow("Geçerli bir DOCX dosyası yükleyin.");
  });

  it("should reject a corrupted ZIP archive", async () => {
    const buffer = Buffer.from("This is not a ZIP archive.");

    await expect(
      validateDocumentFile(buffer, "corrupted.docx", DOCX_MIME),
    ).rejects.toThrow("Geçerli bir DOCX dosyası yükleyin.");
  });

  it("should reject a file with mismatched extension and MIME type", async () => {
    const buffer = Buffer.from("Test content");

    await expect(
      validateDocumentFile(buffer, "document.pdf", "text/plain"),
    ).rejects.toThrow("Dosya uzantısı ile dosya türü uyuşmuyor.");
  });

  it("should reject unsupported MIME types", async () => {
    const buffer = Buffer.from("Test content");

    await expect(
      validateDocumentFile(buffer, "document.exe", "application/octet-stream"),
    ).rejects.toThrow("Dosya uzantısı ile dosya türü uyuşmuyor.");
  });

  it("should accept valid UTF-8 TXT files", async () => {
    const buffer = Buffer.from("AI Desk belge doğrulama testi.", "utf8");

    await expect(
      validateDocumentFile(buffer, "sample.txt", "text/plain"),
    ).resolves.toBeUndefined();
  });

  it("should reject invalid UTF-8 TXT files", async () => {
    const buffer = Buffer.from([0xff, 0xfe, 0xfd]);

    await expect(
      validateDocumentFile(buffer, "invalid.txt", "text/plain"),
    ).rejects.toThrow("Geçerli bir UTF-8 metin dosyası yükleyin.");
  });
});
