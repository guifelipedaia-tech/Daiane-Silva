import {
  DisguiseId,
  InfiltrationAlertState,
  InfiltrationApproach,
  InfiltrationMissionRecord,
  ObstacleRect,
  TransformationId,
} from '../types/game';

export interface InfiltrationGuardDef {
  id: string;
  name: string;
  enemyId: string;
  level: number;
  waypoints: Array<{ x: number; y: number }>;
  speed: number;
  visionRange: number;
  visionFovRad: number;
  pauseAtWaypointSec: number;
  bluffDisguises: DisguiseId[];
}

export interface InfiltrationCameraDef {
  id: string;
  label: string;
  x: number;
  y: number;
  baseAngleRad: number;
  sweepAmpRad: number;
  sweepSpeed: number;
  range: number;
  fovRad: number;
}

export interface InfiltrationTerminalDef {
  id: string;
  label: string;
  x: number;
  y: number;
  unlocksDoorIds: string[];
  disablesCameraIds: string[];
  xpReward: number;
}

export interface InfiltrationDoorDef {
  id: string;
  label: string;
  rect: ObstacleRect;
}

export interface InfiltrationVentDef {
  id: string;
  label: string;
  x: number;
  y: number;
  destX: number;
  destY: number;
}

export interface InfiltrationIntelDef {
  id: string;
  title: string;
  summary: string;
  x: number;
  y: number;
  xpReward: number;
}

export interface InfiltrationPrisonerDef {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  rescueLine: string;
  xpReward: number;
}

export interface InfiltrationSupplyLockerDef {
  id: string;
  label: string;
  x: number;
  y: number;
  disguiseId: DisguiseId;
}

export interface ShipInfiltrationLayout {
  missionId: string;
  interiorId: string;
  title: string;
  width: number;
  height: number;
  guards: InfiltrationGuardDef[];
  cameras: InfiltrationCameraDef[];
  terminals: InfiltrationTerminalDef[];
  doors: InfiltrationDoorDef[];
  vents: InfiltrationVentDef[];
  intels: InfiltrationIntelDef[];
  prisoners: InfiltrationPrisonerDef[];
  lockers: InfiltrationSupplyLockerDef[];
  objectiveSpot: { x: number; y: number; radius: number; label: string };
}

export const BABIDI_SHIP_INFILTRATION: ShipInfiltrationLayout = {
  missionId: 'infiltracao_nave_babidi',
  interiorId: 'bab_nave',
  title: 'Infiltração na Nave de Babidi',
  width: 1480,
  height: 920,
  guards: [
    {
      id: 'guard_hall_west',
      name: 'Sentinela Majin Oeste',
      enemyId: 'pui_pui',
      level: 10,
      waypoints: [
        { x: 150, y: 660 },
        { x: 430, y: 660 },
        { x: 430, y: 455 },
        { x: 150, y: 455 },
      ],
      speed: 78,
      visionRange: 215,
      visionFovRad: 1.05,
      pauseAtWaypointSec: 0.75,
      bluffDisguises: ['disfarce_soldado_majin', 'manto_sombra'],
    },
    {
      id: 'guard_east_hall',
      name: 'Guarda de Patrulha Leste',
      enemyId: 'yakon',
      level: 11,
      waypoints: [
        { x: 1045, y: 665 },
        { x: 1345, y: 665 },
        { x: 1345, y: 430 },
        { x: 1045, y: 430 },
      ],
      speed: 82,
      visionRange: 220,
      visionFovRad: 1.05,
      pauseAtWaypointSec: 0.8,
      bluffDisguises: ['disfarce_soldado_majin'],
    },
    {
      id: 'guard_command_archives',
      name: 'Oficial dos Arquivos',
      enemyId: 'spopovich',
      level: 11,
      waypoints: [
        { x: 1055, y: 170 },
        { x: 1355, y: 170 },
      ],
      speed: 74,
      visionRange: 210,
      visionFovRad: 1.1,
      pauseAtWaypointSec: 1.1,
      bluffDisguises: ['disfarce_soldado_majin'],
    },
    {
      id: 'guard_core_sentinel',
      name: 'Guardião do Casulo',
      enemyId: 'pui_pui',
      level: 12,
      waypoints: [
        { x: 595, y: 270 },
        { x: 885, y: 270 },
      ],
      speed: 88,
      visionRange: 235,
      visionFovRad: 1.12,
      pauseAtWaypointSec: 0.9,
      bluffDisguises: ['disfarce_soldado_majin'],
    },
  ],
  cameras: [
    {
      id: 'cam_main_corridor',
      label: 'Sensor Óptico Central',
      x: 565,
      y: 520,
      baseAngleRad: 1.1,
      sweepAmpRad: 0.72,
      sweepSpeed: 1.05,
      range: 235,
      fovRad: 0.72,
    },
    {
      id: 'cam_east_wing',
      label: 'Câmera Tática Leste',
      x: 1365,
      y: 515,
      baseAngleRad: 2.95,
      sweepAmpRad: 0.68,
      sweepSpeed: 1.15,
      range: 245,
      fovRad: 0.72,
    },
    {
      id: 'cam_core_gate',
      label: 'Varredor do Núcleo',
      x: 740,
      y: 390,
      baseAngleRad: 1.57,
      sweepAmpRad: 0.85,
      sweepSpeed: 1.2,
      range: 230,
      fovRad: 0.75,
    },
  ],
  terminals: [
    {
      id: 'term_west_cells',
      label: 'Terminal de Contenção Oeste',
      x: 410,
      y: 385,
      unlocksDoorIds: ['door_detention'],
      disablesCameraIds: ['cam_main_corridor'],
      xpReward: 65,
    },
    {
      id: 'term_east_core',
      label: 'Terminal de Arquivos Majin',
      x: 1055,
      y: 385,
      unlocksDoorIds: ['door_command'],
      disablesCameraIds: ['cam_east_wing', 'cam_core_gate'],
      xpReward: 75,
    },
  ],
  doors: [
    {
      id: 'door_detention',
      label: 'Comporta da Cela de Detenção',
      rect: {
        id: 'door_detention',
        x: 165,
        y: 315,
        w: 145,
        h: 24,
        kind: 'ship',
        color: '#EF4444',
        label: 'Tranca Majin',
      },
    },
    {
      id: 'door_command',
      label: 'Porta Blindada de Comando',
      rect: {
        id: 'door_command',
        x: 1090,
        y: 265,
        w: 155,
        h: 24,
        kind: 'ship',
        color: '#EF4444',
        label: 'Acesso Restrito',
      },
    },
  ],
  vents: [
    {
      id: 'vent_entry_to_cell',
      label: 'Duto de Manutenção Secreto → Cela',
      x: 560,
      y: 625,
      destX: 115,
      destY: 225,
    },
    {
      id: 'vent_cell_to_entry',
      label: 'Retornar pelo Duto de Manutenção',
      x: 115,
      y: 120,
      destX: 560,
      destY: 675,
    },
  ],
  intels: [
    {
      id: 'intel_mapa_energia',
      title: 'Relatório de Fluxo do Casulo',
      summary:
        'Revela que Babidi precisa de picos de energia pura e agressiva — Ki suprimido passa despercebido pelos sensores.',
      x: 245,
      y: 135,
      xpReward: 80,
    },
    {
      id: 'intel_dossie_dabura',
      title: 'Dossiê Tático de Dabura',
      summary:
        'Documentos secretos detalham os padrões de rajada flamejante e a guarda mágica de Dabura no subsolo.',
      x: 1295,
      y: 135,
      xpReward: 110,
    },
  ],
  prisoners: [
    {
      id: 'prisoner_patrulheiro',
      name: 'Batedor da Patrulha Galáctica',
      role: 'Observador Capturado',
      x: 390,
      y: 155,
      rescueLine:
        'Obrigado por abrir a comporta em silêncio! Leve as anotações da nave para o Supremo Kaioh.',
      xpReward: 130,
    },
  ],
  lockers: [
    {
      id: 'locker_majin_uniform',
      label: 'Armário de Suprimentos Majin',
      x: 575,
      y: 780,
      disguiseId: 'disfarce_soldado_majin',
    },
  ],
  objectiveSpot: {
    x: 740,
    y: 230,
    radius: 72,
    label: 'Núcleo de Energia de Babidi',
  },
};

export function computeKiSignatureRadius(
  kiSuppressed: boolean,
  transformation: TransformationId,
  isChargingKi: boolean,
  isFlying: boolean
): number {
  let base = kiSuppressed ? 56 : 148;
  if (transformation !== 'base') {
    base += kiSuppressed ? 75 : 195;
  }
  if (isChargingKi) {
    base += 165;
  }
  if (isFlying) {
    base += kiSuppressed ? 24 : 52;
  }
  return Math.max(44, Math.min(440, Math.round(base)));
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

export function lineIntersectsObstacleRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: ObstacleRect
): boolean {
  const rx = rect.x;
  const ry = rect.y;
  const rw = rect.w;
  const rh = rect.h;
  if (
    (x1 >= rx && x1 <= rx + rw && y1 >= ry && y1 <= ry + rh) ||
    (x2 >= rx && x2 <= rx + rw && y2 >= ry && y2 <= ry + rh)
  ) {
    return true;
  }
  return (
    segmentsIntersect(x1, y1, x2, y2, rx, ry, rx + rw, ry) ||
    segmentsIntersect(x1, y1, x2, y2, rx + rw, ry, rx + rw, ry + rh) ||
    segmentsIntersect(x1, y1, x2, y2, rx + rw, ry + rh, rx, ry + rh) ||
    segmentsIntersect(x1, y1, x2, y2, rx, ry + rh, rx, ry)
  );
}

export function hasClearLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  obstacles: ObstacleRect[]
): boolean {
  for (const obs of obstacles) {
    if (lineIntersectsObstacleRect(x1, y1, x2, y2, obs)) {
      return false;
    }
  }
  return true;
}

export function normalizeAngleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export interface DetectionCheckInput {
  observerX: number;
  observerY: number;
  facingRad: number;
  visionRange: number;
  visionFovRad: number;
  playerX: number;
  playerY: number;
  kiSignatureRadius: number;
  equippedDisguise: DisguiseId;
  bluffDisguises?: DisguiseId[];
  transformation: TransformationId;
  obstacles: ObstacleRect[];
}

export interface DetectionCheckResult {
  detected: boolean;
  suspicionGainPerSec: number;
  reason: 'clear' | 'vision_cone' | 'ki_spike' | 'disguise_bluff' | 'disguise_exposed';
}

export function evaluateGuardDetection(input: DetectionCheckInput): DetectionCheckResult {
  const dx = input.playerX - input.observerX;
  const dy = input.playerY - input.observerY;
  const dist = Math.hypot(dx, dy);

  const hasClearSight =
    dist <= Math.max(input.visionRange, input.kiSignatureRadius) &&
    hasClearLineOfSight(
      input.observerX,
      input.observerY,
      input.playerX,
      input.playerY,
      input.obstacles
    );

  // Glowing transformed aura blows any disguise immediately within sensor/sight range
  if (input.transformation !== 'base' && dist < input.kiSignatureRadius * 0.95) {
    return {
      detected: true,
      suspicionGainPerSec: 95,
      reason: 'ki_spike',
    };
  }

  // Unsuppressed loud Ki within close acoustic range
  if (dist < input.kiSignatureRadius * 0.62 && input.kiSignatureRadius > 95) {
    return {
      detected: true,
      suspicionGainPerSec: 58,
      reason: 'ki_spike',
    };
  }

  if (dist > input.visionRange || !hasClearSight) {
    return { detected: false, suspicionGainPerSec: 0, reason: 'clear' };
  }

  const angleToPlayer = Math.atan2(dy, dx);
  const diff = normalizeAngleDiff(angleToPlayer, input.facingRad);
  if (diff > input.visionFovRad * 0.5) {
    return { detected: false, suspicionGainPerSec: 0, reason: 'clear' };
  }

  const validBluff =
    input.bluffDisguises?.includes(input.equippedDisguise) &&
    input.transformation === 'base' &&
    input.kiSignatureRadius <= 110;

  if (validBluff) {
    // Disguise fools the guard unless player bumps right into them (< 42px)
    if (dist < 42) {
      return {
        detected: true,
        suspicionGainPerSec: 32,
        reason: 'disguise_exposed',
      };
    }
    return {
      detected: false,
      suspicionGainPerSec: 0,
      reason: 'disguise_bluff',
    };
  }

  const closenessFactor = 1.25 - dist / Math.max(1, input.visionRange);
  return {
    detected: true,
    suspicionGainPerSec: Math.round(46 + closenessFactor * 68),
    reason: 'vision_cone',
  };
}

export function evaluateCameraDetection(input: Omit<DetectionCheckInput, 'bluffDisguises'>): boolean {
  const dx = input.playerX - input.observerX;
  const dy = input.playerY - input.observerY;
  const dist = Math.hypot(dx, dy);
  if (dist > input.visionRange) return false;
  if (
    !hasClearLineOfSight(
      input.observerX,
      input.observerY,
      input.playerX,
      input.playerY,
      input.obstacles
    )
  ) {
    return false;
  }
  const angleToPlayer = Math.atan2(dy, dx);
  if (normalizeAngleDiff(angleToPlayer, input.facingRad) > input.visionFovRad * 0.5) {
    return false;
  }
  // Shadow cloak hides from optical sweeps when crouched/suppressed beyond 85px
  if (input.equippedDisguise === 'manto_sombra' && input.kiSignatureRadius <= 80 && dist > 85) {
    return false;
  }
  return true;
}

export interface InfiltrationOutcomeInput {
  missionId?: string;
  alertTriggeredCount: number;
  guardsDefeatedCount: number;
  equippedDisguise: DisguiseId;
  usedDisguiseBluff: boolean;
  intelIds: string[];
  freedPrisonerIds: string[];
}

export interface InfiltrationOutcomeResult {
  approach: InfiltrationApproach;
  record: InfiltrationMissionRecord;
  xpReward: number;
  zeniReward: number;
  suspicionDelta: number;
  reputationDelta: number;
  witnessSummary: string;
  consequenceNote: string;
}

export function resolveBabidiInfiltrationOutcome(
  input: InfiltrationOutcomeInput
): InfiltrationOutcomeResult {
  const missionId = input.missionId || BABIDI_SHIP_INFILTRATION.missionId;
  const perfectGhost =
    input.alertTriggeredCount === 0 && input.guardsDefeatedCount === 0;

  let approach: InfiltrationApproach = 'combat';
  if (perfectGhost && input.usedDisguiseBluff) {
    approach = 'disguise';
  } else if (perfectGhost) {
    approach = 'silent';
  } else if (input.usedDisguiseBluff && input.guardsDefeatedCount <= 1) {
    approach = 'disguise';
  }

  const bonusCount = input.intelIds.length + input.freedPrisonerIds.length * 2;
  const baseXp = approach === 'silent' ? 260 : approach === 'disguise' ? 235 : 190;
  const baseZeni = approach === 'silent' ? 320 : approach === 'disguise' ? 290 : 210;

  const xpReward = baseXp + bonusCount * 45;
  const zeniReward = baseZeni + bonusCount * 55;
  const suspicionDelta = approach === 'combat' ? 6 : -14;
  const reputationDelta = approach === 'silent' ? 14 : approach === 'disguise' ? 12 : 7;

  const witnessSummary =
    approach === 'silent'
      ? 'Felipe atravessou os corredores da Nave de Babidi sem disparar um único alarme.'
      : approach === 'disguise'
      ? 'Usando disfarce e Ki oculto, Felipe enganou as sentinelas de Babidi nos corredores internos.'
      : 'Felipe rompeu as defesas da Nave de Babidi em confronto aberto contra as sentinelas Majin.';

  const consequenceNote =
    approach === 'silent'
      ? 'O Supremo Kaioh elogiou a disciplina de Ki e o Batedor resgatado compartilhou rotas secretas.'
      : approach === 'disguise'
      ? 'Os soldados de Babidi suspeitam de um infiltrado fantasma entre as próprias fileiras.'
      : 'A nave entrou em alerta tático máximo, mas a equipe obteve informações diretas pela força.';

  const record: InfiltrationMissionRecord = {
    missionId,
    approach,
    intelFound: [...input.intelIds],
    prisonersFreed: [...input.freedPrisonerIds],
    alarmsTriggered: input.alertTriggeredCount,
    completed: true,
    completedAtDay: 1,
  };

  return {
    approach,
    record,
    xpReward,
    zeniReward,
    suspicionDelta,
    reputationDelta,
    witnessSummary,
    consequenceNote,
  };
}

export function formatAlertLabel(alert: InfiltrationAlertState): string {
  if (alert === 'alerta') return 'ALARME ATIVO';
  if (alert === 'desconfiado') return 'ATENÇÃO';
  return 'FURTIVO';
}
