import { Request, Response } from "express";

import { broadcastAssignmentStatus } from "../services/status-bus.service";

export const broadcastStatusUpdate = async (req: Request, res: Response) => {
  const { assignmentId, status, message } = req.body as {
    assignmentId?: string;
    status?: string;
    message?: string;
  };

  if (!assignmentId || !status) {
    return res.status(400).json({ message: "assignmentId and status are required" });
  }

  await broadcastAssignmentStatus({ assignmentId, status, message });
  return res.status(202).json({ ok: true });
};
