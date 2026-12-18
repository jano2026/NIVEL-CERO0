import { useEffect, useRef } from 'react';
import {
  drawAltarWandIcon,
  drawDirtBlockIcon,
  drawEntityPreview,
  drawHeartIcon,
  drawPetPreview,
  drawSkinPreview,
  drawSoulIcon,
  drawUpgradeIcon,
  drawWeaponIcon,
} from '../game/sprites';
import type { Direction, EntityKind, PetId, SkinId, UpgradeId, WeaponIconId } from '../game/types';

interface SkinPreviewProps {
  skinId: SkinId;
  size?: number;
  animate?: boolean;
  direction?: Direction;
  className?: string;
}

export function SkinPreviewCanvas({
  skinId,
  size = 64,
  animate = true,
  direction = 'down',
  className = '',
}: SkinPreviewProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frames = [0, 1, 0, 2];
    let idx = 0;
    drawSkinPreview(ctx, skinId, 0, direction);

    if (!animate) return;
    const id = window.setInterval(() => {
      idx = (idx + 1) % frames.length;
      drawSkinPreview(ctx, skinId, frames[idx], direction);
    }, 240);

    return () => window.clearInterval(id);
  }, [skinId, animate, direction]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={80}
      style={{ width: size, height: Math.round(size * 1.25) }}
      className={`pixelated block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

interface UpgradeIconProps {
  id: UpgradeId;
  size?: number;
}

export function UpgradeIconCanvas({ id, size = 24 }: UpgradeIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawUpgradeIcon(ctx, id);
  }, [id]);

  return (
    <canvas
      ref={ref}
      width={24}
      height={24}
      style={{ width: size, height: size }}
      className="pixelated block shrink-0"
      aria-hidden="true"
    />
  );
}

interface WeaponIconProps {
  id: WeaponIconId;
  width?: number;
  height?: number;
}

export function WeaponIconCanvas({ id, width = 36, height = 24 }: WeaponIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawWeaponIcon(ctx, id);
  }, [id]);

  return (
    <canvas
      ref={ref}
      width={36}
      height={24}
      style={{ width, height }}
      className="pixelated block shrink-0"
      aria-hidden="true"
    />
  );
}

interface HeartIconProps {
  filled: boolean;
  size?: number;
}

export function HeartIconCanvas({ filled, size = 18 }: HeartIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawHeartIcon(ctx, filled);
  }, [filled]);

  return (
    <canvas
      ref={ref}
      width={18}
      height={18}
      style={{ width: size, height: size }}
      className="pixelated block shrink-0"
      aria-hidden="true"
    />
  );
}

interface SoulIconProps {
  size?: number;
  className?: string;
}

export function SoulIconCanvas({ size = 14, className = '' }: SoulIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawSoulIcon(ctx);
  }, []);

  return (
    <canvas
      ref={ref}
      width={16}
      height={18}
      style={{ width: Math.max(8, Math.round(size * (16 / 18))), height: size }}
      className={`pixelated block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

interface PetPreviewProps {
  petId: PetId;
  width?: number;
  height?: number;
  animate?: boolean;
  className?: string;
}

export function PetPreviewCanvas({
  petId,
  width = 96,
  height = 56,
  animate = true,
  className = '',
}: PetPreviewProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frames =
      petId === 'starStand'
        ? [0, 1, 0, 1, 2, 3, 2, 1]
        : petId === 'miniV1'
          ? [0, 1, 2, 1]
          : petId === 'dinoJojoPet'
            ? [0, 1, 2, 3]
            : petId === 'dinoGod'
              ? [0, 1, 2, 3]
              : petId === 'dinoSanta'
                ? [0, 1, 2, 3]
                : petId === 'enderDragon'
                  ? [0, 1, 0, 2]
                  : petId === 'floppa'
                    ? [0, 1, 0, 2, 0, 3]
                    : petId === 'dinoMage'
                      ? [0, 1, 2, 3]
                      : [0, 1, 0, 2];
    const intervalMs =
      petId === 'miniV1'
        ? 150
        : petId === 'enderDragon'
          ? 165
          : petId === 'dinoGod'
            ? 180
            : petId === 'dinoSanta'
              ? 185
              : petId === 'starStand'
              ? 185
              : petId === 'dinoJojoPet'
                ? 190
                : petId === 'dinoElectric'
                  ? 195
                  : petId === 'floppa'
                    ? 220
                    : petId === 'dinoMage'
                      ? 230
                      : 240;
    let idx = 0;
    drawPetPreview(ctx, petId, 0);

    if (!animate) return;
    const id = window.setInterval(() => {
      idx = (idx + 1) % frames.length;
      drawPetPreview(ctx, petId, frames[idx]);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [petId, animate]);

  return (
    <canvas
      ref={ref}
      width={96}
      height={56}
      style={{ width, height }}
      className={`pixelated block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

interface EntityPreviewProps {
  kind: EntityKind;
  width?: number;
  height?: number;
  animate?: boolean;
  className?: string;
}

export function EntityPreviewCanvas({
  kind,
  width = 56,
  height = 48,
  animate = true,
  className = '',
}: EntityPreviewProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let elapsed = 0;
    drawEntityPreview(ctx, kind, 0);

    if (!animate) return;
    const intervalMs = kind === 'goldenEntity' ? 140 : 190;
    const id = window.setInterval(() => {
      elapsed += intervalMs / 1000;
      drawEntityPreview(ctx, kind, elapsed);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [kind, animate]);

  return (
    <canvas
      ref={ref}
      width={112}
      height={96}
      style={{ width, height }}
      className={`pixelated block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

interface AltarWandIconProps {
  size?: number;
  className?: string;
}

export function AltarWandIconCanvas({ size = 24, className = '' }: AltarWandIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawAltarWandIcon(ctx);
  }, []);

  return (
    <canvas
      ref={ref}
      width={32}
      height={32}
      style={{ width: size, height: size }}
      className={`pixelated block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

interface DirtBlockIconProps {
  size?: number;
  className?: string;
}

export function DirtBlockIconCanvas({ size = 22, className = '' }: DirtBlockIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawDirtBlockIcon(ctx);
  }, []);

  return (
    <canvas
      ref={ref}
      width={24}
      height={24}
      style={{ width: size, height: size }}
      className={`pixelated block shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
