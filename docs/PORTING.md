# Porting

The previous version is commit `0f06c05`. It is the reference for behavior.

For each conversion: record its output for sample files, port it, compare, and
explain every difference in the pull request. Samples must be free to publish.

| Feature                                                         | State                                                   |
| --------------------------------------------------------------- | ------------------------------------------------------- |
| Combine PDFs, compress PDF                                      | Done; output not yet compared with the previous version |
| PDF to HTML                                                     | To do                                                   |
| HTML to EPUB                                                    | To do                                                   |
| DOCX to HTML                                                    | To do                                                   |
| EPUB to HTML                                                    | To do                                                   |
| HTML to DOCX                                                    | To do                                                   |
| HTML to PDF                                                     | To do; load the page without network access             |
| Split EPUB, split HTML                                          | To do                                                   |
| Clean HTML, bundle HTML, paste HTML                             | To do                                                   |
| Edit elements                                                   | To do                                                   |
| Edit styles: presets, fonts, merging CSS, several files at once | To do                                                   |
| View raw content, structure and outline, PDF debugger           | To do                                                   |
| Download several files at once                                  | To do                                                   |

The previous version has 20 failing tests. Trace the four assertion failures (two in
`extractChaptersFromHtml`, two in `renderer.test.ts`) before porting those parts;
they may be real defects.
