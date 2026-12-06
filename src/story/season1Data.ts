import {
  ActivityMiniGameType,
  CombatObjectiveType,
  DialogueLine,
  DialogueSequence,
  DifficultyLevel,
  ExpressionId,
  RegionId,
} from '../types/game';

export interface SpecialSagaMissionDef {
  id: string;
  arcBadge: string;
  title: string;
  description: string;
  objectiveText: string;
  regionId: RegionId;
  interiorId?: string | null;
  locationLabel: string;
  activityType?: ActivityMiniGameType;
  activityTitle?: string;
  battleConfig?: {
    enemyId: string;
    enemyName: string;
    enemyLevel: number;
    difficulty: DifficultyLevel | 'chefe';
    arenaRegion: RegionId;
    allyIds?: string[];
    extraEnemies?: Array<{ enemyId: string; enemyName?: string; enemyLevel?: number }>;
    teamFormatLabel?: string;
    combatObjective?: CombatObjectiveType;
    objectiveTargetSec?: number;
    objectiveLabel?: string;
    noFlightAllowed?: boolean;
  };
  xpReward: number;
  zeniReward: number;
  skillPointReward?: number;
  unlockFlag?: string;
  discreetBonusLabel?: string;
}

export interface Season1SceneBeat {
  speakerId: string;
  speakerName: string;
  expression: ExpressionId;
  text: string;
  narration?: boolean;
  portraitSide?: 'left' | 'right';
}

export interface Season1EpisodeEntry {
  episode: number;
  id: string;
  title: string;
  arcLabel: string;
  summary: string;
  objectiveText: string;
  locationLabel: string;
  regionId: RegionId;
  interiorId?: string | null;
  linkedChapterNumber?: number; // 1..61 campaign chapter
  linkedSpecialMissionId?: string;
  activityType?: ActivityMiniGameType;
  activityTitle?: string;
  battleConfig?: SpecialSagaMissionDef['battleConfig'];
  xpReward?: number;
  zeniReward?: number;
  unlockFlag?: string;
  unlockHint?: string;
  sceneBeats: Season1SceneBeat[];
}

export const SPECIAL_SAGA_MISSIONS: SpecialSagaMissionDef[] = [
  {
    id: 'mission_campo_estranho',
    arcBadge: 'Arco 1 · Investigação',
    title: 'Um estranho poder no campo',
    description:
      'Durante uma tarde fora da Escola Estrela Laranja, Felipe sente oscilações incomuns de Ki vindas da clareira afastada. Rastreie a fonte e contenha os invasores sem chamar atenção da cidade.',
    objectiveText: 'Rastrear o sinal de Ki e derrotar os bandidos que perturbam o vale.',
    regionId: 'florestas',
    locationLabel: 'Clareira Afastada — Florestas do Vale',
    activityType: 'ki_track',
    activityTitle: 'Rastreamento de Ki Suspeito no Campo',
    battleConfig: {
      enemyId: 'bandit',
      enemyName: 'Bandido Armado (Líder)',
      enemyLevel: 4,
      difficulty: 'normal',
      arenaRegion: 'florestas',
      extraEnemies: [{ enemyId: 'bandit', enemyName: 'Capanga de Campo', enemyLevel: 3 }],
      teamFormatLabel: '1v2',
      noFlightAllowed: true,
    },
    xpReward: 280,
    zeniReward: 420,
    skillPointReward: 1,
    unlockFlag: 'special_campo_estranho_done',
    discreetBonusLabel: '+1 Ponto de Habilidade se mantiver suspeita baixa',
  },
  {
    id: 'mission_segredo_gohan',
    arcBadge: 'Arco 1 · Mistério Escolar',
    title: 'O segredo de Gohan',
    description:
      'Gohan desaparece misteriosamente nos intervalos e retorna exausto. Observe as pistas pelo campus da Escola Estrela Laranja sem deixar Videl ou Gohan perceberem que Felipe já notou o Ki dele.',
    objectiveText: 'Observar as pistas sobre Gohan discretamente sem estourar o Medidor de Suspeita.',
    regionId: 'escola_estrela_laranja',
    locationLabel: 'Pátio Lateral — Escola Estrela Laranja',
    activityType: 'stealth_observe',
    activityTitle: 'Observação Discreta: A Identidade de Gohan',
    xpReward: 260,
    zeniReward: 380,
    skillPointReward: 1,
    unlockFlag: 'special_segredo_gohan_done',
    discreetBonusLabel: '+Amizade com Gohan & Videl + 1 Pt de Habilidade',
  },
  {
    id: 'mission_bastidores_torneio',
    arcBadge: 'Arco 2 · 25º Torneio Mundial',
    title: 'O torneio visto pelos bastidores',
    description:
      'Nos corredores internos do 25º Torneio Mundial, Felipe passa pelo teste oficial de registro sem quebrar a máquina, conversa com Goku, Vegeta, Piccolo, Trunks e Goten, e observa a postura estranha de Shin e Kibito.',
    objectiveText: 'Registrar força controlada nos bastidores e fazer sparring tático com Vegeta.',
    regionId: 'arena_torneio',
    interiorId: 'trn_arch1',
    locationLabel: 'Corredor dos Bastidores — Arena do Torneio',
    activityType: 'tournament_signup',
    activityTitle: 'Inscrição Oficial & Observação de Shin e Kibito',
    battleConfig: {
      enemyId: 'vegeta',
      enemyName: 'Vegeta (Aquecimento nos Bastidores)',
      enemyLevel: 12,
      difficulty: 'dificil',
      arenaRegion: 'arena_torneio',
      combatObjective: 'survive_time',
      objectiveTargetSec: 25,
      objectiveLabel: 'Sustentar o ritmo de Vegeta nos bastidores (25s)',
    },
    xpReward: 520,
    zeniReward: 850,
    unlockFlag: 'special_bastidores_torneio_done',
    discreetBonusLabel: 'Pontuação controlada na máquina garante bônus de Zeni',
  },
  {
    id: 'mission_despertar_majin',
    arcBadge: 'Arco 3 · Ameaça Majin',
    title: 'O despertar de Majin',
    description:
      'Após o desgaste extremo na luta contra Dabura, Felipe desperta parcialmente sentindo o Ki avassalador de Majin Boo. Recupere o controle da respiração e ajude a conter o avanço inicial.',
    objectiveText: 'Estabilizar sua energia e resistir à pressão inicial de Majin Boo!',
    regionId: 'terras_babidi',
    locationLabel: 'Cratera de Babidi — Terras Devastadas',
    activityType: 'power_suppression',
    activityTitle: 'Recuperação de Ki Após Dabura',
    battleConfig: {
      enemyId: 'boo',
      enemyName: 'Majin Boo (Recém-Desperto)',
      enemyLevel: 14,
      difficulty: 'chefe',
      arenaRegion: 'terras_babidi',
      allyIds: ['gohan'],
      teamFormatLabel: '2v1',
      combatObjective: 'survive_time',
      objectiveTargetSec: 30,
      objectiveLabel: 'Proteger Gohan e resistir até a retirada estratégica (30s)',
    },
    xpReward: 780,
    zeniReward: 1200,
    skillPointReward: 1,
    unlockFlag: 'special_despertar_majin_done',
  },
  {
    id: 'mission_poder_descontrolado',
    arcBadge: 'Arco 4 · Controle Saiyajin',
    title: 'O poder que Felipe não consegue controlar',
    description:
      'A energia latente dentro de Felipe ameaça transbordar após os combates da saga Majin. Com a supervisão rígida de Vegeta nas montanhas, domine o pico de Ki sem perder o autocontrole.',
    objectiveText: 'Estabilizar o fluxo de Ki e vencer o teste de controle contra Vegeta.',
    regionId: 'montanhas',
    locationLabel: 'Platô de Treinamento — Montanhas Rochosas',
    activityType: 'power_suppression',
    activityTitle: 'Treino Crítico: Contenção da Aura Saiyajin',
    battleConfig: {
      enemyId: 'vegeta',
      enemyName: 'Vegeta (Supervisor de Controle)',
      enemyLevel: 16,
      difficulty: 'dificil',
      arenaRegion: 'montanhas',
      combatObjective: 'defeat',
      objectiveLabel: 'Dominar o próprio Ki e superar o teste de Vegeta',
    },
    xpReward: 920,
    zeniReward: 1450,
    skillPointReward: 1,
    unlockFlag: 'special_poder_descontrolado_done',
  },
  {
    id: 'mission_treino_goten_trunks',
    arcBadge: 'Arco 5 · Sala do Tempo',
    title: 'Treinamento de Goten e Trunks',
    description:
      'Antes de enfrentar Super Boo dentro da Sala do Espírito e do Tempo, Felipe coordena o treino de sincronização, equilíbrio e combate simultâneo de Goten e Trunks.',
    objectiveText: 'Sincronizar Goten & Trunks e testá-los em combate 1v2 na Sala do Tempo.',
    regionId: 'sala_do_tempo',
    locationLabel: 'Sala do Espírito e do Tempo',
    activityType: 'goten_trunks_sync',
    activityTitle: 'Sincronia de Velocidade e Equilíbrio: Goten & Trunks',
    battleConfig: {
      enemyId: 'goten',
      enemyName: 'Goten (Treino Sala do Tempo)',
      enemyLevel: 18,
      difficulty: 'dificil',
      arenaRegion: 'sala_do_tempo',
      extraEnemies: [{ enemyId: 'trunks', enemyName: 'Trunks (Sala do Tempo)', enemyLevel: 18 }],
      teamFormatLabel: '1v2',
    },
    xpReward: 1200,
    zeniReward: 1900,
    skillPointReward: 1,
    unlockFlag: 'special_treino_goten_trunks_done',
  },
  {
    id: 'mission_controle_oozaru',
    arcBadge: 'Linhagem Saiyajin · Pré-Torneio',
    title: 'Controle Lunar: A Forma Oozaru',
    description:
      'Sob a luz da lua cheia nas montanhas — antes mesmo da chave adulta contra Rokan — a cauda de Felipe desperta o poder ancestral dos Saiyajins. Domine a mente do Grande Macaco e desbloqueie o Oozaru Controlado!',
    objectiveText: 'Superar o teste lunar e canalizar a forma Oozaru Controlado antes do SSJ.',
    regionId: 'montanhas',
    locationLabel: 'Pico da Lua Cheia — Montanhas',
    activityType: 'oozaru_control',
    activityTitle: 'Estabilização Mental Oozaru',
    battleConfig: {
      enemyId: 'vegeta',
      enemyName: 'Vegeta (Desafio Ancestral)',
      enemyLevel: 9,
      difficulty: 'dificil',
      arenaRegion: 'montanhas',
    },
    xpReward: 680,
    zeniReward: 1100,
    skillPointReward: 1,
    unlockFlag: 'unlock_oozaru',
    discreetBonusLabel: 'Desbloqueia a transformação Oozaru Controlado (1ª na ordem)',
  },
  {
    id: 'mission_ep76_despertar_ssj',
    arcBadge: 'Temporada 1 · Episódio 76 (Evento Canônico Cap. 27)',
    title: 'O Despertar do Super Saiyajin de Felipe',
    description:
      'No ponto mais decisivo da 1ª Temporada (ligado ao Cap. 27 da Campanha), a pressão de Rokan leva Felipe ao limite emocional. Canalize a fúria pura em um coração sereno e desperte o Super Saiyajin!',
    objectiveText: 'Superar Rokan em combate real e despertar o Super Saiyajin.',
    regionId: 'arena_torneio',
    locationLabel: 'Ringue Central — Arena do Torneio',
    battleConfig: {
      enemyId: 'rokan',
      enemyName: 'Rokan (Auge da 1ª Temporada)',
      enemyLevel: 11,
      difficulty: 'chefe',
      arenaRegion: 'arena_torneio',
    },
    xpReward: 840,
    zeniReward: 1350,
    skillPointReward: 1,
    unlockFlag: 'unlock_ssj',
    discreetBonusLabel: 'Desbloqueia o Super Saiyajin (SSJ · Cronologia Unificada)',
  },
  {
    id: 'mission_ep80_encerramento_s1',
    arcBadge: 'Temporada 1 · Episódio 80',
    title: 'Encerramento da 1ª Temporada: Rumo à Sala do Tempo',
    description:
      'Com a ameaça crescente no horizonte, Goten e Trunks encerram o treinamento preparatório com Felipe antes de entrarem definitivamente na Sala do Espírito e do Tempo.',
    objectiveText: 'Concluir a sincronização final e aprovar Goten & Trunks para a Sala do Tempo.',
    regionId: 'sala_do_tempo',
    locationLabel: 'Portal da Sala do Tempo',
    activityType: 'goten_trunks_sync',
    activityTitle: 'Teste Final da 1ª Temporada — Goten & Trunks',
    battleConfig: {
      enemyId: 'goten',
      enemyName: 'Goten (Aprovação Final)',
      enemyLevel: 17,
      difficulty: 'dificil',
      arenaRegion: 'sala_do_tempo',
      extraEnemies: [{ enemyId: 'trunks', enemyName: 'Trunks (Aprovação Final)', enemyLevel: 17 }],
      teamFormatLabel: '1v2',
    },
    xpReward: 1100,
    zeniReward: 2000,
    skillPointReward: 1,
    unlockFlag: 'season1_completed',
    discreetBonusLabel: 'Conclui oficialmente a Temporada 1 (Ep. 80)',
  },
];

interface RawS1Script {
  title: string;
  arcLabel: string;
  summary: string;
  objectiveText: string;
  locationLabel: string;
  regionId: RegionId;
  interiorId?: string | null;
  linkedChapterNumber?: number;
  linkedSpecialMissionId?: string;
  activityType?: ActivityMiniGameType;
  activityTitle?: string;
  battleConfig?: SpecialSagaMissionDef['battleConfig'];
  xpReward?: number;
  zeniReward?: number;
  unlockFlag?: string;
  unlockHint?: string;
  sceneBeats: Season1SceneBeat[];
}

const F = (text: string, expression: ExpressionId = 'determinado'): Season1SceneBeat => ({
  speakerId: 'felipe',
  speakerName: 'Felipe Nagatu',
  expression,
  text,
  portraitSide: 'left',
});

const GH = (text: string, expression: ExpressionId = 'alegre'): Season1SceneBeat => ({
  speakerId: 'gohan',
  speakerName: 'Gohan',
  expression,
  text,
  portraitSide: 'right',
});

const VD = (text: string, expression: ExpressionId = 'serio'): Season1SceneBeat => ({
  speakerId: 'videl',
  speakerName: 'Videl',
  expression,
  text,
  portraitSide: 'right',
});

const GT = (text: string, expression: ExpressionId = 'alegre'): Season1SceneBeat => ({
  speakerId: 'goten',
  speakerName: 'Goten',
  expression,
  text,
  portraitSide: 'right',
});

const TR = (text: string, expression: ExpressionId = 'confiante'): Season1SceneBeat => ({
  speakerId: 'trunks',
  speakerName: 'Trunks',
  expression,
  text,
  portraitSide: 'right',
});

const GK = (text: string, expression: ExpressionId = 'alegre'): Season1SceneBeat => ({
  speakerId: 'goku',
  speakerName: 'Goku',
  expression,
  text,
  portraitSide: 'right',
});

const VG = (text: string, expression: ExpressionId = 'serio'): Season1SceneBeat => ({
  speakerId: 'vegeta',
  speakerName: 'Vegeta',
  expression,
  text,
  portraitSide: 'right',
});

const PC = (text: string, expression: ExpressionId = 'serio'): Season1SceneBeat => ({
  speakerId: 'piccolo',
  speakerName: 'Piccolo',
  expression,
  text,
  portraitSide: 'right',
});

const CC = (text: string, expression: ExpressionId = 'alegre'): Season1SceneBeat => ({
  speakerId: 'chichi',
  speakerName: 'Chi-Chi',
  expression,
  text,
  portraitSide: 'right',
});

const KH = (text: string, expression: ExpressionId = 'serio'): Season1SceneBeat => ({
  speakerId: 'kaioh',
  speakerName: 'Supremo Senhor Kaioh',
  expression,
  text,
  portraitSide: 'right',
});

const DB = (text: string, expression: ExpressionId = 'confiante'): Season1SceneBeat => ({
  speakerId: 'dabura',
  speakerName: 'Dabura',
  expression,
  text,
  portraitSide: 'right',
});

const BOO = (text: string, expression: ExpressionId = 'alegre'): Season1SceneBeat => ({
  speakerId: 'boo',
  speakerName: 'Majin Boo',
  expression,
  text,
  portraitSide: 'right',
});

const RK = (text: string, expression: ExpressionId = 'confiante'): Season1SceneBeat => ({
  speakerId: 'rokan',
  speakerName: 'Rokan',
  expression,
  text,
  portraitSide: 'right',
});

const NAR = (text: string): Season1SceneBeat => ({
  speakerId: 'felipe',
  speakerName: 'Narrador',
  expression: 'serio',
  text,
  narration: true,
});

const SEASON1_SCRIPTS: Record<number, RawS1Script> = {
  // === ARCO 1: ESCOLA ESTRELA LARANJA & CASA DOS SON (1..20) ===
  1: {
    title: 'Um Novo Aluno na Escola Estrela Laranja',
    arcLabel: 'Arco 1 · Escola Estrela Laranja',
    summary: 'Felipe Nagatu (12 anos) estreia na turma de Gohan após avançar séries, resolve questões em sala e contém seu Ki diante dos colegas.',
    objectiveText: 'Completar a aula inicial na Sala de Aula sem elevar a suspeita.',
    locationLabel: 'Sala de Aula · Prédio Principal',
    regionId: 'escola_estrela_laranja',
    interiorId: 'esc_predio',
    linkedChapterNumber: 1,
    activityType: 'class_quiz',
    sceneBeats: [
      NAR('Primeiro dia de aula na Escola Estrela Laranja. Felipe ajeita o uniforme para cobrir totalmente sua cauda Saiyajin.'),
      GH('Oi! Você é o Felipe, não é? Senta aqui perto de mim — a turma está só começando a prova oral.', 'alegre'),
      F('Obrigado, Gohan! Vou responder como um aluno comum... nada de deixar minha energia vazar.', 'focado'),
    ],
  },
  2: {
    title: 'A Rebatida na Aula de Beisebol',
    arcLabel: 'Arco 1 · Escola Estrela Laranja',
    summary: 'Durante a aula de beisebol no campo da escola, Felipe precisa dosar sua força para rebater sem mandar a bola para fora da cidade.',
    objectiveText: 'Executar a rebatida controlada e manter o Medidor de Suspeita baixo.',
    locationLabel: 'Campo de Beisebol · Escola Estrela Laranja',
    regionId: 'escola_estrela_laranja',
    linkedChapterNumber: 2,
    activityType: 'baseball_hit',
    sceneBeats: [
      VD('Quero ver se esse novato aguenta o ritmo do treino esportivo sem dar desculpas!', 'confiante'),
      F('(Se eu usar 5% da força Saiyajin, o taco se parte em dois. Preciso travar o impacto no momento exato!)', 'focado'),
    ],
  },
  3: {
    title: 'A Acolhida da Família Son no Vale Paozu',
    arcLabel: 'Arco 1 · Casa da Família Son',
    summary: 'Sem ter para onde ir após o fim das aulas, Felipe aceita o convite de Gohan e conhece o carinho e a mesa farta de Chi-Chi.',
    objectiveText: 'Acompanhar Gohan até a Casa dos Son e patrulhar os arredores discretamente.',
    locationLabel: 'Casa da Família Son — Monte Paozu',
    regionId: 'area_residencial',
    interiorId: 'res_casa1',
    linkedChapterNumber: 3,
    sceneBeats: [
      CC('Um amigo estudioso do Gohan sempre é bem-vindo! Pode deixar suas coisas no quarto de hóspedes, Felipe!', 'alegre'),
      F('(Faz anos que ninguém me recebe assim... Vou proteger esta paz sem colocar ninguém em risco.)', 'alegre'),
    ],
  },
  4: {
    title: 'Manhã no Quintal & Encontro com Goten',
    arcLabel: 'Arco 1 · Casa da Família Son',
    summary: 'No quintal atrás da casa, Felipe realiza seu primeiro treino de reflexos com Gohan e conhece o pequeno Goten.',
    objectiveText: 'Superar o teste controlado de Gohan no quintal sem voar.',
    locationLabel: 'Quintal dos Son — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 4,
    sceneBeats: [
      GT('Oba! O Felipe é mais forte do que parece, maninho? Posso treinar com vocês depois?', 'alegre'),
      GH('Vamos devagar por enquanto, Goten — primeiro vamos testar a base do Felipe.', 'confiante'),
    ],
  },
  5: {
    title: 'Prova de Matemática & Energia Noturna',
    arcLabel: 'Arco 1 · Escola Estrela Laranja',
    summary: 'Felipe enfrenta desafios de matemática com tempo enquanto Videl analisa seus reflexos e, à noite, treina esferas de Ki em silêncio.',
    objectiveText: 'Resolver os cálculos sob o olhar atento de Videl sem chamar atenção.',
    locationLabel: 'Sala de Matemática · Escola Estrela Laranja',
    regionId: 'escola_estrela_laranja',
    interiorId: 'esc_predio',
    linkedChapterNumber: 5,
    activityType: 'math_quiz',
    sceneBeats: [
      VD('Estranho... você e o Gohan terminam todas as contas e ainda reagem antes de qualquer um na quadra.', 'serio'),
      F('É só costume de estudar cedo, Videl. Nada demais.', 'confiante'),
    ],
  },
  6: {
    title: 'Corrida na Quadra & Estranho Poder no Campo',
    arcLabel: 'Arco 1 · Escola Estrela Laranja',
    summary: 'Videl desafia Felipe no ginásio enquanto uma oscilação suspeita de energia surge nos arredores da floresta vizinha.',
    objectiveText: 'Completar a corrida de Educação Física sem exagerar e rastrear o Ki no campo.',
    locationLabel: 'Ginásio & Clareira do Campo',
    regionId: 'escola_estrela_laranja',
    interiorId: 'esc_ginasio',
    linkedChapterNumber: 6,
    linkedSpecialMissionId: 'mission_campo_estranho',
    activityType: 'pe_run',
    sceneBeats: [
      F('(Sinto passos suspeitos e disparos perto da floresta além do muro da escola... Preciso resolver isso logo após o apito!)', 'serio'),
      VD('Ei, Felipe! Por que você desacelerou nos últimos cinco metros da pista?', 'serio'),
    ],
  },
  7: {
    title: 'Duelo Matinal com Goten',
    arcLabel: 'Arco 1 · Casa da Família Son',
    summary: 'Goten acorda animado para um sparring amistoso com Felipe no gramado enquanto Gohan observa a técnica precisa do amigo.',
    objectiveText: 'Treinar esquivas e contra-ataques com Goten sem elevar o Ki.',
    locationLabel: 'Quintal Matinal — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 7,
    sceneBeats: [
      GT('Prepare-se, Felipe! Agora eu vou acertar meu chute giratório!', 'determinado'),
      F('Boa velocidade, Goten! Mas lembre-se de manter a guarda fechada quando girar.', 'confiante'),
    ],
  },
  8: {
    title: 'Disfarçando a Aura Sob Pressão',
    arcLabel: 'Arco 1 · Controle de Ki',
    summary: 'Treino de contenção absoluta de aura após um susto no exercício com pedras que quase revelou o verdadeiro poder de Felipe.',
    objectiveText: 'Manter a barra de Ki estável durante o exercício de contenção.',
    locationLabel: 'Campo de Exercícios — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 8,
    activityType: 'power_suppression',
    sceneBeats: [
      GH('Quase que aquela rocha acertava o Goten... mas como você a parou tão rápido?', 'surpreso'),
      F('Só impulso na hora certa, Gohan. Vamos continuar concentrados!', 'focado'),
    ],
  },
  9: {
    title: 'O Teste de Reação de Videl',
    arcLabel: 'Arco 1 · Escola Estrela Laranja',
    summary: 'Após o sinal da saída, Videl tenta surpreender Felipe com ataques rápidos, mas ele se esquiva de cada golpe com passos curtos.',
    objectiveText: 'Esquivar e vencer o teste de reação de Videl sem expor forças sobre-humanas.',
    locationLabel: 'Saída do Pátio — Escola Estrela Laranja',
    regionId: 'escola_estrela_laranja',
    linkedChapterNumber: 9,
    sceneBeats: [
      VD('Você mal piscou quando meu soco passou perto do seu rosto! Quem treinou você?!', 'surpreso'),
      F('Apenas reflexo defensivo. Não quero machucar você, Videl.', 'serio'),
    ],
  },
  10: {
    title: 'Treino Sério & Ecos do Torneio Mundial',
    arcLabel: 'Arco 1 · Casa da Família Son',
    summary: 'Gohan sobe o ritmo no quintal e conversa com Felipe e Goten sobre a aproximação do 25º Torneio de Artes Marciais.',
    objectiveText: 'Resistir à ofensiva séria de Gohan usando apenas golpes terrestres.',
    locationLabel: 'Zona de Treino — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 10,
    sceneBeats: [
      GH('Muito bem, Felipe! Você conseguiu tocar minha guarda mesmo comigo em ritmo sério.', 'alegre'),
      F('Esse tal Torneio Mundial parece o lugar perfeito para testar o quanto todos evoluíram.', 'determinado'),
    ],
  },
  11: {
    title: 'O Segredo de Gohan & Grande Saiyaman',
    arcLabel: 'Arco 1 · Cidade Satã',
    summary: 'Felipe acompanha Gohan pelas ruas de Cidade Satã, ajuda a deter criminosos e investiga discretamente as saídas do Grande Saiyaman.',
    objectiveText: 'Observar as pistas sem expor Gohan e proteger a avenida comercial.',
    locationLabel: 'Avenida Central — Cidade Satã',
    regionId: 'cidade_satan',
    linkedChapterNumber: 11,
    linkedSpecialMissionId: 'mission_segredo_gohan',
    activityType: 'stealth_observe',
    sceneBeats: [
      F('(Gohan saiu correndo bem na hora em que o Grande Saiyaman apareceu na TV... Vou guardar esse segredo por ele.)', 'serio'),
      GH('Ufa... achei que tinha chegado atrasado! Valeu por segurar essa avenida, Felipe!', 'alegre'),
    ],
  },
  12: {
    title: 'Primeiro Round: Felipe e Goten ao Amanhecer',
    arcLabel: 'Arco 1 · Casa da Família Son',
    summary: 'Goten desafia Felipe logo cedo para uma luta em séries, testando resistência e velocidade antes do café da manhã.',
    objectiveText: 'Vencer a primeira bateria de treino contra Goten sem abusar do Ki.',
    locationLabel: 'Quintal ao Amanhecer — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 12,
    sceneBeats: [
      GT('Hoje eu não vou perder no primeiro round, Felipe!', 'determinado'),
      F('Então mostra tudo o que treinou esta semana, Goten!', 'alegre'),
    ],
  },
  13: {
    title: 'Rondando Telhados: A Cauda Oculta',
    arcLabel: 'Arco 1 · Cidade Satã',
    summary: 'Um alerta noturno em Cidade Satã coloca o Grande Saiyaman em ação enquanto Felipe protege os civis e guarda sua cauda oculta.',
    objectiveText: 'Neutralizar o bando na avenida comercial mantendo a cauda escondida.',
    locationLabel: 'Setor Noturno — Cidade Satã',
    regionId: 'cidade_satan',
    linkedChapterNumber: 13,
    sceneBeats: [
      NAR('Sob a brisa noturna, Felipe garante que ninguém note o movimento de sua cauda sob o uniforme.'),
      F('Não posso deixar nenhum civil ferido — mas também não posso aparecer nos holofotes.', 'focado'),
    ],
  },
  14: {
    title: 'Caderno de Pistas: A Investigação de Videl',
    arcLabel: 'Arco 1 · Escola Estrela Laranja',
    summary: 'Videl compara horários e velocidades de Gohan e Felipe no pátio, armando uma emboscada esportiva para testar os dois.',
    objectiveText: 'Passar pelo interrogatório investigativo de Videl sem estourar a suspeita.',
    locationLabel: 'Campo Esportivo — Escola Estrela Laranja',
    regionId: 'escola_estrela_laranja',
    linkedChapterNumber: 14,
    activityType: 'stealth_observe',
    sceneBeats: [
      VD('Os dois desaparecem nos mesmos horários e voltam sem um arranhão. Hoje eu arranco essa resposta!', 'determinado'),
      F('(Calma, Felipe... mantenha o ritmo humano e não deixe a esfera azul escapar aqui.)', 'focado'),
    ],
  },
  15: {
    title: 'Máscara Caída: Videl Descobre o Saiyaman',
    arcLabel: 'Arco 1 · Escola Estrela Laranja',
    summary: 'Videl flagra Gohan como Grande Saiyaman e exige aprender a voar; no pátio escolar, Felipe ajuda Gohan a acalmar a tensão.',
    objectiveText: 'Treinar discretamente com Gohan enquanto organizam o combinado com Videl.',
    locationLabel: 'Pátio Interno — Escola Estrela Laranja',
    regionId: 'escola_estrela_laranja',
    linkedChapterNumber: 15,
    sceneBeats: [
      GH('Ela descobriu tudo, Felipe... Agora quer que eu a ensine a voar antes do torneio!', 'surpreso'),
      F('Eu ajudo a dar cobertura quando precisarem treinar fora da cidade, Gohan.', 'confiante'),
    ],
  },
  16: {
    title: 'A Exigência de Videl na Estrada do Cânion',
    arcLabel: 'Arco 1 · Montanhas',
    summary: 'Enquanto Gohan inicia a teoria do controle de Ki com Videl nas rochas, Felipe afasta arruaceiros da estrada vizinha.',
    objectiveText: 'Manter a estrada limpa para o treino secreto de Gohan e Videl.',
    locationLabel: 'Estrada do Cânion — Montanhas',
    regionId: 'montanhas',
    linkedChapterNumber: 16,
    sceneBeats: [
      F('Ninguém vai interromper a aula de vocês dois ali em cima.', 'serio'),
      VD('Então é assim que se sente o Ki na palma da mão... impressionante!', 'surpreso'),
    ],
  },
  17: {
    title: 'O Primeiro Voo de Videl & Corrida no Vale',
    arcLabel: 'Arco 1 · Casa da Família Son',
    summary: 'Videl começa a flutuar nas montanhas enquanto Goten e Felipe apostam corridas e saltos no gramado de Monte Paozu.',
    objectiveText: 'Vencer Goten na corrida de solo firme sem decolar.',
    locationLabel: 'Pista Gramada — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 17,
    sceneBeats: [
      GT('A Videl já está voando! Logo mais até eu vou apostar corrida no céu com ela!', 'alegre'),
      F('Primeiro vence esta volta no quintal sem tirar os pés do chão, campeão!', 'alegre'),
    ],
  },
  18: {
    title: 'Um Pacto nos Céus Entre Felipe e Videl',
    arcLabel: 'Arco 1 · Montanhas',
    summary: 'A sós no mirante das montanhas, Videl testa Felipe e descobre que ele também domina o voo — selando um pacto de silêncio mútuo.',
    objectiveText: 'Realizar o treino aéreo reservado com Videl no mirante.',
    locationLabel: 'Mirante Reservado — Montanhas',
    regionId: 'montanhas',
    linkedChapterNumber: 18,
    sceneBeats: [
      VD('Sabia! Você não é um aluno comum, Felipe. Mas prometo guardar seu segredo se treinar comigo.', 'confiante'),
      F('Fechado, Videl. Vamos manter Gohan e Goten fora dos holofotes também.', 'confiante'),
    ],
  },
  19: {
    title: 'Desafios da Nova Geração: Goten e Trunks',
    arcLabel: 'Arco 1 · Treino em Dupla',
    summary: 'Trunks aparece na clareira do vale para medir forças em dupla com Goten contra Felipe e Videl antes do campeonato.',
    objectiveText: 'Superar a dupla Goten e Trunks ao lado de Videl sem revelar o poder oculto.',
    locationLabel: 'Clareira do Vale — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 19,
    sceneBeats: [
      TR('Não ache que só porque mora com o Gohan vai ganhar fácil de mim e do Goten!', 'confiante'),
      VD('Vamos mostrar para esses dois o resultado dos nossos reflexos, Felipe!', 'determinado'),
    ],
  },
  20: {
    title: 'Encerramento Escolar & Rumo ao Torneio',
    arcLabel: 'Arco 1 · Preparação Final',
    summary: 'Último treino de voo e concentração na Escola Estrela Laranja antes da viagem com toda a turma para o 25º Torneio Mundial.',
    objectiveText: 'Concluir o treino terrestre final com Gohan preservando a discrição.',
    locationLabel: 'Campo Aberto — Escola Estrela Laranja',
    regionId: 'escola_estrela_laranja',
    linkedChapterNumber: 20,
    sceneBeats: [
      GH('Tudo pronto, Felipe! Amanhã o papai volta do Outro Mundo para o Torneio!', 'alegre'),
      F('Mal posso esperar para sentir o nível dos verdadeiros Guerreiros Z na arena.', 'determinado'),
    ],
  },

  // === ARCO 2: O 25º TORNEIO MUNDIAL (21..30) ===
  21: {
    title: 'O Visitante que Veio do Outro Mundo',
    arcLabel: 'Arco 2 · 25º Torneio Mundial',
    summary: 'Goku retorna à Terra por 24 horas nos portões do estádio e Piccolo testa a estabilidade de Ki de Felipe diante do grupo.',
    objectiveText: 'Passar pelo teste rápido de concentração com Piccolo na entrada.',
    locationLabel: 'Portão da Arena — 25º Torneio',
    regionId: 'arena_torneio',
    linkedChapterNumber: 21,
    sceneBeats: [
      GK('Oi pessoal! Então esse é o Felipe? Você tem uma energia bem firme, garoto!', 'alegre'),
      PC('Mostre que sabe segurar a pressão sem tremer antes da pesagem, Felipe.', 'serio'),
    ],
  },
  22: {
    title: 'Bastidores & O Pressentimento Diante de Shin',
    arcLabel: 'Arco 2 · 25º Torneio Mundial',
    summary: 'Nos bastidores do estádio, Felipe encontra Goku, Vegeta e Piccolo e sente a aura divina e enigmática de Shin e Kibito.',
    objectiveText: 'Completar a avaliação silenciosa de Shin nos bastidores.',
    locationLabel: 'Corredor dos Bastidores — Arena',
    regionId: 'arena_torneio',
    interiorId: 'trn_arch1',
    linkedChapterNumber: 22,
    linkedSpecialMissionId: 'mission_bastidores_torneio',
    activityType: 'tournament_signup',
    sceneBeats: [
      KH('Um jovem guerreiro de coração sereno... Mas há algo sombrio crescendo longe desta arena.', 'serio'),
      F('(Até o Piccolo recuou diante dele. Quem são esses dois nos bastidores?)', 'surpreso'),
    ],
  },
  23: {
    title: 'A Máquina de Soco & As Preliminares',
    arcLabel: 'Arco 2 · 25º Torneio Mundial',
    summary: 'Para não destruir o medidor oficial como Vegeta quase faz, Felipe controla o golpe na máquina e aquece com Kuririn.',
    objectiveText: 'Pontuar discretamente na máquina de soco e aquecer com Kuririn.',
    locationLabel: 'Pavilhão dos Participantes',
    regionId: 'arena_torneio',
    interiorId: 'trn_arch1',
    linkedChapterNumber: 23,
    activityType: 'tournament_signup',
    sceneBeats: [
      F('Só um toque calculado... Preciso ficar acima do corte sem quebrar o aparelho!', 'focado'),
      {
        speakerId: 'kuririn',
        speakerName: 'Kuririn',
        expression: 'alegre',
        text: 'Boa técnica de controle, Felipe! Agora vem fazer um aquecimento comigo antes de chamarem as chaves!',
        portraitSide: 'right',
      },
    ],
  },
  24: {
    title: 'Chave Júnior: Goten & Trunks em Ação',
    arcLabel: 'Arco 2 · 25º Torneio Mundial',
    summary: 'Com o estádio lotado, a Divisão Júnior empolga a plateia e Felipe faz uma exibição limpa contra Trunks antes das lutas adultas.',
    objectiveText: 'Vencer a exibição oficial contra Trunks na abertura.',
    locationLabel: 'Tatame Central — Arena Mundial',
    regionId: 'arena_torneio',
    linkedChapterNumber: 24,
    sceneBeats: [
      TR('Escuta aqui, Felipe: na final Júnior é comigo e o Goten — mas agora não vou pegar leve!', 'confiante'),
      F('Vamos dar um espetáculo limpo sem revelar segredos, Trunks!', 'alegre'),
    ],
  },
  25: {
    title: 'O Teste de Vegeta & O Poder Oozaru Controlado',
    arcLabel: 'Arco 2 · Despertar Ancestral',
    summary: 'Longe das câmeras, Vegeta pressiona Felipe no corredor dos bastidores; o instinto lunar ancestral desperta e Felipe domina o Oozaru Controlado antes de qualquer transformação dourada.',
    objectiveText: 'Superar o teste de Vegeta e estabilizar a forma Oozaru Controlado.',
    locationLabel: 'Bastidores & Pico da Lua Cheia',
    regionId: 'arena_torneio',
    interiorId: 'trn_arch1',
    linkedChapterNumber: 25,
    linkedSpecialMissionId: 'mission_controle_oozaru',
    activityType: 'oozaru_control',
    unlockHint: 'Desbloqueia Oozaru Controlado (1ª Transformação na Cronologia)',
    sceneBeats: [
      VG('Pare de fingir, garoto! Esse seu instinto carrega o peso da lua cheia dos Saiyajins!', 'determinado'),
      F('Eu consigo controlar até a força primária da minha cauda sem perder a razão!', 'determinado'),
    ],
  },
  26: {
    title: 'Videl Contra Spopovich: O Mistério nos Bastidores',
    arcLabel: 'Arco 2 · 25º Torneio Mundial',
    summary: 'Videl luta com bravura no tatame oficial e sofre a derrota conforme a história original; Felipe não interrompe e rastreia a drenagem de Ki nos bastidores.',
    objectiveText: 'Acompanhar o combate sem interferir e rastrear a energia de Spopovich.',
    locationLabel: 'Bastidores & Tatame Oficial',
    regionId: 'arena_torneio',
    interiorId: 'trn_arch1',
    linkedChapterNumber: 26,
    activityType: 'ki_track',
    sceneBeats: [
      VD('Não vou desistir enquanto puder ficar de pé no tatame!', 'determinado'),
      F('(Esse Ki roxo sendo sugado da arena... há um feiticeiro drenando energia por trás de tudo!)', 'serio'),
    ],
  },
  27: {
    title: 'O Chamado do Supremo Senhor Kaioh na Chave Adulta',
    arcLabel: 'Arco 2 · 25º Torneio Mundial',
    summary: 'Após Spopovich drenar a energia de Gohan e fugir com Yamu, Shin revela a existência de Babidi e guia os guerreiros para fora da arena.',
    objectiveText: 'Seguir Shin e conter Spopovich antes que ele escape pelos céus.',
    locationLabel: 'Saída Sul da Arena Mundial',
    regionId: 'arena_torneio',
    battleConfig: {
      enemyId: 'spopovich',
      enemyName: 'Spopovich (Fuga da Arena)',
      enemyLevel: 14,
      difficulty: 'normal',
      arenaRegion: 'arena_torneio',
      allyIds: ['gohan'],
      teamFormatLabel: '2v1',
    },
    xpReward: 260,
    zeniReward: 320,
    unlockFlag: 's1_ep27_done',
    sceneBeats: [
      KH('Precisamos partir agora! A energia roubada alimentará o selo de Majin Boo!', 'surpreso'),
      F('Vamos todos juntos — não podemos deixar que esse selo se rompa.', 'determinado'),
    ],
  },
  28: {
    title: 'O Estranho Poder de Babidi nas Montanhas',
    arcLabel: 'Arco 2 · Ameaça de Babidi',
    summary: 'Nas Montanhas Rochosas, Felipe e Gohan interceptam os batedores de Babidi diante da cratera onde a nave subterrânea está oculta.',
    objectiveText: 'Derrotar os batedores de Babidi ao lado de Gohan.',
    locationLabel: 'Desfiladeiro da Nave — Montanhas',
    regionId: 'montanhas',
    linkedChapterNumber: 28,
    sceneBeats: [
      F('O fluxo de Ki está sendo puxado para dentro da rocha... A nave de Babidi está logo abaixo!', 'serio'),
      GH('Cuidado, Felipe! Os servos dele lutam sem sentir dor!', 'serio'),
    ],
  },
  29: {
    title: 'A Aproximação Sombria do Rei das Trevas',
    arcLabel: 'Arco 2 · Porta da Nave',
    summary: 'Na entrada da nave, Dabura aparece diante do grupo transformando aliados em pedra e escolhendo um oponente para testar o poder dos terráqueos.',
    objectiveText: 'Resistir à pressão inicial de Dabura na entrada da nave.',
    locationLabel: 'Entrada da Nave de Babidi',
    regionId: 'terras_babidi',
    activityType: 'stealth_observe',
    battleConfig: {
      enemyId: 'dabura',
      enemyName: 'Dabura (Teste na Entrada)',
      enemyLevel: 16,
      difficulty: 'dificil',
      arenaRegion: 'terras_babidi',
      combatObjective: 'survive_time',
      objectiveTargetSec: 28,
      objectiveLabel: 'Resistir à pressão sombria de Dabura por 28s',
    },
    xpReward: 300,
    zeniReward: 360,
    unlockFlag: 's1_ep29_done',
    sceneBeats: [
      DB('Hmph... apenas insetos vieram me receber na superfície?', 'confiante'),
      F('Recuem todos! Eu sinto o Ki dele — deixem que eu assuma a dianteira!', 'determinado'),
    ],
  },
  30: {
    title: 'O Sacrifício Silencioso Antes do Subsolo',
    arcLabel: 'Arco 2 · Limiar de Babidi',
    summary: 'Enquanto Piccolo e Kuririn são petrificados, Gohan, Goku, Vegeta e Felipe decidem invadir a nave para quebrar a maldição derrotando Dabura.',
    objectiveText: 'Romper a defesa mágica de Babidi na cratera de entrada.',
    locationLabel: 'Cratera de Babidi — Terras Devastadas',
    regionId: 'terras_babidi',
    battleConfig: {
      enemyId: 'babidi',
      enemyName: 'Babidi (Escolta da Entrada)',
      enemyLevel: 16,
      difficulty: 'normal',
      arenaRegion: 'terras_babidi',
      allyIds: ['gohan'],
      extraEnemies: [{ enemyId: 'bandit', enemyName: 'Sentinela Majin', enemyLevel: 14 }],
      teamFormatLabel: '2v2',
    },
    xpReward: 320,
    zeniReward: 380,
    unlockFlag: 's1_ep30_done',
    sceneBeats: [
      GH('Se derrotarmos Dabura, nossos amigos voltarão ao normal!', 'determinado'),
      F('Então não temos escolha: vamos acabar com ele custe o que custar!', 'determinado'),
    ],
  },

  // === ARCO 3: BABIDI, DABURA & DESPERTAR MAJIN (31..44) ===
  31: {
    title: 'Felipe Contra Dabura — Etapa 1: Chamas Infernais',
    arcLabel: 'Arco 3 · Felipe vs. Dabura',
    summary: 'Começa o duelo intenso contra o Rei do Reino das Trevas! Felipe desvia das chamas infernais e mede o alcance letal de Dabura.',
    objectiveText: 'Conter a primeira fase das chamas de Dabura.',
    locationLabel: 'Platô da Nave de Babidi',
    regionId: 'terras_babidi',
    linkedChapterNumber: 29,
    battleConfig: {
      enemyId: 'dabura',
      enemyName: 'Dabura · Etapa 1 (Chamas Infernais)',
      enemyLevel: 17,
      difficulty: 'dificil',
      arenaRegion: 'terras_babidi',
    },
    xpReward: 350,
    zeniReward: 420,
    unlockFlag: 's1_ep31_done',
    sceneBeats: [
      DB('Minhas chamas consomem até a esperança de um guerreiro comum!', 'confiante'),
      F('Ainda não acabou, Dabura — eu consigo ler cada movimento seu!', 'focado'),
    ],
  },
  32: {
    title: 'Felipe Contra Dabura — Etapa 2: A Espada Demoníaca',
    arcLabel: 'Arco 3 · Felipe vs. Dabura',
    summary: 'Surpreendido pela resistência de Felipe, Dabura invoca sua espada demoníaca e eleva a pressão do combate a um nível brutal.',
    objectiveText: 'Quebrar a guarda de Dabura usando contra-ataques e Z-Vanish.',
    locationLabel: 'Platô da Nave de Babidi',
    regionId: 'terras_babidi',
    linkedChapterNumber: 29,
    battleConfig: {
      enemyId: 'dabura',
      enemyName: 'Dabura · Etapa 2 (Espada Demoníaca)',
      enemyLevel: 18,
      difficulty: 'chefe',
      arenaRegion: 'terras_babidi',
    },
    xpReward: 390,
    zeniReward: 460,
    unlockFlag: 's1_ep32_done',
    sceneBeats: [
      DB('Impressionante... Você me obrigou a sacar minha lâmina real!', 'serio'),
      F('Se sua espada quer decidir isso, vou responder com tudo o que tenho!', 'determinado'),
    ],
  },
  33: {
    title: 'Felipe Contra Dabura — Etapa 3: Vitória & Desmaio',
    arcLabel: 'Arco 3 · Felipe vs. Dabura',
    summary: 'No auge do duelo em 3 etapas, Felipe rompe limites com raios azuis (SSJ2), derrota Dabura e desaba inconsciente pela exaustão extrema.',
    objectiveText: 'Derrotar Dabura em sua 3ª etapa e sobreviver ao esforço limite.',
    locationLabel: 'Platô da Nave de Babidi',
    regionId: 'terras_babidi',
    linkedChapterNumber: 29,
    battleConfig: {
      enemyId: 'dabura',
      enemyName: 'Dabura · Etapa 3 (Poder Máximo)',
      enemyLevel: 20,
      difficulty: 'chefe',
      arenaRegion: 'terras_babidi',
    },
    xpReward: 450,
    zeniReward: 520,
    unlockFlag: 's1_ep33_done',
    unlockHint: 'Desbloqueia SSJ2 · Vitória seguida de desmaio canônico de Felipe',
    sceneBeats: [
      F('Raios na aura... Este é o Super Saiyajin 2! Tome isto, Dabura!!', 'determinado'),
      NAR('Dabura cai derrotado! Exausto até o último fio de energia, Felipe perde os sentidos no solo.'),
    ],
  },
  34: {
    title: 'Os Corredores Subterrâneos da Nave de Babidi',
    arcLabel: 'Arco 3 · Interior da Nave',
    summary: 'Nos subníveis da nave, armadilhas mágicas e guardiões tentam drenar a energia dos invasores para o casulo de Majin Boo.',
    objectiveText: 'Derrotar o guardião dos subníveis sem ceder à fúria.',
    locationLabel: 'Corredor Interno — Nave de Babidi',
    regionId: 'terras_babidi',
    interiorId: 'bab_nave',
    linkedChapterNumber: 30,
    sceneBeats: [
      NAR('As paredes metálicas da nave pulsam com runas mágicas de Babidi.'),
      GH('Temos que limpar este andar depressa para impedir o casulo de absorver mais Ki!', 'serio'),
    ],
  },
  35: {
    title: 'O Confronto Entre Guerreiros & A Barreira Mágica',
    arcLabel: 'Arco 3 · Interior da Nave',
    summary: 'A tensão entre Goku e Vegeta explode enquanto Babidi conjura uma barreira arcana alimentada pela energia de combate.',
    objectiveText: 'Romper a barreira mágica conjurada nas câmaras profundas.',
    locationLabel: 'Câmara de Energia — Nave de Babidi',
    regionId: 'terras_babidi',
    linkedChapterNumber: 31,
    sceneBeats: [
      VG('Não se intrometa, Kakaroto! Minha luta é com você!', 'determinado'),
      KH('Não! Se lutarem aqui dentro, toda a energia irá direto para o casulo!', 'surpreso'),
    ],
  },
  36: {
    title: 'A Marca Majin: Vegeta Cede ao Orgulho',
    arcLabel: 'Arco 3 · Majin Vegeta',
    summary: 'Babidi libera o selo Majin em Vegeta; o príncipe exibe poder avassalador e faz o medidor do casulo disparar rumo ao limite.',
    objectiveText: 'Conter o impacto da investida de Majin Vegeta.',
    locationLabel: 'Arena Subterrânea — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 32,
    sceneBeats: [
      VG('Eu não sou controlado por nenhum mago! Eu escolhi recuperar meu antigo orgulho!', 'determinado'),
      GK('Vegeta... por que você deixou a marca Majin tomar seu corpo?!', 'serio'),
    ],
  },
  37: {
    title: 'O Despertar de Majin Boo',
    arcLabel: 'Arco 3 · Ameaça Majin',
    summary: 'Felipe recobra parcialmente a consciência quando o casulo se abre! A criatura rosada surge com regeneração assustadora.',
    objectiveText: 'Recuperar o controle do Ki e resistir ao primeiro avanço de Majin Boo.',
    locationLabel: 'Cratera do Casulo — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 33,
    linkedSpecialMissionId: 'mission_despertar_majin',
    activityType: 'power_suppression',
    sceneBeats: [
      BOO('Boo acordou! Quem quer virar doce primeiro?!', 'alegre'),
      F('Ugh... mesmo ferido depois de Dabura, preciso levantar e ajudar o Gohan!', 'ferido'),
    ],
  },
  38: {
    title: 'Velocidade Extrema Contra Majin Boo',
    arcLabel: 'Arco 3 · Ameaça Majin',
    summary: 'Felipe enfrenta Boo com ataques velozes para abrir brecha de retirada enquanto seu Ki sobe além da margem segura.',
    objectiveText: 'Sobreviver e conter a pressão de Majin Boo por tempo determinado.',
    locationLabel: 'Planície Destruída — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 34,
    activityType: 'power_suppression',
    sceneBeats: [
      F('Ele se regenera a cada golpe... Só posso segurar o monstro na velocidade!', 'focado'),
      GK('Pare agora, Felipe! Respire — nós assumimos daqui!', 'serio'),
    ],
  },
  39: {
    title: 'Majin Vegeta & Felipe Contra o Monstro',
    arcLabel: 'Arco 3 · Combate Cooperativo',
    summary: 'Após nocautear Goku com um golpe pelas costas, Majin Vegeta enfrenta Boo e Felipe cobre seu flanco em ataque combinado.',
    objectiveText: 'Lutar em dupla (2v1) ao lado de Majin Vegeta contra Majin Boo.',
    locationLabel: 'Cratera Principal — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 35,
    sceneBeats: [
      VG('Se vai ficar no caminho, ao menos acerte no mesmo ritmo que eu, Felipe!', 'determinado'),
      F('Entendido, Vegeta! Vamos atacar os dois lados ao mesmo tempo!', 'determinado'),
    ],
  },
  40: {
    title: 'O Sacrifício de Vegeta: Luz Como Lua Artificial',
    arcLabel: 'Arco 3 · O Adeus do Príncipe',
    summary: 'Vegeta ordena que todos recuem e detona toda sua energia vital em uma explosão colossal que ilumina o céu inteiro.',
    objectiveText: 'Segurar Majin Boo até o clímax do sacrifício de Vegeta.',
    locationLabel: 'Epicentro da Explosão — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 36,
    sceneBeats: [
      VG('Adeus, Bulma... Trunks... e até você, Kakaroto.', 'serio'),
      F('Vegeta...!! Ele deu a própria vida por todos nós!', 'surpreso'),
    ],
  },
  41: {
    title: 'Cinzas no Deserto: A Regeneração Implacável',
    arcLabel: 'Arco 3 · Pós-Explosão',
    summary: 'Mesmo reduzido a fumaça e fragmentos pelo sacrifício de Vegeta, Majin Boo se recompõe diante de Piccolo, Trunks e Goten.',
    objectiveText: 'Proteger Piccolo e conter Majin Boo durante a retirada ao Templo.',
    locationLabel: 'Terras Devastadas de Babidi',
    regionId: 'terras_babidi',
    battleConfig: {
      enemyId: 'boo',
      enemyName: 'Majin Boo (Regenerado)',
      enemyLevel: 23,
      difficulty: 'dificil',
      arenaRegion: 'terras_babidi',
      allyIds: ['piccolo'],
      teamFormatLabel: '2v1',
      combatObjective: 'survive_time',
      objectiveTargetSec: 32,
      objectiveLabel: 'Cobrir a retirada com Piccolo por 32s',
    },
    xpReward: 420,
    zeniReward: 480,
    unlockFlag: 's1_ep41_done',
    sceneBeats: [
      PC('Não pode ser... Os pedaços estão se juntando outra vez! Saiam já daqui!', 'surpreso'),
      F('Precisamos levar Goten e Trunks para um lugar seguro imediatamente!', 'serio'),
    ],
  },
  42: {
    title: 'Goku Revela o Super Saiyajin 3',
    arcLabel: 'Arco 3 · Transformação Lendária',
    summary: 'Para ganhar tempo enquanto Trunks busca o Radar do Dragão, Goku rompe todos os limites conhecidos e revela o Super Saiyajin 3!',
    objectiveText: 'Apoiar Goku SSJ3 em combate direto contra Majin Boo.',
    locationLabel: 'Campo Aéreo — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 37,
    sceneBeats: [
      GK('Desculpe a demora! Este é o nível que supera até o Super Saiyajin 2 — o Super Saiyajin 3!', 'determinado'),
      F('A Terra inteira está tremendo só com a pressão do Ki do Goku!', 'surpreso'),
    ],
  },
  43: {
    title: 'O Poder de Um Saiyajin Além dos Limites',
    arcLabel: 'Arco 3 · Consequências do SSJ3',
    summary: 'O uso intenso do Super Saiyajin 3 encurta o tempo restante de Goku na Terra, exigindo uma nova esperança para a próxima geração.',
    objectiveText: 'Realizar um treino rápido com Goku antes de sua partida ao Outro Mundo.',
    locationLabel: 'Templo Sagrado / Montanhas',
    regionId: 'montanhas',
    battleConfig: {
      enemyId: 'goku',
      enemyName: 'Goku (Último Sparring)',
      enemyLevel: 25,
      difficulty: 'dificil',
      arenaRegion: 'montanhas',
    },
    xpReward: 440,
    zeniReward: 500,
    unlockFlag: 's1_ep43_done',
    sceneBeats: [
      GK('Meu tempo aqui está acabando... A esperança da Terra precisa ficar nas mãos dos garotos!', 'serio'),
      F('Se depender de mim, eu treino com o Goten e o Trunks até dominarmos qualquer técnica!', 'determinado'),
    ],
  },
  44: {
    title: 'O Chamado da Nova Geração',
    arcLabel: 'Arco 3 · Rumo à Fusão',
    summary: 'Antes de partir de volta ao Outro Mundo, Goku apresenta o conceito da Dança da Fusão Metamoru para derrotar Majin Boo.',
    objectiveText: 'Treinar a sincronia inicial da Dança da Fusão com Goten e Trunks.',
    locationLabel: 'Clareira de Treinamento — Monte Paozu',
    regionId: 'area_residencial',
    activityType: 'goten_trunks_sync',
    xpReward: 380,
    zeniReward: 450,
    unlockFlag: 's1_ep44_done',
    sceneBeats: [
      GK('Com a técnica da Fusão, dois guerreiros unidos criam um poder muito maior que a soma dos dois!', 'alegre'),
      GT('Oba! Vamos virar um super guerreiro juntos, Trunks!', 'alegre'),
    ],
  },

  // === ARCO 4: FUSÃO METAMORU, GANHAR TEMPO & SUPER BOO (45..56) ===
  45: {
    title: 'A Dança da Fusão: Passos e Sincronia',
    arcLabel: 'Arco 4 · Treino da Fusão',
    summary: 'Piccolo e Goku demonstram a coreografia exata enquanto Felipe auxilia Goten e Trunks a alinharem postura, ângulos e nível de Ki.',
    objectiveText: 'Sincronizar o ritmo da Dança da Fusão junto a Trunks e Goten.',
    locationLabel: 'Clareira de Treinamento — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 38,
    activityType: 'goten_trunks_sync',
    sceneBeats: [
      PC('Se errarem um milímetro no ângulo dos dedos, a fusão sairá completamente errada!', 'serio'),
      F('Prestem atenção na batida do ritmo: esquerda, direita, arco... Fuuuu-são!', 'focado'),
    ],
  },
  46: {
    title: 'O Segredo da Forma Base de Felipe Nagatu',
    arcLabel: 'Arco 4 · Felipe na Vanguarda',
    summary: 'Enquanto os garotos treinam, Felipe retorna à linha de frente e surpreende os guerreiros lutando de igual para igual com Boo em forma base.',
    objectiveText: 'Enfrentar Majin Boo com domínio técnico em forma base.',
    locationLabel: 'Zona de Batalha Central — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 39,
    sceneBeats: [
      F('Até agora eu contive meus movimentos... Mas não vou deixar Majin Boo destruir mais nenhuma cidade!', 'determinado'),
      BOO('Ei! Você ficou ainda mais rápido que antes!', 'surpreso'),
    ],
  },
  47: {
    title: 'Ganhar Tempo Contra Boo Sem Derrotá-lo Ainda',
    arcLabel: 'Arco 4 · Felipe Segura a Frente',
    summary: 'Felipe libera sua reserva oculta para conter Boo e comprar minutos vitais para a fusão, sabendo que a batalha de Gotenks ainda precisa acontecer.',
    objectiveText: 'Sustentar a linha de frente contra Majin Boo em 3 estágios por tempo limitado.',
    locationLabel: 'Zona de Batalha — Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 40,
    sceneBeats: [
      GK('Mande bem, Felipe! Ganhe só mais alguns minutos para o Goten e o Trunks!', 'serio'),
      F('Não vou cair enquanto meus amigos precisarem de tempo!', 'determinado'),
    ],
  },
  48: {
    title: 'Despertar na Casa dos Son & Recuperação',
    arcLabel: 'Arco 4 · Recuperação',
    summary: 'Após conter Boo temporariamente, Felipe desperta exausto na Casa dos Son, cercado por Chi-Chi, Gohan e Goten antes de retomar o treino.',
    objectiveText: 'Completar a recuperação e o treino leve no quintal com Gohan.',
    locationLabel: 'Casa da Família Son — Monte Paozu',
    regionId: 'area_residencial',
    interiorId: 'res_casa1',
    linkedChapterNumber: 41,
    sceneBeats: [
      CC('Você se esforçou demais outra vez, Felipe! Coma direito antes de pensar em lutar!', 'ferido'),
      F('Estou bem, tia Chi-Chi... Logo estarei pronto para voltar ao treino.', 'alegre'),
    ],
  },
  49: {
    title: 'Ritmo & Equilíbrio: Os Deslizes da Fusão',
    arcLabel: 'Arco 4 · Treino da Fusão',
    summary: 'Goten e Trunks testam a Dança da Fusão em sequência e acabam gerando versões cômicas antes de ajustarem a respiração perfeita.',
    objectiveText: 'Corrigir os ângulos de fusão na clareira com Goten e Trunks.',
    locationLabel: 'Clareira de Treinamento — Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 42,
    activityType: 'goten_trunks_sync',
    sceneBeats: [
      PC('Vocês esticaram o dedo no final de novo! Vamos tentar outra vez em 30 minutos!', 'serio'),
      GT('Desculpa, senhor Piccolo! Na próxima vai dar certo!', 'ferido'),
    ],
  },
  50: {
    title: 'O Nascimento de Gotenks!',
    arcLabel: 'Arco 4 · Fusão Perfeita',
    summary: 'Finalmente os dois meninos alinham perfeitamente Ki e passos, dando origem ao confiante guerreiro fusionado Gotenks!',
    objectiveText: 'Testar o ritmo explosivo de Gotenks na clareira.',
    locationLabel: 'Vale Monte Paozu',
    regionId: 'area_residencial',
    linkedChapterNumber: 43,
    sceneBeats: [
      TR('Haha! Eu não sou nem Goten nem Trunks — eu sou o poderoso Gotenks!', 'confiante'),
      F('Funcionou de verdade! O Ki deles se multiplicou em um nível absurdo!', 'surpreso'),
    ],
  },
  51: {
    title: 'Gotenks Contra Majin Boo: Impulsividade em Combate',
    arcLabel: 'Arco 4 · Gotenks em Ação',
    summary: 'Gotenks voa impulsivamente para enfrentar Majin Boo antes da hora e descobre que técnica sozinha exige cautela contra um monstro imprevisível.',
    objectiveText: 'Dar suporte a Gotenks contra o ataque de Majin Boo.',
    locationLabel: 'Céus das Terras Devastadas',
    regionId: 'terras_babidi',
    linkedChapterNumber: 44,
    sceneBeats: [
      PC('Eu avisei para não ir sozinho, seu teimoso! Felipe, dê cobertura para ele recuar!', 'serio'),
      F('Estou logo atrás dele! Aguente firme, Gotenks!', 'determinado'),
    ],
  },
  52: {
    title: 'A Fissura Maligna: Surge Super Boo!',
    arcLabel: 'Arco 4 · Super Boo',
    summary: 'A maldade pura dentro de Majin Boo assume forma própria, devora sua outra metade e origina o temível e calculista Super Boo.',
    objectiveText: 'Resistir à onda de choque do nascimento de Super Boo.',
    locationLabel: 'Terras Devastadas de Babidi',
    regionId: 'terras_babidi',
    linkedChapterNumber: 45,
    sceneBeats: [
      KH('O Ki dele mudou completamente... Não há mais ingenuidade ali — só crueldade fria!', 'surpreso'),
      F('Esse novo Boo é muito mais perigoso... Precisamos da Sala do Tempo agora!', 'serio'),
    ],
  },
  53: {
    title: 'Dentro da Sala do Espírito e do Tempo',
    arcLabel: 'Arco 4 · Sala do Tempo',
    summary: 'Um ano inteiro dentro da dimensão branca equivale a um dia fora. Felipe treina lado a lado com Goten e Trunks sob gravidade ampliada.',
    objectiveText: 'Completar o treinamento intensivo de 1v2 na Sala do Tempo.',
    locationLabel: 'Sala do Espírito e do Tempo',
    regionId: 'sala_do_tempo',
    linkedChapterNumber: 46,
    sceneBeats: [
      F('Aqui dentro cada hora conta! Goten, Trunks — sincronizem o avanço comigo!', 'determinado'),
      GT('O ar é pesado, mas a gente já está ficando muito mais rápido!', 'alegre'),
    ],
  },
  54: {
    title: 'Super Boo Invade a Dimensão Branca',
    arcLabel: 'Arco 4 · Sala do Tempo',
    summary: 'Impaciente para lutar, Super Boo segue Piccolo até a Sala do Tempo e o combate ameaça selar a saída dimensional para sempre.',
    objectiveText: 'Enfrentar Super Boo dentro da Sala do Espírito e do Tempo.',
    locationLabel: 'Sala do Espírito e do Tempo',
    regionId: 'sala_do_tempo',
    linkedChapterNumber: 47,
    battleConfig: {
      enemyId: 'super_boo',
      enemyName: 'Super Boo (Invasão Branca)',
      enemyLevel: 28,
      difficulty: 'dificil',
      arenaRegion: 'sala_do_tempo',
      allyIds: ['gotenks'],
      teamFormatLabel: '2v1',
    },
    xpReward: 500,
    zeniReward: 560,
    unlockFlag: 's1_ep54_done',
    sceneBeats: [
      BOO('Se vocês não descerem para lutar, Boo destrói todos lá fora antes!', 'confiante'),
      F('Você não vai passar por nós dois, Super Boo!', 'determinado'),
    ],
  },
  55: {
    title: 'Ruptura Dimensional: Despertar do Super Saiyajin 3!',
    arcLabel: 'Arco 4 · SSJ3 de Felipe',
    summary: 'Para escapar da dimensão fechada após Piccolo destruir a porta, Gotenks e Felipe elevam o Ki ao limite e despertam o Super Saiyajin 3!',
    objectiveText: 'Despertar o Super Saiyajin 3 (SSJ3) contra Super Boo.',
    locationLabel: 'Sala do Espírito e do Tempo',
    regionId: 'sala_do_tempo',
    linkedChapterNumber: 47,
    battleConfig: {
      enemyId: 'super_boo',
      enemyName: 'Super Boo (Ruptura Dimensional)',
      enemyLevel: 30,
      difficulty: 'chefe',
      arenaRegion: 'sala_do_tempo',
      allyIds: ['gotenks'],
      teamFormatLabel: '2v1',
    },
    xpReward: 560,
    zeniReward: 620,
    unlockFlag: 's1_ep55_done',
    unlockHint: 'Desbloqueia Super Saiyajin 3 (SSJ3)',
    sceneBeats: [
      F('Os cabelos estão crescendo... A pressão está rasgando a própria dimensão! Este é o Super Saiyajin 3!', 'determinado'),
      NAR('Um grito sísmico rompe o espaço branco da Sala do Tempo e abre um portal de volta à Terra!'),
    ],
  },
  56: {
    title: 'O Retorno do Poder Místico de Gohan',
    arcLabel: 'Arco 4 · Gohan Místico',
    summary: 'Após o ritual completo do Velho Kaiohshin no Planeta Sagrado, Gohan retorna à Terra com poder liberado muito além de Super Boo.',
    objectiveText: 'Unir forças ao Gohan Místico contra Super Boo.',
    locationLabel: 'Vale Rochoso — Montanhas',
    regionId: 'montanhas',
    linkedChapterNumber: 48,
    sceneBeats: [
      GH('Você segurou as pontas tempo suficiente, Felipe. Agora deixa comigo.', 'serio'),
      F('Esse Ki calmo e absoluto... Você está em outro patamar, Gohan!', 'surpreso'),
    ],
  },

  // === ARCO 5: CONTROLE SAIYAJIN, POTARA & INTERIOR DE BOO (57..75) ===
  57: {
    title: 'A Armadilha das Absorções de Super Boo',
    arcLabel: 'Arco 5 · Super Boo',
    summary: 'Super Boo usa inteligência tática para absorver Gotenks e Piccolo, virando o jogo em segundos e colocando todos em alerta máximo.',
    objectiveText: 'Sobreviver e proteger o grupo contra Super Boo (Gotenks Absorvido).',
    locationLabel: 'Montanhas Devastadas',
    regionId: 'montanhas',
    linkedChapterNumber: 49,
    sceneBeats: [
      GH('Cuidado! Ele herdou as técnicas e a mente do Piccolo e dos meninos!', 'surpreso'),
      F('Não deixe a guarda aberta — vamos recuar e buscar uma saída!', 'serio'),
    ],
  },
  58: {
    title: 'A Volta de Vegeta & Os Brincos Potara',
    arcLabel: 'Arco 5 · Retorno de Vegeta',
    summary: 'Goku retorna com os brincos sagrados Potara e convence Vegeta — que recebeu 24 horas para lutar — a defender a Terra lado a lado.',
    objectiveText: 'Proteger a retaguarda enquanto Goku e Vegeta preparam os Potara.',
    locationLabel: 'Montanhas Rochosas',
    regionId: 'montanhas',
    linkedChapterNumber: 50,
    sceneBeats: [
      GK('Vegeta! Se colocarmos os brincos Potara, criaremos uma fusão definitiva para salvar nossos filhos!', 'determinado'),
      VG('Tsc... Só farei isso porque aquele monstro ousou absorver o Trunks!', 'serio'),
    ],
  },
  59: {
    title: 'Vegetto Supremo Entra em Cena',
    arcLabel: 'Arco 5 · Fusão Potara',
    summary: 'Da união Potara nasce Vegetto! Com confiança absoluta, ele domina Super Boo (Gohan Absorvido) para forçar a absorção e entrar em seu corpo.',
    objectiveText: 'Lutar ao lado da lenda Potara contra Super Boo.',
    locationLabel: 'Planície Destruída — Montanhas',
    regionId: 'montanhas',
    linkedChapterNumber: 51,
    sceneBeats: [
      VG('Pode me chamar de Vegetto! Vamos testar até onde vai essa sua regeneração!', 'confiante'),
      F('Nem Super Boo com o Gohan absorvido consegue tocar no Vegetto!', 'surpreso'),
    ],
  },
  60: {
    title: 'O Poder Que Felipe Não Consegue Controlar',
    arcLabel: 'Arco 5 · Treino Crítico de Energia',
    summary: 'Com tanta energia acumulada pelas transformações recentes, Felipe enfrenta instabilidades no fluxo de Ki e recebe supervisão dura de Vegeta nas montanhas.',
    objectiveText: 'Estabilizar o pico de aura Saiyajin e vencer o teste de controle com Vegeta.',
    locationLabel: 'Platô de Treinamento — Montanhas',
    regionId: 'montanhas',
    linkedSpecialMissionId: 'mission_poder_descontrolado',
    activityType: 'power_suppression',
    sceneBeats: [
      VG('Se você não dominar a saída do seu próprio Ki agora, vai se destruir antes da luta final!', 'serio'),
      F('Eu entendi, Vegeta... Não vou deixar essa energia escapar do meu controle!', 'focado'),
    ],
  },
  61: {
    title: 'Infiltração Orgânica: O Interior de Boo',
    arcLabel: 'Arco 5 · Interior de Boo',
    summary: 'Ao desativar o escudo lá dentro, a fusão Potara se desfaz e Goku, Vegeta e Felipe exploram as câmaras orgânicas para libertar os aliados.',
    objectiveText: 'Resgatar Gohan, Piccolo, Goten e Trunks das câmaras internas de Boo.',
    locationLabel: 'Câmaras Orgânicas — Interior de Boo',
    regionId: 'interior_boo',
    linkedChapterNumber: 53,
    sceneBeats: [
      GK('Olhem ali em cima! Os casulos com o Gohan, o Piccolo e os garotos!', 'alegre'),
      F('Cortem rápido — sinto o corpo do Boo reagindo à nossa presença!', 'focado'),
    ],
  },
  62: {
    title: 'O Retorno à Forma Original: Kid Boo Desperta',
    arcLabel: 'Arco 5 · Kid Boo',
    summary: 'Com todos libertados e o Majin Boo gordo arrancado, Super Boo regride à sua forma original pura e caótica: Kid Boo, que explode a Terra!',
    objectiveText: 'Sobreviver à fuga instantânea para o Planeta dos Senhores Kaioh.',
    locationLabel: 'Céu em Colapso / Planeta Kaioh',
    regionId: 'planeta_kaioh',
    linkedChapterNumber: 54,
    sceneBeats: [
      KH('Segurem em mim! Ele não vai hesitar — vai destruir o planeta inteiro!', 'surpreso'),
      F('A Terra...!! Vamos derrotar esse monstro aqui no Planeta dos Kaioh!', 'ferido'),
    ],
  },
  63: {
    title: 'Batalha no Mundo Sagrado dos Kaioh',
    arcLabel: 'Arco 5 · Planeta dos Kaioh',
    summary: 'Kid Boo usa o Teleporte para chegar ao Planeta Sagrado; Felipe e Goku defendem o solo divino enquanto as Esferas de Namekusei são preparadas.',
    objectiveText: 'Conter a fúria inicial de Kid Boo no Planeta dos Kaioh.',
    locationLabel: 'Solo Sagrado — Planeta dos Kaioh',
    regionId: 'planeta_kaioh',
    linkedChapterNumber: 55,
    sceneBeats: [
      BOO('Hihihi! Gyaaaah!!', 'alegre'),
      F('Ele nem dialoga — é pura destruição instintiva! Fiquem atentos!', 'determinado'),
    ],
  },
  64: {
    title: 'Goku SSJ3 Sustenta a Linha de Frente',
    arcLabel: 'Arco 5 · Planeta dos Kaioh',
    summary: 'Goku luta em Super Saiyajin 3 para vaporizar Kid Boo, mas descobre que o desgaste em um corpo vivo impede o acúmulo total de energia.',
    objectiveText: 'Cobrir Goku SSJ3 contra as investidas implacáveis de Kid Boo.',
    locationLabel: 'Planeta dos Senhores Kaioh',
    regionId: 'planeta_kaioh',
    linkedChapterNumber: 56,
    sceneBeats: [
      GK('Preciso de um minuto inteiro acumulando Ki para acabar com ele de vez!', 'ferido'),
      F('Pode começar a concentrar, Goku — nós não vamos deixar ele chegar perto!', 'determinado'),
    ],
  },
  65: {
    title: 'O Orgulho de Vegeta Aguenta Sem Cair',
    arcLabel: 'Arco 5 · Planeta dos Kaioh',
    summary: 'Mesmo em desvantagem extrema, Vegeta se levanta repetidas vezes para segurar Kid Boo e revela o plano definitivo: a Genki Dama da Terra!',
    objectiveText: 'Resistir ao lado de Vegeta até o pedido de ajuda à Terra.',
    locationLabel: 'Cratera Sagrada — Planeta dos Kaioh',
    regionId: 'planeta_kaioh',
    linkedChapterNumber: 57,
    sceneBeats: [
      VG('Escute, Kakaroto! Peça às Esferas de Namekusei que restaurem a Terra e todos os habitantes!', 'determinado'),
      F('Uma Genki Dama com a energia da humanidade inteira... É a nossa vitória!', 'alegre'),
    ],
  },
  66: {
    title: 'Mãos Para o Céu: Reunindo a Energia da Terra',
    arcLabel: 'Arco 5 · Super Genki Dama',
    summary: 'Com a voz de Mr. Satan convencendo a população restaurada, cada região da Terra envia energia luminosa para a esfera no Planeta dos Kaioh.',
    objectiveText: 'Reunir energia suficiente no minigame da Genki Dama mantendo Kid Boo distante.',
    locationLabel: 'Planeta dos Kaioh · Conexão com a Terra',
    regionId: 'planeta_kaioh',
    linkedChapterNumber: 58,
    activityType: 'genki_dama_gather',
    sceneBeats: [
      NAR('Na Escola Estrela Laranja, em Cidade Satã e no Vale Monte Paozu, Gohan, Videl, Goten e todos erguem os braços para o céu!'),
      F('Sentiu isso, Goku?! A Terra inteira está respondendo ao chamado!', 'alegre'),
    ],
  },
  67: {
    title: 'A Super Genki Dama Está Pronta!',
    arcLabel: 'Arco 5 · Super Genki Dama',
    summary: 'A esfera colossal brilha acima do Planeta dos Kaioh, mas Goku está sem forças para empurrá-la até o último desejo do dragão restaurar seu vigor.',
    objectiveText: 'Segurar o ataque desesperado de Kid Boo antes do lançamento final.',
    locationLabel: 'Planeta dos Senhores Kaioh',
    regionId: 'planeta_kaioh',
    linkedChapterNumber: 59,
    sceneBeats: [
      GK('Vamos empurrar com tudo!! Obrigado por confiarem na gente!', 'determinado'),
      F('Segura firme na retaguarda — ninguém toca nessa esfera!', 'determinado'),
    ],
  },
  68: {
    title: 'Divino Cósmico: A Derrota de Kid Boo',
    arcLabel: 'Arco 5 · Clímax Supremo',
    summary: 'Em sintonia serena com a esperança da Terra, Felipe alcança sua forma exclusiva Divino Cósmico e ajuda Goku a desintegrar Kid Boo de uma vez!',
    objectiveText: 'Vencer o clímax final contra Kid Boo no Planeta dos Kaioh.',
    locationLabel: 'Planeta dos Senhores Kaioh',
    regionId: 'planeta_kaioh',
    linkedChapterNumber: 60,
    unlockHint: 'Desbloqueia a forma suprema Divino Cósmico',
    sceneBeats: [
      F('Aura violeta-prateada... Calma absoluta e poder infinito — Divino Cósmico!!', 'determinado'),
      GK('Adeus, Majin Boo! Volte algum dia como uma boa pessoa pra gente lutar de novo!', 'alegre'),
    ],
  },
  69: {
    title: 'Paz Restaurada & Encontro com Uub',
    arcLabel: 'Arco 5 · Epílogo da Saga Boo',
    summary: 'Dez anos de paz consolidam a vida na Terra; em um novo torneio, Goku encontra Uub enquanto Felipe celebra o vínculo com a Família Son e Videl.',
    objectiveText: 'Celebrar o epílogo da campanha principal e encerrar a jornada em paz.',
    locationLabel: 'Arena do Torneio Mundial (Anos Depois)',
    regionId: 'arena_torneio',
    linkedChapterNumber: 61,
    sceneBeats: [
      GK('Cuide de todo mundo por aqui, Felipe — esse garoto Uub vai ficar incrível!', 'alegre'),
      F('Pode deixar, Goku! A Terra sempre terá quem a proteja com orgulho.', 'confiante'),
    ],
  },
  70: {
    title: 'Ecos da Temporada 1: Memórias de Nagatu',
    arcLabel: 'Arco 5 · Retrospectiva & Treino',
    summary: 'Relembrando desde a cápsula quebrada até o pacto na Escola Estrela Laranja, Felipe revisita seu estilo de luta original para guiar os mais novos.',
    objectiveText: 'Treinar contenção avançada de energia nas montanhas.',
    locationLabel: 'Pico da Meditação — Montanhas',
    regionId: 'montanhas',
    activityType: 'power_suppression',
    sceneBeats: [
      F('Antes de guiar Goten e Trunks no próximo desafio, preciso revisar cada base da minha aura.', 'serio'),
      GH('Você evoluiu de um garoto misterioso para um dos pilares dos Guerreiros Z, Felipe.', 'alegre'),
    ],
  },
  71: {
    title: 'Gravidade Dobrada: Preparando Goten e Trunks',
    arcLabel: 'Arco 5 · Treino de Elite',
    summary: 'Antes do desafio final da 1ª Temporada, Felipe organiza circuitos de velocidade e defesa para testar a maturidade de Goten e Trunks.',
    objectiveText: 'Praticar corrida e reflexos de alta velocidade com os jovens Saiyajins.',
    locationLabel: 'Ginásio & Montanhas',
    regionId: 'montanhas',
    activityType: 'pe_run',
    sceneBeats: [
      TR('Sem fusão desta vez, hein? Vamos mostrar o que fazemos separados também!', 'confiante'),
      F('É exatamente essa confiança que eu quero ver em combate real!', 'alegre'),
    ],
  },
  72: {
    title: 'Treinamento de Goten e Trunks na Sala do Tempo',
    arcLabel: 'Arco 5 · Sala do Tempo',
    summary: 'Felipe coordena exercícios de força, equilíbrio e combate simultâneo 1v2 com Goten e Trunks na Sala do Espírito e do Tempo.',
    objectiveText: 'Concluir a missão especial de treinamento conjunto 1v2 com Goten e Trunks.',
    locationLabel: 'Sala do Espírito e do Tempo',
    regionId: 'sala_do_tempo',
    linkedSpecialMissionId: 'mission_treino_goten_trunks',
    activityType: 'goten_trunks_sync',
    sceneBeats: [
      GT('Um, dois, três... Estamos atacando exatamente no mesmo segundo agora, Felipe!', 'alegre'),
      F('Muito bom! Continuem mantendo a pressão sem abrir a guarda!', 'determinado'),
    ],
  },
  73: {
    title: 'Conversa Sob as Estrelas no Monte Paozu',
    arcLabel: 'Arco 5 · Laços na Terra',
    summary: 'Uma noite tranquila na Casa dos Son onde Videl, Gohan, Goten e Chi-Chi relembram as confusões na Escola Estrela Laranja.',
    objectiveText: 'Completar a revisão escolar descontraída com Gohan e Videl na Casa Son.',
    locationLabel: 'Varanda da Casa dos Son — Monte Paozu',
    regionId: 'area_residencial',
    interiorId: 'res_casa1',
    activityType: 'class_quiz',
    xpReward: 420,
    zeniReward: 460,
    unlockFlag: 's1_ep73_done',
    sceneBeats: [
      VD('Ainda não acredito em quantas desculpas vocês dois inventaram na aula de matemática.', 'alegre'),
      F('Tudo para proteger vocês e manter a vida na escola tranquila... e valeu cada segundo.', 'alegre'),
    ],
  },
  74: {
    title: 'O Desafio Formal de Rokan nos Bastidores',
    arcLabel: 'Arco 6 · Clímax da 1ª Temporada',
    summary: 'Preparando o confronto clássico da 1ª Temporada, Rokan provoca Felipe sobre o verdadeiro orgulho Saiyajin antes da subida ao tatame.',
    objectiveText: 'Encarar Rokan nos bastidores antes do confronto do Episódio 76.',
    locationLabel: 'Corredor da Arena Mundial',
    regionId: 'arena_torneio',
    interiorId: 'trn_arch1',
    battleConfig: {
      enemyId: 'rokan',
      enemyName: 'Rokan (Aquecimento nos Bastidores)',
      enemyLevel: 16,
      difficulty: 'normal',
      arenaRegion: 'arena_torneio',
      combatObjective: 'survive_time',
      objectiveTargetSec: 25,
      objectiveLabel: 'Segurar as provocações de Rokan por 25s',
    },
    xpReward: 480,
    zeniReward: 540,
    unlockFlag: 's1_ep74_done',
    sceneBeats: [
      RK('Todo mundo elogia esse tal novato... Vamos ver se você sobrevive ao meu poder total no ringue!', 'confiante'),
      F('Não preciso provocar ninguém. Vamos resolver tudo no tatame.', 'serio'),
    ],
  },
  75: {
    title: 'Silêncio Antes da Tempestade Dourada',
    arcLabel: 'Arco 6 · Clímax da 1ª Temporada',
    summary: 'Nas arquibancadas, Videl, Gohan e Goten aguardam a entrada de Felipe enquanto o guerreiro concentra o último treino de respiração.',
    objectiveText: 'Alinhar o fluxo de Ki antes do duelo decisivo contra Rokan.',
    locationLabel: 'Arena do Torneio Mundial',
    regionId: 'arena_torneio',
    activityType: 'power_suppression',
    sceneBeats: [
      GH('Confiamos em você, Felipe. Lute com tudo o que construiu aqui na Terra!', 'determinado'),
      F('Está na hora de parar de esconder quem eu realmente sou.', 'determinado'),
    ],
  },

  // === RETA FINAL DA 1ª TEMPORADA (76..80) ===
  76: {
    title: 'O Despertar do Super Saiyajin de Felipe',
    arcLabel: 'Arco 6 · Reta Final da 1ª Temporada',
    summary: 'Evento canônico unificado ao Cap. 27! Sob pressão máxima contra Rokan, Felipe rompe seu limite emocional e desperta a aura dourada do Super Saiyajin!',
    objectiveText: 'Derrotar Rokan e consolidar o despertar canônico do Super Saiyajin.',
    locationLabel: 'Ringue Central — Arena do Torneio',
    regionId: 'arena_torneio',
    linkedChapterNumber: 27,
    linkedSpecialMissionId: 'mission_ep76_despertar_ssj',
    unlockHint: 'Desbloqueia Super Saiyajin (SSJ · Evento Canônico Unificado com Cap. 27)',
    sceneBeats: [
      RK('Esse é o máximo de um garoto protegido pela Família Son?! Patético!', 'confiante'),
      F('Cale a boca, Rokan!! Minha fúria agora tem um propósito — Super Saiyajin!!', 'determinado'),
      VD('Os cabelos dele ficaram dourados... Felipe finalmente mostrou quem ele é!', 'surpreso'),
    ],
  },
  77: {
    title: 'Estabilizando a Aura Dourada',
    arcLabel: 'Arco 6 · Reta Final da 1ª Temporada',
    summary: 'Após despertar o Super Saiyajin no Episódio 76, Felipe treina com Gohan e Vegeta para eliminar o desperdício de energia da transformação.',
    objectiveText: 'Praticar contenção de aura na forma Super Saiyajin.',
    locationLabel: 'Montanhas Rochosas',
    regionId: 'montanhas',
    activityType: 'power_suppression',
    sceneBeats: [
      VG('Despertar o Super Saiyajin é só o primeiro degrau. Agora aprenda a manter essa aura sem ofegar!', 'serio'),
      F('Entendido! Cada gota de Ki dourado vai responder ao meu controle!', 'focado'),
    ],
  },
  78: {
    title: 'Sincronia da Nova Geração',
    arcLabel: 'Arco 6 · Reta Final da 1ª Temporada',
    summary: 'Goten e Trunks intensificam os treinos de velocidade e reflexo com o apoio direto de Felipe e Piccolo.',
    objectiveText: 'Treinar coordenação em dupla com Goten e Trunks.',
    locationLabel: 'Clareira de Treinamento — Monte Paozu',
    regionId: 'area_residencial',
    activityType: 'goten_trunks_sync',
    sceneBeats: [
      GT('Felipe! Agora que você virou Super Saiyajin também, vamos treinar juntos todo dia!', 'alegre'),
      TR('E ninguém na Terra vai conseguir parar nós três!', 'confiante'),
    ],
  },
  79: {
    title: 'Portões da Sala do Espírito e do Tempo',
    arcLabel: 'Arco 6 · Reta Final da 1ª Temporada',
    summary: 'No Templo Sagrado, os guerreiros encerram os preparativos táticos antes da entrada definitiva na dimensão de treino acelerado.',
    objectiveText: 'Passar no teste tático final de Piccolo diante dos portões.',
    locationLabel: 'Portal da Sala do Tempo',
    regionId: 'sala_do_tempo',
    battleConfig: {
      enemyId: 'piccolo',
      enemyName: 'Piccolo (Teste dos Portões)',
      enemyLevel: 26,
      difficulty: 'dificil',
      arenaRegion: 'sala_do_tempo',
    },
    xpReward: 560,
    zeniReward: 620,
    unlockFlag: 's1_ep79_done',
    sceneBeats: [
      PC('Um passo além dessa porta muda tudo. Estejam prontos para um ano de treino sem folga.', 'serio'),
      F('Estamos prontos, Piccolo. Tudo o que vivemos até aqui nos preparou para isto.', 'determinado'),
    ],
  },
  80: {
    title: 'Encerramento da 1ª Temporada — Rumo à Sala do Tempo',
    arcLabel: 'Arco 6 · Encerramento da 1ª Temporada',
    summary: 'Encerramento oficial da 1ª Temporada da fanfic: Goten, Trunks e Felipe concluem o teste final e cruzam os portões rumo aos novos desafios!',
    objectiveText: 'Vencer o teste final da 1ª Temporada contra Goten e Trunks.',
    locationLabel: 'Sala do Espírito e do Tempo',
    regionId: 'sala_do_tempo',
    linkedSpecialMissionId: 'mission_ep80_encerramento_s1',
    activityType: 'goten_trunks_sync',
    unlockHint: 'Encerramento oficial da 1ª Temporada (Ep. 80)',
    sceneBeats: [
      GT('A primeira grande etapa acabou, mas nossa jornada ainda vai longe!', 'alegre'),
      TR('Na próxima temporada vamos mostrar do que a nova geração é capaz!', 'confiante'),
      F('Até lá... vamos continuar superando cada limite juntos! Rumo à Sala do Tempo!', 'determinado'),
    ],
  },
};

export const SEASON1_EPISODES: Season1EpisodeEntry[] = Array.from({ length: 80 }, (_, idx) => {
  const ep = idx + 1;
  const script = SEASON1_SCRIPTS[ep];
  return {
    episode: ep,
    id: `s1_ep_${ep}`,
    title: script.title,
    arcLabel: script.arcLabel,
    summary: script.summary,
    objectiveText: script.objectiveText,
    locationLabel: script.locationLabel,
    regionId: script.regionId,
    interiorId: script.interiorId,
    linkedChapterNumber: script.linkedChapterNumber,
    linkedSpecialMissionId: script.linkedSpecialMissionId,
    activityType: script.activityType,
    activityTitle: script.activityTitle,
    battleConfig: script.battleConfig,
    xpReward: script.xpReward,
    zeniReward: script.zeniReward,
    unlockFlag: script.unlockFlag,
    unlockHint: script.unlockHint,
    sceneBeats: script.sceneBeats,
  };
});

export function buildSeason1EpisodeDialogue(ep: Season1EpisodeEntry): DialogueSequence {
  const lines: DialogueLine[] = ep.sceneBeats.map((b) => ({
    speakerId: b.speakerId,
    speakerName: b.speakerName,
    expression: b.expression,
    text: b.text,
    narration: b.narration,
    portraitSide: b.portraitSide,
  }));

  return {
    id: `s1_cutscene_${ep.episode}`,
    title: `T1 Ep. ${ep.episode} · ${ep.title}`,
    isCutscene: true,
    sceneTag: ep.arcLabel.toUpperCase(),
    mood:
      ep.episode === 76 || ep.episode === 40 || ep.episode === 55 || ep.episode === 68
        ? 'epico'
        : ep.episode >= 31 && ep.episode <= 43
        ? 'tenso'
        : ep.episode >= 45 && ep.episode <= 50
        ? 'fusao'
        : 'sereno',
    nextLocationHint: ep.locationLabel,
    lines,
  };
}
