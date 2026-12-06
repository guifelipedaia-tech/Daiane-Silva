import { ChallengeDef, TournamentMatch, TournamentState, TrainingFocus } from '../types/game';

export const TRAINING_MODES: Array<{
  focus: TrainingFocus;
  title: string;
  description: string;
  goalLabel: string;
  targetCount: number;
  attributeReward: 'forca' | 'velocidade' | 'defesa' | 'energiaKi' | 'resistencia';
  xpReward: number;
  zeniReward: number;
}> = [
  {
    focus: 'combos',
    title: 'Domínio de Combos',
    description: 'Execute sequências encadeadas de soco, chute e finalização no boneco de energia.',
    goalLabel: 'Acertar 12 golpes em sequência (combos)',
    targetCount: 12,
    attributeReward: 'forca',
    xpReward: 130,
    zeniReward: 140,
  },
  {
    focus: 'velocidade',
    title: 'Velocidade & Reflexo',
    description: 'Pratique investidas, deslocamento aéreo e ataques rápidos em movimento.',
    goalLabel: 'Realizar 6 esquivas/investidas rápidas e acertar o alvo',
    targetCount: 6,
    attributeReward: 'velocidade',
    xpReward: 130,
    zeniReward: 140,
  },
  {
    focus: 'defesa',
    title: 'Defesa & Contra-Ataque',
    description: 'Bloqueie os golpes do parceiro de treino no momento certo e devolva o impacto.',
    goalLabel: 'Defender ou contra-atacar 5 golpes',
    targetCount: 5,
    attributeReward: 'defesa',
    xpReward: 140,
    zeniReward: 150,
  },
  {
    focus: 'ki',
    title: 'Técnicas de Ki',
    description: 'Aprimore a precisão de disparos, esferas e ondas de energia à distância.',
    goalLabel: 'Acertar 6 disparos ou técnicas de Ki',
    targetCount: 6,
    attributeReward: 'energiaKi',
    xpReward: 145,
    zeniReward: 160,
  },
  {
    focus: 'energia',
    title: 'Controle de Energia',
    description: 'Carregue seu Ki ao máximo e sustente a pressão espiritual sem falhas.',
    goalLabel: 'Canalizar Ki por 4 ciclos completos',
    targetCount: 4,
    attributeReward: 'resistencia',
    xpReward: 135,
    zeniReward: 150,
  },
  {
    focus: 'transformacoes',
    title: 'Treino de Transformações',
    description: 'Domine a ativação da aura Saiyajin em combate real para reduzir desgaste.',
    goalLabel: 'Ativar transformação ou golpe carregado 3 vezes e vencer o sparring',
    targetCount: 3,
    attributeReward: 'forca',
    xpReward: 180,
    zeniReward: 220,
  },
  {
    focus: 'fusao',
    title: 'Sincronização da Fusão',
    description: 'Execute a sequência da Dança da Fusão no ritmo da música usando as teclas direcionais.',
    goalLabel: 'Completar os 8 passos da Dança da Fusão no ritmo',
    targetCount: 8,
    attributeReward: 'energiaKi',
    xpReward: 190,
    zeniReward: 240,
  },
];

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'chg_sem_ki',
    title: 'Punhos Puros',
    description: 'Vença Gohan usando exclusivamente artes marciais físicas — proibido disparar Ki ou técnicas de energia.',
    ruleLabel: 'Proibido usar ataques de Ki',
    enemyId: 'gohan',
    enemyLevel: 5,
    arenaRegion: 'escola_estrela_laranja',
    forbidKi: true,
    xpReward: 280,
    zeniReward: 480,
    rewardUnlockText: '+1 Semente dos Deuses + 480 Zeni',
  },
  {
    id: 'chg_tempo_limite',
    title: 'Velocidade Relâmpago',
    description: 'Derrote Spopovich na Arena em menos de 45 segundos com ritmo agressivo.',
    ruleLabel: 'Limite de tempo: 45s',
    enemyId: 'spopovich',
    enemyLevel: 7,
    arenaRegion: 'arena_torneio',
    timeLimitSec: 45,
    xpReward: 340,
    zeniReward: 560,
    rewardUnlockText: '+560 Zeni & Alta Experiência',
  },
  {
    id: 'chg_guarda_perfeita',
    title: 'Muralha Saiyajin',
    description: 'Enfrente Vegeta mantendo pelo menos 65% da sua vida máxima até o final da luta.',
    ruleLabel: 'Receber menos de 35% de dano',
    enemyId: 'vegeta',
    enemyLevel: 9,
    arenaRegion: 'montanhas',
    maxDamageTakenRatio: 0.35,
    xpReward: 460,
    zeniReward: 780,
    rewardUnlockText: '+780 Zeni & Domínio Defensivo',
  },
  {
    id: 'chg_dabura_revanche',
    title: 'Revanche no Reino das Trevas',
    description: 'Encare Dabura em poder elevado usando sua transformação Saiyajin em menos de 70 segundos.',
    ruleLabel: 'Tempo: 70s · Usar Transformação',
    enemyId: 'dabura',
    enemyLevel: 12,
    arenaRegion: 'terras_babidi',
    timeLimitSec: 70,
    requireTransformation: true,
    xpReward: 650,
    zeniReward: 1200,
    rewardUnlockText: '+1.200 Zeni & Semente dos Deuses',
  },
  {
    id: 'chg_sincronizacao_fusao',
    title: 'Dança da Fusão Perfeita',
    description: 'Sincronize a energia entre Felipe e Trunks seguindo os pulsos de ritmo até concluir o duelo de fusão.',
    ruleLabel: 'Sincronia Rítmica · Energia de Fusão',
    enemyId: 'trunks',
    enemyLevel: 10,
    arenaRegion: 'area_residencial',
    isFusionTraining: true,
    xpReward: 540,
    zeniReward: 880,
    rewardUnlockText: '+880 Zeni & Maestria da Fusão',
  },
  {
    id: 'chg_gotenks_ritmo',
    title: 'Desafio da Fusão Gotenks',
    description: 'Enfrente Gotenks em ritmo acelerado sem ataques de Ki — apenas artes marciais puras.',
    ruleLabel: 'Proibido usar ataques de Ki',
    enemyId: 'gotenks',
    enemyLevel: 15,
    arenaRegion: 'montanhas',
    forbidKi: true,
    xpReward: 780,
    zeniReward: 1350,
    rewardUnlockText: '+1.350 Zeni & Alta Experiência',
  },
  {
    id: 'chg_kid_boo_supremo',
    title: 'Sobrevivência: Puro Caos',
    description: 'Derrote Kid Boo em menos de 85 segundos usando transformação Saiyajin!',
    ruleLabel: 'Tempo: 85s · Usar Transformação',
    enemyId: 'kid_boo',
    enemyLevel: 18,
    arenaRegion: 'terras_babidi',
    timeLimitSec: 85,
    requireTransformation: true,
    xpReward: 1100,
    zeniReward: 2000,
    rewardUnlockText: '+2.000 Zeni & Semente dos Deuses',
  },
];

export function createNewTournamentBracket(unlockedFlags: string[]): TournamentState {
  const pool = ['gohan', 'videl', 'goten', 'trunks', 'piccolo', 'spopovich', 'goku', 'vegeta'];

  // Fisher-Yates shuffle over all 8 available opponents before picking 7,
  // ensuring Vegeta and Goku have the exact same draw probability as everyone else.
  const shuffledPool = [...pool];
  for (let i = shuffledPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledPool[i], shuffledPool[j]] = [shuffledPool[j], shuffledPool[i]];
  }
  const opponents = shuffledPool.slice(0, 7);
  // Ensure Felipe is always participant 0
  const participants = ['felipe', ...opponents];

  // Auto-resolve non-Felipe quarterfinal matches when round finishes
  const matches: TournamentMatch[] = [
    { id: 'q1', round: 'quartas', fighterA: participants[0], fighterB: participants[1] },
    { id: 'q2', round: 'quartas', fighterA: participants[2], fighterB: participants[3] },
    { id: 'q3', round: 'quartas', fighterA: participants[4], fighterB: participants[5] },
    { id: 'q4', round: 'quartas', fighterA: participants[6], fighterB: participants[7] },
  ];

  // Keep parameter referenced to avoid unused warning while respecting progression
  void unlockedFlags;

  return {
    active: true,
    registered: true,
    currentRound: 'quartas',
    participants,
    matches,
    championshipsWon: 0,
  };
}

export function advanceTournamentAfterPlayerWin(state: TournamentState): TournamentState {
  const updatedMatches = state.matches.map((m) => ({ ...m }));

  // Resolve current round matches
  const roundMatches = updatedMatches.filter((m) => m.round === state.currentRound);
  for (const m of roundMatches) {
    if (!m.winnerId) {
      if (m.fighterA === 'felipe' || m.fighterB === 'felipe') {
        m.winnerId = 'felipe';
      } else {
        m.winnerId = Math.random() > 0.45 ? m.fighterA : m.fighterB;
      }
    }
  }

  if (state.currentRound === 'quartas') {
    const qWinners = updatedMatches.filter((m) => m.round === 'quartas').map((m) => m.winnerId!);
    updatedMatches.push(
      { id: 's1', round: 'semifinal', fighterA: qWinners[0], fighterB: qWinners[1] },
      { id: 's2', round: 'semifinal', fighterA: qWinners[2], fighterB: qWinners[3] }
    );
    return { ...state, currentRound: 'semifinal', matches: updatedMatches };
  }

  if (state.currentRound === 'semifinal') {
    const sWinners = updatedMatches.filter((m) => m.round === 'semifinal').map((m) => m.winnerId!);
    updatedMatches.push({ id: 'f1', round: 'final', fighterA: sWinners[0], fighterB: sWinners[1] });
    return { ...state, currentRound: 'final', matches: updatedMatches };
  }

  if (state.currentRound === 'final') {
    return {
      ...state,
      currentRound: 'campeao',
      matches: updatedMatches,
      championshipsWon: state.championshipsWon + 1,
    };
  }

  return state;
}

export const SURVIVAL_GAUNTLET: Array<{
  wave: number;
  enemyId: string;
  arenaRegion: 'escola_estrela_laranja' | 'arena_torneio' | 'montanhas' | 'terras_babidi' | 'ilha_kame';
  title: string;
}> = [
  { wave: 1, enemyId: 'bandit', arenaRegion: 'escola_estrela_laranja', title: 'Onda 1 · Aquecimento' },
  { wave: 2, enemyId: 'videl', arenaRegion: 'escola_estrela_laranja', title: 'Onda 2 · Arte Marcial' },
  { wave: 3, enemyId: 'goten', arenaRegion: 'ilha_kame', title: 'Onda 3 · Jovem Saiyajin' },
  { wave: 4, enemyId: 'kuririn', arenaRegion: 'ilha_kame', title: 'Onda 4 · Veterano Z' },
  { wave: 5, enemyId: 'spopovich', arenaRegion: 'arena_torneio', title: 'Onda 5 · Marca Majin' },
  { wave: 6, enemyId: 'piccolo', arenaRegion: 'montanhas', title: 'Onda 6 · Estrategista' },
  { wave: 7, enemyId: 'rokan', arenaRegion: 'arena_torneio', title: 'Onda 7 · Segredo Revelado' },
  { wave: 8, enemyId: 'vegeta', arenaRegion: 'montanhas', title: 'Onda 8 · Príncipe Saiyajin' },
  { wave: 9, enemyId: 'dabura', arenaRegion: 'terras_babidi', title: 'Onda 9 · Rei Demoníaco' },
  { wave: 10, enemyId: 'boo', arenaRegion: 'terras_babidi', title: 'Onda 10 · Despertar Majin' },
  { wave: 11, enemyId: 'super_boo', arenaRegion: 'terras_babidi', title: 'Onda 11 · Super Boo' },
  { wave: 12, enemyId: 'kid_boo', arenaRegion: 'terras_babidi', title: 'Onda 12 · Caos Supremo' },
];

export interface BossRushTrailDef {
  id: 'babidi' | 'boo' | 'supremo';
  title: string;
  subtitle: string;
  description: string;
  bossIds: string[];
  arenaRegion: 'arena_torneio' | 'terras_babidi' | 'montanhas';
  bonusXp: number;
  bonusZeni: number;
  rewardLabel: string;
}

export const BOSS_RUSH_TRAILS: BossRushTrailDef[] = [
  {
    id: 'babidi',
    title: 'Trilha Torneio & Babidi',
    subtitle: '3 Chefes em Sequência',
    description: 'Enfrente Spopovich, Rokan e Dabura em duelos de alta pressão.',
    bossIds: ['spopovich', 'rokan', 'dabura'],
    arenaRegion: 'arena_torneio',
    bonusXp: 650,
    bonusZeni: 1200,
    rewardLabel: '+650 XP · +1.200 Zeni',
  },
  {
    id: 'boo',
    title: 'Trilha Despertar de Majin Boo',
    subtitle: '4 Chefes Multi-Etapas',
    description: 'Sobreviva a Babidi, Majin Boo, Super Boo e Kid Boo em sequência direta.',
    bossIds: ['babidi', 'boo', 'super_boo', 'kid_boo'],
    arenaRegion: 'terras_babidi',
    bonusXp: 1300,
    bonusZeni: 2400,
    rewardLabel: '+1.300 XP · +2.400 Zeni · Semente dos Deuses',
  },
  {
    id: 'supremo',
    title: 'Trilha Suprema do Saiyajin',
    subtitle: '6 Chefes Legendários',
    description: 'O teste máximo: Rokan, Vegeta, Dabura, Super Boo, Kid Boo e Vegetto!',
    bossIds: ['rokan', 'vegeta', 'dabura', 'super_boo', 'kid_boo', 'vegetto'],
    arenaRegion: 'montanhas',
    bonusXp: 2400,
    bonusZeni: 4200,
    rewardLabel: '+2.400 XP · +4.200 Zeni · Semente dos Deuses',
  },
];

