import {
  Attributes,
  EquipmentState,
  InventoryItem,
  PlayerProgress,
  TransformationId,
} from '../types/game';
import { TRANSFORMATIONS } from '../combat/transformations';
import { computeSkillBonuses } from './rpgSystems';

export function getEquipmentBonuses(
  inventory: InventoryItem[],
  equipment: EquipmentState
): Attributes {
  const bonus: Attributes = {
    forca: 0,
    velocidade: 0,
    defesa: 0,
    energiaKi: 0,
    resistencia: 0,
  };

  const ids = [equipment.trajeId, equipment.acessorioId].filter(Boolean) as string[];
  for (const id of ids) {
    const item = inventory.find((it) => it.id === id);
    if (item?.statBonus) {
      bonus.forca += item.statBonus.forca ?? 0;
      bonus.velocidade += item.statBonus.velocidade ?? 0;
      bonus.defesa += item.statBonus.defesa ?? 0;
      bonus.energiaKi += item.statBonus.energiaKi ?? 0;
      bonus.resistencia += item.statBonus.resistencia ?? 0;
    }
  }
  return bonus;
}

export function getEffectiveAttributes(
  base: Attributes,
  inventory: InventoryItem[],
  equipment: EquipmentState,
  transformation: TransformationId = 'base',
  unlockedSkills: string[] = []
): Attributes {
  const eq = getEquipmentBonuses(inventory, equipment);
  const sk = computeSkillBonuses(unlockedSkills).attributes;
  const tr = TRANSFORMATIONS[transformation].multipliers;
  return {
    forca: Math.round((base.forca + eq.forca + sk.forca) * tr.forca),
    velocidade: Math.round((base.velocidade + eq.velocidade + sk.velocidade) * tr.velocidade),
    defesa: Math.round((base.defesa + eq.defesa + sk.defesa) * tr.defesa),
    energiaKi: Math.round((base.energiaKi + eq.energiaKi + sk.energiaKi) * tr.energiaKi),
    resistencia: Math.round(
      (base.resistencia + eq.resistencia + sk.resistencia) * (1 + (tr.defesa - 1) * 0.5)
    ),
  };
}

export function getCharacterScaledAttributes(
  baseStats: Attributes,
  level: number,
  transformation: TransformationId = 'base'
): Attributes {
  const levelFactor = 1 + (Math.max(1, level) - 1) * 0.1;
  const tr = TRANSFORMATIONS[transformation].multipliers;
  return {
    forca: Math.round(baseStats.forca * levelFactor * tr.forca),
    velocidade: Math.round(baseStats.velocidade * levelFactor * tr.velocidade),
    defesa: Math.round(baseStats.defesa * levelFactor * tr.defesa),
    energiaKi: Math.round(baseStats.energiaKi * levelFactor * tr.energiaKi),
    resistencia: Math.round(
      baseStats.resistencia * levelFactor * (1 + (tr.defesa - 1) * 0.5)
    ),
  };
}

export function getFighterAllowedTransformations(
  characterId: string,
  felipeUnlocked: TransformationId[]
): TransformationId[] {
  switch (characterId) {
    case 'felipe':
      return felipeUnlocked.length > 0 ? felipeUnlocked : ['base'];
    case 'vegetto':
      return ['base', 'ssj'];
    case 'goku':
      return ['base', 'ssj', 'ssj2', 'ssj3'];
    case 'gotenks':
      return ['base', 'ssj', 'ssj3'];
    case 'vegeta':
    case 'gohan':
      return ['base', 'ssj', 'ssj2'];
    case 'goten':
    case 'trunks':
      return ['base', 'ssj'];
    default:
      return ['base'];
  }
}

/**
 * Deterministic Power Level (Poder de Luta) formula grounded in attributes,
 * level, equipped gear, skill tree nodes, and active Saiyan transformation.
 */
export function calculatePowerLevel(
  level: number,
  base: Attributes,
  inventory: InventoryItem[],
  equipment: EquipmentState,
  transformation: TransformationId = 'base',
  unlockedSkills: string[] = []
): number {
  const eff = getEffectiveAttributes(base, inventory, equipment, transformation, unlockedSkills);
  const trMult = TRANSFORMATIONS[transformation].multipliers.powerMultiplier;
  const weightedSum =
    eff.forca * 145 +
    eff.velocidade * 125 +
    eff.defesa * 115 +
    eff.energiaKi * 155 +
    eff.resistencia * 120;
  return Math.round((weightedSum + level * 620) * trMult);
}

export function calculateMaxHp(attrs: Attributes, level: number): number {
  return 160 + attrs.resistencia * 7 + level * 14;
}

export function calculateMaxKi(attrs: Attributes): number {
  return 90 + attrs.energiaKi * 3.5;
}

export const HENCHMAN_ENEMY_IDS = new Set<string>([
  'bandit',
  'soldado_demonio',
  'soldado_freeza',
  'spopovich',
  'sorbet',
  'pui_pui',
  'yakon',
]);

export function isHenchmanEnemy(enemyId: string): boolean {
  return HENCHMAN_ENEMY_IDS.has(enemyId);
}

export interface PowerOverwhelmScale {
  plRatio: number;
  transformationPotency: number;
  overwhelmMult: number;
  armorBypass: number;
  guardChipMult: number;
  autoBreakGuardOnHeavy: boolean;
  disablePerfectGuard: boolean;
  disableEvasiveBurst: boolean;
  incomingHenchmanReduction: number;
}

/**
 * Scales combat impact according to active transformation potency and Power Level superiority.
 * Applies across all forms — including Normal (base), Oozaru, Ikari, SSJ, SSJ2, SSJ3, and Divino Cósmico.
 */
export function computePowerOverwhelmCombatScale(params: {
  attackerPowerLevel: number;
  defenderPowerLevel: number;
  attackerTransformation: TransformationId;
  attackerId: string;
  defenderId: string;
  isBossBattle: boolean;
}): PowerOverwhelmScale {
  const trMult =
    TRANSFORMATIONS[params.attackerTransformation]?.multipliers.powerMultiplier ?? 1;
  const transformationPotency = 1 + Math.max(0, trMult - 1) * 0.62;
  const plRatio = params.attackerPowerLevel / Math.max(1, params.defenderPowerLevel);
  const defenderIsHenchman = isHenchmanEnemy(params.defenderId) && !params.isBossBattle;
  const attackerIsHenchman = isHenchmanEnemy(params.attackerId) && !params.isBossBattle;

  let overwhelmMult = 1.0;
  if (defenderIsHenchman) {
    overwhelmMult =
      plRatio >= 1.0
        ? Math.min(8.5, 2.05 + Math.pow(plRatio - 1, 0.85) * 1.15)
        : Math.max(1.0, plRatio * 1.35);
  } else if (plRatio > 1.08) {
    overwhelmMult = Math.min(
      params.isBossBattle ? 2.35 : 3.6,
      1 + Math.log2(plRatio) * 0.62
    );
  }

  let armorBypass = 0;
  if (defenderIsHenchman) {
    armorBypass =
      plRatio >= 1.0
        ? Math.min(0.95, 0.55 + (plRatio - 1.0) * 0.22)
        : 0.25;
  } else if (plRatio > 1.15) {
    armorBypass = Math.min(0.5, (plRatio - 1.15) * 0.15);
  }

  const guardChipMult =
    defenderIsHenchman && plRatio >= 1.35
      ? Math.min(0.95, 0.35 + (plRatio - 1.35) * 0.18)
      : plRatio >= 1.9
      ? Math.min(0.68, 0.25 + (plRatio - 1.9) * 0.12)
      : 0.25;

  const autoBreakGuardOnHeavy = (defenderIsHenchman && plRatio >= 1.5) || plRatio >= 3.2;
  const disablePerfectGuard = defenderIsHenchman || plRatio >= 2.1;
  const disableEvasiveBurst = defenderIsHenchman || plRatio >= 2.2;
  const incomingHenchmanReduction =
    attackerIsHenchman && plRatio <= 0.5 ? 0.45 : 1.0;

  return {
    plRatio,
    transformationPotency,
    overwhelmMult,
    armorBypass,
    guardChipMult,
    autoBreakGuardOnHeavy,
    disablePerfectGuard,
    disableEvasiveBurst,
    incomingHenchmanReduction,
  };
}

export function grantExperience(
  progress: PlayerProgress,
  amount: number
): { updated: PlayerProgress; leveledUp: boolean; newLevel: number } {
  let xp = progress.xp + Math.max(0, Math.round(amount));
  let level = progress.level;
  let xpToNext = progress.xpToNext;
  let attributePoints = progress.attributePoints;
  let skillPoints = progress.skillPoints ?? 0;
  let leveledUp = false;

  const nextAttrs = { ...progress.attributes };

  while (xp >= xpToNext) {
    xp -= xpToNext;
    level += 1;
    attributePoints += 4;
    skillPoints += 1;
    xpToNext = Math.round(xpToNext * 1.28 + 80);
    // Natural Saiyan prodigy growth per level
    nextAttrs.forca += 3;
    nextAttrs.velocidade += 3;
    nextAttrs.defesa += 2;
    nextAttrs.energiaKi += 3;
    nextAttrs.resistencia += 3;
    leveledUp = true;
  }

  // Transformations unlock strictly upon completing the corresponding story episodes
  const unlockedT: TransformationId[] = ['base'];
  if (progress.storyFlags.includes('unlock_oozaru') || progress.storyFlags.includes('s2_ep88_done')) {
    unlockedT.push('oozaru');
  }
  if (progress.storyFlags.includes('unlock_ikari') || progress.storyFlags.includes('s2_ep98_done')) {
    unlockedT.push('ikari');
  }
  if (progress.storyFlags.includes('unlock_ssj') || progress.storyFlags.includes('s2_ep105_done')) {
    unlockedT.push('ssj');
  }
  if (progress.storyFlags.includes('unlock_ssj2') || progress.storyFlags.includes('s3_ep133_done')) {
    unlockedT.push('ssj2');
  }
  if (progress.storyFlags.includes('unlock_ssj3')) {
    unlockedT.push('ssj3');
  }
  if (
    progress.storyFlags.includes('unlock_divino_cosmico') ||
    progress.storyFlags.includes('unlock_ultimate')
  ) {
    unlockedT.push('divino_cosmico');
  }

  const nextHistory = [...(progress.powerHistory || [])];
  if (leveledUp) {
    const newPl = calculatePowerLevel(
      level,
      nextAttrs,
      [],
      { trajeId: null, acessorioId: null },
      'base',
      progress.unlockedSkills || []
    );
    nextHistory.push({
      label: `Alcançou Nível ${level}`,
      powerLevel: newPl,
      level,
      day: progress.worldDay ?? 1,
    });
    if (nextHistory.length > 24) {
      nextHistory.splice(0, nextHistory.length - 24);
    }
  }

  return {
    updated: {
      ...progress,
      level,
      xp,
      xpToNext,
      attributePoints,
      skillPoints,
      attributes: nextAttrs,
      unlockedTransformations: unlockedT,
      powerHistory: nextHistory,
    },
    leveledUp,
    newLevel: level,
  };
}
