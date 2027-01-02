
import { fileTypeFromBuffer } from "file-type";
import * as yauzl from "yauzl";
import { AppError } from "../../utils/app-error.js";

const extensionsByMimeType: Record<string, string[]> = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
  "text/plain": [".txt"],
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
};

const MAX_DOCX_ENTRIES = 5000;
const MAX_DOCX_UNCOMPRESSED_SIZE = 100 * 1024 * 1024;

async function validateDocxArchive(buffer: Buffer): Promise<void> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      {
        lazyEntries: true,
        decodeStrings: true,
        validateEntrySizes: true,
      },
      (error, zipFile) => {
        if (error || !zipFile) {
          reject(new AppError(400, "Geçerli bir DOCX dosyası yükleyin."));
          return;
        }

        let entryCount = 0;
        let totalUncompressedSize = 0;
        let hasContentTypes = false;
        let hasDocumentXml = false;
        let settled = false;

        const fail = () => {
          if (settled) return;

          settled = true;
          zipFile.close();
          reject(new AppError(400, "Geçerli bir DOCX dosyası yükleyin."));
        };

        zipFile.on("error", fail);

        zipFile.on("entry", (entry) => {
          entryCount += 1;
          totalUncompressedSize += entry.uncompressedSize;

          if (
            entryCount > MAX_DOCX_ENTRIES ||
            totalUncompressedSize > MAX_DOCX_UNCOMPRESSED_SIZE ||
            (entry.generalPurposeBitFlag & 0x1) !== 0
          ) {
            fail();
            return;
          }

          if (entry.fileName === "[Content_Types].xml") {
            hasContentTypes = true;
          }

          if (entry.fileName === "word/document.xml") {
            hasDocumentXml = true;
          }

          zipFile.readEntry();
        });

        zipFile.on("end", () => {
          if (settled) return;

          settled = true;
          zipFile.close();

          if (!hasContentTypes || !hasDocumentXml) {
            reject(new AppError(400, "Geçerli bir DOCX dosyası yükleyin."));
            return;
          }

          resolve();
        });

        zipFile.readEntry();
      },
    );
  });
}

export async function validateDocumentFile(
  buffer: Buffer,
  originalName: string,
  declaredMimeType: string,
): Promise<void> {
  const extension = originalName
    .slice(originalName.lastIndexOf("."))
    .toLowerCase();

  const allowedExtensions = extensionsByMimeType[declaredMimeType];

  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    throw new AppError(
      400,
      "Dosya uzantısı ile dosya türü uyuşmuyor.",
    );
  }

  if (declaredMimeType === "text/plain") {
    try {
      const text = new TextDecoder("utf-8", {
        fatal: true,
      }).decode(buffer);

      if (text.includes("\0")) {
        throw new Error("Binary content detected.");
      }
    } catch {
      throw new AppError(
        400,
        "Geçerli bir UTF-8 metin dosyası yükleyin.",
      );
    }

    return;
  }

  if (
    declaredMimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    await validateDocxArchive(buffer);
    return;
  }

  const detectedType = await fileTypeFromBuffer(buffer);

  if (!detectedType || detectedType.mime !== declaredMimeType) {
    throw new AppError(
      400,
      "Dosyanın gerçek türü doğrulanamadı.",
    );
  }
}
