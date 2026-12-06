import test from 'node:test';
import assert from 'node:assert/strict';

import { STORY_CHAPTERS } from '../src/story/campaign';
import { SEASON1_EPISODES } from '../src/story/season1Data';
import { PLANNED_FUTURE_SAGAS, SEASON2_EPISODES } from '../src/story/season2Data';
import {
  SEASON3_EPISODES,
  buildSeason3EpisodeDialogue,
  buildSeason3OutroDialogue,
} from '../src/story/season3Data';
import { CHARACTERS, PLAYABLE_FREE_BATTLE_ROSTER } from '../src/characters/characters';
import { REGIONS } from '../src/world/regions';
import { INTERIORS } from '../src/world/interiors';
import { BESTIARY_ORDER, getBestiaryEntry } from '../src/systems/rpgSystems';
import { TRANSFORMATION_ORDER } from '../src/combat/transformations';
import { CURRENT_SAVE_VERSION, createFreshSaveData, hydrateSave } from '../src/systems/save';
import { getActiveStoryTarget } from '../src/story/storyContinuation';

test('Temporada 3 (Dragon Ball Super · Ep. 106–135) · Batalha dos Deuses & Golden Freeza completos', () => {
  assert.equal(SEASON3_EPISODES.length, 30);

  const arcCounts = new Map<number, number>();
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();

  for (let i = 0; i < SEASON3_EPISODES.length; i++) {
    const ep = SEASON3_EPISODES[i];
    assert.equal(ep.episode, 106 + i, `Episódio no índice ${i} deve ser ${106 + i}`);
    assert.ok(!seenIds.has(ep.id), `ID duplicado na Temporada 3: ${ep.id}`);
    seenIds.add(ep.id);

    assert.ok(!seenTitles.has(ep.title), `Título repetido na Temporada 3: ${ep.title}`);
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
        `Orador inválido na Temporada 3 (${ep.id}): ${beat.speakerId}`
      );
      assert.ok(beat.text.trim().length >= 3);
    }

    const fullSeq = buildSeason3EpisodeDialogue(ep, true);
    assert.equal(fullSeq.id, `s3_cutscene_${ep.episode}`);
    assert.equal(fullSeq.isCutscene, true);
    assert.equal(
      fullSeq.lines.length,
      ep.sceneBeats.length + (ep.outroBeats?.length ?? 0)
    );

    if (ep.outroBeats && ep.outroBeats.length > 0) {
      const outroSeq = buildSeason3OutroDialogue(ep);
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

  // Arco 1 (106–120 = 15 eps) e Arco 2 (121–135 = 15 eps)
  assert.equal(arcCounts.get(1), 15);
  assert.equal(arcCounts.get(2), 15);

  // Confrontos-chave de Batalha dos Deuses e Golden Freeza
  const ep106 = SEASON3_EPISODES[0];
  assert.equal(ep106.episode, 106);
  assert.equal(ep106.title, 'O ritual dos seis Saiyajins');

  const ep107 = SEASON3_EPISODES[1];
  assert.equal(ep107.episode, 107);
  assert.equal(ep107.title, 'A energia dos Saiyajins');

  const ep111 = SEASON3_EPISODES[5];
  assert.equal(ep111.episode, 111);
  assert.equal(ep111.title, 'O Saiyajin que desafiou um Deus');

  const ep113 = SEASON3_EPISODES[7];
  assert.equal(ep113.episode, 113);
  assert.equal(ep113.title, 'O poder de Ikari');

  const ep115 = SEASON3_EPISODES[9];
  assert.equal(ep115.episode, 115);
  assert.equal(ep115.title, 'Dois Saiyajins contra Bills');

  const ep116 = SEASON3_EPISODES[10];
  assert.equal(ep116.episode, 116);
  assert.equal(ep116.title, 'O orgulho do príncipe Saiyajin');

  const ep117 = SEASON3_EPISODES[11];
  assert.equal(ep117.episode, 117);
  assert.equal(ep117.title, 'A estratégia dos três Saiyajins');

  const ep118 = SEASON3_EPISODES[12];
  assert.equal(ep118.episode, 118);
  assert.equal(ep118.title, 'O poder da destruição');

  const ep119 = SEASON3_EPISODES[13];
  assert.equal(ep119.episode, 119);
  assert.equal(ep119.arcNumber, 1);
  assert.equal(ep119.title, 'O último esforço dos Saiyajins');
  assert.equal(ep119.battleConfig?.enemyId, 'bills');

  const ep120 = SEASON3_EPISODES[14];
  assert.equal(ep120.episode, 120);
  assert.equal(ep120.arcNumber, 1);
  assert.equal(ep120.title, 'A voz além do universo');
  assert.equal(ep120.battleConfig?.enemyId, 'whis');

  const ep121 = SEASON3_EPISODES[15];
  assert.equal(ep121.episode, 121);
  assert.equal(ep121.arcNumber, 2);

  const ep126 = SEASON3_EPISODES[20];
  assert.equal(ep126.episode, 126);
  assert.equal(ep126.battleConfig?.enemyId, 'tagoma');

  const ep127 = SEASON3_EPISODES[21];
  assert.equal(ep127.episode, 127);
  assert.equal(ep127.battleConfig?.enemyId, 'ginyu');

  const ep129 = SEASON3_EPISODES[23];
  assert.equal(ep129.episode, 129);
  assert.equal(ep129.battleConfig?.enemyId, 'sorbet');

  const ep133 = SEASON3_EPISODES[27];
  assert.equal(ep133.episode, 133);
  assert.equal(ep133.title, 'O despertar do Super Saiyajin 2');

  const ep134 = SEASON3_EPISODES[28];
  assert.equal(ep134.episode, 134);
  assert.equal(ep134.arcNumber, 2);
  assert.equal(ep134.battleConfig?.enemyId, 'freeza');

  const ep135 = SEASON3_EPISODES[29];
  assert.equal(ep135.episode, 135);
  assert.equal(ep135.battleConfig?.enemyId, 'freeza');
  assert.ok(ep135.outroBeats?.some((b) => b.text.toLowerCase().includes('episódio 136')));
});

test('1ª Temporada (Ep. 1–80) · Todos os 80 episódios (incluindo os 19 extras) possuem mecânica jogável direta', () => {
  assert.equal(SEASON1_EPISODES.length, 80);

  for (const ep of SEASON1_EPISODES) {
    const linkedCh =
      typeof ep.linkedChapterNumber === 'number'
        ? STORY_CHAPTERS[ep.linkedChapterNumber - 1]
        : undefined;
    const hasGameplay = Boolean(
      ep.battleConfig ||
        ep.activityType ||
        ep.linkedSpecialMissionId ||
        linkedCh?.battleConfig ||
        linkedCh?.activityType
    );
    assert.ok(
      hasGameplay,
      `T1 Ep. ${ep.episode} (${ep.id}) precisa ter batalha, atividade ou missão jogável`
    );

    if (ep.battleConfig) {
      assert.ok(
        CHARACTERS[ep.battleConfig.enemyId],
        `Inimigo inválido em T1 Ep. ${ep.episode}: ${ep.battleConfig.enemyId}`
      );
      assert.ok(
        REGIONS[ep.battleConfig.arenaRegion],
        `Arena inválida em T1 Ep. ${ep.episode}: ${ep.battleConfig.arenaRegion}`
      );
      for (const allyId of ep.battleConfig.allyIds || []) {
        assert.ok(CHARACTERS[allyId], `Aliado inválido em T1 Ep. ${ep.episode}: ${allyId}`);
      }
      for (const extra of ep.battleConfig.extraEnemies || []) {
        assert.ok(
          CHARACTERS[extra.enemyId],
          `Inimigo extra inválido em T1 Ep. ${ep.episode}: ${extra.enemyId}`
        );
      }
    }
  }

  // Verificação explícita dos 19 episódios extras / compartilhados além dos 61 capítulos
  const extraEpisodeNumbers = [
    27, 29, 30, 31, 32, 33, 41, 43, 44, 54, 55, 60, 70, 71, 72, 73, 74, 75, 77, 78, 79, 80,
  ];
  for (const num of extraEpisodeNumbers) {
    const ep = SEASON1_EPISODES.find((e) => e.episode === num);
    assert.ok(ep, `Episódio extra T1 Ep. ${num} ausente`);
    assert.ok(
      Boolean(ep.battleConfig || ep.activityType || ep.linkedSpecialMissionId),
      `Episódio extra T1 Ep. ${num} deve possuir configuração jogável própria`
    );
  }
});

test('Elenco DBS, Bestiário, Save v7, Preservação de Campanha/S1/S2 e Roadmap Ep. 136+', () => {
  const season3Ids = ['bills', 'whis', 'freeza', 'soldado_freeza', 'sorbet', 'tagoma', 'ginyu', 'sr_kaioh', 'shenlong'];
  for (const id of season3Ids) {
    assert.ok(CHARACTERS[id], `Personagem DBS ausente: ${id}`);
    assert.ok(BESTIARY_ORDER.includes(id), `Personagem DBS ausente no Bestiário: ${id}`);
    assert.equal(getBestiaryEntry(id).characterId, id);
  }
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('bills'));
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('whis'));
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('freeza'));
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('tagoma'));
  assert.ok(PLAYABLE_FREE_BATTLE_ROSTER.includes('ginyu'));

  // Preservação integral dos marcos anteriores
  assert.equal(STORY_CHAPTERS.length, 61);
  assert.equal(SEASON1_EPISODES.length, 80);
  assert.equal(SEASON2_EPISODES.length, 25);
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
      completedSeason3EpisodeIds: ['s3_ep106', 's3_ep120', 's3_ep135'],
    },
  });
  assert.equal(hydrated.version, 7);
  assert.deepEqual(hydrated.progress.completedSeason3EpisodeIds, [
    's3_ep106',
    's3_ep120',
    's3_ep135',
  ]);

  assert.equal(PLANNED_FUTURE_SAGAS.length, 4);
  assert.equal(PLANNED_FUTURE_SAGAS[0].id, 'saga_universo_6');
  assert.ok(PLANNED_FUTURE_SAGAS[0].eraLabel.includes('136'));
});

test('Roteiros completos em 5 cenas dos Episódios 121–135, marco SSJ2 no Ep. 133 e conclusão no Ep. 135', () => {
  const expectedTitles: Record<number, string> = {
    121: 'O retorno de um antigo inimigo',
    122: 'O imperador ressuscitado',
    123: 'O treinamento de Freeza',
    124: 'A preparação para a batalha',
    125: 'O exército de Freeza',
    126: 'A resistência dos guerreiros Z',
    127: 'O poder dos guerreiros da Terra',
    128: 'O retorno dos três Saiyajins',
    129: 'O novo poder de Freeza',
    130: 'O nascimento de Golden Freeza',
    131: 'O confronto contra Golden Freeza',
    132: 'A esfera que ameaça a Terra',
    133: 'O despertar do Super Saiyajin 2',
    134: 'O último ataque de Freeza',
    135: 'O fim de Golden Freeza',
  };

  for (const [epNumStr, title] of Object.entries(expectedTitles)) {
    const epNum = Number(epNumStr);
    const ep = SEASON3_EPISODES.find((e) => e.episode === epNum);
    assert.ok(ep, `Episódio ${epNum} ausente`);
    assert.equal(ep.title, title);
    assert.ok(ep.sceneBeats.length >= 10, `Ep. ${epNum} deve conter roteiro completo das 5 cenas`);
    assert.ok(ep.outroBeats && ep.outroBeats.length >= 1, `Ep. ${epNum} deve possuir desfecho`);
  }

  const ep121 = SEASON3_EPISODES.find((e) => e.episode === 121)!;
  assert.ok(ep121.sceneBeats.some((b) => b.speakerId === 'shenlong'));

  const ep126 = SEASON3_EPISODES.find((e) => e.episode === 126)!;
  assert.ok(ep126.sceneBeats.some((b) => b.speakerId === 'kame'));
  assert.ok(ep126.sceneBeats.some((b) => b.speakerId === 'kuririn'));

  const ep127 = SEASON3_EPISODES.find((e) => e.episode === 127)!;
  assert.ok(ep127.sceneBeats.some((b) => b.speakerId === 'tenshinhan'));

  const ep130 = SEASON3_EPISODES.find((e) => e.episode === 130)!;
  assert.ok(ep130.sceneBeats.some((b) => b.speakerId === 'freeza'));
  assert.equal(ep130.battleConfig?.enemyId, 'freeza');

  const ep133 = SEASON3_EPISODES.find((e) => e.episode === 133)!;
  assert.ok(ep133.summary.includes('Super Saiyajin 2') || ep133.objectiveText.includes('Super Saiyajin 2'));
  assert.ok(ep133.sceneBeats.some((b) => b.speakerId === 'whis'));

  const ep134 = SEASON3_EPISODES.find((e) => e.episode === 134)!;
  assert.ok(ep134.sceneBeats.some((b) => b.speakerId === 'whis'));

  const ep135 = SEASON3_EPISODES.find((e) => e.episode === 135)!;
  assert.ok(ep135.sceneBeats.some((b) => b.speakerId === 'goku'));
  assert.ok(ep135.outroBeats?.some((b) => b.text.toLowerCase().includes('episódio 136')));

  // Ao completar Ch. 61 + todos os episódios de T2 e T3, destino marca conclusão até o Ep. 135
  const fresh = createFreshSaveData();
  const ch61 = STORY_CHAPTERS[STORY_CHAPTERS.length - 1];
  const allDoneProgress = {
    ...fresh.progress,
    storyChapterIndex: STORY_CHAPTERS.length - 1,
    completedChapterIds: [ch61.id],
    storyFlags: ['ep61_epilogue_uub'],
    completedSeason2EpisodeIds: SEASON2_EPISODES.map((e) => e.id),
    completedSeason3EpisodeIds: SEASON3_EPISODES.map((e) => e.id),
  };
  const finalTarget = getActiveStoryTarget(allDoneProgress);
  assert.equal(finalTarget.kind, 'complete');
  assert.equal(finalTarget.episodeNumber, 135);
});

