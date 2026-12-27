import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {LoomScenario} from "./LoomScenario"

// A wrong move must not move the yarn: straight down is not the way to start this knot.
@component
export class WrongWayScenario extends LoomScenario {
  async run(config?: ScenarioConfig): Promise<void> {
    await this.begin(config)
    const before = this.lens.path.currentIndex
    await this.dragAlong("YarnEnd", [vec3.zero(), new vec3(0, -14, 0)])
    expect(this.lens.path.currentStep).toBe(0)
    expect(this.lens.path.currentIndex - before < 6).toBe(true)
  }
}

