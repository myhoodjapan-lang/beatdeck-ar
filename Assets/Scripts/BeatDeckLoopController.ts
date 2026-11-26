// BeatDeckLoopController.ts
//
// Owns the BoomBapLoop backing-track "Play/Stop Loop" gameplay logic:
//   - Clean play/stop toggling (no restart glitch from rapid double-press).
//   - BPM tracking (beatDeckState.bpm) and the beat-pulse cadence driven on
//     the shared BeatDeckVisualizerController while the loop plays.
//   - A plain public API (toggleLoop / setBpm) that BeatDeckMain calls in
//     response to BeatDeckUI's onPlayStopPressed / onBpmChanged events. This
//     file has no knowledge of those UI events — only BeatDeckMain calls in.
//
// @input audioMixer: BeatDeckAudioMixer — sibling ScriptComponent, wired by bootstrap.
// @input visualizerController: BeatDeckVisualizerController — sibling ScriptComponent, wired by bootstrap.
// @input bpmMin / bpmMax / defaultBpm — BPM clamp range and startup value.
//
// IMPORTANT — verified API limitation: this Lens Studio version's
// AudioComponent (Support/StudioLib.d.ts) exposes NO playback-rate, pitch, or
// resample control whatsoever — only play(loops)/stop(fade)/pause()/resume(),
// audioTrack, volume, fadeInTime, fadeOutTime, playbackMode, position,
// duration. There is no way to retime or pitch-shift the authored WAV at
// runtime, so setBpm() below MUST NOT attempt any audio-rate manipulation —
// it only updates shared state and the visual beat-pulse cadence. Do not
// "fix" this later by inventing a nonexistent AudioComponent API call.

import { BeatDeckAudioMixer } from "./BeatDeckAudioMixer";
import { BeatDeckVisualizerController } from "./BeatDeckVisualizerController";
import { beatDeckState } from "./BeatDeckState";
import { BoomBapLoopMusic } from "./BeatDeckAssetManifest";

@component
export class BeatDeckLoopController extends BaseScriptComponent {
    @input
    audioMixer!: BeatDeckAudioMixer;

    @input
    visualizerController!: BeatDeckVisualizerController;

    @input
    bpmMin: number = 60;

    @input
    bpmMax: number = 140;

    @input
    defaultBpm: number = 90;

    private loopAudio!: AudioComponent;
    private beatTimer: number = 0;

    onAwake(): void {
        if (!this.audioMixer) {
            print("BeatDeckLoopController: missing required @input audioMixer");
            return;
        }
        if (!this.visualizerController) {
            print("BeatDeckLoopController: missing required @input visualizerController");
            return;
        }

        const audio = this.getSceneObject().createComponent("Component.AudioComponent") as AudioComponent;
        audio.audioTrack = BoomBapLoopMusic;
        // A backing loop tolerates latency; LowPower saves device power.
        audio.playbackMode = Audio.PlaybackMode.LowPower;
        audio.volume = beatDeckState.volume;
        this.loopAudio = audio;

        // Own-state init on the shared plain data object — safe in onAwake.
        beatDeckState.bpm = this.defaultBpm;

        this.createEvent("OnStartEvent").bind(() => {
            this.audioMixer.registerLoopAudio(this.loopAudio);
        });

        this.createEvent("UpdateEvent").bind(() => {
            this.update();
        });
    }

    // Called by BeatDeckMain in response to BeatDeckUI's onPlayStopPressed.
    // Flips beatDeckState.isLoopPlaying, starts/stops the loop AudioComponent
    // cleanly, tells the visualizer, and returns the NEW isLoopPlaying value.
    public toggleLoop(): boolean {
        const nowPlaying = !beatDeckState.isLoopPlaying;
        beatDeckState.isLoopPlaying = nowPlaying;

        if (nowPlaying) {
            if (!this.loopAudio.isPlaying()) {
                this.loopAudio.play(-1);
            }
        } else {
            if (this.loopAudio.isPlaying()) {
                // Fade out for a clean, non-jarring stop boundary.
                this.loopAudio.stop(true);
            }
            this.beatTimer = 0;
        }

        this.visualizerController.setLoopActive(nowPlaying);
        return nowPlaying;
    }

    // Called by BeatDeckMain in response to BeatDeckUI's onBpmChanged.
    // Clamps bpm into [bpmMin, bpmMax] and writes beatDeckState.bpm. No
    // audio-rate manipulation — see the API-limitation note at the top of
    // this file.
    public setBpm(bpm: number): void {
        const clamped = Math.min(this.bpmMax, Math.max(this.bpmMin, bpm));
        beatDeckState.bpm = clamped;
    }

    private update(): void {
        if (!beatDeckState.isLoopPlaying) {
            this.beatTimer = 0;
            return;
        }

        this.beatTimer += getDeltaTime();
        const secondsPerBeat = 60 / beatDeckState.bpm;
        if (this.beatTimer >= secondsPerBeat) {
            this.beatTimer -= secondsPerBeat;
            this.visualizerController.pulseBeat();
        }
    }
}
