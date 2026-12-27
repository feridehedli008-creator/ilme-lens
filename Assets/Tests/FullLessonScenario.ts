import {waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {COLS} from "../Scripts/CarpetPattern"
import {LoomScenario} from "./LoomScenario"

// Two knots by hand, then two full rows with the comb, then start again.
@component
export class FullLessonScenario extends LoomScenario {
  async run(config?: ScenarioConfig): Promise<void> {
    await this.begin(config)
    await this.tieKnot()
    await this.tieKnot()
    expect(this.lens.phase).toBe("row")
    await this.finishRow()
    await this.finishRow()
    expect(this.lens.phase).toBe("done")
    expect(this.lens.knotsTied).toBe(COLS * 2)
    if (config?.get("again") === "false") return
    await this.pinch("AgainButton")
    await waitUntil(() => this.lens.phase === "practice" && this.lens.knotsTied === 0, 3000)
  }
}

