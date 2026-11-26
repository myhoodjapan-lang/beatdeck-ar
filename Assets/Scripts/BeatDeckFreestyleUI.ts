// Copyright 2026 Specs Inc.
// SPDX-License-Identifier: Apache-2.0

// BeatDeckFreestyleUI.ts — "BeatDeck AR" freestyle side-panel UI module.
//
// Passive view: this component renders whatever state is pushed into it via
// its public setters and reports user intent via its public events. It holds
// no domain/loop state of its own.
//
// Panel-visibility contract (frozen): setPanelVisible toggles ONLY the
// cue-text + BPM-readout content scope (freestylePanelTextRoot). The Hide/Show
// Panel button's own host (hidePanelButtonRoot) is NEVER disabled, so the
// user can always reach it to bring the panel content back. The Next Bar
// button's host (nextCueButtonRoot) is likewise never touched by
// setPanelVisible.

import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"
import {
  contentHost,
  flexColumn,
  flexRow,
  dynamicText,
  addButton,
  makeCardRect,
  FlexJustify,
  FlexAlign,
  ElementContent
} from "./UIKitHelpers"

const LIGHT_TEXT_COLOR = new vec4(0.95, 0.96, 1.0, 1.0)

@component
export class BeatDeckFreestyleUI extends BaseScriptComponent {
  @input
  @allowUndefined
  panelRoot: SceneObject

  @input
  @allowUndefined
  freestylePanelTextRoot: SceneObject

  @input
  @allowUndefined
  nextCueButtonRoot: SceneObject

  @input
  @allowUndefined
  hidePanelButtonRoot: SceneObject

  // ─── Events (pure view -> intent; this module invokes, never the caller) ──

  private onNextCuePressedEvent: Event<void> = new Event<void>()
  private onHidePanelPressedEvent: Event<void> = new Event<void>()

  public get onNextCuePressed(): PublicApi<void> {
    return this.onNextCuePressedEvent.publicApi()
  }

  public get onHidePanelPressed(): PublicApi<void> {
    return this.onHidePanelPressedEvent.publicApi()
  }

  // ─── Content-scope state (cue text + BPM readout) ───────────────────────

  private cueTextResolved: Text | null = null
  private bpmReadoutResolved: Text | null = null
  private panelContentVisible: boolean = true

  // ─── Hide/Show Panel button state (label-only toggle) ───────────────────

  private hidePanelButtonContent: ElementContent | null = null

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart())
  }

  private onStart(): void {
    this.ensureCanvas(this.panelRoot)
    this.buildCueAndBpmContent()
    this.buildNextCueButton()
    this.buildHidePanelButton()
  }

  // ─── Canvas helper (depth-separation by construction, rule 2) ───────────

  private ensureCanvas(root: SceneObject | null | undefined): void {
    if (!root) {
      return
    }
    const existing = root.getComponent("Component.Canvas") as Canvas | null
    if (existing && !isNull(existing)) {
      return
    }
    const canvas = root.createComponent("Component.Canvas") as Canvas
    canvas.sortingType = Canvas.SortingType.Hierarchy
  }

  // ─── Cue text + BPM readout (the toggle-able content scope) ─────────────

  private buildCueAndBpmContent(): void {
    const root = this.freestylePanelTextRoot
    if (!root) {
      print("BeatDeckFreestyleUI: freestylePanelTextRoot input not wired - skipping cue text/BPM readout.")
      return
    }
    this.ensureCanvas(root)

    makeCardRect(root, 26, 10, {border: true, color: new vec4(0.11, 0.08, 0.14, 0.82)})
    const content = contentHost(root)
    const column = flexColumn(content, 22, 8, {gap: 0.6, justify: FlexJustify.Center, align: FlexAlign.Center})

    this.cueTextResolved = dynamicText(
      column,
      "Tap a pad to begin",
      "Headline2",
      22,
      4.6,
      LIGHT_TEXT_COLOR
    )
    this.bpmReadoutResolved = dynamicText(column, "BPM 90", "Subheadline", 22, 2.6, LIGHT_TEXT_COLOR)

    // Panel starts open/visible per the frozen brief - do not defer this to
    // the first setPanelVisible call from the caller.
    root.enabled = true
    this.panelContentVisible = true
  }

  public setCueText(text: string): void {
    if (!this.cueTextResolved) {
      print("BeatDeckFreestyleUI: setCueText called before cue text was built - ignoring.")
      return
    }
    this.cueTextResolved.text = text
  }

  public setBpmReadout(bpm: number): void {
    if (!this.bpmReadoutResolved) {
      print("BeatDeckFreestyleUI: setBpmReadout called before BPM readout was built - ignoring.")
      return
    }
    this.bpmReadoutResolved.text = `BPM ${Math.round(bpm)}`
  }

  public setPanelVisible(visible: boolean): void {
    this.panelContentVisible = visible
    const root = this.freestylePanelTextRoot
    if (root) {
      // Toggle ONLY the content-container host (cue text + BPM readout) -
      // never panelRoot, and never hidePanelButtonRoot (see module header).
      root.enabled = visible
    } else {
      print("BeatDeckFreestyleUI: setPanelVisible called but freestylePanelTextRoot input not wired.")
    }
    if (this.hidePanelButtonContent) {
      this.hidePanelButtonContent.text = visible ? "Hide Panel" : "Show Panel"
    }
  }

  // ─── Next Bar/Cue button (always reachable - never toggled) ─────────────

  private buildNextCueButton(): void {
    const root = this.nextCueButtonRoot
    if (!root) {
      print("BeatDeckFreestyleUI: nextCueButtonRoot input not wired - skipping Next Bar button.")
      return
    }
    this.ensureCanvas(root)

    let skipNextIconTex: Texture | null = null
    try {
      skipNextIconTex = requireAsset("../Icons/skip_next.png") as Texture
    } catch (e) {
      print("BeatDeckFreestyleUI: failed to load skip_next icon asset - falling back to text-only label. " + e)
      skipNextIconTex = null
    }

    const content = contentHost(root)
    const row = flexRow(content, -1, -1, {justify: FlexJustify.Center, align: FlexAlign.Center})
    addButton(row, "Next Bar", 16, 4.5, () => this.onNextCuePressedEvent.invoke(), {
      role: "Button",
      variant: {shape: "Capsule", style: "Primary"},
      leadingIcon: skipNextIconTex ?? undefined,
      padX: 1
    })
  }

  // ─── Hide/Show Panel button (same icon both states, label-only toggle) ──

  private buildHidePanelButton(): void {
    const root = this.hidePanelButtonRoot
    if (!root) {
      print("BeatDeckFreestyleUI: hidePanelButtonRoot input not wired - skipping Hide/Show Panel button.")
      return
    }
    this.ensureCanvas(root)

    let visibilityIconTex: Texture | null = null
    try {
      visibilityIconTex = requireAsset("../Icons/visibility_off.png") as Texture
    } catch (e) {
      print("BeatDeckFreestyleUI: failed to load visibility_off icon asset - falling back to text-only label. " + e)
      visibilityIconTex = null
    }

    const content = contentHost(root)
    const row = flexRow(content, -1, -1, {justify: FlexJustify.Center, align: FlexAlign.Center})
    const built = addButton(row, "Hide Panel", 18, 4.5, () => this.onHidePanelPressedEvent.invoke(), {
      role: "Button",
      variant: {shape: "Capsule", style: "Primary"},
      leadingIcon: visibilityIconTex ?? undefined,
      padX: 1
    })
    this.hidePanelButtonContent = built.content
  }
}
