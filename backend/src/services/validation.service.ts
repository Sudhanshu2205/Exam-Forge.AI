import { z } from "zod";

const bloomsLevelSchema = z.enum(["remember", "understand", "apply", "analyze"]);

export const createAssignmentSchema = z.object({
  title: z.string().min(3, "Title is required"),
  topic: z.string().max(300).default(""),
  dueDate: z.string().min(1, "Due date is required"),
  questionTypes: z.array(z.string().min(1)).min(1, "Choose at least one question type"),
  numberOfQuestions: z.coerce.number().int().positive("Number of questions must be positive"),
  totalMarks: z.coerce.number().int().positive("Total marks must be positive"),
  marksPerQuestion: z.number().int().positive().optional().nullable(),
  difficultyMix: z.string().max(200).default("40% easy, 40% medium, 20% hard"),
  bloomsLevel: bloomsLevelSchema.default("understand"),
  paperDescription: z.string().max(3000).default(""),
  additionalInstructions: z.string().max(2000).default(""),
  enableWebResearch: z.boolean().default(false),
  chapters: z.array(z.string().min(1)).default([]),
  pageStart: z.number().int().positive().optional().nullable(),
  pageEnd: z.number().int().positive().optional().nullable(),
  mustIncludeTopics: z.array(z.string().min(1)).default([]),
  sourceText: z.string().max(12000).optional().default(""),
  sourceParseNotes: z.string().max(1000).optional().nullable(),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;

export const evaluationSchema = z.object({
  studentName: z.string().min(1, "Student name is required"),
  rollNo: z.string().min(1, "Roll number is required"),
  section: z.string().min(1, "Section is required"),
  answers: z
    .array(
      z.object({
        sectionIndex: z.number().int().min(0),
        questionIndex: z.number().int().min(0),
        answer: z.string().default(""),
      }),
    )
    .min(1, "At least one answer is required"),
});

export type EvaluationInput = z.infer<typeof evaluationSchema>;

export const regenerateSchema = z.object({
  sectionTitle: z.string().min(1).optional(),
});

export type RegenerateInput = z.infer<typeof regenerateSchema>;
