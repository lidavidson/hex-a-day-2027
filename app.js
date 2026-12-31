(() => {
  const CFG = window.HEX_CONFIG;
  const MANIFEST = window.ASSET_MANIFEST || {};
  const FALLBACK = window.FALLBACK_HEX_DATA || [];

  const FOG_TILES = [
    "Fog of War 1.png",
    "Fog of War 2.png",
    "Fog of War 3.png",
  ];

  const state = {
    hexes: new Map(), // hex_number -> data object
    pinnedHex: null,
    hoveredHex: null,
    filter: "all",
    search: "",
    scale: 1,
    tx: 0,
    ty: 0,
    isPanning: false,
    panMoved: false,
    panStartX: 0,
    panStartY: 0,
    stageWidth: 0,
    stageHeight: 0,
  };

  // DOM refs
  const viewport = document.getElementById("map-viewport");
  const stage = document.getElementById("map-stage");
  const tilesLayer = document.getElementById("hex-tiles-layer");
  const hitLayer = document.getElementById("hex-hit-layer");
  const statusBanner = document.getElementById("status-banner");
  const progressFill = document.getElementById("progress-fill");
  const progressText = document.getElementById("progress-text");
  const searchInput = document.getElementById("search-input");
  const toggleCoords = document.getElementById("toggle-coords");

  // Inspector refs
  const inspHexCode = document.getElementById("insp-hex-code");
  const inspDayBadge = document.getElementById("insp-day-badge");
  const inspSundayBadge = document.getElementById("insp-sunday-badge");
  const inspRegionWrap = document.getElementById("insp-region-wrap");
  const inspRegion = document.getElementById("insp-region");
  const btnUnpin = document.getElementById("btn-unpin");
  const inspEmpty = document.getElementById("insp-empty");
  const inspContent = document.getElementById("insp-content");
  const inspName = document.getElementById("insp-name");
  const inspUnwrittenNotice = document.getElementById("insp-unwritten-notice");
  const secDescription = document.getElementById("sec-description");
  const inspDescription = document.getElementById("insp-description");
  const secDungeons = document.getElementById("sec-dungeons");
  const inspDungeons = document.getElementById("insp-dungeons");
  const secNpcs = document.getElementById("sec-npcs");
  const inspNpcs = document.getElementById("insp-npcs");
  const inspPlannedDate = document.getElementById("insp-planned-date");
  const inspDateCreated = document.getElementById("insp-date-created");
  const inspLayers = document.getElementById("insp-layers");

  // RFC-4180 CSV parser (handles quoted commas and newlines inside cells)
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(field);
          field = "";
        } else if (ch === "\r") {
          // skip CR
        } else if (ch === "\n") {
          row.push(field);
          rows.push(row);
          row = [];
          field = "";
        } else {
          field += ch;
        }
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  function normalizeHeader(h) {
    return String(h || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");
  }

  function padHexNumber(val) {
    const digits = String(val || "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.padStart(4, "0");
  }

  function parseSheetRows(csvText) {
    const table = parseCSV(csvText);
    if (table.length < 2) return [];
    const headers = table[0].map(normalizeHeader);
    const colIdx = (aliases) => {
      for (const a of aliases) {
        const idx = headers.indexOf(a);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const idxHex = colIdx(["hex_number", "hex", "hex_id"]);
    const idxDay = colIdx(["day", "day_number"]);
    const idxPlanned = colIdx(["planned_date", "date"]);
    const idxSunday = colIdx(["is_sunday", "sunday"]);
    const idxName = colIdx(["name", "title"]);
    const idxDesc = colIdx(["description", "notes"]);
    const idxDungeons = colIdx(["dungeon_s_in_hex", "dungeon_s", "dungeons", "dungeon"]);
    const idxNpcs = colIdx(["npc_s_mentioned_in_hex", "npc_s", "npcs", "npc"]);
    const idxCreated = colIdx(["date_created", "created"]);
    const idxRegion = colIdx(["region", "area", "zone"]);
    const idxFog = colIdx(["fog_of_war", "fog", "fow"]);
    const idxL0 = colIdx(["layer_0_base_", "layer_0_base", "layer_0", "base_tile", "layer0"]);
    const idxL1 = colIdx(["layer_1", "layer1"]);
    const idxL2 = colIdx(["layer_2", "layer2"]);
    const idxL3 = colIdx(["layer_3", "layer3"]);
    const idxFog = colIdx(["fog_of_war", "fog", "fow"]);

    const get = (r, i) => (i >= 0 && i < r.length ? r[i].trim() : "");
    const out = [];

    for (let r = 1; r < table.length; r++) {
      const row = table[r];
      const hexNum = padHexNumber(get(row, idxHex));
      if (!hexNum) continue;
      const sunVal = get(row, idxSunday).toLowerCase();
      out.push({
        hex_number: hexNum,
        day: get(row, idxDay),
        planned_date: get(row, idxPlanned),
        is_sunday: sunVal === "true" || sunVal === "yes" || sunVal === "1",
        name: get(row, idxName),
        description: get(row, idxDesc),
        dungeons: get(row, idxDungeons),
        npcs: get(row, idxNpcs),
        date_created: get(row, idxCreated),
        region: get(row, idxRegion),
        layer0: get(row, idxL0) || "Hex - Base (blank).png",
        layer1: get(row, idxL1),
        layer2: get(row, idxL2),
        layer3: get(row, idxL3),
        fog_of_war: fogVal === "true" || fogVal === "yes" || fogVal === "1",
      });
    }
    return out;
  }

  function resolveAsset(value) {
    const clean = String(value || "").trim();
    if (!clean) return null;

    // Direct match in manifest (filename with or without .png)
    if (MANIFEST[clean]) return MANIFEST[clean];
    if (MANIFEST[clean + ".png"]) return MANIFEST[clean + ".png"];

    // Case-insensitive lookup
    const lower = clean.toLowerCase();
    for (const key of Object.keys(MANIFEST)) {
      if (key.toLowerCase() === lower || key.toLowerCase() === lower + ".png") {
        return MANIFEST[key];
      }
    }

    // Fallback: treat as explicit relative path or URL
    return {
      path: clean.startsWith("http") || clean.startsWith("assets/") ? clean : "assets/" + clean,
      isExtra: clean.toLowerCase().includes("extras/"),
    };
  }

  function hexPosition(col, row) {
    // 1-based col (1..16), row (1..23)
    // Odd columns (1, 3, 5...) unshifted; even columns (2, 4, 6...) shifted down by hexDy / 2
    const x = (col - 1) * CFG.hexDx;
    const y = (row - 1) * CFG.hexDy + (col % 2 === 0 ? CFG.hexDy / 2 : 0);
    return { x, y };
  }

  function hexPolygonPoints(x, y) {
    // Flat-top hexagon centered at (x + faceCenterX, y + faceCenterY)
    const cx = x + CFG.faceCenterX;
    const cy = y + CFG.faceCenterY;
    const rx = CFG.hexWidth / 2;   // 58
    const ry = CFG.hexHeight / 2;  // 49.5
    const halfFlat = rx / 2;       // 29
    const pts = [
      [cx - halfFlat, cy - ry],
      [cx + halfFlat, cy - ry],
      [cx + rx, cy],
      [cx + halfFlat, cy + ry],
      [cx - halfFlat, cy + ry],
      [cx - rx, cy],
    ];
    return pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  }

  function isWritten(h) {
    return Boolean(h.name || h.description || h.date_created);
  }

  function splitList(str) {
    if (!str) return [];
    return str
      .split(/[;,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function renderMap() {
    tilesLayer.innerHTML = "";
    hitLayer.innerHTML = "";

    const totalW = (CFG.cols - 1) * CFG.hexDx + CFG.tileWidth;
    const totalH = (CFG.rows - 1) * CFG.hexDy + CFG.hexDy / 2 + CFG.tileHeight;
    state.stageWidth = totalW;
    state.stageHeight = totalH;

    stage.style.width = `${totalW}px`;
    stage.style.height = `${totalH}px`;
    hitLayer.setAttribute("width", totalW);
    hitLayer.setAttribute("height", totalH);
    hitLayer.setAttribute("viewBox", `0 0 ${totalW} ${totalH}`);

    // Build list of hexes sorted by y ascending (2.5D painter's algorithm!)
    const ordered = [];
    for (let col = 1; col <= CFG.cols; col++) {
      for (let row = 1; row <= CFG.rows; row++) {
        const hexNum = String(col).padStart(2, "0") + String(row).padStart(2, "0");
        const data = state.hexes.get(hexNum) || {
          hex_number: hexNum,
          day: "",
          planned_date: "",
          is_sunday: false,
          name: "",
          description: "",
          dungeons: "",
          npcs: "",
          date_created: "",
          layer0: "Hex - Base (blank).png",
          layer1: "",
          layer2: "",
          layer3: "",
        };
        const pos = hexPosition(col, row);
        ordered.push({ col, row, hexNum, data, ...pos });
      }
    }

    // Sort top-to-bottom so lower hexes overlap upper hexes cleanly
    ordered.sort((a, b) => a.y - b.y || a.x - b.x);

    const svgNS = "http://www.w3.org/2000/svg";
    let writtenCount = 0;

    for (const item of ordered) {
      if (isWritten(item.data)) writtenCount++;

      // 1. Tile container with 2.5D z-index based on screen Y
      const tileEl = document.createElement("div");
      tileEl.className = "hex-tile";
      tileEl.dataset.hex = item.hexNum;
      tileEl.style.left = `${item.x}px`;
      tileEl.style.top = `${item.y}px`;
      tileEl.style.zIndex = String(Math.round(item.y * 10));

      const layers = [item.data.layer0, item.data.layer1, item.data.layer2, item.data.layer3];
      if (item.data.fog_of_war) {
        const randomFog = FOG_TILES[Math.floor(Math.random() * FOG_TILES.length)];
        layers.push(randomFog);
      }
      layers.forEach((layerVal) => {
        const asset = resolveAsset(layerVal);
        if (!asset) return;
        const img = document.createElement("img");
        img.src = encodeURI(asset.path);
        img.alt = "";
        img.loading = "lazy";
        if (asset.isExtra) {
          img.className = "layer-extra";
          if (asset.path.toLowerCase().includes("pins - ")) {
            img.classList.add("is-pin");
          }
        } else {
          img.className = "layer-tile";
        }
        tileEl.appendChild(img);
      });

      tilesLayer.appendChild(tileEl);

      // 2. Exact SVG polygon for hit-testing & highlights
      const poly = document.createElementNS(svgNS, "polygon");
      poly.setAttribute("points", hexPolygonPoints(item.x, item.y));
      poly.setAttribute("class", "hex-poly");
      poly.dataset.hex = item.hexNum;

      poly.addEventListener("mouseenter", () => {
        state.hoveredHex = item.hexNum;
        if (!state.pinnedHex) {
          renderInspector(item.hexNum);
        }
      });

      poly.addEventListener("mouseleave", () => {
        if (state.hoveredHex === item.hexNum) {
          state.hoveredHex = null;
          if (!state.pinnedHex) {
            renderInspector(null);
          }
        }
      });

      poly.addEventListener("click", (e) => {
        if (state.panMoved) return;
        e.stopPropagation();
        if (state.pinnedHex === item.hexNum) {
          setPinnedHex(null);
        } else {
          setPinnedHex(item.hexNum);
        }
      });

      hitLayer.appendChild(poly);

      // 3. Coordinate label
      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", (item.x + CFG.faceCenterX).toFixed(1));
      label.setAttribute("y", (item.y + CFG.faceCenterY + 34).toFixed(1));
      label.setAttribute("class", "hex-coord-label");
      label.textContent = item.hexNum;
      hitLayer.appendChild(label);
    }

    // Update progress bar
    const pct = Math.min(100, (writtenCount / 365) * 100);
    progressFill.style.width = `${pct.toFixed(1)}%`;
    progressText.textContent = `${writtenCount} / 365`;

    applyFilterAndSearch();
    if (state.pinnedHex) {
      renderInspector(state.pinnedHex);
    }
  }

  function setPinnedHex(hexNum) {
    state.pinnedHex = hexNum;
    document.querySelectorAll(".hex-poly.pinned").forEach((el) => el.classList.remove("pinned"));
    if (hexNum) {
      const poly = hitLayer.querySelector(`.hex-poly[data-hex="${hexNum}"]`);
      if (poly) poly.classList.add("pinned");
      btnUnpin.classList.remove("hidden");
      renderInspector(hexNum);
    } else {
      btnUnpin.classList.add("hidden");
      renderInspector(state.hoveredHex);
    }
  }

  function renderInspector(hexNum) {
    if (!hexNum || !state.hexes.has(hexNum)) {
      inspHexCode.textContent = "—";
      inspDayBadge.textContent = "";
      inspSundayBadge.classList.add("hidden");
      inspRegionWrap.classList.add("hidden");
      inspEmpty.classList.remove("hidden");
      inspContent.classList.add("hidden");
      return;
    }

    const h = state.hexes.get(hexNum);
    inspHexCode.textContent = `Hex ${h.hex_number}`;
    inspDayBadge.textContent = h.day ? `Day ${h.day}` : "Bonus Hex";
    inspSundayBadge.classList.toggle("hidden", !h.is_sunday);
    if (h.region) {
      inspRegion.textContent = h.region;
      inspRegionWrap.classList.remove("hidden");
    } else {
      inspRegionWrap.classList.add("hidden");
    }

    inspEmpty.classList.add("hidden");
    inspContent.classList.remove("hidden");

    const written = isWritten(h);
    inspName.textContent = h.name || (written ? "Unnamed Hex" : "Uncharted Territory");
    inspUnwrittenNotice.classList.toggle("hidden", written);

    if (h.description) {
      secDescription.classList.remove("hidden");
      inspDescription.textContent = h.description;
    } else {
      secDescription.classList.add("hidden");
    }

    const dungeons = splitList(h.dungeons);
    if (dungeons.length) {
      secDungeons.classList.remove("hidden");
      inspDungeons.innerHTML = dungeons.map((d) => `<li>${escapeHtml(d)}</li>`).join("");
    } else {
      secDungeons.classList.add("hidden");
    }

    const npcs = splitList(h.npcs);
    if (npcs.length) {
      secNpcs.classList.remove("hidden");
      inspNpcs.innerHTML = npcs.map((n) => `<li>${escapeHtml(n)}</li>`).join("");
    } else {
      secNpcs.classList.add("hidden");
    }

    inspPlannedDate.textContent = h.planned_date || "—";
    inspDateCreated.textContent = h.date_created || "Not yet created";

    inspLayers.innerHTML = [
      ["Layer 0", h.layer0],
      ["Layer 1", h.layer1],
      ["Layer 2", h.layer2],
      ["Layer 3", h.layer3],
      ["Fog of War", h.fog_of_war ? "TRUE (random tile)" : "FALSE"],
    ]
      .map(([k, v]) => `<dt>${k}</dt><dd>${escapeHtml(v || "(empty)")}</dd>`)
      .join("");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function applyFilterAndSearch() {
    const q = state.search.trim().toLowerCase();
    const f = state.filter;
    const isFiltering = f !== "all" || q.length > 0;

    for (const [hexNum, h] of state.hexes.entries()) {
      let match = true;
      if (f === "written") match = isWritten(h);
      else if (f === "unwritten") match = !isWritten(h);
      else if (f === "sunday") match = Boolean(h.is_sunday);
      else if (f === "dungeons") match = Boolean(h.dungeons);
      else if (f === "npcs") match = Boolean(h.npcs);

      if (match && q) {
        const hay = `${h.hex_number} ${h.day} ${h.region || ""} ${h.name} ${h.description} ${h.dungeons} ${h.npcs}`.toLowerCase();
        match = hay.includes(q);
      }

      const tile = tilesLayer.querySelector(`.hex-tile[data-hex="${hexNum}"]`);
      const poly = hitLayer.querySelector(`.hex-poly[data-hex="${hexNum}"]`);
      if (tile) tile.classList.toggle("dimmed", isFiltering && !match);
      if (poly) poly.classList.toggle("matched", isFiltering && match);
    }
  }

  // Pan & Zoom
  function updateTransform() {
    stage.style.transform = `translate(${state.tx}px, ${state.ty}px) scale(${state.scale})`;
  }

  function fitMap() {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height || !state.stageWidth) return;
    const pad = 28;
    const sx = (rect.width - pad * 2) / state.stageWidth;
    const sy = (rect.height - pad * 2) / state.stageHeight;
    state.scale = Math.min(sx, sy, 1);
    state.tx = (rect.width - state.stageWidth * state.scale) / 2;
    state.ty = (rect.height - state.stageHeight * state.scale) / 2;
    updateTransform();
  }

  function zoomAt(factor, clientX, clientY) {
    const rect = viewport.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const nextScale = Math.min(2.6, Math.max(0.22, state.scale * factor));
    const ratio = nextScale / state.scale;
    state.tx = px - (px - state.tx) * ratio;
    state.ty = py - (py - state.ty) * ratio;
    state.scale = nextScale;
    updateTransform();
  }

  viewport.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    zoomAt(factor, e.clientX, e.clientY);
  }, { passive: false });

  viewport.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    state.isPanning = true;
    state.panMoved = false;
    state.panStartX = e.clientX - state.tx;
    state.panStartY = e.clientY - state.ty;
    viewport.classList.add("panning");
  });

  window.addEventListener("pointermove", (e) => {
    if (!state.isPanning) return;
    const nextTx = e.clientX - state.panStartX;
    const nextTy = e.clientY - state.panStartY;
    if (Math.hypot(nextTx - state.tx, nextTy - state.ty) > 4) {
      state.panMoved = true;
    }
    state.tx = nextTx;
    state.ty = nextTy;
    updateTransform();
  });

  window.addEventListener("pointerup", () => {
    state.isPanning = false;
    viewport.classList.remove("panning");
    setTimeout(() => { state.panMoved = false; }, 0);
  });

  // UI Event Listeners
  document.getElementById("btn-zoom-in").addEventListener("click", () => {
    const r = viewport.getBoundingClientRect();
    zoomAt(1.25, r.left + r.width / 2, r.top + r.height / 2);
  });
  document.getElementById("btn-zoom-out").addEventListener("click", () => {
    const r = viewport.getBoundingClientRect();
    zoomAt(0.8, r.left + r.width / 2, r.top + r.height / 2);
  });
  document.getElementById("btn-zoom-reset").addEventListener("click", fitMap);
  document.getElementById("btn-refresh").addEventListener("click", loadData);
  btnUnpin.addEventListener("click", () => setPinnedHex(null));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.pinnedHex) setPinnedHex(null);
  });

  toggleCoords.addEventListener("change", () => {
    hitLayer.classList.toggle("hide-coords", !toggleCoords.checked);
  });

  searchInput.addEventListener("input", () => {
    state.search = searchInput.value;
    applyFilterAndSearch();
  });

  document.querySelectorAll(".pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.filter = btn.dataset.filter;
      applyFilterAndSearch();
    });
  });

  function showBanner(msg) {
    if (!msg) {
      statusBanner.classList.add("hidden");
      return;
    }
    statusBanner.textContent = msg;
    statusBanner.classList.remove("hidden");
  }

  async function loadData() {
    showBanner("Syncing with Google Sheets...");
    const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(CFG.googleSheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(CFG.sheetName)}&_=${Date.now()}`;

    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      if (text.trim().startsWith("<!DOCTYPE") || text.trim().startsWith("<html")) {
        throw new Error("Sheet is not publicly viewable yet");
      }
      const parsed = parseSheetRows(text);
      if (!parsed.length) throw new Error("No hex rows found in sheet");

      state.hexes.clear();
      for (const h of parsed) state.hexes.set(h.hex_number, h);
      showBanner("");
      renderMap();
    } catch (err) {
      console.warn("Falling back to local grid data:", err);
      state.hexes.clear();
      for (const h of FALLBACK) state.hexes.set(h.hex_number, h);
      showBanner("Showing default offline grid — to sync live data, set your Google Sheet sharing to 'Anyone with the link → Viewer' and click ↻ Sync.");
      renderMap();
    }
  }

  // Initial load
  loadData().then(fitMap);
  window.addEventListener("resize", fitMap);
})();
