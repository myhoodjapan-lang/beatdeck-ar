// BeatDeckState.ts
//
// Shared, read-mostly runtime state for BeatDeck AR. This is a PLAIN singleton
// object — not a BaseScriptComponent — so every controller may read/write it
// from anywhere, including their own onAwake(), with zero cross-component
// lifecycle hazard (it has no onAwake of its own to race against).
//
// Owns: isLoopPlaying, bpm, volume, currentCueIndex, panelVisible,
// hasTappedFirstPad. Controllers mutate the fields they own directly on the
// shared `beatDeckState` instance; nobody re-wraps this in getters/setters.

export const BPM_MIN = 60;
export const BPM_MAX = 140;
export const BPM_DEFAULT = 90;
export const VOLUME_DEFAULT = 0.8;

export class BeatDeckStateData {
    // BeatDeckLoopController owns writes; everyone else reads.
    public isLoopPlaying: boolean = false;

    // BeatDeckLoopController owns writes (clamped to [BPM_MIN, BPM_MAX]).
    public bpm: number = BPM_DEFAULT;

    // BeatDeckAudioMixer owns writes.
    public volume: number = VOLUME_DEFAULT;

    // BeatDeckFreestyleController owns writes.
    public currentCueIndex: number = 0;

    // BeatDeckFreestyleController owns writes.
    public panelVisible: boolean = true;

    // BeatDeckMain owns the single write (false -> true, once, on first pad tap).
    public hasTappedFirstPad: boolean = false;
}

export const beatDeckState = new BeatDeckStateData();
