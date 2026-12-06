import test from 'node:test';
import assert from 'node:assert/strict';

import { STORY_CHAPTERS } from '../src/story/campaign';
import { SEASON1_EPISODES } from '../src/story/season1Data';
import {
  PLANNED_FUTURE_SAGAS,
  SEASON2_EPISODES,
  buildSeason2EpisodeDialogue,
  buildSeason2OutroDialogue,
} from '../src/story/season2Data';
import { CHARACTERS, PLAYABLE_FREE_BATTLE_ROSTER } from '../src/characters/characters';
import { REGIONS } from '../src/world/regions';
import { INTERIORS } from '../src/world/interiors';
import { BESTIARY_ORDER, getBestiaryEntry } from '../src/systems/rpgSystems';
import {
  ALL_TRANSFORMATION_ORDER,
  SEASON2_TRANSFORMATION_PROGRESSION,
  TRANSFORMATION_ORDER,
  TRANSFORMATIONS,
} from '../src/combat/transformations';
import { TECHNIQUES } from '../src/combat/techniques';
import {
  CURRENT_SAVE_VERSION,
  createFreshSaveData,
  hydrateSave,
  syncUnlockedTransformationsWithFlags,
} from '../src/systems/save';
import { getActiveStoryTarget, isMainCampaignCompleted } from '../src/story/storyContinuation';

test('Temporada 2 (Daima & Prep. · Ep. 81–105) · Estrutura completa em 5 arcos, diálogos, batalhas e objetivos válidos', () => {
  assert.equal(SEASON2_EPISODES.length, 25);

  const arcCounts = new Map<number, number>();
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();

  for (let i = 0; i < SEASON2_EPISODES.length; i++) {
    const ep = SEASON2_EPISODES[i];
    assert.equal(ep.episode, 81 + i, `Episódio no índice ${i} deve ser ${81 + i}`);
    assert.ok(!seenIds.has(ep.id), `ID duplicado na Temporada 2: ${ep.id}`);
    seenIds.add(ep.id);

    assert.ok(!seenTitles.has(ep.title), `Título repetido na Temporada 2: ${ep.title}`);
    seenTitles.add(ep.title);

    arcCounts.set(ep.arcNumber, (arcCounts.get(ep.arcNumber) ?? 0) + 1);

    assert.ok(REGIONS[ep.regionId], `Região inválida em ${ep.id}: ${ep.regionId}`);
    if (ep.interiorId) {
      assert.ok(INTERIORS[ep.interiorId], `Interior inválido em ${ep.id}: ${ep.interiorId}`);
    }
    assert.ok(ep.summary.length >= 20, `Resumo curto em ${ep.id}`);
    assert.ok(ep.objectiveText.length >= 12, `Objetivo curto em ${ep.id}`);
    assert.ok(ep.locationLabel.length >= 5, `Local curto em ${ep.id}`);
    assert.ok(ep.sceneBeats.length >= 3, `Falas insuficientes em ${ep.id}`);
    assert.ok(ep.xpReward > 0 && ep.zeniReward > 0);

    for (const beat of [...ep.sceneBeats, ...(ep.outroBeats || [])]) {
      assert.ok(
        CHARACTERS[beat.speakerId] || beat.speakerId === 'narrador',
        `Orador inválido na Temporada 2 (${ep.id}): ${beat.speakerId}`
      );
      assert.ok(beat.text.trim().length >= 3, `Fala vazia/curta em ${ep.id}: ${beat.text}`);
    }

    const fullSeq = buildSeason2EpisodeDialogue(ep, true);
    assert.equal(fullSeq.id, `s2_cutscene_${ep.episode}`);
    assert.equal(fullSeq.isCutscene, true);
    assert.equal(
      fullSeq.lines.length,
      ep.sceneBeats.length + (ep.outroBeats?.length ?? 0)
    );

    if (ep.outroBeats && ep.outroBeats.length > 0) {
      const outroSeq = buildSeason2OutroDialogue(ep);
      assert.ok(outroSeq);
      assert.equal(outroSeq.lines.length, ep.outroBeats.length);
    }

    if (ep.battleConfig) {
      const bc = ep.battleConfig;
      assert.ok(CHARACTERS[bc.enemyId], `Inimigo inválido em ${ep.id}: ${bc.enemyId}`);
      assert.ok(REGIONS[bc.arenaRegion], `Arena inválida em ${ep.id}: ${bc.arenaRegion}`);
      for (const allyId of bc.allyIds || []) {
        assert.ok(CHARACTERS[allyId], `Aliado inválido em ${ep.id}: ${allyId}`);
      }
      for (const extra of bc.extraEnemies || []) {
        assert.ok(CHARACTERS[extra.enemyId], `Extra inválido em ${ep.id}: ${extra.enemyId}`);
      }
      for (const bs of bc.battleScenes || []) {
        assert.ok(
          CHARACTERS[bs.speakerId] || bs.speakerId === 'narrador',
          `Orador de batalha inválido em ${ep.id}: ${bs.speakerId}`
        );
      }
    }
  }

  // Distribuição dos 5 arcos (Daima Ep. 81–100 + Prep. Batalha dos Deuses Ep. 101–105)
  assert.equal(arcCounts.get(1), 5); // Ep. 81-85
  assert.equal(arcCounts.get(2), 5); // Ep. 86-90
  assert.equal(arcCounts.get(3), 5); // Ep. 91-95
  assert.equal(arcCounts.get(4), 5); // Ep. 96-100
  assert.equal(arcCounts.get(5), 5); // Ep. 101-105

  // Marcos narrativos canônicos (Ep. 81–105)
  const ep81 = SEASON2_EPISODES[0];
  assert.equal(ep81.episode, 81);
  assert.equal(ep81.title, 'Um desejo além do Reino dos Demônios');

  const ep85 = SEASON2_EPISODES[4];
  assert.equal(ep85.episode, 85);
  assert.equal(ep85.title, 'A pequena guerreira Panzy');

  const ep90 = SEASON2_EPISODES[9];
  assert.equal(ep90.episode, 90);
  assert.equal(ep90.title, 'A força de um guardião');
  assert.equal(ep90.battleConfig?.enemyId, 'tamagami');

  const ep95 = SEASON2_EPISODES[14];
  assert.equal(ep95.episode, 95);
  assert.equal(ep95.title, 'Majin Duu');
  assert.equal(ep95.battleConfig?.enemyId, 'majin_duu');

  const ep96 = SEASON2_EPISODES[15];
  assert.equal(ep96.episode, 96);
  assert.equal(ep96.title, 'O segredo de Neva');
  assert.ok(ep96.sceneBeats.some((b) => b.speakerId === 'neva'));

  const ep99 = SEASON2_EPISODES[18];
  assert.equal(ep99.episode, 99);
  assert.equal(ep99.title, 'A batalha pelo Reino Demoníaco');
  assert.equal(ep99.battleConfig?.enemyId, 'gomah');

  const ep100 = SEASON2_EPISODES[19];
  assert.equal(ep100.episode, 100);
  assert.equal(ep100.title, 'Uma nova paz entre os mundos');

  const ep101 = SEASON2_EPISODES[20];
  assert.equal(ep101.episode, 101);
  assert.equal(ep101.title, 'O despertar de uma divindade');
  assert.ok(ep101.sceneBeats.some((b) => b.speakerId === 'sr_kaioh'));

  const ep102 = SEASON2_EPISODES[21];
  assert.equal(ep102.episode, 102);
  assert.equal(ep102.title, 'O presságio de Whis');
  assert.equal(ep102.battleConfig?.enemyId, 'piccolo');

  const ep103 = SEASON2_EPISODES[22];
  assert.equal(ep103.episode, 103);
  assert.equal(ep103.title, 'A chegada dos visitantes');

  const ep105 = SEASON2_EPISODES[24];
  assert.equal(ep105.episode, 105);
  assert.equal(ep105.title, 'O desejo às Esferas do Dragão');
  assert.ok(ep105.sceneBeats.some((b) => b.speakerId === 'shenlong'));
});

test('Temporada 2 · Elenco, Bestiário, Salvamento v7 e Preservação Integral da 1ª Temporada', () => {
  // Novos personagens e Bestiário
  const season2Ids = [
    'glorio',
    'panzy',
    'gomah',
    'tamagami',
    'arinsu',
    'majin_kuu',
    'majin_duu',
    'neva',
    'degesu',
    'sr_kaioh',
    'shenlong',
    'soldado_demonio',
    'android18',
  ];
  for (const id of season2Ids) {
    assert.ok(CHARACTERS[id], `Personagem ausente: ${id}`);
    assert.ok(BESTIARY_ORDER.includes(id), `Ausente no Bestiário: ${id}`);
    assert.equal(getBestiaryEntry(id).characterId, id);
  }
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('gomah'));
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('majin_duu'));
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('android18'));

  // Preservação da Temporada 1, 61 capítulos, transformações e save v7
  assert.equal(SEASON1_EPISODES.length, 80);
  assert.equal(STORY_CHAPTERS.length, 61);
  assert.deepEqual(TRANSFORMATION_ORDER, [
    'base',
    'oozaru',
    'ssj',
    'ssj2',
    'ssj3',
    'divino_cosmico',
  ]);
  assert.equal(CURRENT_SAVE_VERSION, 7);

  const fresh = createFreshSaveData();
  const hydrated = hydrateSave({
    ...fresh,
    version: CURRENT_SAVE_VERSION,
    progress: {
      ...fresh.progress,
      completedSeason1EpisodeIds: ['s1_ep01', 's1_ep80'],
      completedSeason2EpisodeIds: ['s2_ep81', 's2_ep101', 's2_ep105'],
    },
  });
  assert.equal(hydrated.version, 7);
  assert.deepEqual(hydrated.progress.completedSeason1EpisodeIds, ['s1_ep01', 's1_ep80']);
  assert.deepEqual(hydrated.progress.completedSeason2EpisodeIds, [
    's2_ep81',
    's2_ep101',
    's2_ep105',
  ]);

  // Próximas sagas planejadas registradas em ordem (pós-Episódio 135)
  assert.deepEqual(
    PLANNED_FUTURE_SAGAS.map((s) => s.title),
    [
      'Torneio do Universo 6',
      'Saga Goku Black',
      'Torneio do Poder',
      'Conteúdos Posteriores (Broly & Super Hero)',
    ]
  );
});

test('Continuação automática após o Capítulo 61 e Progressão Oficial de Transformações da Temporada 2 (Ep. 88, 98, 105, 133)', () => {
  const baseSave = createFreshSaveData();

  // Antes de concluir Cap. 61: permanece na campanha principal
  assert.equal(isMainCampaignCompleted(baseSave.progress), false);
  const startTarget = getActiveStoryTarget(baseSave.progress);
  assert.equal(startTarget.kind, 'chapter');
  assert.equal(startTarget.episodeNumber, 1);

  // Após concluir Cap. 61: avança automaticamente para T2 Ep. 81 (Daima)
  const ch61 = STORY_CHAPTERS[STORY_CHAPTERS.length - 1];
  const afterCh61 = {
    ...baseSave.progress,
    storyChapterIndex: STORY_CHAPTERS.length - 1,
    completedChapterIds: [...(baseSave.progress.completedChapterIds || []), ch61.id],
    storyFlags: [...(baseSave.progress.storyFlags || []), 'ep61_epilogue_uub'],
  };
  assert.equal(isMainCampaignCompleted(afterCh61), true);
  const targetEp81 = getActiveStoryTarget(afterCh61);
  assert.equal(targetEp81.kind, 'season2');
  assert.equal(targetEp81.episodeNumber, 81);

  // Após concluir toda T2 (Ep. 81–105): avança para Ep. 106 (Batalha dos Deuses)
  const afterS2 = {
    ...afterCh61,
    completedSeason2EpisodeIds: SEASON2_EPISODES.map((ep) => ep.id),
  };
  const targetEp106 = getActiveStoryTarget(afterS2);
  assert.equal(targetEp106.kind, 'season3');
  assert.equal(targetEp106.episodeNumber, 106);

  // Definição da forma Ikari e ordem oficial na Temporada 2
  assert.ok(TRANSFORMATIONS.ikari);
  assert.equal(TRANSFORMATIONS.ikari.hairColor, '#111827');
  assert.equal(TRANSFORMATIONS.ikari.eyeColor, '#FACC15');
  assert.ok(ALL_TRANSFORMATION_ORDER.includes('ikari'));
  assert.ok(TECHNIQUES.impulso_primordial_ikari);
  assert.equal(TECHNIQUES.impulso_primordial_ikari.transformationMasteryOf, 'ikari');

  assert.deepEqual(
    SEASON2_TRANSFORMATION_PROGRESSION.map((item) => ({
      id: item.transformationId,
      ep: item.unlockEpisode,
    })),
    [
      { id: 'oozaru', ep: 88 },
      { id: 'ikari', ep: 98 },
      { id: 'ssj', ep: 105 },
      { id: 'ssj2', ep: 133 },
    ]
  );

  // Sincronização por flags dos episódios da Temporada 2 / 3
  const unlocked = syncUnlockedTransformationsWithFlags([
    's2_ep88_done',
    's2_ep98_done',
    's2_ep105_done',
    's3_ep133_done',
  ]);
  assert.ok(unlocked.includes('oozaru'));
  assert.ok(unlocked.includes('ikari'));
  assert.ok(unlocked.includes('ssj'));
  assert.ok(unlocked.includes('ssj2'));
});

