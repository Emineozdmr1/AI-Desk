import { app } from "./app.js";
import { env } from "./config/env.js";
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

    server.on("error", (error) => {
      console.error("Server startup error:", error);
      process.exit(1);
    });
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    process.exit(1);
  }
}

startServer();