import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

const TEXT_MIME_TYPES = new Set([
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/xml",
  "text/xml",
  "text/html",
]);

const stripMarkup = (value: string) =>
  value
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeText = (value: string) =>
  value
    .replace(/\u0000/g, " ")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 12000);

const isTextLikeFile = (file: Express.Multer.File) => {
  if (TEXT_MIME_TYPES.has(file.mimetype)) {
    return true;
  }

  const lowerName = file.originalname.toLowerCase();
  return [".txt", ".md", ".csv", ".json", ".html", ".xml"].some((extension) =>
    lowerName.endsWith(extension),
  );
};

export const extractSourceMaterial = async (
  file: Express.Multer.File | undefined,
  sourceTextInput?: unknown,
) => {
  const typedSourceText = typeof sourceTextInput === "string" ? sourceTextInput : "";
  const manualSourceText = normalizeText(typedSourceText);

  if (!file) {
    return {
      sourceText: manualSourceText,
      sourceParseNotes: null as string | null,
    };
  }

  let extractedText = "";
  let sourceParseNotes: string | null = null;
  const lowerName = file.originalname.toLowerCase();

  try {
    if (isTextLikeFile(file)) {
      extractedText = file.buffer.toString("utf-8");
      if (file.mimetype === "text/html" || lowerName.endsWith(".html") || lowerName.endsWith(".xml")) {
        extractedText = stripMarkup(extractedText);
      }
    } else if (file.mimetype === "application/pdf" || lowerName.endsWith(".pdf")) {
      const parser = new PDFParse({ data: file.buffer });
      const parsed = await parser.getText();
      extractedText = parsed.text;
      await parser.destroy();
    } else if (
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      lowerName.endsWith(".docx")
    ) {
      const parsed = await mammoth.extractRawText({ buffer: file.buffer });
      extractedText = parsed.value;
    } else {
      sourceParseNotes =
        "The uploaded file type was stored as a reference, but only text, PDF, and DOCX extraction are currently supported.";
    }
  } catch (error) {
    sourceParseNotes =
      error instanceof Error
        ? `We could not fully extract the uploaded file: ${error.message}`
        : "We could not fully extract the uploaded file.";
  }

  const combinedText = normalizeText([manualSourceText, extractedText].filter(Boolean).join("\n\n"));

  return {
    sourceText: combinedText,
    sourceParseNotes,
  };
};
