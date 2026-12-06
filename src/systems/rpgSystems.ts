import {
  AchievementDef,
  Attributes,
  BestiaryEntryDef,
  CombatTipGuideItem,
  MemoryFragmentDef,
  PlayerProgress,
  SkillNodeDef,
  TimeOfDayPhase,
  WorldNewsItem,
} from '../types/game';

export const TIME_OF_DAY_ORDER: TimeOfDayPhase[] = ['manha', 'tarde', 'entardecer', 'noite'];

export const TIME_OF_DAY_META: Record<
  TimeOfDayPhase,
  { label: string; shortLabel: string; ambientHint: string }
> = {
  manha: {
    label: 'Manhã Clara',
    shortLabel: 'Manhã',
    ambientHint: 'Luz matinal fresca e aulas na Escola Estrela Laranja.',
  },
  tarde: {
    label: 'Tarde Ensolarada',
    shortLabel: 'Tarde',
    ambientHint: 'Treinos ao ar livre no Vale Monte Paozu e na cidade.',
  },
  entardecer: {
    label: 'Entardecer Dourado',
    shortLabel: 'Entardecer',
    ambientHint: 'Sombras longas e picos de Ki nas montanhas.',
  },
  noite: {
    label: 'Noite Estrelada',
    shortLabel: 'Noite',
    ambientHint: 'Treinos secretos de Ki e memórias antigas de Felipe.',
  },
};

export function advanceWorldClock(
  worldDay: number,
  timeOfDay: TimeOfDayPhase,
  steps = 1
): { worldDay: number; timeOfDay: TimeOfDayPhase } {
  const idx = TIME_OF_DAY_ORDER.indexOf(timeOfDay);
  const safeIdx = idx >= 0 ? idx : 0;
  const total = safeIdx + steps;
  const nextDay = worldDay + Math.floor(total / TIME_OF_DAY_ORDER.length);
  const nextPhase = TIME_OF_DAY_ORDER[total % TIME_OF_DAY_ORDER.length];
  return { worldDay: Math.max(1, nextDay), timeOfDay: nextPhase };
}

export const SKILL_TREE: SkillNodeDef[] = [
  // Branch 1: Combate Saiyajin
  {
    id: 'sk_saiyan_punho',
    branch: 'saiyajin',
    name: 'Punho do Prodígio',
    description: 'Aumenta a firmeza dos golpes corpo a corpo e o ritmo dos combos de Felipe.',
    costPoints: 1,
    requiredLevel: 1,
    tier: 1,
    treePos: { x: 108, y: 98 },
    bonusLabel: '+5 Força · +8% Dano em Combos',
    statBonus: { forca: 5 },
    combatBonuses: { comboDamageMult: 0.08 },
  },
  {
    id: 'sk_saiyan_furia',
    branch: 'saiyajin',
    name: 'Pressão de Impacto',
    description: 'Fortalece finalizadores e quebra-guardas em lutas de alto nível.',
    costPoints: 1,
    requiredLevel: 4,
    prerequisiteId: 'sk_saiyan_punho',
    tier: 2,
    treePos: { x: 342, y: 98 },
    bonusLabel: '+8 Força · +10% Dano em Combos',
    statBonus: { forca: 8 },
    combatBonuses: { comboDamageMult: 0.1 },
  },
  {
    id: 'sk_saiyan_zenkai',
    branch: 'saiyajin',
    name: 'Instinto Zenkai',
    description: 'Desperta a adaptação Saiyajin em batalhas contra guerreiros lendários.',
    costPoints: 2,
    requiredLevel: 8,
    prerequisiteId: 'sk_saiyan_furia',
    tier: 3,
    treePos: { x: 578, y: 52 },
    bonusLabel: '+12 Força · +8 Resistência · +12% Dano',
    statBonus: { forca: 12, resistencia: 8 },
    combatBonuses: { comboDamageMult: 0.12 },
  },
  {
    id: 'sk_tech_galick_gun',
    branch: 'saiyajin',
    name: 'Canhão Galick',
    description: 'Domina o feixe violeta de alta penetração da realeza Saiyajin para romper guardas à distância.',
    costPoints: 2,
    requiredLevel: 6,
    prerequisiteId: 'sk_saiyan_furia',
    unlockTechniqueId: 'galick_gun',
    tier: 3,
    treePos: { x: 578, y: 142 },
    bonusLabel: 'Técnica: Canhão Galick · +5 Força',
    statBonus: { forca: 5 },
  },
  {
    id: 'sk_tech_explosao_saiyajin',
    branch: 'saiyajin',
    name: 'Explosão do Orgulho',
    description: 'Converte toda a fúria do Zenkai em uma onda expansiva devastadora ao redor de Felipe.',
    costPoints: 2,
    requiredLevel: 10,
    prerequisiteId: 'sk_saiyan_zenkai',
    unlockTechniqueId: 'explosao_saiyajin',
    tier: 4,
    treePos: { x: 812, y: 52 },
    bonusLabel: 'Técnica Ultimate: Explosão do Orgulho · +6 Força',
    statBonus: { forca: 6 },
    combatBonuses: { comboDamageMult: 0.06 },
  },

  // Branch 2: Controle de Ki
  {
    id: 'sk_ki_fluxo',
    branch: 'controle_ki',
    name: 'Fluxo Serena de Ki',
    description: 'Melhora a circulação espiritual, acelerando a recuperação passiva de Ki.',
    costPoints: 1,
    requiredLevel: 1,
    tier: 1,
    treePos: { x: 108, y: 274 },
    bonusLabel: '+5 Energia Ki · +1.8 Ki/s',
    statBonus: { energiaKi: 5 },
    combatBonuses: { kiRegenBonus: 1.8 },
  },
  {
    id: 'sk_tech_esfera_solar',
    branch: 'controle_ki',
    name: 'Esfera de Choque',
    description: 'Condensa o fluxo de Ki em uma esfera explosiva que repele e atordoa o oponente.',
    costPoints: 1,
    requiredLevel: 3,
    prerequisiteId: 'sk_ki_fluxo',
    unlockTechniqueId: 'esfera_solar',
    tier: 2,
    treePos: { x: 342, y: 228 },
    bonusLabel: 'Técnica: Esfera de Choque · +4 Energia Ki',
    statBonus: { energiaKi: 4 },
  },
  {
    id: 'sk_ki_economia',
    branch: 'controle_ki',
    name: 'Compressão de Técnica',
    description: 'Reduz o desperdício de energia ao lançar técnicas especiais e rajadas.',
    costPoints: 1,
    requiredLevel: 4,
    prerequisiteId: 'sk_ki_fluxo',
    tier: 2,
    treePos: { x: 342, y: 334 },
    bonusLabel: '+8 Energia Ki · -12% Custo de Ki',
    statBonus: { energiaKi: 8 },
    combatBonuses: { kiCostDiscount: 0.12 },
  },
  {
    id: 'sk_tech_onda_ultimate',
    branch: 'controle_ki',
    name: 'Onda Ultimate de Felipe',
    description: 'Evolui a Esfera de Choque em um feixe contínuo assinado por Felipe Nagatu.',
    costPoints: 2,
    requiredLevel: 7,
    prerequisiteId: 'sk_tech_esfera_solar',
    unlockTechniqueId: 'onda_ultimate',
    tier: 3,
    treePos: { x: 578, y: 228 },
    bonusLabel: 'Técnica: Onda Ultimate · +6 Energia Ki',
    statBonus: { energiaKi: 6 },
    combatBonuses: { kiRegenBonus: 0.8 },
  },
  {
    id: 'sk_tech_kamehameha',
    branch: 'controle_ki',
    name: 'Kamehameha',
    description: 'Aplica a compressão de energia à técnica clássica dos Guerreiros Z em um feixe devastador.',
    costPoints: 2,
    requiredLevel: 6,
    prerequisiteId: 'sk_ki_economia',
    unlockTechniqueId: 'kamehameha',
    tier: 3,
    treePos: { x: 578, y: 314 },
    bonusLabel: 'Técnica: Kamehameha · +6 Energia Ki',
    statBonus: { energiaKi: 6 },
  },
  {
    id: 'sk_ki_absoluto',
    branch: 'controle_ki',
    name: 'Domínio Espiritual',
    description: 'Amplia a reserva de energia e reduz drasticamente a fadiga de transformações.',
    costPoints: 2,
    requiredLevel: 9,
    prerequisiteId: 'sk_ki_economia',
    tier: 3,
    treePos: { x: 578, y: 400 },
    bonusLabel: '+12 Energia Ki · +3.0 Ki/s · -10% Custo',
    statBonus: { energiaKi: 12 },
    combatBonuses: { kiRegenBonus: 3.0, kiCostDiscount: 0.1 },
  },

  // Branch 3: Agilidade & Defesa
  {
    id: 'sk_agi_reflexo',
    branch: 'agilidade',
    name: 'Reflexo Felino',
    description: 'Treino de esquiva que aumenta a janela de Guarda Perfeita e velocidade.',
    costPoints: 1,
    requiredLevel: 1,
    tier: 1,
    treePos: { x: 108, y: 472 },
    bonusLabel: '+6 Velocidade · +0.08s Guarda Perfeita',
    statBonus: { velocidade: 6 },
    combatBonuses: { perfectGuardBonusSec: 0.08 },
  },
  {
    id: 'sk_agi_muralha',
    branch: 'agilidade',
    name: 'Postura Inabalável',
    description: 'Eleva a defesa natural e melhora a regeneração lenta de vitalidade.',
    costPoints: 1,
    requiredLevel: 4,
    prerequisiteId: 'sk_agi_reflexo',
    tier: 2,
    treePos: { x: 342, y: 472 },
    bonusLabel: '+8 Defesa · +6 Resistência · +0.8 HP/s',
    statBonus: { defesa: 8, resistencia: 6 },
    combatBonuses: { hpRegenBonus: 0.8 },
  },
  {
    id: 'sk_agi_sombra',
    branch: 'agilidade',
    name: 'Passo Fantasma Z',
    description: 'Aumenta o domínio de contra-ataques e deslocamentos em alta velocidade.',
    costPoints: 2,
    requiredLevel: 8,
    prerequisiteId: 'sk_agi_muralha',
    tier: 3,
    treePos: { x: 578, y: 486 },
    bonusLabel: '+10 Velocidade · +8 Defesa · +0.10s Guarda',
    statBonus: { velocidade: 10, defesa: 8 },
    combatBonuses: { perfectGuardBonusSec: 0.1 },
  },
  {
    id: 'sk_tech_super_ghost',
    branch: 'agilidade',
    name: 'Super Ataque Kamikaze',
    description: 'Converte agilidade tática em três cargas explosivas teleguiadas inspiradas em Gotenks.',
    costPoints: 2,
    requiredLevel: 7,
    prerequisiteId: 'sk_agi_muralha',
    unlockTechniqueId: 'super_ghost_kamikaze',
    tier: 3,
    treePos: { x: 578, y: 572 },
    bonusLabel: 'Técnica: Super Ataque Kamikaze · +5 Velocidade',
    statBonus: { velocidade: 5 },
  },
  {
    id: 'sk_tech_espada_espiritual',
    branch: 'agilidade',
    name: 'Espada Espiritual',
    description: 'Refina projeções táticas em uma lâmina concentrada de Ki perfurante de alcance letal.',
    costPoints: 2,
    requiredLevel: 10,
    prerequisiteId: 'sk_tech_super_ghost',
    unlockTechniqueId: 'espada_espiritual',
    tier: 4,
    treePos: { x: 812, y: 572 },
    bonusLabel: 'Técnica: Espada Espiritual · +6 Velocidade · +4 Força',
    statBonus: { velocidade: 6, forca: 4 },
  },

  // Branch 4: Herança Oculta de Felipe
  {
    id: 'sk_felipe_cauda',
    branch: 'heranca_felipe',
    name: 'Equilíbrio da Cauda',
    description: 'Transforma o segredo da cauda oculta em centro de gravidade e estabilidade.',
    costPoints: 1,
    requiredLevel: 2,
    tier: 1,
    treePos: { x: 108, y: 650 },
    bonusLabel: '+5 Defesa · +5 Velocidade · +10% Recompensas',
    statBonus: { defesa: 5, velocidade: 5 },
    combatBonuses: { rewardBonusMult: 0.1 },
  },
  {
    id: 'sk_felipe_ecos',
    branch: 'heranca_felipe',
    name: 'Ressonância Atípica',
    description: 'Harmoniza o Ki misterioso de Felipe, acelerando ganhos de combate e cura lenta.',
    costPoints: 1,
    requiredLevel: 5,
    prerequisiteId: 'sk_felipe_cauda',
    tier: 2,
    treePos: { x: 342, y: 650 },
    bonusLabel: '+7 Energia Ki · +1.0 HP/s · +12% XP/Zeni',
    statBonus: { energiaKi: 7 },
    combatBonuses: { hpRegenBonus: 1.0, rewardBonusMult: 0.12 },
  },
  {
    id: 'sk_felipe_ultimate',
    branch: 'heranca_felipe',
    name: 'Despertar de Nagatu',
    description: 'Manifesta o potencial singular de Felipe Nagatu acima dos limites comuns.',
    costPoints: 2,
    requiredLevel: 10,
    prerequisiteId: 'sk_felipe_ecos',
    requiredFlag: 'secret_revealed',
    requiredFlagLabel: 'Segredo Saiyajin Revelado',
    tier: 3,
    treePos: { x: 578, y: 658 },
    bonusLabel: '+10 Todos Atributos · +10% Dano Combo',
    statBonus: { forca: 10, velocidade: 10, defesa: 10, energiaKi: 10, resistencia: 10 },
    combatBonuses: { comboDamageMult: 0.1 },
  },
  {
    id: 'sk_tech_genki_dama',
    branch: 'heranca_felipe',
    name: 'Super Genki Dama',
    description: 'Reúne a energia da Terra e dos aliados em uma esfera colossal para erradicar o mal.',
    costPoints: 3,
    requiredLevel: 12,
    prerequisiteId: 'sk_felipe_ultimate',
    unlockTechniqueId: 'genki_dama',
    tier: 4,
    treePos: { x: 812, y: 658 },
    bonusLabel: 'Técnica Suprema: Super Genki Dama · +8 Energia Ki',
    statBonus: { energiaKi: 8, resistencia: 6 },
  },
];

export interface SkillBonusTotals {
  attributes: Attributes;
  comboDamageMult: number;
  kiRegenBonus: number;
  perfectGuardBonusSec: number;
  kiCostDiscount: number;
  hpRegenBonus: number;
  rewardBonusMult: number;
}

export function computeSkillBonuses(unlockedSkills: string[] = []): SkillBonusTotals {
  const totals: SkillBonusTotals = {
    attributes: { forca: 0, velocidade: 0, defesa: 0, energiaKi: 0, resistencia: 0 },
    comboDamageMult: 0,
    kiRegenBonus: 0,
    perfectGuardBonusSec: 0,
    kiCostDiscount: 0,
    hpRegenBonus: 0,
    rewardBonusMult: 0,
  };
  for (const id of unlockedSkills) {
    const node = SKILL_TREE.find((s) => s.id === id);
    if (!node) continue;
    if (node.statBonus) {
      totals.attributes.forca += node.statBonus.forca ?? 0;
      totals.attributes.velocidade += node.statBonus.velocidade ?? 0;
      totals.attributes.defesa += node.statBonus.defesa ?? 0;
      totals.attributes.energiaKi += node.statBonus.energiaKi ?? 0;
      totals.attributes.resistencia += node.statBonus.resistencia ?? 0;
    }
    if (node.combatBonuses) {
      totals.comboDamageMult += node.combatBonuses.comboDamageMult ?? 0;
      totals.kiRegenBonus += node.combatBonuses.kiRegenBonus ?? 0;
      totals.perfectGuardBonusSec += node.combatBonuses.perfectGuardBonusSec ?? 0;
      totals.kiCostDiscount += node.combatBonuses.kiCostDiscount ?? 0;
      totals.hpRegenBonus += node.combatBonuses.hpRegenBonus ?? 0;
      totals.rewardBonusMult += node.combatBonuses.rewardBonusMult ?? 0;
    }
  }
  totals.kiCostDiscount = Math.min(0.45, totals.kiCostDiscount);
  return totals;
}

export function getTechniqueMasteryLevel(uses: number): number {
  if (uses >= 14) return 3;
  if (uses >= 6) return 2;
  return 1;
}

export function getTechniqueMasteryModifiers(
  techniqueMastery: Record<string, { uses: number; level: number }> | undefined,
  techId: string
): { level: number; uses: number; nextTarget: number | null; damageMult: number; kiCostMult: number; cooldownMult: number } {
  const entry = techniqueMastery?.[techId];
  const uses = entry?.uses ?? 0;
  const level = getTechniqueMasteryLevel(uses);
  if (level >= 3) {
    return { level: 3, uses, nextTarget: null, damageMult: 1.24, kiCostMult: 0.78, cooldownMult: 0.82 };
  }
  if (level === 2) {
    return { level: 2, uses, nextTarget: 14, damageMult: 1.12, kiCostMult: 0.88, cooldownMult: 0.92 };
  }
  return { level: 1, uses, nextTarget: 6, damageMult: 1.0, kiCostMult: 1.0, cooldownMult: 1.0 };
}

export function recordTechniqueUsage(
  techniqueMastery: Record<string, { uses: number; level: number }> | undefined,
  counts: Record<string, number>
): {
  updated: Record<string, { uses: number; level: number }>;
  leveledUpTechIds: string[];
} {
  const next: Record<string, { uses: number; level: number }> = { ...(techniqueMastery || {}) };
  const leveledUpTechIds: string[] = [];
  for (const [techId, addUses] of Object.entries(counts)) {
    if (addUses <= 0) continue;
    const prev = next[techId] || { uses: 0, level: 1 };
    const newUses = prev.uses + addUses;
    const newLevel = getTechniqueMasteryLevel(newUses);
    if (newLevel > prev.level) {
      leveledUpTechIds.push(techId);
    }
    next[techId] = { uses: newUses, level: newLevel };
  }
  return { updated: next, leveledUpTechIds };
}

export const FELIPE_MEMORIES: MemoryFragmentDef[] = [
  {
    id: 'mem_capsula_quebrada',
    title: 'Fragmento I · A Cápsula Silenciosa',
    eraLabel: 'Infância Esquecida',
    clueText: 'Um clarão metálico no meio de montanhas frias e um painel rachado sem coordenadas.',
    revelationText:
      'Felipe lembra que despertou na Terra ainda pequeno próximo a destroços antigos — sem rastros de quem o enviou.',
    unlockHint: 'Obtida nos primeiros capítulos com a Família Son ou explorando as Montanhas.',
  },
  {
    id: 'mem_cauda_oculta',
    title: 'Fragmento II · O Peso da Cauda',
    eraLabel: 'Sobrevivência na Cidade',
    clueText: 'Passos cuidadosos em telhados à noite e o hábito de esconder a própria cauda sob o uniforme.',
    revelationText:
      'Antes da Escola Estrela Laranja, Felipe aprendeu sozinho a suprimir sua aura para nunca ser tratado como ameaça.',
    unlockHint: 'Obtida ao avançar pelo Arco 1 (Episódio 13) ou escolhas de cautela.',
  },
  {
    id: 'mem_eco_estrela',
    title: 'Fragmento III · O Ki que Não Oscila',
    eraLabel: 'Ressonância Interior',
    clueText: 'Gohan e Piccolo notam que o Ki de Felipe pulsa em duas frequências: calma absoluta e descarga azulada.',
    revelationText:
      'Durante os treinos noturnos, Felipe descobre que sua energia combina instinto Saiyajin com uma disciplina incomum.',
    unlockHint: 'Obtida na missão paralela "Ki Desconhecido" ou no Arco 2.',
  },
  {
    id: 'mem_luz_lunar',
    title: 'Fragmento IV · O Clarão Semelhante à Lua',
    eraLabel: 'Batalha contra Babidi',
    clueText: 'A explosão dourada de Vegeta corta o céu e desperta uma memória de gravidade pesada.',
    revelationText:
      'Felipe reconhece a sensação ancestral das ondas Blutz e entende por que seu corpo reage de forma tão intensa em combate extremo.',
    unlockHint: 'Obtida durante a saga Majin e no confronto contra Majin Boo.',
  },
  {
    id: 'mem_nome_nagatu',
    title: 'Fragmento V · O Legado de Felipe Nagatu',
    eraLabel: 'Forma Ultimate',
    clueText: 'Ao lado de Goku, o medo de ser descoberto finalmente se transforma em propósito.',
    revelationText:
      'Não importa de onde veio sua cápsula: foi na Terra, entre Gohan, Goten, Chi-Chi e Videl, que Felipe forjou o verdadeiro poder Ultimate Saiyajin.',
    unlockHint: 'Obtida ao despertar a forma Ultimate Saiyajin ou completar "O Limite de Felipe".',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_primeiro_passo',
    title: 'Aluno da Escola Estrela Laranja',
    description: 'Complete o primeiro episódio e inicie sua vida escolar ao lado de Gohan.',
    category: 'historia',
    rewardZeni: 150,
    rewardXp: 80,
  },
  {
    id: 'ach_pacto_voo',
    title: 'Pacto nos Céus',
    description: 'Compartilhe o segredo do voo com Videl mantendo sua cauda oculta.',
    category: 'historia',
    rewardZeni: 320,
    rewardXp: 160,
  },
  {
    id: 'ach_despertar_ssj',
    title: 'Lenda Dourada',
    description: 'Vença Rokan no Torneio Mundial e desperte o Super Saiyajin.',
    category: 'historia',
    rewardZeni: 500,
    rewardXp: 250,
    rewardSkillPoints: 1,
  },
  {
    id: 'ach_dabura_hunter',
    title: 'Caçador do Rei das Trevas',
    description: 'Derrote Dabura e sobreviva ao esforço limite despertando o SSJ2.',
    category: 'historia',
    rewardZeni: 750,
    rewardXp: 350,
    rewardSkillPoints: 1,
  },
  {
    id: 'ach_ultimate_lenda',
    title: 'Ultimate Saiyajin',
    description: 'Conclua toda a campanha de Dragon Ball Z Kai ao lado de Goku.',
    category: 'historia',
    rewardZeni: 1200,
    rewardXp: 600,
    rewardSkillPoints: 2,
  },
  {
    id: 'ach_combo_mestre',
    title: 'Tempestade de Golpes',
    description: 'Alcance um combo consecutivo de 10 acertos ou mais em batalha.',
    category: 'combate',
    rewardZeni: 260,
    rewardXp: 150,
  },
  {
    id: 'ach_guarda_perfeita',
    title: 'Muralha de Reflexos',
    description: 'Realize 5 Contra-Ataques com Guarda Perfeita.',
    category: 'combate',
    rewardZeni: 300,
    rewardXp: 180,
    rewardSkillPoints: 1,
  },
  {
    id: 'ach_z_vanish',
    title: 'Velocidade Fantasma',
    description: 'Execute 8 teleportes Z-Vanish em combate.',
    category: 'combate',
    rewardZeni: 280,
    rewardXp: 170,
  },
  {
    id: 'ach_campeao_torneio',
    title: 'Cinturão do 25º Torneio',
    description: 'Conquiste o título completo do Torneio de Artes Marciais.',
    category: 'combate',
    rewardZeni: 650,
    rewardXp: 300,
    rewardSkillPoints: 1,
  },
  {
    id: 'ach_explorador_terra',
    title: 'Viajante da Terra',
    description: 'Descubra todas as 8 regiões do mapa mundial.',
    category: 'exploracao',
    rewardZeni: 420,
    rewardXp: 220,
  },
  {
    id: 'ach_heroi_cidade',
    title: 'Herói Reconhecido',
    description: 'Alcance 50 pontos de Reputação ou conclua 4 missões secundárias.',
    category: 'mestre',
    rewardZeni: 450,
    rewardXp: 240,
    rewardSkillPoints: 1,
  },
  {
    id: 'ach_memorias_felipe',
    title: 'Ecos de Nagatu',
    description: 'Descubra pelo menos 3 fragmentos de memória do passado de Felipe.',
    category: 'mestre',
    rewardZeni: 480,
    rewardXp: 260,
    rewardSkillPoints: 1,
  },
  {
    id: 'ach_infiltrador_fantasma',
    title: 'Sombra na Nave de Babidi',
    description: 'Conclua a infiltração na Nave de Babidi por meios furtivos ou com disfarce.',
    category: 'exploracao',
    rewardZeni: 450,
    rewardXp: 260,
    rewardSkillPoints: 1,
  },
  {
    id: 'ach_resgate_nave',
    title: 'Resgate nas Celas Majin',
    description: 'Liberte o batedor capturado e recupere dossiês dentro da Nave de Babidi.',
    category: 'exploracao',
    rewardZeni: 380,
    rewardXp: 220,
  },
];

export function evaluateAchievements(progress: PlayerProgress): {
  newlyUnlocked: AchievementDef[];
} {
  const owned = new Set(progress.unlockedAchievements || []);
  const babidiRec = progress.infiltrationRecords?.infiltracao_nave_babidi;
  const checks: Array<{ id: string; met: boolean }> = [
    { id: 'ach_primeiro_passo', met: progress.storyFlags.includes('met_gohan_videl') },
    { id: 'ach_pacto_voo', met: progress.storyFlags.includes('ep18_flight_secret_with_videl') },
    { id: 'ach_despertar_ssj', met: progress.storyFlags.includes('unlock_ssj') },
    { id: 'ach_dabura_hunter', met: progress.storyFlags.includes('dabura_defeated') },
    { id: 'ach_ultimate_lenda', met: progress.storyFlags.includes('campaign_completed') },
    { id: 'ach_combo_mestre', met: (progress.stats?.maxCombo ?? 0) >= 10 },
    { id: 'ach_guarda_perfeita', met: (progress.stats?.perfectGuards ?? 0) >= 5 },
    { id: 'ach_z_vanish', met: (progress.stats?.zVanishes ?? 0) >= 8 },
    { id: 'ach_campeao_torneio', met: progress.tournamentWins >= 1 },
    { id: 'ach_explorador_terra', met: progress.discoveredRegions.length >= 8 },
    {
      id: 'ach_heroi_cidade',
      met: (progress.reputation ?? 0) >= 50 || progress.completedQuests.length >= 4,
    },
    { id: 'ach_memorias_felipe', met: (progress.discoveredMemories?.length ?? 0) >= 3 },
    {
      id: 'ach_infiltrador_fantasma',
      met: Boolean(
        babidiRec?.completed &&
          (babidiRec.approach === 'silent' || babidiRec.approach === 'disguise')
      ),
    },
    {
      id: 'ach_resgate_nave',
      met:
        (progress.freedPrisonerIds?.length ?? 0) >= 1 &&
        (progress.collectedIntelIds?.length ?? 0) >= 1,
    },
  ];

  const newlyUnlocked: AchievementDef[] = [];
  for (const c of checks) {
    if (c.met && !owned.has(c.id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === c.id);
      if (def) newlyUnlocked.push(def);
    }
  }
  return { newlyUnlocked };
}

export function getWorldNewsFeed(progress: PlayerProgress): WorldNewsItem[] {
  const items: WorldNewsItem[] = [];
  const flags = progress.storyFlags || [];

  if (flags.includes('campaign_completed')) {
    items.push({
      id: 'news_boo_clear',
      headline:
        'Paz restaurada! Misterioso jovem guerreiro e heróis anônimos salvam a Terra da ameaça Majin.',
      source: 'Jornal de Cidade Satã',
      tag: 'Lenda',
    });
  } else if (flags.includes('arc_babidi_open')) {
    items.push({
      id: 'news_babidi_alert',
      headline:
        'Ondas sísmicas e tempestades de energia inexplicáveis são detectadas próximas às Montanhas!',
      source: 'Boletim Corporação Cápsula',
      tag: 'Alerta',
    });
  }

  if (progress.tournamentWins > 0 || flags.includes('rokan_defeated')) {
    items.push({
      id: 'news_torneio_destaque',
      headline: `Plateia do 25º Torneio Mundial ovaciona Felipe Nagatu pela técnica impecável no tatame!`,
      source: 'Canal Esportivo Mundial',
      tag: 'Torneio',
    });
  } else if (flags.includes('ep10_tournament_mentioned')) {
    items.push({
      id: 'news_torneio_inscricoes',
      headline:
        'Expectativa recorde para o 25º Torneio de Artes Marciais! Mr. Satan promete grande espetáculo.',
      source: 'Canal Esportivo Mundial',
      tag: 'Torneio',
    });
  }

  if (flags.includes('ep11_city_rescue')) {
    items.push({
      id: 'news_resgate_satan',
      headline:
        'Acidente evitado na Avenida Central: estudante e aliado misterioso salvam caminhão sem feridos.',
      source: 'Gazeta Estrela Laranja',
      tag: 'Cotidiano',
    });
  }

  items.push({
    id: 'news_escola_club',
    headline:
      'Clube de Artes Marciais da Escola Estrela Laranja registra recorde de velocidade nos testes físicos.',
    source: 'Mural Escolar',
    tag: 'Cotidiano',
  });

  if ((progress.reputation ?? 0) >= 30) {
    items.push({
      id: 'news_reputacao',
      headline: `Cidadãos elogiam o comportamento exemplar de Felipe Nagatu (Reputação: ${progress.reputation} pts).`,
      source: 'Rádio Cidade Satã',
      tag: 'Cotidiano',
    });
  }

  return items;
}

export const RELATIONSHIP_ROSTER: Array<{ id: string; name: string; role: string }> = [
  { id: 'gohan', name: 'Gohan', role: 'Mentor e melhor amigo' },
  { id: 'videl', name: 'Videl', role: 'Parceira de segredo e rival' },
  { id: 'goten', name: 'Goten', role: 'Companheiro de treino no quintal' },
  { id: 'trunks', name: 'Trunks', role: 'Rival jovem e estratégico' },
  { id: 'vegeta', name: 'Vegeta', role: 'Príncipe dos Saiyajins' },
  { id: 'piccolo', name: 'Piccolo', role: 'Estrategista atento ao seu Ki' },
  { id: 'goku', name: 'Goku', role: 'Lenda Saiyajin que inspira Felipe' },
  { id: 'chichi', name: 'Chi-Chi', role: 'Acolheu Felipe na família Son' },
];

export const BESTIARY_ENTRIES: Record<string, BestiaryEntryDef> = {
  kid_boo: {
    characterId: 'kid_boo',
    category: 'ameaca_majin',
    sagaPhase: 'Batalha Final da Saga Majin Boo',
    threatTier: 'Supremo',
    weaknesses: [
      'Agressividade implacável: deixa aberturas curtas logo após rajadas contínuas de Ki.',
      'Vulnerável a Z-Vanish bem cronometrado nas costas durante investidas aéreas.',
    ],
    advancedWeakness:
      'Interrompa sua recuperação combinando Quebra-Guarda seguida de Explosão Saiyajin ou Ultimate.',
    combatTips: [
      'Use Bloqueio Perfeito nas sequências rápidas de Kid Boo e teleporte com Z-Vanish antes de contra-atacar.',
      'Mantenha Semente dos Deuses equipada e ative sua transformação máxima logo após abrir vantagem de estamina.',
    ],
  },
  super_boo: {
    characterId: 'super_boo',
    category: 'ameaca_majin',
    sagaPhase: 'Templo & Dimensão da Batalha',
    threatTier: 'Supremo',
    weaknesses: [
      'Regeneração ativa: recuar demais permite que ele recupere vigor e carregue Ki.',
      'Ataques pesados telegráficos podem ser punidos com Bloqueio Perfeito.',
    ],
    advancedWeakness:
      'Mantenha pressão constante em média distância e finalize combos antes de gastar toda a estamina.',
    combatTips: [
      'Não dê espaço prolongado: alterne combos de 3 golpes com Investida Relâmpago para cortar a regeneração.',
      'Segure o ataque pesado quando ele levantar a guarda para abrir espaço ao seu golpe especial.',
    ],
  },
  boo: {
    characterId: 'boo',
    category: 'ameaca_majin',
    sagaPhase: 'Despertar de Majin Boo',
    threatTier: 'Chefe',
    weaknesses: [
      'Resistência altíssima, porém velocidade moderada em deslocamentos laterais.',
      'Golpes giratórios e explosões de área têm recuperação lenta ao errar o alvo.',
    ],
    advancedWeakness:
      'Alterne entre rajadas focadas e avanços com Z-Vanish para quebrar o ritmo de regeneração.',
    combatTips: [
      'Aproveite o atraso após a explosão de área de Majin Boo para carregar Ki com segurança.',
      'Disparos de Kamehameha à meia distância punem muito bem as investidas lentas dele.',
    ],
  },
  dabura: {
    characterId: 'dabura',
    category: 'ameaca_majin',
    sagaPhase: 'Nave de Babidi — Salão Demoníaco',
    threatTier: 'Chefe',
    weaknesses: [
      'Lança projéteis demoníacos em linha reta — esquiva lateral ou salto aéreo anulam a pressão.',
      'Fica exposto por instantes após avançar com Espada das Trevas.',
    ],
    advancedWeakness:
      'Guarde Ki para contra-atacar em Super Saiyajin 2 logo depois de defender a sequência de espada.',
    combatTips: [
      'Alterne plano aéreo e terrestre quando Dabura preparar a Chama Demoníaca para não ser encurralado.',
      'Bloqueie os dois primeiros cortes e use Z-Vanish para atacar pelas costas.',
    ],
  },
  babidi: {
    characterId: 'babidi',
    category: 'ameaca_majin',
    sagaPhase: 'Nave de Babidi',
    threatTier: 'Elite',
    weaknesses: [
      'Baixíssima resistência física em combate corpo a corpo direto.',
      'Depende de manter distância com magias e explosões de barreira.',
    ],
    advancedWeakness:
      'Encurte a distância rapidamente com Dash Aéreo e aplique combos rápidos antes da barreira.',
    combatTips: [
      'Avance imediatamente com Dash e ignore trocas longas de Ki à distância.',
      'Qualquer combo completo em Super Saiyajin derruba a defesa mágica de Babidi rapidamente.',
    ],
  },
  spopovich: {
    characterId: 'spopovich',
    category: 'ameaca_majin',
    sagaPhase: '25º Torneio Mundial (Marca Majin)',
    threatTier: 'Elite',
    weaknesses: [
      'Movimentação terrestre previsível e velocidade inferior a guerreiros ágeis.',
      'Abertura clara após ataques pesados carregados sem cobertura de Ki.',
    ],
    advancedWeakness:
      'Use combos aéreos e Quebra-Guarda para impedir que ele imponha trocas brutas de força.',
    combatTips: [
      'Explore sua velocidade superior: entre com ataque rápido, recue e puna os golpes pesados lentos.',
      'Rajadas de Ki focadas quebram o avanço frontal de Spopovich com facilidade.',
    ],
  },
  rokan: {
    characterId: 'rokan',
    category: 'ameaca_majin',
    sagaPhase: '25º Torneio Mundial — Infiltração',
    threatTier: 'Chefe',
    weaknesses: [
      'Subestima o oponente quando tenta pressionar com ataques de Ki sombrio.',
      'Guarda vulnerável contra combinações velozes intercaladas com Chute Meteoro.',
    ],
    advancedWeakness:
      'Desperte a aura dourada e mantenha pressão implacável para evitar que ele controle o centro da arena.',
    combatTips: [
      'Não troque projéteis sem cobertura: aproxime-se em diagonal e encaixe Chute Meteoro.',
      'Guarde estamina para Z-Vanish caso Rokan contra-ataque no meio do combo.',
    ],
  },
  bandit: {
    characterId: 'bandit',
    category: 'torneio_mundo',
    sagaPhase: 'Cidade Satã & Estradas do Vale',
    threatTier: 'Comum',
    weaknesses: [
      'Defesa frágil e nenhuma técnica avançada de Ki ou voo.',
      'Qualquer combo básico ou rajada simples quebra facilmente sua postura.',
    ],
    advancedWeakness:
      'Excelente alvo para praticar Bloqueio Perfeito e acumular combos longos sem risco.',
    combatTips: [
      'Use combos básicos para economizar Ki e praticar Bloqueio Perfeito com segurança.',
      'Um ataque pesado carregado finaliza o confronto rapidamente.',
    ],
  },
  vegeta: {
    characterId: 'vegeta',
    category: 'guerreiro_z',
    sagaPhase: 'Torneio Mundial & Orgulho Majin',
    threatTier: 'Chefe',
    weaknesses: [
      'Estilo agressivo busca trocas frontais incessantes, abrindo espaço para contra-ataques.',
      'Consome Ki rapidamente quando encadeia Big Bang Attack e Galick Ho.',
    ],
    advancedWeakness:
      'Puna a agressividade com Bloqueio Perfeito e Z-Vanish no terceiro golpe do combo.',
    combatTips: [
      'Mantenha a guarda firme no início da troca — Vegeta quase sempre abre com sequência agressiva.',
      'Contra-ataque assim que ele gastar energia disparando rajadas pesadas.',
    ],
  },
  goku: {
    characterId: 'goku',
    category: 'guerreiro_z',
    sagaPhase: 'Retorno do Outro Mundo',
    threatTier: 'Supremo',
    weaknesses: [
      'Equilíbrio total em curta e longa distância exige variação constante de ritmo.',
      'Kamehameha tem preparação perceptível que permite Teleporte para as costas.',
    ],
    advancedWeakness:
      'Não repita o mesmo padrão de aproximação; misture fintas de guarda com pressão aérea.',
    combatTips: [
      'Observe o recuo de braços do Kamehameha para usar Z-Vanish e punir pelas costas.',
      'Mude o ritmo entre golpes rápidos e ataque pesado para quebrar a leitura de Goku.',
    ],
  },
  gohan: {
    characterId: 'gohan',
    category: 'guerreiro_z',
    sagaPhase: 'Escola Estrela Laranja & Treinos',
    threatTier: 'Elite',
    weaknesses: [
      'Nos episódios iniciais evita usar força total, hesitando em contra-ataques extremos.',
      'Defesa técnica pode ser superada com Quebra-Guarda após sequência curta.',
    ],
    advancedWeakness:
      'Antecipe o Masenko mantendo mobilidade vertical em voo antes de fechar o combo.',
    combatTips: [
      'Mantenha voo ativo ao disputar distância média para desviar do Masenko.',
      'Combine dois golpes leves com Quebra-Guarda quando Gohan fechar a defesa.',
    ],
  },
  piccolo: {
    characterId: 'piccolo',
    category: 'guerreiro_z',
    sagaPhase: 'Treinamento Tático & Mirante',
    threatTier: 'Elite',
    weaknesses: [
      'Estilo tático prefere controlar alcance médio com Makankosappo.',
      'Recarrega Ki à distância — pressão contínua impede o disparo concentrado.',
    ],
    advancedWeakness:
      'Quebre o espaçamento usando Investida Relâmpago sempre que ele tentar recuar.',
    combatTips: [
      'Encurte a distância sempre que Piccolo tentar carregar o Makankosappo.',
      'Prefira ataques rápidos em sequência em vez de golpes pesados lentos.',
    ],
  },
  gotenks: {
    characterId: 'gotenks',
    category: 'guerreiro_z',
    sagaPhase: 'Fusão Metamoru — Sala do Tempo',
    threatTier: 'Supremo',
    weaknesses: [
      'Golpes excêntricos em sequência têm animação longa se errarem o alvo.',
      'Altíssimo gasto de energia em rajadas e técnicas chamativas.',
    ],
    advancedWeakness:
      'Desvie dos fantasmas e rajadas em área lateralmente e puna o tempo de recuperação.',
    combatTips: [
      'Use Dash lateral nos ataques especiais e ataque imediatamente na janela de recuperação.',
      'Controle sua estamina para não ficar vulnerável durante os combos longos de Gotenks.',
    ],
  },
  vegetto: {
    characterId: 'vegetto',
    category: 'guerreiro_z',
    sagaPhase: 'Fusão Potara — Poder Supremo',
    threatTier: 'Supremo',
    weaknesses: [
      'Atributos quase absolutos exigem defesa perfeita e economia máxima de estamina.',
      'Provocações e sequências extensas podem ser quebradas com Z-Vanish defensivo.',
    ],
    advancedWeakness:
      'Use itens de suporte com inteligência e aposte em Ultimate apenas após confirmar acerto.',
    combatTips: [
      'Não desperdice técnicas pesadas no vazio — confirme um combo leve antes de finalizar.',
      'Combine Bloqueio Perfeito com técnicas de alto impacto para acompanhar o poder da fusão.',
    ],
  },
  trunks: {
    characterId: 'trunks',
    category: 'guerreiro_z',
    sagaPhase: 'Torneio Infantil & Treino de Fusão',
    threatTier: 'Elite',
    weaknesses: [
      'Tende a se precipitar no ataque antes de confirmar a guarda adversária.',
      'Baixa resistência comparada aos guerreiros adultos.',
    ],
    advancedWeakness:
      'Espere a primeira investida para encaixar contra-ataque imediato.',
    combatTips: [
      'Defenda a investida inicial de Trunks e puna em seguida com combo completo.',
      'Na Dança da Fusão, siga o ritmo visual das setas sem se apressar antes do tempo.',
    ],
  },
  goten: {
    characterId: 'goten',
    category: 'guerreiro_z',
    sagaPhase: 'Quintal da Casa Son & Fusão',
    threatTier: 'Comum',
    weaknesses: [
      'Padrão direto de investidas frontais facilita leitura de bloqueio.',
      'Defesa moderada cede rápido para golpes carregados.',
    ],
    advancedWeakness:
      'Controle o centro da arena e responda às rajadas com disparos focados mais rápidos.',
    combatTips: [
      'Bloqueie os avanços em linha reta e responda com Disparo de Ki Focado.',
      'Mantenha ritmo constante sem gastar Ki desnecessariamente.',
    ],
  },
  videl: {
    characterId: 'videl',
    category: 'torneio_mundo',
    sagaPhase: 'Escola Estrela Laranja & Torneio',
    threatTier: 'Comum',
    weaknesses: [
      'Foco quase exclusivo em artes marciais corpo a corpo; pouca defesa contra projéteis de Ki.',
      'Pressão à distância força aproximações previsíveis.',
    ],
    advancedWeakness:
      'Mantenha espaço com Rajada de Ki e finalize quando ela avançar em linha reta.',
    combatTips: [
      'Controle o espaço com Rajadas de Ki sempre que Videl tentar fechar distância.',
      'Bloqueie a sequência rápida de chutes antes de usar Chute Meteoro.',
    ],
  },
  kuririn: {
    characterId: 'kuririn',
    category: 'guerreiro_z',
    sagaPhase: 'Preliminares do 25º Torneio',
    threatTier: 'Comum',
    weaknesses: [
      'Menor reserva de resistência física entre os Guerreiros Z.',
      'Kienzan exige preparo e pode ser evitado com deslocamento vertical rápido.',
    ],
    advancedWeakness:
      'Enfrente em curta distância contínua para negar o uso de técnicas de corte.',
    combatTips: [
      'Suba em voo ou use Dash lateral ao notar a preparação do disco de energia.',
      'Pressione de perto para encerrar a luta rapidamente.',
    ],
  },
  tenshinhan: {
    characterId: 'tenshinhan',
    category: 'guerreiro_z',
    sagaPhase: 'Montanhas — Treinamento Disciplinado',
    threatTier: 'Elite',
    weaknesses: [
      'Kikoho consome grande energia e deixa janela de punição após o disparo.',
      'Postura rígida sofre contra mudanças rápidas de lado com Z-Vanish.',
    ],
    advancedWeakness:
      'Evite trocar golpes frontalmente durante a carga de energia e ataque pelos flancos.',
    combatTips: [
      'Use Z-Vanish assim que Tenshinhan preparar o Kikoho para escapar do cone de dano.',
      'Ataque imediatamente após o disparo enquanto o Ki dele se recupera.',
    ],
  },
  yamcha: {
    characterId: 'yamcha',
    category: 'guerreiro_z',
    sagaPhase: 'Florestas — Treino Rápido',
    threatTier: 'Comum',
    weaknesses: [
      'Investidas do Punho do Lobo ficam expostas se bloqueadas no início.',
      'Defesa modesta contra técnicas de Ki em sequência.',
    ],
    advancedWeakness:
      'Bloqueie os primeiros golpes da sequência e contra-ataque com golpe pesado.',
    combatTips: [
      'Mantenha guarda erguida no início da investida rápida de Yamcha.',
      'Encaixe Rajada de Ki logo após o bloqueio para afastá-lo.',
    ],
  },
  kaioh: {
    characterId: 'kaioh',
    category: 'guerreiro_z',
    sagaPhase: 'Observação do Torneio Mundial',
    threatTier: 'Elite',
    weaknesses: [
      'Prioriza controle técnico e leitura psíquica em vez de força bruta.',
      'Combos físicos contínuos quebram seu ritmo defensivo.',
    ],
    advancedWeakness:
      'Pressione com velocidade constante sem dar margem para ataques de choque mental.',
    combatTips: [
      'Mantenha pressão corpo a corpo para impedir que Kaioh controle a distância.',
      'Alterne golpes leves e pesados para superar a guarda técnica dele.',
    ],
  },
  kame: {
    characterId: 'kame',
    category: 'guerreiro_z',
    sagaPhase: 'Ilha do Mestre Kame',
    threatTier: 'Comum',
    weaknesses: [
      'Baixa resistência e alcance curto fora do Kamehameha clássico.',
      'Fácil de superar com mobilidade aérea.',
    ],
    advancedWeakness:
      'Use o plano aéreo para neutralizar as rajadas terrestres.',
    combatTips: [
      'Voe acima da linha do solo para evitar o Kamehameha frontal.',
      'Feche distância com Investida Relâmpago e finalize em sequência curta.',
    ],
  },
  mrsatan: {
    characterId: 'mrsatan',
    category: 'torneio_mundo',
    sagaPhase: '25º Torneio Mundial — Arena Principal',
    threatTier: 'Comum',
    weaknesses: [
      'Não domina voo nem manipulação de Ki.',
      'Vulnerável a qualquer golpe carregado ou rajada básica.',
    ],
    advancedWeakness:
      'Apenas evite se distrair com provocações para encerrar o duelo em segundos.',
    combatTips: [
      'Um único combo completo ou técnica básica decide a luta rapidamente.',
      'Aproveite para testar sequências novas sem risco.',
    ],
  },
  chichi: {
    characterId: 'chichi',
    category: 'torneio_mundo',
    sagaPhase: 'Área Residencial — Casa Son',
    threatTier: 'Comum',
    weaknesses: [
      'Combate estritamente terrestre sem disparos de Ki à distância.',
      'Fôlego cai rápido em confrontos prolongados.',
    ],
    advancedWeakness:
      'Mantenha controle de distância e ritmo sereno.',
    combatTips: [
      'Controle o espaçamento com deslocamentos curtos e rajadas leves.',
      'Bloqueie os golpes diretos antes de contra-atacar.',
    ],
  },
  uub: {
    characterId: 'uub',
    category: 'torneio_mundo',
    sagaPhase: 'Epílogo — Nova Geração',
    threatTier: 'Elite',
    weaknesses: [
      'Energia bruta instável quando pressionado por lutadores experientes.',
      'Ainda sem domínio completo de guarda avançada contra combos longos.',
    ],
    advancedWeakness:
      'Combine ritmo técnico e ataques carregados para quebrar sua defesa rapidamente.',
    combatTips: [
      'Mantenha calma defensiva contra as rajadas de energia bruta de Uub.',
      'Use Quebra-Guarda no fim dos combos para abrir margem ao golpe final.',
    ],
  },
  soldado_demonio: {
    characterId: 'soldado_demonio',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 · Reino dos Demônios (Arco 1–3)',
    threatTier: 'Comum',
    weaknesses: [
      'Técnicas demoníacas diferentes das da Terra, porém telegrafadas no início do ataque.',
      'Vulnerável a pressão contínua após bloqueio perfeito.',
    ],
    advancedWeakness: 'Use Z-Vanish lateral quando a patrulha cercar em formação.',
    combatTips: [
      'Observe o brilho mágico nas mãos antes das investidas.',
      'Mantenha os aliados protegidos eliminando primeiro o guarda mais próximo.',
    ],
  },
  tamagami: {
    characterId: 'tamagami',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 · Guardiões das Esferas Demoníacas (Arco 2)',
    threatTier: 'Chefe',
    weaknesses: [
      'Golpes pesados de alto impacto deixam breve abertura após a aterrissagem.',
      'Exige leitura precisa de guarda e controle constante de Ki.',
    ],
    advancedWeakness:
      'Desvie dos golpes giratórios com Z-Vanish e responda com técnicas carregadas nas costas.',
    combatTips: [
      'Respeite o alcance do guardião antes de avançar com combos longos.',
      'Alterne defesa firme e explosões de Ki nos intervalos entre ataques.',
    ],
  },
  arinsu: {
    characterId: 'arinsu',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 · Intrigas de Arinsu (Arco 3)',
    threatTier: 'Elite',
    weaknesses: [
      'Prefere combate estratégico à distância e controle de terreno.',
      'Perde ritmo sob pressão direta corpo a corpo.',
    ],
    advancedWeakness: 'Encurte a distância rapidamente com Investida Relâmpago.',
    combatTips: [
      'Não deixe Arinsu acumular Ki à distância.',
      'Interrompa conjurações usando Quebra-Guarda.',
    ],
  },
  majin_kuu: {
    characterId: 'majin_kuu',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 · Criação de Arinsu & Novo Rei Supremo',
    threatTier: 'Elite',
    weaknesses: [
      'Movimentação ágil e caótica, porém com defesa moderada contra rajadas concentradas.',
      'Tende a se expor após sequências acrobáticas.',
    ],
    advancedWeakness: 'Punir o pouso das investidas rápidas abre janela para combos completos.',
    combatTips: [
      'Mantenha calma defensiva diante da velocidade imprevisível de Kuu.',
      'Use Esfera de Choque ou Kamehameha logo após esquivar.',
    ],
  },
  gomah: {
    characterId: 'gomah',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 · Rei dos Demônios & Terceiro Olho (Arcos 2–5)',
    threatTier: 'Supremo',
    weaknesses: [
      'Com o Terceiro Olho ativo, regenera ritmo rapidamente e pune avanços apressados.',
      'Exige coordenação com Goku, Vegeta e reserva de Ki para o golpe decisivo no clímax.',
    ],
    advancedWeakness:
      'Economize estamina para Z-Vanish nas ondas de choque do Terceiro Olho e concentre o ataque máximo quando a guarda ceder.',
    combatTips: [
      'Nunca tente trocar golpes brutos enquanto a aura escarlate do Terceiro Olho estiver no auge.',
      'Sincronize transformações com Felipe e finalize no momento exato de abertura.',
    ],
  },
  glorio: {
    characterId: 'glorio',
    category: 'guerreiro_z',
    sagaPhase: 'Temporada 2 · Guia ao Reino dos Demônios',
    threatTier: 'Elite',
    weaknesses: [
      'Combate ágil focado em deslocamento e rajadas precisas.',
      'Guarda cede diante de pressão pesada contínua.',
    ],
    advancedWeakness: 'Antecipe os passos laterais e force trocas em curta distância.',
    combatTips: [
      'Em lutas aliadas, coordene ofensivas aproveitando a velocidade de Glorio.',
    ],
  },
  panzy: {
    characterId: 'panzy',
    category: 'guerreiro_z',
    sagaPhase: 'Temporada 2 · Aliada do Reino dos Demônios',
    threatTier: 'Comum',
    weaknesses: [
      'Força física menor compensada por engenhosidade e rapidez.',
      'Precisa de proteção contra inimigos de elite como Gomah.',
    ],
    advancedWeakness: 'Mantenha o foco dos inimigos longe de Panzy nas missões em equipe.',
    combatTips: [
      'Cubra os flancos de Panzy para que ela dê suporte tático sem riscos.',
    ],
  },
  android18: {
    characterId: 'android18',
    category: 'guerreiro_z',
    sagaPhase: 'Retorno à Terra (Temporada 2 · Ep. 103)',
    threatTier: 'Elite',
    weaknesses: [
      'Resistência altíssima, mas combos previsíveis em combate amistoso.',
      'Pressionar com técnicas carregadas cria boas aberturas.',
    ],
    advancedWeakness: 'Use fintas de Z-Vanish para surpreender a guarda precisa da Androide 18.',
    combatTips: [
      'Ótima parceira de treino após retornar do Reino dos Demônios.',
    ],
  },
  bills: {
    characterId: 'bills',
    category: 'guerreiro_z',
    sagaPhase: 'Temporada 3 · Batalha dos Deuses (Ep. 106–120)',
    threatTier: 'Supremo',
    weaknesses: [
      'Velocidade divina pune avanços descuidados sem reserva de estamina.',
      'Após liberar esferas de destruição, abre pequena janela de contra-ataque lateral.',
    ],
    advancedWeakness:
      'Combine Bloqueio Perfeito e Z-Vanish com Divino Cósmico para acompanhar o ritmo do Deus da Destruição.',
    combatTips: [
      'Nunca tente trocar golpes frontais quando a aura roxa estiver concentrada.',
      'Mantenha Ki suficiente para esquivas rápidas ao enfrentar Bills na atmosfera.',
    ],
  },
  whis: {
    characterId: 'whis',
    category: 'guerreiro_z',
    sagaPhase: 'Temporada 3 · Treinamento do Ki Divino (Ep. 120–129)',
    threatTier: 'Supremo',
    weaknesses: [
      'Lê movimentos repetitivos com facilidade; exige variação de ataques leves e pesados.',
      'Sparring focado em reflexo e controle absoluto de guarda.',
    ],
    advancedWeakness:
      'Use fintas curtas seguidas de Quebra-Guarda para testar a defesa do Anjo.',
    combatTips: [
      'Observe os contra-ataques de Whis e responda imediatamente com Z-Vanish.',
    ],
  },
  freeza: {
    characterId: 'freeza',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 3 · Golden Freeza (Ep. 121–135)',
    threatTier: 'Supremo',
    weaknesses: [
      'Forma dourada extremamente explosiva, mas consome vigor sob pressão constante.',
      'Rajadas imperiais e explosões de área deixam brecha após o disparo.',
    ],
    advancedWeakness:
      'Mantenha pressão implacável e finalize antes que Freeza recupere o controle da arena.',
    combatTips: [
      'Guarde Semente dos Deuses para o clímax da invasão em Cidade Satã.',
      'Interrompa a carga dourada usando Investida Relâmpago pelas costas.',
    ],
  },
  soldado_freeza: {
    characterId: 'soldado_freeza',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 3 · Invasão de Sorbet (Ep. 125–128)',
    threatTier: 'Comum',
    weaknesses: [
      'Depende de ataques em grupo e disparos básicos de rastreador.',
      'Qualquer combo completo ou onda de Ki limpa rapidamente a tropa.',
    ],
    advancedWeakness: 'Elimine primeiro os atiradores que flanqueiam os aliados.',
    combatTips: [
      'Proteja Gohan, Piccolo e Kuririn mantendo a linha de frente limpa.',
    ],
  },
  degesu: {
    characterId: 'degesu',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 · Daima (Ep. 81–82)',
    threatTier: 'Elite',
    weaknesses: [
      'Prefere manipular situações nos bastidores a enfrentar combate direto prolongado.',
      'Quebre sua guarda com investidas rápidas antes que recite feitiços.',
    ],
    advancedWeakness: 'Pressione após cada disparo tático de longa distância.',
    combatTips: ['Fique atento às armadilhas políticas do Reino dos Demônios.'],
  },
  majin_duu: {
    characterId: 'majin_duu',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 · Daima (Ep. 95)',
    threatTier: 'Chefe',
    weaknesses: [
      'Ataques pesados em sequência podem desestabilizar sua defesa elástica.',
      'Ondas de energia concentradas reduzem sua recuperação.',
    ],
    advancedWeakness: 'Use Z-Vanish quando Duu saltar para golpes de impacto.',
    combatTips: ['Proteja os aliados durante a confusão causada pelos dois Majins.'],
  },
  neva: {
    characterId: 'neva',
    category: 'guerreiro_z',
    sagaPhase: 'Temporada 2 · Daima (Ep. 96)',
    threatTier: 'Elite',
    weaknesses: [
      'Ancião guardião focado em magia ancestral das Esferas Demoníacas.',
      'Reage melhor a duelos técnicos do que a força bruta pura.',
    ],
    advancedWeakness: 'Leia seus selos antigos mantendo pressão controlada.',
    combatTips: ['Ouça atentamente as pistas sobre como a energia demoníaca funciona.'],
  },
  sorbet: {
    characterId: 'sorbet',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 Cont. · Golden Freeza (Ep. 123–129)',
    threatTier: 'Elite',
    weaknesses: [
      'Baixa resistência física quando isolado sem a tropa ao redor.',
      'Tenta emboscadas oportunistas quando os Saiyajins abaixam a guarda.',
    ],
    advancedWeakness: 'Mantenha atenção redobrada mesmo quando Freeza parecer derrotado.',
    combatTips: ['Interrompa imediatamente os disparos furtivos de seu anel de energia.'],
  },
  tagoma: {
    characterId: 'tagoma',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 Cont. · Golden Freeza (Ep. 126)',
    threatTier: 'Chefe',
    weaknesses: [
      'Blindagem física elevada após meses de treinamento severo com Freeza.',
      'Vulnerável a combos aéreos e ataques de Ki perfurantes.',
    ],
    advancedWeakness: 'Quebre sua postura defensiva antes que use investidas brutais.',
    combatTips: ['Apoie os Guerreiros Z para evitar baixas na linha de frente.'],
  },
  ginyu: {
    characterId: 'ginyu',
    category: 'ameaca_majin',
    sagaPhase: 'Temporada 2 Cont. · Golden Freeza (Ep. 127)',
    threatTier: 'Chefe',
    weaknesses: [
      'Ainda se adapta às técnicas extremas no corpo recém-roubado de Tagoma.',
      'Não deixe espaço para poses ou feixes frontais de troca.',
    ],
    advancedWeakness: 'Interrompa imediatamente qualquer técnica carregada frontalmente.',
    combatTips: ['Desvie lateralmente com Dash para evitar ataques surpresa.'],
  },
  sr_kaioh: {
    characterId: 'sr_kaioh',
    category: 'guerreiro_z',
    sagaPhase: 'Temporada 2 · Batalha dos Deuses (Ep. 101–105)',
    threatTier: 'Comum',
    weaknesses: [
      'Prefere orientar Goku telepaticamente do que entrar em combate direto.',
      'Altamente cauteloso quanto à etiqueta diante de Bills.',
    ],
    advancedWeakness: 'Ouça seus avisos sobre forças divinas fora da escala mortal.',
    combatTips: ['Treinar no planeta dele amplia controle de aura e gravidade.'],
  },
  shenlong: {
    characterId: 'shenlong',
    category: 'guerreiro_z',
    sagaPhase: 'Temporada 2 · Desejo do Deus Saiyajin (Ep. 105)',
    threatTier: 'Chefe',
    weaknesses: [
      'Surge apenas para conceder desejos e revelar sabedoria ancestral.',
      'Mesmo temido por mortais, reverencia o Deus da Destruição Bills.',
    ],
    advancedWeakness: 'Guarde suas instruções sobre os seis Saiyajins de coração justo.',
    combatTips: ['O ritual exige sintonia de energia entre os participantes.'],
  },
};

export const BESTIARY_ORDER: string[] = [
  'bandit',
  'rokan',
  'spopovich',
  'babidi',
  'dabura',
  'boo',
  'super_boo',
  'kid_boo',
  'soldado_demonio',
  'degesu',
  'tamagami',
  'arinsu',
  'majin_kuu',
  'majin_duu',
  'gomah',
  'videl',
  'goten',
  'trunks',
  'gohan',
  'piccolo',
  'vegeta',
  'goku',
  'gotenks',
  'vegetto',
  'kuririn',
  'tenshinhan',
  'yamcha',
  'android18',
  'glorio',
  'panzy',
  'neva',
  'soldado_freeza',
  'sorbet',
  'tagoma',
  'ginyu',
  'freeza',
  'bills',
  'whis',
  'kaioh',
  'sr_kaioh',
  'shenlong',
  'kame',
  'mrsatan',
  'chichi',
  'uub',
];

export const COMBAT_TIPS_GUIDE: CombatTipGuideItem[] = [
  {
    id: 'tip_perfect_guard',
    title: 'Bloqueio Perfeito & Z-Vanish',
    category: 'defesa',
    summary:
      'Ative a defesa no instante exato do impacto para anular dano e abrir contra-ataque. Se estiver preso em um combo, use Z-Vanish para teleportar às costas do inimigo consumindo estamina.',
  },
  {
    id: 'tip_guard_break',
    title: 'Ataque Pesado & Quebra-Guarda',
    category: 'ofensiva',
    summary:
      'Segure o botão de Ataque Pesado para carregar impacto máximo: ao acertar um oponente defendendo, você quebra a guarda dele e ganha abertura garantida para técnicas de Ki.',
  },
  {
    id: 'tip_ki_transform',
    title: 'Gestão de Ki & Transformações',
    category: 'energia',
    summary:
      'Carregue Ki apenas após derrubar ou afastar o adversário. Ativar Super Saiyajin, SSJ2 ou Ultimate multiplica seus atributos durante a luta, mas exige reserva constante de energia.',
  },
  {
    id: 'tip_aerial_fusion',
    title: 'Controle Aéreo & Dança da Fusão',
    category: 'fusao',
    summary:
      'Alternar entre voo e solo esquiva de feixes lineares como Chama Demoníaca e Kamehameha. No mini-game da Dança da Fusão, pressione as setas exatamente no pico da batida para liberar Gotenks perfeito.',
  },
];

export function getBestiaryEntry(characterId: string): BestiaryEntryDef {
  return (
    BESTIARY_ENTRIES[characterId] ?? {
      characterId,
      category: 'torneio_mundo',
      sagaPhase: 'Saga Majin Boo',
      threatTier: 'Comum',
      weaknesses: [
        'Observe o padrão de ataques pesados e puna com esquiva lateral ou Z-Vanish.',
      ],
      advancedWeakness:
        'Combine Quebra-Guarda com técnicas de Ki logo após bloquear uma investida.',
      combatTips: [
        'Mantenha reserva de estamina para Z-Vanish e observe as aberturas após ataques pesados.',
      ],
    }
  );
}

