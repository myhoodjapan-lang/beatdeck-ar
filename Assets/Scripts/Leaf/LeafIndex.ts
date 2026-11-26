// LeafIndex.ts — registers every BeatDeck AR LEAF scenario.

import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {BeatDeckLaunchLayoutScenario} from "./BeatDeckLaunchLayoutScenario"
import {BeatDeckPadHitScenario} from "./BeatDeckPadHitScenario"
import {BeatDeckLoopToggleScenario} from "./BeatDeckLoopToggleScenario"
import {BeatDeckFreestylePanelScenario} from "./BeatDeckFreestylePanelScenario"
import {BeatDeckAnchorStabilityScenario} from "./BeatDeckAnchorStabilityScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {
      id: "beatdeck-launch-layout",
      typename: BeatDeckLaunchLayoutScenario.getTypeName()
    },
    {
      id: "beatdeck-pad-hit",
      typename: BeatDeckPadHitScenario.getTypeName()
    },
    {
      id: "beatdeck-loop-toggle",
      typename: BeatDeckLoopToggleScenario.getTypeName()
    },
    {
      id: "beatdeck-freestyle-panel",
      typename: BeatDeckFreestylePanelScenario.getTypeName()
    },
    {
      id: "beatdeck-anchor-stability",
      typename: BeatDeckAnchorStabilityScenario.getTypeName()
    }
  ]
}
