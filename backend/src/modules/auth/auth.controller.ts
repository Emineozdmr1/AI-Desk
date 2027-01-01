
import type { RequestHandler } from "express";
import { loginSchema, registerSchema } from "./auth.schema.js";
import {
  getUserById,
  loginUser,
  registerUser,
} from "./auth.service.js";
import { createAccessToken } from "../../utils/jwt.js";
import { AppError } from "../../utils/app-error.js";
import { env } from "../../config/env.js";

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const register: RequestHandler = async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(400, "Kayıt bilgileri geçersiz.");
  }

  const user = await registerUser(parsed.data);
  const token = await createAccessToken(user.id);

  res.cookie("ai-desk-token", token, cookieOptions);

  res.status(201).json({
    success: true,
    message: "Hesabınız başarıyla oluşturuldu.",
    data: { user },
  });
};

export const login: RequestHandler = async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(400, "Giriş bilgileri geçersiz.");
  }

  const user = await loginUser(parsed.data);
  const token = await createAccessToken(user.id);

  res.cookie("ai-desk-token", token, cookieOptions);

  res.status(200).json({
    success: true,
    message: "Giriş başarılı.",
    data: { user },
  });
};

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie("ai-desk-token", {
    httpOnly: cookieOptions.httpOnly,
    secure: cookieOptions.secure,
    sameSite: cookieOptions.sameSite,
    path: cookieOptions.path,
  });

  res.status(200).json({
    success: true,
    message: "Oturum başarıyla kapatıldı.",
  });
};

export const me: RequestHandler = async (req, res) => {
  if (!req.userId) {
    throw new AppError(401, "Oturum açmanız gerekiyor.");
  }

  const user = await getUserById(req.userId);

  res.status(200).json({
    success: true,
    data: { user },
  });
};
