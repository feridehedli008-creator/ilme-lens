---
status: approved
---

# Design brief: Ilme

<!-- Written with the plan-lens template. Farid chose the idea: a virtual loom that teaches tying a carpet knot. Farid approved this brief on 28 December 2026, after the first build. Values marked (default) were proposed by the AI agent and accepted by Farid. -->

## The one spatial moment
You stand in front of a carpet loom, pinch the end of a piece of yarn and take it round two threads. You see the yarn go behind each thread, and then your own knot flies into the carpet. (default)

## Why it belongs on glasses
- Uses: draws in the world; shares your view. (default)
- Why it's better than the phone or laptop version: the hard part of a knot is what happens behind the threads. With glasses you can lean to the side and look, and your hand makes the same path as the yarn. (default)

## Product or overlay
- Type: product. The virtual loom is the experience.
- What the real version would sense: nothing.
- Stand-in for the preview: none needed.

## Where things live
- Where the user is looking during the main task: straight ahead, at the two big threads in the middle of the loom.
- Loom: stands about 112 cm in front of the user, a little below eye level, about 44 cm wide and 48 cm high (default)
- Two practice threads with yarn: 7 to 8 cm in front of the loom, much bigger than real ones so the path is easy to see (default)
- Words: one title and one short instruction, just above the loom (default)

## Hands and input
- Move the yarn: pinch the gold bead and drag. It only follows the correct path, so a wrong move does nothing.
- Cut: pinch the blade.
- Next knot in the row: pinch the gold frame.
- Press the row: pinch the comb and drag it down.
- Start again: "Weave again" button (UIKit).
- Everything works with one hand. The yarn end and the blade grow when aimed at.
- Voice: none.

## When things show
- Dots and step text: only for the first knot. The second knot is from memory: no dots, one reminder line. (default)
- Blade: shows when the knot is tied, hides after the cut.
- Comb and weft thread: show when a row is full, the comb hides when the row is pressed.
- If something needs attention out of view: nothing is placed out of view. Short sounds confirm each step.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. A user can tie one guided knot in five steps with one hand, and the knot lands in the carpet.
2. A second knot can be tied without the dots.
3. A wrong movement does not move the yarn along the path.
4. A full row can be tied and pressed down with the comb, twice, and the carpet is finished with 18 knots.
5. "Weave again" starts the lesson from the beginning.
6. The yarn end can be reached from where the user stands.

## Out of scope
- Real two-handed weaving, other knot types, choosing a pattern, saving a carpet, recognising a real loom.

## Risks and open questions
- Who it is for: people who are curious about how a carpet is made and have never tied a knot. (default) Farid asked the AI agent to word this.
- The first build was made before this brief was approved.
- Real weavers use both hands and are much faster. This Lens teaches the path of the yarn, not hand speed.
- No weaver has checked the lesson. The knot follows written sources (see README).
- Comfort, text size and real hand tracking can only be judged on real glasses.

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
