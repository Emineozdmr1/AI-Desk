
import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn().mockResolvedValue([{ result: 1 }]),
  findMembership: vi.fn(),
  findDocuments: vi.fn(),
  findDocument: vi.fn(),
  countDocuments: vi.fn(),
  transaction: vi.fn(),
  storageFrom: vi.fn(),
  createSignedUrl: vi.fn(),
}));

vi.mock("../src/config/database.js", () => ({
  prisma: {
    $queryRaw: mocks.queryRaw,
    workspaceMember: {
      findUnique: mocks.findMembership,
    },
    document: {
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

import { app } from "../src/app.js";
import { createAccessToken } from "../src/utils/jwt.js";

describe("AI Desk API", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.queryRaw.mockResolvedValue([{ result: 1 }]);
    mocks.findMembership.mockResolvedValue({ id: "membership-1" });
    mocks.findDocuments.mockResolvedValue([]);
    mocks.findDocument.mockResolvedValue(null);
    mocks.countDocuments.mockResolvedValue(0);

    mocks.transaction.mockImplementation((operations) =>
      Promise.all(operations),
    );

    mocks.storageFrom.mockReturnValue({
      createSignedUrl: mocks.createSignedUrl,
    });
  });

  describe("Health checks", () => {
    it("should return alive status", async () => {
      const response = await request(app).get("/api/health/live");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.status).toBe("alive");
    });

    it("should return ready status when database is connected", async () => {
      const response = await request(app).get("/api/health/ready");

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ready");
      expect(response.body.database).toBe("connected");
    });

    it("should return 503 when database is unavailable", async () => {
      mocks.queryRaw.mockRejectedValueOnce(
        new Error("Database connection failed"),
      );

      const response = await request(app).get("/api/health/ready");

      expect(response.status).toBe(503);
      expect(response.body.success).toBe(false);
      expect(response.body.status).toBe("not_ready");
      expect(response.body.database).toBe("disconnected");
    });
  });

  describe("Authentication validation", () => {
    it("should reject registration with invalid data", async () => {
      const response = await request(app).post("/api/auth/register").send({
        name: "A",
        email: "invalid-email",
        password: "123",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should reject login with invalid data", async () => {
      const response = await request(app).post("/api/auth/login").send({
        email: "invalid-email",
        password: "",
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should reject access to /me without authentication", async () => {
      const response = await request(app).get("/api/auth/me");

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it("should clear the authentication cookie on logout", async () => {
      const response = await request(app).post("/api/auth/logout");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      const cookieHeader = response.headers["set-cookie"];

      expect(cookieHeader).toBeDefined();
      expect(String(cookieHeader)).toContain("ai-desk-token=");
      expect(String(cookieHeader)).toContain("Expires=");
    });
  });

  describe("Document listing API", () => {
    const workspaceId = "36ffa33d-0c1b-43e9-8b59-5b03a28500fd";

    async function getAuthCookie() {
      const token = await createAccessToken("user-1");
      return `ai-desk-token=${token}`;
    }

    it("should reject document listing without authentication", async () => {
      const response = await request(app).get(
        `/api/workspaces/${workspaceId}/documents`,
      );

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(mocks.findMembership).not.toHaveBeenCalled();
    });

    it("should reject invalid document filters", async () => {
      const cookie = await getAuthCookie();

      const response = await request(app)
        .get(`/api/workspaces/${workspaceId}/documents?page=0`)
        .set("Cookie", cookie);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(mocks.findMembership).not.toHaveBeenCalled();
    });

    it("should reject document listing for non-members", async () => {
      const cookie = await getAuthCookie();
      mocks.findMembership.mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/workspaces/${workspaceId}/documents`)
        .set("Cookie", cookie);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(mocks.findDocuments).not.toHaveBeenCalled();
    });

    it("should return documents and pagination successfully", async () => {
      const cookie = await getAuthCookie();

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

      mocks.countDocuments.mockResolvedValue(1);

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents?page=1&limit=10&fileType=PDF`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.documents).toHaveLength(1);
      expect(response.body.data.documents[0].id).toBe("document-1");
      expect(response.body.data.documents[0].sizeBytes).toBe("2048");

      expect(response.body.data.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });
  });

  describe("Document details API", () => {
    const workspaceId = "36ffa33d-0c1b-43e9-8b59-5b03a28500fd";
    const documentId = "document-1";

    async function getAuthCookie() {
      const token = await createAccessToken("user-1");
      return `ai-desk-token=${token}`;
    }

    it("should reject document details without authentication", async () => {
      const response = await request(app).get(
        `/api/workspaces/${workspaceId}/documents/${documentId}`,
      );

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(mocks.findMembership).not.toHaveBeenCalled();
      expect(mocks.findDocument).not.toHaveBeenCalled();
    });

    it("should reject document details for non-members", async () => {
      const cookie = await getAuthCookie();
      mocks.findMembership.mockResolvedValue(null);

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(mocks.findDocument).not.toHaveBeenCalled();
    });

    it("should return 404 when the document does not exist", async () => {
      const cookie = await getAuthCookie();
      mocks.findDocument.mockResolvedValue(null);

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it("should return document details without exposing storage information", async () => {
      const cookie = await getAuthCookie();
      const createdAt = new Date("2027-01-02T12:00:00Z");

      mocks.findDocument.mockResolvedValue({
        id: documentId,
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

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.document.id).toBe(documentId);
      expect(response.body.data.document.sizeBytes).toBe("4096");

      expect(response.body.data.document).not.toHaveProperty("storageKey");
      expect(response.body.data.document).not.toHaveProperty("storageBucket");

      expect(response.body.data.document.uploadedBy).toEqual({
        id: "user-1",
        name: "Test User",
      });

      expect(mocks.findDocument).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: documentId,
            workspaceId,
            archivedAt: null,
          },
        }),
      );
    });
  });

  describe("Document file URL API", () => {
    const workspaceId = "36ffa33d-0c1b-43e9-8b59-5b03a28500fd";
    const documentId = "document-1";

    async function getAuthCookie() {
      const token = await createAccessToken("user-1");
      return `ai-desk-token=${token}`;
    }

    const storedDocument = {
      id: documentId,
      originalName: "test.pdf",
      mimeType: "application/pdf",
      fileType: "PDF",
      storageBucket: "documents",
      storageKey: `${workspaceId}/random-file.pdf`,
    };

    it("should reject file URL requests without authentication", async () => {
      const response = await request(app).get(
        `/api/workspaces/${workspaceId}/documents/${documentId}/file`,
      );

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(mocks.findMembership).not.toHaveBeenCalled();
      expect(mocks.createSignedUrl).not.toHaveBeenCalled();
    });

    it("should reject invalid download query parameters", async () => {
      const cookie = await getAuthCookie();

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}/file?download=maybe`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(mocks.findMembership).not.toHaveBeenCalled();
      expect(mocks.createSignedUrl).not.toHaveBeenCalled();
    });

    it("should reject file URL requests from non-members", async () => {
      const cookie = await getAuthCookie();
      mocks.findMembership.mockResolvedValue(null);

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}/file`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(mocks.findDocument).not.toHaveBeenCalled();
      expect(mocks.createSignedUrl).not.toHaveBeenCalled();
    });

    it("should return 404 when the requested document does not exist", async () => {
      const cookie = await getAuthCookie();
      mocks.findDocument.mockResolvedValue(null);

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}/file`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(mocks.createSignedUrl).not.toHaveBeenCalled();
    });

    it("should return a signed URL for viewing a document", async () => {
      const cookie = await getAuthCookie();

      mocks.findDocument.mockResolvedValue(storedDocument);
      mocks.createSignedUrl.mockResolvedValue({
        data: {
          signedUrl: "https://example.com/signed-document-url",
        },
        error: null,
      });

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}/file`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.url).toBe(
        "https://example.com/signed-document-url",
      );
      expect(response.body.data.fileName).toBe("test.pdf");
      expect(response.body.data.expiresIn).toBe(300);
      expect(response.body.data.download).toBe(false);

      expect(mocks.storageFrom).toHaveBeenCalledWith("documents");
      expect(mocks.createSignedUrl).toHaveBeenCalledWith(
        storedDocument.storageKey,
        300,
        {
          download: false,
        },
      );
    });

    it("should return a download URL with the original file name", async () => {
      const cookie = await getAuthCookie();

      mocks.findDocument.mockResolvedValue({
        ...storedDocument,
        originalName: "rapor.pdf",
      });

      mocks.createSignedUrl.mockResolvedValue({
        data: {
          signedUrl: "https://example.com/download-document-url",
        },
        error: null,
      });

      const response = await request(app)
        .get(
          `/api/workspaces/${workspaceId}/documents/${documentId}/file?download=true`,
        )
        .set("Cookie", cookie);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.url).toBe(
        "https://example.com/download-document-url",
      );
      expect(response.body.data.fileName).toBe("rapor.pdf");
      expect(response.body.data.download).toBe(true);

      expect(mocks.createSignedUrl).toHaveBeenCalledWith(
        storedDocument.storageKey,
        300,
        {
          download: "rapor.pdf",
        },
      );
    });
  });

  describe("Unknown routes", () => {
    it("should return 404 for unknown endpoints", async () => {
      const response = await request(app).get("/api/unknown");

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
});
