import { buildScopedSourceText } from "./source-scope.service";

export const buildQuestionPaperPrompt = (assignment: {
  title: string;
  topic?: string;
  questionTypes: string[];
  numberOfQuestions: number;
  totalMarks: number;
  marksPerQuestion?: number | null;
  difficultyMix?: string;
  bloomsLevel?: "remember" | "understand" | "apply" | "analyze";
  paperDescription?: string;
  additionalInstructions?: string;
  enableWebResearch?: boolean;
  chapters?: string[];
  pageStart?: number | null;
  pageEnd?: number | null;
  mustIncludeTopics?: string[];
  sourceText?: string;
  sourceFileName?: string | null;
  sourceParseNotes?: string | null;
  researchContext?: {
    summary: string;
    relatedTopics: string[];
    commonQuestions: string[];
  } | null;
}) => {
  const scopedSourceText = buildScopedSourceText(assignment);

  return [
    "You are generating a structured exam paper.",
    "Return valid JSON only with this shape:",
    '{"sections":[{"title":"","instruction":"","questions":[{"kind":"short","text":"","difficulty":"easy","marks":2,"options":[],"correctOption":null,"sampleAnswer":"","answerSpaceLines":4,"bloomsLevel":"understand"}]}],"summary":""}',
    `Title: ${assignment.title}`,
    `Topic: ${assignment.topic || assignment.title}`,
    `Question types: ${assignment.questionTypes.join(", ")}`,
    `Question count: ${assignment.numberOfQuestions}`,
    `Total marks: ${assignment.totalMarks}`,
    `Preferred marks per question: ${assignment.marksPerQuestion ?? "Auto"}`,
    `Difficulty mix: ${assignment.difficultyMix ?? "Not specified"}`,
    `Bloom's taxonomy level: ${assignment.bloomsLevel ?? "understand"}`,
    `Requested paper description: ${assignment.paperDescription ?? "None"}`,
    `Teacher instructions: ${assignment.additionalInstructions ?? "None"}`,
    `Must include topics: ${(assignment.mustIncludeTopics?.join(", ") || "None")}`,
    `Selected chapters: ${(assignment.chapters?.join(", ") || "Not specified")}`,
    `Page range: ${assignment.pageStart && assignment.pageEnd ? `${assignment.pageStart}-${assignment.pageEnd}` : "Not specified"}`,
    `Uploaded source file: ${assignment.sourceFileName ?? "Not provided"}`,
    `Source extraction note: ${assignment.sourceParseNotes ?? "None"}`,
    `Web research enabled: ${assignment.enableWebResearch ? "Yes" : "No"}`,
    `Research summary: ${assignment.researchContext?.summary ?? "Not provided"}`,
    `Related researched topics: ${assignment.researchContext?.relatedTopics.join(", ") || "None"}`,
    `Common web search questions: ${assignment.researchContext?.commonQuestions.join(" | ") || "None"}`,
    `Scoped source material: ${(scopedSourceText || "Not provided").slice(0, 5000)}`,
    "If a topic is provided, auto-generate meaningful exam questions directly from that topic even when no source file is uploaded.",
    "Do not output placeholder wording like 'question 1' or generic filler text.",
    "Every generated question must be exam-ready and specific to the given topic, source material, or researched context.",
    "Insert the generated topic-based questions directly into the final question paper sections.",
    "Difficulty must only be easy, medium, or hard.",
    "For MCQ questions, set kind to mcq and provide exactly 4 options plus the correctOption index.",
    "For short and long answers, provide a concise sampleAnswer and a suitable answerSpaceLines value.",
    "Use the research summary and common web search questions to infer frequently discussed angles for the topic when web research is enabled.",
    "Respect chapter and page constraints when source material is available, and prefer source-grounded questions over generic questions.",
    "If the teacher described the paper style, reflect that style clearly in the sections and question wording.",
    "Distribute marks sensibly and group questions into at least two sections when possible.",
  ].join("\n");
};
