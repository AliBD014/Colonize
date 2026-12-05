/* ==========================================================================
   COLONIZE — PHASE 4 FULL ENGINE (PART 1A — OFFICIAL SPIRAL TOKENS)
   ========================================================================== */

const HEX_RADIUS = 50;
const HEX_W = Math.sqrt(3) * HEX_RADIUS;
const HEX_H = 2 * HEX_RADIUS;
const BOARD_PADDING = 52;

const RESOURCE_TYPES = new Array("wood", "brick", "sheep", "wheat", "ore");
const RESOURCE_ICONS = { wood: "🌲", brick: "🧱", sheep: "🐑", wheat: "🌾", ore: "⛰️" };

const TERRAIN_DECK = new Array({ type: "wood", label: "Wood", icon: "🌲" }, { type: "wood", label: "Wood", icon: "🌲" }, { type: "wood", label: "Wood", icon: "🌲" }, { type: "wood", label: "Wood", icon: "🌲" }, { type: "brick", label: "Brick", icon: "🧱" }, { type: "brick", label: "Brick", icon: "🧱" }, { type: "brick", label: "Brick", icon: "🧱" }, { type: "sheep", label: "Sheep", icon: "🐑" }, { type: "sheep", label: "Sheep", icon: "🐑" }, { type: "sheep", label: "Sheep", icon: "🐑" }, { type: "sheep", label: "Sheep", icon: "🐑" }, { type: "wheat", label: "Wheat", icon: "🌾" }, { type: "wheat", label: "Wheat", icon: "🌾" }, { type: "wheat", label: "Wheat", icon: "🌾" }, { type: "wheat", label: "Wheat", icon: "🌾" }, { type: "ore", label: "Ore", icon: "⛰️" }, { type: "ore", label: "Ore", icon: "⛰️" }, { type: "ore", label: "Ore", icon: "⛰️" }, { type: "desert", label: "Desert", icon: "🏜️" });

const HARBOR_DECK = new Array({ type: "generic", ratio: 3, icon: "⚓", label: "3:1" }, { type: "generic", ratio: 3, icon: "⚓", label: "3:1" }, { type: "generic", ratio: 3, icon: "⚓", label: "3:1" }, { type: "generic", ratio: 3, icon: "⚓", label: "3:1" }, { type: "wood", ratio: 2, icon: "🌲", label: "2:1" }, { type: "brick", ratio: 2, icon: "🧱", label: "2:1" }, { type: "sheep", ratio: 2, icon: "🐑", label: "2:1" }, { type: "wheat", ratio: 2, icon: "🌾", label: "2:1" }, { type: "ore", ratio: 2, icon: "⛰️", label: "2:1" });

const OFFICIAL_SPIRAL_TOKENS = new Array({ letter: "A", num: 5 }, { letter: "B", num: 2 }, { letter: "C", num: 6 }, { letter: "D", num: 3 }, { letter: "E", num: 8 }, { letter: "F", num: 10 }, { letter: "G", num: 9 }, { letter: "H", num: 12 }, { letter: "I", num: 11 }, { letter: "J", num: 4 }, { letter: "K", num: 8 }, { letter: "L", num: 10 }, { letter: "M", num: 9 }, { letter: "N", num: 4 }, { letter: "O", num: 5 }, { letter: "P", num: 6 }, { letter: "Q", num: 3 }, { letter: "R", num: 11 });

const SPIRAL_TILE_INDICES = new Array(0, 3, 7, 12, 16, 17, 18, 15, 11, 6, 2, 1, 4, 8, 13, 14, 10, 5, 9);

const ROW_SIZES = new Array(3, 4, 5, 4, 3);
const PROBABILITY_DOTS = {
  2: "•",
  3: "••",
  4: "•••",
  5: "••••",
  6: "•••••",
  8: "•••••",
  9: "••••",
  10: "•••",
  11: "••",
  12: "•",
};

const BUILD_COSTS = {
  road: { wood: 1, brick: 1 },
  settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1 },
  city: { wheat: 2, ore: 3 },
  dev: { sheep: 1, wheat: 1, ore: 1 },
};

const SETUP_ORDER = new Array(1, 2, 3, 4, 4, 3, 2, 1);

function createDevDeck() {
  const deck = new Array();
  for (let i = 0; i < 14; i++) deck.push({ type: "knight", name: "Knight", desc: "Move the Robber and steal 1 card." });
  for (let i = 0; i < 5; i++) deck.push({ type: "vp", name: "Victory Point", desc: "+1 Victory Point immediately." });
  for (let i = 0; i < 2; i++) deck.push({ type: "road_building", name: "Road Building", desc: "Build 2 free Roads immediately." });
  for (let i = 0; i < 2; i++) deck.push({ type: "year_of_plenty", name: "Year of Plenty", desc: "Take any 2 resources from the bank." });
  for (let i = 0; i < 2; i++) deck.push({ type: "monopoly", name: "Monopoly", desc: "Claim all cards of 1 resource type from opponents." });
  return shuffleArray(deck);
}

function createPlayer(id, name, isAI = false) {
  return {
    id,
    name,
    isAI,
    baseVp: 0,
    knightsPlayed: 0,
    longestRoadLen: 0,
    res: { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 },
    devCards: new Array(),
  };
}
/* ==========================================================================
   COLONIZE — PHASE 4 FULL ENGINE (PART 1B — STATE & SPIRAL GEOMETRY)
   ========================================================================== */

const state = {
  phase: "LOBBY",
  setupStep: 0,
  lastSetupVertexId: null,
  currentPlayer: 1,
  buildMode: null,
  freeRoadsRemaining: 0,
  devPlayedThisTurn: false,
  longestRoadOwner: null,
  largestArmyOwner: null,
  devDeck: new Array(),
  players: {
    1: createPlayer(1, "P1 (Red)", false),
    2: createPlayer(2, "P2 (Blue)", true),
    3: createPlayer(3, "P3 (Orange)", true),
    4: createPlayer(4, "P4 (White)", true),
  },
  hexes: new Array(),
  vertices: new Array(),
  edges: new Array(),
  harbors: new Array(),
};

const boardCanvas = document.getElementById("board-canvas");
const phaseBadge = document.getElementById("phase-badge");
const statusLog = document.getElementById("status-log");
const die1El = document.getElementById("die-1");
const die2El = document.getElementById("die-2");
const rollTotalEl = document.getElementById("roll-total");
const rollBtn = document.getElementById("roll-btn");
const endTurnBtn = document.getElementById("end-turn-btn");
const btnRoad = document.getElementById("btn-build-road");
const btnSettlement = document.getElementById("btn-build-settlement");
const btnCity = document.getElementById("btn-build-city");
const btnBuyDev = document.getElementById("btn-buy-dev");
const btnOpenDev = document.getElementById("btn-open-dev");
const btnOpenTrade = document.getElementById("btn-open-trade");
const btnPlayerTrade = document.getElementById("btn-player-trade");
const modalBackdrop = document.getElementById("modal-backdrop");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalClose = document.getElementById("modal-close");

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function initBoardGeometry() {
  state.devDeck = createDevDeck();
  const shuffledTerrains = shuffleArray(TERRAIN_DECK);

  const canvasW = Math.ceil(5 * HEX_W + BOARD_PADDING * 2);
  const canvasH = Math.ceil(HEX_H + 4 * (HEX_H * 0.75) + BOARD_PADDING * 2);
  boardCanvas.style.width = `${canvasW}px`;
  boardCanvas.style.height = `${canvasH}px`;

  const vertexMap = new Map();
  const edgeMap = new Map();

  function getOrCreateVertex(x, y, hexId) {
    const key = `${Math.round(x)}_${Math.round(y)}`;
    if (!vertexMap.has(key)) {
      vertexMap.set(key, {
        id: vertexMap.size,
        x,
        y,
        owner: null,
        building: null,
        harbor: null,
        adjacentHexIds: new Array(),
        adjacentVertexIds: new Array(),
        adjacentEdgeIds: new Array(),
      });
    }
    const v = vertexMap.get(key);
    if (!v.adjacentHexIds.includes(hexId)) v.adjacentHexIds.push(hexId);
    return v;
  }

  function getOrCreateEdge(v1, v2) {
    const minId = Math.min(v1.id, v2.id);
    const maxId = Math.max(v1.id, v2.id);
    const key = `${minId}_${maxId}`;
    if (!edgeMap.has(key)) {
      const edge = { id: edgeMap.size, v1Id: minId, v2Id: maxId, owner: null, hexCount: 0 };
      edgeMap.set(key, edge);
      if (!v1.adjacentVertexIds.includes(v2.id)) v1.adjacentVertexIds.push(v2.id);
      if (!v2.adjacentVertexIds.includes(v1.id)) v2.adjacentVertexIds.push(v1.id);
      v1.adjacentEdgeIds.push(edge.id);
      v2.adjacentEdgeIds.push(edge.id);
    }
    const e = edgeMap.get(key);
    e.hexCount += 1;
    return e;
  }

  let tileIdx = 0;

  ROW_SIZES.forEach((count, rowIdx) => {
    const rowWidth = count * HEX_W;
    const startX = (canvasW - rowWidth) / 2 + HEX_W / 2;
    const centerY = BOARD_PADDING + HEX_RADIUS + rowIdx * (HEX_H * 0.75);

    for (let col = 0; col < count; col++) {
      const centerX = startX + col * HEX_W;
      const terrain = shuffledTerrains[tileIdx];
      const isDesert = terrain.type === "desert";

      const hexObj = {
        id: tileIdx,
        cx: centerX,
        cy: centerY,
        type: terrain.type,
        label: terrain.label,
        icon: terrain.icon,
        number: null,
        letter: null,
        hasRobber: isDesert,
      };
      state.hexes.push(hexObj);

      const hexVertices = new Array();
      for (let i = 0; i < 6; i++) {
        const angleRad = ((60 * i - 90) * Math.PI) / 180;
        hexVertices.push(getOrCreateVertex(centerX + HEX_RADIUS * Math.cos(angleRad), centerY + HEX_RADIUS * Math.sin(angleRad), hexObj.id));
      }

      for (let i = 0; i < 6; i++) {
        getOrCreateEdge(hexVertices[i], hexVertices[(i + 1) % 6]);
      }
      tileIdx++;
    }
  });

  // Assign official Catan A-R spiral numbers, skipping the Desert tile
  let tokenCursor = 0;
  SPIRAL_TILE_INDICES.forEach((hexId) => {
    const hex = state.hexes[hexId];
    if (hex.type !== "desert" && tokenCursor < OFFICIAL_SPIRAL_TOKENS.length) {
      hex.number = OFFICIAL_SPIRAL_TOKENS[tokenCursor].num;
      hex.letter = OFFICIAL_SPIRAL_TOKENS[tokenCursor].letter;
      tokenCursor++;
    }
  });

  state.vertices = Array.from(vertexMap.values());
  state.edges = Array.from(edgeMap.values());

  // Place 9 Coastal Harbors along the outer perimeter edges
  const boardCenterX = canvasW / 2;
  const boardCenterY = canvasH / 2;
  const coastalEdges = state.edges.filter((e) => e.hexCount === 1);
  coastalEdges.sort((a, b) => {
    const maX = (state.vertices[a.v1Id].x + state.vertices[a.v2Id].x) / 2 - boardCenterX;
    const maY = (state.vertices[a.v1Id].y + state.vertices[a.v2Id].y) / 2 - boardCenterY;
    const mbX = (state.vertices[b.v1Id].x + state.vertices[b.v2Id].x) / 2 - boardCenterX;
    const mbY = (state.vertices[b.v1Id].y + state.vertices[b.v2Id].y) / 2 - boardCenterY;
    return Math.atan2(maY, maX) - Math.atan2(mbY, mbX);
  });

  const shuffledHarbors = shuffleArray(HARBOR_DECK);
  const step = Math.floor(coastalEdges.length / 9);
  for (let i = 0; i < 9; i++) {
    const edge = coastalEdges[(i * step) % coastalEdges.length];
    const v1 = state.vertices[edge.v1Id];
    const v2 = state.vertices[edge.v2Id];
    const midX = (v1.x + v2.x) / 2;
    const midY = (v1.y + v2.y) / 2;
    const angleOut = Math.atan2(midY - boardCenterY, midX - boardCenterX);
    const hx = midX + Math.cos(angleOut) * 32;
    const hy = midY + Math.sin(angleOut) * 32;

    const harborInfo = shuffledHarbors[i];
    state.harbors.push({ ...harborInfo, hx, hy, v1Id: v1.id, v2Id: v2.id });
    v1.harbor = harborInfo;
    v2.harbor = harborInfo;
  }
}

/* ==========================================================================
   COLONIZE — PHASE 4 FULL ENGINE (PART 2 OF 4)
   BOARD RENDERING (HARBORS, HEXES, EDGES, VERTICES) & RULE VALIDATORS
   ========================================================================== */

function renderBoard() {
  boardCanvas.innerHTML = "";

  // 1. Render 9 Coastal Harbors & Wooden Piers
  state.harbors.forEach((h) => {
    const v1 = state.vertices[h.v1Id];
    const v2 = state.vertices[h.v2Id];

    new Array(v1, v2).forEach((v) => {
      const dx = v.x - h.hx;
      const dy = v.y - h.hy;
      const dist = Math.hypot(dx, dy);
      const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      const pier = document.createElement("div");
      pier.className = "harbor-pier";
      pier.style.width = `${dist}px`;
      pier.style.left = `${h.hx}px`;
      pier.style.top = `${h.hy}px`;
      pier.style.transform = `rotate(${deg}deg)`;
      boardCanvas.appendChild(pier);
    });

    const badge = document.createElement("div");
    badge.className = "harbor-badge";
    badge.style.left = `${h.hx}px`;
    badge.style.top = `${h.hy}px`;
    badge.title = h.type === "generic" ? "3:1 Any Resource Harbor" : `2:1 ${h.type.toUpperCase()} Harbor`;
    badge.innerHTML = `<span class="harbor-icon">${h.icon}</span><span class="harbor-ratio">${h.label}</span>`;
    boardCanvas.appendChild(badge);
  });

  // 2. Render 19 Hexagons
  state.hexes.forEach((hex) => {
    const wrapper = document.createElement("div");
    wrapper.className = "hex-wrapper";
    wrapper.dataset.hexId = hex.id;
    wrapper.style.width = `${HEX_W}px`;
    wrapper.style.height = `${HEX_H}px`;
    wrapper.style.left = `${hex.cx - HEX_W / 2}px`;
    wrapper.style.top = `${hex.cy - HEX_H / 2}px`;

    const tile = document.createElement("div");
    tile.className = `hex-tile terrain-${hex.type}`;

    const icon = document.createElement("div");
    icon.className = "terrain-icon";
    icon.textContent = hex.icon;
    tile.appendChild(icon);

    if (!hex.hasRobber && hex.number !== null) {
      const token = document.createElement("div");
      token.className = "number-token";
      if (hex.number === 6 || hex.number === 8) token.classList.add("high-prob");
      token.innerHTML = `<span>${hex.number}</span><span class="prob-dots">${PROBABILITY_DOTS[hex.number]}</span>`;
      tile.appendChild(token);
    }

    if (hex.hasRobber) {
      const robber = document.createElement("div");
      robber.className = "robber-piece";
      robber.textContent = "♟";
      tile.appendChild(robber);
    }

    const label = document.createElement("div");
    label.className = "terrain-label";
    label.textContent = hex.label;
    tile.appendChild(label);

    if (state.phase === "MOVE_ROBBER" && !hex.hasRobber && !state.players[state.currentPlayer].isAI) {
      wrapper.classList.add("robber-target");
      wrapper.addEventListener("click", () => handleRobberMove(hex));
    }

    wrapper.appendChild(tile);
    boardCanvas.appendChild(wrapper);
  });

  // 3. Render 72 Edges (Roads)
  const isHumanTurn = !state.players[state.currentPlayer].isAI;
  state.edges.forEach((edge) => {
    const v1 = state.vertices[edge.v1Id];
    const v2 = state.vertices[edge.v2Id];
    const midX = (v1.x + v2.x) / 2;
    const midY = (v1.y + v2.y) / 2;
    const dx = v2.x - v1.x;
    const dy = v2.y - v1.y;
    const length = Math.hypot(dx, dy) - 14;
    const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

    const el = document.createElement("div");
    el.className = "edge-slot";
     el.dataset.edgeId = edge.id;
    el.style.width = `${length}px`;
    el.style.left = `${midX}px`;
    el.style.top = `${midY}px`;
    el.style.transform = `translate(-50%, -50%) rotate(${angleDeg}deg)`;

    if (edge.owner) {
      el.classList.add(`built-p${edge.owner}`);
    } else if (isHumanTurn && isValidEdgeSpot(edge)) {
      el.classList.add("valid-spot");
      el.addEventListener("click", () => handleEdgeClick(edge));
    }

    boardCanvas.appendChild(el);
  });

  // 4. Render 54 Vertices (Settlements & Cities)
  state.vertices.forEach((v) => {
    const el = document.createElement("div");
    el.className = "vertex-slot";
     el.className = "vertex-slot";
    el.style.left = `${v.x}px`;
    el.style.top = `${v.y}px`;

    if (v.building === "settlement") el.classList.add(`settlement-p${v.owner}`);
    else if (v.building === "city") el.classList.add(`city-p${v.owner}`);

    if (isHumanTurn && isValidVertexSpot(v)) {
      el.classList.add("valid-spot");
      el.addEventListener("click", () => handleVertexClick(v));
    }

    boardCanvas.appendChild(el);
  });
}

function isValidVertexSpot(v) {
  if (state.phase === "SETUP_SETTLEMENT") {
    if (v.owner !== null) return false;
    return v.adjacentVertexIds.every((adjId) => state.vertices[adjId].owner === null);
  }
  if (state.phase === "MAIN" && state.buildMode === "settlement") {
    if (v.owner !== null) return false;
    const obeysDistance = v.adjacentVertexIds.every((adjId) => state.vertices[adjId].owner === null);
    const connectedToRoad = v.adjacentEdgeIds.some((eId) => state.edges[eId].owner === state.currentPlayer);
    return obeysDistance && connectedToRoad;
  }
  if (state.phase === "MAIN" && state.buildMode === "city") {
    return v.owner === state.currentPlayer && v.building === "settlement";
  }
  return false;
}

function isValidEdgeSpot(edge) {
  if (edge.owner !== null) return false;
  if (state.phase === "SETUP_ROAD") {
    return edge.v1Id === state.lastSetupVertexId || edge.v2Id === state.lastSetupVertexId;
  }
  if (state.phase === "MAIN" && (state.buildMode === "road" || state.freeRoadsRemaining > 0)) {
    const pId = state.currentPlayer;
    const v1 = state.vertices[edge.v1Id];
    const v2 = state.vertices[edge.v2Id];
    if (v1.owner === pId || v2.owner === pId) return true;
    const v1Ok = v1.owner === null && v1.adjacentEdgeIds.some((eId) => state.edges[eId].owner === pId);
    const v2Ok = v2.owner === null && v2.adjacentEdgeIds.some((eId) => state.edges[eId].owner === pId);
    return v1Ok || v2Ok;
  }
  return false;
}

// Compute player's best exchange rate (4:1 default, 3:1 generic port, 2:1 resource port)
function getPlayerTradeRate(playerId, resourceType) {
  let rate = 4;
  state.vertices.forEach((v) => {
    if (v.owner === playerId && v.harbor) {
      if (v.harbor.type === "generic" && rate > 3) rate = 3;
      if (v.harbor.type === resourceType && rate > 2) rate = 2;
    }
  });
  return rate;
}

function computeLongestRoad(playerId) {
  const playerEdges = state.edges.filter((e) => e.owner === playerId);
  if (playerEdges.length === 0) return 0;

  let maxLen = 0;
  function dfs(vertexId, visitedEdgeIds) {
    if (visitedEdgeIds.size > maxLen) maxLen = visitedEdgeIds.size;
    const v = state.vertices[vertexId];
    if (v.owner !== null && v.owner !== playerId && visitedEdgeIds.size > 0) return;

    v.adjacentEdgeIds.forEach((eId) => {
      const edge = state.edges[eId];
      if (edge.owner === playerId && !visitedEdgeIds.has(eId)) {
        const nextV = edge.v1Id === vertexId ? edge.v2Id : edge.v1Id;
        visitedEdgeIds.add(eId);
        dfs(nextV, visitedEdgeIds);
        visitedEdgeIds.delete(eId);
      }
    });
  }

  playerEdges.forEach((e) => {
    dfs(e.v1Id, new Set(new Array(e.id)));
    dfs(e.v2Id, new Set(new Array(e.id)));
  });
  return maxLen;
}

function updateLongestRoadAward() {
  for (let id = 1; id <= 4; id++) {
    state.players[id].longestRoadLen = computeLongestRoad(id);
  }
  let bestOwner = state.longestRoadOwner;
  let bestLen = bestOwner ? state.players[bestOwner].longestRoadLen : 4;

  for (let id = 1; id <= 4; id++) {
    if (state.players[id].longestRoadLen >= 5 && state.players[id].longestRoadLen > bestLen) {
      bestLen = state.players[id].longestRoadLen;
      bestOwner = id;
    }
  }
  if (bestOwner && state.players[bestOwner].longestRoadLen < 5) bestOwner = null;
  state.longestRoadOwner = bestOwner;
}
/* ==========================================================================
   COLONIZE — PHASE 4 FULL ENGINE (PART 3A)
   VERTEX/EDGE HANDLERS, RESOURCE HELPERS & DICE ROLLS
   ========================================================================== */

function handleVertexClick(v) {
  const p = state.players[state.currentPlayer];

  if (state.phase === "SETUP_SETTLEMENT") {
    v.owner = p.id;
    v.building = "settlement";
    p.baseVp += 1;
    state.lastSetupVertexId = v.id;

    if (state.setupStep >= 4) {
      v.adjacentHexIds.forEach((hId) => {
        const hex = state.hexes[hId];
        if (hex.type !== "desert") p.res[hex.type] += 1;
      });
    }

    state.phase = "SETUP_ROAD";
    statusLog.textContent = `${p.name}: Place a connecting Road next to your Settlement.`;
  } else if (state.phase === "MAIN" && state.buildMode === "settlement") {
    payCost(p, BUILD_COSTS.settlement);
    v.owner = p.id;
    v.building = "settlement";
    p.baseVp += 1;
    state.buildMode = null;
    updateLongestRoadAward();
    statusLog.textContent = `${p.name} built a Settlement! (+1 VP)`;
  } else if (state.phase === "MAIN" && state.buildMode === "city") {
    payCost(p, BUILD_COSTS.city);
    v.building = "city";
    p.baseVp += 1;
    state.buildMode = null;
    statusLog.textContent = `${p.name} upgraded to a City! (+1 VP)`;
  }

  checkWinCondition();
  updateUI();
  renderBoard();
  scheduleAITurn();
}

function handleEdgeClick(edge) {
  const p = state.players[state.currentPlayer];

  if (state.phase === "SETUP_ROAD") {
    edge.owner = p.id;
    updateLongestRoadAward();
    state.setupStep += 1;

    if (state.setupStep < SETUP_ORDER.length) {
      state.currentPlayer = SETUP_ORDER[state.setupStep];
      state.phase = "SETUP_SETTLEMENT";
      statusLog.textContent = `${state.players[state.currentPlayer].name}: Place your Settlement.`;
    } else {
      state.currentPlayer = 1;
      state.phase = "ROLL";
      statusLog.textContent = `Setup complete! ${state.players[1].name}: Roll the dice.`;
    }
  } else if (state.phase === "MAIN" && state.freeRoadsRemaining > 0) {
    edge.owner = p.id;
    state.freeRoadsRemaining -= 1;
    updateLongestRoadAward();
    statusLog.textContent = `${p.name} placed a free Road (${state.freeRoadsRemaining} left).`;
  } else if (state.phase === "MAIN" && state.buildMode === "road") {
    payCost(p, BUILD_COSTS.road);
    edge.owner = p.id;
    state.buildMode = null;
    updateLongestRoadAward();
    statusLog.textContent = `${p.name} built a Road!`;
  }

  checkWinCondition();
  updateUI();
  renderBoard();
  scheduleAITurn();
}

function getTotalResourceCount(player) {
  return RESOURCE_TYPES.reduce((sum, r) => sum + player.res[r], 0);
}

function getPlayerTotalVp(player) {
  let total = player.baseVp;
  if (state.longestRoadOwner === player.id) total += 2;
  if (state.largestArmyOwner === player.id) total += 2;
  return total;
}

function canAfford(player, cost) {
  return Object.entries(cost).every(([res, amt]) => player.res[res] >= amt);
}

function payCost(player, cost) {
  Object.entries(cost).forEach(([res, amt]) => {
    player.res[res] -= amt;
  });
}

function rollDice() {
  if (state.phase !== "ROLL") return;

  die1El.classList.remove("rolling");
  die2El.classList.remove("rolling");
  void die1El.offsetWidth;
  die1El.classList.add("rolling");
  die2El.classList.add("rolling");

  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  const total = d1 + d2;

  die1El.textContent = d1;
  die2El.textContent = d2;
  rollTotalEl.textContent = total === 7 ? "7 — ROBBER!" : `Roll: ${total}`;

  document.querySelectorAll(".hex-wrapper").forEach((el) => el.classList.remove("rolled-match"));

  if (total === 7) {
    let discardedNotes = new Array();
    for (let id = 1; id <= 4; id++) {
      const pl = state.players[id];
      const count = getTotalResourceCount(pl);
      if (count > 7) {
        const dropCount = Math.floor(count / 2);
        for (let k = 0; k < dropCount; k++) {
          const held = RESOURCE_TYPES.filter((r) => pl.res[r] > 0);
          const pick = held[Math.floor(Math.random() * held.length)];
          pl.res[pick] -= 1;
        }
        discardedNotes.push(`P${id} dropped ${dropCount}`);
      }
    }
    state.phase = "MOVE_ROBBER";
    const extra = discardedNotes.length ? ` (${discardedNotes.join(", ")})` : "";
    statusLog.textContent = `7 rolled!${extra} ${state.players[state.currentPlayer].name}: Move the Robber.`;
    updateUI();
    renderBoard();
    scheduleAITurn();
    return;
  }

  let gainedSummary = new Array();
  state.hexes.forEach((hex) => {
    if (hex.number === total) {
      const hexEl = document.querySelector(`.hex-wrapper[data-hex-id="${hex.id}"]`);
      if (hexEl) hexEl.classList.add("rolled-match");

      if (!hex.hasRobber) {
        state.vertices.forEach((v) => {
          if (v.owner && v.adjacentHexIds.includes(hex.id)) {
            const amount = v.building === "city" ? 2 : 1;
            state.players[v.owner].res[hex.type] += amount;
            gainedSummary.push(`P${v.owner} +${amount} ${hex.label}`);
          }
        });
      }
    }
  });

  state.phase = "MAIN";
  statusLog.textContent = gainedSummary.length ? `Produced: ${gainedSummary.join(", ")}.` : `Rolled ${total}. No resources produced.`;

  updateUI();
  renderBoard();
  scheduleAITurn();
}
/* ==========================================================================
   COLONIZE — PHASE 4 FULL ENGINE (PART 3B)
   ROBBER MOVEMENT, BANK/HARBOR TRADE & PLAYER-TO-PLAYER TRADE
   ========================================================================== */

function handleRobberMove(targetHex) {
  state.hexes.forEach((h) => {
    h.hasRobber = false;
  });
  targetHex.hasRobber = true;

  const victimIds = new Set();
  state.vertices.forEach((v) => {
    if (v.owner && v.owner !== state.currentPlayer && v.adjacentHexIds.includes(targetHex.id)) {
      if (getTotalResourceCount(state.players[v.owner]) > 0) victimIds.add(v.owner);
    }
  });

  state.phase = "MAIN";
  renderBoard();

  if (victimIds.size > 0) {
    const victims = Array.from(victimIds);
    if (state.players[state.currentPlayer].isAI) {
      const targetId = victims[Math.floor(Math.random() * victims.length)];
      window.executeSteal(targetId);
    } else {
      openStealModal(victims);
    }
  } else {
    statusLog.textContent = `Robber moved to ${targetHex.label}. No cards to steal.`;
    updateUI();
    scheduleAITurn();
  }
}

function openModal(title, htmlContent, allowClose = true) {
  modalTitle.textContent = title;
  modalBody.innerHTML = htmlContent;
  modalClose.style.display = allowClose ? "block" : "none";
  modalBackdrop.classList.remove("hidden");
}

function closeModal() {
  modalBackdrop.classList.add("hidden");
}

function openTradeModal() {
  const p = state.players[state.currentPlayer];
  let html = `<p style="font-size:0.8rem;color:#d6c3a5;">Trade using your best Bank / Harbor exchange rate:</p><div class="modal-grid">`;
  RESOURCE_TYPES.forEach((giveRes) => {
    const rate = getPlayerTradeRate(p.id, giveRes);
    const disabled = p.res[giveRes] < rate ? "disabled" : "";
    html += `<button class="modal-option-btn" ${disabled} onclick="selectTradeGive('${giveRes}', ${rate})">Give ${rate} ${RESOURCE_ICONS[giveRes]} ${giveRes.toUpperCase()} (${rate}:1)</button>`;
  });
  html += `</div>`;
  openModal("Bank & Harbor Trade", html);
}

window.selectTradeGive = function (giveRes, rate) {
  let html = `<p style="font-size:0.8rem;color:#d6c3a5;">Giving ${rate} ${RESOURCE_ICONS[giveRes]}. Choose 1 resource to receive:</p><div class="modal-grid">`;
  RESOURCE_TYPES.forEach((getRes) => {
    if (getRes !== giveRes) {
      html += `<button class="modal-option-btn" onclick="executeBankTrade('${giveRes}','${getRes}', ${rate})">Get 1 ${RESOURCE_ICONS[getRes]} ${getRes.toUpperCase()}</button>`;
    }
  });
  html += `</div>`;
  openModal("Bank & Harbor Trade", html);
};

window.executeBankTrade = function (giveRes, getRes, rate) {
  const p = state.players[state.currentPlayer];
  if (p.res[giveRes] >= rate) {
    p.res[giveRes] -= rate;
    p.res[getRes] += 1;
    statusLog.textContent = `${p.name} traded ${rate} ${giveRes} for 1 ${getRes} (${rate}:1).`;
  }
  closeModal();
  updateUI();
};

function openPlayerTradeModal() {
  const p = state.players[state.currentPlayer];
  let partnerOptions = "";
  for (let id = 1; id <= 4; id++) {
    if (id !== p.id) partnerOptions += `<option value="${id}">${state.players[id].name}</option>`;
  }
  let resOptions = "";
  RESOURCE_TYPES.forEach((r) => {
    resOptions += `<option value="${r}">${RESOURCE_ICONS[r]} ${r.toUpperCase()}</option>`;
  });

  const html = `
    <div class="lobby-row"><span>Trade Partner:</span><select id="pt-partner" class="trade-select">${partnerOptions}</select></div>
    <div class="lobby-row"><span>You Offer (1):</span><select id="pt-give" class="trade-select">${resOptions}</select></div>
    <div class="lobby-row"><span>You Request (1):</span><select id="pt-get" class="trade-select">${resOptions}</select></div>
    <button class="btn primary" onclick="proposePlayerTrade()" style="margin-top:6px;">Propose 1-for-1 Swap</button>
  `;
  openModal("Player-to-Player Trade", html);
}

window.proposePlayerTrade = function () {
  const proposer = state.players[state.currentPlayer];
  const partnerId = Number(document.getElementById("pt-partner").value);
  const partner = state.players[partnerId];
  const giveRes = document.getElementById("pt-give").value;
  const getRes = document.getElementById("pt-get").value;

  if (giveRes === getRes || proposer.res[giveRes] < 1) {
    statusLog.textContent = "Invalid trade offer (need at least 1 offered card of a different type).";
    closeModal();
    return;
  }

  if (partner.res[getRes] < 1) {
    statusLog.textContent = `${partner.name} does not have any ${getRes} to trade!`;
    closeModal();
    return;
  }

  if (partner.isAI) {
    const accepts = partner.res[getRes] >= 2 && partner.res[giveRes] <= 1;
    if (accepts) {
      proposer.res[giveRes] -= 1;
      proposer.res[getRes] += 1;
      partner.res[getRes] -= 1;
      partner.res[giveRes] += 1;
      statusLog.textContent = `${partner.name} accepted! Swapped 1 ${giveRes} for 1 ${getRes}.`;
    } else {
      statusLog.textContent = `${partner.name} declined your trade offer.`;
    }
    closeModal();
    updateUI();
  } else {
    const confirmHtml = `<p style="font-size:0.85rem;"><strong>${partner.name}</strong>, do you accept ${proposer.name}'s offer?</p><p style="font-size:0.85rem;color:#f7dc99;">Give 1 ${RESOURCE_ICONS[getRes]} ${getRes.toUpperCase()} &harr; Receive 1 ${RESOURCE_ICONS[giveRes]} ${giveRes.toUpperCase()}</p><div class="modal-grid"><button class="modal-option-btn" onclick="acceptHumanTrade(${partnerId},'${giveRes}','${getRes}')">Accept Trade</button><button class="modal-option-btn" onclick="closeModal()">Decline</button></div>`;
    openModal("Incoming Trade Offer", confirmHtml, false);
  }
};

window.acceptHumanTrade = function (partnerId, giveRes, getRes) {
  const proposer = state.players[state.currentPlayer];
  const partner = state.players[partnerId];
  proposer.res[giveRes] -= 1;
  proposer.res[getRes] += 1;
  partner.res[getRes] -= 1;
  partner.res[giveRes] += 1;
  statusLog.textContent = `${proposer.name} and ${partner.name} completed a 1-for-1 trade!`;
  closeModal();
  updateUI();
};
/* ==========================================================================
   COLONIZE — PHASE 4 FULL ENGINE (PART 4A)
   DEVELOPMENT CARDS, LARGEST ARMY & SPECIAL CARD MODALS
   ========================================================================== */

function buyDevCard() {
  const p = state.players[state.currentPlayer];
  if (state.phase !== "MAIN" || !canAfford(p, BUILD_COSTS.dev) || state.devDeck.length === 0) return;

  payCost(p, BUILD_COSTS.dev);
  const card = state.devDeck.pop();

  if (card.type === "vp") {
    p.baseVp += 1;
    statusLog.textContent = `${p.name} drew a Victory Point card! (+1 VP)`;
    checkWinCondition();
  } else {
    p.devCards.push(card);
    statusLog.textContent = `${p.name} bought a Development Card (${card.name}).`;
  }

  updateUI();
}

function playDevCard(cardIndex) {
  const p = state.players[state.currentPlayer];
  const card = p.devCards[cardIndex];
  if (!card || state.devPlayedThisTurn) return;

  p.devCards.splice(cardIndex, 1);
  state.devPlayedThisTurn = true;
  closeModal();

  if (card.type === "knight") {
    p.knightsPlayed += 1;
    updateLargestArmyAward();
    checkWinCondition();
    if (state.phase !== "GAME_OVER") {
      state.phase = "MOVE_ROBBER";
      statusLog.textContent = `${p.name} played Knight! Move the Robber.`;
    }
  } else if (card.type === "road_building") {
    state.freeRoadsRemaining = 2;
    state.buildMode = "road";
    statusLog.textContent = `${p.name} played Road Building! Place 2 free Roads.`;
  } else if (card.type === "year_of_plenty") {
    openYearOfPlentyModal();
  } else if (card.type === "monopoly") {
    openMonopolyModal();
  }

  updateUI();
  renderBoard();
}

function updateLargestArmyAward() {
  let bestOwner = state.largestArmyOwner;
  let bestKnights = bestOwner ? state.players[bestOwner].knightsPlayed : 2;
  for (let id = 1; id <= 4; id++) {
    if (state.players[id].knightsPlayed >= 3 && state.players[id].knightsPlayed > bestKnights) {
      bestKnights = state.players[id].knightsPlayed;
      bestOwner = id;
    }
  }
  state.largestArmyOwner = bestOwner;
}

function openDevModal() {
  const p = state.players[state.currentPlayer];
  if (p.devCards.length === 0) {
    openModal("Development Cards", `<p style="font-size:0.85rem;">You have no playable Development Cards.</p>`);
    return;
  }
  let html = `<p style="font-size:0.8rem;color:#d6c3a5;">${state.devPlayedThisTurn ? "You already played a card this turn." : "Select a card to play:"}</p>`;
  p.devCards.forEach((c, idx) => {
    const dis = state.devPlayedThisTurn ? "disabled" : "";
    html += `<button class="modal-option-btn" ${dis} onclick="playDevCard(${idx})">📜 <strong>${c.name}</strong> — ${c.desc}</button>`;
  });
  openModal("My Development Cards", html);
}

window.playDevCard = playDevCard;

function openStealModal(victimIds) {
  let html = `<p style="font-size:0.82rem;">Choose an adjacent player to steal 1 random card from:</p><div class="modal-grid">`;
  victimIds.forEach((vId) => {
    const vic = state.players[vId];
    html += `<button class="modal-option-btn" onclick="executeSteal(${vId})">${vic.name} (${getTotalResourceCount(vic)} cards)</button>`;
  });
  html += `</div>`;
  openModal("Robber Steal", html, false);
}

window.executeSteal = function (victimId) {
  const thief = state.players[state.currentPlayer];
  const victim = state.players[victimId];
  const held = RESOURCE_TYPES.filter((r) => victim.res[r] > 0);
  if (held.length > 0) {
    const stolen = held[Math.floor(Math.random() * held.length)];
    victim.res[stolen] -= 1;
    thief.res[stolen] += 1;
    statusLog.textContent = `${thief.name} stole 1 ${stolen} from ${victim.name}!`;
  }
  closeModal();
  updateUI();
  scheduleAITurn();
};

function openYearOfPlentyModal(picksLeft = 2) {
  let html = `<p style="font-size:0.82rem;">Pick ${picksLeft} free resource(s) from the bank:</p><div class="modal-grid">`;
  RESOURCE_TYPES.forEach((r) => {
    html += `<button class="modal-option-btn" onclick="pickYearOfPlenty('${r}', ${picksLeft})">+1 ${RESOURCE_ICONS[r]} ${r.toUpperCase()}</button>`;
  });
  html += `</div>`;
  openModal("Year of Plenty", html, false);
}

window.pickYearOfPlenty = function (res, picksLeft) {
  const p = state.players[state.currentPlayer];
  p.res[res] += 1;
  updateUI();
  if (picksLeft > 1) openYearOfPlentyModal(1);
  else {
    statusLog.textContent = `${p.name} collected 2 resources via Year of Plenty!`;
    closeModal();
  }
};

function openMonopolyModal() {
  let html = `<p style="font-size:0.82rem;">Claim ALL cards of 1 resource type from every opponent:</p><div class="modal-grid">`;
  RESOURCE_TYPES.forEach((r) => {
    html += `<button class="modal-option-btn" onclick="executeMonopoly('${r}')">${RESOURCE_ICONS[r]} ${r.toUpperCase()}</button>`;
  });
  html += `</div>`;
  openModal("Monopoly", html, false);
}

window.executeMonopoly = function (res) {
  const p = state.players[state.currentPlayer];
  let stolenTotal = 0;
  for (let id = 1; id <= 4; id++) {
    if (id !== p.id) {
      stolenTotal += state.players[id].res[res];
      state.players[id].res[res] = 0;
    }
  }
  p.res[res] += stolenTotal;
  statusLog.textContent = `${p.name} played Monopoly on ${res} and claimed ${stolenTotal} card(s)!`;
  closeModal();
  updateUI();
};
/* ==========================================================================
   COLONIZE — PHASE 4 FULL ENGINE (PART 4B)
   SMART AI BOT AUTOMATION, UI UPDATES & MATCH LAUNCH
   ========================================================================== */

function scheduleAITurn() {
  if (state.phase === "GAME_OVER" || state.phase === "LOBBY") return;
  const active = state.players[state.currentPlayer];
  if (!active.isAI) return;

  setTimeout(() => {
    if (state.phase === "GAME_OVER" || !state.players[state.currentPlayer].isAI) return;

    if (state.phase === "SETUP_SETTLEMENT") {
      const validV = state.vertices.filter((v) => isValidVertexSpot(v));
      validV.sort((a, b) => b.adjacentHexIds.length - a.adjacentHexIds.length);
      if (validV.length > 0) handleVertexClick(validV[0]);
    } else if (state.phase === "SETUP_ROAD") {
      const validE = state.edges.filter((e) => isValidEdgeSpot(e));
      if (validE.length > 0) handleEdgeClick(validE[Math.floor(Math.random() * validE.length)]);
    } else if (state.phase === "ROLL") {
      rollDice();
    } else if (state.phase === "MOVE_ROBBER") {
      const candidates = state.hexes.filter((h) => !h.hasRobber);
      const target = candidates[Math.floor(Math.random() * candidates.length)];
      handleRobberMove(target);
    } else if (state.phase === "MAIN") {
      runAIMainPhase(active);
    }
  }, 550);
}

function runAIMainPhase(ai) {
  // 1. Play Knight if Robber is blocking AI's tile
  const knightIdx = ai.devCards.findIndex((c) => c.type === "knight");
  if (!state.devPlayedThisTurn && knightIdx !== -1) {
    playDevCard(knightIdx);
    return;
  }

  // 2. Trade surplus via Bank/Ports if needed
  RESOURCE_TYPES.forEach((giveRes) => {
    const rate = getPlayerTradeRate(ai.id, giveRes);
    if (ai.res[giveRes] >= rate + 1) {
      const scarcest = RESOURCE_TYPES.reduce((a, b) => (ai.res[a] < ai.res[b] ? a : b));
      if (scarcest !== giveRes) {
        ai.res[giveRes] -= rate;
        ai.res[scarcest] += 1;
      }
    }
  });

  // 3. Upgrade City
  if (canAfford(ai, BUILD_COSTS.city)) {
    state.buildMode = "city";
    const validCities = state.vertices.filter((v) => isValidVertexSpot(v));
    if (validCities.length > 0) {
      handleVertexClick(validCities[0]);
      return;
    }
    state.buildMode = null;
  }

  // 4. Build Settlement
  if (canAfford(ai, BUILD_COSTS.settlement)) {
    state.buildMode = "settlement";
    const validSettle = state.vertices.filter((v) => isValidVertexSpot(v));
    if (validSettle.length > 0) {
      handleVertexClick(validSettle[0]);
      return;
    }
    state.buildMode = null;
  }

  // 5. Build Road (max 2 per turn to avoid stalling)
  if (canAfford(ai, BUILD_COSTS.road) && Math.random() < 0.65) {
    state.buildMode = "road";
    const validRoads = state.edges.filter((e) => isValidEdgeSpot(e));
    if (validRoads.length > 0) {
      handleEdgeClick(validRoads[Math.floor(Math.random() * validRoads.length)]);
      return;
    }
    state.buildMode = null;
  }

  // 6. Buy Dev Card
  if (canAfford(ai, BUILD_COSTS.dev) && state.devDeck.length > 0 && Math.random() < 0.5) {
    buyDevCard();
  }

  // 7. End AI Turn
  endTurn();
}

function toggleBuildMode(mode) {
  if (state.phase !== "MAIN" || state.freeRoadsRemaining > 0 || state.players[state.currentPlayer].isAI) return;
  state.buildMode = state.buildMode === mode ? null : mode;
  updateUI();
  renderBoard();
}

function endTurn() {
  if (state.phase !== "MAIN" || state.freeRoadsRemaining > 0) return;
  state.buildMode = null;
  state.devPlayedThisTurn = false;
  state.currentPlayer = (state.currentPlayer % 4) + 1;
  state.phase = "ROLL";
  statusLog.textContent = `${state.players[state.currentPlayer].name}'s turn: Roll the dice!`;
  updateUI();
  renderBoard();
  scheduleAITurn();
}

function checkWinCondition() {
  const p = state.players[state.currentPlayer];
  if (getPlayerTotalVp(p) >= 10) {
    state.phase = "GAME_OVER";
    phaseBadge.textContent = "VICTORY!";
    statusLog.textContent = `🏆 ${p.name} reaches ${getPlayerTotalVp(p)} Victory Points and wins Colonize!`;
  }
}

function updateUI() {
  for (let id = 1; id <= 4; id++) {
    const pl = state.players[id];
    const vp = getPlayerTotalVp(pl);
    const cards = getTotalResourceCount(pl);
    document.getElementById(`name-p${id}`).textContent = pl.name;
    document.getElementById(`stats-p${id}`).textContent = `${vp} VP • ${cards}🃏 • ${pl.knightsPlayed}⚔️`;
    document.getElementById(`pill-p${id}`).classList.toggle("active", state.currentPlayer === id);
  }

  const active = state.players[state.currentPlayer];
  RESOURCE_TYPES.forEach((r) => {
    document.getElementById(`qty-${r}`).textContent = active.res[r];
  });

  // Show active player's harbor discounts
  const ownedPorts = new Set();
  state.vertices.forEach((v) => {
    if (v.owner === active.id && v.harbor) {
      ownedPorts.add(v.harbor.type === "generic" ? "3:1" : `2:1 ${v.harbor.type}`);
    }
  });
  document.getElementById("active-ports").innerHTML = `⚓ Ports: <strong>${ownedPorts.size ? Array.from(ownedPorts).join(", ") : "4:1 Bank"}</strong>`;

  document.getElementById("dev-count").textContent = active.devCards.length;
  document.getElementById("award-road").innerHTML = `🛣️ Longest Road: <strong>${state.longestRoadOwner ? `P${state.longestRoadOwner} (${state.players[state.longestRoadOwner].longestRoadLen})` : "None"}</strong>`;
  document.getElementById("award-army").innerHTML = `⚔️ Largest Army: <strong>${state.largestArmyOwner ? `P${state.largestArmyOwner} (${state.players[state.largestArmyOwner].knightsPlayed})` : "None"}</strong>`;

  if (state.phase === "SETUP_SETTLEMENT") phaseBadge.textContent = `SETUP: ${active.name.toUpperCase()} SETTLEMENT`;
  else if (state.phase === "SETUP_ROAD") phaseBadge.textContent = `SETUP: ${active.name.toUpperCase()} ROAD`;
  else if (state.phase === "ROLL") phaseBadge.textContent = `${active.name.toUpperCase()}: ROLL DICE`;
  else if (state.phase === "MOVE_ROBBER") phaseBadge.textContent = `${active.name.toUpperCase()}: MOVE ROBBER`;
  else if (state.phase === "MAIN") phaseBadge.textContent = `${active.name.toUpperCase()}: BUILD & TRADE`;

  const isHuman = !active.isAI;
  rollBtn.disabled = !isHuman || state.phase !== "ROLL";
  endTurnBtn.disabled = !isHuman || state.phase !== "MAIN" || state.freeRoadsRemaining > 0;

  const isMain = isHuman && state.phase === "MAIN" && state.freeRoadsRemaining === 0;
  btnRoad.disabled = !isMain || !canAfford(active, BUILD_COSTS.road);
  btnSettlement.disabled = !isMain || !canAfford(active, BUILD_COSTS.settlement);
  btnCity.disabled = !isMain || !canAfford(active, BUILD_COSTS.city);
  btnBuyDev.disabled = !isMain || !canAfford(active, BUILD_COSTS.dev) || state.devDeck.length === 0;
  btnOpenDev.disabled = !isHuman || (state.phase !== "MAIN" && state.phase !== "ROLL");
  btnOpenTrade.disabled = !isMain || RESOURCE_TYPES.every((r) => active.res[r] < getPlayerTradeRate(active.id, r));
  btnPlayerTrade.disabled = !isMain || getTotalResourceCount(active) === 0;

  btnRoad.classList.toggle("active-mode", state.buildMode === "road");
  btnSettlement.classList.toggle("active-mode", state.buildMode === "settlement");
  btnCity.classList.toggle("active-mode", state.buildMode === "city");
}

document.getElementById("start-match-btn").addEventListener("click", () => {
  const labels = new Array("", "P1 (Red)", "P2 (Blue)", "P3 (Orange)", "P4 (White)");
  for (let id = 1; id <= 4; id++) {
    const isAI = document.getElementById(`seat-${id}`).value === "ai";
    state.players[id] = createPlayer(id, isAI ? `${labels[id]} [AI]` : labels[id], isAI);
  }
  closeModal();
  state.phase = "SETUP_SETTLEMENT";
  statusLog.textContent = `${state.players[1].name}: Place your first Settlement.`;
  updateUI();
  renderBoard();
  scheduleAITurn();
});

rollBtn.addEventListener("click", rollDice);
endTurnBtn.addEventListener("click", endTurn);
btnRoad.addEventListener("click", () => toggleBuildMode("road"));
btnSettlement.addEventListener("click", () => toggleBuildMode("settlement"));
btnCity.addEventListener("click", () => toggleBuildMode("city"));
btnBuyDev.addEventListener("click", buyDevCard);
btnOpenDev.addEventListener("click", openDevModal);
btnOpenTrade.addEventListener("click", openTradeModal);
btnPlayerTrade.addEventListener("click", openPlayerTradeModal);
modalClose.addEventListener("click", closeModal);

initBoardGeometry();
updateUI();
renderBoard();
/* ==========================================================================
   COLONIZE — SYNTHESIZED WEB AUDIO & TURN TIMER MODULE
   ========================================================================== */

const SoundFX = (() => {
  let ctx = null;
  let muted = false;

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  function tone(freq, type, duration, delay = 0, vol = 0.14) {
    if (muted) return;
    init();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

    gain.gain.setValueAtTime(vol, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      tone(520, "triangle", 0.06, 0, 0.08);
    },
    dice() {
      for (let i = 0; i < 4; i++) {
        tone(180 + Math.random() * 140, "square", 0.05, i * 0.055, 0.07);
      }
    },
    build() {
      tone(220, "triangle", 0.12, 0, 0.16);
      tone(330, "triangle", 0.15, 0.08, 0.16);
    },
    resource() {
      tone(587.33, "sine", 0.12, 0, 0.1);
      tone(880, "sine", 0.18, 0.08, 0.1);
    },
    robber() {
      tone(146.83, "sawtooth", 0.25, 0, 0.14);
      tone(110, "sawtooth", 0.35, 0.18, 0.14);
    },
    tick() {
      tone(950, "sine", 0.04, 0, 0.06);
    },
    victory() {
      const notes = new Array(523.25, 659.25, 783.99, 1046.5);
      notes.forEach((f, idx) => tone(f, "triangle", 0.28, idx * 0.12, 0.18));
    },
  };
})();

const TurnClock = (() => {
  const timerEl = document.getElementById("turn-timer");
  let limitSec = 60;
  let remaining = 60;
  let intervalId = null;
  let lastTurnKey = "";

  function renderClock() {
    if (!timerEl) return;
    if (limitSec === 0) {
      timerEl.textContent = "⏱️ ∞";
      timerEl.classList.remove("urgent");
      return;
    }
    timerEl.textContent = `⏱️ ${remaining}s`;
    timerEl.classList.toggle("urgent", remaining <= 10 && state.phase !== "GAME_OVER" && state.phase !== "LOBBY");
  }

  function handleTimeout() {
    if (state.phase === "GAME_OVER" || state.phase === "LOBBY") return;

    if (state.phase === "SETUP_SETTLEMENT") {
      const validV = state.vertices.filter((v) => isValidVertexSpot(v));
      if (validV.length > 0) handleVertexClick(validV[0]);
    } else if (state.phase === "SETUP_ROAD") {
      const validE = state.edges.filter((e) => isValidEdgeSpot(e));
      if (validE.length > 0) handleEdgeClick(validE[0]);
    } else if (state.phase === "ROLL") {
      rollDice();
    } else if (state.phase === "MOVE_ROBBER") {
      const candidates = state.hexes.filter((h) => !h.hasRobber);
      if (candidates.length > 0) handleRobberMove(candidates[0]);
    } else if (state.phase === "MAIN") {
      state.freeRoadsRemaining = 0;
      closeModal();
      endTurn();
    }
  }

  function start() {
    limitSec = Number(document.getElementById("turn-limit")?.value ?? 60);
    remaining = limitSec;
    lastTurnKey = `${state.currentPlayer}_${state.phase}`;
    renderClock();

    if (intervalId) clearInterval(intervalId);
    intervalId = setInterval(() => {
      if (state.phase === "LOBBY" || state.phase === "GAME_OVER") {
        timerEl?.classList.remove("urgent");
        return;
      }

      const currentKey = `${state.currentPlayer}_${state.setupStep}`;
      if (currentKey !== lastTurnKey) {
        lastTurnKey = currentKey;
        remaining = limitSec;
        renderClock();
        return;
      }

      if (limitSec === 0) return;

      remaining -= 1;
      if (remaining <= 10 && remaining > 0 && !state.players[state.currentPlayer].isAI) {
        SoundFX.tick();
      }
      renderClock();

      if (remaining <= 0) {
        remaining = limitSec;
        statusLog.textContent = `⏰ Time expired for ${state.players[state.currentPlayer].name}! Auto-advancing...`;
        handleTimeout();
      }
    }, 1000);
  }

  return { start };
})();

// Wire Sound Effects & Timer into UI Actions
document.getElementById("mute-btn").addEventListener("click", (e) => {
  const isMuted = SoundFX.toggleMute();
  e.currentTarget.textContent = isMuted ? "🔇" : "🔊";
  e.currentTarget.classList.toggle("muted", isMuted);
});

document.getElementById("start-match-btn").addEventListener("click", () => {
  SoundFX.build();
  TurnClock.start();
});

rollBtn.addEventListener("click", () => {
  SoundFX.dice();
  setTimeout(() => {
    if (state.phase === "MOVE_ROBBER") SoundFX.robber();
    else if (statusLog.textContent.startsWith("Produced:")) SoundFX.resource();
  }, 60);
});

boardCanvas.addEventListener("click", (e) => {
  if (e.target.classList.contains("valid-spot")) SoundFX.build();
  else if (e.target.closest(".robber-target")) SoundFX.robber();
});

document.querySelectorAll(".btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.id !== "roll-btn") SoundFX.click();
  });
});

// Watch for Victory state to play fanfare once
const victoryObserver = new MutationObserver(() => {
  if (state.phase === "GAME_OVER") SoundFX.victory();
});
victoryObserver.observe(phaseBadge, { childList: true });
/* ==========================================================================
   COLONIZE — RESPONSIVE AUTO-SCALER & ONLINE PEERJS MULTIPLAYER ENGINE
   ========================================================================== */

const ViewportScaler = (() => {
  const scaler = document.getElementById("board-scaler");
  const ocean = document.getElementById("ocean-border");
  const stage = document.getElementById("board-stage");

  function fit() {
    if (!scaler || !ocean || !stage) return;
    scaler.style.transform = "scale(1)";

    const isMobile = window.innerWidth <= 1050;
    const availW = stage.clientWidth - (isMobile ? 12 : 270);
    const availH = stage.clientHeight - (isMobile ? 75 : 16);

    const boardW = ocean.offsetWidth;
    const boardH = ocean.offsetHeight;
    if (boardW === 0 || boardH === 0) return;

    const scale = Math.min(availW / boardW, availH / boardH, 1.15);
    const clamped = Math.max(0.42, scale);
    scaler.style.transform = `scale(${clamped.toFixed(3)})`;

    if (isMobile) {
      scaler.style.height = `${Math.ceil(boardH * clamped)}px`;
    } else {
      scaler.style.height = "auto";
    }
  }

  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", () => setTimeout(fit, 150));
  return { fit };
})();

const OnlineNet = (() => {
  let mode = "offline";
  let peer = null;
  let hostConn = null;
  const guestConns = new Map();
  const readySeats = new Set(new Array(1));
  let mySeat = 1;
  let roomCode = "";

  const PEER_CONFIG = {
    config: {
      iceServers: new Array(
        { urls: "stun:stun.l." + "google.com:19302" },
        { urls: "stun:stun1.l." + "google.com:19302" }
      )
    }
  };

  const roomPill = document.getElementById("room-pill");
  const tabOffline = document.getElementById("tab-offline");
  const tabHost = document.getElementById("tab-host");
  const tabJoin = document.getElementById("tab-join");
  const panelSeats = document.getElementById("panel-seats");
  const panelJoin = document.getElementById("panel-join");
  const hostRoomBox = document.getElementById("host-room-box");
  const codeDisplay = document.getElementById("generated-room-code");
  const peersList = document.getElementById("connected-peers-list");
  const startBtn = document.getElementById("start-match-btn");

  function setTab(newMode) {
    mode = newMode;
    tabOffline.classList.toggle("active", newMode === "offline");
    tabHost.classList.toggle("active", newMode === "host");
    tabJoin.classList.toggle("active", newMode === "join");

    panelSeats.classList.toggle("hidden", newMode === "join");
    panelJoin.classList.toggle("hidden", newMode !== "join");
    hostRoomBox.classList.toggle("hidden", newMode !== "host");

    if (newMode === "offline") {
      startBtn.disabled = false;
      startBtn.textContent = "Start Match";
    } else if (newMode === "host") {
      updateHostLobbyUI();
      if (!peer) initHostPeer();
    }
  }

  function updateHostLobbyUI() {
    if (mode !== "host") return;
    const connectedCount = guestConns.size;
    let allReady = connectedCount > 0;
    const statusParts = new Array("P1: Ready");

    for (const seat of guestConns.keys()) {
      const isRdy = readySeats.has(seat);
      if (!isRdy) allReady = false;
      statusParts.push(`P${seat}: ${isRdy ? "Ready ✅" : "Not Ready ⏳"}`);
    }

    peersList.textContent = connectedCount === 0
      ? "Waiting for at least 1 friend to join..."
      : statusParts.join(" | ");

    startBtn.disabled = !allReady;
    startBtn.textContent = allReady ? "Start Online Match" : "Waiting for Players to Ready Up...";
    broadcastLobbyStatus();
  }

  function broadcastLobbyStatus() {
    const summary = peersList.textContent;
    guestConns.forEach((conn, seat) => {
      if (conn.open) {
        conn.send({
          type: "LOBBY_UPDATE",
          summary,
          isReady: readySeats.has(seat)
        });
      }
    });
  }

  function initHostPeer() {
    if (typeof Peer === "undefined") {
      codeDisplay.textContent = "Loading network...";
      setTimeout(initHostPeer, 400);
      return;
    }
    const randNum = Math.floor(1000 + Math.random() * 9000);
    roomCode = `COL-${randNum}`;
    codeDisplay.textContent = "Connecting...";

    peer = new Peer(roomCode, PEER_CONFIG);
    peer.on("open", (id) => {
      codeDisplay.textContent = id;
      roomPill.textContent = `ROOM: ${id} (P1 HOST)`;
      roomPill.classList.remove("hidden");
    });

    peer.on("error", (err) => {
      codeDisplay.textContent = `Error: ${err.type}`;
    });

    peer.on("connection", (conn) => {
      conn.on("open", () => {
        if (state.phase !== "LOBBY") {
          conn.send({ type: "MATCH_IN_PROGRESS" });
          conn.close();
          return;
        }
        let assignedSeat = null;
        for (let s = 2; s <= 4; s++) {
          if (!guestConns.has(s)) {
            assignedSeat = s;
            break;
          }
        }
        if (!assignedSeat) {
          conn.send({ type: "ROOM_FULL" });
          conn.close();
          return;
        }
        guestConns.set(assignedSeat, conn);
        const seatSelect = document.getElementById(`seat-${assignedSeat}`);
        if (seatSelect) {
          seatSelect.value = "human";
          seatSelect.disabled = true;
        }
        conn.send({ type: "ASSIGN_SEAT", seat: assignedSeat, roomCode });
        updateHostLobbyUI();
      });

      conn.on("data", (msg) => {
        if (msg.type === "TOGGLE_READY" && guestConns.has(msg.seat)) {
          if (readySeats.has(msg.seat)) readySeats.delete(msg.seat);
          else readySeats.add(msg.seat);
          updateHostLobbyUI();
        } else {
          handleGuestAction(msg);
        }
      });

      conn.on("close", () => {
        for (const [s, c] of guestConns.entries()) {
          if (c === conn) {
            guestConns.delete(s);
            readySeats.delete(s);
            const seatSelect = document.getElementById(`seat-${s}`);
            if (seatSelect) seatSelect.disabled = false;
          }
        }
        updateHostLobbyUI();
      });
    });
  }

  function joinRoom() {
    const rawCode = document.getElementById("join-code-input").value.trim().toUpperCase();
    const inputCode = rawCode.startsWith("COL-") ? rawCode : `COL-${rawCode}`;
    const msgEl = document.getElementById("join-status-msg");
    const connectBtn = document.getElementById("connect-room-btn");

    if (inputCode.length < 8) {
      msgEl.textContent = "Enter the 4-digit Room Code (e.g. COL-4821).";
      return;
    }
    if (typeof Peer === "undefined") {
      msgEl.textContent = "Network still loading, retrying...";
      setTimeout(joinRoom, 400);
      return;
    }

    connectBtn.disabled = true;
    msgEl.textContent = `Searching for ${inputCode}...`;
    if (peer) peer.destroy();
    peer = new Peer(PEER_CONFIG);

    peer.on("error", (err) => {
      connectBtn.disabled = false;
      msgEl.textContent = err.type === "peer-unavailable"
        ? `Room ${inputCode} does not exist! Ask Host to open Host Online first.`
        : `Connection failed (${err.type}).`;
    });

    peer.on("open", () => {
      hostConn = peer.connect(inputCode, { reliable: true });
      hostConn.on("data", (data) => {
        if (data.type === "ROOM_FULL") {
          msgEl.textContent = "Room is full (4/4 players).";
          connectBtn.disabled = false;
        } else if (data.type === "MATCH_IN_PROGRESS") {
          msgEl.textContent = "Match already started in that room.";
          connectBtn.disabled = false;
        } else if (data.type === "ASSIGN_SEAT") {
          mySeat = data.seat;
          roomCode = data.roomCode;
          roomPill.textContent = `ROOM: ${roomCode} (YOU: P${mySeat})`;
          roomPill.classList.remove("hidden");
          connectBtn.classList.add("hidden");
          renderGuestReadyBox(msgEl);
        } else if (data.type === "LOBBY_UPDATE") {
          const lobbyText = document.getElementById("guest-lobby-summary");
          const rdyBtn = document.getElementById("guest-ready-btn");
          if (lobbyText) lobbyText.textContent = data.summary;
          if (rdyBtn) {
            rdyBtn.textContent = data.isReady ? "✅ Ready! (Waiting for Host)" : "Click to Ready Up";
            rdyBtn.classList.toggle("secondary", data.isReady);
            rdyBtn.classList.toggle("primary", !data.isReady);
          }
        } else if (data.type === "SYNC_STATE") {
          applySyncedState(data.payload);
        }
      });
    });
  }

  function renderGuestReadyBox(container) {
    container.innerHTML = `
      <div style="margin-top:8px;padding:10px;background:rgba(224,179,84,0.12);border:1px solid var(--gold-accent);border-radius:8px;">
        <div style="font-weight:900;color:var(--gold-accent);margin-bottom:4px;">Seated as Player ${mySeat}</div>
        <div id="guest-lobby-summary" style="font-size:0.75rem;color:#d6c3a5;margin-bottom:8px;">Syncing lobby...</div>
        <button class="btn primary" id="guest-ready-btn" style="width:100%;padding:10px;">Click to Ready Up</button>
      </div>
    `;
    document.getElementById("guest-ready-btn").addEventListener("click", () => {
      if (hostConn && hostConn.open) {
        hostConn.send({ type: "TOGGLE_READY", seat: mySeat });
      }
    });
  }
  function broadcastState() {
    if (mode !== "host" || guestConns.size === 0) return;
    const payload = {
      phase: state.phase,
      setupStep: state.setupStep,
      lastSetupVertexId: state.lastSetupVertexId,
      currentPlayer: state.currentPlayer,
      buildMode: state.buildMode,
      freeRoadsRemaining: state.freeRoadsRemaining,
      devPlayedThisTurn: state.devPlayedThisTurn,
      longestRoadOwner: state.longestRoadOwner,
      largestArmyOwner: state.largestArmyOwner,
      players: state.players,
      hexes: state.hexes,
      vertices: state.vertices,
      edges: state.edges,
      harbors: state.harbors,
      die1: die1El.textContent,
      die2: die2El.textContent,
      rollText: rollTotalEl.textContent,
      logText: statusLog.textContent
    };
    guestConns.forEach((conn) => {
      if (conn.open) conn.send({ type: "SYNC_STATE", payload });
    });
  }

  function applySyncedState(p) {
    closeModal();
    Object.assign(state, {
      phase: p.phase,
      setupStep: p.setupStep,
      lastSetupVertexId: p.lastSetupVertexId,
      currentPlayer: p.currentPlayer,
      buildMode: p.buildMode,
      freeRoadsRemaining: p.freeRoadsRemaining,
      devPlayedThisTurn: p.devPlayedThisTurn,
      longestRoadOwner: p.longestRoadOwner,
      largestArmyOwner: p.largestArmyOwner,
      players: p.players,
      hexes: p.hexes,
      vertices: p.vertices,
      edges: p.edges,
      harbors: p.harbors
    });
    die1El.textContent = p.die1;
    die2El.textContent = p.die2;
    rollTotalEl.textContent = p.rollText;
    statusLog.textContent = p.logText;

    updateUI();
    renderBoard();
    enforceSeatIsolation();
    ViewportScaler.fit();
  }

  // Ensures every online device only ever views its own hand and only acts on its own turn
  function enforceSeatIsolation() {
    if (mode === "offline" || state.phase === "LOBBY" || state.phase === "GAME_OVER") return;

    const myPlayer = state.players[mySeat];
    if (myPlayer) {
      RESOURCE_TYPES.forEach((r) => {
        document.getElementById(`qty-${r}`).textContent = myPlayer.res[r];
      });
      document.getElementById("dev-count").textContent = myPlayer.devCards.length;
    }

    const isMyTurn = state.currentPlayer === mySeat;
    if (!isMyTurn) {
      const activeName = state.players[state.currentPlayer].name;
      phaseBadge.textContent = `⏳ WAITING FOR ${activeName.toUpperCase()}...`;

      rollBtn.disabled = true;
      endTurnBtn.disabled = true;
      btnRoad.disabled = true;
      btnSettlement.disabled = true;
      btnCity.disabled = true;
      btnBuyDev.disabled = true;
      btnOpenDev.disabled = true;
      btnOpenTrade.disabled = true;
      btnPlayerTrade.disabled = true;

      document.querySelectorAll(".valid-spot, .robber-target").forEach((el) => {
        el.classList.remove("valid-spot", "robber-target");
        el.style.pointerEvents = "none";
      });
    }
  }

    function handleGuestAction(msg) {
    if (mode !== "host" || msg.seat !== state.currentPlayer) return;

    if (msg.action === "ROLL") rollDice();
    else if (msg.action === "END_TURN") endTurn();
    else if (msg.action === "BUILD_MODE") toggleBuildMode(msg.mode);
    else if (msg.action === "BUY_DEV") buyDevCard();
    else if (msg.action === "VERTEX" && state.vertices[msg.id]) handleVertexClick(state.vertices[msg.id]);
    else if (msg.action === "EDGE" && state.edges[msg.id]) handleEdgeClick(state.edges[msg.id]);
    else if (msg.action === "ROBBER" && state.hexes[msg.id]) handleRobberMove(state.hexes[msg.id]);
    else if (msg.action === "BANK_TRADE") window.executeBankTrade(msg.giveRes, msg.getRes, msg.rate);
    else if (msg.action === "PLAY_DEV") playDevCard(msg.idx);
    else if (msg.action === "STEAL") window.executeSteal(msg.victimId);
    else if (msg.action === "YOP") window.pickYearOfPlenty(msg.res, msg.picksLeft);
    else if (msg.action === "MONOPOLY") window.executeMonopoly(msg.res);

    setTimeout(() => {
      enforceSeatIsolation();
      broadcastState();
    }, 50);
  }

  function sendGuestAction(action, extra = {}) {
    if (mode === "guest" && hostConn && hostConn.open) {
      hostConn.send({ action, seat: mySeat, ...extra });
      return true;
    }
    return false;
  }

  // Forward mobile touch / desktop clicks using exact dataset IDs
  boardCanvas.addEventListener("click", (e) => {
    if (mode !== "guest" || state.currentPlayer !== mySeat) return;

    const vEl = e.target.closest(".vertex-slot.valid-spot");
    if (vEl) {
      e.stopImmediatePropagation();
      e.preventDefault();
      sendGuestAction("VERTEX", { id: Number(vEl.dataset.vertexId) });
      return;
    }

    const eEl = e.target.closest(".edge-slot.valid-spot");
    if (eEl) {
      e.stopImmediatePropagation();
      e.preventDefault();
      sendGuestAction("EDGE", { id: Number(eEl.dataset.edgeId) });
      return;
    }

    const hexEl = e.target.closest(".robber-target");
    if (hexEl) {
      e.stopImmediatePropagation();
      e.preventDefault();
      sendGuestAction("ROBBER", { id: Number(hexEl.dataset.hexId) });
    }
  }, true);

  // Wrap modal actions so Guest modal choices forward to Host
  const origBankTrade = window.executeBankTrade;
  window.executeBankTrade = function (giveRes, getRes, rate) {
    if (sendGuestAction("BANK_TRADE", { giveRes, getRes, rate })) { closeModal(); return; }
    origBankTrade(giveRes, getRes, rate);
    broadcastState();
  };

  const origPlayDev = window.playDevCard;
  window.playDevCard = function (idx) {
    if (sendGuestAction("PLAY_DEV", { idx })) { closeModal(); return; }
    origPlayDev(idx);
    broadcastState();
  };

  const origSteal = window.executeSteal;
  window.executeSteal = function (victimId) {
    if (sendGuestAction("STEAL", { victimId })) { closeModal(); return; }
    origSteal(victimId);
    broadcastState();
  };

  const origYOP = window.pickYearOfPlenty;
  window.pickYearOfPlenty = function (res, picksLeft) {
    if (sendGuestAction("YOP", { res, picksLeft })) { if (picksLeft <= 1) closeModal(); return; }
    origYOP(res, picksLeft);
    broadcastState();
  };

  const origMonopoly = window.executeMonopoly;
  window.executeMonopoly = function (res) {
    if (sendGuestAction("MONOPOLY", { res })) { closeModal(); return; }
    origMonopoly(res);
    broadcastState();
  };

  tabOffline.addEventListener("click", () => setTab("offline"));
  tabHost.addEventListener("click", () => setTab("host"));
  tabJoin.addEventListener("click", () => setTab("join"));
  document.getElementById("connect-room-btn").addEventListener("click", joinRoom);

  roomPill.addEventListener("click", () => {
    if (roomCode && navigator.clipboard) {
      navigator.clipboard.writeText(roomCode);
      statusLog.textContent = `Copied Room Code (${roomCode}) to clipboard!`;
    }
  });

  rollBtn.addEventListener("click", (e) => {
    if (sendGuestAction("ROLL")) e.stopImmediatePropagation();
    else setTimeout(() => { enforceSeatIsolation(); broadcastState(); }, 80);
  }, true);

  endTurnBtn.addEventListener("click", (e) => {
    if (sendGuestAction("END_TURN")) e.stopImmediatePropagation();
    else setTimeout(() => { enforceSeatIsolation(); broadcastState(); }, 80);
  }, true);

  btnRoad.addEventListener("click", (e) => {
    if (sendGuestAction("BUILD_MODE", { mode: "road" })) e.stopImmediatePropagation();
    else setTimeout(enforceSeatIsolation, 40);
  }, true);

  btnSettlement.addEventListener("click", (e) => {
    if (sendGuestAction("BUILD_MODE", { mode: "settlement" })) e.stopImmediatePropagation();
    else setTimeout(enforceSeatIsolation, 40);
  }, true);

  btnCity.addEventListener("click", (e) => {
    if (sendGuestAction("BUILD_MODE", { mode: "city" })) e.stopImmediatePropagation();
    else setTimeout(enforceSeatIsolation, 40);
  }, true);

  btnBuyDev.addEventListener("click", (e) => {
    if (sendGuestAction("BUY_DEV")) e.stopImmediatePropagation();
    else setTimeout(() => { enforceSeatIsolation(); broadcastState(); }, 80);
  }, true);

  const boardObserver = new MutationObserver(() => {
    ViewportScaler.fit();
    if (mode === "host" && state.phase !== "LOBBY") {
      enforceSeatIsolation();
      broadcastState();
    }
    if (mode === "guest") enforceSeatIsolation();
  });
  boardObserver.observe(boardCanvas, { childList: true });

  setTimeout(ViewportScaler.fit, 100);
  return { getMode: () => mode, getMySeat: () => mySeat };
})();

