import Link from "next/link";

import { AssignmentWorkspace } from "@/components/assignment-workspace";
import { getAssignment } from "@/lib/api";

export default async function AssignmentOutputPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const assignment = await getAssignment(id);

  return (
    <main className="min-h-screen bg-[#efe8db] px-4 py-8 md:px-8 md:py-12">
      <section className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-accent">Generated Output</p>
            <h1 className="mt-2 font-display text-4xl text-ink">Exam workspace</h1>
          </div>
          <div className="flex gap-3">
            <div className="rounded-full border border-stone-300 px-4 py-2 text-sm text-ink/70">
              Status: {assignment.status}
            </div>
            <Link
              href="/"
              className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm text-ink/70"
            >
              Dashboard
            </Link>
          </div>
        </div>

        <AssignmentWorkspace initialAssignment={assignment} />
      </section>
    </main>
  );
}
