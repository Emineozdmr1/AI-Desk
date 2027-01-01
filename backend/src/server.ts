
import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/database.js";
import { connectDatabase } from "./config/database.js";

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    const server = app.listen(env.PORT, () => {
      console.log(
        `🚀 AI Desk API is running at http://localhost:${env.PORT}`
      );
      console.log(`Environment: ${env.NODE_ENV}`);
    });

    let isShuttingDown = false;

    const shutdown = (signal: string) => {
      if (isShuttingDown) return;

      isShuttingDown = true;
      console.log(`\n${signal} received. Shutting down gracefully...`);

      server.close(async (error) => {
        if (error) {
          console.error("HTTP server shutdown error:", error);
          process.exitCode = 1;
        }

        try {
          await prisma.$disconnect();
          console.log("✅ Database connection closed.");
        } catch (disconnectError) {
          console.error("Database shutdown error:", disconnectError);
          process.exitCode = 1;
        }
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));

    server.on("error", (error) => {
      console.error("Server error:", error);
      process.exitCode = 1;
      shutdown("SERVER_ERROR");
    });
  } catch (error) {
    console.error("❌ Server startup failed:", error);

    try {
      await prisma.$disconnect();
    } catch (disconnectError) {
      console.error("Database disconnect error:", disconnectError);
    }

    process.exitCode = 1;
  }
}

void startServer();
