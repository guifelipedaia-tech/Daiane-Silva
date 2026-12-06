import test from 'node:test';
import assert from 'node:assert/strict';

import { INTERIORS } from '../src/world/interiors';
import { NPCS, REGIONS } from '../src/world/regions';
import { CHARACTERS } from '../src/characters/characters';
import { TRANSFORMATIONS } from '../src/combat/transformations';
import {
  BABIDI_SHIP_INFILTRATION,
  computeKiSignatureRadius,
  evaluateCameraDetection,
  evaluateGuardDetection,
  resolveBabidiInfiltrationOutcome,
} from '../src/systems/infiltration';
import {
  DISGUISE_CATALOG,
  appendWitnessMemory,
  getNpcMemoryReaction,
  getNpcRoutineState,
} from '../src/systems/npcLivingWorld';
import {
  advanceBeamStruggle,
  createBeamStruggle,
  damageArenaProp,
  generateArenaDestructibleProps,
} from '../src/engine/battlePhysics';
import {
  calculateMaxHp,
  calculatePowerLevel,
  computePowerOverwhelmCombatScale,
  getCharacterScaledAttributes,
  getEffectiveAttributes,
  getFighterAllowedTransformations,
  isHenchmanEnemy,
} from '../src/systems/progression';
import { CURRENT_SAVE_VERSION, createFreshSaveData, hydrateSave } from '../src/systems/save';
import { STORY_CHAPTERS } from '../src/story/campaign';
import { SEASON1_EPISODES } from '../src/story/season1Data';
import { SEASON2_EPISODES } from '../src/story/season2Data';
import { SEASON3_EPISODES } from '../src/story/season3Data';

test('V17 · Nave de Babidi e os 10 interiores preservam estrutura completa de infiltração', () => {
  assert.equal(Object.keys(INTERIORS).length, 10);
  const bab = INTERIORS.bab_nave;
  assert.ok(bab);
  assert.equal(BABIDI_SHIP_INFILTRATION.interiorId, 'bab_nave');
  assert.ok(BABIDI_SHIP_INFILTRATION.guards.length >= 4);
  assert.ok(BABIDI_SHIP_INFILTRATION.cameras.length >= 3);
  assert.ok(BABIDI_SHIP_INFILTRATION.terminals.length >= 2);
  assert.ok(BABIDI_SHIP_INFILTRATION.doors.length >= 2);
  assert.ok(BABIDI_SHIP_INFILTRATION.vents.length >= 2);
  assert.ok(BABIDI_SHIP_INFILTRATION.intels.length >= 2);
  assert.ok(BABIDI_SHIP_INFILTRATION.prisoners.length >= 1);
  assert.ok(BABIDI_SHIP_INFILTRATION.lockers.length >= 1);
});

test('V17 · Detecção furtiva, ocultação de Ki, disfarces e desfechos de infiltração', () => {
  const stealthKi = computeKiSignatureRadius(true, 'base', false, false);
  const loudKi = computeKiSignatureRadius(false, 'ssj', false, false);
  assert.ok(stealthKi < 95);
  assert.ok(loudKi > 250);

  // Disguised + suppressed Ki bluffs guard cleanly inside vision cone
  const bluff = evaluateGuardDetection({
    observerX: 100,
    observerY: 100,
    facingRad: 0,
    visionRange: 220,
    visionFovRad: 1.05,
    playerX: 200,
    playerY: 100,
    kiSignatureRadius: stealthKi,
    equippedDisguise: 'disfarce_soldado_majin',
    bluffDisguises: ['disfarce_soldado_majin'],
    transformation: 'base',
    obstacles: [],
  });
  assert.equal(bluff.detected, false);
  assert.equal(bluff.reason, 'disguise_bluff');

  // Transformed aura exposes disguise immediately
  const exposed = evaluateGuardDetection({
    observerX: 100,
    observerY: 100,
    facingRad: 0,
    visionRange: 220,
    visionFovRad: 1.05,
    playerX: 200,
    playerY: 100,
    kiSignatureRadius: loudKi,
    equippedDisguise: 'disfarce_soldado_majin',
    bluffDisguises: ['disfarce_soldado_majin'],
    transformation: 'ssj',
    obstacles: [],
  });
  assert.equal(exposed.detected, true);
  assert.equal(exposed.reason, 'ki_spike');

  // Shadow cloak defeats optical camera sweeps beyond 85px with suppressed Ki
  const camHidden = evaluateCameraDetection({
    observerX: 100,
    observerY: 100,
    facingRad: 0,
    visionRange: 230,
    visionFovRad: 0.75,
    playerX: 210,
    playerY: 100,
    kiSignatureRadius: stealthKi,
    equippedDisguise: 'manto_sombra',
    transformation: 'base',
    obstacles: [],
  });
  assert.equal(camHidden, false);

  const silentOutcome = resolveBabidiInfiltrationOutcome({
    alertTriggeredCount: 0,
    guardsDefeatedCount: 0,
    equippedDisguise: 'none',
    usedDisguiseBluff: false,
    intelIds: ['intel_mapa_energia', 'intel_dossie_dabura'],
    freedPrisonerIds: ['prisoner_patrulheiro'],
  });
  assert.equal(silentOutcome.approach, 'silent');
  assert.ok(silentOutcome.xpReward > 300);
  assert.ok(silentOutcome.suspicionDelta < 0);
});

test('V17 · Mundo vivo dos NPCs: rotinas por horário, memórias de testemunhas e disfarces', () => {
  const gohanNpc = NPCS.find((n) => n.id === 'npc_gohan_escola');
  const kaiohNpc = NPCS.find((n) => n.characterId === 'kaioh');
  assert.ok(gohanNpc);
  assert.ok(kaiohNpc);

  const morning = getNpcRoutineState(gohanNpc!, 'manha');
  const evening = getNpcRoutineState(gohanNpc!, 'entardecer');
  assert.equal(morning.activity, 'estudando');
  assert.equal(evening.activity, 'treinando');
  assert.notEqual(morning.x, evening.x);

  const save = createFreshSaveData();
  save.progress.witnessMemories = appendWitnessMemory(save.progress.witnessMemories, {
    actorId: 'npc_videl_escola',
    label: 'Videl · Clarão dourado avistado no pátio.',
    regionId: 'escola_estrela_laranja',
    day: 2,
    discreet: false,
  });
  save.progress.infiltrationRecords = {
    infiltracao_nave_babidi: {
      missionId: 'infiltracao_nave_babidi',
      approach: 'silent',
      intelFound: ['intel_mapa_energia'],
      prisonersFreed: ['prisoner_patrulheiro'],
      alarmsTriggered: 0,
      completed: true,
      completedAtDay: 2,
    },
  };
  const kaiohMemory = getNpcMemoryReaction(kaiohNpc!, save.progress);
  assert.equal(kaiohMemory.memoryTag, 'Infiltração Silenciosa na Nave');
  assert.ok(kaiohMemory.reactionLine);
  assert.ok(DISGUISE_CATALOG.disfarce_soldado_majin.stealthBonus > 0.5);
});

test('V17 · Física de batalha: cenários destrutíveis e choque de poderes (Beam Struggle)', () => {
  const props = generateArenaDestructibleProps('terras_babidi', 1200, 720);
  assert.equal(props.length, 4);
  assert.equal(damageArenaProp(props[0], 40), false);
  assert.equal(damageArenaProp(props[0], 60), true);
  assert.equal(props[0].destroyed, true);

  const struggle = createBeamStruggle(600, 360, '#38BDF8', '#EF4444', 180, 140);
  const res = advanceBeamStruggle(struggle, 2.5, 0.4, 0.6);
  assert.equal(res.finished, true);
  assert.equal(res.winner, 'player');
});

test('V17 · Transformações de aliados em batalha e escalonamento de atributos', () => {
  assert.deepEqual(getFighterAllowedTransformations('goku', ['base']), ['base', 'ssj', 'ssj2', 'ssj3']);
  assert.deepEqual(getFighterAllowedTransformations('vegeta', ['base']), ['base', 'ssj', 'ssj2']);
  assert.deepEqual(getFighterAllowedTransformations('gohan', ['base']), ['base', 'ssj', 'ssj2']);

  const gokuBase = getCharacterScaledAttributes(CHARACTERS.goku.baseStats, 25, 'base');
  const gokuSsj2 = getCharacterScaledAttributes(CHARACTERS.goku.baseStats, 25, 'ssj2');
  assert.ok(gokuSsj2.forca > gokuBase.forca * 1.7);
});

test('V17 · Normal e todas as transformações (Oozaru até Divino Cósmico) escalam dano real contra capangas', () => {
  const highLevel = 48;
  const felipeBaseAttrs = {
    forca: 210,
    velocidade: 205,
    defesa: 185,
    energiaKi: 220,
    resistencia: 200,
  };
  const minionId = 'soldado_freeza';
  assert.equal(isHenchmanEnemy(minionId), true);
  assert.equal(isHenchmanEnemy('pui_pui'), true);
  assert.equal(isHenchmanEnemy('yakon'), true);
  assert.equal(isHenchmanEnemy('bills'), false);

  const minionAttrs = getCharacterScaledAttributes(CHARACTERS[minionId].baseStats, highLevel, 'base');
  const minionPL = calculatePowerLevel(
    highLevel,
    minionAttrs,
    [],
    { trajeId: null, acessorioId: null },
    'base'
  );
  const minionHp = Math.round(calculateMaxHp(minionAttrs, highLevel) * 0.95);

  const forms = ['base', 'oozaru', 'ikari', 'ssj', 'ssj2', 'ssj3', 'divino_cosmico'] as const;
  let prevDamage = 0;
  for (const form of forms) {
    const pl = calculatePowerLevel(
      highLevel,
      felipeBaseAttrs,
      [],
      { trajeId: null, acessorioId: null },
      form,
      []
    );
    const scale = computePowerOverwhelmCombatScale({
      attackerPowerLevel: pl,
      defenderPowerLevel: minionPL,
      attackerTransformation: form,
      attackerId: 'felipe',
      defenderId: minionId,
      isBossBattle: false,
    });
    const effAttrs = getEffectiveAttributes(
      felipeBaseAttrs,
      [],
      { trajeId: null, acessorioId: null },
      form,
      []
    );
    const rawPunch = 13 + effAttrs.forca * 0.68;
    const effectiveDef = minionAttrs.defesa * (1 - scale.armorBypass);
    const finalDamage =
      rawPunch *
      scale.transformationPotency *
      scale.overwhelmMult *
      (100 / (100 + effectiveDef * 1.4));

    assert.ok(
      finalDamage > prevDamage,
      `Forma ${form} (${Math.round(finalDamage)}) deve causar mais dano que a anterior (${Math.round(prevDamage)})`
    );
    if (form === 'base') {
      assert.ok(
        finalDamage >= minionHp * 0.1,
        `Forma Normal (${Math.round(finalDamage)}) não deve travar em capanga (${minionHp} HP)`
      );
    }
    if (form === 'divino_cosmico') {
      assert.ok(pl > 1_000_000, `Esperava PL > 1M na Forma Divina, obteve ${pl}`);
      assert.equal(scale.disablePerfectGuard, true);
      assert.equal(scale.disableEvasiveBurst, true);
      assert.equal(scale.autoBreakGuardOnHeavy, true);
      assert.ok(
        finalDamage >= minionHp * 0.65,
        `Dano divino (${Math.round(finalDamage)}) deve derrubar capanga (${minionHp} HP) em 1-2 golpes`
      );
    }
    prevDamage = finalDamage;
  }

  // Multiplicadores oficiais permanecem intactos
  assert.equal(TRANSFORMATIONS.divino_cosmico.multipliers.powerMultiplier, 4.6);
});

test('V17 · Invariantes preservados: 135 episódios, 11 regiões e migração de save V7', () => {
  assert.equal(STORY_CHAPTERS.length, 61);
  assert.equal(SEASON1_EPISODES.length, 80);
  assert.equal(SEASON2_EPISODES.length, 25);
  assert.equal(SEASON3_EPISODES.length, 30);
  assert.equal(Object.keys(REGIONS).length, 11);

  const fresh = createFreshSaveData();
  const hydrated = hydrateSave({
    ...fresh,
    version: 6,
    progress: {
      ...fresh.progress,
      kiSuppressed: true,
      equippedDisguise: 'manto_sombra',
    },
  });
  assert.equal(hydrated.version, CURRENT_SAVE_VERSION);
  assert.equal(hydrated.progress.kiSuppressed, true);
  assert.equal(hydrated.progress.equippedDisguise, 'manto_sombra');
});
