import { useEffect, useRef, useState } from 'react';
import { Check, Play, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import {
  ENTITIES,
  formatPoints,
  MOD_ENTITY_REWARD,
  MOD_MENU_ENTITY_ORDER,
} from '../game/catalog';
import type { EntityKind, GamePhase } from '../game/types';
import { EntityPreviewCanvas, SoulIconCanvas } from './PixelSprite';

interface ModMenuModalProps {
  phase: GamePhase;
  onClose: () => void;
  onSpawn: (kind: EntityKind, count: number) => number;
  onStartAndKeepOpen: () => void;
}

const ENTITY_META: Record<
  Exclude<EntityKind, 'goldenEntity'>,
  { frame: string; note?: string; noteTone?: string }
> = {
  bacteria: { frame: 'border-[#5c2c2a] bg-[#1c100f]' },
  smiler: { frame: 'border-[#4d4a45] bg-[#141311]' },
  ghost: {
    frame: 'border-[#2f6e66] bg-[#10201e]',
    note: 'Solo Stand',
    noteTone: 'text-[#d8b8ff]',
  },
  hound: { frame: 'border-[#6e4c23] bg-[#1d150c]' },
  partygoer: { frame: 'border-[#732a2c] bg-[#1f1010]' },
  mega: {
    frame: 'border-[#8f2626] bg-[#240e0e]',
    note: 'Jefe',
    noteTone: 'text-[#ff9c94]',
  },
  angelDino: {
    frame: 'border-[#9e802e] bg-[#221b0c]',
    note: 'Jefe',
    noteTone: 'text-[#ffe885]',
  },
  dinoJojo: {
    frame: 'border-[#7c3aed] bg-[#1a0f2e]',
    note: "Jefe JoJo · Stand",
    noteTone: 'text-[#c084fc]',
  },
  dinoZombie: {
    frame: 'border-[#456e30] bg-[#131f0d]',
    note: 'Altar',
    noteTone: 'text-[#9be070]',
  },
  dinoEvil: {
    frame: 'border-[#3d7a40] bg-[#101f11]',
    note: 'Jefe Altar · Rayos',
    noteTone: 'text-[#82e685]',
  },
  dinoChaos: {
    frame: 'border-[#8f2934] bg-[#211013]',
    note: 'Jefe Altar · Cyclops',
    noteTone: 'text-[#ff7d88]',
  },
  dinoDeath: {
    frame: 'border-[#5c3d99] bg-[#161024]',
    note: 'Jefe Altar · Zombies',
    noteTone: 'text-[#c5a3ff]',
  },
  dinoFinal: {
    frame: 'border-[#a82c42] bg-[#210d14]',
    note: 'Jefe Final · Todos',
    noteTone: 'text-[#ffe073]',
  },
  safe: {
    frame: 'border-[#856b26] bg-[#1d180c]',
    note: '+10.000 pts',
    noteTone: 'text-[#ffe066]',
  },
};

export function ModMenuModal({
  phase,
  onClose,
  onSpawn,
  onStartAndKeepOpen,
}: ModMenuModalProps) {
  const [feedback, setFeedback] = useState<{ text: string; tone: 'good' | 'warn' } | null>(null);
  const timerRef = useRef<number | null>(null);
  const canSpawn = phase === 'PLAYING' || phase === 'PAUSED';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerSpawn = (kind: EntityKind, count: number) => {
    if (!canSpawn) return;
    const spawned = onSpawn(kind, count);
    const name = ENTITIES[kind].name;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    if (spawned > 0) {
      setFeedback({
        text: `+${spawned} ${name} ${spawned === 1 ? 'invocada' : 'invocadas'} cerca.`,
        tone: 'good',
      });
    } else {
      setFeedback({
        text: 'No se pudo invocar en este momento.',
        tone: 'warn',
      });
    }
    timerRef.current = window.setTimeout(() => {
      setFeedback(null);
      timerRef.current = null;
    }, 2400);
  };

  const golden = ENTITIES.goldenEntity;
  const standardKinds = MOD_MENU_ENTITY_ORDER.filter(
    (k): k is Exclude<EntityKind, 'goldenEntity'> => k !== 'goldenEntity'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mod-menu-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-panel-in flex max-h-[92dvh] w-full max-w-2xl flex-col border-t border-[#5c4f2b] bg-[#17140d] text-[#f2ecd6] shadow-2xl sm:border"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#342e1b] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="mod-menu-title"
              className="flex items-center gap-2 font-pixel text-2xl font-bold tracking-wide text-[#f5eed4]"
            >
              <SlidersHorizontal className="h-5 w-5 shrink-0 text-[#e8cc61]" />
              <span>Mod Menu</span>
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#bfb596] sm:text-sm">
              Invoca cualquier entidad del juego cerca de tu posición.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#4a4126] bg-[#211d13] text-[#d9d0b4] transition-colors hover:border-[#e8cc61] hover:text-[#f5eed4] active:bg-[#2c2618]"
            aria-label="Cerrar mod menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shop-scroll overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {!canSpawn && (
            <div className="mb-4 flex flex-col gap-3 border border-[#7d6228] bg-[#211a0c] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-[#f7e1a1] sm:text-sm">
                {phase === 'HEAVEN'
                  ? 'Sal del cielo para invocar entidades.'
                  : 'Inicia una partida para invocar entidades.'}
              </p>
              {phase !== 'HEAVEN' && (
                <button
                  type="button"
                  onClick={onStartAndKeepOpen}
                  className="flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 bg-[#e8cc61] px-4 py-2 font-pixel text-sm font-bold text-[#141109] transition-colors hover:bg-[#f4dc7f] active:bg-[#f7e291]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Jugar ahora</span>
                </button>
              )}
            </div>
          )}

          {/* Featured new 50,000 souls & points entity */}
          <div className="border border-[#9e802e] bg-[#20190a] p-3.5 sm:p-4">
            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-16 w-[74px] shrink-0 items-center justify-center border border-[#7a6121] bg-[#130f06]">
                  <EntityPreviewCanvas kind="goldenEntity" width={66} height={56} animate />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#ffe073]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>Nueva entidad</span>
                  </div>
                  <h3 className="mt-0.5 truncate font-pixel text-lg font-bold text-[#fff6d1]">
                    {golden.name}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="flex items-center gap-1 font-semibold text-[#8ef7ea]">
                      <SoulIconCanvas size={12} />+{formatPoints(MOD_ENTITY_REWARD.souls)} almas
                    </span>
                    <span className="font-semibold text-[#ffe875]">
                      +{formatPoints(MOD_ENTITY_REWARD.points)} pts
                    </span>
                    <span className="text-[#bfb596]">{golden.maxHp} vidas · Pasiva</span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={!canSpawn}
                  onClick={() => triggerSpawn('goldenEntity', 1)}
                  className="min-h-[40px] flex-1 bg-[#e8cc61] px-4 py-2 font-pixel text-sm font-bold text-[#141109] transition-colors hover:bg-[#f4dc7f] active:bg-[#f7e291] disabled:cursor-not-allowed disabled:bg-[#3a331f] disabled:text-[#84795a] sm:flex-none"
                >
                  Invocar
                </button>
                <button
                  type="button"
                  disabled={!canSpawn}
                  onClick={() => triggerSpawn('goldenEntity', 5)}
                  className="min-h-[40px] border border-[#8f7226] bg-[#161208] px-3 py-2 font-mono text-xs font-bold text-[#ffe885] transition-colors hover:border-[#ffe066] hover:bg-[#261f0d] disabled:cursor-not-allowed disabled:border-[#342e1b] disabled:text-[#6e644a]"
                  aria-label="Invocar 5 Entidades Doradas"
                >
                  ×5
                </button>
              </div>
            </div>
          </div>

          <div aria-live="polite" className="min-h-[28px] py-2">
            {feedback && (
              <p
                className={`flex items-center gap-1.5 text-xs font-semibold ${
                  feedback.tone === 'good' ? 'text-[#9ff7c4]' : 'text-[#f7e1a1]'
                }`}
              >
                {feedback.tone === 'good' && <Check className="h-3.5 w-3.5 shrink-0" />}
                <span>{feedback.text}</span>
              </p>
            )}
          </div>

          {/* All other available entities */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {standardKinds.map((kind) => {
              const def = ENTITIES[kind];
              const meta = ENTITY_META[kind];
              return (
                <div
                  key={kind}
                  className="flex items-center justify-between gap-2.5 border border-[#342e1b] bg-[#120f09] p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={`flex h-12 w-14 shrink-0 items-center justify-center border ${meta.frame}`}
                    >
                      <EntityPreviewCanvas kind={kind} width={52} height={44} animate />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-pixel text-sm font-bold text-[#f2ecd6]">
                        {def.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#a69c7e]">
                        {formatPoints(def.maxHp)} vidas
                        {def.souls > 0 ? ` · ${formatPoints(def.souls)} almas` : ''}
                      </p>
                      {meta.note && (
                        <p className={`mt-0.5 truncate text-[10px] font-semibold ${meta.noteTone}`}>
                          {meta.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canSpawn}
                      onClick={() => triggerSpawn(kind, 1)}
                      className="min-h-[34px] border border-[#5c502c] bg-[#211d13] px-2.5 py-1 font-pixel text-xs font-bold text-[#f2ecd6] transition-colors hover:border-[#e8cc61] hover:text-[#fff6d1] active:bg-[#2c2618] disabled:cursor-not-allowed disabled:border-[#2c2718] disabled:bg-[#17140d] disabled:text-[#665d45]"
                    >
                      Invocar
                    </button>
                    <button
                      type="button"
                      disabled={!canSpawn}
                      onClick={() => triggerSpawn(kind, 5)}
                      className="min-h-[34px] border border-[#3d351e] bg-[#17140d] px-2 py-1 font-mono text-[11px] font-bold text-[#c7bd9d] transition-colors hover:border-[#e8cc61] hover:text-[#ffe885] disabled:cursor-not-allowed disabled:border-[#262215] disabled:text-[#5c543e]"
                      aria-label={`Invocar 5 ${def.name}`}
                    >
                      ×5
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[#2b2616] px-5 py-2.5 text-center text-[11px] text-[#8f8568] sm:px-6">
          Pulsa F2 dos veces o Esc para cerrar.
        </div>
      </div>
    </div>
  );
}
