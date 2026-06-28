// board.js
// One source of truth for the map.
// No position-based neighbor guessing. Movement uses these graph links only.

const BoardConfig = {
  rowLengths: [7, 8, 9, 10, 11, 12, 13, 12, 11, 10, 9, 8, 7],
  tileW: 56,
  tileH: 56,
  stepX: 55,
  stepY: 13,
  startX: 120,
  startY: 130,
  startId: "r6c6"
};

function tileId(row, col) {
  return `r${row}c${col}`;
}

function rowStartX(row) {
  const maxRow = Math.max(...BoardConfig.rowLengths);
  const len = BoardConfig.rowLengths[row];
  return BoardConfig.startX + ((maxRow - len) * BoardConfig.stepX) / 2;
}

function tilePosition(row, col) {
  return {
    x: rowStartX(row) + col * BoardConfig.stepX,
    y: BoardConfig.startY + row * BoardConfig.stepY
  };
}

function makeBoardGraph() {
  const tiles = [];
  const map = new Map();

  for (let row = 0; row < BoardConfig.rowLengths.length; row++) {
    for (let col = 0; col < BoardConfig.rowLengths[row]; col++) {
      const p = tilePosition(row, col);
      const tile = {
        id: tileId(row, col),
        row,
        col,
        x: p.x,
        y: p.y,
        neighborIds: [],
        blocked: false,
        el: null,
        img: null
      };

      tiles.push(tile);
      map.set(tile.id, tile);
    }
  }

  for (const tile of tiles) {
    tile.neighborIds = getNeighborIds(tile.row, tile.col, map);
  }

  return { tiles, map };
}

function getNeighborIds(row, col, map) {
  const currentLen = BoardConfig.rowLengths[row];
  const ids = [];

  function add(r, c) {
    const id = tileId(r, c);
    if (map.has(id) && !ids.includes(id)) ids.push(id);
  }

  add(row - 2, col - 1);

  addDiagonalNeighbors(row, col, row - 1, currentLen, add);
  addDiagonalNeighbors(row, col, row + 1, currentLen, add);

  return ids;
}

function addDiagonalNeighbors(row, col, targetRow, currentLen, add) {
  if (targetRow < 0 || targetRow >= BoardConfig.rowLengths.length) return;

  const targetLen = BoardConfig.rowLengths[targetRow];

  if (targetLen > currentLen) {
    // next row has one extra tile and starts half a tile earlier
    add(targetRow, col);
    add(targetRow, col + 1);
  } else if (targetLen < currentLen) {
    // next row has one fewer tile and starts half a tile later
    add(targetRow, col);
    add(targetRow, col - 1);
  } else {
    add(targetRow, col);
    add(targetRow, col + 1);
  }
}

function isEdgeTile(tile) {
  return tile.neighborIds.length < 4;
}
