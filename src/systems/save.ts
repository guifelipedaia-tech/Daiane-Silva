import {
  EquipmentState,
  FelipeCustomization,
  GameSettings,
  PlayerProgress,
  SaveData,
  TransformationId,
  TransformationMasteryEntry,
} from '../types/game';
import {
  TRANSFORMATIONS,
  getTransformationMasteryLevel,
} from '../combat/transformations';
import { normalizeSettings } from './controls';
import { createInitialInventory } from './inventory';

const AUTO_SAVE_KEY = 'dbz_ultimate_saiyajin_autosave_v1';
const MANUAL_SLOT_PREFIX = 'dbz_ultimate_saiyajin_slot_v1_';
export const CURRENT_SAVE_VERSION = 7;

const STARTER_TECHNIQUES: [string, string, string, string] = [
  'rajada_ki',
  'investida_relampago',
  'disparo_ki_focado',
  'chute_meteoro',
];

// Ordered completion flags for each of the 61 chapters in STORY_CHAPTERS
const CHAPTER_COMPLETION_FLAG_ORDER: string[] = [
  'met_gohan_videl', // Ep 1
  'videl_suspects', // Ep 2
  'welcomed_by_chichi', // Ep 3
  'met_goten_home', // Ep 4
  'heard_about_goku', // Ep 5
  'videl_rivalry_spark', // Ep 6
  'goten_sparring_done', // Ep 7
  'ep8_aura_control', // Ep 8
  'ep9_friendship_bond', // Ep 9
  'ep10_tournament_mentioned', // Ep 10
  'ep11_city_rescue', // Ep 11
  'ep12_part1_done', // Ep 12
  'ep13_saiyaman_secret', // Ep 13
  'ep14_videl_investigation', // Ep 14
  'ep15_saiyaman_discovered', // Ep 15
  'ep16_flight_deal', // Ep 16
  'ep17_videl_first_flight', // Ep 17
  'ep18_flight_secret_with_videl', // Ep 18
  'challenges_z_done', // Ep 19
  'videl_trained', // Ep 20
  'ep21_goku_return', // Ep 21
  'ep22_kaioshin_mystery', // Ep 22
  'ep23_preliminaries_done', // Ep 23
  'ep24_tournament_start', // Ep 24
  'ep25_first_matches', // Ep 25
  'videl_spopovich_done', // Ep 26
  'unlock_ssj', // Ep 27 (Felipe vs Rokan)
  'ep28_babidi_power', // Ep 28
  'dabura_defeated', // Ep 29 (Felipe vs Dabura)
  'ep30_babidi_ship', // Ep 30
  'ep31_warriors_clash', // Ep 31
  'ep32_vegeta_mystery', // Ep 32
  'ep33_boo_awakening', // Ep 33
  'ep34_uncontainable_power', // Ep 34
  'ep35_majin_teamup', // Ep 35
  'vegeta_sacrifice_seen', // Ep 36
  'ep37_goku_ssj3', // Ep 37
  'ep38_fusion_training', // Ep 38
  'ep38_felipe_true_reveal', // Ep 39
  'ep40_felipe_buys_time', // Ep 40
  'ep40_after_great_battle', // Ep 41
  'ep42_fusion_rhythm', // Ep 42
  'ep43_gotenks_born', // Ep 43
  'ep44_gotenks_vs_boo', // Ep 44
  'ep45_super_boo_emerges', // Ep 45
  'ep46_time_chamber', // Ep 46
  'ep47_super_boo_clash', // Ep 47
  'ep48_mystic_awakening', // Ep 48
  'ep49_absorption_danger', // Ep 49
  'ep50_vegeta_returns', // Ep 50
  'ep51_potara_union', // Ep 51
  'ep52_vegetto_supremo', // Ep 52
  'ep53_inside_boo', // Ep 53
  'ep54_kid_boo_born', // Ep 54
  'ep55_supreme_world', // Ep 55
  'ep56_goku_holds_line', // Ep 56
  'ep57_vegeta_stands', // Ep 57
  'ep58_earth_energy', // Ep 58
  'ep59_genki_dama_ready', // Ep 59
  'ep60_kid_boo_defeated', // Ep 60
  'ep61_epilogue_uub', // Ep 61
];

function migrateChapterIndexFromFlags(savedFlags: string[], oldIdx: number): number {
  if (savedFlags.includes('ep61_epilogue_uub')) {
    return CHAPTER_COMPLETION_FLAG_ORDER.length - 1;
  }
  for (let i = 0; i < CHAPTER_COMPLETION_FLAG_ORDER.length; i++) {
    if (!savedFlags.includes(CHAPTER_COMPLETION_FLAG_ORDER[i])) {
      return i;
    }
  }
  return Math.max(0, Math.min(CHAPTER_COMPLETION_FLAG_ORDER.length - 1, oldIdx));
}

export function syncUnlockedTransformationsWithFlags(storyFlags: string[]): TransformationId[] {
  const unlocked: TransformationId[] = ['base'];
  if (storyFlags.includes('unlock_oozaru') || storyFlags.includes('s2_ep88_done')) {
    unlocked.push('oozaru');
  }
  if (storyFlags.includes('unlock_ikari') || storyFlags.includes('s2_ep98_done')) {
    unlocked.push('ikari');
  }
  if (storyFlags.includes('unlock_ssj') || storyFlags.includes('s2_ep105_done')) {
    unlocked.push('ssj');
  }
  if (storyFlags.includes('unlock_ssj2') || storyFlags.includes('s3_ep133_done')) {
    unlocked.push('ssj2');
  }
  if (storyFlags.includes('unlock_ssj3')) unlocked.push('ssj3');
  if (storyFlags.includes('unlock_divino_cosmico') || storyFlags.includes('unlock_ultimate')) {
    unlocked.push('divino_cosmico');
  }
  return unlocked;
}

export function createDefaultProgress(): PlayerProgress {
  return {
    level: 1,
    xp: 0,
    xpToNext: 140,
    attributePoints: 2,
    skillPoints: 1,
    unlockedSkills: [],
    techniqueMastery: {},
    relationships: {
      gohan: { friendship: 25, rivalry: 5 },
      videl: { friendship: 10, rivalry: 15 },
      goten: { friendship: 20, rivalry: 10 },
      trunks: { friendship: 10, rivalry: 18 },
      vegeta: { friendship: 5, rivalry: 25 },
      piccolo: { friendship: 15, rivalry: 10 },
      goku: { friendship: 15, rivalry: 15 },
      chichi: { friendship: 25, rivalry: 0 },
    },
    reputation: 10,
    unlockedAchievements: [],
    discoveredMemories: [],
    completedChapterIds: [],
    playerDecisions: {},
    worldDay: 1,
    timeOfDay: 'manha',
    stats: {
      totalDamageDealt: 0,
      maxCombo: 0,
      perfectGuards: 0,
      zVanishes: 0,
      techniquesUsed: 0,
      defeats: 0,
      questsCompleted: 0,
    },
    powerHistory: [
      { label: 'Início na Escola Estrela Laranja', powerLevel: 27770, level: 1, day: 1 },
    ],
    attributes: {
      forca: 42,
      velocidade: 42,
      defesa: 38,
      energiaKi: 44,
      resistencia: 40,
    },
    zeni: 400,
    unlockedTransformations: ['base'],
    transformationMastery: { base: { xp: 0, level: 1 } },
    unlockedTechniques: [...STARTER_TECHNIQUES],
    unlockedKiColors: ['#38BDF8', '#FACC15'],
    storyChapterIndex: 0,
    storyFlags: [],
    discoveredRegions: ['cidade_satan', 'escola_estrela_laranja'],
    collectedSpotIds: [],
    completedQuests: [],
    questProgress: {},
    completedChallenges: [],
    trainingCounts: {
      combos: 0,
      velocidade: 0,
      defesa: 0,
      ki: 0,
      energia: 0,
      transformacoes: 0,
      fusao: 0,
    },
    tournamentWins: 0,
    battlesWon: 0,
    defeatedEnemies: {},
    survivalBestWave: 0,
    bossRushClearedTiers: [],
    currentRegion: 'escola_estrela_laranja',
    playerX: 320,
    playerY: 420,
    felipeFaintedAfterDabura: false,
    suspicion: 0,
    discreetMissionsCompleted: 0,
    schoolActivitiesCompleted: [],
    completedSpecialMissions: [],
    completedSeason1EpisodeIds: [],
    completedSeason2EpisodeIds: [],
    completedSeason3EpisodeIds: [],
    kiSuppressed: false,
    equippedDisguise: 'none',
    unlockedDisguises: ['none', 'uniforme_escola_discreto'],
    witnessMemories: [],
    infiltrationRecords: {},
    collectedIntelIds: [],
    freedPrisonerIds: [],
  };
}

export function createDefaultCustomization(): FelipeCustomization {
  return {
    outfitStyle: 'armadura_leve',
    primaryColor: '#1D3557',
    accentColor: '#F59E0B',
    accessory: 'braceletes_dourados',
    kiEffectColor: '#38BDF8',
    auraStyle: 'chama',
    hitEffectStyle: 'impacto',
    combatStyle: 'equilibrado',
    equippedTechniques: [...STARTER_TECHNIQUES],
    tailVisible: false, // Hidden at the beginning of the story
  };
}

export function createDefaultEquipment(): EquipmentState {
  return {
    trajeId: 'traje_saiyajin_leve',
    acessorioId: null,
  };
}

export function createDefaultSettings(): GameSettings {
  return normalizeSettings();
}

function normalizeEquippedTechniques(
  rawSlots?: string[]
): [string, string, string, string] {
  if (!Array.isArray(rawSlots) || rawSlots.length !== 4) {
    return [...STARTER_TECHNIQUES];
  }
  const isLegacyDuplicated =
    rawSlots[0] === 'rajada_ki' &&
    rawSlots[1] === 'investida_relampago' &&
    rawSlots[2] === 'rajada_ki' &&
    rawSlots[3] === 'investida_relampago';
  if (isLegacyDuplicated) {
    return [...STARTER_TECHNIQUES];
  }
  return [
    rawSlots[0] || STARTER_TECHNIQUES[0],
    rawSlots[1] || STARTER_TECHNIQUES[1],
    rawSlots[2] || STARTER_TECHNIQUES[2],
    rawSlots[3] || STARTER_TECHNIQUES[3],
  ];
}

export function hydrateSave(parsed: SaveData): SaveData {
  const defaults = createDefaultProgress();
  const baseAttrs = defaults.attributes;
  const savedAttrs = parsed.progress.attributes;
  const rawFlags = Array.isArray(parsed.progress.storyFlags) ? parsed.progress.storyFlags : [];
  const normalizedFlagsSet = new Set<string>(rawFlags);
  if (
    normalizedFlagsSet.has('ep25_first_matches') ||
    normalizedFlagsSet.has('rokan_defeated') ||
    normalizedFlagsSet.has('unlock_ssj') ||
    normalizedFlagsSet.has('dabura_defeated') ||
    normalizedFlagsSet.has('unlock_ssj2')
  ) {
    normalizedFlagsSet.add('unlock_oozaru');
  }
  if (normalizedFlagsSet.has('unlock_ultimate')) {
    normalizedFlagsSet.add('unlock_divino_cosmico');
  }
  const savedFlags = Array.from(normalizedFlagsSet);
  const oldVersion = parsed.version ?? 1;
  const needsRebalance = oldVersion < CURRENT_SAVE_VERSION;
  const lvlGrowth = Math.max(0, (parsed.progress.level ?? 1) - 1) * 3;
  const migratedChapterIdx =
    oldVersion < CURRENT_SAVE_VERSION
      ? migrateChapterIndexFromFlags(savedFlags, parsed.progress.storyChapterIndex ?? 0)
      : Math.max(
          0,
          Math.min(
            CHAPTER_COMPLETION_FLAG_ORDER.length - 1,
            parsed.progress.storyChapterIndex ?? 0
          )
        );
  const existingSkillPts = parsed.progress.skillPoints;
  const derivedSkillPts =
    existingSkillPts !== undefined
      ? existingSkillPts
      : Math.max(1, (parsed.progress.level ?? 1) - (parsed.progress.unlockedSkills?.length ?? 0));

  const savedUnlockedTechs = Array.isArray(parsed.progress.unlockedTechniques)
    ? parsed.progress.unlockedTechniques
    : [];
  const mergedUnlockedTechs = Array.from(new Set([...STARTER_TECHNIQUES, ...savedUnlockedTechs]));

  const migratedInventory =
    Array.isArray(parsed.inventory) && parsed.inventory.length > 0
      ? parsed.inventory
      : createInitialInventory();
  const migratedEquipment: EquipmentState = {
    ...createDefaultEquipment(),
    ...(parsed.equipment || {}),
  };

  const savedDefeated =
    parsed.progress.defeatedEnemies && typeof parsed.progress.defeatedEnemies === 'object'
      ? { ...parsed.progress.defeatedEnemies }
      : {};
  if (Object.keys(savedDefeated).length === 0 && savedFlags.length > 0) {
    const flagEnemyPairs: Array<[string, string]> = [
      ['met_gohan_videl', 'bandit'],
      ['videl_rivalry_spark', 'videl'],
      ['goten_sparring_done', 'goten'],
      ['challenges_z_done', 'trunks'],
      ['videl_trained', 'gohan'],
      ['ep21_goku_return', 'piccolo'],
      ['ep22_kaioshin_mystery', 'kaioh'],
      ['ep23_preliminaries_done', 'kuririn'],
      ['ep25_first_matches', 'vegeta'],
      ['videl_spopovich_done', 'spopovich'],
      ['rokan_defeated', 'rokan'],
      ['dabura_defeated', 'dabura'],
      ['ep31_warriors_clash', 'babidi'],
      ['unlock_ultimate', 'boo'],
      ['campaign_completed', 'boo'],
    ];
    for (const [flag, enemyId] of flagEnemyPairs) {
      if (savedFlags.includes(flag)) {
        savedDefeated[enemyId] = Math.max(savedDefeated[enemyId] ?? 0, 1);
      }
    }
  }

  const hydratedUnlockedTransforms = syncUnlockedTransformationsWithFlags(savedFlags);
  const rawTransformMastery = parsed.progress.transformationMastery;
  const hydratedTransformMastery: Partial<Record<TransformationId, TransformationMasteryEntry>> = {
    base: { xp: 0, level: 1 },
  };
  if (rawTransformMastery && typeof rawTransformMastery === 'object') {
    for (const formId of Object.keys(rawTransformMastery) as TransformationId[]) {
      const entry = rawTransformMastery[formId];
      if (!entry || typeof entry !== 'object') continue;
      const xp = Math.max(0, Math.round(Number(entry.xp) || 0));
      hydratedTransformMastery[formId] = {
        xp,
        level: getTransformationMasteryLevel(xp),
      };
    }
  }
  for (const formId of hydratedUnlockedTransforms) {
    if (!hydratedTransformMastery[formId]) {
      hydratedTransformMastery[formId] = { xp: 0, level: 1 };
    }
  }
  const masteryUnlockedSignatureTechs: string[] = [];
  for (const formId of Object.keys(hydratedTransformMastery) as TransformationId[]) {
    const entry = hydratedTransformMastery[formId];
    const sigId = TRANSFORMATIONS[formId]?.masterySignatureTechniqueId;
    if (entry && entry.level >= 3 && sigId) {
      masteryUnlockedSignatureTechs.push(sigId);
    }
  }
  const finalUnlockedTechs = Array.from(
    new Set([...mergedUnlockedTechs, ...masteryUnlockedSignatureTechs])
  );

  return {
    ...parsed,
    version: CURRENT_SAVE_VERSION,
    inventory: migratedInventory,
    equipment: migratedEquipment,
    progress: {
      ...defaults,
      ...parsed.progress,
      storyChapterIndex: migratedChapterIdx,
      storyFlags: savedFlags,
      skillPoints: derivedSkillPts,
      unlockedSkills: Array.isArray(parsed.progress.unlockedSkills)
        ? parsed.progress.unlockedSkills
        : [],
      unlockedTechniques: finalUnlockedTechs,
      techniqueMastery: parsed.progress.techniqueMastery || {},
      relationships: {
        ...defaults.relationships,
        ...(parsed.progress.relationships || {}),
      },
      reputation: parsed.progress.reputation ?? defaults.reputation,
      unlockedAchievements: Array.isArray(parsed.progress.unlockedAchievements)
        ? parsed.progress.unlockedAchievements
        : [],
      discoveredMemories: Array.isArray(parsed.progress.discoveredMemories)
        ? parsed.progress.discoveredMemories
        : [],
      completedChapterIds: Array.isArray(parsed.progress.completedChapterIds)
        ? parsed.progress.completedChapterIds
        : [],
      playerDecisions: parsed.progress.playerDecisions || {},
      worldDay: parsed.progress.worldDay ?? 1,
      timeOfDay: parsed.progress.timeOfDay || 'manha',
      stats: {
        ...defaults.stats,
        ...(parsed.progress.stats || {}),
      },
      powerHistory:
        Array.isArray(parsed.progress.powerHistory) && parsed.progress.powerHistory.length > 0
          ? parsed.progress.powerHistory
          : defaults.powerHistory,
      unlockedTransformations: hydratedUnlockedTransforms,
      transformationMastery: hydratedTransformMastery,
      discoveredRegions: Array.from(
        new Set([
          ...defaults.discoveredRegions,
          ...(Array.isArray(parsed.progress.discoveredRegions)
            ? parsed.progress.discoveredRegions
            : []),
        ])
      ),
      defeatedEnemies: savedDefeated,
      survivalBestWave: parsed.progress.survivalBestWave ?? 0,
      bossRushClearedTiers: Array.isArray(parsed.progress.bossRushClearedTiers)
        ? parsed.progress.bossRushClearedTiers
        : [],
      suspicion: Math.max(0, Math.min(100, parsed.progress.suspicion ?? 0)),
      discreetMissionsCompleted: parsed.progress.discreetMissionsCompleted ?? 0,
      schoolActivitiesCompleted: Array.isArray(parsed.progress.schoolActivitiesCompleted)
        ? parsed.progress.schoolActivitiesCompleted
        : [],
      completedSpecialMissions: Array.isArray(parsed.progress.completedSpecialMissions)
        ? parsed.progress.completedSpecialMissions
        : [],
      completedSeason1EpisodeIds: Array.isArray(parsed.progress.completedSeason1EpisodeIds)
        ? parsed.progress.completedSeason1EpisodeIds
        : [],
      completedSeason2EpisodeIds: Array.isArray(parsed.progress.completedSeason2EpisodeIds)
        ? parsed.progress.completedSeason2EpisodeIds
        : [],
      completedSeason3EpisodeIds: Array.isArray(parsed.progress.completedSeason3EpisodeIds)
        ? parsed.progress.completedSeason3EpisodeIds
        : [],
      trainingCounts: {
        ...defaults.trainingCounts,
        ...(parsed.progress.trainingCounts || {}),
      },
      attributes: needsRebalance
        ? {
            forca: Math.max(baseAttrs.forca + lvlGrowth, savedAttrs?.forca ?? 0),
            velocidade: Math.max(baseAttrs.velocidade + lvlGrowth, savedAttrs?.velocidade ?? 0),
            defesa: Math.max(baseAttrs.defesa + lvlGrowth, savedAttrs?.defesa ?? 0),
            energiaKi: Math.max(baseAttrs.energiaKi + lvlGrowth, savedAttrs?.energiaKi ?? 0),
            resistencia: Math.max(baseAttrs.resistencia + lvlGrowth, savedAttrs?.resistencia ?? 0),
          }
        : {
            forca: Math.max(baseAttrs.forca, savedAttrs?.forca ?? 0),
            velocidade: Math.max(baseAttrs.velocidade, savedAttrs?.velocidade ?? 0),
            defesa: Math.max(baseAttrs.defesa, savedAttrs?.defesa ?? 0),
            energiaKi: Math.max(baseAttrs.energiaKi, savedAttrs?.energiaKi ?? 0),
            resistencia: Math.max(baseAttrs.resistencia, savedAttrs?.resistencia ?? 0),
          },
      kiSuppressed: Boolean(parsed.progress.kiSuppressed ?? defaults.kiSuppressed),
      equippedDisguise: parsed.progress.equippedDisguise ?? defaults.equippedDisguise ?? 'none',
      unlockedDisguises: Array.from(
        new Set([
          ...(defaults.unlockedDisguises || ['none']),
          ...(Array.isArray(parsed.progress.unlockedDisguises)
            ? parsed.progress.unlockedDisguises
            : []),
        ])
      ),
      witnessMemories: Array.isArray(parsed.progress.witnessMemories)
        ? parsed.progress.witnessMemories
        : defaults.witnessMemories || [],
      infiltrationRecords: parsed.progress.infiltrationRecords || defaults.infiltrationRecords || {},
      collectedIntelIds: Array.isArray(parsed.progress.collectedIntelIds)
        ? parsed.progress.collectedIntelIds
        : defaults.collectedIntelIds || [],
      freedPrisonerIds: Array.isArray(parsed.progress.freedPrisonerIds)
        ? parsed.progress.freedPrisonerIds
        : defaults.freedPrisonerIds || [],
    },
    customization: {
      ...createDefaultCustomization(),
      ...(parsed.customization || {}),
      equippedTechniques: normalizeEquippedTechniques(parsed.customization?.equippedTechniques),
    },
    settings: normalizeSettings(parsed.settings),
  };
}

export function createFreshSaveData(slotName = 'Nova Jornada'): SaveData {
  return {
    version: CURRENT_SAVE_VERSION,
    savedAt: new Date().toISOString(),
    slotName,
    progress: createDefaultProgress(),
    customization: createDefaultCustomization(),
    inventory: createInitialInventory(),
    equipment: createDefaultEquipment(),
    settings: createDefaultSettings(),
  };
}

export function saveAuto(data: SaveData): { ok: boolean; error?: string } {
  try {
    const payload: SaveData = {
      ...data,
      version: CURRENT_SAVE_VERSION,
      savedAt: new Date().toISOString(),
      slotName: 'Salvamento Automático',
    };
    localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Falha ao salvar automaticamente.',
    };
  }
}

export function loadAuto(): SaveData | null {
  try {
    const raw = localStorage.getItem(AUTO_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || !parsed.progress || !parsed.customization) return null;
    return hydrateSave(parsed);
  } catch {
    return null;
  }
}

export function saveManualSlot(
  slotIndex: 1 | 2 | 3,
  data: SaveData
): { ok: boolean; error?: string } {
  try {
    const payload: SaveData = {
      ...data,
      version: CURRENT_SAVE_VERSION,
      savedAt: new Date().toISOString(),
      slotName: `Slot ${slotIndex} · Nv. ${data.progress.level}`,
    };
    localStorage.setItem(`${MANUAL_SLOT_PREFIX}${slotIndex}`, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Espaço de armazenamento indisponível.',
    };
  }
}

export function loadManualSlot(slotIndex: 1 | 2 | 3): SaveData | null {
  try {
    const raw = localStorage.getItem(`${MANUAL_SLOT_PREFIX}${slotIndex}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveData;
    if (!parsed || !parsed.progress || !parsed.customization) return null;
    return hydrateSave(parsed);
  } catch {
    return null;
  }
}

export function listAllSaves(): Array<{ id: string; label: string; data: SaveData | null }> {
  return [
    { id: 'auto', label: 'Salvamento Automático', data: loadAuto() },
    { id: 'slot1', label: 'Slot Manual 1', data: loadManualSlot(1) },
    { id: 'slot2', label: 'Slot Manual 2', data: loadManualSlot(2) },
    { id: 'slot3', label: 'Slot Manual 3', data: loadManualSlot(3) },
  ];
}
