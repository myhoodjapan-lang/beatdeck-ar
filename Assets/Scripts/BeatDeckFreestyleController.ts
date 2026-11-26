// BeatDeckFreestyleController.ts
//
// Owns the freestyle-rap prompt/hook-cue string array plus the cue-index and
// panel-visibility state transitions, mirrored into the shared `beatDeckState`
// singleton. Zero sibling-ScriptComponent dependencies, zero per-frame
// behavior: BeatDeckMain calls `currentCue()`, `nextCue()`, and
// `togglePanelVisible()` directly in response to the freestyle panel's UI
// button events; this file never calls out to anything itself.

import { beatDeckState } from "./BeatDeckState";

const FALLBACK_CUE = "Freestyle!";

@component
export class BeatDeckFreestyleController extends BaseScriptComponent {
    @input
    cuePrompts: string[] = [
        "Chasing sunrise over the skyline — paint the city waking up in your bars.",
        "Flip the beat like a coin toss. Call it, land it, own it.",
        "City lights past midnight — your voice is the only soundtrack that matters right now.",
        "Grinding daily like the block never sleeps. What's your hustle anthem?",
        "Rooftop view, the whole block buzzing below — turn the skyline into sixteen bars.",
        "Subway rumble under your feet. Turn the noise into a hook.",
        "Corner store neon, 2am thoughts — spit what's really on your mind.",
        "Concrete runway, sneakers squeak the rhythm. Walk it like you wrote it."
    ];

    @input
    startPanelVisible: boolean = true;

    onAwake() {
        beatDeckState.panelVisible = this.startPanelVisible;
        beatDeckState.currentCueIndex = 0;
    }

    public currentCue(): string {
        return this.cueAt(beatDeckState.currentCueIndex);
    }

    public nextCue(): string {
        if (this.cuePrompts.length === 0) {
            return FALLBACK_CUE;
        }
        beatDeckState.currentCueIndex =
            (beatDeckState.currentCueIndex + 1) % this.cuePrompts.length;
        return this.cueAt(beatDeckState.currentCueIndex);
    }

    public togglePanelVisible(): boolean {
        beatDeckState.panelVisible = !beatDeckState.panelVisible;
        return beatDeckState.panelVisible;
    }

    private cueAt(index: number): string {
        if (this.cuePrompts.length === 0) {
            return FALLBACK_CUE;
        }
        return this.cuePrompts[index] ?? FALLBACK_CUE;
    }
}
