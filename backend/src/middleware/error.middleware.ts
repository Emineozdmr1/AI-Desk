import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import multer from "multer";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Endpoint bulunamadı: ${req.method} ${req.path}`));
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({
        success: false,
        message: "Dosya boyutu 10 MB sınırını aşamaz.",
      });
      return;
    }

    res.status(400).json({
      success: false,
      message: "Dosya yükleme isteği geçersiz.",
    });
    return;
  }
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  console.error("Unexpected API error:", error);

  res.status(500).json({
    success: false,
    message: "Beklenmeyen bir sunucu hatası oluştu.",
  });
};
