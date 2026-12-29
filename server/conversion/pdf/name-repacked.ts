/** Where the lossless copy goes, beside the one Ghostscript writes. */
export function nameRepacked(outputPath: string): string {
  return `${outputPath}.repacked.pdf`;
}
