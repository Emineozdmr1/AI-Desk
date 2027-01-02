
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { documentUpload } from "./document.upload.js";
import { uploadDocument } from "./document.controller.js";

const router = Router();

router.post(
  "/:workspaceId/documents",
  authenticate,
  documentUpload.single("file"),
  uploadDocument,
);

export { router as documentRoutes };
