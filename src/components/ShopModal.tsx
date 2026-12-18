import { useEffect, useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import {
  CHRISTMAS_MACHETE,
  DIVINE_BLESSINGS,
  DIVINE_DISCOUNT_PERCENT,
  ENTITIES,
  formatPoints,
  getDiscountedCost,
  getMaxEquippedPets,
  getUpgradeCost,
  GOLDEN_MACHETE,
  hasDivineBlessing,
  MAGE_DINO_MISSION,
  PET_SLOTS_UPGRADE,
  PETS,
  PRIMARY_WEAPONS,
  SECONDARY_WEAPONS,
  SKINS,
  SOUL_ENTITY_ORDER,
  UPGRADES,
} from '../game/catalog';
import type {
  PetId,
  PrimaryWeaponId,
  SaveData,
  SecondaryWeaponId,
  ShopTab,
  SkinId,
  UpgradeId,
} from '../game/types';
import {
  PetPreviewCanvas,
  SkinPreviewCanvas,
  SoulIconCanvas,
  UpgradeIconCanvas,
  WeaponIconCanvas,
} from './PixelSprite';

interface ShopModalProps {
  save: SaveData;
  initialTab?: ShopTab;
  onClose: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onSelectOrBuyPet: (id: PetId) => void;
  onSelectOrBuyWeapon: (id: PrimaryWeaponId) => void;
  onSelectOrBuySecondaryWeapon: (id: SecondaryWeaponId) => void;
  onBuyGoldenMachete: () => void;
  onBuyPetSlots: () => void;
  onSelectOrBuySkin: (id: SkinId) => void;
}

export function ShopModal({
  save,
  initialTab = 'upgrades',
  onClose,
  onBuyUpgrade,
  onSelectOrBuyPet,
  onSelectOrBuyWeapon,
  onSelectOrBuySecondaryWeapon,
  onBuyGoldenMachete,
  onBuyPetSlots,
  onSelectOrBuySkin,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [hoveredSkin, setHoveredSkin] = useState<SkinId | null>(null);
  const [hoveredPet, setHoveredPet] = useState<PetId | null>(null);
  const [hoveredPetSlots, setHoveredPetSlots] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const unlockedCount = save.unlockedSkins.length;
  const maxPetSlots = getMaxEquippedPets(save);
  const equippedPetCount = save.equippedPets.length;
  const hasDiscount = hasDivineBlessing(save, 'discount55');
  const petSlotsMax = save.petSlotsLevel >= PET_SLOTS_UPGRADE.maxLevel;
  const petSlotsBaseCost = petSlotsMax ? 0 : PET_SLOTS_UPGRADE.costs[save.petSlotsLevel];
  const petSlotsCost = getDiscountedCost(petSlotsBaseCost, save);
  const canAffordPetSlots = !petSlotsMax && save.souls >= petSlotsCost;
  const macheteBaseCost = GOLDEN_MACHETE.cost;
  const macheteCost = getDiscountedCost(macheteBaseCost, save);
  const canAffordMachete = save.souls >= macheteCost;
  const activeBlessings = DIVINE_BLESSINGS.filter((b) => hasDivineBlessing(save, b.id));

  const renderPrice = (baseCost: number, finalCost: number, unit: string) => (
    <span className="inline-flex items-baseline gap-1.5">
      {hasDiscount && baseCost > finalCost && (
        <span className="text-[0.82em] font-normal line-through opacity-60">
          {formatPoints(baseCost)}
        </span>
      )}
      <span>{unit ? `${formatPoints(finalCost)} ${unit}` : formatPoints(finalCost)}</span>
    </span>
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-title"
    >
      <div className="animate-panel-in flex h-[100dvh] w-full max-w-5xl flex-col border-0 bg-[#17140d] text-[#f2ecd6] shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:border sm:border-[#4a4126]">
        {/* Header */}
        <div
          className="flex items-center justify-between gap-3 border-b border-[#342e1b] px-4 py-3 sm:px-6 sm:py-4"
          style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        >
          <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
            <h2
              id="shop-title"
              className="font-pixel text-xl font-bold tracking-wide text-[#f5eed4] sm:text-3xl"
            >
              Tienda
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-xs tabular-nums sm:text-sm">
              <span className="text-[#e8cc61]">
                {formatPoints(save.points)} pts
              </span>
              <span aria-hidden="true" className="text-[#5e5332]">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8ef7ea]">
                <SoulIconCanvas size={13} />
                {formatPoints(save.souls)} almas
              </span>
              {activeBlessings.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#5e5332]">
                    ·
                  </span>
                  <span className="font-semibold text-[#fff0a6]">
                    {activeBlessings.map((b) => b.shortLabel).join(' · ')}
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#4a4126] bg-[#211d13] text-[#d9d0b4] transition-colors hover:border-[#e8cc61] hover:text-[#f5eed4] active:bg-[#2c2618]"
            aria-label="Cerrar tienda"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-[#2b2616] px-4 py-2.5 sm:px-6 sm:py-3">
          <div
            className="flex w-full border border-[#3c341e] bg-[#12100a] p-1 sm:inline-flex sm:w-auto"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upgrades'}
              onClick={() => setTab('upgrades')}
              className={`min-h-[42px] flex-1 whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[36px] sm:flex-none sm:px-4 sm:text-sm ${
                tab === 'upgrades'
                  ? 'bg-[#e8cc61] text-[#141109]'
                  : 'text-[#c2b899] hover:text-[#f2ecd6]'
              }`}
            >
              Mejoras
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'souls'}
              onClick={() => setTab('souls')}
              className={`min-h-[42px] flex-1 whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[36px] sm:flex-none sm:px-4 sm:text-sm ${
                tab === 'souls'
                  ? 'bg-[#6ee7d8] text-[#0c1d1b]'
                  : 'text-[#9ce8de] hover:text-[#dcfff9]'
              }`}
            >
              Almas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'skins'}
              onClick={() => setTab('skins')}
              className={`min-h-[42px] flex-1 whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[36px] sm:flex-none sm:px-4 sm:text-sm ${
                tab === 'skins'
                  ? 'bg-[#e8cc61] text-[#141109]'
                  : 'text-[#c2b899] hover:text-[#f2ecd6]'
              }`}
            >
              Skins ({unlockedCount}/{SKINS.length})
            </button>
          </div>

          <p className="hidden text-xs text-[#a39a7d] sm:block">
            {hasDiscount
              ? `Descuento divino −${DIVINE_DISCOUNT_PERCENT}% aplicado permanentemente en toda la tienda.`
              : 'El progreso se guarda automáticamente en este navegador.'}
          </p>
        </div>

        {/* Body */}
        <div
          className="shop-scroll flex-1 overflow-y-auto p-4 sm:p-6"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        >
          {tab === 'upgrades' ? (
            <div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {UPGRADES.map((upg) => {
                const level = save.upgrades[upg.id];
                const isInfinite = upg.maxLevel === null;
                const isMax = upg.maxLevel !== null && level >= upg.maxLevel;
                const baseCost = isMax ? 0 : getUpgradeCost(upg, level);
                const cost = getDiscountedCost(baseCost, save);
                const canAfford = !isMax && save.points >= cost;
                const isFeatured = Boolean(upg.featured);
                const buyVerb = upg.buyLabel ?? 'Mejorar';
                const maxText = upg.maxLabel ?? 'Nivel máximo';

                return (
                  <div
                    key={upg.id}
                    className={`flex flex-col justify-between border p-4 ${
                      isFeatured
                        ? isMax || canAfford
                          ? 'sm:col-span-2 lg:col-span-3 lg:flex-row lg:items-center lg:gap-8 border-[#6e5e2e] bg-[#231e12]'
                          : 'sm:col-span-2 lg:col-span-3 lg:flex-row lg:items-center lg:gap-8 border-[#473e23] bg-[#211c12]'
                        : 'border-[#352f1c] bg-[#1e1a11]'
                    }`}
                  >
                    <div className={isFeatured ? 'flex-1' : ''}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#302a19] bg-[#14110a]">
                            <UpgradeIconCanvas id={upg.id} size={24} />
                          </div>
                          <div>
                            <h3 className="font-pixel text-lg font-bold leading-tight text-[#f5eed4]">
                              {upg.name}
                            </h3>
                            <p className="mt-0.5 font-mono text-xs text-[#e0c768] tabular-nums">
                              {upg.statLabel(level)}
                            </p>
                          </div>
                        </div>

                        {!isFeatured && (
                          <span className="shrink-0 font-mono text-xs text-[#a89f82] tabular-nums">
                            {isInfinite
                              ? `Nv. ${formatPoints(level)} · ∞`
                              : `${level}/${upg.maxLevel}`}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-[#bfb596]">
                        {upg.description}
                      </p>

                      {/* Segmented level bar (cycles in 5-level tiers for infinite upgrades) */}
                      {!isFeatured && (
                        <div
                          className="mt-4 flex gap-1.5"
                          aria-label={
                            isInfinite
                              ? `Nivel ${level}, sin límite`
                              : `Nivel ${level} de ${upg.maxLevel}`
                          }
                        >
                          {isInfinite
                            ? Array.from({ length: 5 }).map((_, i) => {
                                const inTier = level % 5;
                                const hasTier = level >= 5;
                                return (
                                  <div
                                    key={i}
                                    className={`h-2 flex-1 ${
                                      i < inTier
                                        ? 'bg-[#e8cc61]'
                                        : hasTier
                                          ? 'bg-[#7d6c2f]'
                                          : 'bg-[#2c2718]'
                                    }`}
                                  />
                                );
                              })
                            : Array.from({ length: upg.maxLevel ?? 0 }).map((_, i) => (
                                <div
                                  key={i}
                                  className={`h-2 flex-1 ${
                                    i < level ? 'bg-[#e8cc61]' : 'bg-[#2c2718]'
                                  }`}
                                />
                              ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={() => onBuyUpgrade(upg.id)}
                      className={`min-h-[42px] whitespace-nowrap px-3 py-2 text-xs font-semibold tabular-nums transition-colors lg:text-sm ${
                        isFeatured ? 'mt-4 w-full shrink-0 lg:mt-0 lg:w-auto lg:min-w-[210px]' : 'mt-5 w-full'
                      } ${
                        isMax
                          ? 'cursor-default border border-[#524728] bg-[#17140d] text-[#d9c46c]'
                          : canAfford
                            ? 'bg-[#e8cc61] text-[#141109] hover:bg-[#f2da79]'
                            : 'cursor-not-allowed border border-[#352f1c] bg-[#17140d] text-[#857d64]'
                      }`}
                    >
                      {isMax ? (
                        maxText
                      ) : (
                        <>
                          {buyVerb} · {renderPrice(baseCost, cost, 'pts')}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
              </div>

              {/* Mascotas */}
              <div className="mt-7 border-t border-[#2d2717] pt-6">
                <div className="flex flex-col justify-between gap-3 border border-[#2a4542] bg-[#141d1c] p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <h3 className="font-pixel text-xl font-bold tracking-wide text-[#e2fffb] sm:text-2xl">
                        Mascotas
                      </h3>
                      {save.unlockedPets.length > 0 && (
                        <span className="font-mono text-xs text-[#8ef7ea] tabular-nums">
                          {equippedPetCount}/{maxPetSlots} activas
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#a9c7c2] sm:text-sm">
                      Ahora todas las mascotas se compran con almas o se desbloquean por misión en la Tienda de almas.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('souls')}
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-[#6ee7d8] px-4 py-2 text-xs font-semibold text-[#0b1c1a] transition-colors hover:bg-[#93f2e6] sm:text-sm"
                  >
                    <SoulIconCanvas size={14} />
                    <span>Ir a Tienda de almas</span>
                  </button>
                </div>
              </div>

              {/* Armamento */}
              <div className="mt-7 border-t border-[#2d2717] pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-pixel text-xl font-bold tracking-wide text-[#f5eed4] sm:text-2xl">
                    Armamento
                  </h3>
                  <p className="text-xs text-[#a89f82]">
                    Principales (equipa una), secundarias de hielo (equipa una) y arma terciaria en{' '}
                    <button
                      type="button"
                      onClick={() => setTab('souls')}
                      className="font-semibold text-[#8ef7ea] underline decoration-[#3c8f85] underline-offset-2 hover:text-[#c9fff7]"
                    >
                      Tienda de almas
                    </button>
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {PRIMARY_WEAPONS.filter((w) => !w.secret).map((weapon) => {
                    const unlocked = save.unlockedWeapons.includes(weapon.id);
                    const equipped = save.equippedWeapon === weapon.id;
                    const weaponCost = getDiscountedCost(weapon.cost, save);
                    const canAfford = save.points >= weaponCost;

                    return (
                      <div
                        key={weapon.id}
                        className={`flex flex-col justify-between border p-4 transition-colors ${
                          equipped
                            ? 'border-[#e8cc61] bg-[#241f13]'
                            : unlocked || canAfford
                              ? 'border-[#544827] bg-[#211c12]'
                              : 'border-[#352f1c] bg-[#1e1a11]'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-12 shrink-0 items-center justify-center border border-[#302a19] bg-[#14110a]">
                                <WeaponIconCanvas id={weapon.id} width={36} height={24} />
                              </div>
                              <div>
                                <h4 className="font-pixel text-lg font-bold leading-tight text-[#f5eed4]">
                                  {weapon.name}
                                </h4>
                                <p className="mt-0.5 font-mono text-xs text-[#e0c768] tabular-nums">
                                  {weapon.statsText}
                                </p>
                              </div>
                            </div>
                            {equipped && (
                              <span className="shrink-0 text-xs font-semibold text-[#e8cc61]">
                                Equipada
                              </span>
                            )}
                          </div>

                          <p className="mt-3 text-sm leading-relaxed text-[#bfb596]">
                            {weapon.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={equipped || (!unlocked && !canAfford)}
                          onClick={() => onSelectOrBuyWeapon(weapon.id)}
                          className={`mt-5 min-h-[42px] w-full whitespace-nowrap px-3 py-2 text-xs font-semibold tabular-nums transition-colors lg:text-sm ${
                            equipped
                              ? 'cursor-default border border-[#5c502c] bg-[#19160e] text-[#e8cc61]'
                              : unlocked
                                ? 'border border-[#5c502c] bg-[#2c2617] text-[#f5eed4] hover:border-[#e8cc61] hover:bg-[#38301c]'
                                : canAfford
                                  ? 'bg-[#e8cc61] text-[#141109] hover:bg-[#f2da79]'
                                  : 'cursor-not-allowed border border-[#352f1c] bg-[#17140d] text-[#857d64]'
                          }`}
                        >
                          {equipped
                            ? 'Equipada'
                            : unlocked
                              ? 'Equipar'
                              : (
                                  <>Comprar · {renderPrice(weapon.cost, weaponCost, 'pts')}</>
                                )}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Unlocked secret admin primary weapons (hidden until redeemed via code) */}
                {PRIMARY_WEAPONS.filter(
                  (w) => w.secret && save.unlockedWeapons.includes(w.id)
                ).map((weapon) => {
                  const equipped = save.equippedWeapon === weapon.id;
                  return (
                    <div
                      key={weapon.id}
                      className={`mt-4 flex flex-col justify-between gap-4 border p-4 transition-colors lg:flex-row lg:items-center lg:gap-8 ${
                        equipped
                          ? 'border-[#ff6ef2] bg-[#221126]'
                          : 'border-[#7c3f8a] bg-[#1a1020]'
                      }`}
                    >
                      <div className="flex flex-1 items-start gap-4">
                        <div className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden border border-[#8f4aa3] bg-[#120917]">
                          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,77,240,0.42)_0%,rgba(124,247,255,0.16)_48%,rgba(18,9,23,0.96)_84%)]" />
                          <div className="relative z-10">
                            <WeaponIconCanvas
                              id={weapon.id}
                              width={54}
                              height={36}
                            />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                            <h4 className="font-pixel text-xl font-bold leading-tight text-[#fff0ff]">
                              {weapon.name}
                            </h4>
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#ffe073]">
                              <KeyRound className="h-3 w-3 shrink-0" />
                              Secreta · Admin
                            </span>
                            {equipped && (
                              <span className="text-xs font-semibold text-[#ff9bf6]">
                                Equipada
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 font-mono text-xs text-[#7cf7ff] tabular-nums">
                            {weapon.statsText}
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-[#dfd0e6]">
                            {weapon.description}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => onSelectOrBuyWeapon(weapon.id)}
                        className={`min-h-[42px] w-full shrink-0 whitespace-nowrap px-5 py-2 text-xs font-semibold transition-colors lg:w-auto lg:min-w-[180px] lg:text-sm ${
                          equipped
                            ? 'cursor-default border border-[#8f4aa3] bg-[#140a1a] text-[#ff9bf6]'
                            : 'border border-[#b862cf] bg-[#361642] text-[#fff2ff] hover:border-[#ff8cf4] hover:bg-[#491e59]'
                        }`}
                      >
                        {equipped ? 'Equipada' : 'Equipar'}
                      </button>
                    </div>
                  );
                })}

                {/* Secondary ice weapons */}
                <div className="mt-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-pixel text-base font-bold tracking-wide text-[#c9f2fb] sm:text-lg">
                      Armas secundarias de hielo
                    </h4>
                    <p className="text-xs text-[#8db1ba]">
                      Equipa una junto a tu arma principal · Clic derecho o Q
                    </p>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {SECONDARY_WEAPONS.filter(
                      (weapon) => !weapon.secret || save.unlockedSecondaryWeapons.includes(weapon.id)
                    ).map((weapon) => {
                      const unlocked = save.unlockedSecondaryWeapons.includes(weapon.id);
                      const equipped = save.equippedSecondaryWeapon === weapon.id;
                      const isAdminSec = Boolean(weapon.adminOnly);
                      const secCost = getDiscountedCost(weapon.cost, save);
                      const canAfford = !isAdminSec && save.points >= secCost;
                      return (
                        <div
                          key={weapon.id}
                          className={`flex flex-col justify-between border p-4 transition-colors ${
                            equipped
                              ? isAdminSec
                                ? 'border-[#7cf7ff] bg-[#102530]'
                                : 'border-[#5eaec2] bg-[#162024]'
                              : unlocked || canAfford
                                ? isAdminSec
                                  ? 'border-[#38bdf8] bg-[#12202b]'
                                  : 'border-[#4b8594] bg-[#182022]'
                                : 'border-[#2f3d42] bg-[#191b18]'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`flex h-10 w-12 shrink-0 items-center justify-center border ${
                                    isAdminSec
                                      ? 'border-[#38bdf8] bg-[#0a1824]'
                                      : 'border-[#2c444d] bg-[#10171a]'
                                  }`}
                                >
                                  <WeaponIconCanvas id={weapon.id} width={36} height={24} />
                                </div>
                                <div>
                                  <h5
                                    className={`font-pixel text-lg font-bold leading-tight ${
                                      isAdminSec ? 'text-[#dffaff]' : 'text-[#e8f8fc]'
                                    }`}
                                  >
                                    {weapon.name}
                                  </h5>
                                  <p
                                    className={`mt-0.5 font-mono text-xs tabular-nums ${
                                      isAdminSec ? 'text-[#7cf7ff]' : 'text-[#8de0f2]'
                                    }`}
                                  >
                                    {isAdminSec ? 'Secreta · Admin' : 'Arma secundaria'} ·{' '}
                                    {weapon.statsText}
                                  </p>
                                </div>
                              </div>
                              {equipped && (
                                <span
                                  className={`shrink-0 text-xs font-semibold ${
                                    isAdminSec ? 'text-[#7cf7ff]' : 'text-[#8de0f2]'
                                  }`}
                                >
                                  Equipada
                                </span>
                              )}
                            </div>

                            <p className="mt-3 text-sm leading-relaxed text-[#bdd0d4]">
                              {weapon.description}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={equipped || (!unlocked && !canAfford)}
                            onClick={() => onSelectOrBuySecondaryWeapon(weapon.id)}
                            className={`mt-5 min-h-[42px] w-full whitespace-nowrap px-4 py-2 text-xs font-semibold tabular-nums transition-colors lg:text-sm ${
                              equipped
                                ? isAdminSec
                                  ? 'cursor-default border border-[#5ce1ff] bg-[#0c1d29] text-[#a5f3fc]'
                                  : 'cursor-default border border-[#497f8c] bg-[#121a1d] text-[#8de0f2]'
                                : unlocked
                                  ? isAdminSec
                                    ? 'border border-[#38bdf8] bg-[#142c3d] text-[#e8fbff] hover:border-[#7cf7ff] hover:bg-[#1c3d52]'
                                    : 'border border-[#497f8c] bg-[#19282e] text-[#e8f8fc] hover:border-[#8de0f2] hover:bg-[#22363e]'
                                  : canAfford
                                    ? 'bg-[#7cd4e8] text-[#0e171a] hover:bg-[#9ee2f2]'
                                    : 'cursor-not-allowed border border-[#2f3d42] bg-[#141717] text-[#7c8c8f]'
                            }`}
                          >
                            {equipped
                              ? 'Equipada'
                              : unlocked
                                ? 'Equipar'
                                : isAdminSec
                                  ? 'Bloqueada (código)'
                                  : (
                                      <>Comprar · {renderPrice(weapon.cost, secCost, 'pts')}</>
                                    )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : tab === 'souls' ? (
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 font-pixel text-xl font-bold tracking-wide text-[#e2fffb] sm:text-2xl">
                  <SoulIconCanvas size={18} />
                  <span>Tienda de almas</span>
                </h3>
                <p className="text-xs text-[#9dc4be]">
                  Derrota entidades para reunir almas según su dificultad
                </p>
              </div>

              {/* Featured tertiary weapon: Machete de oro / Machete de Navidad */}
              <div
                className={`mt-4 flex flex-col justify-between gap-5 border p-4 transition-colors sm:p-5 lg:flex-row lg:items-center lg:gap-7 ${
                  save.hasChristmasMachete
                    ? 'border-[#dc2626] bg-[#210f12]'
                    : save.hasGoldenMachete
                      ? 'border-[#e8be3a] bg-[#241e10]'
                      : canAffordMachete
                        ? 'border-[#54b8ab] bg-[#142220]'
                        : 'border-[#273d3a] bg-[#161c1b]'
                }`}
              >
                <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-start">
                  <div
                    className={`relative flex h-28 w-full shrink-0 items-center justify-center overflow-hidden border sm:h-32 sm:w-44 ${
                      save.hasChristmasMachete
                        ? 'border-[#16a34a] bg-[#140a0c]'
                        : 'border-[#52421c] bg-[#17130a]'
                    }`}
                  >
                    <div
                      className={`pointer-events-none absolute inset-0 ${
                        save.hasChristmasMachete
                          ? 'bg-[radial-gradient(circle_at_50%_55%,rgba(220,38,38,0.42)_0%,rgba(34,197,94,0.2)_48%,rgba(16,10,12,0.96)_84%)]'
                          : 'bg-[radial-gradient(circle_at_50%_55%,rgba(242,193,46,0.34)_0%,rgba(66,212,194,0.1)_48%,rgba(16,14,9,0.95)_82%)]'
                      }`}
                    />
                    <div className="relative z-10">
                      <WeaponIconCanvas
                        id={save.hasChristmasMachete ? 'christmasMachete' : 'goldenMachete'}
                        width={72}
                        height={48}
                      />
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <div>
                        <h4
                          className={`font-pixel text-2xl font-bold leading-tight ${
                            save.hasChristmasMachete ? 'text-[#ffe8e8]' : 'text-[#fff2bd]'
                          }`}
                        >
                          {save.hasChristmasMachete ? CHRISTMAS_MACHETE.name : GOLDEN_MACHETE.name}
                        </h4>
                        <p
                          className={`mt-0.5 font-mono text-xs tabular-nums ${
                            save.hasChristmasMachete ? 'text-[#86efac]' : 'text-[#8ef7ea]'
                          }`}
                        >
                          {save.hasChristmasMachete ? (
                            'Evolución navideña del Machete de oro · Desbloqueada'
                          ) : (
                            <>Arma terciaria · {renderPrice(macheteBaseCost, macheteCost, 'almas')}</>
                          )}
                        </p>
                      </div>
                      {(save.hasChristmasMachete || save.hasGoldenMachete) && (
                        <span
                          className={`shrink-0 text-xs font-semibold ${
                            save.hasChristmasMachete ? 'text-[#ffd84d]' : 'text-[#f2c94c]'
                          }`}
                        >
                          {save.hasChristmasMachete ? 'Evolucionado' : 'Equipado'}
                        </span>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#cfd6d0]">
                      {save.hasChristmasMachete
                        ? CHRISTMAS_MACHETE.description
                        : `${GOLDEN_MACHETE.description} Reúne 10 regalos navideños en el mapa para evolucionarlo al Machete de Navidad.`}
                    </p>

                    <div
                      className={`mt-3.5 space-y-1.5 border-t pt-3 text-xs leading-relaxed text-[#dfd8be] sm:text-sm ${
                        save.hasChristmasMachete ? 'border-[#4a1c22]' : 'border-[#363322]'
                      }`}
                    >
                      <p>
                        <span
                          className={`font-semibold ${
                            save.hasChristmasMachete ? 'text-[#ff8585]' : 'text-[#f5d256]'
                          }`}
                        >
                          1. Bumerán (tecla R o botón Machete):
                        </span>{' '}
                        {save.hasChristmasMachete
                          ? 'Lanzas el machete festivo a gran velocidad; atraviesa entidades causando 2,5 de daño de ida y 2,5 de vuelta mientras las congela.'
                          : 'Lanzas el machete girando en tu dirección; atraviesa entidades y vuelve a tu mano haciendo 1 de daño de ida y 1 de vuelta.'}
                      </p>
                      <p>
                        <span
                          className={`font-semibold ${
                            save.hasChristmasMachete ? 'text-[#86efac]' : 'text-[#f5d256]'
                          }`}
                        >
                          2. Ataque automático:
                        </span>{' '}
                        {save.hasChristmasMachete
                          ? 'Corta automáticamente en arco amplio causando 2,5 de daño, gran empuje y congelación de 2,2s (1,2s frena jefes).'
                          : 'Si una entidad se acerca mientras lo llevas en la mano, corta automáticamente en arco causando 1 de daño y empuje.'}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={save.hasGoldenMachete || save.hasChristmasMachete || !canAffordMachete}
                  onClick={onBuyGoldenMachete}
                  className={`min-h-[44px] w-full shrink-0 whitespace-nowrap px-5 py-2 text-sm font-semibold tabular-nums transition-colors lg:w-auto lg:min-w-[220px] ${
                    save.hasChristmasMachete
                      ? 'cursor-default border border-[#16a34a] bg-[#180b0e] text-[#ffd84d]'
                      : save.hasGoldenMachete
                        ? 'cursor-default border border-[#705a20] bg-[#1a160c] text-[#f2c94c]'
                        : canAffordMachete
                          ? 'bg-[#6ee7d8] text-[#0b1c1a] hover:bg-[#93f2e6]'
                          : 'cursor-not-allowed border border-[#293d3a] bg-[#121716] text-[#738a86]'
                  }`}
                >
                  {save.hasChristmasMachete ? (
                    'Evolución activa'
                  ) : save.hasGoldenMachete ? (
                    'Equipado'
                  ) : (
                    <>Comprar · {renderPrice(macheteBaseCost, macheteCost, 'almas')}</>
                  )}
                </button>
              </div>

              {/* Mejoras de almas */}
              <div className="mt-7 border-t border-[#223330] pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-pixel text-lg font-bold tracking-wide text-[#e2fffb] sm:text-xl">
                    Mejoras de almas
                  </h4>
                  <p className="text-xs text-[#91b3ad]">
                    Mejoras permanentes exclusivas de la tienda de almas
                  </p>
                </div>

                <div
                  onMouseEnter={() => setHoveredPetSlots(true)}
                  onMouseLeave={() => setHoveredPetSlots(false)}
                  className={`mt-4 flex flex-col justify-between gap-5 border p-4 transition-colors sm:p-5 lg:flex-row lg:items-center lg:gap-7 ${
                    petSlotsMax || canAffordPetSlots
                      ? 'border-[#54b8ab] bg-[#142220]'
                      : 'border-[#273d3a] bg-[#161c1b]'
                  }`}
                >
                  <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative flex h-24 w-full shrink-0 items-center justify-center overflow-hidden border border-[#2c5751] bg-[#0f1918] sm:h-28 sm:w-44">
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_58%,rgba(110,231,216,0.28)_0%,rgba(22,52,48,0.42)_48%,rgba(12,20,19,0.96)_84%)]" />
                      <div className="relative z-10 flex items-end -space-x-2">
                        <PetPreviewCanvas
                          petId="dinoPlush"
                          width={48}
                          height={28}
                          animate={hoveredPetSlots || canAffordPetSlots}
                        />
                        <PetPreviewCanvas
                          petId="dinoFire"
                          width={48}
                          height={28}
                          animate={hoveredPetSlots || canAffordPetSlots}
                        />
                      </div>
                    </div>

                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h5 className="font-pixel text-xl font-bold leading-tight text-[#e2fffb] sm:text-2xl">
                            {PET_SLOTS_UPGRADE.name}
                          </h5>
                          <p className="mt-0.5 font-mono text-xs text-[#8ef7ea] tabular-nums">
                            {PET_SLOTS_UPGRADE.statLabel(save.petSlotsLevel)}
                            {!petSlotsMax && ` → ${maxPetSlots + 1} mascotas`}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs text-[#91b3ad] tabular-nums">
                          {save.petSlotsLevel}/{PET_SLOTS_UPGRADE.maxLevel}
                        </span>
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-[#c6d6d3]">
                        {PET_SLOTS_UPGRADE.description}
                      </p>

                      <div
                        className="mt-3.5 flex gap-1.5"
                        aria-label={`Nivel ${save.petSlotsLevel} de ${PET_SLOTS_UPGRADE.maxLevel}`}
                      >
                        {Array.from({ length: PET_SLOTS_UPGRADE.maxLevel }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-2 flex-1 ${
                              i < save.petSlotsLevel ? 'bg-[#6ee7d8]' : 'bg-[#20302d]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={petSlotsMax || !canAffordPetSlots}
                    onClick={onBuyPetSlots}
                    className={`min-h-[44px] w-full shrink-0 whitespace-nowrap px-5 py-2 text-sm font-semibold tabular-nums transition-colors lg:w-auto lg:min-w-[220px] ${
                      petSlotsMax
                        ? 'cursor-default border border-[#3a7a72] bg-[#101c1a] text-[#8ef7ea]'
                        : canAffordPetSlots
                          ? 'bg-[#6ee7d8] text-[#0b1c1a] hover:bg-[#93f2e6]'
                          : 'cursor-not-allowed border border-[#293d3a] bg-[#121716] text-[#738a86]'
                    }`}
                  >
                    {petSlotsMax ? (
                      'Nivel máximo'
                    ) : (
                      <>Mejorar · {renderPrice(petSlotsBaseCost, petSlotsCost, 'almas')}</>
                    )}
                  </button>
                </div>
              </div>

              {/* Danuñor y variantes */}
              <div className="mt-7 border-t border-[#223330] pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <h4 className="font-pixel text-lg font-bold tracking-wide text-[#e2fffb] sm:text-xl">
                      Danuñor y variantes
                    </h4>
                    <span className="font-mono text-xs text-[#8ef7ea] tabular-nums">
                      {equippedPetCount}/{maxPetSlots} activas
                    </span>
                  </div>
                  <p className="text-xs text-[#91b3ad]">
                    Todas las mascotas se compran en almas o se ganan con misiones
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-4">
                  {PETS.filter(
                    (p) => p.group !== 'special' && (!p.secret || save.unlockedPets.includes(p.id))
                  ).map((pet) => {
                    const unlocked = save.unlockedPets.includes(pet.id);
                    const equipped = save.equippedPets.includes(pet.id);
                    const mission = pet.unlockMission;
                    const isJojoMission = mission?.kind === 'jojoKills';
                    const isGiftMission = mission?.kind === 'christmasGifts';
                    const missionTarget = mission?.target ?? MAGE_DINO_MISSION.targetBossKills;
                    const missionRaw = isGiftMission
                      ? unlocked
                        ? missionTarget
                        : 0
                      : isJojoMission
                        ? save.jojoBossesDefeated
                        : save.bossesDefeated;
                    const missionProgress = Math.min(missionRaw, missionTarget);
                    const missionPct = Math.round((missionProgress / Math.max(1, missionTarget)) * 100);
                    const petCost = getDiscountedCost(pet.cost, save);
                    const isAdminOnly = Boolean(pet.adminOnly);
                    const canAfford = !mission && !isAdminOnly && save.souls >= petCost;
                    const isHovered = hoveredPet === pet.id;
                    const isFire = pet.id === 'dinoFire';
                    const isElectric = pet.id === 'dinoElectric';
                    const isMage = pet.id === 'dinoMage';
                    const isJojo = pet.id === 'dinoJojoPet';
                    const isSanta = pet.id === 'dinoSanta';
                    const isGod = pet.id === 'dinoGod';

                    const cardClass = equipped
                      ? isGod
                        ? 'border-[#ffd84d] bg-[#241c09]'
                        : isSanta
                          ? 'border-[#dc2626] bg-[#240e10]'
                          : isFire
                            ? 'border-[#ff7b1a] bg-[#26140c]'
                            : isElectric
                              ? 'border-[#ffe03d] bg-[#141d2c]'
                              : isMage
                                ? 'border-[#8f75f5] bg-[#17122b]'
                                : isJojo
                                  ? 'border-[#a855f7] bg-[#1c0f30]'
                                  : 'border-[#68c2e6] bg-[#132026]'
                      : unlocked || canAfford
                        ? isGod
                          ? 'border-[#d4a72c] bg-[#1c1608]'
                          : isSanta
                            ? 'border-[#16a34a] bg-[#1b0e10]'
                            : 'border-[#54b8ab] bg-[#142220]'
                        : isSanta
                          ? 'border-[#7f1d1d] bg-[#190e10]'
                          : isMage
                            ? 'border-[#3d3466] bg-[#151321]'
                            : isJojo
                              ? 'border-[#581c87] bg-[#160f24]'
                              : 'border-[#273d3a] bg-[#161c1b]';

                    const stageClass = isGod
                      ? 'border-[#8a6b19] bg-[#171206]'
                      : isSanta
                        ? 'border-[#991b1b] bg-[#170c0e]'
                        : isFire
                          ? 'border-[#5e2a14] bg-[#170e09]'
                          : isElectric
                            ? 'border-[#3d5b8a] bg-[#0c1424]'
                            : isMage
                              ? 'border-[#4a3b8c] bg-[#100d1f]'
                              : isJojo
                                ? 'border-[#6b21a8] bg-[#120a21]'
                                : 'border-[#2d4f5e] bg-[#10191d]';

                    const stageGlow = isGod
                      ? 'bg-[radial-gradient(circle_at_50%_52%,rgba(255,224,102,0.52)_0%,rgba(217,155,30,0.22)_46%,rgba(18,14,5,0.96)_84%)]'
                      : isSanta
                        ? 'bg-[radial-gradient(circle_at_50%_54%,rgba(220,38,38,0.46)_0%,rgba(22,163,74,0.22)_48%,rgba(18,10,12,0.96)_84%)]'
                        : isFire
                          ? 'bg-[radial-gradient(circle_at_50%_58%,rgba(255,112,26,0.42)_0%,rgba(209,46,18,0.18)_46%,rgba(18,11,8,0.96)_82%)]'
                          : isElectric
                            ? 'bg-[radial-gradient(circle_at_50%_58%,rgba(255,224,61,0.40)_0%,rgba(0,212,255,0.22)_46%,rgba(12,20,36,0.96)_82%)]'
                            : isMage
                              ? 'bg-[radial-gradient(circle_at_50%_52%,rgba(143,117,245,0.44)_0%,rgba(124,247,255,0.16)_46%,rgba(16,13,31,0.96)_82%)]'
                              : isJojo
                                ? 'bg-[radial-gradient(circle_at_50%_52%,rgba(168,85,247,0.46)_0%,rgba(250,204,21,0.22)_46%,rgba(18,10,33,0.96)_82%)]'
                                : 'bg-[radial-gradient(circle_at_50%_60%,rgba(104,194,230,0.34)_0%,rgba(34,74,92,0.18)_48%,rgba(16,25,29,0.96)_82%)]';

                    const titleClass = isGod
                      ? 'text-[#fff7cf]'
                      : isSanta
                        ? 'text-[#ffe4e6]'
                        : isFire
                          ? 'text-[#ffe6d0]'
                          : isElectric
                            ? 'text-[#fff7bd]'
                            : isMage
                              ? 'text-[#ede6ff]'
                              : isJojo
                                ? 'text-[#f3e8ff]'
                                : 'text-[#eaf8fd]';

                    const activeBadgeClass = isGod
                      ? 'text-[#ffe066]'
                      : isSanta
                        ? 'text-[#86efac]'
                        : isFire
                          ? 'text-[#ff9f43]'
                          : isElectric
                            ? 'text-[#ffe03d]'
                            : isMage
                              ? 'text-[#c9b8ff]'
                              : isJojo
                                ? 'text-[#fde047]'
                                : 'text-[#8cd8f5]';

                    const bonusClass = isGod
                      ? 'text-[#ffe88a]'
                      : isSanta
                        ? 'text-[#ffd84d]'
                        : isFire
                          ? 'text-[#ffd28a]'
                          : isElectric
                            ? 'text-[#8eeeff]'
                            : isMage
                              ? 'text-[#ffe28a]'
                              : isJojo
                                ? 'text-[#fde047]'
                                : 'text-[#9ae2fb]';

                    const bonusDotClass = isGod
                      ? 'text-[#8a6b19]'
                      : isSanta
                        ? 'text-[#7f1d1d]'
                        : isFire
                          ? 'text-[#784628]'
                          : isElectric
                            ? 'text-[#3f5f85]'
                            : isMage
                              ? 'text-[#5b4d94]'
                              : isJojo
                                ? 'text-[#6b21a8]'
                                : 'text-[#446b7a]';

                    const abilityBorderClass = isGod
                      ? 'border-[#5c4610]'
                      : isSanta
                        ? 'border-[#7f1d1d]'
                        : isFire
                          ? 'border-[#472515]'
                          : isElectric
                            ? 'border-[#293f63]'
                            : isJojo
                              ? 'border-[#4c1d95]'
                              : 'border-[#332963]';
                    const abilityTitleClass = isGod
                      ? 'text-[#ffd84d]'
                      : isSanta
                        ? 'text-[#86efac]'
                        : isFire
                          ? 'text-[#ffad4d]'
                          : isElectric
                            ? 'text-[#ffe85c]'
                            : isJojo
                              ? 'text-[#fde047]'
                              : 'text-[#8ceeff]';

                    const btnClass = equipped
                      ? isGod
                        ? 'border border-[#b88f24] bg-[#171206] text-[#ffe88a] hover:border-[#ffd84d] hover:bg-[#29200a]'
                        : isSanta
                          ? 'border border-[#dc2626] bg-[#1a0b0d] text-[#fecaca] hover:border-[#ef4444] hover:bg-[#2e1014]'
                          : isFire
                            ? 'border border-[#9c451c] bg-[#1a0e08] text-[#ffad5c] hover:border-[#ff8c38] hover:bg-[#29150c]'
                            : isElectric
                              ? 'border border-[#b89b24] bg-[#101826] text-[#ffe866] hover:border-[#ffe03d] hover:bg-[#19263b]'
                              : isMage
                                ? 'border border-[#6a54c7] bg-[#120d24] text-[#d2c2ff] hover:border-[#9e87ff] hover:bg-[#1e153b]'
                                : isJojo
                                  ? 'border border-[#9333ea] bg-[#160b29] text-[#fde047] hover:border-[#c084fc] hover:bg-[#231240]'
                                  : 'border border-[#4a839c] bg-[#10191f] text-[#9ae2fb] hover:border-[#8cd8f5] hover:bg-[#182830]'
                      : unlocked
                        ? isGod
                          ? 'border border-[#d4a72c] bg-[#362809] text-[#fff6c7] hover:border-[#ffd84d] hover:bg-[#47350c]'
                          : isSanta
                            ? 'border border-[#16a34a] bg-[#14301f] text-[#dcfce7] hover:border-[#22c55e] hover:bg-[#1b4029]'
                            : isFire
                              ? 'border border-[#a84d20] bg-[#36180c] text-[#ffe8d4] hover:border-[#ff8c38] hover:bg-[#471f0f]'
                              : isElectric
                                ? 'border border-[#c7a828] bg-[#1f2e47] text-[#fff8c7] hover:border-[#ffe03d] hover:bg-[#283c5c]'
                                : isMage
                                  ? 'border border-[#765ed6] bg-[#261b52] text-[#f2ecff] hover:border-[#a28bff] hover:bg-[#32246b]'
                                  : isJojo
                                    ? 'border border-[#a855f7] bg-[#2e1065] text-[#fef08a] hover:border-[#facc15] hover:bg-[#3b0764]'
                                    : 'border border-[#4a839c] bg-[#1b303b] text-[#eaf8fd] hover:border-[#8cd8f5] hover:bg-[#24404f]'
                        : canAfford
                          ? 'bg-[#6ee7d8] text-[#0b1c1a] hover:bg-[#93f2e6]'
                          : isSanta
                            ? 'cursor-not-allowed border border-[#7f1d1d] bg-[#1a0d0f] text-[#fca5a5]'
                            : isMage || isJojo
                              ? 'cursor-not-allowed border border-[#3d3466] bg-[#12101c] text-[#9f94c9]'
                              : 'cursor-not-allowed border border-[#293d3a] bg-[#121716] text-[#738a86]';

                    return (
                      <div
                        key={pet.id}
                        onMouseEnter={() => setHoveredPet(pet.id)}
                        onMouseLeave={() => setHoveredPet(null)}
                        className={`flex flex-col justify-between gap-5 border p-4 transition-colors sm:p-5 lg:flex-row lg:items-center lg:gap-7 ${cardClass}`}
                      >
                        <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-start">
                          <div
                            className={`relative flex h-28 w-full shrink-0 items-center justify-center overflow-hidden border sm:h-32 sm:w-44 ${stageClass}`}
                          >
                            <div className={`pointer-events-none absolute inset-0 ${stageGlow}`} />
                            <PetPreviewCanvas
                              petId={pet.id}
                              width={isMage || isJojo || isGod ? 116 : 96}
                              height={isMage || isJojo || isGod ? 68 : 56}
                              animate={equipped || isHovered}
                              className="relative z-10"
                            />
                          </div>

                          <div className="flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                              <div>
                                <h5 className={`font-pixel text-2xl font-bold leading-tight ${titleClass}`}>
                                  {pet.name}
                                </h5>
                                <p className="mt-0.5 font-mono text-xs text-[#8ef7ea] tabular-nums">
                                  {isGod ? (
                                    <span className="text-[#ffe28a]">
                                      Secreta · Código DAGOD
                                    </span>
                                  ) : mission ? (
                                    <span className={unlocked ? 'text-[#ffe28a]' : 'text-[#c9b8ff]'}>
                                      {unlocked
                                        ? 'Variante de Danuñor · Misión completada'
                                        : `Misión · ${mission.label}`}
                                    </span>
                                  ) : (
                                    <>
                                      {isFire || isElectric
                                        ? 'Variante de Danuñor'
                                        : 'Mascota de almas'}{' '}
                                      · {renderPrice(pet.cost, petCost, 'almas')}
                                    </>
                                  )}
                                </p>
                              </div>
                              {equipped && (
                                <span className={`shrink-0 text-xs font-semibold ${activeBadgeClass}`}>
                                  Activa
                                </span>
                              )}
                            </div>

                            <p className="mt-2.5 text-sm leading-relaxed text-[#cfd6d6]">
                              {pet.description}
                            </p>

                            {mission && !unlocked && (
                              <div className={`mt-3 border p-2.5 ${isJojoMission ? 'border-[#581c87] bg-[#130a24]' : 'border-[#3a3066] bg-[#100d1c]'}`}>
                                <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                                  <span className="font-semibold text-[#ffe28a]">
                                    Progreso de la misión
                                  </span>
                                  <span className={isJojoMission ? 'text-[#fde047]' : 'text-[#d7ccff]'}>
                                    {isGiftMission
                                      ? '10 regalos'
                                      : `${missionProgress}/${missionTarget} ${isJojoMission ? "JoJo's" : 'jefes'}`}
                                  </span>
                                </div>
                                <div
                                  className={`mt-1.5 h-2 w-full ${isGiftMission ? 'bg-[#3b1214]' : isJojoMission ? 'bg-[#2e1065]' : 'bg-[#211b3b]'}`}
                                  role="progressbar"
                                  aria-valuenow={missionProgress}
                                  aria-valuemin={0}
                                  aria-valuemax={missionTarget}
                                  aria-label={`Progreso de la misión de ${pet.name}`}
                                >
                                  <div
                                    className={`h-full transition-[width] duration-300 ${isGiftMission ? 'bg-[#dc2626]' : isJojoMission ? 'bg-[#a855f7]' : 'bg-[#9b82ff]'}`}
                                    style={{ width: `${missionPct}%` }}
                                  />
                                </div>
                                <p className={`mt-1.5 text-[11px] ${isGiftMission ? 'text-[#fecaca]' : isJojoMission ? 'text-[#d8b4fe]' : 'text-[#a99fd1]'}`}>
                                  {isGiftMission
                                    ? 'Reúne los 10 regalos navideños en una misma partida para desbloquearlo junto al Machete de Navidad.'
                                    : isJojoMission
                                      ? "Cuenta cada Danuñor de JoJo's derrotado entre todas tus partidas."
                                      : 'Cuenta tanto Mega Entidades como Danuñor Ángel entre todas tus partidas.'}
                                </p>
                              </div>
                            )}

                            <p className={`mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tabular-nums ${bonusClass}`}>
                              {pet.bonuses.map((bonus, idx) => (
                                <span key={bonus} className="inline-flex items-center gap-2">
                                  {idx > 0 && (
                                    <span aria-hidden="true" className={bonusDotClass}>
                                      ·
                                    </span>
                                  )}
                                  <span>{bonus}</span>
                                </span>
                              ))}
                            </p>

                            {pet.abilities && pet.abilities.length > 0 && (
                              <div className={`mt-3.5 space-y-1.5 border-t pt-3 text-xs leading-relaxed text-[#e2dfed] sm:text-sm ${abilityBorderClass}`}>
                                {pet.abilities.map((ab) => (
                                  <p key={ab.title}>
                                    <span className={`font-semibold ${abilityTitleClass}`}>
                                      {ab.title}:
                                    </span>{' '}
                                    {ab.detail}
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!unlocked && !canAfford}
                          onClick={() => onSelectOrBuyPet(pet.id)}
                          className={`min-h-[44px] w-full shrink-0 whitespace-nowrap px-5 py-2 text-sm font-semibold tabular-nums transition-colors lg:w-auto lg:min-w-[220px] ${btnClass}`}
                        >
                          {equipped ? (
                            'Desactivar'
                          ) : unlocked ? (
                            equippedPetCount >= maxPetSlots && maxPetSlots > 1 ? (
                              'Reemplazar'
                            ) : (
                              'Equipar'
                            )
                          ) : mission ? (
                            isGiftMission
                              ? '10 regalos en el mapa'
                              : `Misión · ${missionProgress}/${missionTarget} ${isJojoMission ? "JoJo's" : 'jefes'}`
                          ) : isAdminOnly ? (
                            'Bloqueada (código)'
                          ) : (
                            <>Comprar · {renderPrice(pet.cost, petCost, 'almas')}</>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mascotas especiales (e.g. Star Platinum Stand) */}
              <div className="mt-7 border-t border-[#223330] pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <h4 className="font-pixel text-lg font-bold tracking-wide text-[#e2fffb] sm:text-xl">
                      Mascotas especiales
                    </h4>
                    <span className="font-mono text-xs text-[#c8b2f5] tabular-nums">
                      {equippedPetCount}/{maxPetSlots} activas
                    </span>
                  </div>
                  <p className="text-xs text-[#91b3ad]">
                    Mascotas únicas con poderes y habilidades propias
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-4">
                  {PETS.filter((p) => p.currency === 'souls' && p.group === 'special').map((pet) => {
                    const unlocked = save.unlockedPets.includes(pet.id);
                    const equipped = save.equippedPets.includes(pet.id);
                    const isAdminOnly = Boolean(pet.adminOnly);
                    const isFloppa = pet.id === 'floppa';
                    const isDragon = pet.id === 'enderDragon';
                    const isV1 = pet.id === 'miniV1';
                    const petCost = getDiscountedCost(pet.cost, save);
                    const canAfford = !isAdminOnly && save.souls >= petCost;
                    const isHovered = hoveredPet === pet.id;

                    return (
                      <div
                        key={pet.id}
                        onMouseEnter={() => setHoveredPet(pet.id)}
                        onMouseLeave={() => setHoveredPet(null)}
                        className={`flex flex-col justify-between gap-5 border p-4 transition-colors sm:p-5 lg:flex-row lg:items-center lg:gap-7 ${
                          equipped
                            ? isFloppa
                              ? 'border-[#e09a58] bg-[#24170c]'
                              : isDragon
                                ? 'border-[#d946ef] bg-[#1c0f24]'
                                : isV1
                                  ? 'border-[#38bdf8] bg-[#0c192c]'
                                  : 'border-[#9d6af2] bg-[#1b112c]'
                            : unlocked || canAfford
                              ? 'border-[#54b8ab] bg-[#142220]'
                              : isAdminOnly
                                ? 'border-[#3d2f52] bg-[#16121d]'
                                : isFloppa
                                  ? 'border-[#4a321e] bg-[#1a140e]'
                                  : isDragon
                                    ? 'border-[#4b2357] bg-[#150d1a]'
                                    : isV1
                                      ? 'border-[#1e3a8a] bg-[#09101d]'
                                      : 'border-[#273d3a] bg-[#161c1b]'
                        }`}
                      >
                        <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-start">
                          <div
                            className={`relative flex h-28 w-full shrink-0 items-center justify-center overflow-hidden border sm:h-32 sm:w-44 ${
                              isFloppa
                                ? 'border-[#6b4423] bg-[#170f08]'
                                : isDragon
                                  ? 'border-[#7a2a8f] bg-[#0e0814]'
                                  : isV1
                                    ? 'border-[#2563eb] bg-[#070b14]'
                                    : 'border-[#4a2e80] bg-[#110a1c]'
                            }`}
                          >
                            <div
                              className={`pointer-events-none absolute inset-0 ${
                                isFloppa
                                  ? 'bg-[radial-gradient(circle_at_50%_58%,rgba(232,169,106,0.42)_0%,rgba(148,88,40,0.18)_46%,rgba(20,13,7,0.96)_82%)]'
                                  : isDragon
                                    ? 'bg-[radial-gradient(circle_at_50%_52%,rgba(217,70,239,0.44)_0%,rgba(134,96,67,0.18)_48%,rgba(12,7,18,0.96)_84%)]'
                                    : isV1
                                      ? 'bg-[radial-gradient(circle_at_50%_52%,rgba(56,189,248,0.44)_0%,rgba(250,204,21,0.22)_48%,rgba(7,11,20,0.96)_84%)]'
                                      : 'bg-[radial-gradient(circle_at_50%_54%,rgba(157,106,242,0.46)_0%,rgba(124,247,255,0.16)_44%,rgba(17,10,28,0.96)_82%)]'
                              }`}
                            />
                            <PetPreviewCanvas
                              petId={pet.id}
                              width={isDragon ? 136 : isFloppa ? 124 : 120}
                              height={isDragon ? 78 : 70}
                              animate={equipped || isHovered}
                              className="relative z-10"
                            />
                          </div>

                          <div className="flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                              <div>
                                <h5
                                  className={`font-pixel text-2xl font-bold leading-tight ${
                                    isFloppa
                                      ? 'text-[#fff0db]'
                                      : isDragon
                                        ? 'text-[#fce3ff]'
                                        : isV1
                                          ? 'text-[#e0f2fe]'
                                          : 'text-[#f0e6ff]'
                                  }`}
                                >
                                  {pet.name}
                                </h5>
                                <p
                                  className={`mt-0.5 font-mono text-xs tabular-nums ${
                                    isAdminOnly ? 'text-[#e8cc61]' : 'text-[#8ef7ea]'
                                  }`}
                                >
                                  {isFloppa
                                    ? 'Raise a Floppa'
                                    : isDragon
                                      ? 'Minecraft · El End'
                                      : isV1
                                        ? 'ULTRAKILL · Sangre'
                                        : "Stand de JoJo's"}{' '}
                                  ·{' '}
                                  {isAdminOnly
                                    ? isV1
                                      ? 'Código ULTRAKILL'
                                      : 'Solo código admin'
                                    : renderPrice(pet.cost, petCost, 'almas')}
                                </p>
                              </div>
                              {equipped && (
                                <span
                                  className={`shrink-0 text-xs font-semibold ${
                                    isFloppa
                                      ? 'text-[#f5c07a]'
                                      : isDragon
                                        ? 'text-[#f58cff]'
                                        : 'text-[#cfaeff]'
                                  }`}
                                >
                                  Activa
                                </span>
                              )}
                            </div>

                            <p
                              className={`mt-2.5 text-sm leading-relaxed ${
                                isFloppa
                                  ? 'text-[#e0d2c0]'
                                  : isDragon
                                    ? 'text-[#dfd0e6]'
                                    : 'text-[#d2c8e0]'
                              }`}
                            >
                              {pet.description}
                            </p>

                            <p
                              className={`mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tabular-nums ${
                                isFloppa
                                  ? 'text-[#ffd796]'
                                  : isDragon
                                    ? 'text-[#f49bff]'
                                    : 'text-[#f5d061]'
                              }`}
                            >
                              {pet.bonuses.map((bonus, idx) => (
                                <span key={bonus} className="inline-flex items-center gap-2">
                                  {idx > 0 && (
                                    <span
                                      aria-hidden="true"
                                      className={
                                        isFloppa
                                          ? 'text-[#734d2c]'
                                          : isDragon
                                            ? 'text-[#743485]'
                                            : 'text-[#5f4396]'
                                      }
                                    >
                                      ·
                                    </span>
                                  )}
                                  <span>{bonus}</span>
                                </span>
                              ))}
                            </p>

                            {pet.abilities && pet.abilities.length > 0 && (
                              <div
                                className={`mt-3.5 space-y-1.5 border-t pt-3 text-xs leading-relaxed sm:text-sm ${
                                  isFloppa
                                    ? 'border-[#4a311b] text-[#ede2d3]'
                                    : isDragon
                                      ? 'border-[#4e215c] text-[#efe3f5]'
                                      : 'border-[#37225e] text-[#e4dbf0]'
                                }`}
                              >
                                {pet.abilities.map((ab) => (
                                  <p key={ab.title}>
                                    <span
                                      className={`font-semibold ${
                                        isFloppa
                                          ? 'text-[#f5bd6e]'
                                          : isDragon
                                            ? 'text-[#f07aff]'
                                            : 'text-[#7cf7ff]'
                                      }`}
                                    >
                                      {ab.title}:
                                    </span>{' '}
                                    {ab.detail}
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!unlocked && (isAdminOnly || !canAfford)}
                          onClick={() => onSelectOrBuyPet(pet.id)}
                          className={`inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-5 py-2 text-sm font-semibold tabular-nums transition-colors lg:w-auto lg:min-w-[220px] ${
                            equipped
                              ? isFloppa
                                ? 'border border-[#a86a32] bg-[#1a1007] text-[#f5c07a] hover:border-[#e09a58] hover:bg-[#291a0d]'
                                : isDragon
                                  ? 'border border-[#a832c2] bg-[#160a1c] text-[#f59eff] hover:border-[#e879f9] hover:bg-[#261130]'
                                  : 'border border-[#6f48ba] bg-[#130c21] text-[#d4b8ff] hover:border-[#a87bff] hover:bg-[#201336]'
                              : unlocked
                                ? isFloppa
                                  ? 'border border-[#b87639] bg-[#36200e] text-[#fff2e0] hover:border-[#e09a58] hover:bg-[#472b13]'
                                  : isDragon
                                    ? 'border border-[#b83bd4] bg-[#2e123b] text-[#fdeeff] hover:border-[#e879f9] hover:bg-[#3f1852]'
                                    : 'border border-[#7b52cc] bg-[#281647] text-[#f5eeff] hover:border-[#a87bff] hover:bg-[#351d5e]'
                                : isAdminOnly
                                  ? 'cursor-not-allowed border border-[#4a3a22] bg-[#16130d] text-[#b3a072]'
                                  : canAfford
                                    ? 'bg-[#6ee7d8] text-[#0b1c1a] hover:bg-[#93f2e6]'
                                    : 'cursor-not-allowed border border-[#293d3a] bg-[#121716] text-[#738a86]'
                          }`}
                        >
                          {equipped ? (
                            'Desactivar'
                          ) : unlocked ? (
                            equippedPetCount >= maxPetSlots && maxPetSlots > 1 ? (
                              'Reemplazar'
                            ) : (
                              'Equipar'
                            )
                          ) : isAdminOnly ? (
                            <>
                              <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#e8cc61]" />
                              <span>{isV1 ? 'Código ULTRAKILL' : 'Solo código admin'}</span>
                            </>
                          ) : (
                            <>Comprar · {renderPrice(pet.cost, petCost, 'almas')}</>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Per-entity soul reward reference */}
              <div className="mt-7 border-t border-[#223330] pt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-pixel text-lg font-bold tracking-wide text-[#e2fffb] sm:text-xl">
                    Almas por entidad
                  </h4>
                  <p className="text-xs text-[#91b3ad]">
                    Cuanto más difícil es la entidad, más almas entrega al caer
                  </p>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {SOUL_ENTITY_ORDER.map((kind) => {
                    const def = ENTITIES[kind];
                    const isMega = kind === 'mega';
                    const isAngel = kind === 'angelDino';
                    const isGhost = kind === 'ghost';
                    return (
                      <div
                        key={kind}
                        className={`flex flex-col justify-between gap-2 border px-3 py-2.5 ${
                          isAngel
                            ? 'border-[#8c7026] bg-[#211a0c]'
                            : isMega
                              ? 'border-[#5c2b28] bg-[#1f1414]'
                              : isGhost
                                ? 'border-[#3d6460] bg-[#132020]'
                                : 'border-[#253633] bg-[#141a19]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 shrink-0"
                              style={{ backgroundColor: def.color }}
                            />
                            <span className="truncate font-pixel text-sm font-bold text-[#f2ecd6]">
                              {def.name}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-[#9eb0ac] tabular-nums">
                            {isAngel || isMega
                              ? `Jefe · ${def.maxHp} vidas`
                              : isGhost
                                ? `${def.maxHp} vidas · Solo Stand`
                                : def.maxHp === 1
                                  ? '1 vida'
                                  : `${def.maxHp} vidas`}
                          </p>
                        </div>
                        <p className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#8ef7ea] tabular-nums">
                          <SoulIconCanvas size={12} />
                          <span>+{formatPoints(def.souls)} almas</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
              {SKINS.map((skin) => {
                const unlocked = save.unlockedSkins.includes(skin.id);
                const equipped = save.equippedSkin === skin.id;
                const isAdminOnly = Boolean(skin.adminOnly);
                const skinCost = getDiscountedCost(skin.cost, save);
                const canAfford = !isAdminOnly && save.points >= skinCost;
                const isHovered = hoveredSkin === skin.id;

                return (
                  <div
                    key={skin.id}
                    onMouseEnter={() => setHoveredSkin(skin.id)}
                    onMouseLeave={() => setHoveredSkin(null)}
                    className={`flex flex-col justify-between border p-3 transition-colors sm:p-4 ${
                      equipped
                        ? 'border-[#e8cc61] bg-[#241f13]'
                        : isAdminOnly && !unlocked
                          ? 'border-[#4a3a22] bg-[#1c1710]'
                          : 'border-[#352f1c] bg-[#1e1a11]'
                    }`}
                  >
                    <div>
                      {/* Lit Backrooms carpet preview stage */}
                      <div className="relative flex h-24 items-center justify-center overflow-hidden border border-[#2f2918] bg-[#2b2615] sm:h-28">
                        <div className="pointer-events-none absolute inset-0 opacity-85 bg-[radial-gradient(circle_at_50%_62%,rgba(168,152,80,0.45)_0%,rgba(42,37,20,0.92)_74%)]" />
                        <SkinPreviewCanvas
                          skinId={skin.id}
                          size={54}
                          animate={equipped || isHovered}
                          direction="down"
                          className="relative z-10"
                        />
                      </div>

                      <div className="mt-2.5 flex items-baseline justify-between gap-1.5 sm:mt-3 sm:gap-2">
                        <h3 className="font-pixel text-sm font-bold leading-tight text-[#f5eed4] sm:text-lg">
                          {skin.name}
                        </h3>
                        {equipped ? (
                          <span className="shrink-0 text-[11px] font-semibold text-[#e8cc61] sm:text-xs">
                            Activa
                          </span>
                        ) : isAdminOnly ? (
                          <span className="shrink-0 font-mono text-[10px] font-semibold text-[#c7b06b] sm:text-[11px]">
                            Admin
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-1 text-[11px] leading-relaxed text-[#b8ae8f] sm:text-xs">
                        {skin.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={equipped || (!unlocked && (isAdminOnly || !canAfford))}
                      onClick={() => onSelectOrBuySkin(skin.id)}
                      className={`mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 whitespace-nowrap py-2 font-semibold tabular-nums transition-colors sm:mt-4 sm:px-3 sm:text-sm ${
                        isAdminOnly && !unlocked
                          ? 'px-1.5 text-[10px] leading-tight'
                          : 'px-2 text-[11px]'
                      } ${
                        equipped
                          ? 'cursor-default border border-[#5c502c] bg-[#19160e] text-[#e8cc61]'
                          : unlocked
                            ? 'border border-[#5c502c] bg-[#2c2617] text-[#f5eed4] hover:border-[#e8cc61] hover:bg-[#38301c]'
                            : isAdminOnly
                              ? 'cursor-not-allowed border border-[#4a3a22] bg-[#16130d] text-[#b3a072]'
                              : canAfford
                                ? 'bg-[#e8cc61] text-[#141109] hover:bg-[#f2da79]'
                                : 'cursor-not-allowed border border-[#352f1c] bg-[#17140d] text-[#857d64]'
                      }`}
                    >
                      {equipped ? (
                        'Equipada'
                      ) : unlocked ? (
                        'Equipar'
                      ) : isAdminOnly ? (
                        <>
                          <KeyRound className="h-3 w-3 shrink-0 text-[#e8cc61] sm:h-3.5 sm:w-3.5" />
                          <span>Solo código admin</span>
                        </>
                      ) : (
                        <>Comprar · {renderPrice(skin.cost, skinCost, '')}</>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
