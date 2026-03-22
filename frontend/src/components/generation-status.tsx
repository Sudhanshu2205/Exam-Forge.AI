"use client";

import { AssignmentStatus } from "@/lib/types";

const statusMap: Record<AssignmentStatus, string> = {
  draft: "Waiting for submission",
  queued: "Queued for generation",
  analyzing: "Analyzing your source material",
  researching: "Searching the web for latest topic context",
  generating: "Generating questions with AI",
  structuring: "Structuring the final paper",
  completed: "Question paper ready",
  failed: "Generation failed",
};

const progressMap: Record<AssignmentStatus, number> = {
  draft: 0,
  queued: 10,
  analyzing: 30,
  researching: 50,
  generating: 72,
  structuring: 90,
  completed: 100,
  failed: 100,
};

export function GenerationStatus({ status }: { status: AssignmentStatus | null }) {
  if (!status) {
    return null;
  }

  return (
    <div className="rounded-[2rem] border border-stone-200 bg-white/85 p-6 text-sm text-ink shadow-paper">
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium">Live generation status</p>
        <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
      </div>
      <p className="mt-2 text-ink/80">{statusMap[status]}</p>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-stone-200">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,_#c96f3b_0%,_#0f6f93_100%)] transition-all duration-500"
          style={{ width: `${progressMap[status]}%` }}
        />
      </div>
      <div className="mt-5 grid gap-3 text-xs uppercase tracking-[0.25em] text-ink/55 md:grid-cols-4">
        {["analyzing", "researching", "generating", "structuring"].map((step) => {
          const isActive = progressMap[status] >= progressMap[step as AssignmentStatus];
          return (
            <div
              key={step}
              className={`rounded-full px-3 py-2 text-center ${
                isActive ? "bg-ink text-white" : "bg-stone-100 text-ink/55"
              }`}
            >
              {step}
            </div>
          );
        })}
      </div>
    </div>
  );
}
