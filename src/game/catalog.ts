import type {
  AltarBossId,
  ComputedStats,
  DivineBlessingDef,
  DivineBlessingId,
  EntityDef,
  EntityKind,
  MageStatusEffect,
  PetDef,
  PetId,
  PetSlotsUpgradeDef,
  PrimaryWeaponId,
  RedeemCodeDef,
  RedeemCodeId,
  RedeemCodeResult,
  SaveData,
  SecondaryWeaponDef,
  SecondaryWeaponId,
  SectorDef,
  SectorId,
  SkinDef,
  SkinId,
  TertiaryWeaponDef,
  UpgradeDef,
  UpgradeId,
  WeaponDef,
} from './types';

export const SAVE_STORAGE_KEY = 'nivel_cero_save_v1';
export const TILE_SIZE = 24;
export const MAP_SIZE = 128;

export const TOTEMS_REQUIRED = 5;
export const CHRISTMAS_GIFTS_REQUIRED = 10;
export const CHRISTMAS_GIFT_REWARD = {
  pointsPerGift: 100,
  soulsPerGift: 10,
  repeatBonusPoints: 1500,
  repeatBonusSouls: 200,
} as const;
export const SANTA_DINO_STATS = {
  snowballRange: 170,
  snowballCooldown: 2.0,
  snowballDamage: 2.5,
  snowballKnockback: 18,
  freezeDuration: 1.8,
  bossFreezeDuration: 1.0,
} as const;
export const DIVINE_DISCOUNT_PERCENT = 55;
export const DIVINE_TRIBUTE = {
  points: 25000,
  souls: 500,
} as const;

export const DIVINE_BLESSINGS: DivineBlessingDef[] = [
  {
    id: 'damage500',
    title: 'Furia Celestial',
    shortLabel: '+500% daño',
    stat: '+500% daño (×6)',
    description:
      'Multiplica por 6 el daño de todas tus armas, machete, láser y mascotas de combate para siempre.',
  },
  {
    id: 'speed200',
    title: 'Paso Divino',
    shortLabel: '+200% vel.',
    stat: '+200% velocidad (×3)',
    description:
      'Triplica tu velocidad al caminar, correr e impulsar por todo el laberinto para siempre.',
  },
  {
    id: 'discount55',
    title: 'Gracia Eterna',
    shortLabel: '−55% tienda',
    stat: '55% de descuento',
    description:
      'Reduce un 55% el precio en puntos y almas de todo lo comprable en la tienda para siempre.',
  },
];

export const ANGEL_DINO_STATS = {
  orbInterval: 3.1,
  orbTelegraph: 0.55,
  orbSpeed: 132,
  orbRange: 250,
  swoopCooldown: 5.4,
  swoopWindup: 0.58,
  swoopDuration: 0.42,
  swoopSpeed: 195,
  swoopRange: 195,
} as const;

export function hasDivineBlessing(
  save: Pick<SaveData, 'divineBlessings'>,
  id: DivineBlessingId
): boolean {
  return save.divineBlessings.includes(id);
}

export function getDiscountedCost(
  baseCost: number,
  save: Pick<SaveData, 'divineBlessings'>
): number {
  if (baseCost <= 0) return 0;
  if (!hasDivineBlessing(save, 'discount55')) return baseCost;
  return Math.max(1, Math.round((baseCost * (100 - DIVINE_DISCOUNT_PERCENT)) / 100));
}

export const SECTOR_ORDER: SectorId[] = [
  'central',
  'damp',
  'service',
  'pillars',
  'offices',
];

export const SECTORS: Record<SectorId, SectorDef> = {
  central: {
    id: 'central',
    name: 'Nivel 0 · Oficinas',
    floorBase: '#9b8c47',
    floorAlt: '#91823f',
    floorDark: '#7b6e34',
    floorStain: '#6c612d',
    wallTop: '#1f1c11',
    wallTopEdge: '#3b341e',
    wallFace: '#c5b568',
    wallFaceStripe: '#b4a357',
    wallFaceShade: '#978742',
    baseboard: '#4a3d22',
    lightColor: '#fff3b8',
    minimapFloor: '#9d8e4b',
    minimapWall: '#352f1b',
  },
  damp: {
    id: 'damp',
    name: 'Pasillos Húmedos',
    floorBase: '#727c44',
    floorAlt: '#68723d',
    floorDark: '#515a2f',
    floorStain: '#454e28',
    wallTop: '#191d12',
    wallTopEdge: '#303922',
    wallFace: '#9fa86a',
    wallFaceStripe: '#8f985c',
    wallFaceShade: '#757d49',
    baseboard: '#343b22',
    lightColor: '#d9f2b8',
    minimapFloor: '#717d47',
    minimapWall: '#252c1b',
  },
  service: {
    id: 'service',
    name: 'Sector de Servicio',
    floorBase: '#6d6456',
    floorAlt: '#635b4e',
    floorDark: '#4f483e',
    floorStain: '#433c33',
    wallTop: '#1d1613',
    wallTopEdge: '#3c2c24',
    wallFace: '#a57f61',
    wallFaceStripe: '#957054',
    wallFaceShade: '#7a5a42',
    baseboard: '#3e2d24',
    lightColor: '#ffcf91',
    minimapFloor: '#77695b',
    minimapWall: '#34261f',
  },
  pillars: {
    id: 'pillars',
    name: 'Sala de Pilares',
    floorBase: '#aba274',
    floorAlt: '#a1986b',
    floorDark: '#877e56',
    floorStain: '#79714d',
    floorCheck: '#948b60',
    wallTop: '#211f16',
    wallTopEdge: '#403b28',
    wallFace: '#cfc692',
    wallFaceStripe: '#bfb581',
    wallFaceShade: '#a19766',
    baseboard: '#504930',
    lightColor: '#fff7cf',
    minimapFloor: '#aba172',
    minimapWall: '#3c3724',
  },
  offices: {
    id: 'offices',
    name: 'Ala de Archivo',
    floorBase: '#8a7a56',
    floorAlt: '#80714f',
    floorDark: '#6b5e40',
    floorStain: '#5b5036',
    wallTop: '#1e1a12',
    wallTopEdge: '#3a3222',
    wallFace: '#baa97d',
    wallFaceStripe: '#aa996d',
    wallFaceShade: '#8d7d55',
    baseboard: '#443823',
    lightColor: '#ffeab0',
    minimapFloor: '#8c7c57',
    minimapWall: '#332b1c',
  },
};

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'speed',
    name: 'Velocidad',
    description: 'Aumenta tu ritmo al caminar y al correr por los pasillos.',
    maxLevel: 5,
    costs: [80, 160, 280, 450, 700],
    statLabel: (lvl) => `+${lvl * 7}% mov.`,
  },
  {
    id: 'stamina',
    name: 'Resistencia',
    description: 'Más energía para correr y recarga más rápida del impulso.',
    maxLevel: 5,
    costs: [70, 140, 250, 400, 620],
    statLabel: (lvl) => `+${lvl * 20}% energía`,
  },
  {
    id: 'flashlight',
    name: 'Linterna',
    description: 'Haz más largo y ancho para ver peligros y frenar Sonrientes.',
    maxLevel: 5,
    costs: [90, 180, 300, 480, 720],
    statLabel: (lvl) => `+${lvl * 15}% alcance`,
  },
  {
    id: 'health',
    name: 'Salud máxima',
    description: 'Añade un corazón adicional al comenzar cada partida.',
    maxLevel: 3,
    costs: [180, 380, 680],
    statLabel: (lvl) => `${3 + lvl} vidas`,
  },
  {
    id: 'radar',
    name: 'Radar',
    description: 'Nv.1 detecta objetos; Nv.2+ revela entidades y amplía el radio.',
    maxLevel: 4,
    costs: [100, 200, 350, 560],
    statLabel: (lvl) => {
      if (lvl === 0) return 'Solo mapa';
      if (lvl === 1) return 'Objetos · 16m';
      return `Entidades · ${14 + lvl * 5}m`;
    },
  },
  {
    id: 'multiplier',
    name: 'Bonificador',
    description:
      'Multiplica los puntos obtenidos al sobrevivir y recoger cintas. Sin límite de nivel.',
    maxLevel: null,
    costs: [130, 260, 440, 700, 1050],
    getCost: (lvl) => {
      const extra = Math.max(1, lvl - 4);
      const cost = 1050 + extra * 450 + extra * (extra - 1) * 50;
      return Number.isFinite(cost) ? cost : Number.MAX_SAFE_INTEGER;
    },
    statLabel: (lvl) => `+${formatPoints(lvl * 20)}% puntos`,
  },
];

export function getUpgradeCost(def: UpgradeDef, level: number): number {
  if (level < def.costs.length) return def.costs[level];
  if (def.getCost) return def.getCost(level);
  return def.costs[def.costs.length - 1] ?? 0;
}

export const PRIMARY_WEAPONS: WeaponDef[] = [
  {
    id: 'pistol',
    name: 'Pistola común',
    description: 'Precisa y confiable para defenderte y despejar pasillos.',
    cost: 50000,
    damage: 1,
    cooldown: 0.28,
    speed: 390,
    spread: 0.025,
    knockback: 14,
    bulletColor: '#fffbe0',
    trailColor: '#ffcf54',
    statsText: 'Daño 1 · Cadencia media',
  },
  {
    id: 'ak47',
    name: 'AK-47',
    description: 'Rifle automático de alto impacto capaz de frenar oleadas.',
    cost: 100000,
    damage: 2,
    cooldown: 0.145,
    speed: 440,
    spread: 0.055,
    knockback: 18,
    bulletColor: '#fff4c2',
    trailColor: '#f5a638',
    statsText: 'Daño 2 · Ráfaga rápida',
  },
  {
    id: 'minigun',
    name: 'Minigun',
    description: 'Ametralladora rotativa que desata una lluvia constante de balas.',
    cost: 200000,
    damage: 1,
    cooldown: 0.055,
    speed: 460,
    spread: 0.115,
    knockback: 10,
    bulletColor: '#ffe9a6',
    trailColor: '#ff8b3d',
    statsText: 'Daño 1 · Cadencia extrema',
  },
  {
    id: 'adminCannon',
    name: 'Cañón Omega',
    description:
      'Arma prohibida exclusiva de administradores. Dispara ráfagas triples de plasma perforante que atraviesan filas enteras de entidades.',
    cost: 0,
    adminOnly: true,
    secret: true,
    damage: 10,
    cooldown: 0.14,
    speed: 580,
    spread: 0.02,
    knockback: 22,
    bulletColor: '#ffffff',
    trailColor: '#ff4df0',
    statsText: 'Triple plasma · Daño 10×3 · Perforante',
  },
];

export const ICE_REVOLVER: SecondaryWeaponDef = {
  id: 'iceRevolver',
  name: 'Revólver de hielo',
  description:
    'Arma secundaria que dispara proyectiles helados para congelar entidades y frenar a las Mega Entidades. Se usa junto a tu arma principal con clic derecho o Q.',
  cost: 75000,
  damage: 1,
  cooldown: 0.52,
  speed: 350,
  spread: 0,
  knockback: 10,
  freezeDuration: 2.6,
  bossFreezeDuration: 2.4,
  statsText: 'Congela 2,6s · Clic der. o Q',
};

export const ICE_AK47: SecondaryWeaponDef = {
  id: 'iceAk47',
  name: 'AK-47 de hielo',
  description:
    'Arma secundaria automática forjada en escarcha. Dispara ráfagas heladas que congelan entidades y frenan a los jefes. Se usa junto a tu arma principal con clic derecho o Q.',
  cost: 150000,
  damage: 2.5,
  cooldown: 0.14,
  speed: 455,
  spread: 0.048,
  knockback: 18,
  freezeDuration: 1.8,
  bossFreezeDuration: 1.5,
  statsText: 'Daño 2,5 · Congela 1,8s · Clic der. o Q',
};

export const ICE_ADMIN_CANNON: SecondaryWeaponDef = {
  id: 'iceAdminCannon',
  name: 'Cañón Omega de Hielo',
  description:
    'Arma secundaria secreta de administradores. Dispara ráfagas triples perforantes de escarcha que no hacen daño, pero congelan por completo a cualquier enemigo o jefe.',
  cost: 0,
  adminOnly: true,
  secret: true,
  damage: 0,
  cooldown: 0.14,
  speed: 560,
  spread: 0.02,
  knockback: 0,
  freezeDuration: 5.0,
  bossFreezeDuration: 5.0,
  piercing: true,
  fanOffsets: [-0.105, 0, 0.105],
  statsText: '0 daño · Congela TODO 5s · Triple perforante',
};

export const SECONDARY_WEAPONS: SecondaryWeaponDef[] = [
  ICE_REVOLVER,
  ICE_AK47,
  ICE_ADMIN_CANNON,
];

export function getSecondaryWeaponDef(id: SecondaryWeaponId): SecondaryWeaponDef {
  return SECONDARY_WEAPONS.find((w) => w.id === id) ?? ICE_REVOLVER;
}

export const GOLDEN_MACHETE: TertiaryWeaponDef = {
  id: 'goldenMachete',
  name: 'Machete de oro',
  description:
    'Arma terciaria forjada en la tienda de almas. Se usa junto a tus otras armas y combina un lanzamiento tipo bumerán con defensa automática cuerpo a cuerpo.',
  cost: 1000,
  boomerangDamage: 1,
  boomerangSpeed: 290,
  boomerangReturnSpeed: 335,
  boomerangRange: 148,
  boomerangCooldown: 0.42,
  boomerangHitRadius: 11,
  autoDamage: 1,
  autoRange: 34,
  autoCooldown: 0.62,
  autoKnockback: 18,
  autoArcHalf: 1.05,
  statsText: 'Bumerán 1+1 · Corte automático · Tecla R',
};

export const CHRISTMAS_MACHETE: TertiaryWeaponDef & {
  freezeDuration: number;
  bossFreezeDuration: number;
} = {
  id: 'goldenMachete',
  name: 'Machete de Navidad',
  description:
    'Evolución festiva del Machete de oro forjada con los 10 regalos navideños. Duplica con creces el daño, alcanza más lejos, golpea más rápido y congela enemigos al cortar.',
  cost: 0,
  boomerangDamage: 2.5,
  boomerangSpeed: 370,
  boomerangReturnSpeed: 430,
  boomerangRange: 196,
  boomerangCooldown: 0.26,
  boomerangHitRadius: 14,
  autoDamage: 2.5,
  autoRange: 44,
  autoCooldown: 0.38,
  autoKnockback: 26,
  autoArcHalf: 1.25,
  freezeDuration: 2.2,
  bossFreezeDuration: 1.2,
  statsText: 'Bumerán 2,5+2,5 · Congela 2,2s · Evolución dorada',
};

export function getWeaponDef(id: PrimaryWeaponId): WeaponDef {
  return PRIMARY_WEAPONS.find((w) => w.id === id) ?? PRIMARY_WEAPONS[0];
}

export const DINO_GOD_STATS = {
  statMultiplier: 11, // +1000% (base + 1000% = x11, matching damage500=x6 / speed200=x3)
  maxHeartsBonus: 4, // 6 max hearts -> 10 hearts
  minMaxHearts: 10,
  minDashCooldown: 0.15,
} as const;

export const PET_SLOTS_UPGRADE: PetSlotsUpgradeDef = {
  id: 'petSlots',
  name: 'Espacios de mascota',
  description:
    'Permite llevar varias mascotas y variantes de Danuñor al mismo tiempo. Cada mascota activa aporta sus habilidades, recolección y bonificaciones.',
  baseSlots: 1,
  maxLevel: 10,
  costs: [300, 650, 1200, 2000, 3200, 4800, 6800, 9200, 12500, 16500],
  statLabel: (lvl) => {
    const total = 1 + lvl;
    return total === 1 ? '1 mascota activa' : `Hasta ${total} mascotas`;
  },
};

export function getMaxEquippedPets(save: Pick<SaveData, 'petSlotsLevel'>): number {
  const lvl = Math.max(
    0,
    Math.min(PET_SLOTS_UPGRADE.maxLevel, Math.floor(save.petSlotsLevel))
  );
  return PET_SLOTS_UPGRADE.baseSlots + lvl;
}

export const PET_FETCH_STATS = {
  detectRange: 136,
  keepRange: 172,
  cornerRange: 108,
  grabRadius: 19,
  leashRange: 290,
} as const;

export const FIRE_DINO_STATS = {
  fireballDamage: 2,
  fireballCooldown: 1.45,
  fireballSpeed: 235,
  fireballRange: 175,
  fireballKnockback: 12,
  flamethrowerDps: 9,
  flamethrowerRange: 108,
  flamethrowerHalfAngle: 0.34,
  flamethrowerKnockback: 24,
} as const;

export const ELECTRIC_DINO_STATS = {
  chainDamage: 2.5,
  chainCooldown: 1.55,
  chainRange: 170,
  chainMaxTargets: 3,
  chainJumpRange: 96,
  chainStunDuration: 0.4,
  chainBossStunDuration: 0.18,
  shockDuration: 1.8,
  surgeDamage: 2.0,
  surgeRange: 72,
  surgeCooldown: 3.4,
  surgeKnockback: 26,
  surgeStunDuration: 0.55,
  surgeBossStunDuration: 0.22,
} as const;

export const MAGE_DINO_MISSION = {
  targetBossKills: 20,
  title: 'Misión: Danuñor Mago',
  description: 'Derrota 20 jefes (Mega Entidades o Danuñor Ángel) entre todas tus partidas.',
} as const;

export const JOJO_DINO_MISSION = {
  targetJojoKills: 5,
  title: "Misión: Danuñor de JoJo's",
  description: "Derrota 5 Danuñors de JoJo's entre todas tus partidas.",
} as const;

export const JOJO_DINO_PET_STATS = {
  detectRange: 112,
  punchRange: 54,
  punchDamage: 0.7,
  punchInterval: 0.14,
  knockback: 8.5,
} as const;

export const MAGE_DINO_STATS = {
  boltDamage: 2.5,
  boltCooldown: 1.05,
  boltSpeed: 290,
  boltRange: 215,
  boltKnockback: 10,
  auraRange: 132,
  auraCooldown: 2.15,
  burnDuration: 3.6,
  burnTickInterval: 0.45,
  burnTickDamage: 0.85,
  freezeDuration: 2.6,
  bossFreezeDuration: 1.8,
  poisonDuration: 5.0,
  poisonTickInterval: 0.55,
  poisonTickDamage: 0.65,
  dizzyDuration: 3.2,
  bossDizzyDuration: 1.8,
  shockDuration: 1.4,
  shockBurstDamage: 2.0,
  shockTickDamage: 0.7,
  shockTickInterval: 0.45,
  shockStunDuration: 0.45,
  bossShockStunDuration: 0.22,
} as const;

export const MAGE_STATUS_EFFECTS: readonly MageStatusEffect[] = [
  'fire',
  'ice',
  'poison',
  'dizzy',
  'electric',
] as const;

export const MAGE_STATUS_META: Record<
  MageStatusEffect,
  { label: string; color: string; accent: string }
> = {
  fire: { label: '¡Fuego!', color: '#ff7b1a', accent: '#ffe066' },
  ice: { label: '¡Hielo!', color: '#69d9f5', accent: '#e0fbff' },
  poison: { label: '¡Veneno!', color: '#5ce668', accent: '#c9ff9e' },
  dizzy: { label: '¡Mareo!', color: '#ffe052', accent: '#fff7bd' },
  electric: { label: '¡Rayo!', color: '#7cf7ff', accent: '#fff066' },
};

export const STAND_STATS = {
  punchDamage: 0.5,
  punchInterval: 0.055,
  detectRange: 72,
  disengageRange: 96,
  standoffDist: 16,
  punchRange: 30,
  engageSpeed: 310,
  recallRange: 138,
  punchKnockback: 4.0,
} as const;

export const FLOPPA_STATS = {
  detectRange: 132,
  disengageRange: 172,
  recallRange: 235,
  scratchRange: 24,
  standoffDist: 10,
  engageSpeed: 220,
  scratchDamage: 2.0,
  scratchCooldown: 0.38,
  scratchKnockback: 9,
  babyScale: 0.62,
  babyDetectRange: 146,
  babyLocalDetectRange: 98,
  babyScratchRange: 21,
  babyScratchDamage: 1.25,
  babyScratchCooldown: 0.44,
  babyScratchKnockback: 5,
  babyEngageSpeed: 230,
  babyRecallRange: 260,
  maxBabies: 24,
} as const;

export const ENDER_DRAGON_STATS = {
  placeCooldown: 0,
  breakCooldown: 0,
  placeReachTiles: 10,
  keyboardPlaceDist: 34,
  blockMaxHp: 4,
  maxBlocks: 4000,
  entityBreakDamage: 1,
  entityBreakInterval: 0.75,
  bossBreakDamage: 2,
  bossBreakInterval: 0.45,
} as const;

const DANUNOR_BONUSES = [
  '+25% puntos',
  '+8% velocidad',
  '+20% recarga de energía',
  '+15% linterna',
  'Recoge objetos a gran distancia',
];

export const PETS: PetDef[] = [
  {
    id: 'dinoPlush',
    name: 'Danuñor',
    description:
      'Tu dinosaurio celeste de peluche te sigue por todo el laberinto, es invulnerable y corre a recoger cintas, baterías y agua de almendra a gran distancia mientras te da mejoras pasivas.',
    cost: 200,
    currency: 'souls',
    group: 'danunor',
    statsText: 'Compañero activo · Bonificaciones pasivas',
    bonuses: DANUNOR_BONUSES,
  },
  {
    id: 'dinoFire',
    name: 'Danuñor de fuego',
    description:
      'Variante ígnea de Danuñor forjada con almas. Conserva todas las bonificaciones pasivas y la recolección ampliada, y añade ataques de fuego devastadores.',
    cost: 500,
    currency: 'souls',
    group: 'danunor',
    statsText: 'Variante de Danuñor · Bolas de fuego y lanzallamas',
    bonuses: DANUNOR_BONUSES,
    abilities: [
      {
        title: '1. Bolas de fuego',
        detail:
          'Cuando camina a tu lado, dispara automáticamente bolas de fuego a las entidades cercanas (2 de daño y empuje).',
      },
      {
        title: '2. Modo lanzallamas (tecla C o botón Agarrar)',
        detail:
          'Agárralo en brazos para escupir un chorro continuo de fuego hacia donde apuntas con clic izquierdo, E o el botón Llamas. Vuelve a pulsar para soltarlo.',
      },
    ],
  },
  {
    id: 'dinoElectric',
    name: 'Danuñor eléctrico',
    description:
      'Variante de alto voltaje de Danuñor forjada con almas. Conserva todas las bonificaciones pasivas y la recolección ampliada, y descarga rayos en cadena que aturden a las entidades.',
    cost: 750,
    currency: 'souls',
    group: 'danunor',
    statsText: 'Variante de Danuñor · Rayo en cadena y pulso de voltaje',
    bonuses: DANUNOR_BONUSES,
    abilities: [
      {
        title: '1. Rayo en cadena',
        detail:
          'Dispara automáticamente un rayo hacia la entidad visible más cercana (2,5 de daño) que salta hasta a 3 objetivos, los electrocuta y los aturde brevemente.',
      },
      {
        title: '2. Pulso de voltaje',
        detail:
          'Cuando una entidad se acerca demasiado, libera una descarga radial a su alrededor que inflige 2 de daño, electrocuta, aturde y empuja hacia atrás.',
      },
    ],
  },
  {
    id: 'dinoMage',
    name: 'Danuñor Mago',
    description:
      'Versión hechicera de Danuñor que se desbloquea al completar la misión de derrotar 20 jefes. Flota sobre una nube mágica siguiéndote, conserva las bonificaciones de Danuñor y domina la magia elemental.',
    cost: 0,
    currency: 'souls',
    group: 'danunor',
    statsText: 'Misión · Báculo a distancia y nube elemental',
    bonuses: DANUNOR_BONUSES,
    unlockMission: {
      kind: 'bossKills',
      target: MAGE_DINO_MISSION.targetBossKills,
      label: `Derrota ${MAGE_DINO_MISSION.targetBossKills} jefes`,
    },
    abilities: [
      {
        title: '1. Báculo arcano a distancia',
        detail:
          'Dispara automáticamente rayos mágicos desde su báculo hacia la entidad más cercana en su amplio rango (2,5 de daño y empuje).',
      },
      {
        title: '2. Nube elemental',
        detail:
          'Te sigue flotando en su nube encantada y lanza pulsos que aplican un efecto aleatorio a las entidades cercanas: fuego, hielo, veneno, mareo o electricidad.',
      },
    ],
  },
  {
    id: 'dinoJojoPet',
    name: "Danuñor de JoJo's",
    description:
      "Versión compañera del jefe Danuñor de JoJo's con gorra, abrigo oscuro, cadena dorada y su propio mini Stand aliado. Se desbloquea al derrotar 5 Danuñors de JoJo's entre todas tus partidas.",
    cost: 0,
    currency: 'souls',
    group: 'danunor',
    statsText: "Misión · Mini Stand aliado y ráfaga de puños",
    bonuses: DANUNOR_BONUSES,
    unlockMission: {
      kind: 'jojoKills',
      target: JOJO_DINO_MISSION.targetJojoKills,
      label: `Derrota ${JOJO_DINO_MISSION.targetJojoKills} Danuñors de JoJo's`,
    },
    abilities: [
      {
        title: '1. Mini Stand aliado',
        detail:
          'Flota sobre su hombro y, cuando una entidad hostil entra en alcance, se adelanta para desatar una ráfaga púrpura y dorada de puñetazos (0,7 de daño por golpe y empuje).',
      },
      {
        title: '2. Espíritu de combate',
        detail:
          'Conserva todas las bonificaciones pasivas de Danuñor y la recolección ampliada. Sus puños no afectan a los Fantasmas (solo Star Platinum puede dañarlos).',
      },
    ],
  },
  {
    id: 'dinoSanta',
    name: 'Danuñor Papá Noel',
    description:
      'Variante festiva de Danuñor con gorro rojo, barba blanca y cinturón dorado. Se desbloquea junto al Machete de Navidad al reunir los 10 regalos navideños en el mapa.',
    cost: 0,
    currency: 'souls',
    group: 'danunor',
    statsText: 'Evento · Bolas de nieve congelantes y regalos',
    bonuses: DANUNOR_BONUSES,
    unlockMission: {
      kind: 'christmasGifts',
      target: CHRISTMAS_GIFTS_REQUIRED,
      label: `Reúne ${CHRISTMAS_GIFTS_REQUIRED} regalos navideños`,
    },
    abilities: [
      {
        title: '1. Bolas de nieve festivas',
        detail:
          'Lanza automáticamente bolas de nieve heladas hacia la entidad cercana más próxima (2,5 de daño, empuje y congelación de 1,8s / frena jefes 1s).',
      },
      {
        title: '2. Espíritu navideño',
        detail:
          'Conserva todas las bonificaciones pasivas de Danuñor y recoge cintas, baterías, agua de almendra y regalos cercanos.',
      },
    ],
  },
  {
    id: 'dinoGod',
    name: 'Danuñor Dios',
    description:
      'Forma celestial y secreta de Danuñor con aureola, corona y alas de luz. Desata +1000% en todas tus estadísticas (excepto la velocidad) y eleva tu salud máxima a 10 corazones.',
    cost: 0,
    currency: 'souls',
    group: 'danunor',
    adminOnly: true,
    secret: true,
    statsText: 'Secreta · +1000% todo (menos velocidad) · 10 corazones',
    bonuses: [
      '+1000% daño',
      '+1000% puntos',
      '+1000% aguante y recarga',
      '+1000% linterna (360°)',
      '+1000% radar total',
      '10 corazones',
      'Velocidad sin cambios',
      'Invulnerable',
    ],
    abilities: [
      {
        title: '1. Bendición suprema (+1000%)',
        detail:
          'Multiplica por 11 (base + 1000%) el daño, multiplicador de puntos, aguante máximo, regeneración, enfriamiento de impulso, alcance y ángulo de linterna y radio de radar (mostrando objetos y entidades). No altera tu velocidad.',
      },
      {
        title: '2. Vitalidad divina (10 corazones)',
        detail:
          'Aumenta tu vida máxima de 6 a 10 corazones mientras permanece equipado (o a 10 si aún no habías mejorado Salud máxima).',
      },
    ],
  },
  {
    id: 'floppa',
    name: 'Floppa',
    description:
      'El mítico caracal cuadrado de Raise a Floppa. Es invulnerable, se abalanza sobre las entidades cercanas para rasguñarlas y cada vez que derrota a una deja un Bebé Floppa idéntico pero chiquito que también se clona al matar.',
    cost: 650,
    currency: 'souls',
    group: 'special',
    statsText: 'Raise a Floppa · Rasguños y clones Bebé Floppa',
    bonuses: [
      '2 daño por rasguño',
      '1,25 daño cada Bebé Floppa',
      'Clonación en cadena al matar',
      'Hasta 24 bebés activos',
      'Invulnerable',
    ],
    abilities: [
      {
        title: '1. Rasguño de caracal',
        detail:
          'Detecta y persigue automáticamente a las entidades cercanas para lanzar zarpazos rápidos que infligen 2 de daño y empuje.',
      },
      {
        title: '2. Bebé Floppa y clonación',
        detail:
          'Cada entidad eliminada por Floppa deja un Bebé Floppa igual pero chiquito que lucha a tu lado. Cada vez que un Bebé Floppa mata a una entidad, también se clona en otro bebé (hasta 24 activos por partida).',
      },
    ],
  },
  {
    id: 'enderDragon',
    name: 'Dragón del End',
    description:
      'El legendario dragón de Minecraft vuela a tu lado en las Backrooms. Es invulnerable y te otorga el poder de colocar bloques de tierra de Minecraft por todo el mapa sin cooldown para construir muros, refugios o bloquear entidades.',
    cost: 900,
    currency: 'souls',
    group: 'special',
    statsText: 'Minecraft · Bloques de tierra sin cooldown',
    bonuses: [
      'Bloques de tierra destructibles',
      '0s cooldown (sin espera)',
      'Alcance de 10 casillas',
      'Tecla B poner · X romper',
      'Vuela sobre tus bloques',
      'Invulnerable',
    ],
    abilities: [
      {
        title: '1. Bloques de tierra sin cooldown (tecla B o botón Bloque)',
        detail:
          'Pulsa o mantén B para colocar bloques de tierra de Minecraft donde apuntas sin ningún tiempo de espera. Úsalos para levantar paredes, encerrar enemigos o cerrar pasillos al instante.',
      },
      {
        title: '2. Bloques destructibles (tecla X o botón Romper)',
        detail:
          'Los bloques se pueden destruir al instante con X o el botón Romper, y también ceden ante tus disparos, machete, láser o los golpes y ataques de las entidades y jefes (4 de resistencia).',
      },
    ],
  },
  {
    id: 'miniV1',
    name: 'Mini V1 (ULTRAKILL)',
    description:
      'Chasis autómata de combate supremo traído desde ULTRAKILL. Sus cuatro alas de energía dorada irradian poder mientras absorbe la sangre de cada entidad eliminada para restaurar tus corazones.',
    cost: 0,
    currency: 'souls',
    group: 'special',
    adminOnly: true,
    statsText: 'Código ULTRAKILL · Cura 1 ♥ por baja',
    bonuses: [
      'Cura 1 corazón por cada entidad eliminada',
      'Aplica a bajas del jugador y mascotas',
      'Alas de energía dorada',
      'Invulnerable',
      'Estilo ULTRAKILL',
    ],
    abilities: [
      {
        title: 'La sangre es combustible',
        detail:
          'Cada vez que tú, tus mascotas o tus zombis aliados eliminan a una entidad hostil, absorbes su esencia vital recuperando 1 corazón entero de salud.',
      },
    ],
  },
  {
    id: 'starStand',
    name: 'Star Platinum',
    description:
      'Espíritu de combate inspirado en JoJo\'s que flota tras tu hombro. Es invulnerable y, apenas una entidad se acerca, se lanza al frente para desatar una lluvia de puñetazos a velocidad extrema.',
    cost: 0,
    currency: 'souls',
    group: 'special',
    adminOnly: true,
    statsText: 'Stand de JoJo\'s · 0,5 daño/golpe · Ráfaga ultrarrápida',
    bonuses: [
      '0,5 daño por golpe',
      '~18 golpes/seg',
      'Empuje continuo',
      'Único capaz de matar Fantasmas',
      'Aura luminosa',
      'Invulnerable',
    ],
    abilities: [
      {
        title: 'Ráfaga ORA',
        detail:
          'Cuando una entidad entra en tu rango cercano, se adelanta automáticamente y le lanza golpes ultrarrápidos (0,5 de daño cada uno) que la empujan y desgastan al instante.',
      },
    ],
  },
];

export function getPetDef(id: PetId): PetDef {
  return PETS.find((p) => p.id === id) ?? PETS[0];
}

export const SKINS: SkinDef[] = [
  {
    id: 'office',
    name: 'Oficinista',
    description: 'Camisa arrugada y corbata. Llegó aquí por accidente.',
    cost: 0,
    beamTint: '#fff5cc',
    trailColor: '#e8e2cc',
    style: 'office',
    palette: {
      outline: '#14110b',
      skin: '#f0c49b',
      hair: '#4a311e',
      shirt: '#e9e5d8',
      shirtShade: '#c4bfb0',
      accent: '#2c4c7e',
      pants: '#3b424d',
      shoes: '#211c17',
    },
  },
  {
    id: 'explorer',
    name: 'Explorador',
    description: 'Chaqueta de campo, gorra y mochila para largas rutas.',
    cost: 150,
    beamTint: '#fff0be',
    trailColor: '#c9b37c',
    style: 'explorer',
    palette: {
      outline: '#14110b',
      skin: '#e6b286',
      hair: '#3a2618',
      shirt: '#4f6b43',
      shirtShade: '#394f30',
      accent: '#b88b4a',
      pants: '#5d4d39',
      shoes: '#2a2016',
      headgear: '#c2a874',
      headgearShade: '#967f52',
      pack: '#7c5c38',
    },
  },
  {
    id: 'hazmat',
    name: 'Traje Hazmat',
    description: 'Equipo amarillo de aislamiento con visor hermético.',
    cost: 300,
    beamTint: '#fff8c4',
    trailColor: '#f2d349',
    style: 'hazmat',
    palette: {
      outline: '#14110b',
      skin: '#24303a',
      hair: '#e5be2e',
      shirt: '#ecc738',
      shirtShade: '#c49f21',
      accent: '#3b3c40',
      pants: '#d9b229',
      shoes: '#29292b',
      headgear: '#f2cf46',
      headgearShade: '#c9a422',
      visor: '#527c8c',
      pack: '#6e7378',
    },
  },
  {
    id: 'meg',
    name: 'Agente M.E.G.',
    description: 'Uniforme táctico y casco del grupo de exploración.',
    cost: 450,
    beamTint: '#e6f2ff',
    trailColor: '#8ba4bd',
    style: 'meg',
    palette: {
      outline: '#111418',
      skin: '#eab990',
      hair: '#222429',
      shirt: '#545e6b',
      shirtShade: '#3d4550',
      accent: '#2c3645',
      pants: '#2f353d',
      shoes: '#191c21',
      headgear: '#38424f',
      headgearShade: '#262d36',
      visor: '#89c4e1',
      pack: '#323840',
    },
  },
  {
    id: 'firefighter',
    name: 'Bombero',
    description: 'Abrigo reforzado rojo con franjas reflectantes.',
    cost: 650,
    beamTint: '#ffe8bd',
    trailColor: '#e88b5a',
    style: 'firefighter',
    palette: {
      outline: '#140f0d',
      skin: '#e0a97c',
      hair: '#2c1e16',
      shirt: '#a8332a',
      shirtShade: '#7d221c',
      accent: '#e8d04a',
      pants: '#5e231e',
      shoes: '#211c1a',
      headgear: '#b8392e',
      headgearShade: '#85251d',
      visor: '#b5cfd9',
      pack: '#4b4e54',
    },
  },
  {
    id: 'astronaut',
    name: 'Astronauta',
    description: 'Traje presurizado blanco con visor dorado.',
    cost: 900,
    beamTint: '#f2f8ff',
    trailColor: '#dce9f5',
    style: 'astronaut',
    palette: {
      outline: '#13161c',
      skin: '#d9a42b',
      hair: '#edf1f5',
      shirt: '#e6ebf0',
      shirtShade: '#bac4cf',
      accent: '#c94c38',
      pants: '#cfd7e0',
      shoes: '#525b66',
      headgear: '#f2f5f8',
      headgearShade: '#c3ccd6',
      visor: '#f0b83a',
      pack: '#c7d0d9',
    },
  },
  {
    id: 'ghost',
    name: 'Espectro',
    description: 'Sábana pálida flotante que se desliza sin hacer ruido.',
    cost: 1200,
    beamTint: '#dff7f5',
    trailColor: '#b9e3df',
    style: 'ghost',
    palette: {
      outline: '#1b2626',
      skin: '#e2f0ee',
      hair: '#e2f0ee',
      shirt: '#e2f0ee',
      shirtShade: '#b7cfcc',
      accent: '#232e2e',
      pants: '#cfe3e0',
      shoes: '#b7cfcc',
    },
  },
  {
    id: 'golden',
    name: 'Sombra Dorada',
    description: 'Abrigo carbón, máscara reluciente y estela luminosa.',
    cost: 1800,
    beamTint: '#ffea94',
    trailColor: '#f5cc4c',
    style: 'golden',
    palette: {
      outline: '#0d0b07',
      skin: '#f2c84b',
      hair: '#1f1c16',
      shirt: '#211e18',
      shirtShade: '#14120e',
      accent: '#e8bd3e',
      pants: '#171510',
      shoes: '#0f0d0a',
      headgear: '#211e18',
      headgearShade: '#14120e',
      visor: '#ffe073',
    },
  },
  {
    id: 'cyclops',
    name: 'Cyclops',
    description:
      'Traje táctico azul y visor de cuarzo rubí. Hay algo oculto tras sus lentes.',
    cost: 0,
    adminOnly: true,
    beamTint: '#ffd6d6',
    trailColor: '#e84545',
    style: 'cyclops',
    palette: {
      outline: '#0c1020',
      skin: '#ebb88f',
      hair: '#5c3a1e',
      shirt: '#1d469c',
      shirtShade: '#13306e',
      accent: '#f2c738',
      pants: '#1a3f8f',
      shoes: '#f2c738',
      headgear: '#1d469c',
      headgearShade: '#13306e',
      visor: '#e62222',
    },
  },
];

export const ENTITIES: Record<EntityKind, EntityDef> = {
  bacteria: {
    kind: 'bacteria',
    name: 'Bacteria',
    unlockTime: 0,
    baseSpeed: 40,
    chaseSpeed: 84,
    detectRange: 175,
    radius: 7,
    maxHp: 5,
    souls: 10,
    color: '#d9534f',
  },
  smiler: {
    kind: 'smiler',
    name: 'Sonriente',
    unlockTime: 10,
    baseSpeed: 48,
    chaseSpeed: 98,
    detectRange: 205,
    radius: 7,
    maxHp: 6,
    souls: 20,
    color: '#f2f2f2',
  },
  ghost: {
    kind: 'ghost',
    name: 'Fantasma',
    unlockTime: 16,
    baseSpeed: 48,
    chaseSpeed: 94,
    detectRange: 215,
    radius: 7,
    maxHp: 5,
    souls: 25,
    color: '#9bf2ea',
  },
  hound: {
    kind: 'hound',
    name: 'Sabueso',
    unlockTime: 22,
    baseSpeed: 40,
    chaseSpeed: 78,
    detectRange: 175,
    radius: 7,
    maxHp: 3,
    souls: 15,
    color: '#e69f45',
  },
  partygoer: {
    kind: 'partygoer',
    name: 'Fiestero',
    unlockTime: 40,
    baseSpeed: 52,
    chaseSpeed: 80,
    detectRange: 270,
    radius: 7.5,
    maxHp: 9,
    souls: 30,
    color: '#e5484d',
  },
  mega: {
    kind: 'mega',
    name: 'Mega Entidad',
    unlockTime: 0,
    baseSpeed: 36,
    chaseSpeed: 74,
    detectRange: 240,
    radius: 12,
    maxHp: 60,
    souls: 150,
    color: '#c92a2a',
  },
  angelDino: {
    kind: 'angelDino',
    name: 'Danuñor Ángel',
    unlockTime: 0,
    baseSpeed: 48,
    chaseSpeed: 88,
    detectRange: 360,
    radius: 13,
    maxHp: 120,
    souls: 350,
    color: '#ffe07d',
  },
  dinoJojo: {
    kind: 'dinoJojo',
    name: "Danuñor de JoJo's",
    unlockTime: 0,
    baseSpeed: 52,
    chaseSpeed: 96,
    detectRange: 420,
    radius: 14,
    maxHp: 240,
    souls: 650,
    color: '#8b5cf6',
  },
  safe: {
    kind: 'safe',
    name: 'Caja fuerte',
    unlockTime: 0,
    baseSpeed: 0,
    chaseSpeed: 0,
    detectRange: 0,
    radius: 10,
    maxHp: 5,
    souls: 0,
    color: '#f2c738',
  },
  goldenEntity: {
    kind: 'goldenEntity',
    name: 'Entidad Dorada',
    unlockTime: 0,
    baseSpeed: 28,
    chaseSpeed: 28,
    detectRange: 0,
    radius: 9,
    maxHp: 10,
    souls: 50000,
    color: '#ffe066',
  },
  dinoZombie: {
    kind: 'dinoZombie',
    name: 'Danuñor Zombie',
    unlockTime: 0,
    baseSpeed: 46,
    chaseSpeed: 88,
    detectRange: 230,
    radius: 7,
    maxHp: 4,
    souls: 5,
    color: '#76b852',
  },
  dinoEvil: {
    kind: 'dinoEvil',
    name: 'Danuñor de la Maldad',
    unlockTime: 0,
    baseSpeed: 42,
    chaseSpeed: 74,
    detectRange: 380,
    radius: 13,
    maxHp: 10000,
    souls: 500,
    color: '#4caf50',
  },
  dinoChaos: {
    kind: 'dinoChaos',
    name: 'Danuñor del Caos',
    unlockTime: 0,
    baseSpeed: 44,
    chaseSpeed: 78,
    detectRange: 380,
    radius: 13,
    maxHp: 10000,
    souls: 600,
    color: '#e63946',
  },
  dinoDeath: {
    kind: 'dinoDeath',
    name: 'Danuñor de la Muerte',
    unlockTime: 0,
    baseSpeed: 40,
    chaseSpeed: 70,
    detectRange: 380,
    radius: 13,
    maxHp: 10000,
    souls: 700,
    color: '#8b5cf6',
  },
  dinoFinal: {
    kind: 'dinoFinal',
    name: 'Danuñor Final',
    unlockTime: 0,
    baseSpeed: 48,
    chaseSpeed: 84,
    detectRange: 420,
    radius: 14,
    maxHp: 10000,
    souls: 1500,
    color: '#ff3b5c',
  },
};

export const ALTAR_BOSS_ORDER: AltarBossId[] = [
  'dinoEvil',
  'dinoChaos',
  'dinoDeath',
  'dinoFinal',
];

export const ALTAR_BOSS_PREREQS: AltarBossId[] = [
  'dinoEvil',
  'dinoChaos',
  'dinoDeath',
];

export interface AltarBossMeta {
  id: AltarBossId;
  order: number;
  title: string;
  trait: string;
  ability: string;
  rewardPoints: number;
  tone: 'evil' | 'chaos' | 'death' | 'final';
  accent: string;
  border: string;
  bg: string;
}

export const ALTAR_BOSS_META: Record<AltarBossId, AltarBossMeta> = {
  dinoEvil: {
    id: 'dinoEvil',
    order: 1,
    title: 'Danuñor de la Maldad',
    trait: 'Piel verde · Armadura · Ojos rojos',
    ability: 'Tira rayos eléctricos que caen sobre ti.',
    rewardPoints: 2500,
    tone: 'evil',
    accent: '#82e685',
    border: 'border-[#3d7a40]',
    bg: 'bg-[#101f11]',
  },
  dinoChaos: {
    id: 'dinoChaos',
    order: 2,
    title: 'Danuñor del Caos',
    trait: 'Lentes visor tipo Cyclops',
    ability: 'Dispara rayos ópticos rubí como Cyclops.',
    rewardPoints: 3000,
    tone: 'chaos',
    accent: '#ff7d88',
    border: 'border-[#8f2934]',
    bg: 'bg-[#211013]',
  },
  dinoDeath: {
    id: 'dinoDeath',
    order: 3,
    title: 'Danuñor de la Muerte',
    trait: 'Señor no-muerto · Aura necromántica',
    ability: 'Invoca Danuñors zombies (4 de vida cada uno).',
    rewardPoints: 3500,
    tone: 'death',
    accent: '#c5a3ff',
    border: 'border-[#5c3d99]',
    bg: 'bg-[#161024]',
  },
  dinoFinal: {
    id: 'dinoFinal',
    order: 4,
    title: 'Danuñor Final',
    trait: 'Cuernos negros · Armadura oscura',
    ability: 'Domina todos los poderes: rayos, visor Cyclops y zombies.',
    rewardPoints: 8000,
    tone: 'final',
    accent: '#ffe073',
    border: 'border-[#a82c42]',
    bg: 'bg-[#210d14]',
  },
};

export const ALTAR_BOSS_STATS = {
  lightningCooldown: 3.1,
  lightningTelegraph: 0.65,
  lightningRadius: 22,
  beamCooldown: 3.9,
  beamTelegraph: 0.78,
  beamDuration: 0.85,
  beamWidth: 10,
  beamMaxRange: 340,
  summonCooldown: 5.2,
  summonTelegraph: 0.65,
  summonCount: 3,
  maxHostileZombies: 18,
  finalActionCooldown: 2.35,
  interactRange: 46,
} as const;

export const ALTAR_WAND_STATS = {
  cooldown: 1.4,
  zombieHp: 2,
  zombieSpeed: 152,
  zombieDamage: 1.5,
  zombieBiteCooldown: 0.44,
  zombieBiteRange: 24,
  zombieDetectRange: 220,
  zombieRecallRange: 290,
  zombieInvuln: 0.55,
  maxActiveAllies: 40,
} as const;

export function isAltarBossKind(kind: EntityKind): kind is AltarBossId {
  return (
    kind === 'dinoEvil' ||
    kind === 'dinoChaos' ||
    kind === 'dinoDeath' ||
    kind === 'dinoFinal'
  );
}

export function isBossEntityKind(kind: EntityKind): boolean {
  return (
    kind === 'mega' ||
    kind === 'angelDino' ||
    kind === 'dinoJojo' ||
    isAltarBossKind(kind)
  );
}

export function hasAllAltarPrereqs(save: SaveData): boolean {
  return ALTAR_BOSS_PREREQS.every((id) => save.defeatedAltarBosses.includes(id));
}

export const MOD_ENTITY_REWARD = {
  souls: 50000,
  points: 50000,
} as const;

export const MOD_MENU_ENTITY_ORDER: EntityKind[] = [
  'goldenEntity',
  'bacteria',
  'smiler',
  'ghost',
  'hound',
  'partygoer',
  'dinoZombie',
  'mega',
  'angelDino',
  'dinoJojo',
  'dinoEvil',
  'dinoChaos',
  'dinoDeath',
  'dinoFinal',
  'safe',
];

export const GHOST_STATS = {
  carrySpeed: 108,
  maxCarryDuration: 4.5,
  dropDistance: 24,
  grabCooldown: 5.5,
  playerImmunity: 2.2,
  dashStunDuration: 1.6,
  maxActive: 5,
} as const;

export const SOUL_ENTITY_ORDER: EntityKind[] = [
  'bacteria',
  'hound',
  'smiler',
  'ghost',
  'partygoer',
  'mega',
  'angelDino',
];

export const REDEEM_CODES: RedeemCodeDef[] = [
  {
    id: 'CYCLOPS',
    aliases: [
      'LASERCYCLOPS',
      'LAZERCYCLOPS',
      'LASERDECYCLOPS',
      'LAZERDECYCLOPS',
      'LASER',
      'LAZER',
    ],
    title: 'Láser de Cyclops',
    rewardSummary: 'Skin Cyclops y rayo láser óptico',
    preview: { kind: 'skin', skinId: 'cyclops' },
    accent: 'red',
  },
  {
    id: 'ORAORAORAORA',
    aliases: ['ORAORAORA', 'ORAORA', 'ORA', 'STARPLATINUM', 'JOJO', 'JOJOS', 'STAND'],
    title: 'Star Platinum (ORA)',
    rewardSummary: 'Stand de JoJo\'s con ráfaga ultrarrápida',
    preview: { kind: 'pet', petId: 'starStand' },
    accent: 'violet',
  },
  {
    id: 'DANUNORMAGO',
    aliases: ['MAGO', 'DINOMAGO'],
    title: 'Danuñor Mago',
    rewardSummary: 'Mascota en nube con báculo y 5 efectos',
    preview: { kind: 'pet', petId: 'dinoMage' },
    accent: 'indigo',
  },
  {
    id: 'ARSENAL',
    aliases: ['ARMAS', 'ARMASADMIN', 'MACHETEORO', 'CANONOMEGA', 'OMEGA'],
    title: 'Arsenal secreto',
    rewardSummary: 'Cañón Omega, Cañón Omega de Hielo (0 daño, congela todo) y todas las armas',
    preview: { kind: 'weapon', weaponId: 'adminCannon' },
    accent: 'violet',
  },
  {
    id: 'ALMASADMIN',
    aliases: ['COFREADMIN', 'PUNTOSADMIN', 'RECURSOS'],
    title: 'Cofre de admin',
    rewardSummary: '+50.000 pts y +10.000 almas',
    preview: { kind: 'souls' },
    accent: 'teal',
  },
  {
    id: 'DAGOD',
    aliases: [],
    title: 'Danuñor Dios',
    rewardSummary: 'Mascota secreta (+1000% todo menos velocidad y 10 corazones)',
    preview: { kind: 'pet', petId: 'dinoGod' },
    accent: 'gold',
  },
  {
    id: 'ULTRAKILL',
    aliases: ['V1', 'MINIV1', 'ULTRACILL', 'ULTRA'],
    title: 'Mini V1 (ULTRAKILL)',
    rewardSummary: 'Mascota que cura 1 corazón por cada baja',
    preview: { kind: 'pet', petId: 'miniV1' },
    accent: 'red',
  },
  {
    id: 'MODOADMIN',
    aliases: ['ADMIN', 'ADMINFULL', 'TODOADMIN'],
    title: 'Acceso Admin total',
    rewardSummary: 'Cañón Omega, Cañón Omega de Hielo, skins, mascotas y recursos',
    preview: { kind: 'admin' },
    accent: 'gold',
  },
];

export function normalizeRedeemCode(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function getRedeemCodeDef(id: RedeemCodeId): RedeemCodeDef | undefined {
  return REDEEM_CODES.find((entry) => entry.id === id);
}

function equipPetWithLimit(current: PetId[], petId: PetId, maxSlots: number): PetId[] {
  if (current.includes(petId)) return current;
  if (current.length < maxSlots) return [...current, petId];
  return [...current.slice(Math.max(0, current.length - maxSlots + 1)), petId];
}

export function redeemAdminCode(save: SaveData, rawInput: string): RedeemCodeResult {
  const normalized = normalizeRedeemCode(rawInput);
  if (!normalized) return { status: 'invalid' };

  const def = REDEEM_CODES.find(
    (entry) => entry.id === normalized || entry.aliases.includes(normalized)
  );
  if (!def) return { status: 'invalid' };

  if (save.redeemedCodes.includes(def.id)) {
    return { status: 'already', def };
  }

  const maxSlots = PET_SLOTS_UPGRADE.baseSlots + save.petSlotsLevel;
  const redeemedCodes: RedeemCodeId[] = [...save.redeemedCodes, def.id];

  if (def.id === 'CYCLOPS') {
    const alreadyOwned = save.unlockedSkins.includes('cyclops');
    const unlockedSkins: SkinId[] = alreadyOwned
      ? save.unlockedSkins
      : [...save.unlockedSkins, 'cyclops'];
    return {
      status: 'redeemed',
      def,
      nextSave: {
        ...save,
        unlockedSkins,
        equippedSkin: 'cyclops',
        redeemedCodes,
      },
      message: alreadyOwned
        ? 'Ya tenías a Cyclops; quedó equipado. En partida: clic central y rueda en PC, o botón Láser (- / +) en celular.'
        : 'Skin Cyclops desbloqueada y equipada. En partida: clic central y rueda en PC, o botón Láser (- / +) en celular.',
    };
  }

  if (def.id === 'ORAORAORAORA') {
    const alreadyOwned = save.unlockedPets.includes('starStand');
    const unlockedPets: PetId[] = alreadyOwned
      ? save.unlockedPets
      : [...save.unlockedPets, 'starStand'];
    const equippedPets = equipPetWithLimit(save.equippedPets, 'starStand', maxSlots);
    return {
      status: 'redeemed',
      def,
      nextSave: {
        ...save,
        unlockedPets,
        equippedPets,
        redeemedCodes,
      },
      message: alreadyOwned
        ? 'Ya tenías a Star Platinum; quedó equipado y listo para atacar.'
        : 'Star Platinum desbloqueado y equipado. Desatará ráfagas ORA cuando se acerque una entidad.',
    };
  }

  if (def.id === 'DANUNORMAGO') {
    const alreadyOwned = save.unlockedPets.includes('dinoMage');
    const unlockedPets: PetId[] = alreadyOwned
      ? save.unlockedPets
      : [...save.unlockedPets, 'dinoMage'];
    const equippedPets = equipPetWithLimit(save.equippedPets, 'dinoMage', maxSlots);
    return {
      status: 'redeemed',
      def,
      nextSave: {
        ...save,
        unlockedPets,
        equippedPets,
        redeemedCodes,
      },
      message: alreadyOwned
        ? 'Ya tenías a Danuñor Mago; quedó equipado.'
        : 'Danuñor Mago desbloqueado y equipado sin esperar la misión.',
    };
  }

  if (def.id === 'ARSENAL') {
    return {
      status: 'redeemed',
      def,
      nextSave: {
        ...save,
        unlockedWeapons: PRIMARY_WEAPONS.map((w) => w.id),
        equippedWeapon: 'adminCannon',
        unlockedSecondaryWeapons: SECONDARY_WEAPONS.map((w) => w.id),
        equippedSecondaryWeapon: 'iceAdminCannon',
        hasGoldenMachete: true,
        redeemedCodes,
      },
      message:
        'Desbloqueaste el Cañón Omega y el Cañón Omega de Hielo (0 daño, congela todo incluidos jefes), junto con todas las armas y el machete de oro.',
    };
  }

  if (def.id === 'ALMASADMIN') {
    return {
      status: 'redeemed',
      def,
      nextSave: {
        ...save,
        points: save.points + 50000,
        souls: save.souls + 10000,
        redeemedCodes,
      },
      message: 'Se acreditaron +50.000 pts y +10.000 almas en tu cuenta.',
    };
  }

  if (def.id === 'DAGOD') {
    const alreadyOwned = save.unlockedPets.includes('dinoGod');
    const unlockedPets: PetId[] = alreadyOwned
      ? save.unlockedPets
      : [...save.unlockedPets, 'dinoGod'];
    const equippedPets = equipPetWithLimit(save.equippedPets, 'dinoGod', maxSlots);
    return {
      status: 'redeemed',
      def,
      nextSave: {
        ...save,
        unlockedPets,
        equippedPets,
        redeemedCodes,
      },
      message: alreadyOwned
        ? 'Ya tenías a Danuñor Dios; quedó equipado (+1000% todo menos velocidad y 10 corazones).'
        : '¡Danuñor Dios desbloqueado y equipado! +1000% en todo menos velocidad y ahora tienes 10 corazones.',
    };
  }

  if (def.id === 'ULTRAKILL') {
    const alreadyOwned = save.unlockedPets.includes('miniV1');
    const unlockedPets: PetId[] = alreadyOwned
      ? save.unlockedPets
      : [...save.unlockedPets, 'miniV1'];
    const equippedPets = equipPetWithLimit(save.equippedPets, 'miniV1', maxSlots);
    return {
      status: 'redeemed',
      def,
      nextSave: {
        ...save,
        unlockedPets,
        equippedPets,
        redeemedCodes,
      },
      message: alreadyOwned
        ? 'Ya tenías a Mini V1 (ULTRAKILL); quedó equipado.'
        : '¡Mini V1 (ULTRAKILL) desbloqueado y equipado! Cura 1 corazón por cada entidad eliminada.',
    };
  }

  const allPetIds = PETS.map((p) => p.id).filter(
    (id) => id !== 'dinoGod' || save.unlockedPets.includes('dinoGod')
  );
  const fullPetSlots = PET_SLOTS_UPGRADE.maxLevel;
  const fullMaxPets = PET_SLOTS_UPGRADE.baseSlots + fullPetSlots;
  return {
    status: 'redeemed',
    def,
    nextSave: {
      ...save,
      points: save.points + 100000,
      souls: save.souls + 25000,
      unlockedWeapons: PRIMARY_WEAPONS.map((w) => w.id),
      equippedWeapon: 'adminCannon',
      unlockedSecondaryWeapons: SECONDARY_WEAPONS.map((w) => w.id),
      equippedSecondaryWeapon: 'iceAdminCannon',
      hasGoldenMachete: true,
      unlockedSkins: SKINS.map((s) => s.id),
      equippedSkin: 'cyclops',
      petSlotsLevel: fullPetSlots,
      unlockedPets: allPetIds,
      equippedPets: allPetIds.slice(0, fullMaxPets),
      divineBlessings: DIVINE_BLESSINGS.map((b) => b.id),
      redeemedCodes,
    },
    message:
      'Todo desbloqueado: Cañón Omega, Cañón Omega de Hielo, Cyclops, Star Platinum, armas, skins, mascotas (salvo Danuñor Dios), bendiciones, +100.000 pts y +25.000 almas.',
  };
}

export const ADMIN_LOCK_VERSION = 2;

export function createDefaultSave(): SaveData {
  return {
    points: 0,
    souls: 0,
    bestTime: 0,
    bestScore: 0,
    totalRuns: 0,
    bossesDefeated: 0,
    jojoBossesDefeated: 0,
    upgrades: {
      speed: 0,
      stamina: 0,
      flashlight: 0,
      health: 0,
      radar: 0,
      multiplier: 0,
    },
    unlockedWeapons: [],
    equippedWeapon: null,
    unlockedSecondaryWeapons: [],
    equippedSecondaryWeapon: null,
    hasGoldenMachete: false,
    hasChristmasMachete: false,
    unlockedPets: [],
    equippedPets: [],
    petSlotsLevel: 0,
    unlockedSkins: ['office'],
    equippedSkin: 'office',
    divineBlessings: [],
    redeemedCodes: [],
    defeatedAltarBosses: [],
    hasAltarWand: false,
    adminLockVersion: ADMIN_LOCK_VERSION,
    muted: false,
  };
}

export function loadSave(): SaveData {
  const fallback = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return fallback;
    const rawParsed = JSON.parse(raw) as Partial<SaveData> & {
      upgrades?: Record<string, number>;
      hasIceRevolver?: boolean;
      equippedPet?: string | null;
    };
    if (!rawParsed || typeof rawParsed !== 'object') return fallback;

    const upgrades: Record<UpgradeId, number> = { ...fallback.upgrades };
    for (const def of UPGRADES) {
      const val = rawParsed.upgrades?.[def.id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        const clamped = Math.max(0, Math.floor(val));
        upgrades[def.id] =
          def.maxLevel === null ? clamped : Math.min(def.maxLevel, clamped);
      }
    }

    const savedLockVersion =
      typeof rawParsed.adminLockVersion === 'number' && Number.isFinite(rawParsed.adminLockVersion)
        ? Math.max(0, Math.floor(rawParsed.adminLockVersion))
        : 0;
    const needsAdminRevoke = savedLockVersion < 1;
    const needsDinoGodRevoke = savedLockVersion < ADMIN_LOCK_VERSION;

    const validCodeIds = new Set<string>(REDEEM_CODES.map((c) => c.id));
    const redeemedCodesSet = new Set<RedeemCodeId>();
    if (Array.isArray(rawParsed.redeemedCodes)) {
      for (const c of rawParsed.redeemedCodes) {
        if (typeof c === 'string' && validCodeIds.has(c)) {
          redeemedCodesSet.add(c as RedeemCodeId);
        }
      }
    }
    if (needsAdminRevoke) {
      redeemedCodesSet.delete('CYCLOPS');
      redeemedCodesSet.delete('ORAORAORAORA');
      redeemedCodesSet.delete('MODOADMIN');
    }
    if (needsDinoGodRevoke) {
      redeemedCodesSet.delete('DAGOD');
    }

    const canKeepCyclops =
      redeemedCodesSet.has('CYCLOPS') || redeemedCodesSet.has('MODOADMIN');
    const canKeepStand =
      redeemedCodesSet.has('ORAORAORAORA') || redeemedCodesSet.has('MODOADMIN');
    const canKeepAdminCannon =
      redeemedCodesSet.has('ARSENAL') || redeemedCodesSet.has('MODOADMIN');
    const canKeepDinoGod = redeemedCodesSet.has('DAGOD');
    const canKeepMiniV1 =
      redeemedCodesSet.has('ULTRAKILL') || redeemedCodesSet.has('MODOADMIN');

    let saveChangedOnLoad = false;

    const validWeaponIds = new Set<string>(PRIMARY_WEAPONS.map((w) => w.id));
    const unlockedWeaponsSet = new Set<PrimaryWeaponId>();
    let migratedIceAkFromPrimary = false;
    if (Array.isArray(rawParsed.unlockedWeapons)) {
      for (const w of rawParsed.unlockedWeapons as unknown[]) {
        if (w === 'iceAk47') {
          migratedIceAkFromPrimary = true;
          saveChangedOnLoad = true;
        } else if (typeof w === 'string' && validWeaponIds.has(w)) {
          unlockedWeaponsSet.add(w as PrimaryWeaponId);
        }
      }
    }
    const hadIceAkEquippedAsPrimary = (rawParsed.equippedWeapon as unknown) === 'iceAk47';
    if (hadIceAkEquippedAsPrimary) {
      migratedIceAkFromPrimary = true;
      saveChangedOnLoad = true;
    }
    // Migrate previous single `upgrades.weapon` purchase to Pistola común
    if (
      typeof rawParsed.upgrades?.weapon === 'number' &&
      rawParsed.upgrades.weapon >= 1
    ) {
      unlockedWeaponsSet.add('pistol');
    }
    let grantedAdminCannon = false;
    if (canKeepAdminCannon) {
      if (!unlockedWeaponsSet.has('adminCannon')) {
        unlockedWeaponsSet.add('adminCannon');
        grantedAdminCannon = true;
        saveChangedOnLoad = true;
      }
    } else if (unlockedWeaponsSet.delete('adminCannon')) {
      saveChangedOnLoad = true;
    }
    const unlockedWeapons = Array.from(unlockedWeaponsSet);
    const equippedWeapon: PrimaryWeaponId | null = grantedAdminCannon
      ? 'adminCannon'
      : typeof rawParsed.equippedWeapon === 'string' &&
          unlockedWeaponsSet.has(rawParsed.equippedWeapon as PrimaryWeaponId)
        ? (rawParsed.equippedWeapon as PrimaryWeaponId)
        : unlockedWeapons.length > 0
          ? unlockedWeapons[unlockedWeapons.length - 1]
          : null;

    const validSecondaryIds = new Set<string>(SECONDARY_WEAPONS.map((w) => w.id));
    const unlockedSecondarySet = new Set<SecondaryWeaponId>();
    if (Array.isArray(rawParsed.unlockedSecondaryWeapons)) {
      for (const w of rawParsed.unlockedSecondaryWeapons) {
        if (typeof w === 'string' && validSecondaryIds.has(w)) {
          unlockedSecondarySet.add(w as SecondaryWeaponId);
        }
      }
    }
    if (rawParsed.hasIceRevolver && !unlockedSecondarySet.has('iceRevolver')) {
      unlockedSecondarySet.add('iceRevolver');
      saveChangedOnLoad = true;
    }
    if (migratedIceAkFromPrimary && !unlockedSecondarySet.has('iceAk47')) {
      unlockedSecondarySet.add('iceAk47');
    }
    let grantedIceAdminCannon = false;
    if (canKeepAdminCannon) {
      if (!unlockedSecondarySet.has('iceAdminCannon')) {
        unlockedSecondarySet.add('iceAdminCannon');
        grantedIceAdminCannon = true;
        saveChangedOnLoad = true;
      }
    } else if (unlockedSecondarySet.delete('iceAdminCannon')) {
      saveChangedOnLoad = true;
    }
    const unlockedSecondaryWeapons = Array.from(unlockedSecondarySet);
    const equippedSecondaryWeapon: SecondaryWeaponId | null = grantedIceAdminCannon
      ? 'iceAdminCannon'
      : typeof rawParsed.equippedSecondaryWeapon === 'string' &&
          unlockedSecondarySet.has(rawParsed.equippedSecondaryWeapon as SecondaryWeaponId)
        ? (rawParsed.equippedSecondaryWeapon as SecondaryWeaponId)
        : hadIceAkEquippedAsPrimary
          ? 'iceAk47'
          : unlockedSecondaryWeapons.length > 0
            ? unlockedSecondaryWeapons[unlockedSecondaryWeapons.length - 1]
            : null;

    const validSkinIds = new Set<string>(SKINS.map((s) => s.id));
    const unlockedSet = new Set<SkinId>(['office']);
    if (Array.isArray(rawParsed.unlockedSkins)) {
      for (const s of rawParsed.unlockedSkins) {
        if (typeof s === 'string' && validSkinIds.has(s)) {
          unlockedSet.add(s as SkinId);
        }
      }
    }
    if (!canKeepCyclops && unlockedSet.delete('cyclops')) {
      saveChangedOnLoad = true;
    }
    const equippedSkin: SkinId =
      typeof rawParsed.equippedSkin === 'string' &&
      unlockedSet.has(rawParsed.equippedSkin as SkinId)
        ? (rawParsed.equippedSkin as SkinId)
        : 'office';

    const petSlotsLevel =
      typeof rawParsed.petSlotsLevel === 'number' && Number.isFinite(rawParsed.petSlotsLevel)
        ? Math.max(0, Math.min(PET_SLOTS_UPGRADE.maxLevel, Math.floor(rawParsed.petSlotsLevel)))
        : 0;
    const maxPets = PET_SLOTS_UPGRADE.baseSlots + petSlotsLevel;

    const bossesDefeated =
      typeof rawParsed.bossesDefeated === 'number' && Number.isFinite(rawParsed.bossesDefeated)
        ? Math.max(0, Math.floor(rawParsed.bossesDefeated))
        : 0;
    const jojoBossesDefeated =
      typeof rawParsed.jojoBossesDefeated === 'number' && Number.isFinite(rawParsed.jojoBossesDefeated)
        ? Math.max(0, Math.floor(rawParsed.jojoBossesDefeated))
        : 0;

    const validPetIds = new Set<string>(PETS.map((p) => p.id));
    const unlockedPetsSet = new Set<PetId>();
    if (Array.isArray(rawParsed.unlockedPets)) {
      for (const p of rawParsed.unlockedPets) {
        if (typeof p === 'string' && validPetIds.has(p)) {
          unlockedPetsSet.add(p as PetId);
        }
      }
    }
    if (bossesDefeated >= MAGE_DINO_MISSION.targetBossKills) {
      unlockedPetsSet.add('dinoMage');
    }
    if (jojoBossesDefeated >= JOJO_DINO_MISSION.targetJojoKills) {
      unlockedPetsSet.add('dinoJojoPet');
    }
    if (!canKeepStand && unlockedPetsSet.delete('starStand')) {
      saveChangedOnLoad = true;
    }
    if (canKeepDinoGod) {
      if (!unlockedPetsSet.has('dinoGod')) {
        unlockedPetsSet.add('dinoGod');
        saveChangedOnLoad = true;
      }
    } else if (unlockedPetsSet.delete('dinoGod')) {
      saveChangedOnLoad = true;
    }
    if (canKeepMiniV1) {
      if (!unlockedPetsSet.has('miniV1')) {
        unlockedPetsSet.add('miniV1');
        saveChangedOnLoad = true;
      }
    } else if (unlockedPetsSet.delete('miniV1')) {
      saveChangedOnLoad = true;
    }
    const unlockedPets = Array.from(unlockedPetsSet);
    const equippedPetsSet = new Set<PetId>();
    if (Array.isArray(rawParsed.equippedPets)) {
      for (const p of rawParsed.equippedPets) {
        if (typeof p === 'string' && unlockedPetsSet.has(p as PetId)) {
          equippedPetsSet.add(p as PetId);
        }
      }
    } else if (
      typeof rawParsed.equippedPet === 'string' &&
      unlockedPetsSet.has(rawParsed.equippedPet as PetId)
    ) {
      // Migrate legacy single equippedPet slot
      equippedPetsSet.add(rawParsed.equippedPet as PetId);
    }
    const equippedPets = Array.from(equippedPetsSet).slice(0, maxPets);

    const validBlessingIds = new Set<string>(DIVINE_BLESSINGS.map((b) => b.id));
    const blessingsSet = new Set<DivineBlessingId>();
    if (Array.isArray(rawParsed.divineBlessings)) {
      for (const b of rawParsed.divineBlessings) {
        if (typeof b === 'string' && validBlessingIds.has(b)) {
          blessingsSet.add(b as DivineBlessingId);
        }
      }
    }

    const validAltarBossIds = new Set<string>(ALTAR_BOSS_ORDER);
    const defeatedAltarSet = new Set<AltarBossId>();
    if (Array.isArray(rawParsed.defeatedAltarBosses)) {
      for (const b of rawParsed.defeatedAltarBosses) {
        if (typeof b === 'string' && validAltarBossIds.has(b)) {
          defeatedAltarSet.add(b as AltarBossId);
        }
      }
    }
    const defeatedAltarBosses = Array.from(defeatedAltarSet);
    const hasAltarWand =
      Boolean(rawParsed.hasAltarWand) ||
      ALTAR_BOSS_ORDER.every((id) => defeatedAltarSet.has(id));

    const loaded: SaveData = {
      points:
        typeof rawParsed.points === 'number' && Number.isFinite(rawParsed.points)
          ? Math.max(0, Math.floor(rawParsed.points))
          : 0,
      souls:
        typeof rawParsed.souls === 'number' && Number.isFinite(rawParsed.souls)
          ? Math.max(0, Math.floor(rawParsed.souls))
          : 0,
      bestTime:
        typeof rawParsed.bestTime === 'number' && Number.isFinite(rawParsed.bestTime)
          ? Math.max(0, rawParsed.bestTime)
          : 0,
      bestScore:
        typeof rawParsed.bestScore === 'number' && Number.isFinite(rawParsed.bestScore)
          ? Math.max(0, Math.floor(rawParsed.bestScore))
          : 0,
      totalRuns:
        typeof rawParsed.totalRuns === 'number' && Number.isFinite(rawParsed.totalRuns)
          ? Math.max(0, Math.floor(rawParsed.totalRuns))
          : 0,
      bossesDefeated,
      jojoBossesDefeated,
      upgrades,
      unlockedWeapons,
      equippedWeapon,
      unlockedSecondaryWeapons,
      equippedSecondaryWeapon,
      hasGoldenMachete:
        Boolean(rawParsed.hasGoldenMachete) || Boolean(rawParsed.hasChristmasMachete),
      hasChristmasMachete: Boolean(rawParsed.hasChristmasMachete),
      unlockedPets,
      equippedPets,
      petSlotsLevel,
      unlockedSkins: Array.from(unlockedSet),
      equippedSkin,
      divineBlessings: Array.from(blessingsSet),
      redeemedCodes: Array.from(redeemedCodesSet),
      defeatedAltarBosses,
      hasAltarWand,
      adminLockVersion: Math.max(savedLockVersion, ADMIN_LOCK_VERSION),
      muted: Boolean(rawParsed.muted),
    };

    if (needsAdminRevoke || needsDinoGodRevoke || saveChangedOnLoad) {
      persistSave(loaded);
    }

    return loaded;
  } catch {
    return fallback;
  }
}

export function persistSave(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / private mode errors cleanly
  }
}

export function computeStats(save: SaveData): ComputedStats {
  const speedLvl = save.upgrades.speed;
  const staminaLvl = save.upgrades.stamina;
  const flashLvl = save.upgrades.flashlight;
  const healthLvl = save.upgrades.health;
  const radarLvl = save.upgrades.radar;
  const multLvl = save.upgrades.multiplier;

  const hasDinoGod = save.equippedPets.includes('dinoGod');
  const godMult = hasDinoGod ? DINO_GOD_STATS.statMultiplier : 1;

  // Intentionally excludes dinoGod so movement/dash speed is NEVER altered by Danuñor Dios.
  const activeDinoCount = save.equippedPets.filter(
    (id) =>
      id === 'dinoPlush' ||
      id === 'dinoFire' ||
      id === 'dinoElectric' ||
      id === 'dinoMage' ||
      id === 'dinoJojoPet' ||
      id === 'dinoSanta'
  ).length;
  const divineSpeedMult = hasDivineBlessing(save, 'speed200') ? 3 : 1;
  const speedFactor = (1 + speedLvl * 0.07 + activeDinoCount * 0.08) * divineSpeedMult;
  const walkSpeed = 76 * speedFactor;
  const sprintSpeed = 122 * speedFactor;
  const baseDashCooldown = Math.max(1.25, 2.5 - staminaLvl * 0.25);
  const baseMaxHp = 3 + healthLvl;
  const baseRadarRadius = radarLvl === 0 ? 12 : radarLvl === 1 ? 16 : 14 + radarLvl * 5;

  return {
    walkSpeed,
    sprintSpeed,
    maxStamina: 100 * (1 + staminaLvl * 0.2) * godMult,
    staminaRegen: 24 * (1 + staminaLvl * 0.16 + activeDinoCount * 0.2) * godMult,
    staminaDrain: 34,
    dashCooldown: hasDinoGod
      ? Math.max(DINO_GOD_STATS.minDashCooldown, baseDashCooldown / godMult)
      : baseDashCooldown,
    dashSpeed: Math.max(245 + speedLvl * 10, sprintSpeed * 1.45),
    dashDuration: 0.19,
    flashlightRange: 175 * (1 + flashLvl * 0.15 + activeDinoCount * 0.15) * godMult,
    flashlightAngle: Math.min(Math.PI, (0.48 + flashLvl * 0.06) * godMult),
    maxHp: hasDinoGod
      ? Math.max(DINO_GOD_STATS.minMaxHearts, baseMaxHp + DINO_GOD_STATS.maxHeartsBonus)
      : baseMaxHp,
    radarRadiusTiles: baseRadarRadius * godMult,
    radarShowsPickups: hasDinoGod || radarLvl >= 1,
    radarShowsEntities: hasDinoGod || radarLvl >= 2,
    scoreMultiplierBonus: (1 + multLvl * 0.2 + activeDinoCount * 0.25) * godMult,
    damageMultiplier: (hasDivineBlessing(save, 'damage500') ? 6 : 1) * godMult,
    equippedWeapon: save.equippedWeapon,
    equippedSecondaryWeapon: save.equippedSecondaryWeapon,
    hasGoldenMachete: save.hasGoldenMachete || save.hasChristmasMachete,
    hasChristmasMachete: save.hasChristmasMachete,
  };
}

export function getSkinDef(id: SkinId): SkinDef {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatPoints(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString('es-ES');
}
