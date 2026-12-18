export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'HEAVEN';

export type ShopTab = 'upgrades' | 'souls' | 'skins';

export type Direction = 'down' | 'up' | 'left' | 'right';

export type SectorId = 'central' | 'damp' | 'service' | 'pillars' | 'offices';

export type UpgradeId =
  | 'speed'
  | 'stamina'
  | 'flashlight'
  | 'health'
  | 'radar'
  | 'multiplier';

export type PrimaryWeaponId = 'pistol' | 'ak47' | 'minigun' | 'adminCannon';
export type SecondaryWeaponId = 'iceRevolver' | 'iceAk47' | 'iceAdminCannon';
export type WeaponIconId =
  | PrimaryWeaponId
  | SecondaryWeaponId
  | 'goldenMachete'
  | 'christmasMachete';
export type PetId =
  | 'dinoPlush'
  | 'dinoFire'
  | 'dinoElectric'
  | 'dinoMage'
  | 'floppa'
  | 'enderDragon'
  | 'miniV1'
  | 'dinoJojoPet'
  | 'dinoSanta'
  | 'dinoGod'
  | 'starStand';
export type MageStatusEffect = 'fire' | 'ice' | 'poison' | 'dizzy' | 'electric';

export interface PetUnlockMission {
  kind: 'bossKills' | 'jojoKills' | 'christmasGifts';
  target: number;
  label: string;
}

export type SkinId =
  | 'office'
  | 'explorer'
  | 'hazmat'
  | 'meg'
  | 'firefighter'
  | 'astronaut'
  | 'ghost'
  | 'golden'
  | 'cyclops';

export type AltarBossId = 'dinoEvil' | 'dinoChaos' | 'dinoDeath' | 'dinoFinal';

export type EntityKind =
  | 'bacteria'
  | 'smiler'
  | 'ghost'
  | 'hound'
  | 'partygoer'
  | 'dinoZombie'
  | 'mega'
  | 'angelDino'
  | 'dinoJojo'
  | AltarBossId
  | 'safe'
  | 'goldenEntity';

export type PickupKind = 'almond' | 'battery' | 'tape' | 'beacon' | 'totem' | 'gift';

export type DivineBlessingId = 'damage500' | 'speed200' | 'discount55';

export type RedeemCodeId =
  | 'CYCLOPS'
  | 'ORAORAORAORA'
  | 'DANUNORMAGO'
  | 'ARSENAL'
  | 'ALMASADMIN'
  | 'DAGOD'
  | 'ULTRAKILL'
  | 'MODOADMIN';

export type RedeemCodePreview =
  | { kind: 'skin'; skinId: SkinId }
  | { kind: 'pet'; petId: PetId }
  | { kind: 'weapon'; weaponId: WeaponIconId }
  | { kind: 'souls' }
  | { kind: 'admin' };

export interface RedeemCodeDef {
  id: RedeemCodeId;
  aliases: string[];
  title: string;
  rewardSummary: string;
  preview: RedeemCodePreview;
  accent: 'red' | 'violet' | 'indigo' | 'gold' | 'teal';
}

export type RedeemCodeResult =
  | { status: 'invalid' }
  | { status: 'already'; def: RedeemCodeDef }
  | { status: 'redeemed'; def: RedeemCodeDef; nextSave: SaveData; message: string };

export interface DivineBlessingDef {
  id: DivineBlessingId;
  title: string;
  shortLabel: string;
  stat: string;
  description: string;
}

export type PropKind =
  | 'desk'
  | 'chair'
  | 'crate'
  | 'plant'
  | 'cone'
  | 'papers'
  | 'ceilingTile'
  | 'vent'
  | 'puddle';

export interface SaveData {
  points: number;
  souls: number;
  bestTime: number;
  bestScore: number;
  totalRuns: number;
  bossesDefeated: number;
  jojoBossesDefeated: number;
  upgrades: Record<UpgradeId, number>;
  unlockedWeapons: PrimaryWeaponId[];
  equippedWeapon: PrimaryWeaponId | null;
  unlockedSecondaryWeapons: SecondaryWeaponId[];
  equippedSecondaryWeapon: SecondaryWeaponId | null;
  hasGoldenMachete: boolean;
  hasChristmasMachete: boolean;
  unlockedPets: PetId[];
  equippedPets: PetId[];
  petSlotsLevel: number;
  unlockedSkins: SkinId[];
  equippedSkin: SkinId;
  divineBlessings: DivineBlessingId[];
  redeemedCodes: RedeemCodeId[];
  defeatedAltarBosses: AltarBossId[];
  hasAltarWand: boolean;
  adminLockVersion: number;
  muted: boolean;
}

export interface WeaponDef {
  id: PrimaryWeaponId;
  name: string;
  description: string;
  cost: number;
  adminOnly?: boolean;
  secret?: boolean;
  damage: number;
  cooldown: number;
  speed: number;
  spread: number;
  knockback: number;
  bulletColor: string;
  trailColor: string;
  statsText: string;
}

export interface SecondaryWeaponDef {
  id: SecondaryWeaponId;
  name: string;
  description: string;
  cost: number;
  adminOnly?: boolean;
  secret?: boolean;
  damage: number;
  cooldown: number;
  speed: number;
  spread?: number;
  knockback?: number;
  freezeDuration: number;
  bossFreezeDuration: number;
  piercing?: boolean;
  fanOffsets?: number[];
  statsText: string;
}

export interface TertiaryWeaponDef {
  id: 'goldenMachete';
  name: string;
  description: string;
  cost: number;
  boomerangDamage: number;
  boomerangSpeed: number;
  boomerangReturnSpeed: number;
  boomerangRange: number;
  boomerangCooldown: number;
  boomerangHitRadius: number;
  autoDamage: number;
  autoRange: number;
  autoCooldown: number;
  autoKnockback: number;
  autoArcHalf: number;
  statsText: string;
}

export interface PetDef {
  id: PetId;
  name: string;
  description: string;
  cost: number;
  currency: 'points' | 'souls';
  statsText: string;
  bonuses: string[];
  group?: 'danunor' | 'special';
  abilities?: Array<{ title: string; detail: string }>;
  unlockMission?: PetUnlockMission;
  adminOnly?: boolean;
  secret?: boolean;
}

export interface PetSlotsUpgradeDef {
  id: 'petSlots';
  name: string;
  description: string;
  baseSlots: number;
  maxLevel: number;
  costs: number[];
  statLabel: (level: number) => string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number | null;
  costs: number[];
  getCost?: (level: number) => number;
  statLabel: (level: number) => string;
  featured?: boolean;
  buyLabel?: string;
  maxLabel?: string;
}

export interface SkinDef {
  id: SkinId;
  name: string;
  description: string;
  cost: number;
  adminOnly?: boolean;
  beamTint: string;
  trailColor: string;
  palette: {
    outline: string;
    skin: string;
    hair: string;
    shirt: string;
    shirtShade: string;
    accent: string;
    pants: string;
    shoes: string;
    headgear?: string;
    headgearShade?: string;
    visor?: string;
    pack?: string;
  };
  style:
    | 'office'
    | 'explorer'
    | 'hazmat'
    | 'meg'
    | 'firefighter'
    | 'astronaut'
    | 'ghost'
    | 'golden'
    | 'cyclops';
}

export interface SectorDef {
  id: SectorId;
  name: string;
  floorBase: string;
  floorAlt: string;
  floorDark: string;
  floorStain: string;
  floorCheck?: string;
  wallTop: string;
  wallTopEdge: string;
  wallFace: string;
  wallFaceStripe: string;
  wallFaceShade: string;
  baseboard: string;
  lightColor: string;
  minimapFloor: string;
  minimapWall: string;
}

export interface EntityDef {
  kind: EntityKind;
  name: string;
  unlockTime: number;
  baseSpeed: number;
  chaseSpeed: number;
  detectRange: number;
  radius: number;
  maxHp: number;
  souls: number;
  color: string;
}

export interface ComputedStats {
  walkSpeed: number;
  sprintSpeed: number;
  maxStamina: number;
  staminaRegen: number;
  staminaDrain: number;
  dashCooldown: number;
  dashSpeed: number;
  dashDuration: number;
  flashlightRange: number;
  flashlightAngle: number;
  maxHp: number;
  radarRadiusTiles: number;
  radarShowsPickups: boolean;
  radarShowsEntities: boolean;
  scoreMultiplierBonus: number;
  damageMultiplier: number;
  equippedWeapon: PrimaryWeaponId | null;
  equippedSecondaryWeapon: SecondaryWeaponId | null;
  hasGoldenMachete: boolean;
  hasChristmasMachete: boolean;
}

export interface BossHudState {
  name: string;
  hp: number;
  maxHp: number;
  frozen: boolean;
  tone?: 'mega' | 'angel' | 'evil' | 'chaos' | 'death' | 'final' | 'jojo';
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  dashReadyRatio: number;
  flashlightOn: boolean;
  boostRemaining: number;
  elapsed: number;
  score: number;
  souls: number;
  multiplier: number;
  sectorName: string;
  sectorsFound: number;
  pickupsCollected: number;
  entityCount: number;
  dangerLevel: number;
  beaconActive: boolean;
  toastText: string | null;
  toastTone: 'neutral' | 'good' | 'warn';
  toastId: number;
  exploredPercent: number;
  hasMoved: boolean;
  equippedWeapon: PrimaryWeaponId | null;
  equippedSecondaryWeapon: SecondaryWeaponId | null;
  hasGoldenMachete: boolean;
  hasChristmasMachete: boolean;
  macheteReady: boolean;
  equippedPets: PetId[];
  petHeld: boolean;
  activeBoss: BossHudState | null;
  totemsCollected: number;
  totemsTotal: number;
  giftsCollected: number;
  giftsTotal: number;
  angelBossActive: boolean;
  divineLightActive: boolean;
  grabbedByGhost: boolean;
  nearAltar: boolean;
  altarBossActive: boolean;
  hasAltarWand: boolean;
  altarWandNextCount: number;
  altarWandReady: boolean;
  allyZombieCount: number;
  dirtBlockCount: number;
}

export interface RunSummary {
  elapsed: number;
  score: number;
  soulsEarned: number;
  pickupsCollected: number;
  sectorsFound: number;
  exploredPercent: number;
  closeEscapes: number;
  entitiesEliminated: number;
  megaEliminated: number;
  caughtBy: string | null;
  isNewBestTime: boolean;
  isNewBestScore: boolean;
}

export interface CeilingLight {
  tx: number;
  ty: number;
  x: number;
  y: number;
  radius: number;
  mode: 'steady' | 'flicker' | 'dim';
  phase: number;
  color: string;
}

export interface WorldProp {
  kind: PropKind;
  x: number;
  y: number;
  tx: number;
  ty: number;
  solid: boolean;
  radius: number;
  variant: number;
}

export interface WallDecal {
  tx: number;
  ty: number;
  kind: 'exit' | 'outlet' | 'crack' | 'arrow' | 'stain';
  variant: number;
}

export interface SpecialZone {
  id: string;
  name: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
}

export interface GameMap {
  width: number;
  height: number;
  tileSize: number;
  walls: Uint8Array;
  sectors: Uint8Array;
  variants: Uint8Array;
  explored: Uint8Array;
  exploredCount: number;
  walkableCount: number;
  spawnX: number;
  spawnY: number;
  lights: CeilingLight[];
  props: WorldProp[];
  solidPropGrid: Uint8Array;
  puddleGrid: Uint8Array;
  decals: Map<number, WallDecal>;
  sectorAnchors: Record<SectorId, { tx: number; ty: number }>;
  specialZones: SpecialZone[];
  altarZone: SpecialZone;
}
