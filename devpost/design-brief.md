---
status: approved
---

# Design brief: BeatDeck AR

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
Standing in your studio or living room with your hands free, tapping floating 3D drum pads in mid-air to build a groove, while 3D visualizer bars pulse around the deck and a clean freestyle bar/BPM cue floats to the side.

## Why it belongs on glasses
- Uses: draws in the world (the beat deck lives at real physical scale in your room), leaves your body free (hands-free, head up, free to move and perform)
- Why it's better than the phone or laptop version: "On a phone you are hunched over a tiny glass screen; on glasses your head stays up, your body is free to move and perform, and the beat deck lives at real physical scale in your room."

## Product or overlay
- Type: product — the virtual deck, visualizer, and lyric board are the experience
- What the real version would sense: nothing
- Stand-in for the preview: none needed

## Where things live
- Where the user is looking during the main task: forward at the pad deck, arm's length away and slightly below eye level, so it never blocks the forward view
- MPC pad deck: floats at ~0.65 m (arm's length), slightly below eye level, tilted slightly toward the user, 45 cm wide x 30 cm tall
- Audio visualizer bar row: directly behind/above the deck, compact
- Freestyle lyric/cue panel: to the right of the deck, angled, stays inside the glasses' field of view

## Hands and input
- Drum pads: pinch-tap any of 8 color-coded 3D pads (Kick, Snare, Hi-Hat, Clap, Bass, Chop 1, Chop 2, FX) — triggers sound, a press-down animation, and a glow
- Loop: pinch a Loop/Play button to toggle a built-in boom-bap backing beat loop on or off
- Tempo/intensity: drag a spatial BPM/Volume slider
- Freestyle cues: pinch a "Next Bar / Cue" button to cycle freestyle prompts and hook cues
- Panel visibility: pinch a "Hide Panel" button to tuck the side panel away
- Targets are big and highlight when aimed at. (default)
- Voice: none — every action above has a pinch button or slider doing the same job

## When things show
- On launch: the deck spawns at arm's length with a subtle welcome cue that fades out after the first pad tap
- Freestyle lyric panel: starts open, toggles to minimized with one pinch button so only the pads and visualizer are visible when a clean view is wanted
- Visualizer bars: pulse in response to pad hits and the backing loop (default — reacts to active sound, idle otherwise)
- If something needs attention out of view: none — everything stays inside the field of view

## Done criteria
Each one can be checked in Lens Studio's preview.
1. Launching the preview shows the 3D BeatDeck anchored at arm's length, slightly below eye level, with 8 clearly labeled, color-coded pads.
2. Pinching/clicking any drum pad plays a distinct sound, triggers a visible press-down and glow animation, and pulses the 3D visualizer bars.
3. Pinching the Play/Stop Loop button starts and stops a rhythmic backing loop cleanly.
4. Pinching the Next Cue button on the side freestyle board advances to the next lyric/prompt card, and pinching Hide/Show collapses and restores the side panel.
5. Walking around the deck in the preview keeps it anchored stably in 3D space at real-world scale, without drifting or blocking the user's face.

## Out of scope
- Live microphone input, freestyle recording, or playback of the user's own voice
- Multiplayer or shared sessions
- Two-hand or custom gestures — all input is standard pinch and drag
- Saving or loading beat patterns across sessions

## Risks and open questions
- Real hand-tracking comfort for a repeated "drumming" session (fatigue, precision hitting 8 adjacent pads) can only be judged on real glasses, not the mouse-driven preview.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
