import Link from "next/link";

import { listAssignments } from "@/lib/api";
import { AssignmentListResponse } from "@/lib/types";

const statusTone: Record<string, string> = {
  queued: "bg-amber-100 text-amber-900",
  analyzing: "bg-orange-100 text-orange-900",
  researching: "bg-sky-100 text-sky-900",
  generating: "bg-indigo-100 text-indigo-900",
  structuring: "bg-violet-100 text-violet-900",
  completed: "bg-emerald-100 text-emerald-900",
  failed: "bg-rose-100 text-rose-900",
  draft: "bg-stone-100 text-stone-800",
};

export default async function HomePage() {
  let data: AssignmentListResponse = {
    items: [],
    stats: {
      total: 0,
      generating: 0,
      completed: 0,
    },
  };

  try {
    data = await listAssignments();
  } catch {
    data = {
      items: [],
      stats: {
        total: 0,
        generating: 0,
        completed: 0,
      },
    };
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(18,111,147,0.18),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(201,111,59,0.22),_transparent_35%),linear-gradient(180deg,_#f4efe3_0%,_#ece4d4_100%)] px-4 py-8 md:px-8 md:py-12">
      <section className="mx-auto max-w-7xl">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-stone-200 bg-white/80 p-8 shadow-paper backdrop-blur">
            <p className="text-sm uppercase tracking-[0.35em] text-accent">ExamForge AI</p>
            <h1 className="mt-4 max-w-3xl font-display text-5xl leading-tight text-ink md:text-6xl">
              Generate, attempt, and evaluate exams with AI.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-ink/75">
              Build structured papers from topics, PDFs, notes, and web research, then
              let students attempt them and get AI-powered feedback.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/assignments/new"
                className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-ink/90"
              >
                + Create New Assignment
              </Link>
              <Link
                href="#recent-exams"
                className="rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:border-accent"
              >
                View Recent Exams
              </Link>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-[1.75rem] border border-stone-200 bg-[#0f2e3b] p-6 text-white shadow-paper">
              <p className="text-xs uppercase tracking-[0.3em] text-white/60">Total Exams</p>
              <p className="mt-4 font-display text-5xl">{data.stats.total}</p>
            </div>
            <div className="rounded-[1.75rem] border border-stone-200 bg-white/80 p-6 shadow-paper">
              <p className="text-xs uppercase tracking-[0.3em] text-ink/55">Generating</p>
              <p className="mt-4 font-display text-5xl text-ink">{data.stats.generating}</p>
            </div>
            <div className="rounded-[1.75rem] border border-stone-200 bg-white/80 p-6 shadow-paper">
              <p className="text-xs uppercase tracking-[0.3em] text-ink/55">Completed</p>
              <p className="mt-4 font-display text-5xl text-ink">{data.stats.completed}</p>
            </div>
          </div>
        </div>

        <section
          id="recent-exams"
          className="mt-8 rounded-[2rem] border border-stone-200 bg-white/80 p-6 shadow-paper backdrop-blur md:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-accent">Recent Exams</p>
              <h2 className="mt-3 font-display text-3xl text-ink">Dashboard</h2>
            </div>
            <Link
              href="/assignments/new"
              className="rounded-full border border-stone-300 bg-white px-5 py-2 text-sm font-semibold text-ink transition hover:border-accent"
            >
              Create another
            </Link>
          </div>

          <div className="mt-6 grid gap-4">
            {data.items.length ? (
              data.items.map((assignment) => (
                <Link
                  key={assignment._id}
                  href={`/assignments/${assignment._id}`}
                  className="flex flex-col gap-4 rounded-[1.5rem] border border-stone-200 bg-[#fcfaf5] p-5 transition hover:-translate-y-0.5 hover:border-accent md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-ink/45">
                      {assignment.topic || "General"}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold text-ink">{assignment.title}</h3>
                    <p className="mt-2 text-sm text-ink/65">
                      {assignment.numberOfQuestions} questions | {assignment.totalMarks} marks
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] ${statusTone[assignment.status] ?? statusTone.draft}`}
                    >
                      {assignment.status}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-stone-300 bg-white/60 p-8 text-center text-ink/65">
                No assignments yet. Create your first AI-powered exam.
              </div>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
