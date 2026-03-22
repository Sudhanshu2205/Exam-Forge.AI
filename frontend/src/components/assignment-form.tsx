"use client";

import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";

import { createAssignment, getAssignment } from "@/lib/api";
import { appConfig } from "@/lib/config";
import { AssignmentStatus } from "@/lib/types";
import { useAssignmentStore } from "@/store/assignment-store";

import { GenerationStatus } from "./generation-status";

const questionTypeOptions = [
  "Multiple Choice",
  "Short Answer",
  "Long Answer",
  "Case Study",
  "True / False",
];
const bloomsOptions = [
  { value: "remember", label: "Remember" },
  { value: "understand", label: "Understand" },
  { value: "apply", label: "Apply" },
  { value: "analyze", label: "Analyze" },
] as const;

export function AssignmentForm() {
  type FormState = {
    title: string;
    topic: string;
    dueDate: string;
    questionTypes: string[];
    numberOfQuestions: number;
    totalMarks: number;
    marksPerQuestion: string;
    difficultyMix: string;
    bloomsLevel: (typeof bloomsOptions)[number]["value"];
    paperDescription: string;
    additionalInstructions: string;
    sourceText: string;
    enableWebResearch: boolean;
    chaptersInput: string;
    pageStart: string;
    pageEnd: string;
    mustIncludeTopicsInput: string;
    sourceFile: File | null;
  };

  const router = useRouter();
  const socketRef = useRef<WebSocket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formState, setFormState] = useState<FormState>({
    title: "",
    topic: "",
    dueDate: "",
    questionTypes: ["Short Answer"],
    numberOfQuestions: 6,
    totalMarks: 20,
    marksPerQuestion: "",
    difficultyMix: "40% easy, 40% medium, 20% hard",
    bloomsLevel: "understand",
    paperDescription: "",
    additionalInstructions: "",
    sourceText: "",
    enableWebResearch: true,
    chaptersInput: "",
    pageStart: "",
    pageEnd: "",
    mustIncludeTopicsInput: "",
    sourceFile: null as File | null,
  });

  const {
    currentAssignmentId,
    currentStatus,
    setAssignment,
    setCurrentAssignmentId,
    setCurrentStatus,
  } = useAssignmentStore();

  useEffect(() => {
    const socket = new WebSocket(appConfig.wsUrl);
    socketRef.current = socket;

    socket.onmessage = async (event) => {
      const message = JSON.parse(event.data);
      if (
        message.type === "assignment.status" &&
        message.payload.assignmentId === currentAssignmentId
      ) {
        const nextStatus = message.payload.status as AssignmentStatus;
        setCurrentStatus(nextStatus);

        if (nextStatus === "completed" && currentAssignmentId) {
          const assignment = await getAssignment(currentAssignmentId);
          setAssignment(assignment);
          router.push(`/assignments/${currentAssignmentId}`);
        }
      }
    };

    return () => {
      socket.close();
      socketRef.current = null;
    };
  }, [currentAssignmentId, router, setAssignment, setCurrentStatus]);

  const toggleQuestionType = (value: string) => {
    setFormState((current) => {
      const exists = current.questionTypes.includes(value);
      const questionTypes = exists
        ? current.questionTypes.filter((item) => item !== value)
        : [...current.questionTypes, value];

      return {
        ...current,
        questionTypes: questionTypes.length ? questionTypes : current.questionTypes,
      };
    });
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setFormState((current) => ({ ...current, sourceFile: file }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await createAssignment({
        title: formState.title,
        topic: formState.topic,
        dueDate: formState.dueDate,
        questionTypes: formState.questionTypes,
        numberOfQuestions: formState.numberOfQuestions,
        totalMarks: formState.totalMarks,
        marksPerQuestion: formState.marksPerQuestion,
        difficultyMix: formState.difficultyMix,
        bloomsLevel: formState.bloomsLevel,
        paperDescription: formState.paperDescription,
        additionalInstructions: formState.additionalInstructions,
        sourceText: formState.sourceText,
        enableWebResearch: formState.enableWebResearch,
        chapters: formState.chaptersInput
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        pageStart: formState.pageStart,
        pageEnd: formState.pageEnd,
        mustIncludeTopics: formState.mustIncludeTopicsInput
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        sourceFile: formState.sourceFile,
      });
      setCurrentAssignmentId(response.assignmentId);
      setCurrentStatus(response.status as AssignmentStatus);
      router.push(`/assignments/${response.assignmentId}`);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to create assignment",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <form
        onSubmit={onSubmit}
        className="rounded-[2rem] border border-stone-200 bg-white/85 p-6 shadow-paper backdrop-blur md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-accent">Teacher Studio</p>
            <h2 className="mt-3 font-display text-4xl text-ink">Craft a polished assessment</h2>
          </div>
          <div className="rounded-full border border-stone-200 px-4 py-2 text-xs uppercase tracking-[0.3em] text-ink/60">
            AI assisted
          </div>
        </div>

        <div className="mt-8 grid gap-5">
          <label className="grid gap-2 text-sm font-medium text-ink">
            Assignment title
            <input
              required
              value={formState.title}
              onChange={(event) =>
                setFormState((current) => ({ ...current, title: event.target.value }))
              }
              className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              placeholder="Grade 10 Science Mid-Term"
            />
          </label>

          <label className="grid gap-2 text-sm font-medium text-ink">
            Topic or syllabus area
            <input
              value={formState.topic}
              onChange={(event) =>
                setFormState((current) => ({ ...current, topic: event.target.value }))
              }
              className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              placeholder="Photosynthesis, Indian Constitution, Quadratic Equations"
            />
            <span className="text-xs font-normal text-ink/60">
              Questions will be auto-generated from this topic and inserted into the paper, even if you do not upload notes.
            </span>
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-ink">
              Due date
              <input
                required
                type="date"
                value={formState.dueDate}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, dueDate: event.target.value }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-ink">
              Number of questions
              <input
                required
                min={1}
                type="number"
                value={formState.numberOfQuestions}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    numberOfQuestions: Number(event.target.value),
                  }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              />
            </label>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-medium text-ink">
              Total marks
              <input
                required
                min={1}
                type="number"
                value={formState.totalMarks}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    totalMarks: Number(event.target.value),
                  }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-ink">
              Marks per question
              <input
                min={1}
                type="number"
                value={formState.marksPerQuestion}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    marksPerQuestion: event.target.value,
                  }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                placeholder="Auto"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-ink">
              Bloom's level
              <select
                value={formState.bloomsLevel}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    bloomsLevel: event.target.value as (typeof bloomsOptions)[number]["value"],
                  }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              >
                {bloomsOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="grid gap-2 text-sm font-medium text-ink">
            Difficulty mix
            <input
              value={formState.difficultyMix}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  difficultyMix: event.target.value,
                }))
              }
              className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              placeholder="40% easy, 40% medium, 20% hard"
            />
          </label>

          <label className="grid gap-2 text-sm font-medium text-ink">
            What kind of paper do you want?
            <textarea
              rows={4}
              value={formState.paperDescription}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  paperDescription: event.target.value,
                }))
              }
              className="rounded-3xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              placeholder="Example: Board-style paper with 30% application questions, moderate difficulty, and one case-study section."
            />
          </label>

          <fieldset className="grid gap-3">
            <legend className="text-sm font-medium text-ink">Question types</legend>
            <div className="flex flex-wrap gap-3">
              {questionTypeOptions.map((option) => {
                const selected = formState.questionTypes.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggleQuestionType(option)}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      selected
                        ? "border-accent bg-accent text-white"
                        : "border-stone-300 bg-white text-ink"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="grid gap-2 text-sm font-medium text-ink">
            Source text or lesson notes
            <textarea
              rows={6}
              value={formState.sourceText}
              onChange={(event) =>
                setFormState((current) => ({ ...current, sourceText: event.target.value }))
              }
              className="rounded-3xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              placeholder="Paste chapter notes, learning outcomes, or rubric details here."
            />
          </label>

          <label className="grid gap-2 text-sm font-medium text-ink">
            Upload PDF, DOCX, TXT, or notes file
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md,.csv,.json,.html,.xml"
              onChange={onFileChange}
              className="rounded-2xl border border-dashed border-stone-300 bg-white px-4 py-3 text-sm text-ink/75"
            />
          </label>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium text-ink">
              Chapters or units
              <input
                value={formState.chaptersInput}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    chaptersInput: event.target.value,
                  }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                placeholder="Chapter 4, Human Heart, Unit 2"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-ink">
              Must include topics
              <input
                value={formState.mustIncludeTopicsInput}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    mustIncludeTopicsInput: event.target.value,
                  }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                placeholder="Definitions, numericals, diagram labels"
              />
            </label>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-medium text-ink">
              Page start
              <input
                min={1}
                type="number"
                value={formState.pageStart}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, pageStart: event.target.value }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                placeholder="12"
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-ink">
              Page end
              <input
                min={1}
                type="number"
                value={formState.pageEnd}
                onChange={(event) =>
                  setFormState((current) => ({ ...current, pageEnd: event.target.value }))
                }
                className="rounded-2xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
                placeholder="24"
              />
            </label>

            <label className="flex items-center gap-3 rounded-2xl border border-stone-300 bg-paper px-4 py-3 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={formState.enableWebResearch}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    enableWebResearch: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[var(--color-accent)]"
              />
              Enable automatic web research
            </label>
          </div>

          <label className="grid gap-2 text-sm font-medium text-ink">
            Additional instructions
            <textarea
              rows={4}
              value={formState.additionalInstructions}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  additionalInstructions: event.target.value,
                }))
              }
              className="rounded-3xl border border-stone-300 bg-paper px-4 py-3 outline-none transition focus:border-accent"
              placeholder="Mention chapter focus, cognitive level, or special constraints."
            />
          </label>
        </div>

        {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-8 inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Submitting..." : "Generate question paper"}
        </button>
      </form>

      <div className="space-y-6">
        <GenerationStatus status={currentStatus} />

        <div className="rounded-[2rem] border border-stone-200 bg-ink p-6 text-white shadow-paper md:p-8">
          <p className="text-sm uppercase tracking-[0.35em] text-white/60">What You Can Do</p>
          <div className="mt-6 grid gap-4 text-sm text-white/80">
            <p>Create an assignment brief with due date, marks, question count, and custom instructions.</p>
            <p>Let AI research the topic, infer commonly searched question angles, and shape the paper from your description.</p>
            <p>Upload notes, PDFs, or documents and steer the output toward selected chapters, pages, and must-cover topics.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
