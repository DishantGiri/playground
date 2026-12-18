# Pixel Art Studio · Antigravity

Implement a focused upgrade to Pixel Art Studio in Bored?. Inspect `/play/pixel-art`, `ArcadeGameRenderer.tsx`, and `PixelArtStudio.tsx`. Use Draw & Guess as the responsiveness benchmark and leave it intact.

## Rules and entry path

- **Entry path**: `/play/pixel-art`.
- **Rules**: Paint crisp pixel sprites onto selectable canvas grids (`16×16`, `24×24`, `32×32`) using pencil, eraser, fill bucket, mirror symmetry, undo/redo, and PNG export.

## Motion and feel

1. **Zero-lag pointer painting & hover cell highlight**: Paint continuous interpolated cells along `pointermove` without React array re-cloning on every pixel; crisp hover reticle tracks the active brush cell.
2. **Bucket flood ripple & PNG export pulse**: Instant flood-fill update and clean toast feedback when exporting PNG or clearing with undo safety.

## Controls, sound and one-screen layout

- Fit palette, tools (`B` brush, `E` eraser, `F` fill), grid canvas, and undo/export bar inside one `100dvh` touch-safe frame (`touch-action: none` on canvas), backed by localStorage draft persistence.

## Edge cases and verification

- Test fast pointer drag across grid cells without skipped pixels, flood-fill on uniform color no-op without infinite recursion, and multi-step undo/redo after Clear.
