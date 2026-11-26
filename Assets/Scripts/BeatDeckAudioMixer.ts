// BeatDeckAudioMixer.ts
//
// Owns: master volume control for BeatDeck AR, plus a small round-robin pool
// of AudioComponents for fire-and-forget one-shot SFX (pad hits, button
// clicks). Also caches the backing loop's AudioComponent (handed over once
// by BeatDeckLoopController via registerLoopAudio) and keeps its volume in
// sync with the master.
//
// Zero sibling-ScriptComponent references of any kind — no other controller
// or UI module is ever called from here. It is a pure leaf service that
// BeatDeckPadController, BeatDeckLoopController, and BeatDeckMain call into
// (from their own deferred/OnStartEvent-bound code, never from onAwake).

import { beatDeckState } from "./BeatDeckState";

@component
export class BeatDeckAudioMixer extends BaseScriptComponent {
    @input
    defaultVolume: number = 0.8;

    private readonly POOL_SIZE: number = 6;
    private pool: AudioComponent[] = [];
    private poolIndex: number = 0;
    private loopAudio: AudioComponent | null = null;

    onAwake() {
        beatDeckState.volume = this.defaultVolume;

        const sceneObject = this.getSceneObject();
        for (let i = 0; i < this.POOL_SIZE; i++) {
            const audio = sceneObject.createComponent(
                "Component.AudioComponent"
            ) as AudioComponent;
            audio.playbackMode = Audio.PlaybackMode.LowLatency;
            this.pool.push(audio);
        }
    }

    /**
     * Fire-and-forget: plays `track` once at the current master volume using
     * a round-robin pool of AudioComponents, so rapid successive calls never
     * cut each other's playback short.
     */
    public playOneShot(track: AudioTrackAsset): void {
        const audio = this.pool[this.poolIndex];
        this.poolIndex = (this.poolIndex + 1) % this.pool.length;
        audio.audioTrack = track;
        audio.volume = beatDeckState.volume;
        audio.play(1);
    }

    /**
     * Called exactly once by BeatDeckLoopController to hand over the
     * AudioComponent that plays the backing loop. Caches the reference and
     * immediately applies the current master volume to it.
     */
    public registerLoopAudio(audio: AudioComponent): void {
        this.loopAudio = audio;
        this.loopAudio.volume = beatDeckState.volume;
    }

    /**
     * Clamps `volume` to [0, 1], writes it to beatDeckState.volume, and
     * re-applies it to the registered loop AudioComponent if one has been
     * registered yet.
     */
    public setMasterVolume(volume: number): void {
        const clamped = Math.min(1, Math.max(0, volume));
        beatDeckState.volume = clamped;
        if (this.loopAudio !== null) {
            this.loopAudio.volume = clamped;
        }
    }
}
