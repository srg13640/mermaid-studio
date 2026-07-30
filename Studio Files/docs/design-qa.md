# Design QA — Welcome screen

**Source visual truth:** `/Users/sethgilleland/.codex/generated_images/019fb22a-f3c4-7dc0-b5d7-543d2e105721/exec-8fd7ace6-7b48-4565-93c4-38ef5151a55d.png`

**Implementation target:** `/Users/sethgilleland/Library/Mobile Documents/com~apple~CloudDocs/01_Active_Projects/Mermaid Studio/Studio Files/Mermaid Studio.html`

**Viewport and state:** Desktop target, 1440 × 1024; first-run welcome state.

**Implementation screenshot:** Not available. The Codex in-app browser rejected navigation to the local `file:` URL under its URL policy. No browser-rendered alternative was used.

## Findings

- [P1] Browser-rendered visual comparison is blocked.
  - Location: first-run welcome screen.
  - Evidence: the target image is available, but no implementation screenshot could be captured at the matching viewport.
  - Impact: typography, spacing, and responsive behavior cannot be claimed as visually verified.
  - Fix: open the built offline HTML in a browser that permits local-file navigation, capture the welcome state at 1440 × 1024, compare it directly with the source image, and record any P0/P1/P2 fixes here.

## Required fidelity surfaces

- Fonts and typography: implemented with the existing embedded Inter family; not browser-verified.
- Spacing and layout rhythm: implemented in `src/styles.css`; not browser-verified.
- Colors and visual tokens: uses the existing Mermaid Studio navy and cobalt tokens; not browser-verified.
- Image quality and asset fidelity: no new raster assets are used; existing Mermaid Studio mark is retained.
- Copy and content: welcome prompt, examples, template route, skip route, and offline reassurance are implemented; not browser-verified.

## Static verification

- `npm run build`: passed.
- `npm run verify`: passed, including the offline single-file and existing editor-contract checks.
- Core interaction paths implemented: a prompt creates a new blank diagram titled from that prompt; examples fill the prompt; template and existing-file routes use their existing controls; experienced users can reveal the editor.

## Comparison history

1. Blocked before first visual comparison: the required browser-rendered implementation screenshot could not be captured because local `file:` navigation was denied by browser policy.

**Final result:** blocked
