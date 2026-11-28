# Arts I Made: 2026 Collection

A static photography portfolio with a walk-through ring gallery written in plain WebGL. There are no dependencies and no build step.

## Publish to https://artsimade.github.io/fotog-memog
1. Create (or open) the repository `artsimade/fotog-memog` on GitHub.
2. Upload everything in this folder to the root of the `main` branch (`index.html`, `css/`, `js/`, `assets/`, plus `.nojekyll`).
3. In the repository, go to **Settings → Pages**, set **Source: Deploy from a branch** and **Branch: main / (root)**, then save.
4. After a minute the site is live at `https://artsimade.github.io/fotog-memog/`.

All paths are relative, so the site works from that sub-folder unchanged.

## Run locally
ES modules don't load from `file://`, so serve the folder:
`python3 -m http.server` and open http://localhost:8000

## Edit the collection
Titles, styles, cities and image sizes are in `js/works.js`. Each photo has three files in `assets/photos/`: `photo-NN.jpg` (1200px with the © ArtsIMade watermark, used in the viewer and index), `photo-NN-hi.jpg` (1024px, loaded when you walk up to a frame) and `photo-NN-tex.jpg` (512px, for the 3D room). No full-size originals or camera metadata (EXIF/GPS) are published. The room has 60 frames, so up to 60 photos each appear at least once.

## Notes
- DM Sans is bundled. Newsreader loads from Google Fonts and falls back to Georgia.
- If WebGL isn't available, the site opens on the Index view.
- The shortlist is stored in `localStorage` under `artsimade-2026-shortlist`.
