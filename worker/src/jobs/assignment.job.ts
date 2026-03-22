import { AssignmentModel } from "../services/assignment.model";
import { generateQuestionPaper } from "../services/generation.service";
import { gatherResearchContext } from "../services/research.service";
import { pushStatusUpdate } from "../services/status.service";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const processAssignmentJob = async (assignmentId: string) => {
  const assignment = await AssignmentModel.findById(assignmentId);
  if (!assignment) {
    throw new Error("Assignment not found");
  }

  await pushStatusUpdate(assignmentId, "analyzing");
  await wait(300);

  const researchContext =
    assignment.enableWebResearch && (assignment.topic || assignment.title)
      ? (await pushStatusUpdate(assignmentId, "researching", "Searching the web for topic context"),
        await gatherResearchContext(assignment.topic || assignment.title))
      : null;

  await pushStatusUpdate(assignmentId, "generating");
  const output = await generateQuestionPaper({
    title: assignment.title,
    topic: assignment.topic,
    questionTypes: assignment.questionTypes,
    numberOfQuestions: assignment.numberOfQuestions,
    totalMarks: assignment.totalMarks,
    marksPerQuestion: assignment.marksPerQuestion,
    difficultyMix: assignment.difficultyMix,
    bloomsLevel: assignment.bloomsLevel,
    paperDescription: assignment.paperDescription,
    additionalInstructions: assignment.additionalInstructions,
    enableWebResearch: assignment.enableWebResearch,
    chapters: assignment.chapters,
    pageStart: assignment.pageStart,
    pageEnd: assignment.pageEnd,
    mustIncludeTopics: assignment.mustIncludeTopics,
    sourceText: assignment.sourceText,
    sourceFileName: assignment.sourceFileName,
    sourceParseNotes: assignment.sourceParseNotes,
    researchContext,
  });

  await wait(300);
  await pushStatusUpdate(assignmentId, "structuring");

  assignment.output = output;
  assignment.status = "completed";
  assignment.errorMessage = null;
  await assignment.save();

  await pushStatusUpdate(assignmentId, "completed");
};
