import { Schema, model, models } from "mongoose";

const questionSchema = new Schema(
  {
    kind: { type: String, default: "short" },
    text: { type: String, required: true },
    difficulty: { type: String, required: true },
    marks: { type: Number, required: true },
    options: { type: [String], default: [] },
    correctOption: { type: Number, default: null },
    sampleAnswer: { type: String, default: "" },
    answerSpaceLines: { type: Number, default: 4 },
    bloomsLevel: { type: String, default: "understand" },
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

const assignmentSchema = new Schema(
  {
    title: { type: String, required: true },
    topic: { type: String, default: "" },
    dueDate: { type: Date, required: true },
    questionTypes: { type: [String], default: [] },
    numberOfQuestions: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    marksPerQuestion: { type: Number, default: null },
    difficultyMix: { type: String, default: "40% easy, 40% medium, 20% hard" },
    bloomsLevel: { type: String, default: "understand" },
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
    status: { type: String, default: "queued" },
    output: {
      sections: { type: [sectionSchema], default: [] },
      summary: { type: String, default: "" },
    },
    errorMessage: { type: String, default: null },
  },
  { timestamps: true },
);

export const AssignmentModel =
  models.Assignment || model("Assignment", assignmentSchema);
