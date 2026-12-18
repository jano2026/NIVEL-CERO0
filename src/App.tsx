import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyRound,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Pickaxe,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AltarModal } from './components/AltarModal';
import { CodesModal } from './components/CodesModal';
import { ModMenuModal } from './components/ModMenuModal';
import {
  AltarWandIconCanvas,
  DirtBlockIconCanvas,
  HeartIconCanvas,
  PetPreviewCanvas,
  SkinPreviewCanvas,
  SoulIconCanvas,
} from './components/PixelSprite';
import { ShopModal } from './components/ShopModal';
import { TouchControls } from './components/TouchControls';
import {
  ALTAR_BOSS_ORDER,
  CHRISTMAS_GIFTS_REQUIRED,
  DIVINE_BLESSINGS,
  DIVINE_TRIBUTE,
  formatPoints,
  formatTime,
  getDiscountedCost,
  getMaxEquippedPets,
  getPetDef,
  getSecondaryWeaponDef,
  getSkinDef,
  getUpgradeCost,
  getWeaponDef,
  GOLDEN_MACHETE,
  hasDivineBlessing,
  JOJO_DINO_MISSION,
  loadSave,
  MAGE_DINO_MISSION,
  persistSave,
  PET_SLOTS_UPGRADE,
  PETS,
  PRIMARY_WEAPONS,
  redeemAdminCode,
  SECONDARY_WEAPONS,
  SKINS,
  TOTEMS_REQUIRED,
  UPGRADES,
} from './game/catalog';
import { GameEngine } from './game/engine';
import type {
  AltarBossId,
  DivineBlessingId,
  EntityKind,
  GamePhase,
  HudSnapshot,
  PetId,
  PrimaryWeaponId,
  RedeemCodeResult,
  RunSummary,
  SaveData,
  SecondaryWeaponId,
  ShopTab,
  SkinId,
  UpgradeId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  hp: 3,
  maxHp: 3,
  stamina: 100,
  maxStamina: 100,
  dashReadyRatio: 1,
  flashlightOn: true,
  boostRemaining: 0,
  elapsed: 0,
  score: 0,
  souls: 0,
  multiplier: 1,
  sectorName: 'Nivel 0 · Oficinas',
  sectorsFound: 1,
  pickupsCollected: 0,
  entityCount: 4,
  dangerLevel: 0,
  beaconActive: false,
  toastText: null,
  toastTone: 'neutral',
  toastId: 0,
  exploredPercent: 0,
  hasMoved: false,
  equippedWeapon: null,
  equippedSecondaryWeapon: null,
  hasGoldenMachete: false,
  hasChristmasMachete: false,
  macheteReady: false,
  equippedPets: [],
  petHeld: false,
  activeBoss: null,
  totemsCollected: 0,
  totemsTotal: TOTEMS_REQUIRED,
  giftsCollected: 0,
  giftsTotal: CHRISTMAS_GIFTS_REQUIRED,
  angelBossActive: false,
  divineLightActive: false,
  grabbedByGhost: false,
  nearAltar: false,
  altarBossActive: false,
  hasAltarWand: false,
  altarWandNextCount: 1,
  altarWandReady: false,
  allyZombieCount: 0,
  dirtBlockCount: 0,
};

function formatWeaponHint(
  primary: PrimaryWeaponId | null,
  ice: boolean,
  machete: boolean,
  hasFireDino: boolean,
  hasEnderDragon: boolean
): string {
  const parts: string[] = [];
  if (primary) parts.push('Clic izq. / E disparar');
  if (ice) parts.push(primary ? 'Clic der. / Q hielo' : 'Clic / Q hielo');
  if (machete) parts.push(!primary && !ice ? 'Clic / R machete' : 'R machete');
  if (hasFireDino) parts.push('C lanzallamas');
  if (hasEnderDragon) parts.push('B bloque · X romper');
  return parts.length > 0 ? ` · ${parts.join(' · ')}` : '';
}

type ControlMode = 'auto' | 'touch' | 'desktop';
const CONTROL_MODE_KEY = 'nivel_cero_controls_v1';

function loadControlMode(): ControlMode {
  try {
    const raw = window.localStorage.getItem(CONTROL_MODE_KEY);
    if (raw === 'touch' || raw === 'desktop' || raw === 'auto') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSave());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('upgrades');
  const [codesOpen, setCodesOpen] = useState(false);
  const [modMenuOpen, setModMenuOpen] = useState(false);
  const modMenuOpenRef = useRef(false);
  modMenuOpenRef.current = modMenuOpen;
  const resumeAfterModMenuRef = useRef(false);
  const [altarOpen, setAltarOpen] = useState(false);
  const altarOpenRef = useRef(false);
  altarOpenRef.current = altarOpen;
  const resumeAfterAltarRef = useRef(false);
  const openAltarRef = useRef<(() => void) | null>(null);
  const lastF2TimeRef = useRef(0);
  const lastPauseTapRef = useRef(0);
  const [detectedTouch, setDetectedTouch] = useState(false);
  const [controlMode, setControlMode] = useState<ControlMode>(() => loadControlMode());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const check = () => {
      const coarse = Boolean(mq?.matches) || navigator.maxTouchPoints > 0;
      setDetectedTouch((prev) => prev || coarse);
    };
    const onFirstTouch = () => setDetectedTouch(true);
    check();
    mq?.addEventListener?.('change', check);
    window.addEventListener('touchstart', onFirstTouch, { once: true, passive: true });
    setCanFullscreen(Boolean(document.fullscreenEnabled));
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      mq?.removeEventListener?.('change', check);
      window.removeEventListener('touchstart', onFirstTouch);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const isTouchMode =
    controlMode === 'touch' || (controlMode === 'auto' && detectedTouch);

  useEffect(() => {
    engineRef.current?.setTouchMode(isTouchMode);
  }, [isTouchMode]);

  const commitSave = useCallback((next: SaveData) => {
    saveRef.current = next;
    setSave(next);
    persistSave(next);
    engineRef.current?.updateSave(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(canvas, saveRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onPhaseChange: (nextPhase) => {
        phaseRef.current = nextPhase;
        if (nextPhase !== 'PAUSED') {
          resumeAfterModMenuRef.current = false;
          resumeAfterAltarRef.current = false;
        }
        if (nextPhase !== 'PLAYING' && nextPhase !== 'PAUSED') {
          altarOpenRef.current = false;
          setAltarOpen(false);
        }
        setPhase(nextPhase);
      },
      onBossDefeated: () => {
        const cur = saveRef.current;
        const nextBosses = cur.bossesDefeated + 1;
        const shouldUnlockMage =
          !cur.unlockedPets.includes('dinoMage') &&
          nextBosses >= MAGE_DINO_MISSION.targetBossKills;
        commitSave({
          ...cur,
          bossesDefeated: nextBosses,
          unlockedPets: shouldUnlockMage ? [...cur.unlockedPets, 'dinoMage'] : cur.unlockedPets,
        });
      },
      onJojoBossDefeated: () => {
        const cur = saveRef.current;
        const nextJojo = cur.jojoBossesDefeated + 1;
        const shouldUnlockJojo =
          !cur.unlockedPets.includes('dinoJojoPet') &&
          nextJojo >= JOJO_DINO_MISSION.targetJojoKills;
        commitSave({
          ...cur,
          jojoBossesDefeated: nextJojo,
          unlockedPets: shouldUnlockJojo ? [...cur.unlockedPets, 'dinoJojoPet'] : cur.unlockedPets,
        });
      },
      onChristmasCompleted: () => {
        const cur = saveRef.current;
        const alreadySanta = cur.unlockedPets.includes('dinoSanta');
        const unlockedPets = alreadySanta
          ? cur.unlockedPets
          : [...cur.unlockedPets, 'dinoSanta' as PetId];
        const maxSlots = getMaxEquippedPets(cur);
        const equippedPets =
          !alreadySanta && cur.equippedPets.length < maxSlots
            ? [...cur.equippedPets, 'dinoSanta' as PetId]
            : cur.equippedPets;
        if (alreadySanta && cur.hasChristmasMachete && cur.hasGoldenMachete) return;
        commitSave({
          ...cur,
          unlockedPets,
          equippedPets,
          hasGoldenMachete: true,
          hasChristmasMachete: true,
        });
      },
      onAltarBossDefeated: (bossId: AltarBossId) => {
        const cur = saveRef.current;
        const nextDefeated = cur.defeatedAltarBosses.includes(bossId)
          ? cur.defeatedAltarBosses
          : [...cur.defeatedAltarBosses, bossId];
        const unlockedWand =
          cur.hasAltarWand || ALTAR_BOSS_ORDER.every((id) => nextDefeated.includes(id));
        if (nextDefeated === cur.defeatedAltarBosses && unlockedWand === cur.hasAltarWand) return;
        commitSave({
          ...cur,
          defeatedAltarBosses: nextDefeated,
          hasAltarWand: unlockedWand,
        });
      },
      onOpenAltar: () => {
        openAltarRef.current?.();
      },
      onGameOver: (run) => {
        setSummary(run);
        const cur = saveRef.current;
        const updated: SaveData = {
          ...cur,
          points: cur.points + run.score,
          souls: cur.souls + run.soulsEarned,
          bestTime: Math.max(cur.bestTime, run.elapsed),
          bestScore: Math.max(cur.bestScore, run.score),
          totalRuns: cur.totalRuns + 1,
        };
        commitSave(updated);
      },
    });

    engineRef.current = engine;
    engine.setTouchMode(
      controlMode === 'touch' ||
        (controlMode === 'auto' &&
          (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
            navigator.maxTouchPoints > 0))
    );
    engine.startLoop();

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitSave]);

  // Attach/detach minimap canvas when entering or leaving active play
  useEffect(() => {
    if (phase === 'PLAYING' || phase === 'PAUSED') {
      engineRef.current?.setMinimapCanvas(minimapRef.current);
    } else {
      engineRef.current?.setMinimapCanvas(null);
    }
  }, [phase]);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.audio.unlock();
    const cur = saveRef.current;
    commitSave({ ...cur, muted: !cur.muted });
  }, [commitSave]);

  const handleToggleControlMode = useCallback(() => {
    setControlMode((prev) => {
      const currentTouch = prev === 'touch' || (prev === 'auto' && detectedTouch);
      const next: ControlMode = currentTouch ? 'desktop' : 'touch';
      try {
        window.localStorage.setItem(CONTROL_MODE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, [detectedTouch]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenEnabled) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, []);

  const handleTouchMove = useCallback((dx: number, dy: number) => {
    engineRef.current?.setTouchMove(dx, dy);
  }, []);
  const handleTouchAimAngle = useCallback((angle: number | null) => {
    engineRef.current?.setTouchAim(angle);
  }, []);
  const handleTouchAimPoint = useCallback((x: number, y: number) => {
    engineRef.current?.setTouchAimPoint(x, y);
  }, []);
  const handleTouchSprint = useCallback((active: boolean) => {
    engineRef.current?.setTouchSprint(active);
  }, []);
  const handleTouchDash = useCallback(() => {
    engineRef.current?.triggerDash();
  }, []);
  const handleTouchFlashlight = useCallback(() => {
    engineRef.current?.toggleFlashlight();
  }, []);
  const handleTouchFire = useCallback((active: boolean) => {
    engineRef.current?.setTouchFire(active);
  }, []);
  const handleTouchIceFire = useCallback((active: boolean) => {
    engineRef.current?.setTouchIceFire(active);
  }, []);
  const handleTouchMacheteThrow = useCallback(() => {
    engineRef.current?.triggerMacheteThrow();
  }, []);
  const handleTouchToggleHoldPet = useCallback(() => {
    engineRef.current?.toggleHoldPet();
  }, []);
  const handleTouchLaser = useCallback((active: boolean) => {
    engineRef.current?.setTouchLaser(active);
  }, []);
  const handleAdjustLaserWidth = useCallback((delta: number) => {
    engineRef.current?.adjustLaserWidth(delta);
  }, []);

  const openShop = useCallback((tab: ShopTab) => {
    engineRef.current?.audio.unlock();
    setCodesOpen(false);
    altarOpenRef.current = false;
    setAltarOpen(false);
    resumeAfterAltarRef.current = false;
    setShopInitialTab(tab);
    setShopOpen(true);
  }, []);

  const openCodes = useCallback(() => {
    engineRef.current?.audio.unlock();
    setShopOpen(false);
    altarOpenRef.current = false;
    setAltarOpen(false);
    resumeAfterAltarRef.current = false;
    setCodesOpen(true);
  }, []);

  const handleRedeemCode = useCallback(
    (rawCode: string): RedeemCodeResult => {
      engineRef.current?.audio.unlock();
      const result = redeemAdminCode(saveRef.current, rawCode);
      if (result.status !== 'redeemed') {
        engineRef.current?.audio.playFlashlightClick();
        return result;
      }
      commitSave(result.nextSave);
      const audio = engineRef.current?.audio;
      if (result.def.id === 'CYCLOPS') {
        audio?.playLaserTick(0.65);
        audio?.playBlessingClaim();
      } else if (result.def.id === 'ORAORAORAORA') {
        audio?.playPurchase();
        audio?.playStandSummon();
      } else if (result.def.id === 'DANUNORMAGO') {
        audio?.playPurchase();
        audio?.playMageSummon();
      } else if (result.def.id === 'ARSENAL') {
        audio?.playShot('adminCannon');
        audio?.playBlessingClaim();
      } else if (result.def.id === 'ALMASADMIN') {
        audio?.playPurchase();
        audio?.playSoulCollect(true);
      } else if (result.def.id === 'DAGOD') {
        audio?.playBlessingClaim();
        audio?.playGodSummon();
      } else if (result.def.id === 'ULTRAKILL') {
        audio?.playPurchase();
        audio?.playStandSummon();
      } else {
        audio?.playBlessingClaim();
        audio?.playStandSummon();
      }
      return result;
    },
    [commitSave]
  );

  const openModMenu = useCallback(() => {
    engineRef.current?.audio.unlock();
    setShopOpen(false);
    setCodesOpen(false);
    const wasResumingAltar = resumeAfterAltarRef.current;
    altarOpenRef.current = false;
    setAltarOpen(false);
    resumeAfterAltarRef.current = false;
    if (phaseRef.current === 'PLAYING') {
      engineRef.current?.pause();
      resumeAfterModMenuRef.current = true;
    } else {
      resumeAfterModMenuRef.current = wasResumingAltar;
    }
    modMenuOpenRef.current = true;
    setModMenuOpen(true);
  }, []);

  const closeModMenu = useCallback(() => {
    modMenuOpenRef.current = false;
    setModMenuOpen(false);
    if (resumeAfterModMenuRef.current) {
      resumeAfterModMenuRef.current = false;
      if (phaseRef.current === 'PAUSED') {
        engineRef.current?.resume();
      }
    }
  }, []);

  const openAltar = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' && phaseRef.current !== 'PAUSED') return;
    engineRef.current?.audio.unlock();
    setShopOpen(false);
    setCodesOpen(false);
    const wasResumingMod = resumeAfterModMenuRef.current;
    modMenuOpenRef.current = false;
    setModMenuOpen(false);
    resumeAfterModMenuRef.current = false;
    if (phaseRef.current === 'PLAYING') {
      engineRef.current?.pause();
      resumeAfterAltarRef.current = true;
    } else {
      resumeAfterAltarRef.current = wasResumingMod;
    }
    altarOpenRef.current = true;
    setAltarOpen(true);
  }, []);
  openAltarRef.current = openAltar;

  const closeAltar = useCallback(() => {
    altarOpenRef.current = false;
    setAltarOpen(false);
    if (resumeAfterAltarRef.current) {
      resumeAfterAltarRef.current = false;
      if (phaseRef.current === 'PAUSED') {
        engineRef.current?.resume();
      }
    }
  }, []);

  const handleSummonAltarBoss = useCallback(
    (bossId: AltarBossId) => {
      const ok = engineRef.current?.summonAltarBoss(bossId) ?? false;
      if (ok) {
        closeAltar();
      }
    },
    [closeAltar]
  );

  const handleTriggerAltarWand = useCallback(() => {
    engineRef.current?.triggerAltarWand();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code !== 'F2' && e.key !== 'F2') || e.repeat) return;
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
      e.preventDefault();
      const now = performance.now();
      if (now - lastF2TimeRef.current <= 600) {
        lastF2TimeRef.current = 0;
        if (modMenuOpenRef.current) {
          closeModMenu();
        } else {
          openModMenu();
        }
      } else {
        lastF2TimeRef.current = now;
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [openModMenu, closeModMenu]);

  const handleSpawnModEntity = useCallback((kind: EntityKind, count: number) => {
    return engineRef.current?.spawnModEntity(kind, count) ?? 0;
  }, []);

  const handleStartFromModMenu = useCallback(() => {
    setShopOpen(false);
    setCodesOpen(false);
    altarOpenRef.current = false;
    setAltarOpen(false);
    resumeAfterAltarRef.current = false;
    setSummary(null);
    engineRef.current?.startNewRun();
    engineRef.current?.pause();
    resumeAfterModMenuRef.current = true;
    modMenuOpenRef.current = true;
    setModMenuOpen(true);
  }, []);

  const handleStartGame = useCallback(() => {
    setShopOpen(false);
    setCodesOpen(false);
    modMenuOpenRef.current = false;
    setModMenuOpen(false);
    resumeAfterModMenuRef.current = false;
    altarOpenRef.current = false;
    setAltarOpen(false);
    resumeAfterAltarRef.current = false;
    setSummary(null);
    engineRef.current?.startNewRun();
  }, []);

  const handleResume = useCallback(() => {
    resumeAfterModMenuRef.current = false;
    resumeAfterAltarRef.current = false;
    altarOpenRef.current = false;
    setAltarOpen(false);
    engineRef.current?.resume();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const handlePauseButtonTap = useCallback(() => {
    const now = performance.now();
    if (now - lastPauseTapRef.current <= 480) {
      lastPauseTapRef.current = 0;
      if (modMenuOpenRef.current) {
        closeModMenu();
      } else {
        openModMenu();
      }
      return;
    }
    lastPauseTapRef.current = now;
    if (phaseRef.current === 'PLAYING') {
      engineRef.current?.pause();
    } else if (phaseRef.current === 'PAUSED' && !modMenuOpenRef.current && !altarOpenRef.current) {
      engineRef.current?.resume();
    }
  }, [openModMenu, closeModMenu]);

  const handleReturnToTitle = useCallback(() => {
    // Bank any accumulated points and souls if leaving mid-run from pause
    if (phase === 'PAUSED' && engineRef.current) {
      const earned = engineRef.current.getCurrentScore();
      const earnedSouls = engineRef.current.getCurrentSouls();
      if (earned > 0 || earnedSouls > 0) {
        const cur = saveRef.current;
        commitSave({
          ...cur,
          points: cur.points + earned,
          souls: cur.souls + earnedSouls,
          bestTime: Math.max(cur.bestTime, hud.elapsed),
          bestScore: Math.max(cur.bestScore, earned),
        });
      }
    }
    setShopOpen(false);
    setCodesOpen(false);
    modMenuOpenRef.current = false;
    setModMenuOpen(false);
    resumeAfterModMenuRef.current = false;
    altarOpenRef.current = false;
    setAltarOpen(false);
    resumeAfterAltarRef.current = false;
    setSummary(null);
    engineRef.current?.returnToTitle();
  }, [phase, commitSave, hud.elapsed]);

  const handleBuyUpgrade = useCallback(
    (id: UpgradeId) => {
      engineRef.current?.audio.unlock();
      const def = UPGRADES.find((u) => u.id === id);
      if (!def) return;
      const cur = saveRef.current;
      const lvl = cur.upgrades[id];
      if (def.maxLevel !== null && lvl >= def.maxLevel) return;
      const cost = getDiscountedCost(getUpgradeCost(def, lvl), cur);
      if (cur.points < cost) return;

      const next: SaveData = {
        ...cur,
        points: cur.points - cost,
        upgrades: { ...cur.upgrades, [id]: lvl + 1 },
      };
      commitSave(next);
      engineRef.current?.audio.playPurchase();
    },
    [commitSave]
  );

  const handleSelectOrBuySkin = useCallback(
    (id: SkinId) => {
      engineRef.current?.audio.unlock();
      const skin = SKINS.find((s) => s.id === id);
      if (!skin) return;
      const cur = saveRef.current;

      if (cur.unlockedSkins.includes(id)) {
        if (cur.equippedSkin === id) return;
        commitSave({ ...cur, equippedSkin: id });
        engineRef.current?.audio.playFlashlightClick();
        return;
      }

      if (skin.adminOnly) return;

      const cost = getDiscountedCost(skin.cost, cur);
      if (cur.points < cost) return;
      commitSave({
        ...cur,
        points: cur.points - cost,
        unlockedSkins: [...cur.unlockedSkins, id],
        equippedSkin: id,
      });
      engineRef.current?.audio.playPurchase();
    },
    [commitSave]
  );

  const handleSelectOrBuyWeapon = useCallback(
    (id: PrimaryWeaponId) => {
      engineRef.current?.audio.unlock();
      const weapon = PRIMARY_WEAPONS.find((w) => w.id === id);
      if (!weapon) return;
      const cur = saveRef.current;

      if (cur.unlockedWeapons.includes(id)) {
        if (cur.equippedWeapon === id) return;
        commitSave({ ...cur, equippedWeapon: id });
        engineRef.current?.audio.playFlashlightClick();
        return;
      }

      if (weapon.adminOnly) return;

      const cost = getDiscountedCost(weapon.cost, cur);
      if (cur.points < cost) return;
      commitSave({
        ...cur,
        points: cur.points - cost,
        unlockedWeapons: [...cur.unlockedWeapons, id],
        equippedWeapon: id,
      });
      engineRef.current?.audio.playPurchase();
    },
    [commitSave]
  );

  const handleSelectOrBuySecondaryWeapon = useCallback(
    (id: SecondaryWeaponId) => {
      engineRef.current?.audio.unlock();
      const weapon = SECONDARY_WEAPONS.find((w) => w.id === id);
      if (!weapon) return;
      const cur = saveRef.current;

      if (cur.unlockedSecondaryWeapons.includes(id)) {
        if (cur.equippedSecondaryWeapon === id) return;
        commitSave({ ...cur, equippedSecondaryWeapon: id });
        if (id === 'iceAdminCannon') {
          engineRef.current?.audio.playShot('iceAdminCannon');
        } else {
          engineRef.current?.audio.playIceShot();
        }
        return;
      }

      if (weapon.adminOnly) return;
      const cost = getDiscountedCost(weapon.cost, cur);
      if (cur.points < cost) return;
      commitSave({
        ...cur,
        points: cur.points - cost,
        unlockedSecondaryWeapons: [...cur.unlockedSecondaryWeapons, id],
        equippedSecondaryWeapon: id,
      });
      engineRef.current?.audio.playPurchase();
    },
    [commitSave]
  );

  const handleBuyGoldenMachete = useCallback(() => {
    engineRef.current?.audio.unlock();
    const cur = saveRef.current;
    const cost = getDiscountedCost(GOLDEN_MACHETE.cost, cur);
    if (cur.hasGoldenMachete || cur.souls < cost) return;
    commitSave({
      ...cur,
      souls: cur.souls - cost,
      hasGoldenMachete: true,
    });
    engineRef.current?.audio.playPurchase();
    engineRef.current?.audio.playMacheteSlash();
  }, [commitSave]);

  const handleBuyPetSlots = useCallback(() => {
    engineRef.current?.audio.unlock();
    const cur = saveRef.current;
    if (cur.petSlotsLevel >= PET_SLOTS_UPGRADE.maxLevel) return;
    const cost = getDiscountedCost(PET_SLOTS_UPGRADE.costs[cur.petSlotsLevel], cur);
    if (cur.souls < cost) return;
    commitSave({
      ...cur,
      souls: cur.souls - cost,
      petSlotsLevel: cur.petSlotsLevel + 1,
    });
    engineRef.current?.audio.playPurchase();
    engineRef.current?.audio.playPetChirp();
  }, [commitSave]);

  const handleSelectOrBuyPet = useCallback(
    (id: PetId) => {
      engineRef.current?.audio.unlock();
      const pet = PETS.find((p) => p.id === id);
      if (!pet) return;
      const cur = saveRef.current;
      const maxSlots = getMaxEquippedPets(cur);

      if (cur.unlockedPets.includes(id)) {
        const isEquipped = cur.equippedPets.includes(id);
        const nextEquipped = isEquipped
          ? cur.equippedPets.filter((p) => p !== id)
          : cur.equippedPets.length < maxSlots
            ? [...cur.equippedPets, id]
            : [...cur.equippedPets.slice(cur.equippedPets.length - maxSlots + 1), id];
        commitSave({ ...cur, equippedPets: nextEquipped });
        if (isEquipped) {
          engineRef.current?.audio.playFlashlightClick();
        } else if (id === 'dinoFire') {
          engineRef.current?.audio.playFireball();
        } else if (id === 'dinoElectric') {
          engineRef.current?.audio.playElectricZap(false);
        } else if (id === 'dinoMage') {
          engineRef.current?.audio.playMageSummon();
        } else if (id === 'dinoJojoPet') {
          engineRef.current?.audio.playJojoStandWarp();
          engineRef.current?.audio.playStandSummon();
        } else if (id === 'dinoGod') {
          engineRef.current?.audio.playGodSummon();
        } else if (id === 'dinoSanta') {
          engineRef.current?.audio.playGiftCollect(10);
        } else if (id === 'floppa') {
          engineRef.current?.audio.playFloppaPop(false);
        } else if (id === 'enderDragon') {
          engineRef.current?.audio.playDragonSummon();
        } else if (id === 'starStand') {
          engineRef.current?.audio.playStandSummon();
        } else {
          engineRef.current?.audio.playPetChirp();
        }
        return;
      }

      if (pet.adminOnly) return;

      if (pet.unlockMission) {
        const progress =
          pet.unlockMission.kind === 'jojoKills'
            ? cur.jojoBossesDefeated
            : cur.bossesDefeated;
        if (progress < pet.unlockMission.target) return;
        const nextEquipped =
          cur.equippedPets.length < maxSlots
            ? [...cur.equippedPets, id]
            : [...cur.equippedPets.slice(cur.equippedPets.length - maxSlots + 1), id];
        commitSave({
          ...cur,
          unlockedPets: [...cur.unlockedPets, id],
          equippedPets: nextEquipped,
        });
        if (id === 'dinoJojoPet') {
          engineRef.current?.audio.playJojoStandWarp();
          engineRef.current?.audio.playStandSummon();
        } else {
          engineRef.current?.audio.playMageSummon();
        }
        return;
      }

      const cost = getDiscountedCost(pet.cost, cur);
      if (cur.souls < cost) return;
      const nextEquipped =
        cur.equippedPets.length < maxSlots
          ? [...cur.equippedPets, id]
          : [...cur.equippedPets.slice(cur.equippedPets.length - maxSlots + 1), id];
      commitSave({
        ...cur,
        souls: cur.souls - cost,
        unlockedPets: [...cur.unlockedPets, id],
        equippedPets: nextEquipped,
      });
      engineRef.current?.audio.playPurchase();
      if (id === 'dinoFire') {
        engineRef.current?.audio.playFireball();
      } else if (id === 'dinoElectric') {
        engineRef.current?.audio.playElectricZap(false);
      } else if (id === 'floppa') {
        engineRef.current?.audio.playFloppaPop(false);
      } else if (id === 'enderDragon') {
        engineRef.current?.audio.playDragonSummon();
      } else if (id === 'starStand') {
        engineRef.current?.audio.playStandSummon();
      } else {
        engineRef.current?.audio.playPetChirp();
      }
    },
    [commitSave]
  );

  const handleClaimBlessing = useCallback(
    (choice: DivineBlessingId | 'tribute') => {
      if (phaseRef.current !== 'HEAVEN') return;
      engineRef.current?.audio.unlock();
      const cur = saveRef.current;
      if (choice === 'tribute') {
        phaseRef.current = 'PLAYING';
        commitSave({
          ...cur,
          points: cur.points + DIVINE_TRIBUTE.points,
          souls: cur.souls + DIVINE_TRIBUTE.souls,
        });
        engineRef.current?.audio.playBlessingClaim();
        engineRef.current?.leaveHeaven(
          `+${formatPoints(DIVINE_TRIBUTE.points)} pts · +${formatPoints(DIVINE_TRIBUTE.souls)} almas`
        );
        return;
      }
      if (hasDivineBlessing(cur, choice)) return;
      phaseRef.current = 'PLAYING';
      const def = DIVINE_BLESSINGS.find((b) => b.id === choice);
      commitSave({
        ...cur,
        divineBlessings: [...cur.divineBlessings, choice],
      });
      engineRef.current?.audio.playBlessingClaim();
      engineRef.current?.leaveHeaven(def ? `${def.stat} permanente` : undefined);
    },
    [commitSave]
  );

  const handlePlaceBlockHold = useCallback((active: boolean) => {
    engineRef.current?.setTouchPlaceBlock(active);
  }, []);

  const handleBreakBlockHold = useCallback((active: boolean) => {
    engineRef.current?.setTouchBreakBlock(active);
  }, []);

  const equippedSkin = getSkinDef(save.equippedSkin);
  const equippedPets = save.equippedPets.map((id) => getPetDef(id));
  const hasFireDinoSave = save.equippedPets.includes('dinoFire');
  const hasFireDinoHud = hud.equippedPets.includes('dinoFire');
  const hasEnderDragonSave = save.equippedPets.includes('enderDragon');
  const hasEnderDragonHud = hud.equippedPets.includes('enderDragon');
  const staminaPct = Math.round((hud.stamina / Math.max(1, hud.maxStamina)) * 100);
  const showControlsHint = phase === 'PLAYING' && !isTouchMode && !hud.hasMoved && hud.elapsed < 8;
  const showTouchHint = phase === 'PLAYING' && isTouchMode && !hud.hasMoved && hud.elapsed < 6;

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#12100a]">
      {/* Live Full-Viewport Pixel-Art Game Canvas */}
      <canvas
        ref={canvasRef}
        className="pixelated block h-full w-full"
        aria-label="Mapa de Nivel Cero"
      />

      {/* Subtle atmospheric vignette & delicate scanlines (hidden in radiant Heaven) */}
      {phase !== 'HEAVEN' && (
        <>
          <div className="pointer-events-none fixed inset-0 z-10 bg-[radial-gradient(circle_at_50%_50%,rgba(0,0,0,0)_56%,rgba(8,7,4,0.52)_100%)]" />
          <div className="scanlines pointer-events-none fixed inset-0 z-10 opacity-35" />
        </>
      )}

      {/* TITLE SCREEN */}
      {phase === 'TITLE_MENU' && (
        <div
          className="shop-scroll fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-5 sm:p-10 lg:p-14 [@media(max-height:500px)]:p-4"
          style={{
            paddingTop: 'max(1rem, env(safe-area-inset-top))',
            paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(1.25rem, env(safe-area-inset-left))',
            paddingRight: 'max(1.25rem, env(safe-area-inset-right))',
          }}
        >
          {/* Scrim: bottom-up on portrait phones so survivor & pet shine above; left-right on desktop */}
          <div className="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(0deg,rgba(12,10,6,0.92)_0%,rgba(12,10,6,0.74)_48%,rgba(12,10,6,0.12)_100%)] sm:bg-[linear-gradient(90deg,rgba(12,10,6,0.88)_0%,rgba(12,10,6,0.68)_46%,rgba(12,10,6,0.18)_100%)]" />

          {/* Top utility row */}
          <div className="flex shrink-0 items-center justify-between gap-2">
            <p className="truncate text-xs text-[#cfc5a5] sm:text-sm">
              Supervivencia en los Backrooms
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleToggleControlMode}
                className="flex h-11 items-center gap-2 border border-[#4a4126] bg-[#16130c]/85 px-3 text-xs font-semibold text-[#e6dec1] transition-colors hover:border-[#e8cc61] sm:h-10"
                aria-label={
                  isTouchMode ? 'Cambiar a controles de PC' : 'Activar controles de celular'
                }
                aria-pressed={isTouchMode}
              >
                {isTouchMode ? (
                  <Smartphone className="h-4 w-4 text-[#e8cc61]" />
                ) : (
                  <Monitor className="h-4 w-4" />
                )}
                <span className="hidden whitespace-nowrap sm:inline">
                  {isTouchMode ? 'Modo celular' : 'Modo PC'}
                </span>
              </button>
              {canFullscreen && (
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="flex h-11 w-11 items-center justify-center border border-[#4a4126] bg-[#16130c]/85 text-[#e6dec1] transition-colors hover:border-[#e8cc61] sm:h-10 sm:w-10"
                  aria-label={
                    isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'
                  }
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleMute}
                className="flex h-11 items-center gap-2 border border-[#4a4126] bg-[#16130c]/85 px-3 text-xs font-semibold text-[#e6dec1] transition-colors hover:border-[#e8cc61] sm:h-10"
                aria-label={save.muted ? 'Activar sonido' : 'Silenciar sonido'}
              >
                {save.muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                <span className="hidden whitespace-nowrap sm:inline">
                  {save.muted ? 'Sin sonido' : 'Sonido'}
                </span>
              </button>
            </div>
          </div>

          {/* Primary focal anchor */}
          <div className="mt-auto max-w-xl pt-8 sm:my-auto sm:pt-0 [@media(max-height:500px)]:my-auto [@media(max-height:500px)]:pt-2">
            <h1 className="font-pixel text-5xl font-bold leading-none tracking-tight text-[#f7f0d6] sm:text-7xl [@media(max-height:500px)]:text-4xl">
              Nivel Cero
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#d4cbb0] sm:mt-4 sm:text-lg [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:text-xs">
              Explora un laberinto gigante, escapa de las entidades y usa los
              puntos que ganes al sobrevivir para desbloquear mejoras y skins.
            </p>

            {/* Actions */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3 [@media(max-height:500px)]:mt-4">
              <button
                type="button"
                onClick={handleStartGame}
                className="col-span-2 min-h-[48px] whitespace-nowrap bg-[#e8cc61] px-5 py-3 font-pixel text-lg font-bold text-[#141109] transition-colors hover:bg-[#f4dc7f] active:bg-[#f7e291] sm:col-span-1 sm:px-8"
              >
                Jugar
              </button>
              <button
                type="button"
                onClick={() => openShop('upgrades')}
                className="min-h-[48px] whitespace-nowrap border border-[#5c502c] bg-[#1a160d]/90 px-3 py-3 text-xs font-semibold text-[#f2ecd6] transition-colors hover:border-[#e8cc61] hover:bg-[#262013] active:bg-[#2e2717] sm:px-6 sm:text-sm"
              >
                Mejoras y skins
              </button>
              <button
                type="button"
                onClick={() => openShop('souls')}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 whitespace-nowrap border border-[#2f6e66] bg-[#111f1d]/90 px-3 py-3 text-xs font-semibold text-[#b8fff5] transition-colors hover:border-[#6ee7d8] hover:bg-[#172e2b] active:bg-[#1c3834] sm:px-5 sm:text-sm"
              >
                <SoulIconCanvas size={13} />
                <span>Tienda de almas</span>
              </button>
              <button
                type="button"
                onClick={openCodes}
                className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap border border-[#5c502c] bg-[#16130c]/90 px-4 py-2.5 text-xs font-semibold text-[#efe8ce] transition-colors hover:border-[#e8cc61] hover:bg-[#262013] active:bg-[#2e2717] sm:col-span-1 sm:min-h-[48px] sm:px-5 sm:text-sm"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#e8cc61]" />
                <span>Códigos</span>
              </button>
            </div>

            {/* Clean unboxed stats row */}
            <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#c7bd9d] tabular-nums sm:mt-7 sm:gap-x-3 sm:text-sm [@media(max-height:500px)]:mt-3">
              <span className="font-semibold text-[#e8cc61]">
                {formatPoints(save.points)} pts
              </span>
              <span aria-hidden="true" className="text-[#5e5332]">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#8ef7ea]">
                <SoulIconCanvas size={12} />
                {formatPoints(save.souls)} almas
              </span>
              <span aria-hidden="true" className="text-[#5e5332]">
                ·
              </span>
              <span>Mejor: {formatTime(save.bestTime)}</span>
              <span aria-hidden="true" className="text-[#5e5332]">
                ·
              </span>
              <span>Récord: {formatPoints(save.bestScore)} pts</span>
            </div>

            {save.divineBlessings.length > 0 && (
              <p className="mt-2 font-mono text-xs font-semibold text-[#fff0a6] tabular-nums">
                Bendiciones activas:{' '}
                {DIVINE_BLESSINGS.filter((b) => hasDivineBlessing(save, b.id))
                  .map((b) => b.shortLabel)
                  .join(' · ')}
              </p>
            )}

            {/* Equipped skin & pet quick indicator */}
            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#3b341e]/80 pt-4 sm:mt-6 sm:gap-5 sm:pt-5 [@media(max-height:500px)]:mt-3 [@media(max-height:500px)]:pt-2.5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center border border-[#423a22] bg-[#1b170e]/90 sm:h-12 sm:w-12">
                  <SkinPreviewCanvas skinId={save.equippedSkin} size={28} animate />
                </div>
                <div className="text-xs leading-snug text-[#bfb596]">
                  <p className="font-semibold text-[#efe8ce]">{equippedSkin.name}</p>
                  <p>Skin equipada</p>
                </div>
              </div>
              {equippedPets.map((pet) => {
                const isFire = pet.id === 'dinoFire';
                const isElectric = pet.id === 'dinoElectric';
                const isMage = pet.id === 'dinoMage';
                const isJojo = pet.id === 'dinoJojoPet';
                const isSanta = pet.id === 'dinoSanta';
                const isGod = pet.id === 'dinoGod';
                const isFloppa = pet.id === 'floppa';
                const isDragon = pet.id === 'enderDragon';
                const isStand = pet.id === 'starStand';
                return (
                  <div key={pet.id} className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-16 items-center justify-center border sm:h-12 ${
                        isGod
                          ? 'border-[#ffd84d] bg-[#241c09]/90'
                          : isSanta
                            ? 'border-[#dc2626] bg-[#240e10]/90'
                            : isFire
                            ? 'border-[#a8491d] bg-[#24130c]/90'
                            : isElectric
                              ? 'border-[#c7a828] bg-[#131d2e]/90'
                              : isMage
                                ? 'border-[#7c64e0] bg-[#16112b]/90'
                                : isJojo
                                  ? 'border-[#9333ea] bg-[#1a0d2e]/90'
                                  : isFloppa
                                    ? 'border-[#b5773c] bg-[#21150b]/90'
                                    : isDragon
                                      ? 'border-[#b83bd4] bg-[#1a0b24]/90'
                                      : isStand
                                        ? 'border-[#7f56d9] bg-[#1a112b]/90'
                                        : 'border-[#3a6275] bg-[#151d21]/90'
                      }`}
                    >
                      <PetPreviewCanvas
                        petId={pet.id}
                        width={isStand || isMage || isDragon || isJojo || isGod ? 62 : 48}
                        height={isStand || isMage || isDragon || isJojo || isGod ? 36 : isFloppa ? 32 : 28}
                        animate
                      />
                    </div>
                    <div
                      className={`text-xs leading-snug ${
                        isGod
                          ? 'text-[#ffe88a]'
                          : isSanta
                            ? 'text-[#fca5a5]'
                            : isFire
                              ? 'text-[#d9b29a]'
                              : isElectric
                                ? 'text-[#a6d9ed]'
                                : isMage
                                  ? 'text-[#c9b8ff]'
                                  : isJojo
                                    ? 'text-[#fde047]'
                                    : isFloppa
                                      ? 'text-[#e8c396]'
                                      : isDragon
                                        ? 'text-[#f0a3ff]'
                                        : isStand
                                          ? 'text-[#c8b2f5]'
                                          : 'text-[#b5c7cf]'
                      }`}
                    >
                      <p
                        className={`font-semibold ${
                          isGod
                            ? 'text-[#fff7cf]'
                            : isSanta
                              ? 'text-[#ffe4e6]'
                              : isFire
                                ? 'text-[#ffe6d4]'
                                : isElectric
                                  ? 'text-[#fff7bd]'
                                  : isMage
                                    ? 'text-[#f0eaff]'
                                    : isJojo
                                      ? 'text-[#f3e8ff]'
                                      : isFloppa
                                        ? 'text-[#fff0db]'
                                        : isDragon
                                          ? 'text-[#fce3ff]'
                                          : isStand
                                            ? 'text-[#f2e8ff]'
                                            : 'text-[#eaf8fd]'
                        }`}
                      >
                        {pet.name}
                      </p>
                      <p>
                        {isGod
                          ? 'Forma divina activa'
                          : isSanta
                            ? 'Navidad activa'
                            : isStand
                              ? 'Stand activo'
                              : isJojo
                                ? 'Stand aliado activo'
                                : isDragon
                                  ? 'Dragón activo'
                                  : 'Mascota activa'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom controls line */}
          <p className="mt-4 shrink-0 text-[11px] leading-snug text-[#aba183] sm:mt-0 sm:text-xs [@media(max-height:500px)]:hidden">
            {isTouchMode
              ? 'Joystick izquierdo para mover · Arrastra la pantalla o Disparar para apuntar · Toca Correr, Impulso y linterna'
              : `WASD o flechas para mover · Ratón para apuntar · Shift correr · Espacio impulsar · F linterna${formatWeaponHint(save.equippedWeapon, save.equippedSecondaryWeapon !== null, save.hasGoldenMachete, hasFireDinoSave, hasEnderDragonSave)}`}
          </p>
        </div>
      )}

      {/* ACTIVE HUD */}
      {(phase === 'PLAYING' || phase === 'PAUSED') && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
          {/* Subtle top contrast scrim */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[linear-gradient(180deg,rgba(10,9,5,0.82)_0%,rgba(10,9,5,0)_100%)] sm:h-32" />

          <div
            className="relative grid grid-cols-[1fr_auto_1fr] items-start gap-2 p-2.5 sm:flex sm:items-start sm:justify-between sm:gap-4 sm:p-5 [@media(max-height:480px)]:p-2"
            style={{
              paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
              paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
              paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
            }}
          >
            {/* Top-Left: Health & Stamina */}
            <div className="flex min-w-0 flex-col gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1">
                {hud.maxHp > 5 ? (
                  <div className="flex items-center gap-1 sm:hidden">
                    <HeartIconCanvas filled={hud.hp > 0} size={16} />
                    <span className="font-mono text-xs font-semibold text-[#f2ecd6] tabular-nums">
                      {hud.hp}/{hud.maxHp}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-0.5 sm:hidden" aria-hidden="true">
                    {Array.from({ length: hud.maxHp }).map((_, i) => (
                      <HeartIconCanvas key={i} filled={i < hud.hp} size={14} />
                    ))}
                  </div>
                )}
                <div className="hidden items-center gap-0.5 sm:flex" aria-hidden="true">
                  {Array.from({ length: hud.maxHp }).map((_, i) => (
                    <HeartIconCanvas key={i} filled={i < hud.hp} size={18} />
                  ))}
                </div>
                <span className="ml-0.5 hidden font-mono text-xs font-semibold text-[#f2ecd6] tabular-nums sm:inline">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div className="w-24 sm:w-40">
                <div className="h-2 w-full border border-[#4d4327] bg-[#14110a]/85">
                  <div
                    className={`h-full transition-colors ${
                      hud.boostRemaining > 0
                        ? 'bg-[#8be8b0]'
                        : staminaPct < 20
                          ? 'bg-[#d9624a]'
                          : 'bg-[#e8cc61]'
                    }`}
                    style={{ width: `${staminaPct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[#c7bd9d] tabular-nums sm:text-[11px]">
                  <span>{hud.boostRemaining > 0 ? 'Batería' : 'Energía'}</span>
                  <span className="hidden sm:inline">
                    {hud.dashReadyRatio >= 0.99
                      ? 'Impulso listo'
                      : `${Math.round(hud.dashReadyRatio * 100)}%`}
                  </span>
                </div>
              </div>

              {(hud.equippedWeapon ||
                hud.equippedSecondaryWeapon ||
                hud.hasGoldenMachete ||
                hasFireDinoHud) && (
                <p className="hidden font-mono text-[11px] text-[#e0d4a8] sm:block">
                  {hud.equippedWeapon && <span>{getWeaponDef(hud.equippedWeapon).name}</span>}
                  {hud.equippedWeapon && hud.equippedSecondaryWeapon && (
                    <span aria-hidden="true" className="mx-1.5 text-[#6e6138]">
                      ·
                    </span>
                  )}
                  {hud.equippedSecondaryWeapon && (
                    <span className="text-[#8de0f2]">
                      {getSecondaryWeaponDef(hud.equippedSecondaryWeapon).name}
                    </span>
                  )}
                  {(hud.equippedWeapon || hud.equippedSecondaryWeapon) && hud.hasGoldenMachete && (
                    <span aria-hidden="true" className="mx-1.5 text-[#6e6138]">
                      ·
                    </span>
                  )}
                  {hud.hasGoldenMachete && (
                    <span
                      className={
                        hud.macheteReady
                          ? hud.hasChristmasMachete
                            ? 'text-[#ff8585]'
                            : 'text-[#f5d256]'
                          : 'text-[#8c7b48]'
                      }
                    >
                      {hud.hasChristmasMachete ? 'Machete Navidad [R]' : 'Machete [R]'}
                    </span>
                  )}
                  {(hud.equippedWeapon || hud.equippedSecondaryWeapon || hud.hasGoldenMachete) &&
                    hasFireDinoHud && (
                      <span aria-hidden="true" className="mx-1.5 text-[#6e6138]">
                        ·
                      </span>
                    )}
                  {hasFireDinoHud && (
                    <span
                      className={
                        hud.petHeld ? 'font-semibold text-[#ffbe55]' : 'text-[#ff8f42]'
                      }
                    >
                      {hud.petHeld ? 'Lanzallamas [C soltar]' : 'Danuñor [C]'}
                    </span>
                  )}
                </p>
              )}

              {isTouchMode && phase === 'PLAYING' && hud.hasAltarWand && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleTriggerAltarWand}
                  disabled={!hud.altarWandReady}
                  className={`pointer-events-auto mt-1 inline-flex w-fit items-center gap-1.5 border px-2 py-1.5 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                    hud.altarWandReady
                      ? 'border-[#b89739] bg-[#1d170b]/92 text-[#ffe875] active:bg-[#2d2411]'
                      : 'border-[#403720] bg-[#14110a]/80 text-[#7d7357]'
                  }`}
                  aria-label={`Usar Varita del Altar, invoca ${hud.altarWandNextCount} zombies`}
                >
                  <AltarWandIconCanvas size={18} />
                  <span>×{formatPoints(hud.altarWandNextCount)}</span>
                  {hud.allyZombieCount > 0 && (
                    <span className="text-[10px] font-semibold text-[#7cf7b2]">
                      ({hud.allyZombieCount})
                    </span>
                  )}
                </button>
              )}

              {isTouchMode && phase === 'PLAYING' && hasEnderDragonHud && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      handlePlaceBlockHold(true);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      handlePlaceBlockHold(false);
                    }}
                    onPointerCancel={() => handlePlaceBlockHold(false)}
                    className="pointer-events-auto inline-flex touch-none select-none items-center gap-1.5 border border-[#b83bd4] bg-[#1a0b24]/92 px-2 py-1.5 font-mono text-[11px] font-bold text-[#fce3ff] active:bg-[#311345]"
                    aria-label="Colocar bloque de tierra"
                  >
                    <DirtBlockIconCanvas size={16} />
                    <span>Bloque</span>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      handleBreakBlockHold(true);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      handleBreakBlockHold(false);
                    }}
                    onPointerCancel={() => handleBreakBlockHold(false)}
                    className="pointer-events-auto inline-flex touch-none select-none items-center gap-1 border border-[#8f5e38] bg-[#1f140c]/92 px-2 py-1.5 font-mono text-[11px] font-bold text-[#f5d0ad] active:bg-[#362214]"
                    aria-label="Romper bloque de tierra"
                  >
                    <Pickaxe className="h-3.5 w-3.5 shrink-0" />
                    <span>Romper</span>
                  </button>
                </div>
              )}
            </div>

            {/* Top-Center: Survival Timer, Score, Souls & Multiplier */}
            <div className="flex flex-col items-center text-center">
              <div className="flex flex-col items-center gap-0.5 sm:flex-row sm:items-baseline sm:gap-3.5">
                <span className="font-pixel text-xl font-bold leading-none text-[#f7f0d6] tabular-nums sm:text-3xl">
                  {formatTime(hud.elapsed)}
                </span>
                <span aria-hidden="true" className="hidden text-[#6e6138] sm:inline">
                  ·
                </span>
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums sm:gap-3 sm:text-base">
                  <span className="font-semibold text-[#e8cc61]">
                    {formatPoints(hud.score)} pts
                    {hud.multiplier > 1 && (
                      <span className="ml-1 text-[10px] font-normal text-[#d9cfa8] sm:hidden">
                        ×{hud.multiplier.toLocaleString('es-ES', { maximumFractionDigits: 2 })}
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className="text-[#5e5332]">
                    ·
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-semibold text-[#8ef7ea]"
                    aria-label={`${hud.souls} almas`}
                  >
                    <SoulIconCanvas size={11} />
                    <span>{formatPoints(hud.souls)}</span>
                  </span>
                </div>
                {hud.multiplier > 1 && (
                  <>
                    <span aria-hidden="true" className="hidden text-[#6e6138] sm:inline">
                      ·
                    </span>
                    <span className="hidden font-mono text-xs text-[#d9cfa8] tabular-nums sm:inline">
                      ×{hud.multiplier.toLocaleString('es-ES', { maximumFractionDigits: 2 })}
                    </span>
                  </>
                )}
              </div>

              {hud.grabbedByGhost ? (
                <p className="animate-panel-in mt-1.5 max-w-[240px] font-sans text-[11px] font-semibold leading-tight text-[#9bf2ea] sm:mt-2 sm:max-w-none sm:text-sm">
                  {hud.equippedPets.includes('starStand')
                    ? isTouchMode
                      ? '¡Un Fantasma te lleva! · Toca Impulso o espera a Star Platinum'
                      : '¡Un Fantasma te lleva! · Espacio para soltarte (Star Platinum lo mata)'
                    : hud.equippedSecondaryWeapon !== null
                      ? isTouchMode
                        ? '¡Un Fantasma te lleva! · Toca Impulso o congélalo'
                        : '¡Un Fantasma te lleva! · Espacio o congélalo para soltarte'
                      : isTouchMode
                        ? '¡Un Fantasma te lleva! · Toca Impulso para soltarte'
                        : '¡Un Fantasma te lleva! · Pulsa Espacio para soltarte'}
                </p>
              ) : (
                hud.toastText && (
                  <p
                    key={hud.toastId}
                    className={`animate-panel-in mt-1.5 max-w-[210px] font-sans text-[11px] font-semibold leading-tight sm:mt-2 sm:max-w-none sm:text-sm ${
                      hud.toastTone === 'good'
                        ? 'text-[#f2dc78]'
                        : hud.toastTone === 'warn'
                          ? 'text-[#f08375]'
                          : 'text-[#e3dabf]'
                    }`}
                  >
                    {hud.toastText}
                  </p>
                )
              )}

              {hud.activeBoss && (() => {
                const { tone, frozen, hp, maxHp, name } = hud.activeBoss;
                const nameCls =
                  tone === 'angel' || tone === 'final' || tone === 'jojo' ? 'text-[#fff7cf]' : 'text-[#f5eed4]';
                const hpCls = frozen
                  ? 'text-[#8de0f2]'
                  : tone === 'angel' || tone === 'final'
                    ? 'text-[#ffe066]'
                    : tone === 'jojo'
                      ? 'text-[#c084fc]'
                      : tone === 'evil'
                        ? 'text-[#82e685]'
                        : tone === 'death'
                          ? 'text-[#c5a3ff]'
                          : 'text-[#f08375]';
                const frameCls = frozen
                  ? 'border-[#4a8d9c] bg-[#140d0c]/90'
                  : tone === 'angel'
                    ? 'border-[#c99e2e] bg-[#1c1608]/90'
                    : tone === 'jojo'
                      ? 'border-[#7c3aed] bg-[#1a0f2e]/90'
                      : tone === 'evil'
                        ? 'border-[#3d7a40] bg-[#0e190f]/90'
                        : tone === 'death'
                          ? 'border-[#6b46b8] bg-[#140e21]/90'
                          : tone === 'final'
                            ? 'border-[#d4a336] bg-[#1f0b12]/90'
                            : 'border-[#6b2d28] bg-[#140d0c]/90';
                const fillCls = frozen
                  ? 'bg-[#6ad8f0]'
                  : tone === 'angel'
                    ? 'bg-[linear-gradient(90deg,#ffd43b_0%,#fff6bd_55%,#86dfff_100%)]'
                    : tone === 'jojo'
                      ? 'bg-[linear-gradient(90deg,#7c3aed_0%,#c084fc_50%,#facc15_100%)]'
                      : tone === 'evil'
                        ? 'bg-[linear-gradient(90deg,#2e8b38_0%,#72e06a_70%,#ff4d4d_100%)]'
                        : tone === 'chaos'
                          ? 'bg-[linear-gradient(90deg,#a81828_0%,#ff4252_70%,#ff9ea6_100%)]'
                          : tone === 'death'
                            ? 'bg-[linear-gradient(90deg,#5b32b8_0%,#a78bfa_75%,#76b852_100%)]'
                            : tone === 'final'
                              ? 'bg-[linear-gradient(90deg,#991b33_0%,#ff3b5c_55%,#ffe066_100%)]'
                              : 'bg-[#d94136]';
                const fmtHp = (v: number) =>
                  Number.isInteger(v)
                    ? formatPoints(v)
                    : `${formatPoints(Math.floor(v))},${Math.round((v % 1) * 10)}`;
                const pct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
                return (
                  <div className="mt-1.5 w-44 sm:mt-2.5 sm:w-64">
                    <div className="flex items-baseline justify-between gap-2 font-mono text-[10px] tabular-nums sm:text-[11px]">
                      <span className={`truncate font-semibold ${nameCls}`}>
                        {name}
                        {frozen && <span className="ml-1 text-[#8de0f2]">· Hielo</span>}
                      </span>
                      <span className={`shrink-0 ${hpCls}`}>
                        {fmtHp(hp)}/{formatPoints(maxHp)}
                      </span>
                    </div>
                    <div className={`mt-1 h-2 w-full border ${frameCls}`}>
                      <div
                        className={`h-full transition-colors ${fillCls}`}
                        style={{ width: `${pct.toFixed(2)}%` }}
                      />
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Top-Right: Minimap (tap 5x quickly during play for secret safe on mobile) & Controls */}
            <div className="flex items-start justify-end gap-1.5 sm:gap-2.5">
              <div className="flex flex-col items-end">
                <canvas
                  ref={minimapRef}
                  width={112}
                  height={112}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (phase === 'PLAYING' && isTouchMode) {
                      engineRef.current?.triggerSecretTap();
                    }
                  }}
                  className="pointer-events-auto pixelated h-[64px] w-[64px] touch-none select-none border border-[#4f4528] bg-[#0e0c07]/90 sm:h-[120px] sm:w-[120px] [@media(max-height:480px)]:h-[72px] [@media(max-height:480px)]:w-[72px]"
                  aria-label="Minimapa explorado"
                />
                <span className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#ffe885] tabular-nums sm:text-[11px]">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 rotate-45 ${
                      hud.divineLightActive
                        ? 'bg-[#ffffff]'
                        : hud.angelBossActive
                          ? 'bg-[#86dfff]'
                          : 'bg-[#ffd84d]'
                    }`}
                  />
                  {hud.divineLightActive
                    ? 'Luz divina'
                    : hud.angelBossActive
                      ? 'Danuñor Ángel'
                      : `Tótems ${hud.totemsCollected}/${hud.totemsTotal}`}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#d2b3ff] tabular-nums sm:text-[11px]">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 rotate-45 border border-[#ffe066] ${
                      save.hasAltarWand ? 'bg-[#ffe066]' : 'bg-[#8b5cf6]'
                    }`}
                  />
                  Altar {save.defeatedAltarBosses.length}/{ALTAR_BOSS_ORDER.length}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#fecaca] tabular-nums sm:text-[11px]">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 border border-[#ffd84d] ${
                      save.hasChristmasMachete ? 'bg-[#22c55e]' : 'bg-[#dc2626]'
                    }`}
                  />
                  {hud.giftsCollected >= hud.giftsTotal
                    ? `Regalos ${hud.giftsCollected}/${hud.giftsTotal} ✓`
                    : `Regalos ${hud.giftsCollected}/${hud.giftsTotal}`}
                </span>
                <span className="mt-0.5 hidden text-[11px] text-[#c2b899] sm:inline [@media(max-height:480px)]:hidden">
                  {hud.sectorName}
                </span>
                <span className="hidden font-mono text-[10px] text-[#9c9274] tabular-nums sm:inline [@media(max-height:480px)]:hidden">
                  Mapa {hud.exploredPercent}%
                  {hud.beaconActive ? ' · Señal activa' : ''}
                </span>
              </div>

              <div className="pointer-events-auto flex flex-col gap-2">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handlePauseButtonTap}
                  className="flex h-11 w-11 items-center justify-center border border-[#4a4126] bg-[#16130c]/85 text-[#f2ecd6] transition-colors hover:border-[#e8cc61] active:bg-[#292316] sm:h-10 sm:w-10"
                  aria-label={phase === 'PAUSED' ? 'Reanudar partida (doble toque: Mod Menu)' : 'Pausar partida (doble toque: Mod Menu)'}
                >
                  <Pause className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleToggleMute}
                  className="hidden h-10 w-10 items-center justify-center border border-[#4a4126] bg-[#16130c]/85 text-[#f2ecd6] transition-colors hover:border-[#e8cc61] sm:flex"
                  aria-label={save.muted ? 'Activar sonido' : 'Silenciar sonido'}
                >
                  {save.muted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile compact sector label */}
          <div className="flex justify-center pb-4 sm:hidden">
            {!isTouchMode && (
              <span className="text-xs text-[#c2b899]">{hud.sectorName}</span>
            )}
          </div>

          {/* Brief initial desktop or touch controls hint */}
          {(showControlsHint || showTouchHint) && (
            <div className={`flex justify-center px-4 ${showTouchHint ? 'mb-40 [@media(max-height:480px)]:mb-28' : 'mb-6'}`}>
              <p className="border border-[#3d351f] bg-[#12100a]/80 px-3.5 py-2 text-center text-[11px] text-[#dfd6b8] sm:px-4 sm:text-xs">
                {showTouchHint
                  ? 'Arrastra a la izquierda para mover · Arrastra la pantalla o Disparar para apuntar'
                  : `WASD mover · Shift correr · Espacio impulsar · F linterna${formatWeaponHint(hud.equippedWeapon, hud.equippedSecondaryWeapon !== null, hud.hasGoldenMachete, hasFireDinoHud, hasEnderDragonHud)}`}
              </p>
            </div>
          )}
          {/* Contextual Altar interaction prompt */}
          {phase === 'PLAYING' && hud.nearAltar && !altarOpen && (
            <div
              className={`pointer-events-none fixed inset-x-0 flex justify-center px-4 ${
                isTouchMode
                  ? 'bottom-44 [@media(max-height:480px)]:bottom-28'
                  : 'bottom-20'
              }`}
            >
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={openAltar}
                className="pointer-events-auto animate-panel-in inline-flex min-h-[42px] items-center gap-2 border border-[#ffe066] bg-[#1a1326]/95 px-4 py-2 font-pixel text-sm font-bold text-[#fff6d1] shadow-lg transition-colors hover:bg-[#271d38] active:bg-[#322547]"
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rotate-45 border border-[#ffe066] bg-[#a78bfa]"
                />
                <span>{isTouchMode ? 'Abrir Altar' : '[G] Abrir Altar'}</span>
              </button>
            </div>
          )}

          {/* Desktop bottom-left special ability triggers (Varita del Altar & Dragón del End blocks) */}
          {!isTouchMode && phase === 'PLAYING' && (hud.hasAltarWand || hasEnderDragonHud) && (
            <div className="pointer-events-none fixed bottom-5 left-5 flex flex-col items-start gap-2">
              {hasEnderDragonHud && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      handlePlaceBlockHold(true);
                    }}
                    onPointerUp={() => handlePlaceBlockHold(false)}
                    onPointerLeave={() => handlePlaceBlockHold(false)}
                    onPointerCancel={() => handlePlaceBlockHold(false)}
                    className="pointer-events-auto inline-flex items-center gap-2 border border-[#b83bd4] bg-[#180a21]/92 px-2.5 py-2 text-left text-[#fce3ff] transition-colors hover:border-[#e879f9] hover:bg-[#261036] active:bg-[#331547]"
                    aria-label="Colocar bloque de tierra (tecla B)"
                  >
                    <DirtBlockIconCanvas size={22} />
                    <div className="leading-tight">
                      <p className="font-pixel text-xs font-bold">
                        Bloque{' '}
                        <span className="font-mono text-[10px] text-[#f07aff]">[B]</span>
                      </p>
                      <p className="font-mono text-[10px] text-[#d9b8e6] tabular-nums">
                        Sin cooldown{hud.dirtBlockCount > 0 ? ` · ${formatPoints(hud.dirtBlockCount)}` : ''}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      handleBreakBlockHold(true);
                    }}
                    onPointerUp={() => handleBreakBlockHold(false)}
                    onPointerLeave={() => handleBreakBlockHold(false)}
                    onPointerCancel={() => handleBreakBlockHold(false)}
                    className="pointer-events-auto inline-flex items-center gap-1.5 border border-[#8f5e38] bg-[#1c120b]/92 px-2.5 py-2 text-left text-[#f5d0ad] transition-colors hover:border-[#c98b59] hover:bg-[#2b1b10] active:bg-[#382315]"
                    aria-label="Romper bloque de tierra (tecla X)"
                  >
                    <Pickaxe className="h-4 w-4 shrink-0 text-[#d9a273]" />
                    <span className="font-pixel text-xs font-bold">
                      Romper <span className="font-mono text-[10px] text-[#d9a273]">[X]</span>
                    </span>
                  </button>
                </div>
              )}

              {hud.hasAltarWand && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleTriggerAltarWand}
                  disabled={!hud.altarWandReady}
                  className={`pointer-events-auto inline-flex items-center gap-2.5 border px-3 py-2 text-left transition-colors ${
                    hud.altarWandReady
                      ? 'border-[#b89739] bg-[#1a150a]/92 text-[#fff6d1] hover:border-[#ffe066] hover:bg-[#261f0e] active:bg-[#302711]'
                      : 'cursor-not-allowed border-[#403720] bg-[#14110a]/80 text-[#7d7357]'
                  }`}
                  aria-label={`Usar Varita del Altar, invoca ${hud.altarWandNextCount} zombies`}
                >
                  <AltarWandIconCanvas size={24} />
                  <div className="leading-tight">
                    <p className="font-pixel text-xs font-bold">
                      Varita · ×{formatPoints(hud.altarWandNextCount)}{' '}
                      <span className="font-mono text-[10px] text-[#ffe066]">[V]</span>
                    </p>
                    {hud.allyZombieCount > 0 && (
                      <p className="font-mono text-[10px] font-semibold text-[#7cf7b2] tabular-nums">
                        {hud.allyZombieCount} aliados
                      </p>
                    )}
                  </div>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TOUCH CONTROLS (Mobile / Tablet / Touch mode) */}
      {phase === 'PLAYING' && isTouchMode && (
        <TouchControls
          onMove={handleTouchMove}
          onAimAngle={handleTouchAimAngle}
          onAimPoint={handleTouchAimPoint}
          onSprintChange={handleTouchSprint}
          onDash={handleTouchDash}
          onToggleFlashlight={handleTouchFlashlight}
          flashlightOn={hud.flashlightOn}
          dashReady={hud.dashReadyRatio >= 0.99}
          hasPrimaryWeapon={hud.equippedWeapon !== null}
          hasIceRevolver={hud.equippedSecondaryWeapon !== null}
          hasGoldenMachete={hud.hasGoldenMachete}
          macheteReady={hud.macheteReady}
          hasFireDino={hasFireDinoHud}
          petHeld={hud.petHeld}
          isCyclops={save.equippedSkin === 'cyclops'}
          onFireChange={handleTouchFire}
          onIceFireChange={handleTouchIceFire}
          onMacheteThrow={handleTouchMacheteThrow}
          onToggleHoldPet={handleTouchToggleHoldPet}
          onLaserChange={handleTouchLaser}
          onAdjustLaserWidth={handleAdjustLaserWidth}
        />
      )}

      {/* HEAVEN SANCTUARY: DANUÑOR DIOS PERMANENT BLESSING CHOICE */}
      {phase === 'HEAVEN' && (() => {
        const allOwned = DIVINE_BLESSINGS.every((b) => hasDivineBlessing(save, b.id));
        return (
          <div
            className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="heaven-title"
          >
            {/* Bottom contrast gradient keeping Danuñor Dios unobstructed in the upper half */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-[linear-gradient(180deg,rgba(14,24,42,0)_0%,rgba(14,22,38,0.82)_32%,rgba(12,18,30,0.96)_100%)]" />

            <div
              className="shop-scroll pointer-events-auto relative mx-auto max-h-[54dvh] w-full max-w-4xl overflow-y-auto px-4 pb-5 pt-4 sm:max-h-[48dvh] sm:px-6 sm:pb-7"
              style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
            >
              <div className="text-center">
                <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#ffe885] uppercase">
                  El Cielo · Bendición permanente
                </p>
                <h2
                  id="heaven-title"
                  className="mt-1 font-pixel text-3xl font-bold text-[#fffdf2] sm:text-4xl"
                >
                  Danuñor Dios
                </h2>
                <p className="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-[#e6eef8] sm:text-sm">
                  {allOwned
                    ? 'Ya posees las tres bendiciones eternas. Acepta un tributo divino y vuelve al laberinto.'
                    : 'Has vencido al Danuñor Ángel. Elige una bendición para conservarla para siempre.'}
                </p>
              </div>

              {allOwned ? (
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() => handleClaimBlessing('tribute')}
                    className="min-h-[50px] border border-[#fff2a6] bg-[#f5cc42] px-6 py-3 font-pixel text-base font-bold text-[#141108] transition-colors hover:bg-[#ffe16b] sm:text-lg"
                  >
                    Recibir tributo divino (+{formatPoints(DIVINE_TRIBUTE.points)} pts · +
                    {formatPoints(DIVINE_TRIBUTE.souls)} almas)
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                  {DIVINE_BLESSINGS.map((blessing, idx) => {
                    const owned = hasDivineBlessing(save, blessing.id);
                    return (
                      <button
                        key={blessing.id}
                        type="button"
                        disabled={owned}
                        onClick={() => handleClaimBlessing(blessing.id)}
                        className={`flex flex-col justify-between border p-3.5 text-left transition-colors sm:p-4 ${
                          owned
                            ? 'cursor-default border-[#5a5034] bg-[#141a26]/80 opacity-65'
                            : 'border-[#d4a938] bg-[#141c2c]/92 hover:border-[#fff2a6] hover:bg-[#1c2840] active:bg-[#233252]'
                        }`}
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[#ffe066]">
                              Opción {idx + 1}
                            </span>
                            {owned && (
                              <span className="font-mono text-[10px] font-semibold text-[#9ae8ff]">
                                Permanente
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 font-pixel text-xl font-bold leading-tight text-[#fffdf2]">
                            {blessing.stat}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-[#9ae8ff]">
                            {blessing.title}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-[#d7e2f0]">
                            {blessing.description}
                          </p>
                        </div>

                        <span
                          className={`mt-3 block w-full py-2 text-center text-xs font-semibold ${
                            owned
                              ? 'border border-[#475166] bg-[#101621] text-[#a7b3c7]'
                              : 'bg-[#f5cc42] text-[#141108]'
                          }`}
                        >
                          {owned ? 'Ya obtenida · Permanente' : 'Elegir para siempre'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* PAUSE MODAL */}
      {phase === 'PAUSED' && !modMenuOpen && !altarOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
        >
          {/* Floating duplicate Pause button at the exact top-right spot so a quick second tap opens the Mod Menu */}
          <div
            className="pointer-events-auto fixed right-0 top-0 z-40 p-2.5 sm:p-5 [@media(max-height:480px)]:p-2"
            style={{
              paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
              paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
            }}
          >
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handlePauseButtonTap}
              className="flex h-11 w-11 items-center justify-center border border-[#e8cc61] bg-[#211d13]/95 text-[#f2ecd6] transition-colors hover:border-[#f4dc7f] active:bg-[#332c1b] sm:h-10 sm:w-10"
              aria-label="Reanudar partida (doble toque: Mod Menu)"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
          <div className="animate-panel-in shop-scroll max-h-[90dvh] w-full max-w-sm overflow-y-auto border border-[#4a4126] bg-[#17140d] p-5 text-[#f2ecd6] sm:p-6">
            <h2
              id="pause-title"
              className="font-pixel text-3xl font-bold text-[#f7f0d6]"
            >
              Pausa
            </h2>
            <p className="mt-1 font-mono text-xs text-[#bfb596] tabular-nums">
              {formatTime(hud.elapsed)} · {formatPoints(hud.score)} pts ·{' '}
              <span className="text-[#8ef7ea]">{formatPoints(hud.souls)} almas</span>
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:mt-6">
              <button
                type="button"
                onClick={handleResume}
                className="min-h-[46px] w-full bg-[#e8cc61] px-4 py-2.5 text-sm font-semibold text-[#141109] transition-colors hover:bg-[#f4dc7f]"
              >
                Reanudar
              </button>
              <button
                type="button"
                onClick={handleStartGame}
                className="min-h-[44px] w-full border border-[#4a4126] bg-[#211d13] px-4 py-2.5 text-sm font-semibold text-[#f2ecd6] transition-colors hover:border-[#e8cc61]"
              >
                Reiniciar
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="flex min-h-[44px] items-center justify-center gap-2 border border-[#3c3520] bg-[#1c1810] px-3 py-2 text-xs font-semibold text-[#e3dac0] transition-colors hover:border-[#e8cc61]"
                >
                  {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  <span>{save.muted ? 'Sin sonido' : 'Sonido'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleControlMode}
                  className="flex min-h-[44px] items-center justify-center gap-2 border border-[#3c3520] bg-[#1c1810] px-3 py-2 text-xs font-semibold text-[#e3dac0] transition-colors hover:border-[#e8cc61]"
                >
                  {isTouchMode ? (
                    <Smartphone className="h-4 w-4 text-[#e8cc61]" />
                  ) : (
                    <Monitor className="h-4 w-4" />
                  )}
                  <span>{isTouchMode ? 'Táctil' : 'Teclado'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="min-h-[44px] w-full border border-[#342e1b] bg-transparent px-4 py-2.5 text-sm font-semibold text-[#c7bd9d] transition-colors hover:border-[#5c502c] hover:text-[#f2ecd6]"
              >
                Guardar progreso y salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {phase === 'GAME_OVER' && summary && !shopOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gameover-title"
        >
          <div className="animate-panel-in shop-scroll max-h-[92dvh] w-full max-w-md overflow-y-auto border border-[#4f4426] bg-[#17140d] p-5 text-[#f2ecd6] sm:p-7">
            <h2
              id="gameover-title"
              className="font-pixel text-4xl font-bold text-[#f7f0d6]"
            >
              Atrapado
            </h2>
            <p className="mt-1 text-sm text-[#c7bd9d]">
              {summary.caughtBy
                ? `Te alcanzó: ${summary.caughtBy}`
                : 'Fin de la partida'}
              {(summary.isNewBestScore || summary.isNewBestTime) && (
                <span className="ml-2 font-semibold text-[#e8cc61]">
                  · Nuevo récord
                </span>
              )}
            </p>

            <dl className="mt-6 divide-y divide-[#2c2616] border-y border-[#2c2616] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#b8ae8f]">Tiempo sobrevivido</dt>
                <dd className="font-mono font-semibold text-[#f5eed4] tabular-nums">
                  {formatTime(summary.elapsed)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#b8ae8f]">Puntos ganados</dt>
                <dd className="font-mono font-semibold text-[#e8cc61] tabular-nums">
                  +{formatPoints(summary.score)} pts
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#b8ae8f]">Almas ganadas</dt>
                <dd className="inline-flex items-center gap-1 font-mono font-semibold text-[#8ef7ea] tabular-nums">
                  <SoulIconCanvas size={12} />+{formatPoints(summary.soulsEarned)} almas
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#b8ae8f]">Objetos recogidos</dt>
                <dd className="font-mono text-[#f2ecd6] tabular-nums">
                  {summary.pickupsCollected}
                </dd>
              </div>
              {(summary.entitiesEliminated > 0 ||
                save.unlockedWeapons.length > 0 ||
                save.unlockedSecondaryWeapons.length > 0 ||
                save.hasGoldenMachete ||
                save.unlockedPets.includes('dinoFire') ||
                save.unlockedPets.includes('dinoElectric') ||
                save.unlockedPets.includes('dinoMage') ||
                save.unlockedPets.includes('dinoJojoPet') ||
                save.unlockedPets.includes('dinoSanta') ||
                save.unlockedPets.includes('dinoGod') ||
                save.unlockedPets.includes('floppa') ||
                save.unlockedPets.includes('starStand')) && (
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#b8ae8f]">Entidades eliminadas</dt>
                  <dd className="font-mono text-[#f2ecd6] tabular-nums">
                    {summary.entitiesEliminated}
                  </dd>
                </div>
              )}
              {summary.megaEliminated > 0 && (
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[#b8ae8f]">Jefes derrotados</dt>
                  <dd className="font-mono font-semibold text-[#f08375] tabular-nums">
                    {summary.megaEliminated}
                    {!save.unlockedPets.includes('dinoMage') && (
                      <span className="ml-2 text-xs font-normal text-[#c9b8ff]">
                        (Misión {Math.min(save.bossesDefeated, MAGE_DINO_MISSION.targetBossKills)}/
                        {MAGE_DINO_MISSION.targetBossKills})
                      </span>
                    )}
                    {!save.unlockedPets.includes('dinoJojoPet') && (
                      <span className="ml-2 text-xs font-normal text-[#fde047]">
                        (JoJo {Math.min(save.jojoBossesDefeated, JOJO_DINO_MISSION.targetJojoKills)}/
                        {JOJO_DINO_MISSION.targetJojoKills})
                      </span>
                    )}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#b8ae8f]">Zonas descubiertas</dt>
                <dd className="font-mono text-[#f2ecd6] tabular-nums">
                  {summary.sectorsFound}/5
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-[#b8ae8f]">Saldo total</dt>
                <dd className="text-right font-mono font-semibold text-[#f5eed4] tabular-nums">
                  {formatPoints(save.points)} pts{' '}
                  <span aria-hidden="true" className="text-[#5e5332]">
                    ·
                  </span>{' '}
                  <span className="text-[#8ef7ea]">{formatPoints(save.souls)} almas</span>
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleStartGame}
                className="min-h-[44px] w-full whitespace-nowrap bg-[#e8cc61] px-4 py-2.5 font-pixel text-base font-bold text-[#141109] transition-colors hover:bg-[#f4dc7f]"
              >
                Jugar de nuevo
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => openShop('upgrades')}
                  className="min-h-[42px] whitespace-nowrap border border-[#5c502c] bg-[#211d13] px-3 py-2 text-xs font-semibold text-[#f2ecd6] transition-colors hover:border-[#e8cc61] sm:text-sm"
                >
                  Mejoras y skins
                </button>
                <button
                  type="button"
                  onClick={() => openShop('souls')}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap border border-[#2f6e66] bg-[#111f1d] px-3 py-2 text-xs font-semibold text-[#b8fff5] transition-colors hover:border-[#6ee7d8] sm:text-sm"
                >
                  <SoulIconCanvas size={12} />
                  <span>Tienda de almas</span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleReturnToTitle}
                className="min-h-[42px] w-full whitespace-nowrap border border-[#342e1b] bg-transparent px-3 py-2 text-sm font-semibold text-[#c7bd9d] transition-colors hover:border-[#5c502c] hover:text-[#f2ecd6]"
              >
                Menú principal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHOP MODAL (accessible from Title & Game Over) */}
      {shopOpen && (
        <ShopModal
          save={save}
          initialTab={shopInitialTab}
          onClose={() => setShopOpen(false)}
          onBuyUpgrade={handleBuyUpgrade}
          onSelectOrBuyPet={handleSelectOrBuyPet}
          onSelectOrBuyWeapon={handleSelectOrBuyWeapon}
          onSelectOrBuySecondaryWeapon={handleSelectOrBuySecondaryWeapon}
          onBuyGoldenMachete={handleBuyGoldenMachete}
          onBuyPetSlots={handleBuyPetSlots}
          onSelectOrBuySkin={handleSelectOrBuySkin}
        />
      )}

      {/* ADMIN CODES MODAL (accessible from Title menu) */}
      {codesOpen && (
        <CodesModal
          save={save}
          isTouchMode={isTouchMode}
          onClose={() => setCodesOpen(false)}
          onRedeem={handleRedeemCode}
        />
      )}

      {/* HIDDEN MOD MENU (press F2 twice) */}
      {modMenuOpen && (
        <ModMenuModal
          phase={phase}
          onClose={closeModMenu}
          onSpawn={handleSpawnModEntity}
          onStartAndKeepOpen={handleStartFromModMenu}
        />
      )}

      {/* ALTAR DE LOS DANUÑORS MODAL */}
      {altarOpen && (
        <AltarModal
          save={save}
          altarBossActive={hud.altarBossActive}
          isTouchMode={isTouchMode}
          onClose={closeAltar}
          onSummon={handleSummonAltarBoss}
        />
      )}
    </div>
  );
}
