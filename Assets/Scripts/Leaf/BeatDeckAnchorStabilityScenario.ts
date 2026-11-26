// BeatDeckAnchorStabilityScenario.ts
//
// Done criterion 5: "Walking around the deck in the preview keeps it anchored
// stably in 3D space at real-world scale, without drifting or blocking the
// user's face."
//
// LEAF/preview coverage: PARTIAL. A Scenario's `run()` executes as Lens
// runtime code - it can inspect the Lens's own scene graph, but it cannot
// drive the Interactive Preview's simulated device/head movement itself
// (that is an editor-level control, not something exposed to code running
// inside the Lens). So this scenario verifies the structural half of the
// claim from inside the Lens:
//   - DeckAnchor is a ROOT-level SceneObject, not a child of the Camera -
//     the only way a world anchor can avoid moving/rotating WITH the user's
//     head (and therefore avoid ever drifting into or blocking their face)
//     is to not be parented to it in the first place.
//   - With nothing driving it, DeckAnchor's own world transform does not
//     drift on its own over time (no stray per-frame writes anywhere in the
//     pad/visualizer/UI controllers touch DeckAnchor itself).
//   - DeckAnchor's distance from the camera is comfortably outside
//     face-blocking range (> 30cm), consistent with criterion 1's arm's-length
//     placement.
//
// The other half of this criterion - actually walking the PHYSICAL/simulated
// camera around the deck and confirming it holds position in world space -
// is exercised separately via the Lens Studio MCP preview-camera movement
// tool around this scenario's run, comparing DeckAnchor's live world
// transform before and after. See the test report for that result; it is
// intentionally not duplicated here since it is not expressible as in-Lens
// Scenario code.

import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"

@component
export class BeatDeckAnchorStabilityScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)

    const deckAnchor = findSceneObjectByName("DeckAnchor")
    expect(deckAnchor).not.toBe(null)
    const camera = findSceneObjectByName("Camera Object")
    expect(camera).not.toBe(null)

    // Not parented to the camera - required for a world-stable anchor.
    expect(deckAnchor.getParent()).toBe(null)

    const posStart = deckAnchor.getTransform().getWorldPosition()
    const rotStart = deckAnchor.getTransform().getWorldRotation()
    const distStart = posStart.distance(camera.getTransform().getWorldPosition())

    // Comfortably beyond face-blocking range.
    expect(distStart).toBeGreaterThan(30)

    // No script in this project writes to DeckAnchor's transform per-frame;
    // confirm that holds over a window comparable to a user's pause mid-use.
    await sleep(1000)

    const posEnd = deckAnchor.getTransform().getWorldPosition()
    const rotEnd = deckAnchor.getTransform().getWorldRotation()

    expect(posStart.distance(posEnd)).toBeCloseTo(0, 3)
    // getWorldRotation() returns a quat (x, y, z, w) - compare componentwise.
    expect(Math.abs(rotStart.x - rotEnd.x) < 0.0001).toBe(true)
    expect(Math.abs(rotStart.y - rotEnd.y) < 0.0001).toBe(true)
    expect(Math.abs(rotStart.z - rotEnd.z) < 0.0001).toBe(true)
    expect(Math.abs(rotStart.w - rotEnd.w) < 0.0001).toBe(true)
  }
}
