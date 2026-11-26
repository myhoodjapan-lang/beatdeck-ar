// BeatDeckLoopToggleScenario.ts
//
// Done criterion 3: "Pinching the Play/Stop Loop button starts and stops a
// rhythmic backing loop cleanly."
//
// Verifies both directions of the toggle against the shared beatDeckState
// (never an absolute starting value — scenarios share Lens state) AND the
// underlying AudioComponent's actual isPlaying() status, so a pass here means
// both the state flag and the real audio playback agree at every step.

import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {beatDeckState} from "../BeatDeckState"
import {BeatDeckLeafInteractor} from "./BeatDeckLeafInteractor"

// Stopping the loop uses stop(true) (a fade-out), so isPlaying() may lag the
// state-flag flip by up to one fade. Poll instead of a single fixed sleep so
// the check is tolerant of that fade without weakening the assertion itself.
async function waitForAudioState(
  audio: AudioComponent,
  expected: boolean,
  maxMs: number
): Promise<boolean> {
  const stepMs = 50
  let elapsed = 0
  while (elapsed < maxMs) {
    if (audio.isPlaying() === expected) {
      return true
    }
    await sleep(stepMs)
    elapsed += stepMs
  }
  return audio.isPlaying() === expected
}

@component
export class BeatDeckLoopToggleScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)

    const interactor = new BeatDeckLeafInteractor()

    const loopControllerObj = findSceneObjectByName("BeatDeckLoopController")
    expect(loopControllerObj).not.toBe(null)
    const loopAudio = loopControllerObj.getComponent("Component.AudioComponent") as AudioComponent
    expect(loopAudio).not.toBe(null)

    // Read current state first - do not assume a fresh-start default.
    const wasPlaying = beatDeckState.isLoopPlaying
    expect(await waitForAudioState(loopAudio, wasPlaying, 500)).toBe(true)

    // --- Toggle 1: flips to the opposite state ---
    await interactor.tapByName("Btn-Play Loop")

    const nowPlaying = beatDeckState.isLoopPlaying
    expect(nowPlaying).toBe(!wasPlaying)
    expect(await waitForAudioState(loopAudio, nowPlaying, 1000)).toBe(true)

    // --- Toggle 2: a clean stop/start back to the original state ---
    await interactor.tapByName("Btn-Play Loop")

    const backToOriginal = beatDeckState.isLoopPlaying
    expect(backToOriginal).toBe(wasPlaying)
    expect(await waitForAudioState(loopAudio, backToOriginal, 1000)).toBe(true)
  }
}
