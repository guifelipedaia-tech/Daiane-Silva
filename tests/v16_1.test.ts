import test from 'node:test';
import assert from 'node:assert/strict';

import { DIALOGUES, SIDE_QUESTS, STORY_CHAPTERS } from '../src/story/campaign';
import {
  SEASON1_EPISODES,
  SPECIAL_SAGA_MISSIONS,
  buildSeason1EpisodeDialogue,
} from '../src/story/season1Data';
import { REGIONS } from '../src/world/regions';
import { INTERIORS } from '../src/world/interiors';
import { TECHNIQUES } from '../src/combat/techniques';
import {
  TRANSFORMATION_MASTERY_THRESHOLDS,
  TRANSFORMATION_ORDER,
  TRANSFORMATIONS,
  getNextUnlockedTransformation,
  getTransformationMasteryLevel,
  getTransformationMasteryModifiers,
  recordTransformationMasteryUsage,
} from '../src/combat/transformations';
import { CHARACTERS } from '../src/characters/characters';
import {
  BESTIARY_ORDER,
  SKILL_TREE,
  getBestiaryEntry,
} from '../src/systems/rpgSystems';
import {
  BOSS_RUSH_TRAILS,
  CHALLENGES,
  SURVIVAL_GAUNTLET,
  createNewTournamentBracket,
} from '../src/systems/modes';
import { DIFFICULTY_META } from '../src/systems/controls';
import {
  calculateMaxHp,
  calculatePowerLevel,
  getCharacterScaledAttributes,
  getEffectiveAttributes,
  getFighterAllowedTransformations,
} from '../src/systems/progression';
import {
  CURRENT_SAVE_VERSION,
  createFreshSaveData,
  hydrateSave,
  saveAuto,
  loadAuto,
  saveManualSlot,
  loadManualSlot,
  syncUnlockedTransformationsWithFlags,
} from '../src/systems/save';
import { RegionId, SaveData, TransformationId } from '../src/types/game';

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mockStorage as Storage;
  return store;
}

test('V16.1 · Migrações de salvamento v1 a v7 preservam progresso, normalizam flags e mantêm versão 7', () => {
  assert.equal(CURRENT_SAVE_VERSION, 7);

  const base = createFreshSaveData();

  for (const oldVersion of [1, 2, 3, 4, 5, 6, 7]) {
    const legacy = {
      version: oldVersion,
      savedAt: '2026-01-15T12:00:00.000Z',
      slotName: `Save v${oldVersion}`,
      progress: {
        ...base.progress,
        level: 10,
        storyChapterIndex: 28,
        storyFlags: [
          'met_gohan_videl',
          'ep25_first_matches',
          'unlock_ssj',
          'dabura_defeated',
          'unlock_ssj2',
          'unlock_ultimate',
        ],
        unlockedTechniques: ['rajada_ki', 'investida_relampago'],
        discoveredRegions: ['escola_estrela_laranja'] as RegionId[],
        defeatedEnemies: oldVersion >= 5 ? { bandit: 4, dabura: 1 } : undefined,
        suspicion: oldVersion >= 6 ? 42 : undefined,
        completedSeason1EpisodeIds: oldVersion >= 7 ? ['s1_ep01', 's1_ep76'] : undefined,
        completedSpecialMissions: oldVersion >= 7 ? ['mission_controle_oozaru'] : undefined,
      },
      customization: {
        ...base.customization,
        equippedTechniques: [
          'rajada_ki',
          'investida_relampago',
          'rajada_ki',
          'investida_relampago',
        ],
      },
      settings: base.settings,
    } as unknown as SaveData;

    const migrated = hydrateSave(legacy);

    assert.equal(migrated.version, CURRENT_SAVE_VERSION);
    assert.ok(Array.isArray(migrated.inventory) && migrated.inventory.length > 0);
    assert.equal(migrated.equipment.trajeId, 'traje_saiyajin_leve');
    assert.equal(
      new Set(migrated.customization.equippedTechniques).size,
      4,
      `Slots duplicados não reparados na versão ${oldVersion}`
    );
    assert.ok(migrated.progress.storyFlags.includes('unlock_oozaru'));
    assert.ok(migrated.progress.storyFlags.includes('unlock_divino_cosmico'));
    assert.deepEqual(migrated.progress.unlockedTransformations, [
      'base',
      'oozaru',
      'ssj',
      'ssj2',
      'divino_cosmico',
    ]);
    assert.ok(migrated.progress.discoveredRegions.includes('cidade_satan'));
    assert.ok(migrated.progress.discoveredRegions.includes('escola_estrela_laranja'));
    assert.ok(migrated.progress.defeatedEnemies.dabura >= 1);
    assert.ok(migrated.progress.attributes.forca >= base.progress.attributes.forca);
  }

  // Round-trip saveAuto / loadAuto and saveManualSlot / loadManualSlot preserving v7
  installMockLocalStorage();
  const dirtySave: SaveData = {
    ...base,
    version: 5,
    progress: {
      ...base.progress,
      level: 14,
      storyFlags: ['ep25_first_matches', 'unlock_ssj', 'unlock_ssj2', 'unlock_ssj3'],
      completedSeason1EpisodeIds: ['s1_ep25', 's1_ep76'],
      completedSpecialMissions: ['mission_ep76_despertar_ssj'],
    },
  };
  assert.equal(saveAuto(dirtySave).ok, true);
  const loadedAuto = loadAuto();
  assert.ok(loadedAuto);
  assert.equal(loadedAuto.version, CURRENT_SAVE_VERSION);
  assert.deepEqual(loadedAuto.progress.completedSeason1EpisodeIds, ['s1_ep25', 's1_ep76']);
  assert.deepEqual(loadedAuto.progress.unlockedTransformations, [
    'base',
    'oozaru',
    'ssj',
    'ssj2',
    'ssj3',
  ]);

  assert.equal(saveManualSlot(2, dirtySave).ok, true);
  const loadedSlot = loadManualSlot(2);
  assert.ok(loadedSlot);
  assert.equal(loadedSlot.version, CURRENT_SAVE_VERSION);
  assert.equal(loadedSlot.slotName, 'Slot 2 · Nv. 14');
});

test('V16.1 · Sequência das 6 transformações respeita cronologia, escalonamento de poder e ciclo completo', () => {
  assert.deepEqual(TRANSFORMATION_ORDER, [
    'base',
    'oozaru',
    'ssj',
    'ssj2',
    'ssj3',
    'divino_cosmico',
  ]);

  const oozaruEp = TRANSFORMATIONS.oozaru.unlockEpisodeNumber ?? 0;
  const ssjEp = TRANSFORMATIONS.ssj.unlockEpisodeNumber ?? 0;
  const ssj2Ep = TRANSFORMATIONS.ssj2.unlockEpisodeNumber ?? 0;
  const ssj3Ep = TRANSFORMATIONS.ssj3.unlockEpisodeNumber ?? 0;
  const divinoEp = TRANSFORMATIONS.divino_cosmico.unlockEpisodeNumber ?? 0;

  assert.deepEqual([oozaruEp, ssjEp, ssj2Ep, ssj3Ep, divinoEp], [25, 27, 29, 47, 60]);

  const fresh = createFreshSaveData();
  const fullFlags = [
    'unlock_oozaru',
    'unlock_ssj',
    'unlock_ssj2',
    'unlock_ssj3',
    'unlock_divino_cosmico',
  ];
  const allUnlocked = syncUnlockedTransformationsWithFlags(fullFlags);
  assert.deepEqual(allUnlocked, TRANSFORMATION_ORDER);

  // Cycle through all 6 forms and return to base
  let cursor: TransformationId = 'base';
  const visited: TransformationId[] = [cursor];
  for (let i = 0; i < TRANSFORMATION_ORDER.length; i++) {
    cursor = getNextUnlockedTransformation(cursor, allUnlocked);
    visited.push(cursor);
  }
  assert.deepEqual(visited, [...TRANSFORMATION_ORDER, 'base']);

  // Power level and effective attributes must grow strictly across the 6 forms
  let prevPower = 0;
  for (const formId of TRANSFORMATION_ORDER) {
    const attrs = getEffectiveAttributes(
      fresh.progress.attributes,
      fresh.inventory,
      fresh.equipment,
      formId,
      []
    );
    const power = calculatePowerLevel(
      18,
      fresh.progress.attributes,
      fresh.inventory,
      fresh.equipment,
      formId,
      []
    );
    assert.ok(attrs.forca > 0 && attrs.energiaKi > 0);
    assert.ok(
      power > prevPower,
      `Poder de ${formId} (${power}) deve superar forma anterior (${prevPower})`
    );
    prevPower = power;
  }
});

test('V16.1 · Todos os 61 capítulos da campanha possuem diálogos, oradores, regiões, interiores e arenas válidos', () => {
  assert.equal(STORY_CHAPTERS.length, 61);

  const ids = new Set<string>();
  const speakerIdsToCheck = new Set<string>();

  for (let i = 0; i < STORY_CHAPTERS.length; i++) {
    const ch = STORY_CHAPTERS[i];
    assert.equal(ch.number, i + 1, `Capítulo no índice ${i} deve ter number=${i + 1}`);
    assert.ok(!ids.has(ch.id), `ID de capítulo duplicado: ${ch.id}`);
    ids.add(ch.id);

    assert.ok(REGIONS[ch.regionId], `Região inválida em ${ch.id}: ${ch.regionId}`);
    if (ch.interiorId) {
      assert.ok(INTERIORS[ch.interiorId], `interiorId inválido em ${ch.id}: ${ch.interiorId}`);
    }
    if (ch.activityInteriorId) {
      assert.ok(
        INTERIORS[ch.activityInteriorId],
        `activityInteriorId inválido em ${ch.id}: ${ch.activityInteriorId}`
      );
    }
    if (ch.outroInteriorId) {
      assert.ok(
        INTERIORS[ch.outroInteriorId],
        `outroInteriorId inválido em ${ch.id}: ${ch.outroInteriorId}`
      );
    }

    assert.ok(
      ch.introDialogueId && DIALOGUES[ch.introDialogueId],
      `introDialogueId ausente em ${ch.id}: ${ch.introDialogueId}`
    );
    assert.ok(
      ch.outroDialogueId && DIALOGUES[ch.outroDialogueId],
      `outroDialogueId ausente em ${ch.id}: ${ch.outroDialogueId}`
    );

    const introDlg = DIALOGUES[ch.introDialogueId!];
    const outroDlg = DIALOGUES[ch.outroDialogueId!];
    assert.ok(introDlg.lines.length >= 1, `Intro vazia em ${ch.id}`);
    assert.ok(outroDlg.lines.length >= 1, `Outro vazia em ${ch.id}`);

    for (const line of [...introDlg.lines, ...outroDlg.lines]) {
      speakerIdsToCheck.add(line.speakerId);
    }

    if (ch.battleConfig) {
      assert.ok(
        CHARACTERS[ch.battleConfig.enemyId],
        `enemyId inválido em ${ch.id}: ${ch.battleConfig.enemyId}`
      );
      assert.ok(
        REGIONS[ch.battleConfig.arenaRegion],
        `arenaRegion inválida em ${ch.id}: ${ch.battleConfig.arenaRegion}`
      );
      if (ch.battleConfig.playerCharacterOverride) {
        assert.ok(
          CHARACTERS[ch.battleConfig.playerCharacterOverride],
          `playerCharacterOverride inválido em ${ch.id}: ${ch.battleConfig.playerCharacterOverride}`
        );
      }
      for (const allyId of ch.battleConfig.allyIds || []) {
        assert.ok(CHARACTERS[allyId], `allyId inválido em ${ch.id}: ${allyId}`);
      }
      for (const extra of ch.battleConfig.extraEnemies || []) {
        assert.ok(
          CHARACTERS[extra.enemyId],
          `extraEnemy inválido em ${ch.id}: ${extra.enemyId}`
        );
      }
      for (const bs of ch.battleConfig.battleScenes || []) {
        speakerIdsToCheck.add(bs.speakerId);
      }
    }
  }

  for (const spId of speakerIdsToCheck) {
    assert.ok(
      CHARACTERS[spId] || spId === 'narrador',
      `Orador de diálogo ausente em CHARACTERS: ${spId}`
    );
  }

  // Marcos narrativos críticos da campanha
  assert.ok(STORY_CHAPTERS[24].unlockFlagsOnComplete.includes('unlock_oozaru'));
  assert.ok(STORY_CHAPTERS[26].unlockFlagsOnComplete.includes('unlock_ssj'));
  assert.ok(STORY_CHAPTERS[28].battleConfig?.multiStage);
  assert.deepEqual(STORY_CHAPTERS[28].battleConfig?.stageThresholds, [0.66, 0.33]);
  assert.ok(STORY_CHAPTERS[28].unlockFlagsOnComplete.includes('unlock_ssj2'));
  assert.ok(STORY_CHAPTERS[46].unlockFlagsOnComplete.includes('unlock_ssj3'));
  assert.ok(STORY_CHAPTERS[59].unlockFlagsOnComplete.includes('unlock_divino_cosmico'));
  assert.ok(STORY_CHAPTERS[59].unlockFlagsOnComplete.includes('campaign_completed'));
});

test('V16.1 · Todos os 80 episódios da 1ª Temporada, galeria/replay e 9 missões especiais estão íntegros', () => {
  assert.equal(SPECIAL_SAGA_MISSIONS.length, 9);
  const specialIds = new Set<string>();
  for (const m of SPECIAL_SAGA_MISSIONS) {
    assert.ok(!specialIds.has(m.id), `Missão especial duplicada: ${m.id}`);
    specialIds.add(m.id);
    assert.ok(REGIONS[m.regionId], `Região inválida na missão especial ${m.id}`);
    if (m.interiorId) {
      assert.ok(INTERIORS[m.interiorId], `interiorId inválido em ${m.id}: ${m.interiorId}`);
    }
    if (m.battleConfig) {
      assert.ok(
        CHARACTERS[m.battleConfig.enemyId],
        `enemyId inválido na missão especial ${m.id}: ${m.battleConfig.enemyId}`
      );
      assert.ok(
        REGIONS[m.battleConfig.arenaRegion],
        `arenaRegion inválida na missão especial ${m.id}: ${m.battleConfig.arenaRegion}`
      );
      for (const allyId of m.battleConfig.allyIds || []) {
        assert.ok(CHARACTERS[allyId], `allyId inválido em ${m.id}: ${allyId}`);
      }
      for (const extra of m.battleConfig.extraEnemies || []) {
        assert.ok(CHARACTERS[extra.enemyId], `extraEnemy inválido em ${m.id}: ${extra.enemyId}`);
      }
    }
  }

  assert.equal(SEASON1_EPISODES.length, 80);
  const seenTitles = new Set<string>();
  const seenIds = new Set<string>();
  for (let i = 0; i < SEASON1_EPISODES.length; i++) {
    const ep = SEASON1_EPISODES[i];
    assert.equal(ep.episode, i + 1, `Episódio no índice ${i} deve ser ${i + 1}`);
    assert.ok(!seenIds.has(ep.id), `ID duplicado em SEASON1_EPISODES: ${ep.id}`);
    seenIds.add(ep.id);

    assert.ok(REGIONS[ep.regionId], `Região inválida no Ep. ${ep.episode}: ${ep.regionId}`);
    if (ep.interiorId) {
      assert.ok(INTERIORS[ep.interiorId], `Interior inválido no Ep. ${ep.episode}: ${ep.interiorId}`);
    }
    assert.ok(
      !ep.title.startsWith('Temporada 1 · Episódio'),
      `Título genérico detectado no Ep. ${ep.episode}: ${ep.title}`
    );
    assert.ok(!seenTitles.has(ep.title), `Título repetido no Ep. ${ep.episode}: ${ep.title}`);
    seenTitles.add(ep.title);

    assert.ok(ep.objectiveText.length >= 10, `Objetivo curto/ausente no Ep. ${ep.episode}`);
    assert.ok(ep.locationLabel.length >= 4, `Local ausente no Ep. ${ep.episode}`);
    assert.ok(ep.sceneBeats.length >= 2, `Cenas insuficientes no Ep. ${ep.episode}`);

    for (const beat of ep.sceneBeats) {
      assert.ok(
        CHARACTERS[beat.speakerId] || beat.speakerId === 'narrador',
        `Orador inválido no Ep. ${ep.episode}: ${beat.speakerId}`
      );
      assert.ok(beat.text.trim().length > 5, `Fala vazia no Ep. ${ep.episode}`);
    }

    // Valida construção da sequência reproduzível na Galeria & Cenas
    const gallerySeq = buildSeason1EpisodeDialogue(ep);
    assert.equal(gallerySeq.id, `s1_cutscene_${ep.episode}`);
    assert.equal(gallerySeq.isCutscene, true);
    assert.equal(gallerySeq.lines.length, ep.sceneBeats.length);
    assert.ok(gallerySeq.title.includes(ep.title));

    if (typeof ep.linkedChapterNumber === 'number') {
      assert.ok(
        ep.linkedChapterNumber >= 1 && ep.linkedChapterNumber <= STORY_CHAPTERS.length,
        `linkedChapterNumber fora do intervalo no Ep. ${ep.episode}: ${ep.linkedChapterNumber}`
      );
    }
    if (ep.linkedSpecialMissionId) {
      assert.ok(
        specialIds.has(ep.linkedSpecialMissionId),
        `linkedSpecialMissionId inexistente no Ep. ${ep.episode}: ${ep.linkedSpecialMissionId}`
      );
    }
  }

  assert.equal(SEASON1_EPISODES[24].linkedSpecialMissionId, 'mission_controle_oozaru');
  assert.equal(SEASON1_EPISODES[75].linkedChapterNumber, 27);
  assert.equal(SEASON1_EPISODES[75].linkedSpecialMissionId, 'mission_ep76_despertar_ssj');
  assert.equal(SEASON1_EPISODES[79].linkedSpecialMissionId, 'mission_ep80_encerramento_s1');
});

test('V16.1 · Mundo (11 regiões, 10 interiores), Árvore de Habilidades (20 nós), Bestiário e Modos Especiais íntegros', () => {
  const expectedRegions: RegionId[] = [
    'escola_estrela_laranja',
    'cidade_satan',
    'area_residencial',
    'florestas',
    'montanhas',
    'arena_torneio',
    'ilha_kame',
    'terras_babidi',
    'sala_do_tempo',
    'interior_boo',
    'planeta_kaioh',
  ];
  assert.equal(Object.keys(REGIONS).length, 11);
  assert.equal(Object.keys(INTERIORS).length, 10);

  for (const rId of expectedRegions) {
    const region = REGIONS[rId];
    assert.ok(region, `Região ausente: ${rId}`);
    for (const portal of region.portals) {
      assert.ok(REGIONS[portal.targetRegion], `Portal inválido em ${rId}: ${portal.targetRegion}`);
    }
  }

  assert.equal(SIDE_QUESTS.length, 12);
  assert.equal(SKILL_TREE.length, 20);
  const skillIds = new Set(SKILL_TREE.map((s) => s.id));
  assert.equal(skillIds.size, 20);
  for (const sk of SKILL_TREE) {
    if (sk.prerequisiteId) {
      assert.ok(skillIds.has(sk.prerequisiteId), `Pré-requisito ausente em ${sk.id}`);
    }
    if (sk.unlockTechniqueId) {
      assert.ok(TECHNIQUES[sk.unlockTechniqueId], `Técnica inválida em ${sk.id}`);
    }
  }

  // Dificuldade crescente
  const diffOrder = ['facil', 'normal', 'dificil', 'extremo'] as const;
  for (let i = 1; i < diffOrder.length; i++) {
    const prev = DIFFICULTY_META[diffOrder[i - 1]];
    const curr = DIFFICULTY_META[diffOrder[i]];
    assert.ok(curr.enemyStatMult > prev.enemyStatMult);
    assert.ok(curr.enemyHpMult > prev.enemyHpMult);
    assert.ok(curr.enemyDamageMult > prev.enemyDamageMult);
  }

  // Torneio, Sobrevivência (12 ondas), Boss Rush (3 trilhas), Desafios (7) & Bestiário
  assert.equal(SURVIVAL_GAUNTLET.length, 12);
  for (const wave of SURVIVAL_GAUNTLET) {
    assert.ok(CHARACTERS[wave.enemyId], `Inimigo inválido na onda ${wave.wave}`);
  }
  assert.equal(BOSS_RUSH_TRAILS.length, 3);
  for (const trail of BOSS_RUSH_TRAILS) {
    for (const bossId of trail.bossIds) {
      assert.ok(CHARACTERS[bossId], `Chefe inválido na trilha ${trail.id}: ${bossId}`);
    }
  }
  assert.equal(CHALLENGES.length, 7);

  let vegetaAppeared = false;
  for (let i = 0; i < 40; i++) {
    const bracket = createNewTournamentBracket([]);
    assert.equal(bracket.participants.length, 8);
    assert.equal(bracket.participants[0], 'felipe');
    assert.equal(new Set(bracket.participants).size, 8);
    if (bracket.participants.includes('vegeta')) vegetaAppeared = true;
  }
  assert.equal(vegetaAppeared, true);

  assert.ok(BESTIARY_ORDER.length >= 20);
  for (const id of BESTIARY_ORDER) {
    assert.ok(CHARACTERS[id], `Ausente em CHARACTERS: ${id}`);
    const entry = getBestiaryEntry(id);
    assert.equal(entry.characterId, id);
    assert.ok(entry.weaknesses.length >= 1);
    assert.ok(entry.combatTips.length >= 1);
  }
});

test('V16.1 · Balanceamento Vegetto vs Super Boo (Ep. 52) e lutadores jogáveis escalam com nível e Super Vegetto', () => {
  const ep51 = STORY_CHAPTERS[50];
  const ep52 = STORY_CHAPTERS[51];
  assert.equal(ep51.id, 'ep_51_uniao_potara');
  assert.equal(ep51.battleConfig?.difficulty, 'dificil');
  assert.equal(ep52.id, 'ep_52_vegetto_supremo');
  assert.equal(ep52.battleConfig?.playerCharacterOverride, 'vegetto');
  assert.equal(ep52.battleConfig?.difficulty, 'normal');

  const vegettoBase = getCharacterScaledAttributes(CHARACTERS.vegetto.baseStats, 21, 'base');
  const vegettoSsj = getCharacterScaledAttributes(CHARACTERS.vegetto.baseStats, 21, 'ssj');
  const vegettoHp = calculateMaxHp(vegettoBase, 21);

  const booNormalFactor = (1 + (21 - 1) * 0.1) * DIFFICULTY_META.normal.enemyStatMult;
  const superBooForcaNormal = Math.round(CHARACTERS.super_boo.baseStats.forca * booNormalFactor);
  const superBooDefesaNormal = Math.round(CHARACTERS.super_boo.baseStats.defesa * booNormalFactor);
  const superBooHpNormal = Math.round(
    calculateMaxHp(
      {
        forca: superBooForcaNormal,
        velocidade: Math.round(CHARACTERS.super_boo.baseStats.velocidade * booNormalFactor),
        defesa: superBooDefesaNormal,
        energiaKi: Math.round(CHARACTERS.super_boo.baseStats.energiaKi * booNormalFactor),
        resistencia: Math.round(CHARACTERS.super_boo.baseStats.resistencia * booNormalFactor),
      },
      21
    ) * DIFFICULTY_META.normal.enemyHpMult
  );

  // Vegetto Base supera força/defesa de Super Boo no Normal e mantém vida competitiva
  assert.ok(vegettoBase.forca > superBooForcaNormal);
  assert.ok(vegettoBase.defesa > superBooDefesaNormal);
  assert.ok(vegettoHp >= 1200 && superBooHpNormal / vegettoHp <= 1.35);

  // Super Vegetto domina Super Boo claramente e possui técnicas próprias válidas
  assert.ok(vegettoSsj.forca > superBooForcaNormal * 1.5);
  assert.deepEqual(getFighterAllowedTransformations('vegetto', ['base']), ['base', 'ssj']);
  assert.deepEqual(getFighterAllowedTransformations('goku', ['base']), ['base', 'ssj', 'ssj2', 'ssj3']);
  assert.deepEqual(getFighterAllowedTransformations('videl', ['base', 'ssj']), ['base']);
  for (const techId of CHARACTERS.vegetto.techniques) {
    assert.ok(TECHNIQUES[techId], `Técnica inválida em Vegetto: ${techId}`);
  }
});

test('V16.1 · Sistema de Maestria das Transformações (3 Níveis) evolui eficiência, animações e técnicas próprias sem inflar poder bruto', () => {
  assert.equal(getTransformationMasteryLevel(0), 1);
  assert.equal(getTransformationMasteryLevel(TRANSFORMATION_MASTERY_THRESHOLDS.level2 - 1), 1);
  assert.equal(getTransformationMasteryLevel(TRANSFORMATION_MASTERY_THRESHOLDS.level2), 2);
  assert.equal(getTransformationMasteryLevel(TRANSFORMATION_MASTERY_THRESHOLDS.level3 - 1), 2);
  assert.equal(getTransformationMasteryLevel(TRANSFORMATION_MASTERY_THRESHOLDS.level3), 3);

  // Todas as 6 formas possuem técnica própria válida vinculada à Maestria Nv.3
  for (const formId of TRANSFORMATION_ORDER) {
    const def = TRANSFORMATIONS[formId];
    assert.ok(def.masterySignatureTechniqueId, `${formId} precisa de masterySignatureTechniqueId`);
    const sigTech = TECHNIQUES[def.masterySignatureTechniqueId!];
    assert.ok(sigTech, `Técnica própria inválida em ${formId}: ${def.masterySignatureTechniqueId}`);
    assert.equal(sigTech.transformationMasteryOf, formId);
  }

  // Nível 1 -> Nível 2 -> Nível 3 melhora consumo, ativação e velocidade sem alterar atributos/poder bruto
  const fresh = createFreshSaveData();
  const basePower = calculatePowerLevel(
    12,
    fresh.progress.attributes,
    fresh.inventory,
    fresh.equipment,
    'ssj',
    []
  );

  const lv1Mods = getTransformationMasteryModifiers(fresh.progress.transformationMastery, 'ssj');
  assert.equal(lv1Mods.level, 1);
  assert.equal(lv1Mods.tierName, 'Despertar');
  assert.equal(lv1Mods.kiDrainMult, 1.0);
  assert.equal(lv1Mods.activationCostMult, 1.0);
  assert.equal(lv1Mods.hasSpecialAnimation, false);

  const step2 = recordTransformationMasteryUsage(fresh.progress.transformationMastery, { ssj: 110 });
  assert.equal(step2.leveledUpForms.length, 1);
  assert.equal(step2.leveledUpForms[0].newLevel, 2);
  assert.equal(step2.leveledUpForms[0].tierName, 'Controle');
  assert.equal(step2.leveledUpForms[0].signatureTechId, undefined);

  const lv2Mods = getTransformationMasteryModifiers(step2.updated, 'ssj');
  assert.equal(lv2Mods.level, 2);
  assert.ok(lv2Mods.kiDrainMult < lv1Mods.kiDrainMult);
  assert.ok(lv2Mods.activationCostMult < lv1Mods.activationCostMult);
  assert.ok(lv2Mods.transformSpeedMult > lv1Mods.transformSpeedMult);
  assert.equal(lv2Mods.hasSpecialAnimation, false);

  const step3 = recordTransformationMasteryUsage(step2.updated, { ssj: 150 });
  assert.equal(step3.leveledUpForms.length, 1);
  assert.equal(step3.leveledUpForms[0].newLevel, 3);
  assert.equal(step3.leveledUpForms[0].tierName, 'Maestria');
  assert.equal(step3.leveledUpForms[0].signatureTechId, 'rajada_dourada_ssj');

  const lv3Mods = getTransformationMasteryModifiers(step3.updated, 'ssj');
  assert.equal(lv3Mods.level, 3);
  assert.ok(lv3Mods.kiDrainMult < lv2Mods.kiDrainMult);
  assert.ok(lv3Mods.activationCostMult < lv2Mods.activationCostMult);
  assert.ok(lv3Mods.transformSpeedMult > lv2Mods.transformSpeedMult);
  assert.equal(lv3Mods.hasSpecialAnimation, true);
  assert.equal(lv3Mods.signatureTechId, 'rajada_dourada_ssj');

  // Números de poder permanecem inalterados pela maestria
  const masteredPower = calculatePowerLevel(
    12,
    fresh.progress.attributes,
    fresh.inventory,
    fresh.equipment,
    'ssj',
    []
  );
  assert.equal(masteredPower, basePower);

  // Save v7 hidrata maestria de transformações e garante técnica própria desbloqueada no Nv.3
  const saved = hydrateSave({
    ...fresh,
    version: CURRENT_SAVE_VERSION,
    progress: {
      ...fresh.progress,
      storyFlags: ['ep25_first_matches', 'unlock_ssj'],
      transformationMastery: step3.updated,
    },
  });
  assert.equal(saved.version, CURRENT_SAVE_VERSION);
  assert.equal(saved.progress.transformationMastery?.ssj?.level, 3);
  assert.ok(saved.progress.unlockedTechniques.includes('rajada_dourada_ssj'));
});

