
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";

import { prisma } from "./config/database.js";
import { documentRoutes } from "./modules/documents/document.routes.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));


app.get("/api/health/live", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "alive",
    message: "AI Desk API is running",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      status: "ready",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      success: false,
      status: "not_ready",
      database: "disconnected",
      message: "Database connection is unavailable.",
    });
  }
});


app.use("/api/auth", authRoutes);
app.use("/api/workspaces", documentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
