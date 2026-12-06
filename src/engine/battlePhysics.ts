import { RegionId } from '../types/game';

export type DestructiblePropKind = 'pillar' | 'rock' | 'crate';

export interface DestructibleArenaProp {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: DestructiblePropKind;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  color: string;
}

export interface ArenaCrater {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

export interface BeamStruggleState {
  active: boolean;
  x: number;
  y: number;
  playerColor: string;
  enemyColor: string;
  balance: number; // -1 enemy wins, +1 player wins
  timeLeft: number;
  maxTime: number;
  playerDamageBase: number;
  enemyDamageBase: number;
  playerTaps: number;
}

export function generateArenaDestructibleProps(
  regionId: RegionId,
  width: number,
  height: number
): DestructibleArenaProp[] {
  const isUrban =
    regionId === 'cidade_satan' ||
    regionId === 'escola_estrela_laranja' ||
    regionId === 'arena_torneio';
  const isAlien = regionId === 'terras_babidi' || regionId === 'interior_boo';

  const propColor = isAlien
    ? '#4C1D95'
    : isUrban
    ? '#64748B'
    : '#78350F';

  const kindA: DestructiblePropKind = isAlien ? 'pillar' : isUrban ? 'crate' : 'rock';
  const kindB: DestructiblePropKind = isAlien ? 'pillar' : isUrban ? 'pillar' : 'rock';

  return [
    {
      id: 'arena_prop_nw',
      x: Math.round(width * 0.2),
      y: Math.round(height * 0.34),
      radius: 26,
      kind: kindA,
      hp: 85,
      maxHp: 85,
      destroyed: false,
      color: propColor,
    },
    {
      id: 'arena_prop_ne',
      x: Math.round(width * 0.8),
      y: Math.round(height * 0.34),
      radius: 26,
      kind: kindB,
      hp: 85,
      maxHp: 85,
      destroyed: false,
      color: propColor,
    },
    {
      id: 'arena_prop_sw',
      x: Math.round(width * 0.24),
      y: Math.round(height * 0.76),
      radius: 28,
      kind: kindB,
      hp: 95,
      maxHp: 95,
      destroyed: false,
      color: propColor,
    },
    {
      id: 'arena_prop_se',
      x: Math.round(width * 0.76),
      y: Math.round(height * 0.76),
      radius: 28,
      kind: kindA,
      hp: 95,
      maxHp: 95,
      destroyed: false,
      color: propColor,
    },
  ];
}

export function damageArenaProp(prop: DestructibleArenaProp, dmg: number): boolean {
  if (prop.destroyed) return false;
  prop.hp = Math.max(0, prop.hp - Math.max(1, dmg));
  if (prop.hp <= 0) {
    prop.destroyed = true;
    return true;
  }
  return false;
}

export function createBeamStruggle(
  x: number,
  y: number,
  playerColor: string,
  enemyColor: string,
  playerDamageBase: number,
  enemyDamageBase: number
): BeamStruggleState {
  return {
    active: true,
    x,
    y,
    playerColor,
    enemyColor,
    balance: 0,
    timeLeft: 3.4,
    maxTime: 3.4,
    playerDamageBase,
    enemyDamageBase,
    playerTaps: 0,
  };
}

export function advanceBeamStruggle(
  struggle: BeamStruggleState,
  playerPush: number,
  enemyPush: number,
  dt: number
): { finished: boolean; winner: 'player' | 'enemy' | null } {
  if (!struggle.active) return { finished: true, winner: null };
  struggle.timeLeft = Math.max(0, struggle.timeLeft - dt);
  struggle.balance = Math.max(
    -1,
    Math.min(1, struggle.balance + (playerPush - enemyPush) * dt)
  );
  if (struggle.balance >= 0.98) {
    struggle.active = false;
    return { finished: true, winner: 'player' };
  }
  if (struggle.balance <= -0.98) {
    struggle.active = false;
    return { finished: true, winner: 'enemy' };
  }
  if (struggle.timeLeft <= 0) {
    struggle.active = false;
    return {
      finished: true,
      winner: struggle.balance >= 0 ? 'player' : 'enemy',
    };
  }
  return { finished: false, winner: null };
}
