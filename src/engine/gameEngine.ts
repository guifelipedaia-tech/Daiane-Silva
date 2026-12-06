import { CHARACTERS } from '../characters/characters';
import { TECHNIQUES } from '../combat/techniques';
import {
  TRANSFORMATIONS,
  getNextUnlockedTransformation,
  getTransformationMasteryModifiers,
} from '../combat/transformations';
import { REGIONS, NPCS } from '../world/regions';
import { INTERIORS, OUTDOOR_PROPS, getBuildingEntranceDoor } from '../world/interiors';
import { DIFFICULTY_META, formatKeyCode } from '../systems/controls';
import {
  calculateMaxHp,
  calculateMaxKi,
  calculatePowerLevel,
  computePowerOverwhelmCombatScale,
  getCharacterScaledAttributes,
  getEffectiveAttributes,
  getFighterAllowedTransformations,
  isHenchmanEnemy,
} from '../systems/progression';
import {
  TIME_OF_DAY_META,
  computeSkillBonuses,
  getTechniqueMasteryModifiers,
} from '../systems/rpgSystems';
import {
  Attributes,
  BattleSceneBeat,
  ChallengeDef,
  CharacterRosterDef,
  CombatObjectiveType,
  ControlAction,
  DifficultyLevel,
  DisguiseId,
  EquipmentState,
  ExpressionId,
  FelipeCustomization,
  FighterState,
  FusionDirection,
  FusionOutcome,
  GameSettings,
  HudSnapshot,
  InfiltrationAlertState,
  InfiltrationHudSnapshot,
  InteractivePropDef,
  InteriorDef,
  InteriorPropRect,
  InventoryItem,
  MinimapSnapshot,
  ObstacleRect,
  PlayerProgress,
  PortalZone,
  RegionDef,
  RegionId,
  TrainingFocus,
  TransformationId,
} from '../types/game';
import {
  BABIDI_SHIP_INFILTRATION,
  InfiltrationGuardDef,
  computeKiSignatureRadius,
  evaluateCameraDetection,
  evaluateGuardDetection,
  resolveBabidiInfiltrationOutcome,
} from '../systems/infiltration';
import { DISGUISE_CATALOG, getNpcRoutineState } from '../systems/npcLivingWorld';
import { AmbientMood, resolveRegionAmbientMood, soundEngine } from './audio';
import { AuraParticleSystem } from './auraParticles';
import { getRegionBackdropImage, preloadAllBackdropImages } from './backdropAssets';
import {
  ArenaCrater,
  BeamStruggleState,
  DestructibleArenaProp,
  advanceBeamStruggle,
  createBeamStruggle,
  damageArenaProp,
  generateArenaDestructibleProps,
} from './battlePhysics';
import { Camera2D } from './camera';
import { circleIntersectsRect, clamp, distance, resolveObstacleCollisions } from './collision';
import { InputManager } from './input';
import {
  GlobalLightSource,
  drawDynamicCharacterShadow,
  drawDynamicCollectibleShadow,
  drawDynamicObstacleShadow,
  getEntityLightDirX,
  getRegionGlobalLight,
} from './lighting';
import { drawAfterimage, drawAnimeFighter } from './spriteRenderer';
import {
  WeatherProfile,
  WeatherSystem,
  getRegionWeatherProfile,
  getSagaFromProgress,
} from './weatherSystem';

interface KiProjectile {
  id: number;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  isBeam: boolean;
  originX: number;
  originY: number;
}

interface VisualParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  kind?: 'dot' | 'spark' | 'star';
  drag?: number;
  glow?: boolean;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface AfterImageGhost {
  x: number;
  y: number;
  facing: 1 | -1;
  color: string;
  isFlying: boolean;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface StoryGuideHint {
  targetRegion: RegionId;
  chapterNumber: number;
  title: string;
  locationLabel: string;
  actionHint: string;
  targetX: number;
  targetY: number;
  targetNpcId?: string;
}

interface CombatFighter {
  id: string;
  char: CharacterRosterDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  ki: number;
  maxKi: number;
  stamina: number;
  maxStamina: number;
  level: number;
  attrs: Attributes;
  transformation: TransformationId;
  state: FighterState;
  stateTimer: number;
  attackCooldown: number;
  comboStep: number;
  comboWindow: number;
  comboHitsLanded: number;
  comboResetTimer: number;
  vanishChaseWindow: number;
  heavyChargeTime: number;
  kiChargeHoldTime: number;
  isFlying: boolean;
  isBlocking: boolean;
  perfectGuardWindow: number;
  invulnTimer: number;
  cooldowns: Record<string, number>;
  aiDecisionTimer: number;
  aiDesiredAction: 'approach' | 'retreat' | 'circle' | 'block' | 'ki';
  expression: ExpressionId;
  stageIndex: number;
  consecutiveHitsTaken: number;
  combatStatMult?: number;
  regenCooldown?: number;
  aiTransformCooldown?: number;
  reviveTimer?: number;
  activeStrike?: {
    damage: number;
    heavy: boolean;
    color: string;
    reach: number;
    knockbackX: number;
    isGuardBreak: boolean;
    isFinisher: boolean;
    isLauncher: boolean;
    hit: boolean;
    hitStop: number;
    callout?: string;
    trainingInc?: number;
  };
}

interface PatrollingEnemy {
  spawnId: string;
  characterId: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  level: number;
  angle: number;
  respawnTimer: number;
  alive: boolean;
}

export interface CombatSessionConfig {
  mode:
    | 'story'
    | 'open_world'
    | 'training'
    | 'free_battle'
    | 'tournament'
    | 'challenge'
    | 'survival'
    | 'boss_rush';
  enemyId: string;
  enemyName?: string;
  enemyLevel: number;
  difficulty: DifficultyLevel | 'chefe';
  arenaRegion: RegionId;
  playerCharacterId?: string;
  noFlightAllowed?: boolean;
  multiStage?: boolean;
  stageThresholds?: number[];
  isDaburaFinalDuel?: boolean;
  trainingFocus?: TrainingFocus;
  trainingTarget?: number;
  trainingTitle?: string;
  challenge?: ChallengeDef;
  titleLabel?: string;
  isFusionTraining?: boolean;
  allyIds?: string[];
  extraEnemies?: Array<{ enemyId: string; enemyName?: string; enemyLevel?: number }>;
  teamFormatLabel?: string;
  battleScenes?: BattleSceneBeat[];
  initialPlayerHpRatio?: number;
  enableIntroScene?: boolean;
  combatObjective?: CombatObjectiveType;
  objectiveTargetSec?: number;
  objectiveLabel?: string;
  maxSuspicionAllowed?: number;
}

export interface CombatEndReport {
  won: boolean;
  mode: CombatSessionConfig['mode'];
  enemyId: string;
  elapsedSec: number;
  damageTakenRatio: number;
  usedKiAttack: boolean;
  usedTransformation: boolean;
  trainingCompleted: boolean;
  challengeFailedReason?: string;
  totalDamageDealt: number;
  maxCombo: number;
  perfectGuards: number;
  zVanishes: number;
  techniqueUsesMap: Record<string, number>;
  transformationMasteryGains?: Partial<Record<TransformationId, number>>;
  fusionOutcome?: FusionOutcome;
  fusionStats?: {
    perfectHits: number;
    minorMistakes: number;
    misses: number;
    accuracyPct: number;
  };
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPortalEnter: (portal: PortalZone) => void;
  onInteractNpc: (npcId: string) => void;
  onCollectItem: (spotId: string, itemId: string, qty: number, zeni: number) => void;
  onStartTrainingSpot: (focus: TrainingFocus) => void;
  onEngageFieldEnemy: (spawnId: string, characterId: string, level: number) => void;
  onOpenShop: () => void;
  onInteractProp?: (prop: InteractivePropDef, meta?: { punchScore?: number }) => void;
  onSuspicionChange?: (delta: number, reason?: string) => void;
  onCombatEnd: (report: CombatEndReport) => void;
  onBossStageShift: (stageLabel: string) => void;
  onTriggerStoryBeacon?: () => void;
  onToggleKiSuppressed?: () => void;
  onCycleDisguise?: () => void;
  onCollectIntel?: (intelId: string, title: string, xpReward: number) => void;
  onFreePrisoner?: (prisonerId: string, name: string, xpReward: number) => void;
  onUnlockDisguise?: (disguiseId: DisguiseId) => void;
  onCompleteInfiltration?: (outcome: ReturnType<typeof resolveBabidiInfiltrationOutcome>) => void;
  onWitnessEvent?: (actorId: string, label: string, discreet: boolean) => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private input = new InputManager();
  private camera = new Camera2D();
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsedTime = 0;
  private paused = false;
  private hudEmitAccum = 0;
  private hitStopTimer = 0;
  private speedLinesTimer = 0;

  private sceneMode: 'exploration' | 'combat' = 'exploration';
  private portalCooldown = 0;

  private progress!: PlayerProgress;
  private customization!: FelipeCustomization;
  private inventory: InventoryItem[] = [];
  private equipment!: EquipmentState;
  private settings!: GameSettings;
  private storyGuide: StoryGuideHint | null = null;

  private currentRegion: RegionDef = REGIONS.escola_estrela_laranja;
  private activeInterior: InteriorDef | null = null;
  private propCooldowns: Record<string, number> = {};
  private explorePlayer = {
    x: 400,
    y: 440,
    vx: 0,
    vy: 0,
    radius: 18,
    facing: 1 as 1 | -1,
    isFlying: false,
    state: 'idle' as FighterState,
    stateTimer: 0,
    hp: 300,
    maxHp: 300,
    ki: 160,
    maxKi: 160,
    transformation: 'base' as TransformationId,
  };
  private fieldEnemies: PatrollingEnemy[] = [];
  private secretWarningTimer = 0;
  private secretWarningText = '';
  private npcInteractCooldown = 0;

  private combatConfig: CombatSessionConfig | null = null;
  private playerFighter: CombatFighter | null = null;
  private enemyFighter: CombatFighter | null = null;
  private allyFighters: CombatFighter[] = [];
  private extraEnemyFighters: CombatFighter[] = [];
  private cutscenePhase: 'idle' | 'before' | 'during' | 'after' = 'idle';
  private activeBattleScene: {
    beat: BattleSceneBeat;
    phase: 'before' | 'during' | 'after';
    stage: 'animating' | 'dialogue';
    animTimer: number;
    animDuration: number;
    dialogueTimer: number;
    dialogueDuration: number;
    speakerFighter: CombatFighter | null;
    clashTriggered: boolean;
    pulseAccum: number;
    basePlayerX: number;
    baseEnemyX: number;
  } | null = null;
  private battleSceneQueue: Array<{
    beat: BattleSceneBeat;
    phase: 'before' | 'during' | 'after';
  }> = [];
  private triggeredBattleSceneIds = new Set<string>();
  private battleIntroTimer = 0;
  private battleIntroDuration = 0;
  private battleIntroClashDone = false;
  private postCombatAnimTimer = 0;
  private postCombatAnimDuration = 0;
  private postCombatWon = false;
  private pendingCombatEndReport: CombatEndReport | null = null;
  private pendingCombatEndSent = false;
  private letterboxProgress = 0;
  private sceneFadeAlpha = 0;
  private sceneFadeTarget = 0;
  private sceneFadeSpeed = 2.6;
  private sceneBlurPx = 0;
  private sceneBlurTarget = 0;
  private sceneBlurSpeed = 18;
  private narrativeBlurActive = false;
  private transitionCaption: { title: string; subtitle: string } | null = null;
  private transitionCaptionTimer = 0;
  private transitionCaptionDuration = 0;
  private pendingSceneTransition: {
    onMidpoint: () => void;
    midpointFired: boolean;
    holdTimer: number;
  } | null = null;
  private pendingSceneReveal: {
    onReady: () => void;
  } | null = null;
  private skipStartCombatFadeSfx = false;
  private projectiles: KiProjectile[] = [];
  private particles: VisualParticle[] = [];
  private auraParticles = new AuraParticleSystem();
  private weather = new WeatherSystem();
  private shockwaves: ShockwaveRing[] = [];
  private slashArcs: SlashArc[] = [];
  private afterimages: AfterImageGhost[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextProjectileId = 1;
  private combatTimer = 0;
  private combatEnded = false;
  private playerUsedKi = false;
  private playerUsedTransform = false;
  private playerTotalDamageTaken = 0;
  private trainingProgress = 0;
  private trainingChargeHold = 0;
  private lastMoveLabel = '';
  private lastMoveTimer = 0;
  private bufferedAttack: 'punch' | 'kick' | null = null;
  private bufferedAttackTimer = 0;
  private dashTrailTimer = 0;
  private impactFlashTimer = 0;
  private impactFlashColor = '#FFFFFF';
  private combatDamageDealt = 0;
  private combatMaxCombo = 0;
  private combatPerfectGuards = 0;
  private combatZVanishes = 0;
  private transformAnimTimer = 0;
  private transformAnimDuration = 0;
  private transformTargetId: TransformationId = 'base';
  private transformApplied = false;
  private transformInExplore = false;
  private transformSpecialAnim = false;
  private transformPulseAccum = 0;
  private transformOriginX = 0;
  private transformOriginY = 0;
  private transformIsFlying = false;
  private combatTechniqueUses: Record<string, number> = {};
  private combatTransformMasteryGains: Partial<Record<TransformationId, number>> = {};
  private combatTransformMasteryAccum: Partial<Record<TransformationId, number>> = {};
  private fusionSyncQuality = 60;
  private fusionBeatPhase = 0;
  private fusionBeatCreditCooldown = 0;
  private fusionDanceActive = false;
  private fusionBeatInterval = 0.68;
  private fusionBeatTimer = 0;
  private fusionBeatCount = 0;
  private fusionSequence: Array<{
    dir: FusionDirection;
    targetTime: number;
    status: 'pending' | 'perfect' | 'good' | 'miss';
    label: string;
  }> = [];
  private fusionActiveCueIdx = 0;
  private fusionPerfectHits = 0;
  private fusionMinorMistakes = 0;
  private fusionMisses = 0;
  private fusionEarlyErrors = 0;
  private fusionLateErrors = 0;
  private fusionJudgeText = '';
  private fusionJudgeColor = '#38BDF8';
  private fusionJudgeTimer = 0;
  private fusionPlayerPoseDir: FusionDirection | 'merge' | null = null;
  private fusionEnemyPoseDir: FusionDirection | 'merge' | null = null;
  private fusionPoseTimer = 0;
  private fusionOutcome: FusionOutcome | null = null;
  private fusionShowcaseTimer = 0;
  private fusionMergedVisual = false;
  private fusionSyncParticles: Array<{
    t: number;
    speed: number;
    offsetPhase: number;
    amp: number;
    size: number;
    dir: 1 | -1;
    wobbleSeed: number;
  }> = [];
  private npcWalkState: Record<
    string,
    { homeX: number; homeY: number; x: number; y: number; angle: number; speed: number; isMoving: boolean }
  > = {};
  private kiSensePulseTimer = 0;
  private kiSensePulseRadius = 0;
  private resumeInteriorAfterCombat: {
    interiorId: string;
    x: number;
    y: number;
    guardId?: string;
  } | null = null;
  private lastCombatWon = false;
  private infiltrationRuntime: {
    active: boolean;
    interiorId: string;
    alertState: InfiltrationAlertState;
    suspicionMeter: number;
    alarmCooldown: number;
    alarmsTriggeredCount: number;
    guardsDefeatedCount: number;
    usedDisguiseBluff: boolean;
    secretPassagesUsed: number;
    hackedTerminalIds: Set<string>;
    unlockedDoorIds: Set<string>;
    disabledCameraIds: Set<string>;
    guards: Array<{
      def: InfiltrationGuardDef;
      x: number;
      y: number;
      facingRad: number;
      waypointIdx: number;
      pauseTimer: number;
      suspicion: number;
      defeated: boolean;
    }>;
    pendingGuardCombatId: string | null;
  } | null = null;
  private arenaProps: DestructibleArenaProp[] = [];
  private arenaCraters: ArenaCrater[] = [];
  private beamStruggle: BeamStruggleState | null = null;
  private teamAssistCooldown = 0;
  private playerRegenCooldown = 0;
  private cutInStripTimer = 0;
  private cutInStripLabel = '';
  private cutInStripColor = '#FACC15';

  private static readonly DASH_STAMINA_COST = 12;
  private static readonly VANISH_STAMINA_COST = 10;

  private static readonly COMBAT_STATE_DURATIONS: Partial<Record<FighterState, number>> = {
    attack1: 0.16,
    attack2: 0.18,
    attack3: 0.21,
    launcher: 0.23,
    heavySmash: 0.26,
    airAttack: 0.19,
    vanish: 0.15,
    dash: 0.17,
    kiBlast: 0.17,
    special: 0.24,
    throw: 0.22,
    transform: 0.36,
  };

  private static readonly ATTACK_CANCELABLE_STATES = new Set<FighterState>([
    'attack1',
    'attack2',
    'attack3',
    'launcher',
    'heavySmash',
    'heavyCharge',
    'airAttack',
    'kiBlast',
    'special',
    'throw',
    'chargeKi',
  ]);

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    preloadAllBackdropImages();
  }

  public syncState(
    progress: PlayerProgress,
    customization: FelipeCustomization,
    inventory: InventoryItem[],
    equipment: EquipmentState,
    settings: GameSettings
  ): void {
    const regionChanged = !this.progress || this.progress.currentRegion !== progress.currentRegion;
    this.progress = progress;
    this.customization = customization;
    this.inventory = inventory;
    this.equipment = equipment;
    this.settings = settings;
    soundEngine.configure(settings.soundEnabled, settings.volume);

    const eff = getEffectiveAttributes(
      progress.attributes,
      inventory,
      equipment,
      this.explorePlayer.transformation,
      progress.unlockedSkills
    );
    if (!progress.unlockedTransformations.includes(this.explorePlayer.transformation)) {
      this.explorePlayer.transformation = 'base';
    }
    this.explorePlayer.maxHp = calculateMaxHp(eff, progress.level);
    this.explorePlayer.maxKi = calculateMaxKi(eff);
    this.explorePlayer.hp = Math.min(this.explorePlayer.hp, this.explorePlayer.maxHp);
    if (this.explorePlayer.hp <= 0) this.explorePlayer.hp = this.explorePlayer.maxHp;
    this.explorePlayer.ki = Math.min(this.explorePlayer.ki, this.explorePlayer.maxKi);

    if (regionChanged && !this.pendingSceneTransition && !this.pendingSceneReveal) {
      this.loadRegion(progress.currentRegion, progress.playerX, progress.playerY);
    }
  }

  public setStoryGuide(guide: StoryGuideHint | null): void {
    this.storyGuide = guide;
  }

  public loadRegion(regionId: RegionId, spawnX?: number, spawnY?: number): void {
    this.currentRegion = REGIONS[regionId];
    this.activeInterior = null;
    this.portalCooldown = 0.45;
    if (this.sceneMode === 'exploration') {
      soundEngine.setAmbientMood(
        resolveRegionAmbientMood(regionId, this.progress?.timeOfDay),
        { ducked: this.paused || this.narrativeBlurActive, fadeSec: 0.9 }
      );
    }
    this.auraParticles.clear();
    this.weather.clear();
    this.transformAnimTimer = 0;
    this.explorePlayer.x = spawnX ?? this.currentRegion.width * 0.5;
    this.explorePlayer.y = spawnY ?? this.currentRegion.height * 0.55;
    this.explorePlayer.vx = 0;
    this.explorePlayer.vy = 0;
    this.explorePlayer.isFlying = false;

    resolveObstacleCollisions(
      this.explorePlayer,
      this.currentRegion.obstacles,
      this.currentRegion.width,
      this.currentRegion.height,
      false
    );

    this.camera.snapTo(
      this.explorePlayer.x,
      this.explorePlayer.y,
      this.canvas.width,
      this.canvas.height,
      this.currentRegion.width,
      this.currentRegion.height,
      1
    );

    this.npcWalkState = {};
    this.fieldEnemies = this.currentRegion.enemySpawns.map((sp) => ({
      spawnId: sp.id,
      characterId: sp.characterId,
      x: sp.x,
      y: sp.y,
      homeX: sp.x,
      homeY: sp.y,
      patrolRadius: sp.patrolRadius,
      level: sp.level,
      angle: Math.random() * Math.PI * 2,
      respawnTimer: 0,
      alive: true,
    }));
  }

  public healExplorePlayer(hpAmount: number, kiAmount: number): void {
    this.explorePlayer.hp = Math.min(this.explorePlayer.maxHp, this.explorePlayer.hp + hpAmount);
    this.explorePlayer.ki = Math.min(this.explorePlayer.maxKi, this.explorePlayer.ki + kiAmount);
    if (this.playerFighter) {
      this.playerFighter.hp = Math.min(this.playerFighter.maxHp, this.playerFighter.hp + hpAmount);
      this.playerFighter.ki = Math.min(this.playerFighter.maxKi, this.playerFighter.ki + kiAmount);
    }
  }

  public toggleKiSuppression(): void {
    this.callbacks.onToggleKiSuppressed?.();
    const p = this.explorePlayer;
    const willSuppress = !(this.progress?.kiSuppressed ?? false);
    soundEngine.playMenuClick();
    this.spawnShockwave(p.x, p.y - 12, willSuppress ? '#38BDF8' : '#FACC15', 56);
    this.spawnFloatingText(
      p.x,
      p.y - 62,
      willSuppress ? 'Ki Oculto Ativado' : 'Ki Liberado',
      willSuppress ? '#38BDF8' : '#FACC15'
    );
    this.emitHud();
  }

  public triggerKiSensePulse(): void {
    const p = this.explorePlayer;
    this.kiSensePulseTimer = 3.2;
    this.kiSensePulseRadius = 18;
    soundEngine.playKiSensePulse();
    this.spawnShockwave(p.x, p.y - 10, '#38BDF8', 110);
    this.spawnFloatingText(p.x, p.y - 66, 'Rastreamento de Ki!', '#38BDF8');
  }

  public cycleDisguise(): void {
    this.callbacks.onCycleDisguise?.();
    soundEngine.playMenuClick();
    const p = this.explorePlayer;
    this.spawnBurst(p.x, p.y - 14, '#A855F7', 10);
    this.emitHud();
  }

  public tapBeamStruggle(): void {
    if (!this.beamStruggle?.active) return;
    this.beamStruggle.playerTaps += 1;
    this.beamStruggle.balance = clamp(this.beamStruggle.balance + 0.14, -1, 1);
    soundEngine.playBeamStruggleTick(this.beamStruggle.balance);
    this.camera.triggerShake(4.2, 0.09);
  }

  public triggerTeamAssistFromHud(): void {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    const cfg = this.combatConfig;
    if (!pf || !ef || !cfg || this.combatEnded || this.beamStruggle?.active) return;
    const livingAllies = this.allyFighters.filter((a) => a.hp > 0);
    if (livingAllies.length === 0) return;
    if (this.teamAssistCooldown > 0) {
      soundEngine.playMenuClick();
      this.spawnFloatingText(pf.x, pf.y - 68, `Assistência em ${Math.ceil(this.teamAssistCooldown)}s`, '#94A3B8');
      return;
    }
    if (pf.ki < 15) {
      soundEngine.playMenuClick();
      this.spawnFloatingText(pf.x, pf.y - 68, 'Ki insuficiente (15)!', '#F87171');
      return;
    }
    const target = this.getNearestOpponent(pf, this.getLivingEnemies()) || ef;
    pf.ki -= 15;
    this.teamAssistCooldown = 7.5;
    this.speedLinesTimer = Math.max(this.speedLinesTimer, 0.42);
    this.cutInStripTimer = 0.85;
    this.cutInStripLabel = `ATAQUE COMBINADO · ${livingAllies[0].char.name.toUpperCase()}`;
    this.cutInStripColor = '#38BDF8';
    soundEngine.playTransform(1);

    // Shared regeneration pulse for Felipe when fighting alongside allies
    const sharedHeal = Math.max(12, Math.round(pf.maxHp * 0.1));
    pf.hp = Math.min(pf.maxHp, pf.hp + sharedHeal);
    this.spawnFloatingText(pf.x, pf.y - 54, `+${sharedHeal} HP (Apoio)`, '#34D399');

    const arena = REGIONS[cfg.arenaRegion];
    livingAllies.forEach((ally, idx) => {
      // Allow assisting Saiyan ally to ascend one transformation tier when joining the combo
      const allowedAllyForms = getFighterAllowedTransformations(
        ally.id,
        this.progress?.unlockedTransformations || ['base', 'ssj']
      );
      if (allowedAllyForms.length > 1) {
        const curIdx = Math.max(0, allowedAllyForms.indexOf(ally.transformation));
        if (curIdx < allowedAllyForms.length - 1) {
          const nextForm = allowedAllyForms[curIdx + 1];
          const formDef = TRANSFORMATIONS[nextForm];
          ally.transformation = nextForm;
          ally.attrs = getCharacterScaledAttributes(ally.char.baseStats, ally.level, nextForm);
          ally.ki = Math.min(ally.maxKi, ally.ki + 28);
          this.auraParticles.emitTransformationBurst(
            ally.x,
            ally.y,
            ally.isFlying,
            nextForm,
            formDef.auraColor,
            this.getParticleQualityMultiplier()
          );
          this.spawnFloatingText(ally.x, ally.y - 78, `${ally.char.name}: ${formDef.name}!`, formDef.auraColor);
        }
      }
      const allyHeal = Math.max(12, Math.round(ally.maxHp * 0.12));
      ally.hp = Math.min(ally.maxHp, ally.hp + allyHeal);

      const side = idx % 2 === 0 ? -1 : 1;
      this.spawnAfterimage(ally.x, ally.y, ally.facing, ally.char.auraColor, ally.isFlying);
      ally.x = clamp(target.x + side * 68, 48, arena.width - 48);
      ally.y = clamp(target.y + (idx === 0 ? -16 : 16), 88, arena.height - 48);
      ally.facing = target.x >= ally.x ? 1 : -1;
      ally.state = 'special';
      ally.stateTimer = 0;
      ally.invulnTimer = 0.45;
      const dx = target.x - ally.x;
      const dy = target.y - ally.y;
      const len = Math.hypot(dx, dy) || 1;
      this.spawnProjectile({
        owner: 'player',
        x: ally.x + ally.facing * 22,
        y: ally.y - 16,
        vx: (dx / len) * 760,
        vy: (dy / len) * 760,
        radius: 17,
        damage: 24 + ally.attrs.energiaKi * 0.85,
        color: this.getPlayerKiColor(ally),
        life: 1.1,
        isBeam: true,
      });
      this.spawnShockwave(ally.x, ally.y - 14, this.getPlayerKiColor(ally), 82);
    });
    this.setMoveCallout('Ataque Combinado em Equipe!');
  }

  public triggerPlayerRegenerate(): void {
    const pf = this.playerFighter;
    if (!pf || this.combatEnded || this.beamStruggle?.active || pf.hp <= 0) return;
    if (this.playerRegenCooldown > 0) {
      soundEngine.playMenuClick();
      this.spawnFloatingText(
        pf.x,
        pf.y - 68,
        `Regeneração em ${Math.ceil(this.playerRegenCooldown)}s`,
        '#94A3B8'
      );
      return;
    }
    if (pf.hp >= pf.maxHp) {
      soundEngine.playMenuClick();
      this.spawnFloatingText(pf.x, pf.y - 64, 'Vida já está cheia!', '#34D399');
      return;
    }
    const isNativeRegen = [
      'piccolo',
      'neva',
      'boo',
      'super_boo',
      'kid_boo',
      'majin_kuu',
      'majin_duu',
    ].includes(pf.id);
    const kiCost = isNativeRegen ? 14 : 22;
    if (pf.ki < kiCost) {
      soundEngine.playMenuClick();
      this.spawnFloatingText(pf.x, pf.y - 68, `Ki insuficiente (${kiCost})!`, '#F87171');
      return;
    }

    const skillBonuses =
      pf.id === 'felipe'
        ? computeSkillBonuses(this.progress?.unlockedSkills)
        : { hpRegenBonus: 0 };
    const healPct = (isNativeRegen ? 0.26 : 0.18) + skillBonuses.hpRegenBonus * 0.08;
    const healed = Math.max(18, Math.round(pf.maxHp * healPct));

    pf.ki -= kiCost;
    pf.hp = Math.min(pf.maxHp, pf.hp + healed);
    pf.stamina = Math.min(pf.maxStamina, pf.stamina + (isNativeRegen ? 14 : 18));
    pf.invulnTimer = Math.max(pf.invulnTimer, 0.22);
    this.playerRegenCooldown = 9.0;

    soundEngine.playLevelUp();
    this.spawnShockwave(pf.x, pf.y - 14, '#34D399', 96);
    this.spawnBurst(pf.x, pf.y - 16, '#34D399', 18);
    this.spawnBurst(pf.x, pf.y - 16, '#FACC15', 8);
    this.spawnFloatingText(pf.x, pf.y - 72, `+${healed} HP (Regeneração)`, '#34D399');
    this.setMoveCallout('Regeneração de Ki Ativada!');
  }

  public setSceneMode(mode: 'exploration' | 'combat'): void {
    this.sceneMode = mode;
    if (mode === 'combat') {
      this.activeInterior = null;
    } else {
      this.cutscenePhase = 'idle';
      this.activeBattleScene = null;
      this.battleSceneQueue = [];
      this.battleIntroTimer = 0;
      this.postCombatAnimTimer = 0;
      this.pendingCombatEndReport = null;
      this.pendingCombatEndSent = false;
      this.pendingSceneTransition = null;
      this.pendingSceneReveal = null;
      this.transitionCaption = null;
      this.transitionCaptionTimer = 0;
      this.transformAnimTimer = 0;
      this.beamStruggle = null;
      this.cutInStripTimer = 0;
      this.sceneFadeTarget = 0;
      this.sceneFadeSpeed = 2.2;
      this.sceneBlurTarget = this.narrativeBlurActive ? 5.5 : 0;
      this.sceneBlurSpeed = 14;

      if (this.resumeInteriorAfterCombat && INTERIORS[this.resumeInteriorAfterCombat.interiorId]) {
        const resume = this.resumeInteriorAfterCombat;
        this.resumeInteriorAfterCombat = null;
        const targetInt = INTERIORS[resume.interiorId];
        this.activeInterior = targetInt;
        this.explorePlayer.x = resume.x;
        this.explorePlayer.y = resume.y;
        this.explorePlayer.vx = 0;
        this.explorePlayer.vy = 0;
        this.explorePlayer.isFlying = false;
        if (this.infiltrationRuntime && this.infiltrationRuntime.interiorId === resume.interiorId) {
          if (this.lastCombatWon && resume.guardId) {
            const g = this.infiltrationRuntime.guards.find((item) => item.def.id === resume.guardId);
            if (g && !g.defeated) {
              g.defeated = true;
              g.suspicion = 0;
              this.infiltrationRuntime.guardsDefeatedCount += 1;
            }
            this.infiltrationRuntime.alertState = 'desconfiado';
            this.infiltrationRuntime.suspicionMeter = Math.min(35, this.infiltrationRuntime.suspicionMeter);
            this.infiltrationRuntime.alarmCooldown = 0;
            this.spawnFloatingText(resume.x, resume.y - 68, 'Sentinela Neutralizada!', '#34D399');
          }
          this.infiltrationRuntime.pendingGuardCombatId = null;
        }
        soundEngine.setAmbientMood(
          this.infiltrationRuntime?.alertState === 'alerta' ? 'stealth_alarm' : 'stealth_tense',
          { ducked: this.paused || this.narrativeBlurActive, fadeSec: 0.7 }
        );
        this.camera.snapTo(
          this.explorePlayer.x,
          this.explorePlayer.y,
          this.canvas.width,
          this.canvas.height,
          targetInt.width,
          targetInt.height,
          1
        );
        return;
      }

      soundEngine.setAmbientMood(
        resolveRegionAmbientMood(this.currentRegion.id, this.progress?.timeOfDay),
        { ducked: this.paused || this.narrativeBlurActive, fadeSec: 0.95 }
      );
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    soundEngine.setAmbientDucked(p || this.narrativeBlurActive, 0.35);
    this.input.clearVirtualInputs();
    if (!p) {
      this.npcInteractCooldown = 0.35;
    }
  }

  public setNarrativeOverlayBlur(active: boolean, moodOverride?: AmbientMood): void {
    this.narrativeBlurActive = active;
    if (!this.pendingSceneTransition && !this.pendingSceneReveal) {
      this.sceneBlurTarget = active ? 5.5 : 0;
      this.sceneBlurSpeed = active ? 18 : 16;
    }
    if (moodOverride) {
      soundEngine.setAmbientMood(moodOverride, { ducked: active || this.paused, fadeSec: 0.65 });
    } else {
      soundEngine.setAmbientDucked(active || this.paused, 0.4);
    }
  }

  public isTransitioningScene(): boolean {
    return Boolean(this.pendingSceneTransition || this.pendingSceneReveal || this.sceneFadeAlpha > 0.12);
  }

  public enterInteriorById(interiorId: string | null, spawnX?: number, spawnY?: number): void {
    if (interiorId && INTERIORS[interiorId]) {
      this.enterInterior(INTERIORS[interiorId]);
      return;
    }
    this.activeInterior = null;
    this.portalCooldown = 0.45;
    this.auraParticles.clear();
    if (typeof spawnX === 'number' && typeof spawnY === 'number') {
      this.explorePlayer.x = spawnX;
      this.explorePlayer.y = spawnY;
      this.explorePlayer.vx = 0;
      this.explorePlayer.vy = 0;
      resolveObstacleCollisions(
        this.explorePlayer,
        this.currentRegion.obstacles,
        this.currentRegion.width,
        this.currentRegion.height,
        false
      );
      this.camera.snapTo(
        this.explorePlayer.x,
        this.explorePlayer.y,
        this.canvas.width,
        this.canvas.height,
        this.currentRegion.width,
        this.currentRegion.height,
        1
      );
    }
  }

  public playStorySceneTransition(options: {
    regionId?: RegionId;
    spawnX?: number;
    spawnY?: number;
    interiorId?: string | null;
    title?: string;
    subtitle?: string;
    mood?: AmbientMood;
    skipFadeOut?: boolean;
    onReady: () => void;
  }): void {
    this.narrativeBlurActive = false;
    this.sceneBlurTarget = 0;
    this.sceneBlurPx = 0;
    this.pendingSceneTransition = null;
    this.pendingSceneReveal = null;

    const applySceneTarget = () => {
      this.sceneMode = 'exploration';
      this.cutscenePhase = 'idle';
      this.activeBattleScene = null;
      this.battleSceneQueue = [];
      this.battleIntroTimer = 0;
      this.postCombatAnimTimer = 0;
      this.pendingCombatEndReport = null;
      this.pendingCombatEndSent = false;
      this.skipStartCombatFadeSfx = false;

      if (options.regionId) {
        this.loadRegion(options.regionId, options.spawnX, options.spawnY);
      }
      if (options.interiorId !== undefined) {
        const targetInt = options.interiorId ? INTERIORS[options.interiorId] : null;
        if (targetInt && targetInt.regionId !== this.currentRegion.id) {
          this.loadRegion(targetInt.regionId);
        }
        this.enterInteriorById(options.interiorId, options.spawnX, options.spawnY);
      }
      soundEngine.setAmbientMood(
        options.mood ?? resolveRegionAmbientMood(this.currentRegion.id, this.progress?.timeOfDay),
        { ducked: false, fadeSec: 0.6 }
      );
    };

    if (options.title) {
      this.transitionCaption = {
        title: options.title,
        subtitle: options.subtitle || REGIONS[options.regionId ?? this.currentRegion.id].name,
      };
      this.transitionCaptionDuration = 2.2;
      this.transitionCaptionTimer = 2.2;
    } else {
      this.transitionCaption = null;
      this.transitionCaptionTimer = 0;
    }

    if (options.skipFadeOut || this.sceneFadeAlpha >= 0.85) {
      applySceneTarget();
      this.sceneFadeAlpha = Math.max(this.sceneFadeAlpha, 0.96);
      this.sceneFadeTarget = 0;
      this.sceneFadeSpeed = 1.65;
      this.pendingSceneReveal = { onReady: options.onReady };
      return;
    }

    this.sceneFadeTarget = 1;
    this.sceneFadeSpeed = 2.1;
    this.sceneBlurTarget = 7;
    this.sceneBlurSpeed = 18;
    this.pendingSceneTransition = {
      midpointFired: false,
      holdTimer: 0.36,
      onMidpoint: () => {
        applySceneTarget();
        this.sceneFadeTarget = 0;
        this.sceneFadeSpeed = 1.65;
        this.sceneBlurTarget = 0;
        this.sceneBlurSpeed = 14;
        this.pendingSceneReveal = { onReady: options.onReady };
      },
    };
  }

  public playStoryBattleTransition(options: {
    title?: string;
    subtitle?: string;
    mood?: AmbientMood;
    onMidpoint: () => void;
  }): void {
    if (this.pendingSceneTransition) return;
    this.narrativeBlurActive = false;
    this.pendingSceneReveal = null;
    this.transitionCaption = options.title
      ? {
          title: options.title,
          subtitle: options.subtitle || 'Preparando Confronto da Campanha',
        }
      : null;
    this.transitionCaptionDuration = 2.65;
    this.transitionCaptionTimer = this.transitionCaption ? 2.65 : 0;
    this.pendingSceneTransition = {
      onMidpoint: options.onMidpoint,
      midpointFired: false,
      holdTimer: 0.55,
    };
    this.sceneFadeTarget = 1;
    this.sceneFadeSpeed = 1.9;
    this.sceneBlurTarget = 11;
    this.sceneBlurSpeed = 22;
    soundEngine.setAmbientMood(options.mood ?? 'combat_tension', {
      ducked: false,
      fadeSec: 0.7,
    });
    soundEngine.playCutsceneTransitionSfx('before');
  }

  public setVirtualJoystick(x: number, y: number): void {
    this.input.setVirtualVector(x, y);
  }

  public clearVirtualInputs(): void {
    this.input.clearVirtualInputs();
  }

  public triggerVirtualKey(code: string, down: boolean): void {
    this.input.setVirtualKey(code, down);
  }

  public triggerVirtualTap(code: string): void {
    this.input.triggerVirtualTap(code);
  }

  public triggerActionTap(action: ControlAction): void {
    const code = this.settings?.keyBindings[action];
    if (code) this.input.triggerVirtualTap(code);
  }

  public triggerActionHold(action: ControlAction, down: boolean): void {
    const code = this.settings?.keyBindings[action];
    if (code) this.input.setVirtualKey(code, down);
  }

  private isActionDown(action: ControlAction): boolean {
    const code = this.settings.keyBindings[action];
    if (this.input.isDown(code)) return true;
    // Allow Arrow keys as convenient fallback when move keys are WASD and arrows aren't bound elsewhere
    if (action === 'moveUp' && code === 'KeyW' && !this.isCodeBoundElsewhere('ArrowUp')) {
      return this.input.isDown('ArrowUp');
    }
    if (action === 'moveDown' && code === 'KeyS' && !this.isCodeBoundElsewhere('ArrowDown')) {
      return this.input.isDown('ArrowDown');
    }
    if (action === 'moveLeft' && code === 'KeyA' && !this.isCodeBoundElsewhere('ArrowLeft')) {
      return this.input.isDown('ArrowLeft');
    }
    if (action === 'moveRight' && code === 'KeyD' && !this.isCodeBoundElsewhere('ArrowRight')) {
      return this.input.isDown('ArrowRight');
    }
    return false;
  }

  private wasActionPressed(action: ControlAction): boolean {
    const code = this.settings.keyBindings[action];
    if (this.input.wasPressed(code)) return true;
    if (action === 'interactThrow' && code === 'KeyE' && !this.isCodeBoundElsewhere('Enter')) {
      return this.input.wasPressed('Enter');
    }
    return false;
  }

  private wasActionReleased(action: ControlAction): boolean {
    return this.input.wasReleased(this.settings.keyBindings[action]);
  }

  private isCodeBoundElsewhere(code: string): boolean {
    return Object.values(this.settings.keyBindings).includes(code);
  }

  private resolveCombatDifficulty(cfg: CombatSessionConfig): {
    tier: DifficultyLevel | 'chefe';
    statMult: number;
    hpMult: number;
    dmgMult: number;
    aiDecisionMin: number;
    aiDecisionMax: number;
    blockChance: number;
    vanishChance: number;
  } {
    const settingDiff = DIFFICULTY_META[this.settings.difficulty];
    if (cfg.difficulty === 'chefe') {
      return {
        tier: 'chefe',
        statMult: settingDiff.enemyStatMult * 1.24,
        hpMult: settingDiff.enemyHpMult * 1.48,
        dmgMult: settingDiff.enemyDamageMult * 1.22,
        aiDecisionMin: Math.max(0.07, settingDiff.aiDecisionMin * 0.72),
        aiDecisionMax: Math.max(0.15, settingDiff.aiDecisionMax * 0.72),
        blockChance: Math.min(0.84, settingDiff.blockChance + 0.16),
        vanishChance: Math.min(0.64, settingDiff.vanishChance + 0.16),
      };
    }
    const modeDiff = DIFFICULTY_META[cfg.difficulty];
    if (cfg.mode === 'free_battle') {
      return {
        tier: cfg.difficulty,
        statMult: modeDiff.enemyStatMult,
        hpMult: modeDiff.enemyHpMult,
        dmgMult: modeDiff.enemyDamageMult,
        aiDecisionMin: modeDiff.aiDecisionMin,
        aiDecisionMax: modeDiff.aiDecisionMax,
        blockChance: modeDiff.blockChance,
        vanishChance: modeDiff.vanishChance,
      };
    }
    const rankOrder: Record<DifficultyLevel, number> = {
      facil: 0,
      normal: 1,
      dificil: 2,
      extremo: 3,
    };
    const effectiveTier =
      rankOrder[cfg.difficulty] > rankOrder[this.settings.difficulty]
        ? cfg.difficulty
        : this.settings.difficulty;
    const chosen = DIFFICULTY_META[effectiveTier];
    return {
      tier: effectiveTier,
      statMult: chosen.enemyStatMult,
      hpMult: chosen.enemyHpMult,
      dmgMult: chosen.enemyDamageMult,
      aiDecisionMin: chosen.aiDecisionMin,
      aiDecisionMax: chosen.aiDecisionMax,
      blockChance: chosen.blockChance,
      vanishChance: chosen.vanishChance,
    };
  }

  public startCombat(config: CombatSessionConfig): void {
    this.combatConfig = config;
    this.sceneMode = 'combat';
    this.activeInterior = null;
    this.combatTimer = 0;
    this.combatEnded = false;
    this.hitStopTimer = 0;
    this.speedLinesTimer = 0;
    this.playerUsedKi = false;
    this.playerUsedTransform = false;
    this.playerTotalDamageTaken = 0;
    this.trainingProgress = 0;
    this.trainingChargeHold = 0;
    this.lastMoveLabel = '';
    this.lastMoveTimer = 0;
    this.bufferedAttack = null;
    this.bufferedAttackTimer = 0;
    this.dashTrailTimer = 0;
    this.impactFlashTimer = 0;
    this.combatDamageDealt = 0;
    this.combatMaxCombo = 0;
    this.combatPerfectGuards = 0;
    this.combatZVanishes = 0;
    this.transformAnimTimer = 0;
    this.combatTechniqueUses = {};
    this.combatTransformMasteryGains = {};
    this.combatTransformMasteryAccum = {};
    this.fusionSyncQuality = 68;
    this.fusionBeatPhase = 0;
    this.fusionBeatCreditCooldown = 0;
    this.fusionDanceActive = this.isFusionSyncConfig(config);
    this.fusionBeatInterval = 0.68;
    this.fusionBeatTimer = this.fusionDanceActive ? this.fusionBeatInterval : 0;
    this.fusionBeatCount = 0;
    this.fusionActiveCueIdx = 0;
    this.fusionPerfectHits = 0;
    this.fusionMinorMistakes = 0;
    this.fusionMisses = 0;
    this.fusionEarlyErrors = 0;
    this.fusionLateErrors = 0;
    this.fusionJudgeText = '';
    this.fusionJudgeColor = '#38BDF8';
    this.fusionJudgeTimer = 0;
    this.fusionPlayerPoseDir = null;
    this.fusionEnemyPoseDir = null;
    this.fusionPoseTimer = 0;
    this.fusionOutcome = null;
    this.fusionShowcaseTimer = 0;
    this.fusionMergedVisual = false;
    this.fusionSequence = this.fusionDanceActive
      ? this.buildFusionSequence(config.mode === 'training' ? 8 : 10)
      : [];
    this.fusionSyncParticles = this.isFusionSyncConfig(config)
      ? Array.from({ length: 28 }, (_, idx) => ({
          t: idx / 28,
          speed: 0.28 + (idx % 5) * 0.06,
          offsetPhase: idx * 0.65,
          amp: 10 + (idx % 4) * 5,
          size: 2.6 + (idx % 3) * 1.1,
          dir: idx % 2 === 0 ? 1 : -1,
          wobbleSeed: idx * 1.37,
        }))
      : [];
    this.projectiles = [];
    this.particles = [];
    this.auraParticles.clear();
    this.weather.clear();
    this.shockwaves = [];
    this.slashArcs = [];
    this.afterimages = [];
    this.floatingTexts = [];
    this.beamStruggle = null;
    this.teamAssistCooldown = 0;
    this.playerRegenCooldown = 0;
    this.cutInStripTimer = 0;
    this.lastCombatWon = false;

    const arena = REGIONS[config.arenaRegion];
    this.arenaProps = this.fusionDanceActive
      ? []
      : generateArenaDestructibleProps(config.arenaRegion, arena.width, arena.height);
    this.arenaCraters = [];
    const playerCharId = config.playerCharacterId || 'felipe';
    const playerChar = CHARACTERS[playerCharId] || CHARACTERS.felipe;

    const pLevel = playerCharId === 'felipe' ? this.progress.level : Math.max(3, config.enemyLevel);
    const pBaseAttrs =
      playerCharId === 'felipe'
        ? getEffectiveAttributes(
            this.progress.attributes,
            this.inventory,
            this.equipment,
            'base',
            this.progress.unlockedSkills
          )
        : getCharacterScaledAttributes(playerChar.baseStats, pLevel, 'base');
    const isRealMatch =
      config.mode !== 'training' &&
      !this.fusionDanceActive &&
      config.combatObjective !== 'survive_time';
    const rawPMaxHp = calculateMaxHp(pBaseAttrs, pLevel);
    const pMaxHp = isRealMatch && !config.challenge ? Math.round(rawPMaxHp * 1.2) : rawPMaxHp;
    const pMaxKi = calculateMaxKi(pBaseAttrs);

    const pSpawnRatioX = this.fusionDanceActive
      ? 0.42
      : config.arenaRegion === 'area_residencial'
      ? 0.27
      : 0.34;
    const eSpawnRatioX = this.fusionDanceActive
      ? 0.58
      : config.arenaRegion === 'area_residencial'
      ? 0.52
      : 0.66;

    this.playerFighter = {
      id: playerCharId,
      char: playerChar,
      x: arena.width * pSpawnRatioX,
      y: arena.height * 0.56,
      vx: 0,
      vy: 0,
      radius: 20,
      facing: 1,
      hp:
        config.initialPlayerHpRatio !== undefined
          ? Math.max(1, Math.round(pMaxHp * clamp(config.initialPlayerHpRatio, 0.2, 1)))
          : pMaxHp,
      maxHp: pMaxHp,
      ki: pMaxKi,
      maxKi: pMaxKi,
      stamina: 100,
      maxStamina: 100,
      level: pLevel,
      attrs: pBaseAttrs,
      transformation: 'base',
      state: 'idle',
      stateTimer: 0,
      attackCooldown: 0,
      comboStep: 0,
      comboWindow: 0,
      comboHitsLanded: 0,
      comboResetTimer: 0,
      vanishChaseWindow: 0,
      heavyChargeTime: 0,
      kiChargeHoldTime: 0,
      isFlying: false,
      isBlocking: false,
      perfectGuardWindow: 0,
      invulnTimer: 0,
      cooldowns: {},
      aiDecisionTimer: 0,
      aiDesiredAction: 'approach',
      expression: 'determinado',
      stageIndex: 1,
      consecutiveHitsTaken: 0,
    };

    const enemyChar = CHARACTERS[config.enemyId] || CHARACTERS.bandit;
    const isHenchman = isHenchmanEnemy(config.enemyId) && config.difficulty !== 'chefe';
    const diffScale = this.resolveCombatDifficulty(config);
    const enemyStatMult = isHenchman ? Math.min(1.0, diffScale.statMult) : diffScale.statMult;
    const enemyHpScaleMult = isHenchman ? Math.min(1.0, diffScale.hpMult) : diffScale.hpMult;
    const levelGap = Math.max(0, pLevel - config.enemyLevel);
    const adaptiveFactor =
      config.mode === 'training'
        ? 0
        : isHenchman
        ? 0.08
        : diffScale.tier === 'chefe' || diffScale.tier === 'extremo'
        ? 0.55
        : diffScale.tier === 'dificil'
        ? 0.4
        : 0.22;
    const effectiveEnemyLevel = Math.round(config.enemyLevel + levelGap * adaptiveFactor);
    const levelFactor = 1 + (effectiveEnemyLevel - 1) * (isHenchman ? 0.065 : 0.1);
    const eAttrs: Attributes = {
      forca: Math.round(enemyChar.baseStats.forca * levelFactor * enemyStatMult),
      velocidade: Math.round(enemyChar.baseStats.velocidade * levelFactor * enemyStatMult),
      defesa: Math.round(enemyChar.baseStats.defesa * levelFactor * enemyStatMult),
      energiaKi: Math.round(enemyChar.baseStats.energiaKi * levelFactor * enemyStatMult),
      resistencia: Math.round(enemyChar.baseStats.resistencia * levelFactor * enemyStatMult),
    };
    const highestUnlockedMult =
      playerCharId === 'felipe'
        ? (this.progress?.unlockedTransformations || ['base']).reduce(
            (mx, tid) => Math.max(mx, TRANSFORMATIONS[tid]?.multipliers.powerMultiplier ?? 1),
            1
          )
        : 1;
    const formCompensation =
      isRealMatch &&
      !isHenchman &&
      (diffScale.tier === 'chefe' || diffScale.tier === 'extremo')
        ? Math.min(1.28, 1 + Math.max(0, highestUnlockedMult - 1) * 0.1)
        : 1;
    const allyCompensation =
      isRealMatch && !isHenchman ? 1 + (config.allyIds?.length ?? 0) * 0.34 : 1;
    const basePacingHpMult = !isRealMatch
      ? 1.0
      : isHenchman
      ? 0.95
      : diffScale.tier === 'chefe' || config.mode === 'boss_rush'
      ? 2.45
      : 1.75;
    const combatPacingHpMult = basePacingHpMult * allyCompensation * formCompensation;
    const eMaxHp = Math.round(
      calculateMaxHp(eAttrs, effectiveEnemyLevel) * enemyHpScaleMult * combatPacingHpMult
    );
    const eMaxKi = calculateMaxKi(eAttrs);

    this.enemyFighter = {
      id: config.enemyId,
      char: enemyChar,
      x: arena.width * eSpawnRatioX,
      y: arena.height * 0.56,
      vx: 0,
      vy: 0,
      radius: 20,
      facing: -1,
      hp: eMaxHp,
      maxHp: eMaxHp,
      ki: eMaxKi,
      maxKi: eMaxKi,
      stamina: 100,
      maxStamina: 100,
      level: effectiveEnemyLevel,
      attrs: eAttrs,
      transformation: 'base',
      state: 'idle',
      stateTimer: 0,
      attackCooldown: 0,
      comboStep: 0,
      comboWindow: 0,
      comboHitsLanded: 0,
      comboResetTimer: 0,
      vanishChaseWindow: 0,
      heavyChargeTime: 0,
      kiChargeHoldTime: 0,
      isFlying: false,
      isBlocking: false,
      perfectGuardWindow: 0,
      invulnTimer: 0,
      cooldowns: {},
      aiDecisionTimer: 0.08,
      aiDesiredAction: 'approach',
      expression: 'confiante',
      stageIndex: 1,
      consecutiveHitsTaken: 0,
      combatStatMult: enemyStatMult,
    };

    // Spawn allied fighters (2v1, 3v1, 2v2) and extra simultaneous enemies (2v2, 1v2)
    this.allyFighters = [];
    this.extraEnemyFighters = [];
    this.cutscenePhase = 'idle';
    this.activeBattleScene = null;
    this.battleSceneQueue = [];
    this.triggeredBattleSceneIds = new Set<string>();
    this.battleIntroTimer = 0;
    this.battleIntroDuration = 0;
    this.battleIntroClashDone = false;
    this.postCombatAnimTimer = 0;
    this.postCombatAnimDuration = 0;
    this.postCombatWon = false;
    this.pendingCombatEndReport = null;
    this.pendingCombatEndSent = false;
    this.letterboxProgress = 0;
    const isStoryOrCinematic =
      config.mode === 'story' ||
      config.mode === 'boss_rush' ||
      Boolean(config.enableIntroScene);
    const cameFromPreTransition = this.sceneFadeAlpha >= 0.85;
    this.sceneFadeAlpha = cameFromPreTransition ? this.sceneFadeAlpha : isStoryOrCinematic ? 1 : 0.92;
    this.sceneFadeTarget = 0;
    this.sceneFadeSpeed = isStoryOrCinematic ? 1.25 : 2.0;
    this.sceneBlurPx = Math.max(this.sceneBlurPx, isStoryOrCinematic ? 10.5 : 4.5);
    this.sceneBlurTarget = 0;
    this.sceneBlurSpeed = isStoryOrCinematic ? 10.5 : 15;
    this.narrativeBlurActive = false;

    if (config.mode === 'story' && config.titleLabel && !this.transitionCaption) {
      this.transitionCaption = {
        title: config.titleLabel,
        subtitle: config.teamFormatLabel
          ? `Confronto ${config.teamFormatLabel}`
          : 'Batalha da Campanha',
      };
      this.transitionCaptionDuration = 2.3;
      this.transitionCaptionTimer = 2.3;
    }

    const combatMood: AmbientMood =
      config.arenaRegion === 'terras_babidi' ||
      config.enemyId === 'boo' ||
      config.enemyId === 'super_boo' ||
      config.enemyId === 'kid_boo' ||
      config.enemyId === 'dabura'
        ? 'ominous'
        : 'combat_tension';
    soundEngine.setAmbientMood(combatMood, { ducked: false, fadeSec: 0.75 });
    if (!cameFromPreTransition && !this.skipStartCombatFadeSfx && isStoryOrCinematic) {
      soundEngine.playCutsceneTransitionSfx('before');
    }
    this.skipStartCombatFadeSfx = false;

    if (!this.fusionDanceActive && config.allyIds && config.allyIds.length > 0) {
      config.allyIds.forEach((allyId, idx) => {
        const allyChar = CHARACTERS[allyId] || CHARACTERS.gohan;
        const allyLvl = Math.max(3, Math.round((pLevel + config.enemyLevel) * 0.5));
        const lvlScale = 1 + (allyLvl - 1) * 0.085;
        const aAttrs: Attributes = {
          forca: Math.round(allyChar.baseStats.forca * lvlScale),
          velocidade: Math.round(allyChar.baseStats.velocidade * lvlScale),
          defesa: Math.round(allyChar.baseStats.defesa * lvlScale),
          energiaKi: Math.round(allyChar.baseStats.energiaKi * lvlScale),
          resistencia: Math.round(allyChar.baseStats.resistencia * lvlScale),
        };
        const aMaxHp = calculateMaxHp(aAttrs, allyLvl);
        const aMaxKi = calculateMaxKi(aAttrs);
        const yOffset = idx % 2 === 0 ? -78 - idx * 14 : 78 + idx * 14;
        const allyFighter: CombatFighter = {
          id: allyId,
          char: allyChar,
          x: clamp(arena.width * pSpawnRatioX - 42 - idx * 24, 90, arena.width - 90),
          y: clamp(arena.height * 0.56 + yOffset, 120, arena.height - 90),
          vx: 0,
          vy: 0,
          radius: 20,
          facing: 1,
          hp: aMaxHp,
          maxHp: aMaxHp,
          ki: aMaxKi,
          maxKi: aMaxKi,
          stamina: 100,
          maxStamina: 100,
          level: allyLvl,
          attrs: aAttrs,
          transformation: 'base',
          state: 'idle',
          stateTimer: 0,
          attackCooldown: 0,
          comboStep: 0,
          comboWindow: 0,
          comboHitsLanded: 0,
          comboResetTimer: 0,
          vanishChaseWindow: 0,
          heavyChargeTime: 0,
          kiChargeHoldTime: 0,
          isFlying: false,
          isBlocking: false,
          perfectGuardWindow: 0,
          invulnTimer: 0,
          cooldowns: {},
          aiDecisionTimer: 0.2 + idx * 0.15,
          aiDesiredAction: 'approach',
          expression: 'determinado',
          stageIndex: 1,
          consecutiveHitsTaken: 0,
          combatStatMult: 1,
        };
        resolveObstacleCollisions(allyFighter, arena.obstacles, arena.width, arena.height, false);
        this.allyFighters.push(allyFighter);
      });
    }

    if (!this.fusionDanceActive && config.extraEnemies && config.extraEnemies.length > 0) {
      config.extraEnemies.forEach((ex, idx) => {
        const exChar = CHARACTERS[ex.enemyId] || CHARACTERS.bandit;
        const exIsHenchman = isHenchmanEnemy(ex.enemyId) && config.difficulty !== 'chefe';
        const exStatMult = exIsHenchman ? Math.min(1.0, diffScale.statMult) : diffScale.statMult;
        const exHpScaleMult = exIsHenchman ? Math.min(1.0, diffScale.hpMult) : diffScale.hpMult;
        const exLvl = ex.enemyLevel ?? config.enemyLevel;
        const exLvlFactor = 1 + (exLvl - 1) * (exIsHenchman ? 0.065 : 0.1);
        const exAttrs: Attributes = {
          forca: Math.round(exChar.baseStats.forca * exLvlFactor * exStatMult),
          velocidade: Math.round(exChar.baseStats.velocidade * exLvlFactor * exStatMult),
          defesa: Math.round(exChar.baseStats.defesa * exLvlFactor * exStatMult),
          energiaKi: Math.round(exChar.baseStats.energiaKi * exLvlFactor * exStatMult),
          resistencia: Math.round(exChar.baseStats.resistencia * exLvlFactor * exStatMult),
        };
        const exMaxHp = Math.round(
          calculateMaxHp(exAttrs, exLvl) *
            exHpScaleMult *
            (exIsHenchman ? 0.92 : 0.88 * Math.max(1, combatPacingHpMult * 0.68))
        );
        const exMaxKi = calculateMaxKi(exAttrs);
        const yOffset = idx % 2 === 0 ? -74 - idx * 14 : 74 + idx * 14;
        const exFighter: CombatFighter = {
          id: ex.enemyId,
          char: ex.enemyName ? { ...exChar, name: ex.enemyName } : exChar,
          x: clamp(arena.width * eSpawnRatioX + 42 + idx * 24, 90, arena.width - 90),
          y: clamp(arena.height * 0.56 + yOffset, 120, arena.height - 90),
          vx: 0,
          vy: 0,
          radius: 20,
          facing: -1,
          hp: exMaxHp,
          maxHp: exMaxHp,
          ki: exMaxKi,
          maxKi: exMaxKi,
          stamina: 100,
          maxStamina: 100,
          level: exLvl,
          attrs: exAttrs,
          transformation: 'base',
          state: 'idle',
          stateTimer: 0,
          attackCooldown: 0,
          comboStep: 0,
          comboWindow: 0,
          comboHitsLanded: 0,
          comboResetTimer: 0,
          vanishChaseWindow: 0,
          heavyChargeTime: 0,
          kiChargeHoldTime: 0,
          isFlying: false,
          isBlocking: false,
          perfectGuardWindow: 0,
          invulnTimer: 0,
          cooldowns: {},
          aiDecisionTimer: 0.3 + idx * 0.15,
          aiDesiredAction: 'approach',
          expression: 'confiante',
          stageIndex: 1,
          consecutiveHitsTaken: 0,
          combatStatMult: diffScale.statMult,
        };
        resolveObstacleCollisions(exFighter, arena.obstacles, arena.width, arena.height, false);
        this.extraEnemyFighters.push(exFighter);
      });
    }

    resolveObstacleCollisions(this.playerFighter, arena.obstacles, arena.width, arena.height, false);
    resolveObstacleCollisions(this.enemyFighter, arena.obstacles, arena.width, arena.height, false);

    this.camera.snapTo(
      (this.playerFighter.x + this.enemyFighter.x) * 0.5,
      (this.playerFighter.y + this.enemyFighter.y) * 0.5,
      this.canvas.width,
      this.canvas.height,
      arena.width,
      arena.height,
      1
    );

    const introBeats = (config.battleScenes || []).filter((b) => b.trigger === 'intro');
    if (introBeats.length > 0 && !this.fusionDanceActive) {
      this.letterboxProgress = 0.25;
      for (const b of introBeats) {
        this.playBattleCutscene(b, 'before');
      }
    } else if (
      !this.fusionDanceActive &&
      (config.enableIntroScene ||
        config.mode === 'story' ||
        config.mode === 'boss_rush' ||
        config.mode === 'tournament' ||
        Boolean(config.teamFormatLabel))
    ) {
      this.cutscenePhase = 'before';
      this.letterboxProgress = 0.2;
      this.battleIntroDuration = 2.55;
      this.battleIntroTimer = 2.55;
      this.battleIntroClashDone = false;
      soundEngine.playDash();
    } else if (config.titleLabel) {
      this.spawnFloatingText(arena.width * 0.5, arena.height * 0.44, config.titleLabel, '#FACC15');
    }
  }

  public start(): void {
    this.input.attach();
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (!this.paused) {
        this.elapsedTime += dt;
        this.update(dt);
      } else {
        this.updateVisualTransitions(dt);
      }
      this.render();
      this.input.endFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.detach();
  }

  public getExploreCoords(): { x: number; y: number } {
    return { x: Math.round(this.explorePlayer.x), y: Math.round(this.explorePlayer.y) };
  }

  public isCutsceneActive(): boolean {
    return Boolean(
      this.activeBattleScene ||
        this.battleIntroTimer > 0 ||
        this.postCombatAnimTimer > 0 ||
        this.battleSceneQueue.length > 0
    );
  }

  public playBattleCutscene(
    beat: BattleSceneBeat,
    phase: 'before' | 'during' | 'after' = 'during'
  ): void {
    if (this.triggeredBattleSceneIds.has(beat.id)) return;
    if (this.activeBattleScene) {
      this.battleSceneQueue.push({ beat, phase });
      return;
    }
    this.startBattleSceneBeat(beat, phase);
  }

  public skipBattleScene(): void {
    if (this.activeBattleScene) {
      if (this.activeBattleScene.stage === 'animating') {
        if (this.activeBattleScene.beat.animation === 'dash_clash') {
          this.restorePreClashPositions();
        }
        this.activeBattleScene.stage = 'dialogue';
        return;
      }
      this.finishActiveBattleSceneBeat();
      if (this.battleSceneQueue.length > 0) {
        const next = this.battleSceneQueue.shift()!;
        this.startBattleSceneBeat(next.beat, next.phase);
      } else if (this.cutscenePhase === 'after' && this.pendingCombatEndReport) {
        this.postCombatAnimTimer = 0;
        this.sceneFadeTarget = 1;
        this.sceneFadeSpeed = 4.6;
      } else {
        this.cutscenePhase = 'idle';
      }
      return;
    }
    if (this.battleIntroTimer > 0) {
      this.restorePreClashPositions();
      this.battleIntroTimer = 0;
      this.cutscenePhase = 'idle';
      return;
    }
    if (this.postCombatAnimTimer > 0) {
      this.postCombatAnimTimer = 0;
      this.sceneFadeTarget = 1;
      this.sceneFadeSpeed = 4.6;
    }
  }

  private isPlayerSide(f: CombatFighter): boolean {
    return f === this.playerFighter || this.allyFighters.includes(f);
  }

  private getLivingEnemies(): CombatFighter[] {
    const out: CombatFighter[] = [];
    if (this.enemyFighter && this.enemyFighter.hp > 0) out.push(this.enemyFighter);
    for (const ex of this.extraEnemyFighters) {
      if (ex.hp > 0) out.push(ex);
    }
    return out;
  }

  private getLivingHeroes(): CombatFighter[] {
    const out: CombatFighter[] = [];
    if (this.playerFighter && this.playerFighter.hp > 0) out.push(this.playerFighter);
    for (const al of this.allyFighters) {
      if (al.hp > 0) out.push(al);
    }
    return out;
  }

  private getNearestOpponent(from: CombatFighter, candidates: CombatFighter[]): CombatFighter | null {
    let best: CombatFighter | null = null;
    let bestDist = Infinity;
    for (const c of candidates) {
      if (c.hp <= 0) continue;
      const d = distance(from.x, from.y, c.x, c.y);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  private resolveCutsceneSpeaker(speakerId: string): CombatFighter | null {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    if (pf && speakerId === pf.id) return pf;
    if (ef && speakerId === ef.id) return ef;
    return (
      this.allyFighters.find((a) => a.id === speakerId) ||
      this.extraEnemyFighters.find((e) => e.id === speakerId) ||
      ef ||
      pf
    );
  }

  private restorePreClashPositions(): void {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    if (!pf || !ef || !this.combatConfig) return;
    const arena = REGIONS[this.combatConfig.arenaRegion];
    if (this.activeBattleScene) {
      pf.x = clamp(this.activeBattleScene.basePlayerX, 80, arena.width - 80);
      ef.x = clamp(this.activeBattleScene.baseEnemyX, 80, arena.width - 80);
      pf.facing = ef.x >= pf.x ? 1 : -1;
      ef.facing = pf.x >= ef.x ? 1 : -1;
      if (pf.hp > 0 && pf.state !== 'victory' && pf.state !== 'unconscious') pf.state = 'idle';
      if (ef.hp > 0 && ef.state !== 'victory' && ef.state !== 'knockdown') ef.state = 'idle';
    } else if (this.battleIntroTimer > 0) {
      const pRatio = this.combatConfig.arenaRegion === 'area_residencial' ? 0.27 : 0.34;
      const eRatio = this.combatConfig.arenaRegion === 'area_residencial' ? 0.52 : 0.66;
      pf.x = arena.width * pRatio;
      ef.x = arena.width * eRatio;
      pf.facing = 1;
      ef.facing = -1;
      pf.state = 'idle';
      ef.state = 'idle';
    }
  }

  private finishActiveBattleSceneBeat(): void {
    const active = this.activeBattleScene;
    if (!active) return;
    if (active.beat.animation === 'dash_clash') {
      this.restorePreClashPositions();
    } else {
      const sf = active.speakerFighter;
      if (sf && sf.hp > 0 && active.phase !== 'after') {
        sf.state = 'idle';
      }
    }
    this.activeBattleScene = null;
  }

  private startBattleSceneBeat(
    beat: BattleSceneBeat,
    phase: 'before' | 'during' | 'after'
  ): void {
    if (this.triggeredBattleSceneIds.has(beat.id)) return;
    this.triggeredBattleSceneIds.add(beat.id);
    this.cutscenePhase = phase;

    const anim = beat.animation;
    const animDur =
      anim === 'dash_clash' ||
      anim === 'aura_surge' ||
      anim === 'power_charge' ||
      anim === 'victory_pose'
        ? 1.75
        : 1.25;
    const wordCount = beat.line.trim().split(/\s+/).filter(Boolean).length;
    const autoReadSec = clamp(2.8 + wordCount * 0.28, 4.6, 8.5);
    const dlgDur = Math.max(autoReadSec, beat.durationSec ?? autoReadSec);
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    const speakerFighter = this.resolveCutsceneSpeaker(beat.speakerId);

    this.activeBattleScene = {
      beat,
      phase,
      stage: 'animating',
      animTimer: animDur,
      animDuration: animDur,
      dialogueTimer: dlgDur,
      dialogueDuration: dlgDur,
      speakerFighter,
      clashTriggered: false,
      pulseAccum: 0,
      basePlayerX: pf ? pf.x : 400,
      baseEnemyX: ef ? ef.x : 700,
    };

    if (speakerFighter && speakerFighter.hp > 0) {
      speakerFighter.expression = beat.expression;
    }
    if (anim === 'power_charge' && speakerFighter && speakerFighter.hp > 0) {
      speakerFighter.state = 'chargeKi';
      speakerFighter.stateTimer = 0;
    } else if (anim === 'aura_surge' && speakerFighter && speakerFighter.hp > 0) {
      speakerFighter.state = 'transform';
      speakerFighter.stateTimer = 0;
    } else if (anim === 'victory_pose' && pf) {
      if (this.combatConfig?.isDaburaFinalDuel && this.postCombatWon) {
        pf.state = 'unconscious';
      } else if (pf.hp > 0) {
        pf.state = 'victory';
      }
    }

    if (anim === 'aura_surge' || anim === 'dash_clash' || anim === 'power_charge') {
      this.cutInStripTimer = 1.05;
      this.cutInStripLabel = `${beat.speakerName.toUpperCase()} · ${beat.badge.toUpperCase()}`;
      this.cutInStripColor = speakerFighter ? this.getPlayerKiColor(speakerFighter) : '#FACC15';
    }

    if (beat.effect === 'power_burst' || anim === 'aura_surge') {
      soundEngine.playTransform(2);
      this.camera.triggerShake(10, 0.32);
      this.speedLinesTimer = Math.max(this.speedLinesTimer, 0.65);
      if (speakerFighter) {
        this.spawnShockwave(speakerFighter.x, speakerFighter.y - 16, '#FACC15', 145);
        this.spawnBurst(
          speakerFighter.x,
          speakerFighter.y - 16,
          this.getPlayerKiColor(speakerFighter),
          28
        );
      }
    } else if (beat.effect === 'clash' || anim === 'dash_clash') {
      soundEngine.playGuardBreak();
      this.camera.triggerShake(7, 0.25);
      if (speakerFighter) {
        this.spawnShockwave(speakerFighter.x, speakerFighter.y - 16, '#38BDF8', 110);
      }
    } else {
      soundEngine.playDash();
    }

    if (this.settings.cameraZoomEffects) {
      this.camera.triggerImpactZoom(1.18, 0.45);
    }
  }

  private triggerBattleSceneBeat(beat: BattleSceneBeat): void {
    const phase =
      beat.trigger === 'intro' ? 'before' : beat.trigger === 'outro' ? 'after' : 'during';
    this.playBattleCutscene(beat, phase);
  }

  private setMoveCallout(label: string): void {
    this.lastMoveLabel = label;
    this.lastMoveTimer = 1.4;
  }

  private update(dt: number): void {
    if (this.speedLinesTimer > 0) {
      this.speedLinesTimer = Math.max(0, this.speedLinesTimer - dt);
    }
    if (this.lastMoveTimer > 0) {
      this.lastMoveTimer = Math.max(0, this.lastMoveTimer - dt);
      if (this.lastMoveTimer === 0) this.lastMoveLabel = '';
    }

    if (this.bufferedAttackTimer > 0) {
      this.bufferedAttackTimer = Math.max(0, this.bufferedAttackTimer - dt);
      if (this.bufferedAttackTimer === 0) this.bufferedAttack = null;
    }

    if (this.impactFlashTimer > 0) {
      this.impactFlashTimer = Math.max(0, this.impactFlashTimer - dt);
    }

    for (const k of Object.keys(this.propCooldowns)) {
      if (this.propCooldowns[k] > 0) {
        this.propCooldowns[k] = Math.max(0, this.propCooldowns[k] - dt);
      }
    }
    if (this.npcInteractCooldown > 0) {
      this.npcInteractCooldown = Math.max(0, this.npcInteractCooldown - dt);
    }

    if (this.sceneMode === 'combat' || !this.activeInterior) {
      const weatherRegion =
        this.sceneMode === 'combat' && this.combatConfig
          ? REGIONS[this.combatConfig.arenaRegion]
          : this.currentRegion;
      const profile = this.getActiveWeatherProfile(weatherRegion.id);
      this.weather.update(
        dt,
        profile,
        this.canvas.width,
        this.canvas.height,
        this.getParticleQualityMultiplier()
      );
    }

    this.updateVisualTransitions(dt);

    const wantsLetterbox =
      this.sceneMode === 'combat' &&
      (this.battleIntroTimer > 0 ||
        Boolean(this.activeBattleScene) ||
        this.postCombatAnimTimer > 0);
    const lbTarget = wantsLetterbox ? 1 : 0;
    this.letterboxProgress += (lbTarget - this.letterboxProgress) * Math.min(1, dt * 8.5);
    if (Math.abs(this.letterboxProgress - lbTarget) < 0.004) {
      this.letterboxProgress = lbTarget;
    }

    if (this.sceneMode === 'exploration') {
      this.updateExploration(dt);
    } else {
      // Never swallow defensive dodge/block or attack inputs during hitstop frames!
      if (this.hitStopTimer > 0) {
        if (this.wasActionPressed('dash') || this.isActionDown('block')) {
          this.hitStopTimer = 0;
          this.updateCombat(dt);
        } else {
          if (this.wasActionPressed('punch')) {
            this.bufferedAttack = 'punch';
            this.bufferedAttackTimer = 0.18;
          } else if (this.wasActionPressed('kick')) {
            this.bufferedAttack = 'kick';
            this.bufferedAttackTimer = 0.18;
          }
          this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
          this.updateVisualEffectsOnly(dt * 0.35);
        }
      } else {
        this.updateCombat(dt);
      }
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.055) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private getActiveWeatherProfile(regionId: RegionId): WeatherProfile {
    const saga = getSagaFromProgress(
      this.progress?.storyChapterIndex ?? 0,
      this.progress?.storyFlags ?? []
    );
    return getRegionWeatherProfile(regionId, saga);
  }

  private initBabidiInfiltrationState(): void {
    this.infiltrationRuntime = {
      active: true,
      interiorId: BABIDI_SHIP_INFILTRATION.interiorId,
      alertState: 'oculto',
      suspicionMeter: 0,
      alarmCooldown: 0,
      alarmsTriggeredCount: 0,
      guardsDefeatedCount: 0,
      usedDisguiseBluff: false,
      secretPassagesUsed: 0,
      hackedTerminalIds: new Set<string>(),
      unlockedDoorIds: new Set<string>(),
      disabledCameraIds: new Set<string>(),
      guards: BABIDI_SHIP_INFILTRATION.guards.map((g) => ({
        def: g,
        x: g.waypoints[0].x,
        y: g.waypoints[0].y,
        facingRad: 0,
        waypointIdx: 1 % g.waypoints.length,
        pauseTimer: 0.4,
        suspicion: 0,
        defeated: false,
      })),
      pendingGuardCombatId: null,
    };
  }

  private enterInterior(interior: InteriorDef): void {
    this.activeInterior = interior;
    this.portalCooldown = 0.45;
    this.auraParticles.clear();
    this.explorePlayer.isFlying = false;
    this.explorePlayer.x = interior.spawnX;
    this.explorePlayer.y = interior.spawnY;
    this.explorePlayer.vx = 0;
    this.explorePlayer.vy = 0;
    if (interior.buildingId === BABIDI_SHIP_INFILTRATION.interiorId) {
      this.initBabidiInfiltrationState();
      soundEngine.setAmbientMood('stealth_tense', {
        ducked: this.paused || this.narrativeBlurActive,
        fadeSec: 0.65,
      });
    } else {
      this.infiltrationRuntime = null;
    }
    soundEngine.playDash();
    this.camera.snapTo(
      this.explorePlayer.x,
      this.explorePlayer.y,
      this.canvas.width,
      this.canvas.height,
      interior.width,
      interior.height,
      1
    );
  }

  private exitInterior(): void {
    const interior = this.activeInterior;
    if (!interior) return;
    this.activeInterior = null;
    this.infiltrationRuntime = null;
    this.resumeInteriorAfterCombat = null;
    this.portalCooldown = 0.45;
    this.auraParticles.clear();
    const obs = this.currentRegion.obstacles.find((o) => o.id === interior.buildingId);
    if (obs) {
      const door = getBuildingEntranceDoor(obs);
      this.explorePlayer.x = door.centerX;
      this.explorePlayer.y = obs.y + obs.h + this.explorePlayer.radius + 14;
    } else {
      this.explorePlayer.x = interior.entranceX;
      this.explorePlayer.y = interior.entranceY + 40;
    }
    this.explorePlayer.vx = 0;
    this.explorePlayer.vy = 0;
    resolveObstacleCollisions(
      this.explorePlayer,
      this.currentRegion.obstacles,
      this.currentRegion.width,
      this.currentRegion.height,
      false
    );
    soundEngine.playDash();
    soundEngine.setAmbientMood(
      resolveRegionAmbientMood(this.currentRegion.id, this.progress?.timeOfDay),
      { ducked: this.paused || this.narrativeBlurActive, fadeSec: 0.8 }
    );
    this.camera.snapTo(
      this.explorePlayer.x,
      this.explorePlayer.y,
      this.canvas.width,
      this.canvas.height,
      this.currentRegion.width,
      this.currentRegion.height,
      1
    );
  }

  private interactWithProp(prop: InteractivePropDef): void {
    const remaining = this.propCooldowns[prop.id] ?? 0;
    if (remaining > 0) {
      soundEngine.playMenuClick();
      this.secretWarningText = `${prop.label}: aguarde ${Math.ceil(remaining)}s para usar novamente.`;
      this.secretWarningTimer = 2.0;
      return;
    }

    this.propCooldowns[prop.id] = prop.cooldownSec ?? 18;
    const p = this.explorePlayer;

    if (prop.effect === 'open_shop') {
      soundEngine.playMenuClick();
      this.callbacks.onOpenShop();
      return;
    }

    if (prop.effect === 'open_tournament') {
      soundEngine.playMenuClick();
      this.callbacks.onInteractProp?.(prop);
      return;
    }

    if (prop.effect === 'minigame') {
      this.propCooldowns[prop.id] = 3;
      soundEngine.playMenuClick();
      this.callbacks.onInteractProp?.(prop);
      return;
    }

    if (prop.effect === 'heal_full') {
      p.hp = p.maxHp;
      p.ki = p.maxKi;
      soundEngine.playVictory();
      this.spawnBurst(p.x, p.y - 12, '#34D399', 16);
      this.spawnFloatingText(p.x, p.y - 62, 'Vida & Ki Restaurados!', '#34D399');
    } else if (prop.effect === 'heal_hp_ki') {
      const hpGain = prop.rewardHp ?? 95;
      const kiGain = prop.rewardKi ?? 70;
      p.hp = Math.min(p.maxHp, p.hp + hpGain);
      p.ki = Math.min(p.maxKi, p.ki + kiGain);
      soundEngine.playLevelUp();
      this.spawnBurst(p.x, p.y - 12, '#38BDF8', 12);
      this.spawnFloatingText(p.x, p.y - 62, `+${hpGain} HP · +${kiGain} Ki`, '#38BDF8');
    } else if (prop.effect === 'ki_boost') {
      const hpGain = prop.rewardHp ?? 0;
      const kiGain = prop.rewardKi ?? 130;
      p.hp = Math.min(p.maxHp, p.hp + hpGain);
      p.ki = Math.min(p.maxKi, p.ki + kiGain);
      soundEngine.playTransform(1);
      this.spawnBurst(p.x, p.y - 12, '#FACC15', 16);
      this.spawnFloatingText(p.x, p.y - 62, `+${kiGain} Ki!`, '#FACC15');
    } else if (prop.effect === 'punch_machine') {
      const eff = getEffectiveAttributes(
        this.progress.attributes,
        this.inventory,
        this.equipment,
        p.transformation,
        this.progress.unlockedSkills
      );
      const punchScore = Math.min(
        999,
        Math.round(92 + eff.forca * 4.4 + this.progress.level * 12 + Math.random() * 48)
      );
      soundEngine.playHit(true);
      this.camera.triggerShake(7, 0.2);
      this.spawnShockwave(prop.x, prop.y - 10, '#FACC15', 68);
      this.spawnBurst(prop.x, prop.y - 10, '#F97316', 14);
      this.spawnFloatingText(prop.x, prop.y - 54, `${punchScore} PTS!`, '#FACC15');
      this.callbacks.onInteractProp?.(prop, { punchScore });
      return;
    } else {
      soundEngine.playMenuClick();
      if (prop.rewardKi) {
        p.ki = Math.min(p.maxKi, p.ki + prop.rewardKi);
      }
      this.spawnFloatingText(p.x, p.y - 58, prop.label, '#FDE047');
    }

    this.callbacks.onInteractProp?.(prop);
  }

  private getLiveNpcPosition(npc: (typeof NPCS)[number]): { x: number; y: number; isMoving: boolean } {
    if (npc.interiorId) {
      return { x: npc.x, y: npc.y, isMoving: false };
    }
    const existing = this.npcWalkState[npc.id];
    if (existing) {
      return { x: existing.x, y: existing.y, isMoving: existing.isMoving };
    }
    const routine = getNpcRoutineState(npc, this.progress?.timeOfDay ?? 'tarde');
    return { x: routine.x, y: routine.y, isMoving: false };
  }

  private updateOutdoorNpcs(dt: number): void {
    const p = this.explorePlayer;
    const timeOfDay = this.progress?.timeOfDay ?? 'tarde';
    for (const npc of NPCS) {
      if (npc.interiorId || npc.regionId !== this.currentRegion.id) continue;
      const routine = getNpcRoutineState(npc, timeOfDay);
      if (!this.npcWalkState[npc.id]) {
        const idxSeed = npc.id.length * 1.13 + npc.x * 0.01;
        this.npcWalkState[npc.id] = {
          homeX: routine.x,
          homeY: routine.y,
          x: routine.x,
          y: routine.y,
          angle: idxSeed,
          speed: npc.shopNpc ? 0 : 0.45 + (npc.id.length % 3) * 0.14,
          isMoving: false,
        };
      }
      const st = this.npcWalkState[npc.id];
      st.homeX += (routine.x - st.homeX) * Math.min(1, dt * 1.5);
      st.homeY += (routine.y - st.homeY) * Math.min(1, dt * 1.5);
      const distPlayer = distance(p.x, p.y, st.x, st.y);
      if (npc.shopNpc || distPlayer < 95) {
        st.isMoving = false;
        continue;
      }
      st.angle += dt * st.speed;
      const roamR = routine.patrolRadius;
      const nextX = st.homeX + Math.cos(st.angle) * roamR;
      const nextY = st.homeY + Math.sin(st.angle * 0.85) * (roamR * 0.65);
      st.isMoving = Math.hypot(nextX - st.x, nextY - st.y) > 0.03;
      st.x = nextX;
      st.y = nextY;
    }
  }

  private updateExploration(dt: number): void {
    const p = this.explorePlayer;
    const eff = getEffectiveAttributes(
      this.progress.attributes,
      this.inventory,
      this.equipment,
      p.transformation,
      this.progress.unlockedSkills
    );
    const secretKept = !this.progress.storyFlags.includes('secret_revealed');
    const interior = this.activeInterior;

    if (this.input.wasPressed('KeyK')) {
      this.toggleKiSuppression();
    }
    if (this.input.wasPressed('KeyR')) {
      this.triggerKiSensePulse();
    }
    if (this.kiSensePulseTimer > 0) {
      this.kiSensePulseTimer = Math.max(0, this.kiSensePulseTimer - dt);
      this.kiSensePulseRadius = (this.kiSensePulseRadius + dt * 520) % 920;
    }

    if (!interior) {
      this.updateOutdoorNpcs(dt);
    }

    // Very slow passive HP regeneration during exploration
    if (p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + dt * 2.2);
    }

    if (this.wasActionPressed('fly')) {
      if (interior) {
        this.secretWarningText = 'Felipe não voa dentro de ambientes internos.';
        this.secretWarningTimer = 2.0;
        soundEngine.playMenuClick();
      } else if (secretKept && (this.currentRegion.id === 'escola_estrela_laranja' || this.currentRegion.id === 'cidade_satan')) {
        this.secretWarningText = 'Felipe contém o voo em público para manter seu segredo! (+Suspeita)';
        this.secretWarningTimer = 2.8;
        this.callbacks.onSuspicionChange?.(8, 'Tentativa de voo em público');
        soundEngine.playMenuClick();
      } else {
        p.isFlying = !p.isFlying;
        soundEngine.playDash();
      }
    }
    if (interior) {
      p.isFlying = false;
    }

    if (this.wasActionPressed('transform')) {
      if (this.progress.unlockedTransformations.length <= 1) {
        this.secretWarningText = `Transformações bloqueadas: avance no Modo História (Ep. ${TRANSFORMATIONS.ssj.unlockEpisodeNumber ?? 27}) para despertar o Super Saiyajin!`;
        this.secretWarningTimer = 2.8;
        soundEngine.playMenuClick();
      } else {
        const next = getNextUnlockedTransformation(p.transformation, this.progress.unlockedTransformations);
        if (next !== p.transformation) {
          if (
            next !== 'base' &&
            secretKept &&
            (this.currentRegion.id === 'escola_estrela_laranja' || this.currentRegion.id === 'cidade_satan')
          ) {
            this.secretWarningText = 'Felipe contém sua aura Saiyajin em público para manter seu segredo! (+Suspeita)';
            this.secretWarningTimer = 2.8;
            this.callbacks.onSuspicionChange?.(10, 'Oscilação de aura Saiyajin na escola/cidade');
            soundEngine.playMenuClick();
          } else {
            const def = TRANSFORMATIONS[next];
            const nextMastery = this.getPlayerFormMastery('felipe', next);
            const requiredKi = this.getEffectiveTransformActivationKi('felipe', next);
            if (next === 'base' || p.ki >= requiredKi) {
              if (next !== 'base') {
                this.beginTransformationSequence(
                  next,
                  true,
                  p.x,
                  p.y,
                  p.isFlying,
                  nextMastery.transformSpeedMult,
                  nextMastery.hasSpecialAnimation
                );
              } else {
                p.transformation = 'base';
                soundEngine.playMenuClick();
                this.spawnShockwave(p.x, p.y - 16, '#94A3B8', 75);
              }
            } else {
              this.secretWarningText = `Ki insuficiente para ${def.shortName} (${requiredKi} Ki)`;
              this.secretWarningTimer = 2.0;
            }
          }
        }
      }
    }

    if (this.secretWarningTimer > 0) {
      this.secretWarningTimer = Math.max(0, this.secretWarningTimer - dt);
      if (this.secretWarningTimer === 0) this.secretWarningText = '';
    }

    if (this.transformAnimTimer > 0 && this.transformInExplore) {
      p.vx = 0;
      p.vy = 0;
      p.state = 'transform';
      p.stateTimer += dt;
      this.advanceTransformationSequence(dt, p.x, p.y, p.isFlying, () => {
        p.transformation = this.transformTargetId;
      });
      this.auraParticles.update(dt);
      this.updateVisualEffectsOnly(dt);
      const targetW = interior ? interior.width : this.currentRegion.width;
      const targetH = interior ? interior.height : this.currentRegion.height;
      this.camera.updateCutsceneFocus(
        p.x,
        p.y - 16,
        1.26,
        this.canvas.width,
        this.canvas.height,
        targetW,
        targetH,
        this.settings.cameraZoomEffects,
        dt
      );
      if (this.transformAnimTimer <= 0) {
        p.state = 'idle';
      }
      return;
    }

    if (this.isTransitioningScene()) {
      p.vx = 0;
      p.vy = 0;
      p.state = 'idle';
      p.stateTimer += dt;
      this.auraParticles.update(dt);
      this.updateVisualEffectsOnly(dt);
      const targetW = interior ? interior.width : this.currentRegion.width;
      const targetH = interior ? interior.height : this.currentRegion.height;
      this.camera.updateExploration(p.x, p.y, this.canvas.width, this.canvas.height, targetW, targetH, dt);
      return;
    }

    let mx = 0;
    let my = 0;
    if (this.isActionDown('moveLeft')) mx -= 1;
    if (this.isActionDown('moveRight')) mx += 1;
    if (this.isActionDown('moveUp')) my -= 1;
    if (this.isActionDown('moveDown')) my += 1;
    const joy = this.input.getVirtualVector();
    const joyMag = Math.hypot(joy.x, joy.y);
    if (joyMag > 0.14) {
      mx += joy.x;
      my += joy.y;
    }

    const len = Math.hypot(mx, my);
    if (len > 0) {
      if (len > 1 || joyMag <= 0.14) {
        mx /= len;
        my /= len;
      }
      if (Math.abs(mx) > 0.08) p.facing = mx > 0 ? 1 : -1;
    }

    const chargingKiExplore = this.isActionDown('chargeKi');
    const isRunning = this.input.isAnyDown(['ShiftLeft', 'ShiftRight']) || joyMag > 0.82 || p.isFlying;
    const baseSpeed = 208 + eff.velocidade * 4.2;
    const speed = chargingKiExplore
      ? baseSpeed * 0.45
      : baseSpeed * (p.isFlying ? 1.5 : isRunning ? 1.32 : 1.0);

    p.vx = mx * speed;
    p.vy = my * speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.state = chargingKiExplore
      ? 'chargeKi'
      : len === 0
      ? 'idle'
      : p.isFlying
      ? 'fly'
      : isRunning
      ? 'run'
      : 'walk';
    p.stateTimer += dt;

    if (chargingKiExplore) {
      p.ki = Math.min(p.maxKi, p.ki + dt * 28);
    } else if (p.transformation !== 'base') {
      const formMods = this.getPlayerFormMastery('felipe', p.transformation);
      const trDrain =
        TRANSFORMATIONS[p.transformation].kiDrainPerSec * formMods.kiDrainMult * 0.25 +
        (p.isFlying ? 1.0 : 0);
      p.ki = Math.max(0, p.ki - trDrain * dt);
      if (p.ki <= 0.5) {
        p.transformation = 'base';
        soundEngine.playMenuClick();
      }
    } else {
      p.ki = Math.min(p.maxKi, p.ki + dt * (p.isFlying ? -1.2 : 6));
    }
    if (p.ki <= 0 && p.isFlying) {
      p.ki = 0;
      p.isFlying = false;
    }

    // Emit and advance dynamic Ki aura particles in exploration
    this.auraParticles.emitForCharacter(
      'explore_player',
      {
        x: p.x,
        y: p.y,
        isFlying: p.isFlying,
        transformation: p.transformation,
        baseKiColor: this.customization.kiEffectColor,
        auraStyle: this.customization.auraStyle,
        isCharging: chargingKiExplore,
        isBurstState: false,
      },
      dt,
      this.getParticleQualityMultiplier()
    );
    this.auraParticles.update(dt);
    this.updateVisualEffectsOnly(dt);

    if (this.portalCooldown > 0) {
      this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    }

    // INTERIOR EXPLORATION LOOP
    if (interior) {
      const isBabidiShip =
        interior.buildingId === BABIDI_SHIP_INFILTRATION.interiorId &&
        Boolean(this.infiltrationRuntime);

      const lockedDoorObstacles: ObstacleRect[] = isBabidiShip && this.infiltrationRuntime
        ? BABIDI_SHIP_INFILTRATION.doors
            .filter((d) => !this.infiltrationRuntime!.unlockedDoorIds.has(d.id))
            .map((d) => d.rect)
        : [];
      const combinedObstacles: ObstacleRect[] = [...interior.obstacles, ...lockedDoorObstacles];

      resolveObstacleCollisions(
        p,
        combinedObstacles,
        interior.width,
        interior.height,
        false
      );

      if (isBabidiShip) {
        const triggeredCombat = this.updateBabidiInfiltration(
          dt,
          combinedObstacles,
          chargingKiExplore
        );
        if (triggeredCombat) return;
      }

      if (this.portalCooldown <= 0 && circleIntersectsRect(p.x, p.y, p.radius, interior.exitRect)) {
        this.exitInterior();
        return;
      }

      if (this.wasActionPressed('interactThrow')) {
        if (isBabidiShip && this.tryInteractBabidiShip()) {
          return;
        }

        const indoorNpc = NPCS.find(
          (n) => n.interiorId === interior.buildingId && distance(p.x, p.y, n.x, n.y) < 74
        );
        if (indoorNpc && this.npcInteractCooldown <= 0) {
          this.npcInteractCooldown = 0.4;
          soundEngine.playMenuClick();
          if (indoorNpc.shopNpc) {
            this.callbacks.onOpenShop();
          } else {
            this.callbacks.onInteractNpc(indoorNpc.id);
          }
          return;
        }

        const indoorProp = interior.props.find(
          (pr) => distance(p.x, p.y, pr.x, pr.y) < pr.radius
        );
        if (indoorProp) {
          this.interactWithProp(indoorProp);
          return;
        }

        const exitCenterX = interior.exitRect.x + interior.exitRect.w * 0.5;
        const exitCenterY = interior.exitRect.y + interior.exitRect.h * 0.5;
        if (distance(p.x, p.y, exitCenterX, exitCenterY) < 72) {
          this.exitInterior();
          return;
        }
      }

      this.camera.updateExploration(
        p.x,
        p.y,
        this.canvas.width,
        this.canvas.height,
        interior.width,
        interior.height,
        dt
      );
      return;
    }

    // OUTDOOR EXPLORATION LOOP
    resolveObstacleCollisions(
      p,
      this.currentRegion.obstacles,
      this.currentRegion.width,
      this.currentRegion.height,
      p.isFlying
    );

    if (this.portalCooldown <= 0) {
      for (const portal of this.currentRegion.portals) {
        if (circleIntersectsRect(p.x, p.y, p.radius + 4, portal)) {
          if (portal.requiredStoryFlag && !this.progress.storyFlags.includes(portal.requiredStoryFlag)) {
            this.secretWarningText = 'Área bloqueada: avance mais no Modo História.';
            this.secretWarningTimer = 2.0;
          } else {
            this.callbacks.onPortalEnter(portal);
            return;
          }
        }
      }
    }

    for (const col of this.currentRegion.collectibles) {
      if (this.progress.collectedSpotIds.includes(col.id)) continue;
      if (distance(p.x, p.y, col.x, col.y) < 40) {
        soundEngine.playVictory();
        this.callbacks.onCollectItem(col.id, col.itemId, col.quantity, col.zeni ?? 0);
      }
    }

    for (const fe of this.fieldEnemies) {
      if (!fe.alive) {
        fe.respawnTimer -= dt;
        if (fe.respawnTimer <= 0) fe.alive = true;
        continue;
      }
      fe.angle += dt * 1.1;
      fe.x = fe.homeX + Math.cos(fe.angle) * fe.patrolRadius * 0.6;
      fe.y = fe.homeY + Math.sin(fe.angle * 0.8) * fe.patrolRadius * 0.45;
      if (distance(p.x, p.y, fe.x, fe.y) < 38) {
        fe.alive = false;
        fe.respawnTimer = 28;
        this.callbacks.onEngageFieldEnemy(fe.spawnId, fe.characterId, fe.level);
        return;
      }
    }

    if (this.wasActionPressed('interactThrow')) {
      const nearbyNpc = NPCS.find((n) => {
        if (n.interiorId || n.regionId !== this.currentRegion.id) return false;
        const pos = this.getLiveNpcPosition(n);
        return distance(p.x, p.y, pos.x, pos.y) < 74;
      });
      if (nearbyNpc && this.npcInteractCooldown <= 0) {
        this.npcInteractCooldown = 0.4;
        soundEngine.playMenuClick();
        if (nearbyNpc.shopNpc) {
          this.callbacks.onOpenShop();
        } else {
          this.callbacks.onInteractNpc(nearbyNpc.id);
        }
        return;
      }

      const nearbyProp = OUTDOOR_PROPS.find(
        (pr) => pr.regionId === this.currentRegion.id && distance(p.x, p.y, pr.x, pr.y) < pr.radius
      );
      if (nearbyProp) {
        this.interactWithProp(nearbyProp);
        return;
      }

      const nearbyBuilding = this.currentRegion.obstacles.find((obs) => {
        if (!INTERIORS[obs.id]) return false;
        const door = getBuildingEntranceDoor(obs);
        return distance(p.x, p.y, door.centerX, door.centerY) < 64;
      });
      if (nearbyBuilding && INTERIORS[nearbyBuilding.id]) {
        this.enterInterior(INTERIORS[nearbyBuilding.id]);
        return;
      }

      const nearbyTrain = this.currentRegion.trainingSpots.find(
        (t) => distance(p.x, p.y, t.x, t.y) < 74
      );
      if (nearbyTrain) {
        soundEngine.playMenuClick();
        this.callbacks.onStartTrainingSpot(nearbyTrain.focus);
        return;
      }

      const storyTarget = this.resolveStoryGuideTarget(this.currentRegion);
      if (storyTarget && !storyTarget.isPortal && storyTarget.dist < 68) {
        soundEngine.playMenuClick();
        this.callbacks.onTriggerStoryBeacon?.();
        return;
      }
    }

    this.camera.updateExploration(
      p.x,
      p.y,
      this.canvas.width,
      this.canvas.height,
      this.currentRegion.width,
      this.currentRegion.height,
      dt
    );
  }

  private updateCombat(dt: number): void {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    const cfg = this.combatConfig;
    if (!pf || !ef || !cfg) return;

    const arena = REGIONS[cfg.arenaRegion];
    const allCombatants = [pf, ...this.allyFighters, ef, ...this.extraEnemyFighters];
    for (const f of allCombatants) {
      this.updateFighterTimers(f, dt);
    }

    // Check if post-combat fade curtain finished and dispatch pending report once
    if (this.pendingCombatEndReport && !this.pendingCombatEndSent) {
      if (
        !this.activeBattleScene &&
        this.battleSceneQueue.length === 0 &&
        this.postCombatAnimTimer <= 0 &&
        this.sceneFadeTarget === 1 &&
        this.sceneFadeAlpha >= 0.96
      ) {
        this.pendingCombatEndSent = true;
        const finalReport = this.pendingCombatEndReport;
        this.pendingCombatEndReport = null;
        this.callbacks.onCombatEnd(finalReport);
        return;
      }
    }

    if (this.fusionDanceActive && !this.combatEnded) {
      this.combatTimer += dt;
      if (cfg.challenge?.timeLimitSec && this.combatTimer >= cfg.challenge.timeLimitSec && !this.combatEnded) {
        this.finishCombat(false, `Tempo limite de ${cfg.challenge.timeLimitSec}s esgotado!`);
        return;
      }
      this.updateFusionDanceMiniGame(dt, pf, ef, cfg);
      this.emitCombatAuraParticles(pf, ef, dt);
      this.updateFusionSyncState(dt, pf, ef, cfg);
      this.updateVisualEffectsOnly(dt);
      this.camera.updateCombat(
        pf.x,
        pf.y,
        ef.x,
        ef.y,
        this.canvas.width,
        this.canvas.height,
        arena.width,
        arena.height,
        this.settings.cameraZoomEffects,
        dt
      );
      return;
    }

    // Intro battle banner or queued cutscene beats (before / during / after combat)
    const skipInputPressed =
      this.wasActionPressed('punch') ||
      this.wasActionPressed('kick') ||
      this.wasActionPressed('dash') ||
      this.wasActionPressed('interactThrow');

    if (this.activeBattleScene) {
      const active = this.activeBattleScene;
      active.pulseAccum += dt;
      const anim = active.beat.animation || (active.phase === 'before' ? 'focus_pan' : undefined);
      const sf = active.speakerFighter || pf;

      if (active.stage === 'animating') {
        active.animTimer -= dt;
        const progress = clamp(1 - active.animTimer / Math.max(0.1, active.animDuration), 0, 1);

        if (anim === 'dash_clash') {
          const midX = (active.basePlayerX + active.baseEnemyX) * 0.5;
          if (progress < 0.45) {
            const rush = progress / 0.45;
            pf.state = 'dash';
            ef.state = 'dash';
            pf.x = active.basePlayerX + (midX - 36 - active.basePlayerX) * rush;
            ef.x = active.baseEnemyX + (midX + 36 - active.baseEnemyX) * rush;
            if (Math.random() < 0.45) {
              this.spawnAfterimage(pf.x, pf.y, pf.facing, this.getPlayerKiColor(pf), pf.isFlying);
              this.spawnAfterimage(ef.x, ef.y, ef.facing, ef.char.auraColor, ef.isFlying);
            }
          } else {
            if (!active.clashTriggered) {
              active.clashTriggered = true;
              soundEngine.playGuardBreak();
              this.camera.triggerShake(13, 0.34);
              this.impactFlashTimer = 0.1;
              this.impactFlashColor = '#F8FAFC';
              this.spawnShockwave(midX, pf.y - 16, '#FACC15', 145);
              this.spawnImpactSparks(midX, pf.y - 16, '#38BDF8', 22, 1, 1.3);
            }
            const rebound = clamp((progress - 0.45) / 0.55, 0, 1);
            pf.state = 'idle';
            ef.state = 'idle';
            pf.x = midX - 36 + (active.basePlayerX - (midX - 36)) * rebound;
            ef.x = midX + 36 + (active.baseEnemyX - (midX + 36)) * rebound;
          }
        } else if (anim === 'power_charge' || anim === 'aura_surge') {
          if (sf && sf.hp > 0) {
            sf.state = anim === 'aura_surge' ? 'transform' : 'chargeKi';
            if (active.pulseAccum >= 0.22) {
              active.pulseAccum = 0;
              this.spawnShockwave(sf.x, sf.y - 14, this.getPlayerKiColor(sf), 95);
              this.spawnBurst(sf.x, sf.y - 14, '#FACC15', 10);
            }
          }
        } else if (anim === 'victory_pose' && sf) {
          if (active.pulseAccum >= 0.28) {
            active.pulseAccum = 0;
            this.spawnBurst(sf.x, sf.y - 20, '#FACC15', 12);
          }
        }

        if (
          active.animTimer <= 0 ||
          (skipInputPressed && active.animDuration - active.animTimer > 0.45)
        ) {
          if (anim === 'dash_clash') {
            this.restorePreClashPositions();
          }
          active.stage = 'dialogue';
        }
      } else {
        active.dialogueTimer -= dt;
        if (
          active.dialogueTimer <= 0 ||
          (skipInputPressed && active.dialogueDuration - active.dialogueTimer > 0.45)
        ) {
          this.finishActiveBattleSceneBeat();
          if (this.battleSceneQueue.length > 0) {
            const next = this.battleSceneQueue.shift()!;
            this.startBattleSceneBeat(next.beat, next.phase);
          } else if (this.cutscenePhase === 'after' && this.pendingCombatEndReport) {
            this.sceneFadeTarget = 1;
            this.sceneFadeSpeed = 2.6;
            this.sceneBlurTarget = 9.5;
            this.sceneBlurSpeed = 14;
          } else {
            this.cutscenePhase = 'idle';
          }
          return;
        }
      }

      // Compute smooth camera target for cutscene
      let focusX = (pf.x + ef.x) * 0.5;
      let focusY = (pf.y + ef.y) * 0.5;
      let desiredZoom = 1.08;
      const focusTarget = active.beat.cameraFocus || 'speaker';
      if (focusTarget === 'player') {
        focusX = pf.x;
        focusY = pf.y - 10;
        desiredZoom = 1.22;
      } else if (focusTarget === 'enemy') {
        focusX = ef.x;
        focusY = ef.y - 10;
        desiredZoom = 1.22;
      } else if (focusTarget === 'speaker' && sf) {
        focusX = sf.x;
        focusY = sf.y - 10;
        desiredZoom = 1.24;
      }

      this.emitCombatAuraParticles(pf, ef, dt);
      this.updateVisualEffectsOnly(dt);
      this.camera.updateCutsceneFocus(
        focusX,
        focusY,
        desiredZoom,
        this.canvas.width,
        this.canvas.height,
        arena.width,
        arena.height,
        this.settings.cameraZoomEffects,
        dt
      );
      return;
    }

    if (this.battleIntroTimer > 0) {
      this.battleIntroTimer = Math.max(0, this.battleIntroTimer - dt);
      const introProgress = clamp(
        1 - this.battleIntroTimer / Math.max(0.1, this.battleIntroDuration),
        0,
        1
      );
      const pRatio = cfg.arenaRegion === 'area_residencial' ? 0.27 : 0.34;
      const eRatio = cfg.arenaRegion === 'area_residencial' ? 0.52 : 0.66;
      const pHome = arena.width * pRatio;
      const eHome = arena.width * eRatio;
      const midX = (pHome + eHome) * 0.5;

      // Smooth VS clash micro-animation before fight starts
      if (introProgress < 0.36) {
        const dashT = introProgress / 0.36;
        pf.state = 'dash';
        ef.state = 'dash';
        pf.x = pHome + (midX - 52 - pHome) * dashT * 0.55;
        ef.x = eHome + (midX + 52 - eHome) * dashT * 0.55;
      } else {
        if (!this.battleIntroClashDone) {
          this.battleIntroClashDone = true;
          this.spawnShockwave(midX, pf.y - 16, '#FACC15', 110);
          this.spawnImpactSparks(midX, pf.y - 16, '#38BDF8', 16, 1, 1.1);
          this.camera.triggerShake(6, 0.2);
        }
        const settleT = clamp((introProgress - 0.36) / 0.64, 0, 1);
        pf.state = 'idle';
        ef.state = 'idle';
        const pMid = pHome + (midX - 52 - pHome) * 0.55;
        const eMid = eHome + (midX + 52 - eHome) * 0.55;
        pf.x = pMid + (pHome - pMid) * settleT;
        ef.x = eMid + (eHome - eMid) * settleT;
      }

      if (skipInputPressed && this.battleIntroTimer < this.battleIntroDuration - 0.35) {
        this.restorePreClashPositions();
        this.battleIntroTimer = 0;
        this.cutscenePhase = 'idle';
      } else if (this.battleIntroTimer === 0) {
        this.restorePreClashPositions();
        this.cutscenePhase = 'idle';
      }

      this.emitCombatAuraParticles(pf, ef, dt);
      this.updateVisualEffectsOnly(dt);
      this.camera.updateCutsceneFocus(
        (pf.x + ef.x) * 0.5,
        (pf.y + ef.y) * 0.5,
        1.12,
        this.canvas.width,
        this.canvas.height,
        arena.width,
        arena.height,
        this.settings.cameraZoomEffects,
        dt
      );
      return;
    }

    // Purely visual post-combat cutscene choreography (when no explicit outro dialogue beat)
    if (this.postCombatAnimTimer > 0) {
      this.postCombatAnimTimer = Math.max(0, this.postCombatAnimTimer - dt);
      const focusTarget = this.postCombatWon ? pf : this.getLivingEnemies()[0] || ef;
      if (this.postCombatWon && Math.random() < 0.25) {
        this.spawnBurst(focusTarget.x, focusTarget.y - 22, '#FACC15', 4);
      }
      if (skipInputPressed && this.postCombatAnimTimer < this.postCombatAnimDuration - 0.25) {
        this.postCombatAnimTimer = 0;
      }
      if (this.postCombatAnimTimer === 0 && this.pendingCombatEndReport) {
        this.sceneFadeTarget = 1;
        this.sceneFadeSpeed = 1.7;
        this.sceneBlurTarget = 9.5;
        this.sceneBlurSpeed = 14;
      }
      this.emitCombatAuraParticles(pf, ef, dt);
      this.updateVisualEffectsOnly(dt);
      this.camera.updateCutsceneFocus(
        focusTarget.x,
        focusTarget.y - 12,
        1.24,
        this.canvas.width,
        this.canvas.height,
        arena.width,
        arena.height,
        this.settings.cameraZoomEffects,
        dt
      );
      return;
    }

    // Epic Player Transformation Sequence in Combat
    if (this.transformAnimTimer > 0 && !this.transformInExplore) {
      pf.vx = 0;
      pf.vy = 0;
      pf.state = 'transform';
      pf.invulnTimer = 0.55;
      const elapsed = this.transformAnimDuration - this.transformAnimTimer;
      this.advanceTransformationSequence(dt, pf.x, pf.y, pf.isFlying, () => {
        pf.transformation = this.transformTargetId;
        this.onCombatTransformationApplied(cfg, pf, this.transformTargetId);
      });
      if (skipInputPressed && elapsed > 0.45) {
        if (!this.transformApplied) {
          this.transformApplied = true;
          pf.transformation = this.transformTargetId;
          this.onCombatTransformationApplied(cfg, pf, this.transformTargetId);
        }
        this.transformAnimTimer = 0;
      }
      if (this.transformAnimTimer <= 0) {
        pf.state = pf.isFlying ? 'fly' : 'idle';
      }
      this.emitCombatAuraParticles(pf, ef, dt);
      this.updateVisualEffectsOnly(dt);
      this.camera.updateCutsceneFocus(
        pf.x,
        pf.y - 18,
        1.28,
        this.canvas.width,
        this.canvas.height,
        arena.width,
        arena.height,
        this.settings.cameraZoomEffects,
        dt
      );
      return;
    }

    if (this.teamAssistCooldown > 0) {
      this.teamAssistCooldown = Math.max(0, this.teamAssistCooldown - dt);
    }
    if (this.playerRegenCooldown > 0) {
      this.playerRegenCooldown = Math.max(0, this.playerRegenCooldown - dt);
    }
    if (this.cutInStripTimer > 0) {
      this.cutInStripTimer = Math.max(0, this.cutInStripTimer - dt);
    }

    if (!this.combatEnded && this.beamStruggle?.active) {
      if (
        this.wasActionPressed('punch') ||
        this.wasActionPressed('kiBlast') ||
        this.wasActionPressed('interactThrow')
      ) {
        this.tapBeamStruggle();
      }
      const res = advanceBeamStruggle(this.beamStruggle, 0.34, 0.58, dt);
      const clashX = pf.x + (ef.x - pf.x) * clamp(0.5 + this.beamStruggle.balance * 0.38, 0.12, 0.88);
      const clashY = (pf.y + ef.y) * 0.5 - 16;
      if (Math.random() < 0.55) {
        this.spawnImpactSparks(
          clashX,
          clashY,
          this.beamStruggle.balance >= 0 ? this.beamStruggle.playerColor : this.beamStruggle.enemyColor,
          3,
          this.beamStruggle.balance >= 0 ? 1 : -1,
          1.1
        );
      }
      if (res.finished) {
        const wonClash = res.winner === 'player';
        const loser = wonClash ? ef : pf;
        const winner = wonClash ? pf : ef;
        const dmg = wonClash
          ? this.beamStruggle.playerDamageBase * 1.38
          : this.beamStruggle.enemyDamageBase * 1.15;
        const winColor = wonClash ? this.beamStruggle.playerColor : this.beamStruggle.enemyColor;
        this.beamStruggle = null;
        this.hitStopTimer = 0.09;
        this.impactFlashTimer = 0.12;
        this.impactFlashColor = '#FFFFFF';
        this.speedLinesTimer = 0.55;
        soundEngine.playGuardBreak();
        this.camera.triggerShake(15, 0.36);
        this.arenaCraters.push({ x: loser.x, y: loser.y + 10, radius: 52, alpha: 0.72 });
        if (this.arenaCraters.length > 8) this.arenaCraters.shift();
        this.spawnShockwave(loser.x, loser.y - 14, winColor, 165);
        this.spawnBurst(loser.x, loser.y - 14, winColor, 26);
        this.spawnFloatingText(
          loser.x,
          loser.y - 80,
          wonClash ? 'Choque Vencido!' : 'Superado no Choque!',
          winColor
        );
        this.applyDamage(winner, loser, dmg, true, winColor);
      }
      this.emitCombatAuraParticles(pf, ef, dt);
      this.updateVisualEffectsOnly(dt);
      this.camera.updateCutsceneFocus(
        (pf.x + ef.x) * 0.5,
        (pf.y + ef.y) * 0.5 - 14,
        1.14,
        this.canvas.width,
        this.canvas.height,
        arena.width,
        arena.height,
        this.settings.cameraZoomEffects,
        dt
      );
      return;
    }

    if (!this.combatEnded) {
      this.combatTimer += dt;
      if (this.input.wasPressed('KeyG')) {
        this.triggerTeamAssistFromHud();
      }
      if (this.input.wasPressed('KeyH')) {
        this.triggerPlayerRegenerate();
      }
      if (cfg.challenge?.timeLimitSec && this.combatTimer >= cfg.challenge.timeLimitSec) {
        this.finishCombat(false, `Tempo limite de ${cfg.challenge.timeLimitSec}s esgotado!`);
        return;
      }
      if (
        cfg.combatObjective === 'survive_time' &&
        this.combatTimer >= (cfg.objectiveTargetSec ?? 25)
      ) {
        this.spawnFloatingText(pf.x, pf.y - 84, 'TEMPO CUMPRIDO!', '#34D399');
        this.finishCombat(true);
        return;
      }
      if (
        cfg.combatObjective === 'protect_ally' &&
        this.allyFighters.length > 0 &&
        this.allyFighters.every((a) => a.hp <= 0)
      ) {
        this.finishCombat(false, 'Seu aliado caiu em combate!');
        return;
      }
    }

    // Evaluate HP-threshold mid-battle cutscene triggers ('during' phase)
    if (!this.combatEnded && cfg.battleScenes && ef.hp > 0) {
      const hpRatio = ef.hp / Math.max(1, ef.maxHp);
      for (const beat of cfg.battleScenes) {
        if (
          beat.trigger === 'hp_threshold' &&
          !this.triggeredBattleSceneIds.has(beat.id) &&
          hpRatio <= (beat.hpRatio ?? 0.5)
        ) {
          this.playBattleCutscene(beat, 'during');
          return;
        }
      }
    }

    const livingEnemies = this.getLivingEnemies();
    const livingHeroes = this.getLivingHeroes();
    const primaryTargetEnemy = this.getNearestOpponent(pf, livingEnemies) || ef;

    if (!this.combatEnded) {
      this.handlePlayerCombatInput(pf, primaryTargetEnemy, cfg, dt);
      if (pf.id === 'felipe' && pf.hp > 0) {
        const masteryRate = cfg.mode === 'training' ? 7.5 : 3.5;
        this.addCombatTransformationMasteryFraction(pf.transformation, masteryRate * dt);
      }
      for (const ally of this.allyFighters) {
        if (ally.hp <= 0) continue;
        const t = this.getNearestOpponent(ally, livingEnemies);
        if (t) this.handleEnemyAI(ally, t, cfg, dt, true);
      }
      for (const enemy of livingEnemies) {
        const t = this.getNearestOpponent(enemy, livingHeroes);
        if (t) this.handleEnemyAI(enemy, t, cfg, dt, false);
      }
    }

    for (const f of allCombatants) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= Math.pow(0.06, dt);
      f.vy *= Math.pow(0.06, dt);
      resolveObstacleCollisions(f, arena.obstacles, arena.width, arena.height, f.isFlying);
    }

    // Emit multi-ghost afterimage trail during player dash/teleport frames
    if (pf.state === 'dash') {
      this.dashTrailTimer -= dt;
      if (this.dashTrailTimer <= 0) {
        this.dashTrailTimer = 0.04;
        this.spawnAfterimage(pf.x, pf.y, pf.facing, this.getPlayerKiColor(pf), pf.isFlying);
      }
    } else {
      this.dashTrailTimer = 0;
    }

    if (!this.combatEnded) {
      for (const hero of livingHeroes) {
        for (const enemy of livingEnemies) {
          this.processActiveStrike(hero, enemy, cfg);
        }
      }
      for (const enemy of livingEnemies) {
        for (const hero of livingHeroes) {
          this.processActiveStrike(enemy, hero, cfg);
        }
      }
    }

    // Pairwise fighter separation so multi-character battles stay clean and readable
    for (let i = 0; i < allCombatants.length; i++) {
      const a = allCombatants[i];
      if (a.hp <= 0) continue;
      for (let j = i + 1; j < allCombatants.length; j++) {
        const b = allCombatants[j];
        if (b.hp <= 0) continue;
        const d = distance(a.x, a.y, b.x, b.y);
        if (d < 34 && d > 0.01) {
          const push = (34 - d) * 0.5;
          const nx = (a.x - b.x) / d;
          const ny = (a.y - b.y) / d;
          a.x += nx * push;
          a.y += ny * push;
          b.x -= nx * push;
          b.y -= ny * push;
        }
      }
    }

    this.updateProjectiles(dt, arena, pf, ef);
    this.emitCombatAuraParticles(pf, ef, dt);
    this.updateFusionSyncState(dt, pf, ef, cfg);
    this.updateVisualEffectsOnly(dt);

    if (cfg.multiStage && cfg.stageThresholds && ef.hp > 0) {
      const ratio = ef.hp / ef.maxHp;
      if (ef.stageIndex === 1 && ratio <= cfg.stageThresholds[0]) {
        ef.stageIndex = 2;
        ef.ki = ef.maxKi;
        ef.invulnTimer = 0.7;
        soundEngine.playTransform(2);
        this.camera.triggerShake(11, 0.35);
        this.speedLinesTimer = 0.55;
        this.spawnShockwave(ef.x, ef.y - 16, ef.char.auraColor, 130);
        this.spawnBurst(ef.x, ef.y, ef.char.auraColor, 26);
        const msg =
          ef.id === 'dabura'
            ? 'Etapa 2: Dabura saca a Espada Demoníaca!'
            : 'Etapa 2: Majin Boo libera poder caótico!';
        this.spawnFloatingText(ef.x, ef.y - 68, msg, '#F87171');
        this.callbacks.onBossStageShift(msg);
      } else if (ef.stageIndex === 2 && cfg.stageThresholds[1] && ratio <= cfg.stageThresholds[1]) {
        ef.stageIndex = 3;
        ef.ki = ef.maxKi;
        ef.invulnTimer = 0.9;
        soundEngine.playTransform(3);
        this.camera.triggerShake(15, 0.45);
        this.speedLinesTimer = 0.7;
        this.spawnShockwave(ef.x, ef.y - 16, '#FACC15', 160);
        this.spawnBurst(ef.x, ef.y, '#EF4444', 36);
        const msg =
          ef.id === 'dabura'
            ? 'Etapa Final: Dabura em Poder Máximo!'
            : 'Etapa Final: Majin Boo Regeneração Extrema!';
        this.spawnFloatingText(ef.x, ef.y - 68, msg, '#FACC15');
        this.callbacks.onBossStageShift(msg);
      }
    } else if (
      cfg.difficulty === 'chefe' &&
      !cfg.multiStage &&
      ef.hp > 0 &&
      ef.stageIndex === 1 &&
      ef.hp <= ef.maxHp * 0.5
    ) {
      ef.stageIndex = 2;
      ef.ki = ef.maxKi;
      ef.stamina = ef.maxStamina;
      ef.invulnTimer = 0.55;
      soundEngine.playTransform(2);
      this.camera.triggerShake(11, 0.34);
      this.speedLinesTimer = 0.52;
      this.spawnShockwave(ef.x, ef.y - 16, ef.char.auraColor, 140);
      this.spawnBurst(ef.x, ef.y, ef.char.auraColor, 26);
      this.spawnFloatingText(ef.x, ef.y - 68, `${ef.char.name}: Pressão Máxima!`, '#FACC15');
    }

    if ((ef.id === 'boo' || ef.id === 'super_boo' || ef.id === 'kid_boo') && ef.stageIndex >= 2 && ef.hp > 0 && ef.hp < ef.maxHp) {
      ef.hp = Math.min(ef.maxHp, ef.hp + dt * (ef.stageIndex === 3 ? 6 : 3));
    }

    // Native Namekian & Majin passive combat regeneration for allies & opponents
    const nativeRegenIds = new Set([
      'piccolo',
      'neva',
      'boo',
      'super_boo',
      'kid_boo',
      'majin_kuu',
      'majin_duu',
    ]);
    for (const fighter of allCombatants) {
      if (
        !this.combatEnded &&
        fighter.hp > 0 &&
        fighter.hp < fighter.maxHp &&
        fighter !== pf &&
        nativeRegenIds.has(fighter.id) &&
        fighter.state !== 'hitstun' &&
        fighter.state !== 'knockdown' &&
        fighter.state !== 'unconscious'
      ) {
        fighter.hp = Math.min(fighter.maxHp, fighter.hp + dt * Math.max(2.2, fighter.maxHp * 0.0085));
        if (Math.random() < dt * 2.5) {
          this.spawnBurst(fighter.x, fighter.y - 16, '#34D399', 2);
        }
      }
    }

    // Active & passive regeneration + rally recovery for allied fighters
    for (const al of this.allyFighters) {
      if (al.hp <= 0 && al.state !== 'unconscious') {
        al.hp = 0;
        al.state = 'unconscious';
        al.reviveTimer = 0;
        al.activeStrike = undefined;
        this.spawnFloatingText(al.x, al.y - 64, `${al.char.name} caiu!`, '#FB7185');
      } else if (!this.combatEnded && al.hp <= 0 && al.state === 'unconscious' && cfg.combatObjective !== 'protect_ally') {
        al.reviveTimer = (al.reviveTimer ?? 0) + dt;
        if (al.reviveTimer >= 11.0) {
          al.reviveTimer = 0;
          al.hp = Math.round(al.maxHp * 0.35);
          al.ki = Math.min(al.maxKi, Math.max(al.ki, Math.round(al.maxKi * 0.5)));
          al.state = 'idle';
          al.stateTimer = 0;
          al.invulnTimer = 1.0;
          soundEngine.playLevelUp();
          this.spawnShockwave(al.x, al.y - 14, '#34D399', 88);
          this.spawnBurst(al.x, al.y - 14, '#FACC15', 14);
          this.spawnFloatingText(al.x, al.y - 72, `${al.char.name} se recuperou!`, '#34D399');
        }
      } else if (!this.combatEnded && al.hp > 0 && al.hp < al.maxHp) {
        if (al.state !== 'hitstun' && al.state !== 'knockdown' && al.state !== 'unconscious') {
          al.hp = Math.min(al.maxHp, al.hp + dt * Math.max(1.8, al.maxHp * 0.011));
        }
        if (al.hp < al.maxHp * 0.58 && al.ki >= 24 && (al.regenCooldown ?? 0) <= 0) {
          const healAmt = Math.max(18, Math.round(al.maxHp * 0.18));
          al.ki = Math.max(0, al.ki - 18);
          al.hp = Math.min(al.maxHp, al.hp + healAmt);
          al.regenCooldown = 11.0;
          soundEngine.playLevelUp();
          this.spawnShockwave(al.x, al.y - 14, '#34D399', 84);
          this.spawnBurst(al.x, al.y - 14, '#34D399', 14);
          this.spawnFloatingText(al.x, al.y - 70, `${al.char.name}: +${healAmt} HP`, '#34D399');
        }
      }
    }
    for (const ex of this.extraEnemyFighters) {
      if (ex.hp <= 0 && ex.state !== 'knockdown') {
        ex.hp = 0;
        ex.state = 'knockdown';
        ex.activeStrike = undefined;
        this.spawnBurst(ex.x, ex.y - 16, '#FACC15', 18);
        this.spawnFloatingText(ex.x, ex.y - 68, `${ex.char.name} Nocauteado!`, '#FACC15');
      }
    }
    if (ef.hp <= 0 && ef.state !== 'knockdown') {
      ef.hp = 0;
      ef.state = 'knockdown';
      ef.activeStrike = undefined;
      this.spawnBurst(ef.x, ef.y - 16, '#FACC15', 18);
      this.spawnFloatingText(ef.x, ef.y - 68, 'K.O.!', '#FACC15');
    }

    // Very slow passive HP regeneration for the player fighter outside stun/knockdown
    if (
      !this.combatEnded &&
      pf.hp > 0 &&
      pf.hp < pf.maxHp &&
      pf.state !== 'hitstun' &&
      pf.state !== 'knockdown' &&
      pf.state !== 'unconscious'
    ) {
      const skillBonuses = pf.id === 'felipe' ? computeSkillBonuses(this.progress?.unlockedSkills) : { hpRegenBonus: 0 };
      const regenMult = 1 + skillBonuses.hpRegenBonus;
      pf.hp = Math.min(pf.maxHp, pf.hp + dt * Math.max(0.9, pf.maxHp * 0.0024) * regenMult);
    }

    const remainingEnemies = this.getLivingEnemies();
    if (!this.combatEnded) {
      if (remainingEnemies.length === 0) {
        pf.state = 'victory';
        if (cfg.isDaburaFinalDuel) {
          pf.state = 'unconscious';
        }
        const koColor = this.getPlayerKiColor(pf);
        this.camera.triggerShake(18, 0.48, pf.facing, -0.35);
        if (this.settings.cameraZoomEffects) {
          this.camera.triggerImpactZoom(1.18, 0.45);
        }
        this.speedLinesTimer = Math.max(this.speedLinesTimer, 0.72);
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.09);
        this.impactFlashTimer = 0.14;
        this.impactFlashColor = '#FEF08A';
        this.spawnShockwave(ef.x, ef.y - 16, '#FFFFFF', 145);
        this.spawnShockwave(ef.x, ef.y - 16, koColor, 215);
        this.spawnImpactSparks(ef.x, ef.y - 16, koColor, 30, pf.facing, 1.55);
        this.spawnBurst(ef.x, ef.y - 16, '#FACC15', 28);
        this.spawnFloatingText(ef.x, ef.y - 84, 'VITÓRIA!', '#FACC15');
        this.finishCombat(true);
      } else if (pf.hp <= 0) {
        pf.hp = 0;
        pf.state = 'knockdown';
        remainingEnemies[0].state = 'victory';
        this.finishCombat(false);
      }
    }

    const camEnemy = remainingEnemies[0] || ef;
    this.camera.updateCombat(
      pf.x,
      pf.y,
      camEnemy.x,
      camEnemy.y,
      this.canvas.width,
      this.canvas.height,
      arena.width,
      arena.height,
      this.settings.cameraZoomEffects,
      dt
    );
  }

  private updateFighterTimers(f: CombatFighter, dt: number): void {
    f.stateTimer += dt;
    if (f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);
    if (f.comboWindow > 0) {
      f.comboWindow = Math.max(0, f.comboWindow - dt);
      if (f.comboWindow === 0) f.comboStep = 0;
    }
    if (f.comboResetTimer > 0) {
      f.comboResetTimer = Math.max(0, f.comboResetTimer - dt);
      if (f.comboResetTimer === 0) f.comboHitsLanded = 0;
    }
    if (f.vanishChaseWindow > 0) f.vanishChaseWindow = Math.max(0, f.vanishChaseWindow - dt);
    if (f.perfectGuardWindow > 0) f.perfectGuardWindow = Math.max(0, f.perfectGuardWindow - dt);
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.regenCooldown && f.regenCooldown > 0) f.regenCooldown = Math.max(0, f.regenCooldown - dt);
    if (f.aiTransformCooldown && f.aiTransformCooldown > 0) {
      f.aiTransformCooldown = Math.max(0, f.aiTransformCooldown - dt);
    }

    for (const k of Object.keys(f.cooldowns)) {
      if (f.cooldowns[k] > 0) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt);
    }

    if (f.transformation !== 'base') {
      const tr = TRANSFORMATIONS[f.transformation];
      const drainMult =
        f === this.playerFighter && f.id === 'felipe'
          ? this.getPlayerFormMastery('felipe', f.transformation).kiDrainMult
          : f !== this.playerFighter
          ? 0.55
          : 1;
      f.ki = Math.max(0, f.ki - tr.kiDrainPerSec * drainMult * dt);
      if (f.ki <= 0.5) {
        f.transformation = 'base';
        if (f !== this.playerFighter) {
          const baseScaled = getCharacterScaledAttributes(f.char.baseStats, f.level, 'base');
          const m = f.combatStatMult ?? 1;
          f.attrs = {
            forca: Math.round(baseScaled.forca * m),
            velocidade: Math.round(baseScaled.velocidade * m),
            defesa: Math.round(baseScaled.defesa * m),
            energiaKi: Math.round(baseScaled.energiaKi * m),
            resistencia: Math.round(baseScaled.resistencia * m),
          };
        }
        f.expression = 'ferido';
        soundEngine.playMenuClick();
        this.spawnFloatingText(f.x, f.y - 60, 'Retornou à Forma Normal', '#94A3B8');
      }
    } else {
      const skillKiBonus =
        f === this.playerFighter && f.id === 'felipe'
          ? computeSkillBonuses(this.progress?.unlockedSkills).kiRegenBonus
          : f === this.playerFighter
          ? 2.4
          : 3.2;
      f.ki = Math.min(f.maxKi, f.ki + dt * (4.2 + skillKiBonus));
    }

    f.stamina = Math.min(f.maxStamina, f.stamina + dt * 22);

    const enemyStunDur =
      this.combatConfig?.difficulty === 'chefe' || this.settings.difficulty === 'extremo'
        ? 0.16
        : this.combatConfig?.difficulty === 'dificil' || this.settings.difficulty === 'dificil'
        ? 0.19
        : 0.22;

    const maxDuration =
      f.state === 'hitstun'
        ? f === this.playerFighter
          ? 0.15
          : enemyStunDur
        : GameEngine.COMBAT_STATE_DURATIONS[f.state];

    if (maxDuration !== undefined && f.stateTimer > maxDuration) {
      f.state = f.isFlying ? 'fly' : 'idle';
      f.stateTimer = 0;
      f.activeStrike = undefined;
      f.consecutiveHitsTaken = 0;
    }
  }

  private performZVanish(user: CombatFighter, target: CombatFighter, cfg: CombatSessionConfig): void {
    const arena = REGIONS[cfg.arenaRegion];
    const color = this.getPlayerKiColor(user);
    this.spawnAfterimage(user.x, user.y, user.facing, color, user.isFlying);
    this.spawnShockwave(user.x, user.y - 16, '#38BDF8', 64);

    // Teleport right behind opponent
    const behindOffset = -target.facing * 52;
    user.x = clamp(target.x + behindOffset, 42, arena.width - 42);
    user.y = clamp(target.y, 80, arena.height - 42);
    user.facing = target.x >= user.x ? 1 : -1;
    user.state = 'vanish';
    user.stateTimer = 0;
    user.invulnTimer = 0.32;
    user.attackCooldown = 0.04;
    user.vanishChaseWindow = 0;
    user.activeStrike = undefined;

    soundEngine.playVanish();
    this.spawnShockwave(user.x, user.y - 16, color, 72);
    this.spawnFloatingText(user.x, user.y - 68, 'Z-Vanish!', '#38BDF8');
    if (user === this.playerFighter) {
      this.combatZVanishes += 1;
      this.setMoveCallout('Z-Vanish! Teleporte de Combate');
      this.registerFusionRhythmAction(cfg, user.x, user.y);
      if (cfg.trainingFocus === 'velocidade') {
        this.incrementTrainingProgress(cfg, 1);
      }
    }
  }

  private cancelAttackStateForDefense(pf: CombatFighter): void {
    pf.activeStrike = undefined;
    pf.heavyChargeTime = 0;
    pf.kiChargeHoldTime = 0;
    pf.attackCooldown = 0;
    pf.consecutiveHitsTaken = 0;
    this.bufferedAttack = null;
  }

  private tryPerformDodgeOrEscape(
    pf: CombatFighter,
    ef: CombatFighter,
    cfg: CombatSessionConfig,
    mx: number,
    my: number,
    mLen: number
  ): boolean {
    if (!this.wasActionPressed('dash')) return false;

    const wasHitstun = pf.state === 'hitstun';
    const wasAttacking = GameEngine.ATTACK_CANCELABLE_STATES.has(pf.state);
    this.cancelAttackStateForDefense(pf);

    const distToEnemy = distance(pf.x, pf.y, ef.x, ef.y);
    const enemyAttacking =
      ef.state === 'attack1' ||
      ef.state === 'attack2' ||
      ef.state === 'attack3' ||
      ef.state === 'heavySmash' ||
      ef.state === 'launcher';

    // 1. Out of hitstun OR counter-vanish near attacking foe / vanish chase window -> Z-Vanish when neutral or chasing
    const holdingAwayFromEnemy =
      mLen > 0 && Math.sign(mx) !== 0 && Math.sign(mx) !== Math.sign(ef.x - pf.x);

    if (
      (wasHitstun || pf.vanishChaseWindow > 0 || (enemyAttacking && distToEnemy < 102)) &&
      !holdingAwayFromEnemy &&
      pf.ki >= 6 &&
      pf.stamina >= (wasHitstun ? 4 : GameEngine.VANISH_STAMINA_COST)
    ) {
      pf.stamina = Math.max(0, pf.stamina - GameEngine.VANISH_STAMINA_COST);
      pf.ki -= 6;
      this.performZVanish(pf, ef, cfg);
      pf.invulnTimer = wasHitstun ? 0.42 : 0.35;
      if (wasHitstun) {
        this.setMoveCallout('Z-Vanish! Saída Rápida de Combo');
      } else if (wasAttacking) {
        this.setMoveCallout('Cancelamento Z-Vanish!');
      }
      return true;
    }

    // 2. High-Speed Directional Dash / Quick Teleport (consumes stamina & grants i-frames)
    const minStaminaNeeded = wasHitstun ? 4 : GameEngine.DASH_STAMINA_COST;
    if (pf.stamina < minStaminaNeeded) {
      soundEngine.playMenuClick();
      this.spawnFloatingText(pf.x, pf.y - 68, 'Sem Stamina!', '#F87171');
      return false;
    }

    const arena = REGIONS[cfg.arenaRegion];
    const color = this.getPlayerKiColor(pf);
    pf.stamina = Math.max(0, pf.stamina - GameEngine.DASH_STAMINA_COST);
    pf.state = 'dash';
    pf.stateTimer = 0;
    pf.invulnTimer = wasHitstun ? 0.38 : 0.32;
    this.dashTrailTimer = 0.038;

    const awayFromEnemyX = pf.x >= ef.x ? 1 : -1;
    const dx = mLen > 0 ? mx : wasHitstun ? awayFromEnemyX : pf.facing;
    const dy = mLen > 0 ? my : 0;

    // Origin afterimage & warp shockwave before rapid micro-teleport displacement
    this.spawnAfterimage(pf.x, pf.y, pf.facing, color, pf.isFlying);
    this.spawnShockwave(pf.x, pf.y - 16, '#7DD3FC', 54);
    this.spawnBurst(pf.x, pf.y - 12, '#CBD5E1', 10);

    pf.x = clamp(pf.x + dx * 28, 36, arena.width - 36);
    pf.y = clamp(pf.y + dy * 22, 68, arena.height - 36);
    pf.vx = dx * 920;
    pf.vy = dy * 660;

    soundEngine.playDash();
    this.spawnShockwave(pf.x, pf.y - 16, color, 44);

    if (wasHitstun) {
      this.spawnFloatingText(pf.x, pf.y - 68, 'Esquiva!', '#38BDF8');
      this.setMoveCallout('Esquiva! Saiu do Combo');
    } else if (wasAttacking) {
      this.spawnFloatingText(pf.x, pf.y - 68, 'Dash Cancel!', '#FACC15');
      this.setMoveCallout('Ataque Interrompido → Dash Rápido!');
    } else {
      this.setMoveCallout('Dash Rápido (Invulnerável)');
    }

    if (cfg.trainingFocus === 'velocidade') {
      this.incrementTrainingProgress(cfg, 1);
    }
    return true;
  }

  private handlePlayerCombatInput(
    pf: CombatFighter,
    ef: CombatFighter,
    cfg: CombatSessionConfig,
    dt: number
  ): void {
    if (pf.state === 'knockdown' || pf.state === 'transform') {
      pf.heavyChargeTime = 0;
      pf.kiChargeHoldTime = 0;
      return;
    }

    const eff =
      pf.id === 'felipe'
        ? getEffectiveAttributes(
            this.progress.attributes,
            this.inventory,
            this.equipment,
            pf.transformation,
            this.progress.unlockedSkills
          )
        : getCharacterScaledAttributes(pf.char.baseStats, pf.level, pf.transformation);
    pf.attrs = eff;
    const playerSkillBonuses =
      pf.id === 'felipe'
        ? computeSkillBonuses(this.progress?.unlockedSkills)
        : { perfectGuardBonusSec: 0, comboDamageMult: 0, kiCostDiscount: 0 };

    // Read movement early so dodges, escapes, and attack cancels can always steer cleanly
    let mx = 0;
    let my = 0;
    if (this.isActionDown('moveLeft')) mx -= 1;
    if (this.isActionDown('moveRight')) mx += 1;
    if (this.isActionDown('moveUp')) my -= 1;
    if (this.isActionDown('moveDown')) my += 1;
    const joy = this.input.getVirtualVector();
    if (Math.hypot(joy.x, joy.y) > 0.14) {
      mx += joy.x;
      my += joy.y;
    }
    const mLen = Math.hypot(mx, my);
    if (mLen > 0) {
      mx /= mLen;
      my /= mLen;
      if (!this.settings.autoFaceTarget && Math.abs(mx) > 0.1 && pf.state !== 'hitstun') {
        pf.facing = mx > 0 ? 1 : -1;
      }
    }

    // Priority 1: Instant Dodge / Z-Vanish / Attack-to-Dodge Cancel / Hitstun Combo Break
    if (this.tryPerformDodgeOrEscape(pf, ef, cfg, mx, my, mLen)) {
      return;
    }

    // Priority 2: Instant Guard / Guard-Cancel from Hitstun or Attack Animation
    const blockHeld = this.isActionDown('block');
    if (blockHeld) {
      const canGuardCancelHitstun = pf.state === 'hitstun' && pf.stateTimer >= 0.02;
      const canGuardCancelAttack = GameEngine.ATTACK_CANCELABLE_STATES.has(pf.state);
      if (canGuardCancelHitstun || canGuardCancelAttack || !pf.isBlocking) {
        if (canGuardCancelHitstun || canGuardCancelAttack) {
          this.cancelAttackStateForDefense(pf);
        }
        if (!pf.isBlocking) {
          pf.perfectGuardWindow = 0.26 + playerSkillBonuses.perfectGuardBonusSec;
        }
        if (canGuardCancelHitstun) {
          pf.invulnTimer = Math.max(pf.invulnTimer, 0.16);
          pf.stateTimer = 0;
        }
      }
      pf.isBlocking = true;
      pf.state = 'block';
      return;
    }
    pf.isBlocking = false;

    // Remain briefly in hitstun only if player didn't dodge or guard-cancel above
    if (pf.state === 'hitstun') {
      pf.heavyChargeTime = 0;
      pf.kiChargeHoldTime = 0;
      return;
    }

    if (
      this.settings.autoFaceTarget &&
      (pf.state === 'idle' || pf.state === 'fly' || pf.state === 'block' || pf.state === 'heavyCharge')
    ) {
      pf.facing = ef.x >= pf.x ? 1 : -1;
    }

    // Flight toggle
    if (this.wasActionPressed('fly')) {
      if (cfg.noFlightAllowed) {
        this.secretWarningText = 'Felipe evita voar para manter seu segredo perante Gohan!';
        this.secretWarningTimer = 2.4;
      } else {
        pf.isFlying = !pf.isFlying;
        soundEngine.playDash();
      }
    }

    // Charge Ki (allows gentle movement drift instead of freezing)
    if (this.isActionDown('chargeKi')) {
      pf.heavyChargeTime = 0;
      pf.state = 'chargeKi';
      const driftSpeed = 95 + eff.velocidade * 1.5;
      pf.vx = mx * driftSpeed;
      pf.vy = my * driftSpeed;
      pf.ki = Math.min(pf.maxKi, pf.ki + dt * 30);
      if (Math.random() < (this.settings.graphicsQuality === 'alta' ? 0.45 : 0.22)) {
        this.spawnBurst(pf.x, pf.y, this.getPlayerKiColor(pf), 1);
      }
      if (cfg.trainingFocus === 'energia') {
        this.trainingChargeHold += dt;
        if (this.trainingChargeHold >= 0.85) {
          this.trainingChargeHold = 0;
          this.incrementTrainingProgress(cfg, 1);
        }
      }
      return;
    }

    // Transform (Felipe uses story-unlocked forms; guest/free-battle Saiyans use their canonical forms)
    const allowedTransforms = getFighterAllowedTransformations(
      pf.id,
      this.progress.unlockedTransformations
    );
    if (this.wasActionPressed('transform')) {
      if (allowedTransforms.length <= 1) {
        soundEngine.playMenuClick();
        if (pf.id === 'felipe') {
          this.spawnFloatingText(
            pf.x,
            pf.y - 64,
            `Desbloqueia no Ep. ${TRANSFORMATIONS.ssj.unlockEpisodeNumber ?? 27} (História)!`,
            '#94A3B8'
          );
        } else {
          this.spawnFloatingText(pf.x, pf.y - 64, `${pf.char.name} luta em Forma Base`, '#94A3B8');
        }
      } else {
        const next = getNextUnlockedTransformation(pf.transformation, allowedTransforms);
        if (next !== pf.transformation) {
          const def = TRANSFORMATIONS[next];
          const nextMastery = this.getPlayerFormMastery(pf.id, next);
          const requiredKi = this.getEffectiveTransformActivationKi(pf.id, next);
          if (next === 'base' || pf.ki >= requiredKi) {
            pf.state = 'transform';
            pf.stateTimer = 0;
            pf.invulnTimer = 0.65;
            if (next !== 'base') {
              this.beginTransformationSequence(
                next,
                false,
                pf.x,
                pf.y,
                pf.isFlying,
                nextMastery.transformSpeedMult,
                nextMastery.hasSpecialAnimation
              );
            } else {
              pf.transformation = 'base';
              soundEngine.playMenuClick();
              this.spawnShockwave(pf.x, pf.y - 16, '#94A3B8', 85);
            }
            return;
          } else {
            this.spawnFloatingText(pf.x, pf.y - 60, `Ki insuficiente (${requiredKi})`, '#F87171');
          }
        }
      }
    }

    // Kick tap OR Hold -> Charged Guard-Break Smash!
    if (this.wasActionPressed('kick')) {
      pf.heavyChargeTime = Math.max(pf.heavyChargeTime, 0.001);
    }
    if (this.isActionDown('kick') && pf.heavyChargeTime > 0 && pf.attackCooldown <= 0) {
      pf.heavyChargeTime += dt;
      if (pf.heavyChargeTime >= 0.18) {
        pf.state = 'heavyCharge';
        pf.vx = mx * 110;
        pf.vy = my * 110;
      }
    }
    if (this.wasActionReleased('kick') && pf.heavyChargeTime > 0) {
      const held = pf.heavyChargeTime;
      pf.heavyChargeTime = 0;
      if (held >= 0.34) {
        this.executeChargedHeavySmash(pf, ef, Math.min(1, held / 0.85), cfg);
      } else if (pf.attackCooldown <= 0) {
        this.executeMeleeCombo(pf, ef, true, cfg);
      }
      return;
    }
    if (pf.state === 'heavyCharge') {
      return;
    }

    // Soft Recovery Cancel: once an attack's active strike window finishes, moving cleanly exits the animation
    const canStepCancelAttack =
      GameEngine.ATTACK_CANCELABLE_STATES.has(pf.state) &&
      mLen > 0 &&
      (pf.activeStrike?.hit || pf.stateTimer >= 0.11);

    const moveSpeed = (232 + eff.velocidade * 4.6) * (pf.isFlying ? 1.35 : 1.0);
    if (
      canStepCancelAttack ||
      pf.state === 'idle' ||
      pf.state === 'walk' ||
      pf.state === 'run' ||
      pf.state === 'fly'
    ) {
      if (canStepCancelAttack) {
        pf.activeStrike = undefined;
        pf.attackCooldown = Math.min(pf.attackCooldown, 0.05);
      }
      pf.vx = mx * moveSpeed;
      pf.vy = my * moveSpeed;
      pf.state = mLen > 0 ? (pf.isFlying ? 'fly' : 'run') : pf.isFlying ? 'fly' : 'idle';
    } else if (GameEngine.ATTACK_CANCELABLE_STATES.has(pf.state) && mLen > 0) {
      // Allow subtle micro-steering even during early swing frames to reduce stiffness
      pf.vx += mx * moveSpeed * 0.18;
      pf.vy += my * moveSpeed * 0.18;
    }

    // Throw when close
    if (this.wasActionPressed('interactThrow') && pf.attackCooldown <= 0 && distance(pf.x, pf.y, ef.x, ef.y) < 66) {
      pf.state = 'throw';
      pf.stateTimer = 0;
      pf.attackCooldown = 0.44;
      soundEngine.playHit(true);
      this.hitStopTimer = 0.05;
      this.spawnShockwave(ef.x, ef.y - 16, '#FACC15', 75);
      this.applyDamage(pf, ef, 18 + eff.forca * 0.65, true, '#FACC15');
      ef.vx = pf.facing * 560;
      ef.vy = -130;
      pf.vanishChaseWindow = 0.45;
      this.setMoveCallout('Arremesso Saiyajin');
      return;
    }

    // Light Punch Combo (including buffered input from hitstop)
    const punchPressed =
      this.wasActionPressed('punch') || (this.bufferedAttack === 'punch' && this.bufferedAttackTimer > 0);
    if (punchPressed && pf.attackCooldown <= 0) {
      this.bufferedAttack = null;
      this.executeMeleeCombo(pf, ef, false, cfg);
      return;
    }

    if (this.bufferedAttack === 'kick' && this.bufferedAttackTimer > 0 && pf.attackCooldown <= 0) {
      this.bufferedAttack = null;
      this.executeMeleeCombo(pf, ef, true, cfg);
      return;
    }

    // Ki Blast (Hold for Charged Piercing Bolt or tap for Quick Shot)
    if (this.wasActionPressed('kiBlast')) {
      pf.kiChargeHoldTime = Math.max(pf.kiChargeHoldTime, 0.001);
    }
    if (this.isActionDown('kiBlast') && pf.kiChargeHoldTime > 0 && pf.attackCooldown <= 0) {
      pf.kiChargeHoldTime += dt;
    }
    if (this.wasActionReleased('kiBlast') && pf.kiChargeHoldTime > 0) {
      const heldKi = pf.kiChargeHoldTime;
      pf.kiChargeHoldTime = 0;
      if (pf.attackCooldown > 0) return;
      if (cfg.challenge?.forbidKi) {
        this.finishCombat(false, 'Regra violada: Ataque de Ki proibido neste desafio!');
        return;
      }
      const isCharged = heldKi >= 0.32 && pf.ki >= 20;
      const kiCost = isCharged ? 20 : 10;
      if (pf.ki >= kiCost) {
        this.playerUsedKi = true;
        pf.ki -= kiCost;
        pf.facing = ef.x >= pf.x ? 1 : -1;
        pf.state = 'kiBlast';
        pf.stateTimer = 0;
        pf.attackCooldown = isCharged ? 0.28 : 0.2;
        const dirX = ef.x - pf.x;
        const dirY = ef.y - pf.y;
        const len = Math.hypot(dirX, dirY) || 1;
        this.spawnProjectile({
          owner: 'player',
          x: pf.x + pf.facing * 24,
          y: pf.y - 16,
          vx: (dirX / len) * (isCharged ? 760 : 680),
          vy: (dirY / len) * (isCharged ? 760 : 680),
          radius: isCharged ? 19 : 13,
          damage: (isCharged ? 24 : 14) + eff.energiaKi * (isCharged ? 1.05 : 0.72),
          color: this.getPlayerKiColor(pf),
          life: 1.35,
          isBeam: isCharged,
        });
        soundEngine.playKiBlast(isCharged);
        if (isCharged) this.setMoveCallout('Disparo Ki Carregado!');
      }
      return;
    }

    // Equipped Special Techniques (slots 1..4)
    const techSlots: Array<{ action: ControlAction; idx: number }> = [
      { action: 'tech1', idx: 0 },
      { action: 'tech2', idx: 1 },
      { action: 'tech3', idx: 2 },
      { action: 'tech4', idx: 3 },
    ];
    for (const slot of techSlots) {
      if (this.wasActionPressed(slot.action)) {
        const techId =
          pf.id === 'felipe'
            ? this.customization.equippedTechniques[slot.idx]
            : pf.char.techniques[slot.idx % pf.char.techniques.length];
        if (techId) {
          this.executeTechnique(pf, ef, techId, cfg);
        }
        return;
      }
    }

    // Slot [5]: Transformation Mastery Level 3 Signature Technique
    if (this.input.wasPressed('Digit5') && pf.id === 'felipe') {
      const formMastery = this.getPlayerFormMastery('felipe', pf.transformation);
      if (formMastery.level === 3 && formMastery.signatureTechId) {
        this.executeTechnique(pf, ef, formMastery.signatureTechId, cfg);
      }
      return;
    }
  }

  public triggerTechniqueFromHud(slotIndex: number): void {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    const cfg = this.combatConfig;
    if (!pf || !ef || !cfg || this.combatEnded) return;
    const target = this.getNearestOpponent(pf, this.getLivingEnemies()) || ef;
    if (slotIndex === 4 && pf.id === 'felipe') {
      const formMastery = this.getPlayerFormMastery('felipe', pf.transformation);
      if (formMastery.level === 3 && formMastery.signatureTechId) {
        this.executeTechnique(pf, target, formMastery.signatureTechId, cfg);
      }
      return;
    }
    const techId =
      pf.id === 'felipe'
        ? this.customization.equippedTechniques[slotIndex]
        : pf.char.techniques[slotIndex % pf.char.techniques.length];
    if (techId) {
      this.executeTechnique(pf, target, techId, cfg);
    }
  }

  private getHitEffectColor(attacker: CombatFighter, defaultColor: string): string {
    if (attacker.id !== 'felipe') return defaultColor;
    const style = this.customization.hitEffectStyle ?? 'impacto';
    if (style === 'energia') return this.getPlayerKiColor(attacker);
    if (style === 'relampago') return '#38BDF8';
    return defaultColor;
  }

  private isStrikeWithinReach(attacker: CombatFighter, defender: CombatFighter, reach: number): boolean {
    const dx = Math.abs(defender.x - attacker.x);
    const dy = Math.abs(defender.y - attacker.y);
    return dx <= reach && dy <= reach * 0.85 && distance(attacker.x, attacker.y, defender.x, defender.y) <= reach * 1.12;
  }

  private applyMagneticStepIn(attacker: CombatFighter, defender: CombatFighter, maxAssistDist: number, lungeSpeed: number): void {
    const dx = defender.x - attacker.x;
    const dy = defender.y - attacker.y;
    const dist = Math.hypot(dx, dy) || 1;
    attacker.facing = dx >= 0 ? 1 : -1;

    if (dist <= maxAssistDist) {
      if (dist > 44) {
        const stepDist = Math.min(dist - 40, lungeSpeed * 0.085);
        attacker.x += (dx / dist) * stepDist;
        attacker.y += (dy / dist) * stepDist;
        attacker.vx = (dx / dist) * lungeSpeed;
        attacker.vy = (dy / dist) * lungeSpeed * 0.65;
      } else {
        attacker.vx = (dx / dist) * 140;
        attacker.vy = (dy / dist) * 120;
      }
    } else {
      attacker.vx = attacker.facing * lungeSpeed;
      attacker.vy = (dy / dist) * lungeSpeed * 0.35;
    }
  }

  private processActiveStrike(
    attacker: CombatFighter,
    defender: CombatFighter,
    cfg: CombatSessionConfig
  ): void {
    const strike = attacker.activeStrike;
    if (!strike || strike.hit) return;
    if (
      attacker.state !== 'attack1' &&
      attacker.state !== 'attack2' &&
      attacker.state !== 'attack3' &&
      attacker.state !== 'launcher' &&
      attacker.state !== 'heavySmash' &&
      attacker.state !== 'airAttack'
    ) {
      attacker.activeStrike = undefined;
      return;
    }

    if (!this.isStrikeWithinReach(attacker, defender, strike.reach)) return;

    strike.hit = true;
    if (strike.isGuardBreak && defender.isBlocking) {
      defender.isBlocking = false;
      defender.perfectGuardWindow = 0;
      soundEngine.playGuardBreak();
      this.spawnFloatingText(defender.x, defender.y - 72, 'Quebra de Guarda!', '#F97316');
      this.spawnShockwave(defender.x, defender.y - 16, '#F97316', 110);
    }

    const landed = this.applyDamage(attacker, defender, strike.damage, strike.heavy, strike.color);
    if (landed) {
      defender.vx = attacker.facing * strike.knockbackX;
      if (strike.hitStop > 0) {
        this.hitStopTimer = Math.max(this.hitStopTimer, strike.hitStop);
      }
      if (strike.isGuardBreak || strike.isFinisher || strike.isLauncher) {
        this.speedLinesTimer = Math.max(this.speedLinesTimer, 0.34);
        attacker.vanishChaseWindow = 0.55;
        this.spawnShockwave(defender.x, defender.y - 16, strike.color, strike.isFinisher ? 128 : 96);
        this.camera.triggerShake(
          strike.isFinisher ? 11.5 : 8.5,
          strike.isFinisher ? 0.26 : 0.2,
          attacker.facing,
          -0.25
        );
        this.spawnImpactSparks(
          defender.x,
          defender.y - 16,
          strike.color,
          strike.isFinisher ? 20 : 12,
          attacker.facing,
          strike.isFinisher ? 1.3 : 1.1
        );
      }
      if (strike.isFinisher) {
        this.impactFlashTimer = Math.max(this.impactFlashTimer, 0.08);
        this.impactFlashColor = '#FFFFFF';
        this.arenaCraters.push({ x: defender.x, y: defender.y + 10, radius: 34, alpha: 0.52 });
        if (this.arenaCraters.length > 8) this.arenaCraters.shift();
        if (!cfg.challenge?.forbidKi) {
          this.spawnBurst(defender.x, defender.y - 16, this.getPlayerKiColor(attacker), 18);
        }
      }
      if (strike.heavy || strike.isGuardBreak || strike.isFinisher) {
        for (const prop of this.arenaProps) {
          if (prop.destroyed) continue;
          if (distance(defender.x, defender.y, prop.x, prop.y) < prop.radius + 58) {
            const broke = damageArenaProp(prop, strike.isFinisher ? 55 : 32);
            if (broke) {
              soundEngine.playRockShatter();
              this.spawnBurst(prop.x, prop.y - 10, '#CBD5E1', 18);
              this.arenaCraters.push({ x: prop.x, y: prop.y + 8, radius: 32, alpha: 0.5 });
            }
          }
        }
      }
      if (attacker === this.playerFighter) {
        if (strike.callout) this.setMoveCallout(strike.callout);
        if (strike.trainingInc && cfg.trainingFocus === 'combos') {
          this.incrementTrainingProgress(cfg, strike.trainingInc);
        }
      }
    }
  }

  private executeChargedHeavySmash(
    attacker: CombatFighter,
    defender: CombatFighter,
    chargeRatio: number,
    cfg?: CombatSessionConfig
  ): void {
    attacker.state = 'heavySmash';
    attacker.stateTimer = 0;
    attacker.attackCooldown = 0.28;
    soundEngine.playWhoosh(true);

    this.applyMagneticStepIn(attacker, defender, 195, 620);

    const effectColor = this.getHitEffectColor(attacker, '#FACC15');
    this.spawnSlashArc(attacker.x + attacker.facing * 32, attacker.y - 16, attacker.facing > 0 ? 0 : Math.PI, 46, effectColor);

    const dmg = (26 + attacker.attrs.forca * 0.98) * (1 + chargeRatio * 0.45);
    attacker.activeStrike = {
      damage: dmg,
      heavy: true,
      color: effectColor,
      reach: 112,
      knockbackX: 520,
      isGuardBreak: true,
      isFinisher: false,
      isLauncher: false,
      hit: false,
      hitStop: 0.075,
      callout: 'Golpe Quebra-Guarda!',
      trainingInc: 2,
    };
    if (cfg) {
      this.processActiveStrike(attacker, defender, cfg);
    }
  }

  private executeMeleeCombo(
    attacker: CombatFighter,
    defender: CombatFighter,
    isKick: boolean,
    cfg?: CombatSessionConfig
  ): void {
    const prevStep = attacker.comboWindow > 0 ? attacker.comboStep : 0;
    const step = (prevStep % 5) + 1;
    attacker.comboStep = step;
    attacker.comboWindow = 0.78;
    const isPlayer = attacker === this.playerFighter;
    const isHardAi =
      !isPlayer &&
      cfg &&
      (cfg.difficulty === 'chefe' ||
        cfg.difficulty === 'extremo' ||
        cfg.difficulty === 'dificil' ||
        this.settings.difficulty === 'extremo' ||
        this.settings.difficulty === 'dificil');
    attacker.attackCooldown = isPlayer
      ? this.customization.combatStyle === 'agressivo'
        ? 0.13
        : 0.16
      : isHardAi
      ? step === 5
        ? 0.34
        : 0.16
      : step === 5
      ? 0.44
      : 0.21;

    const isLauncherBranch = isKick && (step === 3 || step === 4);

    if (attacker.isFlying) {
      attacker.state = 'airAttack';
    } else if (isLauncherBranch) {
      attacker.state = 'launcher';
    } else if (step === 1 || step === 2) {
      attacker.state = isKick ? 'attack2' : 'attack1';
    } else if (step === 3 || step === 4) {
      attacker.state = 'attack3';
    } else {
      attacker.state = 'heavySmash';
    }
    attacker.stateTimer = 0;
    soundEngine.playWhoosh(step >= 3 || isKick);

    const lungeSpeed = isPlayer
      ? step >= 3 || isLauncherBranch
        ? 540
        : 420
      : isHardAi
      ? step >= 3 || isLauncherBranch
        ? 470
        : 390
      : 355;
    const assistRange = isPlayer
      ? step >= 3 || isLauncherBranch
        ? 175
        : 155
      : isHardAi
      ? 142
      : 112;
    this.applyMagneticStepIn(attacker, defender, assistRange, lungeSpeed);

    const arcAngle = attacker.facing > 0 ? (isKick ? -0.35 : 0.12) : Math.PI + (isKick ? 0.35 : -0.12);
    const arcColor = this.getHitEffectColor(attacker, isLauncherBranch ? '#38BDF8' : step === 5 ? '#FACC15' : '#F8FAFC');
    this.spawnSlashArc(attacker.x + attacker.facing * 26, attacker.y - 16, arcAngle, step >= 3 ? 40 : 32, arcColor);

    const styleMult =
      attacker.id === 'felipe' && this.customization.combatStyle === 'agressivo'
        ? 1.14
        : attacker.id === 'felipe' && this.customization.combatStyle === 'tecnico'
        ? 1.06
        : 1.0;
    const skillComboBonus =
      attacker.id === 'felipe' ? 1 + computeSkillBonuses(this.progress?.unlockedSkills).comboDamageMult : 1;

    const baseDmg =
      (13 + attacker.attrs.forca * 0.68) *
      (1 + (step - 1) * 0.17 + (isLauncherBranch ? 0.18 : 0)) *
      styleMult *
      skillComboBonus;
    const heavy = step >= 3 || isLauncherBranch;
    const hitColor = this.getHitEffectColor(attacker, step === 5 ? '#38BDF8' : heavy ? '#F59E0B' : '#F8FAFC');

    attacker.activeStrike = {
      damage: baseDmg,
      heavy,
      color: hitColor,
      reach: step >= 3 || isLauncherBranch ? 108 : 96,
      knockbackX: step === 5 ? 430 : isLauncherBranch ? 360 : heavy ? 115 : 65,
      isGuardBreak: false,
      isFinisher: step === 5,
      isLauncher: isLauncherBranch,
      hit: false,
      hitStop: step === 5 || isLauncherBranch ? 0.06 : 0.02,
      callout: isLauncherBranch
        ? 'Chute Lançador! (Dash p/ Z-Vanish)'
        : step === 5
        ? 'Finalizador de 5 Golpes!'
        : undefined,
      trainingInc: 1,
    };

    if (isPlayer && cfg) {
      this.registerFusionRhythmAction(cfg, attacker.x, attacker.y);
    }

    if (cfg) {
      this.processActiveStrike(attacker, defender, cfg);
    }
  }

  private executeTechnique(
    attacker: CombatFighter,
    defender: CombatFighter,
    techId: string,
    cfg?: CombatSessionConfig
  ): void {
    const tech = TECHNIQUES[techId];
    if (!tech) return;

    if (attacker === this.playerFighter && cfg?.challenge?.forbidKi && tech.category !== 'rush') {
      this.finishCombat(false, 'Regra violada: Ataque de Ki é proibido neste desafio!');
      return;
    }

    const isPlayerFelipe = attacker === this.playerFighter && attacker.id === 'felipe';
    const masteryMods = isPlayerFelipe
      ? getTechniqueMasteryModifiers(this.progress?.techniqueMastery, techId)
      : { level: 1, uses: 0, nextTarget: 6, damageMult: 1, cooldownMult: 1, kiCostMult: 1 };
    const skillDiscount = isPlayerFelipe ? computeSkillBonuses(this.progress?.unlockedSkills).kiCostDiscount : 0;
    const actualKiCost = Math.max(4, Math.round(tech.kiCost * (1 - skillDiscount) * masteryMods.kiCostMult));

    const cd = attacker.cooldowns[techId] ?? 0;
    if (cd > 0) return;
    if (attacker.ki < actualKiCost) {
      if (attacker === this.playerFighter) {
        this.spawnFloatingText(attacker.x, attacker.y - 58, 'Ki Insuficiente', '#F87171');
      }
      return;
    }

    attacker.ki -= actualKiCost;
    attacker.cooldowns[techId] = tech.cooldown * masteryMods.cooldownMult;
    attacker.state = 'special';
    attacker.stateTimer = 0;
    attacker.attackCooldown = tech.castTime + 0.14;

    if (attacker === this.playerFighter) {
      if (tech.category !== 'rush') this.playerUsedKi = true;
      this.combatTechniqueUses[techId] = (this.combatTechniqueUses[techId] ?? 0) + 1;
      this.setMoveCallout(masteryMods.level >= 2 ? `${tech.name} (Nv.${masteryMods.level})` : tech.name);
      this.registerFusionRhythmAction(cfg, attacker.x, attacker.y);
    }

    const color =
      attacker.id === 'felipe' && attacker.transformation === 'base'
        ? this.customization.kiEffectColor
        : tech.color;

    const dirX = defender.x - attacker.x;
    const dirY = defender.y - attacker.y;
    const len = Math.hypot(dirX, dirY) || 1;
    const dmg = (18 + attacker.attrs.energiaKi * 0.95) * tech.damageMultiplier * masteryMods.damageMult;
    if (masteryMods.level >= 2) {
      this.spawnShockwave(attacker.x, attacker.y - 16, '#FFFFFF', 64);
    }

    if (tech.animationStyle === 'dash_strike') {
      this.applyMagneticStepIn(attacker, defender, tech.range + 60, tech.speed);
      soundEngine.playDash();
      this.spawnAfterimage(attacker.x, attacker.y, attacker.facing, color, attacker.isFlying);
      this.spawnBurst(attacker.x, attacker.y, color, 14);
      if (distance(attacker.x, attacker.y, defender.x, defender.y) < tech.range + 35) {
        this.applyDamage(attacker, defender, dmg, true, color);
        this.hitStopTimer = 0.055;
        this.spawnShockwave(defender.x, defender.y - 16, color, 88);
      }
      return;
    }

    if (tech.animationStyle === 'explosion') {
      soundEngine.playKiBlast(true);
      this.camera.triggerShake(13, 0.38);
      this.speedLinesTimer = 0.55;
      this.hitStopTimer = 0.07;
      this.spawnShockwave(attacker.x, attacker.y - 16, color, tech.radius);
      this.spawnBurst(attacker.x, attacker.y, color, 36);
      if (len <= tech.radius + 45) {
        this.applyDamage(attacker, defender, dmg, true, color);
        defender.vx = (dirX / len) * 560;
        defender.vy = (dirY / len) * 340;
      }
      return;
    }

    if (tech.animationStyle === 'barrage') {
      soundEngine.playKiBlast(false);
      for (const offset of [-0.18, 0, 0.18]) {
        const ang = Math.atan2(dirY, dirX) + offset;
        this.spawnProjectile({
          owner: this.isPlayerSide(attacker) ? 'player' : 'enemy',
          x: attacker.x + attacker.facing * 24,
          y: attacker.y - 16,
          vx: Math.cos(ang) * tech.speed,
          vy: Math.sin(ang) * tech.speed,
          radius: tech.radius,
          damage: dmg * 0.45,
          color,
          life: 1.1,
          isBeam: false,
        });
      }
      return;
    }

    soundEngine.playKiBlast(tech.animationStyle === 'beam');
    if (tech.animationStyle === 'beam') {
      this.camera.triggerShake(8, 0.28);
      this.speedLinesTimer = 0.42;
    }
    this.spawnProjectile({
      owner: this.isPlayerSide(attacker) ? 'player' : 'enemy',
      x: attacker.x + attacker.facing * 28,
      y: attacker.y - 16,
      vx: (dirX / len) * tech.speed,
      vy: (dirY / len) * tech.speed,
      radius: tech.radius,
      damage: dmg,
      color,
      life: tech.range / Math.max(200, tech.speed),
      isBeam: tech.animationStyle === 'beam',
    });
  }

  private handleEnemyAI(
    ef: CombatFighter,
    pf: CombatFighter,
    cfg: CombatSessionConfig,
    dt: number,
    isAlly = false
  ): void {
    if (ef.state === 'hitstun' || ef.state === 'knockdown' || ef.state === 'transform' || ef.state === 'unconscious') return;

    ef.facing = pf.x >= ef.x ? 1 : -1;
    const dist = distance(ef.x, ef.y, pf.x, pf.y);
    const hpRatio = ef.hp / Math.max(1, ef.maxHp);
    const diffScale = isAlly
      ? {
          tier: 'dificil' as const,
          statMult: 1.08,
          hpMult: 1.0,
          dmgMult: 1.0,
          aiDecisionMin: 0.14,
          aiDecisionMax: 0.28,
          blockChance: 0.42,
          vanishChance: 0.22,
        }
      : this.resolveCombatDifficulty(cfg);

    const isEnraged = hpRatio < 0.35;
    const isApexTier =
      diffScale.tier === 'extremo' || diffScale.tier === 'chefe' || diffScale.tier === 'dificil';

    this.tryAiMidBattleTransformation(ef, pf, cfg, isAlly, diffScale.statMult);

    // High-aggression Z-Vanish counter when pressured!
    if (
      (pf.state === 'attack2' ||
        pf.state === 'attack3' ||
        pf.state === 'heavySmash' ||
        pf.state === 'launcher' ||
        pf.state === 'special') &&
      dist < 95 &&
      ef.attackCooldown <= 0 &&
      ef.ki >= 14 &&
      Math.random() < diffScale.vanishChance * (isEnraged ? 1.35 : 1) * dt * 11
    ) {
      ef.isBlocking = false;
      ef.ki -= 14;
      this.performZVanish(ef, pf, cfg);
      return;
    }

    // Immediate combo continuation — never stall mid-string!
    if (
      ef.comboWindow > 0 &&
      ef.comboStep > 0 &&
      ef.comboStep < 5 &&
      dist <= 96 &&
      ef.attackCooldown <= 0 &&
      !pf.isBlocking
    ) {
      ef.isBlocking = false;
      this.executeMeleeCombo(ef, pf, Math.random() < 0.45, cfg);
      return;
    }

    ef.aiDecisionTimer -= dt * (isEnraged ? 1.35 : 1);
    if (ef.aiDecisionTimer <= 0) {
      ef.aiDecisionTimer =
        diffScale.aiDecisionMin + Math.random() * (diffScale.aiDecisionMax - diffScale.aiDecisionMin);

      const readyTechs = ef.char.techniques.filter((id) => {
        const tech = TECHNIQUES[id];
        return Boolean(tech && (ef.cooldowns[id] ?? 0) <= 0 && ef.ki >= tech.kiCost);
      });

      if (
        (pf.state.startsWith('attack') || pf.state === 'heavyCharge' || pf.state === 'launcher') &&
        dist < 96 &&
        !ef.isBlocking &&
        Math.random() < diffScale.blockChance
      ) {
        ef.aiDesiredAction = 'block';
        const efIsOverwhelmedHenchman =
          (!isAlly && isHenchmanEnemy(ef.id) && cfg.difficulty !== 'chefe') ||
          this.getFighterCombatPowerLevel(pf) >= this.getFighterCombatPowerLevel(ef) * 2.4;
        ef.perfectGuardWindow = efIsOverwhelmedHenchman
          ? 0
          : diffScale.tier === 'extremo' || diffScale.tier === 'chefe'
          ? 0.16
          : diffScale.tier === 'dificil'
          ? 0.1
          : 0;
      } else if (dist > 140 && readyTechs.length > 0 && Math.random() < (isEnraged ? 0.68 : 0.48)) {
        ef.aiDesiredAction = 'ki';
      } else if (dist > 64) {
        ef.aiDesiredAction = 'approach';
      } else if (readyTechs.length > 0 && Math.random() < (isApexTier ? 0.34 : 0.2)) {
        ef.aiDesiredAction = 'ki';
      } else {
        // Never retreat passively — stay on top of the opponent!
        ef.aiDesiredAction = Math.random() < 0.88 ? 'approach' : 'circle';
      }
    }

    ef.isBlocking = ef.aiDesiredAction === 'block' && dist < 105 && pf.state !== 'idle';
    if (ef.isBlocking) {
      ef.state = 'block';
      return;
    }
    if (ef.aiDesiredAction === 'block') {
      ef.aiDesiredAction = 'approach';
    }

    if (pf.isFlying && !ef.isFlying && !cfg.noFlightAllowed && Math.random() < 0.08) {
      ef.isFlying = true;
    }

    const rageSpeedMult = isEnraged ? 1.15 : 1.0;
    const moveSpeed = (215 + ef.attrs.velocidade * 4.0) * diffScale.statMult * rageSpeedMult;
    const dirX = (pf.x - ef.x) / Math.max(1, dist);
    const dirY = (pf.y - ef.y) / Math.max(1, dist);

    // Punish blocking players with Charged Guard-Break Smash!
    if (
      pf.isBlocking &&
      dist <= 108 &&
      ef.attackCooldown <= 0 &&
      Math.random() < (isApexTier ? 0.72 : 0.42)
    ) {
      this.executeChargedHeavySmash(ef, pf, 0.85, cfg);
      return;
    }

    if (ef.aiDesiredAction === 'approach' || ef.aiDesiredAction === 'retreat') {
      ef.aiDesiredAction = 'approach';
      if (dist > 145 && ef.stamina >= 16 && ef.state !== 'dash' && ef.attackCooldown <= 0.15) {
        // Active Dash-in pursuit to close distance relentlessly
        ef.stamina -= 12;
        ef.state = 'dash';
        ef.stateTimer = 0;
        ef.vx = dirX * moveSpeed * 1.95;
        ef.vy = dirY * moveSpeed * 1.65;
        this.spawnAfterimage(ef.x, ef.y, ef.facing, this.getPlayerKiColor(ef), ef.isFlying);
      } else if (dist > 64) {
        ef.vx = dirX * moveSpeed;
        ef.vy = dirY * moveSpeed;
        ef.state = ef.isFlying ? 'fly' : 'run';
      } else if (ef.attackCooldown <= 0) {
        this.executeMeleeCombo(ef, pf, Math.random() < 0.45, cfg);
      }
    } else if (ef.aiDesiredAction === 'circle') {
      ef.vx = (-dirY * 0.75 + dirX * 0.55) * moveSpeed;
      ef.vy = (dirX * 0.75 + dirY * 0.55) * moveSpeed;
      ef.state = ef.isFlying ? 'fly' : 'run';
      if (dist <= 86 && ef.attackCooldown <= 0) {
        this.executeMeleeCombo(ef, pf, Math.random() < 0.4, cfg);
      }
    } else if (ef.aiDesiredAction === 'ki') {
      const readyTechs = ef.char.techniques.filter((id) => {
        const tech = TECHNIQUES[id];
        return Boolean(tech && (ef.cooldowns[id] ?? 0) <= 0 && ef.ki >= tech.kiCost);
      });
      if (ef.attackCooldown <= 0 && readyTechs.length > 0) {
        const chosenTech = readyTechs[Math.floor(Math.random() * readyTechs.length)];
        this.executeTechnique(ef, pf, chosenTech, cfg);
        ef.aiDesiredAction = 'approach';
      } else if (ef.attackCooldown <= 0 && ef.ki >= 10 && dist > 110) {
        // Quick Ki pressure shot if specials are on cooldown
        ef.ki -= 10;
        ef.state = 'kiBlast';
        ef.stateTimer = 0;
        ef.attackCooldown = 0.24;
        const len = Math.max(1, dist);
        this.spawnProjectile({
          owner: this.isPlayerSide(ef) ? 'player' : 'enemy',
          x: ef.x + ef.facing * 24,
          y: ef.y - 16,
          vx: ((pf.x - ef.x) / len) * 690,
          vy: ((pf.y - ef.y) / len) * 690,
          radius: 13,
          damage: 13 + ef.attrs.energiaKi * 0.74,
          color: this.getPlayerKiColor(ef),
          life: 1.25,
          isBeam: false,
        });
        soundEngine.playKiBlast(false);
        ef.aiDesiredAction = 'approach';
      } else {
        ef.aiDesiredAction = 'approach';
        if (dist > 64) {
          ef.vx = dirX * moveSpeed;
          ef.vy = dirY * moveSpeed;
          ef.state = ef.isFlying ? 'fly' : 'run';
        }
      }
    }
  }

  private tryAiMidBattleTransformation(
    fighter: CombatFighter,
    opponent: CombatFighter,
    cfg: CombatSessionConfig,
    isAlly: boolean,
    statMult: number
  ): void {
    if (this.fusionDanceActive || this.combatEnded) return;
    if (!isAlly && cfg.mode === 'training' && cfg.trainingFocus !== 'transformacoes') return;
    if ((fighter.aiTransformCooldown ?? 0) > 0) return;

    const allowed = getFighterAllowedTransformations(
      fighter.id,
      this.progress?.unlockedTransformations || ['base', 'ssj']
    );
    if (allowed.length <= 1) return;

    const curIdx = Math.max(0, allowed.indexOf(fighter.transformation));
    if (curIdx >= allowed.length - 1) return;

    const hpRatio = fighter.hp / Math.max(1, fighter.maxHp);
    let desiredIdx = curIdx;

    if (isAlly) {
      const playerTransformed =
        this.playerFighter && this.playerFighter.transformation !== 'base';
      const foeTransformed = opponent.transformation !== 'base';
      if (this.combatTimer >= 3.5 || playerTransformed || foeTransformed || hpRatio < 0.88) {
        desiredIdx = Math.max(desiredIdx, 1);
      }
      if (
        allowed.length > 2 &&
        (hpRatio < 0.65 ||
          cfg.difficulty === 'chefe' ||
          opponent.transformation === 'ssj2' ||
          opponent.transformation === 'ssj3' ||
          this.combatTimer >= 9)
      ) {
        desiredIdx = Math.max(desiredIdx, 2);
      }
      if (
        allowed.length > 3 &&
        (hpRatio < 0.42 || (cfg.difficulty === 'chefe' && this.combatTimer >= 15))
      ) {
        desiredIdx = Math.max(desiredIdx, 3);
      }
    } else {
      if (hpRatio < 0.78) desiredIdx = Math.max(desiredIdx, 1);
      if (allowed.length > 2 && hpRatio < 0.52) desiredIdx = Math.max(desiredIdx, 2);
      if (allowed.length > 3 && hpRatio < 0.3) desiredIdx = Math.max(desiredIdx, 3);
    }

    if (desiredIdx <= curIdx) return;
    const targetForm = allowed[curIdx + 1];
    const def = TRANSFORMATIONS[targetForm];
    const reqKi = Math.max(20, Math.round(def.minKiToActivate * 0.7));
    if (fighter.ki < reqKi) return;

    fighter.transformation = targetForm;
    fighter.state = 'transform';
    fighter.stateTimer = 0;
    fighter.invulnTimer = 0.7;
    fighter.aiTransformCooldown = 6.5;

    const surgeHeal = Math.max(14, Math.round(fighter.maxHp * (isAlly ? 0.14 : 0.1)));
    fighter.hp = Math.min(fighter.maxHp, fighter.hp + surgeHeal);
    fighter.ki = Math.min(fighter.maxKi, fighter.ki + 25);

    const scaled = getCharacterScaledAttributes(fighter.char.baseStats, fighter.level, targetForm);
    fighter.attrs = {
      forca: Math.round(scaled.forca * statMult),
      velocidade: Math.round(scaled.velocidade * statMult),
      defesa: Math.round(scaled.defesa * statMult),
      energiaKi: Math.round(scaled.energiaKi * statMult),
      resistencia: Math.round(scaled.resistencia * statMult),
    };

    const tierSound =
      targetForm === 'ssj' || targetForm === 'oozaru'
        ? 1
        : targetForm === 'ikari' || targetForm === 'ssj2'
        ? 2
        : 3;
    soundEngine.playTransform(tierSound);
    this.camera.triggerShake(9, 0.28);
    this.speedLinesTimer = Math.max(this.speedLinesTimer, 0.48);
    this.spawnShockwave(fighter.x, fighter.y - 16, '#FFFFFF', 145);
    this.spawnShockwave(fighter.x, fighter.y - 16, def.auraColor, 115);
    this.spawnBurst(fighter.x, fighter.y - 14, def.auraColor, 26);
    this.auraParticles.emitTransformationBurst(
      fighter.x,
      fighter.y,
      fighter.isFlying,
      targetForm,
      def.auraColor,
      this.getParticleQualityMultiplier()
    );
    this.spawnFloatingText(
      fighter.x,
      fighter.y - 76,
      `${fighter.char.name}: ${def.name}! (+${surgeHeal} HP)`,
      def.auraColor
    );
    if (isAlly) {
      this.cutInStripTimer = 0.9;
      this.cutInStripLabel = `${fighter.char.name.toUpperCase()} · ${def.name.toUpperCase()}!`;
      this.cutInStripColor = def.auraColor;
    }
  }

  private getFighterCombatPowerLevel(f: CombatFighter): number {
    if (f.id === 'felipe' && this.progress) {
      return calculatePowerLevel(
        f.level,
        this.progress.attributes,
        this.inventory,
        this.equipment,
        f.transformation,
        this.progress.unlockedSkills
      );
    }
    const baseScaled = getCharacterScaledAttributes(f.char.baseStats, f.level, 'base');
    const statMult = f.combatStatMult ?? 1;
    const unTransformedAttrs: Attributes = {
      forca: Math.round(baseScaled.forca * statMult),
      velocidade: Math.round(baseScaled.velocidade * statMult),
      defesa: Math.round(baseScaled.defesa * statMult),
      energiaKi: Math.round(baseScaled.energiaKi * statMult),
      resistencia: Math.round(baseScaled.resistencia * statMult),
    };
    return calculatePowerLevel(
      f.level,
      unTransformedAttrs,
      [],
      { trajeId: null, acessorioId: null },
      f.transformation
    );
  }

  private applyDamage(
    attacker: CombatFighter,
    defender: CombatFighter,
    rawDamage: number,
    heavy: boolean,
    color: string
  ): boolean {
    if (defender.invulnTimer > 0) return false;

    const attackerPL = this.getFighterCombatPowerLevel(attacker);
    const defenderPL = this.getFighterCombatPowerLevel(defender);
    const isBossBattle =
      this.combatConfig?.difficulty === 'chefe' || this.combatConfig?.mode === 'boss_rush';
    const overwhelm = computePowerOverwhelmCombatScale({
      attackerPowerLevel: attackerPL,
      defenderPowerLevel: defenderPL,
      attackerTransformation: attacker.transformation,
      attackerId: attacker.id,
      defenderId: defender.id,
      isBossBattle,
    });

    if (defender.isBlocking && defender.perfectGuardWindow > 0) {
      if (overwhelm.disablePerfectGuard) {
        defender.perfectGuardWindow = 0;
      } else {
        soundEngine.playBlock();
        this.spawnShockwave(defender.x, defender.y - 16, '#38BDF8', 78);
        this.spawnBurst(defender.x, defender.y - 16, '#38BDF8', 16);
        this.spawnFloatingText(defender.x, defender.y - 68, 'Contra-Ataque!', '#38BDF8');
        attacker.state = 'hitstun';
        attacker.stateTimer = 0;
        attacker.vx = -attacker.facing * 290;
        this.hitStopTimer = 0.06;
        const counterDmg = Math.round(16 + defender.attrs.forca * 0.52);
        attacker.hp = Math.max(1, attacker.hp - counterDmg);
        if (defender === this.playerFighter) {
          this.combatPerfectGuards += 1;
          this.setMoveCallout('Contra-Ataque Perfeito!');
          if (this.combatConfig?.trainingFocus === 'defesa') {
            this.incrementTrainingProgress(this.combatConfig, 1);
          }
        }
        return false;
      }
    }

    if (defender.isBlocking && (heavy || overwhelm.plRatio >= 4.0) && overwhelm.autoBreakGuardOnHeavy) {
      defender.isBlocking = false;
      defender.perfectGuardWindow = 0;
      soundEngine.playGuardBreak();
      this.spawnShockwave(defender.x, defender.y - 16, '#F97316', 105);
      this.spawnFloatingText(defender.x, defender.y - 72, 'Guarda Esmagada!', '#F97316');
    }

    const diffMult =
      !this.isPlayerSide(attacker) && this.combatConfig
        ? this.resolveCombatDifficulty(this.combatConfig).dmgMult
        : 1.0;
    const pacingDmgScale =
      this.combatConfig && this.combatConfig.mode !== 'training'
        ? this.isPlayerSide(attacker)
          ? 1.0
          : 0.84
        : 1.0;

    const effectiveDefesa = defender.attrs.defesa * (1 - overwhelm.armorBypass);
    let finalDmg =
      rawDamage *
      overwhelm.transformationPotency *
      overwhelm.overwhelmMult *
      overwhelm.incomingHenchmanReduction *
      diffMult *
      pacingDmgScale *
      (100 / (100 + effectiveDefesa * 1.4));
    if (defender.isBlocking) {
      finalDmg *= overwhelm.guardChipMult;
      soundEngine.playBlock();
      this.spawnFloatingText(defender.x, defender.y - 54, `Defendido -${Math.round(finalDmg)}`, '#94A3B8');
      if (defender === this.playerFighter && this.combatConfig?.trainingFocus === 'defesa') {
        this.incrementTrainingProgress(this.combatConfig, 1);
      }
    } else {
      soundEngine.playHit(heavy);
      defender.isBlocking = false;
      defender.activeStrike = undefined;
      defender.aiDesiredAction = 'approach';
      defender.state = 'hitstun';
      defender.stateTimer = 0;
      defender.expression = 'ferido';
      defender.consecutiveHitsTaken += 1;
      const nextComboCount = attacker === this.playerFighter ? attacker.comboHitsLanded + 1 : 0;
      const isComboStreak = nextComboCount >= 2;
      if (heavy || isComboStreak) {
        const shakeForce = heavy
          ? Math.min(13, 7.5 + nextComboCount * 0.7)
          : Math.min(6.5, 2.8 + nextComboCount * 0.75);
        const shakeDur = heavy ? 0.22 : 0.13;
        this.camera.triggerShake(shakeForce, shakeDur, attacker.facing, heavy ? -0.2 : 0);
        if (heavy && this.settings.cameraZoomEffects) {
          this.camera.triggerImpactZoom(1.13, 0.22);
        }
      } else if (attacker === this.playerFighter) {
        this.camera.triggerShake(2.6, 0.1, attacker.facing, 0);
      }
      this.spawnImpactSparks(
        defender.x,
        defender.y - 16,
        color,
        heavy ? 14 + Math.min(10, nextComboCount * 2) : 6 + Math.min(8, nextComboCount * 2),
        attacker.facing,
        heavy ? 1.25 : 0.95
      );
      this.spawnFloatingText(defender.x, defender.y - 56, `-${Math.round(finalDmg)}`, color);

      // Evasive Burst protection after 3 consecutive hits for player (or 5 on strong enemies) to prevent infinite stun-locks
      if (defender === this.playerFighter && defender.consecutiveHitsTaken >= 3) {
        defender.consecutiveHitsTaken = 0;
        defender.invulnTimer = 0.6;
        defender.state = defender.isFlying ? 'fly' : 'idle';
        defender.stateTimer = 0;
        attacker.vx = -attacker.facing * 350;
        attacker.attackCooldown = 0.58;
        this.spawnShockwave(defender.x, defender.y - 16, '#38BDF8', 115);
        this.spawnFloatingText(defender.x, defender.y - 78, 'Repulsão Evasiva!', '#38BDF8');
        this.setMoveCallout('Repulsão Evasiva Automática! (Espaço/Defesa escapa antes)');
      } else if (
        !this.isPlayerSide(defender) &&
        !overwhelm.disableEvasiveBurst &&
        defender.consecutiveHitsTaken >= 5 &&
        this.combatConfig?.mode !== 'training'
      ) {
        defender.consecutiveHitsTaken = 0;
        defender.invulnTimer = 0.45;
        defender.state = defender.isFlying ? 'fly' : 'idle';
        defender.stateTimer = 0;
        defender.attackCooldown = 0.14;
        attacker.vx = -attacker.facing * 290;
        this.spawnShockwave(defender.x, defender.y - 16, defender.char.auraColor, 105);
        this.spawnFloatingText(defender.x, defender.y - 74, 'Contra-Impulso!', '#F59E0B');
      }
    }

    const rounded = Math.max(1, Math.round(finalDmg));
    defender.hp = Math.max(0, defender.hp - rounded);

    if (defender === this.playerFighter) {
      this.playerTotalDamageTaken += rounded;
      if (
        this.combatConfig?.challenge?.maxDamageTakenRatio !== undefined &&
        this.playerTotalDamageTaken / defender.maxHp > this.combatConfig.challenge.maxDamageTakenRatio
      ) {
        this.finishCombat(false, 'Dano recebido excedeu o limite permitido pelo desafio!');
      }
    }

    if (attacker === this.playerFighter) {
      this.combatDamageDealt += rounded;
      if (!defender.isBlocking) {
        attacker.comboHitsLanded += 1;
        attacker.comboResetTimer = 2.1;
        this.combatMaxCombo = Math.max(this.combatMaxCombo, attacker.comboHitsLanded);
      }
    }

    this.spawnBurst(defender.x, defender.y - 16, color, heavy ? 16 : 8);
    return true;
  }

  private spawnProjectile(p: Omit<KiProjectile, 'id' | 'maxLife' | 'originX' | 'originY'>): void {
    this.projectiles.push({
      ...p,
      id: this.nextProjectileId++,
      maxLife: p.life,
      originX: p.x,
      originY: p.y,
    });
  }

  private updateProjectiles(
    dt: number,
    arena: RegionDef,
    pf: CombatFighter,
    ef: CombatFighter
  ): void {
    // Mid-air projectile / interactive beam struggle clash check
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const a = this.projectiles[i];
      if (!a) continue;
      for (let j = i - 1; j >= 0; j--) {
        const b = this.projectiles[j];
        if (!b || a.owner === b.owner) continue;
        const clashRadius = a.isBeam && b.isBeam ? a.radius + b.radius + 14 : a.radius + b.radius + 6;
        if (distance(a.x, a.y, b.x, b.y) < clashRadius) {
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          const playerProj = a.owner === 'player' ? a : b;
          const enemyProj = a.owner === 'enemy' ? a : b;

          if (a.isBeam && b.isBeam && !this.beamStruggle) {
            this.beamStruggle = createBeamStruggle(
              mx,
              my,
              playerProj.color,
              enemyProj.color,
              playerProj.damage,
              enemyProj.damage
            );
            soundEngine.playGuardBreak();
            this.camera.triggerShake(10, 0.25);
            this.spawnShockwave(mx, my, '#FACC15', 110);
            this.spawnFloatingText(mx, my - 36, 'CHOQUE DE PODERES!', '#FACC15');
            this.projectiles.splice(i, 1);
            this.projectiles.splice(j, 1);
            return;
          }

          this.spawnShockwave(mx, my, '#FACC15', 74);
          this.spawnBurst(mx, my, '#FFFFFF', 18);
          soundEngine.playGuardBreak();
          this.spawnFloatingText(mx, my - 26, 'Choque de Ki!', '#FACC15');
          this.projectiles.splice(i, 1);
          this.projectiles.splice(j, 1);
          i--;
          break;
        }
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.life -= dt;

      // Check collision against destructible arena props
      let hitProp = false;
      for (const prop of this.arenaProps) {
        if (prop.destroyed) continue;
        if (distance(proj.x, proj.y, prop.x, prop.y - 8) < proj.radius + prop.radius) {
          const broke = damageArenaProp(prop, proj.isBeam ? 55 : 26);
          this.spawnBurst(proj.x, proj.y, proj.color, 10);
          if (broke) {
            soundEngine.playRockShatter();
            this.spawnShockwave(prop.x, prop.y, '#CBD5E1', 64);
            this.spawnBurst(prop.x, prop.y - 8, '#94A3B8', 18);
            this.arenaCraters.push({ x: prop.x, y: prop.y + 8, radius: 34, alpha: 0.5 });
          } else {
            soundEngine.playHit(false);
          }
          hitProp = true;
          break;
        }
      }
      if (hitProp) {
        this.projectiles.splice(i, 1);
        continue;
      }

      const candidateTargets =
        proj.owner === 'player' ? this.getLivingEnemies() : this.getLivingHeroes();
      const attacker = proj.owner === 'player' ? pf : ef;
      const target = candidateTargets.find(
        (t) => distance(proj.x, proj.y, t.x, t.y - 14) < proj.radius + t.radius + 8
      );
      if (target) {
        // Perfect Guard deflects Ki blasts!
        if (!proj.isBeam && target.isBlocking && target.perfectGuardWindow > 0) {
          proj.owner = proj.owner === 'player' ? 'enemy' : 'player';
          proj.vx = -proj.vx * 1.2;
          proj.vy = -proj.vy * 1.2;
          proj.damage *= 1.2;
          proj.life = 1.0;
          soundEngine.playVanish();
          this.spawnShockwave(proj.x, proj.y, '#38BDF8', 68);
          this.spawnFloatingText(target.x, target.y - 68, 'Ki Desviado!', '#38BDF8');
          if (target === this.playerFighter) {
            this.setMoveCallout('Ki Desviado com Guarda Perfeita!');
          }
          continue;
        }

        this.applyDamage(attacker, target, proj.damage, proj.isBeam, proj.color);
        if (proj.isBeam) {
          this.hitStopTimer = 0.05;
          this.spawnShockwave(proj.x, proj.y, proj.color, 90);
          this.arenaCraters.push({ x: target.x, y: target.y + 10, radius: 38, alpha: 0.56 });
          if (this.arenaCraters.length > 8) this.arenaCraters.shift();
        }
        if (proj.owner === 'player' && this.combatConfig?.trainingFocus === 'ki') {
          this.incrementTrainingProgress(this.combatConfig, 1);
        }
        this.spawnBurst(proj.x, proj.y, proj.color, proj.isBeam ? 22 : 11);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (
        proj.life <= 0 ||
        proj.x < 0 ||
        proj.x > arena.width ||
        proj.y < 0 ||
        proj.y > arena.height
      ) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private incrementTrainingProgress(cfg: CombatSessionConfig, delta: number): void {
    if (cfg.mode !== 'training' || !cfg.trainingTarget) return;
    this.trainingProgress = Math.min(cfg.trainingTarget, this.trainingProgress + delta);
    if (this.trainingProgress >= cfg.trainingTarget && !this.combatEnded) {
      this.spawnFloatingText(
        this.playerFighter!.x,
        this.playerFighter!.y - 80,
        'Meta de Treinamento Concluída!',
        '#10B981'
      );
      this.finishCombat(true);
    }
  }

  private finishCombat(won: boolean, challengeFailedReason?: string): void {
    if (this.combatEnded || !this.combatConfig || !this.playerFighter) return;
    this.combatEnded = true;
    const cfg = this.combatConfig;

    let finalWon = won;
    let failReason = challengeFailedReason;
    if (won && cfg.challenge?.requireTransformation && !this.playerUsedTransform) {
      finalWon = false;
      failReason = 'Você precisava ativar uma Transformação Saiyajin durante a luta!';
    }
    this.lastCombatWon = finalWon;

    if (finalWon) {
      soundEngine.playVictory();
    }
    if (cfg.mode === 'story' || cfg.mode === 'boss_rush' || cfg.mode === 'tournament') {
      soundEngine.setAmbientMood(finalWon ? 'victory_calm' : 'ominous', {
        ducked: false,
        fadeSec: 0.9,
      });
      soundEngine.playCutsceneTransitionSfx('after', finalWon);
      if (cfg.mode === 'story' && cfg.titleLabel) {
        this.transitionCaption = {
          title: finalWon ? `${cfg.titleLabel} — Concluído` : `${cfg.titleLabel} — Reviravolta`,
          subtitle: finalWon ? 'Retornando à narrativa...' : 'Reagrupando energias...',
        };
        this.transitionCaptionDuration = 2.5;
        this.transitionCaptionTimer = 2.5;
      }
    }

    const totalFusionSteps = this.fusionSequence.length;
    const fusionAccuracy =
      totalFusionSteps > 0
        ? Math.round(
            ((this.fusionPerfectHits + this.fusionMinorMistakes * 0.65) / totalFusionSteps) * 100
          )
        : 0;

    if (
      cfg.trainingFocus === 'transformacoes' &&
      (finalWon || (cfg.trainingTarget && this.trainingProgress >= cfg.trainingTarget)) &&
      this.playerFighter.id === 'felipe'
    ) {
      const unlocked = this.progress?.unlockedTransformations ?? ['base'];
      const focusForm: TransformationId =
        this.playerFighter.transformation !== 'base'
          ? this.playerFighter.transformation
          : unlocked.length > 1
          ? unlocked[unlocked.length - 1]
          : 'base';
      this.combatTransformMasteryGains[focusForm] =
        (this.combatTransformMasteryGains[focusForm] ?? 0) + 45;
    }

    const report: CombatEndReport = {
      won: finalWon,
      mode: cfg.mode,
      enemyId: cfg.enemyId,
      elapsedSec: Math.round(this.combatTimer),
      damageTakenRatio: this.playerTotalDamageTaken / Math.max(1, this.playerFighter.maxHp),
      usedKiAttack: this.playerUsedKi,
      usedTransformation: this.playerUsedTransform,
      trainingCompleted: Boolean(cfg.trainingTarget && this.trainingProgress >= cfg.trainingTarget),
      challengeFailedReason: failReason,
      totalDamageDealt: Math.round(this.combatDamageDealt),
      maxCombo: this.combatMaxCombo,
      perfectGuards: this.combatPerfectGuards,
      zVanishes: this.combatZVanishes,
      techniqueUsesMap: { ...this.combatTechniqueUses },
      transformationMasteryGains: { ...this.combatTransformMasteryGains },
      fusionOutcome: this.fusionOutcome ?? undefined,
      fusionStats: this.fusionDanceActive
        ? {
            perfectHits: this.fusionPerfectHits,
            minorMistakes: this.fusionMinorMistakes,
            misses: this.fusionMisses,
            accuracyPct: fusionAccuracy,
          }
        : undefined,
    };

    this.pendingCombatEndReport = report;
    this.pendingCombatEndSent = false;
    this.postCombatWon = finalWon;

    const outroBeats = (cfg.battleScenes || []).filter(
      (b) =>
        b.trigger === 'outro' &&
        (!b.outcomeFilter ||
          b.outcomeFilter === 'always' ||
          (b.outcomeFilter === 'won' && finalWon) ||
          (b.outcomeFilter === 'lost' && !finalWon))
    );

    if (outroBeats.length > 0 && !this.fusionDanceActive) {
      for (const b of outroBeats) {
        this.playBattleCutscene(b, 'after');
      }
    } else if (
      !this.fusionDanceActive &&
      (cfg.mode === 'story' ||
        cfg.mode === 'boss_rush' ||
        cfg.mode === 'tournament' ||
        Boolean(cfg.teamFormatLabel))
    ) {
      this.cutscenePhase = 'after';
      this.postCombatAnimDuration = 2.1;
      this.postCombatAnimTimer = 2.1;
    } else {
      this.cutscenePhase = 'after';
      this.postCombatAnimDuration = 1.25;
      this.postCombatAnimTimer = 1.25;
    }
  }

  private getPlayerFormMastery(fighterId: string, formId: TransformationId) {
    if (fighterId !== 'felipe') {
      return getTransformationMasteryModifiers(undefined, formId);
    }
    return getTransformationMasteryModifiers(this.progress?.transformationMastery, formId);
  }

  private getEffectiveTransformActivationKi(fighterId: string, formId: TransformationId): number {
    if (formId === 'base') return 0;
    const def = TRANSFORMATIONS[formId];
    const mods = this.getPlayerFormMastery(fighterId, formId);
    return Math.max(1, Math.round(def.minKiToActivate * mods.activationCostMult));
  }

  private addCombatTransformationMasteryFraction(formId: TransformationId, amount: number): void {
    const next = (this.combatTransformMasteryAccum[formId] ?? 0) + amount;
    const whole = Math.floor(next);
    this.combatTransformMasteryAccum[formId] = next - whole;
    if (whole > 0) {
      this.combatTransformMasteryGains[formId] =
        (this.combatTransformMasteryGains[formId] ?? 0) + whole;
    }
  }

  private beginTransformationSequence(
    target: TransformationId,
    inExplore: boolean,
    x: number,
    y: number,
    isFlying: boolean,
    speedMult = 1,
    specialAnim = false
  ): void {
    const def = TRANSFORMATIONS[target];
    this.transformTargetId = target;
    this.transformInExplore = inExplore;
    this.transformSpecialAnim = specialAnim;
    this.transformApplied = false;
    this.transformPulseAccum = 0;
    this.transformOriginX = x;
    this.transformOriginY = y;
    this.transformIsFlying = isFlying;
    this.transformAnimDuration = (inExplore ? 1.45 : 1.65) / Math.max(1, speedMult);
    this.transformAnimTimer = this.transformAnimDuration;
    this.camera.triggerShake(specialAnim ? 7 : 5, 0.35);
    this.speedLinesTimer = Math.max(this.speedLinesTimer, specialAnim ? 0.8 : 0.55);
    this.spawnShockwave(x, y - 14, specialAnim ? '#FFFFFF' : def.auraColor, specialAnim ? 105 : 80);
    soundEngine.playWhoosh(true);
  }

  private onCombatTransformationApplied(
    cfg: CombatSessionConfig,
    pf: CombatFighter,
    target: TransformationId
  ): void {
    const def = TRANSFORMATIONS[target];
    const isMasterySpecial = this.transformSpecialAnim;
    this.playerUsedTransform = true;
    if (pf.id === 'felipe') {
      const activationGain = cfg.mode === 'training' ? 20 : 12;
      this.combatTransformMasteryGains[target] =
        (this.combatTransformMasteryGains[target] ?? 0) + activationGain;
    }
    soundEngine.playTransform(
      target === 'ssj' || target === 'oozaru'
        ? 1
        : target === 'ikari' || target === 'ssj2'
        ? 2
        : 3
    );
    this.camera.triggerShake(isMasterySpecial ? 16 : 13, 0.42);
    this.speedLinesTimer = isMasterySpecial ? 1.15 : 0.95;
    this.impactFlashTimer = isMasterySpecial ? 0.3 : 0.24;
    this.impactFlashColor = '#FFFFFF';
    if (this.settings.cameraZoomEffects) {
      this.camera.triggerImpactZoom(isMasterySpecial ? 1.28 : 1.22, 0.52);
    }
    this.spawnShockwave(pf.x, pf.y - 16, '#FFFFFF', isMasterySpecial ? 225 : 180);
    this.spawnShockwave(pf.x, pf.y - 16, def.auraColor, isMasterySpecial ? 175 : 145);
    if (isMasterySpecial) {
      this.spawnShockwave(pf.x, pf.y - 16, def.auraInnerColor, 125);
      this.spawnBurst(pf.x, pf.y - 16, '#FFFFFF', 20);
    }
    this.spawnBurst(pf.x, pf.y - 12, def.auraColor, 36);
    this.auraParticles.emitTransformationBurst(
      pf.x,
      pf.y,
      pf.isFlying,
      target,
      this.getPlayerKiColor(pf),
      this.getParticleQualityMultiplier() * (isMasterySpecial ? 1.35 : 1)
    );
    this.spawnFloatingText(
      pf.x,
      pf.y - 78,
      isMasterySpecial ? `Maestria Nv.3 · ${def.name}!` : `${def.name}!`,
      def.auraColor
    );
    this.setMoveCallout(
      isMasterySpecial ? `Maestria Nv.3: ${def.name}` : `Transformação: ${def.name}`
    );
    if (cfg.trainingFocus === 'transformacoes') {
      this.incrementTrainingProgress(cfg, 1);
    }
  }

  private advanceTransformationSequence(
    dt: number,
    x: number,
    y: number,
    isFlying: boolean,
    onErupt: () => void
  ): void {
    if (this.transformAnimTimer <= 0) return;
    this.transformAnimTimer = Math.max(0, this.transformAnimTimer - dt);
    this.transformOriginX = x;
    this.transformOriginY = y;
    this.transformIsFlying = isFlying;
    const def = TRANSFORMATIONS[this.transformTargetId];
    const progress = clamp(
      1 - this.transformAnimTimer / Math.max(0.1, this.transformAnimDuration),
      0,
      1
    );

    this.transformPulseAccum += dt;
    if (this.transformPulseAccum >= 0.16) {
      this.transformPulseAccum = 0;
      const radius = this.transformApplied ? (this.transformSpecialAnim ? 160 : 135) : 74;
      this.spawnShockwave(x, y - 14, this.transformApplied ? def.auraColor : '#FFFFFF', radius);
      this.spawnBurst(x, y - 16, def.auraColor, this.transformSpecialAnim ? 14 : 10);
    }

    if (progress >= 0.44 && !this.transformApplied) {
      this.transformApplied = true;
      onErupt();
      if (this.transformInExplore) {
        soundEngine.playTransform(
          this.transformTargetId === 'ssj' || this.transformTargetId === 'oozaru'
            ? 1
            : this.transformTargetId === 'ikari' || this.transformTargetId === 'ssj2'
            ? 2
            : 3
        );
        this.camera.triggerShake(this.transformSpecialAnim ? 14 : 11, 0.36);
        this.speedLinesTimer = this.transformSpecialAnim ? 1.0 : 0.8;
        this.impactFlashTimer = this.transformSpecialAnim ? 0.28 : 0.22;
        this.impactFlashColor = '#FFFFFF';
        this.spawnShockwave(x, y - 16, '#FFFFFF', this.transformSpecialAnim ? 200 : 160);
        this.spawnShockwave(x, y - 16, def.auraColor, this.transformSpecialAnim ? 155 : 125);
        if (this.transformSpecialAnim) {
          this.spawnShockwave(x, y - 16, def.auraInnerColor, 115);
          this.spawnBurst(x, y - 16, '#FFFFFF', 18);
        }
        this.spawnBurst(x, y - 12, def.auraColor, 30);
        this.auraParticles.emitTransformationBurst(
          x,
          y,
          isFlying,
          this.transformTargetId,
          def.auraColor,
          this.getParticleQualityMultiplier() * (this.transformSpecialAnim ? 1.3 : 1)
        );
        this.spawnFloatingText(
          x,
          y - 74,
          this.transformSpecialAnim ? `Maestria Nv.3 · ${def.name}!` : `${def.name}!`,
          def.auraColor
        );
      }
    }
  }

  private isFusionSyncConfig(cfg?: CombatSessionConfig | null): boolean {
    if (!cfg) return false;
    return Boolean(
      cfg.isFusionTraining ||
        cfg.trainingFocus === 'fusao' ||
        cfg.challenge?.isFusionTraining
    );
  }

  private buildFusionSequence(stepCount: number): Array<{
    dir: FusionDirection;
    targetTime: number;
    status: 'pending' | 'perfect' | 'good' | 'miss';
    label: string;
  }> {
    const pattern: FusionDirection[] = [
      'left',
      'right',
      'up',
      'down',
      'left',
      'up',
      'right',
      'down',
      'left',
      'right',
    ];
    const cueLabels = [
      'FUU...',
      '...SÃO...',
      'PASSO!',
      'GIRO!',
      'ÂNGULO!',
      'ALINHAR!',
      'SIMETRIA!',
      'DEDOS...',
      'QUASE!',
      'HAA!!',
    ];
    const items: Array<{
      dir: FusionDirection;
      targetTime: number;
      status: 'pending' | 'perfect' | 'good' | 'miss';
      label: string;
    }> = [];
    for (let i = 0; i < stepCount; i++) {
      const dir = pattern[i % pattern.length];
      // Land each cue right on odd soundtrack beats starting at beat 3
      const beatNumber = 3 + i * 2;
      const targetTime = beatNumber * this.fusionBeatInterval;
      const label = i === stepCount - 1 ? 'HAA!!' : cueLabels[i % (cueLabels.length - 1)];
      items.push({ dir, targetTime, status: 'pending', label });
    }
    return items;
  }

  public triggerFusionDirectionInput(dir: FusionDirection): void {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    const cfg = this.combatConfig;
    if (!this.fusionDanceActive || !pf || !ef || !cfg || this.combatEnded || this.fusionOutcome) {
      return;
    }
    this.processFusionDirectionalPress(dir, pf, ef, cfg);
  }

  private readFusionDirectionInput(): FusionDirection | null {
    const kb = this.settings.keyBindings;
    if (this.input.wasAnyPressed([kb.moveUp, 'ArrowUp', 'KeyW'])) return 'up';
    if (this.input.wasAnyPressed([kb.moveDown, 'ArrowDown', 'KeyS'])) return 'down';
    if (this.input.wasAnyPressed([kb.moveLeft, 'ArrowLeft', 'KeyA'])) return 'left';
    if (this.input.wasAnyPressed([kb.moveRight, 'ArrowRight', 'KeyD'])) return 'right';
    return null;
  }

  private processFusionDirectionalPress(
    pressedDir: FusionDirection,
    pf: CombatFighter,
    ef: CombatFighter,
    cfg: CombatSessionConfig
  ): void {
    const cue = this.fusionSequence[this.fusionActiveCueIdx];
    if (!cue || cue.status !== 'pending') return;

    const delta = this.combatTimer - cue.targetTime;
    // Ignore accidental taps way before the upcoming beat window
    if (delta < -0.52) {
      this.fusionEarlyErrors += 1;
      this.fusionJudgeText = 'CEDO DEMAIS!';
      this.fusionJudgeColor = '#FB923C';
      this.fusionJudgeTimer = 0.55;
      this.fusionSyncQuality = clamp(this.fusionSyncQuality - 5, 10, 100);
      soundEngine.playFusionJudge('miss');
      return;
    }

    this.fusionPlayerPoseDir = pressedDir;
    this.fusionEnemyPoseDir = cue.dir;
    this.fusionPoseTimer = 0.42;

    if (pressedDir === cue.dir && Math.abs(delta) <= 0.19) {
      cue.status = 'perfect';
      this.fusionPerfectHits += 1;
      this.fusionSyncQuality = clamp(this.fusionSyncQuality + 13, 10, 100);
      this.fusionJudgeText = 'PERFEITO!';
      this.fusionJudgeColor = '#38BDF8';
      this.fusionJudgeTimer = 0.75;
      soundEngine.playFusionJudge('perfect');
      this.spawnShockwave((pf.x + ef.x) * 0.5, pf.y - 18, '#38BDF8', 88);
      this.spawnBurst(pf.x, pf.y - 18, '#FACC15', 10);
      this.spawnBurst(ef.x, ef.y - 18, '#38BDF8', 10);
      this.spawnFloatingText(pf.x, pf.y - 72, `${cue.label} PERFEITO!`, '#38BDF8');
      if (cfg.trainingFocus === 'fusao') {
        this.trainingProgress = Math.min(cfg.trainingTarget || 8, this.trainingProgress + 1);
      }
      this.fusionActiveCueIdx += 1;
    } else if (pressedDir === cue.dir && Math.abs(delta) <= 0.44) {
      cue.status = 'good';
      this.fusionMinorMistakes += 1;
      if (delta < 0) this.fusionEarlyErrors += 1;
      else this.fusionLateErrors += 1;
      this.fusionSyncQuality = clamp(this.fusionSyncQuality + 4, 10, 100);
      this.fusionJudgeText = delta < 0 ? 'BOM · UM POUCO CEDO' : 'BOM · UM POUCO ATRASADO';
      this.fusionJudgeColor = '#FACC15';
      this.fusionJudgeTimer = 0.75;
      soundEngine.playFusionJudge('good');
      this.spawnShockwave(pf.x, pf.y - 18, '#FACC15', 56);
      this.spawnFloatingText(pf.x, pf.y - 68, `${cue.label} BOM`, '#FACC15');
      if (cfg.trainingFocus === 'fusao') {
        this.trainingProgress = Math.min(cfg.trainingTarget || 8, this.trainingProgress + 1);
      }
      this.fusionActiveCueIdx += 1;
    } else {
      cue.status = 'miss';
      this.fusionMisses += 1;
      if (delta < 0) this.fusionEarlyErrors += 1;
      else this.fusionLateErrors += 1;
      this.fusionSyncQuality = clamp(this.fusionSyncQuality - 14, 10, 100);
      this.fusionJudgeText = 'DESVIO DE ÂNGULO!';
      this.fusionJudgeColor = '#EF4444';
      this.fusionJudgeTimer = 0.8;
      pf.expression = 'surpreso';
      soundEngine.playFusionJudge('miss');
      this.spawnFloatingText(pf.x, pf.y - 68, 'Errou a Direção!', '#EF4444');
      this.fusionActiveCueIdx += 1;
    }
  }

  private updateFusionDanceMiniGame(
    dt: number,
    pf: CombatFighter,
    ef: CombatFighter,
    cfg: CombatSessionConfig
  ): void {
    const arena = REGIONS[cfg.arenaRegion];
    const centerX = arena.width * 0.5;
    const centerY = arena.height * 0.56;

    if (this.fusionJudgeTimer > 0) {
      this.fusionJudgeTimer = Math.max(0, this.fusionJudgeTimer - dt);
    }
    if (this.fusionPoseTimer > 0) {
      this.fusionPoseTimer = Math.max(0, this.fusionPoseTimer - dt);
    }

    // Soundtrack rhythmic beat clock (fires Web Audio beat synced to cues)
    this.fusionBeatTimer += dt;
    while (this.fusionBeatTimer >= this.fusionBeatInterval) {
      this.fusionBeatTimer -= this.fusionBeatInterval;
      if (!this.fusionOutcome && !this.combatEnded) {
        const isCueBeat = this.fusionBeatCount >= 3 && (this.fusionBeatCount - 3) % 2 === 0;
        soundEngine.playFusionSoundtrackBeat(this.fusionBeatCount, isCueBeat);
      }
      this.fusionBeatCount += 1;
    }

    // Showcase phase after all steps finish: merge fighters into Gotenks (Perfect, Fat, or Thin)
    if (this.fusionOutcome !== null) {
      const mergeProgress = clamp(1 - this.fusionShowcaseTimer / 2.1, 0, 1);
      const sep = this.fusionMergedVisual ? 0 : Math.max(0, 88 * (1 - mergeProgress * 2.4));
      pf.x = centerX - sep;
      ef.x = centerX + sep;
      pf.y = centerY;
      ef.y = centerY;
      pf.facing = 1;
      ef.facing = -1;

      if (!this.fusionMergedVisual && mergeProgress >= 0.34) {
        this.fusionMergedVisual = true;
        this.impactFlashTimer = 0.22;
        this.impactFlashColor = this.fusionOutcome === 'perfect' ? '#FEF08A' : '#FB923C';
        this.camera.triggerShake(this.fusionOutcome === 'perfect' ? 14 : 9, 0.36);
        this.spawnShockwave(centerX, centerY - 20, this.fusionOutcome === 'perfect' ? '#38BDF8' : '#FB923C', 180);
        this.spawnBurst(centerX, centerY - 20, this.fusionOutcome === 'perfect' ? '#FACC15' : '#FB923C', 32);
        soundEngine.playFusionResult(this.fusionOutcome);
        if (this.fusionOutcome === 'perfect') {
          pf.state = 'victory';
          pf.expression = 'confiante';
          this.spawnFloatingText(centerX, centerY - 82, 'FUSÃO PERFEITA! GOTENKS!', '#FACC15');
        } else if (this.fusionOutcome === 'fat') {
          pf.state = 'idle';
          pf.expression = 'ferido';
          this.spawnFloatingText(centerX, centerY - 82, 'Fusão Falha: Gotenks Gordo!', '#FB923C');
        } else if (this.fusionOutcome === 'thin') {
          pf.state = 'idle';
          pf.expression = 'ferido';
          this.spawnFloatingText(centerX, centerY - 82, 'Fusão Falha: Gotenks Magro!', '#38BDF8');
        } else {
          pf.state = 'knockdown';
          pf.expression = 'ferido';
          this.spawnFloatingText(centerX, centerY - 82, 'Fusão Fracassou!', '#EF4444');
        }
      }

      this.fusionShowcaseTimer -= dt;
      if (this.fusionShowcaseTimer <= 0 && !this.combatEnded) {
        const out = this.fusionOutcome;
        if (out === 'perfect') {
          if (cfg.trainingFocus === 'fusao') {
            this.trainingProgress = cfg.trainingTarget || 8;
          }
          this.finishCombat(true);
        } else if (out === 'fat' || out === 'thin') {
          const formaNome = out === 'fat' ? 'Gotenks Gordo' : 'Gotenks Magro';
          if (cfg.mode === 'challenge') {
            this.finishCombat(
              false,
              `Fusão Falha (${formaNome})! Pequenos desvios no ritmo impediram a Fusão Perfeita.`
            );
          } else {
            if (cfg.trainingFocus === 'fusao') {
              this.trainingProgress = cfg.trainingTarget || 8;
            }
            this.finishCombat(true);
          }
        } else {
          this.finishCombat(
            false,
            'Sincronia insuficiente! Siga as setas direcionais no ritmo da música para completar a fusão.'
          );
        }
      }
      return;
    }

    // Active dance phase: lock both fighters in rhythmic mirrored formation
    const sway = Math.sin(this.fusionBeatPhase * Math.PI * 2) * 8;
    pf.x = centerX - 92 + sway * 0.4;
    ef.x = centerX + 92 - sway * 0.4;
    pf.y = centerY;
    ef.y = centerY;
    pf.vx = 0;
    pf.vy = 0;
    ef.vx = 0;
    ef.vy = 0;
    pf.facing = 1;
    ef.facing = -1;
    pf.state = 'idle';
    ef.state = 'idle';

    // Read directional rhythm inputs
    const pressedDir = this.readFusionDirectionInput();
    if (pressedDir) {
      this.processFusionDirectionalPress(pressedDir, pf, ef, cfg);
    }

    // Expire missed cue if player waited past window
    const currentCue = this.fusionSequence[this.fusionActiveCueIdx];
    if (currentCue && currentCue.status === 'pending' && this.combatTimer - currentCue.targetTime > 0.46) {
      currentCue.status = 'miss';
      this.fusionMisses += 1;
      this.fusionLateErrors += 1;
      this.fusionSyncQuality = clamp(this.fusionSyncQuality - 14, 10, 100);
      this.fusionJudgeText = 'PERDEU O TEMPO!';
      this.fusionJudgeColor = '#EF4444';
      this.fusionJudgeTimer = 0.75;
      this.fusionEnemyPoseDir = currentCue.dir;
      this.fusionPlayerPoseDir = null;
      this.fusionPoseTimer = 0.35;
      soundEngine.playFusionJudge('miss');
      this.spawnFloatingText(pf.x, pf.y - 68, 'Atrasou!', '#EF4444');
      this.fusionActiveCueIdx += 1;
    }

    // Evaluate final Fusion Outcome once all cues resolve
    if (this.fusionActiveCueIdx >= this.fusionSequence.length && this.fusionOutcome === null) {
      const total = this.fusionSequence.length;
      const errorScore = this.fusionMinorMistakes * 1 + this.fusionMisses * 2;
      if (this.fusionMisses === 0 && this.fusionMinorMistakes <= Math.max(1, Math.floor(total * 0.25))) {
        this.fusionOutcome = 'perfect';
      } else if (errorScore <= Math.ceil(total * 0.85)) {
        // Minor flaws lead to Gotenks Gordo (late/slow slips) or Gotenks Magro (early/angle slips)
        this.fusionOutcome = this.fusionLateErrors >= this.fusionEarlyErrors ? 'fat' : 'thin';
      } else {
        this.fusionOutcome = 'failed';
      }
      this.fusionPlayerPoseDir = 'merge';
      this.fusionEnemyPoseDir = 'merge';
      this.fusionPoseTimer = 0.9;
      this.fusionShowcaseTimer = 2.1;
    }
  }

  private registerFusionRhythmAction(
    cfg: CombatSessionConfig | undefined,
    x: number,
    y: number
  ): void {
    if (!this.isFusionSyncConfig(cfg)) return;
    const beatAlignment = Math.sin(this.fusionBeatPhase * Math.PI);
    if (beatAlignment >= 0.72) {
      this.fusionSyncQuality = clamp(this.fusionSyncQuality + 14, 0, 100);
      this.spawnShockwave(x, y - 16, '#38BDF8', 76);
      this.spawnFloatingText(x, y - 72, 'Sincronia Perfeita!', '#38BDF8');
      if (cfg?.trainingFocus === 'fusao' && this.fusionBeatCreditCooldown <= 0) {
        this.fusionBeatCreditCooldown = 0.7;
        this.incrementTrainingProgress(cfg, 1);
      }
    } else if (beatAlignment >= 0.42) {
      this.fusionSyncQuality = clamp(this.fusionSyncQuality + 7, 0, 100);
    } else {
      this.fusionSyncQuality = clamp(this.fusionSyncQuality - 5, 0, 100);
    }
  }

  private updateFusionSyncState(
    dt: number,
    pf: CombatFighter,
    ef: CombatFighter,
    cfg: CombatSessionConfig
  ): void {
    if (!this.isFusionSyncConfig(cfg)) return;
    this.fusionBeatPhase = (this.fusionBeatTimer / this.fusionBeatInterval) % 1;
    if (this.fusionBeatCreditCooldown > 0) {
      this.fusionBeatCreditCooldown = Math.max(0, this.fusionBeatCreditCooldown - dt);
    }
    const dist = distance(pf.x, pf.y, ef.x, ef.y);
    const proximityBonus = dist < 240 ? 1.5 : -2.0;
    this.fusionSyncQuality = clamp(this.fusionSyncQuality + proximityBonus * dt * 0.4, 10, 100);

    const speedScale = 0.65 + (this.fusionSyncQuality / 100) * 1.15;
    for (const pt of this.fusionSyncParticles) {
      pt.t = (pt.t + dt * pt.speed * speedScale * pt.dir + 1) % 1;
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    const mult = this.settings?.graphicsQuality === 'desempenho' ? 0.5 : 1;
    const n = Math.max(1, Math.round(count * mult));
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 240;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 2.5 + Math.random() * 4.5,
        color,
        life: 0.25 + Math.random() * 0.28,
        maxLife: 0.5,
        kind: 'dot',
        drag: 0.25,
        glow: true,
      });
    }
  }

  private spawnImpactSparks(
    x: number,
    y: number,
    color: string,
    count: number,
    dirX = 0,
    speedScale = 1
  ): void {
    const mult = this.settings?.graphicsQuality === 'desempenho' ? 0.55 : 1;
    const n = Math.max(2, Math.round(count * mult));

    // Bright center impact star flare
    this.particles.push({
      x,
      y,
      vx: dirX * 25,
      vy: 0,
      radius: 14 * speedScale,
      color: '#FFFFFF',
      life: 0.14,
      maxLife: 0.14,
      kind: 'star',
      glow: true,
    });

    for (let i = 0; i < n; i++) {
      const baseAng = dirX !== 0 && i < n * 0.65 ? (dirX > 0 ? 0 : Math.PI) : Math.random() * Math.PI * 2;
      const spread = dirX !== 0 && i < n * 0.65 ? (Math.random() - 0.5) * 1.45 : 0;
      const ang = baseAng + spread;
      const spd = (190 + Math.random() * 360) * speedScale;
      const life = 0.18 + Math.random() * 0.22;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 2.2 + Math.random() * 2.8,
        color: i % 3 === 0 ? '#FFFFFF' : color,
        life,
        maxLife: life,
        kind: 'spark',
        drag: 0.04,
        glow: true,
      });
    }
  }

  private spawnShockwave(x: number, y: number, color: string, maxRadius: number): void {
    this.shockwaves.push({
      x,
      y,
      radius: 12,
      maxRadius,
      color,
      life: 0.28,
      maxLife: 0.28,
    });
  }

  private spawnSlashArc(x: number, y: number, angle: number, radius: number, color: string): void {
    this.slashArcs.push({
      x,
      y,
      angle,
      radius,
      color,
      life: 0.16,
      maxLife: 0.16,
    });
  }

  private spawnAfterimage(x: number, y: number, facing: 1 | -1, color: string, isFlying: boolean): void {
    this.afterimages.push({
      x,
      y,
      facing,
      color,
      isFlying,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  private getParticleQualityMultiplier(): number {
    return this.settings?.graphicsQuality === 'desempenho' ? 0.42 : 1.0;
  }

  private emitCombatAuraParticles(pf: CombatFighter, ef: CombatFighter, dt: number): void {
    const qMult = this.getParticleQualityMultiplier();
    const list = [pf, ...this.allyFighters, ef, ...this.extraEnemyFighters];
    list.forEach((f, idx) => {
      if (f.state === 'unconscious' || f.state === 'knockdown') return;
      const isBurstState = f.state === 'transform' || f.state === 'heavySmash';
      this.auraParticles.emitForCharacter(
        f === pf ? 'combat_player' : f === ef ? 'combat_enemy' : `combat_team_${idx}`,
        {
          x: f.x,
          y: f.y,
          isFlying: f.isFlying,
          transformation: f.transformation,
          baseKiColor: this.getPlayerKiColor(f),
          auraStyle: f.id === 'felipe' ? this.customization.auraStyle : 'chama',
          isCharging: f.state === 'chargeKi',
          isBurstState,
          bossStage: f.stageIndex,
        },
        dt,
        qMult
      );
    });
  }

  private updateVisualEffectsOnly(dt: number): void {
    this.camera.advanceEffects(dt);
    this.auraParticles.update(dt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.drag !== undefined) {
        const d = Math.pow(pt.drag, dt);
        pt.vx *= d;
        pt.vy *= d;
      }
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      sw.radius = sw.maxRadius * (1 - clamp(sw.life / sw.maxLife, 0, 1));
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      this.slashArcs[i].life -= dt;
      if (this.slashArcs[i].life <= 0) this.slashArcs.splice(i, 1);
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 32 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private getPlayerKiColor(f: CombatFighter): string {
    if (f.id === 'felipe') {
      return f.transformation === 'base'
        ? this.customization.kiEffectColor
        : TRANSFORMATIONS[f.transformation].auraColor;
    }
    return f.transformation !== 'base' ? TRANSFORMATIONS[f.transformation].auraColor : f.char.auraColor;
  }

  private emitHud(): void {
    const interactKey = formatKeyCode(this.settings.keyBindings.interactThrow);

    if (this.sceneMode === 'exploration') {
      const p = this.explorePlayer;
      const interior = this.activeInterior;
      const power = calculatePowerLevel(
        this.progress.level,
        this.progress.attributes,
        this.inventory,
        this.equipment,
        p.transformation,
        this.progress.unlockedSkills
      );
      const weatherProfile = this.getActiveWeatherProfile(this.currentRegion.id);
      const timeMeta = TIME_OF_DAY_META[this.progress?.timeOfDay ?? 'tarde'];

      let prompt: string | undefined;
      if (interior) {
        const babInteract =
          interior.buildingId === BABIDI_SHIP_INFILTRATION.interiorId
            ? this.getNearestBabidiInteractLabel(p.x, p.y)
            : undefined;
        const indoorNpc = NPCS.find(
          (n) => n.interiorId === interior.buildingId && distance(p.x, p.y, n.x, n.y) < 74
        );
        const indoorProp = interior.props.find(
          (pr) => distance(p.x, p.y, pr.x, pr.y) < pr.radius
        );
        const exitCenterX = interior.exitRect.x + interior.exitRect.w * 0.5;
        const exitCenterY = interior.exitRect.y + interior.exitRect.h * 0.5;
        const nearExit = distance(p.x, p.y, exitCenterX, exitCenterY) < 72;

        if (babInteract) {
          prompt = `Pressione [${interactKey}] para ${babInteract}`;
        } else if (indoorNpc) {
          prompt = indoorNpc.shopNpc
            ? `Pressione [${interactKey}] para abrir a Loja de ${indoorNpc.name}`
            : `Pressione [${interactKey}] para conversar com ${indoorNpc.name}`;
        } else if (indoorProp) {
          const cd = this.propCooldowns[indoorProp.id] ?? 0;
          prompt =
            cd > 0
              ? `${indoorProp.label} (Recarregando ${Math.ceil(cd)}s)`
              : `Pressione [${interactKey}] para ${indoorProp.actionText} (${indoorProp.label})`;
        } else if (nearExit) {
          prompt = `Pressione [${interactKey}] ou pise no tapete para sair para ${this.currentRegion.name}`;
        }
      } else {
        const nearbyNpc = NPCS.find((n) => {
          if (n.interiorId || n.regionId !== this.currentRegion.id) return false;
          const pos = this.getLiveNpcPosition(n);
          return distance(p.x, p.y, pos.x, pos.y) < 74;
        });
        const nearbyProp = OUTDOOR_PROPS.find(
          (pr) => pr.regionId === this.currentRegion.id && distance(p.x, p.y, pr.x, pr.y) < pr.radius
        );
        const nearbyBuilding = this.currentRegion.obstacles.find((obs) => {
          if (!INTERIORS[obs.id]) return false;
          const door = getBuildingEntranceDoor(obs);
          return distance(p.x, p.y, door.centerX, door.centerY) < 64;
        });
        const nearbyTrain = this.currentRegion.trainingSpots.find(
          (t) => distance(p.x, p.y, t.x, t.y) < 74
        );
        const storyTarget = this.resolveStoryGuideTarget(this.currentRegion);

        if (storyTarget && !storyTarget.isPortal && storyTarget.dist < 64 && this.storyGuide) {
          prompt = `No Farol do Ep. ${this.storyGuide.chapterNumber} (${this.storyGuide.locationLabel}) — Pressione [${interactKey}] para iniciar!`;
        } else if (nearbyNpc) {
          prompt = nearbyNpc.shopNpc
            ? `Pressione [${interactKey}] para abrir a Loja de ${nearbyNpc.name}`
            : `Pressione [${interactKey}] para conversar com ${nearbyNpc.name}`;
        } else if (nearbyProp) {
          const cd = this.propCooldowns[nearbyProp.id] ?? 0;
          prompt =
            cd > 0
              ? `${nearbyProp.label} (Recarregando ${Math.ceil(cd)}s)`
              : `Pressione [${interactKey}] para ${nearbyProp.actionText} (${nearbyProp.label})`;
        } else if (nearbyBuilding && INTERIORS[nearbyBuilding.id]) {
          prompt = `Pressione [${interactKey}] para entrar em ${INTERIORS[nearbyBuilding.id].name}`;
        } else if (nearbyTrain) {
          prompt = `Pressione [${interactKey}] para iniciar ${nearbyTrain.label}`;
        }
      }

      const storyGuide = !interior ? this.resolveStoryGuideTarget(this.currentRegion) : null;
      const minimap: MinimapSnapshot | undefined = !interior
        ? {
            playerNormX: clamp(p.x / this.currentRegion.width, 0, 1),
            playerNormY: clamp(p.y / this.currentRegion.height, 0, 1),
            portals: this.currentRegion.portals.map((pt) => ({
              x: clamp((pt.x + pt.w * 0.5) / this.currentRegion.width, 0, 1),
              y: clamp((pt.y + pt.h * 0.5) / this.currentRegion.height, 0, 1),
              label: pt.label,
              locked: Boolean(pt.requiredStoryFlag && !this.progress.storyFlags.includes(pt.requiredStoryFlag)),
            })),
            npcs: NPCS.filter((n) => !n.interiorId && n.regionId === this.currentRegion.id).map((n) => {
              const pos = this.getLiveNpcPosition(n);
              return {
                x: clamp(pos.x / this.currentRegion.width, 0, 1),
                y: clamp(pos.y / this.currentRegion.height, 0, 1),
                name: n.name,
                isShop: n.shopNpc,
              };
            }),
            props: OUTDOOR_PROPS.filter((pr) => pr.regionId === this.currentRegion.id).map((pr) => ({
              x: clamp(pr.x / this.currentRegion.width, 0, 1),
              y: clamp(pr.y / this.currentRegion.height, 0, 1),
              label: pr.label,
            })),
            storyBeacon: storyGuide
              ? {
                  x: clamp(storyGuide.x / this.currentRegion.width, 0, 1),
                  y: clamp(storyGuide.y / this.currentRegion.height, 0, 1),
                  isPortal: storyGuide.isPortal,
                }
              : undefined,
          }
        : undefined;

      const infiltrationSnapshot: InfiltrationHudSnapshot | undefined =
        interior?.buildingId === BABIDI_SHIP_INFILTRATION.interiorId && this.infiltrationRuntime
          ? {
              active: true,
              zoneId: BABIDI_SHIP_INFILTRATION.interiorId,
              zoneName: interior.name,
              alertState: this.infiltrationRuntime.alertState,
              suspicionMeter: Math.round(this.infiltrationRuntime.suspicionMeter),
              kiSuppressed: Boolean(this.progress?.kiSuppressed),
              equippedDisguise: this.progress?.equippedDisguise ?? 'none',
              alarmTriggered: this.infiltrationRuntime.alarmsTriggeredCount > 0,
              intelCollected: (this.progress?.collectedIntelIds || []).filter((id) =>
                BABIDI_SHIP_INFILTRATION.intels.some((it) => it.id === id)
              ).length,
              intelTotal: BABIDI_SHIP_INFILTRATION.intels.length,
              prisonersFreed: (this.progress?.freedPrisonerIds || []).filter((id) =>
                BABIDI_SHIP_INFILTRATION.prisoners.some((pr) => pr.id === id)
              ).length,
              prisonersTotal: BABIDI_SHIP_INFILTRATION.prisoners.length,
              camerasDisabled: this.infiltrationRuntime.disabledCameraIds.size,
              camerasTotal: BABIDI_SHIP_INFILTRATION.cameras.length,
              secretPassagesFound: this.infiltrationRuntime.secretPassagesUsed,
              nearestInteractLabel: this.getNearestBabidiInteractLabel(p.x, p.y),
            }
          : undefined;

      const exploreFormMastery = this.getPlayerFormMastery('felipe', p.transformation);
      this.callbacks.onHudUpdate({
        playerCharacterId: 'felipe',
        playerName: 'Felipe',
        playerLevel: this.progress?.level ?? 1,
        playerTechniques: this.customization.equippedTechniques,
        allowedTransformations: this.progress?.unlockedTransformations ?? ['base'],
        hp: Math.round(p.hp),
        maxHp: Math.round(p.maxHp),
        ki: Math.round(p.ki),
        maxKi: Math.round(p.maxKi),
        stamina: 100,
        maxStamina: 100,
        transformation: p.transformation,
        transformationMasteryLevel: exploreFormMastery.level,
        transformationMasteryTierName: exploreFormMastery.tierName,
        transformationSignatureTechId:
          exploreFormMastery.level === 3 ? exploreFormMastery.signatureTechId : undefined,
        comboCount: 0,
        comboTimer: 0,
        powerLevel: power,
        isFlying: p.isFlying,
        cooldowns: {},
        nearbyPrompt: prompt,
        secretWarning: this.secretWarningText || undefined,
        locationName: interior ? interior.name : this.currentRegion.name,
        weatherLabel: interior ? 'Ambiente Interno' : weatherProfile.label,
        isIndoor: Boolean(interior),
        timeOfDayLabel: `${timeMeta.label} · Dia ${this.progress?.worldDay ?? 1}`,
        minimap,
        suspicion: this.progress?.suspicion ?? 0,
        zVanishCount: 0,
        kiSuppressed: Boolean(this.progress?.kiSuppressed),
        equippedDisguise: this.progress?.equippedDisguise ?? 'none',
        infiltration: infiltrationSnapshot,
      });
      return;
    }

    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    const cfg = this.combatConfig;
    if (!pf || !ef || !cfg) return;

    const powerP = this.getFighterCombatPowerLevel(pf);

    const displayEnemy = ef.hp > 0 ? ef : this.getLivingEnemies()[0] || ef;
    const powerE = this.getFighterCombatPowerLevel(displayEnemy);
    const combatWeather = this.getActiveWeatherProfile(cfg.arenaRegion);

    const combatFormMastery = this.getPlayerFormMastery(pf.id, pf.transformation);
    this.callbacks.onHudUpdate({
      playerCharacterId: pf.id,
      playerName: pf.char.name,
      playerLevel: pf.level,
      playerTechniques:
        pf.id === 'felipe'
          ? this.customization.equippedTechniques
          : pf.char.techniques.slice(0, 4),
      allowedTransformations: getFighterAllowedTransformations(
        pf.id,
        this.progress.unlockedTransformations
      ),
      hp: Math.round(pf.hp),
      maxHp: Math.round(pf.maxHp),
      ki: Math.round(pf.ki),
      maxKi: Math.round(pf.maxKi),
      stamina: Math.round(pf.stamina),
      maxStamina: pf.maxStamina,
      transformation: pf.transformation,
      transformationMasteryLevel: combatFormMastery.level,
      transformationMasteryTierName: combatFormMastery.tierName,
      transformationSignatureTechId:
        pf.id === 'felipe' && combatFormMastery.level === 3
          ? combatFormMastery.signatureTechId
          : undefined,
      comboCount: pf.comboHitsLanded,
      comboTimer: pf.comboResetTimer,
      powerLevel: powerP,
      isFlying: pf.isFlying,
      cooldowns: { ...pf.cooldowns },
      combatTimer: this.combatTimer,
      heavyChargeRatio: pf.heavyChargeTime > 0.12 ? Math.min(1, pf.heavyChargeTime / 0.85) : 0,
      lastMoveLabel: this.lastMoveLabel || undefined,
      locationName: REGIONS[cfg.arenaRegion].name,
      weatherLabel: combatWeather.label,
      isIndoor: false,
      enemy: {
        id: displayEnemy.id,
        name: displayEnemy === ef ? cfg.enemyName || displayEnemy.char.name : displayEnemy.char.name,
        hp: Math.round(displayEnemy.hp),
        maxHp: Math.round(displayEnemy.maxHp),
        ki: Math.round(displayEnemy.ki),
        maxKi: Math.round(displayEnemy.maxKi),
        transformation: displayEnemy.transformation,
        stageLabel: cfg.multiStage && displayEnemy === ef ? `Etapa ${displayEnemy.stageIndex}/3` : undefined,
        powerLevel: powerE,
      },
      teamFormatLabel: cfg.teamFormatLabel,
      allies:
        this.allyFighters.length > 0
          ? this.allyFighters.map((a) => ({
              id: a.id,
              name: a.char.name,
              hp: Math.round(a.hp),
              maxHp: Math.round(a.maxHp),
              ki: Math.round(a.ki),
              maxKi: Math.round(a.maxKi),
              transformation: a.transformation,
              ko: a.hp <= 0,
            }))
          : undefined,
      extraEnemies:
        this.extraEnemyFighters.length > 0
          ? this.extraEnemyFighters.map((e) => ({
              id: e.id,
              name: e.char.name,
              hp: Math.round(e.hp),
              maxHp: Math.round(e.maxHp),
              ko: e.hp <= 0,
            }))
          : undefined,
      trainingStatus:
        cfg.mode === 'training' && cfg.trainingTarget
          ? {
              title: cfg.trainingTitle || 'Treinamento',
              current: this.trainingProgress,
              target: cfg.trainingTarget,
              completed: this.trainingProgress >= cfg.trainingTarget,
            }
          : undefined,
      challengeStatus: cfg.challenge
        ? {
            title: cfg.challenge.title,
            ruleLabel: cfg.challenge.ruleLabel,
          }
        : undefined,
      secretWarning: this.secretWarningText || undefined,
      fusionRhythm: this.fusionDanceActive
        ? {
            active: this.fusionOutcome === null,
            currentStep: Math.min(this.fusionSequence.length, this.fusionActiveCueIdx + 1),
            totalSteps: this.fusionSequence.length,
            expectedDir:
              this.fusionSequence[Math.min(this.fusionActiveCueIdx, this.fusionSequence.length - 1)]
                ?.dir ?? 'right',
            perfectHits: this.fusionPerfectHits,
            minorMistakes: this.fusionMinorMistakes,
            misses: this.fusionMisses,
            syncScore: Math.round(this.fusionSyncQuality),
            lastJudge: this.fusionJudgeTimer > 0 ? this.fusionJudgeText : undefined,
            outcome: this.fusionOutcome ?? undefined,
          }
        : undefined,
      battleScene:
        this.activeBattleScene && this.activeBattleScene.stage === 'dialogue'
          ? {
              active: true,
              phase: this.activeBattleScene.phase,
              speakerId: this.activeBattleScene.beat.speakerId,
              speakerName: this.activeBattleScene.beat.speakerName,
              expression: this.activeBattleScene.beat.expression,
              badge: this.activeBattleScene.beat.badge,
              line: this.activeBattleScene.beat.line,
              progressRatio: clamp(
                1 -
                  this.activeBattleScene.dialogueTimer /
                    Math.max(0.1, this.activeBattleScene.dialogueDuration),
                0,
                1
              ),
            }
          : undefined,
      suspicion: this.progress?.suspicion ?? 0,
      zVanishCount: this.combatZVanishes,
      combatObjectiveStatus: cfg.combatObjective
        ? {
            type: cfg.combatObjective,
            label: cfg.objectiveLabel || 'Objetivo Especial da Batalha',
            progressPct:
              cfg.combatObjective === 'survive_time'
                ? Math.min(100, Math.round((this.combatTimer / Math.max(1, cfg.objectiveTargetSec ?? 25)) * 100))
                : cfg.combatObjective === 'protect_ally' && this.allyFighters.length > 0
                ? Math.round(
                    (this.allyFighters[0].hp / Math.max(1, this.allyFighters[0].maxHp)) * 100
                  )
                : Math.round((1 - displayEnemy.hp / Math.max(1, displayEnemy.maxHp)) * 100),
            timerRemainingSec:
              cfg.combatObjective === 'survive_time'
                ? Math.max(0, Math.ceil((cfg.objectiveTargetSec ?? 25) - this.combatTimer))
                : undefined,
          }
        : undefined,
      beamStruggle: this.beamStruggle?.active
        ? {
            active: true,
            playerRatio: clamp(0.5 + this.beamStruggle.balance * 0.5, 0, 1),
            timeLeft: this.beamStruggle.timeLeft,
          }
        : undefined,
      teamAssistReady:
        this.allyFighters.some((a) => a.hp > 0) && this.teamAssistCooldown <= 0 && pf.ki >= 15,
      teamAssistCooldown: Math.ceil(this.teamAssistCooldown),
      allyName: this.allyFighters.find((a) => a.hp > 0)?.char.name,
      regenReady:
        this.playerRegenCooldown <= 0 &&
        pf.hp > 0 &&
        pf.hp < pf.maxHp &&
        pf.ki >=
          (['piccolo', 'neva', 'boo', 'super_boo', 'kid_boo', 'majin_kuu', 'majin_duu'].includes(pf.id)
            ? 14
            : 22),
      regenCooldown: Math.ceil(this.playerRegenCooldown),
      canRegenerate: pf.hp > 0 && pf.hp < pf.maxHp,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const region =
      this.sceneMode === 'combat' && this.combatConfig
        ? REGIONS[this.combatConfig.arenaRegion]
        : this.currentRegion;

    const highQuality = this.settings.graphicsQuality === 'alta';

    if (this.sceneMode === 'exploration' && this.activeInterior) {
      this.renderInterior(ctx, this.activeInterior, w, h, highQuality);
      return;
    }

    const applyWorldBlur = this.sceneBlurPx > 0.2 && highQuality && 'filter' in ctx;
    ctx.save();
    if (applyWorldBlur) {
      ctx.filter = `blur(${this.sceneBlurPx.toFixed(1)}px)`;
    }

    const timeOfDay = this.progress?.timeOfDay ?? 'tarde';
    const light = getRegionGlobalLight(region, this.elapsedTime, timeOfDay);
    const weatherProfile = this.getActiveWeatherProfile(region.id);
    const WORLD_HORIZON_Y = 58;
    const horizonBaseColor = region.id === 'ilha_kame' ? '#0284C7' : region.groundColor;

    // Base ground fill across entire canvas so no viewport size ever leaks blank sky voids
    ctx.fillStyle = horizonBaseColor;
    ctx.fillRect(0, 0, w, h);

    const shake = this.camera.getShakeOffset();
    const horizonScreenY = (WORLD_HORIZON_Y - this.camera.y + shake.dy) * this.camera.zoom;

    // World-locked panoramic anime sky vista above the horizon edge (only when visible on screen)
    if (horizonScreenY > 0) {
      const skyVisH = Math.min(h, horizonScreenY + 26);
      const skyRenderH = Math.max(96, horizonScreenY);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, skyVisH);
      ctx.clip();

      const skyGrad = ctx.createLinearGradient(0, 0, 0, skyRenderH);
      skyGrad.addColorStop(0, timeOfDay === 'noite' ? '#090D1F' : timeOfDay === 'entardecer' ? '#9A3412' : region.skyTop);
      skyGrad.addColorStop(1, timeOfDay === 'noite' ? '#1E1B4B' : timeOfDay === 'entardecer' ? '#F59E0B' : region.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, skyVisH);

      if (timeOfDay === 'noite') {
        ctx.save();
        for (let s = 0; s < 26; s++) {
          const sx = ((s * 173 + 29) % Math.max(200, w));
          const sy = ((s * 67 + 11) % Math.max(40, skyRenderH * 0.75));
          ctx.globalAlpha = 0.35 + 0.55 * Math.sin(this.elapsedTime * 2.4 + s);
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.arc(sx, sy, s % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (highQuality) {
        const bgImg = getRegionBackdropImage(region.id);
        if (bgImg) {
          const parallaxX = -(this.camera.x * 0.12) % Math.max(1, w * 0.25);
          const drawW = Math.max(w * 1.25, (bgImg.width / Math.max(1, bgImg.height)) * skyRenderH);
          ctx.save();
          ctx.globalAlpha = timeOfDay === 'noite' ? 0.45 : 0.78;
          ctx.drawImage(bgImg, parallaxX - 40, horizonScreenY - skyRenderH, drawW, skyRenderH + 14);
          ctx.restore();
        }
      }

      // Global Light Source celestial orb & anime god-rays matching world light direction
      const normLightX = clamp(light.worldX / Math.max(1, region.width), 0.12, 0.92);
      const orbX = w * normLightX - this.camera.x * 0.05;
      const orbY = horizonScreenY - skyRenderH * clamp(0.38 + light.elevation * 0.42, 0.34, 0.78);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sunGrad = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, highQuality ? 160 : 105);
      sunGrad.addColorStop(0, light.skyOrbCore);
      sunGrad.addColorStop(0.24, light.skyOrbHalo);
      sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, highQuality ? 160 : 105, 0, Math.PI * 2);
      ctx.fill();

      if (highQuality) {
        ctx.globalAlpha = 0.09;
        ctx.fillStyle = light.lightColor;
        for (let r = -1; r <= 1; r++) {
          const spread = r * 65;
          ctx.beginPath();
          ctx.moveTo(orbX, orbY);
          ctx.lineTo(orbX - 210 + spread, horizonScreenY + 24);
          ctx.lineTo(orbX - 115 + spread, horizonScreenY + 24);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      // Crisp sun / moon disc
      ctx.save();
      ctx.fillStyle = light.skyOrbCore;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(orbX, orbY, region.id === 'montanhas' ? 20 : 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Painted Anime Cel-Shaded Cumulus Clouds & Horizon Silhouette anchored cleanly to horizonScreenY
      if (highQuality) {
        this.drawAnimeSkyLayers(ctx, w, horizonScreenY, skyRenderH, region, light);
      }

      // Smooth horizon atmospheric blend right into terrain edge
      const blendTop = Math.max(0, horizonScreenY - 34);
      const fade = ctx.createLinearGradient(0, blendTop, 0, horizonScreenY + 14);
      fade.addColorStop(0, 'rgba(9, 13, 22, 0)');
      fade.addColorStop(0.78, horizonBaseColor);
      fade.addColorStop(1, horizonBaseColor);
      ctx.fillStyle = fade;
      ctx.fillRect(0, blendTop, w, 52);

      ctx.restore();
    }

    ctx.save();
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x + shake.dx, -this.camera.y + shake.dy);

    // 1. Ground & Water Base Layer (with seamless outer terrain extending beyond camera bounds)
    this.drawRegionGroundAndWater(ctx, region, light, highQuality, WORLD_HORIZON_Y);

    // 2. Global Dynamic Shadow Pass (Obstacles + Entities + Projectiles)
    for (const obs of region.obstacles) {
      drawDynamicObstacleShadow(ctx, obs, light, highQuality);
    }

    if (this.sceneMode === 'exploration') {
      this.drawExplorationShadows(ctx, region, light, highQuality);
    } else {
      this.drawCombatShadows(ctx, light, highQuality);
    }

    // 3. Sun-Lit Obstacles & Depth-Sorted Entities
    this.drawRegionObstacles(ctx, region, light, highQuality);

    if (this.sceneMode === 'exploration') {
      this.drawExplorationEntities(ctx, region, light);
      this.drawStoryWaypointGuide(ctx, region);
    } else {
      this.drawCombatEntities(ctx, light);
    }

    // 4. Subtle drifting anime atmospheric particles (leaves, embers, or sea sparkles)
    if (highQuality) {
      this.drawAmbientSceneMotes(ctx, region, light);
    }

    ctx.restore();

    if (this.sceneMode === 'exploration') {
      this.drawStoryOffscreenIndicator(ctx, region, w, h);
    }

    // Dynamic Saga Weather Overlay (wind streaks, rain, splashes, leaves, lightning)
    this.weather.render(ctx, weatherProfile, w, h);

    // Subtle sunset / night atmospheric screen tint
    if (timeOfDay === 'entardecer') {
      ctx.save();
      ctx.fillStyle = 'rgba(234, 88, 12, 0.11)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (timeOfDay === 'noite') {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Anime Radial Speed Lines on Super Attacks / Transformations / Heavy Smash / KOs
    if (this.speedLinesTimer > 0 && highQuality) {
      this.drawSpeedLinesOverlay(ctx, w, h, clamp(this.speedLinesTimer / 0.55, 0, 1));
    }

    // Brief anime impact flash on combo finishers and KOs
    if (this.impactFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(this.impactFlashTimer / 0.14, 0, 1) * 0.28;
      ctx.fillStyle = this.impactFlashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Subtle cinematic edge vignette for depth
    if (highQuality) {
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.38, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.62);
      vig.addColorStop(0, 'rgba(2, 6, 23, 0)');
      vig.addColorStop(1, 'rgba(2, 6, 23, 0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();

    // Soft atmospheric focus mist paired with Gaussian blur for smooth visual depth
    if (this.sceneBlurPx > 0.2) {
      const blurVeilAlpha = clamp(this.sceneBlurPx / 12, 0, 1) * 0.24;
      ctx.save();
      ctx.fillStyle = `rgba(6, 10, 20, ${blurVeilAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Smooth Widescreen Anime Letterbox Bars & Eased VS Intro Banner during Battle Cutscenes
    if (this.sceneMode === 'combat' && this.letterboxProgress > 0.01) {
      const easedLb = 1 - Math.pow(1 - clamp(this.letterboxProgress, 0, 1), 3);
      const barH = Math.round(Math.min(54, h * 0.1) * easedLb);
      ctx.save();
      ctx.fillStyle = '#05070D';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);

      if (this.cutInStripTimer > 0 && this.cutInStripLabel) {
        const stripPct = clamp(this.cutInStripTimer / 1.05, 0, 1);
        const slideOffset = (1 - Math.min(1, (1 - stripPct) * 4)) * w;
        const stripAlpha = stripPct < 0.2 ? stripPct / 0.2 : 1;
        ctx.save();
        ctx.globalAlpha = stripAlpha * 0.94;
        ctx.translate(slideOffset, h * 0.34);
        ctx.transform(1, -0.06, -0.22, 1, 0, 0);
        ctx.fillStyle = '#090D16';
        ctx.fillRect(-40, -24, w + 120, 48);
        ctx.fillStyle = this.cutInStripColor;
        ctx.fillRect(-40, -24, w + 120, 4);
        ctx.fillRect(-40, 20, w + 120, 4);
        ctx.font = '900 22px "Barlow Condensed", Outfit, sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.fillText(this.cutInStripLabel, w * 0.5, 8);
        ctx.restore();
      }

      if (this.battleIntroTimer > 0 && this.combatConfig && this.playerFighter && this.enemyFighter) {
        const formatTag = this.combatConfig.teamFormatLabel
          ? `BATALHA ${this.combatConfig.teamFormatLabel}`
          : this.combatConfig.mode === 'boss_rush'
          ? 'BOSS RUSH'
          : 'DUELO DECISIVO';
        const teamLeft =
          this.allyFighters.length > 0
            ? `${this.playerFighter.char.name} + ${this.allyFighters.map((a) => a.char.name).join(' & ')}`
            : this.playerFighter.char.name;
        const teamRight =
          this.extraEnemyFighters.length > 0
            ? `${this.combatConfig.enemyName || this.enemyFighter.char.name} + ${this.extraEnemyFighters.map((e) => e.char.name).join(' & ')}`
            : this.combatConfig.enemyName || this.enemyFighter.char.name;

        const introPct = clamp(
          1 - this.battleIntroTimer / Math.max(0.1, this.battleIntroDuration),
          0,
          1
        );
        const bannerAlpha =
          introPct < 0.18
            ? introPct / 0.18
            : introPct > 0.82
            ? (1 - introPct) / 0.18
            : 1;
        ctx.globalAlpha = clamp(bannerAlpha, 0, 1);

        const bannerW = Math.min(w - 32, 560);
        const bannerX = (w - bannerW) * 0.5;
        const bannerY = h * 0.5 - 48;
        ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bannerX, bannerY, bannerW, 96, 14);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FACC15';
        ctx.font = '800 12px Outfit, sans-serif';
        ctx.fillText(formatTag, w * 0.5, bannerY + 24);

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '900 18px "Barlow Condensed", Outfit, sans-serif';
        ctx.fillText(`${teamLeft}   VS   ${teamRight}`, w * 0.5, bannerY + 56, bannerW - 28);

        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 11px Outfit, sans-serif';
        ctx.fillText('Prepare-se para o impacto!', w * 0.5, bannerY + 79);
      }
      ctx.restore();
    }

    // Smooth Cinematic Scene Transition Fade-to-Black Curtain & Story Caption
    this.renderTransitionOverlay(ctx, w, h);
  }

  private updateVisualTransitions(dt: number): void {
    if (this.sceneFadeAlpha !== this.sceneFadeTarget) {
      const diff = this.sceneFadeTarget - this.sceneFadeAlpha;
      const step = this.sceneFadeSpeed * dt;
      if (Math.abs(diff) <= step) {
        this.sceneFadeAlpha = this.sceneFadeTarget;
      } else {
        this.sceneFadeAlpha += Math.sign(diff) * step;
      }
    }

    if (this.sceneBlurPx !== this.sceneBlurTarget) {
      const bDiff = this.sceneBlurTarget - this.sceneBlurPx;
      const bStep = this.sceneBlurSpeed * dt;
      if (Math.abs(bDiff) <= bStep) {
        this.sceneBlurPx = this.sceneBlurTarget;
      } else {
        this.sceneBlurPx += Math.sign(bDiff) * bStep;
      }
    }

    if (this.transitionCaptionTimer > 0) {
      this.transitionCaptionTimer = Math.max(0, this.transitionCaptionTimer - dt);
      if (this.transitionCaptionTimer === 0 && !this.pendingSceneTransition) {
        this.transitionCaption = null;
      }
    }

    if (this.pendingSceneTransition && !this.pendingSceneTransition.midpointFired) {
      if (this.sceneFadeAlpha >= 0.96) {
        this.pendingSceneTransition.holdTimer -= dt;
        if (this.pendingSceneTransition.holdTimer <= 0) {
          const cb = this.pendingSceneTransition.onMidpoint;
          this.pendingSceneTransition.midpointFired = true;
          this.pendingSceneTransition = null;
          this.skipStartCombatFadeSfx = true;
          cb();
        }
      }
    }

    if (this.pendingSceneReveal && !this.pendingSceneTransition && this.sceneFadeAlpha <= 0.04) {
      const revealCb = this.pendingSceneReveal.onReady;
      this.pendingSceneReveal = null;
      revealCb();
    }
  }

  private renderTransitionOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ): void {
    if (this.sceneFadeAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(4, 7, 15, ${clamp(this.sceneFadeAlpha, 0, 1).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (this.transitionCaption && this.sceneFadeAlpha > 0.14) {
      const capAlpha = clamp((this.sceneFadeAlpha - 0.14) / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = capAlpha;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FACC15';
      ctx.font = '800 12px Outfit, sans-serif';
      ctx.fillText(this.transitionCaption.subtitle, w * 0.5, h * 0.5 - 16, Math.max(200, w - 48));
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '900 22px "Barlow Condensed", Outfit, sans-serif';
      ctx.fillText(this.transitionCaption.title, w * 0.5, h * 0.5 + 14, Math.max(220, w - 48));
      ctx.restore();
    }
  }

  private drawAnimeSkyLayers(
    ctx: CanvasRenderingContext2D,
    w: number,
    horizonY: number,
    skyBandH: number,
    region: RegionDef,
    light: GlobalLightSource
  ): void {
    const isDark = region.id === 'terras_babidi';
    const cloudLit = isDark ? 'rgba(216, 180, 254, 0.42)' : 'rgba(255, 255, 255, 0.78)';
    const cloudShadow = isDark ? 'rgba(59, 7, 100, 0.5)' : 'rgba(148, 163, 184, 0.52)';

    // Drifting cel-shaded anime clouds positioned safely above the mountain ridge
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const rawCx = (i * 340 + this.elapsedTime * (7 + (i % 3) * 2.5) - this.camera.x * 0.16);
      const wrapW = w + 320;
      const baseCx = (((rawCx % wrapW) + wrapW) % wrapW) - 160;
      const cy = horizonY - skyBandH * (0.48 + (i % 3) * 0.16);
      const cw = 90 + (i % 2) * 32;

      ctx.fillStyle = cloudShadow;
      ctx.beginPath();
      ctx.roundRect(baseCx - cw * 0.5, cy + 4, cw, 15, 7);
      ctx.fill();

      ctx.fillStyle = cloudLit;
      ctx.beginPath();
      ctx.arc(baseCx - cw * 0.24, cy + 2, 14, 0, Math.PI * 2);
      ctx.arc(baseCx + 2, cy - 5, 20, 0, Math.PI * 2);
      ctx.arc(baseCx + cw * 0.25, cy + 3, 13, 0, Math.PI * 2);
      ctx.roundRect(baseCx - cw * 0.48, cy - 2, cw * 0.96, 13, 6);
      ctx.fill();
    }

    // Layered distant anime silhouette along horizon (tropical islets for Kame, mountains elsewhere)
    const px = -(((this.camera.x * 0.18) % 360 + 360) % 360);
    const ridgeBaseY = horizonY + 4;
    ctx.fillStyle = isDark
      ? 'rgba(46, 16, 101, 0.62)'
      : region.id === 'ilha_kame'
      ? 'rgba(14, 116, 144, 0.42)'
      : 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-400, ridgeBaseY);
    for (let rx = -360; rx < w + 420; rx += 180) {
      const x0 = rx + px;
      if (region.id === 'ilha_kame') {
        ctx.lineTo(x0 + 45, ridgeBaseY - 12);
        ctx.lineTo(x0 + 95, ridgeBaseY - 6);
        ctx.lineTo(x0 + 135, ridgeBaseY - 16);
        ctx.lineTo(x0 + 180, ridgeBaseY - 4);
      } else {
        ctx.lineTo(x0 + 45, ridgeBaseY - 30);
        ctx.lineTo(x0 + 95, ridgeBaseY - 15);
        ctx.lineTo(x0 + 145, ridgeBaseY - 40);
        ctx.lineTo(x0 + 180, ridgeBaseY - 12);
      }
    }
    ctx.lineTo(w + 420, ridgeBaseY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = light.lightColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawAmbientSceneMotes(
    ctx: CanvasRenderingContext2D,
    region: RegionDef,
    light: GlobalLightSource
  ): void {
    const count = 14;
    const isEmber = region.id === 'montanhas' || region.id === 'terras_babidi';
    const isWater = region.id === 'ilha_kame';
    ctx.save();
    for (let i = 0; i < count; i++) {
      const seed = i * 97.3;
      const mx = ((seed * 19 + this.elapsedTime * (isEmber ? 26 : 18) * (i % 2 === 0 ? 1 : 0.7)) % region.width);
      const my = ((seed * 13 + Math.sin(this.elapsedTime * 1.4 + i) * 32 + this.elapsedTime * (isEmber ? -18 : 14)) % (region.height - 90) + (region.height - 90)) % (region.height - 90) + 80;
      const alpha = 0.28 + 0.25 * Math.sin(this.elapsedTime * 3 + i);

      ctx.globalAlpha = alpha;
      if (isEmber) {
        ctx.fillStyle = region.id === 'terras_babidi' ? '#E879F9' : '#FB923C';
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (isWater) {
        ctx.fillStyle = light.skyOrbCore;
        ctx.beginPath();
        ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = region.id === 'cidade_satan' ? 'rgba(255,255,255,0.55)' : '#86EFAC';
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(this.elapsedTime * 2 + i);
        ctx.fillRect(-3, -1.2, 6, 2.4);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawSpeedLinesOverlay(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number): void {
    ctx.save();
    ctx.globalAlpha = 0.34 * alpha;
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerR = Math.hypot(w, h) * 0.65;
    const innerR = Math.min(w, h) * 0.32;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + this.elapsedTime * 9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRegionGroundAndWater(
    ctx: CanvasRenderingContext2D,
    region: RegionDef,
    light: GlobalLightSource,
    highQuality: boolean,
    worldHorizonY: number
  ): void {
    const viewWorldW = this.canvas.width / Math.max(0.2, this.camera.zoom);
    const viewWorldH = this.canvas.height / Math.max(0.2, this.camera.zoom);
    const extLeft = Math.min(-600, this.camera.x - 160);
    const extRight = Math.max(region.width + 600, this.camera.x + viewWorldW + 160);
    const extBottom = Math.max(region.height + 600, this.camera.y + viewWorldH + 160);
    const extWidth = extRight - extLeft;
    const extHeight = extBottom - worldHorizonY;

    if (region.id === 'ilha_kame') {
      // Seamless infinite turquoise ocean surrounding Kame House Island
      const seaGrad = ctx.createLinearGradient(0, worldHorizonY, 0, extBottom);
      seaGrad.addColorStop(0, '#38BDF8');
      seaGrad.addColorStop(0.35, '#0284C7');
      seaGrad.addColorStop(1, '#0369A1');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(extLeft, worldHorizonY, extWidth, extHeight);

      // Gentle ocean wave highlights across open sea
      ctx.save();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
      ctx.lineWidth = 2;
      const waveShift = Math.sin(this.elapsedTime * 2.2) * 14;
      for (let wy = 90; wy < region.height + 240; wy += 110) {
        for (let wx = -260; wx < region.width + 260; wx += 220) {
          ctx.beginPath();
          ctx.moveTo(wx + waveShift, wy);
          ctx.quadraticCurveTo(wx + 55 + waveShift, wy - 7, wx + 110 + waveShift, wy);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Golden sandy island + west beach landing connecting cleanly to Florestas portal
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.roundRect(10, 114, 1254, 752, 56);
      ctx.fill();

      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.beginPath();
      ctx.roundRect(14, 118, 1246, 744, 52);
      ctx.fill();

      const sandGrad = ctx.createLinearGradient(0, 120, 0, 860);
      sandGrad.addColorStop(0, '#F3DBA8');
      sandGrad.addColorStop(0.5, '#E7C88B');
      sandGrad.addColorStop(1, '#DFBE7E');
      ctx.fillStyle = sandGrad;
      ctx.beginPath();
      ctx.roundRect(18, 120, 1240, 740, 48);
      ctx.fill();

      // Wooden coastal dock at the west portal (kame_to_flr)
      ctx.fillStyle = '#78350F';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-8, 412, 118, 166, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      for (let py = 424; py < 572; py += 20) {
        ctx.fillRect(0, py, 102, 12);
      }
    } else {
      // Seamless outer terrain apron beyond playable borders so wide/tall screens never expose cut edges
      ctx.fillStyle = region.groundColor;
      ctx.fillRect(extLeft, worldHorizonY, extWidth, extHeight);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.24)';
      ctx.fillRect(extLeft, worldHorizonY, extWidth, extHeight);

      // Rich multi-stop playable region ground gradient
      const gGrad = ctx.createLinearGradient(0, worldHorizonY, 0, region.height);
      gGrad.addColorStop(0, region.groundColor);
      gGrad.addColorStop(0.55, region.groundAccent);
      gGrad.addColorStop(1, region.groundColor);
      ctx.fillStyle = gGrad;
      ctx.fillRect(0, worldHorizonY, region.width, region.height - worldHorizonY);

      // Crisp playable map border frame
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.lineWidth = 5;
      ctx.strokeRect(2, worldHorizonY + 2, region.width - 4, region.height - worldHorizonY - 4);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(6, worldHorizonY + 6, region.width - 12, region.height - worldHorizonY - 12);
    }

    if (highQuality) {
      const sunWash = ctx.createRadialGradient(
        light.worldX,
        Math.max(80, light.worldY + 340),
        40,
        light.worldX,
        region.height * 0.5,
        Math.max(region.width, region.height) * 0.9
      );
      sunWash.addColorStop(0, light.ambientWarmth);
      sunWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sunWash;
      ctx.fillRect(0, worldHorizonY, region.width, region.height - worldHorizonY);
    }

    // Subtle paved avenues or natural trails leading toward portals so navigation feels organic
    const isUrban = region.id === 'cidade_satan' || region.id === 'escola_estrela_laranja';
    ctx.save();
    if (region.id === 'cidade_satan') {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.36)';
      ctx.fillRect(0, 440, region.width, 130); // East-West avenue
      ctx.fillRect(545, worldHorizonY, 115, 420); // North avenue to Montanhas
      ctx.fillRect(790, 640, 115, region.height - 640); // South avenue to Florestas
    } else if (region.id !== 'ilha_kame' && region.id !== 'arena_torneio') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 54;
      ctx.lineCap = 'round';
      for (const pt of region.portals) {
        ctx.beginPath();
        ctx.moveTo(region.width * 0.5, region.height * 0.52);
        ctx.lineTo(pt.x + pt.w * 0.5, pt.y + pt.h * 0.5);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Deterministic terrain textures: anime grass tufts, pebble clusters, or paved road markings
    ctx.save();
    for (let gx = 45; gx < region.width; gx += 165) {
      for (let gy = 112; gy < region.height; gy += 135) {
        const jitterX = ((gx * 13 + gy * 7) % 37) - 18;
        const jitterY = ((gx * 5 + gy * 17) % 29) - 14;
        const tx = gx + jitterX;
        const ty = gy + jitterY;
        if (isUrban) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.fillRect(tx, ty, 52, 8);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
          ctx.beginPath();
          ctx.ellipse(tx + 24, ty + 24, 18, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (region.id !== 'ilha_kame') {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx - 4, ty - 8);
          ctx.moveTo(tx + 3, ty);
          ctx.lineTo(tx + 5, ty - 10);
          ctx.moveTo(tx + 7, ty);
          ctx.lineTo(tx + 12, ty - 7);
          ctx.stroke();
          ctx.fillStyle = `rgba(${light.shadowRgb}, 0.14)`;
          ctx.beginPath();
          ctx.ellipse(tx + 22, ty + 10, 8, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Tournament Tatame Ring special floor with stone slab tiling & shadow skirt
    if (region.id === 'arena_torneio') {
      ctx.fillStyle = `rgba(${light.shadowRgb}, 0.36)`;
      ctx.fillRect(324, 274, 880, 500);
      const stoneGrad = ctx.createLinearGradient(310, 260, 1190, 760);
      stoneGrad.addColorStop(0, '#F5F5F4');
      stoneGrad.addColorStop(1, '#D6D3D1');
      ctx.fillStyle = stoneGrad;
      ctx.fillRect(310, 260, 880, 500);

      // Stone slab grid
      ctx.strokeStyle = 'rgba(120, 113, 108, 0.25)';
      ctx.lineWidth = 1.4;
      for (let sx = 310 + 88; sx < 1190; sx += 88) {
        ctx.beginPath();
        ctx.moveTo(sx, 260);
        ctx.lineTo(sx, 760);
        ctx.stroke();
      }
      for (let sy = 260 + 62.5; sy < 760; sy += 62.5) {
        ctx.beginPath();
        ctx.moveTo(310, sy);
        ctx.lineTo(1190, sy);
        ctx.stroke();
      }

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 7;
      ctx.strokeRect(310, 260, 880, 500);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.strokeRect(340, 290, 820, 440);
    }

    // Water bodies rendered below cast shadows & entities with sun specular reflections
    for (const obs of region.obstacles) {
      if (obs.kind !== 'water') continue;
      // Kame Island's surrounding ocean is already rendered seamlessly as a full coastline above
      if (region.id === 'ilha_kame' && obs.id.startsWith('kame_mar_')) continue;
      const wGrad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.h);
      wGrad.addColorStop(0, '#38BDF8');
      wGrad.addColorStop(0.45, '#0284C7');
      wGrad.addColorStop(1, '#0369A1');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Sun-aligned specular shimmer & animated water caustics
      const sunSideX = clamp((light.worldX - obs.x) / Math.max(1, obs.w), 0.15, 0.85);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.ellipse(
        obs.x + obs.w * sunSideX,
        obs.y + obs.h * 0.34,
        Math.min(70, obs.w * 0.25),
        Math.min(28, obs.h * 0.18),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const wave = Math.sin(this.elapsedTime * 2.8) * 10;
      ctx.moveTo(obs.x + 20, obs.y + obs.h * 0.35);
      ctx.quadraticCurveTo(obs.x + obs.w * 0.5 + wave, obs.y + obs.h * 0.28, obs.x + obs.w - 20, obs.y + obs.h * 0.35);
      ctx.moveTo(obs.x + 30, obs.y + obs.h * 0.68);
      ctx.quadraticCurveTo(obs.x + obs.w * 0.5 - wave, obs.y + obs.h * 0.74, obs.x + obs.w - 30, obs.y + obs.h * 0.68);
      ctx.stroke();

      if (obs.label) {
        ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
        ctx.beginPath();
        ctx.roundRect(obs.x + obs.w * 0.5 - 64, obs.y + obs.h - 26, 128, 19, 5);
        ctx.fill();
        ctx.fillStyle = '#E0F2FE';
        ctx.font = '700 11px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(obs.label, obs.x + obs.w * 0.5, obs.y + obs.h - 13);
      }
    }
  }

  private drawRegionObstacles(
    ctx: CanvasRenderingContext2D,
    region: RegionDef,
    light: GlobalLightSource,
    highQuality: boolean
  ): void {
    for (const obs of region.obstacles) {
      if (obs.kind === 'water') continue;

      const cx = obs.x + obs.w * 0.5;
      const lightRight = light.worldX >= cx;

      if (obs.kind === 'tree') {
        const cy = obs.y + obs.h * 0.42;
        const r = obs.w * 0.45;
        // Cel-shaded bark trunk
        ctx.fillStyle = '#78350F';
        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.roundRect(obs.x + obs.w * 0.38, obs.y + obs.h * 0.52, obs.w * 0.24, obs.h * 0.45, 4);
        ctx.fill();
        ctx.fillStyle = '#451A03';
        ctx.fillRect(
          lightRight ? obs.x + obs.w * 0.38 : obs.x + obs.w * 0.5,
          obs.y + obs.h * 0.54,
          obs.w * 0.12,
          obs.h * 0.42
        );
        ctx.stroke();

        // DBZ Anime Foliage clusters with crisp cel-shadow & sunlit crown
        ctx.fillStyle = '#14532D';
        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(cx - r * 0.25, cy + r * 0.14, r * 0.72, 0, Math.PI * 2);
        ctx.arc(cx + r * 0.26, cy + r * 0.14, r * 0.72, 0, Math.PI * 2);
        ctx.arc(cx, cy - r * 0.08, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const sunOff = lightRight ? r * 0.12 : -r * 0.12;
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.arc(cx + sunOff * 0.6, cy - r * 0.14, r * 0.7, 0, Math.PI * 2);
        ctx.fill();

        // Crisp anime sunlit rim cluster
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.arc(cx + sunOff * 1.45, cy - r * 0.34, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      } else if (obs.kind === 'rock' || obs.kind === 'ring_wall') {
        const isPillar = obs.kind === 'ring_wall';
        if (isPillar) {
          ctx.fillStyle = '#E7E5E4';
          ctx.strokeStyle = '#090D16';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 6);
          ctx.fill();
          // Shadow half opposite light
          ctx.fillStyle = '#A8A29E';
          ctx.fillRect(lightRight ? obs.x + 2 : cx, obs.y + 2, obs.w * 0.48, obs.h - 4);
          ctx.stroke();
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(obs.x + 4, obs.y + 4, obs.w - 8, 8);
        } else {
          // Faceted DBZ canyon rock formation with sunlit & shaded planes
          ctx.fillStyle = '#78716C';
          ctx.strokeStyle = '#090D16';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w * 0.12, obs.y + obs.h);
          ctx.lineTo(obs.x, obs.y + obs.h * 0.45);
          ctx.lineTo(obs.x + obs.w * 0.26, obs.y + 4);
          ctx.lineTo(obs.x + obs.w * 0.74, obs.y);
          ctx.lineTo(obs.x + obs.w, obs.y + obs.h * 0.42);
          ctx.lineTo(obs.x + obs.w * 0.9, obs.y + obs.h);
          ctx.closePath();
          ctx.fill();

          // Shaded rock facet opposite global light
          ctx.fillStyle = '#44403C';
          ctx.beginPath();
          if (lightRight) {
            ctx.moveTo(obs.x + obs.w * 0.12, obs.y + obs.h);
            ctx.lineTo(obs.x, obs.y + obs.h * 0.45);
            ctx.lineTo(obs.x + obs.w * 0.26, obs.y + 4);
            ctx.lineTo(obs.x + obs.w * 0.48, obs.y + obs.h * 0.5);
            ctx.lineTo(obs.x + obs.w * 0.44, obs.y + obs.h);
          } else {
            ctx.moveTo(obs.x + obs.w * 0.52, obs.y + obs.h);
            ctx.lineTo(obs.x + obs.w * 0.5, obs.y + obs.h * 0.48);
            ctx.lineTo(obs.x + obs.w * 0.74, obs.y);
            ctx.lineTo(obs.x + obs.w, obs.y + obs.h * 0.42);
            ctx.lineTo(obs.x + obs.w * 0.9, obs.y + obs.h);
          }
          ctx.closePath();
          ctx.fill();

          // Sunlit facet highlight
          ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
          ctx.beginPath();
          if (lightRight) {
            ctx.moveTo(obs.x + obs.w * 0.5, obs.y + 2);
            ctx.lineTo(obs.x + obs.w * 0.74, obs.y);
            ctx.lineTo(obs.x + obs.w, obs.y + obs.h * 0.42);
            ctx.lineTo(obs.x + obs.w * 0.52, obs.y + obs.h * 0.46);
          } else {
            ctx.moveTo(obs.x + obs.w * 0.26, obs.y + 4);
            ctx.lineTo(obs.x + obs.w * 0.52, obs.y + 2);
            ctx.lineTo(obs.x + obs.w * 0.48, obs.y + obs.h * 0.46);
            ctx.lineTo(obs.x, obs.y + obs.h * 0.45);
          }
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#090D16';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w * 0.12, obs.y + obs.h);
          ctx.lineTo(obs.x, obs.y + obs.h * 0.45);
          ctx.lineTo(obs.x + obs.w * 0.26, obs.y + 4);
          ctx.lineTo(obs.x + obs.w * 0.74, obs.y);
          ctx.lineTo(obs.x + obs.w, obs.y + obs.h * 0.42);
          ctx.lineTo(obs.x + obs.w * 0.9, obs.y + obs.h);
          ctx.closePath();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w * 0.26, obs.y + 6);
          ctx.lineTo(obs.x + obs.w * 0.48, obs.y + obs.h * 0.48);
          ctx.lineTo(obs.x + obs.w * 0.92, obs.y + obs.h * 0.42);
          ctx.stroke();
        }
      } else if (obs.kind === 'ship') {
        const lightShiftX = lightRight ? obs.w * 0.6 : obs.w * 0.35;
        const sGrad = ctx.createRadialGradient(
          obs.x + lightShiftX,
          obs.y + obs.h * 0.32,
          10,
          cx,
          obs.y + obs.h * 0.5,
          obs.w * 0.55
        );
        sGrad.addColorStop(0, '#64748B');
        sGrad.addColorStop(0.58, '#1E293B');
        sGrad.addColorStop(1, '#090D16');
        ctx.fillStyle = sGrad;
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx, obs.y + obs.h * 0.5, obs.w * 0.5, obs.h * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, obs.y + obs.h * 0.5, obs.w * 0.34, obs.h * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Architectural anime building with directional cel shadow plane & sunlit facade
        const baseColor = obs.color || '#94A3B8';
        ctx.fillStyle = baseColor;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
        ctx.fill();

        // Cel-shaded shadow side opposite global light source
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        if (lightRight) {
          ctx.fillRect(obs.x, obs.y, obs.w * 0.34, obs.h);
        } else {
          ctx.fillRect(obs.x + obs.w * 0.66, obs.y, obs.w * 0.34, obs.h);
        }
        // Sunlit edge highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        if (lightRight) {
          ctx.fillRect(obs.x + obs.w - 8, obs.y, 8, obs.h);
        } else {
          ctx.fillRect(obs.x, obs.y, 8, obs.h);
        }
        ctx.restore();

        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
        ctx.stroke();

        // Roof cornice band
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.fillRect(obs.x + 2, obs.y + 2, obs.w - 4, 22);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.fillRect(obs.x + 4, obs.y + 3, obs.w - 8, 4);

        // Reflective anime windows across multiple floors
        if (highQuality || obs.w > 120) {
          for (let wy = obs.y + 32; wy < obs.y + obs.h - 32; wy += 30) {
            for (let wx = obs.x + 16; wx < obs.x + obs.w - 24; wx += 32) {
              ctx.fillStyle = '#090D16';
              ctx.fillRect(wx - 1, wy - 1, 18, 20);
              ctx.fillStyle = 'rgba(125, 211, 252, 0.62)';
              ctx.fillRect(wx, wy, 16, 18);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
              ctx.fillRect(lightRight ? wx + 10 : wx + 2, wy + 2, 4, 14);
            }
          }
        }
      }

      // Enterable building doorway & welcoming threshold indicator
      if (INTERIORS[obs.id]) {
        const door = getBuildingEntranceDoor(obs);
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 4);
        // Warm awning above entrance
        ctx.fillStyle = '#B91C1C';
        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(door.x - 5, door.y - 14, door.w + 10, 10, 3);
        ctx.fill();
        ctx.stroke();
        // Doorway frame
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.roundRect(door.x, door.y - 6, door.w, 16, 4);
        ctx.fill();
        ctx.stroke();
        // Warm indoor glow
        ctx.fillStyle = `rgba(253, 224, 71, ${0.42 + pulse * 0.25})`;
        ctx.fillRect(door.x + 5, door.y - 3, door.w - 10, 11);
        // Threshold mat
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.ellipse(door.centerX, door.centerY + 4, door.w * 0.45, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (obs.label) {
        ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(cx - 72, obs.y + obs.h - 28, 144, 21, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 11px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(obs.label, cx, obs.y + obs.h - 14);
      }
    }
  }

  private findPortalStepTowardRegion(fromRegion: RegionId, targetRegion: RegionId): PortalZone | null {
    if (fromRegion === targetRegion) return null;
    const direct = REGIONS[fromRegion].portals.find((p) => p.targetRegion === targetRegion);
    if (direct) return direct;

    // BFS shortest portal path across regions
    const queue: Array<{ region: RegionId; firstPortal: PortalZone }> = [];
    const visited = new Set<RegionId>([fromRegion]);
    for (const p of REGIONS[fromRegion].portals) {
      queue.push({ region: p.targetRegion, firstPortal: p });
      visited.add(p.targetRegion);
    }
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr.region === targetRegion) return curr.firstPortal;
      for (const nextP of REGIONS[curr.region].portals) {
        if (!visited.has(nextP.targetRegion)) {
          visited.add(nextP.targetRegion);
          queue.push({ region: nextP.targetRegion, firstPortal: curr.firstPortal });
        }
      }
    }
    return REGIONS[fromRegion].portals[0] || null;
  }

  private resolveStoryGuideTarget(region: RegionDef): {
    x: number;
    y: number;
    label: string;
    shortLabel: string;
    isPortal: boolean;
    dist: number;
  } | null {
    if (!this.storyGuide) return null;
    const p = this.explorePlayer;

    if (this.storyGuide.targetRegion !== region.id) {
      const nextPortal = this.findPortalStepTowardRegion(region.id, this.storyGuide.targetRegion);
      if (!nextPortal) return null;
      const tx = nextPortal.x + nextPortal.w * 0.5;
      const ty = nextPortal.y + nextPortal.h * 0.5;
      const targetRegionName = REGIONS[this.storyGuide.targetRegion].name;
      return {
        x: tx,
        y: ty,
        label: `Portal → ${targetRegionName} (Ep. ${this.storyGuide.chapterNumber})`,
        shortLabel: `Portal: ${targetRegionName}`,
        isPortal: true,
        dist: Math.hypot(tx - p.x, ty - p.y),
      };
    }

    const tx = this.storyGuide.targetX;
    const ty = this.storyGuide.targetY;
    return {
      x: tx,
      y: ty,
      label: `EP. ${this.storyGuide.chapterNumber} · ${this.storyGuide.locationLabel}`,
      shortLabel: `Ep. ${this.storyGuide.chapterNumber}: ${this.storyGuide.locationLabel}`,
      isPortal: false,
      dist: Math.hypot(tx - p.x, ty - p.y),
    };
  }

  private drawStoryWaypointGuide(ctx: CanvasRenderingContext2D, region: RegionDef): void {
    const target = this.resolveStoryGuideTarget(region);
    if (!target) return;

    const p = this.explorePlayer;
    const tx = target.x;
    const ty = target.y;
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dist = target.dist;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 5.2);
    const primaryColor = target.isPortal ? '#38BDF8' : '#FACC15';
    const glowRgba = target.isPortal ? 'rgba(56, 189, 248,' : 'rgba(250, 204, 21,';

    ctx.save();

    // 1. Subtle dashed trajectory line from player toward the beacon when far enough
    if (dist >= 70) {
      ctx.save();
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -this.elapsedTime * 36;
      ctx.strokeStyle = `${glowRgba} 0.32)`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 6);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Vertical Sky Light Pillar Beacon at exact target spot
    const beamH = 310;
    const beamGrad = ctx.createLinearGradient(tx, ty - beamH, tx, ty + 8);
    beamGrad.addColorStop(0, `${glowRgba} 0)`);
    beamGrad.addColorStop(0.65, `${glowRgba} ${0.22 + pulse * 0.14})`);
    beamGrad.addColorStop(1, `${glowRgba} ${0.42 + pulse * 0.2})`);
    ctx.fillStyle = beamGrad;
    ctx.fillRect(tx - 24, ty - beamH, 48, beamH + 8);

    const coreGrad = ctx.createLinearGradient(tx, ty - beamH * 0.78, tx, ty + 4);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    coreGrad.addColorStop(1, `rgba(255, 255, 255, ${0.42 + pulse * 0.24})`);
    ctx.fillStyle = coreGrad;
    ctx.fillRect(tx - 6, ty - beamH * 0.78, 12, beamH * 0.78 + 4);

    // 3. Double concentric pulsing ground radar rings
    const outerR = 38 + Math.sin(this.elapsedTime * 4.5) * 7;
    const innerR = 20 + Math.cos(this.elapsedTime * 4.5) * 4;
    ctx.fillStyle = `${glowRgba} ${0.14 + pulse * 0.1})`;
    ctx.beginPath();
    ctx.ellipse(tx, ty + 6, outerR, outerR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(tx, ty + 6, outerR, outerR * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(tx, ty + 6, innerR, innerR * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Bouncing target diamond marker above the spot
    const bob = Math.sin(this.elapsedTime * 5) * 6;
    const markerY = ty - 76 + bob;
    ctx.fillStyle = primaryColor;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(tx, markerY - 14);
    ctx.lineTo(tx + 12, markerY);
    ctx.lineTo(tx, markerY + 14);
    ctx.lineTo(tx - 12, markerY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 5. High-contrast floating objective label pill
    const meters = Math.round(dist / 10);
    const subText =
      dist < 64 && !target.isPortal
        ? 'NO LOCAL · Pressione [E] para iniciar!'
        : `${target.isPortal ? 'ATRAVESSAR PORTAL' : 'OBJETIVO EXATO'} · ${meters}m`;

    ctx.font = '700 12px Outfit, sans-serif';
    const textW = Math.max(ctx.measureText(target.label).width, ctx.measureText(subText).width);
    const boxW = Math.min(340, Math.max(200, textW + 28));
    const boxX = tx - boxW * 0.5;
    const boxY = markerY - 58;

    ctx.fillStyle = 'rgba(9, 13, 22, 0.94)';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, 38, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEF08A';
    ctx.font = '700 11px Outfit, sans-serif';
    ctx.fillText(target.label, tx, boxY + 15, boxW - 14);

    ctx.fillStyle = target.isPortal ? '#7DD3FC' : '#34D399';
    ctx.font = '800 10px Outfit, sans-serif';
    ctx.fillText(subText, tx, boxY + 30, boxW - 14);

    // 6. Orbiting directional compass arrow around Felipe when >= 42px away
    if (dist >= 42) {
      const ang = Math.atan2(dy, dx);
      const arrowR = 56;
      const ax = p.x + Math.cos(ang) * arrowR;
      const ay = p.y - 12 + Math.sin(ang) * arrowR;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawStoryOffscreenIndicator(
    ctx: CanvasRenderingContext2D,
    region: RegionDef,
    w: number,
    h: number
  ): void {
    const target = this.resolveStoryGuideTarget(region);
    if (!target) return;

    const sx = (target.x - this.camera.x) * this.camera.zoom;
    const sy = (target.y - this.camera.y) * this.camera.zoom;
    const padX = 110;
    const padTop = 128;
    const padBottom = 86;

    if (sx >= 24 && sx <= w - 24 && sy >= 64 && sy <= h - 40) {
      return; // Beacon is already visible on screen
    }

    const cx = w * 0.5;
    const cy = h * 0.5;
    const ang = Math.atan2(sy - cy, sx - cx);
    const ix = clamp(sx, padX, w - padX);
    const iy = clamp(sy, padTop, h - padBottom);
    const primaryColor = target.isPortal ? '#38BDF8' : '#FACC15';
    const meters = Math.round(target.dist / 10);

    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 22, 0.94)';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(ix - 96, iy - 22, 192, 44, 10);
    ctx.fill();
    ctx.stroke();

    // Arrow icon pointing toward offscreen target
    ctx.save();
    ctx.translate(ix - 74, iy);
    ctx.rotate(ang);
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FEF08A';
    ctx.font = '700 11px Outfit, sans-serif';
    ctx.fillText(target.shortLabel, ix - 56, iy - 4, 140);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 10px Outfit, sans-serif';
    ctx.fillText(`Farol a ${meters}m`, ix - 56, iy + 12, 140);
    ctx.restore();
  }

  private drawExplorationShadows(
    ctx: CanvasRenderingContext2D,
    region: RegionDef,
    light: GlobalLightSource,
    highQuality: boolean
  ): void {
    for (const col of region.collectibles) {
      if (this.progress.collectedSpotIds.includes(col.id)) continue;
      const bob = Math.sin(this.elapsedTime * 4) * 4;
      drawDynamicCollectibleShadow(ctx, col.x, col.y, bob, light);
    }

    for (const npc of NPCS) {
      if (npc.interiorId || npc.regionId !== region.id) continue;
      const pos = this.getLiveNpcPosition(npc);
      drawDynamicCharacterShadow(ctx, {
        x: pos.x,
        y: pos.y,
        altitude: 0,
        facing: this.explorePlayer.x < pos.x ? -1 : 1,
        light,
        highQuality,
      });
    }

    for (const fe of this.fieldEnemies) {
      if (!fe.alive) continue;
      drawDynamicCharacterShadow(ctx, {
        x: fe.x,
        y: fe.y,
        altitude: 0,
        facing: this.explorePlayer.x < fe.x ? -1 : 1,
        light,
        highQuality,
      });
    }

    const p = this.explorePlayer;
    const pAlt = p.isFlying ? 16 + Math.sin(this.elapsedTime * 5.2) * 4.5 : 0;
    const pAuraColor =
      p.transformation !== 'base'
        ? TRANSFORMATIONS[p.transformation].auraColor
        : this.customization.kiEffectColor;
    drawDynamicCharacterShadow(ctx, {
      x: p.x,
      y: p.y,
      altitude: pAlt,
      facing: p.facing,
      auraColor: p.transformation !== 'base' ? pAuraColor : undefined,
      auraStrength: p.transformation !== 'base' ? 0.72 : 0,
      light,
      highQuality,
    });
  }

  private drawCombatShadows(
    ctx: CanvasRenderingContext2D,
    light: GlobalLightSource,
    highQuality: boolean
  ): void {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    if (!pf || !ef) return;

    for (const f of [pf, ...this.allyFighters, ef, ...this.extraEnemyFighters]) {
      const alt = f.isFlying ? 16 + Math.sin(this.elapsedTime * 5.2) * 4.5 : 0;
      const isActiveAura = f.transformation !== 'base' || f.state === 'chargeKi' || f.state === 'transform' || f.state === 'heavySmash';
      drawDynamicCharacterShadow(ctx, {
        x: f.x,
        y: f.y,
        altitude: alt,
        facing: f.facing,
        isKnockdown: f.state === 'knockdown' || f.state === 'unconscious',
        auraColor: isActiveAura ? this.getPlayerKiColor(f) : undefined,
        auraStrength: f.state === 'transform' || f.state === 'heavySmash' ? 1 : isActiveAura ? 0.75 : 0,
        light,
        highQuality,
      });
    }

    // Projectiles & beams cast faint ground energy pools underneath them
    for (const proj of this.projectiles) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.ellipse(proj.x, proj.y + 34, proj.radius * 1.4, proj.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawExplorationEntities(
    ctx: CanvasRenderingContext2D,
    region: RegionDef,
    light: GlobalLightSource
  ): void {
    const pulse = 0.7 + Math.sin(this.elapsedTime * 4) * 0.25;

    for (const portal of region.portals) {
      const locked = portal.requiredStoryFlag && !this.progress.storyFlags.includes(portal.requiredStoryFlag);
      ctx.fillStyle = locked ? 'rgba(239, 68, 68, 0.24)' : `rgba(245, 158, 11, ${0.22 + pulse * 0.14})`;
      ctx.strokeStyle = locked ? '#EF4444' : '#FACC15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(portal.x, portal.y, portal.w, portal.h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0B101B';
      ctx.beginPath();
      ctx.roundRect(portal.x + portal.w * 0.5 - 78, portal.y + portal.h * 0.5 - 12, 156, 24, 6);
      ctx.fill();
      ctx.fillStyle = locked ? '#FCA5A5' : '#FEF08A';
      ctx.font = '700 11px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`➜ ${portal.label}`, portal.x + portal.w * 0.5, portal.y + portal.h * 0.5 + 4);
    }

    for (const col of region.collectibles) {
      if (this.progress.collectedSpotIds.includes(col.id)) continue;
      const bob = Math.sin(this.elapsedTime * 4) * 4;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(col.x, col.y + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(col.x - 4, col.y - 4 + bob, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.font = '700 11px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`★ ${col.label}`, col.x, col.y - 20 + bob);
    }

    for (const ts of region.trainingSpots) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ts.x, ts.y, 26 + Math.sin(this.elapsedTime * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '700 12px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚡ ${ts.label}`, ts.x, ts.y - 34);
    }

    for (const pr of OUTDOOR_PROPS) {
      if (pr.regionId !== region.id) continue;
      this.drawInteractiveProp(ctx, pr);
    }

    // Y-depth sort grounded characters for natural 2D occlusion
    type DrawActor = { y: number; flying: boolean; render: () => void };
    const actors: DrawActor[] = [];

    for (const npc of NPCS) {
      if (npc.interiorId || npc.regionId !== region.id) continue;
      const char = CHARACTERS[npc.characterId] || CHARACTERS.gohan;
      const pos = this.getLiveNpcPosition(npc);
      const facing: 1 | -1 = this.explorePlayer.x < pos.x ? -1 : 1;
      actors.push({
        y: pos.y,
        flying: false,
        render: () => {
          drawAnimeFighter({
            ctx,
            char,
            x: pos.x,
            y: pos.y,
            facing,
            state: pos.isMoving ? 'walk' : 'idle',
            stateTimer: 0,
            transformation: 'base',
            isFlying: false,
            isChargingKi: false,
            isBlocking: false,
            time: this.elapsedTime,
            lightDirX: getEntityLightDirX(pos.x, facing, light),
            hideGroundShadow: true,
          });
          ctx.fillStyle = '#0B101B';
          ctx.beginPath();
          ctx.roundRect(pos.x - 56, pos.y - 86, 112, 20, 6);
          ctx.fill();
          ctx.fillStyle = npc.shopNpc ? '#34D399' : '#F8FAFC';
          ctx.font = '700 12px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(npc.shopNpc ? `🛒 ${npc.name}` : npc.name, pos.x, pos.y - 72);

          if (!npc.shopNpc) {
            const routine = getNpcRoutineState(npc, this.progress?.timeOfDay ?? 'tarde');
            ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
            ctx.font = '600 9px Outfit, sans-serif';
            ctx.fillText(routine.activityLabel, pos.x, pos.y - 59, 130);
          }
        },
      });
    }

    for (const fe of this.fieldEnemies) {
      if (!fe.alive) continue;
      const char = CHARACTERS[fe.characterId] || CHARACTERS.bandit;
      const facing: 1 | -1 = this.explorePlayer.x < fe.x ? -1 : 1;
      actors.push({
        y: fe.y,
        flying: false,
        render: () => {
          drawAnimeFighter({
            ctx,
            char,
            x: fe.x,
            y: fe.y,
            facing,
            state: 'walk',
            stateTimer: 0,
            transformation: 'base',
            isFlying: false,
            isChargingKi: false,
            isBlocking: false,
            time: this.elapsedTime,
            lightDirX: getEntityLightDirX(fe.x, facing, light),
            hideGroundShadow: true,
          });
          ctx.fillStyle = '#FCA5A5';
          ctx.font = '700 12px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`⚔ ${char.name} · Nv.${fe.level}`, fe.x, fe.y - 68);
        },
      });
    }

    const p = this.explorePlayer;
    actors.push({
      y: p.y,
      flying: p.isFlying,
      render: () => {
        drawAnimeFighter({
          ctx,
          char: CHARACTERS.felipe,
          x: p.x,
          y: p.y,
          facing: p.facing,
          state: p.state,
          stateTimer: p.stateTimer,
          transformation: p.transformation,
          isFlying: p.isFlying,
          isChargingKi: p.state === 'chargeKi',
          isBlocking: false,
          customization: this.customization,
          time: this.elapsedTime,
          lightDirX: getEntityLightDirX(p.x, p.facing, light),
          hideGroundShadow: true,
          masteryLevel: this.getPlayerFormMastery('felipe', p.transformation).level,
          disguiseId: this.progress?.equippedDisguise,
        });
        if (this.progress?.kiSuppressed) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 16, 26, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      },
    });

    actors.sort((a, b) => {
      if (a.flying !== b.flying) return a.flying ? 1 : -1;
      return a.y - b.y;
    });
    this.auraParticles.render(ctx, 'back');
    for (const actor of actors) {
      actor.render();
    }
    this.auraParticles.render(ctx, 'front');
    if (this.transformAnimTimer > 0 && this.transformInExplore) {
      this.drawTransformationPillar(ctx, p.x, p.y, p.isFlying);
    }
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = '800 18px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private drawTransformationPillar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    isFlying: boolean
  ): void {
    if (this.transformAnimTimer <= 0) return;
    const progress = clamp(
      1 - this.transformAnimTimer / Math.max(0.1, this.transformAnimDuration),
      0,
      1
    );
    const def = TRANSFORMATIONS[this.transformTargetId];
    const baseY = y + (isFlying ? -12 : 18);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (progress < 0.44) {
      const chargeT = progress / 0.44;
      const orbR = 16 + chargeT * 28 + Math.sin(this.elapsedTime * 34) * 4;
      const orbGrad = ctx.createRadialGradient(x, baseY - 28, 4, x, baseY - 28, orbR * 1.9);
      orbGrad.addColorStop(0, '#FFFFFF');
      orbGrad.addColorStop(0.45, def.auraColor);
      orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5 + chargeT * 0.35;
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(x, baseY - 28, orbR * 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const burstT = clamp((progress - 0.44) / 0.56, 0, 1);
      const fade = Math.sin((1 - burstT * 0.72) * Math.PI * 0.5);
      const beamW = (26 + Math.sin(this.elapsedTime * 28) * 6) * (1 - burstT * 0.25);
      const beamH = 440;
      const beamGrad = ctx.createLinearGradient(x - beamW, baseY, x + beamW, baseY);
      beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
      beamGrad.addColorStop(0.25, def.auraColor);
      beamGrad.addColorStop(0.5, '#FFFFFF');
      beamGrad.addColorStop(0.75, def.auraColor);
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = fade * 0.8;
      ctx.fillStyle = beamGrad;
      ctx.fillRect(x - beamW * 1.5, baseY - beamH, beamW * 3, beamH + 14);

      ctx.globalAlpha = fade * 0.75;
      ctx.strokeStyle = def.auraColor;
      ctx.lineWidth = 3;
      for (let r = 0; r < 2; r++) {
        const ringY = baseY - ((burstT * 260 + r * 95) % 240);
        ctx.beginPath();
        ctx.ellipse(x, ringY, beamW * 1.5, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawCombatEntities(ctx: CanvasRenderingContext2D, light: GlobalLightSource): void {
    const pf = this.playerFighter;
    const ef = this.enemyFighter;
    if (!pf || !ef) return;

    // Ground scorch craters & destructible arena scenery
    for (const crater of this.arenaCraters) {
      ctx.save();
      ctx.globalAlpha = crater.alpha;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(crater.x, crater.y, crater.radius, crater.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (const prop of this.arenaProps) {
      if (prop.destroyed) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
      ctx.beginPath();
      ctx.ellipse(prop.x + 5, prop.y + prop.radius * 0.52, prop.radius * 0.95, prop.radius * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = prop.color;
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2.4;
      if (prop.kind === 'crate') {
        ctx.beginPath();
        ctx.roundRect(prop.x - prop.radius, prop.y - prop.radius, prop.radius * 2, prop.radius * 1.7, 5);
        ctx.fill();
        ctx.stroke();
      } else if (prop.kind === 'pillar') {
        ctx.beginPath();
        ctx.roundRect(prop.x - prop.radius * 0.65, prop.y - prop.radius * 1.35, prop.radius * 1.3, prop.radius * 2.1, 6);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(prop.x, prop.y - 4, prop.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (prop.hp < prop.maxHp) {
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(prop.x - 8, prop.y - 10);
        ctx.lineTo(prop.x + 2, prop.y + 4);
        ctx.lineTo(prop.x + 9, prop.y - 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Afterimage Ghosts
    for (const img of this.afterimages) {
      drawAfterimage(
        ctx,
        img.x,
        img.y,
        img.facing,
        img.color,
        clamp(img.life / img.maxLife, 0, 1),
        img.isFlying
      );
    }

    this.auraParticles.render(ctx, 'back');

    if (this.fusionMergedVisual && this.fusionOutcome && this.fusionOutcome !== 'failed') {
      const mergedVariant: 'perfect' | 'fat' | 'thin' =
        this.fusionOutcome === 'perfect'
          ? 'perfect'
          : this.fusionOutcome === 'fat'
          ? 'fat'
          : 'thin';
      drawAnimeFighter({
        ctx,
        char: pf.char,
        x: (pf.x + ef.x) * 0.5,
        y: (pf.y + ef.y) * 0.5,
        facing: 1,
        state: pf.state,
        stateTimer: pf.stateTimer,
        transformation: mergedVariant === 'perfect' ? 'ssj' : 'base',
        isFlying: false,
        isChargingKi: mergedVariant === 'perfect',
        isBlocking: false,
        expression: pf.expression,
        customization: pf.id === 'felipe' ? this.customization : undefined,
        time: this.elapsedTime,
        lightDirX: getEntityLightDirX(pf.x, 1, light),
        hideGroundShadow: true,
        fusionFormVariant: mergedVariant,
      });
    } else {
      const fighters = [pf, ...this.allyFighters, ef, ...this.extraEnemyFighters].sort((a, b) => {
        if (a.isFlying !== b.isFlying) return a.isFlying ? 1 : -1;
        return a.y - b.y;
      });
      for (const f of fighters) {
        const poseDir =
          this.fusionDanceActive && this.fusionPoseTimer > 0
            ? f === pf
              ? this.fusionPlayerPoseDir ?? undefined
              : this.fusionEnemyPoseDir ?? undefined
            : undefined;
        drawAnimeFighter({
          ctx,
          char: f.char,
          x: f.x,
          y: f.y,
          facing: f.facing,
          state: f.state,
          stateTimer: f.stateTimer,
          transformation: f.transformation,
          isFlying: f.isFlying,
          isChargingKi: f.state === 'chargeKi',
          isBlocking: f.isBlocking,
          expression: f.expression,
          customization: f.id === 'felipe' ? this.customization : undefined,
          time: this.elapsedTime,
          heavyChargeRatio: f.heavyChargeTime > 0.12 ? Math.min(1, f.heavyChargeTime / 0.85) : 0,
          isInvulnerable: f.invulnTimer > 0,
          lightDirX: getEntityLightDirX(f.x, f.facing, light),
          masteryLevel: f.id === 'felipe' ? this.getPlayerFormMastery('felipe', f.transformation).level : 1,
          hideGroundShadow: true,
          fusionPoseDir: poseDir,
          disguiseId: f.id === 'felipe' ? this.progress?.equippedDisguise : undefined,
        });
        if (this.allyFighters.includes(f) || this.extraEnemyFighters.includes(f)) {
          const isAllyTag = this.allyFighters.includes(f);
          ctx.save();
          ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
          ctx.beginPath();
          ctx.roundRect(f.x - 42, f.y - 78, 84, 16, 4);
          ctx.fill();
          ctx.fillStyle = f.hp <= 0 ? '#94A3B8' : isAllyTag ? '#38BDF8' : '#FCA5A5';
          ctx.font = '700 10px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(
            `${isAllyTag ? 'ALIADO · ' : ''}${f.char.name}`,
            f.x,
            f.y - 66,
            80
          );
          ctx.restore();
        }
      }
    }

    this.auraParticles.render(ctx, 'front');

    if (this.transformAnimTimer > 0 && !this.transformInExplore) {
      this.drawTransformationPillar(ctx, pf.x, pf.y, pf.isFlying);
    }

    if (this.isFusionSyncConfig(this.combatConfig)) {
      this.drawFusionSyncBridge(ctx, pf, ef);
    }

    if (this.beamStruggle?.active) {
      const bs = this.beamStruggle;
      const ratio = clamp(0.5 + bs.balance * 0.38, 0.12, 0.88);
      const clashX = pf.x + (ef.x - pf.x) * ratio;
      const clashY = (pf.y + ef.y) * 0.5 - 16;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = bs.playerColor;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(pf.x + pf.facing * 20, pf.y - 16);
      ctx.lineTo(clashX, clashY);
      ctx.stroke();

      ctx.strokeStyle = bs.enemyColor;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(ef.x + ef.facing * 20, ef.y - 16);
      ctx.lineTo(clashX, clashY);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(pf.x + pf.facing * 20, pf.y - 16);
      ctx.lineTo(clashX, clashY);
      ctx.lineTo(ef.x + ef.facing * 20, ef.y - 16);
      ctx.stroke();

      const clashPulse = 28 + Math.sin(this.elapsedTime * 36) * 7;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(clashX, clashY, clashPulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(clashX, clashY, clashPulse * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shockwave Rings
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Slash Arcs
    for (const sa of this.slashArcs) {
      ctx.save();
      ctx.globalAlpha = clamp(sa.life / sa.maxLife, 0, 1);
      ctx.translate(sa.x, sa.y);
      ctx.rotate(sa.angle);
      ctx.strokeStyle = sa.color;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, sa.radius, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, sa.radius * 0.86, -0.7, 0.7);
      ctx.stroke();
      ctx.restore();
    }

    // Projectiles & Anime Energy Beams with pulsing shaft rings
    for (const proj of this.projectiles) {
      ctx.save();
      if (proj.isBeam) {
        ctx.strokeStyle = proj.color;
        ctx.lineWidth = proj.radius * 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(proj.originX, proj.originY);
        ctx.lineTo(proj.x, proj.y);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = proj.radius * 0.48;
        ctx.beginPath();
        ctx.moveTo(proj.originX, proj.originY);
        ctx.lineTo(proj.x, proj.y);
        ctx.stroke();

        // Traveling anime energy rings along the beam shaft
        const bx = proj.x - proj.originX;
        const by = proj.y - proj.originY;
        const bAng = Math.atan2(by, bx);
        for (const t of [0.28, 0.62, 0.9]) {
          ctx.save();
          ctx.translate(proj.originX + bx * t, proj.originY + by * t);
          ctx.rotate(bAng);
          ctx.strokeStyle = '#FFFFFF';
          ctx.globalAlpha = 0.75;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, proj.radius * 0.35, proj.radius * 0.95, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = proj.color;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Impact & Ki Particles
    for (const pt of this.particles) {
      const alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      if (pt.glow) {
        ctx.globalCompositeOperation = 'lighter';
      }
      ctx.globalAlpha = alpha;

      if (pt.kind === 'spark') {
        const speed = Math.hypot(pt.vx, pt.vy);
        const tailLen = clamp(speed * 0.038, 7, 26) * (0.45 + 0.55 * alpha);
        const angle = Math.atan2(pt.vy, pt.vx);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(angle);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.8, pt.radius * 0.9);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-tailLen, 0);
        ctx.lineTo(tailLen * 0.35, 0);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1, pt.radius * 0.42);
        ctx.beginPath();
        ctx.moveTo(-tailLen * 0.45, 0);
        ctx.lineTo(tailLen * 0.35, 0);
        ctx.stroke();
      } else if (pt.kind === 'star') {
        const r = pt.radius * (0.65 + 0.55 * alpha);
        ctx.translate(pt.x, pt.y);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.4);
        ctx.lineTo(r * 0.32, -r * 0.32);
        ctx.lineTo(r * 1.4, 0);
        ctx.lineTo(r * 0.32, r * 0.32);
        ctx.lineTo(0, r * 1.4);
        ctx.lineTo(-r * 0.32, r * 0.32);
        ctx.lineTo(-r * 1.4, 0);
        ctx.lineTo(-r * 0.32, -r * 0.32);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating Damage / Callout Texts
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = '800 18px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  private drawFusionSyncBridge(
    ctx: CanvasRenderingContext2D,
    pf: CombatFighter,
    ef: CombatFighter
  ): void {
    const q = this.fusionSyncQuality;
    const isPerfect = q >= 72;
    const isGood = q >= 42 && q < 72;

    const primaryColor = isPerfect ? '#38BDF8' : isGood ? '#22D3EE' : '#FB923C';
    const secondaryColor = isPerfect ? '#FDE047' : isGood ? '#A7F3D0' : '#EF4444';
    const qualityLabel = isPerfect
      ? 'Sincronia Perfeita'
      : isGood
      ? 'Ritmo Estável'
      : 'Fora de Ritmo';

    const ax = pf.x;
    const ay = pf.y - 20;
    const bx = ef.x;
    const by = ef.y - 20;
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;
    const midX = (ax + bx) * 0.5;
    const midY = (ay + by) * 0.5;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Harmonic Energy Wave Ribbon connecting the two characters
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = isPerfect ? 0.52 : 0.28;
    ctx.lineWidth = isPerfect ? 3.2 : 2;
    ctx.beginPath();
    const steps = 22;
    const ribbonAmp = isPerfect ? 9 : isGood ? 14 : 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const env = Math.sin(t * Math.PI);
      const jitter = !isPerfect && !isGood ? Math.sin(this.elapsedTime * 19 + i * 2.1) * 7 : 0;
      const wave =
        (Math.sin(t * Math.PI * 3 - this.elapsedTime * 6.5) * ribbonAmp + jitter) * env;
      const px = ax + dx * t + nx * wave;
      const py = ay + dy * t + ny * wave;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Floating energy synchronization particles traveling between characters
    for (const pt of this.fusionSyncParticles) {
      const env = Math.sin(pt.t * Math.PI);
      const wobble =
        isPerfect
          ? Math.sin(pt.t * Math.PI * 4 + this.elapsedTime * 5 + pt.offsetPhase) * (pt.amp * 0.55)
          : isGood
          ? Math.sin(pt.t * Math.PI * 3 + this.elapsedTime * 6 + pt.offsetPhase) * pt.amp
          : Math.sin(this.elapsedTime * 13 + pt.wobbleSeed) * (pt.amp * 1.9);
      const px = ax + dx * pt.t + nx * wobble * env;
      const py = ay + dy * pt.t + ny * wobble * env;
      const pColor = pt.dir > 0 ? primaryColor : secondaryColor;

      ctx.globalAlpha = (0.35 + 0.6 * env) * (isPerfect ? 1 : 0.8);
      ctx.fillStyle = pColor;
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (isPerfect ? 1.25 : 1), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.55 * env;
      ctx.beginPath();
      ctx.arc(px, py, pt.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center rhythm beat pulse ring
    const beatPulse = Math.sin(this.fusionBeatPhase * Math.PI);
    const ringRadius = 14 + (1 - beatPulse) * 26;
    ctx.globalAlpha = 0.25 + beatPulse * 0.6;
    ctx.strokeStyle = beatPulse >= 0.72 ? '#FDE047' : primaryColor;
    ctx.lineWidth = beatPulse >= 0.72 ? 3 : 1.8;
    ctx.beginPath();
    ctx.arc(midX, midY, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner core orb showing live sync intensity
    ctx.globalAlpha = 0.4 + (q / 100) * 0.5;
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(midX, midY, 5 + (q / 100) * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp Rhythm Quality Badge above the midpoint
    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(midX - 102, midY - 62, 204, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = primaryColor;
    ctx.font = '800 11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚡ ${qualityLabel} · ${Math.round(q)}%`, midX, midY - 47);

    // Rhythm Mini-Game Note Highway (Directional Arrows synced to soundtrack)
    if (this.fusionDanceActive && this.fusionSequence.length > 0 && !this.fusionMergedVisual) {
      const trackW = 310;
      const trackH = 44;
      const trackX = midX - trackW * 0.5;
      const trackY = midY - 122;
      const hitZoneX = trackX + 52;
      const hitZoneY = trackY + trackH * 0.5;

      // Track background
      ctx.fillStyle = 'rgba(11, 16, 27, 0.92)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(trackX, trackY, trackW, trackH, 10);
      ctx.fill();
      ctx.stroke();

      // Beat receptor target ring
      const beatGlow = Math.sin(this.fusionBeatPhase * Math.PI);
      ctx.strokeStyle = beatGlow >= 0.72 ? '#FDE047' : '#38BDF8';
      ctx.lineWidth = beatGlow >= 0.72 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(hitZoneX, hitZoneY, 16 + (1 - beatGlow) * 3, 0, Math.PI * 2);
      ctx.stroke();

      const dirSymbol: Record<FusionDirection, string> = {
        up: '↑',
        down: '↓',
        left: '←',
        right: '→',
      };
      const dirColor: Record<FusionDirection, string> = {
        up: '#34D399',
        down: '#FACC15',
        left: '#38BDF8',
        right: '#F472B6',
      };

      // Draw scrolling directional notes
      const pixelsPerSec = 108;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(trackX + 4, trackY + 2, trackW - 8, trackH - 4, 8);
      ctx.clip();

      for (let i = 0; i < this.fusionSequence.length; i++) {
        const cue = this.fusionSequence[i];
        if (cue.status !== 'pending') continue;
        const dtCue = cue.targetTime - this.combatTimer;
        const nx = hitZoneX + dtCue * pixelsPerSec;
        if (nx < trackX - 24 || nx > trackX + trackW + 24) continue;

        const isNext = i === this.fusionActiveCueIdx;
        const col = dirColor[cue.dir];
        ctx.fillStyle = isNext ? col : 'rgba(30, 41, 59, 0.92)';
        ctx.strokeStyle = col;
        ctx.lineWidth = isNext ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(nx, hitZoneY, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isNext ? '#090D16' : col;
        ctx.font = '900 16px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dirSymbol[cue.dir], nx, hitZoneY + 1);
      }
      ctx.restore();

      // Step counter & live judge feedback
      ctx.textBaseline = 'alphabetic';
      ctx.font = '700 10px Outfit, sans-serif';
      ctx.fillStyle = '#CBD5E1';
      ctx.textAlign = 'center';
      const activeCue = this.fusionSequence[this.fusionActiveCueIdx];
      const cueStatusHint = activeCue
        ? `Passo ${Math.min(this.fusionActiveCueIdx + 1, this.fusionSequence.length)}/${this.fusionSequence.length} · "${activeCue.label}"`
        : 'Executando Fusão!';
      ctx.fillText(cueStatusHint, midX, trackY - 7);

      if (this.fusionJudgeTimer > 0 && this.fusionJudgeText) {
        ctx.font = '900 13px "Barlow Condensed", Outfit, sans-serif';
        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 3.5;
        ctx.strokeText(this.fusionJudgeText, midX, trackY + trackH + 17);
        ctx.fillStyle = this.fusionJudgeColor;
        ctx.fillText(this.fusionJudgeText, midX, trackY + trackH + 17);
      }
    }
    ctx.restore();
  }

  private drawInteractiveProp(ctx: CanvasRenderingContext2D, prop: InteractivePropDef): void {
    const cd = this.propCooldowns[prop.id] ?? 0;
    const isNear = distance(this.explorePlayer.x, this.explorePlayer.y, prop.x, prop.y) < prop.radius;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 4);

    ctx.save();
    // Interactive ring on floor
    ctx.strokeStyle = cd > 0 ? 'rgba(148, 163, 184, 0.45)' : isNear ? '#FACC15' : 'rgba(52, 211, 153, 0.65)';
    ctx.lineWidth = isNear ? 2.8 : 1.8;
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y + 8, 22 + pulse * 3, 10 + pulse * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Styled anime prop icon body
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2.2;
    if (prop.kind === 'fountain' || prop.kind === 'water_well') {
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.ellipse(prop.x, prop.y, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.ellipse(prop.x, prop.y - 3, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'punch_machine' || prop.kind === 'training_dummy') {
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(prop.x - 10, prop.y - 26, 20, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(prop.x - 7, prop.y - 21, 14, 7);
    } else if (prop.kind === 'crystal' || prop.kind === 'majin_meter') {
      ctx.fillStyle = prop.kind === 'majin_meter' ? '#A855F7' : '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(prop.x, prop.y - 26);
      ctx.lineTo(prop.x + 12, prop.y - 6);
      ctx.lineTo(prop.x, prop.y + 8);
      ctx.lineTo(prop.x - 12, prop.y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prop.kind === 'banquet') {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(prop.x, prop.y - 4, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(prop.x - 5, prop.y - 6, 5, 0, Math.PI * 2);
      ctx.arc(prop.x + 6, prop.y - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = prop.kind === 'terminal' ? '#0EA5E9' : '#B45309';
      ctx.beginPath();
      ctx.roundRect(prop.x - 13, prop.y - 22, 26, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(prop.x - 9, prop.y - 18, 18, 10);
    }

    // Label pill
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    ctx.beginPath();
    ctx.roundRect(prop.x - 66, prop.y - 48, 132, 18, 5);
    ctx.fill();
    ctx.fillStyle = cd > 0 ? '#94A3B8' : isNear ? '#FDE047' : '#6EE7B7';
    ctx.font = '700 10px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(prop.label, prop.x, prop.y - 36, 124);
    ctx.restore();
  }

  private drawInteriorFurniture(ctx: CanvasRenderingContext2D, obs: InteriorPropRect): void {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
    ctx.beginPath();
    ctx.roundRect(obs.x + 5, obs.y + 7, obs.w, obs.h, 6);
    ctx.fill();

    ctx.fillStyle = obs.color || '#78350F';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 6);
    ctx.fill();
    ctx.stroke();

    // Sunlit/overhead trim detail
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(obs.x + 4, obs.y + 3, obs.w - 8, 6);

    if (obs.propKind === 'machine' || obs.propKind === 'orb') {
      ctx.fillStyle = obs.propKind === 'orb' ? '#EF4444' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(obs.x + obs.w * 0.5, obs.y + obs.h * 0.5, Math.min(obs.w, obs.h) * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    if (obs.label) {
      ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
      ctx.beginPath();
      ctx.roundRect(obs.x + obs.w * 0.5 - 64, obs.y + obs.h - 22, 128, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 10px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(obs.label, obs.x + obs.w * 0.5, obs.y + obs.h - 10, 120);
    }
    ctx.restore();
  }

  private renderInterior(
    ctx: CanvasRenderingContext2D,
    interior: InteriorDef,
    w: number,
    h: number,
    highQuality: boolean
  ): void {
    const applyBlur = this.sceneBlurPx > 0.2 && highQuality && 'filter' in ctx;
    ctx.save();
    if (applyBlur) {
      ctx.filter = `blur(${this.sceneBlurPx.toFixed(1)}px)`;
    }

    // Dark ambient backdrop around the interior room
    ctx.fillStyle = '#070A12';
    ctx.fillRect(0, 0, w, h);

    const shake = this.camera.getShakeOffset();
    ctx.save();
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x + shake.dx, -this.camera.y + shake.dy);

    // 1. Floor base
    ctx.fillStyle = interior.floorColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, interior.width, interior.height, 14);
    ctx.fill();

    // Floor pattern
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 56, interior.width, interior.height - 56, 8);
    ctx.clip();
    if (interior.floorPattern === 'tile' || interior.floorPattern === 'tech' || interior.floorPattern === 'alien') {
      ctx.strokeStyle = interior.floorPattern === 'tech' ? 'rgba(56, 189, 248, 0.28)' : 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1.5;
      const step = 48;
      for (let fx = 0; fx < interior.width; fx += step) {
        ctx.beginPath();
        ctx.moveTo(fx, 56);
        ctx.lineTo(fx, interior.height);
        ctx.stroke();
      }
      for (let fy = 56; fy < interior.height; fy += step) {
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.lineTo(interior.width, fy);
        ctx.stroke();
      }
    } else if (interior.floorPattern === 'wood') {
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.25)';
      ctx.lineWidth = 1.5;
      for (let fy = 72; fy < interior.height; fy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.lineTo(interior.width, fy);
        ctx.stroke();
      }
    } else if (interior.floorPattern === 'tatami') {
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
      ctx.lineWidth = 2;
      for (let fx = 0; fx < interior.width; fx += 96) {
        for (let fy = 56; fy < interior.height; fy += 64) {
          ctx.strokeRect(fx, fy, 96, 64);
        }
      }
    } else if (interior.floorPattern === 'carpet') {
      ctx.fillStyle = interior.floorAccent;
      ctx.fillRect(70, 96, interior.width - 140, interior.height - 150);
      ctx.strokeStyle = interior.trimColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(70, 96, interior.width - 140, interior.height - 150);
    }
    ctx.restore();

    // 2. Top Wall & Trim
    ctx.fillStyle = interior.wallColor;
    ctx.fillRect(0, 0, interior.width, 58);
    ctx.fillStyle = interior.trimColor;
    ctx.fillRect(0, 52, interior.width, 6);

    // Room-specific thematic architecture (Classroom vs Gym)
    if (interior.buildingId === 'esc_predio') {
      // Sunlit Classroom Windows along top wall
      for (const wx of [62, 616]) {
        ctx.fillStyle = '#BAE6FD';
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.fillRect(wx, 12, 82, 34);
        ctx.strokeRect(wx, 12, 82, 34);
        ctx.beginPath();
        ctx.moveTo(wx + 41, 12);
        ctx.lineTo(wx + 41, 46);
        ctx.stroke();
      }
      // Green Chalkboard with Math Equations & Lesson Strip
      ctx.fillStyle = '#065F46';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 4;
      ctx.fillRect(245, 10, 270, 40);
      ctx.strokeRect(245, 10, 270, 40);
      ctx.fillStyle = '#ECFDF5';
      ctx.font = '700 10px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SALA DE AULA · x² + 2x = 15  |  v = Δs/Δt', interior.width * 0.5, 29);
      ctx.fillStyle = '#A7F3D0';
      ctx.font = '600 9px Outfit, sans-serif';
      ctx.fillText('Escola Estrela Laranja', interior.width * 0.5, 43);
    } else if (interior.buildingId === 'esc_ginasio') {
      // Indoor Court Lines & Sprint Track Lanes
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(70, 125, interior.width - 140, interior.height - 195);
      ctx.beginPath();
      ctx.moveTo(interior.width * 0.5, 125);
      ctx.lineTo(interior.width * 0.5, interior.height - 70);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(interior.width * 0.5, 295, 58, 0, Math.PI * 2);
      ctx.stroke();
      // Left Sprint Track for P.E. Running
      ctx.fillStyle = 'rgba(185, 28, 28, 0.35)';
      ctx.fillRect(88, 145, 195, 310);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.7)';
      ctx.lineWidth = 1.5;
      for (const lx of [137, 186, 235]) {
        ctx.beginPath();
        ctx.moveTo(lx, 145);
        ctx.lineTo(lx, 455);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 14px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GINÁSIO & PISTA DE EDUCAÇÃO FÍSICA', interior.width * 0.5, 34);
    } else {
      // Room Header Plaque on top wall
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 15px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${interior.name} — ${interior.subtitle}`, interior.width * 0.5, 34);
    }

    // Room Border Outline
    ctx.strokeStyle = interior.trimColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(2, 2, interior.width - 4, interior.height - 4, 12);
    ctx.stroke();

    // 3. Glowing Exit Mat at bottom doorway
    const ex = interior.exitRect;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 4);
    ctx.fillStyle = `rgba(16, 185, 129, ${0.28 + pulse * 0.2})`;
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(ex.x, ex.y, ex.w, ex.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ECFDF5';
    ctx.font = '800 11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAÍDA [E]', ex.x + ex.w * 0.5, ex.y + ex.h * 0.5 + 4);

    // 4. Furniture obstacles
    for (const obs of interior.obstacles) {
      this.drawInteriorFurniture(ctx, obs);
    }

    const isBabidiShip =
      interior.buildingId === BABIDI_SHIP_INFILTRATION.interiorId &&
      Boolean(this.infiltrationRuntime);

    if (isBabidiShip) {
      this.drawBabidiInfiltrationWorld(ctx, interior);
    }

    // 5. Interactive indoor props
    for (const pr of interior.props) {
      this.drawInteractiveProp(ctx, pr);
    }

    // 6. Indoor NPCs & Player Y-sorted
    const indoorLight: GlobalLightSource = {
      worldX: interior.width * 0.5,
      worldY: 20,
      elevation: 0.72,
      lightColor: '#FEF9C3',
      ambientWarmth: 'rgba(254, 249, 195, 0.14)',
      skyOrbCore: '#FFFFFF',
      skyOrbHalo: 'rgba(255,255,255,0)',
      shadowRgb: '15, 23, 42',
      shadowOpacity: 0.34,
    };

    const indoorNpcs = NPCS.filter((n) => n.interiorId === interior.buildingId);
    for (const npc of indoorNpcs) {
      drawDynamicCharacterShadow(ctx, {
        x: npc.x,
        y: npc.y,
        altitude: 0,
        facing: this.explorePlayer.x < npc.x ? -1 : 1,
        light: indoorLight,
        highQuality,
      });
    }
    const p = this.explorePlayer;
    drawDynamicCharacterShadow(ctx, {
      x: p.x,
      y: p.y,
      altitude: 0,
      facing: p.facing,
      light: indoorLight,
      highQuality,
    });

    type IndoorActor = { y: number; render: () => void };
    const actors: IndoorActor[] = [];
    for (const npc of indoorNpcs) {
      const char = CHARACTERS[npc.characterId] || CHARACTERS.gohan;
      const facing: 1 | -1 = p.x < npc.x ? -1 : 1;
      actors.push({
        y: npc.y,
        render: () => {
          drawAnimeFighter({
            ctx,
            char,
            x: npc.x,
            y: npc.y,
            facing,
            state: 'idle',
            stateTimer: 0,
            transformation: 'base',
            isFlying: false,
            isChargingKi: false,
            isBlocking: false,
            time: this.elapsedTime,
            lightDirX: 0.25,
            hideGroundShadow: true,
          });
          ctx.fillStyle = '#0B101B';
          ctx.beginPath();
          ctx.roundRect(npc.x - 52, npc.y - 84, 104, 20, 6);
          ctx.fill();
          ctx.fillStyle = npc.shopNpc ? '#34D399' : '#F8FAFC';
          ctx.font = '700 12px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(npc.shopNpc ? `🛒 ${npc.name}` : npc.name, npc.x, npc.y - 70);
        },
      });
    }

    if (isBabidiShip && this.infiltrationRuntime) {
      for (const guard of this.infiltrationRuntime.guards) {
        if (guard.defeated) continue;
        const char = CHARACTERS[guard.def.enemyId] || CHARACTERS.soldado_demonio;
        const gFacing: 1 | -1 = Math.cos(guard.facingRad) >= 0 ? 1 : -1;
        actors.push({
          y: guard.y,
          render: () => {
            drawAnimeFighter({
              ctx,
              char,
              x: guard.x,
              y: guard.y,
              facing: gFacing,
              state: guard.pauseTimer > 0 ? 'idle' : 'walk',
              stateTimer: 0,
              transformation: 'base',
              isFlying: false,
              isChargingKi: false,
              isBlocking: false,
              time: this.elapsedTime,
              lightDirX: 0.25,
              hideGroundShadow: false,
            });
            ctx.fillStyle = '#090D16';
            ctx.beginPath();
            ctx.roundRect(guard.x - 58, guard.y - 84, 116, 18, 5);
            ctx.fill();
            ctx.fillStyle = guard.suspicion >= 40 ? '#FBBF24' : '#FCA5A5';
            ctx.font = '700 10px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(
              guard.suspicion >= 40 ? `! ${guard.def.name}` : guard.def.name,
              guard.x,
              guard.y - 71,
              110
            );
          },
        });
      }
    }

    actors.push({
      y: p.y,
      render: () => {
        drawAnimeFighter({
          ctx,
          char: CHARACTERS.felipe,
          x: p.x,
          y: p.y,
          facing: p.facing,
          state: p.state,
          stateTimer: p.stateTimer,
          transformation: p.transformation,
          isFlying: false,
          isChargingKi: p.state === 'chargeKi',
          isBlocking: false,
          customization: this.customization,
          time: this.elapsedTime,
          lightDirX: 0.25,
          hideGroundShadow: true,
          masteryLevel: this.getPlayerFormMastery('felipe', p.transformation).level,
          disguiseId: this.progress?.equippedDisguise,
        });
        if (isBabidiShip) {
          const kiSig = computeKiSignatureRadius(
            Boolean(this.progress?.kiSuppressed),
            p.transformation,
            p.state === 'chargeKi',
            false
          );
          ctx.save();
          ctx.strokeStyle = this.progress?.kiSuppressed
            ? 'rgba(56, 189, 248, 0.32)'
            : 'rgba(250, 204, 21, 0.28)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, kiSig, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      },
    });

    actors.sort((a, b) => a.y - b.y);
    this.auraParticles.render(ctx, 'back');
    for (const actor of actors) {
      actor.render();
    }
    this.auraParticles.render(ctx, 'front');
    if (this.transformAnimTimer > 0 && this.transformInExplore) {
      this.drawTransformationPillar(ctx, p.x, p.y, false);
    }
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (isBabidiShip && this.kiSensePulseTimer > 0) {
      this.drawBabidiKiSonarOverlay(ctx);
    }

    // Floating texts indoors
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = '800 18px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();

    if (this.speedLinesTimer > 0 && highQuality) {
      this.drawSpeedLinesOverlay(ctx, w, h, clamp(this.speedLinesTimer / 0.55, 0, 1));
    }
    if (this.impactFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(this.impactFlashTimer / 0.14, 0, 1) * 0.28;
      ctx.fillStyle = this.impactFlashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (highQuality) {
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.65);
      vig.addColorStop(0, 'rgba(2, 6, 23, 0)');
      vig.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();

    if (this.sceneBlurPx > 0.2) {
      const blurVeilAlpha = clamp(this.sceneBlurPx / 12, 0, 1) * 0.24;
      ctx.save();
      ctx.fillStyle = `rgba(6, 10, 20, ${blurVeilAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    this.renderTransitionOverlay(ctx, w, h);
  }

  private isPlayerInBabidiCover(px: number, py: number): boolean {
    if (!this.progress?.kiSuppressed || this.explorePlayer.transformation !== 'base') return false;
    const interior = this.activeInterior;
    if (!interior) return false;
    return interior.obstacles.some((obs) => {
      if (!obs.id.includes('p1') && !obs.id.includes('p2') && !obs.id.includes('crate')) {
        return false;
      }
      const cx = clamp(px, obs.x, obs.x + obs.w);
      const cy = clamp(py, obs.y, obs.y + obs.h);
      return distance(px, py, cx, cy) <= 42;
    });
  }

  private updateBabidiInfiltration(
    dt: number,
    obstacles: ObstacleRect[],
    isChargingKi: boolean
  ): boolean {
    const inf = this.infiltrationRuntime;
    if (!inf || !inf.active) return false;
    const p = this.explorePlayer;
    const equippedDisguise = this.progress?.equippedDisguise ?? 'none';
    const kiSigRadius = computeKiSignatureRadius(
      Boolean(this.progress?.kiSuppressed),
      p.transformation,
      isChargingKi,
      false
    );
    const inCover = this.isPlayerInBabidiCover(p.x, p.y);
    let maxGuardSuspicion = 0;

    if (inf.alarmCooldown > 0) {
      inf.alarmCooldown = Math.max(0, inf.alarmCooldown - dt);
    }

    for (const guard of inf.guards) {
      if (guard.defeated) continue;

      if (guard.pauseTimer > 0) {
        guard.pauseTimer = Math.max(0, guard.pauseTimer - dt);
      } else {
        const targetPt = guard.def.waypoints[guard.waypointIdx];
        const dx = targetPt.x - guard.x;
        const dy = targetPt.y - guard.y;
        const d = Math.hypot(dx, dy);
        if (d < 8) {
          guard.pauseTimer = guard.def.pauseAtWaypointSec;
          guard.waypointIdx = (guard.waypointIdx + 1) % guard.def.waypoints.length;
        } else {
          const speed = inf.alertState === 'alerta' ? guard.def.speed * 1.18 : guard.def.speed;
          guard.x += (dx / d) * speed * dt;
          guard.y += (dy / d) * speed * dt;
          guard.facingRad = Math.atan2(dy, dx);
        }
      }

      const check = evaluateGuardDetection({
        observerX: guard.x,
        observerY: guard.y,
        facingRad: guard.facingRad,
        visionRange: guard.def.visionRange,
        visionFovRad: guard.def.visionFovRad,
        playerX: p.x,
        playerY: p.y,
        kiSignatureRadius: kiSigRadius,
        equippedDisguise,
        bluffDisguises: guard.def.bluffDisguises,
        transformation: p.transformation,
        obstacles,
      });

      if (check.reason === 'disguise_bluff') {
        inf.usedDisguiseBluff = true;
      }

      if (check.detected) {
        const coverFactor = inCover && check.reason !== 'ki_spike' ? 0.25 : 1;
        guard.suspicion = clamp(guard.suspicion + check.suspicionGainPerSec * coverFactor * dt, 0, 100);
        if (check.reason === 'ki_spike' && guard.suspicion >= 15) {
          guard.facingRad = Math.atan2(p.y - guard.y, p.x - guard.x);
        }
      } else {
        guard.suspicion = Math.max(0, guard.suspicion - dt * 18);
      }

      maxGuardSuspicion = Math.max(maxGuardSuspicion, guard.suspicion);

      if (
        (guard.suspicion >= 100 || (inf.alertState === 'alerta' && distance(p.x, p.y, guard.x, guard.y) < 40)) &&
        !inf.pendingGuardCombatId
      ) {
        inf.pendingGuardCombatId = guard.def.id;
        inf.alertState = 'alerta';
        if (inf.alarmCooldown <= 0) {
          inf.alarmsTriggeredCount += 1;
          inf.alarmCooldown = 6;
        }
        soundEngine.playStealthAlert('alarm');
        soundEngine.setAmbientMood('stealth_alarm', { ducked: false, fadeSec: 0.4 });
        this.callbacks.onWitnessEvent?.(
          guard.def.id,
          `${guard.def.name} interceptou Felipe na Nave de Babidi`,
          false
        );
        this.resumeInteriorAfterCombat = {
          interiorId: BABIDI_SHIP_INFILTRATION.interiorId,
          x: p.x,
          y: p.y,
          guardId: guard.def.id,
        };
        this.callbacks.onEngageFieldEnemy(
          `infilt_${guard.def.id}`,
          guard.def.enemyId,
          guard.def.level
        );
        return true;
      }
    }

    let cameraSpotted = false;
    for (const cam of BABIDI_SHIP_INFILTRATION.cameras) {
      if (inf.disabledCameraIds.has(cam.id)) continue;
      const angle = cam.baseAngleRad + Math.sin(this.elapsedTime * cam.sweepSpeed) * cam.sweepAmpRad;
      const seen = evaluateCameraDetection({
        observerX: cam.x,
        observerY: cam.y,
        facingRad: angle,
        visionRange: cam.range,
        visionFovRad: cam.fovRad,
        playerX: p.x,
        playerY: p.y,
        kiSignatureRadius: kiSigRadius,
        equippedDisguise,
        transformation: p.transformation,
        obstacles,
      });
      if (seen) {
        cameraSpotted = true;
        maxGuardSuspicion = Math.max(maxGuardSuspicion, inf.suspicionMeter + 48 * dt);
      }
    }

    if (cameraSpotted) {
      inf.suspicionMeter = clamp(inf.suspicionMeter + (inCover ? 18 : 54) * dt, 0, 100);
    } else if (maxGuardSuspicion > inf.suspicionMeter) {
      inf.suspicionMeter = maxGuardSuspicion;
    } else {
      inf.suspicionMeter = Math.max(0, inf.suspicionMeter - dt * 15);
    }

    const prevAlert = inf.alertState;
    if (inf.suspicionMeter >= 88) {
      inf.alertState = 'alerta';
    } else if (inf.suspicionMeter >= 26) {
      inf.alertState = 'desconfiado';
    } else {
      inf.alertState = 'oculto';
    }

    if (inf.alertState === 'alerta' && prevAlert !== 'alerta') {
      if (inf.alarmCooldown <= 0) {
        inf.alarmsTriggeredCount += 1;
        inf.alarmCooldown = 6;
      }
      soundEngine.playStealthAlert('alarm');
      soundEngine.setAmbientMood('stealth_alarm', { ducked: false, fadeSec: 0.4 });
      this.spawnFloatingText(p.x, p.y - 68, 'ALARME DA NAVE ATIVADO!', '#EF4444');
    } else if (inf.alertState === 'desconfiado' && prevAlert === 'oculto') {
      soundEngine.playStealthAlert('suspicious');
    } else if (inf.alertState === 'oculto' && prevAlert === 'alerta') {
      soundEngine.setAmbientMood('stealth_tense', { ducked: false, fadeSec: 0.8 });
    }

    return false;
  }

  private getNearestBabidiInteractLabel(px: number, py: number): string | undefined {
    const inf = this.infiltrationRuntime;
    if (!inf) return undefined;

    for (const locker of BABIDI_SHIP_INFILTRATION.lockers) {
      if (distance(px, py, locker.x, locker.y) < 58) {
        const unlocked = (this.progress?.unlockedDisguises || []).includes(locker.disguiseId);
        return unlocked
          ? `Equipar ${DISGUISE_CATALOG[locker.disguiseId].shortLabel}`
          : `Pegar Disfarce (${locker.label})`;
      }
    }
    for (const term of BABIDI_SHIP_INFILTRATION.terminals) {
      if (!inf.hackedTerminalIds.has(term.id) && distance(px, py, term.x, term.y) < 62) {
        return `Hackear ${term.label}`;
      }
    }
    for (const vent of BABIDI_SHIP_INFILTRATION.vents) {
      if (distance(px, py, vent.x, vent.y) < 56) {
        return vent.label;
      }
    }
    for (const intel of BABIDI_SHIP_INFILTRATION.intels) {
      if (
        !(this.progress?.collectedIntelIds || []).includes(intel.id) &&
        distance(px, py, intel.x, intel.y) < 58
      ) {
        return `Coletar ${intel.title}`;
      }
    }
    for (const pris of BABIDI_SHIP_INFILTRATION.prisoners) {
      if (
        !(this.progress?.freedPrisonerIds || []).includes(pris.id) &&
        distance(px, py, pris.x, pris.y) < 64
      ) {
        return `Libertar ${pris.name}`;
      }
    }
    const obj = BABIDI_SHIP_INFILTRATION.objectiveSpot;
    if (distance(px, py, obj.x, obj.y) < obj.radius) {
      return `Concluir Infiltração (${obj.label})`;
    }
    return undefined;
  }

  private tryInteractBabidiShip(): boolean {
    const inf = this.infiltrationRuntime;
    if (!inf) return false;
    const p = this.explorePlayer;

    for (const locker of BABIDI_SHIP_INFILTRATION.lockers) {
      if (distance(p.x, p.y, locker.x, locker.y) < 58) {
        this.callbacks.onUnlockDisguise?.(locker.disguiseId);
        soundEngine.playVictory();
        this.spawnBurst(locker.x, locker.y, '#A855F7', 14);
        this.spawnFloatingText(
          p.x,
          p.y - 64,
          `Disfarce: ${DISGUISE_CATALOG[locker.disguiseId].shortLabel}!`,
          '#C084FC'
        );
        return true;
      }
    }

    for (const term of BABIDI_SHIP_INFILTRATION.terminals) {
      if (!inf.hackedTerminalIds.has(term.id) && distance(p.x, p.y, term.x, term.y) < 62) {
        inf.hackedTerminalIds.add(term.id);
        term.unlocksDoorIds.forEach((did) => inf.unlockedDoorIds.add(did));
        term.disablesCameraIds.forEach((cid) => inf.disabledCameraIds.add(cid));
        inf.alertState = 'oculto';
        inf.suspicionMeter = 0;
        soundEngine.playTerminalHack(true);
        soundEngine.setAmbientMood('stealth_tense', { ducked: false, fadeSec: 0.6 });
        this.spawnShockwave(term.x, term.y, '#38BDF8', 95);
        this.spawnFloatingText(p.x, p.y - 66, 'Portas & Câmeras Desativadas!', '#38BDF8');
        return true;
      }
    }

    for (const vent of BABIDI_SHIP_INFILTRATION.vents) {
      if (distance(p.x, p.y, vent.x, vent.y) < 56) {
        inf.secretPassagesUsed += 1;
        soundEngine.playVanish();
        this.spawnShockwave(p.x, p.y, '#34D399', 58);
        p.x = vent.destX;
        p.y = vent.destY;
        this.spawnShockwave(p.x, p.y, '#34D399', 64);
        this.spawnFloatingText(p.x, p.y - 62, 'Passagem Secreta!', '#34D399');
        return true;
      }
    }

    for (const intel of BABIDI_SHIP_INFILTRATION.intels) {
      if (
        !(this.progress?.collectedIntelIds || []).includes(intel.id) &&
        distance(p.x, p.y, intel.x, intel.y) < 58
      ) {
        soundEngine.playVictory();
        this.spawnBurst(intel.x, intel.y, '#FACC15', 14);
        this.spawnFloatingText(p.x, p.y - 64, `Dossiê Obtido (+${intel.xpReward} XP)!`, '#FACC15');
        this.callbacks.onCollectIntel?.(intel.id, intel.title, intel.xpReward);
        return true;
      }
    }

    for (const pris of BABIDI_SHIP_INFILTRATION.prisoners) {
      if (
        !(this.progress?.freedPrisonerIds || []).includes(pris.id) &&
        distance(p.x, p.y, pris.x, pris.y) < 64
      ) {
        soundEngine.playLevelUp();
        this.spawnBurst(pris.x, pris.y, '#34D399', 18);
        this.spawnFloatingText(p.x, p.y - 64, `${pris.name} Libertado!`, '#34D399');
        this.callbacks.onFreePrisoner?.(pris.id, pris.name, pris.xpReward);
        return true;
      }
    }

    const obj = BABIDI_SHIP_INFILTRATION.objectiveSpot;
    if (distance(p.x, p.y, obj.x, obj.y) < obj.radius) {
      const outcome = resolveBabidiInfiltrationOutcome({
        alertTriggeredCount: inf.alarmsTriggeredCount,
        guardsDefeatedCount: inf.guardsDefeatedCount,
        equippedDisguise: this.progress?.equippedDisguise ?? 'none',
        usedDisguiseBluff: inf.usedDisguiseBluff,
        intelIds: (this.progress?.collectedIntelIds || []).filter((id) =>
          BABIDI_SHIP_INFILTRATION.intels.some((it) => it.id === id)
        ),
        freedPrisonerIds: (this.progress?.freedPrisonerIds || []).filter((id) =>
          BABIDI_SHIP_INFILTRATION.prisoners.some((pr) => pr.id === id)
        ),
      });
      soundEngine.playVictory();
      this.spawnShockwave(obj.x, obj.y, '#FACC15', 120);
      this.callbacks.onCompleteInfiltration?.(outcome);
      return true;
    }

    return false;
  }

  private drawBabidiInfiltrationWorld(
    ctx: CanvasRenderingContext2D,
    interior: InteriorDef
  ): void {
    const inf = this.infiltrationRuntime;
    if (!inf) return;

    // 1. Locked energy barrier doors
    for (const door of BABIDI_SHIP_INFILTRATION.doors) {
      if (inf.unlockedDoorIds.has(door.id)) continue;
      const r = door.rect;
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.36)';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FECACA';
      ctx.font = '700 10px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TRANCA MAJIN', r.x + r.w * 0.5, r.y + r.h * 0.5 + 4);
      ctx.restore();
    }

    // 2. Security cameras & sweeping vision cones
    for (const cam of BABIDI_SHIP_INFILTRATION.cameras) {
      const disabled = inf.disabledCameraIds.has(cam.id);
      const angle = cam.baseAngleRad + Math.sin(this.elapsedTime * cam.sweepSpeed) * cam.sweepAmpRad;
      ctx.save();
      if (!disabled) {
        ctx.fillStyle =
          inf.alertState === 'alerta'
            ? 'rgba(239, 68, 68, 0.22)'
            : 'rgba(56, 189, 248, 0.14)';
        ctx.beginPath();
        ctx.moveTo(cam.x, cam.y);
        ctx.arc(cam.x, cam.y, cam.range, angle - cam.fovRad * 0.5, angle + cam.fovRad * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = disabled ? '#475569' : '#0EA5E9';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cam.x, cam.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Guard vision cones
    for (const g of inf.guards) {
      if (g.defeated) continue;
      ctx.save();
      ctx.fillStyle =
        g.suspicion >= 50
          ? 'rgba(239, 68, 68, 0.22)'
          : g.suspicion >= 20
          ? 'rgba(245, 158, 11, 0.2)'
          : 'rgba(250, 204, 21, 0.12)';
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.arc(
        g.x,
        g.y,
        g.def.visionRange,
        g.facingRad - g.def.visionFovRad * 0.5,
        g.facingRad + g.def.visionFovRad * 0.5
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4. Terminals, Vents, Lockers, Intels, Prisoners
    for (const term of BABIDI_SHIP_INFILTRATION.terminals) {
      const hacked = inf.hackedTerminalIds.has(term.id);
      ctx.save();
      ctx.fillStyle = hacked ? '#1E293B' : '#0284C7';
      ctx.strokeStyle = hacked ? '#64748B' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(term.x - 14, term.y - 16, 28, 28, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hacked ? '#94A3B8' : '#E0F2FE';
      ctx.font = '700 9px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(hacked ? 'HACKEADO' : 'TERMINAL [E]', term.x, term.y - 22);
      ctx.restore();
    }

    for (const vent of BABIDI_SHIP_INFILTRATION.vents) {
      ctx.save();
      ctx.fillStyle = '#064E3B';
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(vent.x - 18, vent.y - 12, 36, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#A7F3D0';
      ctx.font = '700 9px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DUTO SECRETO [E]', vent.x, vent.y - 18);
      ctx.restore();
    }

    for (const locker of BABIDI_SHIP_INFILTRATION.lockers) {
      ctx.save();
      ctx.fillStyle = '#312E81';
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(locker.x - 15, locker.y - 20, 30, 34, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E9D5FF';
      ctx.font = '700 9px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DISFARCE MAJIN [E]', locker.x, locker.y - 26);
      ctx.restore();
    }

    for (const intel of BABIDI_SHIP_INFILTRATION.intels) {
      if ((this.progress?.collectedIntelIds || []).includes(intel.id)) continue;
      const bob = Math.sin(this.elapsedTime * 4) * 3;
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(intel.x - 12, intel.y - 14 + bob, 24, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '700 9px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DOSSIÊ [E]', intel.x, intel.y - 20 + bob);
      ctx.restore();
    }

    for (const pris of BABIDI_SHIP_INFILTRATION.prisoners) {
      if ((this.progress?.freedPrisonerIds || []).includes(pris.id)) continue;
      const prChar = CHARACTERS.kibito || CHARACTERS.kuririn;
      drawAnimeFighter({
        ctx,
        char: prChar,
        x: pris.x,
        y: pris.y,
        facing: 1,
        state: 'idle',
        stateTimer: 0,
        transformation: 'base',
        isFlying: false,
        isChargingKi: false,
        isBlocking: false,
        time: this.elapsedTime,
        lightDirX: 0.25,
        hideGroundShadow: false,
      });
      ctx.save();
      ctx.fillStyle = '#34D399';
      ctx.font = '700 10px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`RESGATAR [E]: ${pris.name}`, pris.x, pris.y - 68);
      ctx.restore();
    }

    if (this.isPlayerInBabidiCover(this.explorePlayer.x, this.explorePlayer.y)) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(this.explorePlayer.x - 36, this.explorePlayer.y - 84, 72, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.font = '700 9px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ESCONDIDO', this.explorePlayer.x, this.explorePlayer.y - 73);
      ctx.restore();
    }
    void interior;
  }

  private drawBabidiKiSonarOverlay(ctx: CanvasRenderingContext2D): void {
    const p = this.explorePlayer;
    const inf = this.infiltrationRuntime;
    if (!inf) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, this.kiSensePulseRadius, 0, Math.PI * 2);
    ctx.stroke();

    for (const v of BABIDI_SHIP_INFILTRATION.vents) {
      ctx.strokeStyle = '#34D399';
      ctx.beginPath();
      ctx.arc(v.x, v.y, 18 + Math.sin(this.elapsedTime * 8) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const it of BABIDI_SHIP_INFILTRATION.intels) {
      if ((this.progress?.collectedIntelIds || []).includes(it.id)) continue;
      ctx.strokeStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(it.x, it.y, 20 + Math.sin(this.elapsedTime * 8) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const g of inf.guards) {
      if (g.defeated) continue;
      ctx.strokeStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(g.x, g.y - 12, 24 + Math.sin(this.elapsedTime * 8) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
