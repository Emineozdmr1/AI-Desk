
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMembership: vi.fn(),
  createDocument: vi.fn(),
  uploadFile: vi.fn(),
  removeFile: vi.fn(),
  storageFrom: vi.fn(),
}));

vi.mock("../src/config/database.js", () => ({
  prisma: {
    workspaceMember: {
      findUnique: mocks.findMembership,
    },
    document: {
      create: mocks.createDocument,
    },
  },
}));

vi.mock("../src/config/supabase.js", () => ({
  supabase: {
    storage: {
      from: mocks.storageFrom,
    },
  },
  STORAGE_BUCKET: "documents",
}));

vi.mock("../src/modules/documents/document.validation.js", () => ({
  validateDocumentFile: vi.fn(),
}));

import { uploadDocument } from "../src/modules/documents/document.service.js";

const testFile = {
  originalname: "test.pdf",
  mimetype: "application/pdf",
  size: 1024,
  buffer: Buffer.from("test"),
} as Express.Multer.File;

describe("Document service", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.storageFrom.mockReturnValue({
      upload: mocks.uploadFile,
      remove: mocks.removeFile,
    });

    mocks.findMembership.mockResolvedValue({ id: "membership-1" });
    mocks.uploadFile.mockResolvedValue({ error: null });
    mocks.removeFile.mockResolvedValue({ error: null });
  });

  it("should reject uploads from non-members", async () => {
    mocks.findMembership.mockResolvedValue(null);

    await expect(
      uploadDocument("user-1", "workspace-1", testFile),
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(mocks.uploadFile).not.toHaveBeenCalled();
    expect(mocks.createDocument).not.toHaveBeenCalled();
  });

  it("should reject the upload when Supabase fails", async () => {
    mocks.uploadFile.mockResolvedValue({
      error: { message: "Storage unavailable" },
    });

    await expect(
      uploadDocument("user-1", "workspace-1", testFile),
    ).rejects.toMatchObject({
      statusCode: 502,
    });

    expect(mocks.createDocument).not.toHaveBeenCalled();
  });

  it("should save the document after a successful upload", async () => {
    mocks.createDocument.mockResolvedValue({
      id: "document-1",
      name: "test",
      originalName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      sizeBytes: BigInt(1024),
      status: "UPLOADED",
      createdAt: new Date("2027-01-02T12:00:00Z"),
    });

    const result = await uploadDocument(
      "user-1",
      "workspace-1",
      testFile,
    );

    expect(result.id).toBe("document-1");
    expect(result.fileType).toBe("PDF");
    expect(result.sizeBytes).toBe("1024");
    expect(mocks.uploadFile).toHaveBeenCalledOnce();
    expect(mocks.createDocument).toHaveBeenCalledOnce();
  });

  it("should remove the uploaded file if database creation fails", async () => {
    mocks.createDocument.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      uploadDocument("user-1", "workspace-1", testFile),
    ).rejects.toThrow("Database unavailable");

    expect(mocks.uploadFile).toHaveBeenCalledOnce();
    expect(mocks.removeFile).toHaveBeenCalledOnce();
  });
});
