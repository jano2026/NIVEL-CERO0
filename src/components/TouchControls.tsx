import { useEffect, useRef, useState } from 'react';
import { Flashlight, Minus, Plus } from 'lucide-react';

interface TouchControlsProps {
  onMove: (dx: number, dy: number) => void;
  onAimAngle: (angle: number | null) => void;
  onAimPoint: (clientX: number, clientY: number) => void;
  onSprintChange: (active: boolean) => void;
  onDash: () => void;
  onToggleFlashlight: () => void;
  flashlightOn: boolean;
  dashReady: boolean;
  hasPrimaryWeapon: boolean;
  hasIceRevolver: boolean;
  hasGoldenMachete: boolean;
  macheteReady: boolean;
  hasFireDino: boolean;
  petHeld: boolean;
  isCyclops: boolean;
  onFireChange: (active: boolean) => void;
  onIceFireChange: (active: boolean) => void;
  onMacheteThrow: () => void;
  onToggleHoldPet: () => void;
  onLaserChange: (active: boolean) => void;
  onAdjustLaserWidth: (deltaSteps: number) => void;
}

interface AimPadButtonProps {
  label: string;
  active: boolean;
  onActiveChange: (active: boolean) => void;
  onAimAngle: (angle: number | null) => void;
  onReleaseTrigger?: () => void;
  className: string;
  knobClassName: string;
  sizeClass?: string;
}

/**
 * Action button that supports both tap/hold (fires in current or auto-aimed direction)
 * and drag-to-aim (twin-stick precision while holding).
 */
function AimPadButton({
  label,
  active,
  onActiveChange,
  onAimAngle,
  onReleaseTrigger,
  className,
  knobClassName,
  sizeClass = 'h-14 w-16 [@media(max-height:480px)]:h-11 [@media(max-height:480px)]:w-16',
}: AimPadButtonProps) {
  const pointerIdRef = useRef<number | null>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const aimedRef = useRef(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const maxDrag = 22;

  const release = (cancelled = false) => {
    if (pointerIdRef.current === null) return;
    pointerIdRef.current = null;
    if (!cancelled && onReleaseTrigger) {
      onReleaseTrigger();
    }
    if (aimedRef.current) {
      aimedRef.current = false;
      onAimAngle(null);
    }
    setOffset({ x: 0, y: 0 });
    onActiveChange(false);
  };

  return (
    <button
      type="button"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        originRef.current = { x: e.clientX, y: e.clientY };
        aimedRef.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        onActiveChange(true);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        e.stopPropagation();
        let dx = e.clientX - originRef.current.x;
        let dy = e.clientY - originRef.current.y;
        const dist = Math.hypot(dx, dy);
        if (dist >= 8) {
          aimedRef.current = true;
          onAimAngle(Math.atan2(dy, dx));
        }
        if (dist > maxDrag) {
          dx = (dx / dist) * maxDrag;
          dy = (dy / dist) * maxDrag;
        }
        setOffset({ x: dx, y: dy });
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        release(false);
      }}
      onPointerCancel={() => release(true)}
      className={`relative flex touch-none select-none items-center justify-center whitespace-nowrap border px-1.5 text-xs font-semibold leading-none transition-colors ${sizeClass} ${className}`}
    >
      {active && (offset.x !== 0 || offset.y !== 0) && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-1/2 h-3.5 w-3.5 border ${knobClassName}`}
          style={{
            transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
          }}
        />
      )}
      <span className="relative z-10">{label}</span>
    </button>
  );
}

export function TouchControls({
  onMove,
  onAimAngle,
  onAimPoint,
  onSprintChange,
  onDash,
  onToggleFlashlight,
  flashlightOn,
  dashReady,
  hasPrimaryWeapon,
  hasIceRevolver,
  hasGoldenMachete,
  macheteReady,
  hasFireDino,
  petHeld,
  isCyclops,
  onFireChange,
  onIceFireChange,
  onMacheteThrow,
  onToggleHoldPet,
  onLaserChange,
  onAdjustLaserWidth,
}: TouchControlsProps) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const stickPointerRef = useRef<number | null>(null);
  const aimPointerRef = useRef<number | null>(null);
  const stickCenterRef = useRef<{ x: number; y: number } | null>(null);
  const fireChannelRef = useRef<'fire' | 'ice'>('fire');

  const [stickOrigin, setStickOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);
  const [fireActive, setFireActive] = useState(false);
  const [iceActive, setIceActive] = useState(false);
  const [macheteActive, setMacheteActive] = useState(false);
  const [laserActive, setLaserActive] = useState(false);

  const maxDist = 40;

  // Release all touch states cleanly on unmount (e.g. pause or game over)
  useEffect(() => {
    return () => {
      onMove(0, 0);
      onAimAngle(null);
      onSprintChange(false);
      onFireChange(false);
      onIceFireChange(false);
      onLaserChange(false);
    };
  }, [onMove, onAimAngle, onSprintChange, onFireChange, onIceFireChange, onLaserChange]);

  const updateStick = (clientX: number, clientY: number) => {
    const center = stickCenterRef.current;
    if (!center) return;
    let dx = clientX - center.x;
    let dy = clientY - center.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }
    setKnob({ x: dx, y: dy });
    const dead = 5;
    if (dist < dead) {
      onMove(0, 0);
    } else {
      onMove(dx / maxDist, dy / maxDist);
    }
  };

  const resetStick = () => {
    stickPointerRef.current = null;
    stickCenterRef.current = null;
    setStickOrigin(null);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const resetAim = () => {
    if (aimPointerRef.current === null) return;
    aimPointerRef.current = null;
    onAimAngle(null);
  };

  const handleToggleSprint = () => {
    const next = !sprintLocked;
    setSprintLocked(next);
    onSprintChange(next);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(8);
      } catch {
        // Ignore blocked vibration calls
      }
    }
  };

  const handleFireChange = (active: boolean) => {
    setFireActive(active);
    if (active) {
      fireChannelRef.current = petHeld || hasPrimaryWeapon ? 'fire' : 'ice';
    }
    if (fireChannelRef.current === 'fire') {
      onFireChange(active);
    } else {
      onIceFireChange(active);
    }
  };

  const handleIceChange = (active: boolean) => {
    setIceActive(active);
    onIceFireChange(active);
  };

  const handleLaserChange = (active: boolean) => {
    setLaserActive(active);
    onLaserChange(active);
  };

  return (
    <>
      {/* Open-arena drag surface to aim flashlight & facing toward your finger */}
      <div
        className="fixed inset-0 z-[19] touch-none"
        aria-hidden="true"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
          if (aimPointerRef.current !== null) return;
          aimPointerRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          onAimPoint(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (aimPointerRef.current !== e.pointerId) return;
          e.preventDefault();
          onAimPoint(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (aimPointerRef.current !== e.pointerId) return;
          resetAim();
        }}
        onPointerCancel={resetAim}
      />

      {/* Forgiving floating left thumbstick zone */}
      <div
        ref={zoneRef}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (stickPointerRef.current !== null) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const pad = 48;
          const localX = Math.max(pad, Math.min(rect.width - pad, e.clientX - rect.left));
          const localY = Math.max(pad, Math.min(rect.height - pad, e.clientY - rect.top));
          stickPointerRef.current = e.pointerId;
          stickCenterRef.current = { x: rect.left + localX, y: rect.top + localY };
          setStickOrigin({ x: localX, y: localY });
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (stickPointerRef.current !== e.pointerId) return;
          e.preventDefault();
          e.stopPropagation();
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (stickPointerRef.current !== e.pointerId) return;
          e.stopPropagation();
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="fixed bottom-0 left-0 z-20 h-[42dvh] w-[46vw] max-w-[230px] touch-none [@media(max-height:480px)]:h-[58dvh]"
        aria-label="Control de movimiento"
      >
        {/* Resting or floating joystick visual */}
        <div
          className={`pointer-events-none h-28 w-28 border bg-[#141109]/55 transition-opacity [@media(max-height:480px)]:h-24 [@media(max-height:480px)]:w-24 ${
            stickOrigin
              ? 'absolute -translate-x-1/2 -translate-y-1/2 border-[#e8cc61]/80 opacity-100'
              : 'absolute bottom-5 left-5 border-[#6b5d34]/70 opacity-80 [@media(max-height:480px)]:bottom-3 [@media(max-height:480px)]:left-4'
          }`}
          style={
            stickOrigin
              ? { left: stickOrigin.x, top: stickOrigin.y }
              : {
                  marginBottom: 'env(safe-area-inset-bottom)',
                  marginLeft: 'env(safe-area-inset-left)',
                }
          }
        >
          {/* Subtle directional tick marks */}
          <span className="absolute left-1/2 top-1.5 h-2 w-0.5 -translate-x-1/2 bg-[#8f7e4a]/60" />
          <span className="absolute bottom-1.5 left-1/2 h-2 w-0.5 -translate-x-1/2 bg-[#8f7e4a]/60" />
          <span className="absolute left-1.5 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-[#8f7e4a]/60" />
          <span className="absolute right-1.5 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-[#8f7e4a]/60" />

          <div
            className="absolute left-1/2 top-1/2 h-12 w-12 border border-[#e8cc61]/90 bg-[#2b2515]/90 [@media(max-height:480px)]:h-10 [@media(max-height:480px)]:w-10"
            style={{
              transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
            }}
          />
        </div>
      </div>

      {/* Right-hand ergonomic thumb action cluster */}
      <div
        className="pointer-events-none fixed bottom-0 right-0 z-20 flex flex-col items-end gap-2 p-4 [@media(max-height:480px)]:gap-1.5 [@media(max-height:480px)]:p-2.5"
        style={{
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* Secret Cyclops optic laser controls (only visible while Cyclops skin is equipped) */}
        {isCyclops && (
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onAdjustLaserWidth(-1);
              }}
              aria-label="Reducir grosor del láser"
              className="flex h-11 w-10 touch-none items-center justify-center border border-[#a83232] bg-[#260e0e]/85 text-[#ffb3ad] active:bg-[#4a1818]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onAdjustLaserWidth(1);
              }}
              aria-label="Aumentar grosor del láser"
              className="flex h-11 w-10 touch-none items-center justify-center border border-[#a83232] bg-[#260e0e]/85 text-[#ffb3ad] active:bg-[#4a1818]"
            >
              <Plus className="h-4 w-4" />
            </button>
            <AimPadButton
              label="Láser"
              active={laserActive}
              onActiveChange={handleLaserChange}
              onAimAngle={onAimAngle}
              sizeClass="h-12 w-16 [@media(max-height:480px)]:h-11"
              className={
                laserActive
                  ? 'border-[#ff8a80] bg-[#a81c1c]/95 text-[#fff0ee]'
                  : 'border-[#e62222] bg-[#3b1010]/90 text-[#ffd6d2]'
              }
              knobClassName="border-[#fff0ee] bg-[#ff5252]/90"
            />
          </div>
        )}

        {/* Weapon & utility rows */}
        <div className="pointer-events-auto flex items-end gap-2 [@media(max-height:480px)]:gap-1.5">
          {/* Inner column: Fire Danuñor hold + secondary weapon + flashlight + sprint toggle */}
          <div className="flex flex-col items-end gap-2 [@media(max-height:480px)]:gap-1.5">
            {hasFireDino && (
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleHoldPet();
                }}
                aria-pressed={petHeld}
                className={`flex h-11 w-[78px] touch-none items-center justify-center whitespace-nowrap border px-1.5 text-[11px] font-semibold transition-colors [@media(max-height:480px)]:h-10 ${
                  petHeld
                    ? 'border-[#ffd066] bg-[#9c3210]/95 text-[#fff4d6]'
                    : 'border-[#e85d22] bg-[#36150b]/90 text-[#ffd8bf]'
                }`}
              >
                {petHeld ? 'Soltar' : 'Agarrar'}
              </button>
            )}

            {(hasPrimaryWeapon || petHeld) && hasIceRevolver && (
              <AimPadButton
                label="Hielo"
                active={iceActive}
                onActiveChange={handleIceChange}
                onAimAngle={onAimAngle}
                sizeClass="h-12 w-[78px] [@media(max-height:480px)]:h-10"
                className={
                  iceActive
                    ? 'border-[#b8f2ff] bg-[#1f5669]/95 text-white'
                    : 'border-[#6ad8f0] bg-[#142d36]/90 text-[#e6f9ff]'
                }
                knobClassName="border-white bg-[#8de8fa]/90"
              />
            )}

            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFlashlight();
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  try {
                    navigator.vibrate(8);
                  } catch {
                    // Ignore
                  }
                }
              }}
              className={`flex h-12 w-[78px] touch-none items-center justify-center border text-xs font-semibold [@media(max-height:480px)]:h-10 ${
                flashlightOn
                  ? 'border-[#e8cc61] bg-[#2a2414]/85 text-[#f2dc80]'
                  : 'border-[#574c2b] bg-[#141109]/75 text-[#9c9376]'
              }`}
              aria-label={flashlightOn ? 'Apagar linterna' : 'Encender linterna'}
              aria-pressed={flashlightOn}
            >
              <Flashlight className="h-5 w-5" />
            </button>

            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleToggleSprint();
              }}
              aria-pressed={sprintLocked}
              className={`flex h-12 w-[78px] touch-none items-center justify-center whitespace-nowrap border px-1.5 text-[11px] font-semibold transition-colors [@media(max-height:480px)]:h-11 ${
                sprintLocked
                  ? 'border-[#f4dc7f] bg-[#3d3317]/95 text-[#f7e9a8]'
                  : 'border-[#6b5d34] bg-[#1a160c]/85 text-[#f2ecd6]'
              }`}
            >
              {sprintLocked ? 'Corriendo' : 'Correr'}
            </button>
          </div>

          {/* Outer column: optional golden machete boomerang + primary fire + instant Dash */}
          <div className="flex flex-col items-end gap-2 [@media(max-height:480px)]:gap-1.5">
            {hasGoldenMachete && (
              <AimPadButton
                label="Machete"
                active={macheteActive}
                onActiveChange={setMacheteActive}
                onAimAngle={onAimAngle}
                onReleaseTrigger={onMacheteThrow}
                sizeClass={
                  petHeld || hasPrimaryWeapon || hasIceRevolver
                    ? 'h-12 w-[76px] [@media(max-height:480px)]:h-10'
                    : 'h-14 w-[76px] [@media(max-height:480px)]:h-12'
                }
                className={
                  macheteActive
                    ? 'border-[#fff3ad] bg-[#8f660c]/95 text-[#fffbe0]'
                    : macheteReady
                      ? 'border-[#f2c12e] bg-[#3b2c0a]/90 text-[#fff1b5]'
                      : 'border-[#5c481c] bg-[#1a150a]/75 text-[#8f7f54]'
                }
                knobClassName="border-[#fffbe0] bg-[#f5c83b]/95"
              />
            )}
            {(petHeld || hasPrimaryWeapon || hasIceRevolver) && (
              <AimPadButton
                label={petHeld ? 'Llamas' : hasPrimaryWeapon ? 'Disparar' : 'Hielo'}
                active={fireActive}
                onActiveChange={handleFireChange}
                onAimAngle={onAimAngle}
                sizeClass="h-14 w-[76px] [@media(max-height:480px)]:h-12"
                className={
                  petHeld
                    ? fireActive
                      ? 'border-[#fff0a8] bg-[#b83d0d]/95 text-[#fffbe6]'
                      : 'border-[#ff7b1a] bg-[#451708]/92 text-[#ffe5c2]'
                    : hasPrimaryWeapon
                      ? fireActive
                        ? 'border-[#ff9a96] bg-[#6e241e]/95 text-white'
                        : 'border-[#d9534f] bg-[#3b1815]/90 text-[#ffe8e6]'
                      : fireActive
                        ? 'border-[#b8f2ff] bg-[#1f5669]/95 text-white'
                        : 'border-[#6ad8f0] bg-[#142d36]/90 text-[#e6f9ff]'
                }
                knobClassName={
                  petHeld
                    ? 'border-[#fffbe6] bg-[#ffaa2b]/95'
                    : hasPrimaryWeapon
                      ? 'border-white bg-[#ff7970]/90'
                      : 'border-white bg-[#8de8fa]/90'
                }
              />
            )}

            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDash();
              }}
              className={`flex h-14 w-[76px] touch-none items-center justify-center whitespace-nowrap border px-1.5 text-xs font-semibold [@media(max-height:480px)]:h-12 ${
                dashReady
                  ? 'border-[#e8cc61] bg-[#e8cc61]/90 text-[#141109] active:bg-[#f5df84]'
                  : 'border-[#4a4126] bg-[#141109]/70 text-[#8a8166]'
              }`}
            >
              Impulso
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
