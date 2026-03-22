import { appConfig } from "./config";
import {
  AssignmentListResponse,
  AssignmentRecord,
  EvaluationResult,
  StudentAnswerPayload,
} from "./types";

export interface CreateAssignmentPayload {
  title: string;
  topic: string;
  dueDate: string;
  questionTypes: string[];
  numberOfQuestions: number;
  totalMarks: number;
  marksPerQuestion: string;
  difficultyMix: string;
  bloomsLevel: "remember" | "understand" | "apply" | "analyze";
  paperDescription: string;
  additionalInstructions: string;
  sourceText: string;
  enableWebResearch: boolean;
  chapters: string[];
  pageStart: string;
  pageEnd: string;
  mustIncludeTopics: string[];
  sourceFile: File | null;
}

export const createAssignment = async (payload: CreateAssignmentPayload) => {
  const formData = new FormData();
  formData.set("title", payload.title);
  formData.set("topic", payload.topic);
  formData.set("dueDate", payload.dueDate);
  formData.set("questionTypes", JSON.stringify(payload.questionTypes));
  formData.set("numberOfQuestions", String(payload.numberOfQuestions));
  formData.set("totalMarks", String(payload.totalMarks));
  formData.set("marksPerQuestion", payload.marksPerQuestion);
  formData.set("difficultyMix", payload.difficultyMix);
  formData.set("bloomsLevel", payload.bloomsLevel);
  formData.set("paperDescription", payload.paperDescription);
  formData.set("additionalInstructions", payload.additionalInstructions);
  formData.set("sourceText", payload.sourceText);
  formData.set("enableWebResearch", String(payload.enableWebResearch));
  formData.set("chapters", JSON.stringify(payload.chapters));
  formData.set("pageStart", payload.pageStart);
  formData.set("pageEnd", payload.pageEnd);
  formData.set("mustIncludeTopics", JSON.stringify(payload.mustIncludeTopics));

  if (payload.sourceFile) {
    formData.set("sourceFile", payload.sourceFile);
  }

  const response = await fetch(`${appConfig.apiBaseUrl}/assignments`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message ?? "Failed to create assignment");
  }

  return response.json() as Promise<{
    assignmentId: string;
    jobId: string;
    status: string;
  }>;
};

export const getAssignment = async (assignmentId: string) => {
  const response = await fetch(`${appConfig.apiBaseUrl}/assignments/${assignmentId}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to fetch assignment");
  }

  return response.json() as Promise<AssignmentRecord>;
};

export const listAssignments = async () => {
  const response = await fetch(`${appConfig.apiBaseUrl}/assignments`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to fetch assignments");
  }

  return response.json() as Promise<AssignmentListResponse>;
};

export const evaluateAssignment = async (
  assignmentId: string,
  payload: StudentAnswerPayload,
) => {
  const response = await fetch(`${appConfig.apiBaseUrl}/assignments/${assignmentId}/evaluate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message ?? "Unable to evaluate assignment");
  }

  return response.json() as Promise<EvaluationResult>;
};

export const regenerateAssignment = async (
  assignmentId: string,
  payload?: { sectionTitle?: string },
) => {
  const response = await fetch(`${appConfig.apiBaseUrl}/assignments/${assignmentId}/regenerate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload ?? {}),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message ?? "Unable to regenerate assignment");
  }

  return response.json() as Promise<{
    assignmentId: string;
    jobId: string;
    status: string;
  }>;
};

export const getAssignmentPdfUrl = (assignmentId: string) =>
  `${appConfig.apiBaseUrl}/assignments/${assignmentId}/export.pdf`;
