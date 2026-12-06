export type GameMode =
  | 'TITLE'
  | 'STORY'
  | 'OPEN_WORLD'
  | 'TRAINING'
  | 'FREE_BATTLE'
  | 'TOURNAMENT'
  | 'CHALLENGES'
  | 'SURVIVAL'
  | 'BOSS_RUSH';

export type PlayPhase =
  | 'TITLE_MENU'
  | 'EXPLORING'
  | 'COMBAT'
  | 'DIALOGUE'
  | 'CUTSCENE'
  | 'TOURNAMENT_HUB'
  | 'MODE_SELECT'
  | 'PAUSED'
  | 'RESULT';

export type TransformationId =
  | 'base'
  | 'oozaru'
  | 'ikari'
  | 'ssj'
  | 'ssj2'
  | 'ssj3'
  | 'divino_cosmico';

export type TransformationMasteryLevel = 1 | 2 | 3;

export interface TransformationMasteryEntry {
  xp: number;
  level: TransformationMasteryLevel;
}

export type CombatStyleId = 'equilibrado' | 'agressivo' | 'tecnico';

export type ExpressionId =
  | 'confiante'
  | 'serio'
  | 'focado'
  | 'surpreso'
  | 'determinado'
  | 'ferido'
  | 'alegre';

export type DifficultyLevel = 'facil' | 'normal' | 'dificil' | 'extremo';

export type ControlAction =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'punch'
  | 'kick'
  | 'kiBlast'
  | 'block'
  | 'dash'
  | 'chargeKi'
  | 'fly'
  | 'transform'
  | 'interactThrow'
  | 'tech1'
  | 'tech2'
  | 'tech3'
  | 'tech4';

export type KeyBindings = Record<ControlAction, string>;

export type FighterState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fly'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'heavyCharge'
  | 'heavySmash'
  | 'launcher'
  | 'vanish'
  | 'airAttack'
  | 'dash'
  | 'throw'
  | 'block'
  | 'counter'
  | 'chargeKi'
  | 'kiBlast'
  | 'special'
  | 'transform'
  | 'hitstun'
  | 'knockdown'
  | 'victory'
  | 'unconscious';

export interface Attributes {
  forca: number;       // Melee & special strike power
  velocidade: number;  // Move speed, dash & attack speed
  defesa: number;      // Damage reduction & guard efficiency
  energiaKi: number;   // Max Ki & Ki technique potency
  resistencia: number; // Max HP & stamina recovery
}

export interface TransformationDef {
  id: TransformationId;
  name: string;
  shortName: string;
  description: string;
  requiredLevel: number;
  storyUnlockFlag?: string;
  unlockEpisodeNumber?: number;
  unlockEpisodeLabel?: string;
  minKiToActivate: number;
  kiDrainPerSec: number;
  auraColor: string;
  auraInnerColor: string;
  hairColor: string;
  eyeColor: string;
  hasLightning: boolean;
  multipliers: {
    forca: number;
    velocidade: number;
    defesa: number;
    energiaKi: number;
    powerMultiplier: number;
  };
  combatBonus: string;
  masterySignatureTechniqueId?: string;
}

export interface TechniqueDef {
  id: string;
  name: string;
  category: 'ki_blast' | 'wave' | 'sphere' | 'rush' | 'ultimate';
  description: string;
  kiCost: number;
  damageMultiplier: number;
  range: number;
  castTime: number;
  cooldown: number;
  speed: number;
  radius: number;
  color: string;
  unlockCostZeni?: number;
  storyUnlockFlag?: string;
  transformationMasteryOf?: TransformationId;
  animationStyle: 'beam' | 'sphere' | 'barrage' | 'dash_strike' | 'explosion';
}

export interface FelipeCustomization {
  outfitStyle:
    | 'armadura_leve'
    | 'traje_urbano'
    | 'gi_saiyajin'
    | 'escola_estrela'
    | 'manto_mestre'
    | 'armadura_real';
  primaryColor: string;
  accentColor: string;
  accessory:
    | 'nenhum'
    | 'braceletes_dourados'
    | 'bandana_guerreiro'
    | 'capa_curta'
    | 'pesos_treino'
    | 'scouter'
    | 'aureola'
    | 'espada_costas';
  kiEffectColor: string;
  hairTint?: string;
  scarStyle?: 'nenhuma' | 'rosto' | 'sobrancelha';
  auraStyle?: 'chama' | 'eletrica' | 'serena';
  hitEffectStyle?: 'impacto' | 'energia' | 'relampago';
  combatStyle: CombatStyleId;
  equippedTechniques: [string, string, string, string];
  tailVisible: boolean; // Controlled by story & toggle after reveal
}

export type ItemCategory = 'recuperacao' | 'equipamento' | 'acessorio' | 'tecnica' | 'missao';

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  priceZeni: number;
  quantity: number;
  effectText: string;
  healHp?: number;
  healKi?: number;
  equipSlot?: 'traje' | 'acessorio';
  statBonus?: Partial<Attributes>;
  techniqueId?: string;
  kiColorUnlock?: string;
}

export interface EquipmentState {
  trajeId: string | null;
  acessorioId: string | null;
}

export type RegionId =
  | 'cidade_satan'
  | 'escola_estrela_laranja'
  | 'area_residencial'
  | 'montanhas'
  | 'florestas'
  | 'ilha_kame'
  | 'arena_torneio'
  | 'terras_babidi'
  | 'sala_do_tempo'
  | 'interior_boo'
  | 'planeta_kaioh';

export interface ObstacleRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'building' | 'rock' | 'tree' | 'water' | 'ring_wall' | 'ship';
  label?: string;
  color?: string;
}

export interface PortalZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetRegion: RegionId;
  targetX: number;
  targetY: number;
  label: string;
  requiredStoryFlag?: string;
}

export interface CollectibleSpot {
  id: string;
  x: number;
  y: number;
  itemId: string;
  quantity: number;
  zeni?: number;
  label: string;
}

export interface TrainingSpot {
  id: string;
  x: number;
  y: number;
  label: string;
  focus: TrainingFocus;
}

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  description: string;
  width: number;
  height: number;
  groundColor: string;
  groundAccent: string;
  skyTop: string;
  skyBottom: string;
  unlockedByDefault: boolean;
  requiredStoryFlag?: string;
  obstacles: ObstacleRect[];
  portals: PortalZone[];
  collectibles: CollectibleSpot[];
  trainingSpots: TrainingSpot[];
  hasShop?: boolean;
  enemySpawns: Array<{
    id: string;
    characterId: string;
    x: number;
    y: number;
    patrolRadius: number;
    level: number;
    respawnSec: number;
  }>;
}

export interface NpcDef {
  id: string;
  name: string;
  characterId: string;
  regionId: RegionId;
  interiorId?: string;
  x: number;
  y: number;
  role: string;
  canSpar?: boolean;
  sparDifficulty?: 'normal' | 'dificil';
  shopNpc?: boolean;
  questId?: string;
}

export type SagaPeriod = 'cotidiano' | 'torneio' | 'majin';

export type WeatherKind =
  | 'limpo'
  | 'brisa_folhas'
  | 'ventania'
  | 'chuva_leve'
  | 'chuva'
  | 'tempestade_majin';

export type InteractivePropEffect =
  | 'heal_hp_ki'
  | 'heal_full'
  | 'ki_boost'
  | 'xp_zeni'
  | 'punch_machine'
  | 'lore'
  | 'open_shop'
  | 'open_tournament'
  | 'minigame';

export interface InteractivePropDef {
  id: string;
  regionId?: RegionId;
  interiorId?: string;
  x: number;
  y: number;
  radius: number;
  label: string;
  actionText: string;
  kind:
    | 'fountain'
    | 'board'
    | 'water_well'
    | 'crystal'
    | 'punch_machine'
    | 'banquet'
    | 'terminal'
    | 'bookshelf'
    | 'training_dummy'
    | 'majin_meter';
  effect: InteractivePropEffect;
  minigameType?: ActivityMiniGameType;
  rewardHp?: number;
  rewardKi?: number;
  rewardZeni?: number;
  rewardXp?: number;
  loreText?: string;
  cooldownSec?: number;
}

export interface InteriorPropRect extends ObstacleRect {
  propKind?: 'table' | 'sofa' | 'desk' | 'bed' | 'machine' | 'counter' | 'rack' | 'tatami' | 'orb';
}

export interface InteriorDef {
  buildingId: string;
  regionId: RegionId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  floorColor: string;
  floorAccent: string;
  wallColor: string;
  trimColor: string;
  floorPattern: 'wood' | 'tile' | 'tatami' | 'tech' | 'carpet' | 'alien';
  entranceX: number;
  entranceY: number;
  spawnX: number;
  spawnY: number;
  exitRect: { x: number; y: number; w: number; h: number };
  obstacles: InteriorPropRect[];
  props: InteractivePropDef[];
}

export type TimeOfDayPhase = 'manha' | 'tarde' | 'entardecer' | 'noite';

export interface DialogueChoice {
  id: string;
  label: string;
  hint?: string;
  reputationDelta?: number;
  bondTarget?: string;
  friendshipDelta?: number;
  rivalryDelta?: number;
  flagToAdd?: string;
  memoryUnlockId?: string;
}

export interface DialogueLine {
  speakerId: string;
  speakerName: string;
  expression: ExpressionId;
  text: string;
  portraitSide?: 'left' | 'right';
  narration?: boolean;
  choices?: DialogueChoice[];
}

export interface DialogueSequence {
  id: string;
  title: string;
  lines: DialogueLine[];
  onCompleteMissionStep?: boolean;
  nextLocationHint?: string;
  isCutscene?: boolean;
  sceneTag?: string;
  mood?: 'tenso' | 'epico' | 'sereno' | 'fusao';
}

export type BattleSceneAnimation =
  | 'dash_clash'
  | 'power_charge'
  | 'aura_surge'
  | 'victory_pose'
  | 'dramatic_ko'
  | 'focus_pan';

export interface BattleSceneBeat {
  id: string;
  trigger: 'intro' | 'hp_threshold' | 'outro';
  hpRatio?: number;
  speakerId: string;
  speakerName: string;
  expression: ExpressionId;
  badge: string;
  line: string;
  effect?: 'power_burst' | 'clash' | 'dramatic_zoom';
  animation?: BattleSceneAnimation;
  cameraFocus?: 'player' | 'enemy' | 'center' | 'speaker';
  durationSec?: number;
  outcomeFilter?: 'won' | 'lost' | 'always';
}

export type ActivityMiniGameType =
  | 'class_quiz'
  | 'math_quiz'
  | 'pe_run'
  | 'baseball_hit'
  | 'power_suppression'
  | 'stealth_observe'
  | 'ki_track'
  | 'tournament_signup'
  | 'goten_trunks_sync'
  | 'genki_dama_gather'
  | 'oozaru_control';

export type CombatObjectiveType =
  | 'defeat'
  | 'survive_time'
  | 'protect_ally'
  | 'stealth_cap'
  | 'interrupt_charge'
  | 'evacuate_civilians';

export interface StoryChapter {
  id: string;
  number: number;
  arcName: string;
  title: string;
  summary: string;
  objectiveText: string;
  regionId: RegionId;
  interiorId?: string | null;
  activityInteriorId?: string | null;
  outroInteriorId?: string | null;
  locationLabel?: string;
  targetNpcId?: string;
  spawnX: number;
  spawnY: number;
  unlockFlagsOnComplete: string[];
  introDialogueId?: string;
  outroDialogueId?: string;
  memoryUnlockId?: string;
  season1Ref?: string;
  activityType?: ActivityMiniGameType;
  activityTitle?: string;
  activityRequiredBeforeBattle?: boolean;
  battleConfig?: {
    enemyId: string;
    enemyName: string;
    enemyLevel: number;
    difficulty: DifficultyLevel | 'chefe';
    arenaRegion: RegionId;
    multiStage?: boolean;
    stageThresholds?: number[]; // e.g., [0.66, 0.33]
    isDaburaFinalDuel?: boolean;
    isVidelAlternativeFight?: boolean;
    noFlightAllowed?: boolean; // Felipe keeping flight secret early on!
    playerCharacterOverride?: string;
    isFusionTraining?: boolean;
    allyIds?: string[];
    extraEnemies?: Array<{ enemyId: string; enemyName?: string; enemyLevel?: number }>;
    teamFormatLabel?: string;
    combatObjective?: CombatObjectiveType;
    objectiveTargetSec?: number;
    objectiveLabel?: string;
    maxSuspicionAllowed?: number;
    battleScenes?: BattleSceneBeat[];
  };
  xpReward: number;
  zeniReward: number;
}

export interface DestinationNotice {
  id: number;
  badge: string;
  chapterNumber: number;
  chapterTitle: string;
  regionId: RegionId;
  regionName: string;
  locationLabel: string;
  instruction: string;
  targetX: number;
  targetY: number;
  npcName?: string;
  isInTargetRegion: boolean;
  canStartChapter: boolean;
}

export interface SideQuest {
  id: string;
  title: string;
  giverNpcId: string;
  regionId: RegionId;
  description: string;
  objectiveText: string;
  type: 'defeat' | 'collect' | 'spar' | 'explore';
  targetId: string;
  targetCount: number;
  xpReward: number;
  zeniReward: number;
  itemRewardId?: string;
  requiredStoryFlag?: string;
  memoryUnlockId?: string;
  reputationReward?: number;
}

export interface SkillNodeDef {
  id: string;
  branch: 'saiyajin' | 'controle_ki' | 'agilidade' | 'heranca_felipe';
  name: string;
  description: string;
  costPoints: number;
  requiredLevel: number;
  prerequisiteId?: string;
  requiredFlag?: string;
  requiredFlagLabel?: string;
  unlockTechniqueId?: string;
  tier?: 1 | 2 | 3 | 4;
  treePos?: { x: number; y: number };
  bonusLabel: string;
  statBonus?: Partial<Attributes>;
  combatBonuses?: {
    comboDamageMult?: number;
    kiRegenBonus?: number;
    perfectGuardBonusSec?: number;
    kiCostDiscount?: number;
    hpRegenBonus?: number;
    rewardBonusMult?: number;
  };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'historia' | 'combate' | 'exploracao' | 'mestre';
  rewardZeni: number;
  rewardXp: number;
  rewardSkillPoints?: number;
}

export interface MemoryFragmentDef {
  id: string;
  title: string;
  eraLabel: string;
  clueText: string;
  revelationText: string;
  unlockHint: string;
}

export interface WorldNewsItem {
  id: string;
  headline: string;
  source: string;
  tag: 'Cotidiano' | 'Torneio' | 'Alerta' | 'Lenda';
}

export interface BestiaryEntryDef {
  characterId: string;
  category: 'ameaca_majin' | 'torneio_mundo' | 'guerreiro_z';
  sagaPhase: string;
  threatTier: 'Comum' | 'Elite' | 'Chefe' | 'Supremo';
  weaknesses: string[];
  advancedWeakness: string;
  combatTips: string[];
}

export interface CombatTipGuideItem {
  id: string;
  title: string;
  category: 'defesa' | 'ofensiva' | 'energia' | 'fusao';
  summary: string;
}

export interface BattleStats {
  totalDamageDealt: number;
  maxCombo: number;
  perfectGuards: number;
  zVanishes: number;
  techniquesUsed: number;
  defeats: number;
  questsCompleted: number;
}

export interface PowerHistoryEntry {
  label: string;
  powerLevel: number;
  level: number;
  day: number;
}

export interface CharacterRosterDef {
  id: string;
  name: string;
  title: string;
  skinColor: string;
  hairColor: string;
  hairStyle:
    | 'felipe'
    | 'gohan'
    | 'goku'
    | 'vegeta'
    | 'videl'
    | 'piccolo'
    | 'goten'
    | 'trunks'
    | 'dabura'
    | 'boo'
    | 'spopovich'
    | 'kaioh'
    | 'kame'
    | 'bandit'
    | 'chichi'
    | 'kuririn'
    | 'rokan'
    | 'bulma'
    | 'yamcha'
    | 'tenshinhan'
    | 'mrsatan'
    | 'babidi'
    | 'erasa'
    | 'kibito'
    | 'glorio'
    | 'panzy'
    | 'gomah'
    | 'tamagami'
    | 'arinsu'
    | 'majin_kuu'
    | 'android18'
    | 'soldado_demonio'
    | 'bills'
    | 'whis'
    | 'freeza'
    | 'soldado_freeza'
    | 'degesu'
    | 'majin_duu'
    | 'neva'
    | 'sorbet'
    | 'tagoma'
    | 'ginyu'
    | 'sr_kaioh'
    | 'shenlong';
  outfitPrimary: string;
  outfitSecondary: string;
  auraColor: string;
  isSaiyan: boolean;
  hasTail?: boolean;
  baseStats: Attributes;
  techniques: string[];
  aiProfile: 'equilibrado' | 'agressivo' | 'tatico' | 'chefe_dabura' | 'chefe_boo';
  unlockFlag?: string;
  bio: string;
}

export type TrainingFocus =
  | 'combos'
  | 'velocidade'
  | 'defesa'
  | 'ki'
  | 'energia'
  | 'transformacoes'
  | 'fusao';

export interface ChallengeDef {
  id: string;
  title: string;
  description: string;
  ruleLabel: string;
  enemyId: string;
  enemyLevel: number;
  arenaRegion: RegionId;
  forbidKi?: boolean;
  timeLimitSec?: number;
  maxDamageTakenRatio?: number;
  requireTransformation?: boolean;
  isFusionTraining?: boolean;
  xpReward: number;
  zeniReward: number;
  rewardUnlockText: string;
}

export interface TournamentMatch {
  id: string;
  round: 'quartas' | 'semifinal' | 'final';
  fighterA: string;
  fighterB: string;
  winnerId?: string;
}

export interface TournamentState {
  active: boolean;
  registered: boolean;
  currentRound: 'quartas' | 'semifinal' | 'final' | 'campeao' | 'eliminado';
  participants: string[];
  matches: TournamentMatch[];
  championshipsWon: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  volume: number; // 0..1
  showTouchControls: boolean;
  cameraZoomEffects: boolean;
  autoFaceTarget: boolean;
  graphicsQuality: 'alta' | 'desempenho';
  difficulty: DifficultyLevel;
  keyBindings: KeyBindings;
}

export type DisguiseId =
  | 'none'
  | 'disfarce_soldado_majin'
  | 'uniforme_escola_discreto'
  | 'manto_sombra';

export type InfiltrationAlertState = 'oculto' | 'desconfiado' | 'alerta';

export type InfiltrationApproach = 'silent' | 'disguise' | 'combat';

export interface InfiltrationMissionRecord {
  missionId: string;
  approach: InfiltrationApproach;
  intelFound: string[];
  prisonersFreed: string[];
  alarmsTriggered: number;
  completed: boolean;
  completedAtDay?: number;
}

export interface WitnessMemoryRecord {
  id: string;
  actorId: string;
  label: string;
  regionId: RegionId;
  day: number;
  discreet: boolean;
}

export interface InfiltrationHudSnapshot {
  active: boolean;
  zoneId: string;
  zoneName: string;
  alertState: InfiltrationAlertState;
  suspicionMeter: number;
  kiSuppressed: boolean;
  equippedDisguise: DisguiseId;
  alarmTriggered: boolean;
  intelCollected: number;
  intelTotal: number;
  prisonersFreed: number;
  prisonersTotal: number;
  camerasDisabled: number;
  camerasTotal: number;
  secretPassagesFound: number;
  nearestInteractLabel?: string;
}

export interface PlayerProgress {
  level: number;
  xp: number;
  xpToNext: number;
  attributePoints: number;
  skillPoints: number;
  unlockedSkills: string[];
  techniqueMastery: Record<string, { uses: number; level: number }>;
  relationships: Record<string, { friendship: number; rivalry: number }>;
  reputation: number;
  unlockedAchievements: string[];
  discoveredMemories: string[];
  completedChapterIds: string[];
  playerDecisions: Record<string, string>;
  worldDay: number;
  timeOfDay: TimeOfDayPhase;
  stats: BattleStats;
  powerHistory: PowerHistoryEntry[];
  attributes: Attributes;
  zeni: number;
  unlockedTransformations: TransformationId[];
  transformationMastery?: Partial<Record<TransformationId, TransformationMasteryEntry>>;
  unlockedTechniques: string[];
  unlockedKiColors: string[];
  storyChapterIndex: number;
  storyFlags: string[];
  discoveredRegions: RegionId[];
  collectedSpotIds: string[];
  completedQuests: string[];
  questProgress: Record<string, number>;
  completedChallenges: string[];
  trainingCounts: Record<TrainingFocus, number>;
  tournamentWins: number;
  battlesWon: number;
  defeatedEnemies: Record<string, number>;
  survivalBestWave?: number;
  bossRushClearedTiers?: string[];
  currentRegion: RegionId;
  playerX: number;
  playerY: number;
  felipeFaintedAfterDabura: boolean;
  suspicion: number; // 0..100 Medidor de Suspeita na Escola / Cidade
  discreetMissionsCompleted: number;
  schoolActivitiesCompleted: string[];
  completedSpecialMissions: string[];
  completedSeason1EpisodeIds: string[];
  completedSeason2EpisodeIds?: string[];
  completedSeason3EpisodeIds?: string[];
  kiSuppressed?: boolean;
  equippedDisguise?: DisguiseId;
  unlockedDisguises?: DisguiseId[];
  witnessMemories?: WitnessMemoryRecord[];
  infiltrationRecords?: Record<string, InfiltrationMissionRecord>;
  collectedIntelIds?: string[];
  freedPrisonerIds?: string[];
}

export interface SaveData {
  version: number;
  savedAt: string;
  slotName: string;
  progress: PlayerProgress;
  customization: FelipeCustomization;
  inventory: InventoryItem[];
  equipment: EquipmentState;
  settings: GameSettings;
}

export interface MinimapSnapshot {
  playerNormX: number;
  playerNormY: number;
  portals: Array<{ x: number; y: number; label: string; locked?: boolean }>;
  npcs: Array<{ x: number; y: number; name: string; isShop?: boolean }>;
  props: Array<{ x: number; y: number; label: string }>;
  storyBeacon?: { x: number; y: number; isPortal: boolean };
}

export interface HudSnapshot {
  playerCharacterId?: string;
  playerName?: string;
  playerLevel?: number;
  playerTechniques?: string[];
  allowedTransformations?: TransformationId[];
  hp: number;
  maxHp: number;
  ki: number;
  maxKi: number;
  stamina: number;
  maxStamina: number;
  transformation: TransformationId;
  transformationMasteryLevel?: TransformationMasteryLevel;
  transformationMasteryTierName?: string;
  transformationSignatureTechId?: string;
  comboCount: number;
  comboTimer: number;
  powerLevel: number;
  isFlying: boolean;
  cooldowns: Record<string, number>;
  enemy?: {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    ki: number;
    maxKi: number;
    transformation: TransformationId;
    stageLabel?: string;
    powerLevel: number;
  };
  combatTimer?: number;
  trainingStatus?: {
    title: string;
    current: number;
    target: number;
    completed: boolean;
  };
  challengeStatus?: {
    title: string;
    ruleLabel: string;
    failedReason?: string;
  };
  nearbyPrompt?: string;
  secretWarning?: string;
  heavyChargeRatio?: number;
  lastMoveLabel?: string;
  locationName?: string;
  weatherLabel?: string;
  isIndoor?: boolean;
  timeOfDayLabel?: string;
  minimap?: MinimapSnapshot;
  fusionRhythm?: {
    active: boolean;
    currentStep: number;
    totalSteps: number;
    expectedDir: FusionDirection;
    perfectHits: number;
    minorMistakes: number;
    misses: number;
    syncScore: number;
    lastJudge?: string;
    outcome?: FusionOutcome;
  };
  battleScene?: {
    active: boolean;
    phase?: 'before' | 'during' | 'after';
    speakerId: string;
    speakerName: string;
    expression: ExpressionId;
    badge: string;
    line: string;
    progressRatio: number;
  };
  teamFormatLabel?: string;
  allies?: Array<{
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    ki?: number;
    maxKi?: number;
    transformation?: TransformationId;
    ko: boolean;
  }>;
  extraEnemies?: Array<{ id: string; name: string; hp: number; maxHp: number; ko: boolean }>;
  suspicion?: number;
  zVanishCount?: number;
  combatObjectiveStatus?: {
    type: CombatObjectiveType;
    label: string;
    progressPct: number;
    timerRemainingSec?: number;
  };
  kiSuppressed?: boolean;
  equippedDisguise?: DisguiseId;
  infiltration?: InfiltrationHudSnapshot;
  beamStruggle?: {
    active: boolean;
    playerRatio: number;
    timeLeft: number;
  };
  teamAssistReady?: boolean;
  teamAssistCooldown?: number;
  allyName?: string;
  regenReady?: boolean;
  regenCooldown?: number;
  canRegenerate?: boolean;
}

export type FusionDirection = 'up' | 'down' | 'left' | 'right';

export type FusionOutcome = 'perfect' | 'fat' | 'thin' | 'failed';

