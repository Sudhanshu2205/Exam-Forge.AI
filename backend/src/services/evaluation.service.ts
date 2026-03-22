import { env } from "../config/env";
import { EvaluationInput } from "./validation.service";

type AssignmentLike = {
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
};

const buildLaggingAreas = (questionText: string, answer: string, sampleAnswer?: string) => {
  const laggingAreas: string[] = [];
  const normalizedAnswer = answer.trim().toLowerCase();
  const normalizedQuestion = questionText.toLowerCase();
  const keywords = (sampleAnswer ?? "")
    .toLowerCase()
    .split(/\W+/)
    .filter((token) => token.length > 4);

  if (!normalizedAnswer) {
    return ["No answer submitted"];
  }

  if (normalizedAnswer.split(/\s+/).length < 8) {
    laggingAreas.push("Answer is too brief");
  }

  if (keywords.length) {
    const overlap = keywords.filter((token) => normalizedAnswer.includes(token));
    if (overlap.length < Math.max(1, Math.ceil(keywords.length / 3))) {
      laggingAreas.push("Missing key topic concepts");
    }
  }

  if (/example|application|use/i.test(normalizedQuestion) && !/example|for instance|such as/i.test(normalizedAnswer)) {
    laggingAreas.push("Missing concrete example");
  }

  if (/compare|differentiate|difference/i.test(normalizedQuestion) && !/whereas|while|however|difference/i.test(normalizedAnswer)) {
    laggingAreas.push("Comparison is incomplete");
  }

  return laggingAreas;
};

const buildImprovementTips = (laggingAreas: string[]) => {
  const tips = new Set<string>();

  for (const area of laggingAreas) {
    if (area === "No answer submitted") {
      tips.add("Attempt every question, even with short points, to avoid zero marks.");
    }
    if (area === "Answer is too brief") {
      tips.add("Write 2 to 4 complete points instead of a one-line answer.");
    }
    if (area === "Missing key topic concepts") {
      tips.add("Include the main definitions, terms, or steps from the topic.");
    }
    if (area === "Missing concrete example") {
      tips.add("Add at least one real example or use case to strengthen the answer.");
    }
    if (area === "Comparison is incomplete") {
      tips.add("Use contrast words like 'whereas' or 'however' to compare both sides clearly.");
    }
  }

  return [...tips];
};

const scoreWithFallback = (
  question: {
    marks: number;
    kind?: string;
    correctOption?: number | null;
    sampleAnswer?: string;
  },
  answer: string,
) => {
  const normalizedAnswer = answer.trim().toLowerCase();
  if (!normalizedAnswer) {
    return {
      score: 0,
      feedback: "No answer submitted.",
    };
  }

  if (question.kind === "mcq") {
    const expected = question.correctOption;
    const selected = Number(normalizedAnswer);
    const isCorrect = Number.isInteger(expected) && expected === selected;
    return {
      score: isCorrect ? question.marks : 0,
      feedback: isCorrect ? "Correct option selected." : "Selected option is not correct.",
    };
  }

  const keywords = (question.sampleAnswer ?? "")
    .toLowerCase()
    .split(/\W+/)
    .filter((token) => token.length > 4);
  const overlap = keywords.filter((token) => normalizedAnswer.includes(token)).length;
  const coverage = keywords.length ? overlap / keywords.length : 0.5;
  const lengthFactor = Math.min(normalizedAnswer.split(/\s+/).length / 40, 1);
  const score = Math.max(
    1,
    Math.round(question.marks * Math.min(1, coverage * 0.7 + lengthFactor * 0.3)),
  );

  return {
    score,
    feedback:
      coverage > 0.5
        ? "Good coverage of the expected ideas. Add one more concrete example to improve."
        : "The answer is partially correct but misses some expected concepts.",
  };
};

const evaluateWithAi = async (
  assignment: AssignmentLike,
  submission: EvaluationInput,
) => {
  if (!env.OPENROUTER_API_KEY) {
    return null;
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: env.OPENROUTER_MODEL,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You evaluate student exam answers. Return JSON only with totalScore, totalPossible, feedback, laggingAreas, improvementTips, and results[{sectionIndex,questionIndex,score,maxScore,feedback,laggingAreas}].",
        },
        {
          role: "user",
          content: JSON.stringify({
            assignmentTitle: assignment.title,
            questions: assignment.output?.sections ?? [],
            submission,
          }),
        },
      ],
    }),
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as {
      totalScore: number;
      totalPossible: number;
      feedback: string;
      laggingAreas: string[];
      improvementTips: string[];
      results: Array<{
        sectionIndex: number;
        questionIndex: number;
        score: number;
        maxScore: number;
        feedback: string;
        laggingAreas?: string[];
      }>;
    };
  } catch {
    return null;
  }
};

export const evaluateSubmission = async (
  assignment: AssignmentLike,
  submission: EvaluationInput,
) => {
  const aiEvaluation = await evaluateWithAi(assignment, submission);
  if (aiEvaluation) {
    return aiEvaluation;
  }

  const results = submission.answers.map((item) => {
    const question =
      assignment.output?.sections[item.sectionIndex]?.questions[item.questionIndex];

    if (!question) {
      return {
        sectionIndex: item.sectionIndex,
        questionIndex: item.questionIndex,
        score: 0,
        maxScore: 0,
        feedback: "Question not found.",
      };
    }

    const fallback = scoreWithFallback(question, item.answer);
    const laggingAreas = buildLaggingAreas(question.text, item.answer, question.sampleAnswer);
    return {
      sectionIndex: item.sectionIndex,
      questionIndex: item.questionIndex,
      score: Math.min(question.marks, fallback.score),
      maxScore: question.marks,
      feedback: fallback.feedback,
      laggingAreas,
    };
  });

  const totalScore = results.reduce((sum, item) => sum + item.score, 0);
  const totalPossible = results.reduce((sum, item) => sum + item.maxScore, 0);
  const laggingAreas = [...new Set(results.flatMap((item) => item.laggingAreas ?? []))];
  const improvementTips = buildImprovementTips(laggingAreas);

  return {
    totalScore,
    totalPossible,
    feedback:
      totalPossible === 0
        ? "No evaluable answers were found."
        : "Evaluation completed. Review per-question feedback for improvements.",
    laggingAreas,
    improvementTips,
    results,
  };
};
