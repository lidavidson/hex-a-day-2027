// Hex a Day 2027 — Configuration
window.HEX_CONFIG = {
  // Your Google Sheet ID (already pre-filled with the sheet created for you)
  googleSheetId: "1n2GdO3toKRaYhGO1z1BnyWzH60IK5t0bxtu-OfOCEKo",

  // Exact tab name in Google Sheets containing the 368 hex rows
  sheetName: "Hexes",

  // Grid dimensions (16 columns x 23 rows = 368 hexes)
  cols: 16,
  rows: 23,

  // Tile geometry calibrated to World Map Hex Tiles Pack (224x194 flat-top PNGs)
  tileWidth: 224,
  tileHeight: 194,
  hexWidth: 116,
  hexHeight: 99,
  hexDx: 87,       // 3/4 of hexWidth
  hexDy: 99,       // vertical step per row
  faceCenterX: 111, // horizontal center of the hex face inside the 224x194 PNG
  faceCenterY: 96.5 // vertical center of the hex face inside the 224x194 PNG
};
