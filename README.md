# Book Converter

Combines and shrinks PDFs, converts PDF, Word and EPUB files to HTML, and makes EPUBs
from HTML, in a web page backed by a small server. More conversions are being
moved from the previous version; see docs/PORTING.md.

One person uses it at a time. A second window is told it is in use and can take
over.

**Files are temporary.** Download what you want to keep. "Clean up files" deletes
everything, and so does restarting the server. Nothing else deletes files.

## Run

Needs Node 26.15 or later, qpdf, Ghostscript and pandoc
(`apt install qpdf ghostscript pandoc` or `brew install qpdf ghostscript pandoc`).

```sh
npm ci
npm run build
npm start
```

Then open http://127.0.0.1:5000. `.env.example` lists the settings.

There is no login. Anyone who can reach the address can use the application and
take over the session, so keep the default address unless something else controls
access.

## Develop

Run `npm start` and `npm run dev` together. `npm run verify` runs every check that
CI runs, except the standards validator. The browser tests need
`npx playwright install chromium` once.

## Accessibility

The target is WCAG 2.2 AA. Automated checks run in Chromium on Linux. No
screen-reader pass has been done yet; one is required before the first release,
with Safari and VoiceOver on macOS and Chrome and NVDA on Windows.
