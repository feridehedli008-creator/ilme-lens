import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {IKBodyInteractor} from "Leaf.lspkg/Interactors/interactor/ik/IKBodyInteractor"
import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {LoomScenario} from "./LoomScenario"

// A body with real arm lengths points at the yarn end from where the user stands.
@component
export class ReachScenario extends LoomScenario {
  async run(config?: ScenarioConfig): Promise<void> {
    await this.begin(config, false) // the body brings its own hands
    const body = new IKBodyInteractor()
    await sleep(500)
    let pinched = 0
    const target = this.target("YarnEnd")
    const stop = target.onTriggerStart.add(() => { pinched++ })
    try { await body.trigger(target, "right") } finally { stop() }
    expect(pinched).toBe(1)
  }
}
