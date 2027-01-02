
import { randomUUID } from "node:crypto";
import path from "node:path";
import { prisma } from "../../config/database.js";
import { supabase, STORAGE_BUCKET } from "../../config/supabase.js";
import { AppError } from "../../utils/app-error.js";
import { validateDocumentFile } from "./document.validation.js";
import type { DocumentQuery } from "./document.query.schema.js";

const SIGNED_URL_EXPIRY = 300;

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

// 1. Doküman yükleme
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

// 2. Doküman listeleme
export async function listDocuments(
  userId: string,
  workspaceId: string,
  query: DocumentQuery,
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
      "Bu çalışma alanındaki dokümanları görüntüleme yetkiniz bulunmuyor.",
    );
  }

  const {
    search,
    fileType,
    status,
    sortBy,
    sortOrder,
    page,
    limit,
  } = query;

  const where = {
    workspaceId,
    archivedAt: null,
    ...(search
      ? {
          OR: [
            {
              name: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              originalName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {}),
    ...(fileType ? { fileType } : {}),
    ...(status ? { status } : {}),
  };

  const [documents, total] = await prisma.$transaction([
    prisma.document.findMany({
      where,
      orderBy: {
        [sortBy]: sortOrder,
      },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        name: true,
        originalName: true,
        mimeType: true,
        fileType: true,
        sizeBytes: true,
        status: true,
        pageCount: true,
        processingError: true,
        processedAt: true,
        createdAt: true,
        updatedAt: true,
        uploadedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
    prisma.document.count({ where }),
  ]);

  return {
    documents: documents.map((document) => ({
      ...document,
      sizeBytes: document.sizeBytes.toString(),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

// 3. Doküman detayını görüntüleme
export async function getDocumentById(
  userId: string,
  workspaceId: string,
  documentId: string,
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
      "Bu çalışma alanındaki dokümanları görüntüleme yetkiniz bulunmuyor.",
    );
  }

  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      workspaceId,
      archivedAt: null,
    },
    select: {
      id: true,
      name: true,
      originalName: true,
      mimeType: true,
      fileType: true,
      sizeBytes: true,
      status: true,
      pageCount: true,
      processingError: true,
      processedAt: true,
      createdAt: true,
      updatedAt: true,
      uploadedBy: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!document) {
    throw new AppError(404, "Doküman bulunamadı.");
  }

  return {
    ...document,
    sizeBytes: document.sizeBytes.toString(),
  };
}

// 4. Güvenli doküman görüntüleme ve indirme bağlantısı
export async function getDocumentFileUrl(
  userId: string,
  workspaceId: string,
  documentId: string,
  download: boolean,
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
      "Bu çalışma alanındaki dosyalara erişim yetkiniz bulunmuyor.",
    );
  }

  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      workspaceId,
      archivedAt: null,
    },
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      fileType: true,
      storageBucket: true,
      storageKey: true,
    },
  });

  if (!document) {
    throw new AppError(404, "Doküman bulunamadı.");
  }

  if (document.storageBucket !== STORAGE_BUCKET) {
    throw new AppError(500, "Doküman depolama bilgisi geçersiz.");
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(document.storageKey, SIGNED_URL_EXPIRY, {
      download: download ? document.originalName : false,
    });

  if (error || !data?.signedUrl) {
    console.error("Supabase signed URL error:", error?.message);
    throw new AppError(
      502,
      "Doküman erişim bağlantısı oluşturulamadı.",
    );
  }

  return {
    url: data.signedUrl,
    fileName: document.originalName,
    mimeType: document.mimeType,
    fileType: document.fileType,
    download,
    expiresIn: SIGNED_URL_EXPIRY,
  };
}
