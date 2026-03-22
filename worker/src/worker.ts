import { Worker } from "bullmq";

import { connectDatabase } from "./config/database";
import { env } from "./config/env";
import { redisConnection, verifyRedisConnection } from "./config/redis";
import { processAssignmentJob } from "./jobs/assignment.job";
import { pushStatusUpdate } from "./services/status.service";

const bootstrap = async () => {
  await connectDatabase(env.MONGO_URI);
  await verifyRedisConnection();

  const worker = new Worker(
    "assignment-generation",
    async (job) => {
      await processAssignmentJob(String(job.data.assignmentId));
    },
    { connection: redisConnection },
  );

  worker.on("completed", (job) => {
    console.log(`Completed job ${job.id}`);
  });

  worker.on("failed", async (job, error) => {
    const assignmentId = String(job?.data.assignmentId ?? "");
    console.error(`Failed job ${job?.id}`, error);
    if (assignmentId) {
      await pushStatusUpdate(assignmentId, "failed", error.message);
    }
  });

  console.log("Worker is listening for assignment-generation jobs");
};

bootstrap().catch((error) => {
  if ((error as NodeJS.ErrnoException).code === "ECONNREFUSED") {
    console.error(
      `Failed to start worker: Redis is not reachable at ${env.REDIS_URL}. Start Redis first, then rerun the worker.`,
    );
  } else {
    console.error("Failed to start worker", error);
  }
  process.exit(1);
});
