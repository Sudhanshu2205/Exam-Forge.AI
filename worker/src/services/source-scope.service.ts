const normalizeWhitespace = (value: string) =>
  value
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const sliceAroundMatches = (paragraphs: string[], chapters: string[]) => {
  const loweredChapters = chapters.map((chapter) => chapter.toLowerCase());
  const matched = paragraphs.filter((paragraph) =>
    loweredChapters.some((chapter) => paragraph.toLowerCase().includes(chapter)),
  );

  if (!matched.length) {
    return "";
  }

  return matched.slice(0, 12).join("\n\n");
};

const slicePageRange = (sourceText: string, pageStart?: number | null, pageEnd?: number | null) => {
  if (!pageStart || !pageEnd || pageStart > pageEnd) {
    return "";
  }

  const pagePattern = /(?:^|\n)\s*(?:page|p\.)\s*(\d{1,4})\s*(?:\n|$)/gi;
  const matches = [...sourceText.matchAll(pagePattern)];
  if (!matches.length) {
    return "";
  }

  const pageSections = matches.map((match, index) => {
    const pageNumber = Number(match[1]);
    const startIndex = match.index ?? 0;
    const endIndex = index < matches.length - 1 ? matches[index + 1].index ?? sourceText.length : sourceText.length;

    return {
      pageNumber,
      text: sourceText.slice(startIndex, endIndex).trim(),
    };
  });

  return pageSections
    .filter((section) => section.pageNumber >= pageStart && section.pageNumber <= pageEnd)
    .map((section) => section.text)
    .join("\n\n");
};

export const buildScopedSourceText = (assignment: {
  sourceText?: string;
  chapters?: string[];
  pageStart?: number | null;
  pageEnd?: number | null;
}) => {
  const sourceText = normalizeWhitespace(assignment.sourceText ?? "");
  if (!sourceText) {
    return "";
  }

  const paragraphs = sourceText
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const chapterSlice = assignment.chapters?.length
    ? sliceAroundMatches(paragraphs, assignment.chapters)
    : "";
  const pageSlice = slicePageRange(sourceText, assignment.pageStart, assignment.pageEnd);

  const scoped = [chapterSlice, pageSlice].filter(Boolean).join("\n\n");
  return (scoped || sourceText).slice(0, 6000);
};
