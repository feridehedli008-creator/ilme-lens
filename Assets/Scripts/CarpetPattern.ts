// A small diamond design, our own drawing (not a copy of a traditional named pattern).
// Row 0 is the bottom of the carpet. B blue, R red, W ivory, G gold.
export const COLS = 9
export const ROWS = [
  "BBBBBBBBB",
  "BRRRWRRRB",
  "BRRWGWRRB",
  "BRWGBGWRB",
  "BWGBRBGWB",
  "BRWGBGWRB",
  "BRRWGWRRB",
  "BRRRWRRRB",
  "BBBBBBBBB"
]
export const FIRST_OPEN_ROW = 7 // rows below this are already woven when the Lens starts

export const YARN: {[key: string]: number[]} = {
  B: [0.04, 0.17, 0.66],
  R: [0.7, 0.05, 0.06],
  W: [0.8, 0.72, 0.55],
  G: [0.9, 0.55, 0.08]
}
export function yarnColor(row: number, col: number): number[] { return YARN[ROWS[row][col]] }
