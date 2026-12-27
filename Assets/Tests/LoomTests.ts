import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {FullLessonScenario} from "./FullLessonScenario"
import {ReachScenario} from "./ReachScenario"
import {WrongWayScenario} from "./WrongWayScenario"

@component
export class LoomTests extends BaseScriptComponent {
  @scenariosIndex
  static readonly scenarios: ScenarioMetadata[] = [
    {id: "full_lesson", typename: FullLessonScenario.getTypeName(), parameters: {speed: "40", pause: "0", wait: "0", again: "true"}},
    {id: "wrong_way", typename: WrongWayScenario.getTypeName()},
    {id: "reach", typename: ReachScenario.getTypeName()}
  ]
}
