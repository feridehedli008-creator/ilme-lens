import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {InteractorEvent} from "InteractionKit.lspkg/Core/Interactor/InteractorEvent"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {COLS, FIRST_OPEN_ROW, ROWS, yarnColor} from "./CarpetPattern"
import {DRAG_STEPS, KnotPath, STEP_TEXTS, STEP_TITLES, WARP_X} from "./KnotPath"
import {addVisual, MeshData} from "./MeshKit"

const YARN_MATERIAL = requireAsset("../Materials/Yarn.mat") as Material
const GLOW_MATERIAL = requireAsset("../Materials/Glow.mat") as Material
const STEP_SOUND = requireAsset("../Audio/step.wav") as AudioTrackAsset
const TIE_SOUND = requireAsset("../Audio/tie.wav") as AudioTrackAsset
const BEAT_SOUND = requireAsset("../Audio/beat.wav") as AudioTrackAsset
const DONE_SOUND = requireAsset("../Audio/done.wav") as AudioTrackAsset

// Loom sizes in cm. The loom object sits about 1 m in front of the user.
const CELL_W = 4
const CELL_H = 2.2
const CARPET_BOTTOM = -28
const LOOSE = 0.9 // new knots sit this much higher until the comb presses them down
const PRACTICE_Y = 5
const PRACTICE_Z = 8
const REACH = 5.5 // how far from the route the hand may be and still move the yarn
const YARN_RADIUS = 0.75
const GOLD = [1, 0.78, 0.25]
const WOOD = [0.5, 0.27, 0.11]
const THREAD = [0.62, 0.57, 0.46]

export type Phase = "practice" | "cut" | "flying" | "row" | "beat" | "pressed" | "done"
type Tween = {time: number; duration: number; update: (t: number) => void; done?: () => void}
type Target = {object: SceneObject; interactable: Interactable}

const smooth = (t: number): number => t * t * (3 - 2 * t)

@component
export class LoomLens extends BaseScriptComponent {
  // State that tests may read.
  phase: Phase = "practice"
  knotsTied = 0
  row = FIRST_OPEN_ROW
  col = 0
  readonly path = new KnotPath()

  private tweens: Tween[] = []
  private clock = 0
  private handOffset = vec3.zero()
  private combY = 0
  private practice!: SceneObject
  private yarnVisual!: RenderMeshVisual
  private bead!: Target
  private ring!: SceneObject
  private blade!: Target
  private dots: SceneObject[] = []
  private marker!: Target
  private comb!: Target
  private combArrow!: SceneObject
  private title!: Text
  private hint!: Text
  private button!: SceneObject
  private wovenRows: SceneObject[] = []
  private audio!: AudioComponent

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
  }

  // ---------- building the scene ----------

  private onStart(): void {
    this.audio = this.sceneObject.createComponent("Component.AudioComponent") as AudioComponent
    this.buildLoom()
    this.buildPractice()
    this.buildRowTools()
    this.title = this.makeText("Title", new vec3(0, 28.8, 2), 92, GOLD)
    this.hint = this.makeText("Hint", new vec3(0, 23.6, 2), 66, [1, 1, 1])
    this.buildButton()
    this.restart()
  }

  private child(name: string, parent: SceneObject, position: vec3): SceneObject {
    const object = global.scene.createSceneObject(name)
    object.setParent(parent)
    object.layer = parent.layer
    object.getTransform().setLocalPosition(position)
    return object
  }

  private makeText(name: string, position: vec3, size: number, c: number[]): Text {
    const text = this.child(name, this.sceneObject, position).createComponent("Component.Text") as Text
    text.size = size
    text.textFill.color = new vec4(c[0], c[1], c[2], 1)
    text.horizontalAlignment = HorizontalAlignment.Center
    text.verticalAlignment = VerticalAlignment.Center
    return text
  }

  private makeTarget(object: SceneObject, size: vec3): Target {
    const collider = object.createComponent("Physics.ColliderComponent") as ColliderComponent
    const shape = Shape.createBoxShape()
    shape.size = size
    collider.shape = shape
    collider.fitVisual = false
    const interactable = object.createComponent(Interactable.getTypeName()) as Interactable
    return {object, interactable}
  }

  private buildLoom(): void {
    const wood = new MeshData()
    for (const x of [-22, 22]) wood.box(new vec3(x, -6, -1), new vec3(2.6, 54, 2.6), WOOD)
    for (const y of [-30.5, 18.5]) wood.box(new vec3(0, y, -1), new vec3(48, 2.6, 3), WOOD)
    addVisual(this.child("LoomFrame", this.sceneObject, vec3.zero()), wood, YARN_MATERIAL)

    const warps = new MeshData()
    for (let i = 0; i < COLS * 2; i++) {
      const x = (i + 0.5 - COLS) * (CELL_W / 2)
      warps.box(new vec3(x, -6, -1), new vec3(0.28, 47, 0.28), THREAD)
    }
    addVisual(this.child("Warps", this.sceneObject, vec3.zero()), warps, YARN_MATERIAL)

    const woven = new MeshData()
    for (let r = 0; r < FIRST_OPEN_ROW; r++) for (let c = 0; c < COLS; c++) this.addKnot(woven, r, c, this.cell(r, c))
    addVisual(this.child("WovenPart", this.sceneObject, vec3.zero()), woven, YARN_MATERIAL)
  }

  private cell(row: number, col: number): vec3 {
    return new vec3((col + 0.5 - COLS / 2) * CELL_W, CARPET_BOTTOM + (row + 0.5) * CELL_H, 0)
  }

  // One finished knot: two short tufts, slightly uneven like real wool.
  private addKnot(data: MeshData, row: number, col: number, at: vec3): void {
    const base = yarnColor(row, col)
    for (const s of [-1, 1]) {
      const shade = 0.88 + 0.12 * Math.abs(Math.sin(row * 12.9 + col * 7.3 + s))
      const c = base.map((v) => v * shade)
      data.box(new vec3(at.x + s * CELL_W * 0.25, at.y, at.z), new vec3(CELL_W * 0.5, CELL_H, 1), c)
      data.ellipsoid(new vec3(at.x + s * CELL_W * 0.25, at.y, at.z + 0.45), new vec3(CELL_W * 0.27, CELL_H * 0.56, 0.75), c, 10, 6)
    }
  }

  private buildPractice(): void {
    this.practice = this.child("Practice", this.sceneObject, new vec3(0, PRACTICE_Y, PRACTICE_Z))
    const threads = new MeshData()
    for (const x of [-WARP_X, WARP_X]) {
      threads.tube([new vec3(x, -11.5, 0), new vec3(x, -4, 0), new vec3(x, 4, 0), new vec3(x, 11.5, 0)], 0.85, THREAD, 12)
    }
    addVisual(this.child("BigWarps", this.practice, vec3.zero()), threads, YARN_MATERIAL)

    this.yarnVisual = this.child("Yarn", this.practice, vec3.zero()).createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    this.yarnVisual.mainMaterial = YARN_MATERIAL

    const dot = new MeshData().ellipsoid(vec3.zero(), new vec3(0.28, 0.28, 0.28), GOLD, 8, 5)
    for (let i = 0; i < 14; i++) {
      const object = this.child("Dot" + i, this.practice, vec3.zero())
      addVisual(object, dot, GLOW_MATERIAL)
      this.dots.push(object)
    }

    this.ring = this.child("Goal", this.practice, vec3.zero())
    const circle: vec3[] = []
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2
      circle.push(new vec3(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0))
    }
    addVisual(this.ring, new MeshData().tube(circle, 0.2, [1, 1, 1], 8, 0), GLOW_MATERIAL)

    const bead = this.child("YarnEnd", this.practice, vec3.zero())
    addVisual(bead, new MeshData().ellipsoid(vec3.zero(), new vec3(1.25, 1.25, 1.25), GOLD, 16, 10), GLOW_MATERIAL)
    this.bead = this.makeTarget(bead, new vec3(5, 5, 5))
    this.bead.interactable.onTriggerStart.add((e) => {
      const hand = this.handPoint(e, this.practice)
      this.handOffset = hand ? this.path.head.sub(hand) : vec3.zero()
    })
    this.bead.interactable.onTriggerUpdate.add((e) => this.onBeadDrag(e))
    const letGo = () => this.tween(0.02, () => undefined, () => { if (this.phase === "cut") this.bead.object.enabled = false })
    this.bead.interactable.onTriggerEnd.add(letGo)
    this.bead.interactable.onTriggerEndOutside.add(letGo)
    this.bead.interactable.onTriggerCanceled.add(letGo)
    this.addHover(this.bead, 1.25)

    const blade = this.child("Blade", this.practice, new vec3(0, -6.2, 5))
    addVisual(blade, new MeshData()
      .box(new vec3(-1.6, 0, 0), new vec3(5.4, 1.3, 0.3), [0.86, 0.92, 1])
      .box(new vec3(3.2, 0, 0), new vec3(4.2, 1.7, 1.1), WOOD), YARN_MATERIAL)
    this.blade = this.makeTarget(blade, new vec3(12, 5, 4))
    // Act on release: hiding a target while it is still pinched would cancel the pinch.
    this.blade.interactable.onTriggerEnd.add(() => this.cutYarn())
    this.addHover(this.blade, 1.15)
  }

  private buildRowTools(): void {
    const marker = this.child("NextKnot", this.sceneObject, vec3.zero())
    const w = CELL_W / 2 + 0.3, h = CELL_H / 2 + 0.4
    addVisual(marker, new MeshData().tube([new vec3(-w, -h, 0), new vec3(w, -h, 0), new vec3(w, h, 0), new vec3(-w, h, 0), new vec3(-w, -h, 0)], 0.22, GOLD, 8, 0), GLOW_MATERIAL)
    this.marker = this.makeTarget(marker, new vec3(7, 7, 4))
    this.marker.interactable.onTriggerEnd.add(() => this.tieRowKnot())

    const comb = this.child("Comb", this.sceneObject, vec3.zero())
    const mesh = new MeshData().box(new vec3(0, 2.6, 0), new vec3(37, 2.6, 1.8), WOOD).box(new vec3(0, 5.4, 0.4), new vec3(9, 3.4, 2.2), WOOD)
    for (let i = 0; i <= COLS * 2; i++) mesh.box(new vec3((i - COLS) * CELL_W / 2, 0.2, 0), new vec3(0.55, 2.6, 0.9), [0.6, 0.36, 0.15])
    addVisual(comb, mesh, YARN_MATERIAL)
    this.comb = this.makeTarget(comb, new vec3(38, 11, 4))
    this.comb.interactable.onTriggerStart.add((e) => {
      const hand = this.handPoint(e, this.sceneObject)
      this.handOffset = new vec3(0, hand ? this.combY - hand.y : 0, 0)
    })
    this.comb.interactable.onTriggerUpdate.add((e) => this.onCombDrag(e))
    this.comb.interactable.onTriggerEnd.add(() => this.nextRow())
    this.comb.interactable.onTriggerEndOutside.add(() => this.nextRow())
    this.comb.interactable.onTriggerCanceled.add(() => this.nextRow())

    this.combArrow = this.child("CombArrow", this.sceneObject, vec3.zero())
    addVisual(this.combArrow, new MeshData()
      .tube([new vec3(0, 3, 0), new vec3(0, -2, 0)], 0.35, GOLD, 8, 0)
      .tube([new vec3(-1.7, -0.3, 0), new vec3(0, -2, 0), new vec3(1.7, -0.3, 0)], 0.35, GOLD, 8, 0), GLOW_MATERIAL)
  }

  private buildButton(): void {
    this.button = this.child("AgainButton", this.sceneObject, new vec3(0, 4, 8))
    const button = this.button.createComponent(Button.getTypeName()) as Button
    button.setVariant({theme: "System3", shape: "Rectangle", style: "Primary"})
    button.size = new vec3(18, 6, 1)
    button.initialize()
    addContentToElement(this.button, {text: "Weave again"})
    button.onTriggerUp.add(() => { if (this.phase === "done") this.restart() })
  }

  private addHover(target: Target, scale: number): void {
    const set = (s: number) => target.object.getTransform().setLocalScale(new vec3(s, s, s))
    target.interactable.onHoverEnter.add(() => set(scale))
    target.interactable.onHoverExit.add(() => set(1))
  }

  // ---------- the lesson ----------

  restart(): void {
    for (const object of this.wovenRows) object.destroy()
    this.wovenRows = []
    this.tweens = []
    this.knotsTied = 0
    this.row = FIRST_OPEN_ROW
    this.col = 0
    this.startPractice()
  }

  // Knot 1 is guided. Knot 2 uses the same route with the dots hidden.
  private get guided(): boolean { return this.knotsTied === 0 }

  private startPractice(): void {
    this.phase = "practice"
    this.path.reset()
    this.show({practice: true, bead: true})
    const t = this.practice.getTransform()
    t.setLocalPosition(new vec3(0, PRACTICE_Y, PRACTICE_Z))
    t.setLocalScale(vec3.one())
    this.placeStep()
    this.drawYarn()
  }

  private show(on: {practice?: boolean; bead?: boolean; blade?: boolean; marker?: boolean; comb?: boolean; button?: boolean}): void {
    this.practice.enabled = !!on.practice
    this.bead.object.enabled = !!on.bead
    this.ring.enabled = !!on.bead
    this.blade.object.enabled = !!on.blade
    this.marker.object.enabled = !!on.marker
    this.comb.object.enabled = !!on.comb
    this.combArrow.enabled = !!on.comb
    this.button.enabled = !!on.button
  }

  private say(title: string, hint: string): void {
    this.title.text = title
    this.hint.text = hint
  }

  private placeStep(): void {
    const step = this.path.currentStep
    if (this.guided) this.say(`${step + 1} of 5  ${STEP_TITLES[step]}`, STEP_TEXTS[step])
    else this.say("Now from memory", "Same knot: behind the left thread,\nacross, behind the right, pull down")
    const goal = this.path.points[this.path.stepEndIndex(step)]
    this.ring.getTransform().setLocalPosition(goal)
  }

  private drawYarn(): void {
    const color = yarnColor(this.row, this.col)
    this.yarnVisual.mesh = new MeshData().tube(this.path.points.slice(0, this.path.currentIndex + 1), YARN_RADIUS, color)
      .ellipsoid(this.path.points[0], new vec3(2, 2, 2), color, 14, 9).build()
    this.bead.object.getTransform().setLocalPosition(this.path.head)
    const from = this.path.currentIndex, to = this.path.stepEndIndex(this.path.currentStep)
    this.dots.forEach((dot, i) => {
      const index = from + 3 + i * 3
      dot.enabled = this.guided && this.phase === "practice" && index < to
      if (dot.enabled) dot.getTransform().setLocalPosition(this.path.points[index])
    })
  }

  // Where the hand (or mouse) points, in the space of the given object.
  private handPoint(e: InteractorEvent, space: SceneObject): vec3 | null {
    const world = e.interactor.planecastPoint
    return world ? space.getTransform().getInvertedWorldTransform().multiplyPoint(world) : null
  }

  private onBeadDrag(e: InteractorEvent): void {
    if (this.phase !== "practice") return
    const hand = this.handPoint(e, this.practice)
    if (!hand) return
    const before = this.path.currentIndex
    const finishedStep = this.path.advance(hand.x + this.handOffset.x, hand.y + this.handOffset.y, REACH)
    if (finishedStep) {
      this.play(STEP_SOUND)
      if (this.path.currentStep >= DRAG_STEPS) {
        this.phase = "cut"
        this.show({practice: true, bead: true, blade: true}) // the bead goes away once the hand lets go
        this.ring.enabled = false
        if (this.guided) this.say(`5 of 5  ${STEP_TITLES[4]}`, STEP_TEXTS[4])
        else this.say("Now from memory", STEP_TEXTS[4])
      } else this.placeStep()
    }
    if (finishedStep || this.path.currentIndex !== before) this.drawYarn()
  }

  private cutYarn(): void {
    if (this.phase !== "cut") return
    this.phase = "flying"
    this.play(TIE_SOUND)
    const color = yarnColor(this.row, this.col)
    const short = this.path.points.filter((p) => p.y > -5)
    this.yarnVisual.mesh = new MeshData().tube(short, YARN_RADIUS, color).ellipsoid(short[0], new vec3(YARN_RADIUS, YARN_RADIUS, YARN_RADIUS), color).build()
    this.show({practice: true})
    this.say("That is one knot", "Watch where it goes in the carpet")
    const from = new vec3(0, PRACTICE_Y, PRACTICE_Z)
    const to = this.cell(this.row, this.col).add(new vec3(0, LOOSE, 1))
    const t = this.practice.getTransform()
    this.tween(0.7, () => undefined, () => this.tween(0.9, (k) => {
      const s = 1 + (0.16 - 1) * smooth(k)
      t.setLocalScale(new vec3(s, s, s))
      t.setLocalPosition(vec3.lerp(from, to, smooth(k)))
    }, () => {
      this.placeKnot()
      if (this.knotsTied < 2) this.startPractice()
      else this.startRow()
    }))
  }

  private placeKnot(): void {
    const at = this.cell(this.row, this.col).add(new vec3(0, LOOSE, 0))
    const object = this.child(`Knot_${this.row}_${this.col}`, this.currentRowObject(), at)
    const data = new MeshData()
    this.addKnot(data, this.row, this.col, vec3.zero())
    addVisual(object, data, YARN_MATERIAL)
    this.tween(0.25, (k) => {
      const s = 1 + 0.5 * (1 - k)
      object.getTransform().setLocalScale(new vec3(s, s, s))
    })
    this.knotsTied++
    this.col++
  }

  private currentRowObject(): SceneObject {
    const i = this.row - FIRST_OPEN_ROW
    if (!this.wovenRows[i]) this.wovenRows[i] = this.child("Row" + this.row, this.sceneObject, vec3.zero())
    return this.wovenRows[i]
  }

  private startRow(): void {
    this.phase = "row"
    this.show({marker: true})
    this.say("You know the knot", "Pinch the gold frame to tie\neach knot in this row")
    this.placeMarker()
  }

  private placeMarker(): void {
    this.marker.object.getTransform().setLocalPosition(this.cell(this.row, this.col).add(new vec3(0, LOOSE, 1.6)))
  }

  private tieRowKnot(): void {
    if (this.phase !== "row") return
    this.placeKnot()
    this.play(TIE_SOUND)
    if (this.col < COLS) this.placeMarker()
    else this.startBeat()
  }

  private get combStart(): number { return this.cell(this.row, 0).y + 11 }
  private get combEnd(): number { return this.cell(this.row, 0).y + CELL_H + 0.4 }

  private startBeat(): void {
    this.phase = "beat"
    const y = this.cell(this.row, 0).y + CELL_H * 0.5 + LOOSE + 0.3
    const weft: vec3[] = []
    for (let i = 0; i <= 36; i++) weft.push(new vec3((i / 36 - 0.5) * COLS * CELL_W, y, Math.sin(i * Math.PI / 2) * 0.5))
    const object = this.child("Weft", this.currentRowObject(), vec3.zero())
    addVisual(object, new MeshData().tube(weft, 0.25, THREAD, 6), YARN_MATERIAL)
    this.show({comb: true})
    this.setComb(this.combStart)
    this.say("Press the row down", "A weft thread now holds the row.\nPinch the comb and pull it down")
  }

  private setComb(y: number): void {
    this.combY = y
    this.comb.object.getTransform().setLocalPosition(new vec3(0, y, 3))
    this.combArrow.getTransform().setLocalPosition(new vec3(14, y + 3, 6))
  }

  private onCombDrag(e: InteractorEvent): void {
    if (this.phase !== "beat") return
    const hand = this.handPoint(e, this.sceneObject)
    if (!hand) return
    const y = Math.max(this.combEnd, Math.min(this.combY, hand.y + this.handOffset.y))
    this.setComb(y)
    if (y <= this.combEnd + 0.15) this.finishRow()
  }

  private finishRow(): void {
    this.phase = "pressed"
    this.play(BEAT_SOUND)
    this.combArrow.enabled = false
    this.say("The row is tight", "Let go of the comb")
    const row = this.currentRowObject().getTransform()
    this.tween(0.18, (k) => row.setLocalPosition(new vec3(0, -LOOSE * k, 0)))
  }

  private nextRow(): void {
    if (this.phase !== "pressed") return
    this.phase = "flying"
    this.tween(0.5, () => undefined, () => {
      this.row++
      this.col = 0
      if (this.row < ROWS.length) { this.startRow(); return }
      this.phase = "done"
      this.show({button: true})
      this.play(DONE_SOUND)
      this.say("Your carpet is finished", `You tied ${this.knotsTied} knots`)
    })
  }

  // ---------- small helpers ----------

  private play(track: AudioTrackAsset): void {
    this.audio.audioTrack = track
    this.audio.play(1)
  }

  private tween(duration: number, update: (t: number) => void, done?: () => void): void {
    this.tweens.push({time: 0, duration, update, done})
  }

  private onUpdate(): void {
    const dt = getDeltaTime()
    this.clock += dt
    const running = this.tweens
    this.tweens = []
    for (const tween of running) {
      tween.time += dt
      const k = Math.min(1, tween.time / tween.duration)
      tween.update(k)
      if (k < 1) this.tweens.push(tween)
      else if (tween.done) tween.done()
    }
    if (!this.ring) return
    const pulse = 1 + 0.12 * Math.sin(this.clock * 5)
    this.ring.getTransform().setLocalScale(new vec3(pulse, pulse, pulse))
    this.marker.object.getTransform().setLocalScale(new vec3(pulse, pulse, 1))
  }
}
