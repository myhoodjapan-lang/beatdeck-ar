// BeatDeckLeafInteractor.ts
//
// Shared LEAF custom interactor for BeatDeck AR scenarios. Wraps the common
// "find an Interactable by SceneObject name and trigger it" flow used by 3+
// scenarios (pad taps, Play/Stop Loop, Next Bar, Hide/Show Panel).

import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"

export class BeatDeckLeafInteractor extends DefaultLeafInteractor {
  async tapByName(interactableName: string): Promise<void> {
    const target = findInteractablesByName(interactableName, undefined, true)[0]
    if (!target) {
      throw new Error(`BeatDeck interactable "${interactableName}" not found or not enabled`)
    }
    await this.trigger(target)
    await sleep(100)
  }
}
