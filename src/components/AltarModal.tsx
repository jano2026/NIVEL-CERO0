import { useEffect } from 'react';
import { Check, Flame, Lock, Swords, X } from 'lucide-react';
import {
  ALTAR_BOSS_META,
  ALTAR_BOSS_ORDER,
  ALTAR_BOSS_PREREQS,
  ALTAR_WAND_STATS,
  ENTITIES,
  formatPoints,
  hasAllAltarPrereqs,
} from '../game/catalog';
import type { AltarBossId, SaveData } from '../game/types';
import { AltarWandIconCanvas, EntityPreviewCanvas, SoulIconCanvas } from './PixelSprite';

interface AltarModalProps {
  save: SaveData;
  altarBossActive: boolean;
  isTouchMode: boolean;
  onClose: () => void;
  onSummon: (bossId: AltarBossId) => void;
}

export function AltarModal({
  save,
  altarBossActive,
  isTouchMode,
  onClose,
  onSummon,
}: AltarModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyG') && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const defeatedCount = save.defeatedAltarBosses.length;
  const prereqsCount = ALTAR_BOSS_PREREQS.filter((id) =>
    save.defeatedAltarBosses.includes(id)
  ).length;
  const canFightFinal = hasAllAltarPrereqs(save);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="altar-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-panel-in flex max-h-[92dvh] w-full max-w-3xl flex-col border-t border-[#5c4f2b] bg-[#17140d] text-[#f2ecd6] shadow-2xl sm:border"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#342e1b] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="altar-modal-title"
              className="flex items-center gap-2 font-pixel text-2xl font-bold tracking-wide text-[#f5eed4]"
            >
              <Flame className="h-5 w-5 shrink-0 text-[#c5a3ff]" />
              <span>Altar de los Danuñors</span>
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#bfb596] sm:text-sm">
              Derrota a los 4 guardianes para conseguir la Varita del Altar ({defeatedCount}/
              {ALTAR_BOSS_ORDER.length}).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#4a4126] bg-[#211d13] text-[#d9d0b4] transition-colors hover:border-[#e8cc61] hover:text-[#f5eed4] active:bg-[#2c2618]"
            aria-label="Cerrar altar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shop-scroll overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {altarBossActive && (
            <div className="mb-4 border border-[#8f2934] bg-[#211013] px-4 py-2.5 text-xs font-semibold text-[#ff9c94] sm:text-sm">
              Ya hay un jefe del Altar activo. Derrótalo antes de invocar otro.
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ALTAR_BOSS_ORDER.map((bossId) => {
              const meta = ALTAR_BOSS_META[bossId];
              const def = ENTITIES[bossId];
              const defeated = save.defeatedAltarBosses.includes(bossId);
              const locked = bossId === 'dinoFinal' && !canFightFinal;
              const disabled = locked || altarBossActive;

              return (
                <div
                  key={bossId}
                  className={`flex flex-col justify-between gap-3 border p-3.5 ${
                    locked
                      ? 'border-[#342e1b] bg-[#120f09]/85 opacity-80'
                      : `${meta.border} ${meta.bg}`
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-16 w-[74px] shrink-0 items-center justify-center border ${
                        locked ? 'border-[#342e1b] bg-[#0e0c07] grayscale' : `${meta.border} bg-[#0e0b10]`
                      }`}
                    >
                      <EntityPreviewCanvas kind={bossId} width={68} height={56} animate={!locked} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                        <span
                          className={
                            locked
                              ? 'text-[#8f8568]'
                              : bossId === 'dinoEvil'
                                ? 'text-[#82e685]'
                                : bossId === 'dinoChaos'
                                  ? 'text-[#ff7d88]'
                                  : bossId === 'dinoDeath'
                                    ? 'text-[#c5a3ff]'
                                    : 'text-[#ffe073]'
                          }
                        >
                          Jefe {meta.order}
                        </span>
                        {defeated ? (
                          <span className="inline-flex items-center gap-1 text-[#9ff7c4]">
                            <Check className="h-3.5 w-3.5" />
                            Vencido
                          </span>
                        ) : locked ? (
                          <span className="inline-flex items-center gap-1 text-[#a69c7e]">
                            <Lock className="h-3 w-3" />
                            {prereqsCount}/{ALTAR_BOSS_PREREQS.length}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-0.5 truncate font-pixel text-base font-bold text-[#f7f0d6] sm:text-lg">
                        {meta.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#cfc5a5]">{meta.trait}</p>
                      <p className="mt-1 text-xs leading-snug text-[#e8dfc2]">{meta.ability}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[11px] tabular-nums">
                      <span className="font-semibold text-[#f5eed4]">
                        {formatPoints(def.maxHp)} vidas
                      </span>
                      <span className="text-[#ffe875]">+{formatPoints(meta.rewardPoints)} pts</span>
                      <span className="inline-flex items-center gap-1 text-[#8ef7ea]">
                        <SoulIconCanvas size={10} />+{formatPoints(def.souls)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSummon(bossId)}
                      className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 px-3 py-1.5 font-pixel text-xs font-bold transition-colors ${
                        disabled
                          ? 'cursor-not-allowed border border-[#342e1b] bg-[#1a160d] text-[#7a7054]'
                          : defeated
                            ? 'border border-[#5c502c] bg-[#211d13] text-[#f2ecd6] hover:border-[#e8cc61] hover:text-[#fff6d1]'
                            : 'bg-[#e8cc61] text-[#141109] hover:bg-[#f4dc7f] active:bg-[#f7e291]'
                      }`}
                    >
                      {locked ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Bloqueado</span>
                        </>
                      ) : (
                        <>
                          <Swords className="h-3.5 w-3.5" />
                          <span>{defeated ? 'Revancha' : 'Desafiar'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reward: Varita del Altar */}
          <div
            className={`mt-4 flex flex-col gap-3 border p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4 ${
              save.hasAltarWand
                ? 'border-[#9e802e] bg-[#20190a]'
                : 'border-[#4a3970] bg-[#141020]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center border ${
                  save.hasAltarWand
                    ? 'border-[#9e802e] bg-[#130f06]'
                    : 'border-[#4a3970] bg-[#0d0a16]'
                }`}
              >
                <AltarWandIconCanvas size={38} />
              </div>
              <div className="min-w-0">
                <p
                  className={`text-[11px] font-semibold ${
                    save.hasAltarWand ? 'text-[#ffe073]' : 'text-[#c5a3ff]'
                  }`}
                >
                  {save.hasAltarWand ? 'Recompensa obtenida' : 'Recompensa al vencer a los 4'}
                </p>
                <h3 className="font-pixel text-base font-bold text-[#fff6d1] sm:text-lg">
                  Varita del Altar
                </h3>
                <p className="mt-0.5 text-xs leading-snug text-[#d4cbb0]">
                  Invoca Danuñors zombies aliados ({ALTAR_WAND_STATS.zombieHp} vidas y{' '}
                  {String(ALTAR_WAND_STATS.zombieDamage).replace('.', ',')} de daño c/u, máx.{' '}
                  {ALTAR_WAND_STATS.maxActiveAllies} activos). Cada uso duplica la cantidad: 1, 2,
                  4, 8, 16...
                </p>
              </div>
            </div>
            <div className="shrink-0 font-mono text-xs font-semibold sm:text-right">
              {save.hasAltarWand ? (
                <span className="inline-flex items-center gap-1.5 text-[#9ff7c4]">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{isTouchMode ? 'Usa el botón Varita' : 'Pulsa V o el botón'}</span>
                </span>
              ) : (
                <span className="text-[#c5a3ff] tabular-nums">
                  Faltan {ALTAR_BOSS_ORDER.length - defeatedCount}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-[#2b2616] px-5 py-2.5 text-center text-[11px] text-[#8f8568] sm:px-6">
          {isTouchMode ? 'Toca fuera o X para volver.' : 'Pulsa G o Esc para cerrar.'}
        </div>
      </div>
    </div>
  );
}
