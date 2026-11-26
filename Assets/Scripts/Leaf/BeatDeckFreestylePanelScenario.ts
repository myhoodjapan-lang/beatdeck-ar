// BeatDeckFreestylePanelScenario.ts
//
// Done criterion 4: "Pinching the Next Cue button on the side freestyle board
// advances to the next lyric/prompt card, and pinching Hide/Show collapses
// and restores the side panel."
//
// Structure: the FUNCTIONAL behavior (cue advances, panel content toggles) is
// verified FIRST using the scripted BeatDeckLeafInteractor, which does not
// depend on simulated arm reach — this is the literal criterion-4 claim and
// it is independent of where the panel happens to sit in space.
//
// A SEPARATE inverse-kinematics reachability probe on "Btn-Next Bar" runs
// LAST, per LEAF doctrine for reach-sensitive UI (the FreestylePanelRoot sits
// off to the side at x~+35.5cm, yawed -22deg — exactly the off-axis placement
// IK coverage exists to catch). If that probe's trigger() fails to converge,
// it is deliberately NOT swallowed or weakened to a plain interactor call —
// per the LEAF reference, a convergence failure is a real reachability
// finding about the Lens UI, not a test bug, so it is left to fail this
// scenario and must be reported as such.

import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {beatDeckState} from "../BeatDeckState"
import {BeatDeckFreestyleController} from "../BeatDeckFreestyleController"
import {BeatDeckLeafInteractor} from "./BeatDeckLeafInteractor"

@component
export class BeatDeckFreestylePanelScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)

    const controllerObj = findSceneObjectByName("BeatDeckFreestyleController")
    expect(controllerObj).not.toBe(null)
    const controller = controllerObj.getComponent(
      BeatDeckFreestyleController.getTypeName()
    ) as BeatDeckFreestyleController
    expect(controller).not.toBe(null)

    const panelTextObj = findSceneObjectByName("freestylePanelText")
    expect(panelTextObj).not.toBe(null)

    const interactor = new BeatDeckLeafInteractor()

    // ─── FUNCTIONAL: Next Bar advances the cue ──────────────────────────────
    const indexBefore = beatDeckState.currentCueIndex
    const cueBefore = controller.currentCue()

    await interactor.tapByName("Btn-Next Bar")

    const indexAfter = beatDeckState.currentCueIndex
    const cueAfter = controller.currentCue()
    expect(indexAfter).not.toBe(indexBefore)
    expect(cueAfter).not.toBe(cueBefore)

    // ─── FUNCTIONAL: Hide Panel collapses content, leaves buttons reachable ─
    const visibleBefore = beatDeckState.panelVisible
    expect(panelTextObj.enabled).toBe(visibleBefore)

    await interactor.tapByName("Btn-Hide Panel")

    const visibleAfterHide = beatDeckState.panelVisible
    expect(visibleAfterHide).toBe(!visibleBefore)
    expect(panelTextObj.enabled).toBe(visibleAfterHide)

    // The Hide/Show button and Next Bar button must remain reachable - the
    // panel's own host and its buttons are never disabled by this toggle.
    const hideButtonObj = findSceneObjectByName("Btn-Hide Panel")
    const nextBarObj = findSceneObjectByName("Btn-Next Bar")
    expect(hideButtonObj.enabled).toBe(true)
    expect(nextBarObj.enabled).toBe(true)

    // ─── FUNCTIONAL: Show Panel restores the original visible state ────────
    await interactor.tapByName("Btn-Hide Panel")

    const visibleAfterShow = beatDeckState.panelVisible
    expect(visibleAfterShow).toBe(visibleBefore)
    expect(panelTextObj.enabled).toBe(visibleBefore)

    // ─── REACHABILITY PROBE (separate from the functional checks above) ────
    // A real simulated arm reaching for the side freestyle board's Next Bar
    // button. Left as a hard assertion by design — see file header.
    const ik = createIKInteractor()
    const nextBarButton = findInteractableByName("Btn-Next Bar")
    expect(nextBarButton).not.toBe(null)
    await ik.trigger(nextBarButton)
    await sleep(200)
  }
}
