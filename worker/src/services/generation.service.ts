import OpenAI from "openai";
import { z } from "zod";

import { env } from "../config/env";
import { buildQuestionPaperPrompt } from "./prompt.service";

const responseSchema = z.object({
  sections: z.array(
    z.object({
      title: z.string(),
      instruction: z.string(),
      questions: z.array(
        z.object({
          kind: z.enum(["mcq", "short", "long"]),
          text: z.string(),
          difficulty: z.enum(["easy", "medium", "hard"]),
          marks: z.number().int().positive(),
          options: z.array(z.string()).optional().default([]),
          correctOption: z.number().int().min(0).max(3).optional().nullable(),
          sampleAnswer: z.string().optional().default(""),
          answerSpaceLines: z.number().int().positive().optional().default(4),
          bloomsLevel: z.enum(["remember", "understand", "apply", "analyze"]).optional().default("understand"),
        }),
      ),
    }),
  ),
  summary: z.string(),
});

const splitIntoIdeas = (text: string) =>
  text
    .replace(/\r/g, " ")
    .split(/[\n.?!;:]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 25)
    .slice(0, 24);

const extractConcepts = (text: string) => {
  const tokens = text.match(/[A-Za-z][A-Za-z-]{3,}/g) ?? [];
  const counts = new Map<string, number>();

  for (const token of tokens) {
    const normalized = token.toLowerCase();
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .map(([token]) => token)
    .filter((token) => !["which", "these", "their", "there", "about", "because", "question"].includes(token))
    .slice(0, 12);
};

const toTitleCase = (value: string) =>
  value.replace(/\b\w/g, (char) => char.toUpperCase());

const buildDistractors = (concepts: string[], answer: string) => {
  const normalizedAnswer = answer.toLowerCase();
  const distractors = concepts
    .filter((concept) => concept !== normalizedAnswer)
    .slice(0, 3)
    .map((concept) => toTitleCase(concept));

  while (distractors.length < 3) {
    distractors.push(`Related concept ${String.fromCharCode(66 + distractors.length)}`);
  }

  return distractors;
};

const buildTopicSeedPrompts = (topic: string) => [
  `Define ${topic} and explain its core purpose.`,
  `List the main features or characteristics of ${topic}.`,
  `Explain the importance of ${topic} with a suitable example.`,
  `Differentiate ${topic} from a closely related concept.`,
  `Describe a practical application of ${topic}.`,
  `Explain a common problem, challenge, or misconception related to ${topic}.`,
  `Why is ${topic} important in real-world use?`,
  `Analyze how ${topic} works step by step.`,
];

const fallbackGenerate = (assignment: {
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
  sourceText?: string;
  researchContext?: {
    summary: string;
    relatedTopics: string[];
    commonQuestions: string[];
  } | null;
}) => {
  const questionTypes = assignment.questionTypes.length
    ? assignment.questionTypes
    : ["Short Answer", "Application"];
  const marksPerQuestion =
    assignment.marksPerQuestion ?? Math.max(1, Math.floor(assignment.totalMarks / assignment.numberOfQuestions));
  const topic = assignment.topic || assignment.title;
  const sourceIdeas = splitIntoIdeas(
    [assignment.sourceText ?? "", assignment.researchContext?.summary ?? ""].filter(Boolean).join(". "),
  );
  const concepts = extractConcepts(
    [assignment.sourceText ?? "", assignment.researchContext?.summary ?? "", topic].join(" "),
  );
  const topicSeeds = buildTopicSeedPrompts(topic);
  const seededPrompts = [
    ...sourceIdeas,
    ...(assignment.researchContext?.commonQuestions ?? []),
    ...(assignment.researchContext?.relatedTopics ?? []).map(
      (item) => `Explain the role of ${item} in ${topic}.`,
    ),
    ...topicSeeds,
  ].filter(Boolean);

  const resolveKind = (label: string) => {
    if (/multiple choice|mcq/i.test(label)) {
      return "mcq" as const;
    }
    if (/long/i.test(label)) {
      return "long" as const;
    }
    return "short" as const;
  };
  const buildQuestion = (index: number, label: string, difficulty: "easy" | "medium" | "hard") => {
    const kind = resolveKind(label);
    const seed =
      seededPrompts[index % Math.max(1, seededPrompts.length)] ??
      `Explain the core idea of ${topic}.`;
    const primaryConcept = concepts[index % Math.max(1, concepts.length)] ?? topic;
    const promptText =
      kind === "mcq"
        ? `Which statement best describes ${primaryConcept} in the context of ${topic}?`
        : /^how |^why |^what |^which |^explain |^describe/i.test(seed)
          ? seed
          : `Explain ${seed} with reference to ${topic}.`;
    const correctOptionText = toTitleCase(primaryConcept);
    const distractors = buildDistractors(concepts, primaryConcept);
    const options = [correctOptionText, ...distractors];

    return {
      kind,
      text: promptText,
      difficulty,
      marks: marksPerQuestion,
      options: kind === "mcq" ? options : [],
      correctOption: kind === "mcq" ? 0 : null,
      sampleAnswer:
        kind === "mcq"
          ? `${correctOptionText} is the best answer because it directly fits the topic context.`
          : `A strong answer should explain ${primaryConcept} clearly and connect it to ${topic} with at least one example.`,
      answerSpaceLines: kind === "long" ? 8 : kind === "short" ? 4 : 1,
      bloomsLevel: assignment.bloomsLevel ?? "understand",
    };
  };

  return {
    summary: `Generated a paper for ${assignment.title}${assignment.topic ? ` on ${assignment.topic}` : ""} using local source heuristics because live AI output was unavailable.`,
    sections: [
      {
        title: "Section A",
        instruction: "Attempt all questions.",
        questions: Array.from({ length: Math.max(1, Math.ceil(assignment.numberOfQuestions / 2)) }).map((_, index) =>
          buildQuestion(index, questionTypes[index % questionTypes.length], "easy"),
        ),
      },
      {
        title: "Section B",
        instruction: "Answer any remaining questions.",
        questions: Array.from({ length: Math.max(1, Math.floor(assignment.numberOfQuestions / 2)) }).map((_, index) =>
          buildQuestion(index, questionTypes[(index + 1) % questionTypes.length], index % 2 === 0 ? "medium" : "hard"),
        ),
      },
    ],
  };
};

export const generateQuestionPaper = async (assignment: {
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
  if (!env.OPENROUTER_API_KEY) {
    return fallbackGenerate(assignment);
  }

  const client = new OpenAI({
    apiKey: env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
  });

  try {
    const completion = await client.chat.completions.create({
      model: env.OPENROUTER_MODEL,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You generate structured exam papers for teachers, including MCQ options when appropriate, and always respond with valid JSON only.",
        },
        {
          role: "user",
          content: buildQuestionPaperPrompt(assignment),
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      return fallbackGenerate(assignment);
    }

    return responseSchema.parse(JSON.parse(raw));
  } catch {
    return fallbackGenerate(assignment);
  }
};
