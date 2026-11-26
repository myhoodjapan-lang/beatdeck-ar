// BeatDeckVisualizerController.ts
//
// Owns the 8-bar VisualizerRow's scale + glow pulse each frame. Drives three
// visual states: a per-bar spike on a direct pad hit, a shared softer pulse
// on every shared musical beat while the loop plays, and a slow, low
// amplitude idle "breathing" baseline when nothing is actively pulsing.
//
// This is a pure leaf service: it has zero sibling-ScriptComponent
// dependencies and makes no outward calls. BeatDeckPadController and
// BeatDeckLoopController call into its public API from their own
// deferred/event-handler code.

@component
export class BeatDeckVisualizerController extends BaseScriptComponent {
    @input
    bars!: SceneObject[];

    @input
    idlePulseAmplitude: number = 0.08;

    @input
    activePulseAmplitude: number = 1.0;

    @input
    pulseDecayRate: number = 6.0;

    @input('vec4', '{0,0.6,1,1}')
    @widget(new ColorWidget())
    barGlowColor: vec4;

    private baseScales: vec3[] = [];
    private restColors: vec4[] = [];
    private materials: (Material | null)[] = [];
    private levels: number[] = [];
    private isLoopActive: boolean = false;
    private idleTime: number = 0;

    onAwake() {
        this.createEvent("OnStartEvent").bind(() => this.onStart());
        this.createEvent("UpdateEvent").bind(() => this.update());
    }

    private onStart(): void {
        for (const bar of this.bars) {
            if (isNull(bar)) {
                this.baseScales.push(vec3.one());
                this.restColors.push(new vec4(1, 1, 1, 1));
                this.materials.push(null);
                this.levels.push(0);
                continue;
            }
            this.baseScales.push(bar.getTransform().getLocalScale());
            this.levels.push(0);
            const visual = bar.getComponent("Component.RenderMeshVisual") as RenderMeshVisual | null;
            if (visual) {
                const mat = visual.mainMaterial.clone();
                visual.mainMaterial = mat;
                this.materials.push(mat);
                this.restColors.push(mat.mainPass.baseColor);
            } else {
                this.materials.push(null);
                this.restColors.push(new vec4(1, 1, 1, 1));
            }
        }
    }

    private update(): void {
        this.idleTime += getDeltaTime();
        const idleSpeed = this.isLoopActive ? 3.0 : 1.2;
        const idleBase = this.idlePulseAmplitude * (0.5 + 0.5 * Math.sin(this.idleTime * idleSpeed));
        for (let i = 0; i < this.bars.length; i++) {
            const bar = this.bars[i];
            if (isNull(bar)) continue;
            this.levels[i] = Math.max(idleBase, this.levels[i] - this.pulseDecayRate * getDeltaTime());
            const level = Math.min(1, this.levels[i]);
            bar.getTransform().setLocalScale(this.baseScales[i].uniformScale(1 + level));
            const mat = this.materials[i];
            if (mat) {
                mat.mainPass.baseColor = vec4.lerp(this.restColors[i], this.barGlowColor, level);
            }
        }
    }

    public pulseBar(index: number): void {
        if (index < 0 || index >= this.levels.length) return;
        const bar = this.bars[index];
        if (isNull(bar)) return;
        this.levels[index] = Math.max(this.levels[index], this.activePulseAmplitude);
    }

    public pulseBeat(): void {
        for (let i = 0; i < this.levels.length; i++) {
            this.levels[i] = Math.max(this.levels[i], this.activePulseAmplitude * 0.6);
        }
    }

    public setLoopActive(active: boolean): void {
        this.isLoopActive = active;
    }
}
