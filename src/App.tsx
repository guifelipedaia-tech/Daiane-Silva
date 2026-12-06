import { useCallback, useEffect, useRef, useState } from 'react';
import { CHARACTERS } from './characters/characters';
import { TECHNIQUES } from './combat/techniques';
import {
  TRANSFORMATIONS,
  recordTransformationMasteryUsage,
} from './combat/transformations';
import { resolveRegionAmbientMood, soundEngine } from './engine/audio';
import { CombatEndReport, CombatSessionConfig, GameEngine } from './engine/gameEngine';
import { DIALOGUES, SIDE_QUESTS, STORY_CHAPTERS, getChapterDestinationInfo } from './story/campaign';
import {
  getActiveStoryDestinationInfo,
  getActiveStoryTarget,
} from './story/storyContinuation';
import {
  SEASON1_EPISODES,
  SPECIAL_SAGA_MISSIONS,
  buildSeason1EpisodeDialogue,
} from './story/season1Data';
import {
  SEASON2_EPISODES,
  buildSeason2EpisodeDialogue,
  buildSeason2OutroDialogue,
} from './story/season2Data';
import {
  SEASON3_EPISODES,
  buildSeason3EpisodeDialogue,
  buildSeason3OutroDialogue,
} from './story/season3Data';
import { DIFFICULTY_META } from './systems/controls';
import {
  addItemToInventory,
  consumeItemFromInventory,
  ITEM_CATALOG,
} from './systems/inventory';
import {
  advanceTournamentAfterPlayerWin,
  BOSS_RUSH_TRAILS,
  BossRushTrailDef,
  createNewTournamentBracket,
  SURVIVAL_GAUNTLET,
  TRAINING_MODES,
} from './systems/modes';
import { calculatePowerLevel, grantExperience } from './systems/progression';
import {
  CURRENT_SAVE_VERSION,
  createFreshSaveData,
  listAllSaves,
  loadAuto,
  saveAuto,
  saveManualSlot,
  syncUnlockedTransformationsWithFlags,
} from './systems/save';
import {
  advanceWorldClock,
  computeSkillBonuses,
  evaluateAchievements,
  getBestiaryEntry,
  recordTechniqueUsage,
  SKILL_TREE,
} from './systems/rpgSystems';
import {
  ActivityMiniGameType,
  Attributes,
  ChallengeDef,
  DestinationNotice,
  DialogueChoice,
  DialogueSequence,
  DifficultyLevel,
  EquipmentState,
  FelipeCustomization,
  FusionOutcome,
  GameMode,
  GameSettings,
  HudSnapshot,
  InteractivePropDef,
  InventoryItem,
  NpcDef,
  PlayerProgress,
  PortalZone,
  RegionId,
  SaveData,
  SideQuest,
  StoryChapter,
  TournamentState,
  TrainingFocus,
} from './types/game';
import { DialogueOverlay } from './ui/DialogueOverlay';
import { GameHUD } from './ui/GameHUD';
import { GameMenuModal, MenuTabId } from './ui/GameMenuModal';
import { ActivityCompletionResult, PlayableActivityOverlay } from './ui/PlayableActivityOverlay';
import {
  BossRushSelector,
  ChallengeSelector,
  FreeBattleSelector,
  NpcModal,
  ResultModal,
  SurvivalHub,
  TournamentHub,
  TrainingSelector,
} from './ui/ModeOverlays';
import { TitleMenu } from './ui/TitleMenu';
import { NPCS, REGIONS } from './world/regions';
import { INTERIORS } from './world/interiors';
import {
  BABIDI_SHIP_INFILTRATION,
  resolveBabidiInfiltrationOutcome,
} from './systems/infiltration';
import { appendWitnessMemory, DISGUISE_CATALOG } from './systems/npcLivingWorld';
import { DisguiseId } from './types/game';

type ActiveOverlay =
  | null
  | { type: 'menu'; tab: MenuTabId }
  | { type: 'dialogue'; sequence: DialogueSequence; nextStepHint?: string; onDone: () => void }
  | { type: 'npc'; npc: NpcDef }
  | { type: 'free_battle' }
  | { type: 'training_select' }
  | { type: 'challenge_select' }
  | { type: 'tournament' }
  | { type: 'survival_hub' }
  | { type: 'boss_rush_hub' }
  | {
      type: 'activity';
      activityType: ActivityMiniGameType;
      title: string;
      subtitle?: string;
      onComplete: (res: ActivityCompletionResult) => void;
    }
  | {
      type: 'result';
      won: boolean;
      title: string;
      subtitle: string;
    xpEarned: number;
    zeniEarned: number;
    leveledUp: boolean;
    newLevel: number;
    failureReason?: string;
    combatTip?: string;
    combatSummary?: {
      maxCombo: number;
      totalDamage: number;
      perfectGuards: number;
      zVanishes: number;
    };
    fusionResult?: {
      outcome: FusionOutcome;
      perfectHits: number;
      minorMistakes: number;
      misses: number;
      accuracyPct: number;
    };
    nextDestination?: {
      chapterNumber: number;
      regionName: string;
      locationLabel: string;
      targetX: number;
      targetY: number;
    };
    nextActionLabel?: string;
    onNextAction?: () => void;
    onContinue: () => void;
    onRetry?: () => void;
  };

function pickStoryNpcIdForChapter(ch: StoryChapter): string | undefined {
  if (ch.targetNpcId) return ch.targetNpcId;
  const outdoorNpcs = NPCS.filter((n) => !n.interiorId && n.regionId === ch.regionId);
  const npcsInRegion = outdoorNpcs.length > 0 ? outdoorNpcs : NPCS.filter((n) => n.regionId === ch.regionId);
  if (npcsInRegion.length === 0) return undefined;
  const enemyId = ch.battleConfig?.enemyId;
  if (enemyId) {
    const byEnemy = npcsInRegion.find((n) => n.characterId === enemyId);
    if (byEnemy) return byEnemy.id;
  }
  const preferredOrder = ['gohan', 'goten', 'videl', 'goku', 'kaioh', 'vegeta', 'piccolo'];
  for (const pref of preferredOrder) {
    const match = npcsInRegion.find((n) => n.characterId === pref);
    if (match) return match.id;
  }
  return npcsInRegion[0].id;
}

export default function App() {
  const initialSave = useRef<SaveData>(loadAuto() || createFreshSaveData());

  const [mode, setMode] = useState<GameMode>('TITLE');
  const [sceneMode, setSceneMode] = useState<'exploration' | 'combat'>('exploration');
  const [progress, setProgress] = useState<PlayerProgress>(initialSave.current.progress);
  const [customization, setCustomization] = useState<FelipeCustomization>(
    initialSave.current.customization
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(initialSave.current.inventory);
  const [equipment, setEquipment] = useState<EquipmentState>(initialSave.current.equipment);
  const [settings, setSettings] = useState<GameSettings>(initialSave.current.settings);

  const [tournament, setTournament] = useState<TournamentState>({
    active: false,
    registered: false,
    currentRound: 'quartas',
    participants: [],
    matches: [],
    championshipsWon: initialSave.current.progress.tournamentWins,
  });

  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [destinationBanner, setDestinationBanner] = useState<DestinationNotice | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const launchStoryRef = useRef<(idx: number) => void>(() => {});
  const userToggledTouchRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    hp: 400,
    maxHp: 400,
    ki: 250,
    maxKi: 250,
    stamina: 100,
    maxStamina: 100,
    transformation: 'base',
    comboCount: 0,
    comboTimer: 0,
    powerLevel: calculatePowerLevel(
      initialSave.current.progress.level,
      initialSave.current.progress.attributes,
      initialSave.current.inventory,
      initialSave.current.equipment,
      'base',
      initialSave.current.progress.unlockedSkills
    ),
    isFlying: false,
    cooldowns: {},
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const hudRef = useRef<HudSnapshot>(hud);
  hudRef.current = hud;
  const survivalRunRef = useRef<{
    waveIdx: number;
    hpRatio: number;
    totalXp: number;
    totalZeni: number;
  } | null>(null);
  const bossRushRunRef = useRef<{
    trailId: BossRushTrailDef['id'];
    bossIdx: number;
  } | null>(null);
  const activeCombatMetaRef = useRef<{
    config: CombatSessionConfig;
    storyChapterIdx?: number;
    fieldSpawnId?: string;
    specialMissionId?: string;
    season1EpisodeId?: string;
    season2EpisodeId?: string;
    season3EpisodeId?: string;
  } | null>(null);
  const launchSeason1Ref = useRef<(episodeId: string) => void>(() => {});
  const launchSeason2Ref = useRef<(episodeId: string) => void>(() => {});
  const launchSeason3Ref = useRef<(episodeId: string) => void>(() => {});
  const advanceStoryRef = useRef<() => void>(() => {});
  const lastSuspicionDialogueAtRef = useRef<number>(0);
  const suspicionCheckCountRef = useRef<number>(0);

  // Refs for latest state inside engine callbacks
  const stateRef = useRef({
    progress,
    customization,
    inventory,
    equipment,
    settings,
    mode,
    tournament,
    overlay,
    sceneMode,
  });
  stateRef.current = {
    progress,
    customization,
    inventory,
    equipment,
    settings,
    mode,
    tournament,
    overlay,
    sceneMode,
  };

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  const showDestinationBanner = useCallback((notice: DestinationNotice | null, autoHideMs = 14000) => {
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    setDestinationBanner(notice);
    if (notice && autoHideMs > 0) {
      bannerTimerRef.current = window.setTimeout(() => {
        setDestinationBanner((curr) => (curr?.id === notice.id ? null : curr));
        bannerTimerRef.current = null;
      }, autoHideMs);
    }
  }, []);

  // Auto-save on core state changes
  useEffect(() => {
    if (mode === 'TITLE') return;
    saveAuto({
      version: CURRENT_SAVE_VERSION,
      savedAt: new Date().toISOString(),
      slotName: 'Salvamento Automático',
      progress,
      customization,
      inventory,
      equipment,
      settings,
    });
  }, [progress, customization, inventory, equipment, settings, mode]);

  // Sync engine whenever state changes
  useEffect(() => {
    engineRef.current?.syncState(progress, customization, inventory, equipment, settings);
  }, [progress, customization, inventory, equipment, settings]);

  // Sync golden Canvas story compass & objective beacon
  useEffect(() => {
    if (mode === 'TITLE') {
      engineRef.current?.setStoryGuide(null);
      return;
    }
    const target = getActiveStoryTarget(progress);
    if (target.kind === 'complete') {
      engineRef.current?.setStoryGuide(null);
      return;
    }
    const npcId = target.kind === 'chapter' ? pickStoryNpcIdForChapter(target.chapter) : undefined;
    const npcName = npcId ? NPCS.find((n) => n.id === npcId)?.name : undefined;
    engineRef.current?.setStoryGuide({
      targetRegion: target.regionId,
      chapterNumber: target.episodeNumber,
      title: `Ep. ${target.episodeNumber}: ${target.title}`,
      locationLabel: target.locationLabel,
      actionHint: npcName ? `Episódio ${target.episodeNumber} · ${npcName}` : `Episódio ${target.episodeNumber}`,
      targetX: target.spawnX,
      targetY: target.spawnY,
      targetNpcId: npcId,
    });
  }, [
    progress.storyChapterIndex,
    progress.currentRegion,
    progress.completedChapterIds,
    progress.completedSeason2EpisodeIds,
    progress.completedSeason3EpisodeIds,
    progress.storyFlags,
    mode,
  ]);

  // Pause engine & sync narrative depth blur + ambient audio when an overlay modal is open
  useEffect(() => {
    const shouldPause = mode === 'TITLE' || overlay !== null;
    engineRef.current?.setPaused(shouldPause);
    if (mode === 'TITLE') {
      soundEngine.setAmbientMood('silent', { fadeSec: 0.45 });
      return;
    }
    if (overlay?.type === 'dialogue') {
      engineRef.current?.setNarrativeOverlayBlur(
        true,
        sceneMode === 'exploration'
          ? resolveRegionAmbientMood(progress.currentRegion, progress.timeOfDay)
          : undefined
      );
    } else if (overlay?.type === 'result') {
      engineRef.current?.setNarrativeOverlayBlur(true);
    } else if (overlay === null) {
      engineRef.current?.setNarrativeOverlayBlur(
        false,
        sceneMode === 'exploration'
          ? resolveRegionAmbientMood(progress.currentRegion, progress.timeOfDay)
          : undefined
      );
    }
  }, [mode, overlay, sceneMode, progress.currentRegion, progress.timeOfDay]);

  const startCombatSession = useCallback(
    (
      config: CombatSessionConfig,
      extra?: {
        storyChapterIdx?: number;
        fieldSpawnId?: string;
        specialMissionId?: string;
        season1EpisodeId?: string;
        season2EpisodeId?: string;
        season3EpisodeId?: string;
      }
    ) => {
      activeCombatMetaRef.current = {
        config,
        storyChapterIdx: extra?.storyChapterIdx,
        fieldSpawnId: extra?.fieldSpawnId,
        specialMissionId: extra?.specialMissionId,
        season1EpisodeId: extra?.season1EpisodeId,
        season2EpisodeId: extra?.season2EpisodeId,
        season3EpisodeId: extra?.season3EpisodeId,
      };
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = null;
      }
      setDestinationBanner(null);
      setSceneMode('combat');
      setOverlay(null);
      engineRef.current?.startCombat(config);
    },
    []
  );

  const applyAchievementsAndNotify = useCallback(
    (prog: PlayerProgress): PlayerProgress => {
      const { newlyUnlocked } = evaluateAchievements(prog);
      if (newlyUnlocked.length === 0) return prog;

      let totalXp = 0;
      let totalZeni = 0;
      let totalSp = 0;
      const newIds: string[] = [];
      for (const ach of newlyUnlocked) {
        totalXp += ach.rewardXp;
        totalZeni += ach.rewardZeni;
        totalSp += ach.rewardSkillPoints ?? 0;
        newIds.push(ach.id);
        showToast(`Conquista Desbloqueada: ${ach.title}!`);
      }
      const base: PlayerProgress = {
        ...prog,
        zeni: prog.zeni + totalZeni,
        skillPoints: (prog.skillPoints ?? 0) + totalSp,
        unlockedAchievements: Array.from(
          new Set([...(prog.unlockedAchievements || []), ...newIds])
        ),
      };
      const res = grantExperience(base, totalXp);
      if (res.leveledUp) soundEngine.playLevelUp();
      return res.updated;
    },
    [showToast]
  );

  const applyActivityOutcome = useCallback(
    (
      activityType: ActivityMiniGameType,
      res: ActivityCompletionResult,
      options?: { suppressSuspicionDialogue?: boolean }
    ) => {
      const cur = stateRef.current.progress;
      const nextSusp = Math.max(0, Math.min(100, (cur.suspicion ?? 0) + res.suspicionDelta));
      const isNewActivity = !(cur.schoolActivitiesCompleted || []).includes(activityType);
      const nextDiscreet =
        res.won && res.discreet
          ? (cur.discreetMissionsCompleted ?? 0) + 1
          : cur.discreetMissionsCompleted ?? 0;
      const earnedSp = res.won && res.discreet && nextDiscreet % 2 === 1 ? 1 : 0;
      const bonusXp = res.won ? (res.discreet ? 85 : 40) : 15;
      const nextRels = { ...(cur.relationships || {}) };
      if (res.won && res.discreet) {
        if (nextRels.gohan) {
          nextRels.gohan = {
            ...nextRels.gohan,
            friendship: Math.min(100, nextRels.gohan.friendship + 5),
          };
        }
        if (nextRels.videl) {
          nextRels.videl = {
            ...nextRels.videl,
            friendship: Math.min(100, nextRels.videl.friendship + 5),
          };
        }
      }
      const pre: PlayerProgress = {
        ...cur,
        suspicion: nextSusp,
        discreetMissionsCompleted: nextDiscreet,
        skillPoints: (cur.skillPoints ?? 0) + earnedSp,
        schoolActivitiesCompleted: isNewActivity
          ? [...(cur.schoolActivitiesCompleted || []), activityType]
          : cur.schoolActivitiesCompleted || [],
        relationships: nextRels,
      };
      const xpRes = grantExperience(pre, bonusXp);
      if (xpRes.leveledUp) soundEngine.playLevelUp();
      setProgress(applyAchievementsAndNotify(xpRes.updated));
      showToast(
        `${res.summary}${earnedSp > 0 ? ' · +1 Pt de Habilidade (Discrição)!' : ''}`
      );
      const secretAlreadyRevealed = cur.storyFlags.includes('secret_revealed');
      const nowMs = Date.now();
      const cooldownElapsed = nowMs - lastSuspicionDialogueAtRef.current >= 45000;
      if (
        !options?.suppressSuspicionDialogue &&
        !secretAlreadyRevealed &&
        res.suspicionDelta > 0 &&
        nextSusp >= 75 &&
        cooldownElapsed
      ) {
        lastSuspicionDialogueAtRef.current = nowMs;
        const videlLines = [
          'Ei, Felipe! Que história é essa?! Esse seu jeito de agir e essa força não são normais para um aluno de 12 anos!',
          'Espere um segundo, Felipe! Eu vi você segurando o golpe de novo — você e o Gohan escondem a mesma coisa, não é?!',
          'Não adianta mudar de assunto! Ninguém comum reage nessa velocidade na Escola Estrela Laranja!',
        ];
        const lineText = videlLines[suspicionCheckCountRef.current % videlLines.length];
        suspicionCheckCountRef.current += 1;
        setTimeout(() => {
          const latest = stateRef.current;
          if (latest.mode === 'TITLE' || latest.sceneMode === 'combat' || latest.overlay !== null) {
            return;
          }
          setOverlay({
            type: 'dialogue',
            sequence: {
              id: `dlg_suspicion_check_${suspicionCheckCountRef.current}`,
              title: 'Suspeita Alta na Escola Estrela Laranja!',
              lines: [
                {
                  speakerId: 'videl',
                  speakerName: 'Videl',
                  expression: 'surpreso',
                  text: lineText,
                  portraitSide: 'right',
                },
                {
                  speakerId: 'gohan',
                  speakerName: 'Gohan',
                  expression: 'serio',
                  text: '(Gohan troca um olhar nervoso com você tentando disfarçar.) Calma, Videl... você deve ter visto errado!',
                  portraitSide: 'right',
                  choices: [
                    {
                      id: 'disfarce_treino',
                      label: 'Sorrir calmo: "É só treino de artes marciais desde pequeno!"',
                      reputationDelta: 2,
                      bondTarget: 'videl',
                      friendshipDelta: 3,
                    },
                    {
                      id: 'disfarce_vento',
                      label: 'Mudar de assunto: "Deve ter sido uma rajada de vento forte no campo."',
                      bondTarget: 'gohan',
                      friendshipDelta: 3,
                    },
                  ],
                },
              ],
            },
            onDone: () => {
              setProgress((p) => ({
                ...p,
                suspicion: Math.min(35, Math.max(10, (p.suspicion ?? 0) - 55)),
              }));
              setOverlay(null);
              showToast('Você despistou as perguntas e reduziu a suspeita escolar.');
            },
          });
        }, 350);
      }
    },
    [applyAchievementsAndNotify, showToast]
  );

  const launchStoryChapter = useCallback(
    (chapterIdx: number) => {
      const ch = STORY_CHAPTERS[Math.min(chapterIdx, STORY_CHAPTERS.length - 1)];
      setMode('STORY');
      setSceneMode('exploration');
      setOverlay(null);
      setProgress((prev) => ({
        ...prev,
        currentRegion: ch.regionId,
        playerX: ch.spawnX,
        playerY: ch.spawnY,
        discoveredRegions: Array.from(new Set([...prev.discoveredRegions, ch.regionId])),
      }));

      const beginBattle = () => {
        if (!ch.battleConfig) {
          const curProg = stateRef.current.progress;
          const mergedFlags = Array.from(
            new Set([...curProg.storyFlags, ...ch.unlockFlagsOnComplete])
          );
          const nextIdx =
            chapterIdx === curProg.storyChapterIndex
              ? Math.min(STORY_CHAPTERS.length - 1, curProg.storyChapterIndex + 1)
              : curProg.storyChapterIndex;
          const clock = advanceWorldClock(curProg.worldDay ?? 1, curProg.timeOfDay ?? 'manha', 1);
          const matchedS1 = SEASON1_EPISODES.filter(
            (e) => e.linkedChapterNumber === ch.number
          ).map((e) => e.id);
          const pre: PlayerProgress = {
            ...curProg,
            zeni: curProg.zeni + ch.zeniReward,
            storyChapterIndex: nextIdx,
            storyFlags: mergedFlags,
            unlockedTransformations: syncUnlockedTransformationsWithFlags(mergedFlags),
            completedChapterIds: Array.from(
              new Set([...(curProg.completedChapterIds || []), ch.id])
            ),
            completedSeason1EpisodeIds: Array.from(
              new Set([...(curProg.completedSeason1EpisodeIds || []), ...matchedS1])
            ),
            discoveredMemories: ch.memoryUnlockId
              ? Array.from(new Set([...(curProg.discoveredMemories || []), ch.memoryUnlockId]))
              : curProg.discoveredMemories || [],
            worldDay: clock.worldDay,
            timeOfDay: clock.timeOfDay,
          };
          const { updated } = grantExperience(pre, ch.xpReward);
          setProgress(applyAchievementsAndNotify(updated));
          setOverlay(null);
          setSceneMode('exploration');
          engineRef.current?.setSceneMode('exploration');
          showToast(`${ch.title} concluído!`);
          return;
        }
        const battleCfg: CombatSessionConfig = {
          mode: 'story',
          enemyId: ch.battleConfig.enemyId,
          enemyName: ch.battleConfig.enemyName,
          enemyLevel: ch.battleConfig.enemyLevel,
          difficulty: ch.battleConfig.difficulty,
          arenaRegion: ch.battleConfig.arenaRegion,
          noFlightAllowed: ch.battleConfig.noFlightAllowed,
          multiStage: ch.battleConfig.multiStage,
          stageThresholds: ch.battleConfig.stageThresholds,
          isDaburaFinalDuel: ch.battleConfig.isDaburaFinalDuel,
          isFusionTraining: ch.battleConfig.isFusionTraining,
          playerCharacterId: ch.battleConfig.playerCharacterOverride,
          allyIds: ch.battleConfig.allyIds,
          extraEnemies: ch.battleConfig.extraEnemies,
          teamFormatLabel: ch.battleConfig.teamFormatLabel,
          battleScenes: ch.battleConfig.battleScenes,
          combatObjective: ch.battleConfig.combatObjective,
          objectiveTargetSec: ch.battleConfig.objectiveTargetSec,
          objectiveLabel: ch.battleConfig.objectiveLabel,
          maxSuspicionAllowed: ch.battleConfig.maxSuspicionAllowed,
          enableIntroScene: true,
          titleLabel: ch.title,
        };
        const isOminousBoss =
          ch.battleConfig.arenaRegion === 'terras_babidi' ||
          ch.battleConfig.arenaRegion === 'interior_boo' ||
          ch.battleConfig.enemyId === 'boo' ||
          ch.battleConfig.enemyId === 'super_boo' ||
          ch.battleConfig.enemyId === 'kid_boo' ||
          ch.battleConfig.enemyId === 'dabura';

        setOverlay(null);
        if (engineRef.current) {
          engineRef.current.playStoryBattleTransition({
            title: ch.title,
            subtitle: ch.battleConfig.teamFormatLabel
              ? `Batalha ${ch.battleConfig.teamFormatLabel} · Contra ${ch.battleConfig.enemyName}`
              : `Confronto contra ${ch.battleConfig.enemyName}`,
            mood: isOminousBoss ? 'ominous' : 'combat_tension',
            onMidpoint: () => {
              startCombatSession(battleCfg, { storyChapterIdx: chapterIdx });
            },
          });
        } else {
          startCombatSession(battleCfg, { storyChapterIdx: chapterIdx });
        }
      };

      const introInterior = ch.interiorId ?? null;
      const activityInterior =
        ch.activityInteriorId !== undefined ? ch.activityInteriorId : introInterior;

      const openActivityModal = () => {
        if (!ch.activityType) return;
        setOverlay({
          type: 'activity',
          activityType: ch.activityType,
          title: ch.activityTitle || ch.title,
          subtitle: ch.objectiveText,
          onComplete: (res) => {
            applyActivityOutcome(ch.activityType!, res, { suppressSuspicionDialogue: true });
            setOverlay(null);
            beginBattle();
          },
        });
      };

      const maybeRunActivityThenBattle = () => {
        if (ch.activityType && ch.activityRequiredBeforeBattle) {
          if (engineRef.current && activityInterior !== introInterior) {
            engineRef.current.playStorySceneTransition({
              regionId: ch.regionId,
              spawnX: ch.spawnX,
              spawnY: ch.spawnY,
              interiorId: activityInterior,
              title: ch.activityTitle || ch.title,
              subtitle: ch.locationLabel || REGIONS[ch.regionId].name,
              onReady: openActivityModal,
            });
          } else {
            openActivityModal();
          }
        } else {
          beginBattle();
        }
      };

      if (ch.introDialogueId && DIALOGUES[ch.introDialogueId]) {
        const arenaName = ch.battleConfig ? REGIONS[ch.battleConfig.arenaRegion].name : REGIONS[ch.regionId].name;
        const spotLabel = ch.locationLabel || arenaName;
        const battleHint = ch.battleConfig
          ? `${arenaName} — ${spotLabel} (Combate contra ${ch.battleConfig.enemyName})`
          : `${REGIONS[ch.regionId].name} — ${spotLabel}`;
        const openIntroDialogue = () => {
          setOverlay({
            type: 'dialogue',
            sequence: DIALOGUES[ch.introDialogueId!],
            nextStepHint: battleHint,
            onDone: maybeRunActivityThenBattle,
          });
        };
        if (engineRef.current) {
          engineRef.current.playStorySceneTransition({
            regionId: ch.regionId,
            spawnX: ch.spawnX,
            spawnY: ch.spawnY,
            interiorId: introInterior,
            title: `Episódio ${ch.number} · ${ch.title}`,
            subtitle: spotLabel,
            onReady: openIntroDialogue,
          });
        } else {
          openIntroDialogue();
        }
      } else if (ch.activityType && ch.activityRequiredBeforeBattle && engineRef.current) {
        engineRef.current.playStorySceneTransition({
          regionId: ch.regionId,
          spawnX: ch.spawnX,
          spawnY: ch.spawnY,
          interiorId: activityInterior,
          title: ch.activityTitle || ch.title,
          subtitle: ch.locationLabel || REGIONS[ch.regionId].name,
          onReady: openActivityModal,
        });
      } else {
        maybeRunActivityThenBattle();
      }
    },
    [applyActivityOutcome, applyAchievementsAndNotify, showToast, startCombatSession]
  );
  launchStoryRef.current = launchStoryChapter;

  const completeSpecialMissionRewards = useCallback(
    (missionId: string, commonMerge?: (base: PlayerProgress) => PlayerProgress) => {
      const sm = SPECIAL_SAGA_MISSIONS.find((m) => m.id === missionId);
      if (!sm) return;
      const curProg = stateRef.current.progress;
      const mergedFlags = sm.unlockFlag
        ? Array.from(new Set([...curProg.storyFlags, sm.unlockFlag]))
        : curProg.storyFlags;
      const prevUnlocked = curProg.unlockedTransformations;
      const nextUnlocked = syncUnlockedTransformationsWithFlags(mergedFlags);
      for (const tf of nextUnlocked) {
        if (!prevUnlocked.includes(tf) && tf !== 'base') {
          showToast(`Nova Transformação Desbloqueada: ${TRANSFORMATIONS[tf].name}!`);
        }
      }
      const matchedS1 = SEASON1_EPISODES.filter(
        (e) => e.linkedSpecialMissionId === missionId
      ).map((e) => e.id);
      const alreadyDone = (curProg.completedSpecialMissions || []).includes(missionId);
      const spBonus = !alreadyDone ? sm.skillPointReward ?? 0 : 0;
      const baseProg: PlayerProgress = {
        ...curProg,
        zeni: curProg.zeni + sm.zeniReward,
        skillPoints: (curProg.skillPoints ?? 0) + spBonus,
        storyFlags: mergedFlags,
        unlockedTransformations: nextUnlocked,
        completedSpecialMissions: Array.from(
          new Set([...(curProg.completedSpecialMissions || []), missionId])
        ),
        completedSeason1EpisodeIds: Array.from(
          new Set([...(curProg.completedSeason1EpisodeIds || []), ...matchedS1])
        ),
      };
      const pre = commonMerge ? commonMerge(baseProg) : baseProg;
      const { updated, leveledUp, newLevel } = grantExperience(pre, sm.xpReward);
      if (leveledUp) soundEngine.playLevelUp();
      setProgress(applyAchievementsAndNotify(updated));
      setOverlay({
        type: 'result',
        won: true,
        title: `Missão Concluída: ${sm.title}`,
        subtitle: `${sm.description}${spBonus > 0 ? ` (+${spBonus} Ponto de Habilidade!)` : ''}`,
        xpEarned: sm.xpReward,
        zeniEarned: sm.zeniReward,
        leveledUp,
        newLevel,
        onContinue: () => {
          setOverlay(null);
          setSceneMode('exploration');
          engineRef.current?.setSceneMode('exploration');
        },
      });
    },
    [applyAchievementsAndNotify, showToast]
  );

  const launchSpecialMission = useCallback(
    (missionId: string) => {
      const sm = SPECIAL_SAGA_MISSIONS.find((m) => m.id === missionId);
      if (!sm) return;
      const reg = REGIONS[sm.regionId];
      setMode('OPEN_WORLD');
      setSceneMode('exploration');
      setOverlay(null);
      setProgress((prev) => ({
        ...prev,
        currentRegion: sm.regionId,
        playerX: reg.width * 0.5,
        playerY: reg.height * 0.54,
        discoveredRegions: Array.from(new Set([...prev.discoveredRegions, sm.regionId])),
      }));

      const proceedToBattleOrDone = () => {
        if (!sm.battleConfig) {
          completeSpecialMissionRewards(sm.id);
          return;
        }
        const cfg: CombatSessionConfig = {
          mode: 'open_world',
          enemyId: sm.battleConfig.enemyId,
          enemyName: sm.battleConfig.enemyName,
          enemyLevel: sm.battleConfig.enemyLevel,
          difficulty: sm.battleConfig.difficulty,
          arenaRegion: sm.battleConfig.arenaRegion,
          allyIds: sm.battleConfig.allyIds,
          extraEnemies: sm.battleConfig.extraEnemies,
          teamFormatLabel: sm.battleConfig.teamFormatLabel,
          combatObjective: sm.battleConfig.combatObjective,
          objectiveTargetSec: sm.battleConfig.objectiveTargetSec,
          objectiveLabel: sm.battleConfig.objectiveLabel,
          noFlightAllowed: sm.battleConfig.noFlightAllowed,
          enableIntroScene: true,
          titleLabel: sm.title,
        };
        if (engineRef.current) {
          engineRef.current.playStoryBattleTransition({
            title: sm.title,
            subtitle: sm.battleConfig.teamFormatLabel
              ? `Missão ${sm.battleConfig.teamFormatLabel} · Contra ${sm.battleConfig.enemyName}`
              : `Confronto contra ${sm.battleConfig.enemyName}`,
            mood: 'combat_tension',
            onMidpoint: () => {
              startCombatSession(cfg, { specialMissionId: sm.id });
            },
          });
        } else {
          startCombatSession(cfg, { specialMissionId: sm.id });
        }
      };

      const openMissionActivity = () => {
        setOverlay({
          type: 'activity',
          activityType: sm.activityType!,
          title: sm.activityTitle || sm.title,
          subtitle: sm.objectiveText,
          onComplete: (res) => {
            applyActivityOutcome(sm.activityType!, res, { suppressSuspicionDialogue: true });
            setOverlay(null);
            proceedToBattleOrDone();
          },
        });
      };

      if (sm.activityType) {
        if (engineRef.current) {
          engineRef.current.playStorySceneTransition({
            regionId: sm.regionId,
            spawnX: reg.width * 0.5,
            spawnY: reg.height * 0.54,
            interiorId: sm.interiorId ?? null,
            title: sm.arcBadge,
            subtitle: sm.locationLabel || reg.name,
            onReady: openMissionActivity,
          });
        } else {
          openMissionActivity();
        }
      } else {
        proceedToBattleOrDone();
      }
    },
    [applyActivityOutcome, completeSpecialMissionRewards, startCombatSession]
  );

  const completeSeason2EpisodeRewards = useCallback(
    (episodeId: string, commonMerge?: (base: PlayerProgress) => PlayerProgress) => {
      const epIdx = SEASON2_EPISODES.findIndex((e) => e.id === episodeId);
      if (epIdx < 0) return;
      const ep = SEASON2_EPISODES[epIdx];
      const nextEp = epIdx + 1 < SEASON2_EPISODES.length ? SEASON2_EPISODES[epIdx + 1] : null;
      const curProg = stateRef.current.progress;
      const extraUnlockFlags: string[] = [];
      if (ep.episode === 88) extraUnlockFlags.push('unlock_oozaru');
      if (ep.episode === 98) extraUnlockFlags.push('unlock_ikari');
      if (ep.episode === 105) extraUnlockFlags.push('unlock_ssj');
      const mergedFlags = Array.from(
        new Set([
          ...curProg.storyFlags,
          ...(ep.unlockFlag ? [ep.unlockFlag] : []),
          ...extraUnlockFlags,
        ])
      );
      const prevUnlocked = curProg.unlockedTransformations;
      const unlockedT = syncUnlockedTransformationsWithFlags(mergedFlags);
      if (unlockedT.includes('oozaru') && !prevUnlocked.includes('oozaru')) {
        showToast('Transformação Desbloqueada (Ep. 88): Oozaru Controlado!');
      } else if (unlockedT.includes('ikari') && !prevUnlocked.includes('ikari')) {
        showToast('Transformação Desbloqueada (Ep. 98): Modo Ikari!');
      } else if (unlockedT.includes('ssj') && !prevUnlocked.includes('ssj')) {
        showToast('Transformação Desbloqueada (Ep. 105): Super Saiyajin!');
      }
      const alreadyDone = (curProg.completedSeason2EpisodeIds || []).includes(ep.id);
      const spBonus = !alreadyDone ? ep.skillPointReward ?? 0 : 0;
      const clock = advanceWorldClock(curProg.worldDay ?? 1, curProg.timeOfDay ?? 'manha', 1);
      const baseProg: PlayerProgress = {
        ...curProg,
        zeni: curProg.zeni + ep.zeniReward,
        skillPoints: (curProg.skillPoints ?? 0) + spBonus,
        storyFlags: mergedFlags,
        unlockedTransformations: unlockedT,
        completedSeason2EpisodeIds: Array.from(
          new Set([...(curProg.completedSeason2EpisodeIds || []), ep.id])
        ),
        worldDay: clock.worldDay,
        timeOfDay: clock.timeOfDay,
      };
      const pre = commonMerge ? commonMerge(baseProg) : baseProg;
      const { updated, leveledUp, newLevel } = grantExperience(pre, ep.xpReward);
      if (leveledUp) soundEngine.playLevelUp();
      setProgress(applyAchievementsAndNotify(updated));
      if (ep.episode === 105) {
        showToast('Prep. concluída! Siga para Batalha dos Deuses (Ep. 106)!');
      }
      const firstSeason3Ep = SEASON3_EPISODES[0];
      setOverlay({
        type: 'result',
        won: true,
        title: `T2 Ep. ${ep.episode} Concluído · ${ep.title}`,
        subtitle: `${ep.summary}${spBonus > 0 ? ` (+${spBonus} Pt de Habilidade!)` : ''}`,
        xpEarned: ep.xpReward,
        zeniEarned: ep.zeniReward,
        leveledUp,
        newLevel,
        nextActionLabel: nextEp
          ? `Próximo: T2 Ep. ${nextEp.episode} →`
          : firstSeason3Ep
          ? `Iniciar Batalha dos Deuses (Ep. ${firstSeason3Ep.episode}) →`
          : undefined,
        onNextAction: nextEp
          ? () => launchSeason2Ref.current(nextEp.id)
          : firstSeason3Ep
          ? () => launchSeason3Ref.current(firstSeason3Ep.id)
          : undefined,
        onContinue: () => {
          setOverlay(null);
          setSceneMode('exploration');
          engineRef.current?.setSceneMode('exploration');
        },
      });
    },
    [applyAchievementsAndNotify, showToast]
  );

  const launchSeason2Episode = useCallback(
    (episodeId: string) => {
      const ep = SEASON2_EPISODES.find((e) => e.id === episodeId);
      if (!ep) return;
      const reg = REGIONS[ep.regionId];
      setMode('OPEN_WORLD');
      setSceneMode('exploration');
      setOverlay(null);
      setProgress((prev) => ({
        ...prev,
        currentRegion: ep.regionId,
        playerX: reg.width * 0.5,
        playerY: reg.height * 0.54,
        discoveredRegions: Array.from(new Set([...prev.discoveredRegions, ep.regionId])),
      }));

      const finishWithoutBattle = () => {
        const outroSeq = buildSeason2OutroDialogue(ep);
        if (outroSeq) {
          setOverlay({
            type: 'dialogue',
            sequence: outroSeq,
            nextStepHint: `${ep.arcLabel} · Ep. ${ep.episode}`,
            onDone: () => completeSeason2EpisodeRewards(ep.id),
          });
        } else {
          completeSeason2EpisodeRewards(ep.id);
        }
      };

      const proceedToBattleOrOutro = () => {
        if (!ep.battleConfig) {
          finishWithoutBattle();
          return;
        }
        const bc = ep.battleConfig;
        const cfg: CombatSessionConfig = {
          mode: 'open_world',
          enemyId: bc.enemyId,
          enemyName: bc.enemyName,
          enemyLevel: bc.enemyLevel,
          difficulty: bc.difficulty,
          arenaRegion: bc.arenaRegion,
          allyIds: bc.allyIds,
          extraEnemies: bc.extraEnemies,
          teamFormatLabel: bc.teamFormatLabel,
          combatObjective: bc.combatObjective,
          objectiveTargetSec: bc.objectiveTargetSec,
          objectiveLabel: bc.objectiveLabel,
          noFlightAllowed: bc.noFlightAllowed,
          battleScenes: bc.battleScenes,
          enableIntroScene: true,
          titleLabel: `T2 Ep. ${ep.episode} · ${ep.title}`,
        };
        if (engineRef.current) {
          engineRef.current.playStoryBattleTransition({
            title: `T2 Ep. ${ep.episode} · ${ep.title}`,
            subtitle: bc.teamFormatLabel
              ? `Combate ${bc.teamFormatLabel} · Contra ${bc.enemyName}`
              : `Confronto contra ${bc.enemyName}`,
            mood: ep.arcNumber >= 4 ? 'ominous' : 'combat_tension',
            onMidpoint: () => {
              startCombatSession(cfg, { season2EpisodeId: ep.id });
            },
          });
        } else {
          startCombatSession(cfg, { season2EpisodeId: ep.id });
        }
      };

      const maybeRunActivityThenBattle = () => {
        if (ep.activityType) {
          setOverlay({
            type: 'activity',
            activityType: ep.activityType,
            title: ep.activityTitle || ep.title,
            subtitle: ep.objectiveText,
            onComplete: (res) => {
              applyActivityOutcome(ep.activityType!, res, { suppressSuspicionDialogue: true });
              setOverlay(null);
              proceedToBattleOrOutro();
            },
          });
        } else {
          proceedToBattleOrOutro();
        }
      };

      const introSeq = buildSeason2EpisodeDialogue(ep, false);
      const openIntro = () => {
        setOverlay({
          type: 'dialogue',
          sequence: introSeq,
          nextStepHint: `${ep.locationLabel} — ${ep.objectiveText}`,
          onDone: maybeRunActivityThenBattle,
        });
      };

      if (engineRef.current) {
        engineRef.current.playStorySceneTransition({
          regionId: ep.regionId,
          spawnX: reg.width * 0.5,
          spawnY: reg.height * 0.54,
          interiorId: ep.interiorId ?? null,
          title: `Temporada 2 · Ep. ${ep.episode}`,
          subtitle: `${ep.title} (${ep.locationLabel})`,
          onReady: openIntro,
        });
      } else {
        openIntro();
      }
    },
    [applyActivityOutcome, completeSeason2EpisodeRewards, startCombatSession]
  );
  launchSeason2Ref.current = launchSeason2Episode;

  const completeSeason1EpisodeRewards = useCallback(
    (episodeId: string, commonMerge?: (base: PlayerProgress) => PlayerProgress) => {
      const epIdx = SEASON1_EPISODES.findIndex((e) => e.id === episodeId);
      if (epIdx < 0) return;
      const ep = SEASON1_EPISODES[epIdx];
      const nextEp = epIdx + 1 < SEASON1_EPISODES.length ? SEASON1_EPISODES[epIdx + 1] : null;
      const curProg = stateRef.current.progress;
      const xpReward = ep.xpReward ?? 260 + ep.episode * 4;
      const zeniReward = ep.zeniReward ?? 320 + ep.episode * 5;
      const mergedFlags = ep.unlockFlag
        ? Array.from(new Set([...curProg.storyFlags, ep.unlockFlag]))
        : curProg.storyFlags;
      const clock = advanceWorldClock(curProg.worldDay ?? 1, curProg.timeOfDay ?? 'manha', 1);
      const baseProg: PlayerProgress = {
        ...curProg,
        zeni: curProg.zeni + zeniReward,
        storyFlags: mergedFlags,
        completedSeason1EpisodeIds: Array.from(
          new Set([...(curProg.completedSeason1EpisodeIds || []), ep.id])
        ),
        worldDay: clock.worldDay,
        timeOfDay: clock.timeOfDay,
      };
      const pre = commonMerge ? commonMerge(baseProg) : baseProg;
      const { updated, leveledUp, newLevel } = grantExperience(pre, xpReward);
      if (leveledUp) soundEngine.playLevelUp();
      setProgress(applyAchievementsAndNotify(updated));
      setOverlay({
        type: 'result',
        won: true,
        title: `T1 Ep. ${ep.episode} Concluído · ${ep.title}`,
        subtitle: ep.summary,
        xpEarned: xpReward,
        zeniEarned: zeniReward,
        leveledUp,
        newLevel,
        nextActionLabel: nextEp ? `Próximo: T1 Ep. ${nextEp.episode} →` : undefined,
        onNextAction: nextEp ? () => launchSeason1Ref.current(nextEp.id) : undefined,
        onContinue: () => {
          setOverlay(null);
          setSceneMode('exploration');
          engineRef.current?.setSceneMode('exploration');
        },
      });
    },
    [applyAchievementsAndNotify]
  );

  const launchSeason1Episode = useCallback(
    (episodeId: string) => {
      const ep = SEASON1_EPISODES.find((e) => e.id === episodeId);
      if (!ep) return;

      const linkedCh =
        typeof ep.linkedChapterNumber === 'number'
          ? STORY_CHAPTERS[ep.linkedChapterNumber - 1]
          : undefined;
      if (!ep.battleConfig && ep.linkedSpecialMissionId) {
        launchSpecialMission(ep.linkedSpecialMissionId);
        return;
      }
      if (
        !ep.battleConfig &&
        !ep.activityType &&
        linkedCh &&
        ep.linkedChapterNumber! - 1 <= stateRef.current.progress.storyChapterIndex
      ) {
        launchStoryChapter(ep.linkedChapterNumber! - 1);
        return;
      }

      const effectiveRegion = ep.regionId;
      const reg = REGIONS[effectiveRegion];
      const effectiveBattle = ep.battleConfig ?? linkedCh?.battleConfig;
      const effectiveActivity = ep.activityType ?? linkedCh?.activityType;
      const effectiveActivityTitle = ep.activityTitle ?? linkedCh?.activityTitle ?? ep.title;

      setMode('OPEN_WORLD');
      setSceneMode('exploration');
      setOverlay(null);
      setProgress((prev) => ({
        ...prev,
        currentRegion: effectiveRegion,
        playerX: reg.width * 0.5,
        playerY: reg.height * 0.54,
        discoveredRegions: Array.from(new Set([...prev.discoveredRegions, effectiveRegion])),
      }));

      const proceedToBattleOrDone = () => {
        if (!effectiveBattle) {
          completeSeason1EpisodeRewards(ep.id);
          return;
        }
        const cfg: CombatSessionConfig = {
          mode: 'open_world',
          enemyId: effectiveBattle.enemyId,
          enemyName: effectiveBattle.enemyName,
          enemyLevel: effectiveBattle.enemyLevel,
          difficulty: effectiveBattle.difficulty,
          arenaRegion: effectiveBattle.arenaRegion,
          allyIds: effectiveBattle.allyIds,
          extraEnemies: effectiveBattle.extraEnemies,
          teamFormatLabel: effectiveBattle.teamFormatLabel,
          combatObjective: effectiveBattle.combatObjective,
          objectiveTargetSec: effectiveBattle.objectiveTargetSec,
          objectiveLabel: effectiveBattle.objectiveLabel,
          noFlightAllowed: effectiveBattle.noFlightAllowed,
          enableIntroScene: true,
          titleLabel: `T1 Ep. ${ep.episode} · ${ep.title}`,
        };
        if (engineRef.current) {
          engineRef.current.playStoryBattleTransition({
            title: `T1 Ep. ${ep.episode} · ${ep.title}`,
            subtitle: effectiveBattle.teamFormatLabel
              ? `Combate ${effectiveBattle.teamFormatLabel} · Contra ${effectiveBattle.enemyName}`
              : `Confronto contra ${effectiveBattle.enemyName}`,
            mood: ep.episode >= 31 ? 'ominous' : 'combat_tension',
            onMidpoint: () => startCombatSession(cfg, { season1EpisodeId: ep.id }),
          });
        } else {
          startCombatSession(cfg, { season1EpisodeId: ep.id });
        }
      };

      const maybeRunActivityThenBattle = () => {
        if (effectiveActivity) {
          setOverlay({
            type: 'activity',
            activityType: effectiveActivity,
            title: effectiveActivityTitle,
            subtitle: ep.objectiveText,
            onComplete: (res) => {
              applyActivityOutcome(effectiveActivity, res, { suppressSuspicionDialogue: true });
              setOverlay(null);
              proceedToBattleOrDone();
            },
          });
        } else {
          proceedToBattleOrDone();
        }
      };

      const introSeq = buildSeason1EpisodeDialogue(ep);
      const openIntro = () => {
        setOverlay({
          type: 'dialogue',
          sequence: introSeq,
          nextStepHint: `${ep.locationLabel} — ${ep.objectiveText}`,
          onDone: maybeRunActivityThenBattle,
        });
      };

      if (engineRef.current) {
        engineRef.current.playStorySceneTransition({
          regionId: effectiveRegion,
          spawnX: reg.width * 0.5,
          spawnY: reg.height * 0.54,
          interiorId: ep.interiorId ?? null,
          title: `Temporada 1 · Ep. ${ep.episode}`,
          subtitle: `${ep.title} (${ep.locationLabel})`,
          onReady: openIntro,
        });
      } else {
        openIntro();
      }
    },
    [
      applyActivityOutcome,
      completeSeason1EpisodeRewards,
      launchSpecialMission,
      launchStoryChapter,
      startCombatSession,
    ]
  );
  launchSeason1Ref.current = launchSeason1Episode;

  const completeSeason3EpisodeRewards = useCallback(
    (episodeId: string, commonMerge?: (base: PlayerProgress) => PlayerProgress) => {
      const epIdx = SEASON3_EPISODES.findIndex((e) => e.id === episodeId);
      if (epIdx < 0) return;
      const ep = SEASON3_EPISODES[epIdx];
      const nextEp = epIdx + 1 < SEASON3_EPISODES.length ? SEASON3_EPISODES[epIdx + 1] : null;
      const curProg = stateRef.current.progress;
      const extraUnlockFlags: string[] = [];
      if (ep.episode === 133) extraUnlockFlags.push('unlock_ssj2');
      const mergedFlags = Array.from(
        new Set([
          ...curProg.storyFlags,
          ...(ep.unlockFlag ? [ep.unlockFlag] : []),
          ...extraUnlockFlags,
        ])
      );
      const prevUnlocked = curProg.unlockedTransformations;
      const unlockedT = syncUnlockedTransformationsWithFlags(mergedFlags);
      if (unlockedT.includes('ssj2') && !prevUnlocked.includes('ssj2')) {
        showToast('Transformação Desbloqueada (Ep. 133): Super Saiyajin 2 (Raios Azuis)!');
      }
      const alreadyDone = (curProg.completedSeason3EpisodeIds || []).includes(ep.id);
      const spBonus = !alreadyDone ? ep.skillPointReward ?? 0 : 0;
      const clock = advanceWorldClock(curProg.worldDay ?? 1, curProg.timeOfDay ?? 'manha', 1);
      const baseProg: PlayerProgress = {
        ...curProg,
        zeni: curProg.zeni + ep.zeniReward,
        skillPoints: (curProg.skillPoints ?? 0) + spBonus,
        storyFlags: mergedFlags,
        unlockedTransformations: unlockedT,
        completedSeason3EpisodeIds: Array.from(
          new Set([...(curProg.completedSeason3EpisodeIds || []), ep.id])
        ),
        worldDay: clock.worldDay,
        timeOfDay: clock.timeOfDay,
      };
      const pre = commonMerge ? commonMerge(baseProg) : baseProg;
      const { updated, leveledUp, newLevel } = grantExperience(pre, ep.xpReward);
      if (leveledUp) soundEngine.playLevelUp();
      setProgress(applyAchievementsAndNotify(updated));
      if (ep.episode === 135) {
        showToast('Temporada 2 (Ep. 81–135) concluída! Rumo ao Ep. 136!');
      }
      setOverlay({
        type: 'result',
        won: true,
        title: `T3 Ep. ${ep.episode} Concluído · ${ep.title}`,
        subtitle: `${ep.summary}${spBonus > 0 ? ` (+${spBonus} Pt de Habilidade!)` : ''}`,
        xpEarned: ep.xpReward,
        zeniEarned: ep.zeniReward,
        leveledUp,
        newLevel,
        nextActionLabel: nextEp ? `Próximo: T3 Ep. ${nextEp.episode} →` : undefined,
        onNextAction: nextEp ? () => launchSeason3Ref.current(nextEp.id) : undefined,
        onContinue: () => {
          setOverlay(null);
          setSceneMode('exploration');
          engineRef.current?.setSceneMode('exploration');
        },
      });
    },
    [applyAchievementsAndNotify, showToast]
  );

  const launchSeason3Episode = useCallback(
    (episodeId: string) => {
      const ep = SEASON3_EPISODES.find((e) => e.id === episodeId);
      if (!ep) return;
      const reg = REGIONS[ep.regionId];
      setMode('OPEN_WORLD');
      setSceneMode('exploration');
      setOverlay(null);
      setProgress((prev) => ({
        ...prev,
        currentRegion: ep.regionId,
        playerX: reg.width * 0.5,
        playerY: reg.height * 0.54,
        discoveredRegions: Array.from(new Set([...prev.discoveredRegions, ep.regionId])),
      }));

      const finishWithoutBattle = () => {
        const outroSeq = buildSeason3OutroDialogue(ep);
        if (outroSeq) {
          setOverlay({
            type: 'dialogue',
            sequence: outroSeq,
            nextStepHint: `${ep.arcLabel} · Ep. ${ep.episode}`,
            onDone: () => completeSeason3EpisodeRewards(ep.id),
          });
        } else {
          completeSeason3EpisodeRewards(ep.id);
        }
      };

      const proceedToBattleOrOutro = () => {
        if (!ep.battleConfig) {
          finishWithoutBattle();
          return;
        }
        const bc = ep.battleConfig;
        const cfg: CombatSessionConfig = {
          mode: 'open_world',
          enemyId: bc.enemyId,
          enemyName: bc.enemyName,
          enemyLevel: bc.enemyLevel,
          difficulty: bc.difficulty,
          arenaRegion: bc.arenaRegion,
          allyIds: bc.allyIds,
          extraEnemies: bc.extraEnemies,
          teamFormatLabel: bc.teamFormatLabel,
          combatObjective: bc.combatObjective,
          objectiveTargetSec: bc.objectiveTargetSec,
          objectiveLabel: bc.objectiveLabel,
          noFlightAllowed: bc.noFlightAllowed,
          battleScenes: bc.battleScenes,
          enableIntroScene: true,
          titleLabel: `T3 Ep. ${ep.episode} · ${ep.title}`,
        };
        if (engineRef.current) {
          engineRef.current.playStoryBattleTransition({
            title: `T3 Ep. ${ep.episode} · ${ep.title}`,
            subtitle: bc.teamFormatLabel
              ? `Combate ${bc.teamFormatLabel} · Contra ${bc.enemyName}`
              : `Confronto contra ${bc.enemyName}`,
            mood: ep.arcNumber === 2 ? 'ominous' : 'combat_tension',
            onMidpoint: () => {
              startCombatSession(cfg, { season3EpisodeId: ep.id });
            },
          });
        } else {
          startCombatSession(cfg, { season3EpisodeId: ep.id });
        }
      };

      const maybeRunActivityThenBattle = () => {
        if (ep.activityType) {
          setOverlay({
            type: 'activity',
            activityType: ep.activityType,
            title: ep.activityTitle || ep.title,
            subtitle: ep.objectiveText,
            onComplete: (res) => {
              applyActivityOutcome(ep.activityType!, res, { suppressSuspicionDialogue: true });
              setOverlay(null);
              proceedToBattleOrOutro();
            },
          });
        } else {
          proceedToBattleOrOutro();
        }
      };

      const introSeq = buildSeason3EpisodeDialogue(ep, false);
      const openIntro = () => {
        setOverlay({
          type: 'dialogue',
          sequence: introSeq,
          nextStepHint: `${ep.locationLabel} — ${ep.objectiveText}`,
          onDone: maybeRunActivityThenBattle,
        });
      };

      if (engineRef.current) {
        engineRef.current.playStorySceneTransition({
          regionId: ep.regionId,
          spawnX: reg.width * 0.5,
          spawnY: reg.height * 0.54,
          interiorId: ep.interiorId ?? null,
          title: `Temporada 3 · Ep. ${ep.episode}`,
          subtitle: `${ep.title} (${ep.locationLabel})`,
          onReady: openIntro,
        });
      } else {
        openIntro();
      }
    },
    [applyActivityOutcome, completeSeason3EpisodeRewards, startCombatSession]
  );
  launchSeason3Ref.current = launchSeason3Episode;

  const advanceCurrentStory = useCallback(() => {
    const target = getActiveStoryTarget(stateRef.current.progress);
    if (target.kind === 'chapter') {
      launchStoryChapter(target.chapterIndex);
      return;
    }
    if (target.kind === 'season2') {
      launchSeason2Episode(target.episode.id);
      return;
    }
    if (target.kind === 'season3') {
      launchSeason3Episode(target.episode.id);
      return;
    }
    setMode('OPEN_WORLD');
    setSceneMode('exploration');
    engineRef.current?.setSceneMode('exploration');
    setOverlay({ type: 'menu', tab: 'missoes' });
    showToast('Todos os episódios até o Ep. 135 concluídos! Rejogue qualquer saga ou aguarde o Ep. 136+.');
  }, [launchSeason2Episode, launchSeason3Episode, launchStoryChapter, showToast]);
  advanceStoryRef.current = advanceCurrentStory;

  const startSurvivalWave = useCallback(
    (waveIdx: number, hpRatio: number) => {
      const wave = SURVIVAL_GAUNTLET[Math.min(waveIdx, SURVIVAL_GAUNTLET.length - 1)];
      const curProg = stateRef.current.progress;
      const curDiff = stateRef.current.settings.difficulty;
      if (waveIdx === 0) {
        survivalRunRef.current = { waveIdx: 0, hpRatio: 1, totalXp: 0, totalZeni: 0 };
      } else if (survivalRunRef.current) {
        survivalRunRef.current = { ...survivalRunRef.current, waveIdx, hpRatio };
      } else {
        survivalRunRef.current = { waveIdx, hpRatio, totalXp: 0, totalZeni: 0 };
      }
      setMode('SURVIVAL');
      startCombatSession({
        mode: 'survival',
        enemyId: wave.enemyId,
        enemyLevel: Math.max(3, curProg.level + Math.floor(waveIdx * 0.65)),
        difficulty: wave.wave >= 10 ? 'chefe' : curDiff,
        arenaRegion: wave.arenaRegion,
        multiStage: wave.wave >= 10,
        stageThresholds: wave.wave >= 10 ? [0.65, 0.32] : undefined,
        initialPlayerHpRatio: hpRatio,
        enableIntroScene: true,
        titleLabel: wave.title,
      });
    },
    [startCombatSession]
  );

  const startBossRushStage = useCallback(
    (trail: BossRushTrailDef, bossIdx: number) => {
      const bossId = trail.bossIds[Math.min(bossIdx, trail.bossIds.length - 1)];
      const curProg = stateRef.current.progress;
      bossRushRunRef.current = { trailId: trail.id, bossIdx };
      setMode('BOSS_RUSH');
      startCombatSession({
        mode: 'boss_rush',
        enemyId: bossId,
        enemyLevel: Math.max(8, curProg.level + bossIdx + (trail.id === 'supremo' ? 3 : 1)),
        difficulty: 'chefe',
        arenaRegion: trail.arenaRegion,
        multiStage: true,
        stageThresholds: [0.66, 0.33],
        enableIntroScene: true,
        titleLabel: `${trail.title} · Chefe ${bossIdx + 1}/${trail.bossIds.length}`,
      });
    },
    [startCombatSession]
  );

  const handleCombatEnd = useCallback(
    (report: CombatEndReport) => {
      const meta = activeCombatMetaRef.current;
      if (!meta) return;
      const cfg = meta.config;
      const { progress: curProg, tournament: curTour, settings: curSettings } = stateRef.current;
      const skillBonuses = computeSkillBonuses(curProg.unlockedSkills);
      const rewardMult =
        DIFFICULTY_META[curSettings.difficulty].rewardMult * (1 + skillBonuses.rewardBonusMult);

      const techUseResult = recordTechniqueUsage(curProg.techniqueMastery, report.techniqueUsesMap);
      for (const leveledTechId of techUseResult.leveledUpTechIds) {
        showToast(`Maestria evoluída: ${leveledTechId.replace(/_/g, ' ')}!`);
      }
      const formMasteryRes = recordTransformationMasteryUsage(
        curProg.transformationMastery,
        report.transformationMasteryGains
      );
      const newSignatureTechIds: string[] = [];
      for (const lvl of formMasteryRes.leveledUpForms) {
        const formLabel = TRANSFORMATIONS[lvl.id]?.shortName || lvl.id;
        if (lvl.newLevel === 3 && lvl.signatureTechId) {
          newSignatureTechIds.push(lvl.signatureTechId);
          const techName = TECHNIQUES[lvl.signatureTechId]?.name || 'Técnica Própria';
          showToast(
            `Maestria Nv.3 (${formLabel}): Animação Especial e ${techName} liberadas!`
          );
        } else {
          showToast(`Transformação evoluída: ${formLabel} → Nv.${lvl.newLevel} (${lvl.tierName})!`);
        }
      }
      const totalTechUsesNow = Object.values(report.techniqueUsesMap || {}).reduce(
        (acc, n) => acc + n,
        0
      );
      const nextStats = {
        totalDamageDealt: (curProg.stats?.totalDamageDealt ?? 0) + report.totalDamageDealt,
        maxCombo: Math.max(curProg.stats?.maxCombo ?? 0, report.maxCombo),
        perfectGuards: (curProg.stats?.perfectGuards ?? 0) + report.perfectGuards,
        zVanishes: (curProg.stats?.zVanishes ?? 0) + report.zVanishes,
        techniquesUsed: (curProg.stats?.techniquesUsed ?? 0) + totalTechUsesNow,
        defeats: (curProg.stats?.defeats ?? 0) + (report.won ? 0 : 1),
        questsCompleted: curProg.stats?.questsCompleted ?? 0,
      };
      const clock = advanceWorldClock(curProg.worldDay ?? 1, curProg.timeOfDay ?? 'manha', 1);
      const combatSummary = {
        maxCombo: report.maxCombo,
        totalDamage: report.totalDamageDealt,
        perfectGuards: report.perfectGuards,
        zVanishes: report.zVanishes,
      };

      const defeatedId = report.won ? report.enemyId : null;
      const isNewBestiaryEntry = Boolean(
        defeatedId && !((curProg.defeatedEnemies?.[defeatedId] ?? 0) > 0)
      );
      const notifyBestiaryIfNew = (didLevelUp = false) => {
        if (defeatedId && isNewBestiaryEntry) {
          soundEngine.playBestiarySfx('unlock_enemy', {
            delaySec: didLevelUp ? 0.22 : 0,
          });
          showToast(
            `Novo registro no Bestiário: ${CHARACTERS[defeatedId]?.name || defeatedId}!`
          );
        }
      };
      const defeatCombatTip = getBestiaryEntry(report.enemyId).combatTips[0];

      const mergeCommonProg = (base: PlayerProgress): PlayerProgress => ({
        ...base,
        techniqueMastery: techUseResult.updated,
        transformationMastery: formMasteryRes.updated,
        unlockedTechniques:
          newSignatureTechIds.length > 0
            ? Array.from(new Set([...(base.unlockedTechniques || []), ...newSignatureTechIds]))
            : base.unlockedTechniques,
        stats: nextStats,
        worldDay: clock.worldDay,
        timeOfDay: clock.timeOfDay,
        defeatedEnemies: defeatedId
          ? {
              ...(base.defeatedEnemies || {}),
              [defeatedId]: ((base.defeatedEnemies || {})[defeatedId] ?? 0) + 1,
            }
          : base.defeatedEnemies || {},
      });

      const fusionResult =
        report.fusionOutcome && report.fusionStats
          ? { outcome: report.fusionOutcome, ...report.fusionStats }
          : undefined;

      // STORY MODE RESOLUTION
      if (report.mode === 'story' && meta.storyChapterIdx !== undefined) {
        const ch = STORY_CHAPTERS[meta.storyChapterIdx];
        if (!report.won) {
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: report.fusionOutcome === 'failed' ? 'Fusão Fracassada!' : 'Derrota em Combate',
            subtitle:
              report.challengeFailedReason ||
              `${ch.title} — Recupere suas energias e tente novamente.`,
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            fusionResult,
            onContinue: () => {
              setOverlay(null);
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
            },
            onRetry: () => launchStoryChapter(meta.storyChapterIdx!),
          });
          return;
        }

        const hasNextChapter = meta.storyChapterIdx + 1 < STORY_CHAPTERS.length;
        const nextChapterIdx = Math.min(STORY_CHAPTERS.length - 1, meta.storyChapterIdx + 1);
        const nextCh = STORY_CHAPTERS[nextChapterIdx];

        const finishChapterOutro = () => {
          const latestProg = stateRef.current.progress;
          const mergedFlags = Array.from(
            new Set([...latestProg.storyFlags, ...ch.unlockFlagsOnComplete])
          );
          const nextIdx =
            meta.storyChapterIdx === latestProg.storyChapterIndex
              ? Math.min(STORY_CHAPTERS.length - 1, latestProg.storyChapterIndex + 1)
              : latestProg.storyChapterIndex;

          const prevUnlocked = latestProg.unlockedTransformations;
          const unlockedT = syncUnlockedTransformationsWithFlags(mergedFlags);

          if (unlockedT.includes('oozaru') && !prevUnlocked.includes('oozaru')) {
            showToast('Nova Transformação Desbloqueada: Oozaru Controlado!');
          } else if (unlockedT.includes('ssj') && !prevUnlocked.includes('ssj')) {
            showToast('Nova Transformação Desbloqueada: Super Saiyajin (Aura Amarela)!');
          } else if (unlockedT.includes('ssj2') && !prevUnlocked.includes('ssj2')) {
            showToast('Nova Transformação Desbloqueada: Super Saiyajin 2 (Aura Azul com Raios)!');
          } else if (unlockedT.includes('ssj3') && !prevUnlocked.includes('ssj3')) {
            showToast('Nova Transformação Desbloqueada: Super Saiyajin 3!');
          } else if (unlockedT.includes('divino_cosmico') && !prevUnlocked.includes('divino_cosmico')) {
            showToast('Nova Transformação Desbloqueada: Divino Cósmico!');
          }

          const unlockedTechs = [...latestProg.unlockedTechniques];
          if (mergedFlags.includes('learn_kamehameha') && !unlockedTechs.includes('kamehameha')) {
            unlockedTechs.push('kamehameha');
          }
          if (mergedFlags.includes('unlock_ssj2') && !unlockedTechs.includes('explosao_saiyajin')) {
            unlockedTechs.push('explosao_saiyajin');
          }

          const xpGain = Math.round(ch.xpReward * rewardMult);
          const zeniGain = Math.round(ch.zeniReward * rewardMult);
          const nextMemories = ch.memoryUnlockId
            ? Array.from(new Set([...(latestProg.discoveredMemories || []), ch.memoryUnlockId]))
            : latestProg.discoveredMemories || [];
          const matchedS1 = SEASON1_EPISODES.filter(
            (e) => e.linkedChapterNumber === ch.number
          ).map((e) => e.id);

          const preProgress = mergeCommonProg({
            ...latestProg,
            zeni: latestProg.zeni + zeniGain,
            storyChapterIndex: nextIdx,
            storyFlags: mergedFlags,
            completedChapterIds: Array.from(
              new Set([...(latestProg.completedChapterIds || []), ch.id])
            ),
            completedSeason1EpisodeIds: Array.from(
              new Set([...(latestProg.completedSeason1EpisodeIds || []), ...matchedS1])
            ),
            discoveredMemories: nextMemories,
            unlockedTransformations: unlockedT,
            unlockedTechniques: unlockedTechs,
            battlesWon: latestProg.battlesWon + 1,
            reputation: (latestProg.reputation ?? 0) + 4,
            felipeFaintedAfterDabura:
              latestProg.felipeFaintedAfterDabura || Boolean(ch.battleConfig?.isDaburaFinalDuel),
          });
          const { updated, leveledUp, newLevel } = grantExperience(preProgress, xpGain);
          if (leveledUp) soundEngine.playLevelUp();
          setProgress(applyAchievementsAndNotify(updated));
          notifyBestiaryIfNew(leveledUp);

          const nextTargetAfterSave = getActiveStoryTarget(updated);
          const nextDest = hasNextChapter
            ? getChapterDestinationInfo(
                nextChapterIdx,
                latestProg.currentRegion,
                'DESTINO EXATO DO PRÓXIMO CAPÍTULO'
              )
            : getActiveStoryDestinationInfo(
                updated,
                latestProg.currentRegion,
                '2ª TEMPORADA DESBLOQUEADA'
              );

          if (nextDest) {
            showDestinationBanner(nextDest, 16000);
          }

          const nextLocationText = hasNextChapter && nextDest
            ? `Próximo destino exato: ${nextDest.regionName} — ${nextDest.locationLabel}`
            : nextTargetAfterSave.kind !== 'complete'
            ? `Campanha Principal concluída! Próxima saga: ${nextTargetAfterSave.arcName} — Ep. ${nextTargetAfterSave.episodeNumber}: ${nextTargetAfterSave.title}.`
            : 'Campanha concluída! Explore livremente qualquer região.';

          const nextBtnLabel = hasNextChapter
            ? `Próximo Episódio (Ep. ${nextCh.number}) →`
            : nextTargetAfterSave.kind === 'season2'
            ? `Iniciar 2ª Temporada (Ep. ${nextTargetAfterSave.episodeNumber}) →`
            : nextTargetAfterSave.kind === 'season3'
            ? `Iniciar Ep. ${nextTargetAfterSave.episodeNumber} →`
            : undefined;

          const onNextBtnAction = hasNextChapter
            ? () => launchStoryChapter(nextChapterIdx)
            : nextTargetAfterSave.kind === 'season2'
            ? () => launchSeason2Ref.current(nextTargetAfterSave.episode.id)
            : nextTargetAfterSave.kind === 'season3'
            ? () => launchSeason3Ref.current(nextTargetAfterSave.episode.id)
            : undefined;

          const fusionStoryTitle =
            report.fusionOutcome === 'perfect'
              ? 'Fusão Perfeita — Gotenks!'
              : report.fusionOutcome === 'fat'
              ? 'Fusão Falha: Gotenks Gordo!'
              : report.fusionOutcome === 'thin'
              ? 'Fusão Falha: Gotenks Magro!'
              : null;

          setOverlay({
            type: 'result',
            won: true,
            title:
              fusionStoryTitle ??
              (ch.battleConfig?.isDaburaFinalDuel
                ? 'Dabura Derrotado — Esforço Limite!'
                : 'Capítulo Concluído!'),
            subtitle: `${ch.summary} ${nextLocationText}`,
            xpEarned: xpGain,
            zeniEarned: zeniGain,
            leveledUp,
            newLevel,
            combatSummary,
            fusionResult,
            nextDestination: nextDest
              ? {
                  chapterNumber: nextDest.chapterNumber,
                  regionName: nextDest.regionName,
                  locationLabel: nextDest.locationLabel,
                  targetX: nextDest.targetX,
                  targetY: nextDest.targetY,
                }
              : undefined,
            nextActionLabel: nextBtnLabel,
            onNextAction: onNextBtnAction,
            onRetry:
              report.fusionOutcome && report.fusionOutcome !== 'perfect'
                ? () => launchStoryChapter(meta.storyChapterIdx!)
                : undefined,
            onContinue: () => {
              setOverlay(null);
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              if (nextDest) {
                showDestinationBanner(nextDest, 15000);
              }
            },
          });
        };

        if (ch.outroDialogueId && DIALOGUES[ch.outroDialogueId]) {
          const outroSpot = nextCh.locationLabel || REGIONS[nextCh.regionId].name;
          const firstS2 = SEASON2_EPISODES[0];
          const outroHint = hasNextChapter
            ? `Ep. ${nextCh.number} em ${REGIONS[nextCh.regionId].name} — ${outroSpot} (X:${nextCh.spawnX}, Y:${nextCh.spawnY})`
            : firstS2
            ? `Campanha concluída! A história continua na 2ª Temporada (Daima) · Ep. ${firstS2.episode}: ${firstS2.title}!`
            : 'Campanha principal concluída — exploração livre em todas as regiões!';
          const openOutroDialogue = () => {
            setSceneMode('exploration');
            setOverlay({
              type: 'dialogue',
              sequence: DIALOGUES[ch.outroDialogueId!],
              nextStepHint: outroHint,
              onDone: finishChapterOutro,
            });
          };
          if (engineRef.current) {
            const outroInterior =
              ch.outroInteriorId !== undefined ? ch.outroInteriorId : (ch.interiorId ?? null);
            engineRef.current.playStorySceneTransition({
              regionId: ch.regionId,
              spawnX: ch.spawnX,
              spawnY: ch.spawnY,
              interiorId: outroInterior,
              skipFadeOut: true,
              onReady: openOutroDialogue,
            });
          } else {
            openOutroDialogue();
          }
        } else {
          finishChapterOutro();
        }
        return;
      }

      // TRAINING MODE RESOLUTION
      if (report.mode === 'training' && cfg.trainingFocus) {
        const tm = TRAINING_MODES.find((t) => t.focus === cfg.trainingFocus)!;
        if (report.won) {
          const xpGain = Math.round(tm.xpReward * rewardMult);
          const zeniGain = Math.round(tm.zeniReward * rewardMult);
          const nextAttrs = {
            ...curProg.attributes,
            [tm.attributeReward]: curProg.attributes[tm.attributeReward] + 1,
          };
          const pre = mergeCommonProg({
            ...curProg,
            attributes: nextAttrs,
            zeni: curProg.zeni + zeniGain,
            trainingCounts: {
              ...curProg.trainingCounts,
              [tm.focus]: (curProg.trainingCounts[tm.focus] ?? 0) + 1,
            },
          });
          const { updated, leveledUp, newLevel } = grantExperience(pre, xpGain);
          if (leveledUp) soundEngine.playLevelUp();
          setProgress(applyAchievementsAndNotify(updated));
          notifyBestiaryIfNew(leveledUp);

          setOverlay({
            type: 'result',
            won: true,
            title:
              report.fusionOutcome === 'perfect'
                ? 'Fusão Perfeita — Gotenks!'
                : report.fusionOutcome === 'fat'
                ? 'Fusão Falha: Gotenks Gordo!'
                : report.fusionOutcome === 'thin'
                ? 'Fusão Falha: Gotenks Magro!'
                : 'Treinamento Concluído!',
            subtitle:
              report.fusionOutcome && report.fusionOutcome !== 'perfect'
                ? `Pequenos desvios causaram a forma ${
                    report.fusionOutcome === 'fat' ? 'Gorda' : 'Magra'
                  }, mas +1 ${tm.attributeReward.toUpperCase()} foi adquirido!`
                : `Atributo ${tm.attributeReward.toUpperCase()} +1 permanente adquirido.`,
            xpEarned: xpGain,
            zeniEarned: zeniGain,
            leveledUp,
            newLevel,
            combatSummary,
            fusionResult,
            onRetry:
              report.fusionOutcome && report.fusionOutcome !== 'perfect'
                ? () => startCombatSession(cfg)
                : undefined,
            onContinue: () => {
              setOverlay(null);
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setMode('OPEN_WORLD');
            },
          });
        } else {
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: report.fusionOutcome === 'failed' ? 'Fusão Fracassada!' : 'Treinamento Interrompido',
            subtitle: report.challengeFailedReason || 'Tente novamente para concluir a meta.',
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            fusionResult,
            onRetry: () => startCombatSession(cfg),
            onContinue: () => {
              setOverlay(null);
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
            },
          });
        }
        return;
      }

      // TOURNAMENT RESOLUTION
      if (report.mode === 'tournament') {
        if (report.won) {
          const nextTour = advanceTournamentAfterPlayerWin(curTour);
          const isChamp = nextTour.currentRound === 'campeao';
          const xp = Math.round((isChamp ? 600 : 210) * rewardMult);
          const zeni = Math.round((isChamp ? 1500 : 320) * rewardMult);
          const pre = mergeCommonProg({
            ...curProg,
            zeni: curProg.zeni + zeni,
            battlesWon: curProg.battlesWon + 1,
            reputation: (curProg.reputation ?? 0) + (isChamp ? 18 : 5),
            tournamentWins: isChamp ? curProg.tournamentWins + 1 : curProg.tournamentWins,
          });
          const { updated, leveledUp, newLevel } = grantExperience(pre, xp);
          if (leveledUp) soundEngine.playLevelUp();
          setProgress(applyAchievementsAndNotify(updated));
          notifyBestiaryIfNew(leveledUp);
          setTournament(nextTour);

          setOverlay({
            type: 'result',
            won: true,
            title: isChamp ? 'Campeão do Torneio Mundial!' : 'Vitória no Tatame!',
            subtitle: isChamp
              ? 'Você venceu todas as chaves e levantou o cinturão do 25º Torneio!'
              : 'Avançou para a próxima fase da chave oficial!',
            xpEarned: xp,
            zeniEarned: zeni,
            leveledUp,
            newLevel,
            combatSummary,
            onContinue: () => {
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'tournament' });
            },
          });
        } else {
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setTournament({ ...curTour, currentRound: 'eliminado' });
          setOverlay({
            type: 'result',
            won: false,
            title: 'Eliminado do Torneio',
            subtitle: 'A torcida aplaude seu esforço no ringue.',
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            onContinue: () => {
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'tournament' });
            },
          });
        }
        return;
      }

      // SURVIVAL MODE RESOLUTION
      if (report.mode === 'survival') {
        const run = survivalRunRef.current || {
          waveIdx: 0,
          hpRatio: 1,
          totalXp: 0,
          totalZeni: 0,
        };
        const wave = SURVIVAL_GAUNTLET[Math.min(run.waveIdx, SURVIVAL_GAUNTLET.length - 1)];
        if (report.won) {
          const waveNum = wave.wave;
          const waveXp = Math.round((130 + waveNum * 45) * rewardMult);
          const waveZeni = Math.round((160 + waveNum * 60) * rewardMult);
          const hasNextWave = run.waveIdx + 1 < SURVIVAL_GAUNTLET.length;
          const finishBonusXp = hasNextWave ? 0 : Math.round(900 * rewardMult);
          const finishBonusZeni = hasNextWave ? 0 : Math.round(1800 * rewardMult);
          const totalXpGain = waveXp + finishBonusXp;
          const totalZeniGain = waveZeni + finishBonusZeni;

          const pre = mergeCommonProg({
            ...curProg,
            zeni: curProg.zeni + totalZeniGain,
            battlesWon: curProg.battlesWon + 1,
            survivalBestWave: Math.max(curProg.survivalBestWave ?? 0, waveNum),
          });
          const { updated, leveledUp, newLevel } = grantExperience(pre, totalXpGain);
          if (leveledUp) soundEngine.playLevelUp();
          setProgress(applyAchievementsAndNotify(updated));
          notifyBestiaryIfNew(leveledUp);

          if (!hasNextWave) {
            setInventory((inv) => addItemToInventory(inv, 'semente_deuses', 1));
            survivalRunRef.current = null;
          }

          const remainingRatio = Math.max(
            0.2,
            Math.min(1, hudRef.current.hp / Math.max(1, hudRef.current.maxHp))
          );
          const nextHpRatio = Math.min(1, remainingRatio + 0.25);

          setOverlay({
            type: 'result',
            won: true,
            title: hasNextWave
              ? `Onda ${waveNum}/${SURVIVAL_GAUNTLET.length} Superada!`
              : 'Sobrevivência Completa (12/12)!',
            subtitle: hasNextWave
              ? `Você recuperou +25% HP e iniciará a Onda ${waveNum + 1} com ${Math.round(
                  nextHpRatio * 100
                )}% de vida.`
              : 'Você venceu todas as 12 ondas do Modo Sobrevivência e ganhou +1 Semente dos Deuses!',
            xpEarned: totalXpGain,
            zeniEarned: totalZeniGain,
            leveledUp,
            newLevel,
            combatSummary,
            nextActionLabel: hasNextWave
              ? `Próxima Onda (${waveNum + 1}/${SURVIVAL_GAUNTLET.length}) →`
              : undefined,
            onNextAction: hasNextWave
              ? () => startSurvivalWave(run.waveIdx + 1, nextHpRatio)
              : undefined,
            onContinue: () => {
              survivalRunRef.current = null;
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'survival_hub' });
            },
          });
        } else {
          survivalRunRef.current = null;
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: `Caiu na Onda ${wave.wave}`,
            subtitle: `Seu recorde permanece em Onda ${curProg.survivalBestWave ?? 0}/${
              SURVIVAL_GAUNTLET.length
            }.`,
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            onRetry: () => startSurvivalWave(0, 1),
            onContinue: () => {
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'survival_hub' });
            },
          });
        }
        return;
      }

      // BOSS RUSH MODE RESOLUTION
      if (report.mode === 'boss_rush') {
        const rush = bossRushRunRef.current;
        const trail =
          BOSS_RUSH_TRAILS.find((t) => t.id === rush?.trailId) || BOSS_RUSH_TRAILS[0];
        const bossIdx = rush?.bossIdx ?? 0;

        if (report.won) {
          const isFinalBoss = bossIdx + 1 >= trail.bossIds.length;
          const bossXp = Math.round((220 + bossIdx * 95) * rewardMult);
          const bossZeni = Math.round((280 + bossIdx * 120) * rewardMult);
          const bonusXp = isFinalBoss ? Math.round(trail.bonusXp * rewardMult) : 0;
          const bonusZeni = isFinalBoss ? Math.round(trail.bonusZeni * rewardMult) : 0;
          const totalXpGain = bossXp + bonusXp;
          const totalZeniGain = bossZeni + bonusZeni;

          const nextClearedTiers = isFinalBoss
            ? Array.from(new Set([...(curProg.bossRushClearedTiers || []), trail.id]))
            : curProg.bossRushClearedTiers || [];

          const pre = mergeCommonProg({
            ...curProg,
            zeni: curProg.zeni + totalZeniGain,
            battlesWon: curProg.battlesWon + 1,
            bossRushClearedTiers: nextClearedTiers,
          });
          const { updated, leveledUp, newLevel } = grantExperience(pre, totalXpGain);
          if (leveledUp) soundEngine.playLevelUp();
          setProgress(applyAchievementsAndNotify(updated));
          notifyBestiaryIfNew(leveledUp);

          if (isFinalBoss) {
            if (trail.id === 'boo' || trail.id === 'supremo') {
              setInventory((inv) => addItemToInventory(inv, 'semente_deuses', 1));
            }
            bossRushRunRef.current = null;
          }

          setOverlay({
            type: 'result',
            won: true,
            title: isFinalBoss
              ? `${trail.title} Concluída!`
              : `Chefe ${bossIdx + 1}/${trail.bossIds.length} Derrotado!`,
            subtitle: isFinalBoss
              ? `Você derrotou todos os chefes da trilha! Recompensa: ${trail.rewardLabel}.`
              : `Prepare-se para o próximo chefe: ${
                  CHARACTERS[trail.bossIds[bossIdx + 1]]?.name || trail.bossIds[bossIdx + 1]
                }!`,
            xpEarned: totalXpGain,
            zeniEarned: totalZeniGain,
            leveledUp,
            newLevel,
            combatSummary,
            nextActionLabel: !isFinalBoss
              ? `Próximo Chefe (${bossIdx + 2}/${trail.bossIds.length}) →`
              : undefined,
            onNextAction: !isFinalBoss
              ? () => startBossRushStage(trail, bossIdx + 1)
              : undefined,
            onContinue: () => {
              bossRushRunRef.current = null;
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'boss_rush_hub' });
            },
          });
        } else {
          bossRushRunRef.current = null;
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: 'Boss Rush Interrompido',
            subtitle: `${trail.title} — Derrotado no chefe ${bossIdx + 1}/${trail.bossIds.length}.`,
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            onRetry: () => startBossRushStage(trail, 0),
            onContinue: () => {
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'boss_rush_hub' });
            },
          });
        }
        return;
      }

      // CHALLENGE RESOLUTION
      if (report.mode === 'challenge' && cfg.challenge) {
        const ch = cfg.challenge;
        if (report.won) {
          const xpGain = Math.round(ch.xpReward * rewardMult);
          const zeniGain = Math.round(ch.zeniReward * rewardMult);
          const pre = mergeCommonProg({
            ...curProg,
            zeni: curProg.zeni + zeniGain,
            completedChallenges: Array.from(new Set([...curProg.completedChallenges, ch.id])),
            battlesWon: curProg.battlesWon + 1,
            reputation: (curProg.reputation ?? 0) + 6,
          });
          const { updated, leveledUp, newLevel } = grantExperience(pre, xpGain);
          if (leveledUp) soundEngine.playLevelUp();
          setProgress(applyAchievementsAndNotify(updated));
          notifyBestiaryIfNew(leveledUp);
          if (ch.id === 'chg_sem_ki' || ch.id === 'chg_dabura_revanche') {
            setInventory((inv) => addItemToInventory(inv, 'semente_deuses', 1));
          }

          setOverlay({
            type: 'result',
            won: true,
            title: `Desafio Superado: ${ch.title}`,
            subtitle: ch.rewardUnlockText,
            xpEarned: xpGain,
            zeniEarned: zeniGain,
            leveledUp,
            newLevel,
            combatSummary,
            fusionResult,
            onContinue: () => {
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'challenge_select' });
            },
          });
        } else {
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: 'Desafio Falhou',
            subtitle: ch.title,
            failureReason: report.challengeFailedReason || 'Você foi derrotado antes de cumprir a condição.',
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            fusionResult,
            onContinue: () => {
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              setOverlay({ type: 'challenge_select' });
            },
            onRetry: () => startCombatSession(cfg),
          });
        }
        return;
      }

      // SEASON 1 EPISODE RESOLUTION
      if (meta.season1EpisodeId) {
        const s1Ep = SEASON1_EPISODES.find((e) => e.id === meta.season1EpisodeId);
        if (report.won && s1Ep) {
          completeSeason1EpisodeRewards(s1Ep.id, mergeCommonProg);
        } else {
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: 'Derrota no Episódio da 1ª Temporada',
            subtitle:
              report.challengeFailedReason ||
              (s1Ep ? `T1 Ep. ${s1Ep.episode} · ${s1Ep.title} — Recupere o fôlego e tente novamente.` : 'Tente novamente.'),
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            onContinue: () => {
              setOverlay(null);
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
            },
            onRetry: () => launchSeason1Ref.current(meta.season1EpisodeId!),
          });
        }
        return;
      }

      // SEASON 2 EPISODE RESOLUTION
      if (meta.season2EpisodeId) {
        const s2Ep = SEASON2_EPISODES.find((e) => e.id === meta.season2EpisodeId);
        if (report.won && s2Ep) {
          const outroSeq = buildSeason2OutroDialogue(s2Ep);
          if (outroSeq) {
            setSceneMode('exploration');
            setOverlay({
              type: 'dialogue',
              sequence: outroSeq,
              nextStepHint: `${s2Ep.arcLabel} · Ep. ${s2Ep.episode}`,
              onDone: () => completeSeason2EpisodeRewards(s2Ep.id, mergeCommonProg),
            });
          } else {
            completeSeason2EpisodeRewards(s2Ep.id, mergeCommonProg);
          }
        } else {
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: 'Derrota na Missão da 2ª Temporada',
            subtitle:
              report.challengeFailedReason ||
              (s2Ep ? `T2 Ep. ${s2Ep.episode} · ${s2Ep.title} — Recupere o fôlego e tente novamente.` : 'Tente novamente.'),
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            onContinue: () => {
              setOverlay(null);
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
            },
            onRetry: () => launchSeason2Ref.current(meta.season2EpisodeId!),
          });
        }
        return;
      }

      // SEASON 3 EPISODE RESOLUTION
      if (meta.season3EpisodeId) {
        const s3Ep = SEASON3_EPISODES.find((e) => e.id === meta.season3EpisodeId);
        if (report.won && s3Ep) {
          const outroSeq = buildSeason3OutroDialogue(s3Ep);
          if (outroSeq) {
            setSceneMode('exploration');
            setOverlay({
              type: 'dialogue',
              sequence: outroSeq,
              nextStepHint: `${s3Ep.arcLabel} · Ep. ${s3Ep.episode}`,
              onDone: () => completeSeason3EpisodeRewards(s3Ep.id, mergeCommonProg),
            });
          } else {
            completeSeason3EpisodeRewards(s3Ep.id, mergeCommonProg);
          }
        } else {
          setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
          setOverlay({
            type: 'result',
            won: false,
            title: 'Derrota na Missão da 3ª Temporada',
            subtitle:
              report.challengeFailedReason ||
              (s3Ep ? `T3 Ep. ${s3Ep.episode} · ${s3Ep.title} — Recupere o fôlego e tente novamente.` : 'Tente novamente.'),
            xpEarned: 0,
            zeniEarned: 0,
            leveledUp: false,
            newLevel: curProg.level,
            combatTip: defeatCombatTip,
            onContinue: () => {
              setOverlay(null);
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
            },
            onRetry: () => launchSeason3Ref.current(meta.season3EpisodeId!),
          });
        }
        return;
      }

      // SPECIAL SAGA MISSION RESOLUTION
      if (meta.specialMissionId && report.won) {
        completeSpecialMissionRewards(meta.specialMissionId, mergeCommonProg);
        return;
      }

      // OPEN WORLD / FREE BATTLE / SPAR RESOLUTION
      const xpReward = report.won ? Math.round((110 + cfg.enemyLevel * 22) * rewardMult) : 0;
      const zeniReward = report.won ? Math.round((130 + cfg.enemyLevel * 30) * rewardMult) : 0;
      if (report.won) {
        const nextQuestProg = { ...curProg.questProgress };
        for (const sq of SIDE_QUESTS) {
          if (curProg.completedQuests.includes(sq.id)) continue;
          if (sq.requiredStoryFlag && !curProg.storyFlags.includes(sq.requiredStoryFlag)) continue;
          if (sq.targetId === report.enemyId) {
            nextQuestProg[sq.id] = (nextQuestProg[sq.id] ?? 0) + 1;
          }
        }
        const prevRel = curProg.relationships?.[report.enemyId];
        const nextRels = prevRel
          ? {
              ...curProg.relationships,
              [report.enemyId]: {
                friendship: Math.min(100, prevRel.friendship + 4),
                rivalry: Math.min(100, prevRel.rivalry + 5),
              },
            }
          : curProg.relationships;

        const pre = mergeCommonProg({
          ...curProg,
          zeni: curProg.zeni + zeniReward,
          battlesWon: curProg.battlesWon + 1,
          questProgress: nextQuestProg,
          relationships: nextRels,
        });
        const { updated, leveledUp, newLevel } = grantExperience(pre, xpReward);
        if (leveledUp) soundEngine.playLevelUp();
        setProgress(applyAchievementsAndNotify(updated));
        notifyBestiaryIfNew(leveledUp);

        setOverlay({
          type: 'result',
          won: true,
          title: 'Vitória!',
          subtitle: `Você derrotou ${CHARACTERS[report.enemyId]?.name || report.enemyId}.`,
          xpEarned: xpReward,
          zeniEarned: zeniReward,
          leveledUp,
          newLevel,
          combatSummary,
          onContinue: () => {
            setOverlay(null);
            setSceneMode('exploration');
            engineRef.current?.setSceneMode('exploration');
          },
        });
      } else {
        setProgress(applyAchievementsAndNotify(mergeCommonProg(curProg)));
        setOverlay({
          type: 'result',
          won: false,
          title: 'Derrota',
          subtitle: 'Recupere suas forças e tente novamente.',
          xpEarned: 0,
          zeniEarned: 0,
          leveledUp: false,
          newLevel: curProg.level,
          combatTip: defeatCombatTip,
          onContinue: () => {
            setOverlay(null);
            setSceneMode('exploration');
            engineRef.current?.setSceneMode('exploration');
          },
          onRetry: () => startCombatSession(cfg),
        });
      }
    },
    [
      applyAchievementsAndNotify,
      completeSeason1EpisodeRewards,
      completeSeason2EpisodeRewards,
      completeSeason3EpisodeRewards,
      completeSpecialMissionRewards,
      launchStoryChapter,
      showDestinationBanner,
      showToast,
      startBossRushStage,
      startCombatSession,
      startSurvivalWave,
    ]
  );

  // Initialize Canvas & GameEngine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      canvas.width = Math.max(320, Math.round(vw));
      canvas.height = Math.max(240, Math.round(vh));
    };
    resize();
    window.addEventListener('resize', resize);
    window.visualViewport?.addEventListener('resize', resize);

    const engine = new GameEngine(canvas, {
      onHudUpdate: (snap) => setHud(snap),
      onPortalEnter: (portal: PortalZone) => {
        setProgress((prev) => ({
          ...prev,
          currentRegion: portal.targetRegion,
          playerX: portal.targetX,
          playerY: portal.targetY,
          discoveredRegions: Array.from(
            new Set([...prev.discoveredRegions, portal.targetRegion])
          ),
        }));
        const targetNow = getActiveStoryTarget(stateRef.current.progress);
        const destNotice = getActiveStoryDestinationInfo(
          stateRef.current.progress,
          portal.targetRegion,
          portal.targetRegion === targetNow.regionId
            ? 'CHEGOU À REGIÃO DO OBJETIVO'
            : 'ROTA DE DESTINO ATUALIZADA'
        );
        if (destNotice) showDestinationBanner(destNotice, 10000);
        showToast(`Região: ${REGIONS[portal.targetRegion].name}`);
      },
      onInteractNpc: (npcId: string) => {
        const npc = NPCS.find((n) => n.id === npcId);
        if (npc) setOverlay({ type: 'npc', npc });
      },
      onCollectItem: (spotId, itemId, qty, zeni) => {
        setProgress((prev) => ({
          ...prev,
          collectedSpotIds: Array.from(new Set([...prev.collectedSpotIds, spotId])),
          zeni: prev.zeni + zeni,
        }));
        setInventory((inv) => addItemToInventory(inv, itemId, qty));
        const item = ITEM_CATALOG[itemId];
        showToast(`Obtido: ${item?.name || itemId}${zeni > 0 ? ` + ${zeni} Zeni` : ''}`);
      },
      onStartTrainingSpot: (focus: TrainingFocus) => {
        const tm = TRAINING_MODES.find((t) => t.focus === focus)!;
        const isFusion = focus === 'fusao';
        startCombatSession({
          mode: 'training',
          enemyId: isFusion ? 'trunks' : focus === 'defesa' ? 'piccolo' : 'gohan',
          enemyName: `Treino: ${tm.title}`,
          enemyLevel: Math.max(2, stateRef.current.progress.level),
          difficulty: stateRef.current.settings.difficulty,
          arenaRegion: isFusion ? 'area_residencial' : stateRef.current.progress.currentRegion,
          noFlightAllowed: isFusion,
          isFusionTraining: isFusion,
          trainingFocus: focus,
          trainingTarget: tm.targetCount,
          trainingTitle: tm.title,
        });
      },
      onEngageFieldEnemy: (spawnId, characterId, level) => {
        startCombatSession(
          {
            mode: 'open_world',
            enemyId: characterId,
            enemyLevel: level,
            difficulty: stateRef.current.settings.difficulty,
            arenaRegion: stateRef.current.progress.currentRegion,
          },
          { fieldSpawnId: spawnId }
        );
      },
      onOpenShop: () => {
        setOverlay({ type: 'menu', tab: 'inventario' });
      },
      onSuspicionChange: (delta: number, reason?: string) => {
        setProgress((prev) => ({
          ...prev,
          suspicion: Math.max(0, Math.min(100, (prev.suspicion ?? 0) + delta)),
        }));
        if (reason) showToast(`Suspeita +${delta}%: ${reason}`);
      },
      onInteractProp: (prop: InteractivePropDef, meta?: { punchScore?: number }) => {
        if (prop.effect === 'open_shop') {
          setOverlay({ type: 'menu', tab: 'inventario' });
          return;
        }
        if (prop.effect === 'open_tournament') {
          setMode('TOURNAMENT');
          setOverlay({ type: 'tournament' });
          return;
        }
        if (prop.effect === 'minigame' && prop.minigameType) {
          setOverlay({
            type: 'activity',
            activityType: prop.minigameType,
            title: prop.label,
            subtitle: prop.loreText,
            onComplete: (res) => {
              applyActivityOutcome(prop.minigameType!, res);
              setOverlay(null);
            },
          });
          return;
        }
        const xpGain = prop.rewardXp ?? 0;
        const zeniGain = prop.rewardZeni ?? 0;
        const isMountCrystal = prop.id === 'prop_mnt_cristal';
        if (xpGain > 0 || zeniGain > 0 || isMountCrystal) {
          let leveledNow = false;
          let levelReached = 1;
          setProgress((prev) => {
            const nextQuestProg = { ...prev.questProgress };
            let nextMemories = prev.discoveredMemories || [];
            if (isMountCrystal) {
              nextQuestProg['sq_felipe_ecos_passado'] = Math.max(
                1,
                nextQuestProg['sq_felipe_ecos_passado'] ?? 0
              );
              nextMemories = Array.from(new Set([...nextMemories, 'mem_capsula_quebrada']));
            }
            const nextPre: PlayerProgress = {
              ...prev,
              zeni: prev.zeni + zeniGain,
              questProgress: nextQuestProg,
              discoveredMemories: nextMemories,
            };
            const res = grantExperience(nextPre, xpGain);
            leveledNow = res.leveledUp;
            levelReached = res.newLevel;
            return applyAchievementsAndNotify(res.updated);
          });
          if (leveledNow) {
            soundEngine.playLevelUp();
            showToast(`Subiu para o Nível ${levelReached}!`);
          }
          if (isMountCrystal) {
            showToast('Fragmento de memória despertado nas Montanhas: A Cápsula Silenciosa!');
            return;
          }
        }
        if (prop.effect === 'punch_machine') {
          showToast(
            `${prop.label}: ${meta?.punchScore ?? 0} pts!${xpGain > 0 ? ` (+${xpGain} XP)` : ''}`
          );
        } else if (prop.loreText) {
          showToast(prop.loreText);
        } else if (prop.effect === 'heal_full') {
          showToast(`${prop.label}: Vida e Ki totalmente restaurados!`);
        } else {
          const parts: string[] = [];
          if (prop.rewardHp) parts.push(`+${prop.rewardHp} HP`);
          if (prop.rewardKi) parts.push(`+${prop.rewardKi} Ki`);
          if (xpGain > 0) parts.push(`+${xpGain} XP`);
          if (zeniGain > 0) parts.push(`+${zeniGain} Zeni`);
          showToast(`${prop.label}${parts.length > 0 ? `: ${parts.join(' · ')}` : ''}`);
        }
      },
      onCombatEnd: handleCombatEnd,
      onBossStageShift: (stageLabel) => showToast(stageLabel),
      onTriggerStoryBeacon: () => {
        advanceStoryRef.current();
      },
      onToggleKiSuppressed: () => {
        soundEngine.playMenuClick();
        setProgress((prev) => {
          const nextVal = !prev.kiSuppressed;
          showToast(
            nextVal
              ? 'Ki ocultado! Assinatura reduzida para infiltração.'
              : 'Ki liberado normalmente.'
          );
          return { ...prev, kiSuppressed: nextVal };
        });
      },
      onCycleDisguise: () => {
        soundEngine.playMenuClick();
        setProgress((prev) => {
          const unlocked = prev.unlockedDisguises || [];
          const cycle: DisguiseId[] = ['none', ...unlocked];
          const curIdx = cycle.indexOf(prev.equippedDisguise ?? 'none');
          const next = cycle[(curIdx + 1) % cycle.length] ?? 'none';
          showToast(`Disfarce: ${DISGUISE_CATALOG[next].name}`);
          return { ...prev, equippedDisguise: next };
        });
      },
      onCollectIntel: (intelId, title, xpReward) => {
        soundEngine.playVictory();
        let leveled = false;
        let newLv = 1;
        setProgress((prev) => {
          const already = (prev.collectedIntelIds || []).includes(intelId);
          if (already) return prev;
          const nextPre: PlayerProgress = {
            ...prev,
            collectedIntelIds: [...(prev.collectedIntelIds || []), intelId],
            reputation: (prev.reputation ?? 0) + 4,
          };
          const res = grantExperience(nextPre, xpReward);
          leveled = res.leveledUp;
          newLv = res.newLevel;
          return applyAchievementsAndNotify(res.updated);
        });
        if (leveled) soundEngine.playLevelUp();
        showToast(
          `Dossiê obtido: ${title} (+${xpReward} XP)${leveled ? ` · Nível ${newLv}!` : ''}`
        );
      },
      onFreePrisoner: (prisonerId, name, xpReward) => {
        soundEngine.playVictory();
        let leveled = false;
        let newLv = 1;
        setProgress((prev) => {
          const already = (prev.freedPrisonerIds || []).includes(prisonerId);
          if (already) return prev;
          const nextPre: PlayerProgress = {
            ...prev,
            freedPrisonerIds: [...(prev.freedPrisonerIds || []), prisonerId],
            reputation: (prev.reputation ?? 0) + 8,
          };
          const res = grantExperience(nextPre, xpReward);
          leveled = res.leveledUp;
          newLv = res.newLevel;
          return applyAchievementsAndNotify(res.updated);
        });
        if (leveled) soundEngine.playLevelUp();
        showToast(
          `Prisioneiro libertado: ${name} (+${xpReward} XP)${leveled ? ` · Nível ${newLv}!` : ''}`
        );
      },
      onUnlockDisguise: (disguiseId) => {
        soundEngine.playVictory();
        const itemMap: Partial<Record<DisguiseId, string>> = {
          disfarce_soldado_majin: 'disfarce_soldado_majin_item',
          uniforme_escola_discreto: 'uniforme_escola_discreto_item',
          manto_sombra: 'manto_sombra_item',
        };
        const mappedItem = itemMap[disguiseId];
        if (mappedItem) {
          setInventory((inv) =>
            inv.some((it) => it.id === mappedItem) ? inv : addItemToInventory(inv, mappedItem, 1)
          );
        }
        setProgress((prev) => ({
          ...prev,
          unlockedDisguises: Array.from(
            new Set([...(prev.unlockedDisguises || []), disguiseId])
          ),
          equippedDisguise: disguiseId,
        }));
        showToast(`Disfarce obtido e vestido: ${DISGUISE_CATALOG[disguiseId].name}`);
      },
      onCompleteInfiltration: (outcome: ReturnType<typeof resolveBabidiInfiltrationOutcome>) => {
        soundEngine.playVictory();
        let leveled = false;
        let newLv = 1;
        setProgress((prev) => {
          const day = prev.worldDay ?? 1;
          const discreet = outcome.approach === 'silent' || outcome.approach === 'disguise';
          const nextPre: PlayerProgress = {
            ...prev,
            zeni: prev.zeni + outcome.zeniReward,
            reputation: (prev.reputation ?? 0) + outcome.reputationDelta,
            suspicion: Math.max(0, Math.min(100, (prev.suspicion ?? 0) + outcome.suspicionDelta)),
            discreetMissionsCompleted:
              (prev.discreetMissionsCompleted ?? 0) + (discreet ? 1 : 0),
            infiltrationRecords: {
              ...(prev.infiltrationRecords || {}),
              [outcome.record.missionId]: {
                ...outcome.record,
                completedAtDay: day,
              },
            },
            witnessMemories: appendWitnessMemory(prev.witnessMemories, {
              actorId: 'kaioh',
              label: outcome.witnessSummary,
              regionId: 'terras_babidi',
              day,
              discreet,
            }),
          };
          const res = grantExperience(nextPre, outcome.xpReward);
          leveled = res.leveledUp;
          newLv = res.newLevel;
          return applyAchievementsAndNotify(res.updated);
        });
        if (leveled) soundEngine.playLevelUp();
        showToast(
          `Infiltração concluída (${outcome.approach.toUpperCase()})! +${outcome.xpReward} XP · +${outcome.zeniReward} Zeni${leveled ? ` · Nível ${newLv}!` : ''}`
        );
      },
      onWitnessEvent: (actorId, label, discreet) => {
        setProgress((prev) => ({
          ...prev,
          witnessMemories: appendWitnessMemory(prev.witnessMemories, {
            actorId,
            label,
            regionId: prev.currentRegion,
            day: prev.worldDay ?? 1,
            discreet,
          }),
        }));
      },
    });

    engine.syncState(
      stateRef.current.progress,
      stateRef.current.customization,
      stateRef.current.inventory,
      stateRef.current.equipment,
      stateRef.current.settings
    );
    engine.start();
    engineRef.current = engine;

    return () => {
      window.removeEventListener('resize', resize);
      window.visualViewport?.removeEventListener('resize', resize);
      engine.destroy();
      engineRef.current = null;
    };
  }, [applyActivityOutcome, applyAchievementsAndNotify, handleCombatEnd, showDestinationBanner, showToast, startCombatSession]);

  // Global Escape / P pause toggle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (mode === 'TITLE') return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setOverlay((curr) => (curr ? null : { type: 'menu', tab: 'personagem' }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  const handleStartMode = (selected: Exclude<GameMode, 'TITLE'>) => {
    soundEngine.playMenuClick();
    if (selected === 'STORY') {
      advanceCurrentStory();
      return;
    }
    if (selected === 'OPEN_WORLD') {
      setMode('OPEN_WORLD');
      setSceneMode('exploration');
      engineRef.current?.setSceneMode('exploration');
      setOverlay(null);
      return;
    }
    if (selected === 'TRAINING') {
      setMode('TRAINING');
      setOverlay({ type: 'training_select' });
      return;
    }
    if (selected === 'FREE_BATTLE') {
      setMode('FREE_BATTLE');
      setOverlay({ type: 'free_battle' });
      return;
    }
    if (selected === 'TOURNAMENT') {
      setMode('TOURNAMENT');
      setOverlay({ type: 'tournament' });
      return;
    }
    if (selected === 'CHALLENGES') {
      setMode('CHALLENGES');
      setOverlay({ type: 'challenge_select' });
      return;
    }
    if (selected === 'SURVIVAL') {
      setMode('SURVIVAL');
      setOverlay({ type: 'survival_hub' });
      return;
    }
    if (selected === 'BOSS_RUSH') {
      setMode('BOSS_RUSH');
      setOverlay({ type: 'boss_rush_hub' });
    }
  };

  const handleQuickHeal = () => {
    const item =
      inventory.find((i) => i.id === 'capsula_vida' && i.quantity > 0) ||
      inventory.find((i) => i.id === 'semente_deuses' && i.quantity > 0) ||
      inventory.find((i) => i.id === 'tonico_ki' && i.quantity > 0);
    if (!item) {
      showToast('Sem itens de recuperação! Compre na Loja Cápsula.');
      return;
    }
    setInventory((inv) => consumeItemFromInventory(inv, item.id));
    engineRef.current?.healExplorePlayer(item.healHp ?? 0, item.healKi ?? 0);
    soundEngine.playLevelUp();
    showToast(`${item.name} utilizado!`);
  };

  const currentChapter =
    STORY_CHAPTERS[Math.min(progress.storyChapterIndex, STORY_CHAPTERS.length - 1)];
  const activeStoryTarget = getActiveStoryTarget(progress);
  const chapterRegionName = activeStoryTarget.regionName;

  const travelToChapterRegion = () => {
    soundEngine.playDash();
    setProgress((prev) => ({
      ...prev,
      currentRegion: activeStoryTarget.regionId,
      playerX: activeStoryTarget.spawnX,
      playerY: activeStoryTarget.spawnY,
      discoveredRegions: Array.from(new Set([...prev.discoveredRegions, activeStoryTarget.regionId])),
    }));
    setSceneMode('exploration');
    engineRef.current?.setSceneMode('exploration');
    setOverlay(null);
    const dest = getActiveStoryDestinationInfo(
      progress,
      activeStoryTarget.regionId,
      'CHEGOU AO LOCAL DO EPISÓDIO'
    );
    if (dest) showDestinationBanner(dest, 10000);
    showToast(`Viajou para ${activeStoryTarget.regionName} (${activeStoryTarget.arcName})`);
  };

  const toggleTouchControls = () => {
    userToggledTouchRef.current = true;
    soundEngine.playMenuClick();
    setSettings((prev) => {
      const nextVal = !prev.showTouchControls;
      showToast(nextVal ? 'Controles touch ativados!' : 'Controles touch ocultados.');
      return { ...prev, showTouchControls: nextVal };
    });
  };

  const handleEquipDisguise = (disguiseId: DisguiseId) => {
    soundEngine.playMenuClick();
    setProgress((prev) => ({
      ...prev,
      unlockedDisguises:
        disguiseId !== 'none'
          ? Array.from(new Set([...(prev.unlockedDisguises || []), disguiseId]))
          : prev.unlockedDisguises || [],
      equippedDisguise: disguiseId,
    }));
    showToast(
      disguiseId === 'none'
        ? 'Disfarce removido.'
        : `Disfarce equipado: ${DISGUISE_CATALOG[disguiseId].name}`
    );
  };

  const launchBabidiInfiltration = () => {
    soundEngine.playDash();
    const interior = INTERIORS[BABIDI_SHIP_INFILTRATION.interiorId];
    setMode('OPEN_WORLD');
    setSceneMode('exploration');
    setOverlay(null);
    setProgress((prev) => ({
      ...prev,
      currentRegion: 'terras_babidi',
      playerX: interior?.spawnX ?? 740,
      playerY: interior?.spawnY ?? 780,
      discoveredRegions: Array.from(new Set([...prev.discoveredRegions, 'terras_babidi'])),
    }));
    engineRef.current?.setSceneMode('exploration');
    engineRef.current?.loadRegion('terras_babidi');
    engineRef.current?.enterInteriorById(BABIDI_SHIP_INFILTRATION.interiorId);
    showToast('Infiltração na Nave de Babidi iniciada! Use [K] Ocultar Ki e [R] Sonar.');
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#090D16]">
      {/* Core HTML5 Canvas 2D Engine */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          if (
            e.pointerType === 'touch' &&
            !settings.showTouchControls &&
            !userToggledTouchRef.current
          ) {
            userToggledTouchRef.current = true;
            setSettings((prev) => ({ ...prev, showTouchControls: true }));
            showToast('Modo mobile detectado: controles touch ativados!');
          }
        }}
        className="touch-game-surface block h-full w-full"
      />

      {/* Title Screen */}
      {mode === 'TITLE' && (
        <div className="fixed inset-0 z-30">
          <TitleMenu
            progress={progress}
            customization={customization}
            settings={settings}
            hasAutoSave={Boolean(loadAuto())}
            saves={listAllSaves()}
            onStartMode={handleStartMode}
            onNewGame={() => {
              const fresh = createFreshSaveData();
              setProgress(fresh.progress);
              setCustomization(fresh.customization);
              setInventory(fresh.inventory);
              setEquipment(fresh.equipment);
              setSettings(fresh.settings);
              engineRef.current?.loadRegion(
                fresh.progress.currentRegion,
                fresh.progress.playerX,
                fresh.progress.playerY
              );
              saveAuto(fresh);
              showToast('Nova jornada iniciada!');
            }}
            onLoadSave={(data) => {
              setProgress(data.progress);
              setCustomization(data.customization);
              setInventory(data.inventory);
              setEquipment(data.equipment);
              setSettings(data.settings);
              setMode('OPEN_WORLD');
              setSceneMode('exploration');
              engineRef.current?.setSceneMode('exploration');
              engineRef.current?.loadRegion(
                data.progress.currentRegion,
                data.progress.playerX,
                data.progress.playerY
              );
              showToast(`Registro carregado: ${data.slotName}`);
            }}
            onOpenMenuTab={(tab) => setOverlay({ type: 'menu', tab })}
            onChangeDifficulty={(diff: DifficultyLevel) => {
              soundEngine.playMenuClick();
              setSettings((prev) => ({ ...prev, difficulty: diff }));
            }}
            onToggleTouchControls={toggleTouchControls}
          />
        </div>
      )}

      {/* Active Gameplay HUD */}
      {mode !== 'TITLE' && (
        <GameHUD
          mode={mode}
          sceneMode={sceneMode}
          hud={hud}
          progress={progress}
          customization={customization}
          region={REGIONS[progress.currentRegion]}
          currentChapter={currentChapter}
          chapterRegionName={chapterRegionName}
          settings={settings}
          destinationBanner={destinationBanner}
          onDismissDestinationBanner={() => showDestinationBanner(null, 0)}
          onOpenMenu={(tab) => setOverlay({ type: 'menu', tab })}
          onTriggerTechnique={(idx) => engineRef.current?.triggerTechniqueFromHud(idx)}
          onActionTap={(action) => engineRef.current?.triggerActionTap(action)}
          onActionHold={(action, down) => engineRef.current?.triggerActionHold(action, down)}
          onJoystickMove={(x, y) => engineRef.current?.setVirtualJoystick(x, y)}
          onToggleTouchControls={toggleTouchControls}
          onQuickHeal={handleQuickHeal}
          onAdvanceStoryNow={advanceCurrentStory}
          onTravelToChapterRegion={travelToChapterRegion}
          onFusionDirection={(dir) => engineRef.current?.triggerFusionDirectionInput(dir)}
          onSkipBattleScene={() => engineRef.current?.skipBattleScene()}
          onToggleKiSuppression={() => engineRef.current?.toggleKiSuppression()}
          onTriggerKiSense={() => engineRef.current?.triggerKiSensePulse()}
          onCycleDisguise={() => engineRef.current?.cycleDisguise()}
          onTeamAssist={() => engineRef.current?.triggerTeamAssistFromHud()}
          onTapBeamStruggle={() => engineRef.current?.tapBeamStruggle()}
          onPlayerRegenerate={() => engineRef.current?.triggerPlayerRegenerate()}
        />
      )}

      {/* Toast Notifications */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-lg border border-amber-400/50 bg-[#0B101B]/95 px-4 py-2 text-xs font-semibold text-amber-300 shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Active Overlays */}
      {overlay?.type === 'dialogue' && (
        <DialogueOverlay
          sequence={overlay.sequence}
          customization={customization}
          nextStepHint={overlay.nextStepHint}
          onSelectChoice={(choice: DialogueChoice, sequenceId: string) => {
            soundEngine.playMenuClick();
            setProgress((prev) => {
              const nextFlags = choice.flagToAdd
                ? Array.from(new Set([...prev.storyFlags, choice.flagToAdd]))
                : prev.storyFlags;
              const nextMemories = choice.memoryUnlockId
                ? Array.from(
                    new Set([...(prev.discoveredMemories || []), choice.memoryUnlockId])
                  )
                : prev.discoveredMemories || [];
              const nextRels = { ...(prev.relationships || {}) };
              if (choice.bondTarget) {
                const curRel = nextRels[choice.bondTarget] ?? { friendship: 25, rivalry: 10 };
                nextRels[choice.bondTarget] = {
                  friendship: Math.min(100, Math.max(0, curRel.friendship + (choice.friendshipDelta ?? 0))),
                  rivalry: Math.min(100, Math.max(0, curRel.rivalry + (choice.rivalryDelta ?? 0))),
                };
              }
              return applyAchievementsAndNotify({
                ...prev,
                reputation: (prev.reputation ?? 0) + (choice.reputationDelta ?? 0),
                storyFlags: nextFlags,
                discoveredMemories: nextMemories,
                relationships: nextRels,
                playerDecisions: {
                  ...(prev.playerDecisions || {}),
                  [sequenceId]: choice.id,
                },
              });
            });
            if (choice.memoryUnlockId) {
              showToast('Fragmento de memória registrado no Diário!');
            }
          }}
          onComplete={overlay.onDone}
        />
      )}

      {overlay?.type === 'npc' && (
        <NpcModal
          npc={overlay.npc}
          progress={progress}
          quests={SIDE_QUESTS.filter(
            (q) =>
              q.giverNpcId === overlay.npc.id &&
              (!q.requiredStoryFlag || progress.storyFlags.includes(q.requiredStoryFlag))
          )}
          storyGuideHint={{
            chapterTitle: `${activeStoryTarget.arcName} — Ep. ${activeStoryTarget.episodeNumber}: ${activeStoryTarget.title}`,
            regionName: activeStoryTarget.regionName,
            locationLabel: activeStoryTarget.locationLabel,
            objectiveText: activeStoryTarget.objectiveText,
            isSameRegion: progress.currentRegion === activeStoryTarget.regionId,
          }}
          onGoToStoryObjective={() => {
            if (progress.currentRegion === activeStoryTarget.regionId) {
              advanceCurrentStory();
            } else {
              travelToChapterRegion();
            }
          }}
          onStartSpar={(npc) => {
            startCombatSession({
              mode: 'open_world',
              enemyId: npc.characterId,
              enemyLevel: Math.max(2, progress.level),
              difficulty: settings.difficulty,
              arenaRegion: progress.currentRegion,
              noFlightAllowed: !progress.storyFlags.includes('secret_revealed'),
            });
          }}
          onAcceptOrClaimQuest={(quest: SideQuest) => {
            const nextMemories = quest.memoryUnlockId
              ? Array.from(new Set([...(progress.discoveredMemories || []), quest.memoryUnlockId]))
              : progress.discoveredMemories || [];
            const pre: PlayerProgress = {
              ...progress,
              zeni: progress.zeni + quest.zeniReward,
              reputation: (progress.reputation ?? 0) + (quest.reputationReward ?? 5),
              discoveredMemories: nextMemories,
              completedQuests: Array.from(new Set([...progress.completedQuests, quest.id])),
              stats: {
                ...(progress.stats || {
                  totalDamageDealt: 0,
                  maxCombo: 0,
                  perfectGuards: 0,
                  zVanishes: 0,
                  techniquesUsed: 0,
                  defeats: 0,
                  questsCompleted: 0,
                }),
                questsCompleted: (progress.stats?.questsCompleted ?? 0) + 1,
              },
            };
            const { updated } = grantExperience(pre, quest.xpReward);
            setProgress(applyAchievementsAndNotify(updated));
            if (quest.itemRewardId) {
              setInventory((inv) => addItemToInventory(inv, quest.itemRewardId!, 1));
            }
            soundEngine.playVictory();
            showToast(`Missão concluída: ${quest.title}!`);
            setOverlay(null);
            const destAfterQuest = getActiveStoryDestinationInfo(
              updated,
              updated.currentRegion,
              'DESTINO APÓS A CONVERSA'
            );
            if (destAfterQuest) showDestinationBanner(destAfterQuest, 12000);
          }}
          onStartBabidiInfiltration={launchBabidiInfiltration}
          onClose={() => {
            setOverlay(null);
            const destOnClose = getActiveStoryDestinationInfo(
              progress,
              progress.currentRegion,
              'LOCALIZAÇÃO DO PRÓXIMO OBJETIVO'
            );
            if (destOnClose) showDestinationBanner(destOnClose, 12000);
          }}
        />
      )}

      {overlay?.type === 'free_battle' && (
        <FreeBattleSelector
          customization={customization}
          defaultDifficulty={settings.difficulty}
          onStart={(playerId, enemyId, arena, difficulty, teamConfig) => {
            startCombatSession({
              mode: 'free_battle',
              playerCharacterId: playerId,
              enemyId,
              enemyLevel: Math.max(4, progress.level),
              difficulty,
              arenaRegion: arena,
              allyIds: teamConfig?.allyIds,
              extraEnemies: teamConfig?.extraEnemies,
              teamFormatLabel: teamConfig?.teamFormatLabel,
              enableIntroScene: true,
            });
          }}
          onClose={() => {
            setOverlay(null);
            setMode('TITLE');
          }}
        />
      )}

      {overlay?.type === 'survival_hub' && (
        <SurvivalHub
          progress={progress}
          onStart={() => startSurvivalWave(0, 1)}
          onClose={() => {
            setOverlay(null);
            setMode('TITLE');
          }}
        />
      )}

      {overlay?.type === 'boss_rush_hub' && (
        <BossRushSelector
          progress={progress}
          onStartTrail={(trail) => startBossRushStage(trail, 0)}
          onClose={() => {
            setOverlay(null);
            setMode('TITLE');
          }}
        />
      )}

      {overlay?.type === 'training_select' && (
        <TrainingSelector
          progress={progress}
          onSelectFocus={(focus) => {
            const tm = TRAINING_MODES.find((t) => t.focus === focus)!;
            const isFusion = focus === 'fusao';
            startCombatSession({
              mode: 'training',
              enemyId: isFusion ? 'trunks' : focus === 'defesa' ? 'piccolo' : 'gohan',
              enemyName: `Treino: ${tm.title}`,
              enemyLevel: Math.max(2, progress.level),
              difficulty: settings.difficulty,
              arenaRegion: isFusion ? 'area_residencial' : 'montanhas',
              noFlightAllowed: isFusion,
              isFusionTraining: isFusion,
              trainingFocus: focus,
              trainingTarget: tm.targetCount,
              trainingTitle: tm.title,
            });
          }}
          onClose={() => {
            setOverlay(null);
            if (sceneMode === 'exploration') setMode('TITLE');
          }}
        />
      )}

      {overlay?.type === 'challenge_select' && (
        <ChallengeSelector
          progress={progress}
          onStartChallenge={(ch: ChallengeDef) => {
            startCombatSession({
              mode: 'challenge',
              enemyId: ch.enemyId,
              enemyLevel: ch.enemyLevel,
              difficulty: settings.difficulty === 'extremo' ? 'extremo' : 'dificil',
              arenaRegion: ch.arenaRegion,
              noFlightAllowed: ch.isFusionTraining,
              isFusionTraining: ch.isFusionTraining,
              challenge: ch,
              titleLabel: ch.title,
            });
          }}
          onClose={() => {
            setOverlay(null);
            setMode('TITLE');
          }}
        />
      )}

      {overlay?.type === 'tournament' && (
        <TournamentHub
          tournament={tournament}
          progress={progress}
          customization={customization}
          onRegister={() => {
            soundEngine.playVictory();
            setTournament({
              ...createNewTournamentBracket(progress.storyFlags),
              championshipsWon: tournament.championshipsWon,
            });
          }}
          onFightNextMatch={(opponentId) => {
            startCombatSession({
              mode: 'tournament',
              enemyId: opponentId,
              enemyLevel:
                tournament.currentRound === 'final'
                  ? Math.max(6, progress.level + 2)
                  : Math.max(4, progress.level),
              difficulty:
                tournament.currentRound === 'final' && settings.difficulty === 'normal'
                  ? 'dificil'
                  : settings.difficulty,
              arenaRegion: 'arena_torneio',
              titleLabel: `Torneio · ${tournament.currentRound.toUpperCase()}`,
            });
          }}
          onBackstageSpar={(opponentId) => {
            startCombatSession({
              mode: 'open_world',
              enemyId: opponentId,
              enemyLevel: Math.max(4, progress.level),
              difficulty: settings.difficulty,
              arenaRegion: 'arena_torneio',
              titleLabel: 'Treino Pré-Luta · Bastidores',
            });
          }}
          onResetTournament={() =>
            setTournament({
              ...createNewTournamentBracket(progress.storyFlags),
              championshipsWon: tournament.championshipsWon,
            })
          }
          onClose={() => {
            setOverlay(null);
            setMode('TITLE');
          }}
        />
      )}

      {overlay?.type === 'result' && (
        <ResultModal
          won={overlay.won}
          title={overlay.title}
          subtitle={overlay.subtitle}
          xpEarned={overlay.xpEarned}
          zeniEarned={overlay.zeniEarned}
          leveledUp={overlay.leveledUp}
          newLevel={overlay.newLevel}
          failureReason={overlay.failureReason}
          combatTip={overlay.combatTip}
          combatSummary={overlay.combatSummary}
          fusionResult={overlay.fusionResult}
          nextDestination={overlay.nextDestination}
          nextActionLabel={overlay.nextActionLabel}
          onNextAction={overlay.onNextAction}
          onContinue={overlay.onContinue}
          onRetry={overlay.onRetry}
        />
      )}

      {overlay?.type === 'activity' && (
        <PlayableActivityOverlay
          activityType={overlay.activityType}
          title={overlay.title}
          subtitle={overlay.subtitle}
          currentSuspicion={progress.suspicion ?? 0}
          onComplete={overlay.onComplete}
          onCancel={() => {
            setOverlay(null);
            setSceneMode('exploration');
            engineRef.current?.setSceneMode('exploration');
          }}
        />
      )}

      {overlay?.type === 'menu' && (
        <GameMenuModal
          initialTab={overlay.tab}
          progress={progress}
          customization={customization}
          inventory={inventory}
          equipment={equipment}
          settings={settings}
          isInGame={mode !== 'TITLE'}
          saveFeedback={saveFeedback}
          onClose={() => setOverlay(null)}
          onReturnToTitle={() => {
            setOverlay(null);
            setSceneMode('exploration');
            engineRef.current?.setSceneMode('exploration');
            setMode('TITLE');
          }}
          onAllocatePoint={(attr: keyof Attributes) => {
            if (progress.attributePoints <= 0) return;
            soundEngine.playMenuClick();
            setProgress((prev) => ({
              ...prev,
              attributePoints: prev.attributePoints - 1,
              attributes: {
                ...prev.attributes,
                [attr]: prev.attributes[attr] + 1,
              },
            }));
          }}
          onUnlockSkill={(skillId: string) => {
            const node = SKILL_TREE.find((n) => n.id === skillId);
            if (!node) return;
            if ((progress.unlockedSkills || []).includes(skillId)) return;
            if ((progress.skillPoints ?? 0) < node.costPoints) return;
            if (progress.level < node.requiredLevel) return;
            if (node.prerequisiteId && !(progress.unlockedSkills || []).includes(node.prerequisiteId)) return;
            if (node.requiredFlag && !progress.storyFlags.includes(node.requiredFlag)) return;
            soundEngine.playLevelUp();
            const techLearned =
              node.unlockTechniqueId &&
              !progress.unlockedTechniques.includes(node.unlockTechniqueId)
                ? node.unlockTechniqueId
                : null;
            setProgress((prev) => ({
              ...prev,
              skillPoints: (prev.skillPoints ?? 0) - node.costPoints,
              unlockedSkills: Array.from(new Set([...(prev.unlockedSkills || []), skillId])),
              unlockedTechniques: node.unlockTechniqueId
                ? Array.from(new Set([...prev.unlockedTechniques, node.unlockTechniqueId]))
                : prev.unlockedTechniques,
            }));
            showToast(
              techLearned
                ? `Técnica e Habilidade desbloqueadas: ${node.name}!`
                : `Habilidade desbloqueada: ${node.name}!`
            );
          }}
          onUpdateCustomization={(patch) => {
            soundEngine.playMenuClick();
            setCustomization((prev) => ({ ...prev, ...patch }));
          }}
          onUseOrEquipItem={(item) => {
            soundEngine.playMenuClick();
            const disguiseMap: Record<string, DisguiseId> = {
              disfarce_soldado_majin_item: 'disfarce_soldado_majin',
              uniforme_escola_discreto_item: 'uniforme_escola_discreto',
              manto_sombra_item: 'manto_sombra',
            };
            const mappedDisguise = disguiseMap[item.id];
            if (mappedDisguise) {
              handleEquipDisguise(
                progress.equippedDisguise === mappedDisguise ? 'none' : mappedDisguise
              );
              return;
            }
            if (item.equipSlot === 'traje') {
              setEquipment((eq) => ({ ...eq, trajeId: item.id }));
              showToast(`Equipado: ${item.name}`);
              return;
            }
            if (item.equipSlot === 'acessorio') {
              setEquipment((eq) => ({ ...eq, acessorioId: item.id }));
              showToast(`Equipado: ${item.name}`);
              return;
            }
            if (item.techniqueId) {
              setProgress((prev) => ({
                ...prev,
                unlockedTechniques: Array.from(
                  new Set([...prev.unlockedTechniques, item.techniqueId!])
                ),
              }));
              showToast(`Técnica aprendida: ${item.name}`);
              return;
            }
            if (item.kiColorUnlock) {
              setProgress((prev) => ({
                ...prev,
                unlockedKiColors: Array.from(
                  new Set([...prev.unlockedKiColors, item.kiColorUnlock!])
                ),
              }));
              setCustomization((c) => ({ ...c, kiEffectColor: item.kiColorUnlock! }));
              showToast(`Cor de Ki ativada!`);
              return;
            }
            // Consumable recovery item
            setInventory((inv) => consumeItemFromInventory(inv, item.id));
            engineRef.current?.healExplorePlayer(item.healHp ?? 0, item.healKi ?? 0);
            showToast(`${item.name} usado!`);
          }}
          onBuyShopItem={(itemId) => {
            const item = ITEM_CATALOG[itemId];
            if (!item || progress.zeni < item.priceZeni) return;
            soundEngine.playVictory();
            setProgress((prev) => ({ ...prev, zeni: prev.zeni - item.priceZeni }));
            setInventory((inv) => addItemToInventory(inv, itemId, 1));
            showToast(`Comprado: ${item.name}`);
          }}
          onFastTravel={(regionId: RegionId) => {
            soundEngine.playDash();
            const r = REGIONS[regionId];
            setProgress((prev) => ({
              ...prev,
              currentRegion: regionId,
              playerX: r.width * 0.5,
              playerY: r.height * 0.55,
              discoveredRegions: Array.from(new Set([...prev.discoveredRegions, regionId])),
            }));
            setMode('OPEN_WORLD');
            setSceneMode('exploration');
            engineRef.current?.setSceneMode('exploration');
            setOverlay(null);
            showToast(`Viagem rápida: ${r.name}`);
          }}
          onEquipTechniqueSlot={(slotIndex, techId) => {
            soundEngine.playMenuClick();
            setCustomization((prev) => {
              const next: [string, string, string, string] = [...prev.equippedTechniques];
              next[slotIndex] = techId;
              return { ...prev, equippedTechniques: next };
            });
          }}
          onUpdateSettings={(patch) => {
            if (typeof patch.showTouchControls === 'boolean') {
              userToggledTouchRef.current = true;
            }
            setSettings((prev) => ({ ...prev, ...patch }));
          }}
          onManualSave={(slot) => {
            const coords = engineRef.current?.getExploreCoords();
            const updatedProg = coords
              ? { ...progress, playerX: coords.x, playerY: coords.y }
              : progress;
            const res = saveManualSlot(slot, {
              version: CURRENT_SAVE_VERSION,
              savedAt: new Date().toISOString(),
              slotName: `Slot ${slot}`,
              progress: updatedProg,
              customization,
              inventory,
              equipment,
              settings,
            });
            setSaveFeedback(
              res.ok
                ? `Progresso salvo no Slot Manual ${slot}!`
                : res.error || 'Erro ao salvar.'
            );
            setTimeout(() => setSaveFeedback(null), 3000);
          }}
          onLoadSave={(data) => {
            setProgress(data.progress);
            setCustomization(data.customization);
            setInventory(data.inventory);
            setEquipment(data.equipment);
            setSettings(data.settings);
            setMode('OPEN_WORLD');
            setSceneMode('exploration');
            engineRef.current?.setSceneMode('exploration');
            setOverlay(null);
            showToast(`Carregado: ${data.slotName}`);
          }}
          onLaunchStoryChapter={(idx) => launchStoryChapter(idx)}
          onLaunchSpecialMission={(missionId) => launchSpecialMission(missionId)}
          onLaunchSeason1Episode={(episodeId) => launchSeason1Episode(episodeId)}
          onLaunchSeason2Episode={(episodeId) => launchSeason2Episode(episodeId)}
          onLaunchSeason3Episode={(episodeId) => launchSeason3Episode(episodeId)}
          onWatchCutscene={(seq) => {
            setOverlay({
              type: 'dialogue',
              sequence: seq,
              nextStepHint: 'Galeria de Cutscenes & Capítulos Rejogáveis',
              onDone: () => setOverlay({ type: 'menu', tab: 'galeria' }),
            });
          }}
          onLaunchActivity={(activityType, title) =>
            setOverlay({
              type: 'activity',
              activityType,
              title,
              onComplete: (res) => {
                applyActivityOutcome(activityType, res);
                setOverlay(null);
              },
            })
          }
          onStartBabidiInfiltration={launchBabidiInfiltration}
          onEquipDisguise={handleEquipDisguise}
        />
      )}
    </div>
  );
}
