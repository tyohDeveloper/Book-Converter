/** Page rules for what Word files have and PDF text does not. */
export const docxStyle = `
table { border-collapse: collapse; margin: 1rem 0; }
th, td { padding: 0.25rem 0.5rem; border: 1px solid; text-align: start; vertical-align: top; }
math { font-size: 1.05em; }
.subtitle, .author, .date { text-align: center; }
.smallcaps { font-variant: small-caps; }
.footnotes { font-size: 0.875em; }
`;
