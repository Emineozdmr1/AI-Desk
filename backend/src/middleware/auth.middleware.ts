
import type { RequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const token = req.cookies?.["ai-desk-token"];

    if (!token) {
      throw new AppError(401, "Oturum açmanız gerekiyor.");
    }

    const userId = await verifyAccessToken(token);
    req.userId = userId;

    next();
  } catch {
    next(new AppError(401, "Oturum geçersiz veya süresi dolmuş."));
  }
};
