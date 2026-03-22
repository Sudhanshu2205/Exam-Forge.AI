import { Schema, model, models } from "mongoose";

const questionSchema = new Schema(
  {
    kind: {
      type: String,
      enum: ["mcq", "short", "long"],
      default: "short",
    },
    text: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: true,
    },
    marks: { type: Number, required: true, min: 1 },
    options: { type: [String], default: [] },
    correctOption: { type: Number, default: null },
    sampleAnswer: { type: String, default: "" },
    answerSpaceLines: { type: Number, default: 4 },
    bloomsLevel: {
      type: String,
      enum: ["remember", "understand", "apply", "analyze"],
      default: "understand",
    },
  },
  { _id: false },
);

const sectionSchema = new Schema(
  {
    title: { type: String, required: true },
    instruction: { type: String, required: true },
    questions: { type: [questionSchema], default: [] },
  },
  { _id: false },
);

const submissionAnswerSchema = new Schema(
  {
    sectionIndex: { type: Number, required: true },
    questionIndex: { type: Number, required: true },
    answer: { type: String, default: "" },
  },
  { _id: false },
);

const submissionResultSchema = new Schema(
  {
    sectionIndex: { type: Number, required: true },
    questionIndex: { type: Number, required: true },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    feedback: { type: String, default: "" },
    laggingAreas: { type: [String], default: [] },
  },
  { _id: false },
);

const submissionSchema = new Schema(
  {
    studentName: { type: String, required: true },
    rollNo: { type: String, required: true },
    section: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
    totalScore: { type: Number, required: true },
    totalPossible: { type: Number, required: true },
    feedback: { type: String, default: "" },
    laggingAreas: { type: [String], default: [] },
    improvementTips: { type: [String], default: [] },
    answers: { type: [submissionAnswerSchema], default: [] },
    results: { type: [submissionResultSchema], default: [] },
  },
  { _id: false },
);

const assignmentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    topic: { type: String, default: "" },
    dueDate: { type: Date, required: true },
    questionTypes: { type: [String], default: [] },
    numberOfQuestions: { type: Number, required: true, min: 1 },
    totalMarks: { type: Number, required: true, min: 1 },
    marksPerQuestion: { type: Number, default: null },
    difficultyMix: { type: String, default: "40% easy, 40% medium, 20% hard" },
    bloomsLevel: {
      type: String,
      enum: ["remember", "understand", "apply", "analyze"],
      default: "understand",
    },
    paperDescription: { type: String, default: "" },
    additionalInstructions: { type: String, default: "" },
    enableWebResearch: { type: Boolean, default: false },
    chapters: { type: [String], default: [] },
    pageStart: { type: Number, default: null },
    pageEnd: { type: Number, default: null },
    mustIncludeTopics: { type: [String], default: [] },
    sourceText: { type: String, default: "" },
    sourceFileName: { type: String, default: null },
    sourceParseNotes: { type: String, default: null },
    status: {
      type: String,
      enum: [
        "draft",
        "queued",
        "analyzing",
        "researching",
        "generating",
        "structuring",
        "completed",
        "failed",
      ],
      default: "queued",
    },
    output: {
      sections: { type: [sectionSchema], default: [] },
      summary: { type: String, default: "" },
    },
    submissions: { type: [submissionSchema], default: [] },
    jobId: { type: String, default: null },
    errorMessage: { type: String, default: null },
  },
  { timestamps: true },
);

export const AssignmentModel =
  models.Assignment || model("Assignment", assignmentSchema);
