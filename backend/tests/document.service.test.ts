
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMembership: vi.fn(),
  createDocument: vi.fn(),
  findDocuments: vi.fn(),
  findDocument: vi.fn(),
  countDocuments: vi.fn(),
  transaction: vi.fn(),
  uploadFile: vi.fn(),
  removeFile: vi.fn(),
  storageFrom: vi.fn(),
  createSignedUrl: vi.fn(),
}));

vi.mock("../src/config/database.js", () => ({
  prisma: {
    workspaceMember: {
      findUnique: mocks.findMembership,
    },
    document: {
      create: mocks.createDocument,
      findMany: mocks.findDocuments,
      findFirst: mocks.findDocument,
      count: mocks.countDocuments,
    },
    $transaction: mocks.transaction,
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

import {
  getDocumentById,
  getDocumentFileUrl,
  listDocuments,
  uploadDocument,
} from "../src/modules/documents/document.service.js";

import type { DocumentQuery } from "../src/modules/documents/document.query.schema.js";

const testFile = {
  originalname: "test.pdf",
  mimetype: "application/pdf",
  size: 1024,
  buffer: Buffer.from("test"),
} as Express.Multer.File;

const defaultQuery: DocumentQuery = {
  sortBy: "createdAt",
  sortOrder: "desc",
  page: 1,
  limit: 20,
};

describe("Document service", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mocks.storageFrom.mockReturnValue({
      upload: mocks.uploadFile,
      remove: mocks.removeFile,
      createSignedUrl: mocks.createSignedUrl,
    });

    mocks.findMembership.mockResolvedValue({ id: "membership-1" });
    mocks.uploadFile.mockResolvedValue({ error: null });
    mocks.removeFile.mockResolvedValue({ error: null });

    mocks.transaction.mockImplementation((operations) =>
      Promise.all(operations),
    );
  });

  // Doküman yükleme testleri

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

    const result = await uploadDocument("user-1", "workspace-1", testFile);

    expect(result.id).toBe("document-1");
    expect(result.fileType).toBe("PDF");
    expect(result.sizeBytes).toBe("1024");
    expect(mocks.uploadFile).toHaveBeenCalledOnce();
    expect(mocks.createDocument).toHaveBeenCalledOnce();
  });

  it("should remove the uploaded file if database creation fails", async () => {
    mocks.createDocument.mockRejectedValue(new Error("Database unavailable"));

    await expect(
      uploadDocument("user-1", "workspace-1", testFile),
    ).rejects.toThrow("Database unavailable");

    expect(mocks.uploadFile).toHaveBeenCalledOnce();
    expect(mocks.removeFile).toHaveBeenCalledOnce();
  });

  // Doküman listeleme testleri

  it("should reject listing documents from non-members", async () => {
    mocks.findMembership.mockResolvedValue(null);

    await expect(
      listDocuments("user-1", "workspace-1", defaultQuery),
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(mocks.findDocuments).not.toHaveBeenCalled();
    expect(mocks.countDocuments).not.toHaveBeenCalled();
  });

  it("should list documents with pagination and convert BigInt sizes", async () => {
    mocks.findDocuments.mockResolvedValue([
      {
        id: "document-1",
        name: "Test document",
        originalName: "test.pdf",
        mimeType: "application/pdf",
        fileType: "PDF",
        sizeBytes: BigInt(2048),
        status: "READY",
        pageCount: 5,
        processingError: null,
        processedAt: new Date("2027-01-02T12:00:00Z"),
        createdAt: new Date("2027-01-02T12:00:00Z"),
        updatedAt: new Date("2027-01-02T12:00:00Z"),
        uploadedBy: {
          id: "user-1",
          name: "Test User",
        },
      },
    ]);

    mocks.countDocuments.mockResolvedValue(25);

    const result = await listDocuments("user-1", "workspace-1", {
      ...defaultQuery,
      page: 2,
      limit: 10,
    });

    expect(result.documents).toHaveLength(1);
    expect(result.documents[0].sizeBytes).toBe("2048");

    expect(result.pagination).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });

    expect(mocks.findDocuments).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
        orderBy: {
          createdAt: "desc",
        },
      }),
    );

    expect(mocks.countDocuments).toHaveBeenCalledOnce();
    expect(mocks.transaction).toHaveBeenCalledOnce();
  });

  it("should apply search, file type and status filters", async () => {
    mocks.findDocuments.mockResolvedValue([]);
    mocks.countDocuments.mockResolvedValue(0);

    await listDocuments("user-1", "workspace-1", {
      ...defaultQuery,
      search: "rapor",
      fileType: "PDF",
      status: "READY",
    });

    expect(mocks.findDocuments).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          workspaceId: "workspace-1",
          archivedAt: null,
          fileType: "PDF",
          status: "READY",
          OR: [
            {
              name: {
                contains: "rapor",
                mode: "insensitive",
              },
            },
            {
              originalName: {
                contains: "rapor",
                mode: "insensitive",
              },
            },
          ],
        }),
      }),
    );
  });

  // Doküman detay testleri

  it("should reject getting a document from a non-member", async () => {
    mocks.findMembership.mockResolvedValue(null);

    await expect(
      getDocumentById("user-1", "workspace-1", "document-1"),
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(mocks.findDocument).not.toHaveBeenCalled();
  });

  it("should return 404 when the document does not exist", async () => {
    mocks.findDocument.mockResolvedValue(null);

    await expect(
      getDocumentById("user-1", "workspace-1", "document-1"),
    ).rejects.toMatchObject({
      statusCode: 404,
    });

    expect(mocks.findDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "document-1",
          workspaceId: "workspace-1",
          archivedAt: null,
        },
      }),
    );
  });

  it("should return safe document details and convert BigInt sizes", async () => {
    const createdAt = new Date("2027-01-02T12:00:00Z");

    mocks.findDocument.mockResolvedValue({
      id: "document-1",
      name: "Test document",
      originalName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      sizeBytes: BigInt(4096),
      status: "READY",
      pageCount: 5,
      processingError: null,
      processedAt: createdAt,
      createdAt,
      updatedAt: createdAt,
      uploadedBy: {
        id: "user-1",
        name: "Test User",
      },
    });

    const result = await getDocumentById("user-1", "workspace-1", "document-1");

    expect(result).toEqual({
      id: "document-1",
      name: "Test document",
      originalName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      sizeBytes: "4096",
      status: "READY",
      pageCount: 5,
      processingError: null,
      processedAt: createdAt,
      createdAt,
      updatedAt: createdAt,
      uploadedBy: {
        id: "user-1",
        name: "Test User",
      },
    });

    expect(mocks.findDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "document-1",
          workspaceId: "workspace-1",
          archivedAt: null,
        },
        select: expect.objectContaining({
          id: true,
          name: true,
          originalName: true,
          sizeBytes: true,
          uploadedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        }),
      }),
    );

    const query = mocks.findDocument.mock.calls[0][0];

    expect(query.select).not.toHaveProperty("storageKey");
    expect(query.select).not.toHaveProperty("storageBucket");
  });

  // Güvenli dosya bağlantısı testleri

  it("should reject file URL requests from non-members", async () => {
    mocks.findMembership.mockResolvedValue(null);

    await expect(
      getDocumentFileUrl("user-1", "workspace-1", "document-1", false),
    ).rejects.toMatchObject({
      statusCode: 403,
    });

    expect(mocks.findDocument).not.toHaveBeenCalled();
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });

  it("should return 404 when requesting a file URL for a missing document", async () => {
    mocks.findDocument.mockResolvedValue(null);

    await expect(
      getDocumentFileUrl("user-1", "workspace-1", "document-1", false),
    ).rejects.toMatchObject({
      statusCode: 404,
    });

    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });

  it("should reject documents stored in an unexpected bucket", async () => {
    mocks.findDocument.mockResolvedValue({
      id: "document-1",
      originalName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      storageBucket: "unexpected-bucket",
      storageKey: "workspace-1/test.pdf",
    });

    await expect(
      getDocumentFileUrl("user-1", "workspace-1", "document-1", false),
    ).rejects.toMatchObject({
      statusCode: 500,
    });

    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });

  it("should return a signed URL for viewing a document", async () => {
    mocks.findDocument.mockResolvedValue({
      id: "document-1",
      originalName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      storageBucket: "documents",
      storageKey: "workspace-1/random-file.pdf",
    });

    mocks.createSignedUrl.mockResolvedValue({
      data: {
        signedUrl: "https://example.com/signed-document-url",
      },
      error: null,
    });

    const result = await getDocumentFileUrl(
      "user-1",
      "workspace-1",
      "document-1",
      false,
    );

    expect(result).toEqual({
      url: "https://example.com/signed-document-url",
      fileName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      download: false,
      expiresIn: 300,
    });

    expect(mocks.createSignedUrl).toHaveBeenCalledWith(
      "workspace-1/random-file.pdf",
      300,
      {
        download: false,
      },
    );
  });

  it("should create a download URL with the original file name", async () => {
    mocks.findDocument.mockResolvedValue({
      id: "document-1",
      originalName: "rapor.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      storageBucket: "documents",
      storageKey: "workspace-1/random-file.pdf",
    });

    mocks.createSignedUrl.mockResolvedValue({
      data: {
        signedUrl: "https://example.com/download-document-url",
      },
      error: null,
    });

    const result = await getDocumentFileUrl(
      "user-1",
      "workspace-1",
      "document-1",
      true,
    );

    expect(result.url).toBe("https://example.com/download-document-url");
    expect(result.download).toBe(true);

    expect(mocks.createSignedUrl).toHaveBeenCalledWith(
      "workspace-1/random-file.pdf",
      300,
      {
        download: "rapor.pdf",
      },
    );
  });

  it("should return 502 when Supabase cannot create a signed URL", async () => {
    mocks.findDocument.mockResolvedValue({
      id: "document-1",
      originalName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      storageBucket: "documents",
      storageKey: "workspace-1/random-file.pdf",
    });

    mocks.createSignedUrl.mockResolvedValue({
      data: null,
      error: {
        message: "Storage unavailable",
      },
    });

    await expect(
      getDocumentFileUrl("user-1", "workspace-1", "document-1", false),
    ).rejects.toMatchObject({
      statusCode: 502,
    });

    expect(mocks.createSignedUrl).toHaveBeenCalledOnce();
  });
});
