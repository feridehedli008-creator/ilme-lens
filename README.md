# Ilme

A Lens for SPECS (Snap's AR glasses) that teaches one thing: how to tie a carpet knot. In Azerbaijani the knot is called *ilmə*.

A loom stands about one metre in front of you. You pinch the end of the yarn, take it behind the left thread, across the front, behind the right thread, and pull it down. You cut the yarn and your knot goes into the carpet. The second knot is from memory. After that one pinch ties each knot, and a comb presses the finished row.

![The yarn goes round the threads, seen from the side](devpost/images/side-view.png)

## Why glasses
The hard part of a knot is behind the threads. A flat picture hides it. Here you can lean to the side and see it, and your hand makes the same path as the yarn.

## Run it
1. Install Lens Studio 5.26 and open `ilme-lens.esproj`.
2. In the Preview panel choose a SPECS device and an Interactive scene.
3. A click works as a pinch. Hold and drag the gold bead along the dots.

No glasses, account or API key is needed for the preview.

## How it works
| File | Job |
|---|---|
| `Assets/Scripts/LoomLens.ts` | Builds the loom and runs the lesson: tie, cut, row, comb, finish |
| `Assets/Scripts/KnotPath.ts` | The path of the yarn in 3D. The yarn moves only forward along it |
| `Assets/Scripts/CarpetPattern.ts` | The 9 × 9 carpet design and its colours |
| `Assets/Scripts/MeshKit.ts` | Makes the 3D shapes in code |
| `Assets/Tests/` | Automatic tests |

All shapes are made in code. The four sounds were made with a small Python script. The carpet design is our own simple drawing, not a traditional pattern.

## Tests
Three LEAF tests ran in the Lens Studio preview on 28 December 2026, and all three passed:
- `full_lesson`: a simulated hand ties 18 knots, uses the comb twice, finishes the carpet and starts again.
- `wrong_way`: pulling the yarn straight down at the start does not tie the knot.
- `reach`: a simulated body with real arm lengths can point at the yarn end from the start position.

**Not tested:** real glasses, real hand tracking, and people who have never seen the Lens. No weaver has checked the lesson.

## About the knot
This is the symmetrical knot, also called the Turkish or Ghiordes knot. We used these sources:
- Path of the yarn: [Knotted-pile carpet, Wikipedia](https://en.wikipedia.org/wiki/Knotted-pile_carpet)
- Used in Azerbaijan: [Persian knot vs Turkish knot, Woven](https://www.woven.is/blog/persian-knot-vs-turkish-knot.htm)
- Weft thread and comb after each row: [Carpets iii, Encyclopaedia Iranica](https://iranicaonline.org/articles/carpets-iii)
- Azerbaijani carpet weaving is on the [UNESCO intangible heritage list](https://ich.unesco.org/en/RL/the-traditional-art-of-azerbaijani-carpet-weaving-in-the-republic-of-azerbaijan-00389)

## Tools and AI
Lens Studio 5.26, TypeScript, InteractionKit, UIKit, LEAF. The Lens was built with Claude Code, the CLAD plugin and the Lens Studio MCP. The AI agent wrote the code, the tests, the sounds script and this text. Farid Ahadli chose the idea. The plan is in [`devpost/design-brief.md`](devpost/design-brief.md).
