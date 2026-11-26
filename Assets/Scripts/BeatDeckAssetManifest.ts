// BeatDeckAssetManifest.ts
//
// Centralizes every generated SFX/music asset path (requireAsset — fixed
// internal assets, not Inspector-swappable) plus the per-pad identity table
// (sfx clip, theme accent color, visualizer-bar index) shared by
// BeatDeckPadController, BeatDeckLoopController, BeatDeckAudioMixer (via Main)
// and BeatDeckVisualizerController. Plain data module — not a ScriptComponent,
// no @input, no lifecycle concerns importing it anywhere including onAwake.
//
// aabb_cm note: PAD_AABB_CM / DECK_CHASSIS_AABB_CM / VISUALIZER_BAR_AABB_CM
// are verified against the mesh step's per-mesh records
// (.clad/steps/mesh-verify/*.json) — all 10 meshes matched target_size_cm
// exactly with no size_warning, so these are final, not placeholders.

export const KickHitSfx = requireAsset('../GeneratedSFX/KickHit.wav') as AudioTrackAsset;
export const SnareHitSfx = requireAsset('../GeneratedSFX/SnareHit.wav') as AudioTrackAsset;
export const HiHatHitSfx = requireAsset('../GeneratedSFX/HiHatHit.wav') as AudioTrackAsset;
export const ClapHitSfx = requireAsset('../GeneratedSFX/ClapHit.wav') as AudioTrackAsset;
export const BassHitSfx = requireAsset('../GeneratedSFX/BassHit.wav') as AudioTrackAsset;
export const Chop1HitSfx = requireAsset('../GeneratedSFX/Chop1Hit.wav') as AudioTrackAsset;
export const Chop2HitSfx = requireAsset('../GeneratedSFX/Chop2Hit.wav') as AudioTrackAsset;
export const FXHitSfx = requireAsset('../GeneratedSFX/FXHit.wav') as AudioTrackAsset;
export const ButtonClickSfx = requireAsset('../GeneratedSFX/ButtonClick.wav') as AudioTrackAsset;
export const WelcomeChimeSfx = requireAsset('../GeneratedSFX/WelcomeChime.wav') as AudioTrackAsset;
export const BoomBapLoopMusic = requireAsset('../GeneratedSFX/BoomBapLoop.wav') as AudioTrackAsset;

export type PadId = "Kick" | "Snare" | "HiHat" | "Clap" | "Bass" | "Chop1" | "Chop2" | "FX";

export interface PadDefinition {
    id: PadId;
    // One-shot hit SFX for this pad.
    sfx: AudioTrackAsset;
    // Theme accent/glow color for this pad (matches the color-coded hue in
    // the plan's palette: red, orange, yellow, green, blue, cyan, purple,
    // magenta, in reading order top-row-left-to-right then bottom-row).
    color: vec4;
    // Index (0-7) into the 8 VisualizerBarUnit instances this pad pulses.
    barIndex: number;
}

export const PAD_DEFINITIONS: PadDefinition[] = [
    { id: "Kick",  sfx: KickHitSfx,  color: new vec4(0.90, 0.15, 0.15, 1.0), barIndex: 0 },
    { id: "Snare", sfx: SnareHitSfx, color: new vec4(0.95, 0.50, 0.10, 1.0), barIndex: 1 },
    { id: "HiHat", sfx: HiHatHitSfx, color: new vec4(0.95, 0.85, 0.10, 1.0), barIndex: 2 },
    { id: "Clap",  sfx: ClapHitSfx,  color: new vec4(0.20, 0.80, 0.25, 1.0), barIndex: 3 },
    { id: "Bass",  sfx: BassHitSfx,  color: new vec4(0.15, 0.45, 0.95, 1.0), barIndex: 4 },
    { id: "Chop1", sfx: Chop1HitSfx, color: new vec4(0.10, 0.85, 0.90, 1.0), barIndex: 5 },
    { id: "Chop2", sfx: Chop2HitSfx, color: new vec4(0.60, 0.20, 0.90, 1.0), barIndex: 6 },
    { id: "FX",    sfx: FXHitSfx,    color: new vec4(0.90, 0.15, 0.75, 1.0), barIndex: 7 },
];

export function findPadDefinition(id: string): PadDefinition | null {
    for (const def of PAD_DEFINITIONS) {
        if (def.id === id) return def;
    }
    return null;
}

// Native GLB bounding box for one pad mesh, (x, y, z) cm, in the mesh's OWN
// local space — i.e. BEFORE the authored -90deg X rotation that lays the
// pad's 2.5cm "squat" axis (local Y) flat against the chassis face as world
// press-depth. Physics.ColliderComponent shapes are local-space, so this is
// the correct box.size regardless of the SceneObject's own authored rotation.
export const PAD_AABB_CM = new vec3(6, 2.5, 6);
export const DECK_CHASSIS_AABB_CM = new vec3(45, 30, 4);
export const VISUALIZER_BAR_AABB_CM = new vec3(2, 8, 2);
