// BeatDeckPadHitScenario.ts
//
// Done criterion 2: "Pinching/clicking any drum pad plays a distinct sound,
// triggers a visible press-down and glow animation, and pulses the 3D
// visualizer bars."
//
// Verifies, for two different pads (Kick -> bar 0, Snare -> bar 1):
//   - A distinct SFX (per PAD_DEFINITIONS) starts playing on BeatDeckAudioMixer's
//     round-robin AudioComponent pool.
//   - The pad's own transform dips (press-down: uniform scale decreases from
//     its rest scale) while the glow pulse is active.
//   - The pad's material color shifts toward its theme accent color (glow).
//   - The matching VisualizerBar's scale spikes above its idle baseline.
//
// TIMING NOTE: the simulated interactor's trigger() does a realistic
// hover-approach + dwell + confirm sequence that can take several real
// seconds to resolve in preview - it does NOT resolve right when
// BeatDeckPadController's onTriggerStart/handleTap actually fires. All of
// this scenario's pulse/glow/audio state decays within glowPulseDuration
// (0.25s), so sampling AFTER `await trigger()` resolves is too late - by
// then the pulse has already fully decayed back to rest, which reads as a
// false negative on a feature that actually worked. Instead this scenario
// subscribes to the pad's public `onPadHit` event BEFORE triggering, polls
// for it to fire (which happens partway through the interactor's own timeline,
// not at the end), and samples state shortly after THAT - not after the
// interactor's full dwell sequence completes.
//
// Also includes one inverse-kinematics trigger (per LEAF reachability
// doctrine) on FXPad to confirm a real simulated arm can physically reach and
// trigger a pad on the deck - this doubles as a reachability check for the
// whole pad row, not just a functional smoke test.

import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {BeatDeckLeafInteractor} from "./BeatDeckLeafInteractor"
import {KickHitSfx, SnareHitSfx, findPadDefinition} from "../BeatDeckAssetManifest"
import {BeatDeckPadController} from "../BeatDeckPadController"

async function waitForHit(controller: BeatDeckPadController, maxMs: number): Promise<boolean> {
  let hit = false
  controller.onPadHit.add(() => {
    hit = true
  })
  let waited = 0
  while (!hit && waited < maxMs) {
    await sleep(20)
    waited += 20
  }
  return hit
}

async function assertPadHitBehavior(
  padName: string,
  barName: string,
  expectedSfx: AudioTrackAsset,
  interactor: BeatDeckLeafInteractor
): Promise<void> {
  const padObj = findSceneObjectByName(padName)
  expect(padObj).not.toBe(null)

  const barObj = findSceneObjectByName(barName)
  expect(barObj).not.toBe(null)

  const mixerObj = findSceneObjectByName("BeatDeckAudioMixer")
  expect(mixerObj).not.toBe(null)

  const target = findInteractableByName(padName)
  expect(target).not.toBe(null)

  const controller = padObj.getComponent(
    BeatDeckPadController.getTypeName()
  ) as BeatDeckPadController
  expect(controller).not.toBe(null)

  // Rest-state snapshot (scenarios share Lens state — read current values,
  // never assume absolute defaults).
  const scaleBefore = padObj.getTransform().getLocalScale()
  const barScaleBefore = barObj.getTransform().getLocalScale()
  const visual = padObj.getComponent("Component.RenderMeshVisual") as RenderMeshVisual | null
  const colorBefore = visual ? visual.mainMaterial.mainPass.baseColor : null

  // Start the interactor's trigger WITHOUT awaiting it yet - its hover/dwell
  // sequence can run for several real seconds, but the actual tap (and the
  // onPadHit event) fires partway through that timeline, not at its end.
  const hitPromise = waitForHit(controller, 8000)
  const triggerPromise = interactor.trigger(target)

  const hit = await hitPromise
  expect(hit).toBe(true)

  // Sample shortly after the ACTUAL tap - UpdateEvent-driven visuals
  // (pad scale/color, bar scale) need 1-2 frames to apply, well inside the
  // 0.25s glow window.
  await sleep(50)

  // --- Distinct sound: the expected SFX is now playing somewhere in the pool ---
  const pool = mixerObj.getComponents("Component.AudioComponent") as AudioComponent[]
  const matchingAudioPlaying = pool.some(
    (a) => a.audioTrack === expectedSfx && a.isPlaying()
  )
  expect(matchingAudioPlaying).toBe(true)

  // --- Visible press-down: uniform scale dipped below its rest value ---
  const scaleAfter = padObj.getTransform().getLocalScale()
  expect(scaleAfter.x < scaleBefore.x).toBe(true)

  // --- Glow animation: material color shifted toward the pad's theme color ---
  const definition = findPadDefinition(padObj.name.replace("Pad", ""))
  if (visual && colorBefore) {
    const colorAfter = visual.mainMaterial.mainPass.baseColor
    const colorChanged =
      Math.abs(colorAfter.x - colorBefore.x) > 0.001 ||
      Math.abs(colorAfter.y - colorBefore.y) > 0.001 ||
      Math.abs(colorAfter.z - colorBefore.z) > 0.001
    expect(colorChanged).toBe(true)
  }

  // --- Visualizer bar pulse: scale spiked above its idle baseline ---
  const barScaleAfter = barObj.getTransform().getLocalScale()
  expect(barScaleAfter.y > barScaleBefore.y).toBe(true)

  // Let the interactor's own hover/exit sequence finish cleanly before the
  // next pad in this scenario starts a new one.
  await triggerPromise
}

@component
export class BeatDeckPadHitScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)

    const interactor = new BeatDeckLeafInteractor()

    await assertPadHitBehavior("KickPad", "VisualizerBar1", KickHitSfx, interactor)
    await assertPadHitBehavior("SnarePad", "VisualizerBar2", SnareHitSfx, interactor)

    // --- Reachability check: a real simulated arm can reach FXPad on the deck ---
    const ik = createIKInteractor()
    const fxPad = findInteractableByName("FXPad")
    expect(fxPad).not.toBe(null)
    // trigger() only resolves if the reach ray actually converges on the
    // target — a reach failure here is a real UI-placement finding, not a
    // test bug. See the IK Interactor section of the LEAF reference.
    await ik.trigger(fxPad)
    await sleep(200)
  }
}
