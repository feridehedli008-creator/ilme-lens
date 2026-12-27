// The route one yarn end takes to tie a symmetrical (Turkish) knot.
// Local space of the practice area, in cm. The two warp threads stand at x = -5 and x = +5.
// +z faces the weaver. No scene access here, so the logic is easy to test.

export const WARP_X = 5

export type KnotStep = {title: string; text: string; end: number}

// [x, y, z]. The number of each step's last control point is in STEP_ENDS.
const CONTROL: number[][] = [
  [-6, -10, 3], [-2.6, -9, 3.4], [-1.2, -6, 3.4], [-1.1, -2, 2.6], // yarn coming from the ball
  [-1, 0, 0.2], // start: between the two threads
  [-3, 0.6, -2], [-5, 0.8, -2.5], [-7.2, 0.8, -1.2], [-8, 0.9, 0.6], // behind the left thread
  [-6.6, 1, 2.2], [-4, 1.1, 2.7], [0, 1.2, 3], [4, 1.1, 2.7], [6.6, 1, 2.2], [8, 0.9, 0.6], // across the front
  [7.2, 0.8, -1.2], [5, 0.8, -2.5], [3, 0.6, -2], [1, 0, 0.2], [1.1, -2, 2.6], // behind the right thread, out the middle
  [1.2, -5, 3.4], [1.2, -8.5, 3.4] // pull down
]
const START = 4
const STEP_ENDS = [8, 14, 19, 21]
const PER_SEGMENT = 6
const SNAP = 4 // a step counts as done this many samples (1 to 2 cm) before its goal

export const STEP_TITLES = [
  "Behind the left thread",
  "Across the front",
  "Behind the right thread",
  "Pull it tight",
  "Cut the yarn"
]
export const STEP_TEXTS = [
  "Pinch the gold bead and take it\nround behind the left thread",
  "Carry the yarn over\nboth threads to the right",
  "Go round behind the right thread\nand come out in the middle",
  "Pull the end straight down",
  "Pinch the blade to cut"
]
export const DRAG_STEPS = STEP_ENDS.length

function catmull(a: number, b: number, c: number, d: number, t: number): number {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
}

export class KnotPath {
  readonly points: vec3[] = []
  readonly startIndex = START * PER_SEGMENT
  private index = this.startIndex
  private step = 0

  constructor() {
    const n = CONTROL.length
    for (let i = 0; i < n - 1; i++) {
      const p = [CONTROL[Math.max(0, i - 1)], CONTROL[i], CONTROL[i + 1], CONTROL[Math.min(n - 1, i + 2)]]
      for (let k = 0; k < PER_SEGMENT; k++) {
        const t = k / PER_SEGMENT
        const v = [0, 1, 2].map((a) => catmull(p[0][a], p[1][a], p[2][a], p[3][a], t))
        this.points.push(new vec3(v[0], v[1], v[2]))
      }
    }
    const last = CONTROL[n - 1]
    this.points.push(new vec3(last[0], last[1], last[2]))
  }

  get currentStep(): number { return this.step }
  get currentIndex(): number { return this.index }
  get finished(): boolean { return this.step >= DRAG_STEPS }
  get head(): vec3 { return this.points[this.index] }
  stepEndIndex(step: number): number { return STEP_ENDS[Math.min(step, DRAG_STEPS - 1)] * PER_SEGMENT }

  reset(): void { this.index = this.startIndex; this.step = 0 }

  // Move the yarn end towards the hand, but only forward and only along the correct route.
  // Returns true when this call finished a step.
  advance(handX: number, handY: number, reach: number): boolean {
    if (this.finished) return false
    const end = this.stepEndIndex(this.step)
    let best = -1
    let bestDistance = reach
    for (let i = this.index; i <= end; i++) {
      const dx = this.points[i].x - handX
      const dy = this.points[i].y - handY
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d <= bestDistance) { best = i; bestDistance = d }
    }
    if (best > this.index) this.index = best
    if (this.index >= end - SNAP) {
      this.index = end
      this.step++
      return true
    }
    return false
  }
}
