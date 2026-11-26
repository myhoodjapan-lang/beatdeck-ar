// BeatDeckPadController.ts
//
// Owns one drum pad's tap-to-hit behavior: on pinch-tap (or mouse-click in
// Interactive Preview, via SIK's Interactor system) it plays this pad's
// one-shot SFX through the shared BeatDeckAudioMixer, animates a brief
// press-dip (uniform scale-down + local-Z dip) eased back to rest, pulses
// its own material toward its theme accent color and back, tells the shared
// BeatDeckVisualizerController to pulse the matching bar, and fires a public
// onPadHit event for BeatDeckMain to detect "first pad ever tapped".
//
// Expects @input: padId (one of the 8 PadDefinition ids), audioMixer
// (BeatDeckAudioMixer), visualizerController (BeatDeckVisualizerController),
// padPressScale, padPressDepthCm, glowPulseDuration. Does not touch UI
// directly — BeatDeckMain owns welcome-cue dismissal via onPadHit.

import Event from "InteractionKit.lspkg/Utils/Event";
import { Interactable } from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable";

import { BeatDeckAudioMixer } from "./BeatDeckAudioMixer";
import { BeatDeckVisualizerController } from "./BeatDeckVisualizerController";
import { PAD_DEFINITIONS, PadDefinition, PAD_AABB_CM, findPadDefinition } from "./BeatDeckAssetManifest";

@component
export class BeatDeckPadController extends BaseScriptComponent {
    @input
    padId: string = "Kick";

    @input
    audioMixer!: BeatDeckAudioMixer;

    @input
    visualizerController!: BeatDeckVisualizerController;

    @input
    padPressScale: number = 0.85;

    @input
    padPressDepthCm: number = 0.4;

    @input
    glowPulseDuration: number = 0.25;

    public onPadHit: Event<void> = new Event<void>();

    private definition: PadDefinition | null = null;
    private baseScale: vec3 = vec3.one();
    private basePosition: vec3 = vec3.zero();
    private pulseAnim: number = 0;
    private material: Material | null = null;
    private restColor: vec4 = new vec4(1, 1, 1, 1);

    onAwake(): void {
        if (isNull(this.audioMixer)) {
            print("BeatDeckPadController [" + this.padId + "]: missing required @input 'audioMixer' — pad hit SFX disabled.");
            return;
        }
        if (isNull(this.visualizerController)) {
            print("BeatDeckPadController [" + this.padId + "]: missing required @input 'visualizerController' — visualizer pulse disabled.");
            return;
        }

        // Pure data lookup against the imported constant array — not a
        // sibling ScriptComponent call — safe directly in onAwake.
        this.definition = findPadDefinition(this.padId);
        if (isNull(this.definition)) {
            print("BeatDeckPadController: padId '" + this.padId + "' not found in PAD_DEFINITIONS (" + PAD_DEFINITIONS.length + " known pads) — SFX/visualizer/glow will be skipped on tap.");
        }

        // Capture this object's own rest transform before any animation.
        this.baseScale = this.getTransform().getLocalScale();
        this.basePosition = this.getTransform().getLocalPosition();

        // Own-component construction: collider + Interactable on this pad.
        let collider = this.getSceneObject().getComponent("Physics.ColliderComponent") as ColliderComponent | null;
        if (isNull(collider)) {
            collider = this.getSceneObject().createComponent("Physics.ColliderComponent") as ColliderComponent;
            const shape = Shape.createBoxShape();
            shape.size = PAD_AABB_CM;
            collider.shape = shape;
        }

        let interactable = this.getSceneObject().getComponent(Interactable.getTypeName()) as Interactable | null;
        if (isNull(interactable)) {
            interactable = this.getSceneObject().createComponent(Interactable.getTypeName()) as Interactable;
        }

        this.createEvent("OnStartEvent").bind(() => {
            interactable!.onTriggerStart.add(() => {
                this.handleTap();
            });

            const visual = this.getSceneObject().getComponent("Component.RenderMeshVisual") as RenderMeshVisual | null;
            if (!isNull(visual)) {
                const mat = visual!.mainMaterial.clone();
                visual!.mainMaterial = mat;
                this.material = mat;
                this.restColor = mat.mainPass.baseColor;
            }
        });

        this.createEvent("UpdateEvent").bind(() => {
            this.update();
        });
    }

    private handleTap(): void {
        if (!isNull(this.definition)) {
            this.audioMixer.playOneShot(this.definition!.sfx);
            this.visualizerController.pulseBar(this.definition!.barIndex);
        }
        this.pulseAnim = 1.0;
        this.onPadHit.invoke();
    }

    private update(): void {
        if (this.pulseAnim <= 0) {
            return;
        }

        this.pulseAnim = Math.max(0, this.pulseAnim - getDeltaTime() / this.glowPulseDuration);
        const t = this.pulseAnim;

        const scaleFactor = 1 - (1 - this.padPressScale) * t;
        this.getTransform().setLocalScale(this.baseScale.uniformScale(scaleFactor));

        this.getTransform().setLocalPosition(new vec3(
            this.basePosition.x,
            this.basePosition.y,
            this.basePosition.z - this.padPressDepthCm * t
        ));

        if (!isNull(this.material) && !isNull(this.definition)) {
            this.material!.mainPass.baseColor = vec4.lerp(this.restColor, this.definition!.color, t);
        }
    }
}
