import { env } from "../config/env";

export const pushStatusUpdate = async (
  assignmentId: string,
  status: string,
  message?: string,
) => {
  await fetch(env.BACKEND_INTERNAL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      assignmentId,
      status,
      message,
    }),
  });
};
