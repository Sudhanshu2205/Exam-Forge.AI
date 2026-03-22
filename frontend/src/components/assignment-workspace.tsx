"use client";

import { useEffect, useRef, useState } from "react";

import { appConfig } from "@/lib/config";
import {
  AssignmentRecord,
  AssignmentStatus,
  EvaluationResult,
  StudentAnswerPayload,
} from "@/lib/types";
import {
  evaluateAssignment,
  getAssignment,
  getAssignmentPdfUrl,
  regenerateAssignment,
} from "@/lib/api";

import { GenerationStatus } from "./generation-status";
import { QuestionPaper } from "./question-paper";

const pendingStatuses: AssignmentStatus[] = [
  "queued",
  "analyzing",
  "researching",
  "generating",
  "structuring",
];

export function AssignmentWorkspace({
  initialAssignment,
}: {
  initialAssignment: AssignmentRecord;
}) {
  const [assignment, setAssignment] = useState(initialAssignment);
  const [mode, setMode] = useState<"teacher" | "attempt">("teacher");
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [studentInfo, setStudentInfo] = useState({
    studentName: "",
    rollNo: "",
    section: "",
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!pendingStatuses.includes(assignment.status)) {
      return;
    }

    if (socketRef.current) {
      return;
    }

    const socket = new WebSocket(appConfig.wsUrl);
    socketRef.current = socket;

    socket.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      if (
        message.type === "assignment.status" &&
        message.payload.assignmentId === assignment._id
      ) {
        setAssignment((current) => ({
          ...current,
          status: message.payload.status as AssignmentStatus,
          errorMessage: message.payload.message ?? current.errorMessage,
        }));

        if (message.payload.status === "completed") {
          const latest = await getAssignment(assignment._id);
          setAssignment(latest);
          socket.close();
          socketRef.current = null;
        }
      }
    };

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [assignment._id, assignment.status]);

  useEffect(() => {
    if (!timerRunning) {
      return;
    }

    const interval = window.setInterval(() => {
      setTimerSeconds((current) => current + 1);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (assignment.submissions?.length && !evaluation) {
      const latestSubmission = assignment.submissions[assignment.submissions.length - 1];
      setEvaluation({
        totalScore: latestSubmission.totalScore,
        totalPossible: latestSubmission.totalPossible,
        feedback: latestSubmission.feedback,
        laggingAreas: latestSubmission.laggingAreas,
        improvementTips: latestSubmission.improvementTips,
        results: latestSubmission.results,
      });
    }
  }, [assignment.submissions, evaluation]);

  const flattenedQuestions =
    assignment.output?.sections.flatMap((section, sectionIndex) =>
      section.questions.map((question, questionIndex) => ({
        sectionTitle: section.title,
        sectionIndex,
        questionIndex,
        question,
      })),
    ) ?? [];

  const onEvaluate = async () => {
    setIsEvaluating(true);
    try {
      const payload: StudentAnswerPayload = {
        ...studentInfo,
        answers: flattenedQuestions.map((item) => ({
          sectionIndex: item.sectionIndex,
          questionIndex: item.questionIndex,
          answer: answers[`${item.sectionIndex}-${item.questionIndex}`] ?? "",
        })),
      };
      const result = await evaluateAssignment(assignment._id, payload);
      setEvaluation(result);
      const latest = await getAssignment(assignment._id);
      setAssignment(latest);
      setTimerRunning(false);
    } finally {
      setIsEvaluating(false);
    }
  };

  const onRegenerate = async () => {
    setIsRegenerating(true);
    try {
      await regenerateAssignment(assignment._id);
      const refreshed = await getAssignment(assignment._id);
      setAssignment(refreshed);
      setMode("teacher");
    } finally {
      setIsRegenerating(false);
    }
  };

  const timerLabel = new Date(timerSeconds * 1000).toISOString().slice(11, 19);

  if (pendingStatuses.includes(assignment.status)) {
    return (
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <GenerationStatus status={assignment.status} />
        <div className="rounded-[2rem] border border-stone-200 bg-white/85 p-6 shadow-paper md:p-8">
          <p className="text-sm uppercase tracking-[0.35em] text-accent">Live Preview</p>
          <h2 className="mt-3 font-display text-3xl text-ink">{assignment.title}</h2>
          <div className="mt-6 grid gap-3 text-sm text-ink/75">
            <p>Topic: {assignment.topic || "General assessment"}</p>
            <p>Web research: {assignment.enableWebResearch ? "Enabled" : "Disabled"}</p>
            <p>Question types: {assignment.questionTypes.join(", ")}</p>
            <p>Bloom&apos;s level: {assignment.bloomsLevel ?? "understand"}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-accent">Exam Workspace</p>
          <h2 className="mt-2 font-display text-4xl text-ink">{assignment.title}</h2>
        </div>
        <div className="flex gap-3">
          <a
            href={getAssignmentPdfUrl(assignment._id)}
            className="rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-semibold text-ink"
          >
            Download PDF
          </a>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-semibold text-ink disabled:opacity-60"
          >
            {isRegenerating ? "Regenerating..." : "Regenerate"}
          </button>
          <button
            type="button"
            onClick={() => setMode("teacher")}
            className={`rounded-full px-5 py-2 text-sm font-semibold ${
              mode === "teacher" ? "bg-ink text-white" : "border border-stone-300 bg-white text-ink"
            }`}
          >
            Teacher View
          </button>
          <button
            type="button"
            onClick={() => setMode("attempt")}
            className={`rounded-full px-5 py-2 text-sm font-semibold ${
              mode === "attempt" ? "bg-ink text-white" : "border border-stone-300 bg-white text-ink"
            }`}
          >
            Attempt Mode
          </button>
        </div>
      </div>

      {mode === "teacher" ? (
        <QuestionPaper assignment={assignment} showAnswerAreas />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-[2rem] border border-stone-200 bg-white/85 p-6 shadow-paper md:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-stone-200 bg-[#fcfaf5] px-4 py-3">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-ink/45">Test Timer</p>
                <p className="mt-1 font-display text-3xl text-ink">{timerLabel}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning(true)}
                  className="rounded-full bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white"
                >
                  Start
                </button>
                <button
                  type="button"
                  onClick={() => setTimerRunning(false)}
                  className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink"
                >
                  Pause
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(0);
                  }}
                  className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="grid gap-2 text-sm font-medium text-ink">
                Student name
                <input
                  value={studentInfo.studentName}
                  onChange={(event) =>
                    setStudentInfo((current) => ({
                      ...current,
                      studentName: event.target.value,
                    }))
                  }
                  className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Roll no
                <input
                  value={studentInfo.rollNo}
                  onChange={(event) =>
                    setStudentInfo((current) => ({
                      ...current,
                      rollNo: event.target.value,
                    }))
                  }
                  className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium text-ink">
                Section
                <input
                  value={studentInfo.section}
                  onChange={(event) =>
                    setStudentInfo((current) => ({
                      ...current,
                      section: event.target.value,
                    }))
                  }
                  className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                />
              </label>
            </div>

            <div className="mt-6 space-y-5">
              {flattenedQuestions.map((item, index) => (
                <div key={`${item.sectionIndex}-${item.questionIndex}`} className="rounded-[1.5rem] border border-stone-200 bg-[#fcfaf5] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.25em] text-ink/45">
                        {item.sectionTitle}
                      </p>
                      <p className="mt-2 text-base leading-7 text-ink">
                        {index + 1}. {item.question.text}
                      </p>
                    </div>
                    <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-stone-700">
                      {item.question.marks} marks
                    </span>
                  </div>

                  {item.question.kind === "mcq" ? (
                    <div className="mt-4 grid gap-3">
                      {item.question.options?.map((option, optionIndex) => (
                        <label
                          key={`${option}-${optionIndex}`}
                          className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm text-ink"
                        >
                          <input
                            type="radio"
                            name={`question-${item.sectionIndex}-${item.questionIndex}`}
                            value={String(optionIndex)}
                            checked={
                              answers[`${item.sectionIndex}-${item.questionIndex}`] ===
                              String(optionIndex)
                            }
                            onChange={(event) =>
                              setAnswers((current) => ({
                                ...current,
                                [`${item.sectionIndex}-${item.questionIndex}`]:
                                  event.target.value,
                              }))
                            }
                            className="accent-[var(--color-accent)]"
                          />
                          <span>
                            {String.fromCharCode(65 + optionIndex)}. {option}
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-4">
                      <textarea
                        rows={Math.max(4, item.question.answerSpaceLines ?? 4)}
                        value={answers[`${item.sectionIndex}-${item.questionIndex}`] ?? ""}
                        onChange={(event) =>
                          setAnswers((current) => ({
                            ...current,
                            [`${item.sectionIndex}-${item.questionIndex}`]: event.target.value,
                          }))
                        }
                        className="w-full rounded-[1.5rem] border border-stone-300 bg-white px-4 py-3 text-sm leading-7 text-ink outline-none transition focus:border-accent"
                        placeholder="Write your answer here..."
                      />
                      <p className="mt-2 text-xs text-ink/55">
                        Word count:{" "}
                        {(answers[`${item.sectionIndex}-${item.questionIndex}`] ?? "")
                          .trim()
                          .split(/\s+/)
                          .filter(Boolean).length}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onEvaluate}
              disabled={isEvaluating}
              className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isEvaluating ? "Evaluating..." : "Evaluate with AI"}
            </button>
          </div>

          <div className="rounded-[2rem] border border-stone-200 bg-[#0f2e3b] p-6 text-white shadow-paper md:p-8">
            <p className="text-sm uppercase tracking-[0.35em] text-white/60">Evaluation Panel</p>
            {evaluation ? (
              <div className="mt-6 space-y-4">
                <div>
                  <p className="text-white/65">Score</p>
                  <p className="mt-2 font-display text-5xl">
                    {evaluation.totalScore}/{evaluation.totalPossible}
                  </p>
                </div>
                <p className="text-sm leading-7 text-white/80">{evaluation.feedback}</p>
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                  <p className="text-sm font-semibold">Where You Are Lagging</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {evaluation.laggingAreas.length ? (
                      evaluation.laggingAreas.map((area) => (
                        <span
                          key={area}
                          className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide"
                        >
                          {area}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-white/75">No major lagging area detected.</span>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                  <p className="text-sm font-semibold">How To Improve</p>
                  <ul className="mt-3 space-y-2 text-sm text-white/75">
                    {evaluation.improvementTips.length ? (
                      evaluation.improvementTips.map((tip) => <li key={tip}>{tip}</li>)
                    ) : (
                      <li>Keep practicing to strengthen consistency and depth.</li>
                    )}
                  </ul>
                </div>
                <div className="space-y-3">
                  {evaluation.results.map((result) => (
                    <div
                      key={`${result.sectionIndex}-${result.questionIndex}`}
                      className="rounded-2xl border border-white/15 bg-white/5 p-4"
                    >
                      <p className="text-sm font-semibold">
                        Q{result.questionIndex + 1}: {result.score}/{result.maxScore}
                      </p>
                      <p className="mt-2 text-sm text-white/75">{result.feedback}</p>
                      {result.laggingAreas?.length ? (
                        <p className="mt-2 text-xs uppercase tracking-wide text-white/55">
                          Lagging: {result.laggingAreas.join(", ")}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-6 text-sm leading-7 text-white/75">
                Submit student answers from Attempt Mode to get AI scoring and feedback per question.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
