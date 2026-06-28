// game.js
const board = document.getElementById("board");
const movesEl = document.getElementById("moves");
const treesEl = document.getElementById("trees");
const message = document.getElementById("message");
const restart = document.getElementById("restart");

const grassChoices = [
  "assets/grass.png",
  "assets/grass.png",
  "assets/grass.png",
  "assets/grass_plants.png"
];

const frontFrames = [
  "assets/snorlax_front_1.png",
  "assets/snorlax_front_2.png",
  "assets/snorlax_front_3.png"
];

let tiles = [];
let tileMap = new Map();
let snorlaxTile = null;
let snorlaxEl = null;
let gameOver = false;
let moves = 0;
let trees = 0;
let hoveredTile = null;
let idleTimer = null;
let debugLegalMoves = false;

function init() {
  clearInterval(idleTimer);

  board.innerHTML = "";
  const graph = makeBoardGraph();
  tiles = graph.tiles;
  tileMap = graph.map;

  snorlaxTile = tileMap.get(BoardConfig.startId);
  gameOver = false;
  moves = 0;
  trees = 0;
  hoveredTile = null;
  message.textContent = "Plant a tree to start.";

  renderTiles();
  plantStartingTrees();

  snorlaxEl = document.createElement("img");
  snorlaxEl.className = "snorlax";
  snorlaxEl.src = "assets/snorlax_front_1.png";
  board.appendChild(snorlaxEl);

  startIdle();
  render();
}

function renderTiles() {
  for (const tile of tiles) {
    const el = document.createElement("div");
    el.className = "tile";
    el.style.left = `${tile.x}px`;
    el.style.top = `${tile.y}px`;
    el.style.zIndex = String(10 + tile.row);

    const img = document.createElement("img");
    img.src = grassChoices[Math.floor(Math.random() * grassChoices.length)];

    el.appendChild(img);
    board.appendChild(el);

    tile.el = el;
    tile.img = img;
  }
}

function plantStartingTrees() {
  let planted = 0;

  while (planted < 13) {
    const tile = tiles[Math.floor(Math.random() * tiles.length)];

    if (!tile || tile.blocked || tile === snorlaxTile) continue;
    if (snorlaxTile.neighborIds.includes(tile.id)) continue;

    block(tile, false);
    planted++;
  }

  trees = planted;
}

function block(tile, animate = true) {
  tile.blocked = true;
  tile.el.classList.add("blocked");
  tile.el.classList.remove("grow");
  tile.img.src = "assets/tree_tile.png";

  if (animate) requestAnimationFrame(() => tile.el.classList.add("grow"));
}

function handleClick(tile) {
  if (gameOver || !tile || tile.blocked) return;

  if (tile === snorlaxTile) {
    say("Snorlax refuses to move. Too comfy.");
    return;
  }

  block(tile);
  moves++;
  trees++;

  const next = chooseBestMove();

  if (!next) {
    gameOver = true;
    snorlaxEl.src = "assets/snorlax_front_3.png";
    showEndScreen("You trapped Snorlax!", "He accepts his fate.");
    render();
    return;
}

  if (!snorlaxTile.neighborIds.includes(next.id)) {
    console.error("Illegal move blocked:", snorlaxTile.id, "->", next.id);
    say("Illegal move blocked.");
    return;
  }

  updateSnorlaxDirection(next);
  snorlaxTile = next;

  snorlaxEl.classList.add("moving");
  setTimeout(() => snorlaxEl.classList.remove("moving"), 240);

  render();

  if (isEdgeTile(snorlaxTile)) {
    gameOver = true;
    snorlaxEl.src = "assets/snorlax_side_1.png";
    say("Snorlax escaped to find snacks...");
    return;
  }

  say(randomMoveText());
}

function chooseBestMove() {
  const legal = getNeighbors(snorlaxTile, tileMap).filter(tile => !tile.blocked);

  if (legal.length === 0) return null;

  let best = null;
  let bestScore = -Infinity;

  for (const move of legal) {
    if (isEdgeTile(move)) return move;

    const path = findShortestPath(move, tileMap);
    if (!path) continue;

    const reachable = countReachableTiles(move, tileMap);
    const openNeighbors = getNeighbors(move, tileMap).filter(tile => !tile.blocked).length;

    const score =
      1000 -
      path.length * 70 +
      reachable * 4 +
      openNeighbors * 20 +
      Math.random() * 4;

    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }

  return best;
}

function updateSnorlaxDirection(next) {
  const dRow = next.row - snorlaxTile.row;
  const dCol = next.col - snorlaxTile.col;

  if (dRow < 0) snorlaxEl.src = "assets/snorlax_back_1.png";
  else if (dRow > 0) snorlaxEl.src = "assets/snorlax_front_1.png";
  else if (dCol < 0) snorlaxEl.src = "assets/snorlax_side_1.png";
  else if (dCol > 0) snorlaxEl.src = "assets/snorlax_side_alt_1.png";
}

function centerOf(tile) {
  return {
    x: tile.x + BoardConfig.tileW / 2,
    y: tile.y + BoardConfig.tileH / 2
  };
}

function nearestTileFromPointer(event) {
  const rect = board.getBoundingClientRect();
  const scaleX = board.offsetWidth / rect.width;
  const scaleY = board.offsetHeight / rect.height;

  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;

  let best = null;
  let bestScore = Infinity;

  for (const tile of tiles) {
    const center = centerOf(tile);
    const dx = x - center.x;
    const dy = y - center.y;
    const score = Math.sqrt(dx * dx + dy * dy * 2.35);

    if (score < bestScore) {
      bestScore = score;
      best = tile;
    }
  }

  return bestScore < 31 ? best : null;
}

function setHover(tile) {
  if (hoveredTile === tile) return;

  if (hoveredTile) hoveredTile.el.classList.remove("hover");
  hoveredTile = tile;

  if (hoveredTile && !hoveredTile.blocked && hoveredTile !== snorlaxTile && !gameOver) {
    hoveredTile.el.classList.add("hover");
  }
}

function render() {
  if (!snorlaxEl || !snorlaxTile) return;

  snorlaxEl.style.left = `${snorlaxTile.x}px`;
  snorlaxEl.style.top = `${snorlaxTile.y}px`;
  snorlaxEl.style.zIndex = String(500 + snorlaxTile.row);

  movesEl.textContent = moves;
  treesEl.textContent = trees;

  updateDebugLegalMoves();
}

function updateDebugLegalMoves() {
  for (const tile of tiles) tile.el.classList.remove("legal");

  if (!debugLegalMoves || !snorlaxTile || gameOver) return;

  for (const tile of getNeighbors(snorlaxTile, tileMap)) {
    if (!tile.blocked) tile.el.classList.add("legal");
  }
}

function startIdle() {
  let i = 0;

  idleTimer = setInterval(() => {
    if (gameOver || !snorlaxEl) return;

    i = (i + 1) % frontFrames.length;
    snorlaxEl.src = frontFrames[i];

    if (Math.random() < 0.35) spawnZ();
  }, 1200);
}

function spawnZ() {
  if (!snorlaxTile) return;

  const z = document.createElement("div");
  z.className = "float-text";
  z.textContent = "Z";
  z.style.left = `${snorlaxTile.x + 42}px`;
  z.style.top = `${snorlaxTile.y - 18}px`;
  board.appendChild(z);

  setTimeout(() => z.remove(), 1200);
}

function say(text) {
  message.textContent = text;
}

function randomMoveText() {
  const lines = [
    "Snorlax waddles away...",
    "He smelled snacks.",
    "Bro is escaping slowly.",
    "Snorlax used: ignore you.",
    "One tiny lazy step."
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}

board.addEventListener("mousemove", (event) => {
  setHover(nearestTileFromPointer(event));
});

board.addEventListener("mouseleave", () => {
  setHover(null);
});

board.addEventListener("click", (event) => {
  const tile = nearestTileFromPointer(event);
  if (!tile) return;
  handleClick(tile);
});

document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "d") {
    debugLegalMoves = !debugLegalMoves;
    render();
  }
});

restart.addEventListener("click", init);
init();

function showEndScreen(title, subtitle) {
  const screen = document.createElement("div");
  screen.className = "end-screen";
  screen.innerHTML = `
    <div class="end-card">
      <h2>${title}</h2>
      <p>${subtitle}</p>
      <button onclick="location.reload()">Play again</button>
    </div>
  `;
  document.body.appendChild(screen);
}
