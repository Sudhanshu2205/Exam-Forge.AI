interface ResearchContext {
  summary: string;
  relatedTopics: string[];
  commonQuestions: string[];
}

const toSentenceList = (input: unknown): string[] => {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((item) => String(item).trim())
    .filter(Boolean);
};

const fetchJson = async <T>(url: string) => {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "ExamForgeAI/0.1",
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as T;
};

const fetchWikipediaSummary = async (topic: string) => {
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    topic,
  )}&format=json&utf8=1&srlimit=1`;
  const searchData = await fetchJson<{
    query?: { search?: Array<{ title: string }> };
  }>(searchUrl);
  const title = searchData.query?.search?.[0]?.title;

  if (!title) {
    return { summary: "", relatedTopics: [] };
  }

  const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const summaryData = await fetchJson<{
    extract?: string;
    titles?: { normalized?: string };
  }>(summaryUrl);

  const relatedTopics = title
    .split(/[,:()-]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 5);

  return {
    summary: summaryData.extract ?? "",
    relatedTopics,
  };
};

const fetchCommonQuestions = async (topic: string) => {
  const query = `${topic} exam questions`;
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(
    query,
  )}`;
  const data = await fetchJson<[string, string[]]>(url);
  const suggestions = toSentenceList(data[1]);

  return suggestions
    .map((suggestion) => suggestion.trim())
    .filter(Boolean)
    .slice(0, 8);
};

export const gatherResearchContext = async (topic: string): Promise<ResearchContext | null> => {
  const normalizedTopic = topic.trim();
  if (!normalizedTopic) {
    return null;
  }

  try {
    const [wiki, commonQuestions] = await Promise.all([
      fetchWikipediaSummary(normalizedTopic),
      fetchCommonQuestions(normalizedTopic),
    ]);

    if (!wiki.summary && !commonQuestions.length) {
      return null;
    }

    return {
      summary: wiki.summary.slice(0, 1500),
      relatedTopics: wiki.relatedTopics,
      commonQuestions,
    };
  } catch {
    return null;
  }
};
