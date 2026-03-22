import cors from "cors";
import express from "express";
import { createServer } from "http";

import { connectDatabase } from "./config/database";
import { env } from "./config/env";
import { verifyRedisConnection } from "./config/redis";
import { assignmentRouter } from "./routes/assignment.routes";
import { internalRouter } from "./routes/internal.routes";
import { attachWebsocketServer } from "./websocket/socket.server";

const bootstrap = async () => {
  await connectDatabase(env.MONGO_URI);
  await verifyRedisConnection();

  const app = express();
  const server = createServer(app);

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", assignmentRouter);
  app.use("/internal", internalRouter);

  app.use(
    (
      error: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      res.status(400).json({
        message: error.message || "Unexpected server error",
      });
    },
  );

  attachWebsocketServer(server);

  server.listen(env.PORT, () => {
    console.log(`Backend listening on http://localhost:${env.PORT}`);
  });
};

bootstrap().catch((error) => {
  if ((error as NodeJS.ErrnoException).code === "ECONNREFUSED") {
    console.error(
      `Failed to start backend: Redis is not reachable at ${env.REDIS_URL}. Start Redis first, then rerun the server.`,
    );
  } else {
    console.error("Failed to start backend", error);
  }
  process.exit(1);
});
