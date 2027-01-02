
import type { RequestHandler } from "express";
import { AppError } from "../../utils/app-error.js";
import { uploadDocument as uploadDocumentService } from "./document.service.js";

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
