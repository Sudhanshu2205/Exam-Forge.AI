import Link from "next/link";

import { AssignmentForm } from "@/components/assignment-form";

export default function NewAssignmentPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(201,111,59,0.18),_transparent_35%),linear-gradient(180deg,_#f6f1e6_0%,_#f0eadf_48%,_#efe8db_100%)] px-4 py-8 md:px-8 md:py-12">
      <section className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm uppercase tracking-[0.4em] text-accent">Assignment Creation</p>
            <h1 className="mt-4 font-display text-5xl leading-tight text-ink md:text-6xl">
              Build a real exam, not just a prompt.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-ink/75">
              Configure question types, difficulty, Bloom&apos;s level, web research,
              document source, and the exact style of paper you want.
            </p>
          </div>
          <Link
            href="/"
            className="rounded-full border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:border-accent"
          >
            Back to Dashboard
          </Link>
        </div>

        <AssignmentForm />
      </section>
    </main>
  );
}
