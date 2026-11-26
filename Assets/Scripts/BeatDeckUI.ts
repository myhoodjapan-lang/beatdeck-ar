// Copyright 2026 Specs Inc.
// SPDX-License-Identifier: Apache-2.0

// BeatDeckUI.ts — "BeatDeck AR" main-deck UI module.
//
// Passive view: this component renders whatever state is pushed into it via
// its public setters and reports user intent via its public events. It holds
// no domain/loop state of its own (bpm range math is here only because this
// module owns no shared controller to source it from).

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {Slider} from "UIKit.lspkg/Scripts/Components/Slider/Slider"
import {
  obj,
  liftInZ,
  contentHost,
  flexRow,
  flexColumn,
  addRowText,
  addColumnText,
  dynamicText,
  addButton,
  makeCardRect,
  LAYOUT_Z_LIFT,
  FlexJustify,
  FlexAlign,
  FlexItem,
  FlexLayout,
  ElementContent
} from "./UIKitHelpers"

// Doctrine: additive-display-safe constraint — all raw dynamic Text must be
// set to a light/near-white fill explicitly (System3 does not color raw Text).
const LIGHT_TEXT_COLOR: vec4 = new vec4(0.95, 0.96, 1.0, 1.0)

@component
export class BeatDeckUI extends BaseScriptComponent {
  @input
  @allowUndefined
  welcomeCueRoot: SceneObject

  @input
  @allowUndefined
  playStopButtonRoot: SceneObject

  @input
  @allowUndefined
  bpmSliderRoot: SceneObject

  @input
  @allowUndefined
  volumeSliderRoot: SceneObject

  // ─── Events (pure view -> intent; this module invokes, never the caller) ──

  private onPlayStopPressedEvent: Event<void> = new Event<void>()
  private onBpmChangedEvent: Event<{bpm: number}> = new Event<{bpm: number}>()
  private onVolumeChangedEvent: Event<{volume: number}> = new Event<{volume: number}>()

  public get onPlayStopPressed(): PublicApi<void> {
    return this.onPlayStopPressedEvent.publicApi()
  }

  public get onBpmChanged(): PublicApi<{bpm: number}> {
    return this.onBpmChangedEvent.publicApi()
  }

  public get onVolumeChanged(): PublicApi<{volume: number}> {
    return this.onVolumeChangedEvent.publicApi()
  }

  // ─── BPM range — hardcoded here per doctrine (this module owns no shared state) ──

  private static readonly BPM_MIN: number = 60
  private static readonly BPM_MAX: number = 140
  private static readonly BPM_DEFAULT: number = 90

  // ─── Welcome-cue state ─────────────────────────────────────────────────

  private welcomeCueRootResolved: SceneObject | null = null
  private welcomeCueContent: ElementContent | null = null
  private welcomeCueFadeActive: boolean = false
  private welcomeCueFadeStart: number = 0
  private readonly WELCOME_CUE_FADE_SECONDS: number = 0.35

  // ─── Play/Stop Loop button state ──────────────────────────────────────

  private loopButtonContent: ElementContent | null = null
  private playIconTex: Texture | null = null
  private isLoopPlayingState: boolean = false

  // ─── BPM slider state ──────────────────────────────────────────────────

  private bpmSliderWidget: Slider | null = null
  private bpmReadoutText: Text | null = null

  // ─── Volume slider state ────────────────────────────────────────────────

  private volumeSliderWidget: Slider | null = null
  private volumeReadoutText: Text | null = null

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart())
  }

  private onStart(): void {
    this.buildWelcomeCue()
    this.buildPlayStopButton()
    this.buildBpmSlider()
    this.buildVolumeSlider()

    if (this.welcomeCueContent) {
      this.createEvent("UpdateEvent").bind(() => this.updateWelcomeCueFade())
    }
  }

  // ─── Canvas helper (depth-separation by construction, rule 2) ──────────

  private ensureCanvas(root: SceneObject): void {
    const existing = root.getComponent("Component.Canvas") as Canvas | null
    if (existing && !isNull(existing)) {
      return
    }
    const canvas = root.createComponent("Component.Canvas") as Canvas
    canvas.sortingType = Canvas.SortingType.Hierarchy
  }

  // ─── Welcome-cue banner ──────────────────────────────────────────────────

  private buildWelcomeCue(): void {
    const root = this.welcomeCueRoot
    if (!root) {
      print("BeatDeckUI: welcomeCueRoot input not wired - skipping welcome-cue banner.")
      return
    }
    this.welcomeCueRootResolved = root
    this.ensureCanvas(root)

    makeCardRect(root, 26, 6, {border: true})
    const content = contentHost(root)
    const row = flexRow(content, 22, 4, {justify: FlexJustify.Center, align: FlexAlign.Center})
    this.welcomeCueContent = addRowText(row, "Tap a pad to begin", "Headline2", 22, 4)

    root.enabled = true
  }

  private updateWelcomeCueFade(): void {
    if (!this.welcomeCueFadeActive || !this.welcomeCueContent || !this.welcomeCueRootResolved) {
      return
    }
    const elapsed = getTime() - this.welcomeCueFadeStart
    const t = Math.min(elapsed / this.WELCOME_CUE_FADE_SECONDS, 1)
    this.welcomeCueContent.opacity = 1 - t
    if (t >= 1) {
      this.welcomeCueFadeActive = false
      this.welcomeCueRootResolved.enabled = false
    }
  }

  public showWelcomeCue(): void {
    if (!this.welcomeCueRootResolved || !this.welcomeCueContent) {
      return
    }
    this.welcomeCueFadeActive = false
    this.welcomeCueRootResolved.enabled = true
    this.welcomeCueContent.opacity = 1
  }

  public hideWelcomeCue(): void {
    if (!this.welcomeCueRootResolved || !this.welcomeCueContent) {
      return
    }
    this.welcomeCueFadeActive = true
    this.welcomeCueFadeStart = getTime()
  }

  // ─── Play/Stop Loop button ───────────────────────────────────────────────

  private buildPlayStopButton(): void {
    const root = this.playStopButtonRoot
    if (!root) {
      print("BeatDeckUI: playStopButtonRoot input not wired - skipping Play/Stop Loop button.")
      return
    }
    this.ensureCanvas(root)

    let playIconTex: Texture | null = null
    try {
      playIconTex = requireAsset("../Icons/play_arrow.png") as Texture
    } catch (e) {
      print("BeatDeckUI: failed to load play_arrow icon asset - falling back to text-only label. " + e)
      playIconTex = null
    }
    this.playIconTex = playIconTex

    const content = contentHost(root)
    const row = flexRow(content, -1, -1, {justify: FlexJustify.Center, align: FlexAlign.Center})
    const built = addButton(row, "Play Loop", 16, 4.5, () => this.onPlayStopPressedEvent.invoke(), {
      role: "Button",
      variant: {shape: "Capsule", style: "Primary"},
      leadingIcon: playIconTex ?? undefined,
      padX: 1
    })
    this.loopButtonContent = built.content

    // Reflects the default not-playing state the caller has not yet pushed.
    this.setLoopPlaying(false)
  }

  public setLoopPlaying(isPlaying: boolean): void {
    this.isLoopPlayingState = isPlaying
    if (!this.loopButtonContent) {
      return
    }
    if (isPlaying) {
      // "stop" icon import failed per doctrine - text-only glyph treatment.
      this.loopButtonContent.leadingIcon = null
      this.loopButtonContent.text = "■ Stop Loop"
    } else {
      this.loopButtonContent.leadingIcon = this.playIconTex ?? null
      this.loopButtonContent.text = "Play Loop"
    }
  }

  // ─── BPM slider ────────────────────────────────────────────────────────

  private bpmToNormalized(bpm: number): number {
    const clamped = Math.max(BeatDeckUI.BPM_MIN, Math.min(BeatDeckUI.BPM_MAX, bpm))
    return (clamped - BeatDeckUI.BPM_MIN) / (BeatDeckUI.BPM_MAX - BeatDeckUI.BPM_MIN)
  }

  private normalizedToBpm(value: number): number {
    return Math.round(BeatDeckUI.BPM_MIN + value * (BeatDeckUI.BPM_MAX - BeatDeckUI.BPM_MIN))
  }

  private formatBpm(bpm: number): string {
    return `${Math.round(bpm)} BPM`
  }

  private buildBpmSlider(): void {
    const root = this.bpmSliderRoot
    if (!root) {
      print("BeatDeckUI: bpmSliderRoot input not wired - skipping BPM slider.")
      return
    }
    this.ensureCanvas(root)

    let speedIconTex: Texture | null = null
    try {
      speedIconTex = requireAsset("../Icons/speed.png") as Texture
    } catch (e) {
      print("BeatDeckUI: failed to load speed icon asset - using text-only label. " + e)
      speedIconTex = null
    }

    makeCardRect(root, 26, 10, {border: true, color: new vec4(0.08, 0.1, 0.14, 0.82)})
    const content = contentHost(root)
    const column = flexColumn(content, 22, 8, {gap: 0.6, justify: FlexJustify.Center, align: FlexAlign.Center})

    const header = flexRow(column, 22, 3, {justify: FlexJustify.Center, align: FlexAlign.Center})
    addRowText(header, "BPM", "Headline2", 10, 3, "center", speedIconTex ?? undefined)

    this.bpmReadoutText = dynamicText(
      column,
      this.formatBpm(BeatDeckUI.BPM_DEFAULT),
      "Subheadline",
      22,
      2.6,
      LIGHT_TEXT_COLOR
    )

    const sliderObject = obj(column, "BpmSliderWidget")
    liftInZ(sliderObject, LAYOUT_Z_LIFT)
    const slider = sliderObject.createComponent(Slider.getTypeName()) as Slider
    slider.size = new vec3(20, 2.6, 1)
    slider.currentValue = this.bpmToNormalized(BeatDeckUI.BPM_DEFAULT)
    const item = sliderObject.createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideWidth = 20
    item.overrideHeight = 2.6
    const parentFlex = column.getComponent(FlexLayout.getTypeName()) as FlexLayout | null
    if (parentFlex) {
      parentFlex.addItems([item])
    }
    slider.onValueChange.add((value: number) => {
      const bpm = this.normalizedToBpm(value)
      this.onBpmChangedEvent.invoke({bpm})
    })
    this.bpmSliderWidget = slider
  }

  public setBpm(bpm: number): void {
    const rounded = Math.round(bpm)
    if (this.bpmReadoutText) {
      this.bpmReadoutText.text = this.formatBpm(rounded)
    }
    if (this.bpmSliderWidget) {
      // resetToValue does not fire onValueChange - this is a pure view sync.
      this.bpmSliderWidget.resetToValue(this.bpmToNormalized(rounded))
    }
  }

  // ─── Volume slider ───────────────────────────────────────────────────────

  private formatVolume(volume: number): string {
    return `${Math.round(volume * 100)}%`
  }

  private buildVolumeSlider(): void {
    const root = this.volumeSliderRoot
    if (!root) {
      print("BeatDeckUI: volumeSliderRoot input not wired - skipping Volume slider.")
      return
    }
    this.ensureCanvas(root)

    let volumeIconTex: Texture | null = null
    try {
      volumeIconTex = requireAsset("../Icons/volume_up.png") as Texture
    } catch (e) {
      print("BeatDeckUI: failed to load volume_up icon asset - using text-only label. " + e)
      volumeIconTex = null
    }

    makeCardRect(root, 26, 10, {border: true, color: new vec4(0.14, 0.1, 0.08, 0.82)})
    const content = contentHost(root)
    const column = flexColumn(content, 22, 8, {gap: 0.6, justify: FlexJustify.Center, align: FlexAlign.Center})

    const header = flexRow(column, 22, 3, {justify: FlexJustify.Center, align: FlexAlign.Center})
    addRowText(header, "Volume", "Headline2", 12, 3, "center", volumeIconTex ?? undefined)

    this.volumeReadoutText = dynamicText(
      column,
      this.formatVolume(0.75),
      "Subheadline",
      22,
      2.6,
      LIGHT_TEXT_COLOR
    )

    const sliderObject = obj(column, "VolumeSliderWidget")
    liftInZ(sliderObject, LAYOUT_Z_LIFT)
    const slider = sliderObject.createComponent(Slider.getTypeName()) as Slider
    slider.size = new vec3(20, 2.6, 1)
    slider.currentValue = 0.75
    const item = sliderObject.createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideWidth = 20
    item.overrideHeight = 2.6
    const parentFlex = column.getComponent(FlexLayout.getTypeName()) as FlexLayout | null
    if (parentFlex) {
      parentFlex.addItems([item])
    }
    slider.onValueChange.add((value: number) => {
      this.onVolumeChangedEvent.invoke({volume: value})
    })
    this.volumeSliderWidget = slider
  }

  public setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume))
    if (this.volumeReadoutText) {
      this.volumeReadoutText.text = this.formatVolume(clamped)
    }
    if (this.volumeSliderWidget) {
      // resetToValue does not fire onValueChange - this is a pure view sync.
      this.volumeSliderWidget.resetToValue(clamped)
    }
  }
}
