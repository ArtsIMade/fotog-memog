# DESIGN.md — Arts I Made · 2026 Collection

Direction: a quiet, warm gallery room. Cream plaster walls, honey wood frames, a pale floor and plum type. The 3D room is the hero; UI chrome stays thin and gets out of the way. The direction is taken from the gallery-portfolio.tiiny.co reference the client gave; no UXKIN library comparison was used.

## Color
| Token | Value | Role |
|---|---|---|
| `--cream` | `#fbf5ed` | Page background, fog colour, dialog surfaces |
| `--cream-2` | `#f4ebdf` | Hover fills, quiet panels |
| `--mat` | `#f6efe4` | Picture mats (3D and index) |
| `--plaster` | `#efe4d4` | Wall base tone (shader), viewer stage |
| `--plum` | `#4a2340` | All primary text, primary button fill (12.4:1 on cream) |
| `--plum-2` | `#7a5670` | Secondary text, captions (5.9:1 on cream) |
| `--honey` | `#b9824a` | Frame wood, saved-heart fill, accent rules |
| `--honey-deep` | `#8f5f2f` | Focus ring, wood shadow side |
| `--line` | `rgba(74,35,64,.14)` | Borders and dividers |
| `--danger` | `#9b2c2c` | Only for the WebGL error note |

No dark mode: the room is a daylight space by design.

## Typography
- Display: **Newsreader** (400, italic 400/500) for the hero, titles and dialog headings.
- UI/body: **DM Sans** (400/500/600), bundled locally as WOFF.
- Scale: 12 / 13 / 15 / 16 / 20 / 28 / 44 / clamp(64–148) px. Body 16px/1.55; captions 13px/1.5 at +0.08em uppercase tracking for labels.

## Spacing
4-based: 4, 8, 12, 16, 24, 32, 48, 64. Edge gutter `clamp(16px, 4vw, 56px)`. Index max width 1180px.

## Shape & depth
- Radius: 2px (frames, cards), 999px (pills, round buttons), 14px (dialogs).
- Shadow: `--shadow: 0 18px 50px -24px rgba(74,35,64,.35)` for floating panels only.

## Components
- **Prompt bar** (68px): brand + subheading, Gallery/Index segmented toggle, Selected work menu, About, Saved count.
- **Buttons**: primary (plum fill, cream text), secondary (outline line), quiet (text only). Hover = cream-2 fill; focus = 2px honey-deep ring with 2px offset; disabled = 45% opacity.
- **Heart toggle**: outline ♡ → honey-filled ♥, `aria-pressed`.
- **Focus card**: floating panel at the bottom of the room when a frame is focused.
- **Dialogs**: native `<dialog>` with plum 45% backdrop; viewer is full-screen.

## Imagery
Photographs are never cropped: frames, index cards and viewer all use contain-fit on a mat. Every display carries "Photograph by ArtsIMade". Icons are text glyphs (‹ › ♡ ×) in DM Sans, not emoji.
