import { Request, Response } from "express";

import { enqueueAssignmentGeneration } from "../queues/assignment.queue";
import {
  appendSubmissionToAssignment,
  createAssignmentRecord,
  getAssignmentById,
  listAssignments,
  updateAssignmentForRegeneration,
} from "../services/assignment.service";
import { evaluateSubmission } from "../services/evaluation.service";
import { buildAssignmentPdf } from "../services/pdf.service";
import { extractSourceMaterial } from "../services/source-material.service";
import {
  CreateAssignmentInput,
  evaluationSchema,
  regenerateSchema,
  createAssignmentSchema,
} from "../services/validation.service";

const parseStringList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap((item) => parseStringList(item));
  }

  if (typeof value !== "string") {
    return [];
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed)
        ? parsed.map((item) => String(item).trim()).filter(Boolean)
        : [];
    } catch {
      return [];
    }
  }

  return trimmed
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const parseBoolean = (value: unknown) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }

  return false;
};

const parseOptionalNumber = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

const parseBody = async (req: Request): Promise<CreateAssignmentInput> => {
  const sourceFile = req.file;
  const extractedSource = await extractSourceMaterial(sourceFile, req.body.sourceText);

  return createAssignmentSchema.parse({
    title: req.body.title,
    topic: req.body.topic ?? "",
    dueDate: req.body.dueDate,
    questionTypes: parseStringList(req.body.questionTypes),
    numberOfQuestions: req.body.numberOfQuestions,
    totalMarks: req.body.totalMarks,
    marksPerQuestion: parseOptionalNumber(req.body.marksPerQuestion),
    difficultyMix: req.body.difficultyMix ?? "40% easy, 40% medium, 20% hard",
    bloomsLevel: req.body.bloomsLevel ?? "understand",
    paperDescription: req.body.paperDescription ?? "",
    additionalInstructions: req.body.additionalInstructions ?? "",
    enableWebResearch: parseBoolean(req.body.enableWebResearch),
    chapters: parseStringList(req.body.chapters),
    pageStart: parseOptionalNumber(req.body.pageStart),
    pageEnd: parseOptionalNumber(req.body.pageEnd),
    mustIncludeTopics: parseStringList(req.body.mustIncludeTopics),
    sourceText: extractedSource.sourceText,
    sourceParseNotes: extractedSource.sourceParseNotes,
  });
};

export const createAssignment = async (req: Request, res: Response) => {
  const validated = await parseBody(req);
  const assignment = await createAssignmentRecord({
    ...validated,
    dueDate: new Date(validated.dueDate),
    sourceFileName: req.file?.originalname ?? null,
    status: "queued",
  });

  const job = await enqueueAssignmentGeneration({
    assignmentId: assignment.id,
  });

  assignment.jobId = job.id ?? null;
  await assignment.save();

  res.status(201).json({
    assignmentId: assignment.id,
    jobId: job.id,
    status: assignment.status,
  });
};

export const fetchAssignment = async (req: Request, res: Response) => {
  const assignment = await getAssignmentById(String(req.params.assignmentId));

  if (!assignment) {
    return res.status(404).json({ message: "Assignment not found" });
  }

  return res.json(assignment);
};

export const fetchAssignments = async (_req: Request, res: Response) => {
  const assignments = await listAssignments();
  const stats = {
    total: assignments.length,
    generating: assignments.filter((item) =>
      ["queued", "analyzing", "researching", "generating", "structuring"].includes(item.status),
    ).length,
    completed: assignments.filter((item) => item.status === "completed").length,
  };

  return res.json({
    items: assignments,
    stats,
  });
};

export const evaluateAssignmentSubmission = async (req: Request, res: Response) => {
  const assignment = await getAssignmentById(String(req.params.assignmentId));
  if (!assignment || !assignment.output) {
    return res.status(404).json({ message: "Assignment not found or not generated yet" });
  }

  const submission = evaluationSchema.parse(req.body);
  const evaluation = await evaluateSubmission(
    assignment as {
      title: string;
      output?: {
        sections: Array<{
          title: string;
          questions: Array<{
            text: string;
            marks: number;
            kind?: string;
            options?: string[];
            correctOption?: number | null;
            sampleAnswer?: string;
          }>;
        }>;
      };
    },
    submission,
  );

  await appendSubmissionToAssignment(String(req.params.assignmentId), {
    ...submission,
    ...evaluation,
    submittedAt: new Date(),
  });

  return res.json(evaluation);
};

export const regenerateAssignment = async (req: Request, res: Response) => {
  const assignmentId = String(req.params.assignmentId);
  const assignment = await getAssignmentById(assignmentId);

  if (!assignment) {
    return res.status(404).json({ message: "Assignment not found" });
  }

  const parsed = regenerateSchema.parse(req.body ?? {});
  const message = parsed.sectionTitle
    ? `Regenerating requested paper with focus on ${parsed.sectionTitle}.`
    : "Regenerating paper.";

  await updateAssignmentForRegeneration(assignmentId, message);
  const job = await enqueueAssignmentGeneration({ assignmentId });

  return res.json({
    assignmentId,
    jobId: job.id,
    status: "queued",
  });
};

export const exportAssignmentPdf = async (req: Request, res: Response) => {
  const assignment = await getAssignmentById(String(req.params.assignmentId));
  if (!assignment || !assignment.output) {
    return res.status(404).json({ message: "Assignment not found or not generated yet" });
  }

  const pdfBuffer = await buildAssignmentPdf(
    assignment as {
      title: string;
      topic?: string;
      dueDate?: string | Date;
      output?: {
        sections: Array<{
          title: string;
          instruction: string;
          questions: Array<{
            text: string;
            marks: number;
            difficulty?: string;
            options?: string[];
          }>;
        }>;
      };
    },
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${assignment.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "examforge-paper"}.pdf"`,
  );

  return res.send(pdfBuffer);
};

export const healthCheck = (_req: Request, res: Response) => {
  res.json({ ok: true, service: "backend" });
};
