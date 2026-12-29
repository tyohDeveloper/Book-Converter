# Porting

The previous version is commit `0f06c05`. It shows which features exist and what
their options are. Its output is often poor, so it is not a reference for results.

For each conversion:

1. Choose public-domain books that contain what the conversion must handle, and
   record each one's source.
2. Write down what correct output is before writing the code.
3. Test that, using small files made for the purpose and the books.
4. Look at the result as a reader would see it.

Correct output, for every conversion that applies:

- All the text is there, once, in reading order.
- Headings, paragraphs, lists, tables, notes, links and emphasis keep their meaning.
- Page headers, footers and page numbers do not end up in the text.
- Words split across lines are joined, and paragraphs split across pages are whole.
- Images are present, in place, and keep their descriptions.
- Files are valid: EPUB passes EPUBCheck, HTML passes a validator, and PDF opens in
  qpdf without warnings.

`npm run test:books` converts the PDF test books and compares them with their texts.
`data/test-books.json` lists them.

Most work ends in an EPUB, so what improves EPUBs comes before the other output formats.

The previous version's output is worth a look only to find mistakes to avoid.

| Feature                                                         | State                                                                                                              |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Combine PDFs                                                    | Done; not yet tried on real books                                                                                  |
| Shrink PDF                                                      | Done; tried on six real books                                                                                      |
| PDF to HTML                                                     | Text, headings, emphasis, joined paragraphs, linked footnotes and pictures done; the rest is in the plan (issue 5) |
| HTML to EPUB                                                    | Done; no cover, and the page's own styles are not kept                                                             |
| DOCX to HTML                                                    | Done, except EMF and WMF pictures; known faults are in the plan (issue 6)                                          |
| EPUB to HTML                                                    | To do                                                                                                              |
| HTML to DOCX                                                    | To do                                                                                                              |
| HTML to PDF                                                     | To do; load the page without network access                                                                        |
| Split EPUB, split HTML                                          | To do                                                                                                              |
| Clean HTML, bundle HTML, paste HTML                             | To do                                                                                                              |
| Edit elements                                                   | To do                                                                                                              |
| Edit styles: presets, fonts, merging CSS, several files at once | To do                                                                                                              |
| View raw content, structure and outline, PDF debugger           | To do                                                                                                              |
| Download several files at once                                  | To do                                                                                                              |

The previous version has 20 failing tests. Its tests are not carried over; read them
only for cases worth covering.
