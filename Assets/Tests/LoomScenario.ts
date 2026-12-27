// Shared steps for the automatic tests (LEAF): a simulated hand works the loom the way a person would.
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {LeafSingleHandInteractor} from "Leaf.lspkg/Interactors/interactor/handInput/LeafHandInteractor"
import {LeafHandInteractor} from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor"
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {COLS} from "../Scripts/CarpetPattern"
import {DRAG_STEPS} from "../Scripts/KnotPath"
import {LoomLens} from "../Scripts/LoomLens"

export abstract class LoomScenario extends Scenario {
  protected lens!: LoomLens
  protected hand!: LeafSingleHandInteractor
  protected speed = 40 // cm per second
  protected pause = 0 // ms between actions

  protected async begin(config?: ScenarioConfig, withHand = true): Promise<void> {
    this.speed = config?.getNumber("speed") ?? this.speed
    this.pause = config?.getNumber("pause") ?? this.pause
    const loom = findSceneObjectByName("Loom")
    if (!loom) throw new Error("Loom not found")
    this.lens = loom.getComponent(LoomLens.getTypeName()) as LoomLens
    await waitUntil(() => findInteractablesByName("YarnEnd", undefined, true).length > 0, 5000)
    if (withHand) this.hand = LeafHandInteractor.get("right")
    const wait = config?.getNumber("wait") ?? 0
    if (wait) await sleep(wait * 1000)
  }

  protected target(name: string): Interactable {
    const found = findInteractablesByName(name, undefined, true)[0]
    if (!found) throw new Error(`"${name}" is not on screen (phase: ${this.lens.phase})`)
    return found
  }

  protected async pinch(name: string): Promise<void> {
    await this.hand.trigger(this.target(name))
    if (this.pause) await sleep(this.pause)
  }

  // Drag along a line of world offsets at a steady speed, whatever the frame rate is.
  protected async dragAlong(name: string, offsets: vec3[]): Promise<void> {
    const target = this.target(name)
    let length = 0
    for (let i = 1; i < offsets.length; i++) length += offsets[i].distance(offsets[i - 1])
    const step = vec3.zero()
    let at = offsets[0], next = 1
    const stop = target.onDragUpdate.add(() => {
      let left = this.speed * getDeltaTime()
      let p = at
      while (next < offsets.length && left > 0) {
        const gap = offsets[next].distance(p)
        if (gap <= left) { p = offsets[next++]; left -= gap }
        else { p = p.add(offsets[next].sub(p).uniformScale(left / gap)); left = 0 }
      }
      step.x = p.x - at.x; step.y = p.y - at.y; step.z = p.z - at.z
      at = p
    })
    try { await this.hand.drag(target, step, (length / this.speed) * 1000 + 350) } finally { stop() }
    if (this.pause) await sleep(this.pause)
  }

  // The route of one lesson step, as world offsets from the yarn end.
  protected async doStep(): Promise<void> {
    const path = this.lens.path
    const m = findSceneObjectByName("Practice")!.getTransform().getWorldTransform()
    const route = path.points.slice(path.currentIndex, path.stepEndIndex(path.currentStep) + 1)
      .map((p) => m.multiplyPoint(new vec3(p.x, p.y, 0)))
    await this.dragAlong("YarnEnd", route.map((p) => p.sub(route[0])))
  }

  protected async tieKnot(): Promise<void> {
    const before = this.lens.knotsTied
    for (let step = 0; step < DRAG_STEPS; step++) {
      expect(this.lens.path.currentStep).toBe(step)
      await this.doStep()
      expect(this.lens.path.currentStep).toBe(step + 1)
    }
    expect(this.lens.phase).toBe("cut")
    await sleep(100)
    await this.pinch("Blade")
    await waitUntil(() => this.lens.knotsTied === before + 1, 5000)
    await sleep(200)
  }

  protected async finishRow(): Promise<void> {
    while (this.lens.phase === "row") {
      const before = this.lens.knotsTied
      await this.pinch("NextKnot")
      expect(this.lens.knotsTied).toBe(before + 1)
    }
    expect(this.lens.phase).toBe("beat")
    expect(this.lens.col).toBe(COLS)
    await this.dragAlong("Comb", [vec3.zero(), new vec3(0, -12, 0)])
    await waitUntil(() => this.lens.phase === "row" || this.lens.phase === "done", 4000)
  }
}
