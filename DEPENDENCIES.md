# Dependencies

Versions are in package-lock.json. Accepted licenses are in data/accepted-licenses.json.

| Package                                | Why                                                                                                               |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| express                                | HTTP routing and static files                                                                                     |
| react, react-dom                       | Page                                                                                                              |
| @tanstack/react-query                  | Session reads and polling                                                                                         |
| zod                                    | Checks data at every boundary                                                                                     |
| patch-package                          | Applies our change to pdf-semantic-text; see PDF to HTML in docs/ARCHITECTURE.md                                  |
| pdf-semantic-text                      | Reads PDFs for conversion to HTML; see E-3 in docs/EXCEPTIONS.md                                                  |
| @embedpdf/pdfium                       | PDFium as WebAssembly; draws the pictures in a PDF. The PDF reader uses the same copy                             |
| qpdf (system)                          | Combines and repacks PDFs; replaces pdf-lib, which has had no release since 2021                                  |
| fflate                                 | Opens EPUBs, and opens and writes the ZIP container of Word files, so text pandoc skips can be moved              |
| parse5                                 | Reads HTML as browsers do, so it can be cleaned before it becomes an EPUB                                         |
| postcss, postcss-safe-parser, css-what | Read an EPUB's style sheets, so italics and bold in them are kept; the safe parser accepts damaged ones           |
| pandoc (system)                        | Reads Word files for conversion to HTML and writes EPUBs; GPL, run as a separate program and not distributed here |
| ghostscript (system)                   | Shrinks pictures in PDFs; AGPL, run as a separate program and not distributed here                                |

Development only:

| Package                                                                        | Why                                                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| typescript, @types/*                                                           | Type check. Held at 6.0 until typescript-eslint supports a later version |
| vite, @vitejs/plugin-react                                                     | Client build                                                             |
| eslint, typescript-eslint, eslint-plugin-boundaries, eslint-plugin-react-hooks | Lint and role imports                                                    |
| prettier                                                                       | Format                                                                   |
| vitest, @vitest/coverage-v8                                                    | Unit and server tests                                                    |
| @playwright/test, @axe-core/playwright                                         | Browser and accessibility tests                                          |
| knip                                                                           | Unused code                                                              |
| size-limit, @size-limit/file                                                   | Size budget                                                              |
| secretlint, @secretlint/secretlint-rule-preset-recommend                       | Secret scan                                                              |
