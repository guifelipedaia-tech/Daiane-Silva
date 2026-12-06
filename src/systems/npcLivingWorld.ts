import {
  DisguiseId,
  NpcDef,
  PlayerProgress,
  RegionId,
  TimeOfDayPhase,
  WitnessMemoryRecord,
} from '../types/game';

export type NpcActivityKind =
  | 'estudando'
  | 'treinando'
  | 'conversando'
  | 'patrulhando'
  | 'descansando';

export interface NpcScheduleSlot {
  activity: NpcActivityKind;
  activityLabel: string;
  xOffset: number;
  yOffset: number;
  patrolRadius: number;
}

export interface NpcRoutineOutcome {
  x: number;
  y: number;
  activity: NpcActivityKind;
  activityLabel: string;
  patrolRadius: number;
}

export interface DisguiseDef {
  id: DisguiseId;
  name: string;
  shortLabel: string;
  description: string;
  clearanceZone: string;
  stealthBonus: number;
  primaryColor: string;
  accentColor: string;
}

export const DISGUISE_CATALOG: Record<DisguiseId, DisguiseDef> = {
  none: {
    id: 'none',
    name: 'Aparência Normal',
    shortLabel: 'Sem Disfarce',
    description: 'Traje padrão de Felipe Nagatu sem ocultação de identidade.',
    clearanceZone: 'Áreas abertas e aliados',
    stealthBonus: 0,
    primaryColor: '#1D3557',
    accentColor: '#F59E0B',
  },
  disfarce_soldado_majin: {
    id: 'disfarce_soldado_majin',
    name: 'Armadura de Soldado Majin',
    shortLabel: 'Soldado Majin',
    description:
      'Uniforme roxo-escuro com elmo tático roubado dos depósitos de Babidi. Permite circular diante de patrulhas comuns.',
    clearanceZone: 'Nave de Babidi & Terras Devastadas',
    stealthBonus: 0.65,
    primaryColor: '#312E81',
    accentColor: '#A855F7',
  },
  uniforme_escola_discreto: {
    id: 'uniforme_escola_discreto',
    name: 'Uniforme Estrela Laranja',
    shortLabel: 'Aluno Discreto',
    description:
      'Traje escolar completo que reduz suspeitas urbanas durante investigações diurnas.',
    clearanceZone: 'Escola Estrela Laranja & Cidade Satã',
    stealthBonus: 0.45,
    primaryColor: '#1E3A8A',
    accentColor: '#F97316',
  },
  manto_sombra: {
    id: 'manto_sombra',
    name: 'Manto de Reconhecimento',
    shortLabel: 'Manto Tático',
    description:
      'Capuz escuro que reduz a distância de detecção visual em corredores e rondas noturnas.',
    clearanceZone: 'Qualquer zona de infiltração',
    stealthBonus: 0.5,
    primaryColor: '#0F172A',
    accentColor: '#38BDF8',
  },
};

const NPC_ROUTINES: Record<string, Record<TimeOfDayPhase, NpcScheduleSlot>> = {
  npc_gohan_escola: {
    manha: {
      activity: 'estudando',
      activityLabel: 'Revisando cadernos antes da aula',
      xOffset: -24,
      yOffset: -16,
      patrolRadius: 16,
    },
    tarde: {
      activity: 'conversando',
      activityLabel: 'Conversando com colegas no pátio',
      xOffset: 10,
      yOffset: 12,
      patrolRadius: 24,
    },
    entardecer: {
      activity: 'treinando',
      activityLabel: 'Treinando katas após o sinal',
      xOffset: 48,
      yOffset: 24,
      patrolRadius: 34,
    },
    noite: {
      activity: 'descansando',
      activityLabel: 'Voltando para casa após os estudos',
      xOffset: -36,
      yOffset: 28,
      patrolRadius: 14,
    },
  },
  npc_videl_escola: {
    manha: {
      activity: 'conversando',
      activityLabel: 'Observando o movimento da entrada',
      xOffset: -18,
      yOffset: -8,
      patrolRadius: 20,
    },
    tarde: {
      activity: 'treinando',
      activityLabel: 'Praticando controle de Ki no pátio',
      xOffset: 36,
      yOffset: -18,
      patrolRadius: 30,
    },
    entardecer: {
      activity: 'patrulhando',
      activityLabel: 'Em ronda policial pela cidade',
      xOffset: 54,
      yOffset: 16,
      patrolRadius: 42,
    },
    noite: {
      activity: 'descansando',
      activityLabel: 'Descansando após a patrulha noturna',
      xOffset: -22,
      yOffset: 20,
      patrolRadius: 14,
    },
  },
  npc_piccolo_cidade: {
    manha: {
      activity: 'patrulhando',
      activityLabel: 'Sondando o Ki da metrópole em silêncio',
      xOffset: 0,
      yOffset: -24,
      patrolRadius: 22,
    },
    tarde: {
      activity: 'patrulhando',
      activityLabel: 'Vigiando assinaturas de energia estranhas',
      xOffset: 28,
      yOffset: 12,
      patrolRadius: 32,
    },
    entardecer: {
      activity: 'treinando',
      activityLabel: 'Meditando com energia concentrada',
      xOffset: -22,
      yOffset: -18,
      patrolRadius: 12,
    },
    noite: {
      activity: 'patrulhando',
      activityLabel: 'Observando o céu noturno acima dos prédios',
      xOffset: 14,
      yOffset: -26,
      patrolRadius: 26,
    },
  },
  npc_goten_vale: {
    manha: {
      activity: 'estudando',
      activityLabel: 'Fazendo lição de casa com Chi-Chi',
      xOffset: -26,
      yOffset: -20,
      patrolRadius: 14,
    },
    tarde: {
      activity: 'treinando',
      activityLabel: 'Treinando velocidade no quintal',
      xOffset: 24,
      yOffset: 18,
      patrolRadius: 36,
    },
    entardecer: {
      activity: 'conversando',
      activityLabel: 'Combinando corridas com Trunks',
      xOffset: 42,
      yOffset: 6,
      patrolRadius: 28,
    },
    noite: {
      activity: 'descansando',
      activityLabel: 'Descansando em casa após o jantar',
      xOffset: -38,
      yOffset: -16,
      patrolRadius: 12,
    },
  },
  npc_trunks_vale: {
    manha: {
      activity: 'conversando',
      activityLabel: 'Esperando Goten para treinar',
      xOffset: 12,
      yOffset: -12,
      patrolRadius: 20,
    },
    tarde: {
      activity: 'treinando',
      activityLabel: 'Praticando golpes aéreos leves',
      xOffset: 34,
      yOffset: 22,
      patrolRadius: 34,
    },
    entardecer: {
      activity: 'conversando',
      activityLabel: 'Analisando novas técnicas com Goten',
      xOffset: -12,
      yOffset: 16,
      patrolRadius: 22,
    },
    noite: {
      activity: 'descansando',
      activityLabel: 'Preparando-se para voltar à Corporação Cápsula',
      xOffset: 0,
      yOffset: 0,
      patrolRadius: 14,
    },
  },
  npc_vegeta_montanhas: {
    manha: {
      activity: 'treinando',
      activityLabel: 'Treinamento solitário de alta intensidade',
      xOffset: -20,
      yOffset: -18,
      patrolRadius: 28,
    },
    tarde: {
      activity: 'treinando',
      activityLabel: 'Disparando rajadas contra os rochedos',
      xOffset: 28,
      yOffset: 12,
      patrolRadius: 32,
    },
    entardecer: {
      activity: 'treinando',
      activityLabel: 'Meditando sob gravidade mental',
      xOffset: 0,
      yOffset: -10,
      patrolRadius: 16,
    },
    noite: {
      activity: 'patrulhando',
      activityLabel: 'Rastreando energias hostis nas montanhas',
      xOffset: 36,
      yOffset: -22,
      patrolRadius: 36,
    },
  },
  npc_kame_ilha: {
    manha: {
      activity: 'treinando',
      activityLabel: 'Orientando exercícios matinais na praia',
      xOffset: -18,
      yOffset: 14,
      patrolRadius: 20,
    },
    tarde: {
      activity: 'descansando',
      activityLabel: 'Lendo à sombra da Kame House',
      xOffset: 12,
      yOffset: -12,
      patrolRadius: 12,
    },
    entardecer: {
      activity: 'conversando',
      activityLabel: 'Contando histórias antigas perto do mar',
      xOffset: 26,
      yOffset: 18,
      patrolRadius: 16,
    },
    noite: {
      activity: 'descansando',
      activityLabel: 'Descansando ao som das ondas',
      xOffset: 0,
      yOffset: -14,
      patrolRadius: 10,
    },
  },
};

export function getNpcRoutineState(
  npc: NpcDef,
  timeOfDay: TimeOfDayPhase = 'tarde'
): NpcRoutineOutcome {
  const custom = NPC_ROUTINES[npc.id]?.[timeOfDay];
  if (custom) {
    return {
      x: npc.x + custom.xOffset,
      y: npc.y + custom.yOffset,
      activity: custom.activity,
      activityLabel: custom.activityLabel,
      patrolRadius: custom.patrolRadius,
    };
  }
  const fallbackByTime: Record<TimeOfDayPhase, { activity: NpcActivityKind; label: string }> = {
    manha: { activity: 'estudando', label: 'Iniciando as atividades do dia' },
    tarde: { activity: 'conversando', label: 'Acompanhando o movimento local' },
    entardecer: { activity: 'treinando', label: 'Mantendo o preparo físico' },
    noite: { activity: 'descansando', label: 'Em repouso ao cair da noite' },
  };
  const fb = fallbackByTime[timeOfDay];
  return {
    x: npc.x,
    y: npc.y,
    activity: npc.shopNpc ? 'conversando' : fb.activity,
    activityLabel: npc.shopNpc ? 'Atendendo clientes no balcão' : fb.label,
    patrolRadius: npc.shopNpc || npc.interiorId ? 8 : 22,
  };
}

export function getNpcMemoryReaction(
  npc: NpcDef,
  progress: PlayerProgress
): { memoryTag: string | null; reactionLine: string | null } {
  const babidiRecord =
    progress.infiltrationRecords?.infiltracao_nave_babidi ||
    progress.infiltrationRecords?.babidi_ship;
  const suspicion = progress.suspicion ?? 0;
  const witnessCount = (progress.witnessMemories || []).filter((w) => !w.discreet).length;
  const disguised = progress.equippedDisguise && progress.equippedDisguise !== 'none';

  if (disguised && (npc.characterId === 'videl' || npc.characterId === 'gohan' || npc.characterId === 'bulma')) {
    return {
      memoryTag: 'Disfarce Detectado',
      reactionLine:
        npc.characterId === 'videl'
          ? 'Esse uniforme é um disfarce, Felipe? Só tome cuidado para ninguém achar que você invadiu alguma base!'
          : 'Uau, esse disfarce está bem convincente — perfeito para passar despercebido em território inimigo.',
    };
  }

  if (babidiRecord?.completed) {
    if (npc.characterId === 'kaioh' || npc.characterId === 'piccolo' || npc.characterId === 'vegeta') {
      if (babidiRecord.approach === 'silent') {
        return {
          memoryTag: 'Infiltração Silenciosa na Nave',
          reactionLine:
            'Você atravessou os corredores de Babidi sem soar um único alarme e trouxe informações vitais. Controle exemplar de Ki!',
        };
      }
      if (babidiRecord.approach === 'disguise') {
        return {
          memoryTag: 'Infiltração com Disfarce',
          reactionLine:
            'Entrar disfarçado entre os soldados de Babidi exigiu sangue frio. Os documentos recuperados anteciparam o plano de Dabura.',
        };
      }
      return {
        memoryTag: 'Ataque Frontal na Nave',
        reactionLine:
          'Você derrubou as defesas da nave de Babidi à força e resgatou informações valiosas mesmo sob alarme máximo!',
      };
    }
    if (npc.characterId === 'kuririn' || npc.characterId === 'gohan') {
      return {
        memoryTag: 'Lembrança da Nave de Babidi',
        reactionLine:
          babidiRecord.prisonersFreed.length > 0
            ? 'Todos ainda comentam como você libertou o batedor aprisionado dentro da nave de Babidi!'
            : 'Os planos de Dabura que você trouxe da nave mudaram completamente nossa preparação.',
      };
    }
  }

  if (suspicion >= 65 || witnessCount >= 2) {
    if (npc.characterId === 'videl' || npc.characterId === 'erasa' || npc.characterId === 'gohan') {
      return {
        memoryTag: 'Testemunhas na Cidade',
        reactionLine:
          npc.characterId === 'videl'
            ? 'Há relatos de clarões de energia perto da escola, Felipe. Se continuar usando poder sem ocultar o Ki, todos vão ligar os pontos!'
            : 'Alguns alunos comentaram sobre ventanias estranhas quando você passou por perto. Melhor manter o Ki oculto!',
      };
    }
  }

  if ((progress.discreetMissionsCompleted ?? 0) >= 2 && (npc.characterId === 'piccolo' || npc.characterId === 'kame')) {
    return {
      memoryTag: 'Disciplina de Ocultação',
      reactionLine:
        'Tenho notado o quanto você aprendeu a esconder sua presença quando está entre humanos. Isso é maturidade de um verdadeiro guerreiro.',
    };
  }

  return { memoryTag: null, reactionLine: null };
}

export function appendWitnessMemory(
  existing: WitnessMemoryRecord[] | undefined,
  entry: Omit<WitnessMemoryRecord, 'id'>
): WitnessMemoryRecord[] {
  const list = existing ? [...existing] : [];
  const id = `wit_${entry.regionId}_${entry.actorId}_${entry.day}_${entry.discreet ? 'd' : 's'}`;
  if (list.some((item) => item.id === id)) return list;
  const next: WitnessMemoryRecord = { id, ...entry };
  return [next, ...list].slice(0, 16);
}

export function describeTimeActivityBadge(regionId: RegionId, timeOfDay: TimeOfDayPhase): string {
  if (regionId === 'escola_estrela_laranja') {
    if (timeOfDay === 'manha') return 'Aulas & Intervalo';
    if (timeOfDay === 'tarde') return 'Clubes & Quadra';
    if (timeOfDay === 'entardecer') return 'Treino Pós-Aula';
    return 'Campus Silencioso';
  }
  if (regionId === 'terras_babidi') {
    return 'Zona Hostil · Rondas Majin';
  }
  if (timeOfDay === 'noite') return 'Vigília Noturna';
  if (timeOfDay === 'entardecer') return 'Pôr do Sol';
  return 'Rotina Ativa';
}
