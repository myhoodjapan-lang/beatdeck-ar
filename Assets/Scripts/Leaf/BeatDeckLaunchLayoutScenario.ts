// BeatDeckLaunchLayoutScenario.ts
//
// Done criterion 1: "Launching the preview shows the 3D BeatDeck anchored at
// arm's length (~0.65m), slightly below eye level, with 8 clearly labeled,
// color-coded pads."
//
// LEAF/preview coverage: structural + spatial only, and measured against
// DESIGN-TIME placement (DeckAnchor's own local/world transform — it is a
// root with no parent, so the two are identical), not against the live
// Camera Object's runtime pose. That distinction matters here: this project's
// Interactive Preview room ("Evening Outdoor") spawns its simulated
// DeviceTracking camera at a FIXED pose ~243cm from world origin with a ~12
// degree tilt (confirmed static across repeated runtime reads, i.e. the
// room's recorded walk start point, not drift) — a property of the chosen
// preview room, not of this Lens. Asserting distance against that live pose
// would fail for a reason that has nothing to do with BeatDeck's own anchor
// authoring, so this scenario checks the anchor's own placement instead. See
// the test report for the live-camera-vs-room-spawn finding.
//
// This also verifies (b) all 8 pads exist under DeckAnchor, each wired to a
// distinct, defined PadDefinition (confirming the color-coding data model
// that drives each pad's rest/glow color). It CANNOT verify "clearly
// labeled" — pad labels are baked into each pad's generated mesh texture,
// which is a rendered-pixel concern outside LEAF's scripted-assertion
// surface. That part needs a visual screenshot check, not a LEAF scenario.

import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {PAD_DEFINITIONS, findPadDefinition} from "../BeatDeckAssetManifest"
import {BeatDeckPadController} from "../BeatDeckPadController"

const PAD_NAMES = [
  "KickPad",
  "SnarePad",
  "HiHatPad",
  "ClapPad",
  "BassPad",
  "Chop1Pad",
  "Chop2Pad",
  "FXPad"
]

@component
export class BeatDeckLaunchLayoutScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)

    // --- Anchor placement: arm's length (~0.65m), below eye level ---
    const deckAnchor = findSceneObjectByName("DeckAnchor")
    expect(deckAnchor).not.toBe(null)

    const camera = findSceneObjectByName("Camera Object")
    expect(camera).not.toBe(null)

    // DeckAnchor must be a WORLD-anchored sibling of the camera, not a child
    // of it — a child would move/rotate WITH the user's head and could block
    // their face; a world-anchored root stays fixed in space (see criterion 5).
    expect(deckAnchor.getParent()).toBe(null)
    expect(camera.getParent()).toBe(null)

    // Measured against DeckAnchor's OWN placement (world == local here, no
    // parent) relative to world origin — the design-time anchor point — not
    // against the live Camera Object pose. See the file header for why.
    const anchorPos = deckAnchor.getTransform().getWorldPosition()
    const distanceFromOriginCm = anchorPos.distance(vec3.zero())

    // "Arm's length ~0.65m" with tolerance for the authored 15-degree tilt.
    expect(distanceFromOriginCm).toBeGreaterThan(55)
    expect(distanceFromOriginCm < 80).toBe(true)

    // "Slightly below eye level" — anchor sits below world-origin eye height.
    expect(anchorPos.y < 0).toBe(true)

    // --- 8 pads, each color-coded via a distinct PadDefinition ---
    const seenColors: vec4[] = []
    for (const padName of PAD_NAMES) {
      const padObj = findSceneObjectByName(padName)
      expect(padObj).not.toBe(null)
      expect(padObj.enabled).toBe(true)

      const controller = padObj.getComponent(
        BeatDeckPadController.getTypeName()
      ) as BeatDeckPadController
      expect(controller).not.toBe(null)

      const definition = findPadDefinition(controller.padId)
      expect(definition).not.toBe(null)

      // Each pad's accent color must be distinct from every pad already
      // checked — this IS the "color-coded" contract at the data level.
      for (const seen of seenColors) {
        const same =
          Math.abs(seen.x - definition!.color.x) < 0.001 &&
          Math.abs(seen.y - definition!.color.y) < 0.001 &&
          Math.abs(seen.z - definition!.color.z) < 0.001
        expect(same).toBe(false)
      }
      seenColors.push(definition!.color)
    }

    expect(seenColors.length).toBe(PAD_DEFINITIONS.length)
    expect(seenColors.length).toBe(8)
  }
}
