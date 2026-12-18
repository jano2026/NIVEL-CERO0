import { MAP_SIZE, SECTOR_ORDER, SECTORS, TILE_SIZE } from './catalog';
import type {
  CeilingLight,
  GameMap,
  PropKind,
  SectorId,
  SpecialZone,
  WallDecal,
  WorldProp,
} from './types';

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function generateBackroomsMap(seed = Date.now()): GameMap {
  const rng = mulberry32(seed);
  const w = MAP_SIZE;
  const h = MAP_SIZE;
  const total = w * h;

  const walls = new Uint8Array(total);
  walls.fill(1); // Start solid

  const sectors = new Uint8Array(total);
  const variants = new Uint8Array(total);
  const explored = new Uint8Array(total);
  const solidPropGrid = new Uint8Array(total);
  const puddleGrid = new Uint8Array(total);
  const decals = new Map<number, WallDecal>();

  const idx = (tx: number, ty: number) => ty * w + tx;
  const inBounds = (tx: number, ty: number) => tx >= 2 && tx < w - 2 && ty >= 2 && ty < h - 2;

  const carveRect = (x0: number, y0: number, rw: number, rh: number) => {
    for (let y = y0; y < y0 + rh; y++) {
      for (let x = x0; x < x0 + rw; x++) {
        if (inBounds(x, y)) walls[idx(x, y)] = 0;
      }
    }
  };

  const setWall = (tx: number, ty: number) => {
    if (tx >= 0 && tx < w && ty >= 0 && ty < h) walls[idx(tx, ty)] = 1;
  };

  const isWall = (tx: number, ty: number) => {
    if (tx < 0 || tx >= w || ty < 0 || ty >= h) return true;
    return walls[idx(tx, ty)] === 1;
  };

  // Assign 5 distinct Backrooms sectors using organic warped Voronoi anchors
  const mid = Math.floor(w / 2);
  const sectorAnchors: Record<SectorId, { tx: number; ty: number }> = {
    central: { tx: mid, ty: mid },
    damp: { tx: mid + randInt(rng, -10, 10), ty: 24 },
    service: { tx: w - 24, ty: mid + randInt(rng, -10, 10) },
    pillars: { tx: mid + randInt(rng, -10, 10), ty: h - 24 },
    offices: { tx: 24, ty: mid + randInt(rng, -10, 10) },
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const warpX = Math.sin(y * 0.14 + seed * 0.01) * 5.5 + Math.cos(x * 0.09) * 3;
      const warpY = Math.cos(x * 0.14 - seed * 0.01) * 5.5 + Math.sin(y * 0.09) * 3;
      const wx = x + warpX;
      const wy = y + warpY;

      let bestIdx = 0;
      let bestDist = Infinity;
      for (let s = 0; s < SECTOR_ORDER.length; s++) {
        const anchor = sectorAnchors[SECTOR_ORDER[s]];
        const dx = wx - anchor.tx;
        const dy = wy - anchor.ty;
        const weight = s === 0 ? 1.15 : 1.0; // Central starts clean and cozy-large
        const d = (dx * dx + dy * dy) * weight;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = s;
        }
      }
      sectors[idx(x, y)] = bestIdx;
      const vRoll = rng();
      if (vRoll < 0.35) variants[idx(x, y)] = 0;
      else if (vRoll < 0.62) variants[idx(x, y)] = 1;
      else if (vRoll < 0.78) variants[idx(x, y)] = 2;
      else if (vRoll < 0.89) variants[idx(x, y)] = 3;
      else if (vRoll < 0.96) variants[idx(x, y)] = 4;
      else variants[idx(x, y)] = 5;
    }
  }

  // 1. Macro open-plan Backrooms grid: 10x10 macro cells (each ~12x12 tiles)
  const cellSize = 12;
  const cols = Math.floor((w - 8) / cellSize);
  const rows = Math.floor((h - 8) / cellSize);
  const offsetX = Math.floor((w - cols * cellSize) / 2);
  const offsetY = Math.floor((h - rows * cellSize) / 2);

  interface RoomBox {
    x: number;
    y: number;
    rw: number;
    rh: number;
    cx: number;
    cy: number;
    gx: number;
    gy: number;
  }

  const rooms: RoomBox[] = [];
  const roomGrid: (RoomBox | null)[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(null)
  );

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const baseX = offsetX + gx * cellSize;
      const baseY = offsetY + gy * cellSize;
      const sec = SECTOR_ORDER[sectors[idx(baseX + 6, baseY + 6)]];

      // Decide room size & shape based on sector flavor
      let rw = randInt(rng, 7, 10);
      let rh = randInt(rng, 7, 10);
      if (sec === 'pillars') {
        rw = randInt(rng, 10, 12);
        rh = randInt(rng, 10, 12);
      } else if (sec === 'damp') {
        if (rng() < 0.5) {
          rw = randInt(rng, 9, 11);
          rh = randInt(rng, 5, 7);
        } else {
          rw = randInt(rng, 5, 7);
          rh = randInt(rng, 9, 11);
        }
      } else if (sec === 'service') {
        rw = randInt(rng, 6, 9);
        rh = randInt(rng, 6, 9);
      }

      const rx = baseX + randInt(rng, 0, Math.max(0, cellSize - rw));
      const ry = baseY + randInt(rng, 0, Math.max(0, cellSize - rh));
      carveRect(rx, ry, rw, rh);

      const box: RoomBox = {
        x: rx,
        y: ry,
        rw,
        rh,
        cx: rx + Math.floor(rw / 2),
        cy: ry + Math.floor(rh / 2),
        gx,
        gy,
      };
      rooms.push(box);
      roomGrid[gy][gx] = box;
    }
  }

  // Helper to carve wide 3-tile L-corridor between two rooms
  const carveWideCorridor = (a: RoomBox, b: RoomBox) => {
    const horizFirst = rng() < 0.5;
    const width = rng() < 0.72 ? 3 : 2;
    const half = Math.floor(width / 2);

    const carveH = (x1: number, x2: number, y: number) => {
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      carveRect(minX - half, y - half, maxX - minX + width, width);
    };
    const carveV = (y1: number, y2: number, x: number) => {
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      carveRect(x - half, minY - half, width, maxY - minY + width);
    };

    if (horizFirst) {
      carveH(a.cx, b.cx, a.cy);
      carveV(a.cy, b.cy, b.cx);
    } else {
      carveV(a.cy, b.cy, a.cx);
      carveH(a.cx, b.cx, b.cy);
    }
  };

  // 2. Randomized spanning tree + heavy braiding (loops everywhere for smooth chases!)
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack: [number, number][] = [[Math.floor(cols / 2), Math.floor(rows / 2)]];
  visited[stack[0][1]][stack[0][0]] = true;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const neighbors: [number, number][] = [];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx]) {
        neighbors.push([nx, ny]);
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const [nx, ny] = neighbors[randInt(rng, 0, neighbors.length - 1)];
    visited[ny][nx] = true;
    const rA = roomGrid[cy][cx];
    const rB = roomGrid[ny][nx];
    if (rA && rB) carveWideCorridor(rA, rB);
    stack.push([nx, ny]);
  }

  // Braid ~70% of remaining adjacent room walls into wide loops / open-plan passages
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const rA = roomGrid[gy][gx];
      if (!rA) continue;
      if (gx + 1 < cols && rng() < 0.72) {
        const rB = roomGrid[gy][gx + 1];
        if (rB) carveWideCorridor(rA, rB);
      }
      if (gy + 1 < rows && rng() < 0.72) {
        const rB = roomGrid[gy + 1][gx];
        if (rB) carveWideCorridor(rA, rB);
      }
    }
  }

  // 3. Long signature Backrooms sightline avenues (2 horizontal, 2 vertical)
  for (const frac of [0.28, 0.72]) {
    const ay = Math.floor(h * frac);
    carveRect(6, ay - 1, w - 12, 3);
    const ax = Math.floor(w * frac);
    carveRect(ax - 1, 6, 3, h - 12);
  }

  // 4. Add classic Level 0 interior pillars & floating partition walls inside spacious rooms
  for (const room of rooms) {
    // Keep exact central spawn room open with 4 iconic corner pillars
    const distToMid = Math.hypot(room.cx - mid, room.cy - mid);
    if (distToMid < 10) continue;

    const sec = SECTOR_ORDER[sectors[idx(room.cx, room.cy)]];
    const roll = rng();

    if (sec === 'pillars' && room.rw >= 8 && room.rh >= 8) {
      for (let py = room.y + 2; py <= room.y + room.rh - 3; py += 4) {
        for (let px = room.x + 2; px <= room.x + room.rw - 3; px += 4) {
          setWall(px, py);
          if (rng() < 0.4 && px + 1 <= room.x + room.rw - 3) {
            setWall(px + 1, py);
          }
        }
      }
    } else if (room.rw >= 8 && room.rh >= 8 && roll < 0.55) {
      // 1-tile or 2x2 central pillar(s)
      if (roll < 0.28) {
        setWall(room.cx, room.cy);
        setWall(room.cx - 1, room.cy);
      } else {
        setWall(room.x + 2, room.y + 2);
        setWall(room.x + room.rw - 3, room.y + 2);
        setWall(room.x + 2, room.y + room.rh - 3);
        setWall(room.x + room.rw - 3, room.y + room.rh - 3);
      }
    } else if (room.rw >= 8 && roll < 0.8) {
      // Partial Backrooms divider wall with wide doorway gaps on both ends
      const horiz = rng() < 0.5;
      if (horiz) {
        const len = Math.max(2, room.rw - 5);
        const sx = room.x + 2;
        for (let i = 0; i < len; i++) {
          if (i !== Math.floor(len / 2)) setWall(sx + i, room.cy);
        }
      } else {
        const len = Math.max(2, room.rh - 5);
        const sy = room.y + 2;
        for (let i = 0; i < len; i++) {
          if (i !== Math.floor(len / 2)) setWall(room.cx, sy + i);
        }
      }
    }
  }

  // 5. Craft clean iconic central spawn hall (13x11 with 4 symmetrical pillars)
  carveRect(mid - 6, mid - 5, 13, 11);
  // Wide exits in all 4 cardinal directions from spawn
  carveRect(mid - 1, mid - 12, 3, 25);
  carveRect(mid - 12, mid - 1, 25, 3);
  setWall(mid - 3, mid - 3);
  setWall(mid + 3, mid - 3);
  setWall(mid - 3, mid + 3);
  setWall(mid + 3, mid + 3);

  // 5b. Craft 10 Special Boss Chambers (4 cardinal, 4 diagonal outer corners, 2 opposite mid-ring)
  const specialZoneNames: Record<Exclude<SectorId, 'central'>, string> = {
    damp: 'Cámara Húmeda',
    service: 'Núcleo de Servicio',
    pillars: 'Altar de Pilares',
    offices: 'Bóveda de Archivo',
  };
  const specialZones: SpecialZone[] = [];
  const addBossChamber = (id: string, name: string, rawTx: number, rawTy: number) => {
    const ax = Math.max(12, Math.min(w - 13, rawTx));
    const ay = Math.max(12, Math.min(h - 13, rawTy));
    carveRect(ax - 5, ay - 5, 11, 11);
    carveRect(ax - 1, ay - 10, 3, 21);
    carveRect(ax - 10, ay - 1, 21, 3);
    setWall(ax - 3, ay - 3);
    setWall(ax + 3, ay - 3);
    setWall(ax - 3, ay + 3);
    setWall(ax + 3, ay + 3);
    specialZones.push({
      id,
      name,
      tx: ax,
      ty: ay,
      x: (ax + 0.5) * TILE_SIZE,
      y: (ay + 0.5) * TILE_SIZE,
    });
  };

  for (const secId of ['damp', 'service', 'pillars', 'offices'] as const) {
    const anchor = sectorAnchors[secId];
    addBossChamber(secId, specialZoneNames[secId], anchor.tx, anchor.ty);
  }

  const cornerSpecs: Array<{ id: string; name: string; tx: number; ty: number }> = [
    { id: 'nw', name: 'Subsuelo Sellado', tx: 20 + randInt(rng, -4, 4), ty: 20 + randInt(rng, -4, 4) },
    { id: 'ne', name: 'Sala de Calderas', tx: w - 21 + randInt(rng, -4, 4), ty: 20 + randInt(rng, -4, 4) },
    { id: 'se', name: 'Fosa de Turbinas', tx: w - 21 + randInt(rng, -4, 4), ty: h - 21 + randInt(rng, -4, 4) },
    { id: 'sw', name: 'Depósito Clandestino', tx: 20 + randInt(rng, -4, 4), ty: h - 21 + randInt(rng, -4, 4) },
  ];
  for (const c of cornerSpecs) {
    addBossChamber(c.id, c.name, c.tx, c.ty);
  }

  // Two opposite mid-ring chambers so players encounter boss arenas earlier while leaving 2 diagonals open
  const flipDiag = rng() < 0.5 ? 1 : -1;
  const innerSpecs: Array<{ id: string; name: string; tx: number; ty: number }> = [
    {
      id: 'inner_a',
      name: 'Recinto de Contención',
      tx: mid + flipDiag * randInt(rng, 19, 21),
      ty: mid - randInt(rng, 19, 21),
    },
    {
      id: 'inner_b',
      name: 'Sector de Cuarentena',
      tx: mid - flipDiag * randInt(rng, 19, 21),
      ty: mid + randInt(rng, 19, 21),
    },
  ];
  for (const inner of innerSpecs) {
    addBossChamber(inner.id, inner.name, inner.tx, inner.ty);
  }

  // 5c. Craft the dedicated sacred Altar de los Danuñors arena on one of the two open mid-ring diagonals
  const altarTx = Math.max(14, Math.min(w - 15, mid - flipDiag * randInt(rng, 15, 17)));
  const altarTy = Math.max(14, Math.min(h - 15, mid - randInt(rng, 15, 17)));
  carveRect(altarTx - 6, altarTy - 6, 13, 13);
  carveRect(altarTx - 1, altarTy - 11, 3, 23);
  carveRect(altarTx - 11, altarTy - 1, 23, 3);
  setWall(altarTx - 4, altarTy - 4);
  setWall(altarTx + 4, altarTy - 4);
  setWall(altarTx - 4, altarTy + 4);
  setWall(altarTx + 4, altarTy + 4);
  const altarZone: SpecialZone = {
    id: 'altar',
    name: 'Altar de los Danuñors',
    tx: altarTx,
    ty: altarTy,
    x: (altarTx + 0.5) * TILE_SIZE,
    y: (altarTy + 0.5) * TILE_SIZE,
  };

  // Enforce solid 2-tile outer perimeter border
  for (let i = 0; i < w; i++) {
    setWall(i, 0);
    setWall(i, 1);
    setWall(i, h - 1);
    setWall(i, h - 2);
    setWall(0, i);
    setWall(1, i);
    setWall(w - 1, i);
    setWall(w - 2, i);
  }

  // 6. Flood-fill from spawn to guarantee 100% single connected walkable space
  const reach = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;
  const startIdx = idx(mid, mid);
  reach[startIdx] = 1;
  queue[qTail++] = startIdx;

  while (qHead < qTail) {
    const cur = queue[qHead++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 1 || nx >= w - 1 || ny < 1 || ny >= h - 1) continue;
      const ni = ny * w + nx;
      if (!reach[ni] && walls[ni] === 0) {
        reach[ni] = 1;
        queue[qTail++] = ni;
      }
    }
  }

  // Ensure every special boss chamber and the Altar arena are reachable from spawn
  for (const sz of [...specialZones, altarZone]) {
    if (reach[idx(sz.tx, sz.ty)]) continue;
    let tx = sz.tx;
    let ty = sz.ty;
    while ((tx !== mid || ty !== mid) && !reach[idx(tx, ty)]) {
      carveRect(tx - 1, ty - 1, 3, 3);
      if (Math.abs(mid - tx) >= Math.abs(mid - ty)) {
        tx += Math.sign(mid - tx);
      } else {
        ty += Math.sign(mid - ty);
      }
    }
    const seedIdx = idx(sz.tx, sz.ty);
    if (!reach[seedIdx] && walls[seedIdx] === 0) {
      reach[seedIdx] = 1;
      queue[qTail++] = seedIdx;
      while (qHead < qTail) {
        const cur = queue[qHead++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 1 || nx >= w - 1 || ny < 1 || ny >= h - 1) continue;
          const ni = ny * w + nx;
          if (!reach[ni] && walls[ni] === 0) {
            reach[ni] = 1;
            queue[qTail++] = ni;
          }
        }
      }
    }
  }

  let walkableCount = 0;
  for (let i = 0; i < total; i++) {
    if (walls[i] === 0 && !reach[i]) {
      walls[i] = 1;
    } else if (walls[i] === 0) {
      walkableCount++;
    }
  }

  // 7. Place fluorescent ceiling lights in a regular architectural office grid
  const lights: CeilingLight[] = [];
  for (let ty = 4; ty < h - 4; ty += 5) {
    for (let tx = 4; tx < w - 4; tx += 5) {
      if (isWall(tx, ty)) continue;
      const sec = SECTOR_ORDER[sectors[idx(tx, ty)]];
      const distSpawn = Math.hypot(tx - mid, ty - mid);
      const roll = rng();
      // Keep spawn area warmly lit; other zones mix steady, flickering, dim, and dead tubes
      if (distSpawn > 10 && roll < (sec === 'damp' ? 0.34 : sec === 'service' ? 0.38 : 0.24)) {
        continue; // Dead ceiling tube -> moody dark patch
      }
      let mode: CeilingLight['mode'] = 'steady';
      if (distSpawn > 7) {
        if (roll > 0.86) mode = 'flicker';
        else if (roll > 0.68) mode = 'dim';
      }
      lights.push({
        tx,
        ty,
        x: (tx + 0.5) * TILE_SIZE,
        y: (ty + 0.5) * TILE_SIZE,
        radius: mode === 'dim' ? 78 : 108,
        mode,
        phase: rng() * Math.PI * 20,
        color: SECTORS[sec].lightColor,
      });
    }
  }

  // 8. Place wall decals on south-facing exposed walls
  for (let ty = 2; ty < h - 2; ty++) {
    for (let tx = 2; tx < w - 2; tx++) {
      if (!isWall(tx, ty) || isWall(tx, ty + 1)) continue;
      const roll = rng();
      if (roll < 0.018) {
        decals.set(idx(tx, ty), {
          tx,
          ty,
          kind: 'exit',
          variant: randInt(rng, 0, 5),
        });
      } else if (roll < 0.065) {
        decals.set(idx(tx, ty), { tx, ty, kind: 'outlet', variant: 0 });
      } else if (roll < 0.1) {
        decals.set(idx(tx, ty), { tx, ty, kind: 'crack', variant: 0 });
      } else if (roll < 0.13) {
        decals.set(idx(tx, ty), {
          tx,
          ty,
          kind: 'arrow',
          variant: randInt(rng, 0, 1),
        });
      } else if (roll < 0.18) {
        decals.set(idx(tx, ty), { tx, ty, kind: 'stain', variant: 0 });
      }
    }
  }

  // 9. Place atmospheric environmental props (never clogging doorways or spawn!)
  const props: WorldProp[] = [];
  const canPlaceSolidProp = (tx: number, ty: number) => {
    if (isWall(tx, ty) || solidPropGrid[idx(tx, ty)]) return false;
    if (Math.hypot(tx - mid, ty - mid) < 4) return false;
    for (const sz of specialZones) {
      if (Math.hypot(tx - sz.tx, ty - sz.ty) < 5.5) return false;
    }
    if (Math.hypot(tx - altarZone.tx, ty - altarZone.ty) < 6.4) return false;
    // Require at least 6 open neighbors out of 8 so we never block narrow corridors
    let open = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (!isWall(tx + dx, ty + dy) && !solidPropGrid[idx(tx + dx, ty + dy)]) {
          open++;
        }
      }
    }
    return open >= 6;
  };

  for (let ty = 3; ty < h - 3; ty++) {
    for (let tx = 3; tx < w - 3; tx++) {
      if (isWall(tx, ty)) continue;
      const sec = SECTOR_ORDER[sectors[idx(tx, ty)]];
      const nearNorthWall = isWall(tx, ty - 1);
      const roll = rng();

      // Floor-level walkable props first
      if (sec === 'damp' && roll < 0.08) {
        props.push({
          kind: 'puddle',
          x: (tx + 0.5) * TILE_SIZE,
          y: (ty + 0.5) * TILE_SIZE,
          tx,
          ty,
          solid: false,
          radius: 0,
          variant: randInt(rng, 0, 1),
        });
        puddleGrid[idx(tx, ty)] = 1;
        continue;
      }
      if (sec !== 'damp' && roll < 0.014) {
        props.push({
          kind: 'puddle',
          x: (tx + 0.5) * TILE_SIZE,
          y: (ty + 0.5) * TILE_SIZE,
          tx,
          ty,
          solid: false,
          radius: 0,
          variant: randInt(rng, 0, 1),
        });
        puddleGrid[idx(tx, ty)] = 1;
        continue;
      }
      if (roll > 0.965 && roll <= 0.978) {
        props.push({
          kind: 'papers',
          x: (tx + 0.5) * TILE_SIZE,
          y: (ty + 0.5) * TILE_SIZE,
          tx,
          ty,
          solid: false,
          radius: 0,
          variant: randInt(rng, 0, 1),
        });
        continue;
      }
      if (roll > 0.978 && roll <= 0.986) {
        props.push({
          kind: 'ceilingTile',
          x: (tx + 0.5) * TILE_SIZE,
          y: (ty + 0.5) * TILE_SIZE,
          tx,
          ty,
          solid: false,
          radius: 0,
          variant: 0,
        });
        continue;
      }
      if (roll > 0.986 && roll <= 0.994 && (sec === 'service' || sec === 'damp' || rng() < 0.4)) {
        props.push({
          kind: 'vent',
          x: (tx + 0.5) * TILE_SIZE,
          y: (ty + 0.5) * TILE_SIZE,
          tx,
          ty,
          solid: false,
          radius: 0,
          variant: 0,
        });
        continue;
      }

      // Solid accent props (desks, crates, plants, wet-floor cones, chairs)
      const solidChance = sec === 'offices' ? 0.048 : sec === 'service' ? 0.04 : 0.022;
      if (rng() < solidChance && canPlaceSolidProp(tx, ty)) {
        let kind: PropKind = 'crate';
        let radius = 7;
        const pRoll = rng();
        if (sec === 'offices') {
          if (nearNorthWall && pRoll < 0.52) {
            kind = 'desk';
            radius = 8.5;
          } else if (pRoll < 0.72) {
            kind = 'chair';
            radius = 5.5;
          } else if (pRoll < 0.88) {
            kind = 'crate';
            radius = 7;
          } else {
            kind = 'plant';
            radius = 6;
          }
        } else if (sec === 'service') {
          kind = pRoll < 0.65 ? 'crate' : 'cone';
          radius = kind === 'crate' ? 7 : 5;
        } else if (sec === 'damp') {
          kind = pRoll < 0.6 ? 'cone' : 'crate';
          radius = kind === 'cone' ? 5 : 7;
        } else {
          if (pRoll < 0.35) {
            kind = 'plant';
            radius = 6;
          } else if (pRoll < 0.6) {
            kind = 'cone';
            radius = 5;
          } else if (pRoll < 0.82) {
            kind = 'crate';
            radius = 7;
          } else if (nearNorthWall) {
            kind = 'desk';
            radius = 8.5;
          } else {
            kind = 'chair';
            radius = 5.5;
          }
        }
        props.push({
          kind,
          x: (tx + 0.5) * TILE_SIZE,
          y: (ty + 0.5) * TILE_SIZE,
          tx,
          ty,
          solid: true,
          radius,
          variant: randInt(rng, 0, 1),
        });
        solidPropGrid[idx(tx, ty)] = 1;
      }
    }
  }

  // Place one signature yellow wet-floor cone & desk/papers near spawn edge for immediate personality
  if (!solidPropGrid[idx(mid + 4, mid - 4)] && !isWall(mid + 4, mid - 4)) {
    props.push({
      kind: 'desk',
      x: (mid + 4.5) * TILE_SIZE,
      y: (mid - 4.5) * TILE_SIZE,
      tx: mid + 4,
      ty: mid - 4,
      solid: true,
      radius: 8,
      variant: 0,
    });
    solidPropGrid[idx(mid + 4, mid - 4)] = 1;
  }
  if (!solidPropGrid[idx(mid - 4, mid + 2)] && !isWall(mid - 4, mid + 2)) {
    props.push({
      kind: 'cone',
      x: (mid - 4.5) * TILE_SIZE,
      y: (mid + 2.5) * TILE_SIZE,
      tx: mid - 4,
      ty: mid + 2,
      solid: true,
      radius: 5,
      variant: 0,
    });
    solidPropGrid[idx(mid - 4, mid + 2)] = 1;
  }

  // Iconic "EXIT" sign on north wall of spawn hall
  decals.set(idx(mid, mid - 6), {
    tx: mid,
    ty: mid - 6,
    kind: 'exit',
    variant: 1,
  });

  // Sort walkable props before solid props, then by y
  props.sort((a, b) => Number(a.solid) - Number(b.solid) || a.y - b.y);

  return {
    width: w,
    height: h,
    tileSize: TILE_SIZE,
    walls,
    sectors,
    variants,
    explored,
    exploredCount: 0,
    walkableCount: Math.max(1, walkableCount),
    spawnX: (mid + 0.5) * TILE_SIZE,
    spawnY: (mid + 0.5) * TILE_SIZE,
    lights,
    props,
    solidPropGrid,
    puddleGrid,
    decals,
    sectorAnchors,
    specialZones,
    altarZone,
  };
}

export function isWallTile(map: GameMap, tx: number, ty: number): boolean {
  if (tx < 0 || tx >= map.width || ty < 0 || ty >= map.height) return true;
  return map.walls[ty * map.width + tx] === 1;
}

export function isBlockedTile(map: GameMap, tx: number, ty: number): boolean {
  if (tx < 0 || tx >= map.width || ty < 0 || ty >= map.height) return true;
  const i = ty * map.width + tx;
  return map.walls[i] === 1 || map.solidPropGrid[i] === 1;
}

export function hasLineOfSight(
  map: GameMap,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.ceil(dist / 6);
  if (steps <= 1) return true;
  const sx = dx / steps;
  const sy = dy / steps;
  let cx = x0;
  let cy = y0;
  for (let i = 1; i < steps; i++) {
    cx += sx;
    cy += sy;
    const tx = Math.floor(cx / map.tileSize);
    const ty = Math.floor(cy / map.tileSize);
    if (isWallTile(map, tx, ty)) return false;
  }
  return true;
}

// Reusable scratch buffers for zero-GC bounded BFS pathfinding
const BFS_MAX_RADIUS = 22;
const BFS_SPAN = BFS_MAX_RADIUS * 2 + 1;
const bfsVisited = new Int32Array(BFS_SPAN * BFS_SPAN);
const bfsParent = new Int32Array(BFS_SPAN * BFS_SPAN);
const bfsQueue = new Int32Array(BFS_SPAN * BFS_SPAN);
let bfsStamp = 1;

export function findNextStepTile(
  map: GameMap,
  startTx: number,
  startTy: number,
  goalTx: number,
  goalTy: number
): { tx: number; ty: number } | null {
  if (startTx === goalTx && startTy === goalTy) return null;
  const dx0 = goalTx - startTx;
  const dy0 = goalTy - startTy;
  if (Math.abs(dx0) > BFS_MAX_RADIUS || Math.abs(dy0) > BFS_MAX_RADIUS) {
    return null;
  }

  bfsStamp++;
  if (bfsStamp > 1_000_000_000) {
    bfsVisited.fill(0);
    bfsStamp = 1;
  }

  const originX = startTx - BFS_MAX_RADIUS;
  const originY = startTy - BFS_MAX_RADIUS;
  const toLocal = (tx: number, ty: number) => (ty - originY) * BFS_SPAN + (tx - originX);

  const startLocal = toLocal(startTx, startTy);
  const goalLocal = toLocal(goalTx, goalTy);

  let head = 0;
  let tail = 0;
  bfsVisited[startLocal] = bfsStamp;
  bfsParent[startLocal] = -1;
  bfsQueue[tail++] = startLocal;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let found = false;
  let expansions = 0;
  while (head < tail && expansions < 620) {
    expansions++;
    const cur = bfsQueue[head++];
    if (cur === goalLocal) {
      found = true;
      break;
    }
    const lx = cur % BFS_SPAN;
    const ly = (cur - lx) / BFS_SPAN;
    const tx = originX + lx;
    const ty = originY + ly;

    for (const [ddx, ddy] of dirs) {
      const ntx = tx + ddx;
      const nty = ty + ddy;
      const nlx = lx + ddx;
      const nly = ly + ddy;
      if (nlx < 0 || nlx >= BFS_SPAN || nly < 0 || nly >= BFS_SPAN) continue;
      const nLocal = nly * BFS_SPAN + nlx;
      if (bfsVisited[nLocal] === bfsStamp) continue;
      if (isBlockedTile(map, ntx, nty) && nLocal !== goalLocal) continue;
      bfsVisited[nLocal] = bfsStamp;
      bfsParent[nLocal] = cur;
      bfsQueue[tail++] = nLocal;
    }
  }

  if (!found) return null;

  let step = goalLocal;
  while (bfsParent[step] !== -1 && bfsParent[step] !== startLocal) {
    step = bfsParent[step];
  }
  const slx = step % BFS_SPAN;
  const sly = (step - slx) / BFS_SPAN;
  return { tx: originX + slx, ty: originY + sly };
}

export function findRandomWalkableTile(
  map: GameMap,
  centerTx: number,
  centerTy: number,
  minDist: number,
  maxDist: number
): { tx: number; ty: number } {
  for (let tries = 0; tries < 140; tries++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = minDist + Math.random() * (maxDist - minDist);
    const tx = Math.floor(centerTx + Math.cos(angle) * dist);
    const ty = Math.floor(centerTy + Math.sin(angle) * dist);
    if (tx < 3 || tx >= map.width - 3 || ty < 3 || ty >= map.height - 3) continue;
    if (!isBlockedTile(map, tx, ty)) {
      return { tx, ty };
    }
  }
  // Safe fallback scanning near center
  for (let r = minDist; r < map.width; r += 2) {
    const tx = Math.max(3, Math.min(map.width - 4, centerTx + r));
    const ty = Math.max(3, Math.min(map.height - 4, centerTy));
    if (!isBlockedTile(map, tx, ty)) return { tx, ty };
  }
  return { tx: Math.floor(map.spawnX / map.tileSize), ty: Math.floor(map.spawnY / map.tileSize) };
}
