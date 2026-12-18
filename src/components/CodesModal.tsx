import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, KeyRound, Shield, X } from 'lucide-react';
import { getRedeemCodeDef } from '../game/catalog';
import type { RedeemCodeDef, RedeemCodeResult, SaveData } from '../game/types';
import {
  PetPreviewCanvas,
  SkinPreviewCanvas,
  SoulIconCanvas,
  WeaponIconCanvas,
} from './PixelSprite';

interface CodesModalProps {
  save: SaveData;
  isTouchMode: boolean;
  onClose: () => void;
  onRedeem: (rawCode: string) => RedeemCodeResult;
}

const ACCENT_FRAME: Record<RedeemCodeDef['accent'], string> = {
  red: 'border-[#9e3333] bg-[#241010]',
  violet: 'border-[#7f56d9] bg-[#1a112b]',
  indigo: 'border-[#7c64e0] bg-[#16112b]',
  gold: 'border-[#9e802e] bg-[#221b0c]',
  teal: 'border-[#2f6e66] bg-[#10201e]',
};

function RewardPreview({ def }: { def: RedeemCodeDef }) {
  const { preview, accent } = def;
  return (
    <div
      className={`flex h-12 w-16 shrink-0 items-center justify-center border ${ACCENT_FRAME[accent]}`}
    >
      {preview.kind === 'skin' && (
        <SkinPreviewCanvas skinId={preview.skinId} size={32} animate />
      )}
      {preview.kind === 'pet' && (
        <PetPreviewCanvas petId={preview.petId} width={58} height={34} animate />
      )}
      {preview.kind === 'weapon' && (
        <WeaponIconCanvas id={preview.weaponId} width={44} height={26} />
      )}
      {preview.kind === 'souls' && <SoulIconCanvas size={20} />}
      {preview.kind === 'admin' && <Shield className="h-6 w-6 text-[#ffe073]" />}
    </div>
  );
}

export function CodesModal({ save, isTouchMode, onClose, onRedeem }: CodesModalProps) {
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<RedeemCodeResult | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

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

  useEffect(() => {
    if (!isTouchMode) {
      inputRef.current?.focus();
    }
  }, [isTouchMode]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    const result = onRedeem(trimmed);
    setFeedback(result);
    if (result.status === 'redeemed') {
      setValue('');
    } else if (!isTouchMode) {
      inputRef.current?.select();
    }
  };

  const redeemedList = save.redeemedCodes
    .map((id) => getRedeemCodeDef(id))
    .filter((entry): entry is RedeemCodeDef => entry !== undefined)
    .reverse();

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="codes-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="animate-panel-in flex max-h-[90dvh] w-full max-w-lg flex-col border-t border-[#4a4126] bg-[#17140d] text-[#f2ecd6] shadow-2xl sm:border"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#342e1b] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="codes-title"
              className="flex items-center gap-2 font-pixel text-2xl font-bold tracking-wide text-[#f5eed4]"
            >
              <KeyRound className="h-5 w-5 shrink-0 text-[#e8cc61]" />
              <span>Códigos</span>
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#bfb596] sm:text-sm">
              Ingresa un código especial para desbloquear recompensas admin.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#4a4126] bg-[#211d13] text-[#d9d0b4] transition-colors hover:border-[#e8cc61] hover:text-[#f5eed4] active:bg-[#2c2618]"
            aria-label="Cerrar códigos"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shop-scroll overflow-y-auto px-5 py-5 sm:px-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor="admin-code-input" className="sr-only">
              Código
            </label>
            <input
              ref={inputRef}
              id="admin-code-input"
              type="text"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (feedback && feedback.status !== 'redeemed') {
                  setFeedback(null);
                }
              }}
              placeholder="Escribe tu código..."
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={40}
              className="min-h-[46px] flex-1 border border-[#4a4126] bg-[#0f0d08] px-3.5 py-2.5 font-mono text-sm tracking-wider text-[#f7f0d6] placeholder:tracking-normal placeholder:text-[#786e52] focus:border-[#e8cc61] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!value.trim()}
              className="min-h-[46px] shrink-0 bg-[#e8cc61] px-6 py-2.5 font-pixel text-base font-bold text-[#141109] transition-colors hover:bg-[#f4dc7f] active:bg-[#f7e291] disabled:cursor-not-allowed disabled:bg-[#3a331f] disabled:text-[#84795a]"
            >
              Canjear
            </button>
          </form>

          <div aria-live="polite" className="mt-4">
            {feedback?.status === 'redeemed' && (
              <div className="flex items-start gap-3.5 border border-[#3d7c59] bg-[#102117] p-3.5 text-[#dcffea]">
                <RewardPreview def={feedback.def} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-bold text-[#9ff7c4]">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{feedback.def.title}</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#d4f5e1]">
                    {feedback.message}
                  </p>
                </div>
              </div>
            )}

            {feedback?.status === 'already' && (
              <div className="border border-[#7d6228] bg-[#211a0c] px-3.5 py-3 text-xs leading-relaxed text-[#f7e1a1] sm:text-sm">
                El código <span className="font-mono font-semibold">{feedback.def.id}</span> ya fue
                canjeado ({feedback.def.title}).
              </div>
            )}

            {feedback?.status === 'invalid' && (
              <div className="border border-[#7a2e2e] bg-[#221010] px-3.5 py-3 text-xs leading-relaxed text-[#ffd4d4] sm:text-sm">
                Código no válido. Revisa cómo está escrito e inténtalo de nuevo.
              </div>
            )}
          </div>

          {redeemedList.length > 0 && (
            <div className="mt-5 border-t border-[#342e1b] pt-4">
              <h3 className="text-xs font-semibold text-[#c7bd9d]">
                Canjeados ({redeemedList.length})
              </h3>
              <ul className="mt-2.5 space-y-2">
                {redeemedList.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 border border-[#302a18] bg-[#120f09] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#7ee3a8]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#efe8ce]">
                          {entry.title}
                        </p>
                        <p className="truncate text-[11px] text-[#a69c7e]">
                          {entry.rewardSummary}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[#9c916f]">
                      {entry.id}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
