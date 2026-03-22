import { Router } from "express";
import multer from "multer";

import {
  createAssignment,
  evaluateAssignmentSubmission,
  exportAssignmentPdf,
  fetchAssignments,
  fetchAssignment,
  healthCheck,
  regenerateAssignment,
} from "../controllers/assignment.controller";
import { asyncHandler } from "../utils/async-handler";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

export const assignmentRouter = Router();

assignmentRouter.get("/health", healthCheck);
assignmentRouter.get("/assignments", asyncHandler(fetchAssignments));
assignmentRouter.post(
  "/assignments",
  upload.single("sourceFile"),
  asyncHandler(createAssignment),
);
assignmentRouter.get("/assignments/:assignmentId", asyncHandler(fetchAssignment));
assignmentRouter.post(
  "/assignments/:assignmentId/evaluate",
  asyncHandler(evaluateAssignmentSubmission),
);
assignmentRouter.post(
  "/assignments/:assignmentId/regenerate",
  asyncHandler(regenerateAssignment),
);
assignmentRouter.get(
  "/assignments/:assignmentId/export.pdf",
  asyncHandler(exportAssignmentPdf),
);
