import { getSkinDef, isAltarBossKind, SECTOR_ORDER, SECTORS, SKINS, TILE_SIZE } from './catalog';
import type {
  AltarBossId,
  Direction,
  EntityKind,
  PetId,
  PickupKind,
  PropKind,
  SectorId,
  SkinDef,
  SkinId,
  UpgradeId,
  WallDecal,
  WeaponIconId,
} from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

function hash2d(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export interface SpriteBank {
  floors: Record<SectorId, HTMLCanvasElement[]>;
  wallCaps: Record<SectorId, HTMLCanvasElement[]>;
  wallFaces: Record<SectorId, HTMLCanvasElement[]>;
  skins: Record<SkinId, Record<Direction, HTMLCanvasElement[]>>;
  props: Record<PropKind, HTMLCanvasElement[]>;
}

let cachedBank: SpriteBank | null = null;

function buildFloorTile(sectorId: SectorId, variant: number): HTMLCanvasElement {
  const sec = SECTORS[sectorId];
  const [c, ctx] = makeCanvas(TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = sec.floorBase;
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Subtle checkerboard for pillars sector
  if (sec.floorCheck && (variant % 2 === 1)) {
    ctx.fillStyle = sec.floorCheck;
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  }

  // Carpet weave / concrete grit speckles
  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const r = hash2d(x, y, variant * 17 + sectorId.charCodeAt(0));
      if (sectorId === 'service') {
        if (r < 0.14) {
          ctx.fillStyle = sec.floorAlt;
          ctx.fillRect(x, y, 1, 1);
        } else if (r > 0.94) {
          ctx.fillStyle = sec.floorDark;
          ctx.fillRect(x, y, 1, 1);
        }
      } else {
        if (r < 0.22) {
          ctx.fillStyle = sec.floorAlt;
          ctx.fillRect(x, y, 1, 1);
        } else if (r > 0.96 && (x + y) % 2 === 0) {
          ctx.fillStyle = sec.floorDark;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  // Tile seam edges for subtle architectural scale
  if (sectorId === 'service' || sectorId === 'pillars') {
    ctx.fillStyle = sec.floorDark;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, 0, TILE_SIZE, 1);
    ctx.fillRect(0, 0, 1, TILE_SIZE);
    ctx.globalAlpha = 1;
  } else if (variant === 0 || variant === 3) {
    ctx.fillStyle = sec.floorDark;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, TILE_SIZE - 1, TILE_SIZE, 1);
    ctx.globalAlpha = 1;
  }

  // Organic damp carpet stain on specific variants
  if (variant === 4 || variant === 5) {
    const cx = variant === 4 ? 10 : 14;
    const cy = variant === 4 ? 13 : 9;
    const rx = variant === 4 ? 6 : 5;
    const ry = variant === 4 ? 4 : 6;
    ctx.fillStyle = sec.floorStain;
    ctx.globalAlpha = sectorId === 'damp' ? 0.55 : 0.36;
    for (let y = cy - ry; y <= cy + ry; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const jitter = (hash2d(x, y, variant * 91) - 0.5) * 0.45;
        if (dx * dx + dy * dy + jitter < 0.9) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // Service sector occasional diagonal scuff / bolt marks
  if (sectorId === 'service' && variant === 2) {
    ctx.fillStyle = '#3b342b';
    ctx.fillRect(3, 3, 2, 2);
    ctx.fillRect(TILE_SIZE - 5, 3, 2, 2);
    ctx.fillRect(3, TILE_SIZE - 5, 2, 2);
    ctx.fillRect(TILE_SIZE - 5, TILE_SIZE - 5, 2, 2);
  }

  return c;
}

function buildWallCapTile(sectorId: SectorId, variant: number): HTMLCanvasElement {
  const sec = SECTORS[sectorId];
  const [c, ctx] = makeCanvas(TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = sec.wallTop;
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  // Faint ceiling plenum grain
  for (let y = 2; y < TILE_SIZE - 2; y += 3) {
    for (let x = 2; x < TILE_SIZE - 2; x += 3) {
      if (hash2d(x, y, variant * 13 + 7) > 0.78) {
        ctx.fillStyle = sec.wallTopEdge;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x, y, 2, 1);
      }
    }
  }
  ctx.globalAlpha = 1;
  return c;
}

function buildWallFaceTile(sectorId: SectorId, variant: number): HTMLCanvasElement {
  const sec = SECTORS[sectorId];
  // 2.5D south-facing vertical wall face: top cap 8px + wallpaper 13px + baseboard 3px = 24px
  const [c, ctx] = makeCanvas(TILE_SIZE, TILE_SIZE);

  // Top edge (ceiling thickness)
  ctx.fillStyle = sec.wallTop;
  ctx.fillRect(0, 0, TILE_SIZE, 7);
  ctx.fillStyle = sec.wallTopEdge;
  ctx.fillRect(0, 7, TILE_SIZE, 1);

  // Wallpaper body (y = 8..20)
  ctx.fillStyle = sec.wallFace;
  ctx.fillRect(0, 8, TILE_SIZE, 13);

  // Iconic Backrooms subtle vertical stripes / arrows / chevron
  ctx.fillStyle = sec.wallFaceStripe;
  for (let x = 1; x < TILE_SIZE; x += 4) {
    ctx.fillRect(x, 8, 1, 13);
    if ((x + 1) % 8 === 2) {
      ctx.fillRect(x + 1, 10, 1, 1);
      ctx.fillRect(x + 1, 14, 1, 1);
      ctx.fillRect(x + 1, 18, 1, 1);
    }
  }

  // Slight service-sector brick / concrete block lines
  if (sectorId === 'service') {
    ctx.fillStyle = sec.wallFaceShade;
    ctx.fillRect(0, 12, TILE_SIZE, 1);
    ctx.fillRect(0, 16, TILE_SIZE, 1);
    for (let x = 0; x < TILE_SIZE; x += 8) {
      ctx.fillRect(x, 8, 1, 4);
      ctx.fillRect(x + 4, 12, 1, 4);
      ctx.fillRect(x, 16, 1, 4);
    }
  }

  // Upper trim shadow under ceiling
  ctx.fillStyle = sec.wallFaceShade;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, 8, TILE_SIZE, 1);
  ctx.globalAlpha = 1;

  // Damp moisture creep near bottom on some variants
  if (variant >= 3) {
    ctx.fillStyle = sec.wallFaceShade;
    ctx.globalAlpha = 0.65;
    for (let x = 0; x < TILE_SIZE; x++) {
      const h = 1 + Math.floor(hash2d(x, variant, 55) * 4);
      ctx.fillRect(x, 21 - h, 1, h);
    }
    ctx.globalAlpha = 1;
  }

  // Peeling wallpaper patch
  if (variant === 5) {
    ctx.fillStyle = '#5c4e2f';
    ctx.fillRect(14, 11, 5, 6);
    ctx.fillStyle = sec.wallFaceShade;
    ctx.fillRect(18, 13, 2, 4);
    ctx.fillStyle = '#d9ca7e';
    ctx.fillRect(19, 14, 1, 2);
  }

  // Dark rubber baseboard
  ctx.fillStyle = sec.baseboard;
  ctx.fillRect(0, 21, TILE_SIZE, 3);
  ctx.fillStyle = '#241d10';
  ctx.fillRect(0, 23, TILE_SIZE, 1);

  return c;
}

function buildProp(kind: PropKind, variant: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(24, 24);
  if (kind === 'puddle') {
    ctx.fillStyle = '#3d4c49';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(4, 9, 15, 6);
    ctx.fillRect(6, 7, 11, 10);
    ctx.fillRect(3, 11, 18, 3);
    if (variant % 2 === 1) {
      ctx.fillRect(14, 6, 5, 4);
    }
    ctx.fillStyle = '#8aa8a0';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(7, 9, 4, 1);
    ctx.fillRect(13, 13, 3, 1);
    ctx.globalAlpha = 1;
    return c;
  }

  if (kind === 'vent') {
    ctx.fillStyle = '#2b281c';
    ctx.fillRect(4, 6, 16, 12);
    ctx.fillStyle = '#57523e';
    ctx.fillRect(5, 7, 14, 10);
    ctx.fillStyle = '#1c1a12';
    for (let y = 9; y <= 15; y += 2) {
      ctx.fillRect(7, y, 10, 1);
    }
    return c;
  }

  if (kind === 'papers') {
    ctx.fillStyle = '#4f4627';
    ctx.fillRect(6, 10, 6, 7);
    ctx.fillRect(13, 13, 6, 5);
    ctx.fillStyle = '#e6dec1';
    ctx.fillRect(5, 9, 6, 7);
    ctx.fillRect(12, 12, 6, 5);
    ctx.fillStyle = '#9e9578';
    ctx.fillRect(6, 11, 4, 1);
    ctx.fillRect(6, 13, 3, 1);
    ctx.fillRect(13, 14, 4, 1);
    return c;
  }

  if (kind === 'ceilingTile') {
    ctx.fillStyle = '#473f23';
    ctx.fillRect(5, 8, 15, 11);
    ctx.fillStyle = '#c4be9f';
    ctx.fillRect(4, 7, 14, 10);
    ctx.fillStyle = '#9c967a';
    ctx.fillRect(10, 11, 8, 6);
    ctx.fillStyle = '#736d54';
    ctx.fillRect(7, 9, 1, 1);
    ctx.fillRect(13, 9, 1, 1);
    ctx.fillRect(6, 14, 1, 1);
    return c;
  }

  if (kind === 'cone') {
    // Yellow wet-floor A-frame sign
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(7, 17, 10, 3);
    ctx.fillStyle = '#1f1a0d';
    ctx.fillRect(8, 8, 8, 10);
    ctx.fillStyle = '#e8c229';
    ctx.fillRect(9, 9, 6, 8);
    ctx.fillStyle = '#b89416';
    ctx.fillRect(14, 9, 1, 8);
    ctx.fillStyle = '#1f1a0d';
    ctx.fillRect(11, 11, 2, 3);
    ctx.fillRect(11, 15, 2, 1);
    return c;
  }

  if (kind === 'chair') {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(6, 16, 12, 4);
    ctx.fillStyle = '#1d1b15';
    ctx.fillRect(7, 6, 10, 11);
    ctx.fillStyle = variant % 2 === 0 ? '#4d5c6b' : '#5e4b3c';
    ctx.fillRect(8, 7, 8, 4);
    ctx.fillRect(8, 12, 8, 4);
    ctx.fillStyle = '#2d333a';
    ctx.fillRect(8, 11, 8, 1);
    return c;
  }

  if (kind === 'crate') {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(5, 17, 15, 4);
    ctx.fillStyle = '#261b0f';
    ctx.fillRect(4, 5, 16, 14);
    ctx.fillStyle = '#997546';
    ctx.fillRect(5, 6, 14, 7);
    ctx.fillStyle = '#755630';
    ctx.fillRect(5, 13, 14, 5);
    ctx.fillStyle = '#b38e59';
    ctx.fillRect(6, 7, 12, 1);
    // Tape strip
    ctx.fillStyle = '#c9b385';
    ctx.fillRect(10, 6, 4, 8);
    return c;
  }

  if (kind === 'plant') {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(6, 17, 12, 4);
    ctx.fillStyle = '#241710';
    ctx.fillRect(7, 11, 10, 8);
    ctx.fillStyle = '#7d4d32';
    ctx.fillRect(8, 12, 8, 6);
    ctx.fillStyle = '#5c3621';
    ctx.fillRect(8, 16, 8, 2);
    // Wilted muted olive leaves
    ctx.fillStyle = '#1b2414';
    ctx.fillRect(5, 4, 14, 9);
    ctx.fillStyle = '#4e6338';
    ctx.fillRect(6, 6, 5, 5);
    ctx.fillRect(13, 5, 5, 6);
    ctx.fillRect(9, 4, 6, 5);
    ctx.fillStyle = '#6c824c';
    ctx.fillRect(10, 5, 3, 2);
    ctx.fillRect(7, 7, 2, 2);
    return c;
  }

  // Desk with retro beige CRT monitor
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(2, 18, 20, 4);
  ctx.fillStyle = '#21180d';
  ctx.fillRect(1, 5, 22, 15);
  ctx.fillStyle = '#856742';
  ctx.fillRect(2, 6, 20, 8);
  ctx.fillStyle = '#61492c';
  ctx.fillRect(2, 14, 20, 5);
  ctx.fillStyle = '#3d2d1a';
  ctx.fillRect(4, 15, 6, 3);
  ctx.fillRect(14, 15, 6, 3);
  ctx.fillStyle = '#b59c6b';
  ctx.fillRect(6, 16, 2, 1);
  ctx.fillRect(16, 16, 2, 1);
  // Retro CRT monitor on top
  ctx.fillStyle = '#26241d';
  ctx.fillRect(8, 1, 8, 8);
  ctx.fillStyle = '#d1cab0';
  ctx.fillRect(9, 2, 6, 6);
  ctx.fillStyle = variant % 2 === 0 ? '#2b473a' : '#1f2622';
  ctx.fillRect(10, 3, 4, 3);
  if (variant % 2 === 0) {
    ctx.fillStyle = '#6ec492';
    ctx.fillRect(11, 4, 2, 1);
  }
  return c;
}

export function drawWallDecal(
  ctx: CanvasRenderingContext2D,
  decal: WallDecal,
  px: number,
  py: number,
  time: number
): void {
  if (decal.kind === 'outlet') {
    ctx.fillStyle = '#e0d6b2';
    ctx.fillRect(px + 10, py + 17, 4, 3);
    ctx.fillStyle = '#262112';
    ctx.fillRect(px + 11, py + 18, 1, 1);
    ctx.fillRect(px + 12, py + 18, 1, 1);
    return;
  }

  if (decal.kind === 'crack') {
    ctx.fillStyle = '#473c20';
    ctx.fillRect(px + 7, py + 10, 1, 3);
    ctx.fillRect(px + 8, py + 12, 1, 3);
    ctx.fillRect(px + 9, py + 14, 1, 3);
    ctx.fillRect(px + 6, py + 13, 1, 2);
    return;
  }

  if (decal.kind === 'arrow') {
    ctx.fillStyle = '#2c2515';
    ctx.fillRect(px + 7, py + 13, 8, 2);
    if (decal.variant % 2 === 0) {
      ctx.fillRect(px + 13, py + 11, 2, 6);
      ctx.fillRect(px + 15, py + 12, 1, 4);
      ctx.fillRect(px + 16, py + 13, 1, 2);
    } else {
      ctx.fillRect(px + 7, py + 11, 2, 6);
      ctx.fillRect(px + 6, py + 12, 1, 4);
      ctx.fillRect(px + 5, py + 13, 1, 2);
    }
    return;
  }

  if (decal.kind === 'stain') {
    ctx.fillStyle = '#382f18';
    ctx.globalAlpha = 0.65;
    ctx.fillRect(px + 5, py + 9, 2, 9);
    ctx.fillRect(px + 7, py + 10, 1, 6);
    ctx.fillRect(px + 16, py + 9, 1, 8);
    ctx.globalAlpha = 1;
    return;
  }

  // Glowing vintage "EXIT" / "SALIDA" sign
  const pulse = 0.8 + Math.sin(time * 5 + decal.tx) * 0.2;
  ctx.fillStyle = '#182419';
  ctx.fillRect(px + 5, py + 9, 14, 6);
  ctx.fillStyle = decal.variant % 3 === 0 ? '#d9483b' : '#4ec971';
  ctx.globalAlpha = pulse;
  ctx.fillRect(px + 6, py + 10, 12, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px + 7, py + 11, 2, 2);
  ctx.fillRect(px + 10, py + 11, 2, 2);
  ctx.fillRect(px + 13, py + 11, 2, 2);
  ctx.fillRect(px + 16, py + 11, 1, 2);
  ctx.globalAlpha = 1;
}

function buildCharacterSprite(
  skin: SkinDef,
  dir: Direction,
  frame: number
): HTMLCanvasElement {
  // 16 x 20 crisp pixel character (drawn anchored at feet center)
  const [c, ctx] = makeCanvas(16, 20);
  const p = skin.palette;
  const bob = frame === 0 ? 0 : -1;
  const leftLegOff = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const rightLegOff = -leftLegOff;

  if (skin.style === 'ghost') {
    const floatY = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    ctx.fillStyle = p.outline;
    ctx.fillRect(4, 2 + floatY, 8, 1);
    ctx.fillRect(3, 3 + floatY, 10, 13);
    ctx.fillRect(3, 16 + floatY, 3, 2);
    ctx.fillRect(7, 16 + floatY, 2, 2);
    ctx.fillRect(10, 16 + floatY, 3, 2);

    ctx.fillStyle = p.shirt;
    ctx.fillRect(4, 3 + floatY, 8, 12);
    ctx.fillRect(4, 15 + floatY, 2, 2);
    ctx.fillRect(7, 15 + floatY, 2, 2);
    ctx.fillRect(10, 15 + floatY, 2, 2);

    ctx.fillStyle = p.shirtShade;
    ctx.fillRect(4, 13 + floatY, 8, 2);
    ctx.fillRect(10, 4 + floatY, 2, 10);

    // Eyes
    if (dir !== 'up') {
      ctx.fillStyle = p.accent;
      if (dir === 'down') {
        ctx.fillRect(5, 7 + floatY, 2, 2);
        ctx.fillRect(9, 7 + floatY, 2, 2);
      } else if (dir === 'left') {
        ctx.fillRect(4, 7 + floatY, 2, 2);
        ctx.fillRect(8, 7 + floatY, 1, 2);
      } else {
        ctx.fillRect(7, 7 + floatY, 1, 2);
        ctx.fillRect(10, 7 + floatY, 2, 2);
      }
    }
    return c;
  }

  // Backpack when facing sideways or away
  if (p.pack && dir !== 'up') {
    ctx.fillStyle = p.outline;
    if (dir === 'left') ctx.fillRect(11, 9 + bob, 3, 6);
    if (dir === 'right') ctx.fillRect(2, 9 + bob, 3, 6);
    ctx.fillStyle = p.pack;
    if (dir === 'left') ctx.fillRect(11, 10 + bob, 2, 4);
    if (dir === 'right') ctx.fillRect(3, 10 + bob, 2, 4);
  }

  // Legs
  ctx.fillStyle = p.outline;
  ctx.fillRect(4, 14, 3, 5 + Math.max(0, leftLegOff));
  ctx.fillRect(9, 14, 3, 5 + Math.max(0, rightLegOff));

  ctx.fillStyle = p.pants;
  ctx.fillRect(5, 14, 2, 3 + leftLegOff);
  ctx.fillRect(9, 14, 2, 3 + rightLegOff);
  if (skin.style === 'cyclops') {
    ctx.fillStyle = p.accent;
    ctx.fillRect(5, 14, 2, 1);
    ctx.fillRect(9, 14, 2, 1);
  }

  ctx.fillStyle = p.shoes;
  ctx.fillRect(5, 17 + leftLegOff, 2, 2);
  ctx.fillRect(9, 17 + rightLegOff, 2, 2);

  // Torso outline
  ctx.fillStyle = p.outline;
  ctx.fillRect(3, 8 + bob, 10, 7);

  // Torso fill
  ctx.fillStyle = p.shirt;
  ctx.fillRect(4, 9 + bob, 8, 5);
  ctx.fillStyle = p.shirtShade;
  ctx.fillRect(4, 13 + bob, 8, 1);

  // Arms swing
  const armL = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  ctx.fillStyle = p.outline;
  ctx.fillRect(2, 9 + bob + Math.max(0, armL), 2, 5);
  ctx.fillRect(12, 9 + bob + Math.max(0, -armL), 2, 5);
  ctx.fillStyle = p.shirtShade;
  ctx.fillRect(3, 10 + bob + Math.max(0, armL), 1, 3);
  ctx.fillRect(12, 10 + bob + Math.max(0, -armL), 1, 3);
  if (skin.style === 'cyclops') {
    ctx.fillStyle = p.accent;
    ctx.fillRect(3, 12 + bob + Math.max(0, armL), 1, 1);
    ctx.fillRect(12, 12 + bob + Math.max(0, -armL), 1, 1);
  }

  // Style-specific torso details
  if (dir === 'down') {
    if (skin.style === 'office') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(7, 9 + bob, 2, 4);
    } else if (skin.style === 'firefighter') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(4, 12 + bob, 8, 1);
      ctx.fillRect(7, 9 + bob, 2, 5);
    } else if (skin.style === 'hazmat') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(7, 9 + bob, 1, 5);
      ctx.fillRect(4, 12 + bob, 8, 1);
    } else if (skin.style === 'meg') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(5, 9 + bob, 6, 4);
      ctx.fillStyle = '#8fa3b8';
      ctx.fillRect(6, 10 + bob, 2, 1);
    } else if (skin.style === 'explorer') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(5, 9 + bob, 1, 5);
      ctx.fillRect(10, 9 + bob, 1, 5);
    } else if (skin.style === 'astronaut') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(5, 10 + bob, 2, 2);
      ctx.fillStyle = '#4a7bb0';
      ctx.fillRect(9, 10 + bob, 2, 1);
    } else if (skin.style === 'golden') {
      ctx.fillStyle = p.accent;
      ctx.fillRect(7, 9 + bob, 2, 5);
      ctx.fillRect(4, 10 + bob, 1, 1);
      ctx.fillRect(11, 10 + bob, 1, 1);
    } else if (skin.style === 'cyclops') {
      // Yellow utility belt, crimson buckle & diagonal chest harness
      ctx.fillStyle = p.accent;
      ctx.fillRect(4, 13 + bob, 8, 1);
      ctx.fillRect(7, 12 + bob, 2, 2);
      ctx.fillStyle = '#d92323';
      ctx.fillRect(7, 13 + bob, 1, 1);
      ctx.fillStyle = p.accent;
      ctx.fillRect(5, 9 + bob, 1, 1);
      ctx.fillRect(6, 10 + bob, 1, 1);
      ctx.fillRect(7, 11 + bob, 1, 1);
      ctx.fillRect(8, 12 + bob, 1, 1);
    }
  } else if (dir === 'up' && p.pack) {
    ctx.fillStyle = p.outline;
    ctx.fillRect(4, 9 + bob, 8, 6);
    ctx.fillStyle = p.pack;
    ctx.fillRect(5, 10 + bob, 6, 4);
  }
  if (skin.style === 'cyclops' && dir !== 'down') {
    ctx.fillStyle = p.accent;
    ctx.fillRect(4, 13 + bob, 8, 1);
    if (dir === 'up') {
      ctx.fillRect(10, 9 + bob, 1, 1);
      ctx.fillRect(9, 10 + bob, 1, 1);
      ctx.fillRect(8, 11 + bob, 1, 1);
      ctx.fillRect(7, 12 + bob, 1, 1);
    }
  }

  // Head outline
  ctx.fillStyle = p.outline;
  ctx.fillRect(4, 1 + bob, 8, 8);
  ctx.fillRect(3, 2 + bob, 10, 6);

  // Full helmet/hood skins vs regular head
  if (
    skin.style === 'hazmat' ||
    skin.style === 'astronaut' ||
    skin.style === 'golden'
  ) {
    ctx.fillStyle = p.headgear ?? p.hair;
    ctx.fillRect(4, 2 + bob, 8, 6);
    ctx.fillStyle = p.headgearShade ?? p.shirtShade;
    ctx.fillRect(4, 2 + bob, 8, 1);

    if (dir !== 'up' && p.visor) {
      ctx.fillStyle = skin.style === 'golden' ? '#e8bd3e' : '#1b242c';
      if (dir === 'down') {
        ctx.fillRect(5, 4 + bob, 6, 3);
        ctx.fillStyle = p.visor;
        ctx.fillRect(6, 4 + bob, 4, 2);
        if (skin.style === 'golden') {
          ctx.fillStyle = '#120f08';
          ctx.fillRect(6, 5 + bob, 1, 1);
          ctx.fillRect(9, 5 + bob, 1, 1);
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.65;
          ctx.fillRect(6, 4 + bob, 1, 1);
          ctx.globalAlpha = 1;
        }
      } else if (dir === 'left') {
        ctx.fillRect(4, 4 + bob, 4, 3);
        ctx.fillStyle = p.visor;
        ctx.fillRect(4, 4 + bob, 3, 2);
      } else {
        ctx.fillRect(8, 4 + bob, 4, 3);
        ctx.fillStyle = p.visor;
        ctx.fillRect(9, 4 + bob, 3, 2);
      }
    }
  } else if (skin.style === 'cyclops') {
    // Open-top blue cowl & brown hair tuft
    ctx.fillStyle = p.headgear!;
    ctx.fillRect(4, 2 + bob, 8, 6);
    ctx.fillStyle = p.hair;
    ctx.fillRect(5, 1 + bob, 6, 2);
    ctx.fillRect(6, 2 + bob, 4, 1);

    if (dir === 'up') {
      ctx.fillStyle = p.hair;
      ctx.fillRect(4, 2 + bob, 8, 2);
    } else if (dir === 'down') {
      ctx.fillStyle = p.skin;
      ctx.fillRect(5, 6 + bob, 6, 2);
      // Gold wraparound visor housing & ruby-quartz slit
      ctx.fillStyle = p.accent;
      ctx.fillRect(3, 4 + bob, 10, 2);
      ctx.fillRect(4, 3 + bob, 8, 1);
      ctx.fillStyle = p.visor!;
      ctx.fillRect(4, 4 + bob, 8, 1);
      ctx.fillStyle = '#ff7575';
      ctx.fillRect(5, 4 + bob, 2, 1);
    } else if (dir === 'left') {
      ctx.fillStyle = p.skin;
      ctx.fillRect(4, 6 + bob, 4, 2);
      ctx.fillStyle = p.accent;
      ctx.fillRect(3, 4 + bob, 7, 2);
      ctx.fillRect(3, 3 + bob, 5, 1);
      ctx.fillStyle = p.visor!;
      ctx.fillRect(3, 4 + bob, 5, 1);
    } else {
      ctx.fillStyle = p.skin;
      ctx.fillRect(8, 6 + bob, 4, 2);
      ctx.fillStyle = p.accent;
      ctx.fillRect(6, 4 + bob, 7, 2);
      ctx.fillRect(8, 3 + bob, 5, 1);
      ctx.fillStyle = p.visor!;
      ctx.fillRect(8, 4 + bob, 5, 1);
    }
  } else {
    // Face skin
    ctx.fillStyle = p.skin;
    ctx.fillRect(4, 3 + bob, 8, 5);

    // Hair / cap / helmet top
    ctx.fillStyle = p.headgear ?? p.hair;
    ctx.fillRect(4, 2 + bob, 8, 2);
    if (dir === 'up') {
      ctx.fillRect(4, 2 + bob, 8, 5);
    } else if (dir === 'left') {
      ctx.fillRect(8, 3 + bob, 4, 3);
    } else if (dir === 'right') {
      ctx.fillRect(4, 3 + bob, 4, 3);
    } else {
      ctx.fillRect(4, 3 + bob, 1, 2);
      ctx.fillRect(11, 3 + bob, 1, 2);
    }

    // Explorer cap brim
    if (skin.style === 'explorer') {
      ctx.fillStyle = p.headgearShade ?? p.headgear!;
      if (dir === 'down') ctx.fillRect(4, 4 + bob, 8, 1);
      if (dir === 'left') ctx.fillRect(2, 4 + bob, 4, 1);
      if (dir === 'right') ctx.fillRect(10, 4 + bob, 4, 1);
    }

    // Firefighter / MEG helmet ridge & brim
    if (skin.style === 'firefighter' || skin.style === 'meg') {
      ctx.fillStyle = p.headgearShade!;
      ctx.fillRect(3, 3 + bob, 10, 2);
      if (skin.style === 'firefighter') {
        ctx.fillStyle = p.accent;
        ctx.fillRect(7, 2 + bob, 2, 2);
      } else if (skin.style === 'meg' && dir === 'down' && p.visor) {
        ctx.fillStyle = p.visor;
        ctx.fillRect(5, 4 + bob, 6, 1);
      }
    }

    // Eyes
    if (dir !== 'up') {
      ctx.fillStyle = '#14110b';
      if (dir === 'down') {
        ctx.fillRect(6, 5 + bob, 1, 2);
        ctx.fillRect(9, 5 + bob, 1, 2);
      } else if (dir === 'left') {
        ctx.fillRect(5, 5 + bob, 1, 2);
      } else {
        ctx.fillRect(10, 5 + bob, 1, 2);
      }
    }
  }

  return c;
}

export function getSpriteBank(): SpriteBank {
  if (cachedBank) return cachedBank;

  const floors = {} as Record<SectorId, HTMLCanvasElement[]>;
  const wallCaps = {} as Record<SectorId, HTMLCanvasElement[]>;
  const wallFaces = {} as Record<SectorId, HTMLCanvasElement[]>;

  for (const sectorId of SECTOR_ORDER) {
    floors[sectorId] = [];
    wallCaps[sectorId] = [];
    wallFaces[sectorId] = [];
    for (let v = 0; v < 6; v++) {
      floors[sectorId].push(buildFloorTile(sectorId, v));
      wallCaps[sectorId].push(buildWallCapTile(sectorId, v));
      wallFaces[sectorId].push(buildWallFaceTile(sectorId, v));
    }
  }

  const skins = {} as Record<SkinId, Record<Direction, HTMLCanvasElement[]>>;
  const dirs: Direction[] = ['down', 'up', 'left', 'right'];
  for (const skin of SKINS) {
    skins[skin.id] = { down: [], up: [], left: [], right: [] };
    for (const dir of dirs) {
      skins[skin.id][dir] = [0, 1, 2].map((f) => buildCharacterSprite(skin, dir, f));
    }
  }

  const propKinds: PropKind[] = [
    'desk',
    'chair',
    'crate',
    'plant',
    'cone',
    'papers',
    'ceilingTile',
    'vent',
    'puddle',
  ];
  const props = {} as Record<PropKind, HTMLCanvasElement[]>;
  for (const kind of propKinds) {
    props[kind] = [buildProp(kind, 0), buildProp(kind, 1)];
  }

  cachedBank = { floors, wallCaps, wallFaces, skins, props };
  return cachedBank;
}

export function drawPickupSprite(
  ctx: CanvasRenderingContext2D,
  kind: PickupKind,
  cx: number,
  cy: number,
  time: number
): void {
  const bob = Math.round(Math.sin(time * 4.5 + cx * 0.1) * 1.5);
  const x = Math.round(cx) - 6;
  const y = Math.round(cy) - 8 + bob;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(Math.round(cx) - 4, Math.round(cy) + 2, 8, 3);

  if (kind === 'almond') {
    // Iconic Almond Water bottle
    ctx.fillStyle = '#121a14';
    ctx.fillRect(x + 4, y + 1, 4, 2);
    ctx.fillRect(x + 3, y + 3, 6, 8);
    ctx.fillStyle = '#d9c79e';
    ctx.fillRect(x + 5, y + 1, 2, 2);
    ctx.fillStyle = '#4fb37a';
    ctx.fillRect(x + 4, y + 4, 4, 6);
    ctx.fillStyle = '#e8dec1';
    ctx.fillRect(x + 4, y + 6, 4, 2);
    ctx.fillStyle = '#9be8bc';
    ctx.fillRect(x + 4, y + 4, 1, 2);
    return;
  }

  if (kind === 'battery') {
    ctx.fillStyle = '#14120c';
    ctx.fillRect(x + 4, y + 1, 4, 2);
    ctx.fillRect(x + 3, y + 3, 6, 8);
    ctx.fillStyle = '#d9b43b';
    ctx.fillRect(x + 5, y + 2, 2, 1);
    ctx.fillRect(x + 4, y + 4, 4, 2);
    ctx.fillStyle = '#33363b';
    ctx.fillRect(x + 4, y + 6, 4, 4);
    ctx.fillStyle = '#ffe97d';
    ctx.fillRect(x + 5, y + 7, 2, 1);
    return;
  }

  if (kind === 'tape') {
    // Retro amber VHS cassette
    ctx.fillStyle = '#120f09';
    ctx.fillRect(x + 1, y + 3, 10, 7);
    ctx.fillStyle = '#2d2b26';
    ctx.fillRect(x + 2, y + 4, 8, 5);
    ctx.fillStyle = '#f0cc54';
    ctx.fillRect(x + 3, y + 5, 6, 2);
    ctx.fillStyle = '#14120c';
    ctx.fillRect(x + 3, y + 7, 2, 1);
    ctx.fillRect(x + 7, y + 7, 2, 1);
    return;
  }

  if (kind === 'totem') {
    // Radiant carved golden celestial totem idol with miniature wings & sky-blue core
    const gleam = Math.floor(time * 5 + cx * 0.07) % 2 === 0;
    // Soft golden floor pool under the totem
    ctx.fillStyle = 'rgba(255, 224, 110, 0.28)';
    ctx.fillRect(Math.round(cx) - 6, Math.round(cy) + 1, 12, 4);
    // Tiny floating angelic wings on sides
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(x - 1, y + 2, 2, 3);
    ctx.fillRect(x - 2, y + 1, 1, 2);
    ctx.fillRect(x + 11, y + 2, 2, 3);
    ctx.fillRect(x + 13, y + 1, 1, 2);
    // Dark outline
    ctx.fillStyle = '#291c05';
    ctx.fillRect(x + 2, y - 3, 8, 14);
    ctx.fillRect(x + 1, y + 1, 10, 5);
    // Sculpted gold pillar & stepped base
    ctx.fillStyle = '#d99e1e';
    ctx.fillRect(x + 3, y - 2, 6, 12);
    ctx.fillRect(x + 2, y + 2, 8, 3);
    ctx.fillStyle = '#f7d24c';
    ctx.fillRect(x + 3, y - 2, 5, 10);
    ctx.fillRect(x + 2, y + 2, 7, 2);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(x + 4, y - 2, 2, 2);
    ctx.fillRect(x + 3, y + 8, 6, 1);
    // Tiny halo crest atop the totem
    ctx.fillStyle = gleam ? '#ffffff' : '#ffe67a';
    ctx.fillRect(x + 4, y - 5, 4, 1);
    // Glowing sky-blue crystal core (echoes Danuñor's color)
    ctx.fillStyle = '#1f5c78';
    ctx.fillRect(x + 4, y + 1, 4, 4);
    ctx.fillStyle = gleam ? '#b8f3ff' : '#68c2e6';
    ctx.fillRect(x + 5, y + 2, 2, 2);
    if (gleam) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 5, y + 2, 1, 1);
    }
    return;
  }

  if (kind === 'gift') {
    // Festive pixel-art Christmas gift box with crimson wrap, golden ribbon & emerald holly bow
    const gleam = Math.floor(time * 5 + cx * 0.08) % 2 === 0;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.24)';
    ctx.fillRect(Math.round(cx) - 6, Math.round(cy) + 1, 12, 4);
    // Dark outline
    ctx.fillStyle = '#240b0b';
    ctx.fillRect(x + 1, y + 1, 10, 10);
    ctx.fillRect(x + 2, y - 2, 8, 3);
    // Crimson box body & slightly wider lid
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x + 2, y + 4, 8, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 2, y + 2, 8, 2);
    ctx.fillRect(x + 2, y + 4, 3, 5);
    // Vertical & horizontal golden ribbon
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(x + 5, y + 2, 2, 8);
    ctx.fillRect(x + 2, y + 5, 8, 2);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(x + 5, y + 2, 1, 8);
    // Emerald bow loops on top
    ctx.fillStyle = '#15803d';
    ctx.fillRect(x + 3, y - 1, 2, 2);
    ctx.fillRect(x + 7, y - 1, 2, 2);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 3, y - 1, 1, 1);
    ctx.fillRect(x + 7, y - 1, 1, 1);
    // Golden knot center + sparkle
    ctx.fillStyle = gleam ? '#ffffff' : '#ffe066';
    ctx.fillRect(x + 5, y, 2, 2);
    if (gleam) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 1, y - 2, 1, 1);
      ctx.fillRect(x + 10, y + 1, 1, 1);
    }
    return;
  }

  // Signal Beacon / Emergency Terminal
  const pulse = Math.floor(time * 6) % 2 === 0;
  ctx.fillStyle = '#14120a';
  ctx.fillRect(x + 1, y - 2, 10, 13);
  ctx.fillStyle = '#52575e';
  ctx.fillRect(x + 2, y - 1, 8, 11);
  ctx.fillStyle = pulse ? '#ffe066' : '#d49b2a';
  ctx.fillRect(x + 3, y, 6, 5);
  ctx.fillStyle = '#26292e';
  ctx.fillRect(x + 3, y + 6, 6, 3);
  ctx.fillStyle = pulse ? '#ffffff' : '#ffea8a';
  ctx.fillRect(x + 5, y - 5, 2, 3);
}

export function drawEntitySprite(
  ctx: CanvasRenderingContext2D,
  kind: EntityKind,
  cx: number,
  cy: number,
  time: number,
  chasing: boolean,
  stunned: boolean,
  lungeWindup: number,
  facing: 1 | -1 = 1,
  chargingOrb = false
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const step = Math.floor(time * (chasing ? 12 : 5)) % 4;
  const twitch = chasing ? ((step % 2) * 2 - 1) : 0;

  if (kind === 'safe') {
    const gleam = Math.sin(time * 5 + x * 0.1) > 0.25;
    // Heavy ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.fillRect(x - 10, y, 20, 4);
    // Steel feet
    ctx.fillStyle = '#1b1f26';
    ctx.fillRect(x - 8, y - 1, 3, 2);
    ctx.fillRect(x + 5, y - 1, 3, 2);
    // Outer outline
    ctx.fillStyle = '#101318';
    ctx.fillRect(x - 9, y - 18, 18, 17);
    // Steel vault body & bevel shading
    ctx.fillStyle = '#4a5360';
    ctx.fillRect(x - 8, y - 17, 16, 15);
    ctx.fillStyle = '#6f7a8a';
    ctx.fillRect(x - 8, y - 17, 16, 3);
    ctx.fillStyle = '#343b45';
    ctx.fillRect(x + 6, y - 14, 2, 12);
    ctx.fillRect(x - 8, y - 4, 16, 2);
    // Gold-trimmed recessed door
    ctx.fillStyle = '#d9a726';
    ctx.fillRect(x - 6, y - 13, 12, 9);
    ctx.fillStyle = '#2d333d';
    ctx.fillRect(x - 5, y - 12, 10, 7);
    // Left steel hinges
    ctx.fillStyle = '#8b96a6';
    ctx.fillRect(x - 7, y - 11, 2, 2);
    ctx.fillRect(x - 7, y - 8, 2, 2);
    // Gold combination dial & vault lever
    ctx.fillStyle = '#f2c738';
    ctx.fillRect(x - 1, y - 10, 4, 4);
    ctx.fillStyle = gleam ? '#fff6bf' : '#ffe066';
    ctx.fillRect(x, y - 9, 2, 2);
    ctx.fillStyle = '#e0b028';
    ctx.fillRect(x + 3, y - 10, 1, 4);
    if (gleam) {
      ctx.fillStyle = '#fff6bf';
      ctx.fillRect(x - 5, y - 16, 2, 1);
    }
    return;
  }

  if (kind === 'goldenEntity') {
    const bob = Math.round(Math.sin(time * 4.2 + cx * 0.08) * 2);
    const flutter = Math.floor(time * 6) % 2;
    const gleam = Math.sin(time * 7 + cx * 0.1) > 0.15;

    // Ground shadow with subtle warm golden reflection
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.fillRect(x - 7, y, 14, 3);
    ctx.fillStyle = stunned ? 'rgba(130,220,240,0.2)' : 'rgba(255,224,102,0.28)';
    ctx.fillRect(x - 5, y, 10, 2);

    // Floating 3-point golden crown
    ctx.fillStyle = '#2b1a04';
    ctx.fillRect(x - 5, y - 24 + bob, 2, 4);
    ctx.fillRect(x - 1, y - 25 + bob, 2, 5);
    ctx.fillRect(x + 3, y - 24 + bob, 2, 4);
    ctx.fillRect(x - 5, y - 22 + bob, 10, 2);
    ctx.fillStyle = '#f2b705';
    ctx.fillRect(x - 4, y - 23 + bob, 1, 2);
    ctx.fillRect(x + 3, y - 23 + bob, 1, 2);
    ctx.fillRect(x - 4, y - 22 + bob, 8, 1);
    ctx.fillStyle = gleam ? '#fff9d1' : '#ffe875';
    ctx.fillRect(x - 1, y - 24 + bob, 2, 2);

    // Small hovering gilded wing-fins
    const wingY = y - 16 + bob - flutter;
    ctx.fillStyle = '#2b1a04';
    ctx.fillRect(x - 10, wingY, 4, 6);
    ctx.fillRect(x - 9, wingY - 1, 2, 2);
    ctx.fillRect(x + 6, wingY, 4, 6);
    ctx.fillRect(x + 7, wingY - 1, 2, 2);
    ctx.fillStyle = stunned ? '#c9b36b' : '#ffe875';
    ctx.fillRect(x - 9, wingY + 1, 2, 3);
    ctx.fillRect(x + 7, wingY + 1, 2, 3);
    ctx.fillStyle = '#d99b04';
    ctx.fillRect(x - 9, wingY + 4, 2, 1);
    ctx.fillRect(x + 7, wingY + 4, 2, 1);

    // Outer bronze silhouette of hooded golden sovereign
    ctx.fillStyle = '#2b1a04';
    ctx.fillRect(x - 5, y - 19 + bob, 10, 2);
    ctx.fillRect(x - 6, y - 17 + bob, 12, 11);
    ctx.fillRect(x - 5, y - 6 + bob, 10, 3);
    ctx.fillRect(x - 3, y - 3 + bob, 6, 2);

    // Rich gold mantle & robes with bevel shading
    ctx.fillStyle = stunned ? '#b89f54' : '#f2b705';
    ctx.fillRect(x - 4, y - 18 + bob, 8, 2);
    ctx.fillRect(x - 5, y - 16 + bob, 10, 9);
    ctx.fillRect(x - 4, y - 7 + bob, 8, 3);
    ctx.fillRect(x - 2, y - 4 + bob, 4, 2);

    // Left bright gold highlight & right deep amber shadow
    ctx.fillStyle = stunned ? '#e3d08f' : '#ffe875';
    ctx.fillRect(x - 5, y - 16 + bob, 2, 8);
    ctx.fillRect(x - 4, y - 18 + bob, 3, 1);
    ctx.fillStyle = '#a66d08';
    ctx.fillRect(x + 3, y - 16 + bob, 2, 9);
    ctx.fillRect(x + 1, y - 7 + bob, 3, 3);
    ctx.fillRect(x - 2, y - 4 + bob, 4, 1);

    // Recessed dark teal hood face
    ctx.fillStyle = '#0d2629';
    ctx.fillRect(x - 3, y - 17 + bob, 6, 4);

    // Golden collar trim
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(x - 4, y - 13 + bob, 8, 1);

    // Central soul-crystal core inlaid in the chest
    ctx.fillStyle = '#0f363b';
    ctx.fillRect(x - 2, y - 11 + bob, 4, 5);
    ctx.fillStyle = stunned ? '#6b9ea3' : '#7cf7ff';
    ctx.fillRect(x - 1, y - 11 + bob, 2, 5);
    ctx.fillRect(x - 2, y - 10 + bob, 4, 3);

    drawGoldenEntityGlow(ctx, x, y + bob, time, stunned);
    return;
  }

  if (kind === 'angelDino') {
    drawAngelDanunor(ctx, x, y, time, chasing, stunned, lungeWindup, facing, chargingOrb);
    return;
  }

  if (isAltarBossKind(kind)) {
    drawAltarDanunor(ctx, kind, x, y, time, chasing, stunned, facing, chargingOrb);
    return;
  }

  if (kind === 'dinoJojo') {
    drawJojoDanunor(ctx, x, y, time, chasing, stunned, facing, chargingOrb);
    return;
  }

  if (kind === 'dinoZombie') {
    drawDinoZombieSprite(ctx, x, y, time, facing, false, stunned, 1, chasing);
    return;
  }

  if (kind === 'mega') {
    // Towering colossal void-wire entity for special zones
    const stomp = Math.floor(time * (chasing ? 7 : 3.5)) % 4;
    const legA = stomp === 1 ? -3 : stomp === 3 ? 3 : 0;
    const sway = Math.round(Math.sin(time * (chasing ? 8 : 3)) * 1);

    // Huge heavy ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillRect(x - 13, y, 26, 6);

    // Thick tangled legs
    ctx.fillStyle = '#090707';
    ctx.fillRect(x - 9, y - 12, 4, 15 + legA);
    ctx.fillRect(x + 5, y - 12, 4, 15 - legA);
    ctx.fillRect(x - 2, y - 11, 4, 13);

    // Massive hunched shoulders & torso
    ctx.fillRect(x - 11, y - 29 + sway, 22, 18);
    ctx.fillRect(x - 14, y - 27 + sway, 28, 12);
    ctx.fillRect(x - 8, y - 33 + sway, 16, 6);

    // Sweeping clawed arms
    ctx.fillRect(x - 17, y - 24 + sway - Math.sign(legA), 4, 15);
    ctx.fillRect(x - 19, y - 10 + sway, 3, 5);
    ctx.fillRect(x - 15, y - 9 + sway, 2, 4);
    ctx.fillRect(x + 13, y - 24 + sway + Math.sign(legA), 4, 15);
    ctx.fillRect(x + 16, y - 10 + sway, 3, 5);
    ctx.fillRect(x + 13, y - 9 + sway, 2, 4);

    // Jagged wire crown / horns
    ctx.fillRect(x - 10, y - 38 + sway, 3, 7);
    ctx.fillRect(x - 12, y - 41 + sway, 2, 4);
    ctx.fillRect(x - 1, y - 40 + sway, 2, 8);
    ctx.fillRect(x + 7, y - 38 + sway, 3, 7);
    ctx.fillRect(x + 10, y - 41 + sway, 2, 4);

    // Dark crimson rib/wire striations & pulsing chest core
    ctx.fillStyle = '#3b1514';
    ctx.fillRect(x - 9, y - 26 + sway, 2, 10);
    ctx.fillRect(x + 7, y - 26 + sway, 2, 10);
    ctx.fillRect(x - 6, y - 20 + sway, 12, 2);
    ctx.fillStyle = stunned ? '#6ea4b0' : '#a8221e';
    ctx.fillRect(x - 3, y - 24 + sway, 6, 4);
    drawMegaEyes(ctx, x, y + sway, stunned);
    return;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 6, y + 1, 12, 4);

  if (kind === 'bacteria') {
    // Tall tangled black-wire humanoid silhouette
    const legA = step === 1 ? -2 : step === 3 ? 2 : 0;
    const armA = step % 2 === 0 ? -1 : 1;
    ctx.fillStyle = '#090806';
    // Legs
    ctx.fillRect(x - 4, y - 7, 2, 9 + legA);
    ctx.fillRect(x + 2, y - 7, 2, 9 - legA);
    // Wiry elongated torso
    ctx.fillRect(x - 2 + twitch * 0.5, y - 17, 4, 11);
    ctx.fillRect(x - 5, y - 16 + armA, 10, 2);
    // Long twitching spindly arms
    ctx.fillRect(x - 7, y - 15 + armA, 2, 8);
    ctx.fillRect(x - 8, y - 8 + armA, 2, 4);
    ctx.fillRect(x + 5, y - 15 - armA, 2, 8);
    ctx.fillRect(x + 6, y - 8 - armA, 2, 4);
    // Crooked tangled head
    ctx.fillRect(x - 3 + twitch, y - 22, 6, 5);
    ctx.fillRect(x - 5 + twitch, y - 24, 2, 3);
    ctx.fillRect(x + 3 + twitch, y - 23, 2, 3);
    // Faint eerie wire highlights
    ctx.fillStyle = chasing ? '#59231e' : '#26231c';
    ctx.fillRect(x - 1, y - 16, 1, 7);
    ctx.fillRect(x + 1 + twitch, y - 21, 1, 3);
    if (chasing) {
      ctx.fillStyle = '#ff6b57';
      ctx.fillRect(x - 2 + twitch, y - 20, 1, 1);
      ctx.fillRect(x + 1 + twitch, y - 20, 1, 1);
    }
    return;
  }

  if (kind === 'smiler') {
    // Smoky pitch-dark wisp with glowing eyes & wide grin (glow drawn again post-lighting!)
    const bob = Math.round(Math.sin(time * 5 + cx * 0.05) * 1.5);
    ctx.fillStyle = stunned ? '#2e2b24' : '#080707';
    ctx.fillRect(x - 6, y - 16 + bob, 12, 12);
    ctx.fillRect(x - 7, y - 14 + bob, 14, 8);
    ctx.fillRect(x - 4, y - 18 + bob, 8, 2);
    ctx.fillRect(x - 4, y - 4 + bob, 3, 3);
    ctx.fillRect(x + 1, y - 4 + bob, 3, 2);
    drawSmilerFace(ctx, x, y + bob, stunned);
    return;
  }

  if (kind === 'ghost') {
    const bob = Math.round(Math.sin(time * 4.6 + cx * 0.08) * 2.2);
    const flutter = Math.floor(time * (chasing ? 10 : 5)) % 2;
    const reach = chasing || chargingOrb ? 1 : 0;

    // Faint spectral mist beneath the floating shroud
    ctx.fillStyle = chargingOrb ? 'rgba(130, 248, 238, 0.34)' : 'rgba(72, 196, 190, 0.22)';
    ctx.fillRect(x - 6, y - 1, 12, 3);

    ctx.save();
    ctx.globalAlpha = stunned ? 0.5 : chargingOrb ? 0.94 : 0.84;

    // Outer deep teal silhouette
    ctx.fillStyle = '#183a40';
    ctx.fillRect(x - 5, y - 22 + bob, 10, 2);
    ctx.fillRect(x - 6, y - 20 + bob, 12, 13);
    ctx.fillRect(x - 7, y - 17 + bob, 14, 9);

    // Pale luminous spectral shroud
    ctx.fillStyle = stunned ? '#8fb0b0' : '#d8fcf7';
    ctx.fillRect(x - 4, y - 21 + bob, 8, 2);
    ctx.fillRect(x - 5, y - 19 + bob, 10, 11);
    ctx.fillRect(x - 6, y - 16 + bob, 12, 7);

    // Cool mint shading & inner folds
    ctx.fillStyle = stunned ? '#6b8c8e' : '#8ee6dc';
    ctx.fillRect(x + 2, y - 19 + bob, 3, 11);
    ctx.fillRect(x - 6, y - 12 + bob, 2, 3);
    ctx.fillRect(x - 1, y - 10 + bob, 2, 2);

    // Fluttering ragged tattered hem
    ctx.fillStyle = stunned ? '#6b8c8e' : '#9ef0e6';
    ctx.fillRect(x - 6, y - 9 + bob + flutter, 2, 4 - flutter);
    ctx.fillRect(x - 3, y - 8 + bob + (1 - flutter), 2, 4);
    ctx.fillRect(x + 1, y - 8 + bob + flutter, 2, 4);
    ctx.fillRect(x + 4, y - 9 + bob + (1 - flutter), 2, 4 - (1 - flutter));

    // Outstretched grasping wispy arms
    const armY = y - 14 + bob + (reach ? -1 : 0);
    ctx.fillStyle = '#183a40';
    ctx.fillRect(x - 8 - reach, armY, 2 + reach, 3);
    ctx.fillRect(x + 7, armY, 2 + reach, 3);
    ctx.fillStyle = '#c8faf4';
    ctx.fillRect(x - 8 - reach, armY + 1, 2 + reach, 1);
    ctx.fillRect(x + 7, armY + 1, 2 + reach, 1);

    // Hollow sockets & haunting open mouth
    ctx.fillStyle = '#0b2024';
    ctx.fillRect(x - 3, y - 17 + bob, 2, 3);
    ctx.fillRect(x + 1, y - 17 + bob, 2, 3);
    ctx.fillRect(x - 1, y - 13 + bob, 2, reach ? 3 : 2);

    ctx.restore();
    drawGhostGlow(ctx, x, y + bob, time, stunned, chargingOrb);
    return;
  }

  if (kind === 'hound') {
    // Low hunched pale crawler with matted black hair
    const crouch = lungeWindup > 0 ? 2 : 0;
    const hop = step % 2 === 0 ? 0 : -1;
    ctx.fillStyle = '#141210';
    ctx.fillRect(x - 7, y - 9 + crouch + hop, 14, 9);
    ctx.fillStyle = '#c4bab0';
    ctx.fillRect(x - 6, y - 8 + crouch + hop, 12, 6);
    ctx.fillStyle = '#998f86';
    ctx.fillRect(x - 6, y - 4 + crouch + hop, 12, 2);
    // Spindly limbs
    ctx.fillStyle = '#141210';
    ctx.fillRect(x - 6, y - 2 + (step === 1 ? -1 : 0), 2, 4);
    ctx.fillRect(x + 4, y - 2 + (step === 3 ? -1 : 0), 2, 4);
    // Matted dark hair
    ctx.fillStyle = '#1c1816';
    ctx.fillRect(x - 5, y - 10 + crouch + hop, 10, 4);
    ctx.fillRect(x - 4, y - 7 + crouch + hop, 2, 3);
    ctx.fillRect(x + 2, y - 7 + crouch + hop, 2, 3);
    // Eyes
    ctx.fillStyle = lungeWindup > 0 ? '#ffb84d' : '#ff4d4d';
    ctx.fillRect(x - 2, y - 6 + crouch + hop, 1, 2);
    ctx.fillRect(x + 1, y - 6 + crouch + hop, 1, 2);
    return;
  }

  // Partygoer: tall unsettling dull-yellow figure with red smile & floating red balloon
  const legA = step === 1 ? -1 : step === 3 ? 1 : 0;
  const balloonBob = Math.round(Math.sin(time * 3.5) * 2);
  // Balloon string
  ctx.fillStyle = '#d9d2be';
  ctx.fillRect(x + 6, y - 27 + balloonBob, 1, 14 - balloonBob);
  // Red balloon
  ctx.fillStyle = '#1f0d0c';
  ctx.fillRect(x + 4, y - 33 + balloonBob, 5, 6);
  ctx.fillStyle = '#d9382e';
  ctx.fillRect(x + 5, y - 32 + balloonBob, 3, 4);
  ctx.fillStyle = '#ff8c85';
  ctx.fillRect(x + 5, y - 32 + balloonBob, 1, 1);

  // Legs
  ctx.fillStyle = '#1f1a0c';
  ctx.fillRect(x - 4, y - 6, 3, 8 + legA);
  ctx.fillRect(x + 1, y - 6, 3, 8 - legA);
  ctx.fillStyle = '#b59a3a';
  ctx.fillRect(x - 3, y - 5, 2, 6 + legA);
  ctx.fillRect(x + 1, y - 5, 2, 6 - legA);

  // Tall torso
  ctx.fillStyle = '#1f1a0c';
  ctx.fillRect(x - 5, y - 16, 10, 11);
  ctx.fillStyle = '#d4b848';
  ctx.fillRect(x - 4, y - 15, 8, 9);
  ctx.fillStyle = '#b09632';
  ctx.fillRect(x + 2, y - 15, 2, 9);

  // Smooth eerie head
  ctx.fillStyle = '#1f1a0c';
  ctx.fillRect(x - 4, y - 23, 8, 8);
  ctx.fillStyle = '#dec252';
  ctx.fillRect(x - 3, y - 22, 6, 6);

  // Painted red grin & eyes
  ctx.fillStyle = '#a81914';
  ctx.fillRect(x - 2, y - 21, 1, 1);
  ctx.fillRect(x + 1, y - 21, 1, 1);
  ctx.fillRect(x - 2, y - 18, 4, 1);
  ctx.fillRect(x - 3, y - 19, 1, 1);
  ctx.fillRect(x + 2, y - 19, 1, 1);
}

export function drawSafeGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
): void {
  const pulse = Math.sin(time * 5 + x * 0.1);
  ctx.fillStyle = pulse > 0.2 ? '#fff6bf' : '#f2c738';
  ctx.fillRect(x, y - 9, 2, 2);
  if (pulse > 0.45) {
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(x - 5, y - 16, 2, 1);
    ctx.fillRect(x + 4, y - 13, 1, 1);
  }
}

export function drawMegaEyes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frozen: boolean
): void {
  ctx.fillStyle = frozen ? '#9beeff' : '#ff4d3d';
  ctx.fillRect(x - 5, y - 30, 3, 2);
  ctx.fillRect(x + 2, y - 30, 3, 2);
  ctx.fillStyle = frozen ? '#e0faff' : '#ffd166';
  ctx.fillRect(x - 1, y - 32, 2, 2);
  ctx.fillRect(x - 4, y - 30, 1, 1);
  ctx.fillRect(x + 3, y - 30, 1, 1);
  // Glowing fissure core
  ctx.fillStyle = frozen ? '#69d2e7' : '#e03e2f';
  ctx.fillRect(x - 2, y - 23, 4, 2);
}

export function drawSmilerFace(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  stunned: boolean
): void {
  ctx.fillStyle = stunned ? '#8c8570' : '#ffffff';
  // Glowing eyes
  ctx.fillRect(x - 4, y - 14, 2, 2);
  ctx.fillRect(x + 2, y - 14, 2, 2);
  // Wide curved grin
  ctx.fillRect(x - 5, y - 10, 1, 2);
  ctx.fillRect(x - 4, y - 9, 2, 2);
  ctx.fillRect(x - 2, y - 8, 4, 2);
  ctx.fillRect(x + 2, y - 9, 2, 2);
  ctx.fillRect(x + 4, y - 10, 1, 2);
  if (!stunned) {
    // Teeth gaps
    ctx.fillStyle = '#080707';
    ctx.fillRect(x - 3, y - 9, 1, 1);
    ctx.fillRect(x - 1, y - 8, 1, 1);
    ctx.fillRect(x + 1, y - 8, 1, 1);
    ctx.fillRect(x + 3, y - 9, 1, 1);
  }
}

export function drawGhostGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  stunned: boolean,
  carrying = false
): void {
  const pulse = Math.sin(time * (carrying ? 14 : 6) + x * 0.1) > 0;
  ctx.fillStyle = stunned ? '#648d8c' : carrying ? '#ffffff' : pulse ? '#e6fffc' : '#8ef7ea';
  ctx.fillRect(x - 3, y - 16, 1, 2);
  ctx.fillRect(x + 2, y - 16, 1, 2);
  if (carrying && !stunned) {
    ctx.fillStyle = 'rgba(142, 247, 234, 0.52)';
    ctx.fillRect(x - 9, y - 14, 2, 2);
    ctx.fillRect(x + 7, y - 14, 2, 2);
  }
}

export function drawGoldenEntityGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  stunned: boolean
): void {
  const pulse = Math.sin(time * 7 + x * 0.1) > 0;
  // Luminous soul-teal eyes inside the hood
  ctx.fillStyle = stunned ? '#7ca8ab' : pulse ? '#e8ffff' : '#8ef7ea';
  ctx.fillRect(x - 2, y - 16, 1, 2);
  ctx.fillRect(x + 1, y - 16, 1, 2);
  // Pulsing soul-crystal sparkle
  ctx.fillStyle = stunned ? '#8fbec2' : pulse ? '#ffffff' : '#b8fff6';
  ctx.fillRect(x - 1, y - 10, 2, 2);
  // Crown & shoulder gleams
  ctx.fillStyle = pulse ? '#fffbe0' : '#ffe875';
  ctx.fillRect(x - 1, y - 24, 2, 1);
  if (!stunned) {
    const orbitA = time * 2.8 + x * 0.05;
    const ox1 = Math.round(Math.cos(orbitA) * 11);
    const oy1 = Math.round(Math.sin(orbitA) * 4);
    const ox2 = Math.round(Math.cos(orbitA + Math.PI) * 11);
    const oy2 = Math.round(Math.sin(orbitA + Math.PI) * 4);
    ctx.fillStyle = '#ffe875';
    ctx.fillRect(x + ox1, y - 13 + oy1, 1, 1);
    ctx.fillStyle = '#8ef7ea';
    ctx.fillRect(x + ox2, y - 13 + oy2, 1, 1);
  }
}

export function drawEntityPreview(
  ctx: CanvasRenderingContext2D,
  kind: EntityKind,
  time: number
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  let scale = 3;
  let cx = Math.floor(w / (2 * scale));
  let cy = Math.floor((h - 10) / scale);

  if (kind === 'angelDino' || kind === 'dinoJojo' || isAltarBossKind(kind)) {
    scale = 2;
    cx = Math.floor(w / 4);
    cy = Math.floor((h - 8) / 2);
  } else if (kind === 'mega') {
    scale = 2;
    cx = Math.floor(w / 4);
    cy = Math.floor((h - 8) / 2);
  } else if (kind === 'partygoer') {
    scale = 2;
    cx = Math.floor(w / 4);
    cy = Math.floor((h - 12) / 2);
  } else if (kind === 'dinoZombie') {
    scale = 3;
    cx = Math.floor(w / 6);
    cy = Math.floor((h - 20) / 3);
  } else if (kind === 'safe') {
    cy = Math.floor((h - 18) / 3);
  } else if (kind === 'hound') {
    cy = Math.floor((h - 24) / 3);
  }

  ctx.save();
  ctx.scale(scale, scale);
  drawEntitySprite(ctx, kind, cx, cy, time, false, false, 0, 1, false);
  ctx.restore();
}

export function drawSkinPreview(
  ctx: CanvasRenderingContext2D,
  skinId: SkinId,
  frame: number,
  dir: Direction
): void {
  const bank = getSpriteBank();
  const sprite = bank.skins[skinId]?.[dir]?.[frame % 3];
  const skin = getSkinDef(skinId);
  if (!sprite) return;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  // Subtle shadow under feet
  const scale = Math.max(1, Math.floor(Math.min(ctx.canvas.width / 16, ctx.canvas.height / 20)));
  const dx = Math.floor((ctx.canvas.width - 16 * scale) / 2);
  const dy = Math.floor((ctx.canvas.height - 20 * scale) / 2);

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(dx + 4 * scale, dy + 17 * scale, 8 * scale, 2 * scale);

  if (skin.style === 'ghost') {
    ctx.globalAlpha = 0.9;
  }
  ctx.drawImage(sprite, dx, dy, 16 * scale, 20 * scale);
  ctx.globalAlpha = 1;
}

export function drawHeartIcon(
  ctx: CanvasRenderingContext2D,
  filled: boolean
): void {
  const rows = [
    '.XX.XX.',
    'XXXXXXX',
    'X#XXXXX',
    'XXXXXXX',
    '.XXXXX.',
    '..XXX..',
    '...X...',
  ];
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const s = Math.floor(ctx.canvas.width / 9);
  const ox = Math.floor((ctx.canvas.width - 7 * s) / 2);
  const oy = Math.floor((ctx.canvas.height - 7 * s) / 2);

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      if (filled) {
        ctx.fillStyle = ch === '#' ? '#ffb3ad' : '#d9483b';
      } else {
        ctx.fillStyle = '#3b3324';
      }
      ctx.fillRect(ox + c * s, oy + r * s, s, s);
    }
  }
}

export function drawSoulIcon(ctx: CanvasRenderingContext2D): void {
  const rows = [
    '....T..',
    '...TT..',
    '..TBT..',
    '.TBBBT.',
    'TBWWBBT',
    'TBWBBBT',
    '.TBBBT.',
    '..TTT..',
  ];
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const s = Math.max(1, Math.floor(Math.min(ctx.canvas.width / 8, ctx.canvas.height / 9)));
  const ox = Math.floor((ctx.canvas.width - 7 * s) / 2);
  const oy = Math.floor((ctx.canvas.height - 8 * s) / 2);

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      if (ch === 'T') ctx.fillStyle = '#42d4c2';
      else if (ch === 'B') ctx.fillStyle = '#8ef7ea';
      else if (ch === 'W') ctx.fillStyle = '#eafffc';
      ctx.fillRect(ox + c * s, oy + r * s, s, s);
    }
  }
}

export function drawUpgradeIcon(
  ctx: CanvasRenderingContext2D,
  id: UpgradeId
): void {
  const maps: Record<UpgradeId, string[]> = {
    speed: [
      '........',
      '....XXX.',
      '...XX...',
      '.XXXXX..',
      '...XXX..',
      '..XX....',
      '.X......',
      '........',
    ],
    stamina: [
      '..XXXX..',
      '.X....X.',
      '.X.YY.X.',
      '.X.YY.X.',
      '.X.YY.X.',
      '.X.YY.X.',
      '.XXXXXX.',
      '........',
    ],
    flashlight: [
      '....YYY.',
      '...YYYY.',
      '..XXYYY.',
      '.XXX.YY.',
      'XXX.....',
      'XX......',
      '........',
      '........',
    ],
    health: [
      '........',
      '.RR.RR..',
      'RRRRRRR.',
      'RRRRRRR.',
      '.RRRRR..',
      '..RRR...',
      '...R....',
      '........',
    ],
    radar: [
      '..XXXX..',
      '.X....X.',
      'X..YY..X',
      'X.Y..Y.X',
      'X..YY..X',
      '.X....X.',
      '..XXXX..',
      '........',
    ],
    multiplier: [
      '........',
      '.Y...Y..',
      '..Y.Y...',
      '...Y....',
      '..Y.Y...',
      '.Y...Y..',
      '........',
      '.XXXXX..',
    ],
  };

  const rows = maps[id];
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const s = Math.floor(ctx.canvas.width / 8);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      if (ch === 'X') ctx.fillStyle = '#d9cfa8';
      if (ch === 'Y') ctx.fillStyle = '#f0cc54';
      if (ch === 'R') ctx.fillStyle = '#e05347';
      ctx.fillRect(c * s, r * s, s, s);
    }
  }
}

export function drawWeaponIcon(
  ctx: CanvasRenderingContext2D,
  id: WeaponIconId
): void {
  // 12 x 8 crisp pixel silhouettes
  const maps: Record<WeaponIconId, string[]> = {
    pistol: [
      '............',
      '....XXXXXX..',
      '...XXXXXXXS.',
      '...SSS.SS...',
      '...WW.......',
      '...WW.......',
      '............',
      '............',
    ],
    ak47: [
      '............',
      '.....S..S...',
      'WW.XXXXXXXXS',
      'WWWWWSSSSS..',
      '....WW..SS..',
      '........SS..',
      '.........S..',
      '............',
    ],
    iceAk47: [
      '............',
      '.....I..I...',
      'BB.CCCICCCCI',
      'BBBBBCCBBC..',
      '....BB..CC..',
      '........CI..',
      '.........B..',
      '............',
    ],
    minigun: [
      '....XXXX....',
      '...X....X...',
      '.XXXXSSSSSSS',
      'XXXXSXXXXXXS',
      '.XXXXSSSSSSS',
      '...WW..WW...',
      '............',
      '............',
    ],
    adminCannon: [
      '....GG......',
      '..GGGGDDDDMM',
      '.DGGGGCCCCIM',
      'DDDMIMDDGGII',
      'DDDDDDDDGGIM',
      '..GGDD....MM',
      '..DD........',
      '............',
    ],
    iceAdminCannon: [
      '....II......',
      '..IICIBBBBCC',
      '.BIICCIIIIIC',
      'BBBCICBBCCII',
      'BBBBBBBBCCIC',
      '..CCBB....CC',
      '..BB........',
      '............',
    ],
    iceRevolver: [
      '............',
      '....CCCCCC..',
      '..SCCICCCCIS',
      '...CCC.II...',
      '...SS.......',
      '...SS.......',
      '............',
      '............',
    ],
    goldenMachete: [
      '........AH..',
      '.......AGGH.',
      '......AGGGH.',
      '.....AGGGH..',
      '...AAGGGH...',
      '...KAGH.....',
      '..KK.A......',
      '.GK.........',
    ],
    christmasMachete: [
      '........RI..',
      '.......RQQI.',
      '......QRQRI.',
      '.....RQRQI..',
      '...EEQRQI...',
      '...KERI.....',
      '..KK.E......',
      '.GK.........',
    ],
  };

  const rows = maps[id];
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const s = Math.max(1, Math.floor(Math.min(ctx.canvas.width / 12, ctx.canvas.height / 8)));
  const ox = Math.floor((ctx.canvas.width - 12 * s) / 2);
  const oy = Math.floor((ctx.canvas.height - 8 * s) / 2);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 12; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      if (ch === 'X') ctx.fillStyle = '#cfd4dc';
      if (ch === 'S') ctx.fillStyle = '#6f7782';
      if (ch === 'W') ctx.fillStyle = '#a86e3b';
      if (ch === 'B') ctx.fillStyle = '#2c7da0';
      if (ch === 'C') ctx.fillStyle = '#7ce2f7';
      if (ch === 'I') ctx.fillStyle = '#e8fbff';
      if (ch === 'G') ctx.fillStyle = '#f2c12e';
      if (ch === 'H') ctx.fillStyle = '#fff5b8';
      if (ch === 'A') ctx.fillStyle = '#b07810';
      if (ch === 'K') ctx.fillStyle = '#5c361a';
      if (ch === 'D') ctx.fillStyle = '#201a2e';
      if (ch === 'M') ctx.fillStyle = '#ff4df0';
      if (ch === 'R') ctx.fillStyle = '#dc2626';
      if (ch === 'Q') ctx.fillStyle = '#f8fafc';
      if (ch === 'E') ctx.fillStyle = '#16a34a';
      ctx.fillRect(ox + c * s, oy + r * s, s, s);
    }
  }
}

export function drawMacheteBlade(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  centered = true,
  scale = 1,
  christmas = false
): void {
  // Crisp horizontal machete sprite pointing +X (14 x 6 px)
  const ox = centered ? -7 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (scale !== 1) ctx.scale(scale, scale);

  // Subtle dark outline for high contrast over bright or dark carpets
  ctx.fillStyle = christmas ? '#1a0a0d' : '#1a1206';
  ctx.fillRect(ox - 1, -2, 5, 4);
  ctx.fillRect(ox + 3, -3, 2, 6);
  ctx.fillRect(ox + 4, -2, 10, 5);

  if (christmas) {
    // Golden pommel & candy-red leather grip
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(ox, -1, 1, 2);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(ox + 1, -1, 2, 2);

    // Emerald holly crossguard with tiny golden rivet
    ctx.fillStyle = '#15803d';
    ctx.fillRect(ox + 3, -2, 1, 5);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ox + 3, -1, 1, 3);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(ox + 3, 0, 1, 1);

    // Candy-cane striped crimson & snow-white broad blade
    for (let i = 0; i < 9; i++) {
      const stripe = i % 2 === 0;
      ctx.fillStyle = stripe ? '#dc2626' : '#f8fafc';
      ctx.fillRect(ox + 4 + i, -1, 1, 2);
      if (i >= 4) {
        ctx.fillStyle = stripe ? '#ef4444' : '#e0f2fe';
        ctx.fillRect(ox + 4 + i, 1, 1, 1);
      }
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(ox + 13, 0, 1, 1);

    // Gleaming frosty-cyan cutting edge
    ctx.fillStyle = '#e0fbff';
    ctx.fillRect(ox + 5, 1, 4, 1);
    ctx.fillRect(ox + 9, 2, 4, 1);
    ctx.fillRect(ox + 13, 1, 1, 1);
    ctx.restore();
    return;
  }

  // Gold pommel & dark leather grip
  ctx.fillStyle = '#f2c12e';
  ctx.fillRect(ox, -1, 1, 2);
  ctx.fillStyle = '#613819';
  ctx.fillRect(ox + 1, -1, 2, 2);

  // Crossguard
  ctx.fillStyle = '#b57b10';
  ctx.fillRect(ox + 3, -2, 1, 5);
  ctx.fillStyle = '#f5ca42';
  ctx.fillRect(ox + 3, -1, 1, 3);

  // Spine (deep amber)
  ctx.fillStyle = '#b57b10';
  ctx.fillRect(ox + 4, -1, 9, 1);

  // Broad golden blade body flaring toward tip
  ctx.fillStyle = '#f5c83b';
  ctx.fillRect(ox + 4, 0, 9, 1);
  ctx.fillRect(ox + 8, 1, 5, 1);
  ctx.fillRect(ox + 13, 0, 1, 1);

  // Gleaming specular cutting edge
  ctx.fillStyle = '#fff8c4';
  ctx.fillRect(ox + 5, 1, 4, 1);
  ctx.fillRect(ox + 9, 2, 4, 1);
  ctx.fillRect(ox + 13, 1, 1, 1);

  ctx.restore();
}

// 24 x 14 pixel-art sprites for Danuñor companion (facing right)
const DINO_PALETTE: Record<string, string> = {
  O: '#1b4259', // soft deep slate-blue plush outline
  B: '#68c2e6', // signature sky-blue / celeste plush body
  L: '#9ae2fb', // soft top plush highlight
  S: '#479bc1', // underside & limb crease shade
  D: '#2f7294', // recessed far-side paw shade
  W: '#f3f6f8', // bright plush white (throat, belly, tail bottom, paw pads)
  C: '#cad6e0', // cool soft shadow on white plush
  P: '#f27da7', // signature pink snout / tongue tip
  H: '#ffb2cf', // pink highlight
  K: '#c9527e', // pink lower shade
  E: '#ffffff', // embroidered eye sclera
  G: '#2a8c76', // teal-green eye iris ring
  I: '#10242c', // eye pupil
  T: '#c4d0da', // tiny fabric hanging loop highlight on top of head
  U: '#8898a6', // tiny fabric hanging loop shade
};

const DINO_FIRE_PALETTE: Record<string, string> = {
  O: '#3b1109', // deep charred crimson-brown outline
  B: '#e84a1f', // volcanic vermilion-orange plush body
  L: '#ff8a2b', // glowing tangerine top plush highlight
  S: '#b52b12', // ember crimson underside & crease shade
  D: '#7d190b', // recessed far-side paw shade
  W: '#ffe29a', // warm golden-cream plush (throat, belly, tail bottom, paw pads)
  C: '#e8a848', // warm amber shadow on golden-cream plush
  P: '#fff066', // glowing yellow snout / tongue tip
  H: '#ffffff', // hot white-yellow snout highlight
  K: '#ff9519', // fiery orange lower snout shade
  E: '#fff6b8', // bright glowing eye sclera
  G: '#ff7b00', // fierce amber iris ring
  I: '#2b0903', // dark ember eye pupil
  T: '#ffd447', // golden ember loop highlight on top of head
  U: '#d94c14', // ember loop shade
};

const DINO_ANGEL_PALETTE: Record<string, string> = {
  O: '#243c5e', // crisp celestial sapphire-slate outline
  B: '#86dfff', // radiant pearlescent sky-blue plush body
  L: '#d9f7ff', // luminous angelic top highlight
  S: '#4f9fd4', // serene cerulean underside shade
  D: '#356ea1', // recessed far-side paw shade
  W: '#ffffff', // pure gleaming angelic white plush
  C: '#dce8f5', // soft pearl shadow on white plush
  P: '#ff9ec4', // delicate rose-pink snout / tongue tip
  H: '#fff0f7', // bright snout highlight
  K: '#d66898', // rose-gold lower snout shade
  E: '#ffffff', // luminous eye sclera
  G: '#ffd84d', // radiant golden iris ring
  I: '#162b47', // deep celestial pupil
  T: '#fff6b8', // golden halo-loop highlight
  U: '#e5b22a', // golden halo-loop shade
};

const DINO_JOJO_PALETTE: Record<string, string> = {
  O: '#180a2e', // dark midnight violet outline
  B: '#7c3aed', // royal purple scales
  L: '#a78bfa', // lavender purple top highlight
  S: '#5b21b6', // deep violet underside crease shade
  D: '#3b0764', // recessed far-side paw shade
  W: '#fef08a', // golden belly scales
  C: '#eab308', // amber-gold belly shade
  P: '#c084fc', // purple snout
  H: '#f3e8ff', // snout highlight
  K: '#9333ea', // lower snout shade
  E: '#ffffff', // bright eye sclera
  G: '#fbbf24', // golden iris
  I: '#1e1b4b', // dark intense pupil
  T: '#facc15', // gold cap pin / chain highlight
  U: '#ca8a04', // gold shade
};

const DINO_GOD_PALETTE: Record<string, string> = {
  O: '#54340a', // regal gilded bronze outline
  B: '#9ae8ff', // transcendent celestial sky-blue plush body
  L: '#f0fdff', // blinding pearl-white top highlight
  S: '#5cb4e6', // noble azure crease shade
  D: '#3c84b5', // recessed far-side paw shade
  W: '#fffef5', // warm divine ivory-white plush
  C: '#f5e1a0', // soft gold-kissed shadow on white plush
  P: '#ffb3d1', // iconic gentle pink snout / tongue tip
  H: '#ffffff', // starlight snout highlight
  K: '#de78a2', // rose lower snout shade
  E: '#ffffff', // pure radiant eye sclera
  G: '#ffe047', // sovereign golden iris ring
  I: '#00c4ff', // glowing omniscient cyan pupil
  T: '#fff9c9', // gilded highlight
  U: '#f0bc26', // gilded shade
};

const DINO_MAGE_PALETTE: Record<string, string> = {
  O: '#1e2c59', // deep arcane indigo-slate outline
  B: '#68c2e6', // signature sky-blue Danuñor plush body
  L: '#a6e9ff', // crisp starlit sky-blue highlight
  S: '#4690c2', // underside & limb crease shade
  D: '#2e6391', // recessed far-side paw shade
  W: '#f7faff', // bright plush white (throat, belly, tail bottom, paw pads)
  C: '#cad6f0', // soft lavender-cool shadow on white plush
  P: '#f27da7', // signature pink snout / tongue tip
  H: '#ffc2d9', // pink highlight
  K: '#c9527e', // pink lower shade
  E: '#ffffff', // embroidered eye sclera
  G: '#8f63ff', // enchanted violet iris ring
  I: '#1a0f3d', // deep arcane eye pupil
  T: '#ffe066', // gold accent (hidden beneath wizard hat)
  U: '#d4a11e', // gold shade
};

const DINO_ELECTRIC_PALETTE: Record<string, string> = {
  O: '#132247', // crisp deep electric navy outline
  B: '#ffe03d', // vibrant lightning-yellow plush body
  L: '#fff7a8', // bright pale-volt highlight
  S: '#e09f14', // warm amber-gold underside shade
  D: '#a86c08', // recessed far-side paw shade
  W: '#e8fbff', // charged pale-cyan plush belly & paw pads
  C: '#8ee6ff', // electric sky-cyan shadow on belly
  P: '#ff6b7a', // rosy coral snout / tongue tip
  H: '#ffd1d6', // snout highlight
  K: '#cc4556', // snout lower shade
  E: '#ffffff', // bright eye sclera
  G: '#00d4ff', // glowing electric-cyan iris ring
  I: '#0b1a3d', // deep midnight pupil
  T: '#7cf7ff', // cyan spark loop highlight on top of head
  U: '#0099e6', // spark loop shade
};

const DINO_GOD_PET_PALETTE: Record<string, string> = {
  O: '#5c3c05', // warm gilded outline
  L: '#fff4bd', // radiant sunlit ivory-gold highlight
  B: '#fffdf2', // pure celestial ivory body
  S: '#f5dc82', // pale golden mid-shade
  W: '#ffd84d', // liquid gold trim
  D: '#d99b1e', // rich amber-gold shadow
  C: '#fff0a6', // soft golden belly glow
  P: '#f7b999', // gentle rose-gold snout
  H: '#ffffff', // pearl snout highlight
  K: '#d68a5c', // warm amber snout shade
  E: '#ffffff', // crisp sclera
  G: '#5ce1ff', // glowing sky-diamond iris
  I: '#1a335e', // deep sapphire pupil
  T: '#ffffff', // radiant crest highlight
  U: '#ffe066', // golden crest base
};

const DINO_SANTA_PALETTE: Record<string, string> = {
  O: '#3b0c0c', // deep festive dark crimson outline
  L: '#ff5252', // bright Santa red highlight
  B: '#dc2626', // classic Santa crimson plush coat
  S: '#991b1b', // rich burgundy shade
  W: '#f8fafc', // fluffy white fur trim
  D: '#7f1d1d', // recessed limb shade
  C: '#e2e8f0', // cool soft snow shadow on white fur
  P: '#f4a28c', // warm rosy snout
  H: '#ffd9cc', // snout highlight
  K: '#b85c48', // snout shade
  E: '#ffffff', // bright sclera
  G: '#22c55e', // festive holly emerald iris
  I: '#14261c', // deep pine pupil
  T: '#fff3b0', // gold bell highlight
  U: '#ffd84d', // gold trim
};

function getDinoPalette(petId: PetId): Record<string, string> {
  if (petId === 'dinoFire') return DINO_FIRE_PALETTE;
  if (petId === 'dinoElectric') return DINO_ELECTRIC_PALETTE;
  if (petId === 'dinoMage') return DINO_MAGE_PALETTE;
  if (petId === 'dinoJojoPet') return DINO_JOJO_PALETTE;
  if (petId === 'dinoSanta') return DINO_SANTA_PALETTE;
  if (petId === 'dinoGod') return DINO_GOD_PET_PALETTE;
  return DINO_PALETTE;
}

// Shared body/neck/head silhouette (paws and wagging tail tip are stamped per frame)
const DINO_BODY_ROWS: string[] = [
  '........................',
  '.......OOOO.............',
  '.....OOLLLLOO...........',
  '....OLLBBBBBOO...UT.....',
  '...OLBBBBBBBBBO..OOOO...',
  '...OBBBBBBBBBBOOOLBEGO..',
  '..OOBBBBBBBBBBBLLBBGIBO.',
  '..OBBBBBBBBBBBBBBBBBBBHO',
  '..OBBBBBBBBBBBBSWWBBBPKO',
  '..OOWWBBBBBBBBBD.OBBSSO.',
  '....OOBBBBBWBB....OOOO..',
  '.......OOOOOOO..........',
  '........................',
  '........................',
];

const cachedDinoFrames: Record<string, HTMLCanvasElement[]> = {};

function stampPixelGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  ox: number,
  oy: number,
  palette: Record<string, string>
): void {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const color = palette[row[c]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + c, oy + r, 1, 1);
    }
  }
}

function buildDinoFrames(petId: PetId): HTMLCanvasElement[] {
  return buildDinoFramesWithPalette(petId, getDinoPalette(petId));
}

function buildDinoFramesWithPalette(
  cacheKey: string,
  palette: Record<string, string>
): HTMLCanvasElement[] {
  const existing = cachedDinoFrames[cacheKey];
  if (existing) return existing;

  // Frame 0: idle, Frame 1: back paw lifted, Frame 2: front paw lifted
  const pawRows = [
    '.BBW.',
    'OBWWO',
    'OWWCO',
    '.OOO.',
  ];
  const farPawRows = [
    'DO',
    'CO',
    'O.',
  ];

  const frames: HTMLCanvasElement[] = [0, 1, 2].map((frame) => {
    const [c, ctx] = makeCanvas(24, 14);
    const bodyY = frame === 1 ? -1 : 0;

    // Tapered tail with light underside (wags up gently on frame 2)
    const tailWag = frame === 2 ? -1 : 0;
    const tailRows = [
      '.OOB',
      'OBBB',
      'OWWW',
      '.OOO',
    ];
    stampPixelGrid(ctx, tailRows, 0, 7 + bodyY + tailWag, palette);

    // Core domed body, slender neck with light throat & bulbous head
    stampPixelGrid(ctx, DINO_BODY_ROWS, 0, bodyY, palette);

    // Blend tail seam cleanly through left hip outline
    ctx.fillStyle = palette.B;
    ctx.fillRect(2, 7 + bodyY + Math.min(0, tailWag), 3, 2);
    ctx.fillStyle = palette.W;
    ctx.fillRect(2, 9 + bodyY + Math.min(0, tailWag), 3, 1);

    // Recessed far-side front paw peeking behind the chest
    const farDx = frame === 2 ? -1 : 0;
    const farLift = frame === 1 ? -1 : 0;
    stampPixelGrid(ctx, farPawRows, 15 + farDx, 9 + bodyY + farLift, palette);

    // Chunky rounded near paws with prominent light bottoms
    const backDx = frame === 1 ? 1 : 0;
    const backDy = frame === 1 ? -1 : 0;
    const frontDx = frame === 2 ? 1 : 0;
    const frontDy = frame === 2 ? -1 : 0;

    stampPixelGrid(ctx, pawRows, 5 + backDx, 9 + backDy, palette);
    stampPixelGrid(ctx, pawRows, 11 + frontDx, 9 + frontDy, palette);

    // Subtle soft stitch seam pixel along the domed back
    ctx.fillStyle = palette.B;
    ctx.fillRect(8, 2 + bodyY, 1, 1);

    return c;
  });

  cachedDinoFrames[cacheKey] = frames;
  return frames;
}

function drawFireDinoFlames(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  tick: number,
  scale = 1,
  allowOverflow = true
): void {
  const px = (x: number, y: number, color: string) => {
    if (!allowOverflow && (x < 0 || x >= 24 || y < 0 || y >= 14)) return;
    ctx.fillStyle = color;
    ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
  };

  const t = ((tick % 4) + 4) % 4;

  // Flickering ember crest along the domed back ridge
  px(6, 1, t % 2 === 0 ? '#ff6a14' : '#ff9c24');
  px(6, 0, t === 1 ? '#ffe866' : '#ff8c1a');
  px(8, 1, '#ff5412');
  px(8, 0, t % 2 === 0 ? '#ffe866' : '#ff7b1a');
  if (t === 0 || t === 3) px(8, -1, '#fff7a8');
  px(10, 1, t % 2 === 1 ? '#ff6a14' : '#ffae2b');
  if (t === 1 || t === 2) px(10, 0, '#ffe052');
  px(12, 2, '#ff6a14');
  if (t === 2) px(12, 1, '#ffcf40');

  // Tiny spark dancing on the tail tip
  px(0, 6, '#ff6214');
  px(1, 6, t % 2 === 0 ? '#ffae2b' : '#ff6a14');
  px(0, 5, t === 0 || t === 2 ? '#ffe866' : '#ff881a');
  if (t === 1) px(-1, 6, '#ff7b1a');
  if (t === 3) px(0, 4, '#fff7a8');
}

function drawElectricDinoSparks(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  tick: number,
  scale = 1,
  allowOverflow = true,
  charged = false
): void {
  const px = (x: number, y: number, color: string) => {
    if (!allowOverflow && (x < 0 || x >= 24 || y < 0 || y >= 14)) return;
    ctx.fillStyle = color;
    ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
  };

  const t = ((tick % 4) + 4) % 4;

  // Crackling tiny lightning-bolt crest along the domed back ridge
  px(6, 1, t % 2 === 0 ? '#7cf7ff' : '#fff57a');
  px(7, 0, t === 0 || t === 2 ? '#ffffff' : '#00d4ff');
  if (t === 1 || charged) px(8, -1, '#fff57a');
  px(9, 1, t % 2 === 1 ? '#00d4ff' : '#ffe84d');
  px(10, 0, t === 3 ? '#ffffff' : '#7cf7ff');
  if (t === 2 || charged) px(11, -1, '#7cf7ff');
  if (t === 0 || t === 3) px(12, 1, '#fff57a');

  // Snappy forked spark at the tail tip (classic lightning tail flair)
  px(0, 6, '#ffe84d');
  px(1, 5, t % 2 === 0 ? '#7cf7ff' : '#ffffff');
  px(0, 4, t === 1 || t === 3 ? '#ffffff' : '#00d4ff');
  if (t === 0 || t === 2) px(-1, 5, '#7cf7ff');
  if (t === 3 || charged) px(1, 3, '#fff57a');

  // Static cheek / horn antenna spark pips
  if (t === 0 || charged) {
    px(17, 2, '#7cf7ff');
    px(18, 1, '#ffffff');
  } else if (t === 2) {
    px(18, 2, '#fff57a');
    px(19, 1, '#7cf7ff');
  }
  if (t === 1 || charged) {
    px(14, 1, '#7cf7ff');
  }
  if (charged) {
    px(22, 4, '#7cf7ff');
    px(23, 3, '#ffffff');
    px(4, 2, '#fff57a');
    px(-1, 8, '#ffe84d');
  }
}

const STAND_PALETTE: Record<string, string> = {
  O: '#140921', // deep dark violet outline
  H: '#211538', // flowing spiky dark indigo hair
  J: '#493378', // hair highlight
  G: '#f5c842', // bright gold (headband, pauldrons, knuckles, belt)
  K: '#b37d14', // shaded gold
  S: '#9d6af2', // iconic lavender-violet muscular skin
  L: '#d2b5ff', // bright lilac highlight
  D: '#6638c2', // deep purple muscular shade
  R: '#d9325f', // flowing crimson-magenta scarf
  F: '#ff6b96', // scarf bright highlight
  E: '#7cf7ff', // glowing cyan eyes
  W: '#ffffff', // specular glint
  C: '#392266', // dark indigo gauntlets, loincloth, boots
  B: '#231340', // darker cloth/boot shade
};

const STAND_FRAMES_DATA: string[][] = [
  // Frame 0: Heroic hovering guard pose (20x24, facing right)
  [
    '...OO.OO..OO........',
    '..OHHOHHOOHJO.......',
    '.OHJHHHHHJHJHO......',
    '..OHHHJJHHHHHO......',
    '..OHHHOGGGGGGGO.....',
    '..OHHOSLSSWEWLO.....',
    '...OHOSSLSSLLSO.....',
    '..OOORFFRRRRROO.....',
    '.ORFRRGGLLSSGGKO....',
    'OORROGKLSLDSKGSO....',
    '.OO.OSDSLLSDSSSOOO..',
    '...OOSDDLLSDDSCCGLO.',
    '...OCOSDSDSDSOOCKWO.',
    '...OGKODSSDSDO.OOO..',
    '....OOOGGKKGGO......',
    '.....OOCBGCBCO......',
    '....OOSCCBCCSDO.....',
    '....OSLSCBCOSLO.....',
    '...OOSDO.O.OSDSO....',
    '...OCCO.....OCCO....',
    '..OCBGO.....OBGCO...',
    '..OBBO.......OBBO...',
    '...OO.........OO....',
    '....................',
  ],
  // Frame 1: Hover flutter (hair & scarf billow, guard shifts slightly)
  [
    '..OO..OO..OO........',
    '.OHHOOHHOOHHJO......',
    '..OHJHHHHJHJHJO.....',
    '..OHHJJHHHHHHO......',
    '..OHHHOGGGGGGGO.....',
    '..OHHOSLSSWEWLO.....',
    '...OHOSSLSSLLSO.....',
    '.OOOORFFRRRRROO.....',
    'OORFRRGGLLSSGGKO....',
    '.OOO.GKLSLDSKGSO....',
    '...OOSDSLLSDSSSOOO..',
    '...OCSDDLLSDDSCCGLO.',
    '...OGKOSDSDSDOOCKGO.',
    '....OOODSSDSDO.OOO..',
    '....OOOGGKKGGO......',
    '.....OOCBGCBCO......',
    '....OOSCCBCCSDO.....',
    '...OOSLSCBCOSLO.....',
    '...OSDO..O..OSDSO...',
    '...OCCO.....OCCO....',
    '..OCBGO.....OBGCO...',
    '..OBBO.......OBBO...',
    '...OO.........OO....',
    '....................',
  ],
  // Frame 2: Blazing right-arm punch thrust (mid-high)
  [
    '.OO..OO.OO..........',
    'OHHOOHHOOHJO........',
    '.OHJHHHHHJHJO.......',
    '..OHHHJJHHHHHO......',
    '...OHHOGGGGGGGO.....',
    '...OHOSLSSWEWLO.....',
    '....OOSSLSSLLSO.....',
    '.OOOORFFRRRRROO.....',
    'ORFRRRGGLLSSGGOOOOO.',
    '.OOO.GKLSLDSKSSCCGLO',
    '....OSDSLLSDDSSCCWGO',
    '..OOCSDDLLSDDOOOOOO.',
    '..OGKOSDSDSDO.......',
    '...OOOODSSDSDO......',
    '....OOOGGKKGGO......',
    '.....OOCBGCBCO......',
    '....OOSCCBCCSDO.....',
    '...OOSLSCBCOSLSO....',
    '..OOSDO..O..OSDSO...',
    '..OCCO.......OCCO...',
    '.OCBGO.......OBGCO..',
    '.OBBO.........OBBO..',
    '..OO...........OO...',
    '....................',
  ],
  // Frame 3: Blazing left-arm punch thrust (mid-low alternating barrage)
  [
    '..OO.OO..OO.........',
    '.OHHOHHOOHHJO.......',
    '..OHJHHHHJHJO.......',
    '...OHHJJHHHHHO......',
    '...OHHOGGGGGGGO.....',
    '...OHOSLSSWEWLO.....',
    '....OOSSLSSLLSO.....',
    'OOOOORFFRRRRROO.....',
    '.ORFRRGGLLSSGGKO....',
    '..OOOGKLSLDSKGSO....',
    '....OSDSLLSDSSSOOOO.',
    '...OOSDDLLSDSSSCCWGO',
    '...OCOSDSDSDSSSCCGLO',
    '...OGKODSSDSDOOOOOO.',
    '....OOOGGKKGGO......',
    '.....OOCBGCBCO......',
    '....OOSCCBCCSDO.....',
    '...OOSLSCBCOSLSO....',
    '..OOSDO..O..OSDSO...',
    '..OCCO.......OCCO...',
    '.OCBGO.......OBGCO..',
    '.OBBO.........OBBO..',
    '..OO...........OO...',
    '....................',
  ],
];

let cachedStandFrames: HTMLCanvasElement[] | null = null;

function buildStandFrames(): HTMLCanvasElement[] {
  if (cachedStandFrames) return cachedStandFrames;
  cachedStandFrames = STAND_FRAMES_DATA.map((rows) => {
    const [c, ctx] = makeCanvas(20, 24);
    stampPixelGrid(ctx, rows, 0, 0, STAND_PALETTE);
    return c;
  });
  return cachedStandFrames;
}

export function drawMenacingGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  scale = 1
): void {
  const sx = Math.round(x);
  const sy = Math.round(y);
  // Crisp pixel-art katakana "ゴ" with dakuten
  const plot = (px: number, py: number, w: number, h: number) => {
    ctx.fillRect(sx + px * scale, sy + py * scale, w * scale, h * scale);
  };
  ctx.fillStyle = '#12071f';
  plot(1, 2, 4, 1);
  plot(4, 3, 1, 3);
  plot(1, 5, 4, 1);
  plot(5, 0, 1, 2);
  plot(7, 1, 1, 1);

  ctx.fillStyle = color;
  plot(0, 1, 4, 1);
  plot(3, 2, 1, 3);
  plot(0, 4, 4, 1);
  // Dakuten dots
  plot(4, -1, 1, 2);
  plot(6, 0, 1, 1);
}

function drawStandAura(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  tick: number,
  scale: number,
  intense: boolean
): void {
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x * scale, oy + y * scale, w * scale, h * scale);
  };
  const t = ((tick % 4) + 4) % 4;
  const outer = intense ? 'rgba(124, 247, 255, 0.34)' : 'rgba(157, 106, 242, 0.3)';
  const inner = intense ? 'rgba(210, 140, 255, 0.5)' : 'rgba(186, 128, 255, 0.38)';
  const hot = intense ? 'rgba(255, 118, 186, 0.55)' : 'rgba(124, 247, 255, 0.38)';

  // Broad vertical spirit flame shroud behind shoulders and torso
  px(2, 4 - (t % 2), 14, 15, outer);
  px(4, 2 + (t === 1 ? -1 : 0), 10, 18, inner);
  // Rising aura tongues
  px(1, 6 - (t % 2) * 2, 2, 5, inner);
  px(14, 5 - ((t + 1) % 2) * 2, 2, 5, hot);
  px(6, -1 - (t === 0 || t === 3 ? 1 : 0), 2, 3, hot);
  px(11, 0 - (t === 1 || t === 2 ? 1 : 0), 2, 3, outer);
  if (intense) {
    px(0, 3 + (t % 2), 2, 10, outer);
    px(16, 4 + ((t + 1) % 2), 2, 9, hot);
    px(8, -2, 2, 2, '#d8faff');
  }
}

export function drawStandEyeGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  attacking: boolean
): void {
  const hoverY = attacking
    ? -3 + (Math.floor(time * 30) % 2)
    : -3 + Math.round(Math.sin(time * 3.8) * 1.5);
  const jitterX = attacking ? (Math.floor(time * 42) % 2 === 0 ? 1 : -1) : 0;
  const sx = Math.round(cx) + jitterX;
  const sy = Math.round(cy) + hoverY;
  // Eyes occupy sprite columns 10..12, row 5 in all frames (drawn at -10, -23)
  const ex = facing > 0 ? sx + 1 : sx - 2;
  const ey = sy - 18;

  ctx.fillStyle = attacking ? 'rgba(124, 247, 255, 0.42)' : 'rgba(124, 247, 255, 0.24)';
  ctx.fillRect(ex - 2, ey - 1, 5, 3);
  ctx.fillStyle = '#7cf7ff';
  ctx.fillRect(ex - 1, ey, 3, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ex, ey, 1, 1);
}

export function drawPetSprite(
  ctx: CanvasRenderingContext2D,
  petId: PetId,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  moving: boolean,
  happyTimer = 0,
  attacking = false,
  attackAngle = 0
): void {
  const sx = Math.round(cx);
  const sy = Math.round(cy);

  if (petId === 'starStand') {
    const frames = buildStandFrames();
    const frameIdx = attacking
      ? Math.floor(time * 28) % 2 === 0
        ? 2
        : 3
      : Math.sin(time * 3.8) > 0.2
        ? 1
        : 0;
    const hoverY = attacking
      ? -3 + (Math.floor(time * 30) % 2)
      : -3 + Math.round(Math.sin(time * 3.8) * 1.5);
    const jitterX = attacking ? (Math.floor(time * 42) % 2 === 0 ? 1 : -1) : 0;

    // Soft glowing phantom shadow directly on the floor
    ctx.fillStyle = attacking ? 'rgba(130, 74, 245, 0.46)' : 'rgba(104, 58, 212, 0.34)';
    ctx.fillRect(sx - 8, sy - 1, 16, 3);
    ctx.fillStyle = attacking ? 'rgba(124, 247, 255, 0.34)' : 'rgba(196, 154, 255, 0.22)';
    ctx.fillRect(sx - 5, sy, 10, 1);

    ctx.save();
    ctx.translate(sx + jitterX, sy + hoverY);
    if (facing < 0) {
      ctx.scale(-1, 1);
    }

    drawStandAura(ctx, -10, -23, Math.floor(time * (attacking ? 20 : 8)), 1, attacking);

    // Subtle spectral speed-blur afterimage behind body while punching
    if (attacking) {
      ctx.globalAlpha = 0.34;
      ctx.drawImage(frames[frameIdx === 2 ? 3 : 2], -12, -23);
    }

    ctx.globalAlpha = attacking ? 0.98 : 0.92;
    ctx.drawImage(frames[frameIdx], -10, -23);
    ctx.restore();
    ctx.globalAlpha = 1;

    // Bright fist-origin flash aimed along the punch barrage direction
    if (attacking) {
      const fx = Math.round(sx + Math.cos(attackAngle) * 11);
      const fy = Math.round(sy - 13 + Math.sin(attackAngle) * 7);
      ctx.fillStyle = Math.floor(time * 36) % 2 === 0 ? '#7cf7ff' : '#e0c2ff';
      ctx.fillRect(fx - 2, fy - 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx - 1, fy - 1, 2, 2);
    }

    // Crisp 4-point starlight sparkle when summoned or picking up an item
    if (happyTimer > 0) {
      const progress = 1 - Math.min(1, happyTimer / 1.1);
      const hy = sy - 29 - Math.round(progress * 6);
      ctx.globalAlpha = happyTimer < 0.35 ? happyTimer / 0.35 : 1;
      ctx.fillStyle = '#f5c842';
      ctx.fillRect(sx, hy - 2, 1, 5);
      ctx.fillRect(sx - 2, hy, 5, 1);
      ctx.fillStyle = '#7cf7ff';
      ctx.fillRect(sx, hy, 1, 1);
      ctx.globalAlpha = 1;
    }
    return;
  }

  if (petId === 'dinoMage') {
    drawMageDinoInWorld(ctx, sx, sy, facing, time, happyTimer, attacking, attackAngle);
    return;
  }

  if (petId === 'floppa') {
    drawFloppaInWorld(ctx, sx, sy, facing, time, moving, attacking, 1, 1, happyTimer);
    return;
  }

  if (petId === 'enderDragon') {
    drawEnderDragonInWorld(ctx, sx, sy, facing, time, attacking, happyTimer);
    return;
  }

  if (petId === 'miniV1') {
    drawMiniV1InWorld(ctx, sx, sy, facing, time, moving, happyTimer);
    return;
  }

  if (petId === 'dinoJojoPet') {
    drawJojoPetInWorld(ctx, sx, sy, facing, time, moving, happyTimer, attacking, attackAngle);
    return;
  }

  if (petId === 'dinoSanta') {
    drawSantaDinoInWorld(ctx, sx, sy, facing, time, moving, happyTimer, attacking);
    return;
  }

  if (petId === 'dinoGod') {
    drawGodDinoInWorld(ctx, sx, sy, facing, time, happyTimer);
    return;
  }

  const frames = buildDinoFrames(petId);
  const cycle = [0, 1, 0, 2];
  const frameIdx = moving ? cycle[Math.floor(time * 9) % 4] : 0;
  const idleBob = moving ? 0 : Math.sin(time * 3.2) > 0.65 ? -1 : 0;
  const happyHop = happyTimer > 0.7 ? -Math.round(Math.sin(((happyTimer - 0.7) / 0.4) * Math.PI) * 3) : 0;
  const isFire = petId === 'dinoFire';
  const isElectric = petId === 'dinoElectric';

  // Soft plush ground shadow
  ctx.fillStyle = isFire
    ? 'rgba(32,10,4,0.46)'
    : isElectric
      ? 'rgba(10,32,58,0.46)'
      : 'rgba(0,0,0,0.44)';
  ctx.fillRect(sx - 9, sy - 1, 18, 3);

  ctx.save();
  ctx.translate(sx, sy + idleBob + happyHop);
  if (facing < 0) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(frames[frameIdx], -12, -13);
  if (isFire) {
    const bodyY = frameIdx === 1 ? -1 : 0;
    drawFireDinoFlames(ctx, -12, -13 + bodyY, Math.floor(time * 11), 1, true);
  } else if (isElectric) {
    const bodyY = frameIdx === 1 ? -1 : 0;
    drawElectricDinoSparks(
      ctx,
      -12,
      -13 + bodyY,
      Math.floor(time * (attacking ? 24 : 13)),
      1,
      true,
      attacking
    );
  }
  ctx.restore();

  // Tiny cheerful heart when fetching a pickup for the player
  if (happyTimer > 0) {
    const progress = 1 - Math.min(1, happyTimer / 1.1);
    const hy = sy - 18 - Math.round(progress * 6);
    ctx.globalAlpha = happyTimer < 0.35 ? happyTimer / 0.35 : 1;
    ctx.fillStyle = isFire ? '#ff7b29' : isElectric ? '#00d4ff' : '#f27da7';
    ctx.fillRect(sx - 2, hy, 2, 2);
    ctx.fillRect(sx + 1, hy, 2, 2);
    ctx.fillRect(sx - 1, hy + 1, 3, 2);
    ctx.fillRect(sx, hy + 3, 1, 1);
    ctx.fillStyle = isFire ? '#ffe699' : isElectric ? '#fff59e' : '#ffd1e3';
    ctx.fillRect(sx - 2, hy, 1, 1);
    ctx.globalAlpha = 1;
  }
}

export function drawHeldPet(
  ctx: CanvasRenderingContext2D,
  petId: PetId,
  sx: number,
  sy: number,
  aimAngle: number,
  time: number,
  firing: boolean
): void {
  const frames = buildDinoFrames(petId);
  const frameIdx = firing ? (Math.floor(time * 18) % 2 === 0 ? 1 : 2) : 0;
  const flipped = Math.cos(aimAngle) < 0;
  const recoil = firing ? -1 - (Math.floor(time * 24) % 2) * 0.7 : 0;
  const bob = firing ? 0 : Math.sin(time * 4.5) * 0.6;
  const scale = 0.86;

  ctx.save();
  ctx.translate(Math.round(sx), Math.round(sy + bob));
  ctx.rotate(aimAngle);
  ctx.translate(recoil, 0);
  ctx.scale(scale, flipped ? -scale : scale);

  // Subtle snout flare when firing flamethrower
  if (firing && petId === 'dinoFire') {
    const pulse = Math.floor(time * 26) % 2;
    ctx.fillStyle = '#ff6d14';
    ctx.fillRect(10, -2 - pulse, 5 + pulse, 5 + pulse * 2);
    ctx.fillStyle = '#ffd93d';
    ctx.fillRect(11, -1, 3 + pulse, 3);
    ctx.fillStyle = '#fffbd1';
    ctx.fillRect(11, 0, 2, 1);
  }

  ctx.drawImage(frames[frameIdx], -10, -7);

  if (petId === 'dinoFire') {
    const bodyY = frameIdx === 1 ? -1 : 0;
    drawFireDinoFlames(
      ctx,
      -10,
      -7 + bodyY,
      Math.floor(time * (firing ? 18 : 11)),
      1,
      true
    );
  }
  ctx.restore();
}

export function drawPetPreview(
  ctx: CanvasRenderingContext2D,
  petId: PetId,
  frame: number
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  if (petId === 'starStand') {
    const frames = buildStandFrames();
    const frameIdx = ((frame % frames.length) + frames.length) % frames.length;
    const isPunch = frameIdx >= 2;
    const scale = Math.max(
      1,
      Math.floor(Math.min(ctx.canvas.width / 20, ctx.canvas.height / 24))
    );
    const bob = frameIdx === 1 ? -scale : 0;
    const dx = Math.floor((ctx.canvas.width - 20 * scale) / 2);
    const dy = Math.floor((ctx.canvas.height - 24 * scale) / 2) + bob;

    // Grounded violet floating shadow
    ctx.fillStyle = 'rgba(116, 66, 235, 0.38)';
    ctx.fillRect(dx + 2 * scale, ctx.canvas.height - 3 * scale, 16 * scale, 2 * scale);

    drawStandAura(ctx, dx, dy, frame, scale, isPunch);
    ctx.drawImage(frames[frameIdx], dx, dy, 20 * scale, 24 * scale);

    // Quick glowing punch speed streaks on lunge frames
    if (isPunch) {
      const py = dy + (frameIdx === 2 ? 9 : 11) * scale;
      ctx.fillStyle = '#7cf7ff';
      ctx.fillRect(dx + 20 * scale, py, 4 * scale, 2 * scale);
      ctx.fillStyle = '#d2b5ff';
      ctx.fillRect(dx + 21 * scale, py - 2 * scale, 3 * scale, scale);
      ctx.fillRect(dx + 21 * scale, py + 3 * scale, 3 * scale, scale);
    }

    // Subtle flanking "ゴ" glyphs on wide preview canvases
    if (ctx.canvas.width >= 80) {
      const shift = frameIdx % 2 === 0 ? 0 : -scale;
      drawMenacingGlyph(ctx, dx - 11 * scale, dy + 4 * scale + shift, '#c77dff', Math.max(1, scale));
      drawMenacingGlyph(
        ctx,
        dx + 23 * scale,
        dy + 13 * scale - shift,
        '#7cf7ff',
        Math.max(1, Math.floor(scale * 0.75))
      );
    }
    return;
  }

  if (petId === 'dinoMage') {
    const frames = buildDinoFrames('dinoMage');
    const sprite = frames[0];
    const scale = Math.max(
      1,
      Math.floor(Math.min(ctx.canvas.width / 32, ctx.canvas.height / 24))
    );
    const bob = frame % 4 === 1 || frame % 4 === 2 ? -scale : 0;
    const dx = Math.floor((ctx.canvas.width - 24 * scale) / 2) - scale;
    const dy = Math.floor((ctx.canvas.height - 20 * scale) / 2) + 4 * scale + bob;
    const casting = frame % 4 === 2;
    const orbColors = ['#7cf7ff', '#c792ff', '#ffe066', '#69f08a'];
    const orbColor = orbColors[((frame % 4) + 4) % 4];

    // Soft floating shadow underneath the enchanted cloud
    ctx.fillStyle = 'rgba(42, 30, 88, 0.36)';
    ctx.fillRect(dx + 1 * scale, ctx.canvas.height - 3 * scale, 22 * scale, 2 * scale);

    drawMageCloud(ctx, dx - 3 * scale, dy + 10 * scale, scale, frame);
    ctx.drawImage(sprite, dx, dy, 24 * scale, 14 * scale);
    drawMageAccessories(ctx, dx, dy, scale, frame, casting, orbColor);
    drawMageSparkles(ctx, dx + 12 * scale, dy + 4 * scale, scale, frame, orbColor);
    return;
  }

  if (petId === 'floppa') {
    const frames = buildFloppaFrames();
    const frameIdx = ((frame % frames.length) + frames.length) % frames.length;
    const isWide = ctx.canvas.width >= 80;
    const scale = Math.max(
      1,
      Math.floor(Math.min(ctx.canvas.width / (isWide ? 30 : 20), ctx.canvas.height / 18))
    );
    const hop = frameIdx === 1 ? -scale : 0;
    const dx = Math.floor((ctx.canvas.width - 18 * scale) / 2) - (isWide ? 4 * scale : 0);
    const dy = Math.floor((ctx.canvas.height - 16 * scale) / 2) + hop;

    ctx.fillStyle = 'rgba(38, 22, 10, 0.44)';
    ctx.fillRect(dx + 2 * scale, ctx.canvas.height - 3 * scale, 14 * scale, 2 * scale);
    ctx.drawImage(frames[frameIdx], dx, dy, 18 * scale, 16 * scale);

    if (frameIdx === 3) {
      const sx0 = dx + 17 * scale;
      const sy0 = dy + 8 * scale;
      ctx.fillStyle = '#fff5dc';
      ctx.fillRect(sx0, sy0, 3 * scale, scale);
      ctx.fillRect(sx0 + scale, sy0 + 2 * scale, 3 * scale, scale);
      ctx.fillStyle = '#ffd185';
      ctx.fillRect(sx0, sy0 + 4 * scale, 2 * scale, scale);
    }

    // Tiny Bebé Floppa peeking beside adult Floppa on wide shop preview canvases
    if (isWide) {
      const bScale = Math.max(1, scale * 0.62);
      const bw = Math.round(18 * bScale);
      const bh = Math.round(16 * bScale);
      const bFrame = (frameIdx + 1) % 3;
      const bHop = bFrame === 1 ? -Math.max(1, Math.round(scale * 0.7)) : 0;
      const bx = dx + 16 * scale;
      const by = ctx.canvas.height - 2 * scale - bh + bHop;
      ctx.fillStyle = 'rgba(38, 22, 10, 0.36)';
      ctx.fillRect(bx + scale, ctx.canvas.height - 2 * scale, bw - 2 * scale, Math.max(1, scale));
      ctx.drawImage(frames[bFrame], bx, by, bw, bh);
    }
    return;
  }

  if (petId === 'enderDragon') {
    const frames = buildEnderDragonFrames();
    const frameIdx = ((frame % frames.length) + frames.length) % frames.length;
    const isWide = ctx.canvas.width >= 80;
    const scale = Math.max(
      1,
      Math.floor(Math.min(ctx.canvas.width / (isWide ? 42 : 30), ctx.canvas.height / 22))
    );
    const bob = frameIdx === 1 ? -scale : frameIdx === 2 ? scale : 0;
    const dx = Math.floor((ctx.canvas.width - 30 * scale) / 2) - (isWide ? 6 * scale : 0);
    const dy = Math.floor((ctx.canvas.height - 20 * scale) / 2) - scale + bob;

    // Soft dark-violet End shadow beneath the hovering dragon
    ctx.fillStyle = 'rgba(130, 32, 168, 0.34)';
    ctx.fillRect(dx + 5 * scale, ctx.canvas.height - 3 * scale, 20 * scale, 2 * scale);

    ctx.drawImage(frames[frameIdx], dx, dy, 30 * scale, 20 * scale);

    // Floating Ender dust & miniature Minecraft dirt block on wide shop previews
    if (isWide) {
      const dirt = buildDirtBlockVariants()[0];
      const bSize = Math.max(12, 10 * scale);
      const bx = dx + 29 * scale;
      const by = Math.floor(ctx.canvas.height / 2) - Math.floor(bSize / 2) + (frameIdx === 1 ? -scale : 0);
      ctx.fillStyle = 'rgba(217, 70, 239, 0.28)';
      ctx.fillRect(bx - scale, by - scale, bSize + 2 * scale, bSize + 2 * scale);
      ctx.drawImage(dirt, bx, by, bSize, bSize);

      // Tiny magenta Ender particles linking snout to the floating block
      const shift = frameIdx % 2 === 0 ? 0 : -scale;
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(dx + 27 * scale, dy + 10 * scale + shift, scale, scale);
      ctx.fillStyle = '#ff9cf8';
      ctx.fillRect(bx - 2 * scale, by + 2 * scale - shift, scale, scale);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(bx + bSize, by + bSize - 3 * scale + shift, scale, scale);
    }
    return;
  }

  if (petId === 'miniV1') {
    drawMiniV1Preview(ctx, frame);
    return;
  }

  if (petId === 'dinoJojoPet') {
    drawJojoPetPreview(ctx, frame);
    return;
  }

  if (petId === 'dinoSanta') {
    drawSantaDinoPreview(ctx, frame);
    return;
  }

  if (petId === 'dinoGod') {
    drawGodDinoPreview(ctx, frame);
    return;
  }

  const frames = buildDinoFrames(petId);
  const frameIdx = frame % frames.length;
  const sprite = frames[frameIdx];

  const scale = Math.max(
    1,
    Math.floor(Math.min(ctx.canvas.width / 24, ctx.canvas.height / 14))
  );
  const dx = Math.floor((ctx.canvas.width - 24 * scale) / 2);
  const dy = Math.floor((ctx.canvas.height - 14 * scale) / 2);

  ctx.fillStyle =
    petId === 'dinoFire'
      ? 'rgba(38,12,4,0.46)'
      : petId === 'dinoElectric'
        ? 'rgba(10,32,58,0.46)'
        : 'rgba(0,0,0,0.42)';
  ctx.fillRect(dx + 3 * scale, dy + 12 * scale, 18 * scale, 2 * scale);
  ctx.drawImage(sprite, dx, dy, 24 * scale, 14 * scale);

  if (petId === 'dinoFire') {
    const bodyY = frameIdx === 1 ? -1 : 0;
    drawFireDinoFlames(ctx, dx, dy + bodyY * scale, frame, scale, false);
  } else if (petId === 'dinoElectric') {
    const bodyY = frameIdx === 1 ? -1 : 0;
    drawElectricDinoSparks(ctx, dx, dy + bodyY * scale, frame, scale, false, frame % 2 === 1);
  }
}

const FLOPPA_PALETTE: Record<string, string> = {
  O: '#3b2314', // crisp dark brown outline
  K: '#191311', // iconic jet-black caracal ear tufts
  P: '#d99b84', // warm inner ear pink-tan
  L: '#ecb98a', // sunlit top cube highlight
  B: '#d49a68', // main warm tawny caracal fur
  S: '#b07446', // shaded cube side fur
  D: '#8a542f', // deep underside cube shadow
  C: '#f5e4ca', // pale cream cheeks, muzzle, chin & brow tufts
  M: '#4f301d', // dark caracal tear-stripes & brow marks
  E: '#15100d', // deadpan pupil/eye
  G: '#b7c96d', // olive-amber caracal iris glint
  N: '#d4746a', // soft coral-pink caracal nose
  R: '#47251a', // grumpy mouth line
  W: '#fff8ec', // crisp white claw tip / highlight
};

let cachedFloppaFrames: HTMLCanvasElement[] | null = null;

function buildFloppaFrames(): HTMLCanvasElement[] {
  if (cachedFloppaFrames) return cachedFloppaFrames;

  const baseBody: string[] = [
    '..OSPKOOOOOOOKPBO.',
    '.OSSLLLLLLLLLLLLO.',
    '.OSSBBBBBBBBBBBBO.',
    '.OSBBBCMBBBMCBBBO.',
    '.OSBBMEGBBBGEMBBO.',
    '.OSBBBCCMNMCCBBBO.',
    '.OSBBCCCRMRCCCBBO.',
    '.OSBBBBCCCCCBBBBO.',
    '.OSSBBBSCCCSBBBBO.',
    '.ODSSDDDDDDDDDDDO.',
  ];

  // Frame 0: idle, Frame 1: cute hop, Frame 2: waddle step, Frame 3: scratch swipe
  cachedFloppaFrames = [0, 1, 2, 3].map((frame) => {
    const [c, ctx] = makeCanvas(18, 16);
    const bodyY = 4;
    const tuftShift = frame === 1 ? 1 : 0;

    // Iconic tall black caracal ear tufts & triangular ears
    const earRows: string[] = [
      tuftShift ? '...K...........K..' : '....K.........K...',
      tuftShift ? '..KK...........KK.' : '...KK.........KK..',
      '...OKK.......KKO..',
      '...OKPO.....OPKO..',
    ];
    stampPixelGrid(ctx, earRows, 0, bodyY - 4, FLOPPA_PALETTE);
    stampPixelGrid(ctx, baseBody, 0, bodyY, FLOPPA_PALETTE);

    // Subtle stubby paws at the base of the Raise a Floppa cube
    if (frame === 1) {
      stampPixelGrid(ctx, ['..OOBOO.....OOBOO.', '...OOO.......OOO..'], 0, 13, FLOPPA_PALETTE);
    } else if (frame === 2) {
      stampPixelGrid(ctx, ['...OOBOO...OOBOO..', '....OOO.....OOO...'], 0, 14, FLOPPA_PALETTE);
    } else {
      stampPixelGrid(ctx, ['..OOBOO.....OOBOO.', '...OOO.......OOO..'], 0, 14, FLOPPA_PALETTE);
    }

    // Extended front claw paw during a scratch lunge
    if (frame === 3) {
      ctx.fillStyle = FLOPPA_PALETTE.O;
      ctx.fillRect(14, 10, 4, 4);
      ctx.fillStyle = FLOPPA_PALETTE.B;
      ctx.fillRect(14, 11, 3, 2);
      ctx.fillStyle = FLOPPA_PALETTE.W;
      ctx.fillRect(17, 10, 1, 1);
      ctx.fillRect(17, 12, 1, 1);
      ctx.fillRect(17, 14, 1, 1);
    }

    return c;
  });

  return cachedFloppaFrames;
}

function drawFloppaInWorld(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  facing: 1 | -1,
  time: number,
  moving: boolean,
  attacking: boolean,
  scale: number,
  spawnPop: number,
  happyTimer: number
): void {
  const frames = buildFloppaFrames();
  const cycle = [0, 1, 0, 2];
  const frameIdx = attacking ? 3 : moving ? cycle[Math.floor(time * 10) % 4] : 0;
  const walkHop = moving && frameIdx === 1 ? -1 : 0;
  const idleBob = !moving && !attacking && Math.sin(time * 3.4) > 0.62 ? -1 : 0;
  const happyHop =
    happyTimer > 0.7 ? -Math.round(Math.sin(((happyTimer - 0.7) / 0.4) * Math.PI) * 3) : 0;
  const lungeX = attacking ? facing * Math.max(1, Math.round(2 * scale)) : 0;
  const popArc = spawnPop < 1 ? -Math.round(Math.sin(spawnPop * Math.PI) * 5) : 0;
  const effScale = scale * (spawnPop < 1 ? 0.55 + spawnPop * 0.45 : 1);
  const drawW = Math.max(6, Math.round(18 * effScale));
  const drawH = Math.max(6, Math.round(16 * effScale));
  const shadowW = Math.max(6, Math.round(14 * scale));
  const shadowH = scale < 0.8 ? 2 : 3;

  // Compact warm floor shadow underneath the Floppa cube
  ctx.fillStyle = 'rgba(34, 19, 8, 0.42)';
  ctx.fillRect(
    sx - Math.floor(shadowW / 2),
    sy - 1,
    shadowW,
    shadowH
  );

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(sx + lungeX, sy + walkHop + idleBob + happyHop + popArc);
  if (facing < 0) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(frames[frameIdx], -Math.floor(drawW / 2), -drawH + 1, drawW, drawH);
  ctx.restore();

  if (happyTimer > 0) {
    const progress = 1 - Math.min(1, happyTimer / 1.1);
    const hy = sy - drawH - 5 - Math.round(progress * 6);
    ctx.globalAlpha = happyTimer < 0.35 ? happyTimer / 0.35 : 1;
    ctx.fillStyle = '#f2a65a';
    ctx.fillRect(sx - 2, hy, 2, 2);
    ctx.fillRect(sx + 1, hy, 2, 2);
    ctx.fillRect(sx - 1, hy + 1, 3, 2);
    ctx.fillRect(sx, hy + 3, 1, 1);
    ctx.fillStyle = '#fff0c7';
    ctx.fillRect(sx - 2, hy, 1, 1);
    ctx.globalAlpha = 1;
  }
}

export function drawBabyFloppaSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  moving: boolean,
  attacking: boolean,
  spawnPop: number
): void {
  drawFloppaInWorld(
    ctx,
    Math.round(cx),
    Math.round(cy),
    facing,
    time,
    moving,
    attacking,
    0.62,
    spawnPop,
    0
  );
}

function drawMageCloud(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  s: number,
  tick: number
): void {
  const puff = tick % 2 === 0 ? 0 : 1;
  // Crisp soft-indigo underside outline
  ctx.fillStyle = '#536899';
  ctx.fillRect(ox + 2 * s, oy + 6 * s, 26 * s, 1 * s);
  ctx.fillRect(ox + 0 * s, oy + 4 * s, 2 * s, 2 * s);
  ctx.fillRect(ox + 28 * s, oy + 4 * s, 2 * s, 2 * s);
  // Shaded lavender-blue lower belly of cloud
  ctx.fillStyle = '#b9d0f2';
  ctx.fillRect(ox + 2 * s, oy + 4 * s, 26 * s, 2 * s);
  ctx.fillRect(ox + 1 * s, oy + 3 * s, 28 * s, 2 * s);
  // Soft cool-white mid cloud
  ctx.fillStyle = '#e6f3ff';
  ctx.fillRect(ox + 2 * s, oy + 2 * s, 26 * s, 3 * s);
  ctx.fillRect(ox + (4 + puff) * s, oy + 1 * s, 6 * s, 2 * s);
  ctx.fillRect(ox + 11 * s, oy + 0 * s, 8 * s, 3 * s);
  ctx.fillRect(ox + (20 - puff) * s, oy + 1 * s, 6 * s, 2 * s);
  // Pure snow-white top puffs
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + (5 + puff) * s, oy + 1 * s, 4 * s, 1 * s);
  ctx.fillRect(ox + 12 * s, oy + 0 * s, 6 * s, 2 * s);
  ctx.fillRect(ox + (21 - puff) * s, oy + 1 * s, 4 * s, 1 * s);
  ctx.fillRect(ox + 4 * s, oy + 2 * s, 22 * s, 1 * s);
  // Tiny trailing wisp dots on sides
  ctx.fillStyle = 'rgba(235, 246, 255, 0.8)';
  ctx.fillRect(ox - 2 * s, oy + (3 + puff) * s, 1 * s, 1 * s);
  ctx.fillRect(ox + 31 * s, oy + (4 - puff) * s, 1 * s, 1 * s);
}

function drawMageAccessories(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  s: number,
  tick: number,
  casting: boolean,
  orbColor: string
): void {
  // Small enchanted indigo capelet & gold clasp across Danuñor's neck/shoulders (cols 12..17)
  ctx.fillStyle = '#2c196e';
  ctx.fillRect(ox + 11 * s, oy + 4 * s, 5 * s, 4 * s);
  ctx.fillStyle = '#5336b8';
  ctx.fillRect(ox + 12 * s, oy + 4 * s, 4 * s, 3 * s);
  ctx.fillStyle = '#f5c842';
  ctx.fillRect(ox + 12 * s, oy + 7 * s, 3 * s, 1 * s);
  ctx.fillRect(ox + 15 * s, oy + 5 * s, 1 * s, 1 * s);

  // Pointed wizard hat perched on head (cols 16..22, top around row 4)
  const tipShift = tick % 2 === 0 ? 0 : -1;
  // Dark outline
  ctx.fillStyle = '#1f114d';
  ctx.fillRect(ox + 13 * s, oy + 3 * s, 12 * s, 2 * s);
  ctx.fillRect(ox + 15 * s, oy + 1 * s, 8 * s, 2 * s);
  ctx.fillRect(ox + 16 * s, oy - 1 * s, 6 * s, 2 * s);
  ctx.fillRect(ox + (16 + tipShift) * s, oy - 3 * s, 5 * s, 2 * s);
  ctx.fillRect(ox + (15 + tipShift) * s, oy - 4 * s, 3 * s, 1 * s);
  // Royal indigo fill
  ctx.fillStyle = '#4c30b3';
  ctx.fillRect(ox + 14 * s, oy + 3 * s, 10 * s, 1 * s);
  ctx.fillRect(ox + 16 * s, oy + 1 * s, 6 * s, 2 * s);
  ctx.fillRect(ox + 17 * s, oy - 1 * s, 4 * s, 2 * s);
  ctx.fillRect(ox + (17 + tipShift) * s, oy - 3 * s, 3 * s, 2 * s);
  ctx.fillRect(ox + (16 + tipShift) * s, oy - 3 * s, 1 * s, 1 * s);
  // Bright violet highlight strip on cone & brim
  ctx.fillStyle = '#7b5ce6';
  ctx.fillRect(ox + 15 * s, oy + 3 * s, 3 * s, 1 * s);
  ctx.fillRect(ox + 17 * s, oy + 0 * s, 1 * s, 2 * s);
  ctx.fillRect(ox + (17 + tipShift) * s, oy - 2 * s, 1 * s, 2 * s);
  // Golden hat band & tiny twinkling star
  ctx.fillStyle = '#f5c842';
  ctx.fillRect(ox + 16 * s, oy + 2 * s, 6 * s, 1 * s);
  ctx.fillStyle = '#fff3a8';
  ctx.fillRect(ox + 19 * s, oy + 2 * s, 1 * s, 1 * s);
  ctx.fillRect(ox + 19 * s, oy - 1 * s, 1 * s, 1 * s);

  // Carved wooden magic staff floating right in front of Danuñor's head/snout
  const castPush = casting ? 2 * s : 0;
  const castLift = casting ? -1 * s : 0;
  const stX = ox + 25 * s + castPush;
  const stTopY = oy - 2 * s + castLift;
  // Wooden shaft with subtle outline
  ctx.fillStyle = '#331c08';
  ctx.fillRect(stX - s, stTopY + 3 * s, 3 * s, 10 * s);
  ctx.fillStyle = '#7d4d20';
  ctx.fillRect(stX, stTopY + 3 * s, 1 * s, 10 * s);
  ctx.fillStyle = '#b5783a';
  ctx.fillRect(stX, stTopY + 4 * s, 1 * s, 2 * s);
  ctx.fillRect(stX, stTopY + 8 * s, 1 * s, 2 * s);
  // Gilded crescent prongs cradling the arcane crystal orb
  ctx.fillStyle = '#d49a1a';
  ctx.fillRect(stX - s, stTopY + 2 * s, 3 * s, 1 * s);
  ctx.fillRect(stX - s, stTopY + 0 * s, 1 * s, 2 * s);
  ctx.fillRect(stX + s, stTopY + 0 * s, 1 * s, 2 * s);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(stX - s, stTopY + 1 * s, 1 * s, 1 * s);
  ctx.fillRect(stX + s, stTopY + 1 * s, 1 * s, 1 * s);
  // Glowing crystal orb
  ctx.fillStyle = orbColor;
  const orbPad = casting ? 1 : 0;
  ctx.fillRect(stX - orbPad * s, stTopY - (1 + orbPad) * s, (1 + orbPad * 2) * s, (2 + orbPad * 2) * s);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(stX, stTopY - 1 * s, 1 * s, 1 * s);
}

function drawMageSparkles(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  tick: number,
  orbColor: string
): void {
  const pts: Array<[number, number, string]> = [
    [-14, -4 + (tick % 2), '#ffe066'],
    [15, -6 - (tick % 2), orbColor],
    [-11, 5 - (tick % 2), '#c792ff'],
  ];
  for (const [dx, dy, col] of pts) {
    ctx.fillStyle = col;
    ctx.fillRect(cx + dx * s, cy + dy * s, s, s);
  }
}

function drawMageDinoInWorld(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  facing: 1 | -1,
  time: number,
  happyTimer: number,
  casting: boolean,
  _attackAngle: number
): void {
  const frames = buildDinoFrames('dinoMage');
  const sprite = frames[0];
  const hoverY = -8 + Math.round(Math.sin(time * 3.4) * 1.6);
  const happyHop =
    happyTimer > 0.7 ? -Math.round(Math.sin(((happyTimer - 0.7) / 0.4) * Math.PI) * 3) : 0;
  const tick = Math.floor(time * 6);
  const orbPalette = ['#7cf7ff', '#c792ff', '#ffe066', '#69f08a', '#ff8c38'];
  const orbColor = orbPalette[Math.floor(time * 2.2) % orbPalette.length];

  // Soft grounded shadow below the floating cloud
  ctx.fillStyle = 'rgba(26, 20, 56, 0.36)';
  ctx.fillRect(sx - 10, sy - 1, 20, 3);
  ctx.fillStyle = 'rgba(138, 120, 240, 0.22)';
  ctx.fillRect(sx - 7, sy, 14, 1);

  ctx.save();
  ctx.translate(sx, sy + hoverY + happyHop);
  if (facing < 0) {
    ctx.scale(-1, 1);
  }
  drawMageCloud(ctx, -15, -2, 1, tick);
  ctx.drawImage(sprite, -12, -12);
  drawMageAccessories(ctx, -12, -12, 1, tick, casting, orbColor);
  ctx.restore();

  // Cheerful golden-violet 4-point star when celebrating a pickup
  if (happyTimer > 0) {
    const progress = 1 - Math.min(1, happyTimer / 1.1);
    const hy = sy - 29 - Math.round(progress * 6);
    ctx.globalAlpha = happyTimer < 0.35 ? happyTimer / 0.35 : 1;
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(sx, hy - 2, 1, 5);
    ctx.fillRect(sx - 2, hy, 5, 1);
    ctx.fillStyle = '#c792ff';
    ctx.fillRect(sx, hy, 1, 1);
    ctx.globalAlpha = 1;
  }
}

export function drawElectricPetGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  zapping: boolean
): void {
  const sx = Math.round(cx);
  const sy = Math.round(cy);
  const eyeX = sx + facing * 7;
  const eyeY = sy - 7;
  const pulse = 0.72 + 0.28 * Math.sin(time * (zapping ? 28 : 11));

  // Crisp glowing cyan eye spark visible above Backrooms darkness
  ctx.globalAlpha = (zapping ? 0.52 : 0.26) * pulse;
  ctx.fillStyle = '#00d4ff';
  const r = zapping ? 3 : 2;
  ctx.fillRect(eyeX - r, eyeY - r, r * 2 + 1, r * 2 + 1);
  ctx.globalAlpha = zapping ? 0.95 : 0.72;
  ctx.fillStyle = '#e8fbff';
  ctx.fillRect(eyeX, eyeY, 1, 1);

  if (zapping) {
    // Brief high-voltage aura flash around the plush when discharging
    const flick = Math.floor(time * 32) % 2;
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = flick === 0 ? '#ffe84d' : '#7cf7ff';
    ctx.fillRect(sx - 10, sy - 11, 20, 1);
    ctx.fillRect(sx - 11, sy - 7, 1, 5);
    ctx.fillRect(sx + 10, sy - 7, 1, 5);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 8 + flick * 3, sy - 13, 2, 1);
    ctx.fillRect(sx + 4 - flick * 2, sy - 13, 2, 1);
  }
  ctx.globalAlpha = 1;
}

export function drawMagePetGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  casting: boolean,
  orbColor?: string
): void {
  const sx = Math.round(cx);
  const hoverY = -8 + Math.round(Math.sin(time * 3.4) * 1.6);
  const sy = Math.round(cy) + hoverY;
  const castPush = casting ? 2 : 0;
  const castLift = casting ? -1 : 0;
  const tipX = sx + facing * (13 + castPush);
  const tipY = sy - 14 + castLift;
  const pulse = 0.72 + 0.28 * Math.sin(time * 7.5);
  const color = orbColor ?? '#7cf7ff';

  // Soft arcane halo on staff crystal orb
  ctx.globalAlpha = (casting ? 0.52 : 0.3) * pulse;
  ctx.fillStyle = color;
  const r = casting ? 4 : 3;
  ctx.fillRect(tipX - r, tipY - r, r * 2 + 1, r * 2 + 1);
  ctx.globalAlpha = casting ? 0.95 : 0.78;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(tipX, tipY, 1, 1);
  if (casting) {
    ctx.fillRect(tipX - 2, tipY, 5, 1);
    ctx.fillRect(tipX, tipY - 2, 1, 5);
  }
  ctx.globalAlpha = 1;
}

function drawPixelWing(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  dir: 1 | -1,
  flapY: number,
  scale: number,
  goldTrim: boolean
): void {
  // Sweeping multi-feather angel wing anchored at (ax, ay), extending in `dir`
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    const rx = dir > 0 ? ax + x * scale : ax - (x + w) * scale;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(rx), Math.round(ay + y * scale), Math.round(w * scale), Math.round(h * scale));
  };

  // Feather tiers fan outward and bend smoothly with flapY (-3 up, 0 mid, +3 down)
  const f1 = Math.round(flapY * 0.4);
  const f2 = Math.round(flapY * 0.85);
  const f3 = Math.round(flapY * 1.25);

  // Soft outline / gold-slate rim
  const rim = goldTrim ? '#d9a11e' : '#3a5880';
  px(0, -4 + f1, 5, 7, rim);
  px(4, -7 + f2, 6, 8, rim);
  px(9, -9 + f3, 6, 8, rim);
  px(14, -10 + f3, 4, 6, rim);

  // Mid pearl feather body
  px(1, -3 + f1, 4, 5, '#e8f1fc');
  px(4, -6 + f2, 6, 6, '#f2f7ff');
  px(9, -8 + f3, 6, 6, '#ffffff');
  px(14, -9 + f3, 3, 4, '#ffffff');

  // Crisp pure white upper crest
  px(1, -3 + f1, 4, 2, '#ffffff');
  px(5, -6 + f2, 5, 2, '#ffffff');
  px(10, -8 + f3, 5, 2, '#ffffff');

  // Delicate separated trailing feather tips
  px(6, 0 + f2, 2, 2, goldTrim ? '#ffe066' : '#dce8f7');
  px(10, -2 + f3, 2, 2, goldTrim ? '#ffe066' : '#dce8f7');
  px(14, -5 + f3, 2, 2, goldTrim ? '#fff099' : '#f2f7ff');

  // Gleaming golden leading-edge shimmer
  px(2, -4 + f1, 3, 1, goldTrim ? '#ffdf4d' : '#f7d24c');
  px(6, -7 + f2, 4, 1, goldTrim ? '#fff099' : '#ffe373');
  px(11, -9 + f3, 4, 1, goldTrim ? '#fff8cc' : '#fff0a6');
}

function drawGoldenHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radiusX: number,
  scale: number,
  bright: boolean
): void {
  const rx = Math.round(radiusX * scale);
  const s = Math.max(1, Math.round(scale));
  const x = Math.round(cx);
  const y = Math.round(cy);

  ctx.fillStyle = bright ? 'rgba(255, 236, 130, 0.36)' : 'rgba(255, 224, 102, 0.24)';
  ctx.fillRect(x - rx - s, y - s * 2, rx * 2 + s * 2, s * 5);

  ctx.fillStyle = '#c98e12';
  ctx.fillRect(x - rx, y - s, rx * 2, s);
  ctx.fillRect(x - rx, y + s, rx * 2, s);
  ctx.fillRect(x - rx - s, y, s, s);
  ctx.fillRect(x + rx, y, s, s);

  ctx.fillStyle = bright ? '#fff5ad' : '#ffe05c';
  ctx.fillRect(x - rx + s, y - s, rx * 2 - s * 2, s);
  ctx.fillRect(x - rx + s, y + s, rx * 2 - s * 2, s);
  ctx.fillRect(x - rx, y, s, s);
  ctx.fillRect(x + rx - s, y, s, s);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - Math.floor(rx * 0.55), y - s, Math.max(s, Math.floor(rx * 0.65)), s);
}

function drawAngelDanunor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  chasing: boolean,
  stunned: boolean,
  lungeWindup: number,
  facing: 1 | -1,
  chargingOrb: boolean
): void {
  const frames = buildDinoFramesWithPalette('angelDino', DINO_ANGEL_PALETTE);
  const hover = Math.round(Math.sin(time * (chasing ? 5.2 : 3.2)) * 2.5);
  const flapSpeed = lungeWindup > 0 ? 18 : chasing ? 10 : 6;
  const flap = Math.round(Math.sin(time * flapSpeed) * 2.8);
  const frameIdx = Math.floor(time * (chasing ? 8 : 4.5)) % 3;
  const bodyCy = y - 16 + hover;
  const furious = lungeWindup > 0 || chargingOrb;

  // Radiant golden ground shadow
  ctx.fillStyle = stunned ? 'rgba(92, 168, 210, 0.36)' : 'rgba(255, 224, 110, 0.32)';
  ctx.fillRect(x - 16, y - 1, 32, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.fillRect(x - 12, y, 24, 3);

  // Soft celestial aura halo behind body
  ctx.fillStyle = furious
    ? 'rgba(255, 232, 128, 0.28)'
    : stunned
      ? 'rgba(130, 224, 245, 0.22)'
      : 'rgba(180, 238, 255, 0.16)';
  ctx.fillRect(x - 20, bodyCy - 14, 40, 24);

  // Far wing behind Danuñor's domed back
  drawPixelWing(ctx, x - facing * 4, bodyCy - 6, (-facing) as 1 | -1, flap, 1.35, false);
  drawPixelWing(ctx, x + facing * 1, bodyCy - 8, facing, flap - 1, 1.15, false);

  // Scaled 2x iconic Danuñor plush silhouette (48x28)
  ctx.save();
  ctx.translate(x, bodyCy);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(frames[frameIdx], -24, -14, 48, 28);
  ctx.restore();

  // Floating golden halo above head (head is centered around x + facing * 16)
  drawGoldenHalo(ctx, x + facing * 15, bodyCy - 16, 6.5, 1.1, furious);
}

export function drawAngelGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  chasing: boolean,
  frozen: boolean,
  facing: 1 | -1,
  charging: boolean
): void {
  const hover = Math.round(Math.sin(time * (chasing ? 5.2 : 3.2)) * 2.5);
  const bodyCy = y - 16 + hover;
  const hx = x + facing * 15;

  // Halo always gleams cleanly above darkness
  drawGoldenHalo(ctx, hx, bodyCy - 16, 6.5, 1.1, charging || Math.sin(time * 7) > 0.2);

  // Glowing golden-white eye (matches Danuñor sprite eye column ~19..21, row ~5..6 at 2x)
  const ex = x + facing * 16;
  const ey = bodyCy - 3;
  ctx.fillStyle = frozen
    ? 'rgba(138, 236, 255, 0.65)'
    : charging
      ? 'rgba(255, 240, 140, 0.85)'
      : 'rgba(255, 224, 102, 0.55)';
  ctx.fillRect(ex - 2, ey - 1, 5, 3);
  ctx.fillStyle = frozen ? '#e0fbff' : '#fff8cc';
  ctx.fillRect(ex - 1, ey, 3, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ex, ey, 1, 1);

  // Bright golden orb telegraph flare near snout before firing
  if (charging) {
    const sx = x + facing * 24;
    const sy = bodyCy + 1;
    const pulse = Math.floor(time * 24) % 2;
    ctx.fillStyle = 'rgba(255, 224, 102, 0.55)';
    ctx.fillRect(sx - 5 - pulse, sy - 5 - pulse, 10 + pulse * 2, 10 + pulse * 2);
    ctx.fillStyle = '#ffe05c';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 1, 2, 2);
  }
}

export function drawTotemGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number
): void {
  const x = Math.round(cx);
  const bob = Math.round(Math.sin(time * 4.5 + cx * 0.1) * 1.5);
  const y = Math.round(cy) - 8 + bob;
  const pulse = 0.55 + Math.sin(time * 5.5 + cx * 0.08) * 0.3;

  // Delicate ascending sacred shimmer pillar
  ctx.fillStyle = `rgba(255, 238, 150, ${(0.18 * pulse).toFixed(3)})`;
  ctx.fillRect(x - 2, y - 34, 4, 34);
  ctx.fillStyle = `rgba(255, 252, 220, ${(0.32 * pulse).toFixed(3)})`;
  ctx.fillRect(x - 1, y - 22, 2, 20);

  // Halo + crystal glint above darkness
  ctx.fillStyle = '#fff5b8';
  ctx.fillRect(x - 2, y - 5, 4, 1);
  ctx.fillStyle = pulse > 0.65 ? '#ffffff' : '#9ae8ff';
  ctx.fillRect(x - 1, y + 2, 2, 2);
}

export function drawDivineLight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  age: number,
  viewH: number
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const intro = Math.min(1, age / 0.45);
  const pulse = 0.85 + Math.sin(time * 4.8) * 0.15;
  const outerW = Math.round((28 + Math.sin(time * 3.1) * 3) * intro);
  const midW = Math.round(16 * intro);
  const coreW = Math.round(8 * intro);
  const topY = -20;
  const beamH = Math.max(0, y - topY + 2);
  if (beamH > 0) {
    // Soft luminous golden outer shaft descending from the heavens
    ctx.fillStyle = `rgba(255, 226, 118, ${(0.18 * pulse).toFixed(3)})`;
    ctx.fillRect(x - Math.floor(outerW / 2), topY, outerW, beamH);

    ctx.fillStyle = `rgba(255, 245, 190, ${(0.34 * pulse).toFixed(3)})`;
    ctx.fillRect(x - Math.floor(midW / 2), topY, midW, beamH);

    ctx.fillStyle = `rgba(255, 255, 245, ${(0.62 * pulse).toFixed(3)})`;
    ctx.fillRect(x - Math.floor(coreW / 2), topY, coreW, beamH);
  }

  // Radiant concentric floor ring inviting the player to step inside
  const ringR = Math.round(16 * intro);
  ctx.fillStyle = `rgba(255, 226, 118, ${(0.32 * pulse).toFixed(3)})`;
  ctx.fillRect(x - ringR - 4, y - 5, (ringR + 4) * 2, 10);
  ctx.fillStyle = `rgba(255, 249, 210, ${(0.72 * pulse).toFixed(3)})`;
  ctx.fillRect(x - ringR, y - 3, ringR * 2, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - Math.floor(ringR * 0.6), y - 2, Math.floor(ringR * 1.2), 4);

  // Rising sparkling motes inside the beam
  for (let i = 0; i < 6; i++) {
    const frac = (time * 0.65 + i * 0.17) % 1;
    const my = Math.round(y - frac * Math.min(180, viewH));
    const mx = x + Math.round(Math.sin(time * 3 + i * 2.1) * (midW * 0.45));
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffe885';
    ctx.fillRect(mx, my, 2, 2);
  }
}

export function drawGodDanunor(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  time: number
): void {
  const s = Math.max(2, scale);
  const x = Math.round(cx);
  const hover = Math.round(Math.sin(time * 1.8) * (s * 0.85));
  const y = Math.round(cy) + hover;
  const flapUpper = Math.sin(time * 2.3) * 2.4;
  const flapLower = Math.sin(time * 2.3 - 0.6) * 2.0 + 1.8;

  // 1. Rotating sacred golden solar halo & radiating rays behind Danuñor Dios
  ctx.save();
  ctx.translate(x, y - s * 2);
  const rayCount = 12;
  const baseAngle = time * 0.18;
  for (let i = 0; i < rayCount; i++) {
    const a = baseAngle + (i * Math.PI * 2) / rayCount;
    const len = s * (i % 2 === 0 ? 22 : 15) + Math.sin(time * 2.8 + i) * s * 1.2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 160, 0.28)' : 'rgba(255, 255, 240, 0.18)';
    ctx.fillRect(-s * 0.9, -len, s * 1.8, len);
    ctx.restore();
  }
  // Luminous concentric golden sun disk
  const sunR = s * 11.5;
  const grad = ctx.createRadialGradient(0, 0, s * 2, 0, 0, sunR);
  grad.addColorStop(0, 'rgba(255, 255, 242, 0.88)');
  grad.addColorStop(0.5, 'rgba(255, 232, 132, 0.45)');
  grad.addColorStop(1, 'rgba(255, 224, 102, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Four grand layered flapping seraphic wings (snow-white with gilded tips)
  drawPixelWing(ctx, x - s * 3, y - s * 1, -1, flapLower, s * 0.92, true);
  drawPixelWing(ctx, x + s * 1, y - s * 1, 1, flapLower, s * 0.88, true);
  drawPixelWing(ctx, x - s * 4, y - s * 4.5, -1, flapUpper - 1.2, s * 1.28, true);
  drawPixelWing(ctx, x + s * 2, y - s * 5, 1, flapUpper - 1.5, s * 1.18, true);

  // 3. Colossal iconic Danuñor plush silhouette in divine pearl-blue & ivory-gold
  const frames = buildDinoFramesWithPalette('godDino', DINO_GOD_PALETTE);
  const frameIdx = Math.sin(time * 1.5) > 0.65 ? 2 : 0;
  const drawW = Math.round(24 * s);
  const drawH = Math.round(14 * s);
  ctx.drawImage(frames[frameIdx], Math.round(x - drawW / 2), Math.round(y - drawH / 2), drawW, drawH);

  // 4. Floating sovereign golden royal crown above Danuñor Dios's head (cols ~17..22)
  const headX = Math.round(x + s * 7.5);
  const crownY = Math.round(y - s * 5.6 + Math.sin(time * 2.8) * (s * 0.2));
  const cs = Math.max(1, Math.round(s * 0.72));
  ctx.fillStyle = '#5c3808';
  ctx.fillRect(headX - cs * 4 - 1, crownY - 1, cs * 8 + 2, cs * 2 + 2);
  ctx.fillRect(headX - cs * 4 - 1, crownY - cs * 2 - 1, cs * 2 + 2, cs * 2 + 1);
  ctx.fillRect(headX - cs - 1, crownY - cs * 3 - 1, cs * 2 + 2, cs * 3 + 1);
  ctx.fillRect(headX + cs * 2 - 1, crownY - cs * 2 - 1, cs * 2 + 2, cs * 2 + 1);
  ctx.fillStyle = '#e8ad1c';
  ctx.fillRect(headX - cs * 4, crownY, cs * 8, cs * 2);
  ctx.fillStyle = '#ffe052';
  ctx.fillRect(headX - cs * 4, crownY - cs * 2, cs * 2, cs * 2);
  ctx.fillRect(headX - cs, crownY - cs * 3, cs * 2, cs * 3);
  ctx.fillRect(headX + cs * 2, crownY - cs * 2, cs * 2, cs * 2);
  ctx.fillRect(headX - cs * 3, crownY, cs * 6, cs);
  ctx.fillStyle = '#fff9c4';
  ctx.fillRect(headX - cs, crownY - cs * 3, cs, cs);
  // Glowing cyan jewel in the crown center
  ctx.fillStyle = '#4de8ff';
  ctx.fillRect(headX - Math.floor(cs * 0.5), crownY, cs, cs);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(headX - Math.floor(cs * 0.5), crownY, Math.max(1, Math.floor(cs * 0.5)), Math.max(1, Math.floor(cs * 0.5)));

  // 5. Gleaming double golden halo hovering above the crown
  drawGoldenHalo(ctx, headX, crownY - cs * 5.5, 6.2, s * 0.48, true);

  // 6. Gentle twinkling starlight around the deity
  const stars = [
    [-16, -9, 0],
    [16, -8, 1.3],
    [-12, 6, 2.5],
    [15, 5, 3.8],
    [0, -13, 4.9],
  ];
  for (const [sx, sy, ph] of stars) {
    const a = 0.45 + 0.55 * Math.sin(time * 4.2 + ph);
    if (a < 0.35) continue;
    const px = Math.round(x + sx * s);
    const py = Math.round(y + sy * s);
    ctx.fillStyle = `rgba(255, 250, 205, ${a.toFixed(2)})`;
    ctx.fillRect(px, py - 2, 1, 5);
    ctx.fillRect(px - 2, py, 5, 1);
  }
}

const DINO_ZOMBIE_PALETTE: Record<string, string> = {
  O: '#131f10',
  B: '#6d9e4f',
  L: '#95c470',
  S: '#406130',
  D: '#283d1e',
  W: '#c5cfb0',
  C: '#95a180',
  P: '#8c6d73',
  H: '#b08e94',
  K: '#5e454a',
  E: '#ff9c9c',
  G: '#ff3b3b',
  I: '#290707',
  T: '#87b863',
  U: '#4a7035',
};

const DINO_ALLY_ZOMBIE_PALETTE: Record<string, string> = {
  O: '#0d261b',
  B: '#4ea874',
  L: '#88e0aa',
  S: '#2d6b47',
  D: '#1b452d',
  W: '#d4f5e4',
  C: '#9bd4b8',
  P: '#7fd6c2',
  H: '#b8fff0',
  K: '#4da18e',
  E: '#e8ffff',
  G: '#7cf7ff',
  I: '#0c3b42',
  T: '#ffe875',
  U: '#c99714',
};

const DINO_EVIL_PALETTE: Record<string, string> = {
  O: '#0e210f', // deep dark-green outline
  B: '#4ea845', // vivid evil green skin
  L: '#80d66d', // bright green highlight
  S: '#2c6e29', // dark green underside shade
  D: '#1b4719', // recessed paw shade
  W: '#b7db93', // pale green-bone belly
  C: '#7ea660', // belly shade
  P: '#8f3030', // fierce crimson snout
  H: '#c45252',
  K: '#591a1a',
  E: '#ffb3b3',
  G: '#ff1f1f', // glowing red eyes
  I: '#6b0000',
  T: '#ff3b3b',
  U: '#8c1414',
};

const DINO_CHAOS_PALETTE: Record<string, string> = {
  O: '#0c0717', // deep void outline
  B: '#3f2c63', // chaotic dark violet-indigo body
  L: '#6e50a6', // bright chaos highlight
  S: '#261840', // dark violet shade
  D: '#170d29', // recessed paw shade
  W: '#a999cc', // pale lavender-steel belly
  C: '#736496',
  P: '#b83b5e',
  H: '#e66789',
  K: '#752038',
  E: '#ffd6d6',
  G: '#ff1e2d',
  I: '#5c0008',
  T: '#f2c738',
  U: '#9e7710',
};

const DINO_DEATH_PALETTE: Record<string, string> = {
  O: '#0b0e0d', // pitch-ash outline
  B: '#4a5450', // necrotic bone-ash hide
  L: '#78857f', // pale ash highlight
  S: '#2b3330', // dark grave shade
  D: '#191f1d', // recessed paw shade
  W: '#ded8c5', // exposed pale bone belly
  C: '#a8a18e',
  P: '#70637a',
  H: '#9989a6',
  K: '#453c4d',
  E: '#e6ffea',
  G: '#7dff9e', // eerie necrotic eye glow
  I: '#170926',
  T: '#c792ff',
  U: '#6b3fa0',
};

const DINO_FINAL_PALETTE: Record<string, string> = {
  O: '#050407', // obsidian outline
  B: '#262030', // apocalyptic obsidian-violet scales
  L: '#473c59', // metallic sheen highlight
  S: '#14101a', // abyssal shade
  D: '#09070d',
  W: '#591e2e', // blood-crimson underbelly
  C: '#330f1a',
  P: '#9e2438',
  H: '#d9485f',
  K: '#59101c',
  E: '#ffd6de',
  G: '#ff1f40', // sovereign crimson eye
  I: '#3d000a',
  T: '#0a080d',
  U: '#2e2738',
};

function getAltarBossBodyCy(kind: AltarBossId, y: number, time: number, chasing: boolean): number {
  if (kind === 'dinoDeath' || kind === 'dinoFinal') {
    const hover = Math.round(Math.sin(time * (chasing ? 5.2 : 3.2)) * 2.2);
    return y - 16 + hover;
  }
  const stomp = Math.round(Math.abs(Math.sin(time * (chasing ? 8.5 : 4.2))) * -2);
  return y - 13 + stomp;
}

export function drawDinoZombieSprite(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  facing: 1 | -1,
  ally: boolean,
  stunned: boolean,
  spawnPop = 1,
  moving = true,
  hp?: number,
  maxHp?: number,
  hitFlash = false
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const frames = buildDinoFramesWithPalette(
    ally ? 'dinoAllyZombie' : 'dinoZombie',
    ally ? DINO_ALLY_ZOMBIE_PALETTE : DINO_ZOMBIE_PALETTE
  );
  const frameIdx = moving ? Math.floor(time * 9) % 3 : 0;
  const hop = moving && frameIdx !== 0 ? -1 : 0;

  ctx.fillStyle = ally ? 'rgba(92, 232, 180, 0.28)' : 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - 8, y, 16, 3);

  ctx.save();
  ctx.translate(x, y - 6 + hop);
  if (spawnPop < 0.99) ctx.scale(spawnPop, spawnPop);
  if (facing < 0) ctx.scale(-1, 1);
  if (stunned) ctx.globalAlpha = 0.72;
  ctx.drawImage(frames[frameIdx], -12, -7, 24, 14);
  if (hitFlash) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(-10, -5, 20, 10);
  }
  if (ally) {
    // Tiny glowing golden altar pip on brow to distinguish allies from hostile zombies
    ctx.fillStyle = '#ffe875';
    ctx.fillRect(5, -6, 2, 1);
    ctx.fillStyle = '#8ef7ea';
    ctx.fillRect(8, -2, 1, 1);
  } else {
    // Subtle dark-rot patch & red zombie eye pixel
    ctx.fillStyle = '#334d24';
    ctx.fillRect(-5, -3, 3, 2);
    ctx.fillStyle = '#ff3b3b';
    ctx.fillRect(8, -2, 1, 1);
  }
  ctx.restore();

  if (ally && hp !== undefined && maxHp !== undefined && hp < maxHp && hp > 0) {
    const barW = maxHp * 3 - 1;
    const bx = x - Math.floor(barW / 2);
    const by = y - 16;
    ctx.fillStyle = '#0c1c14';
    ctx.fillRect(bx - 1, by - 1, barW + 2, 3);
    for (let i = 0; i < maxHp; i++) {
      ctx.fillStyle = i < Math.ceil(hp) ? (hp <= 1 ? '#ff6b61' : '#7cf7b2') : '#233d2e';
      ctx.fillRect(bx + i * 3, by, 2, 1);
    }
  }
}

function drawAltarDanunor(
  ctx: CanvasRenderingContext2D,
  kind: AltarBossId,
  x: number,
  y: number,
  time: number,
  chasing: boolean,
  stunned: boolean,
  facing: 1 | -1,
  charging: boolean
): void {
  const palette =
    kind === 'dinoEvil'
      ? DINO_EVIL_PALETTE
      : kind === 'dinoChaos'
        ? DINO_CHAOS_PALETTE
        : kind === 'dinoDeath'
          ? DINO_DEATH_PALETTE
          : DINO_FINAL_PALETTE;
  const frames = buildDinoFramesWithPalette(kind, palette);
  const frameIdx = Math.floor(time * (chasing ? 8.5 : 4.5)) % 3;
  const bodyCy = getAltarBossBodyCy(kind, y, time, chasing);
  const auraColor =
    kind === 'dinoEvil'
      ? 'rgba(76, 204, 82, 0.24)'
      : kind === 'dinoChaos'
        ? 'rgba(230, 34, 46, 0.26)'
        : kind === 'dinoDeath'
          ? 'rgba(155, 92, 246, 0.26)'
          : 'rgba(255, 42, 74, 0.30)';

  // Ground shadow & ominous aura ring
  ctx.fillStyle = stunned ? 'rgba(100, 190, 225, 0.32)' : auraColor;
  ctx.fillRect(x - 18, y - 1, 36, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
  ctx.fillRect(x - 14, y, 28, 3);

  ctx.save();
  ctx.translate(x, bodyCy);
  if (facing < 0) ctx.scale(-1, 1);

  if (kind === 'dinoFinal') {
    // Far jagged black-crimson crest spikes / spectral mantle behind body
    const flick = Math.floor(time * 8) % 2;
    ctx.fillStyle = '#07060a';
    ctx.fillRect(-20, -16 - flick, 4, 10);
    ctx.fillRect(-13, -19 + flick, 4, 12);
    ctx.fillStyle = '#7a1628';
    ctx.fillRect(-19, -14 - flick, 2, 6);
    ctx.fillRect(-12, -17 + flick, 2, 8);
  }

  // Scaled 2x iconic Danuñor silhouette (48x28)
  ctx.drawImage(frames[frameIdx], -24, -14, 48, 28);

  if (kind === 'dinoEvil') {
    // Heavy dark steel armor carapace & crimson spikes on green skin
    ctx.fillStyle = '#12151c';
    ctx.fillRect(-17, -11, 21, 12);
    ctx.fillStyle = '#3c4354';
    ctx.fillRect(-16, -10, 19, 10);
    ctx.fillStyle = '#6b768f';
    ctx.fillRect(-15, -10, 16, 3);
    ctx.fillStyle = '#252a36';
    ctx.fillRect(-16, -2, 19, 2);
    // Crimson trim & armor plates
    ctx.fillStyle = '#b82525';
    ctx.fillRect(-13, -6, 13, 2);
    ctx.fillRect(-12, -13, 3, 3);
    ctx.fillRect(-6, -14, 3, 4);
    ctx.fillRect(0, -12, 3, 3);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(-11, -13, 1, 2);
    ctx.fillRect(-5, -14, 1, 2);
    // Spiked shoulder pauldron & iron brow helm
    ctx.fillStyle = '#12151c';
    ctx.fillRect(-1, -4, 9, 9);
    ctx.fillStyle = '#4e586e';
    ctx.fillRect(0, -3, 7, 7);
    ctx.fillStyle = '#8b98b5';
    ctx.fillRect(0, -3, 7, 2);
    ctx.fillStyle = '#12151c';
    ctx.fillRect(9, -8, 12, 4);
    ctx.fillStyle = '#4e586e';
    ctx.fillRect(10, -7, 10, 2);
    // Fierce red eye
    ctx.fillStyle = '#ff1f1f';
    ctx.fillRect(14, -4, 4, 3);
    ctx.fillStyle = '#ffd1d1';
    ctx.fillRect(15, -3, 2, 1);
  } else if (kind === 'dinoChaos') {
    // Tactical gold Cyclops-inspired chest harness
    ctx.fillStyle = '#9c7812';
    ctx.fillRect(-10, -10, 4, 14);
    ctx.fillStyle = '#f2c738';
    ctx.fillRect(-9, -10, 2, 14);
    ctx.fillStyle = '#141926';
    ctx.fillRect(-11, -4, 6, 4);
    ctx.fillStyle = '#e62222';
    ctx.fillRect(-10, -3, 4, 2);
    // Iconic Cyclops-style ruby quartz visor glasses
    ctx.fillStyle = '#0d101a';
    ctx.fillRect(8, -5, 16, 6);
    ctx.fillStyle = '#f2c738';
    ctx.fillRect(9, -5, 14, 1);
    ctx.fillRect(9, 0, 14, 1);
    ctx.fillRect(9, -4, 2, 4);
    ctx.fillStyle = '#e62222';
    ctx.fillRect(11, -4, 12, 4);
    ctx.fillStyle = charging ? '#ffffff' : '#ff7d73';
    ctx.fillRect(12, -3, 10, 2);
  } else if (kind === 'dinoDeath') {
    // Exposed pale bone ribs & tattered necromancer violet shroud
    ctx.fillStyle = '#160b24';
    ctx.fillRect(-18, -11, 22, 8);
    ctx.fillStyle = '#3c2061';
    ctx.fillRect(-17, -10, 20, 6);
    ctx.fillStyle = '#5e3594';
    ctx.fillRect(-15, -10, 16, 2);
    const rag = Math.floor(time * 6) % 2;
    ctx.fillStyle = '#2a1645';
    ctx.fillRect(-17, -3, 3, 5 + rag);
    ctx.fillRect(-11, -3, 3, 6 - rag);
    ctx.fillRect(-5, -3, 3, 5 + rag);
    ctx.fillRect(1, -3, 3, 4);
    // Pale exposed rib bars
    ctx.fillStyle = '#e8e2cf';
    ctx.fillRect(-14, 1, 2, 5);
    ctx.fillRect(-9, 1, 2, 5);
    ctx.fillRect(-4, 1, 2, 5);
    // Hollow necrotic socket & glowing emerald eye
    ctx.fillStyle = '#09070d';
    ctx.fillRect(13, -5, 6, 4);
    ctx.fillStyle = '#7dff9e';
    ctx.fillRect(15, -4, 3, 2);
  } else {
    // Danuñor Final: dark obsidian-crimson armor + massive curved BLACK HORNS + ruby visor eyes
    ctx.fillStyle = '#07060a';
    ctx.fillRect(-17, -11, 22, 12);
    ctx.fillStyle = '#1f1929';
    ctx.fillRect(-16, -10, 20, 10);
    ctx.fillStyle = '#3e3352';
    ctx.fillRect(-15, -10, 18, 2);
    // Crimson-gold imperial trim
    ctx.fillStyle = '#c9203c';
    ctx.fillRect(-14, -6, 16, 2);
    ctx.fillStyle = '#f2c738';
    ctx.fillRect(-7, -7, 4, 4);
    ctx.fillStyle = '#ff2a4a';
    ctx.fillRect(-6, -6, 2, 2);

    // Massive curved BLACK HORNS (far horn & near horn sweeping up and back from head)
    ctx.fillStyle = '#050408';
    // Far horn (slightly higher/further back)
    ctx.fillRect(9, -12, 4, 6);
    ctx.fillRect(7, -17, 4, 6);
    ctx.fillRect(4, -21, 4, 5);
    ctx.fillRect(2, -23, 3, 3);
    // Near horn (bold sweeping primary black horn)
    ctx.fillRect(13, -12, 5, 7);
    ctx.fillRect(12, -18, 5, 7);
    ctx.fillRect(9, -23, 4, 6);
    ctx.fillRect(7, -26, 3, 4);
    // Subtle dark-slate metallic ridge so the pure black horns pop against dark walls
    ctx.fillStyle = '#423952';
    ctx.fillRect(16, -17, 1, 8);
    ctx.fillRect(12, -22, 1, 5);
    ctx.fillRect(8, -25, 1, 3);
    ctx.fillRect(9, -16, 1, 5);
    ctx.fillRect(6, -20, 1, 4);

    // Glowing crimson-gold hybrid visor eyes
    ctx.fillStyle = '#050408';
    ctx.fillRect(10, -5, 13, 5);
    ctx.fillStyle = '#ff1f3d';
    ctx.fillRect(12, -4, 10, 3);
    ctx.fillStyle = charging ? '#ffffff' : '#ffe073';
    ctx.fillRect(14, -3, 6, 1);
  }

  ctx.restore();
}

export function drawAltarBossGlow(
  ctx: CanvasRenderingContext2D,
  kind: AltarBossId,
  x: number,
  y: number,
  time: number,
  chasing: boolean,
  frozen: boolean,
  facing: 1 | -1,
  chargeKind: 'none' | 'lightning' | 'beam' | 'summon'
): void {
  const bodyCy = getAltarBossBodyCy(kind, y, time, chasing);
  const ex = x + facing * 16;
  const ey = bodyCy - 3;
  const pulse = Math.floor(time * 20) % 2;

  if (kind === 'dinoEvil') {
    ctx.fillStyle = frozen ? '#8ef7ff' : '#ff1f1f';
    ctx.fillRect(ex - 2, ey - 1, 5, 3);
    ctx.fillStyle = '#ffd6d6';
    ctx.fillRect(ex - 1, ey, 3, 1);
  } else if (kind === 'dinoChaos') {
    const vx = facing > 0 ? x + 11 : x - 23;
    ctx.fillStyle = frozen ? '#8ef7ff' : chargeKind === 'beam' ? '#ff3b30' : '#e62222';
    ctx.fillRect(vx, ey - 1, 12, 4);
    ctx.fillStyle = chargeKind === 'beam' ? '#ffffff' : '#ff9c94';
    ctx.fillRect(vx + 1, ey, 10, 2);
  } else if (kind === 'dinoDeath') {
    ctx.fillStyle = frozen ? '#8ef7ff' : '#7dff9e';
    ctx.fillRect(ex - 2, ey - 1, 4, 2);
    ctx.fillStyle = '#e8ffed';
    ctx.fillRect(ex - 1, ey - 1, 2, 1);
  } else {
    const vx = facing > 0 ? x + 12 : x - 22;
    ctx.fillStyle = frozen ? '#8ef7ff' : '#ff1f3d';
    ctx.fillRect(vx, ey - 1, 10, 3);
    ctx.fillStyle = chargeKind !== 'none' ? '#ffffff' : '#ffe073';
    ctx.fillRect(vx + 2, ey, 6, 1);
  }

  if (chargeKind !== 'none' && !frozen) {
    const sx = x + facing * 22;
    const sy = bodyCy - 1;
    const col =
      chargeKind === 'lightning'
        ? pulse === 0
          ? '#ffe84d'
          : '#7cf7ff'
        : chargeKind === 'beam'
          ? '#ff2a2a'
          : '#c792ff';
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(sx - 5 - pulse, sy - 5 - pulse, 10 + pulse * 2, 10 + pulse * 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
  }
}

const ALTAR_CRYSTAL_COLORS = ['#4ee85a', '#ff3b4a', '#b882ff', '#ffe066'] as const;

export function drawAltarPedestal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  defeatedMask: boolean[],
  hasWand: boolean
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);

  // Drop shadow beneath obsidian dais
  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fillRect(x - 22, y - 4, 44, 14);

  // Outer stepped stone tier
  ctx.fillStyle = '#120f17';
  ctx.fillRect(x - 20, y - 8, 40, 16);
  ctx.fillStyle = '#2d2638';
  ctx.fillRect(x - 19, y - 7, 38, 14);
  ctx.fillStyle = '#473c57';
  ctx.fillRect(x - 19, y - 7, 38, 2);

  // Central carved altar slab with golden inlay
  ctx.fillStyle = '#0e0b12';
  ctx.fillRect(x - 14, y - 16, 28, 16);
  ctx.fillStyle = '#382f45';
  ctx.fillRect(x - 13, y - 15, 26, 14);
  ctx.fillStyle = '#5a4d6e';
  ctx.fillRect(x - 13, y - 15, 26, 3);
  ctx.fillStyle = '#c99b26';
  ctx.fillRect(x - 11, y - 12, 22, 1);
  ctx.fillRect(x - 11, y - 4, 22, 1);
  ctx.fillRect(x - 11, y - 12, 1, 9);
  ctx.fillRect(x + 10, y - 12, 1, 9);

  // 4 elemental seal sockets across the front face
  for (let i = 0; i < 4; i++) {
    const sx = x - 8 + i * 5;
    const sy = y - 9;
    ctx.fillStyle = '#110d17';
    ctx.fillRect(sx - 1, sy - 1, 3, 4);
    ctx.fillStyle = defeatedMask[i] ? ALTAR_CRYSTAL_COLORS[i] : '#3a3245';
    ctx.fillRect(sx, sy, 1, 2);
  }

  // Hovering relic above the slab
  const bob = Math.round(Math.sin(time * 3.6) * 2);
  const ry = y - 24 + bob;
  ctx.fillStyle = hasWand ? '#ffe875' : '#e8c452';
  ctx.fillRect(x - 1, ry - 4, 2, 10);
  ctx.fillRect(x - 4, ry - 2, 8, 2);
  ctx.fillStyle = hasWand ? '#8ef7ea' : '#ff5e73';
  ctx.fillRect(x - 2, ry - 5, 4, 4);
}

export function drawAltarGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  defeatedMask: boolean[],
  hasWand: boolean
): void {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const bob = Math.round(Math.sin(time * 3.6) * 2);
  const ry = y - 24 + bob;
  const pulse = 0.72 + Math.sin(time * 4.5) * 0.25;

  // 4 lit boss seal crystals gleam above darkness
  for (let i = 0; i < 4; i++) {
    if (!defeatedMask[i]) continue;
    const sx = x - 8 + i * 5;
    const sy = y - 9;
    ctx.fillStyle = ALTAR_CRYSTAL_COLORS[i];
    ctx.fillRect(sx, sy, 1, 2);
  }

  // Radiant hovering altar crest above darkness
  ctx.globalAlpha = 0.28 * pulse;
  ctx.fillStyle = hasWand ? '#8ef7ea' : '#ffe066';
  ctx.fillRect(x - 5, ry - 8, 10, 12);
  ctx.globalAlpha = 1;
  ctx.fillStyle = hasWand ? '#d9fff9' : '#fff6bd';
  ctx.fillRect(x - 1, ry - 4, 2, 2);
}

export function drawAltarWandIcon(ctx: CanvasRenderingContext2D): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  // Diagonal 16x16 pixel mini-altar magic wand scaled cleanly to canvas
  const s = Math.max(1, Math.floor(Math.min(w, h) / 16));
  const ox = Math.floor((w - 16 * s) / 2);
  const oy = Math.floor((h - 16 * s) / 2);
  const p = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x * s, oy + y * s, s, s);
  };

  // Obsidian-gold wand shaft (bottom-left to top-right)
  for (let i = 2; i <= 10; i++) {
    const x = i;
    const y = 15 - i;
    p(x - 1, y, '#140f1c');
    p(x, y + 1, '#140f1c');
    p(x, y, i % 3 === 0 ? '#f2c738' : '#503d6b');
  }
  p(2, 13, '#ffe875'); // pommel gem

  // Miniature golden altar crest at the tip
  const goldCoords: Array<[number, number, string]> = [
    [9, 4, '#c99714'],
    [10, 3, '#ffe875'],
    [11, 2, '#fff6bd'],
    [12, 3, '#ffe875'],
    [13, 4, '#f2c738'],
    [12, 5, '#ffe875'],
    [11, 6, '#c99714'],
    [10, 5, '#f2c738'],
    [9, 2, '#f2c738'],
    [13, 2, '#f2c738'],
    [13, 6, '#c99714'],
  ];
  for (const [x, y, c] of goldCoords) p(x, y, c);

  // Glowing emerald-cyan necrotic soul gem inside the altar crest
  p(11, 3, '#8ef7ea');
  p(11, 4, '#ffffff');
  p(10, 4, '#5ce69a');
  p(12, 4, '#7cf7ff');
  p(11, 5, '#42b878');

  // Crisp magic sparkles
  p(7, 2, '#ffe875');
  p(14, 1, '#8ef7ea');
  p(14, 8, '#7cf7ff');
}

// ============================================================================
// MINECRAFT ENDER DRAGON PET & DESTRUCTIBLE DIRT BLOCKS
// ============================================================================

let cachedEnderDragonFrames: HTMLCanvasElement[] | null = null;
let cachedDirtBlockVariants: HTMLCanvasElement[] | null = null;

function buildEnderDragonFrames(): HTMLCanvasElement[] {
  if (cachedEnderDragonFrames) return cachedEnderDragonFrames;
  const frames: HTMLCanvasElement[] = [];

  for (let f = 0; f < 3; f++) {
    // 30x20 blocky Minecraft Ender Dragon facing right (0: mid wings, 1: up, 2: down)
    const [c, ctx] = makeCanvas(30, 20);
    const tailShift = f === 1 ? 1 : f === 2 ? -1 : 0;

    // 1. Far wing (slightly darker obsidian, tucked behind torso)
    ctx.fillStyle = '#0e0c14';
    if (f === 1) {
      ctx.fillRect(10, 2, 7, 7);
      ctx.fillRect(8, 3, 3, 5);
      ctx.fillStyle = '#252136';
      ctx.fillRect(10, 2, 7, 1);
      ctx.fillRect(14, 3, 1, 5);
    } else if (f === 2) {
      ctx.fillRect(11, 10, 6, 6);
      ctx.fillStyle = '#252136';
      ctx.fillRect(14, 11, 1, 4);
    } else {
      ctx.fillRect(9, 4, 8, 6);
      ctx.fillStyle = '#252136';
      ctx.fillRect(10, 4, 7, 1);
    }

    // 2. Segmented blocky tail (x=1..8) with iconic light-grey spine bumps
    const tailSegs: Array<[number, number]> = [
      [1, 11 + tailShift],
      [3, 11 + Math.round(tailShift * 0.5)],
      [5, 10],
      [7, 10],
    ];
    for (const [tx, ty] of tailSegs) {
      ctx.fillStyle = '#09080d';
      ctx.fillRect(tx - 1, ty, 3, 4);
      ctx.fillStyle = '#181622';
      ctx.fillRect(tx, ty + 1, 2, 2);
      ctx.fillStyle = '#2c293d';
      ctx.fillRect(tx, ty + 1, 2, 1);
      ctx.fillStyle = '#8b87a0';
      ctx.fillRect(tx, ty, 1, 1);
    }

    // 3. Tucked boxy legs beneath torso
    ctx.fillStyle = '#09080d';
    ctx.fillRect(10, 14, 3, 4);
    ctx.fillRect(15, 14, 3, 4);
    ctx.fillStyle = '#1c1a26';
    ctx.fillRect(10, 14, 2, 3);
    ctx.fillRect(15, 14, 2, 3);
    ctx.fillStyle = '#7c7891';
    ctx.fillRect(11, 16, 1, 1);
    ctx.fillRect(16, 16, 1, 1);

    // 4. Main boxy obsidian torso (x=9..18, y=9..14)
    ctx.fillStyle = '#09080d';
    ctx.fillRect(8, 8, 11, 7);
    ctx.fillStyle = '#171620';
    ctx.fillRect(9, 9, 9, 5);
    ctx.fillStyle = '#2a273b';
    ctx.fillRect(9, 9, 9, 2);
    ctx.fillStyle = '#111018';
    ctx.fillRect(9, 13, 9, 1);
    // Iconic Minecraft light-grey dorsal spine plates
    ctx.fillStyle = '#7f7b94';
    ctx.fillRect(10, 7, 2, 2);
    ctx.fillRect(13, 7, 2, 2);
    ctx.fillRect(16, 7, 2, 2);
    ctx.fillStyle = '#b1adc7';
    ctx.fillRect(10, 7, 1, 1);
    ctx.fillRect(13, 7, 1, 1);
    ctx.fillRect(16, 7, 1, 1);

    // 5. Blocky neck segments (x=18..20)
    ctx.fillStyle = '#09080d';
    ctx.fillRect(18, 8, 3, 5);
    ctx.fillStyle = '#1b1926';
    ctx.fillRect(18, 9, 3, 3);
    ctx.fillStyle = '#2c293d';
    ctx.fillRect(18, 9, 3, 1);
    ctx.fillStyle = '#8b87a0';
    ctx.fillRect(19, 8, 1, 1);

    // 6. Iconic boxy Ender Dragon head & elongated snout (x=21..29)
    ctx.fillStyle = '#09080d';
    ctx.fillRect(20, 6, 7, 7); // skull outline
    ctx.fillRect(26, 8, 4, 5); // snout outline
    ctx.fillStyle = '#191724';
    ctx.fillRect(21, 7, 5, 5);
    ctx.fillRect(26, 9, 3, 3);
    ctx.fillStyle = '#2d2a40';
    ctx.fillRect(21, 7, 5, 2);
    ctx.fillRect(26, 9, 3, 1);
    // Jaw seam & nostrils
    ctx.fillStyle = '#0b0a10';
    ctx.fillRect(25, 11, 4, 1);
    ctx.fillStyle = '#4e4966';
    ctx.fillRect(27, 9, 1, 1);
    // Dual grey ear-horns on top of skull
    ctx.fillStyle = '#6f6b82';
    ctx.fillRect(21, 5, 2, 2);
    ctx.fillRect(24, 5, 2, 2);
    ctx.fillStyle = '#a9a5bf';
    ctx.fillRect(21, 5, 1, 1);
    ctx.fillRect(24, 5, 1, 1);
    // Signature glowing magenta rectangular eye (3x1)
    ctx.fillStyle = '#c026d3';
    ctx.fillRect(22, 9, 3, 1);
    ctx.fillStyle = '#ff94f7';
    ctx.fillRect(23, 9, 1, 1);

    // 7. Near angular flapping bat-dragon wing anchored at shoulder (x=12..14, y=9..10)
    if (f === 1) {
      // Swept high up
      ctx.fillStyle = '#09080d';
      ctx.fillRect(3, 1, 11, 3);
      ctx.fillRect(4, 3, 10, 4);
      ctx.fillRect(7, 6, 8, 4);
      ctx.fillStyle = '#14121e';
      ctx.fillRect(4, 2, 9, 3);
      ctx.fillRect(6, 5, 7, 3);
      ctx.fillRect(9, 8, 5, 2);
      // Jointed bone spars & ribs
      ctx.fillStyle = '#3f3b54';
      ctx.fillRect(4, 1, 10, 1);
      ctx.fillRect(12, 2, 2, 8);
      ctx.fillStyle = '#292538';
      ctx.fillRect(8, 2, 1, 6);
      ctx.fillRect(5, 2, 1, 4);
    } else if (f === 2) {
      // Swept down
      ctx.fillStyle = '#09080d';
      ctx.fillRect(5, 10, 10, 4);
      ctx.fillRect(4, 13, 10, 4);
      ctx.fillRect(3, 16, 8, 3);
      ctx.fillStyle = '#14121e';
      ctx.fillRect(6, 11, 8, 3);
      ctx.fillRect(5, 14, 8, 3);
      ctx.fillRect(4, 17, 6, 1);
      ctx.fillStyle = '#3f3b54';
      ctx.fillRect(12, 10, 2, 7);
      ctx.fillRect(4, 17, 9, 1);
      ctx.fillStyle = '#292538';
      ctx.fillRect(9, 11, 1, 6);
      ctx.fillRect(6, 12, 1, 5);
    } else {
      // Spread wide mid-stroke
      ctx.fillStyle = '#09080d';
      ctx.fillRect(2, 5, 12, 3);
      ctx.fillRect(3, 7, 11, 4);
      ctx.fillRect(6, 10, 8, 3);
      ctx.fillStyle = '#14121e';
      ctx.fillRect(3, 6, 10, 3);
      ctx.fillRect(5, 9, 8, 2);
      ctx.fillStyle = '#3f3b54';
      ctx.fillRect(3, 5, 11, 1);
      ctx.fillRect(12, 6, 2, 5);
      ctx.fillStyle = '#292538';
      ctx.fillRect(8, 6, 1, 5);
      ctx.fillRect(5, 6, 1, 4);
    }

    frames.push(c);
  }

  cachedEnderDragonFrames = frames;
  return frames;
}

function getEnderDragonHoverY(time: number, casting: boolean): number {
  return casting ? -11 : -10 + Math.round(Math.sin(time * 5.2) * 2);
}

function drawEnderDragonInWorld(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  facing: 1 | -1,
  time: number,
  casting: boolean,
  happyTimer: number
): void {
  const frames = buildEnderDragonFrames();
  const flapCycle = [0, 1, 0, 2];
  const frameIdx = flapCycle[Math.floor(time * (casting ? 12 : 6.4)) % 4];
  const hoverY = getEnderDragonHoverY(time, casting);

  // Soft dark-violet ground shadow beneath the flying dragon
  ctx.fillStyle = 'rgba(18, 8, 26, 0.42)';
  ctx.fillRect(sx - 10, sy - 1, 20, 3);
  ctx.fillStyle = casting ? 'rgba(232, 121, 249, 0.36)' : 'rgba(168, 85, 247, 0.2)';
  ctx.fillRect(sx - 7, sy, 14, 1);

  ctx.save();
  ctx.translate(sx, sy + hoverY);
  if (facing < 0) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(frames[frameIdx], -15, -18);

  // Brief magenta jaw flare when placing/breaking a Minecraft dirt block
  if (casting) {
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(11, -7, 4, 2);
    ctx.fillStyle = '#ffd6fc';
    ctx.fillRect(12, -7, 2, 1);
  }
  ctx.restore();

  if (happyTimer > 0) {
    const progress = 1 - Math.min(1, happyTimer / 1.1);
    const hy = sy - 32 - Math.round(progress * 6);
    ctx.globalAlpha = happyTimer < 0.35 ? happyTimer / 0.35 : 1;
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(sx, hy - 2, 1, 5);
    ctx.fillRect(sx - 2, hy, 5, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, hy, 1, 1);
    ctx.globalAlpha = 1;
  }
}

export function drawEnderDragonGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  casting: boolean
): void {
  const sx = Math.round(cx);
  const sy = Math.round(cy) + getEnderDragonHoverY(time, casting);
  // Eye lives at local sprite (22..24, 9) drawn at (-15, -18) => (+7..+9, -9)
  const ex = facing > 0 ? sx + 7 : sx - 10;
  const ey = sy - 9;

  ctx.fillStyle = casting ? 'rgba(240, 100, 255, 0.5)' : 'rgba(217, 70, 239, 0.32)';
  ctx.fillRect(ex - 1, ey - 1, 5, 3);
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(ex, ey, 3, 1);
  ctx.fillStyle = casting ? '#ffffff' : '#ffb8fb';
  ctx.fillRect(ex + 1, ey, 1, 1);

  if (casting) {
    const mx = facing > 0 ? sx + 12 : sx - 15;
    ctx.fillStyle = 'rgba(232, 121, 249, 0.45)';
    ctx.fillRect(mx - 1, sy - 8, 5, 4);
    ctx.fillStyle = '#ffd6fc';
    ctx.fillRect(mx, sy - 7, 3, 2);
  }
}

function buildDirtBlockVariants(): HTMLCanvasElement[] {
  if (cachedDirtBlockVariants) return cachedDirtBlockVariants;
  const variants: HTMLCanvasElement[] = [];
  const topPalette = ['#866043', '#966c4a', '#a67a54', '#79553a', '#6c4b32', '#593d29'];
  const sidePalette = ['#684830', '#755237', '#5d402a', '#523825', '#462f1e'];
  const pebbleTop = ['#8a8681', '#a39f99'];
  const pebbleSide = ['#686561', '#7a7772'];

  for (let v = 0; v < 4; v++) {
    const [c, ctx] = makeCanvas(TILE_SIZE, TILE_SIZE);
    // 12x12 chunky 2x2 Minecraft-style texels across 24x24
    const cells = TILE_SIZE / 2;
    const topRows = 8; // 16px sunlit top face, 8px shaded south front face
    for (let gy = 0; gy < cells; gy++) {
      const isSide = gy >= topRows;
      for (let gx = 0; gx < cells; gx++) {
        const r = hash2d(gx, gy, 701 + v * 97);
        const r2 = hash2d(gx + 19, gy + 31, 919 + v * 53);
        let color: string;
        if (r2 > 0.935) {
          const p = isSide ? pebbleSide : pebbleTop;
          color = p[r > 0.5 ? 1 : 0];
        } else {
          const pal = isSide ? sidePalette : topPalette;
          color = pal[Math.min(pal.length - 1, Math.floor(r * pal.length))];
        }
        ctx.fillStyle = color;
        ctx.fillRect(gx * 2, gy * 2, 2, 2);
      }
    }

    // Crisp bevel separating top face from shaded south face
    const ridgeY = topRows * 2;
    ctx.fillStyle = 'rgba(218, 174, 130, 0.36)';
    ctx.fillRect(1, 1, TILE_SIZE - 2, 1);
    ctx.fillRect(1, 1, 1, ridgeY - 1);
    ctx.fillStyle = '#a87d57';
    ctx.fillRect(1, ridgeY - 1, TILE_SIZE - 2, 1);
    ctx.fillStyle = '#472f1d';
    ctx.fillRect(1, ridgeY, TILE_SIZE - 2, 1);

    // Subtle dark pixel outline for unmistakable tiled Minecraft blocks
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(0, 0, TILE_SIZE, 1);
    ctx.fillRect(0, TILE_SIZE - 1, TILE_SIZE, 1);
    ctx.fillRect(0, 0, 1, TILE_SIZE);
    ctx.fillRect(TILE_SIZE - 1, 0, 1, TILE_SIZE);

    variants.push(c);
  }

  cachedDirtBlockVariants = variants;
  return variants;
}

export function drawDirtBlock(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  variant: number,
  hp: number,
  maxHp: number,
  hitFlash: number
): void {
  const variants = buildDirtBlockVariants();
  const x = Math.round(sx);
  const y = Math.round(sy);
  const sprite = variants[((variant % variants.length) + variants.length) % variants.length];
  ctx.drawImage(sprite, x, y);

  // Progressive Minecraft-style dark pixel fracture cracks as HP drops
  const ratio = hp / Math.max(1, maxHp);
  if (ratio <= 0.78) {
    ctx.fillStyle = 'rgba(18, 10, 5, 0.78)';
    ctx.fillRect(x + 10, y + 7, 3, 2);
    ctx.fillRect(x + 12, y + 9, 2, 3);
    ctx.fillRect(x + 9, y + 9, 2, 2);
  }
  if (ratio <= 0.52) {
    ctx.fillStyle = 'rgba(16, 8, 4, 0.85)';
    ctx.fillRect(x + 7, y + 5, 3, 2);
    ctx.fillRect(x + 14, y + 11, 3, 2);
    ctx.fillRect(x + 11, y + 12, 2, 4);
    ctx.fillRect(x + 6, y + 11, 3, 2);
    ctx.fillRect(x + 14, y + 5, 2, 3);
  }
  if (ratio <= 0.28) {
    ctx.fillStyle = 'rgba(12, 6, 3, 0.92)';
    ctx.fillRect(x + 4, y + 3, 3, 2);
    ctx.fillRect(x + 17, y + 3, 3, 2);
    ctx.fillRect(x + 17, y + 13, 3, 3);
    ctx.fillRect(x + 4, y + 14, 3, 3);
    ctx.fillRect(x + 10, y + 16, 3, 5);
    ctx.fillRect(x + 15, y + 18, 3, 3);
    ctx.fillRect(x + 6, y + 19, 3, 2);
  }

  if (hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 240, 214, ${Math.min(0.45, hitFlash * 3.2).toFixed(3)})`;
    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  }
}

export function drawDirtBlockIcon(ctx: CanvasRenderingContext2D): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  const block = buildDirtBlockVariants()[0];
  ctx.drawImage(block, 0, 0, w, h);
}

// ---------------------------------------------------------------------------
// MINI V1 (ULTRAKILL) - Blood is Fuel / La sangre es combustible
// ---------------------------------------------------------------------------

let cachedMiniV1Frames: HTMLCanvasElement[] | null = null;

function buildMiniV1Frames(): HTMLCanvasElement[] {
  if (cachedMiniV1Frames) return cachedMiniV1Frames;
  const frames: HTMLCanvasElement[] = [];

  for (let f = 0; f < 3; f++) {
    // 18x18 ULTRAKILL V1 Chassis (0: hover, 1: wing flare +1px up, 2: wing thrust)
    const [c, ctx] = makeCanvas(18, 18);
    const bob = f === 1 ? -1 : 0;
    const wingShift = f === 1 ? -1 : f === 2 ? 1 : 0;

    // 1. Radiant Golden Energy Wings (4 angled wings fanning behind back)
    // Upper wings
    ctx.fillStyle = f === 1 ? '#fef08a' : '#facc15';
    ctx.fillRect(1, 2 + bob + wingShift, 4, 2);
    ctx.fillRect(3, 1 + bob + wingShift, 3, 2);
    ctx.fillRect(5, 3 + bob + wingShift, 3, 2);
    // Lower wings
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 6 + bob + wingShift, 4, 2);
    ctx.fillRect(2, 7 + bob + wingShift, 3, 2);
    ctx.fillStyle = '#38bdf8'; // Cyan energy tips
    ctx.fillRect(0, 3 + bob + wingShift, 1, 1);
    ctx.fillRect(0, 7 + bob + wingShift, 1, 1);

    // 2. Robotic Torso & chassis (x=6..11, y=5..11)
    // Dark joints
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(7, 5 + bob, 5, 8);
    ctx.fillRect(6, 6 + bob, 7, 6);
    // Electric blue armor plating
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(8, 6 + bob, 4, 5);
    ctx.fillRect(7, 7 + bob, 5, 3);
    // Highlight blue edge
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(9, 6 + bob, 3, 1);
    ctx.fillRect(8, 7 + bob, 1, 3);
    // Blood intake vent (crimson chest core)
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(10, 8 + bob, 2, 2);
    ctx.fillStyle = '#fee2e2';
    ctx.fillRect(10, 8 + bob, 1, 1);

    // 3. Angular V1 Head & Glowing Optic Lens (x=10..15, y=2..6)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, 2 + bob, 5, 4);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(11, 2 + bob, 4, 3);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(12, 1 + bob, 3, 1);
    // Iconic Yellow Optic Sensor Eye
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(13, 3 + bob, 3, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(13, 3 + bob, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, 3 + bob, 1, 1);

    // 4. Reverse-joint robot legs & thruster boots (y=12..17)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(7, 12 + bob, 2, 3);
    ctx.fillRect(10, 12 + bob, 2, 3);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, 14 + bob, 2, 2);
    ctx.fillRect(9, 14 + bob, 2, 2);
    // Thruster boots
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(6, 16 + bob, 3, 1);
    ctx.fillRect(9, 16 + bob, 3, 1);
    // Thruster exhaust spark
    ctx.fillStyle = '#facc15';
    ctx.fillRect(7, 17 + bob, 1, 1);
    ctx.fillRect(10, 17 + bob, 1, 1);

    frames.push(c);
  }

  cachedMiniV1Frames = frames;
  return frames;
}

function drawMiniV1InWorld(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  moving: boolean,
  happyTimer = 0
): void {
  const frames = buildMiniV1Frames();
  const hover = Math.round(Math.sin(time * 5.2) * 2);
  const frameIdx = moving
    ? Math.floor(time * 12) % 3
    : Math.floor(time * 6) % 3;
  const happyHop =
    happyTimer > 0.7
      ? -Math.round(Math.sin(((happyTimer - 0.7) / 0.4) * Math.PI) * 4)
      : 0;
  const sx = Math.round(cx);
  const sy = Math.round(cy);

  // Soft electric-blue / golden shadow on the floor
  ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
  ctx.fillRect(sx - 7, sy - 1, 14, 3);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
  ctx.fillRect(sx - 4, sy, 8, 1);

  ctx.save();
  ctx.translate(sx, sy - 10 + hover + happyHop);
  if (facing < 0) {
    ctx.scale(-1, 1);
  }

  // Soft golden wing aura behind V1
  ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
  ctx.fillRect(-10, -8, 8, 12);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.fillRect(-8, -6, 6, 8);

  ctx.drawImage(frames[frameIdx], -9, -9);
  ctx.restore();
}

export function drawMiniV1Glow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number
): void {
  const hover = Math.round(Math.sin(time * 5.2) * 2);
  const sx = Math.round(cx);
  const sy = Math.round(cy) - 10 + hover;
  const eyeX = sx + facing * 4;
  const eyeY = sy - 6;

  // Luminous yellow optic sensor gleams through darkness
  ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.fillRect(eyeX - 2, eyeY - 2, 5, 5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(eyeX - 1, eyeY - 1, 3, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(eyeX, eyeY, 1, 1);

  // Wing tips spark
  const wingX = sx - facing * 7;
  ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.fillRect(wingX, sy - 7, 2, 2);
  ctx.fillRect(wingX, sy - 3, 2, 2);
}

function drawMiniV1Preview(ctx: CanvasRenderingContext2D, frame: number): void {
  const frames = buildMiniV1Frames();
  const frameIdx = ((frame % frames.length) + frames.length) % frames.length;
  const isWide = ctx.canvas.width >= 80;
  const scale = Math.max(
    1,
    Math.floor(Math.min(ctx.canvas.width / (isWide ? 38 : 26), ctx.canvas.height / 24))
  );
  const bob = frameIdx === 1 ? -scale : 0;
  const dx = Math.floor((ctx.canvas.width - 18 * scale) / 2) - (isWide ? 8 * scale : 0);
  const dy = Math.floor((ctx.canvas.height - 18 * scale) / 2) + bob;

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.fillRect(dx + 3 * scale, ctx.canvas.height - 3 * scale, 12 * scale, 2 * scale);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
  ctx.fillRect(dx + 5 * scale, ctx.canvas.height - 2 * scale, 8 * scale, scale);

  // Wings glowing aura
  ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
  ctx.fillRect(dx - scale, dy + scale, 8 * scale, 12 * scale);

  ctx.drawImage(frames[frameIdx], dx, dy, 18 * scale, 18 * scale);

  // On wide preview: draw blood droplet (+1 ♥ SANGRE)
  if (isWide) {
    const hx = dx + 24 * scale;
    const hy = Math.floor(ctx.canvas.height / 2) - 5 * scale + (frameIdx === 1 ? -scale : 0);

    // Glowing blood drop
    ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
    ctx.fillRect(hx - scale, hy - scale, 9 * scale, 11 * scale);
    // Blood drop pixel art
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(hx + 3 * scale, hy, 2 * scale, 2 * scale);
    ctx.fillRect(hx + 2 * scale, hy + 2 * scale, 4 * scale, 3 * scale);
    ctx.fillRect(hx + scale, hy + 5 * scale, 6 * scale, 3 * scale);
    ctx.fillRect(hx + 2 * scale, hy + 8 * scale, 4 * scale, scale);
    // Blood glint
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(hx + 2 * scale, hy + 3 * scale, scale, 3 * scale);
  }
}

// ---------------------------------------------------------------------------
// DANUÑOR DE JOJO'S - Stand Enemy Boss
// ---------------------------------------------------------------------------

function drawEnemyStand(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  time: number,
  facing: 1 | -1,
  barraging: boolean,
  stunned: boolean
): void {
  // Stand hover offset: slightly behind shoulder when idle, lunging in front when barraging
  const standHover = Math.round(Math.sin(time * 4.2) * 2.5);
  const standX = barraging ? dx + facing * 20 : dx - facing * 18;
  const standY = dy - 22 + standHover + (barraging ? (Math.floor(time * 30) % 2) : 0);

  // Menacing spirit shadow beneath Stand
  ctx.fillStyle = barraging ? 'rgba(239, 68, 68, 0.42)' : 'rgba(124, 58, 237, 0.32)';
  ctx.fillRect(standX - 10, dy - 2, 20, 3);

  ctx.save();
  ctx.translate(standX, standY);
  if (facing < 0) ctx.scale(-1, 1);

  // Stand Spirit Aura (swirling crimson & purple flames)
  const auraCol = barraging ? 'rgba(239, 68, 68, 0.38)' : 'rgba(124, 58, 237, 0.32)';
  const innerAura = barraging ? 'rgba(251, 191, 36, 0.45)' : 'rgba(168, 85, 247, 0.45)';
  ctx.fillStyle = auraCol;
  ctx.fillRect(-12, -18, 24, 30);
  ctx.fillStyle = innerAura;
  ctx.fillRect(-9, -15, 18, 24);

  // Stand Muscular Silhouette (Dark Indigo / Crimson Demon Stand)
  // Broad shoulders & torso
  ctx.fillStyle = '#1e113a';
  ctx.fillRect(-8, -12, 16, 18);
  ctx.fillStyle = '#4c1d95';
  ctx.fillRect(-7, -11, 14, 16);
  // Chest armor plate (crimson & gold)
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(-5, -8, 10, 8);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-4, -7, 8, 2);
  ctx.fillRect(-1, -5, 2, 4);

  // Stand Head & Horned / Spiked Crown
  ctx.fillStyle = '#2e1065';
  ctx.fillRect(-6, -20, 12, 10);
  ctx.fillStyle = '#581c87';
  ctx.fillRect(-5, -19, 10, 8);
  // Spikes on head
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-6, -22, 2, 3);
  ctx.fillRect(4, -22, 2, 3);
  ctx.fillRect(-1, -23, 2, 4);

  // Menacing Glowing Fiery Red Eyes
  ctx.fillStyle = stunned ? '#60a5fa' : '#ff2244';
  ctx.fillRect(1, -16, 4, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(2, -16, 2, 1);

  // Fist Barrage animation when barraging!
  if (barraging) {
    const pStep = Math.floor(time * 36) % 4;
    // Flying ghost fists in front of Stand
    for (let f = 0; f < 3; f++) {
      const fx = 8 + ((f * 6 + pStep * 5) % 18);
      const fy = -14 + ((f * 9 + pStep * 7) % 20);
      // Punch streak
      ctx.fillStyle = f % 2 === 0 ? 'rgba(239, 68, 68, 0.55)' : 'rgba(251, 191, 36, 0.55)';
      ctx.fillRect(fx - 12, fy, 12, 3);
      // Heavy fist
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(fx - 1, fy - 2, 6, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(fx + 1, fy - 1, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx + 2, fy, 2, 2);
    }
  } else {
    // Folded arms
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(-6, -2, 12, 6);
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(-5, -1, 10, 3);
  }

  ctx.restore();

  // Floating Menacing "ゴ" glyphs rising around boss and Stand!
  const glyphCount = barraging ? 3 : 2;
  for (let g = 0; g < glyphCount; g++) {
    const phase = (time * 0.9 + g * 0.42) % 1;
    const gx = dx + Math.sin(g * 2.1 + time * 1.5) * 26 + (barraging ? facing * 12 : 0);
    const gy = dy - 18 - phase * 28;
    const gColor = g % 2 === 0 ? '#c084fc' : '#fbbf24';
    ctx.globalAlpha = Math.sin(phase * Math.PI);
    drawMenacingGlyph(ctx, gx, gy, gColor, 1);
    ctx.globalAlpha = 1;
  }
}

function drawJojoDanunor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  chasing: boolean,
  stunned: boolean,
  facing: 1 | -1,
  barraging: boolean
): void {
  const frames = buildDinoFramesWithPalette('dinoJojo', DINO_JOJO_PALETTE);
  const hover = Math.round(Math.sin(time * (chasing ? 4.8 : 3.0)) * 2);
  const frameIdx = Math.floor(time * (chasing ? 9 : 4)) % 3;
  const bodyCy = y - 16 + hover;

  // Dark royal purple & crimson ground shadow
  ctx.fillStyle = stunned ? 'rgba(80, 40, 120, 0.38)' : 'rgba(30, 10, 50, 0.52)';
  ctx.fillRect(x - 16, y - 1, 32, 5);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
  ctx.fillRect(x - 12, y, 24, 2);

  // Scaled 2x Danuñor plush body (48x28)
  ctx.save();
  ctx.translate(x, bodyCy);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(frames[frameIdx], -24, -14, 48, 28);

  // Jotaro's iconic peaked cap on Danuñor's head (head is centered around x + 16, y - 6 in body-local coords)
  // Cap brim and crown (midnight black)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(10, -16, 15, 6);
  ctx.fillRect(12, -18, 12, 3);
  ctx.fillRect(8, -13, 10, 3); // visor
  ctx.fillStyle = '#09090b';
  ctx.fillRect(10, -15, 14, 2);
  // Gold badge / hand emblem on front of cap
  ctx.fillStyle = '#facc15';
  ctx.fillRect(18, -17, 3, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(19, -17, 1, 2);

  // Gakuran black coat collar & gold chain draped across chest
  ctx.fillStyle = '#18181b';
  ctx.fillRect(4, -8, 8, 12);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(4, -8, 2, 12);
  // Gold chain links
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(5, -6, 2, 2);
  ctx.fillRect(7, -4, 2, 2);
  ctx.fillRect(9, -2, 2, 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(6, -5, 1, 1);
  ctx.fillRect(8, -3, 1, 1);

  ctx.restore();

  // Floating Enemy Stand beside Danuñor!
  drawEnemyStand(ctx, x, y, time, facing, barraging, stunned);
}

export function drawJojoStandGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  facing: 1 | -1,
  barraging: boolean
): void {
  // Eyes of Stand and Dino glow cleanly above Backrooms darkness
  const hover = Math.round(Math.sin(time * 3.0) * 2);
  const standHover = Math.round(Math.sin(time * 4.2) * 2.5);
  const standX = barraging ? x + facing * 20 : x - facing * 18;
  const standY = y - 22 + standHover;

  // Stand glowing red eyes
  ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
  ctx.fillRect(standX + (facing > 0 ? 0 : -5), standY - 17, 7, 4);
  ctx.fillStyle = '#ff2244';
  ctx.fillRect(standX + (facing > 0 ? 1 : -4), standY - 16, 4, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(standX + (facing > 0 ? 2 : -3), standY - 16, 2, 1);

  // Danuñor glowing golden iris
  const dxEye = x + facing * 16;
  const dyEye = y - 19 + hover;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.fillRect(dxEye - 2, dyEye - 1, 5, 3);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(dxEye - 1, dyEye, 3, 1);
}

// ---------------------------------------------------------------------------
// MINI DANUÑOR DE JOJO'S (Pet Companion with Allied Mini Stand)
// ---------------------------------------------------------------------------

function drawJojoPetAccessories(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  scale: number
): void {
  // Jotaro-style peaked cap (in local 24x14 dino sprite coords, head near x=13..22, y=1..6)
  ctx.fillStyle = '#18181b';
  ctx.fillRect(dx + 16 * scale, dy - 1 * scale, 7 * scale, 3 * scale);
  ctx.fillRect(dx + 17 * scale, dy - 2 * scale, 6 * scale, 2 * scale);
  ctx.fillRect(dx + 18 * scale, dy + 1 * scale, 6 * scale, 2 * scale); // visor
  ctx.fillStyle = '#09090b';
  ctx.fillRect(dx + 16 * scale, dy, 6 * scale, 1 * scale);
  // Gold cap emblem
  ctx.fillStyle = '#facc15';
  ctx.fillRect(dx + 20 * scale, dy - 1 * scale, 2 * scale, 2 * scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(dx + 20 * scale, dy - 1 * scale, 1 * scale, 1 * scale);

  // Dark coat collar & gold chain across chest
  ctx.fillStyle = '#18181b';
  ctx.fillRect(dx + 14 * scale, dy + 4 * scale, 4 * scale, 6 * scale);
  ctx.fillStyle = '#27272a';
  ctx.fillRect(dx + 14 * scale, dy + 4 * scale, 1 * scale, 6 * scale);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(dx + 15 * scale, dy + 5 * scale, 1 * scale, 1 * scale);
  ctx.fillRect(dx + 16 * scale, dy + 6 * scale, 1 * scale, 1 * scale);
  ctx.fillRect(dx + 17 * scale, dy + 7 * scale, 1 * scale, 1 * scale);
}

function drawMiniAlliedStand(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  time: number,
  facing: 1 | -1,
  attacking: boolean,
  scale: number
): void {
  const hover = Math.round(Math.sin(time * 4.8) * 1.5 * scale);
  const standX = attacking ? sx + facing * 11 * scale : sx - facing * 10 * scale;
  const standY = sy - 12 * scale + hover + (attacking ? (Math.floor(time * 28) % 2) * scale : 0);

  ctx.save();
  ctx.translate(standX, standY);
  if (facing < 0) ctx.scale(-1, 1);

  // Purple/gold spirit aura
  ctx.fillStyle = attacking ? 'rgba(250, 204, 21, 0.34)' : 'rgba(139, 92, 246, 0.30)';
  ctx.fillRect(-6 * scale, -9 * scale, 12 * scale, 15 * scale);
  ctx.fillStyle = attacking ? 'rgba(192, 132, 252, 0.44)' : 'rgba(167, 139, 250, 0.38)';
  ctx.fillRect(-4 * scale, -7 * scale, 8 * scale, 11 * scale);

  // Torso & shoulders
  ctx.fillStyle = '#2e1065';
  ctx.fillRect(-4 * scale, -5 * scale, 8 * scale, 9 * scale);
  ctx.fillStyle = '#7c3aed';
  ctx.fillRect(-3 * scale, -4 * scale, 6 * scale, 7 * scale);
  // Gold chest trim
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-2 * scale, -3 * scale, 4 * scale, 2 * scale);

  // Head & gold crown spikes
  ctx.fillStyle = '#3b0764';
  ctx.fillRect(-3 * scale, -10 * scale, 6 * scale, 5 * scale);
  ctx.fillStyle = '#6d28d9';
  ctx.fillRect(-2 * scale, -9 * scale, 4 * scale, 3 * scale);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-3 * scale, -11 * scale, 1 * scale, 2 * scale);
  ctx.fillRect(0, -12 * scale, 1 * scale, 2 * scale);
  ctx.fillRect(2 * scale, -11 * scale, 1 * scale, 2 * scale);

  // Glowing golden-cyan eye
  ctx.fillStyle = attacking ? '#7cf7ff' : '#facc15';
  ctx.fillRect(0, -8 * scale, 2 * scale, 1 * scale);

  // Tiny fist flurry when attacking
  if (attacking) {
    const step = Math.floor(time * 34) % 3;
    for (let f = 0; f < 2; f++) {
      const fx = (4 + ((f * 3 + step * 2) % 6)) * scale;
      const fy = (-6 + ((f * 4 + step * 3) % 8)) * scale;
      ctx.fillStyle = f === 0 ? 'rgba(192,132,252,0.55)' : 'rgba(250,204,21,0.55)';
      ctx.fillRect(fx - 5 * scale, fy, 5 * scale, 2 * scale);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(fx, fy - 1 * scale, 3 * scale, 3 * scale);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx + 1 * scale, fy, 1 * scale, 1 * scale);
    }
  }

  ctx.restore();
}

function drawJojoPetInWorld(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  facing: 1 | -1,
  time: number,
  moving: boolean,
  happyTimer: number,
  attacking: boolean,
  attackAngle: number
): void {
  const frames = buildDinoFrames('dinoJojoPet');
  const cycle = [0, 1, 0, 2];
  const frameIdx = moving ? cycle[Math.floor(time * 9) % 4] : 0;
  const idleBob = moving ? 0 : Math.sin(time * 3.4) > 0.65 ? -1 : 0;
  const happyHop =
    happyTimer > 0.7 ? -Math.round(Math.sin(((happyTimer - 0.7) / 0.4) * Math.PI) * 3) : 0;

  // Royal purple & gold plush shadow
  ctx.fillStyle = 'rgba(30, 10, 56, 0.5)';
  ctx.fillRect(sx - 9, sy - 1, 18, 3);
  ctx.fillStyle = attacking ? 'rgba(250, 204, 21, 0.34)' : 'rgba(167, 139, 250, 0.24)';
  ctx.fillRect(sx - 6, sy, 12, 1);

  // Mini allied Stand behind/in front of shoulder
  drawMiniAlliedStand(ctx, sx, sy, time, facing, attacking, 1);

  ctx.save();
  ctx.translate(sx, sy + idleBob + happyHop);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(frames[frameIdx], -12, -13);
  drawJojoPetAccessories(ctx, -12, -13, 1);
  ctx.restore();

  // Impact spark in attack direction
  if (attacking) {
    const fx = Math.round(sx + Math.cos(attackAngle) * 14);
    const fy = Math.round(sy - 11 + Math.sin(attackAngle) * 7);
    ctx.fillStyle = Math.floor(time * 30) % 2 === 0 ? '#facc15' : '#c084fc';
    ctx.fillRect(fx - 2, fy - 2, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 1, fy - 1, 2, 2);
  }

  // Subtle floating menacing glyph
  const gPhase = (time * 0.7) % 1;
  ctx.globalAlpha = Math.sin(gPhase * Math.PI) * (attacking ? 0.95 : 0.65);
  drawMenacingGlyph(ctx, sx - facing * 13, sy - 16 - gPhase * 12, '#c084fc', 1);
  ctx.globalAlpha = 1;
}

export function drawJojoPetGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number,
  attacking: boolean
): void {
  const sx = Math.round(cx);
  const sy = Math.round(cy);
  const hover = Math.round(Math.sin(time * 4.8) * 1.5);
  const standX = attacking ? sx + facing * 11 : sx - facing * 10;
  const standY = sy - 12 + hover;

  // Mini Stand glowing eye
  ctx.fillStyle = attacking ? 'rgba(124, 247, 255, 0.52)' : 'rgba(250, 204, 21, 0.45)';
  ctx.fillRect(standX + (facing > 0 ? -1 : -2), standY - 9, 4, 3);
  ctx.fillStyle = attacking ? '#7cf7ff' : '#facc15';
  ctx.fillRect(standX + (facing > 0 ? 0 : -1), standY - 8, 2, 1);

  // Mini JoJo Danuñor golden iris glint
  const ex = sx + facing * 7;
  const ey = sy - 8;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
  ctx.fillRect(ex - 1, ey - 1, 3, 3);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(ex, ey, 1, 1);
}

function drawJojoPetPreview(ctx: CanvasRenderingContext2D, frame: number): void {
  const frames = buildDinoFrames('dinoJojoPet');
  const frameIdx = ((frame % frames.length) + frames.length) % frames.length;
  const isWide = ctx.canvas.width >= 80;
  const scale = Math.max(
    1,
    Math.floor(Math.min(ctx.canvas.width / (isWide ? 42 : 28), ctx.canvas.height / 24))
  );
  const bob = frameIdx === 1 ? -scale : 0;
  const attacking = frameIdx === 2 || frameIdx === 3;
  const dx = Math.floor((ctx.canvas.width - 24 * scale) / 2) + (isWide ? 5 * scale : 0);
  const dy = Math.floor((ctx.canvas.height - 14 * scale) / 2) + 3 * scale + bob;

  ctx.fillStyle = 'rgba(30, 10, 56, 0.45)';
  ctx.fillRect(dx + 2 * scale, ctx.canvas.height - 3 * scale, 20 * scale, 2 * scale);

  // Allied mini Stand hovering beside Danuñor
  drawMiniAlliedStand(ctx, dx + 10 * scale, dy + 13 * scale, frame * 0.45, 1, attacking, scale);

  ctx.drawImage(frames[frameIdx % 3], dx, dy, 24 * scale, 14 * scale);
  drawJojoPetAccessories(ctx, dx, dy, scale);

  if (isWide) {
    const shift = frameIdx % 2 === 0 ? 0 : -scale;
    drawMenacingGlyph(ctx, dx + 25 * scale, dy - 2 * scale + shift, '#facc15', Math.max(1, scale));
    drawMenacingGlyph(ctx, dx - 16 * scale, dy - 6 * scale - shift, '#c084fc', Math.max(1, Math.floor(scale * 0.85)));
  }
}

function drawGodDinoWings(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  time: number,
  scale: number
): void {
  const flap = Math.round(Math.sin(time * 6.5) * 1.4) * scale;
  // Back glowing feather silhouette
  ctx.fillStyle = 'rgba(255, 224, 102, 0.52)';
  ctx.fillRect(dx + 1 * scale, dy + 0 * scale + flap, 9 * scale, 3 * scale);
  ctx.fillRect(dx - 2 * scale, dy + 2 * scale + flap, 8 * scale, 3 * scale);
  ctx.fillRect(dx + 0 * scale, dy + 5 * scale + Math.round(flap * 0.6), 6 * scale, 2 * scale);

  // Inner pearl-white feathers
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(dx + 2 * scale, dy + 1 * scale + flap, 7 * scale, 2 * scale);
  ctx.fillRect(dx - 1 * scale, dy + 3 * scale + flap, 6 * scale, 2 * scale);
  ctx.fillRect(dx + 1 * scale, dy + 5 * scale + Math.round(flap * 0.5), 4 * scale, 1 * scale);

  // Gold wing tips
  ctx.fillStyle = '#ffd84d';
  ctx.fillRect(dx - 2 * scale, dy + 2 * scale + flap, 1 * scale, 2 * scale);
  ctx.fillRect(dx + 1 * scale, dy + 0 * scale + flap, 2 * scale, 1 * scale);
}

function drawGodDinoCrownAndHalo(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  time: number,
  scale: number
): void {
  const haloBob = Math.round(Math.sin(time * 4.2) * 0.8) * scale;
  // Mini golden crown sitting on Danuñor's head
  const cx = dx + 16 * scale;
  const cy = dy + 0 * scale;
  ctx.fillStyle = '#5c3c05';
  ctx.fillRect(cx - 1 * scale, cy + 1 * scale, 7 * scale, 3 * scale);
  ctx.fillStyle = '#ffd84d';
  ctx.fillRect(cx, cy + 1 * scale, 5 * scale, 2 * scale);
  ctx.fillRect(cx, cy, 1 * scale, 1 * scale);
  ctx.fillRect(cx + 2 * scale, cy - 1 * scale, 1 * scale, 2 * scale);
  ctx.fillRect(cx + 4 * scale, cy, 1 * scale, 1 * scale);
  ctx.fillStyle = '#5ce1ff';
  ctx.fillRect(cx + 2 * scale, cy + 1 * scale, 1 * scale, 1 * scale);
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(cx, cy + 2 * scale, 5 * scale, 1 * scale);

  // Floating radiant golden halo above the crown
  const hx = dx + 15 * scale;
  const hy = dy - 4 * scale + haloBob;
  ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
  ctx.fillRect(hx - 1 * scale, hy - 1 * scale, 9 * scale, 4 * scale);
  ctx.fillStyle = '#ffd84d';
  ctx.fillRect(hx, hy, 7 * scale, 1 * scale);
  ctx.fillRect(hx, hy + 1 * scale, 1 * scale, 1 * scale);
  ctx.fillRect(hx + 6 * scale, hy + 1 * scale, 1 * scale, 1 * scale);
  ctx.fillRect(hx + 1 * scale, hy + 2 * scale, 5 * scale, 1 * scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(hx + 1 * scale, hy, 3 * scale, 1 * scale);
}

function drawGodDinoInWorld(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  facing: 1 | -1,
  time: number,
  happyTimer: number
): void {
  const frames = buildDinoFrames('dinoGod');
  const frameIdx = Math.sin(time * 4) > 0.35 ? 1 : 0;
  const hoverY = -4 + Math.round(Math.sin(time * 3.8) * 1.6);
  const happyHop = happyTimer > 0.7 ? -Math.round(Math.sin(((happyTimer - 0.7) / 0.4) * Math.PI) * 3) : 0;
  const ox = -12;
  const oy = -13 + hoverY + happyHop;

  // Radiant golden ground pool shadow
  ctx.fillStyle = 'rgba(255, 216, 77, 0.28)';
  ctx.fillRect(sx - 9, sy - 2, 18, 4);
  ctx.fillStyle = 'rgba(255, 250, 210, 0.32)';
  ctx.fillRect(sx - 6, sy - 1, 12, 2);

  ctx.save();
  ctx.translate(sx, sy);
  if (facing < 0) ctx.scale(-1, 1);

  drawGodDinoWings(ctx, ox, oy, time, 1);
  ctx.drawImage(frames[frameIdx], ox, oy);
  drawGodDinoCrownAndHalo(ctx, ox, oy, time, 1);

  // Orbiting 4-point celestial sparkles
  const pulse = Math.floor(time * 7) % 4;
  ctx.fillStyle = '#fff9db';
  if (pulse === 0 || pulse === 2) {
    ctx.fillRect(ox - 2, oy + 1, 3, 1);
    ctx.fillRect(ox - 1, oy, 1, 3);
  } else {
    ctx.fillRect(ox + 22, oy + 3, 3, 1);
    ctx.fillRect(ox + 23, oy + 2, 1, 3);
  }
  ctx.restore();

  if (happyTimer > 0) {
    const progress = 1 - Math.min(1, happyTimer / 1.1);
    const hy = sy - 24 - Math.round(progress * 6);
    ctx.globalAlpha = happyTimer < 0.35 ? happyTimer / 0.35 : 1;
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(sx, hy - 2, 1, 5);
    ctx.fillRect(sx - 2, hy, 5, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, hy, 1, 1);
    ctx.globalAlpha = 1;
  }
}

export function drawGodPetGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number
): void {
  const sx = Math.round(cx);
  const sy = Math.round(cy);
  const hoverY = -4 + Math.round(Math.sin(time * 3.8) * 1.6);
  const haloY = sy - 17 + hoverY;
  const ex = sx + facing * 7;
  const ey = sy - 7 + hoverY;

  // Soft radiant halo glow above darkness
  const r = 20 + Math.sin(time * 3.5) * 2;
  const g = ctx.createRadialGradient(sx, sy - 9 + hoverY, 1, sx, sy - 9 + hoverY, r);
  g.addColorStop(0, 'rgba(255, 240, 166, 0.36)');
  g.addColorStop(0.55, 'rgba(255, 210, 64, 0.14)');
  g.addColorStop(1, 'rgba(255, 210, 64, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy - 9 + hoverY, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glowing halo shimmer
  ctx.fillStyle = 'rgba(255, 248, 200, 0.72)';
  ctx.fillRect(sx + facing * 3 - 3, haloY, 7, 1);

  // Glowing sky-diamond eye glint
  ctx.fillStyle = 'rgba(92, 225, 255, 0.45)';
  ctx.fillRect(ex - 1, ey - 1, 3, 3);
  ctx.fillStyle = '#e0fbff';
  ctx.fillRect(ex, ey, 1, 1);
}

function drawGodDinoPreview(ctx: CanvasRenderingContext2D, frame: number): void {
  const frames = buildDinoFrames('dinoGod');
  const frameIdx = ((frame % frames.length) + frames.length) % frames.length;
  const isWide = ctx.canvas.width >= 80;
  const scale = Math.max(
    1,
    Math.floor(Math.min(ctx.canvas.width / (isWide ? 36 : 28), ctx.canvas.height / 24))
  );
  const bob = (frameIdx % 2 === 1 ? -1 : 0) * scale;
  const dx = Math.floor((ctx.canvas.width - 24 * scale) / 2);
  const dy = Math.floor((ctx.canvas.height - 14 * scale) / 2) + 3 * scale + bob;

  // Golden radiant glow behind the preview sprite
  const cx = Math.floor(ctx.canvas.width / 2);
  const cy = Math.floor(ctx.canvas.height / 2);
  const rg = ctx.createRadialGradient(cx, cy, scale, cx, cy, Math.max(ctx.canvas.width, ctx.canvas.height) * 0.48);
  rg.addColorStop(0, 'rgba(255, 232, 117, 0.46)');
  rg.addColorStop(0.6, 'rgba(255, 196, 46, 0.14)');
  rg.addColorStop(1, 'rgba(255, 196, 46, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  ctx.fillStyle = 'rgba(255, 216, 77, 0.34)';
  ctx.fillRect(dx + 3 * scale, ctx.canvas.height - 3 * scale, 18 * scale, 2 * scale);

  drawGodDinoWings(ctx, dx, dy, frame * 0.55, scale);
  ctx.drawImage(frames[frameIdx % 3], dx, dy, 24 * scale, 14 * scale);
  drawGodDinoCrownAndHalo(ctx, dx, dy, frame * 0.55, scale);

  // Twinkling cross stars
  ctx.fillStyle = '#fff9db';
  const sx1 = frameIdx % 2 === 0 ? dx - 3 * scale : dx - 2 * scale;
  const sy1 = frameIdx % 2 === 0 ? dy + 1 * scale : dy - 2 * scale;
  ctx.fillRect(sx1, sy1, 3 * scale, scale);
  ctx.fillRect(sx1 + scale, sy1 - scale, scale, 3 * scale);
  const sx2 = frameIdx % 2 === 0 ? dx + 24 * scale : dx + 23 * scale;
  const sy2 = frameIdx % 2 === 0 ? dy + 3 * scale : dy;
  ctx.fillStyle = '#5ce1ff';
  ctx.fillRect(sx2, sy2, 2 * scale, scale);
  ctx.fillRect(sx2 + scale, sy2 - scale, scale, 2 * scale);
}

function drawSantaDinoAccessories(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  scale: number,
  pomBob = 0
): void {
  // Crisp Santa hat perched on head
  const hx = dx + 15 * scale;
  const hy = dy + 1 * scale;
  ctx.fillStyle = '#3b0c0c';
  ctx.fillRect(hx - 1 * scale, hy, 9 * scale, 2 * scale);
  ctx.fillRect(hx, hy - 3 * scale, 6 * scale, 3 * scale);
  ctx.fillRect(hx - 2 * scale, hy - 2 * scale, 3 * scale, 2 * scale);
  // Red cone body
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(hx + 1 * scale, hy - 2 * scale, 4 * scale, 2 * scale);
  ctx.fillRect(hx - 1 * scale, hy - 1 * scale, 3 * scale, 1 * scale);
  ctx.fillStyle = '#ff5252';
  ctx.fillRect(hx + 1 * scale, hy - 2 * scale, 2 * scale, 1 * scale);
  // White fluffy trim band
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(hx, hy, 7 * scale, 2 * scale);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(hx, hy + 1 * scale, 7 * scale, 1 * scale);
  // White pom-pom bobbing on the drooping tip
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(hx - 3 * scale, hy - 1 * scale + pomBob * scale, 2 * scale, 2 * scale);

  // Fluffy white Santa beard under chin/snout
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(dx + 18 * scale, dy + 8 * scale, 4 * scale, 2 * scale);
  ctx.fillRect(dx + 19 * scale, dy + 10 * scale, 2 * scale, 1 * scale);

  // Black belt & golden buckle across belly
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(dx + 8 * scale, dy + 8 * scale, 6 * scale, 1 * scale);
  ctx.fillStyle = '#ffd84d';
  ctx.fillRect(dx + 10 * scale, dy + 8 * scale, 2 * scale, 1 * scale);
}

function drawSantaDinoInWorld(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  facing: 1 | -1,
  time: number,
  moving: boolean,
  happyTimer: number,
  attacking: boolean
): void {
  const frames = buildDinoFrames('dinoSanta');
  const cycle = [0, 1, 0, 2];
  const frameIdx = moving ? cycle[Math.floor(time * 9) % 4] : 0;
  const idleBob = moving ? 0 : Math.sin(time * 3.4) > 0.65 ? -1 : 0;
  const happyHop =
    happyTimer > 0.7 ? -Math.round(Math.sin(((happyTimer - 0.7) / 0.4) * Math.PI) * 3) : 0;
  const pomBob = Math.sin(time * 7) > 0.3 ? 1 : 0;
  const ox = -12;
  const oy = -12 + idleBob + happyHop;

  ctx.fillStyle = 'rgba(185, 28, 28, 0.28)';
  ctx.fillRect(sx - 9, sy - 1, 18, 3);

  ctx.save();
  ctx.translate(sx, sy);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(frames[frameIdx], ox, oy);
  drawSantaDinoAccessories(ctx, ox, oy + (frameIdx === 1 ? -1 : 0), 1, pomBob);
  if (attacking) {
    // Snowball toss flash in front of snout
    ctx.fillStyle = '#e0fbff';
    ctx.fillRect(11, -7, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(12, -6, 2, 2);
  }
  ctx.restore();

  if (happyTimer > 0) {
    const progress = 1 - Math.min(1, happyTimer / 1.1);
    const hy = sy - 20 - Math.round(progress * 6);
    ctx.globalAlpha = happyTimer < 0.35 ? happyTimer / 0.35 : 1;
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(sx, hy - 2, 1, 5);
    ctx.fillRect(sx - 2, hy, 5, 1);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(sx, hy, 1, 1);
    ctx.globalAlpha = 1;
  }
}

export function drawSantaPetGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: 1 | -1,
  time: number
): void {
  const sx = Math.round(cx);
  const sy = Math.round(cy);
  const r = 15 + Math.sin(time * 4) * 1.5;
  const g = ctx.createRadialGradient(sx, sy - 6, 1, sx, sy - 6, r);
  g.addColorStop(0, 'rgba(255, 224, 130, 0.24)');
  g.addColorStop(0.55, 'rgba(220, 38, 38, 0.14)');
  g.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy - 6, r, 0, Math.PI * 2);
  ctx.fill();

  const ex = sx + facing * 7;
  const ey = sy - 6;
  ctx.fillStyle = 'rgba(34, 197, 94, 0.42)';
  ctx.fillRect(ex - 1, ey - 1, 3, 3);
  ctx.fillStyle = '#dcfce7';
  ctx.fillRect(ex, ey, 1, 1);
}

function drawSantaDinoPreview(ctx: CanvasRenderingContext2D, frame: number): void {
  const frames = buildDinoFrames('dinoSanta');
  const frameIdx = ((frame % frames.length) + frames.length) % frames.length;
  const scale = Math.max(
    1,
    Math.floor(Math.min(ctx.canvas.width / 28, ctx.canvas.height / 20))
  );
  const bob = (frameIdx % 2 === 1 ? -1 : 0) * scale;
  const dx = Math.floor((ctx.canvas.width - 24 * scale) / 2);
  const dy = Math.floor((ctx.canvas.height - 14 * scale) / 2) + 2 * scale + bob;

  ctx.fillStyle = 'rgba(60, 14, 14, 0.42)';
  ctx.fillRect(dx + 3 * scale, ctx.canvas.height - 3 * scale, 18 * scale, 2 * scale);

  ctx.drawImage(frames[frameIdx % 3], dx, dy, 24 * scale, 14 * scale);
  drawSantaDinoAccessories(ctx, dx, dy, scale, frameIdx % 2);

  // Subtle falling snow dots
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(dx - 2 * scale, dy + ((frameIdx * 3) % 10) * scale, scale, scale);
  ctx.fillRect(dx + 24 * scale, dy + ((frameIdx * 4 + 2) % 10) * scale, scale, scale);
}
