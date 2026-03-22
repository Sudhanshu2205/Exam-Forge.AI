import PDFDocument from "pdfkit";

type AssignmentLike = {
  title: string;
  topic?: string;
  dueDate?: string | Date;
  output?: {
    sections: Array<{
      title: string;
      instruction: string;
      questions: Array<{
        text: string;
        marks: number;
        difficulty?: string;
        options?: string[];
      }>;
    }>;
  };
};

export const buildAssignmentPdf = async (assignment: AssignmentLike) => {
  const doc = new PDFDocument({
    margin: 50,
    size: "A4",
  });

  const chunks: Buffer[] = [];
  doc.on("data", (chunk) => chunks.push(Buffer.from(chunk)));

  const finished = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  doc.fontSize(22).text("ExamForge AI", { align: "center" });
  doc.moveDown(0.4);
  doc.fontSize(18).text(assignment.title, { align: "center" });
  doc.moveDown(0.2);
  doc.fontSize(11).fillColor("#666").text(assignment.topic || "General Assessment", {
    align: "center",
  });
  doc.fillColor("#000");
  doc.moveDown();
  doc.fontSize(10).text(`Due: ${String(assignment.dueDate ?? "").slice(0, 10) || "Not set"}`);

  doc.moveDown();
  doc.fontSize(12).text("Student Name: ______________________________");
  doc.text("Roll Number: ______________________________");
  doc.text("Section: ______________________________");

  doc.moveDown();

  for (const section of assignment.output?.sections ?? []) {
    doc.fontSize(15).text(section.title);
    doc.moveDown(0.2);
    doc.fontSize(10).fillColor("#555").text(section.instruction);
    doc.fillColor("#000");
    doc.moveDown(0.5);

    section.questions.forEach((question, questionIndex) => {
      doc
        .fontSize(11)
        .text(
          `${questionIndex + 1}. ${question.text} (${question.difficulty ?? "medium"} | ${question.marks} marks)`,
          { paragraphGap: 4 },
        );

      if (question.options?.length) {
        question.options.forEach((option, optionIndex) => {
          doc.fontSize(10).text(`   ${String.fromCharCode(65 + optionIndex)}. ${option}`);
        });
      } else {
        doc.moveDown(0.3);
        doc.fontSize(10).text("   ________________________________________________");
        doc.text("   ________________________________________________");
      }

      doc.moveDown(0.7);
    });

    doc.moveDown();
  }

  doc.end();
  return finished;
};
