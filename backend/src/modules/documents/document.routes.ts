
import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { documentUpload } from "./document.upload.js";
import {
  getDocumentById,
  getDocumentFileUrl,
  listDocuments,
  uploadDocument,
} from "./document.controller.js";

const router = Router();

router.get("/:workspaceId/documents", authenticate, listDocuments);

router.get(
  "/:workspaceId/documents/:documentId",
  authenticate,
  getDocumentById,
);

router.get(
  "/:workspaceId/documents/:documentId/file",
  authenticate,
  getDocumentFileUrl,
);

router.post(
  "/:workspaceId/documents",
  authenticate,
  documentUpload.single("file"),
  uploadDocument,
);

export { router as documentRoutes };
