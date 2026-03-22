export type Difficulty = "easy" | "medium" | "hard";
export type QuestionKind = "mcq" | "short" | "long";
export type BloomsLevel = "remember" | "understand" | "apply" | "analyze";

export type AssignmentStatus =
  | "draft"
  | "queued"
  | "analyzing"
  | "researching"
  | "generating"
  | "structuring"
  | "completed"
  | "failed";

export interface Question {
  kind: QuestionKind;
  text: string;
  difficulty: Difficulty;
  marks: number;
  options?: string[];
  correctOption?: number | null;
  sampleAnswer?: string;
  answerSpaceLines?: number;
  bloomsLevel?: BloomsLevel;
}

export interface QuestionSection {
  title: string;
  instruction: string;
  questions: Question[];
}

export interface AssignmentOutput {
  sections: QuestionSection[];
  summary: string;
}

export interface SubmissionAnswer {
  sectionIndex: number;
  questionIndex: number;
  answer: string;
}

export interface SubmissionReviewItem {
  sectionIndex: number;
  questionIndex: number;
  score: number;
  maxScore: number;
  feedback: string;
  laggingAreas?: string[];
}

export interface SubmissionRecord {
  studentName: string;
  rollNo: string;
  section: string;
  submittedAt: string;
  totalScore: number;
  totalPossible: number;
  feedback: string;
  laggingAreas: string[];
  improvementTips: string[];
  answers: SubmissionAnswer[];
  results: SubmissionReviewItem[];
}

export interface AssignmentRecord {
  _id: string;
  title: string;
  topic?: string;
  dueDate: string;
  questionTypes: string[];
  numberOfQuestions: number;
  totalMarks: number;
  marksPerQuestion?: number | null;
  difficultyMix?: string;
  bloomsLevel?: BloomsLevel;
  paperDescription?: string;
  additionalInstructions: string;
  enableWebResearch?: boolean;
  chapters?: string[];
  pageStart?: number | null;
  pageEnd?: number | null;
  mustIncludeTopics?: string[];
  sourceText?: string;
  sourceFileName?: string | null;
  sourceParseNotes?: string | null;
  status: AssignmentStatus;
  output?: AssignmentOutput;
  submissions?: SubmissionRecord[];
  errorMessage?: string | null;
}

export interface DashboardStats {
  total: number;
  generating: number;
  completed: number;
}

export interface AssignmentListResponse {
  items: AssignmentRecord[];
  stats: DashboardStats;
}

export interface StudentAnswerPayload {
  studentName: string;
  rollNo: string;
  section: string;
  answers: SubmissionAnswer[];
}

export interface EvaluationResult {
  totalScore: number;
  totalPossible: number;
  feedback: string;
  laggingAreas: string[];
  improvementTips: string[];
  results: SubmissionReviewItem[];
}
