import { SoundEngine } from './audio';
import {
  ALTAR_BOSS_META,
  ALTAR_BOSS_ORDER,
  ALTAR_BOSS_STATS,
  ALTAR_WAND_STATS,
  ANGEL_DINO_STATS,
  CHRISTMAS_GIFT_REWARD,
  CHRISTMAS_GIFTS_REQUIRED,
  CHRISTMAS_MACHETE,
  computeStats,
  ELECTRIC_DINO_STATS,
  ENDER_DRAGON_STATS,
  ENTITIES,
  FIRE_DINO_STATS,
  FLOPPA_STATS,
  formatPoints,
  getSecondaryWeaponDef,
  getSkinDef,
  getWeaponDef,
  GHOST_STATS,
  GOLDEN_MACHETE,
  hasAllAltarPrereqs,
  ICE_REVOLVER,
  isAltarBossKind,
  isBossEntityKind,
  JOJO_DINO_MISSION,
  JOJO_DINO_PET_STATS,
  MAGE_DINO_MISSION,
  MAGE_DINO_STATS,
  MAGE_STATUS_EFFECTS,
  MAGE_STATUS_META,
  MOD_ENTITY_REWARD,
  PET_FETCH_STATS,
  SANTA_DINO_STATS,
  SECTOR_ORDER,
  SECTORS,
  STAND_STATS,
  TILE_SIZE,
  TOTEMS_REQUIRED,
} from './catalog';
import {
  findNextStepTile,
  findRandomWalkableTile,
  generateBackroomsMap,
  hasLineOfSight,
  isBlockedTile,
  isWallTile,
} from './mapGen';
import {
  drawAltarBossGlow,
  drawAltarGlow,
  drawAltarPedestal,
  drawAngelGlow,
  drawBabyFloppaSprite,
  drawDinoZombieSprite,
  drawDirtBlock,
  drawDivineLight,
  drawElectricPetGlow,
  drawEnderDragonGlow,
  drawEntitySprite,
  drawGhostGlow,
  drawGodDanunor,
  drawGodPetGlow,
  drawGoldenEntityGlow,
  drawHeldPet,
  drawJojoPetGlow,
  drawJojoStandGlow,
  drawMacheteBlade,
  drawMagePetGlow,
  drawMegaEyes,
  drawMenacingGlyph,
  drawPetSprite,
  drawPickupSprite,
  drawSafeGlint,
  drawSantaPetGlow,
  drawSmilerFace,
  drawStandEyeGlow,
  drawTotemGlow,
  drawWallDecal,
  getSpriteBank,
  type SpriteBank,
} from './sprites';
import type {
  AltarBossId,
  BossHudState,
  ComputedStats,
  Direction,
  EntityKind,
  GameMap,
  GamePhase,
  HudSnapshot,
  MageStatusEffect,
  PetId,
  PickupKind,
  RunSummary,
  SaveData,
  SectorId,
  SkinId,
} from './types';

interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  tx: number;
  ty: number;
}

interface Entity {
  id: number;
  kind: EntityKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: 'patrol' | 'chase' | 'search';
  targetTx: number;
  targetTy: number;
  nextStepX: number;
  nextStepY: number;
  pathTimer: number;
  searchTimer: number;
  alertCooldown: number;
  alertPopup: number;
  stunTimer: number;
  recoilSoundCooldown: number;
  lungeWindup: number;
  lungeTimer: number;
  lungeCooldown: number;
  lungeDx: number;
  lungeDy: number;
  wasClose: boolean;
  hp: number;
  maxHp: number;
  hitFlash: number;
  freezeTimer: number;
  deepFreezeTimer?: number;
  zoneId?: string;
  homeTx?: number;
  homeTy?: number;
  facing?: 1 | -1;
  orbCooldown?: number;
  orbWindup?: number;
  burnTimer?: number;
  burnTick?: number;
  poisonTimer?: number;
  poisonTick?: number;
  dizzyTimer?: number;
  dizzyPhase?: number;
  shockTimer?: number;
  shockTick?: number;
  grabCooldown?: number;
  immuneTextCooldown?: number;
  altarCooldown?: number;
  altarChargeKind?: 'none' | 'lightning' | 'beam' | 'summon';
  altarChargeTimer?: number;
  altarPatternIdx?: number;
  altarAimAngle?: number;
  altarTargetX?: number;
  altarTargetY?: number;
  dirtBreakCooldown?: number;
  jojoBarrageTimer?: number;
  jojoBarrageCooldown?: number;
  jojoWarpCooldown?: number;
}

interface DirtBlock {
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  variant: number;
  hitFlash: number;
}

interface BossOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
}

interface BossLightningStrike {
  bossId: number;
  bossName: string;
  x: number;
  y: number;
  timer: number;
  maxTimer: number;
  radius: number;
  color: string;
}

interface BossBeam {
  bossId: number;
  bossName: string;
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  angle: number;
  timer: number;
  maxTimer: number;
  width: number;
  hitWall: boolean;
}

interface AllyDinoZombie {
  id: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  age: number;
  phase: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  hitFlash: number;
  targetId: number | null;
  biteCooldown: number;
}

interface DivineLight {
  x: number;
  y: number;
  age: number;
}

interface Bullet {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  knockback: number;
  isIce: boolean;
  deepFreeze?: boolean;
  freezeDuration?: number;
  bossFreezeDuration?: number;
  isAdmin?: boolean;
  piercing?: boolean;
  hitEntities?: Set<Entity>;
  color: string;
  trailColor: string;
}

interface MacheteFlight {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  traveled: number;
  phase: 'out' | 'return';
  spin: number;
  returnTime: number;
  hitIds: Set<number>;
  trail: Array<{ x: number; y: number; alpha: number }>;
}

interface MacheteSlash {
  angle: number;
  timer: number;
  duration: number;
  sign: 1 | -1;
}

interface SoulWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  isBoss: boolean;
}

interface Fireball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  knockback: number;
  age: number;
  hitEntities?: Set<Entity>;
}

interface FlamePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface ArcaneBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  knockback: number;
  color: string;
  age: number;
  hitEntities?: Set<Entity>;
}

interface MageRing {
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface LightningArc {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
  color?: string;
}

interface ActivePet {
  id: PetId;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  happyTimer: number;
  targetPickupId: number | null;
  ignorePickupId: number | null;
  ignoreTimer: number;
  stuckTimer: number;
  fireballCooldown: number;
  electricChainCooldown: number;
  electricSurgeCooldown: number;
  electricZapTimer: number;
  mageBoltCooldown: number;
  mageAuraCooldown: number;
  mageCastTimer: number;
  mageCastAngle: number;
  mageOrbColor: string;
  standAttacking: boolean;
  standAngle: number;
  standPunchCooldown: number;
  standPunchCount: number;
  standGlyphTimer: number;
  standTargetId: number | null;
  floppaScratchCooldown: number;
  floppaScratchTimer: number;
  floppaScratchAngle: number;
  floppaTargetId: number | null;
  floppaSwipeSign: 1 | -1;
  dragonCastTimer: number;
  jojoAttacking: boolean;
  jojoPunchCooldown: number;
  jojoPunchAngle: number;
  jojoTargetId: number | null;
  santaThrowCooldown: number;
  santaThrowTimer: number;
}

interface BabyFloppa {
  id: number;
  x: number;
  y: number;
  facing: 1 | -1;
  moving: boolean;
  age: number;
  phase: number;
  targetId: number | null;
  scratchCooldown: number;
  scratchTimer: number;
  scratchAngle: number;
  swipeSign: 1 | -1;
}

interface ClawSlash {
  x: number;
  y: number;
  angle: number;
  flip: 1 | -1;
  life: number;
  maxLife: number;
  scale: number;
}

interface StandFist {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  life: number;
  maxLife: number;
  tint: 0 | 1 | 2;
}

interface StandRing {
  x: number;
  y: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface StandGlyph {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'go' | 'ora';
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Afterimage {
  x: number;
  y: number;
  dir: Direction;
  frame: number;
  alpha: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onGameOver: (summary: RunSummary) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onBossDefeated?: () => void;
  onJojoBossDefeated?: () => void;
  onChristmasCompleted?: () => void;
  onAltarBossDefeated?: (bossId: AltarBossId) => void;
  onOpenAltar?: () => void;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

const LASER_DPS = 30;
const LASER_MIN_WIDTH = 2;
const LASER_MAX_WIDTH = 34;
const LASER_STEP_WIDTH = 2;
const LASER_MAX_RANGE = 320;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private minimapCtx: CanvasRenderingContext2D | null = null;

  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;

  private sprites: SpriteBank;
  public audio: SoundEngine;
  private callbacks: EngineCallbacks;

  private save: SaveData;
  private stats: ComputedStats;
  private phase: GamePhase = 'TITLE_MENU';

  private viewW = 480;
  private viewH = 270;
  private rafId: number | null = null;
  private lastTs = 0;
  private clock = 0;
  private hudTimer = 0;

  private map: GameMap;

  // Player state
  private px = 0;
  private py = 0;
  private pvx = 0;
  private pvy = 0;
  private pDir: Direction = 'down';
  private pAnim = 0;
  private aimAngle = Math.PI * 0.25;
  private usingMouseAim = false;
  private mouseNormX = 0.5;
  private mouseNormY = 0.5;
  private hp = 3;
  private stamina = 100;
  private flashlightOn = true;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDx = 1;
  private dashDy = 0;
  private invulnTimer = 0;
  private boostTimer = 0;
  private grabbedByGhostId: number | null = null;
  private ghostCarryTimer = 0;
  private ghostCarryTargetId: number | null = null;
  private ghostGrabImmunity = 0;
  private stepTimer = 0;
  private afterimageTimer = 0;
  private hasMoved = false;
  private fireCooldown = 0;
  private secondaryCooldown = 0;
  private macheteCooldown = 0;
  private macheteAutoCooldown = 0;
  private macheteSwingSign: 1 | -1 = 1;
  private macheteFlight: MacheteFlight | null = null;
  private macheteSlash: MacheteSlash | null = null;
  private muzzleFlash = 0;
  private muzzleX = 0;
  private muzzleY = 0;
  private muzzleColor = '#fff3a8';

  // Companion pet state
  private activePets: ActivePet[] = [];
  private petHeld = false;
  private flameActive = false;
  private flameSpawnAccum = 0;
  private flameHintShown = false;
  private petTrail: Array<{ x: number; y: number }> = [];
  private babyFloppas: BabyFloppa[] = [];
  private clawSlashes: ClawSlash[] = [];
  private floppaScratchSoundCooldown = 0;
  private floppaPopSoundCooldown = 0;

  // Run stats
  private elapsed = 0;
  private scoreFloat = 0;
  private bonusScore = 0;
  private pickupsCollected = 0;
  private closeEscapes = 0;
  private closeEscapeCooldown = 0;
  private entitiesEliminated = 0;
  private megaEliminated = 0;
  private soulsEarned = 0;
  private discoveredSectors = new Set<SectorId>();
  private visitedSpecialZones = new Set<string>();
  private seenEntityKinds = new Set<EntityKind>();
  private currentSector: SectorId = 'central';
  private caughtBy: string | null = null;
  private activeBoss: BossHudState | null = null;

  // Camera & feedback
  private camX = 0;
  private camY = 0;
  private shakeMag = 0;
  private hitFlash = 0;
  private divineFlash = 0;
  private heavenTime = 0;
  private heartbeatTimer = 0;
  private dangerLevel = 0;

  // World entities
  private nextId = 1;
  private entities: Entity[] = [];
  private pickups: Pickup[] = [];
  private bullets: Bullet[] = [];
  private bossOrbs: BossOrb[] = [];
  private bossStrikes: BossLightningStrike[] = [];
  private bossBeams: BossBeam[] = [];
  private allyZombies: AllyDinoZombie[] = [];
  private altarWandCooldown = 0;
  private altarWandNextCount = 1;
  private altarVisited = false;
  private nearAltar = false;
  private divineLight: DivineLight | null = null;
  private totemsCollected = 0;
  private giftsCollected = 0;
  private totemRespawnTimer = 0;
  private fireballs: Fireball[] = [];
  private flamePuffs: FlamePuff[] = [];
  private arcaneBolts: ArcaneBolt[] = [];
  private mageRings: MageRing[] = [];
  private lightningArcs: LightningArc[] = [];
  private mageEffectSoundCooldown = 0;
  private standFists: StandFist[] = [];
  private standRings: StandRing[] = [];
  private standGlyphs: StandGlyph[] = [];
  private standPunchSoundCooldown = 0;
  private soulWisps: SoulWisp[] = [];
  private soulSoundCooldown = 0;
  private particles: Particle[] = [];
  private afterimages: Afterimage[] = [];
  private floatingTexts: FloatingText[] = [];
  private beaconTimer = 28;
  private hasBeacon = false;
  private respawnDelay = 0;
  private megaRespawnTimers = new Map<string, number>();
  private dirtBlocks = new Map<number, DirtBlock>();
  private dirtSoundCooldown = 0;

  // Toast
  private toastText: string | null = null;
  private toastTone: 'neutral' | 'good' | 'warn' = 'neutral';
  private toastTimer = 0;
  private toastId = 0;

  // Input
  private keys = new Set<string>();
  private mouseDown = false;
  private mouseRightDown = false;
  private mouseMiddleDown = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchFire = false;
  private touchIceFire = false;
  private touchLaser = false;
  private touchPlaceBlock = false;
  private touchBreakBlock = false;
  private touchAimActive = false;
  private touchAimAngle = 0;
  private touchMode = false;
  private isPortrait = false;
  private lastTouchTime = 0;

  // Cyclops hidden optic laser state
  private laserActive = false;
  private laserWidth = 8;
  private laserStartX = 0;
  private laserStartY = 0;
  private laserEndX = 0;
  private laserEndY = 0;
  private laserAngle = 0;
  private laserHitWall = false;
  private laserSizeFeedback = 0;

  // Secret Caja fuerte trigger (5 consecutive H presses)
  private hStreak = 0;
  private hStreakTimer = 0;

  // Ambient title-screen entity
  private titleGhostAngle = 0;

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: SaveData,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;

    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d')!;
    this.lightCtx.imageSmoothingEnabled = false;

    this.sprites = getSpriteBank();
    this.save = initialSave;
    this.stats = computeStats(initialSave);
    this.audio = new SoundEngine(initialSave.muted);
    this.callbacks = callbacks;

    this.map = generateBackroomsMap(Date.now());
    this.resetWorldObjects(true);
    this.handleResize();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    window.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('mousemove', this.handleMouseMove);
    canvas.addEventListener('mousedown', this.handleMouseDown);
    canvas.addEventListener('auxclick', this.handleAuxClick);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  public setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    if (canvas) {
      canvas.width = 112;
      canvas.height = 112;
      this.minimapCtx = canvas.getContext('2d');
      if (this.minimapCtx) this.minimapCtx.imageSmoothingEnabled = false;
    } else {
      this.minimapCtx = null;
    }
  }

  public updateSave(save: SaveData): void {
    const prevPets = this.save.equippedPets;
    const prevMaxHp = this.stats.maxHp;
    this.save = save;
    this.stats = computeStats(save);
    if (this.phase !== 'TITLE_MENU') {
      if (this.stats.maxHp > prevMaxHp) {
        this.hp = Math.min(this.stats.maxHp, this.hp + (this.stats.maxHp - prevMaxHp));
      } else if (this.hp > this.stats.maxHp) {
        this.hp = this.stats.maxHp;
      }
      if (this.stamina > this.stats.maxStamina) {
        this.stamina = this.stats.maxStamina;
      }
    } else {
      this.hp = this.stats.maxHp;
      this.stamina = this.stats.maxStamina;
    }
    this.audio.setMuted(save.muted);
    const petsChanged =
      prevPets.length !== save.equippedPets.length ||
      prevPets.some((id, i) => save.equippedPets[i] !== id);
    if (petsChanged) {
      const prevSet = new Set(prevPets);
      const added = new Set(save.equippedPets.filter((id) => !prevSet.has(id)));
      if (this.phase === 'TITLE_MENU') {
        this.resetPetsPosition(added);
      } else {
        const byId = new Map(this.activePets.map((p) => [p.id, p]));
        const nextIds = save.equippedPets;
        this.activePets = nextIds.map(
          (id, i) =>
            byId.get(id) ??
            this.createActivePet(id, i, nextIds.length, added.has(id) ? 1.05 : 0)
        );
      }
    }
    if (!save.equippedPets.includes('dinoFire') && (this.petHeld || this.flameActive)) {
      this.petHeld = false;
      this.flameActive = false;
      this.audio.setFlamethrower(false);
    }
    if (!save.equippedPets.includes('floppa')) {
      this.babyFloppas = [];
      this.clawSlashes = [];
    }
    if (save.equippedSkin !== 'cyclops') {
      this.mouseMiddleDown = false;
      this.touchLaser = false;
      this.laserActive = false;
      this.laserSizeFeedback = 0;
      this.audio.setLaser(false, 0);
    }
    if (!save.hasGoldenMachete) {
      this.macheteFlight = null;
      this.macheteSlash = null;
      this.macheteCooldown = 0;
      this.macheteAutoCooldown = 0;
    }
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public startNewRun(): void {
    this.audio.unlock();
    this.map = generateBackroomsMap((Date.now() ^ Math.floor(Math.random() * 1_000_000)) >>> 0);
    this.resetWorldObjects(false);
    this.phase = 'PLAYING';
    this.audio.setHum(true);
    this.callbacks.onPhaseChange('PLAYING');
    this.emitHud();
  }

  public pause(): void {
    if (this.phase !== 'PLAYING') return;
    this.phase = 'PAUSED';
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.mouseDown = false;
    this.mouseRightDown = false;
    this.mouseMiddleDown = false;
    this.laserActive = false;
    this.flameActive = false;
    this.touchFire = false;
    this.touchIceFire = false;
    this.touchLaser = false;
    this.touchPlaceBlock = false;
    this.touchBreakBlock = false;
    this.touchAimActive = false;
    this.hStreak = 0;
    this.hStreakTimer = 0;
    this.audio.setHum(false);
    this.audio.setLaser(false, 0);
    this.audio.setFlamethrower(false);
    this.callbacks.onPhaseChange('PAUSED');
  }

  public resume(): void {
    if (this.phase !== 'PAUSED') return;
    this.audio.unlock();
    this.phase = 'PLAYING';
    this.audio.setHum(true);
    this.callbacks.onPhaseChange('PLAYING');
  }

  public returnToTitle(): void {
    this.phase = 'TITLE_MENU';
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.mouseDown = false;
    this.mouseRightDown = false;
    this.mouseMiddleDown = false;
    this.laserActive = false;
    this.laserSizeFeedback = 0;
    this.petHeld = false;
    this.flameActive = false;
    this.touchFire = false;
    this.touchIceFire = false;
    this.touchLaser = false;
    this.touchPlaceBlock = false;
    this.touchBreakBlock = false;
    this.touchAimActive = false;
    this.hStreak = 0;
    this.hStreakTimer = 0;
    this.audio.setHum(false);
    this.audio.setLaser(false, 0);
    this.audio.setFlamethrower(false);
    this.resetWorldObjects(true);
    this.callbacks.onPhaseChange('TITLE_MENU');
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public setTouchMode(enabled: boolean): void {
    this.touchMode = enabled;
    if (!enabled) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
      this.touchFire = false;
      this.touchIceFire = false;
      this.touchLaser = false;
      this.touchAimActive = false;
    }
  }

  public setTouchMove(dx: number, dy: number): void {
    this.touchMoveX = dx;
    this.touchMoveY = dy;
    if (Math.hypot(dx, dy) > 0.15) {
      this.usingMouseAim = false;
    }
  }

  public setTouchAim(angle: number | null): void {
    if (angle === null) {
      this.touchAimActive = false;
      return;
    }
    this.usingMouseAim = false;
    this.touchAimActive = true;
    this.touchAimAngle = angle;
    this.aimAngle = angle;
  }

  public setTouchAimPoint(clientX: number, clientY: number): void {
    if (this.phase !== 'PLAYING') return;
    this.audio.unlock();
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const normX = (clientX - rect.left) / rect.width;
    const normY = (clientY - rect.top) / rect.height;
    const worldX = this.camX - this.viewW / 2 + normX * this.viewW;
    const worldY = this.camY - this.viewH / 2 + normY * this.viewH;
    this.setTouchAim(Math.atan2(worldY - this.py, worldX - this.px));
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public triggerDash(): void {
    if (this.phase !== 'PLAYING') return;
    this.audio.unlock();
    if (this.dashCooldown > 0 || this.dashTimer > 0) return;

    const brokeGhostGrab = this.grabbedByGhostId !== null;
    if (brokeGhostGrab) {
      this.releaseGhostGrab(true, true);
      this.audio.playGhostRelease();
      this.addFloatingText(this.px, this.py - 22, '¡Te soltaste!', '#b5fff8');
    }

    let dx = this.getInputX();
    let dy = this.getInputY();
    const len = Math.hypot(dx, dy);
    if (len < 0.1) {
      dx = Math.cos(this.aimAngle);
      dy = Math.sin(this.aimAngle);
    } else {
      dx /= len;
      dy /= len;
    }

    this.dashDx = dx;
    this.dashDy = dy;
    this.dashTimer = this.stats.dashDuration;
    this.dashCooldown = this.stats.dashCooldown;
    this.hasMoved = true;
    this.shakeMag = Math.max(this.shakeMag, brokeGhostGrab ? 3.8 : 2.2);
    this.audio.playDash();
    this.vibrate(brokeGhostGrab ? 24 : 12);
    this.spawnBurst(this.px, this.py + 2, getSkinDef(this.save.equippedSkin).trailColor, 8);
  }

  public setTouchFire(active: boolean): void {
    this.touchFire = active;
    if (active) {
      this.audio.unlock();
      if (!this.touchAimActive) {
        this.autoAimAtNearest(
          this.petHeld ? FIRE_DINO_STATS.flamethrowerRange + 35 : 185
        );
      }
      this.triggerShot();
    }
  }

  public setTouchIceFire(active: boolean): void {
    this.touchIceFire = active;
    if (active) {
      this.audio.unlock();
      if (!this.touchAimActive) this.autoAimAtNearest(185, true);
      this.triggerIceShot();
    }
  }

  public setTouchLaser(active: boolean): void {
    if (active && (this.phase !== 'PLAYING' || this.save.equippedSkin !== 'cyclops')) {
      return;
    }
    this.touchLaser = active;
    if (active) {
      this.audio.unlock();
      if (!this.touchAimActive) this.autoAimAtNearest(220);
    } else if (this.laserActive && !this.mouseMiddleDown) {
      this.laserActive = false;
      this.audio.setLaser(false, 0);
    }
  }

  public setTouchPlaceBlock(active: boolean): void {
    this.touchPlaceBlock = active;
    if (active) {
      this.audio.unlock();
      this.triggerPlaceDirtBlock();
    }
  }

  public setTouchBreakBlock(active: boolean): void {
    this.touchBreakBlock = active;
    if (active) {
      this.audio.unlock();
      this.triggerBreakDirtBlock();
    }
  }

  public triggerPlaceDirtBlock(): boolean {
    if (this.phase !== 'PLAYING' || !this.hasEnderDragon()) return false;
    return this.tryPlaceDirtBlock();
  }

  public triggerBreakDirtBlock(): boolean {
    if (this.phase !== 'PLAYING' || !this.hasEnderDragon()) return false;
    return this.tryBreakDirtBlock();
  }

  public adjustLaserWidth(deltaSteps: number): void {
    if (this.phase !== 'PLAYING' || this.save.equippedSkin !== 'cyclops') return;
    if (deltaSteps === 0) return;
    const next = clamp(
      this.laserWidth + deltaSteps * LASER_STEP_WIDTH,
      LASER_MIN_WIDTH,
      LASER_MAX_WIDTH
    );
    if (next !== this.laserWidth) {
      this.laserWidth = next;
      const ratio = (next - LASER_MIN_WIDTH) / (LASER_MAX_WIDTH - LASER_MIN_WIDTH);
      this.audio.unlock();
      this.audio.playLaserTick(ratio);
      this.vibrate(6);
    }
    this.laserSizeFeedback = 1.1;
  }

  public triggerSecretTap(): void {
    if (this.phase !== 'PLAYING') return;
    this.audio.unlock();
    this.hStreak++;
    this.hStreakTimer = 2.5;
    if (this.hStreak >= 5) {
      this.hStreak = 0;
      this.hStreakTimer = 0;
      this.spawnSafeEntity();
      this.vibrate(20);
    }
  }

  private autoAimAtNearest(maxRange: number, includeGhosts = false): void {
    if (includeGhosts && this.grabbedByGhostId !== null) {
      const holder = this.entities.find((e) => e.id === this.grabbedByGhostId);
      if (holder) {
        this.aimAngle = Math.atan2(holder.y - this.py, holder.x - this.px);
        return;
      }
    }
    let bestAngle: number | null = null;
    let bestDist = maxRange;
    for (const e of this.entities) {
      if (e.kind === 'safe' || (!includeGhosts && e.kind === 'ghost')) continue;
      const dist = Math.hypot(e.x - this.px, e.y - this.py);
      if (dist >= bestDist || dist < 1) continue;
      if (!hasLineOfSight(this.map, this.px, this.py, e.x, e.y)) continue;
      bestDist = dist;
      bestAngle = Math.atan2(e.y - this.py, e.x - this.px);
    }
    if (bestAngle !== null) {
      this.aimAngle = bestAngle;
    }
  }

  private vibrate(ms: number): void {
    if (!this.touchMode || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore blocked vibration calls
    }
  }

  public triggerShot(): void {
    if (this.phase !== 'PLAYING') return;
    if (this.petHeld && this.save.equippedPets.includes('dinoFire')) return;
    if (!this.stats.equippedWeapon) {
      if (this.stats.equippedSecondaryWeapon) {
        this.triggerIceShot();
      } else if (this.stats.hasGoldenMachete) {
        this.triggerMacheteThrow();
      }
      return;
    }
    this.audio.unlock();
    if (this.fireCooldown > 0) return;

    const def = getWeaponDef(this.stats.equippedWeapon);
    const isAdmin = def.id === 'adminCannon';
    this.fireCooldown = def.cooldown;
    this.muzzleFlash = isAdmin ? 0.08 : def.id === 'minigun' ? 0.04 : 0.065;
    this.muzzleColor = isAdmin ? '#ff7cf7' : def.trailColor;

    const barrelLen = isAdmin ? 13 : def.id === 'minigun' ? 12 : def.id === 'ak47' ? 11 : 9;
    const mx = this.px + Math.cos(this.aimAngle) * barrelLen;
    const my = this.py - 7 + Math.sin(this.aimAngle) * (barrelLen * 0.72);
    this.muzzleX = mx;
    this.muzzleY = my;

    if (isAdmin) {
      const fanOffsets = [-0.105, 0, 0.105];
      fanOffsets.forEach((offset, idx) => {
        const angle = this.aimAngle + offset + (Math.random() - 0.5) * def.spread;
        const isCenter = idx === 1;
        this.bullets.push({
          x: mx,
          y: my,
          prevX: mx,
          prevY: my,
          vx: Math.cos(angle) * def.speed,
          vy: Math.sin(angle) * def.speed,
          life: 0.9,
          damage: def.damage * this.stats.damageMultiplier,
          knockback: def.knockback,
          isIce: false,
          isAdmin: true,
          piercing: true,
          hitEntities: new Set<Entity>(),
          color: isCenter ? '#ffffff' : '#fff6b8',
          trailColor: isCenter ? '#ff4df0' : '#7cf7ff',
        });
      });
    } else {
      const angle = this.aimAngle + (Math.random() - 0.5) * def.spread;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      this.bullets.push({
        x: mx,
        y: my,
        prevX: mx,
        prevY: my,
        vx: ca * def.speed,
        vy: sa * def.speed,
        life: 0.72,
        damage: def.damage * this.stats.damageMultiplier,
        knockback: def.knockback,
        isIce: false,
        color: def.bulletColor,
        trailColor: def.trailColor,
      });
    }

    const shake = isAdmin ? 3.2 : def.id === 'minigun' ? 1.1 : def.id === 'ak47' ? 2.6 : 2.1;
    this.shakeMag = Math.max(this.shakeMag, shake);
    this.audio.playShot(def.id);
    if (isAdmin) {
      this.spawnBurst(mx, my, '#ff4df0', 5);
      this.spawnBurst(mx, my, '#7cf7ff', 3);
    } else {
      this.spawnBurst(mx, my, def.trailColor, def.id === 'minigun' ? 2 : 4);
    }
  }

  public triggerIceShot(): void {
    if (this.phase !== 'PLAYING' || !this.stats.equippedSecondaryWeapon) return;
    this.audio.unlock();
    if (this.secondaryCooldown > 0) return;

    const sec = getSecondaryWeaponDef(this.stats.equippedSecondaryWeapon);
    const isIceAk = sec.id === 'iceAk47';
    const isIceAdmin = sec.id === 'iceAdminCannon';
    this.secondaryCooldown = sec.cooldown;
    this.muzzleFlash = isIceAdmin ? 0.08 : isIceAk ? 0.065 : 0.075;
    this.muzzleColor = isIceAdmin ? '#c8f8ff' : '#9ef0ff';

    const barrelLen = isIceAdmin ? 13 : isIceAk ? 11 : 10;
    const mx = this.px + Math.cos(this.aimAngle) * barrelLen;
    const my = this.py - 7 + Math.sin(this.aimAngle) * (barrelLen * 0.72);
    this.muzzleX = mx;
    this.muzzleY = my;

    if (isIceAdmin) {
      const fanOffsets = sec.fanOffsets ?? [-0.105, 0, 0.105];
      fanOffsets.forEach((offset, idx) => {
        const angle = this.aimAngle + offset + (Math.random() - 0.5) * (sec.spread ?? 0.02);
        const isCenter = idx === 1;
        this.bullets.push({
          x: mx,
          y: my,
          prevX: mx,
          prevY: my,
          vx: Math.cos(angle) * sec.speed,
          vy: Math.sin(angle) * sec.speed,
          life: 0.9,
          damage: 0,
          knockback: sec.knockback ?? 0,
          isIce: true,
          deepFreeze: true,
          isAdmin: true,
          piercing: true,
          hitEntities: new Set<Entity>(),
          freezeDuration: sec.freezeDuration,
          bossFreezeDuration: sec.bossFreezeDuration,
          color: isCenter ? '#ffffff' : '#dffaff',
          trailColor: isCenter ? '#5ce1ff' : '#9ef0ff',
        });
      });
      this.shakeMag = Math.max(this.shakeMag, 2.8);
      this.audio.playShot('iceAdminCannon');
      this.spawnBurst(mx, my, '#7cf7ff', 6);
      this.spawnBurst(mx, my, '#e8fbff', 4);
      return;
    }

    const angle = this.aimAngle + (Math.random() - 0.5) * (sec.spread ?? 0);
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);

    this.bullets.push({
      x: mx,
      y: my,
      prevX: mx,
      prevY: my,
      vx: ca * sec.speed,
      vy: sa * sec.speed,
      life: isIceAk ? 0.74 : 0.78,
      damage: sec.damage * this.stats.damageMultiplier,
      knockback: sec.knockback ?? 10,
      isIce: true,
      freezeDuration: sec.freezeDuration,
      bossFreezeDuration: sec.bossFreezeDuration,
      color: isIceAk ? '#f0fdff' : '#e8fbff',
      trailColor: isIceAk ? '#66def7' : '#6ad8f0',
    });

    this.shakeMag = Math.max(this.shakeMag, isIceAk ? 2.1 : 1.9);
    if (isIceAk) {
      this.audio.playShot('iceAk47');
      this.spawnBurst(mx, my, '#7ce2f7', 4);
      this.spawnBurst(mx, my, '#e8fbff', 2);
    } else {
      this.audio.playIceShot();
      this.spawnBurst(mx, my, '#8de8fa', 5);
    }
  }

  public triggerMacheteThrow(): void {
    if (this.phase !== 'PLAYING' || !this.stats.hasGoldenMachete) return;
    if (this.macheteFlight || this.macheteCooldown > 0) return;
    this.audio.unlock();

    if (this.touchMode && !this.touchAimActive && !this.usingMouseAim) {
      const machete = this.stats.hasChristmasMachete ? CHRISTMAS_MACHETE : GOLDEN_MACHETE;
      this.autoAimAtNearest(machete.boomerangRange + 40);
    }

    const angle = this.aimAngle;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    let sx = this.px + ca * 8;
    let sy = this.py - 7 + sa * 6;
    if (isWallTile(this.map, Math.floor(sx / TILE_SIZE), Math.floor((sy + 3) / TILE_SIZE))) {
      sx = this.px;
      sy = this.py - 7;
    }

    this.macheteSlash = null;
    this.macheteFlight = {
      x: sx,
      y: sy,
      dirX: ca,
      dirY: sa,
      traveled: 0,
      phase: 'out',
      spin: angle,
      returnTime: 0,
      hitIds: new Set<number>(),
      trail: [{ x: sx, y: sy, alpha: 0.9 }],
    };

    this.shakeMag = Math.max(this.shakeMag, 1.4);
    this.audio.playMacheteThrow();
    this.vibrate(10);
    this.spawnBurst(sx, sy, '#ffe57f', 5);
    this.emitHud();
  }

  public toggleHoldPet(): void {
    if (this.phase !== 'PLAYING') return;
    const firePet = this.activePets.find((p) => p.id === 'dinoFire');
    if (!firePet) return;
    this.audio.unlock();
    this.petHeld = !this.petHeld;
    firePet.targetPickupId = null;
    firePet.stuckTimer = 0;
    if (this.petHeld) {
      firePet.x = this.px + Math.cos(this.aimAngle) * 6;
      firePet.y = this.py + Math.sin(this.aimAngle) * 4;
      firePet.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      firePet.moving = false;
      firePet.happyTimer = 0.55;
      this.audio.playPetChirp();
      this.vibrate(10);
      this.spawnBurst(firePet.x, firePet.y - 6, '#ff9c38', 5);
      if (!this.flameHintShown) {
        this.flameHintShown = true;
        this.showToast(
          this.touchMode
            ? 'Mantén Llamas para lanzar fuego · Soltar para bajarlo'
            : 'Mantén clic izq. o E para lanzar fuego · C para soltar',
          'good'
        );
      }
    } else {
      if (this.flameActive) {
        this.flameActive = false;
        this.audio.setFlamethrower(false);
      }
      const side = Math.cos(this.aimAngle) >= 0 ? -1 : 1;
      firePet.x = this.px;
      firePet.y = this.py;
      this.moveCircle(this.px + side * 14, this.py + 5, 4.5, (nx, ny) => {
        firePet.x = nx;
        firePet.y = ny;
      });
      this.audio.playFlashlightClick();
      this.vibrate(8);
    }
    this.emitHud();
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'PLAYING') return;
    this.audio.unlock();
    this.flashlightOn = !this.flashlightOn;
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public getCurrentScore(): number {
    return Math.floor(this.scoreFloat + this.bonusScore);
  }

  public getCurrentSouls(): number {
    return this.soulsEarned;
  }

  private resetWorldObjects(forTitle: boolean): void {
    this.stats = computeStats(this.save);
    this.px = this.map.spawnX;
    this.py = this.map.spawnY;
    this.pvx = 0;
    this.pvy = 0;
    this.pDir = 'down';
    this.pAnim = 0;
    this.aimAngle = Math.PI * 0.25;
    this.usingMouseAim = false;
    this.hp = this.stats.maxHp;
    this.stamina = this.stats.maxStamina;
    this.flashlightOn = true;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.boostTimer = 0;
    this.grabbedByGhostId = null;
    this.ghostCarryTimer = 0;
    this.ghostCarryTargetId = null;
    this.ghostGrabImmunity = 0;
    this.stepTimer = 0;
    this.hasMoved = false;
    this.fireCooldown = 0;
    this.secondaryCooldown = 0;
    this.macheteCooldown = 0;
    this.macheteAutoCooldown = 0;
    this.macheteFlight = null;
    this.macheteSlash = null;
    this.muzzleFlash = 0;
    this.muzzleColor = '#fff3a8';
    this.mouseDown = false;
    this.mouseRightDown = false;
    this.mouseMiddleDown = false;
    this.laserActive = false;
    this.laserSizeFeedback = 0;
    this.petHeld = false;
    this.flameActive = false;
    this.flameSpawnAccum = 0;
    this.touchFire = false;
    this.touchIceFire = false;
    this.touchLaser = false;
    this.touchPlaceBlock = false;
    this.touchBreakBlock = false;
    this.touchAimActive = false;
    this.hStreak = 0;
    this.hStreakTimer = 0;
    this.audio.setLaser(false, 0);
    this.audio.setFlamethrower(false);

    this.elapsed = 0;
    this.scoreFloat = 0;
    this.bonusScore = 0;
    this.pickupsCollected = 0;
    this.closeEscapes = 0;
    this.closeEscapeCooldown = 0;
    this.entitiesEliminated = 0;
    this.megaEliminated = 0;
    this.soulsEarned = 0;
    this.discoveredSectors = new Set<SectorId>(['central']);
    this.visitedSpecialZones = new Set<string>();
    this.seenEntityKinds = new Set<EntityKind>(['bacteria']);
    this.currentSector = 'central';
    this.caughtBy = null;
    this.activeBoss = null;

    this.camX = this.px;
    this.camY = this.py;
    this.shakeMag = 0;
    this.hitFlash = 0;
    this.divineFlash = 0;
    this.heavenTime = 0;
    this.heartbeatTimer = 0;
    this.dangerLevel = 0;

    this.entities = [];
    this.pickups = [];
    this.bullets = [];
    this.bossOrbs = [];
    this.bossStrikes = [];
    this.bossBeams = [];
    this.allyZombies = [];
    this.altarWandCooldown = 0;
    this.altarWandNextCount = 1;
    this.altarVisited = false;
    this.nearAltar = false;
    this.divineLight = null;
    this.totemsCollected = 0;
    this.giftsCollected = 0;
    this.totemRespawnTimer = 0;
    this.fireballs = [];
    this.flamePuffs = [];
    this.arcaneBolts = [];
    this.mageRings = [];
    this.lightningArcs = [];
    this.mageEffectSoundCooldown = 0;
    this.standFists = [];
    this.standRings = [];
    this.standGlyphs = [];
    this.standPunchSoundCooldown = 0;
    this.babyFloppas = [];
    this.clawSlashes = [];
    this.floppaScratchSoundCooldown = 0;
    this.floppaPopSoundCooldown = 0;
    this.soulWisps = [];
    this.soulSoundCooldown = 0;
    this.particles = [];
    this.afterimages = [];
    this.floatingTexts = [];
    this.beaconTimer = 32;
    this.hasBeacon = false;
    this.respawnDelay = 0;
    this.megaRespawnTimers.clear();
    this.dirtBlocks.clear();
    this.dirtSoundCooldown = 0;
    this.toastText = null;
    this.toastTimer = 0;
    this.resetPetsPosition();

    this.revealFog(this.px, this.py, 7);

    if (!forTitle) {
      // Populate rich pickups across the giant 128x128 map (including special zone caches)
      this.spawnInitialPickups();
      // Start with 7 patrolling Bacteria outside the spawn hall
      this.spawnEntity('bacteria', 15, 21);
      this.spawnEntity('bacteria', 16, 22);
      this.spawnEntity('bacteria', 17, 23);
      this.spawnEntity('bacteria', 18, 25);
      this.spawnEntity('bacteria', 19, 26);
      this.spawnEntity('bacteria', 20, 27);
      this.spawnEntity('bacteria', 22, 29);
      // Guard each special boss chamber with a Mega Entidad or JoJo Danuñor
      for (let i = 0; i < this.map.specialZones.length; i++) {
        const sz = this.map.specialZones[i];
        if (i % 2 === 1) {
          this.spawnMegaEntity(sz.id, sz.tx, sz.ty);
        } else {
          this.spawnSpecificBossEntity('dinoJojo', sz.tx, sz.ty, sz.id);
        }
      }
    }
  }

  private getPetSpawnOffset(index: number, total: number): { dx: number; dy: number } {
    if (total <= 1) return { dx: -18, dy: 5 };
    const slots: Array<{ dx: number; dy: number }> = [
      { dx: -18, dy: 5 },
      { dx: 18, dy: 6 },
      { dx: -30, dy: -6 },
      { dx: 30, dy: -6 },
      { dx: 0, dy: 15 },
    ];
    if (index < slots.length) return slots[index];
    const angle = Math.PI + (index * Math.PI * 2) / total;
    return { dx: Math.cos(angle) * 26, dy: Math.sin(angle) * 14 + 4 };
  }

  private createActivePet(
    id: PetId,
    index: number,
    total: number,
    happyTimer = 0
  ): ActivePet {
    const off = this.getPetSpawnOffset(index, total);
    let x = this.px;
    let y = this.py;
    this.moveCircle(
      this.px + off.dx,
      this.py + off.dy,
      4.5,
      (nx, ny) => {
        x = nx;
        y = ny;
      },
      id === 'enderDragon'
    );
    return {
      id,
      x,
      y,
      facing: off.dx <= 0 ? 1 : -1,
      moving: false,
      happyTimer,
      targetPickupId: null,
      ignorePickupId: null,
      ignoreTimer: 0,
      stuckTimer: 0,
      fireballCooldown: 0,
      electricChainCooldown: 0.35,
      electricSurgeCooldown: 1.2,
      electricZapTimer: 0,
      mageBoltCooldown: 0.25,
      mageAuraCooldown: 1.0,
      mageCastTimer: 0,
      mageCastAngle: off.dx <= 0 ? 0 : Math.PI,
      mageOrbColor: '#7cf7ff',
      standAttacking: false,
      standAngle: off.dx <= 0 ? 0 : Math.PI,
      standPunchCooldown: 0,
      standPunchCount: 0,
      standGlyphTimer: 0.75,
      standTargetId: null,
      floppaScratchCooldown: 0.15,
      floppaScratchTimer: 0,
      floppaScratchAngle: off.dx <= 0 ? 0 : Math.PI,
      floppaTargetId: null,
      floppaSwipeSign: 1,
      dragonCastTimer: 0,
      jojoAttacking: false,
      jojoPunchCooldown: 0.15,
      jojoPunchAngle: off.dx <= 0 ? 0 : Math.PI,
      jojoTargetId: null,
      santaThrowCooldown: 0.6,
      santaThrowTimer: 0,
    };
  }

  private resetPetsPosition(celebrateIds?: Set<PetId>): void {
    const ids = this.save.equippedPets;
    this.activePets = ids.map((id, i) =>
      this.createActivePet(id, i, ids.length, celebrateIds?.has(id) ? 1.05 : 0)
    );
    if (!ids.includes('floppa') || this.phase === 'TITLE_MENU') {
      this.babyFloppas = [];
      this.clawSlashes = [];
    }
    this.petTrail = [{ x: this.px, y: this.py }];
  }

  private spawnInitialPickups(): void {
    const startTx = Math.floor(this.px / TILE_SIZE);
    const startTy = Math.floor(this.py / TILE_SIZE);

    // One visible VHS tape slightly down one of the 4 starting corridors to invite immediate movement!
    const nearDirs = [
      [5, 0],
      [-5, 0],
      [0, -4],
    ];
    for (const [dx, dy] of nearDirs) {
      if (!isBlockedTile(this.map, startTx + dx, startTy + dy)) {
        this.addPickup('tape', startTx + dx, startTy + dy);
        break;
      }
    }

    // Spread tapes, almond water, and batteries across the whole giant map
    const spawnBatch = (kind: PickupKind, count: number) => {
      for (let i = 0; i < count; i++) {
        const spot = findRandomWalkableTile(this.map, startTx, startTy, 9, 58);
        if (!this.pickups.some((p) => p.tx === spot.tx && p.ty === spot.ty)) {
          this.addPickup(kind, spot.tx, spot.ty);
        }
      }
    };
    spawnBatch('tape', 58);
    spawnBatch('almond', 22);
    spawnBatch('battery', 20);

    // Bonus guarded loot around each special boss chamber perimeter
    for (const sz of this.map.specialZones) {
      const cache: [PickupKind, number, number][] = [
        ['tape', sz.tx, sz.ty - 4],
        ['tape', sz.tx + 4, sz.ty],
        ['tape', sz.tx - 4, sz.ty],
        ['almond', sz.tx, sz.ty + 4],
      ];
      for (const [kind, tx, ty] of cache) {
        if (!isBlockedTile(this.map, tx, ty)) {
          this.addPickup(kind, tx, ty);
        }
      }
    }

    // Place 5 random celestial totems spread across distinct directions & rings
    this.spawnInitialTotems(startTx, startTy);
    // Place 10 festive Christmas gifts spread around the labyrinth
    this.spawnInitialGifts(startTx, startTy);
  }

  private spawnInitialTotems(originTx?: number, originTy?: number): void {
    if (
      this.pickups.some((p) => p.kind === 'totem') ||
      this.entities.some((e) => e.kind === 'angelDino') ||
      this.divineLight !== null
    ) {
      return;
    }
    const cx = originTx ?? Math.floor(this.px / TILE_SIZE);
    const cy = originTy ?? Math.floor(this.py / TILE_SIZE);
    const rings: Array<[number, number]> = [
      [18, 28],
      [22, 34],
      [26, 38],
      [30, 44],
      [34, 50],
    ];
    // Shuffle rings and pick a random starting angular offset so every run is fresh
    for (let i = rings.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = rings[i];
      rings[i] = rings[j];
      rings[j] = tmp;
    }
    const baseAngle = Math.random() * Math.PI * 2;
    const placed: Array<{ tx: number; ty: number }> = [];

    for (let i = 0; i < TOTEMS_REQUIRED; i++) {
      const [minR, maxR] = rings[i];
      const sectorCenter = baseAngle + (i * Math.PI * 2) / TOTEMS_REQUIRED;
      let chosen: { tx: number; ty: number } | null = null;

      for (const minSep of [18, 12, 6, 0]) {
        for (let tries = 0; tries < 140; tries++) {
          const angle =
            sectorCenter + (Math.random() - 0.5) * ((Math.PI * 2) / TOTEMS_REQUIRED) * 0.78;
          const dist = minR + Math.random() * (maxR - minR);
          const tx = Math.floor(cx + Math.cos(angle) * dist);
          const ty = Math.floor(cy + Math.sin(angle) * dist);
          if (tx < 4 || tx >= this.map.width - 4 || ty < 4 || ty >= this.map.height - 4) continue;
          if (isBlockedTile(this.map, tx, ty)) continue;
          if (this.pickups.some((p) => p.tx === tx && p.ty === ty)) continue;
          if (placed.some((t) => Math.hypot(t.tx - tx, t.ty - ty) < minSep)) continue;
          chosen = { tx, ty };
          break;
        }
        if (chosen) break;
      }

      if (!chosen) {
        chosen = findRandomWalkableTile(this.map, cx, cy, 14, 54);
      }
      placed.push(chosen);
      this.addPickup('totem', chosen.tx, chosen.ty);
    }
  }

  private spawnInitialGifts(originTx?: number, originTy?: number): void {
    if (this.pickups.some((p) => p.kind === 'gift')) return;
    const cx = originTx ?? Math.floor(this.px / TILE_SIZE);
    const cy = originTy ?? Math.floor(this.py / TILE_SIZE);
    const baseAngle = Math.random() * Math.PI * 2;
    const placed: Array<{ tx: number; ty: number }> = [];

    for (let i = 0; i < CHRISTMAS_GIFTS_REQUIRED; i++) {
      const sectorCenter = baseAngle + (i * Math.PI * 2) / CHRISTMAS_GIFTS_REQUIRED;
      const minR = 14 + (i % 3) * 8;
      const maxR = 26 + (i % 3) * 10;
      let chosen: { tx: number; ty: number } | null = null;

      for (const minSep of [12, 8, 4, 0]) {
        for (let tries = 0; tries < 120; tries++) {
          const angle =
            sectorCenter +
            (Math.random() - 0.5) * ((Math.PI * 2) / CHRISTMAS_GIFTS_REQUIRED) * 0.85;
          const dist = minR + Math.random() * (maxR - minR);
          const tx = Math.floor(cx + Math.cos(angle) * dist);
          const ty = Math.floor(cy + Math.sin(angle) * dist);
          if (tx < 4 || tx >= this.map.width - 4 || ty < 4 || ty >= this.map.height - 4) continue;
          if (isBlockedTile(this.map, tx, ty)) continue;
          if (this.pickups.some((p) => p.tx === tx && p.ty === ty)) continue;
          if (placed.some((g) => Math.hypot(g.tx - tx, g.ty - ty) < minSep)) continue;
          chosen = { tx, ty };
          break;
        }
        if (chosen) break;
      }

      if (!chosen) {
        chosen = findRandomWalkableTile(this.map, cx, cy, 12, 54);
      }
      placed.push(chosen);
      this.addPickup('gift', chosen.tx, chosen.ty);
    }
  }

  private spawnAngelDino(): void {
    if (this.entities.some((e) => e.kind === 'angelDino')) return;
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);
    let spot = findRandomWalkableTile(this.map, ptx, pty, 11, 16);
    for (let i = 0; i < 40; i++) {
      const candidate = findRandomWalkableTile(this.map, ptx, pty, 11, 16);
      const openNeighbors =
        (!isWallTile(this.map, candidate.tx + 1, candidate.ty) ? 1 : 0) +
        (!isWallTile(this.map, candidate.tx - 1, candidate.ty) ? 1 : 0) +
        (!isWallTile(this.map, candidate.tx, candidate.ty + 1) ? 1 : 0) +
        (!isWallTile(this.map, candidate.tx, candidate.ty - 1) ? 1 : 0);
      if (openNeighbors >= 2) {
        spot = candidate;
        break;
      }
    }

    const ax = (spot.tx + 0.5) * TILE_SIZE;
    const ay = (spot.ty + 0.5) * TILE_SIZE;
    this.entities.push({
      id: this.nextId++,
      kind: 'angelDino',
      x: ax,
      y: ay,
      vx: 0,
      vy: 0,
      state: 'chase',
      targetTx: ptx,
      targetTy: pty,
      nextStepX: ax,
      nextStepY: ay,
      pathTimer: 0,
      searchTimer: 99,
      alertCooldown: 0,
      alertPopup: 1.2,
      stunTimer: 0,
      recoilSoundCooldown: 0,
      lungeWindup: 0,
      lungeTimer: 0,
      lungeCooldown: 3.2,
      lungeDx: 0,
      lungeDy: 0,
      wasClose: false,
      hp: ENTITIES.angelDino.maxHp,
      maxHp: ENTITIES.angelDino.maxHp,
      hitFlash: 0,
      freezeTimer: 0,
      facing: this.px >= ax ? 1 : -1,
      orbCooldown: 2.2,
      orbWindup: 0,
    });

    this.divineFlash = 0.72;
    this.shakeMag = Math.max(this.shakeMag, 7.5);
    this.audio.playAngelSummon();
    this.vibrate(40);
    this.spawnBurst(ax, ay - 16, '#ffe885', 26);
    this.spawnBurst(ax, ay - 16, '#ffffff', 16);
    this.spawnBurst(ax, ay - 16, '#86dfff', 14);
    this.showToast('¡Los 5 tótems despertaron al Danuñor Ángel!', 'warn');
  }

  private enterHeaven(): void {
    if (this.phase !== 'PLAYING') return;
    this.phase = 'HEAVEN';
    this.heavenTime = 0;
    this.divineFlash = 1;
    this.divineLight = null;
    this.bossOrbs = [];
    this.bossStrikes = [];
    this.bossBeams = [];
    this.activeBoss = null;
    this.grabbedByGhostId = null;
    this.ghostCarryTimer = 0;
    this.ghostCarryTargetId = null;
    this.ghostGrabImmunity = 0;
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.mouseDown = false;
    this.mouseRightDown = false;
    this.mouseMiddleDown = false;
    this.laserActive = false;
    this.flameActive = false;
    this.touchFire = false;
    this.touchIceFire = false;
    this.touchLaser = false;
    this.touchPlaceBlock = false;
    this.touchBreakBlock = false;
    this.touchAimActive = false;
    this.hStreak = 0;
    this.hStreakTimer = 0;
    this.audio.setHum(false);
    this.audio.setLaser(false, 0);
    this.audio.setFlamethrower(false);
    this.clawSlashes = [];
    this.audio.playHeavenTeleport();
    this.vibrate(30);
    this.callbacks.onPhaseChange('HEAVEN');
    this.emitHud();
  }

  public leaveHeaven(blessingLabel?: string): void {
    if (this.phase !== 'HEAVEN') return;
    this.audio.unlock();
    this.stats = computeStats(this.save);
    this.hp = this.stats.maxHp;
    this.stamina = this.stats.maxStamina;
    this.invulnTimer = 2.8;
    this.divineFlash = 0.9;
    this.divineLight = null;
    this.bossOrbs = [];
    this.bossStrikes = [];
    this.bossBeams = [];
    this.totemsCollected = 0;
    this.totemRespawnTimer = 45;
    this.pvx = 0;
    this.pvy = 0;
    this.grabbedByGhostId = null;
    this.ghostCarryTimer = 0;
    this.ghostCarryTargetId = null;
    this.ghostGrabImmunity = GHOST_STATS.playerImmunity;
    this.clawSlashes = [];
    for (let i = 0; i < this.babyFloppas.length; i++) {
      const b = this.babyFloppas[i];
      const ang = (i * 2.39996) % (Math.PI * 2);
      const rad = 16 + Math.floor(i / 6) * 8;
      this.moveCircle(this.px + Math.cos(ang) * rad, this.py + Math.sin(ang) * rad, 3.5, (nx, ny) => {
        b.x = nx;
        b.y = ny;
      });
      b.targetId = null;
      b.scratchTimer = 0;
    }
    for (let i = 0; i < this.allyZombies.length; i++) {
      const z = this.allyZombies[i];
      const ang = (i * 2.39996) % (Math.PI * 2);
      const rad = 18 + Math.min(48, Math.floor(i / 8) * 9);
      this.moveCircle(this.px + Math.cos(ang) * rad, this.py + Math.sin(ang) * rad, 4, (nx, ny) => {
        z.x = nx;
        z.y = ny;
      });
      z.targetId = null;
    }

    // Push any regular hostile entities that drifted right next to the player during teleport
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);
    for (const e of this.entities) {
      if (
        e.kind === 'safe' ||
        e.kind === 'mega' ||
        e.kind === 'angelDino' ||
        isAltarBossKind(e.kind) ||
        e.kind === 'goldenEntity'
      ) {
        continue;
      }
      if (Math.hypot(e.x - this.px, e.y - this.py) < 6.5 * TILE_SIZE) {
        const spot = findRandomWalkableTile(this.map, ptx, pty, 14, 22);
        e.x = (spot.tx + 0.5) * TILE_SIZE;
        e.y = (spot.ty + 0.5) * TILE_SIZE;
        e.state = 'patrol';
        e.targetTx = spot.tx;
        e.targetTy = spot.ty;
        e.lungeWindup = 0;
        e.lungeTimer = 0;
      }
    }

    this.spawnBurst(this.px, this.py - 8, '#ffe885', 20);
    this.spawnBurst(this.px, this.py - 8, '#ffffff', 12);
    if (blessingLabel) {
      this.showToast(`Bendición recibida: ${blessingLabel}`, 'good');
      this.addFloatingText(this.px, this.py - 22, blessingLabel, '#fff2a6');
    }

    this.phase = 'PLAYING';
    this.audio.setHum(true);
    this.callbacks.onPhaseChange('PLAYING');
    this.emitHud();
  }

  private addPickup(kind: PickupKind, tx: number, ty: number): void {
    this.pickups.push({
      id: this.nextId++,
      kind,
      tx,
      ty,
      x: (tx + 0.5) * TILE_SIZE,
      y: (ty + 0.5) * TILE_SIZE,
    });
  }

  private spawnEntity(kind: EntityKind, minDist: number, maxDist: number): void {
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);
    let spot = findRandomWalkableTile(this.map, ptx, pty, minDist, maxDist);
    // Try to keep spawn outside direct line of sight
    for (let i = 0; i < 12; i++) {
      const candidate = findRandomWalkableTile(this.map, ptx, pty, minDist, maxDist);
      const cx = (candidate.tx + 0.5) * TILE_SIZE;
      const cy = (candidate.ty + 0.5) * TILE_SIZE;
      if (!hasLineOfSight(this.map, this.px, this.py, cx, cy)) {
        spot = candidate;
        break;
      }
    }
    const patrol = findRandomWalkableTile(this.map, spot.tx, spot.ty, 5, 14);
    this.entities.push({
      id: this.nextId++,
      kind,
      x: (spot.tx + 0.5) * TILE_SIZE,
      y: (spot.ty + 0.5) * TILE_SIZE,
      vx: 0,
      vy: 0,
      state: 'patrol',
      targetTx: patrol.tx,
      targetTy: patrol.ty,
      nextStepX: (spot.tx + 0.5) * TILE_SIZE,
      nextStepY: (spot.ty + 0.5) * TILE_SIZE,
      pathTimer: 0,
      searchTimer: 0,
      alertCooldown: 0,
      alertPopup: 0,
      stunTimer: 0,
      recoilSoundCooldown: 0,
      lungeWindup: 0,
      lungeTimer: 0,
      lungeCooldown: 1.5,
      lungeDx: 0,
      lungeDy: 0,
      wasClose: false,
      hp: ENTITIES[kind].maxHp,
      maxHp: ENTITIES[kind].maxHp,
      hitFlash: 0,
      freezeTimer: 0,
    });
  }

  private spawnMegaEntity(zoneId: string, tx: number, ty: number): void {
    const cx = (tx + 0.5) * TILE_SIZE;
    const cy = (ty + 0.5) * TILE_SIZE;
    this.entities.push({
      id: this.nextId++,
      kind: 'mega',
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      state: 'patrol',
      targetTx: tx,
      targetTy: ty,
      nextStepX: cx,
      nextStepY: cy,
      pathTimer: 0,
      searchTimer: 0,
      alertCooldown: 0,
      alertPopup: 0,
      stunTimer: 0,
      recoilSoundCooldown: 0,
      lungeWindup: 0,
      lungeTimer: 0,
      lungeCooldown: 0,
      lungeDx: 0,
      lungeDy: 0,
      wasClose: false,
      hp: ENTITIES.mega.maxHp,
      maxHp: ENTITIES.mega.maxHp,
      hitFlash: 0,
      freezeTimer: 0,
      zoneId,
      homeTx: tx,
      homeTy: ty,
    });
  }

  private spawnSpecificBossEntity(kind: EntityKind, tx: number, ty: number, zoneId: string): void {
    const cx = (tx + 0.5) * TILE_SIZE;
    const cy = (ty + 0.5) * TILE_SIZE;
    const def = ENTITIES[kind];
    this.entities.push({
      id: this.nextId++,
      kind,
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      state: 'chase',
      targetTx: Math.floor(this.px / TILE_SIZE),
      targetTy: Math.floor(this.py / TILE_SIZE),
      nextStepX: cx,
      nextStepY: cy,
      pathTimer: 0,
      searchTimer: 99,
      alertCooldown: 0,
      alertPopup: 1.0,
      stunTimer: 0,
      recoilSoundCooldown: 0,
      lungeWindup: 0,
      lungeTimer: 0,
      lungeCooldown: 1.5,
      lungeDx: 0,
      lungeDy: 0,
      wasClose: false,
      hp: def.maxHp,
      maxHp: def.maxHp,
      hitFlash: 0,
      freezeTimer: 0,
      zoneId,
      homeTx: tx,
      homeTy: ty,
      facing: this.px >= cx ? 1 : -1,
    });
  }

  private spawnSafeEntity(): void {
    let activeSafes = 0;
    for (let i = 0; i < this.entities.length; i++) {
      if (this.entities[i].kind === 'safe') activeSafes++;
    }
    if (activeSafes >= 20) return;

    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);
    let spot = findRandomWalkableTile(this.map, ptx, pty, 3, 7);
    let foundVisible = false;
    for (let i = 0; i < 24; i++) {
      const candidate = findRandomWalkableTile(this.map, ptx, pty, 3, 7);
      const cx = (candidate.tx + 0.5) * TILE_SIZE;
      const cy = (candidate.ty + 0.5) * TILE_SIZE;
      const occupied =
        this.entities.some((e) => Math.hypot(e.x - cx, e.y - cy) < TILE_SIZE * 1.1) ||
        this.pickups.some((p) => p.tx === candidate.tx && p.ty === candidate.ty);
      if (occupied) continue;
      if (hasLineOfSight(this.map, this.px, this.py, cx, cy)) {
        spot = candidate;
        foundVisible = true;
        break;
      }
      if (!foundVisible) spot = candidate;
    }

    const sx = (spot.tx + 0.5) * TILE_SIZE;
    const sy = (spot.ty + 0.5) * TILE_SIZE;
    this.entities.push({
      id: this.nextId++,
      kind: 'safe',
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      state: 'patrol',
      targetTx: spot.tx,
      targetTy: spot.ty,
      nextStepX: sx,
      nextStepY: sy,
      pathTimer: 0,
      searchTimer: 0,
      alertCooldown: 0,
      alertPopup: 0,
      stunTimer: 0,
      recoilSoundCooldown: 0,
      lungeWindup: 0,
      lungeTimer: 0,
      lungeCooldown: 0,
      lungeDx: 0,
      lungeDy: 0,
      wasClose: false,
      hp: ENTITIES.safe.maxHp,
      maxHp: ENTITIES.safe.maxHp,
      hitFlash: 0,
      freezeTimer: 0,
    });

    this.audio.unlock();
    this.audio.playSafeSpawn();
    this.spawnBurst(sx, sy - 10, '#ffe066', 16);
    this.spawnBurst(sx, sy - 10, '#9aa5b4', 8);
    this.shakeMag = Math.max(this.shakeMag, 2.5);
    this.showToast('¡Caja fuerte secreta apareció cerca!', 'good');
    this.emitHud();
  }

  public spawnModEntity(kind: EntityKind, count = 1): number {
    if (this.phase !== 'PLAYING' && this.phase !== 'PAUSED') return 0;
    const requested = Math.max(1, Math.floor(count));
    const isBoss = isBossEntityKind(kind);
    const isAltarBoss = isAltarBossKind(kind);
    const minDist = isBoss ? 6 : 4;
    const maxDist = isBoss ? 11 : 8;
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);

    let spawned = 0;
    for (let n = 0; n < requested; n++) {
      let spot = findRandomWalkableTile(this.map, ptx, pty, minDist, maxDist);
      let foundVisible = false;
      for (let i = 0; i < 28; i++) {
        const candidate = findRandomWalkableTile(this.map, ptx, pty, minDist, maxDist);
        const cx = (candidate.tx + 0.5) * TILE_SIZE;
        const cy = (candidate.ty + 0.5) * TILE_SIZE;
        if (Math.hypot(cx - this.px, cy - this.py) < TILE_SIZE * 2.2) continue;
        const occupied = this.entities.some(
          (e) => Math.hypot(e.x - cx, e.y - cy) < TILE_SIZE * 0.95
        );
        if (occupied) continue;
        if (hasLineOfSight(this.map, this.px, this.py, cx, cy)) {
          spot = candidate;
          foundVisible = true;
          break;
        }
        if (!foundVisible) spot = candidate;
      }

      const sx = (spot.tx + 0.5) * TILE_SIZE;
      const sy = (spot.ty + 0.5) * TILE_SIZE;
      const patrol =
        kind === 'safe' || kind === 'mega'
          ? spot
          : findRandomWalkableTile(this.map, spot.tx, spot.ty, 5, 14);
      const tracksImmediately = kind === 'angelDino' || isAltarBoss;

      this.entities.push({
        id: this.nextId++,
        kind,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        state: tracksImmediately ? 'chase' : 'patrol',
        targetTx: tracksImmediately ? ptx : patrol.tx,
        targetTy: tracksImmediately ? pty : patrol.ty,
        nextStepX: sx,
        nextStepY: sy,
        pathTimer: 0,
        searchTimer: tracksImmediately ? 99 : 0,
        alertCooldown: 0,
        alertPopup: tracksImmediately ? 1.0 : 0,
        stunTimer: 0,
        recoilSoundCooldown: 0,
        lungeWindup: 0,
        lungeTimer: 0,
        lungeCooldown: kind === 'angelDino' ? 3.2 : isBoss || kind === 'safe' ? 0 : 1.5,
        lungeDx: 0,
        lungeDy: 0,
        wasClose: false,
        hp: ENTITIES[kind].maxHp,
        maxHp: ENTITIES[kind].maxHp,
        hitFlash: 0,
        freezeTimer: 0,
        ...(kind === 'mega' ? { homeTx: spot.tx, homeTy: spot.ty } : {}),
        ...(kind === 'angelDino'
          ? {
              facing: this.px >= sx ? (1 as const) : (-1 as const),
              orbCooldown: 2.2,
              orbWindup: 0,
            }
          : {}),
        ...(isAltarBoss
          ? {
              facing: this.px >= sx ? (1 as const) : (-1 as const),
              altarCooldown: 1.8,
              altarChargeKind: 'none' as const,
              altarChargeTimer: 0,
              altarPatternIdx: 0,
            }
          : {}),
        ...(kind === 'dinoZombie'
          ? { facing: this.px >= sx ? (1 as const) : (-1 as const) }
          : {}),
      });

      const burstY = sy - (isBoss ? 16 : 10);
      if (kind === 'goldenEntity') {
        this.spawnBurst(sx, burstY, '#ffe875', 14);
        this.spawnBurst(sx, burstY, '#8ef7ea', 10);
      } else if (kind === 'safe') {
        this.spawnBurst(sx, burstY, '#ffe066', 12);
        this.spawnBurst(sx, burstY, '#9aa5b4', 6);
      } else if (kind === 'angelDino') {
        this.spawnBurst(sx, burstY, '#ffe885', 18);
        this.spawnBurst(sx, burstY, '#ffffff', 10);
      } else if (isAltarBoss) {
        this.spawnBurst(sx, burstY, ENTITIES[kind].color, 18);
        this.spawnBurst(sx, burstY, ALTAR_BOSS_META[kind].accent, 10);
      } else {
        this.spawnBurst(sx, burstY, ENTITIES[kind].color, 10);
      }
      spawned++;
    }

    if (spawned > 0) {
      this.audio.unlock();
      if (kind === 'goldenEntity' || kind === 'safe') {
        this.audio.playSafeSpawn();
      } else if (kind === 'angelDino') {
        this.audio.playAngelSummon();
      } else if (isBoss) {
        this.audio.playBossRoar();
      } else {
        this.audio.playAlert();
      }
      this.emitHud();
    }
    return spawned;
  }

  public summonAltarBoss(kind: AltarBossId): boolean {
    if (this.phase !== 'PLAYING' && this.phase !== 'PAUSED') return false;
    if (this.entities.some((e) => isAltarBossKind(e.kind))) {
      this.showToast('Ya hay un jefe del Altar activo', 'warn');
      return false;
    }
    if (kind === 'dinoFinal' && !hasAllAltarPrereqs(this.save)) {
      this.showToast('Derrota primero a los otros 3 Danuñors del Altar', 'warn');
      return false;
    }

    const az = this.map.altarZone;
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);
    let spot = findRandomWalkableTile(this.map, az.tx, az.ty, 3, 6);
    for (let i = 0; i < 32; i++) {
      const cand = findRandomWalkableTile(this.map, az.tx, az.ty, 3, 6);
      const cx = (cand.tx + 0.5) * TILE_SIZE;
      const cy = (cand.ty + 0.5) * TILE_SIZE;
      const distP = Math.hypot(cx - this.px, cy - this.py);
      if (distP < TILE_SIZE * 3.2 || distP > TILE_SIZE * 8) continue;
      if (hasLineOfSight(this.map, this.px, this.py, cx, cy)) {
        spot = cand;
        break;
      }
      spot = cand;
    }

    const sx = (spot.tx + 0.5) * TILE_SIZE;
    const sy = (spot.ty + 0.5) * TILE_SIZE;
    const def = ENTITIES[kind];
    const meta = ALTAR_BOSS_META[kind];
    this.entities.push({
      id: this.nextId++,
      kind,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      state: 'chase',
      targetTx: ptx,
      targetTy: pty,
      nextStepX: sx,
      nextStepY: sy,
      pathTimer: 0,
      searchTimer: 99,
      alertCooldown: 0,
      alertPopup: 1.1,
      stunTimer: 0,
      recoilSoundCooldown: 0,
      lungeWindup: 0,
      lungeTimer: 0,
      lungeCooldown: 0,
      lungeDx: 0,
      lungeDy: 0,
      wasClose: false,
      hp: def.maxHp,
      maxHp: def.maxHp,
      hitFlash: 0,
      freezeTimer: 0,
      facing: this.px >= sx ? 1 : -1,
      altarCooldown: 1.8,
      altarChargeKind: 'none',
      altarChargeTimer: 0,
      altarPatternIdx: 0,
    });

    this.activeBoss = {
      name: def.name,
      hp: def.maxHp,
      maxHp: def.maxHp,
      frozen: false,
      tone: meta.tone,
    };
    this.audio.unlock();
    this.audio.playBossRoar();
    if (kind === 'dinoFinal') {
      this.audio.playAngelSummon();
    }
    this.shakeMag = Math.max(this.shakeMag, 7);
    this.vibrate(40);
    this.spawnBurst(sx, sy - 16, def.color, 26);
    this.spawnBurst(sx, sy - 16, meta.accent, 18);
    this.spawnBurst(az.x, az.y - 20, '#ffe066', 14);
    this.showToast(`¡${meta.title} ha despertado! (${formatPoints(def.maxHp)} vidas)`, 'warn');
    this.emitHud();
    return true;
  }

  public triggerAltarWand(): number {
    if (this.phase !== 'PLAYING') return 0;
    if (!this.save.hasAltarWand || this.altarWandCooldown > 0) return 0;

    const freeSlots = ALTAR_WAND_STATS.maxActiveAllies - this.allyZombies.length;
    if (freeSlots <= 0) {
      this.showToast(
        `Límite de ${ALTAR_WAND_STATS.maxActiveAllies} Danuñors zombies aliados activos`,
        'warn'
      );
      return 0;
    }

    const planned = this.altarWandNextCount;
    const toSpawn = Math.min(planned, freeSlots);
    for (let i = 0; i < toSpawn; i++) {
      const ang = (i * 2.39996 + this.clock) % (Math.PI * 2);
      const rad = 16 + Math.min(54, Math.floor(i / 8) * 10);
      let sx = this.px;
      let sy = this.py;
      this.moveCircle(
        this.px + Math.cos(ang) * rad,
        this.py + Math.sin(ang) * rad,
        4,
        (nx, ny) => {
          sx = nx;
          sy = ny;
        }
      );
      const id = this.nextId++;
      this.allyZombies.push({
        id,
        x: sx,
        y: sy,
        facing: Math.cos(ang) >= 0 ? 1 : -1,
        moving: false,
        age: 0,
        phase: (id % 13) * 0.37,
        hp: ALTAR_WAND_STATS.zombieHp,
        maxHp: ALTAR_WAND_STATS.zombieHp,
        invulnTimer: 0.35,
        hitFlash: 0,
        targetId: null,
        biteCooldown: 0.15,
      });
    }

    this.altarWandNextCount = Math.min(ALTAR_WAND_STATS.maxActiveAllies, planned * 2);
    this.altarWandCooldown = ALTAR_WAND_STATS.cooldown;
    this.audio.unlock();
    this.audio.playMageSummon();
    this.vibrate(20);
    this.spawnBurst(this.px, this.py - 8, '#ffe875', Math.min(20, 6 + toSpawn));
    this.spawnBurst(this.px, this.py - 8, '#8ef7ea', Math.min(16, 4 + toSpawn));
    this.spawnBurst(this.px, this.py - 8, '#5ce69a', Math.min(16, 4 + toSpawn));
    this.addFloatingText(
      this.px,
      this.py - 24,
      `¡+${toSpawn} ${toSpawn === 1 ? 'zombie aliado' : 'zombies aliados'}!`,
      '#7cf7b2'
    );
    const capNote =
      toSpawn < planned ? ` (máx. ${ALTAR_WAND_STATS.maxActiveAllies} activos)` : '';
    this.showToast(
      `Varita del Altar: +${toSpawn} ${toSpawn === 1 ? 'zombie' : 'zombies'}${capNote} · Siguiente: ×${formatPoints(this.altarWandNextCount)}`,
      'good'
    );
    this.emitHud();
    return toSpawn;
  }

  private spawnHostileDinoZombie(originTx: number, originTy: number): boolean {
    if (this.entities.length >= 130) return false;
    let activeZombies = 0;
    for (let i = 0; i < this.entities.length; i++) {
      if (this.entities[i].kind === 'dinoZombie') activeZombies++;
    }
    if (activeZombies >= ALTAR_BOSS_STATS.maxHostileZombies) return false;

    const spot = findRandomWalkableTile(this.map, originTx, originTy, 1, 3);
    let sx = (spot.tx + 0.5) * TILE_SIZE;
    let sy = (spot.ty + 0.5) * TILE_SIZE;
    this.moveCircle(
      sx + (Math.random() - 0.5) * 10,
      sy + (Math.random() - 0.5) * 10,
      ENTITIES.dinoZombie.radius,
      (nx, ny) => {
        sx = nx;
        sy = ny;
      }
    );
    this.entities.push({
      id: this.nextId++,
      kind: 'dinoZombie',
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      state: 'chase',
      targetTx: Math.floor(this.px / TILE_SIZE),
      targetTy: Math.floor(this.py / TILE_SIZE),
      nextStepX: sx,
      nextStepY: sy,
      pathTimer: 0,
      searchTimer: 12,
      alertCooldown: 2,
      alertPopup: 0.45,
      stunTimer: 0.2,
      recoilSoundCooldown: 0,
      lungeWindup: 0,
      lungeTimer: 0,
      lungeCooldown: 0,
      lungeDx: 0,
      lungeDy: 0,
      wasClose: false,
      hp: ENTITIES.dinoZombie.maxHp,
      maxHp: ENTITIES.dinoZombie.maxHp,
      hitFlash: 0,
      freezeTimer: 0,
      facing: this.px >= sx ? 1 : -1,
    });
    this.spawnBurst(sx, sy - 8, '#8b5cf6', 6);
    this.spawnBurst(sx, sy - 8, '#76b852', 6);
    return true;
  }

  private getTimeMultiplier(): number {
    if (this.elapsed < 30) return 1;
    if (this.elapsed < 60) return 1.25;
    if (this.elapsed < 100) return 1.5;
    if (this.elapsed < 150) return 2;
    if (this.elapsed < 210) return 2.5;
    return 3 + Math.floor((this.elapsed - 210) / 90) * 0.5;
  }

  private getTotalMultiplier(): number {
    return this.getTimeMultiplier() * this.stats.scoreMultiplierBonus;
  }

  private showToast(text: string, tone: 'neutral' | 'good' | 'warn' = 'neutral'): void {
    this.toastText = text;
    this.toastTone = tone;
    this.toastTimer = 2.6;
    this.toastId++;
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -18,
      text,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 16 + Math.random() * 48;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.25 + Math.random() * 0.28,
        maxLife: 0.53,
        size: Math.random() < 0.5 ? 1 : 2,
        color,
      });
    }
  }

  private getInputX(): number {
    let x = this.touchMoveX;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    return clamp(x, -1, 1);
  }

  private getInputY(): number {
    let y = this.touchMoveY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    return clamp(y, -1, 1);
  }

  private update(dt: number): void {
    this.clock += dt;

    if (this.phase === 'TITLE_MENU') {
      // Slow eerie sweep around the central spawn hall with equipped skin visible
      this.titleGhostAngle += dt * 0.28;
      this.aimAngle = Math.sin(this.clock * 0.55) * 1.15 - Math.PI * 0.1;
      const dx = Math.cos(this.aimAngle);
      const dy = Math.sin(this.aimAngle);
      this.pDir =
        Math.abs(dx) > Math.abs(dy)
          ? dx >= 0
            ? 'right'
            : 'left'
          : dy >= 0
            ? 'down'
            : 'up';
      this.pAnim = this.clock * 1.6;
      // Offset camera so the character sits in the clear area (right on desktop, upper half on portrait phones)
      const offsetRight = this.viewW > 360 && !this.isPortrait ? 52 : 0;
      const offsetDown = this.isPortrait ? Math.round(this.viewH * 0.14) : 0;
      this.camX = this.px - offsetRight + Math.cos(this.clock * 0.2) * (this.isPortrait ? 8 : 14);
      this.camY = this.py + offsetDown + Math.sin(this.clock * 0.25) * 6;
      for (const pet of this.activePets) {
        pet.moving = false;
        pet.standAttacking = false;
        pet.mageCastTimer = 0;
        pet.electricZapTimer = 0;
        pet.facing = pet.x <= this.px ? 1 : -1;
        if (pet.happyTimer > 0) {
          pet.happyTimer = Math.max(0, pet.happyTimer - dt);
        }
        if (pet.id === 'dinoElectric' && Math.random() < dt * 4.5 && this.particles.length < 180) {
          this.particles.push({
            x: pet.x + (Math.random() - 0.5) * 16,
            y: pet.y - 5 - Math.random() * 9,
            vx: (Math.random() - 0.5) * 28,
            vy: -8 - Math.random() * 14,
            life: 0.22,
            maxLife: 0.22,
            size: 1,
            color: Math.random() < 0.55 ? '#ffe84d' : '#7cf7ff',
          });
        }
        if (pet.id === 'dinoMage' && Math.random() < dt * 3.5 && this.particles.length < 180) {
          this.particles.push({
            x: pet.x + (Math.random() - 0.5) * 18,
            y: pet.y - 6 - Math.random() * 14,
            vx: (Math.random() - 0.5) * 6,
            vy: -7 - Math.random() * 8,
            life: 0.55,
            maxLife: 0.55,
            size: 1,
            color: Math.random() < 0.5 ? '#ffe066' : '#c792ff',
          });
        }
        if (pet.id === 'dinoGod' && Math.random() < dt * 5.2 && this.particles.length < 180) {
          this.particles.push({
            x: pet.x + (Math.random() - 0.5) * 20,
            y: pet.y - 5 - Math.random() * 16,
            vx: (Math.random() - 0.5) * 6,
            vy: -9 - Math.random() * 9,
            life: 0.58,
            maxLife: 0.58,
            size: Math.random() < 0.35 ? 2 : 1,
            color: Math.random() < 0.55 ? '#ffd84d' : Math.random() < 0.8 ? '#fff9db' : '#5ce1ff',
          });
        }
        if (pet.id === 'dinoSanta' && Math.random() < dt * 4.2 && this.particles.length < 180) {
          this.particles.push({
            x: pet.x + (Math.random() - 0.5) * 18,
            y: pet.y - 6 - Math.random() * 14,
            vx: (Math.random() - 0.5) * 8,
            vy: 4 + Math.random() * 7,
            life: 0.65,
            maxLife: 0.65,
            size: 1,
            color: Math.random() < 0.65 ? '#f8fafc' : Math.random() < 0.85 ? '#ffd84d' : '#ff5252',
          });
        }
        if (pet.id === 'enderDragon' && Math.random() < dt * 4.5 && this.particles.length < 180) {
          this.particles.push({
            x: pet.x + (Math.random() - 0.5) * 20,
            y: pet.y - 12 - Math.random() * 14,
            vx: (Math.random() - 0.5) * 8,
            vy: -6 - Math.random() * 8,
            life: 0.52,
            maxLife: 0.52,
            size: Math.random() < 0.3 ? 2 : 1,
            color: Math.random() < 0.55 ? '#e879f9' : '#a855f7',
          });
        }
        if (pet.id === 'starStand') {
          pet.standGlyphTimer -= dt;
          if (pet.standGlyphTimer <= 0 && this.standGlyphs.length < 4) {
            pet.standGlyphTimer = 1.9 + Math.random() * 1.2;
            this.standGlyphs.push({
              x: pet.x + (Math.random() < 0.5 ? -13 : 8) + (Math.random() - 0.5) * 3,
              y: pet.y - 19 - Math.random() * 6,
              vy: -9,
              life: 1.05,
              maxLife: 1.05,
              kind: 'go',
              color: Math.random() < 0.7 ? '#c77dff' : '#7cf7ff',
            });
          }
        }
      }
      for (let i = this.standGlyphs.length - 1; i >= 0; i--) {
        const g = this.standGlyphs[i];
        g.life -= dt;
        if (g.life <= 0) {
          this.standGlyphs.splice(i, 1);
          continue;
        }
        g.y += g.vy * dt;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      return;
    }

    if (this.phase === 'HEAVEN') {
      this.heavenTime += dt;
      if (this.divineFlash > 0) this.divineFlash = Math.max(0, this.divineFlash - dt * 1.15);
      for (const pet of this.activePets) {
        if (pet.happyTimer > 0) pet.happyTimer = Math.max(0, pet.happyTimer - dt);
      }
      return;
    }

    if (this.phase !== 'PLAYING') {
      return;
    }

    // Timers
    this.elapsed += dt;
    this.scoreFloat += dt * 2.2 * this.getTotalMultiplier();
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.ghostGrabImmunity > 0) {
      this.ghostGrabImmunity = Math.max(0, this.ghostGrabImmunity - dt);
    }
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.secondaryCooldown > 0) {
      this.secondaryCooldown = Math.max(0, this.secondaryCooldown - dt);
    }
    if (this.macheteCooldown > 0) {
      this.macheteCooldown = Math.max(0, this.macheteCooldown - dt);
    }
    if (this.macheteAutoCooldown > 0) {
      this.macheteAutoCooldown = Math.max(0, this.macheteAutoCooldown - dt);
    }
    if (this.soulSoundCooldown > 0) {
      this.soulSoundCooldown = Math.max(0, this.soulSoundCooldown - dt);
    }
    if (this.standPunchSoundCooldown > 0) {
      this.standPunchSoundCooldown = Math.max(0, this.standPunchSoundCooldown - dt);
    }
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
    if (this.laserSizeFeedback > 0) {
      this.laserSizeFeedback = Math.max(0, this.laserSizeFeedback - dt);
    }
    if (this.hStreakTimer > 0) {
      this.hStreakTimer = Math.max(0, this.hStreakTimer - dt);
      if (this.hStreakTimer === 0) this.hStreak = 0;
    }
    if (this.respawnDelay > 0) this.respawnDelay = Math.max(0, this.respawnDelay - dt);
    if (this.closeEscapeCooldown > 0) {
      this.closeEscapeCooldown = Math.max(0, this.closeEscapeCooldown - dt);
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 22);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 2.4);
    if (this.divineFlash > 0) this.divineFlash = Math.max(0, this.divineFlash - dt * 1.4);

    if (
      !this.petHeld &&
      (this.stats.equippedWeapon || this.stats.equippedSecondaryWeapon) &&
      (this.mouseDown || this.touchFire || this.keys.has('KeyE'))
    ) {
      if (this.touchFire && !this.touchAimActive && !this.usingMouseAim) {
        this.autoAimAtNearest(185);
      }
      this.triggerShot();
    }
    if (
      this.stats.equippedSecondaryWeapon &&
      (this.mouseRightDown || this.touchIceFire || this.keys.has('KeyQ'))
    ) {
      if (this.touchIceFire && !this.touchAimActive && !this.usingMouseAim) {
        this.autoAimAtNearest(185, true);
      }
      this.triggerIceShot();
    }

    this.altarWandCooldown = Math.max(0, this.altarWandCooldown - dt);
    if (this.dirtSoundCooldown > 0) {
      this.dirtSoundCooldown = Math.max(0, this.dirtSoundCooldown - dt);
    }
    this.updatePlayer(dt);
    // Ender Dragon dirt block placement & breaking (strictly zero cooldown; hold B / X or buttons)
    if (this.hasEnderDragon()) {
      if (this.keys.has('KeyB') || this.touchPlaceBlock) {
        this.tryPlaceDirtBlock();
      }
      if (this.keys.has('KeyX') || this.touchBreakBlock) {
        this.tryBreakDirtBlock();
      }
    }
    if (this.dirtBlocks.size > 0) {
      for (const blk of this.dirtBlocks.values()) {
        if (blk.hitFlash > 0) {
          blk.hitFlash = Math.max(0, blk.hitFlash - dt);
        }
      }
    }
    for (const sz of this.map.specialZones) {
      if (this.visitedSpecialZones.has(sz.id)) continue;
      if (Math.hypot(this.px - sz.x, this.py - sz.y) < 6.5 * TILE_SIZE) {
        this.visitedSpecialZones.add(sz.id);
        this.showToast(`Zona especial: ${sz.name} · Mega Entidad`, 'warn');
      }
    }
    const altarDist = Math.hypot(
      this.px - this.map.altarZone.x,
      this.py - this.map.altarZone.y
    );
    const prevNearAltar = this.nearAltar;
    this.nearAltar = altarDist <= ALTAR_BOSS_STATS.interactRange;
    if (!this.altarVisited && altarDist < 7 * TILE_SIZE) {
      this.altarVisited = true;
      this.showToast('Zona especial: Altar de los Danuñors', 'good');
    }
    if (prevNearAltar !== this.nearAltar) {
      this.emitHud();
    }
    this.updateBullets(dt);
    this.updateLaser(dt);
    this.updateMachete(dt);
    this.updateSoulWisps(dt);
    this.updateDirector(dt);
    this.updateEntities(dt);
    if (this.phase !== 'PLAYING') return;
    this.updateAltarHazards(dt);
    if (this.phase !== 'PLAYING') return;
    this.updateBossOrbs(dt);
    if (this.phase !== 'PLAYING') return;
    this.updateDivineLight(dt);
    if (this.phase !== 'PLAYING') return;
    this.updatePets(dt);
    this.updateFireDino(dt);
    this.updateStarStand(dt);
    this.updateJojoPet(dt);
    this.updateMageDino(dt);
    this.updateSantaDino(dt);
    this.updateElectricDino(dt);
    this.updateFloppa(dt);
    this.updateAllyZombies(dt);
    this.updatePickups();
    this.updateEffects(dt);

    // Smooth camera follow with subtle flashlight look-ahead (slightly shifted on portrait touch to stay above thumb zone)
    const lookAhead = this.flashlightOn ? (this.isPortrait ? 12 : 18) : 8;
    const portraitShiftY = this.isPortrait && this.touchMode ? 22 : 0;
    const targetCamX = this.px + Math.cos(this.aimAngle) * lookAhead;
    const targetCamY = this.py + portraitShiftY + Math.sin(this.aimAngle) * lookAhead;
    const camSpeed = this.stats.sprintSpeed > 260 ? 15 : 8.5;
    const camLerp = 1 - Math.exp(-dt * camSpeed);
    this.camX += (targetCamX - this.camX) * camLerp;
    this.camY += (targetCamY - this.camY) * camLerp;

    // Heartbeat based on danger proximity
    if (this.dangerLevel > 0.25) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.audio.playHeartbeat(this.dangerLevel);
        this.heartbeatTimer = clamp(0.98 - this.dangerLevel * 0.56, 0.36, 0.98);
      }
    } else {
      this.heartbeatTimer = 0.2;
    }

    // Throttled HUD snapshot
    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number): void {
    let ix = this.getInputX();
    let iy = this.getInputY();
    const inputLen = Math.hypot(ix, iy);
    if (inputLen > 1) {
      ix /= inputLen;
      iy /= inputLen;
    }

    const isGrabbed =
      this.grabbedByGhostId !== null &&
      this.entities.some((e) => e.id === this.grabbedByGhostId && e.kind === 'ghost');
    if (this.grabbedByGhostId !== null && !isGrabbed) {
      this.releaseGhostGrab(false, false);
    }

    const wantsSprint =
      !isGrabbed &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint) &&
      inputLen > 0.15;
    const isSprinting = wantsSprint && this.stamina > 3 && this.dashTimer <= 0;

    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - this.stats.staminaDrain * dt);
    } else {
      const regenMult = this.boostTimer > 0 ? 1.85 : inputLen < 0.1 ? 1.25 : 0.85;
      this.stamina = Math.min(
        this.stats.maxStamina,
        this.stamina + this.stats.staminaRegen * regenMult * dt
      );
    }

    const boostMult = this.boostTimer > 0 ? 1.26 : 1;

    if (isGrabbed) {
      // Carried by ghost: movement is steered in updateEntities; allow tiny struggle feedback
      this.pvx = 0;
      this.pvy = 0;
      this.pAnim = inputLen > 0.1 ? this.pAnim + dt * 10 : 0;
      if (inputLen > 0.1) this.hasMoved = true;
    } else {
      if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        this.pvx = this.dashDx * this.stats.dashSpeed;
        this.pvy = this.dashDy * this.stats.dashSpeed;
        this.afterimageTimer -= dt;
        if (this.afterimageTimer <= 0) {
          this.afterimageTimer = 0.032;
          this.afterimages.push({
            x: this.px,
            y: this.py,
            dir: this.pDir,
            frame: Math.floor(this.pAnim) % 3,
            alpha: 0.55,
            color: getSkinDef(this.save.equippedSkin).trailColor,
          });
        }
      } else {
        const maxSpd = (isSprinting ? this.stats.sprintSpeed : this.stats.walkSpeed) * boostMult;
        const targetVx = ix * maxSpd;
        const targetVy = iy * maxSpd;
        const accel = inputLen > 0.1 ? 18 : 16;
        const f = 1 - Math.exp(-dt * accel);
        this.pvx += (targetVx - this.pvx) * f;
        this.pvy += (targetVy - this.pvy) * f;
      }

      const prevX = this.px;
      const prevY = this.py;
      this.moveCircleStepped(
        this.px,
        this.py,
        this.px + this.pvx * dt,
        this.py + this.pvy * dt,
        5.5,
        (nx, ny) => {
          this.px = nx;
          this.py = ny;
        }
      );

      const movedDist = Math.hypot(this.px - prevX, this.py - prevY);
    if (movedDist > 0.25) {
      this.hasMoved = true;
      this.pAnim += dt * (isSprinting ? 11 : 7);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0 && this.dashTimer <= 0) {
        const tx = Math.floor(this.px / TILE_SIZE);
        const ty = Math.floor(this.py / TILE_SIZE);
        const wet = this.map.puddleGrid[ty * this.map.width + tx] === 1;
        this.audio.playStep(wet, isSprinting);
        this.stepTimer = isSprinting ? 0.25 : 0.39;
        if (isSprinting || wet) {
          this.particles.push({
            x: this.px + (Math.random() - 0.5) * 4,
            y: this.py + 2,
            vx: (Math.random() - 0.5) * 10,
            vy: -4 - Math.random() * 6,
            life: 0.28,
            maxLife: 0.28,
            size: 1,
            color: wet ? '#8eb0a8' : '#b8a962',
          });
        }
      }
      // Subtle golden skin shimmer while sprinting
      if (
        this.save.equippedSkin === 'golden' &&
        isSprinting &&
        Math.random() < dt * 14
      ) {
        this.particles.push({
          x: this.px + (Math.random() - 0.5) * 6,
          y: this.py - 4 + (Math.random() - 0.5) * 8,
          vx: 0,
          vy: -8,
          life: 0.35,
          maxLife: 0.35,
          size: 1,
          color: '#ffe073',
        });
      }
      } else {
        this.pAnim = 0;
      }
    }

    // Aim flashlight
    if (this.touchAimActive) {
      this.aimAngle = this.touchAimAngle;
    } else if (this.usingMouseAim) {
      const worldMouseX = this.camX - this.viewW / 2 + this.mouseNormX * this.viewW;
      const worldMouseY = this.camY - this.viewH / 2 + this.mouseNormY * this.viewH;
      this.aimAngle = Math.atan2(worldMouseY - this.py, worldMouseX - this.px);
    } else if (
      inputLen > 0.15 &&
      !this.touchFire &&
      !this.touchIceFire &&
      !this.touchLaser
    ) {
      const targetAngle = Math.atan2(iy, ix);
      const diff = angleDiff(targetAngle, this.aimAngle);
      this.aimAngle += diff * (1 - Math.exp(-dt * 14));
    }

    // Facing direction (lock to aim while dragging touch aim or firing)
    const faceAim =
      this.touchAimActive ||
      this.touchFire ||
      this.touchIceFire ||
      this.flameActive ||
      ((this.mouseMiddleDown || this.touchLaser) && this.save.equippedSkin === 'cyclops');
    const fx = !faceAim && inputLen > 0.2 ? ix : Math.cos(this.aimAngle);
    const fy = !faceAim && inputLen > 0.2 ? iy : Math.sin(this.aimAngle);
    if (Math.abs(fx) > Math.abs(fy)) {
      this.pDir = fx >= 0 ? 'right' : 'left';
    } else {
      this.pDir = fy >= 0 ? 'down' : 'up';
    }

    // Reveal fog of war & check sector discovery
    const revealRadius = this.flashlightOn ? 7 + Math.floor(this.save.upgrades.radar * 0.8) : 5;
    this.revealFog(this.px, this.py, revealRadius);

    const ptx = clamp(Math.floor(this.px / TILE_SIZE), 0, this.map.width - 1);
    const pty = clamp(Math.floor(this.py / TILE_SIZE), 0, this.map.height - 1);
    const secId = SECTOR_ORDER[this.map.sectors[pty * this.map.width + ptx]];
    if (secId !== this.currentSector) {
      this.currentSector = secId;
      if (!this.discoveredSectors.has(secId)) {
        this.discoveredSectors.add(secId);
        const reward = Math.round(60 * this.stats.scoreMultiplierBonus);
        this.bonusScore += reward;
        this.addFloatingText(this.px, this.py - 18, `+${reward}`, '#ffe066');
        this.showToast(`Zona descubierta: ${SECTORS[secId].name} (+${reward})`, 'good');
      } else {
        this.showToast(SECTORS[secId].name, 'neutral');
      }
    }
  }

  private moveCircle(
    targetX: number,
    targetY: number,
    radius: number,
    commit: (nx: number, ny: number) => void,
    ignoreDirt = false
  ): void {
    let nx = targetX;
    let ny = targetY;

    const minTx = Math.floor((nx - radius) / TILE_SIZE) - 1;
    const maxTx = Math.floor((nx + radius) / TILE_SIZE) + 1;
    const minTy = Math.floor((ny - radius) / TILE_SIZE) - 1;
    const maxTy = Math.floor((ny + radius) / TILE_SIZE) + 1;

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const solid = ignoreDirt ? isWallTile(this.map, tx, ty) : this.isSolidTile(tx, ty);
        if (!solid) continue;
        const rx = tx * TILE_SIZE;
        const ry = ty * TILE_SIZE;
        const closestX = clamp(nx, rx, rx + TILE_SIZE);
        const closestY = clamp(ny, ry, ry + TILE_SIZE);
        const dx = nx - closestX;
        const dy = ny - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const overlap = radius - dist;
            nx += (dx / dist) * overlap;
            ny += (dy / dist) * overlap;
          } else {
            nx += radius;
          }
        }
      }
    }

    // Soft circle push against solid props (desks, crates, plants, cones)
    for (let i = 0; i < this.map.props.length; i++) {
      const prop = this.map.props[i];
      if (!prop.solid) continue;
      if (Math.abs(prop.x - nx) > 20 || Math.abs(prop.y - ny) > 20) continue;
      const dx = nx - prop.x;
      const dy = ny - prop.y;
      const minD = radius + prop.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const overlap = minD - dist;
        nx += (dx / dist) * overlap;
        ny += (dy / dist) * overlap;
      }
    }

    commit(nx, ny);
  }

  private moveCircleStepped(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    radius: number,
    commit: (nx: number, ny: number) => void
  ): void {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy);
    if (dist <= 4) {
      this.moveCircle(toX, toY, radius, commit);
      return;
    }
    const steps = Math.min(20, Math.ceil(dist / 4));
    const stepX = dx / steps;
    const stepY = dy / steps;
    let cx = fromX;
    let cy = fromY;
    for (let s = 0; s < steps; s++) {
      this.moveCircle(cx + stepX, cy + stepY, radius, (nx, ny) => {
        cx = nx;
        cy = ny;
      });
    }
    commit(cx, cy);
  }

  private updateBullets(dt: number): void {
    const subSteps = 3;
    const stepDt = dt / subSteps;

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.life -= dt;
      if (b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      let removed = false;
      for (let s = 0; s < subSteps; s++) {
        b.x += b.vx * stepDt;
        b.y += b.vy * stepDt;

        const btx = Math.floor(b.x / TILE_SIZE);
        const bty = Math.floor(b.y / TILE_SIZE);
        if (isWallTile(this.map, btx, bty)) {
          this.spawnBurst(b.x, b.y, b.isIce ? '#8de8fa' : b.trailColor, b.isAdmin ? 7 : 4);
          if (b.isAdmin) {
            this.spawnBurst(b.x, b.y, '#ffe066', 4);
          }
          removed = true;
          break;
        }
        if (this.hasDirtBlock(btx, bty)) {
          this.damageDirtBlock(btx, bty, Math.max(1, b.damage * (b.isAdmin ? 4 : 1)));
          if (!b.piercing) {
            this.spawnBurst(b.x, b.y, b.isIce ? '#8de8fa' : '#9c6c46', 4);
            removed = true;
            break;
          }
        }

        for (let j = this.entities.length - 1; j >= 0; j--) {
          const e = this.entities[j];
          if (b.hitEntities?.has(e)) continue;
          const def = ENTITIES[e.kind];
          const isBoss = isBossEntityKind(e.kind);
          const isSafe = e.kind === 'safe';
          const isGhost = e.kind === 'ghost';
          const ey = isBoss ? e.y - 16 : e.y - 8;
          if (Math.hypot(b.x - e.x, b.y - ey) > def.radius + (b.isAdmin ? 7 : 5)) continue;

          if (isGhost && !b.isIce) {
            this.notifyGhostImmune(e, b.x, b.y);
            this.spawnBurst(b.x, b.y, '#9bf2ea', 2);
            if (!b.hitEntities) b.hitEntities = new Set();
            b.hitEntities.add(e);
            continue;
          }

          const damaged =
            b.damage > 0 ? this.applyEntityDamage(e, b.damage, false, true) : false;
          e.hitFlash = damaged ? 0.14 : 0.08;
          if (!isSafe && b.knockback > 0) {
            const bLen = Math.max(1, Math.hypot(b.vx, b.vy));
            const kb = b.knockback * (isBoss ? 0.35 : 1);
            const kx = (b.vx / bLen) * kb;
            const ky = (b.vy / bLen) * kb;
            this.moveCircle(e.x + kx, e.y + ky, def.radius, (nx, ny) => {
              e.x = nx;
              e.y = ny;
            });
          }

          if (b.isIce && !isSafe) {
            const wasFrozen = b.deepFreeze
              ? (e.deepFreezeTimer ?? 0) > 0.15
              : e.freezeTimer > 0.15;
            const freezeSec = isBoss
              ? (b.bossFreezeDuration ?? ICE_REVOLVER.bossFreezeDuration)
              : (b.freezeDuration ?? ICE_REVOLVER.freezeDuration);
            e.freezeTimer = Math.max(e.freezeTimer, freezeSec);
            if (b.deepFreeze) {
              e.deepFreezeTimer = Math.max(e.deepFreezeTimer ?? 0, freezeSec);
              e.lungeWindup = 0;
              e.lungeTimer = 0;
              e.orbWindup = 0;
              e.altarChargeKind = 'none';
              e.altarChargeTimer = 0;
              e.jojoBarrageTimer = 0;
            }
            this.spawnBurst(b.x, b.y, b.deepFreeze ? '#c8f8ff' : '#9ef0ff', b.deepFreeze ? 11 : 9);
            if (!wasFrozen && e.hp > 0) {
              this.addFloatingText(
                e.x,
                isBoss ? e.y - 36 : e.y - 22,
                b.deepFreeze
                  ? '¡Congelado!'
                  : e.kind === 'angelDino' || isAltarBossKind(e.kind)
                    ? '¡Frenado!'
                    : isBoss
                      ? '¡Frenada!'
                      : '¡Congelado!',
                b.deepFreeze ? '#c8f8ff' : '#9ef0ff'
              );
            } else if (!damaged && isGhost && b.damage > 0) {
              this.notifyGhostImmune(e, b.x, b.y);
            }
          } else {
            this.spawnBurst(b.x, b.y, isSafe ? '#ffe066' : b.trailColor, b.isAdmin ? 8 : 6);
            if (b.isAdmin) {
              this.spawnBurst(b.x, b.y, '#ffe066', 3);
            }
          }

          if (e.hp <= 0) {
            this.handleEntityDefeated(j, e);
          } else if (!isSafe) {
            e.state = 'chase';
            e.targetTx = Math.floor(this.px / TILE_SIZE);
            e.targetTy = Math.floor(this.py / TILE_SIZE);
            e.searchTimer = 5;
          }

          if (b.piercing) {
            b.hitEntities?.add(e);
            continue;
          }

          removed = true;
          break;
        }

        if (removed) break;
      }

      if (removed) {
        this.bullets.splice(i, 1);
      }
    }
  }

  private applyEntityDamage(
    e: Entity,
    amount: number,
    fromStand = false,
    silentImmune = false
  ): boolean {
    if (e.kind === 'ghost' && !fromStand) {
      if (!silentImmune) {
        this.notifyGhostImmune(e);
      }
      return false;
    }
    e.hp -= amount;
    return true;
  }

  private notifyGhostImmune(e: Entity, impactX = e.x, impactY = e.y - 10): void {
    if ((e.immuneTextCooldown ?? 0) > 0) return;
    e.immuneTextCooldown = 1.1;
    this.spawnBurst(impactX, impactY, '#d8b8ff', 4);
    this.spawnBurst(impactX, impactY, '#9bf2ea', 3);
    this.addFloatingText(e.x, e.y - 24, 'Solo Stand', '#d8b8ff');
  }

  private handleEntityDefeated(index: number, e: Entity, fromStand = false): void {
    if (e.kind === 'ghost' && !fromStand) {
      e.hp = Math.max(1, e.hp);
      return;
    }
    if (e.kind === 'safe') {
      const reward = 10000;
      this.bonusScore += reward;
      this.spawnBurst(e.x, e.y - 10, '#ffe066', 22);
      this.spawnBurst(e.x, e.y - 10, '#f2b705', 14);
      this.spawnBurst(e.x, e.y - 10, '#cfd6de', 10);
      this.shakeMag = Math.max(this.shakeMag, 4.2);
      this.audio.playSafeOpen();
      this.vibrate(25);
      this.addFloatingText(e.x, e.y - 26, '+10.000 pts', '#ffe875');
      this.showToast('¡Caja fuerte abierta! (+10.000 pts)', 'good');
      this.entities.splice(index, 1);
      this.emitHud();
      return;
    }
    if (e.kind === 'goldenEntity') {
      this.entitiesEliminated++;
      this.soulsEarned += MOD_ENTITY_REWARD.souls;
      this.bonusScore += MOD_ENTITY_REWARD.points;
      this.spawnSoulWisps(e.x, e.y - 12, 12, true);
      this.spawnBurst(e.x, e.y - 12, '#ffe875', 26);
      this.spawnBurst(e.x, e.y - 12, '#f2b705', 16);
      this.spawnBurst(e.x, e.y - 12, '#8ef7ea', 20);
      this.spawnBurst(e.x, e.y - 12, '#ffffff', 12);
      this.shakeMag = Math.max(this.shakeMag, 5.5);
      this.audio.playSafeOpen();
      this.audio.playSoulCollect(true);
      this.vibrate(35);
      this.addFloatingText(e.x, e.y - 26, '+50.000 pts', '#ffe875');
      this.addFloatingText(e.x, e.y - 38, '+50.000 almas', '#8cf5e6');
      this.showToast('¡Entidad Dorada derrotada! (+50.000 almas · +50.000 pts)', 'good');
      this.entities.splice(index, 1);
      this.emitHud();
      return;
    }
    if (e.id === this.grabbedByGhostId) {
      this.releaseGhostGrab(false, false);
      this.addFloatingText(this.px, this.py - 22, '¡Libre!', '#b5fff8');
    }
    if (this.hasMiniV1() && this.hp < this.stats.maxHp) {
      this.hp = Math.min(this.stats.maxHp, this.hp + 1);
      this.audio.playV1BloodHeal();
      this.spawnBurst(this.px, this.py - 10, '#ef4444', 10);
      this.spawnBurst(this.px, this.py - 10, '#fbbf24', 6);
      this.addFloatingText(this.px, this.py - 24, '+1 ♥ SANGRE', '#ef4444');
      this.emitHud();
    }
    const def = ENTITIES[e.kind];
    const isAngel = e.kind === 'angelDino';
    const isMega = e.kind === 'mega';
    const isJojo = e.kind === 'dinoJojo';
    const isAltarBoss = isAltarBossKind(e.kind);
    const isBoss = isMega || isAngel || isJojo || isAltarBoss;
    const soulDrop = def.souls;
    this.entitiesEliminated++;
    if (soulDrop > 0) {
      this.soulsEarned += soulDrop;
      const wispCount = isAngel || isAltarBoss || isJojo
        ? 10
        : isMega
          ? 7
          : Math.min(4, Math.max(1, Math.round(soulDrop / 10)));
      this.spawnSoulWisps(e.x, isBoss ? e.y - 16 : e.y - 10, wispCount, isBoss);
    }
    let mageJustUnlocked = false;
    let missionSuffix = '';
    if (isBoss) {
      const mageWasUnlocked = this.save.unlockedPets.includes('dinoMage');
      this.callbacks.onBossDefeated?.();
      const mageNowUnlocked = this.save.unlockedPets.includes('dinoMage');
      if (!mageWasUnlocked && mageNowUnlocked) {
        mageJustUnlocked = true;
        this.audio.playMageSummon();
        this.spawnBurst(this.px, this.py - 12, '#c792ff', 22);
        this.spawnBurst(this.px, this.py - 12, '#ffe066', 18);
        this.spawnBurst(this.px, this.py - 12, '#7cf7ff', 14);
        this.addFloatingText(this.px, this.py - 28, '¡Danuñor Mago desbloqueado!', '#d8b4ff');
      } else if (!mageNowUnlocked) {
        const progress = Math.min(this.save.bossesDefeated, MAGE_DINO_MISSION.targetBossKills);
        missionSuffix = ` · Mago ${progress}/${MAGE_DINO_MISSION.targetBossKills}`;
      }
    }
    if (isAngel) {
      this.megaEliminated++;
      const reward = Math.round(1200 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.bossOrbs = [];
      this.spawnBurst(e.x, e.y - 16, '#ffe885', 30);
      this.spawnBurst(e.x, e.y - 16, '#ffffff', 22);
      this.spawnBurst(e.x, e.y - 16, '#86dfff', 18);
      this.spawnBurst(e.x, e.y - 16, '#8cf5e6', 14);
      this.divineFlash = 0.85;
      this.shakeMag = Math.max(this.shakeMag, 8.5);
      this.audio.playEntityDefeat(true);
      this.audio.playAngelSummon();
      this.vibrate(50);

      // Anchor the Luz divina beam on a clean unblocked tile at or right next to defeat point
      const etx = Math.floor(e.x / TILE_SIZE);
      const ety = Math.floor(e.y / TILE_SIZE);
      let lx = e.x;
      let ly = e.y;
      if (isBlockedTile(this.map, etx, ety)) {
        const safeSpot = findRandomWalkableTile(this.map, etx, ety, 1, 3);
        lx = (safeSpot.tx + 0.5) * TILE_SIZE;
        ly = (safeSpot.ty + 0.5) * TILE_SIZE;
      }
      this.divineLight = { x: lx, y: ly, age: 0 };

      this.addFloatingText(e.x, e.y - 34, `+${reward} pts`, '#fff099');
      this.addFloatingText(e.x, e.y - 45, `+${soulDrop} almas`, '#8cf5e6');
      this.showToast(
        mageJustUnlocked
          ? '¡Danuñor Ángel derrotado y Danuñor Mago desbloqueado! Entra en la luz divina'
          : `¡Danuñor Ángel derrotado! Entra en la luz divina${missionSuffix}`,
        'good'
      );
      this.activeBoss = null;
      this.entities.splice(index, 1);
      this.emitHud();
      return;
    }
    if (isAltarBoss) {
      const altarId = e.kind as AltarBossId;
      const meta = ALTAR_BOSS_META[altarId];
      this.megaEliminated++;
      const reward = Math.round(meta.rewardPoints * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.bossStrikes = this.bossStrikes.filter((s) => s.bossId !== e.id);
      this.bossBeams = this.bossBeams.filter((b) => b.bossId !== e.id);

      const hadWand = this.save.hasAltarWand;
      this.callbacks.onAltarBossDefeated?.(altarId);
      const justGotWand = !hadWand && this.save.hasAltarWand;

      this.spawnBurst(e.x, e.y - 16, def.color, 30);
      this.spawnBurst(e.x, e.y - 16, meta.accent, 24);
      this.spawnBurst(e.x, e.y - 16, '#ffe875', 20);
      this.spawnBurst(e.x, e.y - 16, '#8cf5e6', 14);
      this.shakeMag = Math.max(this.shakeMag, 9);
      this.audio.playEntityDefeat(true);
      this.vibrate(55);

      this.addFloatingText(e.x, e.y - 34, `+${formatPoints(reward)} pts`, '#fff099');
      this.addFloatingText(e.x, e.y - 45, `+${formatPoints(soulDrop)} almas`, '#8cf5e6');

      if (justGotWand) {
        this.divineFlash = 0.85;
        this.audio.playBlessingClaim();
        this.audio.playAngelSummon();
        this.spawnBurst(this.px, this.py - 12, '#ffe875', 26);
        this.spawnBurst(this.px, this.py - 12, '#8ef7ea', 20);
        this.addFloatingText(this.px, this.py - 30, '¡Varita del Altar obtenida!', '#ffe875');
        this.showToast(
          '¡Venciste a los 4 Danuñors! Conseguiste la Varita del Altar [V] (invoca zombies ×1, ×2, ×4...)',
          'good'
        );
      } else {
        const cleared = this.save.defeatedAltarBosses.length;
        const altarProgress =
          cleared < ALTAR_BOSS_ORDER.length
            ? ` · Altar ${cleared}/${ALTAR_BOSS_ORDER.length}`
            : '';
        this.showToast(
          mageJustUnlocked
            ? `¡${meta.title} derrotado y Danuñor Mago desbloqueado!${altarProgress}`
            : `¡${meta.title} derrotado! (+${formatPoints(reward)} pts · +${formatPoints(soulDrop)} almas${altarProgress}${missionSuffix})`,
          'good'
        );
      }
      this.activeBoss = null;
      this.entities.splice(index, 1);
      this.emitHud();
      return;
    }
    if (isJojo) {
      this.megaEliminated++;
      const reward = Math.round(650 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(e.x, e.y - 16, '#7c3aed', 28);
      this.spawnBurst(e.x, e.y - 16, '#facc15', 22);
      this.spawnBurst(e.x, e.y - 16, '#c084fc', 16);
      this.spawnBurst(e.x, e.y - 16, '#8cf5e6', 14);
      if (e.zoneId) {
        this.megaRespawnTimers.set(e.zoneId, 45);
      }
      const jojoWasUnlocked = this.save.unlockedPets.includes('dinoJojoPet');
      this.callbacks.onJojoBossDefeated?.();
      const jojoNowUnlocked = this.save.unlockedPets.includes('dinoJojoPet');
      const jojoJustUnlocked = !jojoWasUnlocked && jojoNowUnlocked;
      const jojoProgress = Math.min(this.save.jojoBossesDefeated, JOJO_DINO_MISSION.targetJojoKills);
      this.shakeMag = Math.max(this.shakeMag, 8.5);
      this.audio.playEntityDefeat(true);
      this.audio.playJojoStandWarp();
      this.vibrate(50);
      this.addFloatingText(e.x, e.y - 34, `+${formatPoints(reward)} pts`, '#facc15');
      this.addFloatingText(e.x, e.y - 45, `+${formatPoints(soulDrop)} almas`, '#8cf5e6');
      if (jojoJustUnlocked) {
        this.audio.playStandSummon();
        this.spawnBurst(this.px, this.py - 12, '#7c3aed', 24);
        this.spawnBurst(this.px, this.py - 12, '#facc15', 20);
        this.spawnBurst(this.px, this.py - 12, '#c084fc', 16);
        this.addFloatingText(this.px, this.py - 28, "¡Danuñor de JoJo's desbloqueado!", '#facc15');
        this.showToast(
          "¡Misión completada! Desbloqueaste la mascota Danuñor de JoJo's (Tienda de almas)",
          'good'
        );
      } else {
        const jojoSuffix = !jojoNowUnlocked
          ? ` · JoJo ${jojoProgress}/${JOJO_DINO_MISSION.targetJojoKills}`
          : '';
        this.showToast(
          mageJustUnlocked
            ? `¡Danuñor de JoJo's derrotado y Danuñor Mago desbloqueado!${jojoSuffix}`
            : `¡Danuñor de JoJo's derrotado! (+${formatPoints(reward)} pts · +${formatPoints(soulDrop)} almas${jojoSuffix}${missionSuffix})`,
          'good'
        );
      }
      this.activeBoss = null;
      this.entities.splice(index, 1);
      this.emitHud();
      return;
    }
    if (isMega) {
      this.megaEliminated++;
      const reward = Math.round(450 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(e.x, e.y - 16, '#c92a2a', 24);
      this.spawnBurst(e.x, e.y - 16, '#ffcf54', 12);
      if (soulDrop > 0) {
        this.spawnBurst(e.x, e.y - 16, '#8cf5e6', 14);
      }
      const etx = Math.floor(e.x / TILE_SIZE);
      const ety = Math.floor(e.y / TILE_SIZE);
      const drops: PickupKind[] = ['tape', 'almond'];
      const offsets = [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
      ];
      let dropIdx = 0;
      for (const [odx, ody] of offsets) {
        if (dropIdx >= drops.length) break;
        const dtx = etx + odx;
        const dty = ety + ody;
        if (
          !isBlockedTile(this.map, dtx, dty) &&
          !this.pickups.some((p) => p.tx === dtx && p.ty === dty)
        ) {
          this.addPickup(drops[dropIdx++], dtx, dty);
        }
      }
      if (e.zoneId) {
        this.megaRespawnTimers.set(e.zoneId, 45);
      }
      this.shakeMag = Math.max(this.shakeMag, 7);
      this.audio.playEntityDefeat(true);
      this.addFloatingText(e.x, e.y - 34, `+${reward} pts`, '#ffe066');
      if (soulDrop > 0) {
        this.addFloatingText(e.x, e.y - 44, `+${soulDrop} almas`, '#8cf5e6');
      }
      const megaBaseToast =
        soulDrop > 0
          ? `¡Mega Entidad eliminada! (+${reward} pts · +${soulDrop} almas)`
          : `¡Mega Entidad eliminada! (+${reward} pts)`;
      this.showToast(
        mageJustUnlocked
          ? '¡Misión completada! Desbloqueaste a Danuñor Mago (Tienda de almas)'
          : `${megaBaseToast}${missionSuffix}`,
        'good'
      );
      this.activeBoss = null;
      this.entities.splice(index, 1);
      this.emitHud();
    } else {
      this.respawnDelay = Math.max(this.respawnDelay, 0.55);
      const reward = Math.round(45 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(e.x, e.y - 8, def.color, 14);
      if (soulDrop > 0) {
        this.spawnBurst(e.x, e.y - 10, '#8cf5e6', 5);
      }
      this.shakeMag = Math.max(this.shakeMag, 3.0);
      this.audio.playEntityDefeat(false);
      this.addFloatingText(e.x, e.y - 20, `+${reward} pts`, '#ffe066');
      if (soulDrop > 0) {
        this.addFloatingText(e.x, e.y - 30, `+${soulDrop} almas`, '#8cf5e6');
      }
      this.entities.splice(index, 1);
    }
  }

  private spawnSoulWisps(x: number, y: number, count: number, isBoss: boolean): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const spd = (isBoss ? 52 : 34) + Math.random() * 26;
      this.soulWisps.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 12,
        age: 0,
        isBoss,
      });
    }
  }

  private updateSoulWisps(dt: number): void {
    const tx = this.px;
    const ty = this.py - 8;
    for (let i = this.soulWisps.length - 1; i >= 0; i--) {
      const w = this.soulWisps[i];
      w.age += dt;
      const dx = tx - w.x;
      const dy = ty - w.y;
      const dist = Math.hypot(dx, dy);

      if (w.age < 0.2) {
        const drag = Math.exp(-dt * 4.5);
        w.vx *= drag;
        w.vy *= drag;
      } else if (dist > 0.5) {
        const pull = 360 + Math.min(480, w.age * 420);
        w.vx += (dx / dist) * pull * dt;
        w.vy += (dy / dist) * pull * dt;
        const spd = Math.hypot(w.vx, w.vy);
        const maxSpd = Math.max(260 + w.age * 160, this.stats.sprintSpeed * 1.55);
        if (spd > maxSpd) {
          w.vx = (w.vx / spd) * maxSpd;
          w.vy = (w.vy / spd) * maxSpd;
        }
      }

      w.x += w.vx * dt;
      w.y += w.vy * dt;

      if ((w.age > 0.16 && dist <= 10) || w.age > 2.0) {
        this.spawnBurst(w.x, w.y, '#9cf7eb', 3);
        if (this.soulSoundCooldown <= 0) {
          this.audio.playSoulCollect(w.isBoss);
          this.soulSoundCooldown = 0.09;
        }
        this.soulWisps.splice(i, 1);
      }
    }
  }

  private hitEntityWithMachete(
    index: number,
    e: Entity,
    damage: number,
    pushDirX: number,
    pushDirY: number,
    knockback: number,
    impactX: number,
    impactY: number
  ): void {
    const def = ENTITIES[e.kind];
    const isBoss = isBossEntityKind(e.kind);
    const isSafe = e.kind === 'safe';
    if (e.kind === 'ghost') {
      this.notifyGhostImmune(e, impactX, impactY);
      if (knockback > 0) {
        const kb = knockback * 0.45;
        this.moveCircle(e.x + pushDirX * kb, e.y + pushDirY * kb, def.radius, (nx, ny) => {
          e.x = nx;
          e.y = ny;
        });
      }
      this.spawnBurst(impactX, impactY, '#9bf2ea', 5);
      return;
    }
    const isChristmas = this.stats.hasChristmasMachete;
    this.applyEntityDamage(e, damage * this.stats.damageMultiplier, false);
    e.hitFlash = 0.14;
    if (!isSafe && knockback > 0) {
      const kb = knockback * (isBoss ? 0.32 : 1);
      this.moveCircle(e.x + pushDirX * kb, e.y + pushDirY * kb, def.radius, (nx, ny) => {
        e.x = nx;
        e.y = ny;
      });
    }
    if (isChristmas && !isSafe) {
      const freezeSec = isBoss
        ? CHRISTMAS_MACHETE.bossFreezeDuration
        : CHRISTMAS_MACHETE.freezeDuration;
      e.freezeTimer = Math.max(e.freezeTimer, freezeSec);
      this.spawnBurst(impactX, impactY, '#dc2626', 5);
      this.spawnBurst(impactX, impactY, '#22c55e', 4);
      this.spawnBurst(impactX, impactY, '#e0fbff', 5);
    } else {
      this.spawnBurst(impactX, impactY, isSafe ? '#fff099' : '#f5c83b', 7);
      this.spawnBurst(impactX, impactY, '#fff8c4', 3);
    }
    if (e.hp <= 0) {
      this.handleEntityDefeated(index, e);
    } else if (!isSafe) {
      e.state = 'chase';
      e.targetTx = Math.floor(this.px / TILE_SIZE);
      e.targetTy = Math.floor(this.py / TILE_SIZE);
      e.searchTimer = 5;
    }
  }

  private updateMachete(dt: number): void {
    const isChristmas = this.stats.hasChristmasMachete;
    const machete = isChristmas ? CHRISTMAS_MACHETE : GOLDEN_MACHETE;

    if (this.macheteSlash) {
      this.macheteSlash.timer -= dt;
      if (this.macheteSlash.timer <= 0) {
        this.macheteSlash = null;
      }
    }

    if (this.macheteFlight) {
      const f = this.macheteFlight;
      f.spin += dt * (isChristmas ? 28 : 24);

      for (let i = f.trail.length - 1; i >= 0; i--) {
        f.trail[i].alpha -= dt * 7.5;
        if (f.trail[i].alpha <= 0) f.trail.splice(i, 1);
      }
      f.trail.push({ x: f.x, y: f.y, alpha: 0.85 });
      if (f.trail.length > 10) f.trail.shift();

      if (Math.random() < dt * (isChristmas ? 36 : 28)) {
        this.particles.push({
          x: f.x + (Math.random() - 0.5) * 6,
          y: f.y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 18,
          vy: (Math.random() - 0.5) * 18,
          life: 0.22,
          maxLife: 0.22,
          size: 1,
          color: isChristmas
            ? Math.random() < 0.35
              ? '#dc2626'
              : Math.random() < 0.7
                ? '#22c55e'
                : '#e0fbff'
            : Math.random() < 0.45
              ? '#fff8c4'
              : '#f2c12e',
        });
      }

      const steps = 3;
      const stepDt = dt / steps;
      let caught = false;

      for (let s = 0; s < steps; s++) {
        let moveDx = f.dirX;
        let moveDy = f.dirY;

        if (f.phase === 'out') {
          const stepDist = machete.boomerangSpeed * stepDt;
          const nx = f.x + f.dirX * stepDist;
          const ny = f.y + f.dirY * stepDist;
          const mtx = Math.floor(nx / TILE_SIZE);
          const mty = Math.floor((ny + 3) / TILE_SIZE);
          if (isWallTile(this.map, mtx, mty)) {
            this.spawnBurst(f.x, f.y, isChristmas ? '#e0fbff' : '#ffe57f', 7);
            this.audio.playMacheteHit(true);
            f.phase = 'return';
            f.hitIds.clear();
          } else if (this.hasDirtBlock(mtx, mty)) {
            const broke = this.damageDirtBlock(mtx, mty, isChristmas ? 4 : 2);
            if (!broke) {
              this.spawnBurst(f.x, f.y, isChristmas ? '#e0fbff' : '#ffe57f', 5);
              f.phase = 'return';
              f.hitIds.clear();
            } else {
              f.x = nx;
              f.y = ny;
              f.traveled += stepDist;
            }
          } else {
            f.x = nx;
            f.y = ny;
            f.traveled += stepDist;
            if (f.traveled >= machete.boomerangRange) {
              f.phase = 'return';
              f.hitIds.clear();
            }
          }
        } else {
          f.returnTime += stepDt;
          const targetX = this.px;
          const targetY = this.py - 7;
          const dx = targetX - f.x;
          const dy = targetY - f.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= 12 || f.returnTime > 3.5) {
            caught = true;
            break;
          }
          moveDx = dx / dist;
          moveDy = dy / dist;
          const returnSpd = Math.max(
            machete.boomerangReturnSpeed,
            this.stats.sprintSpeed * 1.45 + 60
          );
          const stepDist = Math.min(dist, returnSpd * stepDt);
          f.x += moveDx * stepDist;
          f.y += moveDy * stepDist;
        }

        // Pierce through entities: outgoing + returning hit
        for (let j = this.entities.length - 1; j >= 0; j--) {
          const e = this.entities[j];
          if (f.hitIds.has(e.id)) continue;
          const def = ENTITIES[e.kind];
          const ey = isBossEntityKind(e.kind) ? e.y - 16 : e.y - 8;
          if (Math.hypot(f.x - e.x, f.y - ey) > def.radius + machete.boomerangHitRadius) {
            continue;
          }
          f.hitIds.add(e.id);
          this.audio.playMacheteHit(e.kind === 'safe');
          this.hitEntityWithMachete(
            j,
            e,
            machete.boomerangDamage,
            moveDx,
            moveDy,
            f.phase === 'out' ? (isChristmas ? 14 : 10) : isChristmas ? 10 : 7,
            f.x,
            f.y
          );
        }
      }

      if (caught) {
        this.spawnBurst(this.px, this.py - 7, isChristmas ? '#e0fbff' : '#fff3a8', 4);
        this.macheteFlight = null;
        this.macheteCooldown = machete.boomerangCooldown;
        this.vibrate(6);
        this.emitHud();
      }
      return;
    }

    // Attack 2: automatic close-range slash when a hostile entity approaches
    if (!this.stats.hasGoldenMachete || this.macheteAutoCooldown > 0) return;

    let nearest: Entity | null = null;
    let nearestDist = Infinity;
    for (const e of this.entities) {
      if (e.kind === 'safe') continue;
      const def = ENTITIES[e.kind];
      const dist = Math.hypot(e.x - this.px, e.y - this.py);
      if (dist > machete.autoRange + def.radius) continue;
      if (!hasLineOfSight(this.map, this.px, this.py, e.x, e.y)) continue;
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = e;
      }
    }

    if (!nearest) return;

    const slashAngle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
    this.macheteAutoCooldown = machete.autoCooldown;
    this.macheteSwingSign = this.macheteSwingSign === 1 ? -1 : 1;
    this.macheteSlash = {
      angle: slashAngle,
      timer: 0.2,
      duration: 0.2,
      sign: this.macheteSwingSign,
    };

    for (let j = this.entities.length - 1; j >= 0; j--) {
      const e = this.entities[j];
      if (e.kind === 'safe') continue;
      const def = ENTITIES[e.kind];
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist > machete.autoRange + def.radius + 4) continue;
      const angToE = Math.atan2(dy, dx);
      if (Math.abs(angleDiff(angToE, slashAngle)) > machete.autoArcHalf) continue;
      if (!hasLineOfSight(this.map, this.px, this.py, e.x, e.y)) continue;
      const len = Math.max(1, dist);
      this.hitEntityWithMachete(
        j,
        e,
        machete.autoDamage,
        dx / len,
        dy / len,
        machete.autoKnockback,
        e.x,
        isBossEntityKind(e.kind) ? e.y - 14 : e.y - 8
      );
    }

    this.shakeMag = Math.max(this.shakeMag, isChristmas ? 2.1 : 1.6);
    this.audio.playMacheteSlash();
    this.vibrate(10);
  }

  private updateLaser(dt: number): void {
    const canFire =
      this.phase === 'PLAYING' &&
      this.save.equippedSkin === 'cyclops' &&
      (this.mouseMiddleDown || this.touchLaser);

    if (!canFire) {
      if (this.laserActive) {
        this.laserActive = false;
        this.audio.setLaser(false, 0);
      }
      return;
    }

    const angle = this.aimAngle;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    // Cast wall ray from player body so hugging a north wall does not clip the visor origin
    const rayY = this.py - 4;
    let dist = LASER_MAX_RANGE;
    let hitWall = false;
    let hitDirtTx = -1;
    let hitDirtTy = -1;
    for (let d = 4; d <= LASER_MAX_RANGE; d += 3) {
      const rx = this.px + ca * d;
      const ry = rayY + sa * d;
      const rtx = Math.floor(rx / TILE_SIZE);
      const rty = Math.floor(ry / TILE_SIZE);
      if (isWallTile(this.map, rtx, rty)) {
        dist = d;
        hitWall = true;
        break;
      }
      if (this.hasDirtBlock(rtx, rty)) {
        dist = d;
        hitWall = true;
        hitDirtTx = rtx;
        hitDirtTy = rty;
        break;
      }
    }

    const sx = this.px + ca * 4;
    const sy = this.py - 12 + sa * 2;
    const beamLen = Math.max(0, dist - 4);
    const ex = sx + ca * beamLen;
    const ey = sy + sa * beamLen;

    this.laserActive = true;
    this.laserStartX = sx;
    this.laserStartY = sy;
    this.laserEndX = ex;
    this.laserEndY = ey;
    this.laserAngle = angle;
    this.laserHitWall = hitWall;

    const widthRatio =
      (this.laserWidth - LASER_MIN_WIDTH) / (LASER_MAX_WIDTH - LASER_MIN_WIDTH);
    this.audio.setLaser(true, widthRatio);
    this.shakeMag = Math.max(this.shakeMag, 0.7 + widthRatio * 2.1);

    if (hitWall && Math.random() < dt * 45) {
      this.spawnBurst(ex, ey, Math.random() < 0.4 ? '#ff9e96' : '#e62222', 2);
    }

    const segDx = ex - sx;
    const segDy = ey - sy;
    const segLenSq = Math.max(0.0001, segDx * segDx + segDy * segDy);
    const halfW = this.laserWidth * 0.5;
    const dmg = LASER_DPS * dt * this.stats.damageMultiplier;
    if (hitDirtTx >= 0) {
      this.damageDirtBlock(hitDirtTx, hitDirtTy, dmg);
    }

    for (let j = this.entities.length - 1; j >= 0; j--) {
      const e = this.entities[j];
      const def = ENTITIES[e.kind];
      const isBoss = isBossEntityKind(e.kind);
      const isSafe = e.kind === 'safe';
      const bodyY = isBoss ? e.y - 16 : e.y - 8;
      const t = clamp(((e.x - sx) * segDx + (bodyY - sy) * segDy) / segLenSq, 0, 1);
      const cx = sx + segDx * t;
      const cy = sy + segDy * t;
      if (Math.hypot(e.x - cx, bodyY - cy) > def.radius + halfW) continue;

      if (
        !hasLineOfSight(this.map, this.px, this.py, e.x, e.y) &&
        !hasLineOfSight(this.map, cx, cy, e.x, e.y)
      ) {
        continue;
      }

      if (e.kind === 'ghost') {
        this.notifyGhostImmune(e, e.x, bodyY);
        if (Math.random() < dt * 16) {
          this.spawnBurst(e.x, bodyY, '#9bf2ea', 2);
        }
        continue;
      }

      this.applyEntityDamage(e, dmg, false);
      e.hitFlash = 0.08;
      if (!isSafe) {
        const push = 32 * dt * (isBoss ? 0.25 : 1);
        this.moveCircle(e.x + ca * push, e.y + sa * push, def.radius, (nx, ny) => {
          e.x = nx;
          e.y = ny;
        });
      }
      if (Math.random() < dt * 32) {
        this.spawnBurst(e.x, bodyY, isSafe ? '#ffe066' : '#ff6b61', 2);
      }

      if (e.hp <= 0) {
        this.handleEntityDefeated(j, e);
      } else if (!isSafe) {
        e.state = 'chase';
        e.targetTx = Math.floor(this.px / TILE_SIZE);
        e.targetTy = Math.floor(this.py / TILE_SIZE);
        e.searchTimer = 5;
      }
    }
  }

  private updateDirector(dt: number): void {
    // Desired regular entity count scales aggressively with survival time (excludes Mega bosses & safes)
    let desired = 8;
    if (this.elapsed >= 10) desired = 12;
    if (this.elapsed >= 25) desired = 17;
    if (this.elapsed >= 45) desired = 22;
    if (this.elapsed >= 70) desired = Math.min(36, 24 + Math.floor((this.elapsed - 70) / 14));

    let regularCount = 0;
    let ghostCount = 0;
    for (let i = 0; i < this.entities.length; i++) {
      const k = this.entities[i].kind;
      if (
        k !== 'mega' &&
        k !== 'angelDino' &&
        k !== 'safe' &&
        k !== 'goldenEntity' &&
        k !== 'dinoZombie' &&
        !isAltarBossKind(k)
      ) {
        regularCount++;
      }
      if (k === 'ghost') ghostCount++;
    }

    if (regularCount < desired && this.respawnDelay <= 0) {
      const pool: EntityKind[] = ['bacteria'];
      if (this.elapsed >= ENTITIES.smiler.unlockTime) pool.push('smiler');
      if (this.elapsed >= ENTITIES.ghost.unlockTime && ghostCount < GHOST_STATS.maxActive) {
        pool.push('ghost');
      }
      if (this.elapsed >= ENTITIES.hound.unlockTime) pool.push('hound');
      if (this.elapsed >= ENTITIES.partygoer.unlockTime) pool.push('partygoer');

      // Prefer introducing newly unlocked entity types first
      const unseen = pool.filter((k) => !this.seenEntityKinds.has(k));
      const chosen =
        unseen.length > 0
          ? unseen[0]
          : pool[Math.floor(Math.random() * pool.length)];

      this.spawnEntity(chosen, 14, 24);
      this.respawnDelay = 0.35;
      if (unseen.length > 0) {
        this.seenEntityKinds.add(chosen);
        this.showToast(`Nueva entidad cerca: ${ENTITIES[chosen].name}`, 'warn');
      }
    }

    // Respawn defeated Mega Entidades once cooldown expires and player is far away
    if (this.megaRespawnTimers.size > 0) {
      const ptx = Math.floor(this.px / TILE_SIZE);
      const pty = Math.floor(this.py / TILE_SIZE);
      for (const [zoneId, remaining] of this.megaRespawnTimers) {
        const next = remaining - dt;
        if (next <= 0) {
          const szIdx = this.map.specialZones.findIndex((z) => z.id === zoneId);
          const sz = szIdx >= 0 ? this.map.specialZones[szIdx] : undefined;
          if (sz && Math.hypot(ptx - sz.tx, pty - sz.ty) >= 24) {
            if (szIdx % 2 === 1) {
              this.spawnMegaEntity(sz.id, sz.tx, sz.ty);
            } else {
              this.spawnSpecificBossEntity('dinoJojo', sz.tx, sz.ty, sz.id);
            }
            this.megaRespawnTimers.delete(zoneId);
          } else {
            this.megaRespawnTimers.set(zoneId, 0);
          }
        } else {
          this.megaRespawnTimers.set(zoneId, next);
        }
      }
    }

    // Periodic bonus Signal Terminal objective to encourage exploring the giant map
    if (!this.hasBeacon) {
      this.beaconTimer -= dt;
      if (this.beaconTimer <= 0) {
        const ptx = Math.floor(this.px / TILE_SIZE);
        const pty = Math.floor(this.py / TILE_SIZE);
        const spot = findRandomWalkableTile(this.map, ptx, pty, 18, 30);
        this.addPickup('beacon', spot.tx, spot.ty);
        this.hasBeacon = true;
        this.beaconTimer = 42;
        this.showToast('Señal detectada en el minimapa (+150 pts)', 'good');
      }
    }

    // Spawn 5 fresh random totems after returning from Heaven so players can claim remaining blessings
    if (this.totemRespawnTimer > 0) {
      this.totemRespawnTimer -= dt;
      if (this.totemRespawnTimer <= 0) {
        this.totemRespawnTimer = 0;
        this.totemsCollected = 0;
        this.spawnInitialTotems();
        this.showToast('¡5 nuevos tótems aparecieron en el laberinto!', 'good');
      }
    }
  }

  private updateEntities(dt: number): void {
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);
    const playerSpeed = Math.hypot(this.pvx, this.pvy);
    const isSprinting = playerSpeed > this.stats.walkSpeed * 1.12;
    const speedScale = 1 + Math.min(0.28, this.elapsed / 1800);

    let maxDanger = 0;
    let closestBoss: Entity | null = null;
    let closestBossDist = 250;
    let angelBoss: Entity | null = null;
    let altarBoss: Entity | null = null;

    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      const def = ENTITIES[e.kind];
      const isMega = e.kind === 'mega';
      const isAngel = e.kind === 'angelDino';
      const isAltarBoss = isAltarBossKind(e.kind);
      const isBoss = isMega || isAngel || isAltarBoss;
      const isGolden = e.kind === 'goldenEntity';
      if (e.kind === 'safe') {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (Math.hypot(this.px - e.x, this.py - e.y) < def.radius + 9) {
          this.handleEntityDefeated(i, e);
          i--;
        }
        continue;
      }

      if (e.alertCooldown > 0) e.alertCooldown -= dt;
      if (e.alertPopup > 0) e.alertPopup -= dt;
      if (e.stunTimer > 0) e.stunTimer -= dt;
      if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);
      if ((e.deepFreezeTimer ?? 0) > 0) {
        e.deepFreezeTimer = Math.max(0, (e.deepFreezeTimer ?? 0) - dt);
      }
      if (e.recoilSoundCooldown > 0) e.recoilSoundCooldown -= dt;
      if (e.lungeCooldown > 0) e.lungeCooldown -= dt;
      if ((e.grabCooldown ?? 0) > 0) e.grabCooldown = Math.max(0, (e.grabCooldown ?? 0) - dt);
      if ((e.immuneTextCooldown ?? 0) > 0) {
        e.immuneTextCooldown = Math.max(0, (e.immuneTextCooldown ?? 0) - dt);
      }
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.orbCooldown !== undefined && e.orbCooldown > 0) {
        e.orbCooldown = Math.max(0, e.orbCooldown - dt);
      }
      if (e.altarCooldown !== undefined && e.altarCooldown > 0) {
        e.altarCooldown = Math.max(0, e.altarCooldown - dt);
      }
      if (e.dizzyTimer !== undefined && e.dizzyTimer > 0) {
        e.dizzyTimer = Math.max(0, e.dizzyTimer - dt);
      }

      // Tick elemental damage-over-time effects applied by Danuñor Mago (fire, poison, electricity)
      const fxY = isBoss ? e.y - 16 : e.y - 9;
      let statusKilled = false;
      if ((e.burnTimer ?? 0) > 0) {
        e.burnTimer = Math.max(0, (e.burnTimer ?? 0) - dt);
        if (Math.random() < dt * (isBoss ? 14 : 9)) {
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * (isBoss ? 20 : 10),
            y: fxY + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 12,
            vy: -16 - Math.random() * 16,
            life: 0.3,
            maxLife: 0.3,
            size: Math.random() < 0.45 ? 2 : 1,
            color: Math.random() < 0.5 ? '#ff7b1a' : '#ffe066',
          });
        }
        e.burnTick = (e.burnTick ?? MAGE_DINO_STATS.burnTickInterval) - dt;
        if (e.burnTick <= 0) {
          e.burnTick += MAGE_DINO_STATS.burnTickInterval;
          if (
            this.applyEntityDamage(
              e,
              MAGE_DINO_STATS.burnTickDamage * this.stats.damageMultiplier,
              false,
              true
            )
          ) {
            e.hitFlash = Math.max(e.hitFlash, 0.08);
            this.spawnBurst(e.x, fxY, '#ff7b1a', 3);
            if (e.hp <= 0) statusKilled = true;
          }
        }
      }
      if (!statusKilled && (e.poisonTimer ?? 0) > 0) {
        e.poisonTimer = Math.max(0, (e.poisonTimer ?? 0) - dt);
        if (Math.random() < dt * (isBoss ? 11 : 7)) {
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * (isBoss ? 18 : 10),
            y: fxY + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 8,
            vy: -10 - Math.random() * 10,
            life: 0.38,
            maxLife: 0.38,
            size: Math.random() < 0.5 ? 2 : 1,
            color: Math.random() < 0.6 ? '#5ce668' : '#c9ff9e',
          });
        }
        e.poisonTick = (e.poisonTick ?? MAGE_DINO_STATS.poisonTickInterval) - dt;
        if (e.poisonTick <= 0) {
          e.poisonTick += MAGE_DINO_STATS.poisonTickInterval;
          if (
            this.applyEntityDamage(
              e,
              MAGE_DINO_STATS.poisonTickDamage * this.stats.damageMultiplier,
              false,
              true
            )
          ) {
            this.spawnBurst(e.x, fxY, '#5ce668', 3);
            if (e.hp <= 0) statusKilled = true;
          }
        }
      }
      if (!statusKilled && (e.shockTimer ?? 0) > 0) {
        e.shockTimer = Math.max(0, (e.shockTimer ?? 0) - dt);
        if (Math.random() < dt * (isBoss ? 18 : 12)) {
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * (isBoss ? 22 : 12),
            y: fxY + (Math.random() - 0.5) * 12,
            vx: (Math.random() - 0.5) * 44,
            vy: (Math.random() - 0.5) * 44,
            life: 0.16,
            maxLife: 0.16,
            size: 1,
            color: Math.random() < 0.55 ? '#7cf7ff' : '#fff066',
          });
        }
        e.shockTick = (e.shockTick ?? MAGE_DINO_STATS.shockTickInterval) - dt;
        if (e.shockTick <= 0) {
          e.shockTick += MAGE_DINO_STATS.shockTickInterval;
          if (
            this.applyEntityDamage(
              e,
              MAGE_DINO_STATS.shockTickDamage * this.stats.damageMultiplier,
              false,
              true
            )
          ) {
            e.hitFlash = Math.max(e.hitFlash, 0.09);
            if (e.hp <= 0) statusKilled = true;
          }
          e.stunTimer = Math.max(e.stunTimer, isBoss ? 0.08 : 0.16);
          this.spawnBurst(e.x, fxY, '#7cf7ff', 4);
        }
      }
      if (statusKilled) {
        this.handleEntityDefeated(i, e);
        i--;
        continue;
      }

      const dxToP = this.px - e.x;
      const dyToP = this.py - e.y;
      const dist = Math.hypot(dxToP, dyToP);
      const distTiles = dist / TILE_SIZE;

      const megaLeashedOut =
        isMega &&
        e.homeTx !== undefined &&
        e.homeTy !== undefined &&
        Math.hypot(ptx - e.homeTx, pty - e.homeTy) > 22;

      const isGhost = e.kind === 'ghost';
      const isCarryingPlayer = isGhost && this.grabbedByGhostId === e.id;
      const carryTarget = isCarryingPlayer ? this.findNearestHostileForGhost(e) : null;

      const los =
        !isCarryingPlayer &&
        !megaLeashedOut &&
        dist < def.detectRange * 1.25 &&
        hasLineOfSight(this.map, e.x, e.y, this.px, this.py);

      if (isAngel) {
        angelBoss = e;
        if (Math.abs(dxToP) > 2) {
          e.facing = dxToP >= 0 ? 1 : -1;
        }
        // Subtle descending golden feathers while hovering
        if (Math.random() < dt * (e.lungeTimer > 0 ? 22 : 5)) {
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * 26,
            y: e.y - 16 + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 12,
            vy: 8 + Math.random() * 12,
            life: 0.45,
            maxLife: 0.45,
            size: Math.random() < 0.5 ? 1 : 2,
            color: Math.random() < 0.5 ? '#ffffff' : '#ffe885',
          });
        }
        // If player dashes very far away, descend closer while preserving HP
        if (distTiles > 34) {
          const spot = findRandomWalkableTile(this.map, ptx, pty, 14, 20);
          e.x = (spot.tx + 0.5) * TILE_SIZE;
          e.y = (spot.ty + 0.5) * TILE_SIZE;
          e.nextStepX = e.x;
          e.nextStepY = e.y;
          e.pathTimer = 0;
          e.orbWindup = 0;
          e.lungeWindup = 0;
          e.lungeTimer = 0;
          this.spawnBurst(e.x, e.y - 16, '#ffe885', 14);
          continue;
        }
      } else if (e.kind === 'dinoJojo') {
        closestBoss = e;
        if (Math.abs(dxToP) > 2) {
          e.facing = dxToP >= 0 ? 1 : -1;
        }

        // Enemy Stand Barrage timer & cooldown (blocked when deep-frozen solid)
        const jojoFrozenSolid = (e.deepFreezeTimer ?? 0) > 0;
        if (!jojoFrozenSolid) {
          e.jojoBarrageCooldown = Math.max(0, (e.jojoBarrageCooldown ?? 0) - dt);
          e.jojoBarrageTimer = Math.max(0, (e.jojoBarrageTimer ?? 0) - dt);
          e.jojoWarpCooldown = Math.max(0, (e.jojoWarpCooldown ?? 0) - dt);

          // Time-Skip Warp Rush: every ~6.5s, warp closer with purple/gold ripple
          if (e.jojoWarpCooldown <= 0 && dist > 140 && dist < 320 && los) {
            e.jojoWarpCooldown = 6.8;
            const warpSpot = findRandomWalkableTile(this.map, ptx, pty, 3, 7);
            e.x = (warpSpot.tx + 0.5) * TILE_SIZE;
            e.y = (warpSpot.ty + 0.5) * TILE_SIZE;
            e.nextStepX = e.x;
            e.nextStepY = e.y;
            e.pathTimer = 0;
            this.audio.playJojoStandWarp();
            this.spawnBurst(e.x, e.y - 16, '#7c3aed', 16);
            this.spawnBurst(e.x, e.y - 16, '#fbbf24', 10);
            this.shakeMag = Math.max(this.shakeMag, 3.2);
          }

          // When near player (~85px), unleash Enemy Stand barrage!
          if (dist <= 88 && (e.jojoBarrageCooldown ?? 0) <= 0 && e.stunTimer <= 0) {
            e.jojoBarrageCooldown = 4.2;
            e.jojoBarrageTimer = 1.15; // 1.15s of furious Stand barrage
            this.audio.playJojoStandWarp();
          }

          if ((e.jojoBarrageTimer ?? 0) > 0) {
            // Deal continuous punch wave hits and smash blocking dirt blocks
            if (Math.random() < dt * 18) {
              this.audio.playStandPunch(Math.floor(Math.random() * 10), true);
              this.shakeMag = Math.max(this.shakeMag, 2.2);
              if (dist <= 52 && this.invulnTimer <= 0 && this.dashTimer <= 0) {
                this.damagePlayerFromSource(e.x, e.y, ENTITIES.dinoJojo.name, 120);
              }
              // Stand punches can also break blocking Minecraft dirt blocks
              const ptxF = Math.floor((e.x + (e.facing ?? 1) * 22) / TILE_SIZE);
              const ptyF = Math.floor(e.y / TILE_SIZE);
              if (this.hasDirtBlock(ptxF, ptyF)) {
                this.damageDirtBlock(ptxF, ptyF, 999);
              }
            }
          }
        } else {
          e.jojoBarrageTimer = 0;
        }
      } else if (isAltarBoss) {
        if (!altarBoss || e.kind === 'dinoFinal') {
          altarBoss = e;
        }
        if (Math.abs(dxToP) > 2) {
          e.facing = dxToP >= 0 ? 1 : -1;
        }
        if (Math.random() < dt * 6 && this.particles.length < 240) {
          const meta = ALTAR_BOSS_META[e.kind as AltarBossId];
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * 28,
            y: e.y - 16 + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 14,
            vy: -10 - Math.random() * 14,
            life: 0.42,
            maxLife: 0.42,
            size: Math.random() < 0.45 ? 2 : 1,
            color: Math.random() < 0.55 ? def.color : meta.accent,
          });
        }
        if (distTiles > 34) {
          const spot = findRandomWalkableTile(this.map, ptx, pty, 14, 20);
          e.x = (spot.tx + 0.5) * TILE_SIZE;
          e.y = (spot.ty + 0.5) * TILE_SIZE;
          e.nextStepX = e.x;
          e.nextStepY = e.y;
          e.pathTimer = 0;
          e.altarChargeKind = 'none';
          e.altarChargeTimer = 0;
          this.spawnBurst(e.x, e.y - 16, def.color, 14);
          continue;
        }
      } else if (isMega) {
        if (dist < closestBossDist) {
          closestBossDist = dist;
          closestBoss = e;
        }
        // Sleep distant Mega Entidades already waiting at their chamber center
        if (
          distTiles > 36 &&
          e.homeTx !== undefined &&
          e.homeTy !== undefined &&
          Math.hypot(e.x - (e.homeTx + 0.5) * TILE_SIZE, e.y - (e.homeTy + 0.5) * TILE_SIZE) < 16
        ) {
          continue;
        }
      } else if (distTiles > 38 && e.id !== this.grabbedByGhostId && !isGolden) {
        // Relocate regular entities left far behind across the giant map
        const spot = findRandomWalkableTile(this.map, ptx, pty, 17, 26);
        e.x = (spot.tx + 0.5) * TILE_SIZE;
        e.y = (spot.ty + 0.5) * TILE_SIZE;
        e.state = 'patrol';
        e.targetTx = spot.tx;
        e.targetTy = spot.ty;
        e.pathTimer = 0;
        e.wasClose = false;
        e.freezeTimer = 0;
        continue;
      }

      if (e.kind === 'dinoZombie' && Math.abs(dxToP) > 2) {
        e.facing = dxToP >= 0 ? 1 : -1;
      }

      if (isGolden && Math.random() < dt * 4.5) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * 18,
          y: e.y - 12 + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 10,
          vy: -10 - Math.random() * 10,
          life: 0.45,
          maxLife: 0.45,
          size: 1,
          color: Math.random() < 0.6 ? '#ffe875' : '#8ef7ea',
        });
      }

      if (isCarryingPlayer) {
        this.ghostCarryTimer -= dt;
        const brokenByStatus = e.stunTimer > 0 || e.freezeTimer > 0.8;
        if (brokenByStatus || !carryTarget || this.ghostCarryTimer <= 0) {
          this.releaseGhostGrab(false, true);
          this.audio.playGhostRelease();
          if (brokenByStatus) {
            this.addFloatingText(this.px, this.py - 22, '¡Soltado!', '#b5fff8');
          } else {
            this.addFloatingText(this.px, this.py - 22, '¡Te soltó!', '#b5fff8');
          }
          continue;
        }
        this.ghostCarryTargetId = carryTarget.id;
        e.state = 'chase';
        e.targetTx = Math.floor(carryTarget.x / TILE_SIZE);
        e.targetTy = Math.floor(carryTarget.y / TILE_SIZE);
        maxDanger = Math.max(maxDanger, 0.88);
      }



      // Smiler counterplay: shining flashlight directly into it slows/recoils it
      if (e.kind === 'smiler' && this.flashlightOn && dist < this.stats.flashlightRange * 0.92) {
        const angleToE = Math.atan2(e.y - this.py, e.x - this.px);
        if (Math.abs(angleDiff(angleToE, this.aimAngle)) < this.stats.flashlightAngle * 0.85 && los) {
          if (e.stunTimer <= 0 && e.recoilSoundCooldown <= 0) {
            this.audio.playSmilerRecoil();
            e.recoilSoundCooldown = 1.6;
          }
          e.stunTimer = 0.55;
        }
      }

      // Stealth modifier if flashlight is off (slightly tighter detection)
      const lightFactor = this.flashlightOn ? 1.0 : 0.78;
      const hearRange = isSprinting ? 145 : 46;
      const canSpot =
        !isGolden &&
        !megaLeashedOut &&
        ((los && dist < def.detectRange * lightFactor) || dist < hearRange);

      if (isGolden) {
        if (e.state !== 'patrol') {
          e.state = 'patrol';
          e.wasClose = false;
        }
        e.alertPopup = 0;
      } else if (isCarryingPlayer) {
        // Steering directly toward nearest hostile entity above
      } else if (megaLeashedOut) {
        if (e.state !== 'patrol') {
          e.state = 'patrol';
          e.wasClose = false;
        }
        e.targetTx = e.homeTx!;
        e.targetTy = e.homeTy!;
      } else if (isAngel || isAltarBoss) {
        // Danuñor Ángel and Altar bosses relentlessly track the player across the maze
        e.state = 'chase';
        e.targetTx = ptx;
        e.targetTy = pty;
        e.searchTimer = 99;
      } else if (canSpot || (e.kind === 'partygoer' && dist < 340)) {
        if (e.state !== 'chase' && e.alertCooldown <= 0 && canSpot) {
          e.alertCooldown = isMega ? 6.0 : 4.5;
          e.alertPopup = 0.85;
          if (isMega) {
            this.audio.playBossRoar();
            this.shakeMag = Math.max(this.shakeMag, 3.5);
          } else {
            this.audio.playAlert();
          }
        }
        e.state = 'chase';
        e.targetTx = ptx;
        e.targetTy = pty;
        e.searchTimer = e.kind === 'partygoer' ? 8 : isMega ? 6 : 4.2;
      } else if (e.state === 'chase') {
        e.state = 'search';
      } else if (e.state === 'search') {
        e.searchTimer -= dt;
        if (e.searchTimer <= 0) {
          e.state = 'patrol';
          if (isMega && e.homeTx !== undefined && e.homeTy !== undefined) {
            e.targetTx = e.homeTx;
            e.targetTy = e.homeTy;
          } else {
            const etx = Math.floor(e.x / TILE_SIZE);
            const ety = Math.floor(e.y / TILE_SIZE);
            const wander = findRandomWalkableTile(this.map, etx, ety, 6, 15);
            e.targetTx = wander.tx;
            e.targetTy = wander.ty;
          }
        }
      }

      // Danger meter for heartbeat & subtle heavy stomp tremor for nearby chasing Mega
      if (e.state === 'chase' && dist < (isMega ? 240 : 210)) {
        maxDanger = Math.max(maxDanger, 1 - dist / (isMega ? 240 : 210));
        if (isMega && dist < 115 && e.freezeTimer <= 0) {
          this.shakeMag = Math.max(this.shakeMag, 0.7);
        }
      }

      // Close escape bonus tracking
      if (e.state === 'chase' && dist < 30 && this.invulnTimer <= 0) {
        e.wasClose = true;
      } else if (e.wasClose && dist > 68) {
        e.wasClose = false;
        if (this.closeEscapeCooldown <= 0) {
          this.closeEscapeCooldown = 6;
          this.closeEscapes++;
          const reward = Math.round(20 * this.getTotalMultiplier());
          this.bonusScore += reward;
          this.addFloatingText(this.px, this.py - 18, `+${reward} ¡Escapaste!`, '#ffe066');
        }
      }

      const frozenSolid = (e.deepFreezeTimer ?? 0) > 0 || (!isBoss && e.freezeTimer > 0.8);
      let moveVx = 0;
      let moveVy = 0;

      if (frozenSolid) {
        e.lungeWindup = 0;
        e.lungeTimer = 0;
      } else if (isAltarBoss && (e.altarChargeTimer ?? 0) > 0) {
        const cKind = e.altarChargeKind ?? 'none';
        const isFinal = e.kind === 'dinoFinal';
        e.altarChargeTimer = (e.altarChargeTimer ?? 0) - dt;
        if (dist > 1) {
          const drift = cKind === 'beam' ? 8 : 14;
          moveVx = (dxToP / dist) * drift;
          moveVy = (dyToP / dist) * drift;
        }
        if (cKind === 'beam') {
          const sx = e.x + (e.facing ?? 1) * 16;
          const sy = e.y - 16;
          const targetAng = Math.atan2(this.py - 6 - sy, this.px - sx);
          if (e.altarChargeTimer > ALTAR_BOSS_STATS.beamTelegraph * 0.42) {
            const cur = e.altarAimAngle ?? targetAng;
            e.altarAimAngle = cur + angleDiff(targetAng, cur) * Math.min(1, dt * 6.5);
          }
          if (Math.random() < dt * 20) {
            this.spawnBurst(sx, sy, '#ff4d5a', 1);
          }
        } else if (cKind === 'summon' && Math.random() < dt * 22) {
          this.particles.push({
            x: e.x + (Math.random() - 0.5) * 32,
            y: e.y - 4 + (Math.random() - 0.5) * 12,
            vx: 0,
            vy: -22 - Math.random() * 14,
            life: 0.35,
            maxLife: 0.35,
            size: 2,
            color: Math.random() < 0.5 ? '#a78bfa' : '#76b852',
          });
        }
        if (e.altarChargeTimer <= 0) {
          e.altarChargeTimer = 0;
          e.altarChargeKind = 'none';
          if (cKind === 'lightning') {
            e.altarCooldown = isFinal
              ? ALTAR_BOSS_STATS.finalActionCooldown
              : ALTAR_BOSS_STATS.lightningCooldown;
          } else if (cKind === 'beam') {
            const sx = e.x + (e.facing ?? 1) * 16;
            const sy = e.y - 16;
            const ang = e.altarAimAngle ?? Math.atan2(this.py - 6 - sy, this.px - sx);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            let ex = sx + ca * ALTAR_BOSS_STATS.beamMaxRange;
            let ey = sy + sa * ALTAR_BOSS_STATS.beamMaxRange;
            let hitWall = false;
            for (let d = 6; d <= ALTAR_BOSS_STATS.beamMaxRange; d += 3) {
              const rx = sx + ca * d;
              const ry = sy + sa * d;
              if (this.isSolidTile(Math.floor(rx / TILE_SIZE), Math.floor(ry / TILE_SIZE))) {
                ex = rx;
                ey = ry;
                hitWall = true;
                break;
              }
            }
            this.bossBeams.push({
              bossId: e.id,
              bossName: def.name,
              sx,
              sy,
              ex,
              ey,
              angle: ang,
              timer: ALTAR_BOSS_STATS.beamDuration,
              maxTimer: ALTAR_BOSS_STATS.beamDuration,
              width: ALTAR_BOSS_STATS.beamWidth,
              hitWall,
            });
            this.audio.playLaserTick(0.85);
            this.shakeMag = Math.max(this.shakeMag, 4.5);
            e.altarCooldown = isFinal
              ? ALTAR_BOSS_STATS.finalActionCooldown + 0.55
              : ALTAR_BOSS_STATS.beamCooldown;
          } else if (cKind === 'summon') {
            const count = isFinal ? 4 : ALTAR_BOSS_STATS.summonCount;
            const btx = Math.floor(e.x / TILE_SIZE);
            const bty = Math.floor(e.y / TILE_SIZE);
            let made = 0;
            for (let s = 0; s < count; s++) {
              if (this.spawnHostileDinoZombie(btx, bty)) made++;
            }
            if (made > 0) {
              this.audio.playMageSummon();
              this.spawnBurst(e.x, e.y - 16, '#a78bfa', 14);
              this.spawnBurst(e.x, e.y - 16, '#76b852', 10);
            }
            e.altarCooldown = isFinal
              ? ALTAR_BOSS_STATS.finalActionCooldown + 0.45
              : ALTAR_BOSS_STATS.summonCooldown;
          }
        }
      } else if (isAngel && (e.orbWindup ?? 0) > 0) {
        e.orbWindup = (e.orbWindup ?? 0) - dt;
        // Hover gently while charging divine orbs
        if (dist > 1) {
          const drift = 18;
          moveVx = (dxToP / dist) * drift;
          moveVy = (dyToP / dist) * drift;
        }
        if (e.orbWindup <= 0) {
          e.orbWindup = 0;
          const enraged = e.hp <= e.maxHp * 0.5;
          e.orbCooldown = enraged ? ANGEL_DINO_STATS.orbInterval * 0.8 : ANGEL_DINO_STATS.orbInterval;
          const count = enraged ? 5 : 3;
          const baseAng = Math.atan2(dyToP, dxToP);
          const stepAng = 0.24;
          const sx = e.x + (e.facing ?? 1) * 18;
          const sy = e.y - 14;
          for (let k = 0; k < count; k++) {
            const ang = baseAng + (k - (count - 1) / 2) * stepAng;
            this.bossOrbs.push({
              x: sx,
              y: sy,
              vx: Math.cos(ang) * ANGEL_DINO_STATS.orbSpeed,
              vy: Math.sin(ang) * ANGEL_DINO_STATS.orbSpeed,
              life: 2.6,
              age: 0,
            });
          }
          this.audio.playDivineOrb();
          this.spawnBurst(sx, sy, '#ffe885', 8);
        }
      } else if ((e.kind === 'hound' || isAngel) && e.lungeWindup > 0) {
        e.lungeWindup -= dt;
        e.alertPopup = 0.25;
        if (e.lungeWindup <= 0) {
          e.lungeTimer = isAngel ? ANGEL_DINO_STATS.swoopDuration : 0.28;
          e.lungeCooldown = isAngel ? ANGEL_DINO_STATS.swoopCooldown : 3.2;
          const len = Math.max(1, Math.hypot(dxToP, dyToP));
          e.lungeDx = dxToP / len;
          e.lungeDy = dyToP / len;
          if (isAngel) {
            this.audio.playDash();
            this.spawnBurst(e.x, e.y - 16, '#ffffff', 10);
          }
        }
      } else if ((e.kind === 'hound' || isAngel) && e.lungeTimer > 0) {
        e.lungeTimer -= dt;
        const thawMult = e.freezeTimer > 0 ? 0.35 : 1;
        const dashSpd = isAngel ? ANGEL_DINO_STATS.swoopSpeed : 185;
        moveVx = e.lungeDx * dashSpd * speedScale * thawMult;
        moveVy = e.lungeDy * dashSpd * speedScale * thawMult;
      } else {
        const isDizzy = (e.dizzyTimer ?? 0) > 0;
        if (
          e.kind === 'hound' &&
          !isDizzy &&
          e.state === 'chase' &&
          los &&
          dist < 86 &&
          dist > 28 &&
          e.lungeCooldown <= 0
        ) {
          e.lungeWindup = 0.42;
        } else if (isAngel && !isDizzy && los && e.freezeTimer <= 0) {
          if (dist < ANGEL_DINO_STATS.swoopRange && dist > 42 && e.lungeCooldown <= 0) {
            e.lungeWindup = ANGEL_DINO_STATS.swoopWindup;
          } else if (dist < ANGEL_DINO_STATS.orbRange && (e.orbCooldown ?? 0) <= 0) {
            e.orbWindup = ANGEL_DINO_STATS.orbTelegraph;
          }
        } else if (
          isAltarBoss &&
          !isDizzy &&
          e.freezeTimer <= 0 &&
          (e.altarCooldown ?? 0) <= 0 &&
          dist < 330
        ) {
          const isFinal = e.kind === 'dinoFinal';
          let chosen: 'none' | 'lightning' | 'beam' | 'summon' = 'none';
          if (e.kind === 'dinoEvil') {
            chosen = 'lightning';
          } else if (e.kind === 'dinoChaos') {
            if (los) chosen = 'beam';
          } else if (e.kind === 'dinoDeath') {
            chosen = 'summon';
          } else if (isFinal) {
            const pattern: Array<'lightning' | 'beam' | 'summon'> = [
              'lightning',
              'beam',
              'summon',
            ];
            const idx = (e.altarPatternIdx ?? 0) % pattern.length;
            e.altarPatternIdx = idx + 1;
            chosen = pattern[idx];
            if (chosen === 'beam' && !los) chosen = 'lightning';
          }

          if (chosen === 'summon') {
            let activeZombies = 0;
            for (let z = 0; z < this.entities.length; z++) {
              if (this.entities[z].kind === 'dinoZombie') activeZombies++;
            }
            if (activeZombies >= ALTAR_BOSS_STATS.maxHostileZombies) {
              chosen = isFinal ? 'lightning' : 'none';
              if (chosen === 'none') e.altarCooldown = 2.0;
            }
          }

          if (chosen === 'lightning') {
            e.altarChargeKind = 'lightning';
            e.altarChargeTimer = ALTAR_BOSS_STATS.lightningTelegraph;
            e.altarTargetX = this.px;
            e.altarTargetY = this.py;
            const strikeCount = isFinal ? 3 : 2;
            const strikeColor = isFinal ? '#ff758f' : '#8cff66';
            for (let s = 0; s < strikeCount; s++) {
              const offsetAng = Math.random() * Math.PI * 2;
              const offsetR = s === 0 ? 0 : 28 + Math.random() * 22;
              const tx =
                this.px + (s === 0 ? 0 : this.pvx * 0.28 + Math.cos(offsetAng) * offsetR);
              const ty =
                this.py + (s === 0 ? 0 : this.pvy * 0.28 + Math.sin(offsetAng) * offsetR);
              const tMax = ALTAR_BOSS_STATS.lightningTelegraph + s * 0.24;
              this.bossStrikes.push({
                bossId: e.id,
                bossName: def.name,
                x: tx,
                y: ty,
                timer: tMax,
                maxTimer: tMax,
                radius: ALTAR_BOSS_STATS.lightningRadius,
                color: s % 2 === 0 ? strikeColor : '#ffe066',
              });
            }
            this.pushJaggedArc(
              e.x,
              e.y - 24,
              e.x + (e.facing ?? 1) * 14,
              e.y - 54,
              strikeColor,
              0.24,
              10
            );
            this.audio.playElectricZap(false);
          } else if (chosen === 'beam') {
            const sx = e.x + (e.facing ?? 1) * 16;
            const sy = e.y - 16;
            e.altarChargeKind = 'beam';
            e.altarChargeTimer = ALTAR_BOSS_STATS.beamTelegraph;
            e.altarAimAngle = Math.atan2(this.py - 6 - sy, this.px - sx);
            this.audio.playAlert();
          } else if (chosen === 'summon') {
            e.altarChargeKind = 'summon';
            e.altarChargeTimer = ALTAR_BOSS_STATS.summonTelegraph;
          }
        }

        // Steering / pathfinding
        const etx = Math.floor(e.x / TILE_SIZE);
        const ety = Math.floor(e.y / TILE_SIZE);

        if (e.state === 'patrol' && Math.hypot(etx - e.targetTx, ety - e.targetTy) < 1.5) {
          if (isMega && e.homeTx !== undefined && e.homeTy !== undefined) {
            const wander = findRandomWalkableTile(this.map, e.homeTx, e.homeTy, 2, 5);
            e.targetTx = wander.tx;
            e.targetTy = wander.ty;
          } else {
            const wander = findRandomWalkableTile(this.map, etx, ety, 6, 16);
            e.targetTx = wander.tx;
            e.targetTy = wander.ty;
          }
        }

        let goalX = (e.targetTx + 0.5) * TILE_SIZE;
        let goalY = (e.targetTy + 0.5) * TILE_SIZE;

        const carryHasLos =
          isCarryingPlayer &&
          carryTarget !== null &&
          Math.hypot(carryTarget.x - e.x, carryTarget.y - e.y) < 380 &&
          hasLineOfSight(this.map, e.x, e.y, carryTarget.x, carryTarget.y);

        if (carryHasLos && carryTarget) {
          goalX = carryTarget.x;
          goalY = carryTarget.y;
        } else if (!isCarryingPlayer && e.state === 'chase' && los) {
          goalX = this.px;
          goalY = this.py;
        } else {
          e.pathTimer -= dt;
          if (e.pathTimer <= 0) {
            e.pathTimer = isCarryingPlayer ? 0.28 : e.state === 'chase' ? 0.35 : 0.7;
            let navTx = e.targetTx;
            let navTy = e.targetTy;
            if ((isAngel || isAltarBoss || isCarryingPlayer) && Math.hypot(navTx - etx, navTy - ety) > 20) {
              const ang = Math.atan2(navTy - ety, navTx - etx);
              const mid = findRandomWalkableTile(
                this.map,
                Math.round(etx + Math.cos(ang) * 18),
                Math.round(ety + Math.sin(ang) * 18),
                0,
                3
              );
              navTx = mid.tx;
              navTy = mid.ty;
            }
            const step = findNextStepTile(this.map, etx, ety, navTx, navTy);
            if (step) {
              e.nextStepX = (step.tx + 0.5) * TILE_SIZE;
              e.nextStepY = (step.ty + 0.5) * TILE_SIZE;
            } else {
              e.nextStepX = goalX;
              e.nextStepY = goalY;
            }
          }
          goalX = e.nextStepX;
          goalY = e.nextStepY;
        }

        const gdx = goalX - e.x;
        const gdy = goalY - e.y;
        const gLen = Math.hypot(gdx, gdy);
        let spd =
          (isCarryingPlayer
            ? GHOST_STATS.carrySpeed
            : e.state === 'chase'
              ? def.chaseSpeed
              : def.baseSpeed) * speedScale;
        if (e.stunTimer > 0) spd *= 0.22;
        if (e.freezeTimer > 0) {
          spd *= isBoss ? 0.28 : 0.35;
        }
        if ((e.dizzyTimer ?? 0) > 0) {
          spd *= isBoss ? 0.58 : 0.48;
        }
        if (gLen > 1) {
          let dirX = gdx / gLen;
          let dirY = gdy / gLen;
          if ((e.dizzyTimer ?? 0) > 0) {
            const wobble =
              Math.sin(this.clock * 5.6 + (e.dizzyPhase ?? 0)) * (isBoss ? 0.95 : 1.75);
            const cw = Math.cos(wobble);
            const sw = Math.sin(wobble);
            const rx = dirX * cw - dirY * sw;
            const ry = dirX * sw + dirY * cw;
            dirX = rx;
            dirY = ry;
          }
          moveVx = dirX * spd;
          moveVy = dirY * spd;
        }
      }

      // Soft separation between entities so they don't stack on 1 pixel
      if (!frozenSolid) {
        for (let j = 0; j < this.entities.length; j++) {
          if (i === j) continue;
          const other = this.entities[j];
          if (isCarryingPlayer && other.id === this.ghostCarryTargetId) continue;
          const sdx = e.x - other.x;
          const sdy = e.y - other.y;
          const sDist = Math.hypot(sdx, sdy);
          const otherIsBoss = isBossEntityKind(other.kind);
          const minSep = isBoss || otherIsBoss ? 24 : 18;
          if (sDist > 0.1 && sDist < minSep) {
            const push = (minSep - sDist) * 2.5;
            moveVx += (sdx / sDist) * push;
            moveVy += (sdy / sDist) * push;
          }
        }
      }

      e.vx = moveVx;
      e.vy = moveVy;
      if (!frozenSolid) {
        if ((isAngel && e.lungeTimer > 0) || isCarryingPlayer) {
          this.moveCircleStepped(
            e.x,
            e.y,
            e.x + e.vx * dt,
            e.y + e.vy * dt,
            def.radius,
            (nx, ny) => {
              e.x = nx;
              e.y = ny;
            }
          );
        } else {
          this.moveCircle(e.x + e.vx * dt, e.y + e.vy * dt, def.radius, (nx, ny) => {
            e.x = nx;
            e.y = ny;
          });
        }

        // Hostile entities and bosses smash through blocking Minecraft dirt blocks
        if (this.dirtBlocks.size > 0 && e.kind !== 'goldenEntity' && e.stunTimer <= 0) {
          e.dirtBreakCooldown = Math.max(0, (e.dirtBreakCooldown ?? 0) - dt);
          if (e.dirtBreakCooldown <= 0) {
            const vLen = Math.hypot(moveVx, moveVy);
            const probeX =
              vLen > 8
                ? e.x + (moveVx / vLen) * (def.radius + 5)
                : e.x + (this.px >= e.x ? def.radius + 4 : -(def.radius + 4));
            const probeY =
              vLen > 8
                ? e.y + (moveVy / vLen) * (def.radius + 5)
                : e.y + (this.py >= e.y ? def.radius + 4 : -(def.radius + 4));
            let btx = Math.floor(probeX / TILE_SIZE);
            let bty = Math.floor(probeY / TILE_SIZE);
            if (!this.hasDirtBlock(btx, bty)) {
              const pdx = this.px - e.x;
              const pdy = this.py - e.y;
              const pLen = Math.max(1, Math.hypot(pdx, pdy));
              btx = Math.floor((e.x + (pdx / pLen) * (def.radius + 5)) / TILE_SIZE);
              bty = Math.floor((e.y + (pdy / pLen) * (def.radius + 5)) / TILE_SIZE);
            }
            if (this.hasDirtBlock(btx, bty)) {
              this.damageDirtBlock(
                btx,
                bty,
                isBoss
                  ? ENDER_DRAGON_STATS.bossBreakDamage
                  : ENDER_DRAGON_STATS.entityBreakDamage
              );
              e.dirtBreakCooldown = isBoss
                ? ENDER_DRAGON_STATS.bossBreakInterval
                : ENDER_DRAGON_STATS.entityBreakInterval;
            }
          }
        }
      }

      if (isGhost && Math.random() < dt * (isCarryingPlayer ? 18 : 5) && this.particles.length < 220) {
        this.particles.push({
          x: e.x + (Math.random() - 0.5) * 10,
          y: e.y - 10 + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 8,
          vy: -6 - Math.random() * 10,
          life: 0.36,
          maxLife: 0.36,
          size: Math.random() < 0.65 ? 1 : 2,
          color: Math.random() < 0.5 ? '#9bf2ea' : '#e6fffc',
        });
      }

      if (isCarryingPlayer && carryTarget) {
        const vLen = Math.hypot(e.vx, e.vy);
        const pullX = e.x + (vLen > 4 ? (e.vx / vLen) * 5 : 0);
        const pullY = e.y + (vLen > 4 ? (e.vy / vLen) * 5 : 3);
        this.moveCircleStepped(this.px, this.py, pullX, pullY, 5.5, (nx, ny) => {
          this.px = nx;
          this.py = ny;
        });
        const distToTarget = Math.hypot(carryTarget.x - this.px, carryTarget.y - this.py);
        const deliverDist = GHOST_STATS.dropDistance + ENTITIES[carryTarget.kind].radius;
        if (distToTarget <= deliverDist) {
          carryTarget.state = 'chase';
          carryTarget.targetTx = Math.floor(this.px / TILE_SIZE);
          carryTarget.targetTy = Math.floor(this.py / TILE_SIZE);
          carryTarget.searchTimer = 6;
          this.releaseGhostGrab(false, true);
          this.audio.playGhostRelease();
          this.addFloatingText(this.px, this.py - 24, '¡Entregado!', '#ff9e94');
        }
        continue;
      }

      if (isGolden) {
        if (Math.hypot(this.px - e.x, this.py - e.y) < def.radius + 9) {
          this.handleEntityDefeated(i, e);
          i--;
        }
        continue;
      }

      // Player hit detection (i-frames, dash dodge, stun & deep freeze grant safety)
      const hitDist = def.radius + 4.5;
      if (
        Math.hypot(this.px - e.x, this.py - e.y) < hitDist &&
        this.invulnTimer <= 0 &&
        this.dashTimer <= 0 &&
        e.stunTimer <= 0 &&
        !frozenSolid
      ) {
        if (isGhost) {
          if (
            this.grabbedByGhostId === null &&
            this.ghostGrabImmunity <= 0 &&
            (e.grabCooldown ?? 0) <= 0
          ) {
            const target = this.findNearestHostileForGhost(e);
            if (target) {
              this.grabbedByGhostId = e.id;
              this.ghostCarryTimer = GHOST_STATS.maxCarryDuration;
              this.ghostCarryTargetId = target.id;
              e.state = 'chase';
              e.pathTimer = 0;
              e.wasClose = false;
              this.pvx = 0;
              this.pvy = 0;
              this.shakeMag = Math.max(this.shakeMag, 4.0);
              this.audio.playGhostGrab();
              this.vibrate(28);
              this.spawnBurst(this.px, this.py - 8, '#9bf2ea', 12);
              this.spawnBurst(this.px, this.py - 8, '#e6fffc', 6);
              this.addFloatingText(
                this.px,
                this.py - 24,
                `¡Atrapado! → ${ENTITIES[target.kind].name}`,
                '#b5fff8'
              );
              this.emitHud();
            } else {
              e.grabCooldown = 2;
            }
          }
        } else {
          this.damagePlayer(e);
          if (this.phase !== 'PLAYING') return;
        }
      }
    }

    this.dangerLevel = maxDanger;
    const shownBoss = altarBoss ?? angelBoss ?? closestBoss;
    this.activeBoss = shownBoss
      ? {
          name: ENTITIES[shownBoss.kind].name,
          hp: Math.max(0, Math.ceil(shownBoss.hp * 2) / 2),
          maxHp: shownBoss.maxHp,
          frozen: shownBoss.freezeTimer > 0,
          tone: isAltarBossKind(shownBoss.kind)
            ? ALTAR_BOSS_META[shownBoss.kind].tone
            : shownBoss.kind === 'angelDino'
              ? 'angel'
              : shownBoss.kind === 'dinoJojo'
                ? 'jojo'
                : 'mega',
        }
      : null;
  }

  private updateAltarHazards(dt: number): void {
    for (let i = this.bossStrikes.length - 1; i >= 0; i--) {
      const s = this.bossStrikes[i];
      s.timer -= dt;
      if (s.timer > 0) continue;
      this.bossStrikes.splice(i, 1);

      const topX = s.x + (Math.random() - 0.5) * 20;
      const topY = s.y - 170;
      this.pushJaggedArc(topX, topY, s.x, s.y, s.color, 0.28, 16);
      this.pushJaggedArc(topX, topY, s.x, s.y, '#ffffff', 0.18, 7);
      this.spawnBurst(s.x, s.y - 2, s.color, 12);
      this.spawnBurst(s.x, s.y - 2, '#ffffff', 6);
      this.shakeMag = Math.max(this.shakeMag, 4.0);
      this.audio.playElectricZap(true);

      if (
        Math.hypot(this.px - s.x, this.py - s.y) <= s.radius + 4 &&
        this.invulnTimer <= 0 &&
        this.dashTimer <= 0
      ) {
        this.damagePlayerFromSource(s.x, s.y, s.bossName, 175);
        if (this.phase !== 'PLAYING') return;
      }

      for (let j = this.allyZombies.length - 1; j >= 0; j--) {
        const z = this.allyZombies[j];
        if (Math.hypot(z.x - s.x, z.y - s.y) <= s.radius + 6) {
          this.damageAllyZombie(j, 2, s.x, s.y);
        }
      }

      if (this.dirtBlocks.size > 0) {
        const blastR = s.radius + 12;
        const minTx = Math.floor((s.x - blastR) / TILE_SIZE);
        const maxTx = Math.floor((s.x + blastR) / TILE_SIZE);
        const minTy = Math.floor((s.y - blastR) / TILE_SIZE);
        const maxTy = Math.floor((s.y + blastR) / TILE_SIZE);
        let brokeAny = false;
        for (let ty = minTy; ty <= maxTy; ty++) {
          for (let tx = minTx; tx <= maxTx; tx++) {
            const cx = (tx + 0.5) * TILE_SIZE;
            const cy = (ty + 0.5) * TILE_SIZE;
            if (Math.hypot(cx - s.x, cy - s.y) <= blastR && this.hasDirtBlock(tx, ty)) {
              if (this.damageDirtBlock(tx, ty, 999, true)) brokeAny = true;
            }
          }
        }
        if (brokeAny) this.playDirtSound(false, true);
      }
    }

    for (let i = this.bossBeams.length - 1; i >= 0; i--) {
      const b = this.bossBeams[i];
      b.timer -= dt;
      if (b.timer <= 0) {
        this.bossBeams.splice(i, 1);
        continue;
      }
      if (this.dirtBlocks.size > 0) {
        const ca = Math.cos(b.angle);
        const sa = Math.sin(b.angle);
        let ex = b.sx + ca * ALTAR_BOSS_STATS.beamMaxRange;
        let ey = b.sy + sa * ALTAR_BOSS_STATS.beamMaxRange;
        let hitWall = false;
        for (let d = 6; d <= ALTAR_BOSS_STATS.beamMaxRange; d += 4) {
          const rx = b.sx + ca * d;
          const ry = b.sy + sa * d;
          const rtx = Math.floor(rx / TILE_SIZE);
          const rty = Math.floor(ry / TILE_SIZE);
          if (isWallTile(this.map, rtx, rty)) {
            ex = rx;
            ey = ry;
            hitWall = true;
            break;
          }
          if (this.hasDirtBlock(rtx, rty)) {
            ex = rx;
            ey = ry;
            hitWall = true;
            this.damageDirtBlock(rtx, rty, 14 * dt);
            break;
          }
        }
        b.ex = ex;
        b.ey = ey;
        b.hitWall = hitWall;
      }
      if (Math.random() < dt * 20) {
        this.spawnBurst(b.ex, b.ey, '#ff6b61', 1);
      }
      const playerDist = pointToSegmentDist(
        this.px,
        this.py - 6,
        b.sx,
        b.sy,
        b.ex,
        b.ey
      );
      if (
        playerDist <= b.width * 0.5 + 4 &&
        this.invulnTimer <= 0 &&
        this.dashTimer <= 0
      ) {
        this.damagePlayerFromSource(b.sx, b.sy, b.bossName, 190);
        if (this.phase !== 'PLAYING') return;
      }
      for (let j = this.allyZombies.length - 1; j >= 0; j--) {
        const z = this.allyZombies[j];
        if (
          pointToSegmentDist(z.x, z.y - 5, b.sx, b.sy, b.ex, b.ey) <=
          b.width * 0.5 + 5
        ) {
          this.damageAllyZombie(j, 2, b.sx, b.sy);
        }
      }
    }
  }

  private updateBossOrbs(dt: number): void {
    for (let i = this.bossOrbs.length - 1; i >= 0; i--) {
      const o = this.bossOrbs[i];
      o.age += dt;
      o.life -= dt;
      if (o.life <= 0) {
        this.bossOrbs.splice(i, 1);
        continue;
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      const otx = Math.floor(o.x / TILE_SIZE);
      const oty = Math.floor(o.y / TILE_SIZE);
      if (isWallTile(this.map, otx, oty)) {
        this.spawnBurst(o.x, o.y, '#ffe885', 5);
        this.bossOrbs.splice(i, 1);
        continue;
      }
      if (this.hasDirtBlock(otx, oty)) {
        this.damageDirtBlock(otx, oty, 2);
        this.spawnBurst(o.x, o.y, '#ffe885', 5);
        this.bossOrbs.splice(i, 1);
        continue;
      }
      if (
        Math.hypot(this.px - o.x, this.py - 6 - o.y) < 9.5 &&
        this.invulnTimer <= 0 &&
        this.dashTimer <= 0
      ) {
        this.spawnBurst(o.x, o.y, '#fff5b8', 10);
        this.bossOrbs.splice(i, 1);
        this.damagePlayerFromSource(o.x, o.y, ENTITIES.angelDino.name, 165);
        if (this.phase !== 'PLAYING') return;
        continue;
      }
      for (let j = this.allyZombies.length - 1; j >= 0; j--) {
        const z = this.allyZombies[j];
        if (z.invulnTimer <= 0 && Math.hypot(z.x - o.x, z.y - 5 - o.y) < 9.5) {
          this.spawnBurst(o.x, o.y, '#fff5b8', 6);
          this.bossOrbs.splice(i, 1);
          this.damageAllyZombie(j, 2, o.x, o.y);
          break;
        }
      }
    }
  }

  private updateDivineLight(dt: number): void {
    const dl = this.divineLight;
    if (!dl) return;
    dl.age += dt;
    if (Math.random() < dt * 16) {
      this.particles.push({
        x: dl.x + (Math.random() - 0.5) * 20,
        y: dl.y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 6,
        vy: -28 - Math.random() * 34,
        life: 0.75,
        maxLife: 0.75,
        size: Math.random() < 0.5 ? 1 : 2,
        color: Math.random() < 0.5 ? '#ffffff' : '#ffe885',
      });
    }
    if (dl.age >= 0.4 && Math.hypot(this.px - dl.x, this.py - dl.y) <= 18) {
      this.enterHeaven();
    }
  }

  private findNearestHostileForGhost(ghost: Entity): Entity | null {
    let best: Entity | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.entities.length; i++) {
      const other = this.entities[i];
      if (
        other.id === ghost.id ||
        other.kind === 'safe' ||
        other.kind === 'ghost' ||
        other.kind === 'goldenEntity'
      ) {
        continue;
      }
      if (other.hp <= 0) continue;
      const d = Math.hypot(other.x - ghost.x, other.y - ghost.y);
      if (d < bestDist) {
        bestDist = d;
        best = other;
      }
    }
    return best;
  }

  private releaseGhostGrab(stunGhost: boolean, pushAway: boolean): void {
    const holderId = this.grabbedByGhostId;
    this.grabbedByGhostId = null;
    this.ghostCarryTimer = 0;
    this.ghostCarryTargetId = null;
    this.ghostGrabImmunity = Math.max(this.ghostGrabImmunity, GHOST_STATS.playerImmunity);

    if (holderId !== null) {
      const ghost = this.entities.find((e) => e.id === holderId);
      if (ghost) {
        ghost.grabCooldown = GHOST_STATS.grabCooldown;
        ghost.state = 'patrol';
        ghost.pathTimer = 0;
        const gtx = Math.floor(ghost.x / TILE_SIZE);
        const gty = Math.floor(ghost.y / TILE_SIZE);
        const wander = findRandomWalkableTile(this.map, gtx, gty, 6, 14);
        ghost.targetTx = wander.tx;
        ghost.targetTy = wander.ty;
        if (stunGhost) {
          ghost.stunTimer = Math.max(ghost.stunTimer, GHOST_STATS.dashStunDuration);
        }
        if (pushAway) {
          const dx = ghost.x - this.px;
          const dy = ghost.y - this.py;
          const len = Math.max(1, Math.hypot(dx, dy));
          const ux = dx === 0 && dy === 0 ? 0 : dx / len;
          const uy = dx === 0 && dy === 0 ? -1 : dy / len;
          this.moveCircle(ghost.x + ux * 24, ghost.y + uy * 24, ENTITIES.ghost.radius, (nx, ny) => {
            ghost.x = nx;
            ghost.y = ny;
          });
          this.spawnBurst(ghost.x, ghost.y - 10, '#9bf2ea', 10);
          this.spawnBurst(ghost.x, ghost.y - 10, '#e6fffc', 5);
        }
      }
    }
    this.emitHud();
  }

  private damagePlayer(attacker: Entity): void {
    attacker.wasClose = false;
    attacker.lungeTimer = 0;
    const isBoss = isBossEntityKind(attacker.kind);
    this.damagePlayerFromSource(
      attacker.x,
      attacker.y,
      ENTITIES[attacker.kind].name,
      isBoss ? 205 : 165
    );
  }

  private damagePlayerFromSource(
    srcX: number,
    srcY: number,
    attackerName: string,
    knock: number
  ): void {
    if (this.grabbedByGhostId !== null) {
      this.releaseGhostGrab(false, true);
    }
    this.hp -= 1;
    this.invulnTimer = 1.35;
    this.shakeMag = 7.5;
    this.hitFlash = 1;

    const dx = this.px - srcX;
    const dy = this.py - srcY;
    const len = Math.max(1, Math.hypot(dx, dy));
    this.pvx = (dx / len) * knock;
    this.pvy = (dy / len) * knock;

    this.spawnBurst(this.px, this.py - 4, '#e04f43', 14);

    if (this.hp <= 0) {
      this.hp = 0;
      this.caughtBy = attackerName;
      this.finishRun();
    } else {
      this.audio.playHit();
      this.vibrate(35);
      this.emitHud();
    }
  }

  private finishRun(): void {
    this.phase = 'GAME_OVER';
    this.grabbedByGhostId = null;
    this.ghostCarryTimer = 0;
    this.ghostCarryTargetId = null;
    this.vibrate(50);
    this.mouseDown = false;
    this.mouseRightDown = false;
    this.mouseMiddleDown = false;
    this.laserActive = false;
    this.laserSizeFeedback = 0;
    this.petHeld = false;
    this.flameActive = false;
    this.touchFire = false;
    this.touchIceFire = false;
    this.touchLaser = false;
    this.touchPlaceBlock = false;
    this.touchBreakBlock = false;
    this.touchAimActive = false;
    this.activeBoss = null;
    this.nearAltar = false;
    this.bossStrikes = [];
    this.bossBeams = [];
    this.hStreak = 0;
    this.hStreakTimer = 0;
    this.audio.setHum(false);
    this.audio.setLaser(false, 0);
    this.audio.setFlamethrower(false);
    this.audio.playGameOver();

    const finalScore = this.getCurrentScore();
    const exploredPercent = Math.min(
      100,
      Math.round((this.map.exploredCount / this.map.walkableCount) * 100)
    );

    const summary: RunSummary = {
      elapsed: this.elapsed,
      score: finalScore,
      soulsEarned: this.soulsEarned,
      pickupsCollected: this.pickupsCollected,
      sectorsFound: this.discoveredSectors.size,
      exploredPercent,
      closeEscapes: this.closeEscapes,
      entitiesEliminated: this.entitiesEliminated,
      megaEliminated: this.megaEliminated,
      caughtBy: this.caughtBy,
      isNewBestTime: this.elapsed > this.save.bestTime,
      isNewBestScore: finalScore > this.save.bestScore,
    };

    this.emitHud();
    this.callbacks.onPhaseChange('GAME_OVER');
    this.callbacks.onGameOver(summary);
  }

  private updatePets(dt: number): void {
    if (this.activePets.length === 0) return;

    // Record shared player breadcrumb trail so all pets glide smoothly around maze corners
    const last = this.petTrail[this.petTrail.length - 1];
    if (!last || Math.hypot(this.px - last.x, this.py - last.y) >= 6) {
      this.petTrail.push({ x: this.px, y: this.py });
      if (this.petTrail.length > 64) this.petTrail.shift();
    }

    const claimedPickups = new Set<number>();
    const totalPets = this.activePets.length;
    let walkingIndex = 0;

    for (const pet of this.activePets) {
      if (pet.happyTimer > 0) {
        pet.happyTimer = Math.max(0, pet.happyTimer - dt);
      }
      if (pet.ignoreTimer > 0) {
        pet.ignoreTimer -= dt;
        if (pet.ignoreTimer <= 0) {
          pet.ignorePickupId = null;
        }
      }

      // While carried as a flamethrower, stay cradled cleanly in the player's arms
      if (this.petHeld && pet.id === 'dinoFire') {
        pet.x = this.px + Math.cos(this.aimAngle) * 6;
        pet.y = this.py + Math.sin(this.aimAngle) * 4;
        pet.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
        pet.moving = false;
        pet.targetPickupId = null;
        pet.stuckTimer = 0;
        continue;
      }

      const slotIdx = walkingIndex++;
      const distToPlayer = Math.hypot(this.px - pet.x, this.py - pet.y);

      if (pet.id === 'starStand') {
        this.updateStandMovement(pet, dt, slotIdx, distToPlayer);
        continue;
      }

      if (pet.id === 'floppa') {
        this.updateFloppaMovement(pet, dt, slotIdx, distToPlayer);
        continue;
      }

      if (pet.id === 'enderDragon') {
        this.updateEnderDragonMovement(pet, dt, slotIdx, distToPlayer);
        continue;
      }

      if (distToPlayer > PET_FETCH_STATS.leashRange) {
        const off = this.getPetSpawnOffset(slotIdx, totalPets);
        pet.x = this.px;
        pet.y = this.py;
        this.moveCircle(this.px + off.dx, this.py + off.dy, 4.5, (nx, ny) => {
          pet.x = nx;
          pet.y = ny;
        });
        pet.facing = off.dx <= 0 ? 1 : -1;
        pet.moving = false;
        pet.targetPickupId = null;
        pet.stuckTimer = 0;
        continue;
      }

      // Look for an unclaimed pickup within expanded range (including around nearby corners)
      let fetchTarget: Pickup | null = null;
      if (pet.targetPickupId !== null && !claimedPickups.has(pet.targetPickupId)) {
        const existing = this.pickups.find((p) => p.id === pet.targetPickupId);
        if (existing && existing.id !== pet.ignorePickupId) {
          const dPlayer = Math.hypot(this.px - existing.x, this.py - existing.y);
          const hasLos = hasLineOfSight(this.map, pet.x, pet.y, existing.x, existing.y);
          if (
            (hasLos && dPlayer <= PET_FETCH_STATS.keepRange) ||
            (!hasLos && dPlayer <= PET_FETCH_STATS.cornerRange)
          ) {
            fetchTarget = existing;
          } else {
            pet.targetPickupId = null;
            pet.stuckTimer = 0;
          }
        } else {
          pet.targetPickupId = null;
          pet.stuckTimer = 0;
        }
      } else if (pet.targetPickupId !== null) {
        pet.targetPickupId = null;
        pet.stuckTimer = 0;
      }

      if (!fetchTarget) {
        let bestScore = Infinity;
        for (const p of this.pickups) {
          if (p.id === pet.ignorePickupId || claimedPickups.has(p.id)) continue;
          const dPlayer = Math.hypot(this.px - p.x, this.py - p.y);
          if (dPlayer > PET_FETCH_STATS.detectRange) continue;
          const hasLos = hasLineOfSight(this.map, pet.x, pet.y, p.x, p.y);
          if (!hasLos && dPlayer > PET_FETCH_STATS.cornerRange) continue;
          const score = dPlayer + (hasLos ? 0 : 28);
          if (score < bestScore) {
            bestScore = score;
            fetchTarget = p;
          }
        }
        pet.targetPickupId = fetchTarget ? fetchTarget.id : null;
        pet.stuckTimer = 0;
      }

      if (fetchTarget) {
        claimedPickups.add(fetchTarget.id);
      }

      let goalX = pet.x;
      let goalY = pet.y;
      let speed = 0;

      if (fetchTarget) {
        goalX = fetchTarget.x;
        goalY = fetchTarget.y;
        speed = Math.max(185, this.stats.sprintSpeed * 1.38);
      } else {
        // Staggered trail point so multiple pets walk neatly in line without stacking
        const followDist = 20 + slotIdx * 18;
        let accum = 0;
        let foundTrailPoint = false;
        for (let i = this.petTrail.length - 1; i > 0; i--) {
          const a = this.petTrail[i];
          const b = this.petTrail[i - 1];
          accum += Math.hypot(a.x - b.x, a.y - b.y);
          if (accum >= followDist) {
            goalX = b.x;
            goalY = b.y;
            foundTrailPoint = true;
            break;
          }
        }
        if (!foundTrailPoint) {
          const off = this.getPetSpawnOffset(slotIdx, totalPets);
          goalX = this.px + off.dx;
          goalY = this.py + off.dy;
        }
        if (Math.hypot(goalX - pet.x, goalY - pet.y) > 4) {
          const catchup = clamp((distToPlayer - followDist) / 56, 0, 1);
          speed =
            this.stats.walkSpeed * 0.98 +
            (this.stats.sprintSpeed * 1.38 - this.stats.walkSpeed * 0.98) * catchup;
        }
      }

      // Soft separation so companion pets stay distinct when clustered
      let sepX = 0;
      let sepY = 0;
      for (const other of this.activePets) {
        if (other === pet || (this.petHeld && other.id === 'dinoFire')) continue;
        const sdx = pet.x - other.x;
        const sdy = pet.y - other.y;
        const sd = Math.hypot(sdx, sdy);
        if (sd > 0.01 && sd < 14) {
          const push = (14 - sd) * 0.45;
          sepX += (sdx / sd) * push;
          sepY += (sdy / sd) * push;
        }
      }

      const dx = goalX - pet.x;
      const dy = goalY - pet.y;
      const distGoal = Math.hypot(dx, dy);

      if (speed > 0 && distGoal > 2.5) {
        const step = Math.min(distGoal, speed * dt);
        let moveX = (dx / distGoal) * step;
        let moveY = (dy / distGoal) * step;

        // Grid path step when blocked by a wall corner (both while fetching and following)
        if (!hasLineOfSight(this.map, pet.x, pet.y, goalX, goalY)) {
          const destX = fetchTarget ? fetchTarget.x : this.px;
          const destY = fetchTarget ? fetchTarget.y : this.py;
          const nextTile = findNextStepTile(
            this.map,
            Math.floor(pet.x / TILE_SIZE),
            Math.floor(pet.y / TILE_SIZE),
            Math.floor(destX / TILE_SIZE),
            Math.floor(destY / TILE_SIZE)
          );
          if (nextTile) {
            const tx = (nextTile.tx + 0.5) * TILE_SIZE - pet.x;
            const ty = (nextTile.ty + 0.5) * TILE_SIZE - pet.y;
            const td = Math.hypot(tx, ty);
            if (td > 0.01) {
              moveX = (tx / td) * step;
              moveY = (ty / td) * step;
            }
          } else if (fetchTarget) {
            pet.ignorePickupId = fetchTarget.id;
            pet.ignoreTimer = 2.5;
            pet.targetPickupId = null;
            pet.stuckTimer = 0;
          }
        }

        const sepFactor = Math.min(1, dt * 6);
        const prevX = pet.x;
        const prevY = pet.y;
        this.moveCircleStepped(
          pet.x,
          pet.y,
          pet.x + moveX + sepX * sepFactor,
          pet.y + moveY + sepY * sepFactor,
          4.5,
          (nx, ny) => {
            pet.x = nx;
            pet.y = ny;
          }
        );
        const actualDx = pet.x - prevX;
        const actualDy = pet.y - prevY;
        const actualDist = Math.hypot(actualDx, actualDy);
        pet.moving = actualDist / dt > 12;
        if (Math.abs(actualDx) > 0.12) {
          pet.facing = actualDx >= 0 ? 1 : -1;
        }

        if (fetchTarget) {
          if (actualDist / dt < 10) {
            pet.stuckTimer += dt;
            if (pet.stuckTimer >= 0.45) {
              pet.ignorePickupId = fetchTarget.id;
              pet.ignoreTimer = 2.5;
              pet.targetPickupId = null;
              pet.stuckTimer = 0;
            }
          } else {
            pet.stuckTimer = 0;
          }
        }
      } else {
        if (Math.hypot(sepX, sepY) > 0.25) {
          const sepFactor = Math.min(1, dt * 7);
          this.moveCircle(pet.x + sepX * sepFactor, pet.y + sepY * sepFactor, 4.5, (nx, ny) => {
            pet.x = nx;
            pet.y = ny;
          });
        }
        pet.moving = false;
        pet.stuckTimer = 0;
        if (Math.abs(this.px - pet.x) > 4) {
          pet.facing = this.px >= pet.x ? 1 : -1;
        }
      }

      // Occasional floating ember spark from Fire Danuñor while walking or idling
      if (pet.id === 'dinoFire' && Math.random() < dt * (pet.moving ? 9 : 4)) {
        this.particles.push({
          x: pet.x + (Math.random() - 0.5) * 14,
          y: pet.y - 8 - Math.random() * 4,
          vx: (Math.random() - 0.5) * 10,
          vy: -10 - Math.random() * 12,
          life: 0.34,
          maxLife: 0.34,
          size: 1,
          color: Math.random() < 0.45 ? '#ffe066' : '#ff7b1a',
        });
      }

      // Snappy static sparks around Danuñor eléctrico while walking or idling
      if (pet.id === 'dinoElectric' && Math.random() < dt * (pet.moving ? 11 : 4.5)) {
        this.particles.push({
          x: pet.x + (Math.random() - 0.5) * 16,
          y: pet.y - 6 - Math.random() * 7,
          vx: (Math.random() - 0.5) * 34,
          vy: -10 - Math.random() * 16,
          life: 0.2,
          maxLife: 0.2,
          size: 1,
          color: Math.random() < 0.5 ? '#ffe84d' : '#7cf7ff',
        });
      }

      // Soft trailing cloud puffs and arcane sparkles beneath Danuñor Mago
      if (pet.id === 'dinoMage' && Math.random() < dt * (pet.moving ? 14 : 5)) {
        const isSparkle = Math.random() < 0.38;
        this.particles.push({
          x: pet.x + (Math.random() - 0.5) * 18,
          y: pet.y - 5 - (isSparkle ? Math.random() * 12 : Math.random() * 3),
          vx: (Math.random() - 0.5) * (isSparkle ? 12 : 7),
          vy: isSparkle ? -10 - Math.random() * 10 : 3 + Math.random() * 5,
          life: isSparkle ? 0.42 : 0.32,
          maxLife: isSparkle ? 0.42 : 0.32,
          size: isSparkle ? 1 : 2,
          color: isSparkle
            ? Math.random() < 0.5
              ? '#ffe066'
              : pet.mageOrbColor
            : 'rgba(235, 246, 255, 0.78)',
        });
      }
    }
  }

  private findStandTarget(
    originX: number,
    originY: number,
    range: number,
    preferredId: number | null = null
  ): { index: number; entity: Entity } | null {
    if (this.grabbedByGhostId !== null) {
      const holderIdx = this.entities.findIndex((ent) => ent.id === this.grabbedByGhostId);
      if (holderIdx !== -1) {
        const holder = this.entities[holderIdx];
        const hd = Math.hypot(holder.x - originX, holder.y - originY);
        if (hd <= range + ENTITIES[holder.kind].radius + 10) {
          return { index: holderIdx, entity: holder };
        }
      }
    }

    let bestHostile: { index: number; entity: Entity; dist: number } | null = null;
    let bestSafe: { index: number; entity: Entity; dist: number } | null = null;

    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      const def = ENTITIES[e.kind];
      const d = Math.hypot(e.x - originX, e.y - originY);
      const effectiveRange = range + def.radius;
      if (d > effectiveRange || d < 0.01) continue;
      if (!hasLineOfSight(this.map, originX, originY - 4, e.x, e.y - 4)) continue;
      const scoreDist = e.id === preferredId ? d - 10 : d;
      if (e.kind === 'safe') {
        if (!bestSafe || scoreDist < bestSafe.dist) {
          bestSafe = { index: i, entity: e, dist: scoreDist };
        }
      } else if (!bestHostile || scoreDist < bestHostile.dist) {
        bestHostile = { index: i, entity: e, dist: scoreDist };
      }
    }

    const pick = bestHostile ?? bestSafe;
    return pick ? { index: pick.index, entity: pick.entity } : null;
  }

  private hasEnderDragon(): boolean {
    return this.save.equippedPets.includes('enderDragon');
  }

  private hasMiniV1(): boolean {
    return this.save.equippedPets.includes('miniV1');
  }

  private hasDirtBlock(tx: number, ty: number): boolean {
    if (this.dirtBlocks.size === 0) return false;
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return false;
    return this.dirtBlocks.has(ty * this.map.width + tx);
  }

  private isSolidTile(tx: number, ty: number): boolean {
    return isWallTile(this.map, tx, ty) || this.hasDirtBlock(tx, ty);
  }

  private circleIntersectsTile(cx: number, cy: number, r: number, tx: number, ty: number): boolean {
    const rx = tx * TILE_SIZE;
    const ry = ty * TILE_SIZE;
    const closestX = clamp(cx, rx, rx + TILE_SIZE);
    const closestY = clamp(cy, ry, ry + TILE_SIZE);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  private canPlaceDirtAt(tx: number, ty: number): boolean {
    if (tx <= 0 || ty <= 0 || tx >= this.map.width - 1 || ty >= this.map.height - 1) {
      return false;
    }
    const idx = ty * this.map.width + tx;
    if (
      isWallTile(this.map, tx, ty) ||
      this.map.solidPropGrid[idx] !== 0 ||
      this.dirtBlocks.has(idx)
    ) {
      return false;
    }
    // Keep Altar pedestal, divine light, and totems unobstructed
    if (tx === this.map.altarZone.tx && ty === this.map.altarZone.ty) return false;
    if (
      this.divineLight &&
      Math.floor(this.divineLight.x / TILE_SIZE) === tx &&
      Math.floor(this.divineLight.y / TILE_SIZE) === ty
    ) {
      return false;
    }
    for (const p of this.pickups) {
      if ((p.kind === 'totem' || p.kind === 'gift') && p.tx === tx && p.ty === ty) return false;
    }
    if (this.circleIntersectsTile(this.px, this.py, 6.2, tx, ty)) return false;
    for (const e of this.entities) {
      if (this.circleIntersectsTile(e.x, e.y, ENTITIES[e.kind].radius + 0.5, tx, ty)) {
        return false;
      }
    }
    return true;
  }

  private getDirtTargetTile(forBreak: boolean): { tx: number; ty: number } {
    if (this.usingMouseAim) {
      const ox = Math.round(this.camX - this.viewW / 2);
      const oy = Math.round(this.camY - this.viewH / 2);
      const wx = ox + this.mouseNormX * this.viewW;
      const wy = oy + this.mouseNormY * this.viewH;
      const dx = wx - this.px;
      const dy = wy - this.py;
      const maxReach = ENDER_DRAGON_STATS.placeReachTiles * TILE_SIZE;
      const dist = Math.hypot(dx, dy);
      const clampedX = dist > maxReach ? this.px + (dx / dist) * maxReach : wx;
      const clampedY = dist > maxReach ? this.py + (dy / dist) * maxReach : wy;
      return {
        tx: Math.floor(clampedX / TILE_SIZE),
        ty: Math.floor(clampedY / TILE_SIZE),
      };
    }

    const ca = Math.cos(this.aimAngle);
    const sa = Math.sin(this.aimAngle);
    if (forBreak) {
      const probes = [18, 30, 42, 54];
      for (const d of probes) {
        const tx = Math.floor((this.px + ca * d) / TILE_SIZE);
        const ty = Math.floor((this.py + sa * d) / TILE_SIZE);
        if (this.hasDirtBlock(tx, ty)) return { tx, ty };
      }
    } else {
      const probes = [ENDER_DRAGON_STATS.keyboardPlaceDist, 24, 46];
      for (const d of probes) {
        const tx = Math.floor((this.px + ca * d) / TILE_SIZE);
        const ty = Math.floor((this.py + sa * d) / TILE_SIZE);
        if (this.canPlaceDirtAt(tx, ty)) return { tx, ty };
      }
    }

    return {
      tx: Math.floor((this.px + ca * ENDER_DRAGON_STATS.keyboardPlaceDist) / TILE_SIZE),
      ty: Math.floor((this.py + sa * ENDER_DRAGON_STATS.keyboardPlaceDist) / TILE_SIZE),
    };
  }

  private playDirtSound(isPlace: boolean, destroyed = true): void {
    if (this.dirtSoundCooldown > 0) return;
    this.dirtSoundCooldown = isPlace ? 0.045 : 0.04;
    if (isPlace) {
      this.audio.playDirtPlace();
    } else {
      this.audio.playDirtBreak(destroyed);
    }
  }

  private spawnDirtCrumbs(tx: number, ty: number, count: number): void {
    if (this.particles.length >= 260) return;
    const cx = (tx + 0.5) * TILE_SIZE;
    const cy = (ty + 0.5) * TILE_SIZE;
    const colors = ['#866043', '#966c4a', '#6c4b32', '#a67a54', '#7d7a76'];
    const actual = Math.min(count, 260 - this.particles.length);
    for (let i = 0; i < actual; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 16 + Math.random() * 44;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 14,
        y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        life: 0.24 + Math.random() * 0.22,
        maxLife: 0.46,
        size: Math.random() < 0.55 ? 2 : 1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }

  private tryPlaceDirtBlock(): boolean {
    // ENDER_DRAGON_STATS.placeCooldown === 0 (no cooldown)
    const { tx, ty } = this.getDirtTargetTile(false);
    if (!this.canPlaceDirtAt(tx, ty)) return false;

    if (this.dirtBlocks.size >= ENDER_DRAGON_STATS.maxBlocks) {
      const oldestKey = this.dirtBlocks.keys().next().value;
      if (oldestKey !== undefined) {
        this.dirtBlocks.delete(oldestKey);
      }
    }

    const idx = ty * this.map.width + tx;
    this.dirtBlocks.set(idx, {
      tx,
      ty,
      hp: ENDER_DRAGON_STATS.blockMaxHp,
      maxHp: ENDER_DRAGON_STATS.blockMaxHp,
      variant: ((tx * 31 + ty * 17) >>> 0) % 4,
      hitFlash: 0.08,
    });

    // Gently push friendly non-flying companions out if a block appears right under them
    for (const pet of this.activePets) {
      if (pet.id === 'enderDragon') continue;
      if (this.circleIntersectsTile(pet.x, pet.y, 4.5, tx, ty)) {
        this.moveCircle(pet.x, pet.y, 4.5, (nx, ny) => {
          pet.x = nx;
          pet.y = ny;
        });
      }
    }
    for (const baby of this.babyFloppas) {
      if (this.circleIntersectsTile(baby.x, baby.y, 3.5, tx, ty)) {
        this.moveCircle(baby.x, baby.y, 3.5, (nx, ny) => {
          baby.x = nx;
          baby.y = ny;
        });
      }
    }
    for (const z of this.allyZombies) {
      if (this.circleIntersectsTile(z.x, z.y, 4.5, tx, ty)) {
        this.moveCircle(z.x, z.y, 4.5, (nx, ny) => {
          z.x = nx;
          z.y = ny;
        });
      }
    }

    const dragon = this.activePets.find((p) => p.id === 'enderDragon');
    if (dragon) {
      dragon.dragonCastTimer = 0.2;
      dragon.facing = (tx + 0.5) * TILE_SIZE >= dragon.x ? 1 : -1;
    }
    this.spawnDirtCrumbs(tx, ty, 5);
    this.spawnBurst((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, '#e879f9', 3);
    this.playDirtSound(true);
    return true;
  }

  private tryBreakDirtBlock(): boolean {
    const { tx, ty } = this.getDirtTargetTile(true);
    if (!this.hasDirtBlock(tx, ty)) return false;
    const broke = this.damageDirtBlock(tx, ty, 999);
    const dragon = this.activePets.find((p) => p.id === 'enderDragon');
    if (dragon) {
      dragon.dragonCastTimer = 0.16;
      dragon.facing = (tx + 0.5) * TILE_SIZE >= dragon.x ? 1 : -1;
    }
    return broke;
  }

  private damageDirtBlock(tx: number, ty: number, amount: number, silent = false): boolean {
    if (amount <= 0 || this.dirtBlocks.size === 0) return false;
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return false;
    const idx = ty * this.map.width + tx;
    const blk = this.dirtBlocks.get(idx);
    if (!blk) return false;
    blk.hp -= amount;
    blk.hitFlash = Math.max(blk.hitFlash, 0.11);
    if (blk.hp <= 0) {
      this.dirtBlocks.delete(idx);
      this.spawnDirtCrumbs(tx, ty, 9);
      if (!silent) this.playDirtSound(false, true);
      return true;
    }
    if (amount >= 0.75) {
      this.spawnDirtCrumbs(tx, ty, 3);
      if (!silent) this.playDirtSound(false, false);
    }
    return false;
  }

  private updateEnderDragonMovement(
    pet: ActivePet,
    dt: number,
    slotIdx: number,
    distToPlayer: number
  ): void {
    if (pet.dragonCastTimer > 0) {
      pet.dragonCastTimer = Math.max(0, pet.dragonCastTimer - dt);
    }
    const sideSign = slotIdx % 2 === 0 ? -1 : 1;
    const orbitAngle = this.aimAngle + Math.PI + sideSign * 0.78 + Math.sin(this.clock * 1.4) * 0.18;
    const hoverDist = 20 + Math.min(2, Math.floor(slotIdx / 2)) * 8;
    const goalX = this.px + Math.cos(orbitAngle) * hoverDist;
    const goalY = this.py + Math.sin(orbitAngle) * hoverDist * 0.72 - 4;

    if (distToPlayer > 220) {
      this.spawnBurst(pet.x, pet.y - 12, '#d946ef', 5);
      pet.x = goalX;
      pet.y = goalY;
      pet.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      pet.moving = false;
      this.spawnBurst(pet.x, pet.y - 12, '#ff9cf8', 4);
      return;
    }

    const dx = goalX - pet.x;
    const dy = goalY - pet.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 1.5) {
      const lerp = 1 - Math.exp(-dt * Math.max(6.5, this.stats.sprintSpeed / 22));
      const nx = pet.x + dx * lerp;
      const ny = pet.y + dy * lerp;
      // Dragon flies freely over player-placed dirt blocks
      this.moveCircle(
        nx,
        ny,
        3.5,
        (cx, cy) => {
          pet.x = cx;
          pet.y = cy;
        },
        true
      );
      pet.moving = dist > 6;
      if (pet.dragonCastTimer <= 0 && Math.abs(dx) > 2) {
        pet.facing = dx >= 0 ? 1 : -1;
      }
    } else {
      pet.moving = false;
      if (pet.dragonCastTimer <= 0) {
        pet.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      }
    }

    if (Math.random() < dt * (pet.dragonCastTimer > 0 ? 16 : 4.5) && this.particles.length < 220) {
      this.particles.push({
        x: pet.x + (Math.random() - 0.5) * 18,
        y: pet.y - 12 - Math.random() * 12,
        vx: (Math.random() - 0.5) * 10,
        vy: -7 - Math.random() * 9,
        life: 0.42,
        maxLife: 0.42,
        size: Math.random() < 0.35 ? 2 : 1,
        color: Math.random() < 0.55 ? '#e879f9' : '#9333ea',
      });
    }
  }

  private updateStandMovement(
    pet: ActivePet,
    dt: number,
    slotIdx: number,
    distToPlayer: number
  ): void {
    const sideSign = slotIdx % 2 === 0 ? 1 : -1;
    const backAngle = this.aimAngle + Math.PI + sideSign * 0.58;
    const hoverDist = 15 + Math.min(2, Math.floor(slotIdx / 2)) * 8;
    const idleX = this.px + Math.cos(backAngle) * hoverDist;
    const idleY = this.py + Math.sin(backAngle) * hoverDist * 0.72 - 1;

    if (distToPlayer > STAND_STATS.recallRange) {
      this.spawnBurst(pet.x, pet.y - 10, '#b98cff', 5);
      pet.x = this.px;
      pet.y = this.py;
      this.moveCircle(idleX, idleY, 4.5, (nx, ny) => {
        pet.x = nx;
        pet.y = ny;
      });
      pet.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      pet.moving = false;
      pet.standAttacking = false;
      pet.standTargetId = null;
      this.spawnBurst(pet.x, pet.y - 10, '#7cf7ff', 4);
      return;
    }

    const searchRange =
      pet.standTargetId !== null ? STAND_STATS.disengageRange : STAND_STATS.detectRange;
    const targetMatch = this.findStandTarget(this.px, this.py, searchRange, pet.standTargetId);

    let goalX = idleX;
    let goalY = idleY;
    let speed = Math.max(195, this.stats.sprintSpeed * 1.48);

    if (targetMatch) {
      const target = targetMatch.entity;
      const def = ENTITIES[target.kind];
      pet.standTargetId = target.id;
      const pToEx = target.x - this.px;
      const pToEy = target.y - this.py;
      const pToEDist = Math.max(0.001, Math.hypot(pToEx, pToEy));
      const standoff = STAND_STATS.standoffDist + def.radius;
      goalX = target.x - (pToEx / pToEDist) * standoff;
      goalY = target.y - (pToEy / pToEDist) * standoff;
      speed = Math.max(STAND_STATS.engageSpeed, this.stats.sprintSpeed * 1.35);
    } else {
      pet.standTargetId = null;
      pet.standAttacking = false;
      pet.standPunchCount = 0;
    }

    const dx = goalX - pet.x;
    const dy = goalY - pet.y;
    const distGoal = Math.hypot(dx, dy);

    if (distGoal > 2) {
      const step = Math.min(distGoal, speed * dt);
      let moveX = (dx / distGoal) * step;
      let moveY = (dy / distGoal) * step;

      if (!hasLineOfSight(this.map, pet.x, pet.y, goalX, goalY)) {
        const destX = targetMatch ? targetMatch.entity.x : this.px;
        const destY = targetMatch ? targetMatch.entity.y : this.py;
        const nextTile = findNextStepTile(
          this.map,
          Math.floor(pet.x / TILE_SIZE),
          Math.floor(pet.y / TILE_SIZE),
          Math.floor(destX / TILE_SIZE),
          Math.floor(destY / TILE_SIZE)
        );
        if (nextTile) {
          const tx = (nextTile.tx + 0.5) * TILE_SIZE - pet.x;
          const ty = (nextTile.ty + 0.5) * TILE_SIZE - pet.y;
          const td = Math.hypot(tx, ty);
          if (td > 0.01) {
            moveX = (tx / td) * step;
            moveY = (ty / td) * step;
          }
        }
      }

      this.moveCircleStepped(pet.x, pet.y, pet.x + moveX, pet.y + moveY, 4.5, (nx, ny) => {
        pet.x = nx;
        pet.y = ny;
      });
      pet.moving = distGoal > 5;
    } else {
      pet.moving = false;
    }

    if (targetMatch) {
      const target = targetMatch.entity;
      const def = ENTITIES[target.kind];
      const targetCy =
        isBossEntityKind(target.kind) ? target.y - 18 : target.y - 10;
      const distToTarget = Math.hypot(target.x - pet.x, target.y - pet.y);
      pet.facing = target.x >= pet.x ? 1 : -1;
      pet.standAngle = Math.atan2(targetCy - (pet.y - 11), target.x - pet.x);
      pet.standAttacking =
        distToTarget <= STAND_STATS.punchRange + def.radius &&
        hasLineOfSight(this.map, pet.x, pet.y - 4, target.x, target.y - 4);
    } else {
      pet.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      pet.standAngle = this.aimAngle;
      pet.standGlyphTimer -= dt;
      if (pet.standGlyphTimer <= 0 && this.standGlyphs.length < 14) {
        pet.standGlyphTimer = 1.9 + Math.random() * 1.5;
        this.standGlyphs.push({
          x: pet.x + (Math.random() < 0.5 ? -13 : 8) + (Math.random() - 0.5) * 3,
          y: pet.y - 19 - Math.random() * 5,
          vy: -10,
          life: 0.95,
          maxLife: 0.95,
          kind: 'go',
          color: Math.random() < 0.72 ? '#c77dff' : '#7cf7ff',
        });
      }
    }

    // Rising violet & cyan spirit aura sparks
    if (Math.random() < dt * (pet.standAttacking ? 24 : 7)) {
      const roll = Math.random();
      this.particles.push({
        x: pet.x + (Math.random() - 0.5) * 14,
        y: pet.y - 4 - Math.random() * 16,
        vx: (Math.random() - 0.5) * 12,
        vy: -14 - Math.random() * 18,
        life: 0.28,
        maxLife: 0.28,
        size: 1,
        color: roll < 0.5 ? '#c7a6ff' : roll < 0.82 ? '#7cf7ff' : '#ff7ab8',
      });
    }
  }

  private updateStarStand(dt: number): void {
    const standPet = this.activePets.find((p) => p.id === 'starStand') ?? null;
    if (!standPet) return;

    if (!standPet.standAttacking) {
      standPet.standPunchCooldown = Math.max(0, standPet.standPunchCooldown - dt);
      return;
    }

    standPet.standPunchCooldown -= dt;
    let hitsThisTick = 0;

    while (standPet.standPunchCooldown <= 0 && hitsThisTick < 4) {
      hitsThisTick++;
      const targetMatch = this.findStandTarget(
        standPet.x,
        standPet.y,
        STAND_STATS.punchRange + 8,
        standPet.standTargetId
      );
      if (!targetMatch) {
        standPet.standAttacking = false;
        standPet.standTargetId = null;
        standPet.standPunchCooldown = 0;
        break;
      }

      const { index: targetIdx, entity: e } = targetMatch;
      const def = ENTITIES[e.kind];
      const isMega = isBossEntityKind(e.kind);
      const isSafe = e.kind === 'safe';
      const targetCy = isMega ? e.y - 18 : e.y - 10;
      const originX = standPet.x;
      const originY = standPet.y - 11;
      const adx = e.x - originX;
      const ady = targetCy - originY;
      const aLen = Math.max(0.001, Math.hypot(adx, ady));
      const dirX = adx / aLen;
      const dirY = ady / aLen;
      const angle = Math.atan2(ady, adx);

      standPet.facing = adx >= 0 ? 1 : -1;
      standPet.standAngle = angle;
      standPet.standTargetId = e.id;
      standPet.standPunchCount++;

      // Exact 0.5 damage per rapid punch (scaled by permanent divine damage blessing)
      this.applyEntityDamage(e, STAND_STATS.punchDamage * this.stats.damageMultiplier, true);
      e.hitFlash = Math.max(e.hitFlash, 0.065);

      if (!isSafe) {
        const kb = STAND_STATS.punchKnockback * (isMega ? 0.28 : 1);
        this.moveCircle(e.x + dirX * kb, e.y + dirY * kb, def.radius, (nx, ny) => {
          e.x = nx;
          e.y = ny;
        });
        // Keep the Stand tightly pressed into punching distance while the player stays near
        if (Math.hypot(e.x - this.px, e.y - this.py) <= STAND_STATS.disengageRange + def.radius) {
          this.moveCircle(
            standPet.x + dirX * (kb * 0.55),
            standPet.y + dirY * (kb * 0.55),
            4.5,
            (nx, ny) => {
              standPet.x = nx;
              standPet.y = ny;
            }
          );
        }
      }

      // Spawn a dense fan of overlapping blurred afterimage fists (anime barrage look)
      const perpX = -dirY;
      const perpY = dirX;
      const spreadAmp = isMega ? 8.5 : 5.2;
      const fistCount = isMega ? 3 : 2;
      for (let f = 0; f < fistCount; f++) {
        if (this.standFists.length >= 48) this.standFists.shift();
        const side = ((standPet.standPunchCount + f) % 2 === 0 ? 1 : -1);
        const shoulderLat = side * (2.5 + Math.random() * spreadAmp);
        const startDist = 4 + Math.random() * 5;
        const jitterAngle = angle + (Math.random() - 0.5) * 0.26;
        const fSpeed = 245 + Math.random() * 110;
        const maxLife = 0.075 + Math.random() * 0.035;
        this.standFists.push({
          x: originX + dirX * startDist + perpX * shoulderLat,
          y: originY + dirY * startDist + perpY * shoulderLat,
          vx: Math.cos(jitterAngle) * fSpeed,
          vy: Math.sin(jitterAngle) * fSpeed,
          angle: jitterAngle,
          life: maxLife,
          maxLife,
          tint: ((standPet.standPunchCount + f) % 3) as 0 | 1 | 2,
        });
      }

      // Randomized impact shockwave ring and sparks right on the target
      const hitJitterLat = (Math.random() - 0.5) * (isMega ? 14 : 8);
      const hitJitterY = (Math.random() - 0.5) * (isMega ? 14 : 7);
      const hitX = e.x - dirX * (def.radius * 0.45) + perpX * hitJitterLat;
      const hitY = targetCy + hitJitterY;
      if (this.standRings.length >= 18) this.standRings.shift();
      this.standRings.push({
        x: hitX,
        y: hitY,
        maxRadius: isMega ? 6.5 : 5,
        life: 0.1,
        maxLife: 0.1,
        color: isSafe
          ? '#fff099'
          : standPet.standPunchCount % 2 === 0
            ? '#7cf7ff'
            : '#e0c2ff',
      });
      this.spawnBurst(
        hitX,
        hitY,
        isSafe ? '#ffe066' : standPet.standPunchCount % 3 === 0 ? '#ff7ab8' : '#c7a6ff',
        2
      );

      // Periodic crisp "ORA!" burst (immediate on punch 1, then every 4 punches)
      if (
        (standPet.standPunchCount === 1 || standPet.standPunchCount % 4 === 0) &&
        this.standGlyphs.length < 14
      ) {
        const oraColors = ['#d8b8ff', '#7cf7ff', '#ff94c4'];
        this.standGlyphs.push({
          x: hitX + (Math.random() - 0.5) * 14,
          y: hitY - 8 - Math.random() * 6,
          vy: -20,
          life: 0.34,
          maxLife: 0.34,
          kind: 'ora',
          color: oraColors[standPet.standPunchCount % oraColors.length],
        });
      }

      this.shakeMag = Math.max(this.shakeMag, isMega ? 1.1 : 0.65);

      if (this.standPunchSoundCooldown <= 0) {
        this.audio.playStandPunch(standPet.standPunchCount, isSafe);
        this.standPunchSoundCooldown = 0.054;
      }

      if (e.hp <= 0) {
        this.standRings.push({
          x: e.x,
          y: targetCy,
          maxRadius: isMega ? 16 : 11,
          life: 0.18,
          maxLife: 0.18,
          color: isSafe ? '#fff3a8' : '#7cf7ff',
        });
        this.standGlyphs.push({
          x: e.x,
          y: targetCy - 12,
          vy: -24,
          life: 0.45,
          maxLife: 0.45,
          kind: 'ora',
          color: '#fff2a6',
        });
        this.shakeMag = Math.max(this.shakeMag, isMega ? 3.2 : 1.9);
        this.handleEntityDefeated(targetIdx, e, true);
        standPet.standTargetId = null;
      } else if (!isSafe) {
        e.state = 'chase';
        e.targetTx = Math.floor(this.px / TILE_SIZE);
        e.targetTy = Math.floor(this.py / TILE_SIZE);
        e.searchTimer = 5;
      }

      standPet.standPunchCooldown += STAND_STATS.punchInterval;
    }
  }

  private updateJojoPet(dt: number): void {
    const jojoPet = this.activePets.find((p) => p.id === 'dinoJojoPet') ?? null;
    if (!jojoPet) return;

    jojoPet.jojoPunchCooldown = Math.max(0, jojoPet.jojoPunchCooldown - dt);

    // Pick nearest non-ghost hostile entity (only Star Platinum can harm Ghosts)
    let targetIdx = -1;
    let bestDist: number = JOJO_DINO_PET_STATS.detectRange;
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (e.kind === 'ghost' || e.kind === 'goldenEntity') continue;
      if (e.id === jojoPet.jojoTargetId) {
        const d = Math.hypot(e.x - jojoPet.x, e.y - jojoPet.y);
        if (d <= JOJO_DINO_PET_STATS.detectRange + 14) {
          targetIdx = i;
          bestDist = d;
          break;
        }
      }
    }
    if (targetIdx < 0) {
      for (let i = 0; i < this.entities.length; i++) {
        const e = this.entities[i];
        if (e.kind === 'ghost' || e.kind === 'goldenEntity') continue;
        const d = Math.hypot(e.x - jojoPet.x, e.y - jojoPet.y);
        if (d < bestDist) {
          bestDist = d;
          targetIdx = i;
        }
      }
    }

    if (targetIdx < 0) {
      jojoPet.jojoAttacking = false;
      jojoPet.jojoTargetId = null;
      return;
    }

    const e = this.entities[targetIdx];
    const def = ENTITIES[e.kind];
    const isBoss = isBossEntityKind(e.kind);
    const isSafe = e.kind === 'safe';
    const targetCy = isBoss ? e.y - 18 : e.y - 10;
    const dx = e.x - jojoPet.x;
    const dy = targetCy - (jojoPet.y - 10);
    const angle = Math.atan2(dy, dx);
    jojoPet.facing = dx >= 0 ? 1 : -1;
    jojoPet.jojoPunchAngle = angle;
    jojoPet.jojoTargetId = e.id;

    if (bestDist > JOJO_DINO_PET_STATS.punchRange + def.radius) {
      jojoPet.jojoAttacking = false;
      return;
    }

    jojoPet.jojoAttacking = true;
    if (jojoPet.jojoPunchCooldown > 0) return;

    jojoPet.jojoPunchCooldown = JOJO_DINO_PET_STATS.punchInterval;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    const dirX = dx / len;
    const dirY = dy / len;

    // Allied mini Stand uses default isStand=false so ONLY Star Platinum can damage Ghosts
    this.applyEntityDamage(e, JOJO_DINO_PET_STATS.punchDamage * this.stats.damageMultiplier);
    e.hitFlash = Math.max(e.hitFlash, 0.08);

    if (!isSafe) {
      const kb = JOJO_DINO_PET_STATS.knockback * (isBoss ? 0.25 : 1);
      this.moveCircle(e.x + dirX * kb, e.y + dirY * kb, def.radius, (nx, ny) => {
        e.x = nx;
        e.y = ny;
      });
    }

    // Purple/gold punch FX
    if (this.standFists.length < 48) {
      const fSpeed = 210 + Math.random() * 80;
      this.standFists.push({
        x: jojoPet.x + dirX * 8 + (Math.random() - 0.5) * 6,
        y: jojoPet.y - 10 + dirY * 6 + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * fSpeed,
        vy: Math.sin(angle) * fSpeed,
        angle,
        life: 0.085,
        maxLife: 0.085,
        tint: Math.random() < 0.5 ? 0 : 1,
      });
    }
    this.spawnBurst(
      e.x - dirX * (def.radius * 0.4),
      targetCy,
      Math.random() < 0.5 ? '#c084fc' : '#facc15',
      2
    );
    if (this.standPunchSoundCooldown <= 0) {
      this.audio.playStandPunch(Math.floor(this.clock * 12), isSafe);
      this.standPunchSoundCooldown = 0.095;
    }

    if (e.hp <= 0) {
      this.standRings.push({
        x: e.x,
        y: targetCy,
        maxRadius: isBoss ? 14 : 9,
        life: 0.16,
        maxLife: 0.16,
        color: '#facc15',
      });
      this.handleEntityDefeated(targetIdx, e, false);
      jojoPet.jojoTargetId = null;
      jojoPet.jojoAttacking = false;
    } else if (!isSafe) {
      e.state = 'chase';
      e.targetTx = Math.floor(this.px / TILE_SIZE);
      e.targetTy = Math.floor(this.py / TILE_SIZE);
      e.searchTimer = 4;
    }
  }

  private updateSantaDino(dt: number): void {
    const santaPet = this.activePets.find((p) => p.id === 'dinoSanta') ?? null;
    if (!santaPet) return;
    if (santaPet.santaThrowTimer > 0) {
      santaPet.santaThrowTimer = Math.max(0, santaPet.santaThrowTimer - dt);
    }
    if (santaPet.santaThrowCooldown > 0) {
      santaPet.santaThrowCooldown = Math.max(0, santaPet.santaThrowCooldown - dt);
      return;
    }

    let target: Entity | null = null;
    let bestDist: number = SANTA_DINO_STATS.snowballRange;
    for (const e of this.entities) {
      if (e.kind === 'safe' || e.kind === 'ghost') continue;
      const d = Math.hypot(e.x - santaPet.x, e.y - santaPet.y);
      if (d >= bestDist || d < 1) continue;
      if (!hasLineOfSight(this.map, santaPet.x, santaPet.y - 6, e.x, e.y - 6)) continue;
      bestDist = d;
      target = e;
    }
    if (!target) return;

    const ty = isBossEntityKind(target.kind) ? target.y - 14 : target.y - 7;
    const ang = Math.atan2(ty - (santaPet.y - 7), target.x - santaPet.x);
    santaPet.facing = target.x >= santaPet.x ? 1 : -1;
    santaPet.santaThrowCooldown = SANTA_DINO_STATS.snowballCooldown;
    santaPet.santaThrowTimer = 0.24;

    const sx = santaPet.x + santaPet.facing * 8;
    const sy = santaPet.y - 7;
    const spd = 250;
    this.bullets.push({
      x: sx,
      y: sy,
      prevX: sx,
      prevY: sy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      life: 0.9,
      damage: SANTA_DINO_STATS.snowballDamage * this.stats.damageMultiplier,
      knockback: SANTA_DINO_STATS.snowballKnockback,
      isIce: true,
      freezeDuration: SANTA_DINO_STATS.freezeDuration,
      bossFreezeDuration: SANTA_DINO_STATS.bossFreezeDuration,
      color: '#ffffff',
      trailColor: '#9ef0ff',
    });
    this.spawnBurst(sx, sy, '#e0fbff', 4);
    this.spawnBurst(sx, sy, '#dc2626', 2);
    this.audio.playIceShot();
  }

  private updateMageDino(dt: number): void {
    const magePet = this.activePets.find((p) => p.id === 'dinoMage') ?? null;
    if (this.mageEffectSoundCooldown > 0) {
      this.mageEffectSoundCooldown = Math.max(0, this.mageEffectSoundCooldown - dt);
    }
    if (magePet) {
      if (magePet.mageBoltCooldown > 0) {
        magePet.mageBoltCooldown = Math.max(0, magePet.mageBoltCooldown - dt);
      }
      if (magePet.mageAuraCooldown > 0) {
        magePet.mageAuraCooldown = Math.max(0, magePet.mageAuraCooldown - dt);
      }
      if (magePet.mageCastTimer > 0) {
        magePet.mageCastTimer = Math.max(0, magePet.mageCastTimer - dt);
      }
    }

    // Ability 1: Ranged arcane staff bolt at nearest visible hostile entity
    if (magePet && magePet.mageBoltCooldown <= 0) {
      let target: Entity | null = null;
      let bestDist: number = MAGE_DINO_STATS.boltRange;
      for (const e of this.entities) {
        if (e.kind === 'safe' || e.kind === 'ghost') continue;
        const d = Math.hypot(e.x - magePet.x, e.y - magePet.y);
        if (d >= bestDist || d < 1) continue;
        if (!hasLineOfSight(this.map, magePet.x, magePet.y - 6, e.x, e.y - 6)) continue;
        bestDist = d;
        target = e;
      }
      if (target) {
        const ty =
          isBossEntityKind(target.kind) ? target.y - 16 : target.y - 8;
        const dx = target.x - magePet.x;
        const dy = ty - (magePet.y - 12);
        const len = Math.max(0.001, Math.hypot(dx, dy));
        magePet.facing = dx >= 0 ? 1 : -1;
        magePet.mageCastAngle = Math.atan2(dy, dx);
        magePet.mageCastTimer = 0.28;
        let sx = magePet.x + magePet.facing * 12;
        let sy = magePet.y - 12;
        if (isWallTile(this.map, Math.floor(sx / TILE_SIZE), Math.floor((magePet.y - 4) / TILE_SIZE))) {
          sx = magePet.x;
        }
        const boltColors = ['#7cf7ff', '#c792ff', '#ffe066'];
        const color = boltColors[Math.floor(this.clock * 4) % boltColors.length];
        magePet.mageOrbColor = color;
        const spd = MAGE_DINO_STATS.boltSpeed;
        this.arcaneBolts.push({
          x: sx,
          y: sy,
          vx: (dx / len) * spd,
          vy: (dy / len) * spd,
          life: (MAGE_DINO_STATS.boltRange + 60) / spd,
          damage: MAGE_DINO_STATS.boltDamage * this.stats.damageMultiplier,
          knockback: MAGE_DINO_STATS.boltKnockback,
          color,
          age: 0,
        });
        magePet.mageBoltCooldown = MAGE_DINO_STATS.boltCooldown;
        this.audio.playMageBolt();
        this.spawnBurst(sx, sy, color, 5);
      }
    }

    // Ability 2: Periodic cloud pulse applying a random elemental effect to nearby hostile entities
    if (magePet && magePet.mageAuraCooldown <= 0) {
      let firstEffect: MageStatusEffect | null = null;
      const srcX = magePet.x + magePet.facing * 12;
      const srcY = magePet.y - 20;
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i];
        if (e.kind === 'safe') continue;
        if (Math.hypot(e.x - magePet.x, e.y - magePet.y) > MAGE_DINO_STATS.auraRange) continue;
        const effectPool: readonly MageStatusEffect[] =
          e.kind === 'ghost' ? ['ice', 'dizzy', 'electric'] : MAGE_STATUS_EFFECTS;
        const effect = effectPool[Math.floor(Math.random() * effectPool.length)];
        if (!firstEffect) firstEffect = effect;
        this.applyMageEffect(i, e, effect, srcX, srcY);
      }
      if (firstEffect) {
        const meta = MAGE_STATUS_META[firstEffect];
        magePet.mageOrbColor = meta.color;
        magePet.mageCastTimer = 0.38;
        magePet.mageAuraCooldown = MAGE_DINO_STATS.auraCooldown;
        this.mageRings.push({
          x: magePet.x,
          y: magePet.y - 10,
          maxRadius: MAGE_DINO_STATS.auraRange * 0.65,
          life: 0.42,
          maxLife: 0.42,
          color: meta.color,
        });
        if (this.mageEffectSoundCooldown <= 0) {
          this.audio.playMageEffect(firstEffect);
          this.mageEffectSoundCooldown = 0.35;
        }
      }
    }

    // Update flying arcane bolts
    const subSteps = 2;
    const stepDt = dt / subSteps;
    for (let i = this.arcaneBolts.length - 1; i >= 0; i--) {
      const b = this.arcaneBolts[i];
      b.age += dt;
      b.life -= dt;
      if (b.life <= 0) {
        this.spawnBurst(b.x, b.y, b.color, 4);
        this.arcaneBolts.splice(i, 1);
        continue;
      }
      if (Math.random() < dt * 36) {
        this.particles.push({
          x: b.x + (Math.random() - 0.5) * 3,
          y: b.y + (Math.random() - 0.5) * 3,
          vx: -b.vx * 0.08 + (Math.random() - 0.5) * 14,
          vy: -b.vy * 0.08 + (Math.random() - 0.5) * 14,
          life: 0.22,
          maxLife: 0.22,
          size: 1,
          color: Math.random() < 0.35 ? '#ffffff' : b.color,
        });
      }

      let removed = false;
      for (let s = 0; s < subSteps; s++) {
        b.x += b.vx * stepDt;
        b.y += b.vy * stepDt;
        if (isWallTile(this.map, Math.floor(b.x / TILE_SIZE), Math.floor((b.y + 4) / TILE_SIZE))) {
          this.spawnBurst(b.x, b.y, b.color, 5);
          this.audio.playMageBoltHit();
          removed = true;
          break;
        }
        for (let j = this.entities.length - 1; j >= 0; j--) {
          const e = this.entities[j];
          if (e.kind === 'safe' || b.hitEntities?.has(e)) continue;
          const def = ENTITIES[e.kind];
          const isBoss = isBossEntityKind(e.kind);
          const ey = isBoss ? e.y - 16 : e.y - 8;
          if (Math.hypot(b.x - e.x, b.y - ey) > def.radius + 6) continue;

          if (e.kind === 'ghost') {
            this.notifyGhostImmune(e, b.x, b.y);
            this.spawnBurst(b.x, b.y, '#9bf2ea', 3);
            if (!b.hitEntities) b.hitEntities = new Set();
            b.hitEntities.add(e);
            continue;
          }

          this.applyEntityDamage(e, b.damage, false);
          e.hitFlash = 0.14;
          const bLen = Math.max(1, Math.hypot(b.vx, b.vy));
          const kb = b.knockback * (isBoss ? 0.28 : 1);
          this.moveCircle(
            e.x + (b.vx / bLen) * kb,
            e.y + (b.vy / bLen) * kb,
            def.radius,
            (nx, ny) => {
              e.x = nx;
              e.y = ny;
            }
          );
          this.spawnBurst(b.x, b.y, b.color, 7);
          this.spawnBurst(b.x, b.y, '#ffffff', 3);
          this.audio.playMageBoltHit();

          if (e.hp <= 0) {
            this.handleEntityDefeated(j, e);
          } else {
            e.state = 'chase';
            e.targetTx = Math.floor(this.px / TILE_SIZE);
            e.targetTy = Math.floor(this.py / TILE_SIZE);
            e.searchTimer = 5;
          }
          removed = true;
          break;
        }
        if (removed) break;
      }
      if (removed) {
        this.arcaneBolts.splice(i, 1);
      }
    }

    for (let i = this.mageRings.length - 1; i >= 0; i--) {
      this.mageRings[i].life -= dt;
      if (this.mageRings[i].life <= 0) {
        this.mageRings.splice(i, 1);
      }
    }
    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) {
        this.lightningArcs.splice(i, 1);
      }
    }
  }

  private applyMageEffect(
    index: number,
    e: Entity,
    effect: MageStatusEffect,
    srcX: number,
    srcY: number
  ): void {
    const isBoss = isBossEntityKind(e.kind);
    const meta = MAGE_STATUS_META[effect];
    const ey = isBoss ? e.y - 16 : e.y - 9;

    if (effect === 'fire') {
      e.burnTimer = Math.max(e.burnTimer ?? 0, MAGE_DINO_STATS.burnDuration);
      e.burnTick = Math.min(e.burnTick ?? 0.25, 0.25);
    } else if (effect === 'ice') {
      e.freezeTimer = Math.max(
        e.freezeTimer,
        isBoss ? MAGE_DINO_STATS.bossFreezeDuration : MAGE_DINO_STATS.freezeDuration
      );
    } else if (effect === 'poison') {
      e.poisonTimer = Math.max(e.poisonTimer ?? 0, MAGE_DINO_STATS.poisonDuration);
      e.poisonTick = Math.min(e.poisonTick ?? 0.3, 0.3);
    } else if (effect === 'dizzy') {
      e.dizzyTimer = Math.max(
        e.dizzyTimer ?? 0,
        isBoss ? MAGE_DINO_STATS.bossDizzyDuration : MAGE_DINO_STATS.dizzyDuration
      );
      e.dizzyPhase = Math.random() * Math.PI * 2;
      e.lungeWindup = 0;
      e.orbWindup = 0;
    } else {
      // Electric burst with jagged pixel lightning arc from staff tip
      const segments = 5;
      const pts: Array<{ x: number; y: number }> = [{ x: srcX, y: srcY }];
      for (let s = 1; s < segments; s++) {
        const t = s / segments;
        pts.push({
          x: srcX + (e.x - srcX) * t + (Math.random() - 0.5) * 14,
          y: srcY + (ey - srcY) * t + (Math.random() - 0.5) * 14,
        });
      }
      pts.push({ x: e.x, y: ey });
      this.lightningArcs.push({ points: pts, life: 0.22, maxLife: 0.22 });

      e.shockTimer = Math.max(e.shockTimer ?? 0, MAGE_DINO_STATS.shockDuration);
      e.shockTick = MAGE_DINO_STATS.shockTickInterval;
      e.stunTimer = Math.max(
        e.stunTimer,
        isBoss ? MAGE_DINO_STATS.bossShockStunDuration : MAGE_DINO_STATS.shockStunDuration
      );
      if (
        this.applyEntityDamage(
          e,
          MAGE_DINO_STATS.shockBurstDamage * this.stats.damageMultiplier,
          false,
          true
        )
      ) {
        e.hitFlash = Math.max(e.hitFlash, 0.16);
      }
    }

    this.spawnBurst(e.x, ey, meta.color, 6);
    this.spawnBurst(e.x, ey, meta.accent, 3);
    this.addFloatingText(e.x, isBoss ? e.y - 34 : e.y - 24, meta.label, meta.accent);

    if (e.hp <= 0) {
      this.handleEntityDefeated(index, e);
    }
  }

  private pushJaggedArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    life = 0.2,
    jitter = 13
  ): void {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const segments = Math.max(3, Math.min(7, Math.round(dist / 22)));
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    for (let s = 1; s < segments; s++) {
      const t = s / segments;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningArcs.push({ points: pts, life, maxLife: life, color });
  }

  private updateElectricDino(dt: number): void {
    const pet = this.activePets.find((p) => p.id === 'dinoElectric') ?? null;
    if (!pet) return;

    if (pet.electricChainCooldown > 0) {
      pet.electricChainCooldown = Math.max(0, pet.electricChainCooldown - dt);
    }
    if (pet.electricSurgeCooldown > 0) {
      pet.electricSurgeCooldown = Math.max(0, pet.electricSurgeCooldown - dt);
    }
    if (pet.electricZapTimer > 0) {
      pet.electricZapTimer = Math.max(0, pet.electricZapTimer - dt);
    }

    const originX = pet.x;
    const originY = pet.y - 8;

    // Ability 1: Chain lightning arcing up to 3 hostile entities
    if (pet.electricChainCooldown <= 0) {
      let first: Entity | null = null;
      let bestDist: number = ELECTRIC_DINO_STATS.chainRange;
      for (const e of this.entities) {
        if (e.kind === 'safe' || (e.kind === 'ghost' && e.id !== this.grabbedByGhostId)) continue;
        const d = Math.hypot(e.x - pet.x, e.y - pet.y);
        if (d >= bestDist || d < 1) continue;
        if (!hasLineOfSight(this.map, pet.x, pet.y - 6, e.x, e.y - 6)) continue;
        bestDist = d;
        first = e;
      }

      if (first) {
        const chain: Entity[] = [first];
        const visited = new Set<Entity>([first]);
        while (chain.length < ELECTRIC_DINO_STATS.chainMaxTargets) {
          const prev = chain[chain.length - 1];
          let next: Entity | null = null;
          let jumpBest: number = ELECTRIC_DINO_STATS.chainJumpRange;
          for (const e of this.entities) {
            if (e.kind === 'safe' || visited.has(e)) continue;
            const d = Math.hypot(e.x - prev.x, e.y - prev.y);
            if (d < jumpBest) {
              jumpBest = d;
              next = e;
            }
          }
          if (!next) break;
          visited.add(next);
          chain.push(next);
        }

        pet.facing = first.x >= pet.x ? 1 : -1;
        pet.electricZapTimer = 0.28;
        pet.electricChainCooldown = ELECTRIC_DINO_STATS.chainCooldown;

        const dmg = ELECTRIC_DINO_STATS.chainDamage * this.stats.damageMultiplier;
        const defeated = new Set<Entity>();
        let prevX = originX + pet.facing * 7;
        let prevY = originY - 1;
        for (let k = 0; k < chain.length; k++) {
          const e = chain[k];
          const isBoss = isBossEntityKind(e.kind);
          const ey = isBoss ? e.y - 16 : e.y - 9;
          this.pushJaggedArc(prevX, prevY, e.x, ey, k === 0 ? '#ffe84d' : '#7cf7ff', 0.22, 13);
          const damaged = this.applyEntityDamage(e, dmg, false, true);
          if (damaged) {
            e.hitFlash = Math.max(e.hitFlash, 0.16);
          } else {
            this.notifyGhostImmune(e, e.x, ey);
          }
          e.stunTimer = Math.max(
            e.stunTimer,
            isBoss
              ? ELECTRIC_DINO_STATS.chainBossStunDuration
              : ELECTRIC_DINO_STATS.chainStunDuration
          );
          e.shockTimer = Math.max(e.shockTimer ?? 0, ELECTRIC_DINO_STATS.shockDuration);
          e.shockTick = Math.min(
            e.shockTick ?? MAGE_DINO_STATS.shockTickInterval,
            MAGE_DINO_STATS.shockTickInterval
          );
          this.spawnBurst(e.x, ey, '#ffe84d', 5);
          this.spawnBurst(e.x, ey, '#7cf7ff', 4);
          if (e.hp <= 0) {
            defeated.add(e);
          } else {
            e.state = 'chase';
            e.targetTx = Math.floor(this.px / TILE_SIZE);
            e.targetTy = Math.floor(this.py / TILE_SIZE);
            e.searchTimer = 5;
          }
          prevX = e.x;
          prevY = ey;
        }
        if (defeated.size > 0) {
          for (let i = this.entities.length - 1; i >= 0; i--) {
            if (defeated.has(this.entities[i])) {
              this.handleEntityDefeated(i, this.entities[i]);
            }
          }
        }
        this.spawnBurst(originX + pet.facing * 7, originY - 1, '#ffe84d', 4);
        this.audio.playElectricZap(false);
      }
    }

    // Ability 2: Defensive radial voltage surge when a hostile entity gets close
    if (pet.electricSurgeCooldown <= 0) {
      let triggered = false;
      const surgeDmg = ELECTRIC_DINO_STATS.surgeDamage * this.stats.damageMultiplier;
      for (let i = this.entities.length - 1; i >= 0; i--) {
        const e = this.entities[i];
        if (e.kind === 'safe') continue;
        const dx = e.x - pet.x;
        const dy = e.y - pet.y;
        const dist = Math.hypot(dx, dy);
        if (dist > ELECTRIC_DINO_STATS.surgeRange) continue;
        triggered = true;

        const isBoss = isBossEntityKind(e.kind);
        const def = ENTITIES[e.kind];
        const ey = isBoss ? e.y - 16 : e.y - 9;
        const len = Math.max(1, dist);
        const kb = ELECTRIC_DINO_STATS.surgeKnockback * (isBoss ? 0.3 : 1);
        this.moveCircle(e.x + (dx / len) * kb, e.y + (dy / len) * kb, def.radius, (nx, ny) => {
          e.x = nx;
          e.y = ny;
        });
        const damaged = this.applyEntityDamage(e, surgeDmg, false, true);
        if (damaged) {
          e.hitFlash = Math.max(e.hitFlash, 0.18);
        } else {
          this.notifyGhostImmune(e, e.x, ey);
        }
        e.stunTimer = Math.max(
          e.stunTimer,
          isBoss
            ? ELECTRIC_DINO_STATS.surgeBossStunDuration
            : ELECTRIC_DINO_STATS.surgeStunDuration
        );
        e.shockTimer = Math.max(e.shockTimer ?? 0, ELECTRIC_DINO_STATS.shockDuration);
        e.shockTick = Math.min(
          e.shockTick ?? MAGE_DINO_STATS.shockTickInterval,
          MAGE_DINO_STATS.shockTickInterval
        );
        this.pushJaggedArc(originX, originY, e.x, ey, '#ffe84d', 0.24, 15);
        this.spawnBurst(e.x, ey, '#ffe84d', 6);
        this.spawnBurst(e.x, ey, '#7cf7ff', 4);
        if (e.hp <= 0) {
          this.handleEntityDefeated(i, e);
        }
      }
      if (triggered) {
        pet.electricZapTimer = 0.36;
        pet.electricSurgeCooldown = ELECTRIC_DINO_STATS.surgeCooldown;
        this.mageRings.push({
          x: originX,
          y: originY,
          maxRadius: ELECTRIC_DINO_STATS.surgeRange,
          life: 0.34,
          maxLife: 0.34,
          color: '#ffe84d',
        });
        this.spawnBurst(originX, originY, '#ffe84d', 8);
        this.spawnBurst(originX, originY, '#7cf7ff', 6);
        this.shakeMag = Math.max(this.shakeMag, 2.4);
        this.audio.playElectricZap(true);
      }
    }
  }

  private findFloppaTarget(
    originX: number,
    originY: number,
    range: number,
    preferredId: number | null = null
  ): { index: number; entity: Entity } | null {
    let best: { index: number; entity: Entity; score: number } | null = null;
    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      // Skip bonus safes and Fantasmas (only Star Platinum can harm/kill ghosts)
      if (e.kind === 'safe' || e.kind === 'ghost' || e.hp <= 0) continue;
      const def = ENTITIES[e.kind];
      const d = Math.hypot(e.x - originX, e.y - originY);
      if (d > range + def.radius) continue;
      if (d > 34 && !hasLineOfSight(this.map, originX, originY - 4, e.x, e.y - 4)) continue;
      const score = e.id === preferredId ? d - 12 : d;
      if (!best || score < best.score) {
        best = { index: i, entity: e, score };
      }
    }
    return best ? { index: best.index, entity: best.entity } : null;
  }

  private updateFloppaMovement(
    pet: ActivePet,
    dt: number,
    slotIdx: number,
    distToPlayer: number
  ): void {
    if (pet.floppaScratchTimer > 0) {
      pet.floppaScratchTimer = Math.max(0, pet.floppaScratchTimer - dt);
    }

    const totalPets = this.activePets.length;
    if (distToPlayer > FLOPPA_STATS.recallRange) {
      const off = this.getPetSpawnOffset(slotIdx, totalPets);
      this.spawnBurst(pet.x, pet.y - 6, '#eab98a', 5);
      pet.x = this.px;
      pet.y = this.py;
      this.moveCircle(this.px + off.dx, this.py + off.dy, 4.5, (nx, ny) => {
        pet.x = nx;
        pet.y = ny;
      });
      pet.facing = off.dx <= 0 ? 1 : -1;
      pet.moving = false;
      pet.floppaTargetId = null;
      this.spawnBurst(pet.x, pet.y - 6, '#fff0c7', 4);
      return;
    }

    const searchRange =
      pet.floppaTargetId !== null ? FLOPPA_STATS.disengageRange : FLOPPA_STATS.detectRange;
    const targetMatch = this.findFloppaTarget(this.px, this.py, searchRange, pet.floppaTargetId);

    let goalX = pet.x;
    let goalY = pet.y;
    let speed = 0;

    if (targetMatch) {
      const target = targetMatch.entity;
      const def = ENTITIES[target.kind];
      pet.floppaTargetId = target.id;
      const tdx = pet.x - target.x;
      const tdy = pet.y - target.y;
      const tLen = Math.hypot(tdx, tdy);
      const standoff = FLOPPA_STATS.standoffDist + def.radius;
      if (tLen > 0.01) {
        goalX = target.x + (tdx / tLen) * standoff;
        goalY = target.y + (tdy / tLen) * standoff;
      } else {
        goalX = target.x - standoff;
        goalY = target.y;
      }
      speed = Math.max(FLOPPA_STATS.engageSpeed, this.stats.sprintSpeed * 1.42);
    } else {
      pet.floppaTargetId = null;
      const followDist = 20 + slotIdx * 16;
      let accum = 0;
      let foundTrail = false;
      for (let i = this.petTrail.length - 1; i > 0; i--) {
        const a = this.petTrail[i];
        const b = this.petTrail[i - 1];
        accum += Math.hypot(a.x - b.x, a.y - b.y);
        if (accum >= followDist) {
          goalX = b.x;
          goalY = b.y;
          foundTrail = true;
          break;
        }
      }
      if (!foundTrail) {
        const off = this.getPetSpawnOffset(slotIdx, totalPets);
        goalX = this.px + off.dx;
        goalY = this.py + off.dy;
      }
      if (Math.hypot(goalX - pet.x, goalY - pet.y) > 4) {
        const catchup = clamp((distToPlayer - followDist) / 52, 0, 1);
        speed =
          this.stats.walkSpeed * 1.02 +
          (this.stats.sprintSpeed * 1.42 - this.stats.walkSpeed * 1.02) * catchup;
      }
    }

    let sepX = 0;
    let sepY = 0;
    for (const other of this.activePets) {
      if (other === pet || (this.petHeld && other.id === 'dinoFire')) continue;
      const sdx = pet.x - other.x;
      const sdy = pet.y - other.y;
      const sd = Math.hypot(sdx, sdy);
      if (sd > 0.01 && sd < 14) {
        const push = (14 - sd) * 0.45;
        sepX += (sdx / sd) * push;
        sepY += (sdy / sd) * push;
      }
    }

    const dx = goalX - pet.x;
    const dy = goalY - pet.y;
    const distGoal = Math.hypot(dx, dy);

    if (speed > 0 && distGoal > 2) {
      const step = Math.min(distGoal, speed * dt);
      let moveX = (dx / distGoal) * step;
      let moveY = (dy / distGoal) * step;
      if (!hasLineOfSight(this.map, pet.x, pet.y, goalX, goalY)) {
        const destX = targetMatch ? targetMatch.entity.x : this.px;
        const destY = targetMatch ? targetMatch.entity.y : this.py;
        const nextTile = findNextStepTile(
          this.map,
          Math.floor(pet.x / TILE_SIZE),
          Math.floor(pet.y / TILE_SIZE),
          Math.floor(destX / TILE_SIZE),
          Math.floor(destY / TILE_SIZE)
        );
        if (nextTile) {
          const tx = (nextTile.tx + 0.5) * TILE_SIZE - pet.x;
          const ty = (nextTile.ty + 0.5) * TILE_SIZE - pet.y;
          const td = Math.hypot(tx, ty);
          if (td > 0.01) {
            moveX = (tx / td) * step;
            moveY = (ty / td) * step;
          }
        }
      }
      const sepFactor = Math.min(1, dt * 6);
      const prevX = pet.x;
      this.moveCircleStepped(
        pet.x,
        pet.y,
        pet.x + moveX + sepX * sepFactor,
        pet.y + moveY + sepY * sepFactor,
        4.5,
        (nx, ny) => {
          pet.x = nx;
          pet.y = ny;
        }
      );
      pet.moving = distGoal > 4;
      if (targetMatch) {
        if (Math.abs(targetMatch.entity.x - pet.x) > 1.5) {
          pet.facing = targetMatch.entity.x >= pet.x ? 1 : -1;
        }
      } else if (Math.abs(pet.x - prevX) > 0.12) {
        pet.facing = pet.x >= prevX ? 1 : -1;
      }
    } else {
      pet.moving = false;
      if (targetMatch) {
        if (Math.abs(targetMatch.entity.x - pet.x) > 1.5) {
          pet.facing = targetMatch.entity.x >= pet.x ? 1 : -1;
        }
      } else if (Math.abs(this.px - pet.x) > 4) {
        pet.facing = this.px >= pet.x ? 1 : -1;
      }
    }
  }

  private updateFloppa(dt: number): void {
    if (this.floppaScratchSoundCooldown > 0) {
      this.floppaScratchSoundCooldown = Math.max(0, this.floppaScratchSoundCooldown - dt);
    }
    if (this.floppaPopSoundCooldown > 0) {
      this.floppaPopSoundCooldown = Math.max(0, this.floppaPopSoundCooldown - dt);
    }
    for (let i = this.clawSlashes.length - 1; i >= 0; i--) {
      this.clawSlashes[i].life -= dt;
      if (this.clawSlashes[i].life <= 0) {
        this.clawSlashes.splice(i, 1);
      }
    }

    const floppaPet = this.activePets.find((p) => p.id === 'floppa') ?? null;
    if (floppaPet) {
      if (floppaPet.floppaScratchCooldown > 0) {
        floppaPet.floppaScratchCooldown = Math.max(0, floppaPet.floppaScratchCooldown - dt);
      }
      if (floppaPet.floppaScratchCooldown <= 0) {
        const hit = this.findFloppaTarget(
          floppaPet.x,
          floppaPet.y,
          FLOPPA_STATS.scratchRange,
          floppaPet.floppaTargetId
        );
        if (hit) {
          floppaPet.floppaScratchCooldown = FLOPPA_STATS.scratchCooldown;
          floppaPet.floppaScratchTimer = 0.18;
          floppaPet.floppaSwipeSign = floppaPet.floppaSwipeSign === 1 ? -1 : 1;
          const killed = this.performFloppaScratch(
            floppaPet.x,
            floppaPet.y,
            hit.index,
            hit.entity,
            false,
            floppaPet.floppaSwipeSign,
            (angle, facing) => {
              floppaPet.floppaScratchAngle = angle;
              floppaPet.facing = facing;
            }
          );
          if (killed) {
            floppaPet.floppaTargetId = null;
            floppaPet.happyTimer = Math.max(floppaPet.happyTimer, 0.85);
          }
        }
      }
    }

    // Snapshot count so newly cloned babies start hunting on the following tick
    const babyCount = this.babyFloppas.length;
    for (let i = 0; i < babyCount; i++) {
      const baby = this.babyFloppas[i];
      baby.age += dt;
      if (baby.scratchTimer > 0) baby.scratchTimer = Math.max(0, baby.scratchTimer - dt);
      if (baby.scratchCooldown > 0) baby.scratchCooldown = Math.max(0, baby.scratchCooldown - dt);

      const distToPlayer = Math.hypot(this.px - baby.x, this.py - baby.y);
      if (distToPlayer > FLOPPA_STATS.babyRecallRange) {
        const ang = (baby.id * 2.39996) % (Math.PI * 2);
        const rad = 18 + (i % 4) * 6;
        this.moveCircle(
          this.px + Math.cos(ang) * rad,
          this.py + Math.sin(ang) * rad,
          3.2,
          (nx, ny) => {
            baby.x = nx;
            baby.y = ny;
          }
        );
        baby.targetId = null;
        baby.moving = false;
        this.spawnBurst(baby.x, baby.y - 4, '#eab98a', 3);
        continue;
      }

      const targetMatch =
        this.findFloppaTarget(
          baby.x,
          baby.y,
          FLOPPA_STATS.babyLocalDetectRange,
          baby.targetId
        ) ??
        this.findFloppaTarget(
          this.px,
          this.py,
          FLOPPA_STATS.babyDetectRange,
          baby.targetId
        );

      let goalX = baby.x;
      let goalY = baby.y;
      let speed = 0;

      if (targetMatch) {
        const target = targetMatch.entity;
        const def = ENTITIES[target.kind];
        baby.targetId = target.id;
        // Spread babies in a playful golden-angle ring around the enemy
        const ringAngle = (baby.id * 2.39996) % (Math.PI * 2);
        const standoff = 7 + def.radius;
        goalX = target.x + Math.cos(ringAngle) * standoff;
        goalY = target.y + Math.sin(ringAngle) * standoff;
        speed = Math.max(FLOPPA_STATS.babyEngageSpeed, this.stats.sprintSpeed * 1.46);
      } else {
        baby.targetId = null;
        const ringIdx = Math.floor(i / 6);
        const slotAngle = this.aimAngle + Math.PI + ((i % 6) - 2.5) * 0.48 + ringIdx * 0.25;
        const followRadius = 24 + ringIdx * 13;
        goalX = this.px + Math.cos(slotAngle) * followRadius;
        goalY = this.py + Math.sin(slotAngle) * followRadius * 0.78 + 3;
        if (Math.hypot(goalX - baby.x, goalY - baby.y) > 4) {
          const catchup = clamp((distToPlayer - followRadius) / 48, 0, 1);
          speed =
            this.stats.walkSpeed * 1.05 +
            (this.stats.sprintSpeed * 1.48 - this.stats.walkSpeed * 1.05) * catchup;
        }
      }

      let sepX = 0;
      let sepY = 0;
      for (let k = 0; k < babyCount; k++) {
        if (k === i) continue;
        const other = this.babyFloppas[k];
        const sdx = baby.x - other.x;
        const sdy = baby.y - other.y;
        const sd = Math.hypot(sdx, sdy);
        if (sd > 0.01 && sd < 10) {
          const push = (10 - sd) * 0.55;
          sepX += (sdx / sd) * push;
          sepY += (sdy / sd) * push;
        }
      }

      const dx = goalX - baby.x;
      const dy = goalY - baby.y;
      const distGoal = Math.hypot(dx, dy);

      if (speed > 0 && distGoal > 2) {
        const step = Math.min(distGoal, speed * dt);
        let moveX = (dx / distGoal) * step;
        let moveY = (dy / distGoal) * step;
        if (!hasLineOfSight(this.map, baby.x, baby.y, goalX, goalY)) {
          const destX = targetMatch ? targetMatch.entity.x : this.px;
          const destY = targetMatch ? targetMatch.entity.y : this.py;
          const nextTile = findNextStepTile(
            this.map,
            Math.floor(baby.x / TILE_SIZE),
            Math.floor(baby.y / TILE_SIZE),
            Math.floor(destX / TILE_SIZE),
            Math.floor(destY / TILE_SIZE)
          );
          if (nextTile) {
            const tx = (nextTile.tx + 0.5) * TILE_SIZE - baby.x;
            const ty = (nextTile.ty + 0.5) * TILE_SIZE - baby.y;
            const td = Math.hypot(tx, ty);
            if (td > 0.01) {
              moveX = (tx / td) * step;
              moveY = (ty / td) * step;
            }
          }
        }
        const sepFactor = Math.min(1, dt * 7);
        const prevX = baby.x;
        this.moveCircleStepped(
          baby.x,
          baby.y,
          baby.x + moveX + sepX * sepFactor,
          baby.y + moveY + sepY * sepFactor,
          3.2,
          (nx, ny) => {
            baby.x = nx;
            baby.y = ny;
          }
        );
        baby.moving = distGoal > 3.5;
        if (targetMatch && Math.abs(targetMatch.entity.x - baby.x) > 1.2) {
          baby.facing = targetMatch.entity.x >= baby.x ? 1 : -1;
        } else if (Math.abs(baby.x - prevX) > 0.1) {
          baby.facing = baby.x >= prevX ? 1 : -1;
        }
      } else {
        if (Math.hypot(sepX, sepY) > 0.3) {
          const sepFactor = Math.min(1, dt * 6);
          this.moveCircle(baby.x + sepX * sepFactor, baby.y + sepY * sepFactor, 3.2, (nx, ny) => {
            baby.x = nx;
            baby.y = ny;
          });
        }
        baby.moving = false;
        if (targetMatch && Math.abs(targetMatch.entity.x - baby.x) > 1.2) {
          baby.facing = targetMatch.entity.x >= baby.x ? 1 : -1;
        } else if (Math.abs(this.px - baby.x) > 3) {
          baby.facing = this.px >= baby.x ? 1 : -1;
        }
      }

      if (baby.scratchCooldown <= 0) {
        const hit = this.findFloppaTarget(
          baby.x,
          baby.y,
          FLOPPA_STATS.babyScratchRange,
          baby.targetId
        );
        if (hit) {
          baby.scratchCooldown = FLOPPA_STATS.babyScratchCooldown;
          baby.scratchTimer = 0.16;
          baby.swipeSign = baby.swipeSign === 1 ? -1 : 1;
          const killed = this.performFloppaScratch(
            baby.x,
            baby.y,
            hit.index,
            hit.entity,
            true,
            baby.swipeSign,
            (angle, facing) => {
              baby.scratchAngle = angle;
              baby.facing = facing;
            }
          );
          if (killed) {
            baby.targetId = null;
          }
        }
      }
    }
  }

  private damageAllyZombie(index: number, amount: number, srcX: number, srcY: number): void {
    const z = this.allyZombies[index];
    if (!z || z.invulnTimer > 0) return;
    z.hp -= amount;
    z.invulnTimer = ALTAR_WAND_STATS.zombieInvuln;
    z.hitFlash = 0.14;
    const dx = z.x - srcX;
    const dy = z.y - srcY;
    const len = Math.max(0.01, Math.hypot(dx, dy));
    this.moveCircle(z.x + (dx / len) * 6, z.y + (dy / len) * 6, 4, (nx, ny) => {
      z.x = nx;
      z.y = ny;
    });
    if (z.hp <= 0) {
      if (this.particles.length < 240) {
        this.spawnBurst(z.x, z.y - 6, '#5ce69a', 5);
        this.spawnBurst(z.x, z.y - 6, '#ffe875', 3);
      }
      this.allyZombies.splice(index, 1);
    } else if (this.particles.length < 220) {
      this.spawnBurst(z.x, z.y - 6, '#b8ffd6', 2);
    }
  }

  private updateAllyZombies(dt: number): void {
    const count = this.allyZombies.length;
    if (count === 0) return;
    const useSampledSep = count > 48;

    for (let i = 0; i < count; i++) {
      const z = this.allyZombies[i];
      z.age += dt;
      if (z.invulnTimer > 0) z.invulnTimer = Math.max(0, z.invulnTimer - dt);
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.biteCooldown > 0) z.biteCooldown = Math.max(0, z.biteCooldown - dt);

      const distToPlayer = Math.hypot(this.px - z.x, this.py - z.y);
      if (distToPlayer > ALTAR_WAND_STATS.zombieRecallRange) {
        const ang = (z.id * 2.39996) % (Math.PI * 2);
        const rad = 18 + Math.min(48, Math.floor(i / 8) * 9);
        this.moveCircle(
          this.px + Math.cos(ang) * rad,
          this.py + Math.sin(ang) * rad,
          4,
          (nx, ny) => {
            z.x = nx;
            z.y = ny;
          }
        );
        z.targetId = null;
        z.moving = false;
        continue;
      }

      const targetMatch =
        this.findFloppaTarget(z.x, z.y, 132, z.targetId) ??
        this.findFloppaTarget(this.px, this.py, ALTAR_WAND_STATS.zombieDetectRange, z.targetId);

      let goalX = z.x;
      let goalY = z.y;
      let speed = 0;

      if (targetMatch) {
        const target = targetMatch.entity;
        const def = ENTITIES[target.kind];
        z.targetId = target.id;
        const ringAngle = (z.id * 2.39996) % (Math.PI * 2);
        const standoff = 8 + def.radius;
        goalX = target.x + Math.cos(ringAngle) * standoff;
        goalY = target.y + Math.sin(ringAngle) * standoff;
        speed = Math.max(ALTAR_WAND_STATS.zombieSpeed, this.stats.sprintSpeed * 1.18);
      } else {
        z.targetId = null;
        const ringIdx = Math.floor(i / 10);
        const slotAngle = this.aimAngle + Math.PI + ((i % 10) - 4.5) * 0.56 + ringIdx * 0.3;
        const followRadius = 26 + ringIdx * 11;
        goalX = this.px + Math.cos(slotAngle) * followRadius;
        goalY = this.py + Math.sin(slotAngle) * followRadius * 0.8 + 3;
        if (Math.hypot(goalX - z.x, goalY - z.y) > 5) {
          const catchup = clamp((distToPlayer - followRadius) / 52, 0, 1);
          speed =
            this.stats.walkSpeed + (Math.max(ALTAR_WAND_STATS.zombieSpeed, this.stats.sprintSpeed * 1.25) - this.stats.walkSpeed) * catchup;
        }
      }

      let sepX = 0;
      let sepY = 0;
      if (useSampledSep) {
        const step = Math.max(1, Math.floor(count / 8));
        const start = i % step;
        for (let k = start; k < count; k += step) {
          if (k === i) continue;
          const other = this.allyZombies[k];
          const sdx = z.x - other.x;
          const sdy = z.y - other.y;
          const sd = Math.hypot(sdx, sdy);
          if (sd > 0.01 && sd < 11) {
            const push = (11 - sd) * 0.7;
            sepX += (sdx / sd) * push;
            sepY += (sdy / sd) * push;
          }
        }
      } else {
        for (let k = 0; k < count; k++) {
          if (k === i) continue;
          const other = this.allyZombies[k];
          const sdx = z.x - other.x;
          const sdy = z.y - other.y;
          const sd = Math.hypot(sdx, sdy);
          if (sd > 0.01 && sd < 11) {
            const push = (11 - sd) * 0.55;
            sepX += (sdx / sd) * push;
            sepY += (sdy / sd) * push;
          }
        }
      }

      const dx = goalX - z.x;
      const dy = goalY - z.y;
      const distGoal = Math.hypot(dx, dy);

      if (speed > 0 && distGoal > 2) {
        const step = Math.min(distGoal, speed * dt);
        let moveX = (dx / distGoal) * step;
        let moveY = (dy / distGoal) * step;
        if (!useSampledSep && !hasLineOfSight(this.map, z.x, z.y, goalX, goalY)) {
          const destX = targetMatch ? targetMatch.entity.x : this.px;
          const destY = targetMatch ? targetMatch.entity.y : this.py;
          const nextTile = findNextStepTile(
            this.map,
            Math.floor(z.x / TILE_SIZE),
            Math.floor(z.y / TILE_SIZE),
            Math.floor(destX / TILE_SIZE),
            Math.floor(destY / TILE_SIZE)
          );
          if (nextTile) {
            const tx = (nextTile.tx + 0.5) * TILE_SIZE - z.x;
            const ty = (nextTile.ty + 0.5) * TILE_SIZE - z.y;
            const td = Math.hypot(tx, ty);
            if (td > 0.01) {
              moveX = (tx / td) * step;
              moveY = (ty / td) * step;
            }
          }
        }
        const sepFactor = Math.min(1, dt * 6);
        const prevX = z.x;
        this.moveCircle(
          z.x + moveX + sepX * sepFactor,
          z.y + moveY + sepY * sepFactor,
          4,
          (nx, ny) => {
            z.x = nx;
            z.y = ny;
          }
        );
        z.moving = distGoal > 3.5;
        if (targetMatch && Math.abs(targetMatch.entity.x - z.x) > 1.2) {
          z.facing = targetMatch.entity.x >= z.x ? 1 : -1;
        } else if (Math.abs(z.x - prevX) > 0.1) {
          z.facing = z.x >= prevX ? 1 : -1;
        }
      } else {
        z.moving = false;
        if (targetMatch && Math.abs(targetMatch.entity.x - z.x) > 1.2) {
          z.facing = targetMatch.entity.x >= z.x ? 1 : -1;
        } else if (Math.abs(this.px - z.x) > 3) {
          z.facing = this.px >= z.x ? 1 : -1;
        }
      }

      if (z.biteCooldown <= 0) {
        const hit = this.findFloppaTarget(
          z.x,
          z.y,
          ALTAR_WAND_STATS.zombieBiteRange,
          z.targetId
        );
        if (hit) {
          const target = hit.entity;
          const tDef = ENTITIES[target.kind];
          const tIsBoss = isBossEntityKind(target.kind);
          z.biteCooldown = ALTAR_WAND_STATS.zombieBiteCooldown;
          z.facing = target.x >= z.x ? 1 : -1;
          const dmg = ALTAR_WAND_STATS.zombieDamage * this.stats.damageMultiplier;
          if (this.applyEntityDamage(target, dmg, false)) {
            target.hitFlash = Math.max(target.hitFlash, 0.08);
            if (this.particles.length < 220) {
              this.spawnBurst(target.x, tIsBoss ? target.y - 16 : target.y - 8, '#7cf7b2', 2);
            }
            const bdx = target.x - z.x;
            const bdy = target.y - z.y;
            const bLen = Math.max(0.01, Math.hypot(bdx, bdy));
            const kb = tIsBoss ? 1.0 : 4.5;
            this.moveCircle(
              target.x + (bdx / bLen) * kb,
              target.y + (bdy / bLen) * kb,
              tDef.radius,
              (nx, ny) => {
                target.x = nx;
                target.y = ny;
              }
            );
            if (target.hp <= 0) {
              this.handleEntityDefeated(hit.index, target);
              z.targetId = null;
            }
          }
        }
      }
    }

    // Hostile entity contact can hurt & kill allied zombies (4 HP each)
    for (let i = this.allyZombies.length - 1; i >= 0; i--) {
      const z = this.allyZombies[i];
      if (z.invulnTimer > 0) continue;
      for (let j = 0; j < this.entities.length; j++) {
        const e = this.entities[j];
        if (
          e.kind === 'safe' ||
          e.kind === 'goldenEntity' ||
          e.kind === 'ghost' ||
          e.hp <= 0 ||
          e.stunTimer > 0 ||
          (!isBossEntityKind(e.kind) && e.freezeTimer > 0.8)
        ) {
          continue;
        }
        const def = ENTITIES[e.kind];
        if (Math.hypot(z.x - e.x, z.y - e.y) < def.radius + 7) {
          this.damageAllyZombie(i, 1, e.x, e.y);
          break;
        }
      }
    }
  }

  private performFloppaScratch(
    ax: number,
    ay: number,
    targetIdx: number,
    e: Entity,
    isBaby: boolean,
    flip: 1 | -1,
    onAim: (angle: number, facing: 1 | -1) => void
  ): boolean {
    const def = ENTITIES[e.kind];
    const isBoss = isBossEntityKind(e.kind);
    const targetCy = isBoss ? e.y - 16 : e.y - 9;
    const dx = e.x - ax;
    const dy = targetCy - (ay - (isBaby ? 4 : 7));
    const len = Math.max(0.001, Math.hypot(dx, dy));
    const dirX = dx / len;
    const dirY = dy / len;
    const angle = Math.atan2(dy, dx);
    const facing: 1 | -1 = dx >= 0 ? 1 : -1;
    onAim(angle, facing);

    const dmg =
      (isBaby ? FLOPPA_STATS.babyScratchDamage : FLOPPA_STATS.scratchDamage) *
      this.stats.damageMultiplier;
    if (!this.applyEntityDamage(e, dmg, false)) {
      return false;
    }

    e.hitFlash = Math.max(e.hitFlash, isBaby ? 0.1 : 0.14);
    const kb =
      (isBaby ? FLOPPA_STATS.babyScratchKnockback : FLOPPA_STATS.scratchKnockback) *
      (isBoss ? 0.28 : 1);
    this.moveCircle(e.x + dirX * kb, e.y + dirY * kb, def.radius, (nx, ny) => {
      e.x = nx;
      e.y = ny;
    });

    if (this.clawSlashes.length >= 28) this.clawSlashes.shift();
    this.clawSlashes.push({
      x: e.x - dirX * (def.radius * 0.25),
      y: targetCy + (Math.random() - 0.5) * (isBoss ? 10 : 4),
      angle,
      flip,
      life: 0.16,
      maxLife: 0.16,
      scale: isBaby ? 0.68 : 1.05,
    });
    this.spawnBurst(e.x, targetCy, '#fff2d1', isBaby ? 3 : 5);
    this.spawnBurst(e.x, targetCy, '#f0b169', isBaby ? 2 : 3);
    if (!isBaby) {
      this.shakeMag = Math.max(this.shakeMag, 1.2);
    }
    if (this.floppaScratchSoundCooldown <= 0) {
      this.audio.playFloppaScratch(isBaby);
      this.floppaScratchSoundCooldown = 0.075;
    }

    if (e.hp <= 0) {
      const killX = e.x;
      const killY = e.y;
      this.handleEntityDefeated(targetIdx, e);
      this.spawnBabyFloppa(killX, killY, facing, isBaby);
      return true;
    }

    e.state = 'chase';
    e.targetTx = Math.floor(this.px / TILE_SIZE);
    e.targetTy = Math.floor(this.py / TILE_SIZE);
    e.searchTimer = 5;
    return false;
  }

  private spawnBabyFloppa(x: number, y: number, facing: 1 | -1, fromBaby: boolean): void {
    if (this.babyFloppas.length >= FLOPPA_STATS.maxBabies) return;
    let sx = x;
    let sy = y;
    const jitterAng = Math.random() * Math.PI * 2;
    this.moveCircle(x + Math.cos(jitterAng) * 4, y + Math.sin(jitterAng) * 4, 3.2, (nx, ny) => {
      sx = nx;
      sy = ny;
    });
    const id = this.nextId++;
    this.babyFloppas.push({
      id,
      x: sx,
      y: sy,
      facing,
      moving: false,
      age: 0,
      phase: (id % 11) * 0.43,
      targetId: null,
      scratchCooldown: 0.25,
      scratchTimer: 0,
      scratchAngle: facing >= 0 ? 0 : Math.PI,
      swipeSign: id % 2 === 0 ? 1 : -1,
    });
    this.spawnBurst(sx, sy - 6, '#eab98a', 7);
    this.spawnBurst(sx, sy - 6, '#fff4d4', 5);
    this.addFloatingText(
      sx,
      sy - 18,
      fromBaby ? '¡Clon Floppa!' : '¡Bebé Floppa!',
      '#ffd996'
    );
    if (this.floppaPopSoundCooldown <= 0) {
      this.audio.playFloppaPop(fromBaby);
      this.floppaPopSoundCooldown = 0.16;
    }
  }

  private updateFireDino(dt: number): void {
    const firePet = this.activePets.find((p) => p.id === 'dinoFire') ?? null;
    if (firePet && firePet.fireballCooldown > 0) {
      firePet.fireballCooldown = Math.max(0, firePet.fireballCooldown - dt);
    }

    // Ability 1: Automatic fireballs at nearest visible hostile entity when walking free
    if (firePet && !this.petHeld && firePet.fireballCooldown <= 0) {
      let target: Entity | null = null;
      let bestDist: number = FIRE_DINO_STATS.fireballRange;
      for (const e of this.entities) {
        if (e.kind === 'safe' || e.kind === 'ghost') continue;
        const d = Math.hypot(e.x - firePet.x, e.y - firePet.y);
        if (d >= bestDist || d < 1) continue;
        if (!hasLineOfSight(this.map, firePet.x, firePet.y - 4, e.x, e.y - 4)) continue;
        bestDist = d;
        target = e;
      }
      if (target) {
        const ty =
          isBossEntityKind(target.kind) ? target.y - 16 : target.y - 8;
        const dx = target.x - firePet.x;
        const dy = ty - (firePet.y - 6);
        const len = Math.max(0.001, Math.hypot(dx, dy));
        firePet.facing = dx >= 0 ? 1 : -1;
        let sx = firePet.x + firePet.facing * 9;
        let sy = firePet.y - 6;
        if (isWallTile(this.map, Math.floor(sx / TILE_SIZE), Math.floor((sy + 3) / TILE_SIZE))) {
          sx = firePet.x;
          sy = firePet.y - 6;
        }
        const spd = FIRE_DINO_STATS.fireballSpeed;
        this.fireballs.push({
          x: sx,
          y: sy,
          vx: (dx / len) * spd,
          vy: (dy / len) * spd,
          life: (FIRE_DINO_STATS.fireballRange + 48) / spd,
          damage: FIRE_DINO_STATS.fireballDamage * this.stats.damageMultiplier,
          knockback: FIRE_DINO_STATS.fireballKnockback,
          age: 0,
        });
        firePet.fireballCooldown = FIRE_DINO_STATS.fireballCooldown;
        this.audio.playFireball();
        this.spawnBurst(sx, sy, '#ffb838', 4);
      }
    }

    // Update flying fireballs
    const subSteps = 2;
    const stepDt = dt / subSteps;
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.age += dt;
      fb.life -= dt;
      if (fb.life <= 0) {
        this.spawnBurst(fb.x, fb.y, '#ff8824', 4);
        this.fireballs.splice(i, 1);
        continue;
      }

      if (Math.random() < dt * 32) {
        this.particles.push({
          x: fb.x + (Math.random() - 0.5) * 4,
          y: fb.y + (Math.random() - 0.5) * 4,
          vx: -fb.vx * 0.1 + (Math.random() - 0.5) * 18,
          vy: -fb.vy * 0.1 - 8 + (Math.random() - 0.5) * 14,
          life: 0.24,
          maxLife: 0.24,
          size: Math.random() < 0.4 ? 2 : 1,
          color: Math.random() < 0.45 ? '#ffe47a' : '#ff6d14',
        });
      }

      let removed = false;
      for (let s = 0; s < subSteps; s++) {
        fb.x += fb.vx * stepDt;
        fb.y += fb.vy * stepDt;

        const ftx = Math.floor(fb.x / TILE_SIZE);
        const fty = Math.floor((fb.y + 2) / TILE_SIZE);
        if (isWallTile(this.map, ftx, fty)) {
          this.spawnBurst(fb.x, fb.y, '#ff7b1a', 6);
          this.spawnBurst(fb.x, fb.y, '#ffe066', 3);
          this.audio.playFireballHit();
          removed = true;
          break;
        }
        if (this.hasDirtBlock(ftx, fty)) {
          this.damageDirtBlock(ftx, fty, 2);
          this.spawnBurst(fb.x, fb.y, '#ff7b1a', 6);
          this.audio.playFireballHit();
          removed = true;
          break;
        }

        for (let j = this.entities.length - 1; j >= 0; j--) {
          const e = this.entities[j];
          if (e.kind === 'safe' || fb.hitEntities?.has(e)) continue;
          const def = ENTITIES[e.kind];
          const isMega = isBossEntityKind(e.kind);
          const ey = isMega ? e.y - 16 : e.y - 8;
          if (Math.hypot(fb.x - e.x, fb.y - ey) > def.radius + 6) continue;

          if (e.kind === 'ghost') {
            this.notifyGhostImmune(e, fb.x, fb.y);
            this.spawnBurst(fb.x, fb.y, '#9bf2ea', 3);
            if (!fb.hitEntities) fb.hitEntities = new Set();
            fb.hitEntities.add(e);
            continue;
          }

          this.applyEntityDamage(e, fb.damage, false);
          e.hitFlash = 0.16;
          const fLen = Math.max(1, Math.hypot(fb.vx, fb.vy));
          const kb = fb.knockback * (isMega ? 0.32 : 1);
          this.moveCircle(
            e.x + (fb.vx / fLen) * kb,
            e.y + (fb.vy / fLen) * kb,
            def.radius,
            (nx, ny) => {
              e.x = nx;
              e.y = ny;
            }
          );
          this.spawnBurst(fb.x, fb.y, '#ff6a14', 8);
          this.spawnBurst(fb.x, fb.y, '#ffe47a', 5);
          this.audio.playFireballHit();
          this.shakeMag = Math.max(this.shakeMag, 1.1);

          if (e.hp <= 0) {
            this.handleEntityDefeated(j, e);
          } else {
            e.state = 'chase';
            e.targetTx = Math.floor(this.px / TILE_SIZE);
            e.targetTy = Math.floor(this.py / TILE_SIZE);
            e.searchTimer = 5;
          }
          removed = true;
          break;
        }
        if (removed) break;
      }

      if (removed) {
        this.fireballs.splice(i, 1);
      }
    }

    // Ability 2: Continuous flamethrower cone while holding Fire Danuñor
    const wantsFlame =
      firePet !== null &&
      this.petHeld &&
      (this.mouseDown || this.touchFire || this.keys.has('KeyE'));

    if (!wantsFlame) {
      if (this.flameActive) {
        this.flameActive = false;
        this.audio.setFlamethrower(false);
      }
    } else {
      if (this.touchFire && !this.touchAimActive && !this.usingMouseAim) {
        this.autoAimAtNearest(FIRE_DINO_STATS.flamethrowerRange + 35);
      }
      if (!this.flameActive) {
        this.flameActive = true;
        this.audio.setFlamethrower(true);
      }
      this.shakeMag = Math.max(this.shakeMag, 0.9);

      const angle = this.aimAngle;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      let sx = this.px + ca * 13;
      let sy = this.py - 7 + sa * 11;
      if (isWallTile(this.map, Math.floor(sx / TILE_SIZE), Math.floor((sy + 3) / TILE_SIZE))) {
        sx = this.px + ca * 5;
        sy = this.py - 7 + sa * 4;
      }

      this.flameSpawnAccum = Math.min(5, this.flameSpawnAccum + dt * 66);
      while (this.flameSpawnAccum >= 1) {
        this.flameSpawnAccum -= 1;
        const spread = (Math.random() - 0.5) * FIRE_DINO_STATS.flamethrowerHalfAngle * 1.65;
        const pa = angle + spread;
        const spd = 175 + Math.random() * 85;
        const maxLife = 0.28 + Math.random() * 0.17;
        this.flamePuffs.push({
          x: sx + (Math.random() - 0.5) * 2,
          y: sy + (Math.random() - 0.5) * 2,
          vx: Math.cos(pa) * spd + this.pvx * 0.22,
          vy: Math.sin(pa) * spd + this.pvy * 0.22,
          life: maxLife,
          maxLife,
          size: 2.8 + Math.random() * 1.4,
        });
      }

      if (Math.random() < dt * 24) {
        const pa = angle + (Math.random() - 0.5) * FIRE_DINO_STATS.flamethrowerHalfAngle * 1.9;
        const spd = 120 + Math.random() * 90;
        this.particles.push({
          x: sx,
          y: sy,
          vx: Math.cos(pa) * spd,
          vy: Math.sin(pa) * spd - 10,
          life: 0.32,
          maxLife: 0.32,
          size: 1,
          color: Math.random() < 0.5 ? '#fff08a' : '#ff8c24',
        });
      }

      const dmg = FIRE_DINO_STATS.flamethrowerDps * dt * this.stats.damageMultiplier;
      for (let j = this.entities.length - 1; j >= 0; j--) {
        const e = this.entities[j];
        const def = ENTITIES[e.kind];
        const isMega = isBossEntityKind(e.kind);
        const isSafe = e.kind === 'safe';
        const bodyY = isMega ? e.y - 16 : e.y - 8;
        const dx = e.x - this.px;
        const dy = bodyY - (this.py - 7);
        const dist = Math.hypot(dx, dy);
        if (dist > FIRE_DINO_STATS.flamethrowerRange + def.radius) continue;

        if (dist > def.radius + 6) {
          const angTol = FIRE_DINO_STATS.flamethrowerHalfAngle + Math.atan2(def.radius + 3, dist);
          if (Math.abs(angleDiff(Math.atan2(dy, dx), angle)) > angTol) continue;
        }
        if (!hasLineOfSight(this.map, this.px, this.py - 4, e.x, e.y - 4)) continue;

        if (e.kind === 'ghost') {
          this.notifyGhostImmune(e, e.x, bodyY);
          if (Math.random() < dt * 16) {
            this.spawnBurst(e.x, bodyY, '#9bf2ea', 2);
          }
          continue;
        }

        this.applyEntityDamage(e, dmg, false);
        e.hitFlash = Math.max(e.hitFlash, 0.08);
        if (!isSafe) {
          const push = FIRE_DINO_STATS.flamethrowerKnockback * dt * (isMega ? 0.28 : 1);
          this.moveCircle(e.x + ca * push, e.y + sa * push, def.radius, (nx, ny) => {
            e.x = nx;
            e.y = ny;
          });
        }
        if (Math.random() < dt * 26) {
          this.spawnBurst(e.x, bodyY, isSafe ? '#ffe066' : '#ff9429', 2);
        }

        if (e.hp <= 0) {
          this.handleEntityDefeated(j, e);
        } else if (!isSafe) {
          e.state = 'chase';
          e.targetTx = Math.floor(this.px / TILE_SIZE);
          e.targetTy = Math.floor(this.py / TILE_SIZE);
          e.searchTimer = 5;
        }
      }
    }

    // Update flamethrower puffs
    for (let i = this.flamePuffs.length - 1; i >= 0; i--) {
      const pf = this.flamePuffs[i];
      pf.life -= dt;
      if (pf.life <= 0) {
        this.flamePuffs.splice(i, 1);
        continue;
      }
      const nx = pf.x + pf.vx * dt;
      const ny = pf.y + pf.vy * dt;
      if (isWallTile(this.map, Math.floor(nx / TILE_SIZE), Math.floor((ny + 3) / TILE_SIZE))) {
        pf.vx *= -0.15;
        pf.vy *= -0.15;
        pf.life = Math.min(pf.life, 0.06);
      } else {
        pf.x = nx;
        pf.y = ny;
        pf.vx *= 0.94;
        pf.vy *= 0.94;
      }
      pf.size += dt * 11;
    }
  }

  private collectPickup(index: number, collectorPet?: ActivePet): void {
    const p = this.pickups[index];
    if (!p) return;
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);

    this.pickupsCollected++;
    if (p.kind !== 'gift') {
      this.audio.playPickup(p.kind);
    }

    if (p.kind === 'tape') {
      const reward = Math.round(50 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(p.x, p.y, '#f0cc54', 10);
      this.addFloatingText(p.x, p.y - 10, `+${reward}`, '#ffe066');
    } else if (p.kind === 'almond') {
      const healed = this.hp < this.stats.maxHp;
      if (healed) this.hp = Math.min(this.stats.maxHp, this.hp + 1);
      this.stamina = this.stats.maxStamina;
      const reward = Math.round(35 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(p.x, p.y, '#64d191', 12);
      this.addFloatingText(
        p.x,
        p.y - 10,
        healed ? `+1 vida · +${reward}` : `+${reward}`,
        '#8be8b0'
      );
    } else if (p.kind === 'battery') {
      this.boostTimer = 5.5;
      this.stamina = this.stats.maxStamina;
      const reward = Math.round(25 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(p.x, p.y, '#ffe875', 10);
      this.addFloatingText(p.x, p.y - 10, `Impulso · +${reward}`, '#ffe875');
    } else if (p.kind === 'beacon') {
      this.hasBeacon = false;
      this.beaconTimer = 42;
      const reward = Math.round(150 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(p.x, p.y, '#ffe066', 20);
      this.shakeMag = Math.max(this.shakeMag, 3);
      this.addFloatingText(p.x, p.y - 12, `+${reward} pts`, '#fff099');
      this.showToast(`Señal recuperada (+${reward} pts)`, 'good');
    } else if (p.kind === 'totem') {
      this.totemsCollected++;
      const reward = Math.round(100 * this.getTotalMultiplier());
      this.bonusScore += reward;
      this.spawnBurst(p.x, p.y - 6, '#ffe885', 20);
      this.spawnBurst(p.x, p.y - 6, '#86dfff', 10);
      this.spawnBurst(p.x, p.y - 6, '#ffffff', 8);
      this.shakeMag = Math.max(this.shakeMag, 3);
      this.addFloatingText(
        p.x,
        p.y - 14,
        `+1 Tótem (${this.totemsCollected}/${TOTEMS_REQUIRED})`,
        '#fff099'
      );
      if (this.totemsCollected >= TOTEMS_REQUIRED) {
        this.spawnAngelDino();
      } else {
        this.showToast(
          `Tótem recogido (${this.totemsCollected}/${TOTEMS_REQUIRED})`,
          'good'
        );
      }
    } else if (p.kind === 'gift') {
      this.giftsCollected++;
      const pts = Math.round(CHRISTMAS_GIFT_REWARD.pointsPerGift * this.getTotalMultiplier());
      const souls = CHRISTMAS_GIFT_REWARD.soulsPerGift;
      this.bonusScore += pts;
      this.soulsEarned += souls;
      this.spawnBurst(p.x, p.y - 6, '#dc2626', 10);
      this.spawnBurst(p.x, p.y - 6, '#22c55e', 9);
      this.spawnBurst(p.x, p.y - 6, '#ffd84d', 9);
      this.spawnBurst(p.x, p.y - 6, '#f8fafc', 6);
      this.shakeMag = Math.max(this.shakeMag, 2.5);
      this.addFloatingText(
        p.x,
        p.y - 14,
        `+1 Regalo (${this.giftsCollected}/${CHRISTMAS_GIFTS_REQUIRED})`,
        '#ffd84d'
      );
      if (this.giftsCollected >= CHRISTMAS_GIFTS_REQUIRED) {
        const hadSanta = this.save.unlockedPets.includes('dinoSanta');
        const hadXmasMachete = this.save.hasChristmasMachete;
        this.callbacks.onChristmasCompleted?.();
        this.audio.playChristmasUnlock();
        this.shakeMag = Math.max(this.shakeMag, 6.5);
        this.vibrate(45);
        this.spawnBurst(this.px, this.py - 10, '#dc2626', 24);
        this.spawnBurst(this.px, this.py - 10, '#22c55e', 22);
        this.spawnBurst(this.px, this.py - 10, '#ffd84d', 20);
        this.spawnBurst(this.px, this.py - 10, '#f8fafc', 16);
        if (!hadSanta || !hadXmasMachete) {
          this.addFloatingText(
            this.px,
            this.py - 28,
            '¡Papá Noel y Machete de Navidad!',
            '#ffd84d'
          );
          this.showToast(
            '¡10/10 Regalos! Desbloqueaste a Danuñor Papá Noel y el Machete de Navidad',
            'good'
          );
        } else {
          const bonusPts = Math.round(
            CHRISTMAS_GIFT_REWARD.repeatBonusPoints * this.getTotalMultiplier()
          );
          this.bonusScore += bonusPts;
          this.soulsEarned += CHRISTMAS_GIFT_REWARD.repeatBonusSouls;
          this.showToast(
            `¡10/10 Regalos! Bono navideño (+${formatPoints(bonusPts)} pts, +${CHRISTMAS_GIFT_REWARD.repeatBonusSouls} almas)`,
            'good'
          );
        }
      } else {
        this.audio.playGiftCollect(this.giftsCollected);
        this.showToast(
          `Regalo navideño (${this.giftsCollected}/${CHRISTMAS_GIFTS_REQUIRED}) · +${souls} almas`,
          'good'
        );
      }
    }

    for (const pet of this.activePets) {
      if (pet.targetPickupId === p.id) {
        pet.targetPickupId = null;
        pet.stuckTimer = 0;
      }
    }

    if (collectorPet) {
      const isFirePet = collectorPet.id === 'dinoFire';
      const isElectricPet = collectorPet.id === 'dinoElectric';
      const isStandPet = collectorPet.id === 'starStand';
      const isMagePet = collectorPet.id === 'dinoMage';
      const isSantaPet = collectorPet.id === 'dinoSanta';
      const isGodPet = collectorPet.id === 'dinoGod';
      const isFloppaPet = collectorPet.id === 'floppa';
      collectorPet.happyTimer = 1.1;
      collectorPet.targetPickupId = null;
      this.spawnBurst(
        collectorPet.x,
        collectorPet.y - (isStandPet || isMagePet || isGodPet ? 12 : 6),
        isGodPet
          ? '#ffd84d'
          : isSantaPet
            ? '#dc2626'
            : isFirePet
            ? '#ff8c38'
            : isElectricPet
              ? '#ffe84d'
              : isFloppaPet
                ? '#eab98a'
                : isStandPet
                  ? '#c7a6ff'
                  : isMagePet
                    ? '#c792ff'
                    : '#9ae2fb',
        4
      );
      this.spawnBurst(
        collectorPet.x,
        collectorPet.y - (isStandPet || isMagePet || isGodPet ? 15 : 8),
        isGodPet
          ? '#fff9db'
          : isFirePet
            ? '#ffe28a'
          : isElectricPet
            ? '#7cf7ff'
            : isFloppaPet
              ? '#fff2cf'
              : isStandPet
                ? '#7cf7ff'
                : isMagePet
                  ? '#ffe066'
                  : '#f27da7',
        2
      );
      if (isStandPet) {
        this.audio.playSoulCollect(false);
      } else if (isMagePet) {
        this.audio.playMageBoltHit();
      } else if (isElectricPet) {
        this.audio.playPetChirp();
      } else {
        this.audio.playPetChirp();
      }
    }

    const kind = p.kind;
    this.pickups.splice(index, 1);

    // Keep the giant map replenished with non-beacon, non-totem, non-gift pickups
    if (kind !== 'beacon' && kind !== 'totem' && kind !== 'gift') {
      const spot = findRandomWalkableTile(this.map, ptx, pty, 22, 54);
      this.addPickup(kind, spot.tx, spot.ty);
    }
    this.emitHud();
  }

  private updatePickups(): void {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (Math.hypot(this.px - p.x, this.py - p.y) <= 13.5) {
        this.collectPickup(i);
        continue;
      }
      for (const pet of this.activePets) {
        if (Math.hypot(pet.x - p.x, pet.y - p.y) <= PET_FETCH_STATS.grabRadius) {
          this.collectPickup(i, pet);
          break;
        }
      }
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const ai = this.afterimages[i];
      ai.alpha -= dt * 3.1;
      if (ai.alpha <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }

    for (let i = this.standFists.length - 1; i >= 0; i--) {
      const f = this.standFists[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.standFists.splice(i, 1);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.88;
      f.vy *= 0.88;
    }

    for (let i = this.standRings.length - 1; i >= 0; i--) {
      const r = this.standRings[i];
      r.life -= dt;
      if (r.life <= 0) this.standRings.splice(i, 1);
    }

    for (let i = this.standGlyphs.length - 1; i >= 0; i--) {
      const g = this.standGlyphs[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.standGlyphs.splice(i, 1);
        continue;
      }
      g.y += g.vy * dt;
      g.vy *= 0.94;
    }
  }

  private revealFog(wx: number, wy: number, radiusTiles: number): void {
    const cx = Math.floor(wx / TILE_SIZE);
    const cy = Math.floor(wy / TILE_SIZE);
    const r2 = radiusTiles * radiusTiles;
    const minX = Math.max(0, cx - radiusTiles);
    const maxX = Math.min(this.map.width - 1, cx + radiusTiles);
    const minY = Math.max(0, cy - radiusTiles);
    const maxY = Math.min(this.map.height - 1, cy + radiusTiles);

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        const dx = tx - cx;
        const dy = ty - cy;
        if (dx * dx + dy * dy > r2) continue;
        const i = ty * this.map.width + tx;
        if (this.map.explored[i] === 0) {
          this.map.explored[i] = 1;
          if (this.map.walls[i] === 0) {
            this.map.exploredCount++;
          }
        }
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.phase === 'HEAVEN') {
      this.renderHeaven(ctx);
      return;
    }

    const shakeX = this.shakeMag > 0.1 ? (Math.random() - 0.5) * this.shakeMag : 0;
    const shakeY = this.shakeMag > 0.1 ? (Math.random() - 0.5) * this.shakeMag : 0;
    const ox = Math.floor(this.camX - this.viewW / 2 + shakeX);
    const oy = Math.floor(this.camY - this.viewH / 2 + shakeY);

    ctx.fillStyle = '#12100a';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const startTx = Math.max(0, Math.floor(ox / TILE_SIZE) - 1);
    const endTx = Math.min(this.map.width - 1, Math.ceil((ox + this.viewW) / TILE_SIZE) + 1);
    const startTy = Math.max(0, Math.floor(oy / TILE_SIZE) - 1);
    const endTy = Math.min(this.map.height - 1, Math.ceil((oy + this.viewH) / TILE_SIZE) + 1);

    // 1. Draw floor tiles & 2.5D walls
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const i = ty * this.map.width + tx;
        const secId = SECTOR_ORDER[this.map.sectors[i]];
        const variant = this.map.variants[i];
        const sx = tx * TILE_SIZE - ox;
        const sy = ty * TILE_SIZE - oy;

        if (this.map.walls[i] === 0) {
          ctx.drawImage(this.sprites.floors[secId][variant], sx, sy);

          // Cast architectural drop-shadow from north & west walls
          if (isWallTile(this.map, tx, ty - 1)) {
            ctx.fillStyle = 'rgba(10, 8, 3, 0.34)';
            ctx.fillRect(sx, sy, TILE_SIZE, 5);
          }
          if (isWallTile(this.map, tx - 1, ty)) {
            ctx.fillStyle = 'rgba(10, 8, 3, 0.2)';
            ctx.fillRect(sx, sy, 3, TILE_SIZE);
          }
        } else {
          const exposedSouth = !isWallTile(this.map, tx, ty + 1);
          if (exposedSouth) {
            ctx.drawImage(this.sprites.wallFaces[secId][variant], sx, sy);
            const decal = this.map.decals.get(i);
            if (decal) drawWallDecal(ctx, decal, sx, sy, this.clock);
          } else {
            ctx.drawImage(this.sprites.wallCaps[secId][variant], sx, sy);
          }

          // Subtle 1px wall-cap edge highlights bordering open space
          ctx.fillStyle = SECTORS[secId].wallTopEdge;
          if (!isWallTile(this.map, tx, ty - 1)) ctx.fillRect(sx, sy, TILE_SIZE, 1);
          if (!isWallTile(this.map, tx - 1, ty)) {
            ctx.fillRect(sx, sy, 1, exposedSouth ? 8 : TILE_SIZE);
          }
          if (!isWallTile(this.map, tx + 1, ty)) {
            ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, exposedSouth ? 8 : TILE_SIZE);
          }
        }
      }
    }

    // Special boss zone hazard markings on the floor
    for (const sz of this.map.specialZones) {
      const zcx = Math.round(sz.x - ox);
      const zcy = Math.round(sz.y - oy);
      if (zcx < -140 || zcx > this.viewW + 140 || zcy < -140 || zcy > this.viewH + 140) {
        continue;
      }
      const pulse = 0.22 + Math.sin(this.clock * 2.6) * 0.06;
      ctx.strokeStyle = `rgba(170, 42, 34, ${(pulse + 0.14).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(zcx - 96, zcy - 96, 192, 192);
      ctx.strokeStyle = `rgba(195, 52, 42, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(zcx - 42, zcy - 42, 84, 84);
      ctx.fillStyle = `rgba(180, 38, 32, ${(pulse + 0.08).toFixed(3)})`;
      ctx.fillRect(zcx - 10, zcy - 1, 20, 2);
      ctx.fillRect(zcx - 1, zcy - 10, 2, 20);
      ctx.fillRect(zcx - 4, zcy - 4, 8, 8);
      ctx.fillStyle = `rgba(30, 12, 10, ${(pulse + 0.12).toFixed(3)})`;
      ctx.fillRect(zcx - 2, zcy - 2, 4, 4);
    }

    // Special Altar de los Danuñors chamber floor markings
    const az = this.map.altarZone;
    const acx = Math.round(az.x - ox);
    const acy = Math.round(az.y - oy);
    if (acx > -170 && acx < this.viewW + 170 && acy > -170 && acy < this.viewH + 170) {
      const pulse = 0.28 + Math.sin(this.clock * 2.8) * 0.08;
      ctx.fillStyle = 'rgba(20, 14, 30, 0.34)';
      ctx.fillRect(acx - 108, acy - 108, 216, 216);
      ctx.strokeStyle = `rgba(232, 198, 88, ${(pulse + 0.16).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(acx - 104, acy - 104, 208, 208);
      ctx.strokeStyle = `rgba(155, 108, 245, ${(pulse + 0.12).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(acx - 54, acy - 54, 108, 108);
      // 4 cardinal boss rune pips around the center dais
      const runeColors = ['#4caf50', '#e63946', '#8b5cf6', '#ffe066'];
      const runeOffsets: Array<[number, number]> = [
        [-38, -38],
        [38, -38],
        [-38, 38],
        [38, 38],
      ];
      for (let r = 0; r < 4; r++) {
        const cleared = this.save.defeatedAltarBosses.includes(ALTAR_BOSS_ORDER[r]);
        const [rx, ry] = runeOffsets[r];
        ctx.fillStyle = cleared ? runeColors[r] : `rgba(140, 122, 178, ${pulse.toFixed(3)})`;
        ctx.fillRect(acx + rx - 3, acy + ry - 3, 6, 6);
        ctx.fillStyle = cleared ? '#fff7cf' : 'rgba(22, 16, 32, 0.8)';
        ctx.fillRect(acx + rx - 1, acy + ry - 1, 2, 2);
      }
      ctx.strokeStyle = `rgba(255, 224, 102, ${(pulse + 0.06).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(acx, acy, 34, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Floor-level flat props (puddles, vents, papers, fallen tiles)
    for (let i = 0; i < this.map.props.length; i++) {
      const prop = this.map.props[i];
      if (prop.solid) break; // Sorted flat first
      if (
        prop.x < ox - 24 ||
        prop.x > ox + this.viewW + 24 ||
        prop.y < oy - 24 ||
        prop.y > oy + this.viewH + 24
      ) {
        continue;
      }
      ctx.drawImage(
        this.sprites.props[prop.kind][prop.variant],
        Math.round(prop.x - 12 - ox),
        Math.round(prop.y - 12 - oy)
      );
    }

    // 3. Subtle overhead fluorescent floor reflection patches
    for (let i = 0; i < this.map.lights.length; i++) {
      const lt = this.map.lights[i];
      if (
        lt.x < ox - 16 ||
        lt.x > ox + this.viewW + 16 ||
        lt.y < oy - 16 ||
        lt.y > oy + this.viewH + 16
      ) {
        continue;
      }
      const strength = this.getLightIntensity(lt.mode, lt.phase);
      if (strength < 0.25) continue;
      ctx.fillStyle = lt.color;
      ctx.globalAlpha = 0.08 * strength;
      ctx.fillRect(Math.round(lt.x - 10 - ox), Math.round(lt.y - 4 - oy), 20, 8);
      ctx.globalAlpha = 1;
    }

    // 4. Dash afterimages
    for (const ai of this.afterimages) {
      const sp = this.sprites.skins[this.save.equippedSkin][ai.dir][ai.frame];
      ctx.save();
      ctx.globalAlpha = ai.alpha * 0.65;
      ctx.drawImage(sp, Math.round(ai.x - 8 - ox), Math.round(ai.y - 17 - oy));
      ctx.restore();
    }

    // 5. Depth-sorted actors (solid props, pickups, player, entities)
    interface DrawItem {
      y: number;
      draw: () => void;
    }
    const drawList: DrawItem[] = [];

    // Player-placed Minecraft dirt blocks (visible viewport tiles only)
    if (this.dirtBlocks.size > 0) {
      const dMinTx = Math.max(0, Math.floor(ox / TILE_SIZE) - 1);
      const dMaxTx = Math.min(this.map.width - 1, Math.ceil((ox + this.viewW) / TILE_SIZE) + 1);
      const dMinTy = Math.max(0, Math.floor(oy / TILE_SIZE) - 1);
      const dMaxTy = Math.min(this.map.height - 1, Math.ceil((oy + this.viewH) / TILE_SIZE) + 1);
      for (let ty = dMinTy; ty <= dMaxTy; ty++) {
        const rowOff = ty * this.map.width;
        for (let tx = dMinTx; tx <= dMaxTx; tx++) {
          const blk = this.dirtBlocks.get(rowOff + tx);
          if (!blk) continue;
          const bx = tx * TILE_SIZE - ox;
          const by = ty * TILE_SIZE - oy;
          drawList.push({
            y: (ty + 1) * TILE_SIZE - 4,
            draw: () =>
              drawDirtBlock(ctx, bx, by, blk.variant, blk.hp, blk.maxHp, blk.hitFlash),
          });
        }
      }
    }

    for (let i = 0; i < this.map.props.length; i++) {
      const prop = this.map.props[i];
      if (!prop.solid) continue;
      if (
        prop.x < ox - 28 ||
        prop.x > ox + this.viewW + 28 ||
        prop.y < oy - 28 ||
        prop.y > oy + this.viewH + 28
      ) {
        continue;
      }
      drawList.push({
        y: prop.y + 4,
        draw: () => {
          ctx.drawImage(
            this.sprites.props[prop.kind][prop.variant],
            Math.round(prop.x - 12 - ox),
            Math.round(prop.y - 14 - oy)
          );
        },
      });
    }

    for (const p of this.pickups) {
      if (
        p.x < ox - 20 ||
        p.x > ox + this.viewW + 20 ||
        p.y < oy - 20 ||
        p.y > oy + this.viewH + 20
      ) {
        continue;
      }
      drawList.push({
        y: p.y,
        draw: () => drawPickupSprite(ctx, p.kind, p.x - ox, p.y - oy, this.clock),
      });
    }

    // Player
    drawList.push({
      y: this.py + 2,
      draw: () => {
        const blink = this.invulnTimer > 0 && Math.floor(this.clock * 16) % 2 === 0;
        if (blink) return;
        const grabbed = this.grabbedByGhostId !== null && this.phase === 'PLAYING';
        const struggle =
          grabbed && (Math.abs(this.getInputX()) > 0.1 || Math.abs(this.getInputY()) > 0.1)
            ? Math.sin(this.clock * 32) > 0
              ? 1
              : -1
            : 0;
        const lift = grabbed ? -3 - Math.round(Math.sin(this.clock * 10) * 1) : 0;
        const sx = Math.round(this.px - ox) + struggle;
        const sy = Math.round(this.py - oy) + lift;
        // Shadow
        ctx.fillStyle = grabbed ? 'rgba(62, 188, 182, 0.35)' : 'rgba(0,0,0,0.45)';
        ctx.fillRect(Math.round(this.px - ox) - 4, Math.round(this.py - oy), 8, 3);

        const skinId: SkinId = this.save.equippedSkin;
        const frame = Math.floor(this.pAnim) % 3;
        const sprite = this.sprites.skins[skinId][this.pDir][frame];
        if (skinId === 'ghost') ctx.globalAlpha = 0.88;
        ctx.drawImage(sprite, sx - 8, sy - 18);
        ctx.globalAlpha = 1;
        if (grabbed) {
          // Pale spectral hands clutching the player's shoulders
          ctx.fillStyle = 'rgba(142, 247, 234, 0.86)';
          ctx.fillRect(sx - 6, sy - 12, 3, 2);
          ctx.fillRect(sx + 3, sy - 12, 3, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 4, sy - 12, 1, 1);
          ctx.fillRect(sx + 3, sy - 12, 1, 1);
        }

        // Held weapon silhouette or flashlight tip in aim direction
        const ca = Math.cos(this.aimAngle);
        const sa = Math.sin(this.aimAngle);
        const primary = this.stats.equippedWeapon;
        const secondary = this.stats.equippedSecondaryWeapon;
        if (this.petHeld && this.activePets.some((p) => p.id === 'dinoFire')) {
          drawHeldPet(
            ctx,
            'dinoFire',
            sx + Math.round(ca * 5),
            sy - 7 + Math.round(sa * 4),
            this.aimAngle,
            this.clock,
            this.flameActive
          );
        } else if (primary) {
          const gx = sx + Math.round(ca * 5);
          const gy = sy - 7 + Math.round(sa * 4);
          const bx = sx + Math.round(ca * 9);
          const by = sy - 7 + Math.round(sa * 6);
          if (primary === 'pistol') {
            ctx.fillStyle = '#1b1d21';
            ctx.fillRect(gx - 1, gy - 1, 3, 3);
            ctx.fillStyle = '#c4c9d1';
            ctx.fillRect(gx, gy - 1, 2, 2);
            ctx.fillRect(bx, by - 1, 2, 2);
          } else if (primary === 'ak47') {
            const tx = sx + Math.round(ca * 11);
            const ty = sy - 7 + Math.round(sa * 7);
            ctx.fillStyle = '#8f582c';
            ctx.fillRect(sx + Math.round(ca * 3) - 1, sy - 7 + Math.round(sa * 2) - 1, 3, 2);
            ctx.fillStyle = '#1e2126';
            ctx.fillRect(gx - 1, gy - 1, 3, 3);
            ctx.fillStyle = '#9aa2ad';
            ctx.fillRect(bx - 1, by - 1, 3, 2);
            ctx.fillRect(tx, ty - 1, 2, 2);
          } else if (primary === 'adminCannon') {
            // Secret admin plasma railgun: obsidian & gold twin rails with pulsing core
            const tx = sx + Math.round(ca * 13);
            const ty = sy - 7 + Math.round(sa * 9);
            const pulse = Math.sin(this.clock * 14) > 0;
            ctx.fillStyle = '#1c1529';
            ctx.fillRect(gx - 2, gy - 2, 4, 4);
            ctx.fillStyle = '#f2c12e';
            ctx.fillRect(gx - 1, gy - 2, 3, 2);
            ctx.fillStyle = pulse ? '#ff4df0' : '#7cf7ff';
            ctx.fillRect(bx - 1, by - 1, 3, 2);
            ctx.fillStyle = '#2a203d';
            ctx.fillRect(tx - 1, ty - 2, 3, 4);
            ctx.fillStyle = this.muzzleFlash > 0 ? '#ffffff' : pulse ? '#7cf7ff' : '#ff4df0';
            ctx.fillRect(tx, ty - 1, 2, 2);
          } else {
            // Minigun heavy housing & rotary barrel tip
            const tx = sx + Math.round(ca * 12);
            const ty = sy - 7 + Math.round(sa * 8);
            ctx.fillStyle = '#252930';
            ctx.fillRect(gx - 2, gy - 2, 4, 4);
            ctx.fillStyle = '#69717d';
            ctx.fillRect(bx - 1, by - 2, 3, 3);
            ctx.fillStyle = this.muzzleFlash > 0 ? '#e3e8ef' : '#b2bac4';
            ctx.fillRect(tx - 1, ty - 2, 3, 3);
          }
          if (secondary === 'iceAdminCannon') {
            const hx = sx - Math.round(ca * 5);
            const hy = sy - 6 - Math.round(sa * 2);
            const icePulse = Math.sin(this.clock * 14) > 0;
            ctx.fillStyle = '#144c66';
            ctx.fillRect(hx - 1, hy - 1, 4, 4);
            ctx.fillStyle = icePulse ? '#7cf7ff' : '#38bdf8';
            ctx.fillRect(hx, hy, 3, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(hx + 2, hy - 1, 1, 2);
          } else if (secondary === 'iceAk47') {
            const hx = sx - Math.round(ca * 5);
            const hy = sy - 6 - Math.round(sa * 2);
            ctx.fillStyle = '#2c7da0';
            ctx.fillRect(hx, hy, 2, 2);
            ctx.fillStyle = '#7ce2f7';
            ctx.fillRect(hx + 1, hy - 1, 2, 2);
            ctx.fillStyle = '#e8fbff';
            ctx.fillRect(hx + 2, hy - 1, 1, 1);
          } else if (secondary) {
            ctx.fillStyle = '#7cdff5';
            ctx.fillRect(sx - Math.round(ca * 4), sy - 6 - Math.round(sa * 2), 2, 2);
          }
        } else if (secondary === 'iceAdminCannon') {
          const gx = sx + Math.round(ca * 5);
          const gy = sy - 7 + Math.round(sa * 4);
          const bx = sx + Math.round(ca * 9);
          const by = sy - 7 + Math.round(sa * 6);
          const tx = sx + Math.round(ca * 13);
          const ty = sy - 7 + Math.round(sa * 9);
          const pulse = Math.sin(this.clock * 14) > 0;
          ctx.fillStyle = '#144c66';
          ctx.fillRect(gx - 2, gy - 2, 4, 4);
          ctx.fillStyle = '#7ce2f7';
          ctx.fillRect(gx - 1, gy - 2, 3, 2);
          ctx.fillStyle = pulse ? '#ffffff' : '#5ce1ff';
          ctx.fillRect(bx - 1, by - 1, 3, 2);
          ctx.fillStyle = '#0e364a';
          ctx.fillRect(tx - 1, ty - 2, 3, 4);
          ctx.fillStyle = this.muzzleFlash > 0 ? '#ffffff' : pulse ? '#e8fbff' : '#7cf7ff';
          ctx.fillRect(tx, ty - 1, 2, 2);
        } else if (secondary === 'iceAk47') {
          const gx = sx + Math.round(ca * 5);
          const gy = sy - 7 + Math.round(sa * 4);
          const bx = sx + Math.round(ca * 9);
          const by = sy - 7 + Math.round(sa * 6);
          const tx = sx + Math.round(ca * 11);
          const ty = sy - 7 + Math.round(sa * 7);
          const glint = Math.sin(this.clock * 8) > 0.25;
          ctx.fillStyle = '#2c7da0';
          ctx.fillRect(sx + Math.round(ca * 3) - 1, sy - 7 + Math.round(sa * 2) - 1, 3, 2);
          ctx.fillStyle = '#1b4759';
          ctx.fillRect(gx - 1, gy - 1, 3, 3);
          ctx.fillStyle = glint ? '#a9f0ff' : '#7ce2f7';
          ctx.fillRect(bx - 1, by - 1, 3, 2);
          ctx.fillStyle = '#e8fbff';
          ctx.fillRect(tx, ty - 1, 2, 2);
        } else if (secondary) {
          const gx = sx + Math.round(ca * 6);
          const gy = sy - 7 + Math.round(sa * 4);
          const bx = sx + Math.round(ca * 9);
          const by = sy - 7 + Math.round(sa * 6);
          ctx.fillStyle = '#1f444f';
          ctx.fillRect(gx - 1, gy - 1, 3, 3);
          ctx.fillStyle = '#8de8fa';
          ctx.fillRect(gx, gy - 1, 2, 2);
          ctx.fillRect(bx, by - 1, 2, 2);
        } else if (this.flashlightOn) {
          const fx = sx + Math.round(ca * 6);
          const fy = sy - 7 + Math.round(sa * 4);
          ctx.fillStyle = '#fff9d6';
          ctx.fillRect(fx, fy, 2, 2);
        }

        // Equipped machete carried ready at the survivor's side while not flying or swinging
        if (this.stats.hasGoldenMachete && !this.macheteFlight && !this.macheteSlash) {
          const carrySide = ca >= 0 ? -1 : 1;
          const idleBob = Math.sin(this.clock * 4) * 0.6;
          drawMacheteBlade(
            ctx,
            sx + carrySide * 5,
            sy - 5 + idleBob,
            carrySide === -1 ? -Math.PI * 0.68 : -Math.PI * 0.32,
            false,
            this.stats.hasChristmasMachete ? 0.98 : 0.9,
            this.stats.hasChristmasMachete
          );
        }

        if (this.muzzleFlash > 0) {
          const mfx = Math.round(this.muzzleX - ox);
          const mfy = Math.round(this.muzzleY - oy);
          ctx.fillStyle = this.muzzleColor;
          ctx.fillRect(mfx - 2, mfy - 2, 4, 4);
        }
      },
    });

    // Equipped companion pets
    for (let i = 0; i < this.activePets.length; i++) {
      const pet = this.activePets[i];
      if (this.petHeld && pet.id === 'dinoFire') continue;
      const phaseOffset = i * 0.37;
      drawList.push({
        y: pet.y + 2,
        draw: () => {
          drawPetSprite(
            ctx,
            pet.id,
            pet.x - ox,
            pet.y - oy,
            pet.facing,
            this.clock + phaseOffset,
            pet.moving,
            pet.happyTimer,
            pet.id === 'dinoMage'
              ? pet.mageCastTimer > 0
              : pet.id === 'dinoElectric'
                ? pet.electricZapTimer > 0
                : pet.id === 'floppa'
                  ? pet.floppaScratchTimer > 0
                  : pet.id === 'enderDragon'
                    ? pet.dragonCastTimer > 0
                    : pet.id === 'dinoJojoPet'
                      ? pet.jojoAttacking
                      : pet.id === 'dinoSanta'
                        ? pet.santaThrowTimer > 0
                        : pet.standAttacking,
            pet.id === 'dinoMage'
              ? pet.mageCastAngle
              : pet.id === 'floppa'
                ? pet.floppaScratchAngle
                : pet.id === 'dinoJojoPet'
                  ? pet.jojoPunchAngle
                  : pet.standAngle
          );
        },
      });
    }

    // Altar de los Danuñors pedestal
    const altarDefeatedMask = ALTAR_BOSS_ORDER.map((id) =>
      this.save.defeatedAltarBosses.includes(id)
    );
    if (
      az.x > ox - 44 &&
      az.x < ox + this.viewW + 44 &&
      az.y > oy - 44 &&
      az.y < oy + this.viewH + 44
    ) {
      drawList.push({
        y: az.y,
        draw: () =>
          drawAltarPedestal(
            ctx,
            az.x - ox,
            az.y - oy,
            this.clock,
            altarDefeatedMask,
            this.save.hasAltarWand
          ),
      });
    }

    // Allied Danuñor Zombie swarm summoned by Varita del Altar
    for (const z of this.allyZombies) {
      if (
        z.x < ox - 20 ||
        z.x > ox + this.viewW + 20 ||
        z.y < oy - 20 ||
        z.y > oy + this.viewH + 20
      ) {
        continue;
      }
      const spawnPop = clamp(z.age / 0.22, 0.3, 1);
      drawList.push({
        y: z.y + 1.5,
        draw: () =>
          drawDinoZombieSprite(
            ctx,
            z.x - ox,
            z.y - oy,
            this.clock + z.phase,
            z.facing,
            true,
            false,
            spawnPop,
            z.moving,
            z.hp,
            z.maxHp,
            z.hitFlash > 0
          ),
      });
    }

    // Cloned Bebé Floppa swarm
    for (const baby of this.babyFloppas) {
      if (
        baby.x < ox - 20 ||
        baby.x > ox + this.viewW + 20 ||
        baby.y < oy - 20 ||
        baby.y > oy + this.viewH + 20
      ) {
        continue;
      }
      const spawnPop = clamp(baby.age / 0.24, 0.25, 1);
      drawList.push({
        y: baby.y + 1.5,
        draw: () => {
          drawBabyFloppaSprite(
            ctx,
            baby.x - ox,
            baby.y - oy,
            baby.facing,
            this.clock + baby.phase,
            baby.moving,
            baby.scratchTimer > 0,
            spawnPop
          );
        },
      });
    }

    // Entities
    for (const e of this.entities) {
      if (
        e.x < ox - 56 ||
        e.x > ox + this.viewW + 56 ||
        e.y < oy - 56 ||
        e.y > oy + this.viewH + 56
      ) {
        continue;
      }
      drawList.push({
        y: e.y + 2,
        draw: () => {
          drawEntitySprite(
            ctx,
            e.kind,
            e.x - ox,
            e.y - oy,
            this.clock,
            e.state === 'chase',
            e.stunTimer > 0 || e.freezeTimer > 0,
            e.lungeWindup,
            e.facing ?? 1,
            (e.orbWindup ?? 0) > 0 ||
              (e.kind === 'ghost' && this.grabbedByGhostId === e.id) ||
              (e.altarChargeTimer ?? 0) > 0
          );
        },
      });
    }

    // Ambient distant stalking silhouette on Title Screen
    if (this.phase === 'TITLE_MENU') {
      const gx = this.px + 132 + Math.sin(this.titleGhostAngle * 0.7) * 14;
      const gy = this.py - 12 + Math.cos(this.titleGhostAngle * 0.9) * 34;
      if (!isWallTile(this.map, Math.floor(gx / TILE_SIZE), Math.floor(gy / TILE_SIZE))) {
        drawList.push({
          y: gy,
          draw: () => drawEntitySprite(ctx, 'bacteria', gx - ox, gy - oy, this.clock, false, false, 0),
        });
      }
    }

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // 6. Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - ox), Math.round(pt.y - oy), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 7. Dynamic pixelated lighting & raycasted flashlight
    this.renderLighting(ctx, ox, oy);

    // Altar pedestal emissive glow above darkness
    if (acx > -64 && acx < this.viewW + 64 && acy > -64 && acy < this.viewH + 64) {
      drawAltarGlow(ctx, acx, acy, this.clock, altarDefeatedMask, this.save.hasAltarWand);
    }

    // 8. Emissive details drawn cleanly above darkness (Smiler grins, Mega eyes, frost, alerts, bullets)
    for (const e of this.entities) {
      const ex = Math.round(e.x - ox);
      const ey = Math.round(e.y - oy);
      if (ex < -52 || ex > this.viewW + 52 || ey < -52 || ey > this.viewH + 52) continue;
      const isMega = e.kind === 'mega';
      const isAngel = e.kind === 'angelDino';
      const isAltarBoss = isAltarBossKind(e.kind);
      const isBoss = isMega || isAngel || isAltarBoss;
      const isSafe = e.kind === 'safe';
      const isGolden = e.kind === 'goldenEntity';
      const megaSway = isMega
        ? Math.round(Math.sin(this.clock * (e.state === 'chase' ? 8 : 3)) * 1)
        : 0;

      if (e.kind === 'smiler') {
        const bob = Math.round(Math.sin(this.clock * 5 + e.x * 0.05) * 1.5);
        drawSmilerFace(ctx, ex, ey + bob, e.stunTimer > 0 || e.freezeTimer > 0);
      } else if (e.kind === 'ghost') {
        const bob = Math.round(Math.sin(this.clock * 4.6 + (e.x - ox) * 0.08) * 2.2);
        drawGhostGlow(
          ctx,
          ex,
          ey + bob,
          this.clock,
          e.stunTimer > 0 || e.freezeTimer > 0,
          this.grabbedByGhostId === e.id
        );
      } else if (isMega) {
        drawMegaEyes(ctx, ex, ey + megaSway, e.freezeTimer > 0);
      } else if (isAngel) {
        drawAngelGlow(
          ctx,
          ex,
          ey,
          this.clock,
          e.state === 'chase',
          e.freezeTimer > 0,
          e.facing ?? 1,
          (e.orbWindup ?? 0) > 0 || e.lungeWindup > 0
        );
      } else if (isAltarBoss) {
        drawAltarBossGlow(
          ctx,
          e.kind as AltarBossId,
          ex,
          ey,
          this.clock,
          e.state === 'chase',
          e.freezeTimer > 0,
          e.facing ?? 1,
          (e.altarChargeTimer ?? 0) > 0 ? (e.altarChargeKind ?? 'none') : 'none'
        );
      } else if (e.kind === 'dinoJojo') {
        drawJojoStandGlow(
          ctx,
          ex,
          ey,
          this.clock,
          e.facing ?? 1,
          (e.jojoBarrageTimer ?? 0) > 0
        );
      } else if (isSafe) {
        drawSafeGlint(ctx, ex, ey, this.clock);
      } else if (isGolden) {
        const bob = Math.round(Math.sin(this.clock * 4.2 + (e.x - ox) * 0.08) * 2);
        drawGoldenEntityGlow(ctx, ex, ey + bob, this.clock, e.stunTimer > 0 || e.freezeTimer > 0);
      }

      if (e.freezeTimer > 0) {
        if (isAngel || isAltarBoss) {
          ctx.fillStyle = 'rgba(130, 224, 245, 0.28)';
          ctx.fillRect(ex - 22, ey - 32, 44, 30);
        } else if (isMega) {
          ctx.fillStyle = 'rgba(130, 224, 245, 0.30)';
          ctx.fillRect(ex - 14, ey - 33 + megaSway, 28, 30);
        } else {
          ctx.fillStyle =
            e.freezeTimer > 0.8 ? 'rgba(142, 232, 250, 0.44)' : 'rgba(142, 232, 250, 0.24)';
          ctx.fillRect(ex - 6, ey - 20, 12, 20);
        }
      }

      if ((e.burnTimer ?? 0) > 0) {
        const flick = Math.floor(this.clock * 16 + e.id) % 2;
        ctx.fillStyle = 'rgba(255, 112, 24, 0.24)';
        ctx.fillRect(
          ex - (isBoss ? 14 : 6),
          ey - (isBoss ? 30 : 18),
          isBoss ? 28 : 12,
          isBoss ? 26 : 16
        );
        ctx.fillStyle = '#ff6d14';
        ctx.fillRect(ex - (isBoss ? 9 : 4), ey - (isBoss ? 22 : 12) - flick, 2, 4 + flick);
        ctx.fillRect(ex + (isBoss ? 7 : 2), ey - (isBoss ? 20 : 10) - (1 - flick), 2, 4);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(ex - (isBoss ? 9 : 4), ey - (isBoss ? 20 : 10), 1, 2);
        ctx.fillRect(ex + (isBoss ? 7 : 2), ey - (isBoss ? 18 : 8), 1, 2);
      }

      if ((e.poisonTimer ?? 0) > 0) {
        ctx.fillStyle = 'rgba(82, 224, 98, 0.22)';
        ctx.fillRect(
          ex - (isBoss ? 14 : 6),
          ey - (isBoss ? 30 : 18),
          isBoss ? 28 : 12,
          isBoss ? 26 : 16
        );
        const drop = Math.floor(this.clock * 6 + e.id) % 4;
        ctx.fillStyle = '#69f06e';
        ctx.fillRect(ex - 4, ey - (isBoss ? 20 : 10) + drop, 2, 2);
        ctx.fillStyle = '#c9ff9e';
        ctx.fillRect(ex + 3, ey - (isBoss ? 26 : 14) + ((drop + 2) % 4), 1, 2);
      }

      if ((e.shockTimer ?? 0) > 0) {
        const j = Math.floor(this.clock * 28 + e.id) % 3;
        ctx.fillStyle = j === 0 ? '#ffffff' : j === 1 ? '#7cf7ff' : '#fff066';
        const sx = ex + (j === 0 ? -7 : j === 1 ? 5 : -2);
        const sy = ey - (isBoss ? 24 : 13) + (j === 2 ? -3 : 1);
        ctx.fillRect(sx, sy, 4, 1);
        ctx.fillRect(sx + 2, sy + 1, 1, 2);
        ctx.fillRect(sx + 1, sy + 3, 4, 1);
      }

      if ((e.dizzyTimer ?? 0) > 0) {
        const headY = isAngel || isAltarBoss ? ey - 40 : isMega ? ey - 40 + megaSway : ey - 24;
        const rx = isBoss ? 11 : 6;
        for (let k = 0; k < 3; k++) {
          const ang = this.clock * 6.5 + (k * Math.PI * 2) / 3 + e.id;
          const stx = Math.round(ex + Math.cos(ang) * rx);
          const sty = Math.round(headY + Math.sin(ang) * 2.5);
          ctx.fillStyle = k === 0 ? '#fff7bd' : '#ffe052';
          ctx.fillRect(stx - 1, sty, 3, 1);
          ctx.fillRect(stx, sty - 1, 1, 3);
        }
      }

      if (e.alertPopup > 0 || e.lungeWindup > 0) {
        const isLunge = e.lungeWindup > 0;
        ctx.fillStyle = isAngel || isAltarBoss ? '#fff2a6' : isLunge ? '#ffb84d' : '#ff5e4d';
        const ay = isAngel || isAltarBoss ? ey - 48 : isMega ? ey - 50 : ey - 31;
        ctx.fillRect(ex - 1, ay, 2, 5);
        ctx.fillRect(ex - 1, ay + 6, 2, 2);
      }

      if (e.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 246, 214, 0.72)';
        if (isAngel || isAltarBoss) {
          ctx.fillRect(ex - 21, ey - 31, 42, 27);
        } else if (isMega) {
          ctx.fillRect(ex - 13, ey - 33 + megaSway, 26, 26);
        } else if (isSafe) {
          ctx.fillRect(ex - 8, ey - 17, 16, 15);
        } else {
          ctx.fillRect(ex - 5, ey - 17, 10, 14);
        }
      }

      if (!isBoss && e.hp < e.maxHp && e.hp > 0) {
        const by = isSafe ? ey - 24 : isGolden ? ey - 29 : ey - 27;
        const pipColor = isSafe
          ? '#f2c738'
          : isGolden
            ? '#ffe875'
            : e.kind === 'ghost'
              ? '#c7a6ff'
              : '#f05a4d';
        if (e.maxHp <= 5) {
          const barW = e.maxHp * 4 - 1;
          const bx = ex - Math.floor(barW / 2);
          for (let pip = 0; pip < e.maxHp; pip++) {
            ctx.fillStyle = '#2a2417';
            ctx.fillRect(bx + pip * 4, by, 3, 2);
            const fill = clamp(e.hp - pip, 0, 1);
            if (fill > 0) {
              ctx.fillStyle = pipColor;
              ctx.fillRect(bx + pip * 4, by, fill >= 0.99 ? 3 : fill >= 0.5 ? 2 : 1, 2);
            }
          }
        } else {
          // Compact continuous pixel bar for tougher enemies so it stays crisp above the sprite
          const barW = 18;
          const bx = ex - Math.floor(barW / 2);
          ctx.fillStyle = '#140f08';
          ctx.fillRect(bx - 1, by - 1, barW + 2, 4);
          ctx.fillStyle = '#2a2417';
          ctx.fillRect(bx, by, barW, 2);
          const fillW = Math.max(1, Math.round((clamp(e.hp, 0, e.maxHp) / e.maxHp) * barW));
          ctx.fillStyle = pipColor;
          ctx.fillRect(bx, by, fillW, 2);
        }
      }
    }

    // Crisp glowing bullets above darkness
    for (const b of this.bullets) {
      const bx = Math.round(b.x - ox);
      const by = Math.round(b.y - oy);
      if (bx < -8 || bx > this.viewW + 8 || by < -8 || by > this.viewH + 8) continue;
      if (b.isAdmin) {
        ctx.fillStyle =
          b.trailColor === '#ff4df0'
            ? 'rgba(255, 77, 240, 0.36)'
            : 'rgba(124, 247, 255, 0.34)';
        ctx.fillRect(bx - 2, by - 2, 6, 6);
        ctx.fillStyle = b.trailColor;
        ctx.fillRect(
          Math.round((b.prevX + b.x) * 0.5 - ox) - 1,
          Math.round((b.prevY + b.y) * 0.5 - oy) - 1,
          3,
          3
        );
        ctx.fillStyle = b.trailColor;
        ctx.fillRect(bx - 1, by - 1, 4, 4);
        ctx.fillStyle = b.color;
        ctx.fillRect(bx, by, 2, 2);
        continue;
      }
      ctx.fillStyle = b.trailColor;
      ctx.fillRect(
        Math.round((b.prevX + b.x) * 0.5 - ox),
        Math.round((b.prevY + b.y) * 0.5 - oy),
        2,
        2
      );
      ctx.fillStyle = b.color;
      ctx.fillRect(bx, by, b.isIce ? 3 : 2, 2);
    }

    // Homing spectral soul wisps
    for (const w of this.soulWisps) {
      const wx = Math.round(w.x - ox);
      const wy = Math.round(w.y - oy);
      if (wx < -8 || wx > this.viewW + 8 || wy < -8 || wy > this.viewH + 8) continue;
      ctx.fillStyle = 'rgba(66, 212, 194, 0.45)';
      ctx.fillRect(wx - 2, wy - 2, 4, 4);
      ctx.fillStyle = '#8ef7ea';
      ctx.fillRect(wx - 1, wy - 1, 2, 2);
      ctx.fillStyle = '#eafffc';
      ctx.fillRect(wx, wy - 1, 1, 1);
    }

    // Golden machete boomerang in flight (above darkness so it's always readable)
    if (this.macheteFlight) {
      const f = this.macheteFlight;
      for (const tr of f.trail) {
        const tx = Math.round(tr.x - ox);
        const ty = Math.round(tr.y - oy);
        ctx.fillStyle = this.stats.hasChristmasMachete
          ? `rgba(220, 38, 38, ${(tr.alpha * 0.45).toFixed(3)})`
          : `rgba(245, 200, 59, ${(tr.alpha * 0.45).toFixed(3)})`;
        ctx.fillRect(tx - 2, ty - 2, 4, 4);
      }
      const mx = Math.round(f.x - ox);
      const my = Math.round(f.y - oy);
      ctx.fillStyle = this.stats.hasChristmasMachete
        ? 'rgba(224, 251, 255, 0.28)'
        : 'rgba(255, 232, 128, 0.24)';
      ctx.fillRect(mx - 6, my - 6, 12, 12);
      drawMacheteBlade(
        ctx,
        f.x - ox,
        f.y - oy,
        f.spin,
        true,
        this.stats.hasChristmasMachete ? 1.15 : 1.05,
        this.stats.hasChristmasMachete
      );
    }

    // Machete automatic close-range slash arc
    if (this.macheteSlash) {
      const isChristmas = this.stats.hasChristmasMachete;
      const machete = isChristmas ? CHRISTMAS_MACHETE : GOLDEN_MACHETE;
      const sl = this.macheteSlash;
      const t = 1 - sl.timer / sl.duration;
      const alpha = clamp(1 - t * 0.85, 0, 1);
      const startAng = sl.angle - sl.sign * machete.autoArcHalf;
      const endAng = sl.angle + sl.sign * machete.autoArcHalf;
      const curAng = startAng + (endAng - startAng) * t;
      const px = this.px - ox;
      const py = this.py - 7 - oy;
      const arcRadius = isChristmas ? 25 : 21;

      ctx.save();
      ctx.globalAlpha = alpha * 0.7;
      ctx.strokeStyle = isChristmas ? '#15803d' : '#d98c14';
      ctx.lineWidth = isChristmas ? 7 : 6;
      ctx.beginPath();
      ctx.arc(px, py, arcRadius - 2, Math.min(startAng, curAng), Math.max(startAng, curAng));
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeStyle = isChristmas ? '#dc2626' : '#f5c83b';
      ctx.lineWidth = isChristmas ? 4 : 3.5;
      ctx.beginPath();
      ctx.arc(px, py, arcRadius, Math.min(startAng, curAng), Math.max(startAng, curAng));
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = isChristmas ? '#e0fbff' : '#fff9cc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, arcRadius + 1.5, Math.min(startAng, curAng), Math.max(startAng, curAng));
      ctx.stroke();
      ctx.restore();

      drawMacheteBlade(
        ctx,
        px + Math.cos(curAng) * 10,
        py + Math.sin(curAng) * 10,
        curAng,
        false,
        isChristmas ? 1.2 : 1.1,
        isChristmas
      );
    }

    // Fire Danuñor flamethrower puffs (drawn above darkness)
    for (const pf of this.flamePuffs) {
      const fx = Math.round(pf.x - ox);
      const fy = Math.round(pf.y - oy);
      if (fx < -16 || fx > this.viewW + 16 || fy < -16 || fy > this.viewH + 16) continue;
      const t = 1 - pf.life / pf.maxLife;
      const sz = Math.max(2, Math.round(pf.size));
      const half = Math.floor(sz / 2);
      const alpha = clamp(1 - t * 0.88, 0, 1);
      ctx.globalAlpha = alpha * 0.32;
      ctx.fillStyle = t < 0.5 ? '#ff7b1a' : '#b82510';
      ctx.fillRect(fx - half - 1, fy - half - 1, sz + 2, sz + 2);
      ctx.globalAlpha = alpha * 0.94;
      ctx.fillStyle =
        t < 0.2 ? '#fff9c4' : t < 0.48 ? '#ffd038' : t < 0.76 ? '#ff7b1a' : '#c92a14';
      ctx.fillRect(fx - half, fy - half, sz, sz);
    }
    ctx.globalAlpha = 1;

    // Fire Danuñor pulsing fireballs (drawn above darkness)
    for (const fb of this.fireballs) {
      const bx = Math.round(fb.x - ox);
      const by = Math.round(fb.y - oy);
      if (bx < -12 || bx > this.viewW + 12 || by < -12 || by > this.viewH + 12) continue;
      const pulse = Math.floor(fb.age * 20) % 2;
      ctx.fillStyle = 'rgba(255, 106, 20, 0.36)';
      ctx.fillRect(bx - 5 - pulse, by - 5 - pulse, 10 + pulse * 2, 10 + pulse * 2);
      ctx.fillStyle = '#e84315';
      ctx.fillRect(bx - 3, by - 3, 6, 6);
      ctx.fillStyle = '#ffae2b';
      ctx.fillRect(bx - 2, by - 2, 4, 4);
      ctx.fillStyle = '#fff9c4';
      ctx.fillRect(bx - 1, by - 1, 2, 2);
    }

    // Star Platinum glowing eyes, Danuñor Mago arcane FX, and ORA barrage punch FX (drawn above darkness)
    for (let i = 0; i < this.activePets.length; i++) {
      const pet = this.activePets[i];
      if (pet.id === 'starStand') {
        drawStandEyeGlow(
          ctx,
          pet.x - ox,
          pet.y - oy,
          pet.facing,
          this.clock + i * 0.37,
          pet.standAttacking
        );
      } else if (pet.id === 'dinoElectric') {
        drawElectricPetGlow(
          ctx,
          pet.x - ox,
          pet.y - oy,
          pet.facing,
          this.clock + i * 0.37,
          pet.electricZapTimer > 0
        );
      } else if (pet.id === 'dinoMage') {
        drawMagePetGlow(
          ctx,
          pet.x - ox,
          pet.y - oy,
          pet.facing,
          this.clock + i * 0.37,
          pet.mageCastTimer > 0,
          pet.mageOrbColor
        );
      } else if (pet.id === 'enderDragon') {
        drawEnderDragonGlow(
          ctx,
          pet.x - ox,
          pet.y - oy,
          pet.facing,
          this.clock + i * 0.37,
          pet.dragonCastTimer > 0
        );
      } else if (pet.id === 'dinoJojoPet') {
        drawJojoPetGlow(
          ctx,
          pet.x - ox,
          pet.y - oy,
          pet.facing,
          this.clock + i * 0.37,
          pet.jojoAttacking
        );
      } else if (pet.id === 'dinoGod') {
        drawGodPetGlow(ctx, pet.x - ox, pet.y - oy, pet.facing, this.clock + i * 0.37);
      } else if (pet.id === 'dinoSanta') {
        drawSantaPetGlow(ctx, pet.x - ox, pet.y - oy, pet.facing, this.clock + i * 0.37);
      }
    }

    // Subtle Minecraft dirt-block placement/break corner reticle when Dragón del End is equipped
    if (this.phase === 'PLAYING' && this.hasEnderDragon()) {
      const target = this.getDirtTargetTile(this.keys.has('KeyX') || this.touchBreakBlock);
      const isExisting = this.hasDirtBlock(target.tx, target.ty);
      const isValid = !isExisting && this.canPlaceDirtAt(target.tx, target.ty);
      if (isExisting || isValid) {
        const rx = target.tx * TILE_SIZE - ox;
        const ry = target.ty * TILE_SIZE - oy;
        const s = TILE_SIZE;
        ctx.fillStyle = isExisting ? 'rgba(255, 130, 86, 0.14)' : 'rgba(217, 70, 239, 0.12)';
        ctx.fillRect(rx + 1, ry + 1, s - 2, s - 2);
        ctx.fillStyle = isExisting ? 'rgba(255, 176, 138, 0.85)' : 'rgba(232, 121, 249, 0.8)';
        // Crisp 4-corner pixel brackets
        ctx.fillRect(rx, ry, 5, 1);
        ctx.fillRect(rx, ry, 1, 5);
        ctx.fillRect(rx + s - 5, ry, 5, 1);
        ctx.fillRect(rx + s - 1, ry, 1, 5);
        ctx.fillRect(rx, ry + s - 1, 5, 1);
        ctx.fillRect(rx, ry + s - 5, 1, 5);
        ctx.fillRect(rx + s - 5, ry + s - 1, 5, 1);
        ctx.fillRect(rx + s - 1, ry + s - 5, 1, 5);
      }
    }
    for (const r of this.mageRings) {
      const rx = r.x - ox;
      const ry = r.y - oy;
      if (rx < -r.maxRadius || rx > this.viewW + r.maxRadius || ry < -r.maxRadius || ry > this.viewH + r.maxRadius) {
        continue;
      }
      const t = 1 - clamp(r.life / r.maxLife, 0, 1);
      const rad = 8 + t * (r.maxRadius - 8);
      ctx.save();
      ctx.globalAlpha = clamp((1 - t) * 0.72, 0, 1);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = t < 0.35 ? 2 : 1;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const arc of this.lightningArcs) {
      if (arc.points.length < 2) continue;
      const alpha = clamp(arc.life / arc.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = arc.color ?? '#7cf7ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x - ox, arc.points[0].y - oy);
      for (let k = 1; k < arc.points.length; k++) {
        ctx.lineTo(arc.points[k].x - ox, arc.points[k].y - oy);
      }
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    // Crisp 3-claw scratch slashes from Floppa and Bebé Floppas
    for (const cs of this.clawSlashes) {
      const sx = cs.x - ox;
      const sy = cs.y - oy;
      if (sx < -24 || sx > this.viewW + 24 || sy < -24 || sy > this.viewH + 24) continue;
      const t = 1 - clamp(cs.life / cs.maxLife, 0, 1);
      const alpha = clamp(1 - t * t, 0, 1);
      const reach = (11 + t * 5) * cs.scale;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(cs.angle + cs.flip * 0.52);
      ctx.scale(1, cs.flip);
      for (const offset of [-3.6, 0, 3.6]) {
        const oyLine = offset * cs.scale;
        const len = offset === 0 ? reach : reach * 0.78;
        ctx.globalAlpha = alpha * 0.65;
        ctx.strokeStyle = '#f2a85a';
        ctx.lineWidth = Math.max(1.4, 2.2 * cs.scale * (1 - t * 0.45));
        ctx.beginPath();
        ctx.moveTo(-len * 0.55, oyLine);
        ctx.quadraticCurveTo(0, oyLine - 2.4 * cs.scale, len * 0.55, oyLine + 0.8 * cs.scale);
        ctx.stroke();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#fff9eb';
        ctx.lineWidth = Math.max(0.8, 1.1 * cs.scale);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const b of this.arcaneBolts) {
      const bx = Math.round(b.x - ox);
      const by = Math.round(b.y - oy);
      if (bx < -12 || bx > this.viewW + 12 || by < -12 || by > this.viewH + 12) continue;
      const pulse = Math.floor(b.age * 22) % 2;
      ctx.globalAlpha = 0.36;
      ctx.fillStyle = b.color;
      ctx.fillRect(bx - 4 - pulse, by - 4 - pulse, 8 + pulse * 2, 8 + pulse * 2);
      ctx.globalAlpha = 0.95;
      ctx.fillRect(bx - 2, by - 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 1, 2, 2);
      ctx.globalAlpha = 1;
    }
    for (const f of this.standFists) {
      const fx = f.x - ox;
      const fy = f.y - oy;
      if (fx < -16 || fx > this.viewW + 16 || fy < -16 || fy > this.viewH + 16) continue;
      const alpha = clamp(f.life / f.maxLife, 0, 1);
      const trailColor =
        f.tint === 0 ? '#9d6af2' : f.tint === 1 ? '#7cf7ff' : '#ff6ba8';
      const fistColor =
        f.tint === 0 ? '#cfaeff' : f.tint === 1 ? '#b8fbff' : '#ffd1e8';
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(f.angle);
      // Speed-blur forearm streak
      ctx.globalAlpha = alpha * 0.42;
      ctx.fillStyle = trailColor;
      ctx.fillRect(-12, -1, 10, 2);
      ctx.globalAlpha = alpha * 0.72;
      ctx.fillRect(-7, -2, 6, 4);
      // Dark indigo gauntlet cuff
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = '#392266';
      ctx.fillRect(-2, -2, 2, 4);
      // Clenched glowing fist + gold knuckle studs
      ctx.fillStyle = fistColor;
      ctx.fillRect(0, -2, 4, 4);
      ctx.fillStyle = '#f5c842';
      ctx.fillRect(3, -2, 1, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, -1, 2, 1);
      ctx.restore();
    }
    for (const r of this.standRings) {
      const rx = Math.round(r.x - ox);
      const ry = Math.round(r.y - oy);
      if (rx < -20 || rx > this.viewW + 20 || ry < -20 || ry > this.viewH + 20) continue;
      const t = 1 - clamp(r.life / r.maxLife, 0, 1);
      const rad = Math.max(1, Math.round(1 + t * (r.maxRadius - 1)));
      ctx.globalAlpha = clamp(1 - t * 0.85, 0, 1);
      ctx.fillStyle = r.color;
      ctx.fillRect(rx - rad, ry - rad, rad * 2 + 1, 1);
      ctx.fillRect(rx - rad, ry + rad, rad * 2 + 1, 1);
      ctx.fillRect(rx - rad, ry - rad, 1, rad * 2 + 1);
      ctx.fillRect(rx + rad, ry - rad, 1, rad * 2 + 1);
      if (t < 0.35) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx - 1, ry - 1, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
    if (this.standGlyphs.length > 0) {
      ctx.font = 'bold 7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      for (const g of this.standGlyphs) {
        const gx = Math.round(g.x - ox);
        const gy = Math.round(g.y - oy);
        if (gx < -24 || gx > this.viewW + 24 || gy < -24 || gy > this.viewH + 24) continue;
        const progress = 1 - clamp(g.life / g.maxLife, 0, 1);
        ctx.globalAlpha = progress < 0.15 ? progress / 0.15 : clamp(g.life / (g.maxLife * 0.45), 0, 1);
        if (g.kind === 'go') {
          drawMenacingGlyph(ctx, gx, gy, g.color, 1);
        } else {
          ctx.fillStyle = '#140924';
          ctx.fillText('ORA!', gx + 1, gy + 1);
          ctx.fillText('ORA!', gx - 1, gy);
          ctx.fillStyle = g.color;
          ctx.fillText('ORA!', gx, gy);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Cyclops hidden optic laser beam
    if (this.laserActive) {
      const sx = this.laserStartX - ox;
      const sy = this.laserStartY - oy;
      const len = Math.hypot(
        this.laserEndX - this.laserStartX,
        this.laserEndY - this.laserStartY
      );
      const jitter = Math.sin(this.clock * 68) * (this.laserWidth >= 10 ? 0.8 : 0.35);
      const w = Math.max(2, this.laserWidth + jitter);

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(this.laserAngle);
      ctx.fillStyle = 'rgba(220, 24, 24, 0.34)';
      ctx.fillRect(-1, -(w + 6) * 0.5, len + 2, w + 6);
      ctx.fillStyle = '#e62222';
      ctx.fillRect(0, -w * 0.5, len, w);
      const midW = Math.max(1, w * 0.52);
      ctx.fillStyle = '#ff7d73';
      ctx.fillRect(0, -midW * 0.5, len, midW);
      if (w >= 4) {
        const coreW = Math.max(1, w * 0.22);
        ctx.fillStyle = '#ffecea';
        ctx.fillRect(0, -coreW * 0.5, len, coreW);
      }
      const flare = Math.max(4, Math.min(18, Math.round(w * 0.75) + 3));
      ctx.fillStyle = 'rgba(255, 70, 60, 0.78)';
      ctx.fillRect(-flare * 0.4, -flare * 0.5, flare, flare);
      const innerFlare = Math.max(2, Math.round(flare * 0.45));
      ctx.fillStyle = '#fff0ee';
      ctx.fillRect(-innerFlare * 0.3, -innerFlare * 0.5, innerFlare, innerFlare);
      if (this.laserHitWall) {
        const imp = Math.max(5, Math.min(26, Math.round(w * 0.95) + 4));
        ctx.fillStyle = 'rgba(230, 34, 34, 0.82)';
        ctx.fillRect(len - imp * 0.5, -imp * 0.5, imp, imp);
        const impIn = Math.max(2, Math.round(imp * 0.45));
        ctx.fillStyle = '#ffd9d6';
        ctx.fillRect(len - impIn * 0.5, -impIn * 0.5, impIn, impIn);
      }
      ctx.restore();
    }

    // Altar boss lightning telegraph rings
    for (const s of this.bossStrikes) {
      const sx = Math.round(s.x - ox);
      const sy = Math.round(s.y - oy);
      if (sx < -40 || sx > this.viewW + 40 || sy < -40 || sy > this.viewH + 40) continue;
      const pct = 1 - clamp(s.timer / Math.max(0.01, s.maxTimer), 0, 1);
      ctx.save();
      ctx.fillStyle = s.color;
      ctx.globalAlpha = 0.14 + pct * 0.24;
      ctx.beginPath();
      ctx.arc(sx, sy, s.radius * pct, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = s.timer < 0.18 && Math.floor(this.clock * 28) % 2 === 0 ? '#ffffff' : s.color;
      ctx.globalAlpha = 0.65 + pct * 0.35;
      ctx.lineWidth = s.timer < 0.18 ? 2 : 1;
      ctx.beginPath();
      ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Altar boss Cyclops-style beam telegraphs
    for (const e of this.entities) {
      if (!isAltarBossKind(e.kind) || e.altarChargeKind !== 'beam' || (e.altarChargeTimer ?? 0) <= 0) {
        continue;
      }
      const sx = e.x + (e.facing ?? 1) * 16 - ox;
      const sy = e.y - 16 - oy;
      const ang = e.altarAimAngle ?? 0;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      let len: number = ALTAR_BOSS_STATS.beamMaxRange;
      for (let d = 6; d <= ALTAR_BOSS_STATS.beamMaxRange; d += 6) {
        const wx = e.x + (e.facing ?? 1) * 16 + ca * d;
        const wy = e.y - 16 + sa * d;
        if (this.isSolidTile(Math.floor(wx / TILE_SIZE), Math.floor(wy / TILE_SIZE))) {
          len = d;
          break;
        }
      }
      const locked = (e.altarChargeTimer ?? 0) <= ALTAR_BOSS_STATS.beamTelegraph * 0.42;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      ctx.fillStyle = locked && Math.floor(this.clock * 26) % 2 === 0 ? '#fff0ee' : '#ff3b4a';
      ctx.globalAlpha = locked ? 0.85 : 0.45;
      ctx.fillRect(0, locked ? -1 : -0.5, len, locked ? 2 : 1);
      ctx.restore();
    }

    // Active Altar boss Cyclops-style ruby optic beams
    for (const b of this.bossBeams) {
      const sx = b.sx - ox;
      const sy = b.sy - oy;
      const len = Math.hypot(b.ex - b.sx, b.ey - b.sy);
      const fade = clamp(b.timer / Math.min(0.18, b.maxTimer), 0, 1);
      const jitter = Math.sin(this.clock * 72 + b.bossId) * 0.9;
      const w = Math.max(2, (b.width + jitter) * fade);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(b.angle);
      ctx.fillStyle = 'rgba(220, 24, 24, 0.36)';
      ctx.fillRect(-1, -(w + 6) * 0.5, len + 2, w + 6);
      ctx.fillStyle = '#e62222';
      ctx.fillRect(0, -w * 0.5, len, w);
      ctx.fillStyle = '#ff7d73';
      ctx.fillRect(0, -w * 0.26, len, Math.max(1, w * 0.52));
      ctx.fillStyle = '#ffecea';
      ctx.fillRect(0, -w * 0.11, len, Math.max(1, w * 0.22));
      const flare = Math.max(4, Math.round(w * 0.8) + 3);
      ctx.fillStyle = 'rgba(255, 70, 60, 0.82)';
      ctx.fillRect(-flare * 0.4, -flare * 0.5, flare, flare);
      ctx.fillStyle = '#fff0ee';
      ctx.fillRect(-2, -2, 4, 4);
      if (b.hitWall) {
        const imp = Math.max(5, Math.round(w) + 4);
        ctx.fillStyle = 'rgba(230, 34, 34, 0.82)';
        ctx.fillRect(len - imp * 0.5, -imp * 0.5, imp, imp);
      }
      ctx.restore();
    }

    // Brief on-canvas beam width preview after scrolling the wheel as Cyclops
    if (
      this.laserSizeFeedback > 0 &&
      this.save.equippedSkin === 'cyclops' &&
      this.phase === 'PLAYING'
    ) {
      const alpha = clamp(this.laserSizeFeedback / 0.35, 0, 1);
      const lx = Math.round(this.px - ox);
      const ly = Math.round(this.py - oy) - 24;
      const bw = this.laserWidth;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#140909';
      ctx.fillRect(lx - Math.floor(bw / 2) - 1, ly - 1, bw + 2, 4);
      ctx.fillStyle = '#e62222';
      ctx.fillRect(lx - Math.floor(bw / 2), ly, bw, 2);
      ctx.fillStyle = '#ff9e96';
      ctx.fillRect(lx - Math.floor(bw / 4), ly, Math.max(1, Math.floor(bw / 2)), 1);
      ctx.font = 'bold 7px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#120a0a';
      ctx.fillText(`${bw}`, lx + 1, ly - 2);
      ctx.fillStyle = '#ff8a82';
      ctx.fillText(`${bw}`, lx, ly - 3);
      ctx.restore();
    }

    // Celestial totem & Christmas gift glows above darkness
    for (const p of this.pickups) {
      if (p.kind !== 'totem' && p.kind !== 'gift') continue;
      const tx = p.x - ox;
      const ty = p.y - oy;
      if (tx < -24 || tx > this.viewW + 24 || ty < -24 || ty > this.viewH + 64) continue;
      if (p.kind === 'totem') {
        drawTotemGlow(ctx, tx, ty, this.clock);
      } else {
        const pulse = Math.sin(this.clock * 4.5 + p.x * 0.05) * 2;
        const g = ctx.createRadialGradient(tx, ty - 4, 1, tx, ty - 4, 16 + pulse);
        g.addColorStop(0, 'rgba(255, 224, 102, 0.34)');
        g.addColorStop(0.55, 'rgba(220, 38, 38, 0.16)');
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty - 4, 16 + pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Danuñor Ángel radiant divine orbs above darkness
    for (const o of this.bossOrbs) {
      const bx = Math.round(o.x - ox);
      const by = Math.round(o.y - oy);
      if (bx < -12 || bx > this.viewW + 12 || by < -12 || by > this.viewH + 12) continue;
      const pulse = Math.floor(o.age * 16) % 2;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.42)';
      ctx.fillRect(bx - 5 - pulse, by - 5 - pulse, 10 + pulse * 2, 10 + pulse * 2);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(bx - 3, by - 3, 6, 6);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(bx - 2, by - 2, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 1, 2, 2);
    }

    // Towering Luz divina teleport portal descending upon defeating Danuñor Ángel
    if (this.divineLight) {
      const dlx = this.divineLight.x - ox;
      const dly = this.divineLight.y - oy;
      if (dlx > -48 && dlx < this.viewW + 48 && dly > -48 && dly < this.viewH + 48) {
        drawDivineLight(ctx, dlx, dly, this.clock, this.divineLight.age, this.viewH);
      }
    }

    // Active beacon vertical shimmer on screen
    if (this.hasBeacon) {
      const beacon = this.pickups.find((p) => p.kind === 'beacon');
      if (beacon) {
        const bx = Math.round(beacon.x - ox);
        const by = Math.round(beacon.y - oy);
        if (bx > -16 && bx < this.viewW + 16 && by > -16 && by < this.viewH + 16) {
          ctx.fillStyle = '#ffe066';
          ctx.globalAlpha = 0.25 + Math.sin(this.clock * 8) * 0.12;
          ctx.fillRect(bx - 1, by - 46, 2, 36);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Floating score texts
    if (this.floatingTexts.length > 0) {
      ctx.font = 'bold 8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      for (const ft of this.floatingTexts) {
        ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
        const fx = Math.round(ft.x - ox);
        const fy = Math.round(ft.y - oy);
        ctx.fillStyle = '#120f08';
        ctx.fillText(ft.text, fx + 1, fy + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, fx, fy);
      }
      ctx.globalAlpha = 1;
    }

    // Subtle red VHS damage flash & danger edge vignette
    if (this.hitFlash > 0) {
      ctx.fillStyle = `rgba(185, 38, 28, ${(this.hitFlash * 0.36).toFixed(3)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    } else if (this.dangerLevel > 0.35 && this.phase === 'PLAYING') {
      const pulse = (0.5 + Math.sin(this.clock * 9) * 0.5) * (this.dangerLevel - 0.35) * 0.22;
      const grad = ctx.createRadialGradient(
        this.viewW / 2,
        this.viewH / 2,
        this.viewH * 0.32,
        this.viewW / 2,
        this.viewH / 2,
        this.viewW * 0.65
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(160, 24, 18, ${pulse.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    if (this.grabbedByGhostId !== null && this.phase === 'PLAYING') {
      const pulse = 0.22 + (0.5 + Math.sin(this.clock * 10) * 0.5) * 0.16;
      const grad = ctx.createRadialGradient(
        this.viewW / 2,
        this.viewH / 2,
        this.viewH * 0.26,
        this.viewW / 2,
        this.viewH / 2,
        this.viewW * 0.62
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(74, 212, 200, ${pulse.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    if (this.divineFlash > 0) {
      ctx.fillStyle = `rgba(255, 250, 220, ${(this.divineFlash * 0.72).toFixed(3)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    // Off-screen directional indicator for nearest living Danuñor de JoJo's
    if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
      let nearestJojo: Entity | null = null;
      let nearestDist = Infinity;
      for (const e of this.entities) {
        if (e.kind !== 'dinoJojo') continue;
        const d = Math.hypot(e.x - this.px, e.y - this.py);
        if (d < nearestDist) {
          nearestDist = d;
          nearestJojo = e;
        }
      }
      if (nearestJojo) {
        const sx = nearestJojo.x - ox;
        const sy = nearestJojo.y - 18 - oy;
        const inView =
          sx >= 14 && sx <= this.viewW - 14 && sy >= 14 && sy <= this.viewH - 14;
        if (!inView) {
          const cx = this.viewW * 0.5;
          const cy = this.viewH * 0.5;
          const angle = Math.atan2(sy - cy, sx - cx);
          const padX = Math.max(18, this.viewW * 0.5 - 24);
          const padY = Math.max(24, this.viewH * 0.5 - 32);
          const ca = Math.cos(angle);
          const sa = Math.sin(angle);
          const tX = Math.abs(ca) > 0.001 ? padX / Math.abs(ca) : Infinity;
          const tY = Math.abs(sa) > 0.001 ? padY / Math.abs(sa) : Infinity;
          const distEdge = Math.min(tX, tY);
          const ax = Math.round(cx + ca * distEdge);
          const ay = Math.round(cy + sa * distEdge);
          const pulse = Math.floor(this.clock * 6) % 2 === 0;

          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(angle);
          // Outer dark violet outline chevron
          ctx.fillStyle = '#180a2e';
          ctx.beginPath();
          ctx.moveTo(9, 0);
          ctx.lineTo(-6, -7);
          ctx.lineTo(-3, 0);
          ctx.lineTo(-6, 7);
          ctx.closePath();
          ctx.fill();
          // Pulsing royal purple / gold fill
          ctx.fillStyle = pulse ? '#facc15' : '#a855f7';
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-4, -5);
          ctx.lineTo(-1, 0);
          ctx.lineTo(-4, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Tiny distance label in meters below/above arrow
          const meters = Math.max(1, Math.round(nearestDist / TILE_SIZE));
          ctx.font = 'bold 6px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#180a2e';
          ctx.fillText(`JOJO ${meters}m`, ax + 1, ay + 12);
          ctx.fillStyle = pulse ? '#fde047' : '#d8b4fe';
          ctx.fillText(`JOJO ${meters}m`, ax, ay + 11);
        }
      }
    }

    // Minimap during play
    if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
      this.renderMinimap();
    }
  }

  private renderHeaven(ctx: CanvasRenderingContext2D): void {
    const w = this.viewW;
    const h = this.viewH;
    const t = this.heavenTime;

    // 1. Serene radiant celestial sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1e5aa8');
    sky.addColorStop(0.32, '#4ba3e3');
    sky.addColorStop(0.68, '#b8e8ff');
    sky.addColorStop(1, '#fff3c4');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Soft twinkling upper-sky pixel stars
    for (let i = 0; i < 28; i++) {
      const sx = Math.floor(((i * 97 + 19) % 100) * 0.01 * w);
      const sy = Math.floor(((i * 53 + 7) % 42) * 0.01 * h);
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7));
      ctx.fillStyle = `rgba(255, 252, 228, ${a.toFixed(2)})`;
      ctx.fillRect(sx, sy, 1, 1);
      if (i % 5 === 0) {
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }

    // 3. Slow sweeping diagonal golden god rays from the zenith
    ctx.save();
    for (let i = -2; i <= 2; i++) {
      const rx = w * 0.5 + i * (w * 0.14) + Math.sin(t * 0.35 + i) * 10;
      const rw = Math.max(10, Math.round(w * 0.055));
      const alpha = 0.08 + 0.04 * Math.sin(t * 0.9 + i * 1.3);
      ctx.fillStyle = `rgba(255, 246, 196, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.5, 0);
      ctx.lineTo(rx + rw * 0.5, 0);
      ctx.lineTo(rx + rw * 1.9 + i * 18, h);
      ctx.lineTo(rx + rw * 0.2 + i * 18, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Parallax drifting pixel clouds
    const drawCloud = (cx: number, cy: number, cw: number, ch: number, alpha: number) => {
      const x = Math.round(cx);
      const y = Math.round(cy);
      ctx.fillStyle = `rgba(220, 238, 252, ${(alpha * 0.85).toFixed(2)})`;
      ctx.fillRect(x, y + Math.round(ch * 0.45), cw, Math.round(ch * 0.55));
      ctx.fillStyle = `rgba(255, 253, 245, ${alpha.toFixed(2)})`;
      ctx.fillRect(x + 2, y + Math.round(ch * 0.3), cw - 4, Math.round(ch * 0.5));
      ctx.fillRect(
        x + Math.round(cw * 0.18),
        y + Math.round(ch * 0.1),
        Math.round(cw * 0.34),
        Math.round(ch * 0.5)
      );
      ctx.fillRect(
        x + Math.round(cw * 0.46),
        y,
        Math.round(cw * 0.36),
        Math.round(ch * 0.55)
      );
    };
    for (let i = 0; i < 7; i++) {
      const cw = 36 + (i % 3) * 20;
      const ch = 12 + (i % 2) * 6;
      const speed = 4 + (i % 3) * 2.5;
      const span = w + cw * 2;
      const cx = (((i * 113 + t * speed) % span) + span) % span - cw;
      const cy = h * (0.28 + (i % 4) * 0.16);
      drawCloud(cx, cy, cw, ch, i % 2 === 0 ? 0.62 : 0.8);
    }

    // 5. Sanctuary cloud terrace & gilded marble pillars positioned cleanly in upper/mid frame
    // Keep Danuñor Dios framed prominently in the upper half above the blessing cards
    const deityY = this.isPortrait ? h * 0.25 : h * 0.31;
    const deityScale = this.isPortrait
      ? clamp(Math.floor(Math.min(w / 56, h / 82)), 2, 3)
      : clamp(Math.floor(Math.min(w / 82, h / 66)), 2, 4);
    const platY = Math.round(deityY + deityScale * 11.5);
    const platW = Math.min(w - 16, Math.max(132, Math.round(deityScale * 48)));
    const platX = Math.round(w / 2 - platW / 2);

    // Fluted golden-ivory flanking pillars behind the platform
    const drawPillar = (px: number) => {
      const pw = 10;
      const ph = Math.max(28, Math.round(deityScale * 14));
      const py = platY - ph + 4;
      ctx.fillStyle = '#c9a962';
      ctx.fillRect(px - 2, py, pw + 4, 3);
      ctx.fillRect(px - 2, platY + 1, pw + 4, 3);
      ctx.fillStyle = '#e8dec2';
      ctx.fillRect(px, py + 3, pw, ph - 2);
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(px + 2, py + 3, 2, ph - 2);
      ctx.fillRect(px + 6, py + 3, 2, ph - 2);
    };
    drawPillar(platX + 10);
    drawPillar(platX + platW - 20);

    // Cloud cushions supporting the marble terrace
    drawCloud(platX - 18, platY + 4, 52, 16, 0.96);
    drawCloud(platX + platW - 34, platY + 4, 52, 16, 0.96);
    drawCloud(w / 2 - 44, platY + 7, 88, 18, 0.98);

    // Marble-and-gold sanctuary floor
    ctx.fillStyle = '#b58d2e';
    ctx.fillRect(platX - 2, platY + 6, platW + 4, 4);
    ctx.fillStyle = '#f2e8cc';
    ctx.fillRect(platX, platY, platW, 7);
    ctx.fillStyle = '#fffdf5';
    ctx.fillRect(platX + 2, platY, platW - 4, 3);
    ctx.fillStyle = '#e8bd3e';
    ctx.fillRect(platX, platY, platW, 1);
    ctx.fillRect(platX + 4, platY + 5, platW - 8, 1);
    // Subtle golden carpet runner down the center
    ctx.fillStyle = '#d9a426';
    ctx.fillRect(Math.round(w / 2 - 14), platY + 1, 28, 4);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(Math.round(w / 2 - 10), platY + 2, 20, 2);

    // 6. Colossal sovereign Danuñor Dios floating majestically above the sanctuary
    drawGodDanunor(ctx, w / 2, deityY, deityScale, t);

    // 7. Player's equipped skin & equipped pets standing peacefully facing Danuñor Dios
    const playerX = Math.round(w / 2);
    const playerY = platY + 3;
    ctx.fillStyle = 'rgba(110, 92, 54, 0.35)';
    ctx.fillRect(playerX - 4, playerY, 8, 2);
    const pSprite = this.sprites.skins[this.save.equippedSkin].up[0];
    ctx.drawImage(pSprite, playerX - 8, playerY - 17);

    for (let i = 0; i < this.activePets.length; i++) {
      const pet = this.activePets[i];
      const side = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2) + 1;
      const px = playerX + side * (18 + (tier - 1) * 20);
      const py = playerY + (tier % 2 === 0 ? 1 : 0);
      if (px < 10 || px > w - 10) continue;
      drawPetSprite(
        ctx,
        pet.id,
        px,
        py,
        (side < 0 ? 1 : -1) as 1 | -1,
        t + i * 0.45,
        false,
        0,
        false,
        0
      );
    }

    // 8. Ascending warm golden stardust across Heaven
    for (let i = 0; i < 18; i++) {
      const frac = (t * 0.14 + i * 0.057) % 1;
      const mx = Math.round(((i * 71 + 13) % 100) * 0.01 * w + Math.sin(t + i) * 6);
      const my = Math.round((1 - frac) * h);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 210, 0.72)' : 'rgba(255, 224, 102, 0.55)';
      ctx.fillRect(mx, my, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
    }

    // 9. Fading white-gold transition flash on arrival
    if (this.divineFlash > 0) {
      ctx.fillStyle = `rgba(255, 253, 240, ${clamp(this.divineFlash, 0, 1).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private getLightIntensity(mode: 'steady' | 'flicker' | 'dim', phase: number): number {
    if (mode === 'steady') return 0.92;
    if (mode === 'dim') return 0.56;
    const wave =
      Math.sin(this.clock * 11 + phase) * Math.sin(this.clock * 27 + phase * 1.7);
    return wave > 0.35 ? 0.18 : 0.86;
  }

  private renderLighting(
    mainCtx: CanvasRenderingContext2D,
    ox: number,
    oy: number
  ): void {
    const lctx = this.lightCtx;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, this.viewW, this.viewH);
    lctx.fillStyle = 'rgba(11, 10, 6, 0.76)';
    lctx.fillRect(0, 0, this.viewW, this.viewH);

    lctx.globalCompositeOperation = 'destination-out';

    const punchCircle = (cx: number, cy: number, r: number, strength: number) => {
      const g = lctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(0.6, `rgba(0,0,0,${(strength * 0.58).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(cx, cy, r, 0, Math.PI * 2);
      lctx.fill();
    };

    // Overhead fluorescent ceiling pools
    for (let i = 0; i < this.map.lights.length; i++) {
      const lt = this.map.lights[i];
      if (
        lt.x < ox - lt.radius ||
        lt.x > ox + this.viewW + lt.radius ||
        lt.y < oy - lt.radius ||
        lt.y > oy + this.viewH + lt.radius
      ) {
        continue;
      }
      const intensity = this.getLightIntensity(lt.mode, lt.phase);
      punchCircle(lt.x - ox, lt.y - oy, lt.radius, 0.68 * intensity);
    }

    // Pickups faint warm glow so they catch the eye across dim rooms
    for (const p of this.pickups) {
      if (
        p.x < ox - 36 ||
        p.x > ox + this.viewW + 36 ||
        p.y < oy - 36 ||
        p.y > oy + this.viewH + 36
      ) {
        continue;
      }
      const pRadius =
        p.kind === 'beacon' ? 56 : p.kind === 'totem' ? 46 : p.kind === 'gift' ? 42 : 24;
      const pStrength =
        p.kind === 'beacon' ? 0.9 : p.kind === 'totem' ? 0.86 : p.kind === 'gift' ? 0.8 : 0.48;
      punchCircle(p.x - ox, p.y - oy, pRadius, pStrength);
    }

    // Exit sign subtle glow
    const decMinTx = Math.max(0, Math.floor(ox / TILE_SIZE) - 1);
    const decMaxTx = Math.min(this.map.width - 1, Math.ceil((ox + this.viewW) / TILE_SIZE) + 1);
    const decMinTy = Math.max(0, Math.floor(oy / TILE_SIZE) - 1);
    const decMaxTy = Math.min(this.map.height - 1, Math.ceil((oy + this.viewH) / TILE_SIZE) + 1);
    for (let ty = decMinTy; ty <= decMaxTy; ty++) {
      for (let tx = decMinTx; tx <= decMaxTx; tx++) {
        const dec = this.map.decals.get(ty * this.map.width + tx);
        if (dec && dec.kind === 'exit') {
          punchCircle((tx + 0.5) * TILE_SIZE - ox, (ty + 0.55) * TILE_SIZE - oy, 30, 0.72);
        }
      }
    }

    // Warm golden glow around secret Caja fuerte & radiant halo around Danuñor Ángel
    for (const e of this.entities) {
      if (e.kind === 'safe') {
        if (
          e.x < ox - 50 ||
          e.x > ox + this.viewW + 50 ||
          e.y < oy - 50 ||
          e.y > oy + this.viewH + 50
        ) {
          continue;
        }
        punchCircle(e.x - ox, e.y - 10 - oy, 46, 0.8);
      } else if (e.kind === 'goldenEntity') {
        if (
          e.x < ox - 60 ||
          e.x > ox + this.viewW + 60 ||
          e.y < oy - 60 ||
          e.y > oy + this.viewH + 60
        ) {
          continue;
        }
        punchCircle(e.x - ox, e.y - 12 - oy, 58, 0.9);
      } else if (e.kind === 'ghost') {
        if (
          e.x < ox - 44 ||
          e.x > ox + this.viewW + 44 ||
          e.y < oy - 44 ||
          e.y > oy + this.viewH + 44
        ) {
          continue;
        }
        const carrying = this.grabbedByGhostId === e.id;
        punchCircle(e.x - ox, e.y - 11 - oy, carrying ? 42 : 28, carrying ? 0.5 : 0.34);
      } else if (e.kind === 'angelDino') {
        punchCircle(e.x - ox, e.y - 16 - oy, 82, 0.94);
      } else if (e.kind === 'dinoJojo') {
        punchCircle(e.x - ox, e.y - 16 - oy, 86, 0.9);
      } else if (isAltarBossKind(e.kind)) {
        punchCircle(e.x - ox, e.y - 16 - oy, 76, 0.86);
      }
    }
    for (const o of this.bossOrbs) {
      punchCircle(o.x - ox, o.y - oy, 20, 0.62);
    }
    for (const b of this.bossBeams) {
      const ldx = b.ex - b.sx;
      const ldy = b.ey - b.sy;
      const len = Math.hypot(ldx, ldy);
      for (let d = 0; d <= len; d += 28) {
        const f = len > 0 ? d / len : 0;
        punchCircle(b.sx + ldx * f - ox, b.sy + ldy * f - oy, 24, 0.85);
      }
    }
    if (this.divineLight) {
      punchCircle(this.divineLight.x - ox, this.divineLight.y - oy, 98, 1);
    }

    // Warm visibility at the Altar de los Danuñors chamber
    const az = this.map.altarZone;
    if (
      az.x > ox - 140 &&
      az.x < ox + this.viewW + 140 &&
      az.y > oy - 140 &&
      az.y < oy + this.viewH + 140
    ) {
      punchCircle(az.x - ox, az.y - oy, 118, 0.78);
    }

    // Subtle ambient visibility at special boss chambers
    for (const sz of this.map.specialZones) {
      if (
        sz.x < ox - 110 ||
        sz.x > ox + this.viewW + 110 ||
        sz.y < oy - 110 ||
        sz.y > oy + this.viewH + 110
      ) {
        continue;
      }
      punchCircle(sz.x - ox, sz.y - oy, 95, 0.55);
    }

    // Personal warm halo around the player (always readable!)
    const psx = this.px - ox;
    const psy = this.py - 6 - oy;
    punchCircle(psx, psy, this.flashlightOn ? 72 : 58, 0.88);
    for (const pet of this.activePets) {
      const isFirePet = pet.id === 'dinoFire';
      const isElectricPet = pet.id === 'dinoElectric';
      const isStandPet = pet.id === 'starStand';
      const isMagePet = pet.id === 'dinoMage';
      const isFloppaPet = pet.id === 'floppa';
      const isDragonPet = pet.id === 'enderDragon';
      const isJojoPet = pet.id === 'dinoJojoPet';
      const isGodPet = pet.id === 'dinoGod';
      punchCircle(
        pet.x - ox,
        pet.y - (isDragonPet ? 14 : isStandPet || isMagePet || isJojoPet || isGodPet ? 11 : isFloppaPet ? 6 : 5) - oy,
        isGodPet
          ? 74
          : isStandPet
            ? pet.standAttacking
              ? 62
              : 46
            : isJojoPet
              ? pet.jojoAttacking
                ? 56
                : 46
              : isMagePet
                ? pet.mageCastTimer > 0
                  ? 58
                  : 48
                : isDragonPet
                  ? pet.dragonCastTimer > 0
                    ? 60
                    : 50
                  : isElectricPet
                    ? pet.electricZapTimer > 0
                      ? 60
                      : 46
                    : isFirePet
                      ? 46
                      : isFloppaPet
                        ? 38
                        : 36,
        isGodPet
          ? 0.9
          : isStandPet
            ? pet.standAttacking
              ? 0.8
              : 0.7
          : isJojoPet
            ? pet.jojoAttacking
              ? 0.78
              : 0.7
            : isMagePet
              ? pet.mageCastTimer > 0
                ? 0.78
                : 0.72
              : isDragonPet
                ? pet.dragonCastTimer > 0
                  ? 0.8
                  : 0.68
                : isElectricPet
                  ? pet.electricZapTimer > 0
                    ? 0.82
                    : 0.72
                  : isFirePet
                    ? 0.72
                    : isFloppaPet
                      ? 0.66
                      : 0.62
      );
    }
    for (const baby of this.babyFloppas) {
      const bx = baby.x - ox;
      const by = baby.y - 4 - oy;
      if (bx < -22 || bx > this.viewW + 22 || by < -22 || by > this.viewH + 22) continue;
      punchCircle(bx, by, 20, 0.42);
    }
    for (const b of this.arcaneBolts) {
      punchCircle(b.x - ox, b.y - oy, 24, 0.64);
    }
    for (const r of this.standRings) {
      punchCircle(r.x - ox, r.y - oy, 22, 0.62);
    }

    // Muzzle flash, golden machete, fire abilities & active soul wisps light punch
    if (this.muzzleFlash > 0) {
      punchCircle(this.muzzleX - ox, this.muzzleY - oy, 46, 0.95);
    }
    if (this.macheteFlight) {
      punchCircle(this.macheteFlight.x - ox, this.macheteFlight.y - oy, 36, 0.72);
    }
    if (this.macheteSlash) {
      const a = this.macheteSlash.angle;
      punchCircle(this.px + Math.cos(a) * 14 - ox, this.py - 7 + Math.sin(a) * 14 - oy, 38, 0.7);
    }
    for (const fb of this.fireballs) {
      punchCircle(fb.x - ox, fb.y - oy, 26, 0.68);
    }
    if (this.flameActive) {
      const fca = Math.cos(this.aimAngle);
      const fsa = Math.sin(this.aimAngle);
      const steps: Array<[number, number, number]> = [
        [28, 34, 0.85],
        [60, 42, 0.78],
        [92, 48, 0.65],
      ];
      for (const [d, r, s] of steps) {
        const lx = this.px + fca * d;
        const ly = this.py - 7 + fsa * d;
        punchCircle(lx - ox, ly - oy, r, s);
        if (isWallTile(this.map, Math.floor(lx / TILE_SIZE), Math.floor((ly + 3) / TILE_SIZE))) {
          break;
        }
      }
    }
    for (const w of this.soulWisps) {
      punchCircle(w.x - ox, w.y - oy, 18, 0.45);
    }
    for (const b of this.bullets) {
      punchCircle(b.x - ox, b.y - oy, b.isAdmin ? 28 : 18, b.isAdmin ? 0.85 : 0.55);
    }
    if (this.laserActive) {
      const ldx = this.laserEndX - this.laserStartX;
      const ldy = this.laserEndY - this.laserStartY;
      const len = Math.hypot(ldx, ldy);
      const r = Math.max(22, this.laserWidth * 1.35 + 10);
      for (let d = 0; d <= len; d += 22) {
        const f = len > 0 ? d / len : 0;
        punchCircle(
          this.laserStartX + ldx * f - ox,
          this.laserStartY + ldy * f - oy,
          r,
          0.95
        );
      }
      punchCircle(this.laserEndX - ox, this.laserEndY - oy, r + 8, 1);
    }

    // Raycasted flashlight cone
    let conePoints: [number, number][] | null = null;
    if (this.flashlightOn) {
      const rays = 40;
      const half = this.stats.flashlightAngle;
      // Clamp visual raycast to the screen diagonal so x11 flashlightRange stays smooth at 60 FPS
      const range = Math.min(this.stats.flashlightRange, Math.hypot(this.viewW, this.viewH) + 32);
      conePoints = [[psx, psy]];
      for (let r = 0; r <= rays; r++) {
        const a = this.aimAngle - half + (half * 2 * r) / rays;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        let hitDist = range;
        for (let d = 6; d <= range; d += 4) {
          const rx = this.px + ca * d;
          const ry = this.py - 4 + sa * d;
          if (isWallTile(this.map, Math.floor(rx / TILE_SIZE), Math.floor(ry / TILE_SIZE))) {
            hitDist = Math.min(range, d + 7);
            break;
          }
        }
        conePoints.push([psx + ca * hitDist, psy + sa * hitDist]);
      }

      lctx.save();
      lctx.beginPath();
      lctx.moveTo(conePoints[0][0], conePoints[0][1]);
      for (let k = 1; k < conePoints.length; k++) {
        lctx.lineTo(conePoints[k][0], conePoints[k][1]);
      }
      lctx.closePath();
      lctx.clip();

      const fg = lctx.createRadialGradient(psx, psy, 4, psx, psy, range);
      fg.addColorStop(0, 'rgba(0,0,0,1)');
      fg.addColorStop(0.68, 'rgba(0,0,0,0.88)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = fg;
      lctx.fillRect(0, 0, this.viewW, this.viewH);
      lctx.restore();
    }

    // Apply darkness mask
    mainCtx.drawImage(this.lightCanvas, 0, 0);

    // Subtle crimson ambient haze inside visible special boss chambers
    for (const sz of this.map.specialZones) {
      const zsx = sz.x - ox;
      const zsy = sz.y - oy;
      if (zsx < -120 || zsx > this.viewW + 120 || zsy < -120 || zsy > this.viewH + 120) {
        continue;
      }
      const rg = mainCtx.createRadialGradient(zsx, zsy, 8, zsx, zsy, 110);
      rg.addColorStop(0, 'rgba(185, 36, 28, 0.14)');
      rg.addColorStop(1, 'rgba(185, 36, 28, 0)');
      mainCtx.fillStyle = rg;
      mainCtx.fillRect(zsx - 110, zsy - 110, 220, 220);
    }

    // Subtle violet-gold ambient haze inside the Altar de los Danuñors chamber
    const asx = az.x - ox;
    const asy = az.y - oy;
    if (asx > -140 && asx < this.viewW + 140 && asy > -140 && asy < this.viewH + 140) {
      const ag = mainCtx.createRadialGradient(asx, asy, 10, asx, asy, 128);
      ag.addColorStop(0, 'rgba(155, 108, 245, 0.16)');
      ag.addColorStop(0.55, 'rgba(232, 198, 88, 0.08)');
      ag.addColorStop(1, 'rgba(155, 108, 245, 0)');
      mainCtx.fillStyle = ag;
      mainCtx.fillRect(asx - 128, asy - 128, 256, 256);
    }

    // Delicate additive skin-tinted beam shimmer
    if (conePoints) {
      const tint = getSkinDef(this.save.equippedSkin).beamTint;
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'lighter';
      mainCtx.globalAlpha = 0.08;
      mainCtx.fillStyle = tint;
      mainCtx.beginPath();
      mainCtx.moveTo(conePoints[0][0], conePoints[0][1]);
      for (let k = 1; k < conePoints.length; k++) {
        mainCtx.lineTo(conePoints[k][0], conePoints[k][1]);
      }
      mainCtx.closePath();
      mainCtx.fill();
      mainCtx.restore();
    }
  }

  private renderMinimap(): void {
    const mctx = this.minimapCtx;
    const canvas = this.minimapCanvas;
    if (!mctx || !canvas) return;

    const size = canvas.width; // 112
    const cell = 3; // 3x3 px per tile
    const halfTiles = Math.floor(size / cell / 2);
    const ptx = Math.floor(this.px / TILE_SIZE);
    const pty = Math.floor(this.py / TILE_SIZE);

    mctx.fillStyle = '#0e0c07';
    mctx.fillRect(0, 0, size, size);

    for (let dy = -halfTiles; dy <= halfTiles; dy++) {
      for (let dx = -halfTiles; dx <= halfTiles; dx++) {
        const tx = ptx + dx;
        const ty = pty + dy;
        if (tx < 0 || tx >= this.map.width || ty < 0 || ty >= this.map.height) continue;
        const i = ty * this.map.width + tx;
        if (this.map.explored[i] === 0) continue;
        const sec = SECTORS[SECTOR_ORDER[this.map.sectors[i]]];
        mctx.fillStyle =
          this.map.walls[i] === 1
            ? sec.minimapWall
            : this.dirtBlocks.has(i)
              ? '#9c6c46'
              : sec.minimapFloor;
        const mx = Math.floor(size / 2 + dx * cell - cell / 2);
        const my = Math.floor(size / 2 + dy * cell - cell / 2);
        mctx.fillRect(mx, my, cell, cell);
      }
    }

    const radarR = this.stats.radarRadiusTiles;

    // Special boss chamber frames when explored or within radar range
    for (const sz of this.map.specialZones) {
      const dx = sz.tx - ptx;
      const dy = sz.ty - pty;
      const dist = Math.hypot(dx, dy);
      const explored = this.map.explored[sz.ty * this.map.width + sz.tx] === 1;
      if (dist <= halfTiles && (explored || dist <= radarR)) {
        const mx = Math.round(size / 2 + dx * cell);
        const my = Math.round(size / 2 + dy * cell);
        mctx.strokeStyle = '#c9382e';
        mctx.lineWidth = 1;
        mctx.strokeRect(mx - 3.5, my - 3.5, 7, 7);
      }
    }

    // Pickups (if radar Nv.1+), Totems, Christmas gifts, & Beacon
    let nearestTotem: { dx: number; dy: number; dist: number } | null = null;
    const gifts: Array<{ dx: number; dy: number; dist: number }> = [];
    let nearestGift: { dx: number; dy: number; dist: number } | null = null;
    for (const p of this.pickups) {
      const dx = p.tx - ptx;
      const dy = p.ty - pty;
      const dist = Math.hypot(dx, dy);

      if (p.kind === 'totem') {
        if (!nearestTotem || dist < nearestTotem.dist) {
          nearestTotem = { dx, dy, dist };
        }
        const explored = this.map.explored[p.ty * this.map.width + p.tx] === 1;
        if (dist <= halfTiles && (explored || dist <= radarR)) {
          const pulse = Math.floor(this.clock * 5) % 2 === 0;
          const mx = Math.round(size / 2 + dx * cell);
          const my = Math.round(size / 2 + dy * cell);
          mctx.fillStyle = '#1f1606';
          mctx.fillRect(mx - 2, my - 2, 5, 5);
          mctx.fillStyle = pulse ? '#fff9cc' : '#ffd84d';
          mctx.fillRect(mx - 1, my - 2, 3, 5);
          mctx.fillRect(mx - 2, my - 1, 5, 3);
          mctx.fillStyle = '#7cdfff';
          mctx.fillRect(mx, my, 1, 1);
        }
        continue;
      }

      if (p.kind === 'gift') {
        const entry = { dx, dy, dist };
        gifts.push(entry);
        if (!nearestGift || dist < nearestGift.dist) {
          nearestGift = entry;
        }
        continue;
      }

      if (p.kind === 'beacon') {
        const pulse = Math.floor(this.clock * 6) % 2 === 0;
        const clamped = Math.min(dist, halfTiles - 1.5);
        const angle = Math.atan2(dy, dx);
        const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
        const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
        mctx.fillStyle = pulse ? '#fff08a' : '#d49d28';
        mctx.fillRect(mx - 2, my - 2, 5, 5);
        continue;
      }

      if (!this.stats.radarShowsPickups || dist > radarR || dist > halfTiles) continue;
      mctx.fillStyle =
        p.kind === 'almond' ? '#62d18f' : p.kind === 'battery' ? '#8cc9ff' : '#f5d256';
      const mx = Math.round(size / 2 + dx * cell);
      const my = Math.round(size / 2 + dy * cell);
      mctx.fillRect(mx - 1, my - 1, 2, 2);
    }

    // Pulsing directional rim pip pointing toward the nearest remaining totem
    if (nearestTotem) {
      const pulse = Math.floor(this.clock * 5) % 2 === 0;
      const clamped = Math.min(nearestTotem.dist, halfTiles - 1.4);
      const angle = Math.atan2(nearestTotem.dy, nearestTotem.dx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = '#1f1606';
      mctx.fillRect(mx - 2, my - 2, 5, 5);
      mctx.fillStyle = pulse ? '#ffffff' : '#ffe05c';
      mctx.fillRect(mx - 1, my - 2, 3, 5);
      mctx.fillRect(mx - 2, my - 1, 5, 3);
      mctx.fillStyle = '#68d4ff';
      mctx.fillRect(mx, my, 1, 1);
    }

    // Regular entities (if radar Nv.2+)
    if (this.stats.radarShowsEntities) {
      for (const e of this.entities) {
        if (
          e.kind === 'mega' ||
          e.kind === 'angelDino' ||
          e.kind === 'dinoJojo' ||
          isAltarBossKind(e.kind) ||
          e.kind === 'safe' ||
          e.kind === 'goldenEntity'
        ) {
          continue;
        }
        const dx = e.x / TILE_SIZE - ptx;
        const dy = e.y / TILE_SIZE - pty;
        const dist = Math.hypot(dx, dy);
        if (dist > radarR || dist > halfTiles) continue;
        const mx = Math.round(size / 2 + dx * cell);
        const my = Math.round(size / 2 + dy * cell);
        mctx.fillStyle =
          e.freezeTimer > 0
            ? '#7cdff5'
            : e.kind === 'ghost'
              ? '#9bf2ea'
              : e.kind === 'dinoZombie'
                ? '#76b852'
                : '#ff4d42';
        mctx.fillRect(mx - 1, my - 1, 3, 3);
      }
    }

    // Living Mega Entidades (larger 5x5 dot when inside explored/radar range, rim pip within 26 tiles)
    for (const e of this.entities) {
      if (e.kind !== 'mega') continue;
      const etx = clamp(Math.floor(e.x / TILE_SIZE), 0, this.map.width - 1);
      const ety = clamp(Math.floor(e.y / TILE_SIZE), 0, this.map.height - 1);
      const dx = e.x / TILE_SIZE - ptx;
      const dy = e.y / TILE_SIZE - pty;
      const dist = Math.hypot(dx, dy);
      const explored = this.map.explored[ety * this.map.width + etx] === 1;
      const pulse = Math.floor(this.clock * 4) % 2 === 0;
      if (dist <= halfTiles && (explored || dist <= radarR)) {
        const mx = Math.round(size / 2 + dx * cell);
        const my = Math.round(size / 2 + dy * cell);
        mctx.fillStyle = e.freezeTimer > 0 ? '#7cdff5' : pulse ? '#ff6b42' : '#c92a2a';
        mctx.fillRect(mx - 2, my - 2, 5, 5);
      } else if (dist > halfTiles && dist <= 26) {
        const angle = Math.atan2(dy, dx);
        const edge = (halfTiles - 1.2) * cell;
        const mx = Math.round(size / 2 + Math.cos(angle) * edge);
        const my = Math.round(size / 2 + Math.sin(angle) * edge);
        mctx.fillStyle = pulse ? '#e04838' : '#8f241d';
        mctx.fillRect(mx - 1, my - 1, 3, 3);
      }
    }

    // Secret Caja fuerte entities (always shown in gold on minimap)
    for (const e of this.entities) {
      if (e.kind !== 'safe') continue;
      const dx = e.x / TILE_SIZE - ptx;
      const dy = e.y / TILE_SIZE - pty;
      const dist = Math.hypot(dx, dy);
      const pulse = Math.floor(this.clock * 6) % 2 === 0;
      const clamped = Math.min(dist, halfTiles - 1.5);
      const angle = Math.atan2(dy, dx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = '#14110a';
      mctx.fillRect(mx - 3, my - 3, 6, 6);
      mctx.fillStyle = pulse ? '#fff08a' : '#f2c738';
      mctx.fillRect(mx - 2, my - 2, 4, 4);
    }

    // Entidad Dorada entities (always shown in pulsing gold & soul-teal on minimap)
    for (const e of this.entities) {
      if (e.kind !== 'goldenEntity') continue;
      const dx = e.x / TILE_SIZE - ptx;
      const dy = e.y / TILE_SIZE - pty;
      const dist = Math.hypot(dx, dy);
      const pulse = Math.floor(this.clock * 6) % 2 === 0;
      const clamped = Math.min(dist, halfTiles - 1.5);
      const angle = Math.atan2(dy, dx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = '#1f1606';
      mctx.fillRect(mx - 3, my - 3, 6, 6);
      mctx.fillStyle = pulse ? '#fff6bd' : '#f2b705';
      mctx.fillRect(mx - 2, my - 2, 4, 4);
      mctx.fillStyle = '#8ef7ea';
      mctx.fillRect(mx - 1, my - 1, 2, 2);
    }

    // Living Danuñor Ángel boss (always tracked in pulsing ivory-gold)
    for (const e of this.entities) {
      if (e.kind !== 'angelDino') continue;
      const dx = e.x / TILE_SIZE - ptx;
      const dy = e.y / TILE_SIZE - pty;
      const dist = Math.hypot(dx, dy);
      const pulse = Math.floor(this.clock * 6) % 2 === 0;
      const clamped = Math.min(dist, halfTiles - 1.5);
      const angle = Math.atan2(dy, dx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = '#1f1606';
      mctx.fillRect(mx - 3, my - 3, 7, 7);
      mctx.fillStyle = e.freezeTimer > 0 ? '#7cdff5' : pulse ? '#ffffff' : '#ffe05c';
      mctx.fillRect(mx - 2, my - 2, 5, 5);
      mctx.fillStyle = '#68d4ff';
      mctx.fillRect(mx - 1, my - 1, 3, 3);
    }

    // Living Danuñor de JoJo's bosses (always tracked in pulsing royal purple & gold)
    for (const e of this.entities) {
      if (e.kind !== 'dinoJojo') continue;
      const dx = e.x / TILE_SIZE - ptx;
      const dy = e.y / TILE_SIZE - pty;
      const dist = Math.hypot(dx, dy);
      const pulse = Math.floor(this.clock * 6) % 2 === 0;
      const clamped = Math.min(dist, halfTiles - 1.5);
      const angle = Math.atan2(dy, dx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = '#180a2e';
      mctx.fillRect(mx - 3, my - 3, 7, 7);
      mctx.fillStyle = e.freezeTimer > 0 ? '#7cdff5' : pulse ? '#facc15' : '#9333ea';
      mctx.fillRect(mx - 2, my - 2, 5, 5);
      mctx.fillStyle = pulse ? '#7c3aed' : '#fde047';
      mctx.fillRect(mx - 1, my - 1, 3, 3);
    }

    // Nearby allied Danuñor zombies (tiny mint dots)
    if (this.allyZombies.length > 0) {
      mctx.fillStyle = '#7cf7b2';
      for (const z of this.allyZombies) {
        const dx = z.x / TILE_SIZE - ptx;
        const dy = z.y / TILE_SIZE - pty;
        if (Math.abs(dx) > halfTiles || Math.abs(dy) > halfTiles) continue;
        mctx.fillRect(Math.round(size / 2 + dx * cell) - 1, Math.round(size / 2 + dy * cell) - 1, 2, 2);
      }
    }

    // Altar de los Danuñors (always tracked in pulsing gold & violet on minimap)
    {
      const adx = this.map.altarZone.x / TILE_SIZE - ptx;
      const ady = this.map.altarZone.y / TILE_SIZE - pty;
      const adist = Math.hypot(adx, ady);
      const pulse = Math.floor(this.clock * 4) % 2 === 0;
      const clamped = Math.min(adist, halfTiles - 1.5);
      const angle = Math.atan2(ady, adx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = '#120f17';
      mctx.fillRect(mx - 3, my - 3, 7, 7);
      mctx.fillStyle = pulse ? '#fff08a' : '#ffe066';
      mctx.fillRect(mx - 2, my - 2, 5, 5);
      mctx.fillStyle = this.save.hasAltarWand ? '#ffffff' : '#b882ff';
      mctx.fillRect(mx - 1, my - 1, 3, 3);
    }

    // Active Altar Danuñor bosses (always tracked clamped to rim)
    for (const e of this.entities) {
      if (!isAltarBossKind(e.kind)) continue;
      const dx = e.x / TILE_SIZE - ptx;
      const dy = e.y / TILE_SIZE - pty;
      const dist = Math.hypot(dx, dy);
      const pulse = Math.floor(this.clock * 6) % 2 === 0;
      const clamped = Math.min(dist, halfTiles - 1.5);
      const angle = Math.atan2(dy, dx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = '#120f17';
      mctx.fillRect(mx - 3, my - 3, 7, 7);
      mctx.fillStyle = e.freezeTimer > 0 ? '#7cdff5' : ENTITIES[e.kind].color;
      mctx.fillRect(mx - 2, my - 2, 5, 5);
      mctx.fillStyle = pulse ? '#ffffff' : ALTAR_BOSS_META[e.kind].accent;
      mctx.fillRect(mx - 1, my - 1, 3, 3);
    }

    // Active Luz divina portal (always tracked as pulsing white-gold beacon)
    if (this.divineLight) {
      const dx = this.divineLight.x / TILE_SIZE - ptx;
      const dy = this.divineLight.y / TILE_SIZE - pty;
      const dist = Math.hypot(dx, dy);
      const pulse = Math.floor(this.clock * 7) % 2 === 0;
      const clamped = Math.min(dist, halfTiles - 1.5);
      const angle = Math.atan2(dy, dx);
      const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
      const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
      mctx.fillStyle = pulse ? '#fff6bd' : '#ffd84d';
      mctx.fillRect(mx - 1, my - 4, 3, 9);
      mctx.fillRect(mx - 4, my - 1, 9, 3);
      mctx.fillStyle = '#ffffff';
      mctx.fillRect(mx - 1, my - 1, 3, 3);
    }

    // All remaining Christmas gifts (always tracked above fog & enemies, clamped to rim when far)
    if (gifts.length > 0) {
      const maxEdge = halfTiles - 1.8;
      const drawGiftPip = (
        g: { dx: number; dy: number; dist: number },
        isNearest: boolean
      ) => {
        const clamped = Math.min(g.dist, maxEdge);
        const angle = Math.atan2(g.dy, g.dx);
        const mx = Math.round(size / 2 + Math.cos(angle) * clamped * cell);
        const my = Math.round(size / 2 + Math.sin(angle) * clamped * cell);
        const inside = g.dist <= maxEdge;
        const pulse = Math.floor(this.clock * 5.5) % 2 === 0;

        if (isNearest) {
          // Pulsing festive outer ring so the closest gift stands out even on compact mobile minimaps
          mctx.fillStyle = pulse ? '#ffffff' : '#4ade80';
          mctx.fillRect(mx - 4, my - 4, 9, 9);
        }
        // Crisp dark outline
        mctx.fillStyle = '#1c070a';
        mctx.fillRect(mx - 3, my - 3, 7, 7);
        // Crimson gift wrap
        mctx.fillStyle = isNearest ? (pulse ? '#ff3b4e' : '#ef4444') : inside ? '#ef4444' : '#dc2626';
        mctx.fillRect(mx - 2, my - 2, 5, 5);
        // Golden ribbon cross
        mctx.fillStyle = isNearest && pulse ? '#fff3b0' : '#ffd84d';
        mctx.fillRect(mx, my - 2, 1, 5);
        mctx.fillRect(mx - 2, my, 5, 1);
        // Emerald holly bow accents along top edge
        mctx.fillStyle = isNearest ? '#4ade80' : '#22c55e';
        mctx.fillRect(mx - 1, my - 3, 1, 1);
        mctx.fillRect(mx + 1, my - 3, 1, 1);
        if (isNearest) {
          mctx.fillStyle = '#ffffff';
          mctx.fillRect(mx, my, 1, 1);
          if (!inside) {
            // Centered outward pointer pip toward the nearest off-map gift
            const tx = Math.round(mx + Math.cos(angle) * 5);
            const ty = Math.round(my + Math.sin(angle) * 5);
            mctx.fillStyle = pulse ? '#fff3b0' : '#4ade80';
            mctx.fillRect(tx - 1, ty - 1, 3, 3);
            mctx.fillStyle = '#ffffff';
            mctx.fillRect(tx, ty, 1, 1);
          }
        }
      };

      for (const g of gifts) {
        if (g === nearestGift) continue;
        drawGiftPip(g, false);
      }
      if (nearestGift) {
        drawGiftPip(nearestGift, true);
      }
    }

    // Subtle radar ring when upgraded
    if (this.save.upgrades.radar > 0) {
      mctx.strokeStyle = 'rgba(232, 204, 97, 0.24)';
      mctx.lineWidth = 1;
      mctx.beginPath();
      mctx.arc(size / 2, size / 2, Math.min(size / 2 - 2, radarR * cell), 0, Math.PI * 2);
      mctx.stroke();
    }

    // Player dot & facing tip
    const mid = Math.floor(size / 2);
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(mid - 1, mid - 1, 3, 3);
    mctx.fillStyle = '#ffe066';
    mctx.fillRect(
      Math.round(mid + Math.cos(this.aimAngle) * 3),
      Math.round(mid + Math.sin(this.aimAngle) * 3),
      2,
      2
    );
  }

  private emitHud(): void {
    const exploredPercent = Math.min(
      100,
      Math.round((this.map.exploredCount / this.map.walkableCount) * 100)
    );
    this.callbacks.onHudUpdate({
      hp: this.hp,
      maxHp: this.stats.maxHp,
      stamina: this.stamina,
      maxStamina: this.stats.maxStamina,
      dashReadyRatio: clamp(1 - this.dashCooldown / this.stats.dashCooldown, 0, 1),
      flashlightOn: this.flashlightOn,
      boostRemaining: this.boostTimer,
      elapsed: this.elapsed,
      score: this.getCurrentScore(),
      souls: this.soulsEarned,
      multiplier: this.getTotalMultiplier(),
      sectorName: SECTORS[this.currentSector].name,
      sectorsFound: this.discoveredSectors.size,
      pickupsCollected: this.pickupsCollected,
      entityCount: this.entities.length,
      dangerLevel: this.dangerLevel,
      beaconActive: this.hasBeacon,
      toastText: this.toastText,
      toastTone: this.toastTone,
      toastId: this.toastId,
      exploredPercent,
      hasMoved: this.hasMoved,
      equippedWeapon: this.stats.equippedWeapon,
      equippedSecondaryWeapon: this.stats.equippedSecondaryWeapon,
      hasGoldenMachete: this.stats.hasGoldenMachete,
      hasChristmasMachete: this.stats.hasChristmasMachete,
      macheteReady:
        this.stats.hasGoldenMachete && !this.macheteFlight && this.macheteCooldown <= 0,
      equippedPets: this.save.equippedPets,
      petHeld: this.petHeld,
      activeBoss: this.activeBoss,
      totemsCollected: this.totemsCollected,
      totemsTotal: TOTEMS_REQUIRED,
      giftsCollected: this.giftsCollected,
      giftsTotal: CHRISTMAS_GIFTS_REQUIRED,
      angelBossActive: this.entities.some((e) => e.kind === 'angelDino'),
      divineLightActive: this.divineLight !== null,
      grabbedByGhost: this.grabbedByGhostId !== null,
      nearAltar: this.nearAltar,
      altarBossActive: this.entities.some((e) => isAltarBossKind(e.kind)),
      hasAltarWand: this.save.hasAltarWand,
      altarWandNextCount: this.altarWandNextCount,
      altarWandReady: this.save.hasAltarWand && this.altarWandCooldown <= 0,
      allyZombieCount: this.allyZombies.length,
      dirtBlockCount: this.dirtBlocks.size,
    });
  }

  private handleResize = (): void => {
    const vv = window.visualViewport;
    const vw = Math.max(160, Math.round(vv ? vv.width : window.innerWidth));
    const vh = Math.max(160, Math.round(vv ? vv.height : window.innerHeight));
    const minDim = Math.min(vw, vh);
    this.isPortrait = vh > vw * 1.1;
    // Uniform scale: wider ~235px short axis on phones for fair sightlines & square pixels; crisp integer scale on desktop
    const scale =
      minDim < 520
        ? Math.max(1.25, Math.min(2.1, minDim / 235))
        : Math.max(2, Math.min(4, Math.round(minDim / 250)));
    this.viewW = Math.max(160, Math.round(vw / scale));
    this.viewH = Math.max(160, Math.round(vh / scale));
    this.canvas.width = this.viewW;
    this.canvas.height = this.viewH;
    this.ctx.imageSmoothingEnabled = false;
    this.lightCanvas.width = this.viewW;
    this.lightCanvas.height = this.viewH;
    this.lightCtx.imageSmoothingEnabled = false;
  };

  private handleTouchStart = (): void => {
    this.lastTouchTime = performance.now();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.handleBlur();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F2'].includes(e.code)
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);

    if (this.phase === 'PLAYING') {
      if (!e.repeat) {
        if (e.code === 'KeyH') {
          this.triggerSecretTap();
        } else if (
          e.code !== 'ShiftLeft' &&
          e.code !== 'ShiftRight' &&
          e.code !== 'CapsLock'
        ) {
          this.hStreak = 0;
          this.hStreakTimer = 0;
        }
      }
      if (e.code === 'Space' && !e.repeat) {
        this.triggerDash();
      } else if (e.code === 'KeyF' && !e.repeat) {
        this.toggleFlashlight();
      } else if (e.code === 'KeyE' && !e.repeat) {
        this.triggerShot();
      } else if (e.code === 'KeyQ' && !e.repeat) {
        this.triggerIceShot();
      } else if (e.code === 'KeyR' && !e.repeat) {
        this.triggerMacheteThrow();
      } else if (e.code === 'KeyC' && !e.repeat) {
        this.toggleHoldPet();
      } else if (e.code === 'KeyG' && !e.repeat && this.nearAltar) {
        this.callbacks.onOpenAltar?.();
      } else if (e.code === 'KeyV' && !e.repeat && this.save.hasAltarWand) {
        this.triggerAltarWand();
      } else if (e.code === 'KeyB' && !e.repeat && this.hasEnderDragon()) {
        this.tryPlaceDirtBlock();
      } else if (e.code === 'KeyX' && !e.repeat && this.hasEnderDragon()) {
        this.tryBreakDirtBlock();
      } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        this.pause();
      }
    } else if (this.phase === 'PAUSED') {
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        this.resume();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.mouseDown = false;
    this.mouseRightDown = false;
    this.mouseMiddleDown = false;
    this.laserActive = false;
    this.flameActive = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchFire = false;
    this.touchIceFire = false;
    this.touchLaser = false;
    this.touchPlaceBlock = false;
    this.touchBreakBlock = false;
    this.touchAimActive = false;
    this.hStreak = 0;
    this.hStreakTimer = 0;
    this.audio.setLaser(false, 0);
    this.audio.setFlamethrower(false);
    if (this.phase === 'PLAYING') {
      this.pause();
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (performance.now() - this.lastTouchTime < 700) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseNormX = (e.clientX - rect.left) / rect.width;
    this.mouseNormY = (e.clientY - rect.top) / rect.height;
    if (this.phase === 'PLAYING') {
      this.usingMouseAim = true;
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (performance.now() - this.lastTouchTime < 700) return;
    this.audio.unlock();
    if (this.phase !== 'PLAYING') return;
    if (e.button === 0) {
      this.mouseDown = true;
      this.triggerShot();
    } else if (e.button === 1) {
      if (this.save.equippedSkin === 'cyclops') {
        e.preventDefault();
        this.mouseMiddleDown = true;
      }
    } else if (e.button === 2) {
      if (this.stats.equippedSecondaryWeapon) {
        this.mouseRightDown = true;
        this.triggerIceShot();
      } else {
        this.toggleFlashlight();
      }
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.mouseDown = false;
    } else if (e.button === 1) {
      this.mouseMiddleDown = false;
      if (this.laserActive) {
        this.laserActive = false;
        this.audio.setLaser(false, 0);
      }
    } else if (e.button === 2) {
      this.mouseRightDown = false;
    }
  };

  private handleAuxClick = (e: MouseEvent): void => {
    if (e.button === 1) {
      e.preventDefault();
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'PLAYING' || this.save.equippedSkin !== 'cyclops') return;
    e.preventDefault();
    if (e.deltaY === 0) return;
    this.adjustLaserWidth(e.deltaY < 0 ? 1 : -1);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  public dispose(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('touchstart', this.handleTouchStart);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    this.canvas.removeEventListener('auxclick', this.handleAuxClick);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.audio.dispose();
  }
}
