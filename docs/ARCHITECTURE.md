# Architecture

A React page and one Node process. The server keeps one session in memory and its
files in a temporary directory. It converts by running outside programs.

## Roles

`eslint.config.js` enforces this table. A file outside it fails lint.

| Role             | Paths                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| VIEW             | `client/src/**/*.tsx`                                                                                                                       |
| CONTROLLER       | `client/src/api`, `client/src/session`, `server/http`, `server/workflows`                                                                   |
| STATE            | `server/session`                                                                                                                            |
| PURE             | `server/conversion`, `shared`, `client/src/files/*.ts`                                                                                      |
| DATA             | `data`, `client/src/tokens.css`                                                                                                             |
| PLATFORM-AMBIENT | `server/platform`, `client/src/session/session-key.ts`                                                                                      |
| Entry points     | `server/main.ts`, `server/read-pdf.ts`, `server/prepare-docx.ts`, `server/prepare-html.ts`, `server/prepare-epub.ts`, `client/src/main.tsx` |

There is no PURE-CORE, MODEL or REMOTE. Design tokens are the custom properties in
`client/src/tokens.css`.

## Flow

1. The page sends a request with the session identifier in a header, never in a URL.
2. `server/http` checks it against a schema in `shared` and calls a workflow.
3. The workflow asks `server/session` for the next state and uses the ports for effects.
4. The reply is the whole session. The page shows it and asks again each second while a job runs.

`server/workflows/ports.ts` declares the ports. Failures cross roles as `Result` values.

## State

| State                               | Class        | Place                                     |
| ----------------------------------- | ------------ | ----------------------------------------- |
| Session: files and current job      | session      | `server/session/create-session-holder.ts` |
| Session identifier                  | session      | `sessionStorage`                          |
| Selection, output name, open dialog | UI-transient | React components                          |

Nothing is durable, so there is no database and no migration.

## Files

Everything is under one private directory, `book-converter-files`, inside the
configured temporary directory:

- `<session>/files/<sha256>`: content, stored once however often it is uploaded.
- `<session>/work/<id>/`: one job's working directory, removed when the job ends.
  Input files appear in it as links ending in `.pdf`, the only PDF names that
  Ubuntu's security profile lets qpdf open. A PDF sent only to be shrunk is written
  here and nowhere else.

The directory is emptied when the server starts, after it has taken its port, so a
second copy cannot delete a running copy's files. "Clean up files" cancels the job
and empties it. `data/limits.json` holds the size and time limits.

`sync-ports.json` lists the synchronous data ports.

## Outside programs

qpdf combines and repacks PDFs, Ghostscript redraws them and pandoc reads Word files.
`server/read-pdf.ts` reads a PDF for conversion to HTML; it is started as a program
too, so a PDF that hangs or crashes it cannot stop the server.

Each runs as a separate process with a fixed argument list, no shell, a minimal
environment and a time limit. Ghostscript runs in its safe mode. pandoc may use 2 GB of memory. It reads Word files in its sandbox, which stops it
from reading other files. The
PDF reader runs PDFium as WebAssembly, under Node's permission model: it can read
only its own code and the job's directory, and has no network. The operating system
does not confine qpdf, Ghostscript and pandoc further on every platform; the
container work will add that.

## Shrinking a PDF

1. qpdf repacks the file without loss. Ghostscript writes it again with pictures at
   150 dots per inch. Neither is always better: Ghostscript made plain-text books
   larger, and a scan stored as JPEG 2000 twelve times larger.
2. The lossless copy is used unless Ghostscript's is at least a tenth smaller. If
   neither is smaller than the original, nothing is stored.

Ghostscript turns form fields into plain text. A PDF cannot be shrunk as it streams
through, because its index is at the end; both programs need the whole file.

## PDF to HTML

1. `patches/` holds a change to the reader, applied by `npm install`: a line at the
   height where the book's running header stands is a header too. Without it, headers
   that change with the chapter stay in the text and split paragraphs. Remove it when
   the reader does this itself.
2. The reader reports each page's blocks in reading order as JSON. It draws pictures
   and diagrams from the page as PNG and puts them in the same file.
3. `server/conversion/pdf-html` drops running headers and page numbers, joins the
   parts of paragraphs, separates paragraphs the reader left together, and writes HTML.

## Word to HTML

1. `server/prepare-docx.ts` rewrites the file so that pandoc finds all its text: text
   boxes, simple fields, custom XML, readings above text, table rows of unequal length,
   and "Strict Open XML" names.
   It has the same limits as the PDF reader, and stops at 500 MB unpacked.
2. pandoc writes the content with its pictures inside it, through the template
   `data/docx-content.template`. The template keeps the title, subtitle, author,
   date and abstract, which pandoc otherwise takes out of the text.
3. `server/conversion/docx-html` removes links that are not to the page itself or to
   web or mail addresses. The page around the content is the one PDFs get. The title,
   author and language come from the file's properties, if it has them.

## EPUB to HTML

`server/prepare-epub.ts` reads the book's text files in reading order and puts each in a
section of one page, with the pictures inside it. It has the same limits as the Word
program. pandoc can do this too, but it left links that go nowhere and dropped the
table of contents in sample books.

1. An identifier that two text files share gets the section's name in front of it, and
   links between the files become links inside the page.
2. The page is cleaned as in "HTML to EPUB": scripts, forms, sound and video go.
3. Italics, bold and small capitals that come from the book's styles become elements. The
   other styles and the fonts are not kept. postcss and css-what read the style sheets; rules that
   use more than names, classes, identifiers and nesting are ignored.
4. The title, author and language come from the book.

A copy-protected book is recognized and refused.

## HTML to EPUB

This is the only way EPUBs are made: every other format is converted to HTML first, so
that the page can be checked and corrected. Several pages become one book, in the
order selected, and links between them by file name keep working. A selected JPEG or
PNG becomes the cover.

1. `server/prepare-html.ts` reads the page as a browser would and removes scripts,
   forms, dead links and every address that would load something: only pictures
   inside the file stay. It has the same limits as the PDF reader. It also picks the
   title, the language and the heading level that starts a chapter file.
   Chapters are taken out of the sections around them, because pandoc starts a file
   only at a heading that stands alone, and link targets are moved to elements on
   which pandoc keeps them.
2. pandoc writes the EPUB. Its sandbox cannot do this with Ubuntu's package, which
   is why step 1 must leave it nothing to fetch.

The page's own styles are not kept; pandoc's plain book style is used.

## Personal data

None is collected. Uploaded files may contain it; they stay in the temporary
directory, and file names and contents are not logged by the application. Program
error output is logged and can include temporary paths.

## Portability

No component is planned to move to another language (PT-1). There are no compute
components (CK-1). All data and configuration files are JSON.

## Browsers

The current versions of the browsers in the standards. No feature is known to be
missing in any of them; only Chromium is tested automatically.
