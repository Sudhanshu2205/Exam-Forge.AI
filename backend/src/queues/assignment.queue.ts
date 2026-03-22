import { Queue } from "bullmq";

import { redisConnection } from "../config/redis";

export const assignmentQueue = new Queue("assignment-generation", {
  connection: redisConnection,
});

export const enqueueAssignmentGeneration = async (data: { assignmentId: string }) => {
  return assignmentQueue.add("generate-assignment", data, {
    attempts: 2,
    removeOnComplete: 50,
    removeOnFail: 50,
  });
};
