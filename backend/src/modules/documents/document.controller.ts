
import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../../utils/app-error.js";
import {
  getDocumentById as getDocumentByIdService,
  getDocumentFileUrl as getDocumentFileUrlService,
  listDocuments as listDocumentsService,
  uploadDocument as uploadDocumentService,
} from "./document.service.js";
import { documentQuerySchema } from "./document.query.schema.js";

const documentFileQuerySchema = z.object({
  download: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

// Doküman yükleme
export const uploadDocument: RequestHandler = async (req, res) => {
  if (!req.userId) {
    throw new AppError(401, "Oturum açmanız gerekiyor.");
  }

  if (typeof req.params.workspaceId !== "string") {
    throw new AppError(400, "Çalışma alanı bilgisi geçersiz.");
  }

  if (!req.file) {
    throw new AppError(400, "Lütfen yüklenecek bir dosya seçin.");
  }

  const document = await uploadDocumentService(
    req.userId,
    req.params.workspaceId,
    req.file,
  );

  res.status(201).json({
    success: true,
    message: "Dosya başarıyla yüklendi.",
    data: { document },
  });
};

// Doküman listeleme
export const listDocuments: RequestHandler = async (req, res) => {
  if (!req.userId) {
    throw new AppError(401, "Oturum açmanız gerekiyor.");
  }

  if (typeof req.params.workspaceId !== "string") {
    throw new AppError(400, "Çalışma alanı bilgisi geçersiz.");
  }

  const queryResult = documentQuerySchema.safeParse(req.query);

  if (!queryResult.success) {
    throw new AppError(400, "Doküman filtreleri geçersiz.");
  }

  const result = await listDocumentsService(
    req.userId,
    req.params.workspaceId,
    queryResult.data,
  );

  res.status(200).json({
    success: true,
    message: "Dokümanlar başarıyla listelendi.",
    data: result,
  });
};

// Doküman detayını görüntüleme
export const getDocumentById: RequestHandler = async (req, res) => {
  if (!req.userId) {
    throw new AppError(401, "Oturum açmanız gerekiyor.");
  }

  if (
    typeof req.params.workspaceId !== "string" ||
    typeof req.params.documentId !== "string"
  ) {
    throw new AppError(400, "Doküman veya çalışma alanı bilgisi geçersiz.");
  }

  const document = await getDocumentByIdService(
    req.userId,
    req.params.workspaceId,
    req.params.documentId,
  );

  res.status(200).json({
    success: true,
    message: "Doküman detayları başarıyla getirildi.",
    data: { document },
  });
};

// Güvenli doküman görüntüleme ve indirme bağlantısı
export const getDocumentFileUrl: RequestHandler = async (req, res) => {
  if (!req.userId) {
    throw new AppError(401, "Oturum açmanız gerekiyor.");
  }

  if (
    typeof req.params.workspaceId !== "string" ||
    typeof req.params.documentId !== "string"
  ) {
    throw new AppError(400, "Doküman veya çalışma alanı bilgisi geçersiz.");
  }

  const queryResult = documentFileQuerySchema.safeParse(req.query);

  if (!queryResult.success) {
    throw new AppError(400, "Dosya erişim parametreleri geçersiz.");
  }

  const result = await getDocumentFileUrlService(
    req.userId,
    req.params.workspaceId,
    req.params.documentId,
    queryResult.data.download,
  );

  res.status(200).json({
    success: true,
    message: queryResult.data.download
      ? "Dosya indirme bağlantısı oluşturuldu."
      : "Dosya görüntüleme bağlantısı oluşturuldu.",
    data: result,
  });
};
