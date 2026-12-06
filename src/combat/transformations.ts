import {
  TransformationDef,
  TransformationId,
  TransformationMasteryEntry,
  TransformationMasteryLevel,
} from '../types/game';

export const TRANSFORMATIONS: Record<TransformationId, TransformationDef> = {
  base: {
    id: 'base',
    name: 'Forma Normal',
    shortName: 'Normal',
    description:
      'Forma base equilibrada de Felipe. Ideal para ocultar sua aura Saiyajin, manter a suspeita baixa na escola e conservar energia.',
    requiredLevel: 1,
    minKiToActivate: 0,
    kiDrainPerSec: 0,
    auraColor: '#38BDF8',
    auraInnerColor: '#BAE6FD',
    hairColor: '#111827',
    eyeColor: '#1E293B',
    hasLightning: false,
    multipliers: {
      forca: 1.0,
      velocidade: 1.0,
      defesa: 1.0,
      energiaKi: 1.0,
      powerMultiplier: 1.0,
    },
    combatBonus: 'Recuperação natural de Ki estável e controle discreto da cauda Saiyajin.',
    masterySignatureTechniqueId: 'pulso_sereno_base',
  },
  oozaru: {
    id: 'oozaru',
    name: 'Oozaru Controlado',
    shortName: 'Oozaru',
    description:
      'Poder ancestral da cauda Saiyajin desperto sob luz lunar. Felipe canaliza a força brutal do Grande Macaco sem perder a consciência.',
    requiredLevel: 5,
    storyUnlockFlag: 'unlock_oozaru',
    unlockEpisodeNumber: 25,
    unlockEpisodeLabel: 'Campanha Cap. 25 / 2ª Temp. Ep. 88 · Oozaru Controlado',
    minKiToActivate: 28,
    kiDrainPerSec: 1.8,
    auraColor: '#D97706',
    auraInnerColor: '#FDE68A',
    hairColor: '#78350F',
    eyeColor: '#EF4444',
    hasLightning: false,
    multipliers: {
      forca: 1.38,
      velocidade: 1.15,
      defesa: 1.42,
      energiaKi: 1.25,
      powerMultiplier: 1.65,
    },
    combatBonus: '+42% Defesa e +38% Força bruta com resistência elevada contra atordoamentos.',
    masterySignatureTechniqueId: 'rugido_lunar_oozaru',
  },
  ikari: {
    id: 'ikari',
    name: 'Ikari',
    shortName: 'Ikari',
    description:
      'Despertar da força ancestral Saiyajin em forma base: mantém os cabelos escuros de Felipe, acende olhos dourados e libera aura verde-esmeralda com grande salto físico.',
    requiredLevel: 10,
    storyUnlockFlag: 'unlock_ikari',
    unlockEpisodeNumber: 98,
    unlockEpisodeLabel: '2ª Temporada · Episódio 98 (O Poder da Terceira Esfera)',
    minKiToActivate: 32,
    kiDrainPerSec: 2.2,
    auraColor: '#22C55E',
    auraInnerColor: '#FEF08A',
    hairColor: '#111827',
    eyeColor: '#FACC15',
    hasLightning: false,
    multipliers: {
      forca: 1.48,
      velocidade: 1.38,
      defesa: 1.36,
      energiaKi: 1.32,
      powerMultiplier: 1.82,
    },
    combatBonus: '+48% Força física e +38% Velocidade mantendo o corpo base e pressão instintiva.',
    masterySignatureTechniqueId: 'impulso_primordial_ikari',
  },
  ssj: {
    id: 'ssj',
    name: 'Super Saiyajin',
    shortName: 'SSJ',
    description:
      'Desperta o sangue Saiyajin com cabelos dourados, aura flamejante e velocidade explosiva.',
    requiredLevel: 6,
    storyUnlockFlag: 'unlock_ssj',
    unlockEpisodeNumber: 27,
    unlockEpisodeLabel: 'Campanha Cap. 27 (T1 Ep. 76) / 2ª Temp. Ep. 105 · Super Saiyajin',
    minKiToActivate: 35,
    kiDrainPerSec: 2.0,
    auraColor: '#FACC15',
    auraInnerColor: '#FEF08A',
    hairColor: '#FDE047',
    eyeColor: '#10B981',
    hasLightning: false,
    multipliers: {
      forca: 1.5,
      velocidade: 1.42,
      defesa: 1.32,
      energiaKi: 1.48,
      powerMultiplier: 1.95,
    },
    combatBonus: '+50% Força e velocidade ampliada com aura dourada flamejante.',
    masterySignatureTechniqueId: 'rajada_dourada_ssj',
  },
  ssj2: {
    id: 'ssj2',
    name: 'Super Saiyajin 2',
    shortName: 'SSJ2',
    description:
      'Evolução elétrica além do Super Saiyajin. Aura dourada com relâmpagos azuis intensos — inicialmente instável ao despertar, ganhando estabilidade com controle e maestria.',
    requiredLevel: 9,
    storyUnlockFlag: 'unlock_ssj2',
    unlockEpisodeNumber: 29,
    unlockEpisodeLabel: 'Cap. 29 (vs. Dabura) / 2ª Temp. Ep. 133 (Saga Golden Freeza)',
    minKiToActivate: 50,
    kiDrainPerSec: 3.1,
    auraColor: '#38BDF8',
    auraInnerColor: '#E0F2FE',
    hairColor: '#FACC15',
    eyeColor: '#059669',
    hasLightning: true,
    multipliers: {
      forca: 1.85,
      velocidade: 1.68,
      defesa: 1.55,
      energiaKi: 1.9,
      powerMultiplier: 2.75,
    },
    combatBonus: '+85% Força, aura elétrica intensa e alto dano em finalizações (aprimorável com Maestria).',
    masterySignatureTechniqueId: 'relampago_final_ssj2',
  },
  ssj3: {
    id: 'ssj3',
    name: 'Super Saiyajin 3',
    shortName: 'SSJ3',
    description:
      'Transformação extrema forjada no limite da Sala do Tempo e da batalha contra Super Boo. Cabelos longos dourados e pressão avassaladora.',
    requiredLevel: 14,
    storyUnlockFlag: 'unlock_ssj3',
    unlockEpisodeNumber: 47,
    unlockEpisodeLabel: 'Episódio 47 · Super Gotenks & Felipe na Sala do Tempo',
    minKiToActivate: 64,
    kiDrainPerSec: 4.3,
    auraColor: '#F59E0B',
    auraInnerColor: '#FEF9C3',
    hairColor: '#FDE047',
    eyeColor: '#0EA5E9',
    hasLightning: true,
    multipliers: {
      forca: 2.25,
      velocidade: 1.95,
      defesa: 1.82,
      energiaKi: 2.2,
      powerMultiplier: 3.55,
    },
    combatBonus: '+125% Força de impacto e ondas sísmicas em combos pesados.',
    masterySignatureTechniqueId: 'punho_sismico_ssj3',
  },
  divino_cosmico: {
    id: 'divino_cosmico',
    name: 'Divino Cósmico',
    shortName: 'Divino',
    description:
      'A forma exclusiva suprema de Felipe Nagatu: une serenidade absoluta, energia estelar violeta-prateada e o poder herdado para encerrar a crise de Majin Boo.',
    requiredLevel: 18,
    storyUnlockFlag: 'unlock_divino_cosmico',
    unlockEpisodeNumber: 60,
    unlockEpisodeLabel: 'Episódio 60 · Clímax Final Contra Kid Boo',
    minKiToActivate: 75,
    kiDrainPerSec: 3.8,
    auraColor: '#A855F7',
    auraInnerColor: '#E0F2FE',
    hairColor: '#E2E8F0',
    eyeColor: '#38BDF8',
    hasLightning: true,
    multipliers: {
      forca: 2.65,
      velocidade: 2.25,
      defesa: 2.15,
      energiaKi: 2.75,
      powerMultiplier: 4.6,
    },
    combatBonus: '+165% Poder Cósmico total, consumo otimizado de Ki e técnicas supremas.',
    masterySignatureTechniqueId: 'juizo_estelar_nagatu',
  },
};

export const TRANSFORMATION_ORDER: TransformationId[] = [
  'base',
  'oozaru',
  'ssj',
  'ssj2',
  'ssj3',
  'divino_cosmico',
];

export const ALL_TRANSFORMATION_ORDER: TransformationId[] = [
  'base',
  'oozaru',
  'ikari',
  'ssj',
  'ssj2',
  'ssj3',
  'divino_cosmico',
];

export interface Season2TransformationMilestone {
  transformationId: TransformationId;
  unlockEpisode: number;
  sagaLabel: string;
  unlockCondition: string;
  notes: string;
}

export const SEASON2_TRANSFORMATION_PROGRESSION: Season2TransformationMilestone[] = [
  {
    transformationId: 'oozaru',
    unlockEpisode: 88,
    sagaLabel: 'Dragon Ball Daima (Ep. 81–100)',
    unlockCondition: 'Cena de despertar e domínio lunar consciente no Reino dos Demônios (Ep. 88)',
    notes: 'Felipe aprende a controlar a força primitiva sem perder a consciência; disponível nas lutas seguintes.',
  },
  {
    transformationId: 'ikari',
    unlockEpisode: 98,
    sagaLabel: 'Dragon Ball Daima (Ep. 81–100)',
    unlockCondition: 'Despertar ancestral protegendo Goku e Panzy na 3ª Esfera (Ep. 98)',
    notes: 'Mantém a aparência base (cabelos escuros) com olhos dourados e aura esmeralda, elevando força e velocidade.',
  },
  {
    transformationId: 'ssj',
    unlockEpisode: 105,
    sagaLabel: 'Transição para Batalha dos Deuses (Ep. 101–105)',
    unlockCondition: 'Consolidação da aura dourada durante a sincronização dos seis Saiyajins (Ep. 105)',
    notes: 'Felipe domina plenamente a forma Super Saiyajin para os confrontos contra Bills e a Batalha dos Deuses.',
  },
  {
    transformationId: 'ssj2',
    unlockEpisode: 133,
    sagaLabel: 'Saga Golden Freeza (Ep. 121–135)',
    unlockCondition: 'Despertar no limite contra Golden Freeza (Ep. 133)',
    notes: 'Aura dourada com relâmpagos azuis; inicialmente instável e com controle limitado até evoluir em Maestria.',
  },
];

export const TRANSFORMATION_MASTERY_THRESHOLDS = {
  level2: 100,
  level3: 250,
} as const;

export const TRANSFORMATION_MASTERY_TIER_NAMES: Record<TransformationMasteryLevel, string> = {
  1: 'Despertar',
  2: 'Controle',
  3: 'Maestria',
};

export interface TransformationMasteryModifiers {
  level: TransformationMasteryLevel;
  tierName: string;
  xp: number;
  nextTarget: number | null;
  kiDrainMult: number;
  activationCostMult: number;
  transformSpeedMult: number;
  hasSpecialAnimation: boolean;
  signatureTechId?: string;
}

export function getTransformationMasteryLevel(xp: number): TransformationMasteryLevel {
  if (xp >= TRANSFORMATION_MASTERY_THRESHOLDS.level3) return 3;
  if (xp >= TRANSFORMATION_MASTERY_THRESHOLDS.level2) return 2;
  return 1;
}

export function getTransformationMasteryModifiers(
  masteryMap: Partial<Record<TransformationId, TransformationMasteryEntry>> | undefined,
  id: TransformationId
): TransformationMasteryModifiers {
  const rawXp = Math.max(0, Math.round(masteryMap?.[id]?.xp ?? 0));
  const level = getTransformationMasteryLevel(rawXp);
  const signatureTechId = TRANSFORMATIONS[id]?.masterySignatureTechniqueId;

  if (level === 3) {
    return {
      level: 3,
      tierName: TRANSFORMATION_MASTERY_TIER_NAMES[3],
      xp: rawXp,
      nextTarget: null,
      kiDrainMult: 0.35,
      activationCostMult: 0.55,
      transformSpeedMult: 1.45,
      hasSpecialAnimation: true,
      signatureTechId,
    };
  }
  if (level === 2) {
    return {
      level: 2,
      tierName: TRANSFORMATION_MASTERY_TIER_NAMES[2],
      xp: rawXp,
      nextTarget: TRANSFORMATION_MASTERY_THRESHOLDS.level3,
      kiDrainMult: 0.62,
      activationCostMult: 0.78,
      transformSpeedMult: 1.25,
      hasSpecialAnimation: false,
      signatureTechId,
    };
  }
  return {
    level: 1,
    tierName: TRANSFORMATION_MASTERY_TIER_NAMES[1],
    xp: rawXp,
    nextTarget: TRANSFORMATION_MASTERY_THRESHOLDS.level2,
    kiDrainMult: 1.0,
    activationCostMult: 1.0,
    transformSpeedMult: 1.0,
    hasSpecialAnimation: false,
    signatureTechId,
  };
}

export function recordTransformationMasteryUsage(
  masteryMap: Partial<Record<TransformationId, TransformationMasteryEntry>> | undefined,
  gains: Partial<Record<TransformationId, number>> | undefined
): {
  updated: Partial<Record<TransformationId, TransformationMasteryEntry>>;
  leveledUpForms: Array<{
    id: TransformationId;
    newLevel: TransformationMasteryLevel;
    tierName: string;
    signatureTechId?: string;
  }>;
} {
  const updated: Partial<Record<TransformationId, TransformationMasteryEntry>> = {};
  if (masteryMap) {
    for (const key of Object.keys(masteryMap) as TransformationId[]) {
      const entry = masteryMap[key];
      if (!entry) continue;
      const xp = Math.max(0, Math.round(entry.xp ?? 0));
      updated[key] = { xp, level: getTransformationMasteryLevel(xp) };
    }
  }
  if (!updated.base) {
    updated.base = { xp: 0, level: 1 };
  }

  const leveledUpForms: Array<{
    id: TransformationId;
    newLevel: TransformationMasteryLevel;
    tierName: string;
    signatureTechId?: string;
  }> = [];

  if (!gains) {
    return { updated, leveledUpForms };
  }

  for (const formId of Object.keys(gains) as TransformationId[]) {
    const delta = Math.max(0, Math.round(gains[formId] ?? 0));
    if (delta <= 0) continue;
    const prevEntry = updated[formId] ?? { xp: 0, level: 1 as TransformationMasteryLevel };
    const prevLevel = getTransformationMasteryLevel(prevEntry.xp);
    const nextXp = prevEntry.xp + delta;
    const nextLevel = getTransformationMasteryLevel(nextXp);
    updated[formId] = { xp: nextXp, level: nextLevel };
    if (nextLevel > prevLevel) {
      leveledUpForms.push({
        id: formId,
        newLevel: nextLevel,
        tierName: TRANSFORMATION_MASTERY_TIER_NAMES[nextLevel],
        signatureTechId:
          nextLevel === 3 ? TRANSFORMATIONS[formId]?.masterySignatureTechniqueId : undefined,
      });
    }
  }

  return { updated, leveledUpForms };
}

export function getNextUnlockedTransformation(
  current: TransformationId,
  unlocked: TransformationId[]
): TransformationId {
  const valid = ALL_TRANSFORMATION_ORDER.filter((id) => unlocked.includes(id));
  if (valid.length <= 1) return 'base';
  const idx = valid.indexOf(current);
  return valid[(idx + 1) % valid.length];
}
