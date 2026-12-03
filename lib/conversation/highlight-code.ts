import hljs from "highlight.js/lib/core";
import java from "highlight.js/lib/languages/java";
import csharp from "highlight.js/lib/languages/csharp";

const JAVA = "java";
const CSHARP = "csharp";

hljs.registerLanguage(JAVA, java);
hljs.registerLanguage(CSHARP, csharp);

export const highlightCode = (code: string): string | null => {
  const javaMarker =
    /\b(?:System\.out\.(?:print|println)|import\s+java\.)/.test(code);
  const csharpMarker = /\b(?:Console\.Write(?:Line)?|using\s+System\b)/.test(
    code,
  );

  if (javaMarker !== csharpMarker) {
    return hljs.highlight(code, {
      language: javaMarker ? JAVA : CSHARP,
    }).value;
  }

  if (javaMarker && csharpMarker) {
    return null;
  }

  const result = hljs.highlightAuto(code, [JAVA, CSHARP]);
  if (
    !result.language ||
    result.relevance < 5 ||
    result.relevance - (result.secondBest?.relevance ?? 0) < 3
  ) {
    return null;
  }

  return result.value;
};
