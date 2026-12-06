import { InventoryItem } from '../types/game';

export const ITEM_CATALOG: Record<string, Omit<InventoryItem, 'quantity'>> = {
  semente_deuses: {
    id: 'semente_deuses',
    name: 'Semente dos Deuses',
    category: 'recuperacao',
    description: 'Semente mística cultivada pelo Mestre Karin. Restaura completamente Vida e Ki.',
    priceZeni: 350,
    effectText: 'Restaura 100% de Vida e Ki em combate ou exploração.',
    healHp: 9999,
    healKi: 9999,
  },
  capsula_vida: {
    id: 'capsula_vida',
    name: 'Cápsula Vitalizante',
    category: 'recuperacao',
    description: 'Suprimento portátil da Corporação Cápsula para recuperação rápida.',
    priceZeni: 120,
    effectText: 'Recupera +140 de Vida imediatamente.',
    healHp: 140,
  },
  tonico_ki: {
    id: 'tonico_ki',
    name: 'Concentrado de Ki',
    category: 'recuperacao',
    description: 'Elixir energético que estabiliza o fluxo espiritual durante batalhas longas.',
    priceZeni: 110,
    effectText: 'Recupera +75 de Energia Ki imediatamente.',
    healKi: 75,
  },
  traje_saiyajin_leve: {
    id: 'traje_saiyajin_leve',
    name: 'Traje de Combate Tático',
    category: 'equipamento',
    description: 'Roupa reforçada usada por Felipe, projetada para mobilidade máxima.',
    priceZeni: 0,
    effectText: '+3 Força · +4 Velocidade · +3 Defesa.',
    equipSlot: 'traje',
    statBonus: { forca: 3, velocidade: 4, defesa: 3 },
  },
  armadura_corporacao: {
    id: 'armadura_corporacao',
    name: 'Armadura Fibra Cápsula',
    category: 'equipamento',
    description: 'Proteção flexível desenvolvida com liga leve de alta resistência.',
    priceZeni: 550,
    effectText: '+6 Defesa · +5 Resistência · +3 Força.',
    equipSlot: 'traje',
    statBonus: { forca: 3, defesa: 6, resistencia: 5 },
  },
  traje_mestre_supremo: {
    id: 'traje_mestre_supremo',
    name: 'Traje Real do Orgulho',
    category: 'equipamento',
    description: 'Vestimenta de combate refinada que amplifica a condução de Ki Saiyajin.',
    priceZeni: 1200,
    effectText: '+9 Força · +8 Energia Ki · +6 Velocidade · +6 Defesa.',
    equipSlot: 'traje',
    statBonus: { forca: 9, energiaKi: 8, velocidade: 6, defesa: 6 },
  },
  pesos_treino: {
    id: 'pesos_treino',
    name: 'Pesos de Treinamento',
    category: 'acessorio',
    description: 'Braceletes pesados que fortalecem o impacto físico de cada golpe.',
    priceZeni: 320,
    effectText: '+5 Força · +4 Resistência.',
    equipSlot: 'acessorio',
    statBonus: { forca: 5, resistencia: 4 },
  },
  amuleto_kaioh: {
    id: 'amuleto_kaioh',
    name: 'Insígnia de Kaioh',
    category: 'acessorio',
    description: 'Talismã sagrado que expande a reserva e potência das técnicas de Ki.',
    priceZeni: 780,
    effectText: '+9 Energia Ki · +4 Velocidade.',
    equipSlot: 'acessorio',
    statBonus: { energiaKi: 9, velocidade: 4 },
  },
  radar_dragao: {
    id: 'radar_dragao',
    name: 'Radar de Energia Portátil',
    category: 'acessorio',
    description: 'Dispositivo de precisão que melhora reação tática e esquiva.',
    priceZeni: 480,
    effectText: '+6 Velocidade · +4 Defesa · +3 Energia Ki.',
    equipSlot: 'acessorio',
    statBonus: { velocidade: 6, defesa: 4, energiaKi: 3 },
  },
  pergaminho_esfera: {
    id: 'pergaminho_esfera',
    name: 'Manual: Esfera de Choque',
    category: 'tecnica',
    description: 'Técnica ofensiva de médio alcance que explode ao contato.',
    priceZeni: 450,
    effectText: 'Desbloqueia a técnica Esfera de Choque.',
    techniqueId: 'esfera_solar',
  },
  pergaminho_onda: {
    id: 'pergaminho_onda',
    name: 'Manual: Onda Ultimate',
    category: 'tecnica',
    description: 'Permite canalizar a Onda Ultimate de Felipe.',
    priceZeni: 800,
    effectText: 'Desbloqueia a técnica Onda Ultimate de Felipe.',
    techniqueId: 'onda_ultimate',
  },
  cristal_ki_esmeralda: {
    id: 'cristal_ki_esmeralda',
    name: 'Cristal de Ki Esmeralda',
    category: 'acessorio',
    description: 'Modifica a tonalidade visual das técnicas e auras base de Felipe.',
    priceZeni: 300,
    effectText: 'Libera efeito de energia Verde Esmeralda (#10B981).',
    kiColorUnlock: '#10B981',
  },
  cristal_ki_carmesim: {
    id: 'cristal_ki_carmesim',
    name: 'Cristal de Ki Carmesim',
    category: 'acessorio',
    description: 'Modifica a tonalidade visual das técnicas e auras base de Felipe.',
    priceZeni: 400,
    effectText: 'Libera efeito de energia Vermelho Carmesim (#F43F5E).',
    kiColorUnlock: '#F43F5E',
  },
  medalha_torneio: {
    id: 'medalha_torneio',
    name: 'Credencial do 25º Torneio',
    category: 'missao',
    description: 'Documento oficial que confirma a inscrição no Torneio de Artes Marciais.',
    priceZeni: 0,
    effectText: 'Item de história — garante acesso à Arena do Torneio.',
  },
  amostra_energia_babidi: {
    id: 'amostra_energia_babidi',
    name: 'Fragmento de Energia Majin',
    category: 'missao',
    description: 'Vestígio residual analisado para localizar a nave subterrânea de Babidi.',
    priceZeni: 0,
    effectText: 'Item de missão — ajuda a rastrear a energia de Dabura e Babidi.',
  },
  disfarce_soldado_majin_item: {
    id: 'disfarce_soldado_majin_item',
    name: 'Disfarce: Armadura Majin',
    category: 'acessorio',
    description: 'Uniforme completo dos guardas de Babidi para circular em setores vigiados.',
    priceZeni: 220,
    effectText: 'Libera e equipa o disfarce Soldado Majin em infiltrações.',
  },
  uniforme_escola_discreto_item: {
    id: 'uniforme_escola_discreto_item',
    name: 'Disfarce: Uniforme Escolar',
    category: 'acessorio',
    description: 'Uniforme formal da Escola Estrela Laranja para reduzir suspeita urbana.',
    priceZeni: 150,
    effectText: 'Libera e equipa o Uniforme Discreto em missões na cidade.',
  },
  manto_sombra_item: {
    id: 'manto_sombra_item',
    name: 'Disfarce: Manto Tático',
    category: 'acessorio',
    description: 'Capuz leve que diminui o alcance de detecção de patrulhas e câmeras.',
    priceZeni: 290,
    effectText: 'Libera e equipa o Manto de Reconhecimento para furtividade.',
  },
};

export const SHOP_ITEM_IDS: string[] = [
  'capsula_vida',
  'tonico_ki',
  'semente_deuses',
  'armadura_corporacao',
  'traje_mestre_supremo',
  'pesos_treino',
  'radar_dragao',
  'amuleto_kaioh',
  'pergaminho_esfera',
  'pergaminho_onda',
  'cristal_ki_esmeralda',
  'cristal_ki_carmesim',
  'disfarce_soldado_majin_item',
  'uniforme_escola_discreto_item',
  'manto_sombra_item',
];

export function createInitialInventory(): InventoryItem[] {
  return [
    { ...ITEM_CATALOG.traje_saiyajin_leve, quantity: 1 },
    { ...ITEM_CATALOG.capsula_vida, quantity: 3 },
    { ...ITEM_CATALOG.tonico_ki, quantity: 2 },
    { ...ITEM_CATALOG.semente_deuses, quantity: 1 },
  ];
}

export function addItemToInventory(
  inventory: InventoryItem[],
  itemId: string,
  qty = 1
): InventoryItem[] {
  const def = ITEM_CATALOG[itemId];
  if (!def) return inventory;
  const existing = inventory.find((it) => it.id === itemId);
  if (existing) {
    return inventory.map((it) =>
      it.id === itemId ? { ...it, quantity: it.quantity + qty } : it
    );
  }
  return [...inventory, { ...def, quantity: qty }];
}

export function consumeItemFromInventory(
  inventory: InventoryItem[],
  itemId: string
): InventoryItem[] {
  return inventory
    .map((it) => (it.id === itemId ? { ...it, quantity: it.quantity - 1 } : it))
    .filter((it) => it.quantity > 0 || it.category === 'equipamento' || it.category === 'missao');
}
