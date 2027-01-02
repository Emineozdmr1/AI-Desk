import { randomUUID } from "node:crypto";
import path from "node:path";
import { prisma } from "../../config/database.js";
import { supabase, STORAGE_BUCKET } from "../../config/supabase.js";
import { AppError } from "../../utils/app-error.js";
import { validateDocumentFile } from "./document.validation.js";

function normalizeOriginalFileName(fileName: string): string {
  const decodedName = Buffer.from(fileName, "latin1").toString("utf8");

  const hasMojibake = /[ÃÄÅ]/.test(fileName);
  const hasInvalidCharacters = decodedName.includes("\uFFFD");

  const normalizedName =
    hasMojibake && !hasInvalidCharacters ? decodedName : fileName;

  return path
    .basename(normalizedName.replace(/\\/g, "/"))
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .normalize("NFC")
    .trim();
}

const getDocumentType = (mimeType: string) => {
  if (mimeType === "application/pdf") return "PDF" as const;
  if (mimeType === "text/plain") return "TXT" as const;

  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "DOCX" as const;
  }

  return "IMAGE" as const;
};

export async function uploadDocument(
  userId: string,
  workspaceId: string,
  file: Express.Multer.File,
) {
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      userId_workspaceId: {
        userId,
        workspaceId,
      },
    },
    select: { id: true },
  });

  if (!membership) {
    throw new AppError(
      403,
      "Bu çalışma alanına dosya yükleme yetkiniz bulunmuyor.",
    );
  }

  const originalName = normalizeOriginalFileName(file.originalname);

  if (!originalName || originalName.length > 255) {
    throw new AppError(400, "Dosya adı geçersiz.");
  }

  await validateDocumentFile(file.buffer, originalName, file.mimetype);

  const extension = path.extname(originalName).toLowerCase();
  const storageKey = `${workspaceId}/${randomUUID()}${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storageKey, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase upload error:", uploadError.message);
    throw new AppError(502, "Dosya depolama alanına yüklenemedi.");
  }

  try {
    const document = await prisma.document.create({
      data: {
        name: path.basename(originalName, extension).trim(),
        originalName,
        mimeType: file.mimetype,
        fileType: getDocumentType(file.mimetype),
        sizeBytes: BigInt(file.size),
        storageBucket: STORAGE_BUCKET,
        storageKey,
        workspaceId,
        uploadedById: userId,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        mimeType: true,
        fileType: true,
        sizeBytes: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      ...document,
      sizeBytes: document.sizeBytes.toString(),
    };
  } catch (error) {
    const { error: cleanupError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([storageKey]);

    if (cleanupError) {
      console.error("Storage cleanup error:", cleanupError.message);
    }

    throw error;
  }
}
