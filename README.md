# Hex a Day 2027 — Interactive Hexcrawl Map

An interactive web viewer for the **Hex a Day 2027** world-building challenge—a `16 × 23` flat-top hex grid (368 hexes) backed live by a public Google Sheet.

## What It Does

* **Live Google Sheet sync:** Reads directly from a public Google Sheet so you can update lore, regions, NPCs, dungeons, and map tiles without touching the code.
* **4-layer hex rendering:** Stacks base terrain, rivers, fog of war, pins, and extras per hex using `asset-manifest.js` to map PNG filenames to local assets.
* **Hover & pin inspector:** Hover over any hex to preview its coordinate, day number, region, description, dungeons, NPCs, and layer stack; click to pin it in the sidebar.
* **Search & filters:** Filter by written/unwritten hexes, Sunday landmarks, dungeons, or NPCs, or search by hex number, region, name, or keyword.
* **Pan, zoom & progress tracking:** Scroll to zoom, drag to pan, toggle coordinates, fit the map to screen, and track completion out of 365 days.

## Companion Google Sheet

The live data backing this map lives in the public **[Hex a Day 2027 Google Sheet](https://docs.google.com/spreadsheets/d/1n2GdO3toKRaYhGO1z1BnyWzH60IK5t0bxtu-OfOCEKo/edit?gid=0#gid=0)**.

* **Hexes:** One row per hex (`0101`–`1623`) with dates, Sunday flags, region assignments, lore fields, and four visual layer slots.
* **Assets:** Dropdown source list for all base tiles and overlay icons.
* **Summary:** High-level completion tracker for the 365-day challenge.

## Deploy Your Own Copy

1. **Fork or clone this repository.**
   The map art assets are already organized under `assets/Assets - 72 DPI (VTT)/` and `assets/Assets - Extended -72 DPI (VTT)/`. (If you prefer to download the original tile pack yourself, grab it from [2-Minute Tabletop](https://2minutetabletop.com/product/world-map-hex-tiles/).)
2. **Make a copy of the Google Sheet.**
   Open the [Hex a Day 2027 Google Sheet](https://docs.google.com/spreadsheets/d/1n2GdO3toKRaYhGO1z1BnyWzH60IK5t0bxtu-OfOCEKo/edit?gid=0#gid=0), select **File → Make a copy**, and set sharing to **Share → General access → Anyone with the link (Viewer)**.
3. **Point `config.js` at your Sheet.**
   Copy the spreadsheet ID from your new Sheet's URL (the string between `/d/` and `/edit`) and replace `googleSheetId` in `config.js`.
4. **Host or run locally.**
   * **GitHub Pages:** In your forked repo, go to **Settings → Pages → Deploy from branch (`main` / root)**.
   * **Local preview:** Run `python -m http.server 8000` (or `py -m http.server 8000` on Windows) from the repo folder and open `http://localhost:8000`.

## Editing Hexes & Adding Tiles

* **Visual layers:** Each hex supports four slots (`Layer 0 (Base)`, `Layer 1`, `Layer 2`, and `Layer 3`). Enter just the PNG filename (e.g., `Hex - Forest, conifer (lush).png` or `Pins - Pin, yellow (large).png`), or leave a cell blank for no layer.
* **Custom tiles:** To add a new PNG tile, place it inside the appropriate folder under `assets/`, add its entry to `asset-manifest.js` (with `"isExtra": false` for full `224 × 194` hex tiles or `true` for centered overlays), and append the filename to the **`Assets`** tab in your Sheet so it appears in the dropdown menus.
* **Offline fallback:** `fallback-data.js` holds a snapshot of the grid in case the Sheet is unreachable or offline.

## Repository Structure

```text
hex-a-day-2027/
├── index.html          # Page layout & inspector sidebar
├── styles.css          # Dark theme & hex/overlay positioning
├── app.js              # Sheet CSV sync, rendering, search & pan/zoom
├── config.js           # Google Sheet ID, tab name & hex geometry
├── asset-manifest.js   # Filename -> local asset path lookup
├── fallback-data.js    # Offline grid snapshot
├── README.md
└── assets/
    ├── Assets - 72 DPI (VTT)/
    │   └── Extras/
    └── Assets - Extended -72 DPI (VTT)/
        └── Extras/
```
## Credits & License

* **Hex tiles & map art:** [2-Minute Tabletop](https://2minutetabletop.com/product/world-map-hex-tiles/) ([CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)). Some river tiles have been modified to connect across hex edges.
* **Region names:** © 2025 Noisms Games, used under fair use.
* **Website code:** Gemini Helium.
* **All other material:** © 2026 Rosefinch Studio.
