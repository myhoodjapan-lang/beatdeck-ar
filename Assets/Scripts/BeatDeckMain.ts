// BeatDeckMain.ts
//
// Entry point. Owns:
//  - Pushing initial state into the two passive UI views (BeatDeckUI,
//    BeatDeckFreestyleUI) on start, and showing the welcome cue.
//  - Wiring BeatDeckUI's events (onPlayStopPressed / onBpmChanged /
//    onVolumeChanged) and BeatDeckFreestyleUI's events (onNextCuePressed /
//    onHidePanelPressed) to plain method calls on the gameplay controllers —
//    this is the ONLY file that knows both "the UI" and "the controllers"
//    exist; every controller below is UI-agnostic.
//  - The welcome-cue-fade-on-first-pad-tap rule: subscribes to every pad
//    controller's onPadHit event and calls BeatDeckUI.hideWelcomeCue() the
//    first time ANY pad is tapped, and never again that session.
//
// Interface note: rather than taking 8 individual pad SceneObject refs + a
// DeckChassis ref + 8 individual VisualizerBar refs (which would duplicate
// what BeatDeckPadController / BeatDeckVisualizerController already own
// directly), Main holds two root refs (deckAnchor, visualizerRow) purely for
// the debug-collider walk, plus the 8 BeatDeckPadController instances (which
// each already carry their own pad SceneObject) so it can subscribe to
// onPadHit. This keeps Main a thin orchestration table instead of a second
// copy of every leaf reference.

import { BeatDeckUI } from "./BeatDeckUI";
import { BeatDeckFreestyleUI } from "./BeatDeckFreestyleUI";
import { BeatDeckPadController } from "./BeatDeckPadController";
import { BeatDeckLoopController } from "./BeatDeckLoopController";
import { BeatDeckAudioMixer } from "./BeatDeckAudioMixer";
import { BeatDeckFreestyleController } from "./BeatDeckFreestyleController";
import { beatDeckState } from "./BeatDeckState";
import { ButtonClickSfx, WelcomeChimeSfx } from "./BeatDeckAssetManifest";

@component
export class BeatDeckMain extends BaseScriptComponent {
    // Inspector toggle: flip ON to wireframe every collider on the deck +
    // pads and on the visualizer bars, for hit-zone diagnosis. Takes effect
    // on preview restart.
    @input
    debugColliders: boolean = false;

    // Authored roots (placed by the bootstrap) — used only for the debug
    // collider walk below; runtime content is never created under them here.
    @input
    deckAnchor!: SceneObject;

    @input
    visualizerRow!: SceneObject;

    // Wired by the bootstrap to the UI modules' ScriptComponents.
    @input
    beatDeckUI!: BeatDeckUI;

    @input
    freestyleUI!: BeatDeckFreestyleUI;

    // Wired by the bootstrap: the 8 per-pad controller instances.
    @input
    padControllers!: BeatDeckPadController[];

    // Wired by the bootstrap: the gameplay controllers.
    @input
    loopController!: BeatDeckLoopController;

    @input
    audioMixer!: BeatDeckAudioMixer;

    @input
    freestyleController!: BeatDeckFreestyleController;

    private started: boolean = false;

    onAwake() {
        if (!this.beatDeckUI || !this.freestyleUI || !this.loopController ||
            !this.audioMixer || !this.freestyleController ||
            !this.padControllers || this.padControllers.length === 0) {
            print("BeatDeckMain: required @input not wired. Check bootstrap Phase B.");
            return;
        }

        // Sibling ScriptComponents (every @input above) may not have awoken
        // yet — all cross-component wiring is deferred to OnStartEvent.
        this.createEvent("OnStartEvent").bind(() => this.onStart());

        if (this.debugColliders) {
            if (!isNull(this.deckAnchor)) {
                this.setColliderDebugAll(this.deckAnchor, true);
            }
            if (!isNull(this.visualizerRow)) {
                this.setColliderDebugAll(this.visualizerRow, true);
            }
        }
    }

    private onStart(): void {
        if (this.started) return;
        this.started = true;

        // Push initial shared state into both passive UI views.
        this.beatDeckUI.setBpm(beatDeckState.bpm);
        this.beatDeckUI.setVolume(beatDeckState.volume);
        this.beatDeckUI.setLoopPlaying(beatDeckState.isLoopPlaying);
        this.freestyleUI.setBpmReadout(beatDeckState.bpm);
        this.freestyleUI.setPanelVisible(beatDeckState.panelVisible);
        this.freestyleUI.setCueText(this.freestyleController.currentCue());

        // Launch behavior: show the welcome cue + a short inviting chime.
        this.beatDeckUI.showWelcomeCue();
        this.audioMixer.playOneShot(WelcomeChimeSfx);

        // --- BeatDeckUI events -> plain controller calls ---
        this.beatDeckUI.onPlayStopPressed.add(() => {
            const playing = this.loopController.toggleLoop();
            this.beatDeckUI.setLoopPlaying(playing);
            this.audioMixer.playOneShot(ButtonClickSfx);
        });
        this.beatDeckUI.onBpmChanged.add((e: { bpm: number }) => {
            this.loopController.setBpm(e.bpm);
            // setBpm clamps internally; read the clamped value back out of
            // shared state so the readout never disagrees with the slider.
            this.freestyleUI.setBpmReadout(beatDeckState.bpm);
        });
        this.beatDeckUI.onVolumeChanged.add((e: { volume: number }) => {
            this.audioMixer.setMasterVolume(e.volume);
        });

        // --- BeatDeckFreestyleUI events -> plain controller calls ---
        this.freestyleUI.onNextCuePressed.add(() => {
            this.freestyleUI.setCueText(this.freestyleController.nextCue());
            this.audioMixer.playOneShot(ButtonClickSfx);
        });
        this.freestyleUI.onHidePanelPressed.add(() => {
            const visible = this.freestyleController.togglePanelVisible();
            this.freestyleUI.setPanelVisible(visible);
            this.audioMixer.playOneShot(ButtonClickSfx);
        });

        // --- Welcome-cue-fade-on-first-pad-tap (once, ever) ---
        for (const pad of this.padControllers) {
            if (isNull(pad)) continue;
            pad.onPadHit.add(() => this.handlePadHit());
        }
    }

    private handlePadHit(): void {
        if (beatDeckState.hasTappedFirstPad) return;
        beatDeckState.hasTappedFirstPad = true;
        this.beatDeckUI.hideWelcomeCue();
    }

    // Walks the scene tree from `obj` and toggles debugDrawEnabled on every
    // Physics.ColliderComponent and Physics.BodyComponent. Drives the
    // `debugColliders` @input above. BodyComponent is checked separately
    // because getComponent('Physics.ColliderComponent') does not return
    // BodyComponents even though BodyComponent extends ColliderComponent.
    private setColliderDebugAll(obj: SceneObject, enable: boolean): void {
        const c = obj.getComponent("Physics.ColliderComponent") as ColliderComponent | null;
        if (c) c.debugDrawEnabled = enable;
        const b = obj.getComponent("Physics.BodyComponent") as ColliderComponent | null;
        if (b) b.debugDrawEnabled = enable;
        for (let i = 0; i < obj.getChildrenCount(); i++) {
            this.setColliderDebugAll(obj.getChild(i), enable);
        }
    }
}
