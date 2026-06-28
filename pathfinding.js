// pathfinding.js
function getNeighbors(tile, tileMap) {
  return tile.neighborIds
    .map(id => tileMap.get(id))
    .filter(Boolean);
}

function findShortestPath(start, tileMap) {
  const queue = [start];
  const visited = new Set([start.id]);
  const from = new Map();

  while (queue.length > 0) {
    const current = queue.shift();

    if (isEdgeTile(current)) {
      return buildPath(current, from);
    }

    const options = getNeighbors(current, tileMap)
      .filter(tile => !tile.blocked && !visited.has(tile.id));

    for (const next of options) {
      visited.add(next.id);
      from.set(next.id, current);
      queue.push(next);
    }
  }

  return null;
}

function buildPath(end, from) {
  const path = [end];
  let current = end;

  while (from.has(current.id)) {
    current = from.get(current.id);
    path.unshift(current);
  }

  return path;
}

function countReachableTiles(start, tileMap) {
  const queue = [start];
  const visited = new Set([start.id]);

  while (queue.length > 0) {
    const current = queue.shift();

    for (const next of getNeighbors(current, tileMap)) {
      if (next.blocked || visited.has(next.id)) continue;

      visited.add(next.id);
      queue.push(next);
    }
  }

  return visited.size;
}
