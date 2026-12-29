import { escapeHtml } from "./escape-html.ts";

const style = `
:root { color-scheme: light dark; }
body { max-width: 38rem; margin: 2rem auto; padding: 0 1rem; font: 1.125rem/1.6 Georgia, serif; }
h1, h2, h3, h4, h5, h6 { line-height: 1.25; }
h1, .title-line { text-align: center; }
h2 { margin-top: 3rem; }
hr { width: 30%; margin: 2rem auto; }
pre { overflow-x: auto; }
figure { margin: 1.5rem 0; text-align: center; }
img { max-width: 100%; height: auto; }
.note { font-size: 0.875em; }
`;

type Options = Readonly<{
  /** Rules after the usual ones. */
  style?: string;
  author?: string;
  language?: string;
}>;

const writeAuthor = (author: string) =>
  author &&
  `<meta name="author" content="${escapeHtml(author)}">
`;
const writeLanguage = (language: string) =>
  language && ` lang="${escapeHtml(language)}"`;

/** Wraps converted content in a complete page that needs no other file. */
export function renderPage(
  title: string,
  content: string,
  { style: extraStyle = "", author = "", language = "" }: Options = {},
): string {
  // bug: page-language
  return `<!doctype html>
<html${writeLanguage(language)}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${writeAuthor(author)}<title>${escapeHtml(title)}</title>
<style>${style}${extraStyle}</style>
</head>
<body>
<main>
${content}
</main>
</body>
</html>
`;
}
