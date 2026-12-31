# Hex a Day 2027 — Interactive Hexcrawl Map

A static web viewer for the **Hex a Day 2027** challenge (`16 × 23` flat-top hex grid, 368 hexes), backed live by a public Google Sheet.

## Repo Folder Structure

Place the unzipped `World Map Hex Tiles Pack` folders inside an `assets/` directory in your repo root:

```text
hex-a-day-2027/
├── index.html
├── styles.css
├── app.js
├── config.js
├── asset-manifest.js
├── fallback-data.js
├── README.md
└── assets/
    ├── Assets - 72 DPI (VTT)/
    │   ├── Hex - Base (blank).png
    │   ├── ...
    │   └── Extras/
    │       ├── Pins - Pin, yellow (large).png
    │       └── ...
    └── Assets - Extended -72 DPI (VTT)/
        ├── Fog of War 1.png
        ├── Fog of War 2.png
        ├── Fog of War 3.png
        ├── ...
        └── Extras/
            └── ...
```

## Setup

1. **Copy the tile pack** into `assets/` so that `assets/Assets - 72 DPI (VTT)/` and `assets/Assets - Extended -72 DPI (VTT)/` exist at those exact paths.
2. **Make your Google Sheet publicly viewable**:
   - Open your **Hex a Day 2027** Google Sheet.
   - Click **Share → General access → Anyone with the link (Viewer)**.
   - Your Sheet ID is already pre-configured in `config.js` (if you ever make a copy of the Sheet, just update `googleSheetId` in `config.js`).
3. **Run locally or deploy to GitHub Pages**:
   - Local preview: run `python -m http.server 8000` in the repo folder and open `http://localhost:8000`.
   - GitHub Pages: push the repo to GitHub and enable **Settings → Pages → Deploy from branch (`main` / root)**.

## Editing Hexes in Google Sheets

- Each hex has four visual layers: `Layer 0 (Base)`, `Layer 1`, `Layer 2`, and `Layer 3`.
- You only need to enter the **PNG filename** (e.g., `Hex - Forest, conifer (lush).png` or `Buildings - Tower (red).png`)—`asset-manifest.js` automatically resolves which subfolder it lives in and whether it is a full `224 × 194` hex tile or a centered `Extras` overlay.
- Leave any unused layer cell blank so nothing renders on that layer.
- To reveal a hex, replace `Layer 0 (Base)` with your terrain tile and clear `Fog of War X.png` from `Layer 1`.

## Credits & License

* **Hex tiles & map art:** [2-Minute Tabletop](https://2minutetabletop.com/product/world-map-hex-tiles/) ([CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)). Some river tiles have been modified to connect across hex edges.
* **Region names:** © 2025 Noisms Games, used under fair use.
* **Website code:** Gemini Helium.
* **All other material:** © 2026 Rosefinch Studio.
