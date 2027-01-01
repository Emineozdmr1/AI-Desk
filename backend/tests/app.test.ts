import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const { queryRawMock } = vi.hoisted(() => ({
  queryRawMock: vi.fn().mockResolvedValue([{ result: 1 }]),
}));

vi.mock("../src/config/database.js", () => ({
  prisma: {
    $queryRaw: queryRawMock,
  },
}));

it("should return 503 when database is unavailable", async () => {
  queryRawMock.mockRejectedValueOnce(new Error("Database connection failed"));

  const response = await request(app).get("/api/health/ready");

  expect(response.status).toBe(503);
  expect(response.body.success).toBe(false);
  expect(response.body.status).toBe("not_ready");
  expect(response.body.database).toBe("disconnected");
});

import { app } from "../src/app.js";

describe("AI Desk API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  describe("Unknown routes", () => {
    it("should return 404 for unknown endpoints", async () => {
      const response = await request(app).get("/api/unknown");

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });
});
