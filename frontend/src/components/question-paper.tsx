import { AssignmentRecord } from "@/lib/types";

const difficultyStyles = {
  easy: "bg-emerald-100 text-emerald-900",
  medium: "bg-amber-100 text-amber-900",
  hard: "bg-rose-100 text-rose-900",
};

export function QuestionPaper({
  assignment,
  showAnswerAreas = true,
}: {
  assignment: AssignmentRecord;
  showAnswerAreas?: boolean;
}) {
  let globalQuestionIndex = 0;
  const formattedDueDate = assignment.dueDate
    ? assignment.dueDate.slice(0, 10)
    : "Not set";

  return (
    <article className="rounded-[2rem] border border-stone-200 bg-paper p-6 shadow-paper md:p-10">
      <header className="border-b border-stone-300 pb-6 text-center">
        <p className="text-sm uppercase tracking-[0.35em] text-accent">ExamForge AI</p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-ink">
          {assignment.title}
        </h1>
        <p className="mt-2 text-sm uppercase tracking-[0.3em] text-ink/55">
          {assignment.topic || "General Assessment"}
        </p>
        <p className="mt-2 text-sm text-ink/70">
          Due {formattedDueDate}
        </p>
      </header>

      <section className="grid gap-4 border-b border-stone-300 py-6 text-sm md:grid-cols-3">
        <div>
          <p className="text-ink/60">Student Name</p>
          <div className="mt-3 h-px bg-stone-400" />
        </div>
        <div>
          <p className="text-ink/60">Roll Number</p>
          <div className="mt-3 h-px bg-stone-400" />
        </div>
        <div>
          <p className="text-ink/60">Section</p>
          <div className="mt-3 h-px bg-stone-400" />
        </div>
      </section>

      <div className="space-y-8 py-6">
        {assignment.output?.sections?.map((section, sectionIndex) => (
          <section key={`${section.title}-${sectionIndex}`}>
            <div className="flex flex-col gap-2 border-b border-stone-200 pb-3 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="font-display text-2xl text-ink">{section.title}</h2>
                <p className="text-sm text-ink/70">{section.instruction}</p>
              </div>
            </div>

            <ol className="mt-5 space-y-5">
              {section.questions.map((question, questionIndex) => {
                globalQuestionIndex += 1;

                return (
                  <li
                    key={`${question.text}-${questionIndex}`}
                    className="rounded-2xl border border-stone-200 bg-white/80 p-4"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div className="max-w-3xl">
                        <p className="text-base leading-7 text-ink">
                          {globalQuestionIndex}. {question.text}
                        </p>
                        {question.kind === "mcq" && question.options?.length ? (
                          <ul className="mt-3 space-y-2 text-sm text-ink/85">
                            {question.options.map((option, optionIndex) => (
                              <li key={`${option}-${optionIndex}`} className="flex gap-3">
                                <span className="font-medium text-ink">
                                  {String.fromCharCode(65 + optionIndex)}.
                                </span>
                                <span>{option}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {showAnswerAreas && question.kind !== "mcq" ? (
                          <div className="mt-4 space-y-3">
                            {Array.from({ length: Math.max(2, question.answerSpaceLines ?? 4) }).map(
                              (_, lineIndex) => (
                                <div
                                  key={lineIndex}
                                  className="h-6 border-b border-dashed border-stone-300"
                                />
                              ),
                            )}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                        <span
                          className={`rounded-full px-3 py-1 ${difficultyStyles[question.difficulty]}`}
                        >
                          {question.difficulty}
                        </span>
                        <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-900">
                          {question.bloomsLevel ?? "understand"}
                        </span>
                        <span className="rounded-full bg-stone-100 px-3 py-1 text-stone-700">
                          {question.marks} marks
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </article>
  );
}
