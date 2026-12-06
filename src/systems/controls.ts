import { ControlAction, DifficultyLevel, GameSettings, KeyBindings } from '../types/game';

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  punch: 'KeyJ',
  kick: 'KeyK',
  kiBlast: 'KeyI',
  block: 'KeyL',
  dash: 'Space',
  chargeKi: 'KeyC',
  fly: 'KeyF',
  transform: 'KeyT',
  interactThrow: 'KeyE',
  tech1: 'Digit1',
  tech2: 'Digit2',
  tech3: 'Digit3',
  tech4: 'Digit4',
};

export const KEY_BINDING_PRESETS: Record<
  'classico' | 'setas_zxcv' | 'agil_qer',
  { name: string; desc: string; bindings: KeyBindings }
> = {
  classico: {
    name: 'Clássico (WASD + J/K/I/L)',
    desc: 'Padrão equilibrado para RPG de ação 2D.',
    bindings: { ...DEFAULT_KEY_BINDINGS },
  },
  setas_zxcv: {
    name: 'Setas + ZXCV',
    desc: 'Movimento nas setas e golpes na mão esquerda.',
    bindings: {
      moveUp: 'ArrowUp',
      moveDown: 'ArrowDown',
      moveLeft: 'ArrowLeft',
      moveRight: 'ArrowRight',
      punch: 'KeyZ',
      kick: 'KeyX',
      kiBlast: 'KeyC',
      block: 'KeyV',
      dash: 'ShiftLeft',
      chargeKi: 'KeyA',
      fly: 'KeyF',
      transform: 'KeyT',
      interactThrow: 'KeyE',
      tech1: 'Digit1',
      tech2: 'Digit2',
      tech3: 'Digit3',
      tech4: 'Digit4',
    },
  },
  agil_qer: {
    name: 'Combate Ágil (WASD + Q/R/Espaço)',
    desc: 'Ações principais próximas ao WASD para combos velozes.',
    bindings: {
      moveUp: 'KeyW',
      moveDown: 'KeyS',
      moveLeft: 'KeyA',
      moveRight: 'KeyD',
      punch: 'KeyJ',
      kick: 'KeyK',
      kiBlast: 'KeyQ',
      block: 'ShiftLeft',
      dash: 'Space',
      chargeKi: 'KeyR',
      fly: 'KeyF',
      transform: 'KeyT',
      interactThrow: 'KeyE',
      tech1: 'Digit1',
      tech2: 'Digit2',
      tech3: 'Digit3',
      tech4: 'Digit4',
    },
  },
};

export const CONTROL_ACTION_META: Array<{
  action: ControlAction;
  label: string;
  hint: string;
  category: 'movimento' | 'combate' | 'especiais';
}> = [
  { action: 'moveUp', label: 'Mover para Cima', hint: 'Exploração e arena', category: 'movimento' },
  { action: 'moveDown', label: 'Mover para Baixo', hint: 'Exploração e arena', category: 'movimento' },
  { action: 'moveLeft', label: 'Mover para Esquerda', hint: 'Exploração e arena', category: 'movimento' },
  { action: 'moveRight', label: 'Mover para Direita', hint: 'Exploração e arena', category: 'movimento' },
  { action: 'fly', label: 'Alternar Voo Livre', hint: 'Sobrevoa obstáculos e combate aéreo', category: 'movimento' },
  { action: 'interactThrow', label: 'Interagir / Arremessar', hint: 'Falar com NPCs ou agarrar de perto', category: 'movimento' },
  { action: 'punch', label: 'Soco (Combo Leve)', hint: 'Encadeia até 5 golpes rápidos', category: 'combate' },
  { action: 'kick', label: 'Chute / Golpe Carregado', hint: 'Toque para chute ou segure para Quebra-Guarda', category: 'combate' },
  { action: 'kiBlast', label: 'Disparo de Ki', hint: 'Toque para rajada ou segure para esfera carregada', category: 'combate' },
  { action: 'block', label: 'Defender / Contra-Ataque', hint: 'Na hora exata rebate golpes e disparos de Ki', category: 'combate' },
  { action: 'dash', label: 'Esquiva / Z-Vanish', hint: 'Desliza ou teleporta atrás do inimigo no timing', category: 'combate' },
  { action: 'chargeKi', label: 'Carregar Ki', hint: 'Recupera energia Ki rapidamente', category: 'combate' },
  { action: 'transform', label: 'Transformação Saiyajin', hint: 'Alterna entre Base, SSJ, SSJ2 e Ultimate', category: 'especiais' },
  { action: 'tech1', label: 'Técnica Slot 1', hint: 'Dispara habilidade equipada no slot 1', category: 'especiais' },
  { action: 'tech2', label: 'Técnica Slot 2', hint: 'Dispara habilidade equipada no slot 2', category: 'especiais' },
  { action: 'tech3', label: 'Técnica Slot 3', hint: 'Dispara habilidade equipada no slot 3', category: 'especiais' },
  { action: 'tech4', label: 'Técnica Slot 4', hint: 'Dispara habilidade equipada no slot 4', category: 'especiais' },
];

export const DIFFICULTY_META: Record<
  DifficultyLevel,
  {
    label: string;
    shortDesc: string;
    enemyStatMult: number;
    enemyHpMult: number;
    enemyDamageMult: number;
    aiDecisionMin: number;
    aiDecisionMax: number;
    blockChance: number;
    vanishChance: number;
    rewardMult: number;
  }
> = {
  facil: {
    label: 'Fácil',
    shortDesc: 'Combates acessíveis, inimigos menos agressivos e foco na história.',
    enemyStatMult: 0.9,
    enemyHpMult: 0.9,
    enemyDamageMult: 0.78,
    aiDecisionMin: 0.4,
    aiDecisionMax: 0.68,
    blockChance: 0.16,
    vanishChance: 0.04,
    rewardMult: 1.0,
  },
  normal: {
    label: 'Normal',
    shortDesc: 'Equilíbrio oficial com inimigos ativos em combos, esquivas e Ki.',
    enemyStatMult: 1.12,
    enemyHpMult: 1.15,
    enemyDamageMult: 1.1,
    aiDecisionMin: 0.22,
    aiDecisionMax: 0.42,
    blockChance: 0.34,
    vanishChance: 0.14,
    rewardMult: 1.0,
  },
  dificil: {
    label: 'Difícil',
    shortDesc: 'Inimigos agressivos que pressionam, quebram guarda e usam Z-Vanish (+25% XP/Zeni).',
    enemyStatMult: 1.34,
    enemyHpMult: 1.44,
    enemyDamageMult: 1.35,
    aiDecisionMin: 0.14,
    aiDecisionMax: 0.28,
    blockChance: 0.56,
    vanishChance: 0.34,
    rewardMult: 1.25,
  },
  extremo: {
    label: 'Z-Extremo',
    shortDesc: 'IA implacável sem recuos, com combos contínuos, quebra-guarda e Z-Vanish (+60% XP/Zeni).',
    enemyStatMult: 1.62,
    enemyHpMult: 1.82,
    enemyDamageMult: 1.64,
    aiDecisionMin: 0.08,
    aiDecisionMax: 0.17,
    blockChance: 0.75,
    vanishChance: 0.54,
    rewardMult: 1.6,
  },
};

export function formatKeyCode(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  switch (code) {
    case 'Space':
      return 'Espaço';
    case 'ShiftLeft':
      return 'Shift E';
    case 'ShiftRight':
      return 'Shift D';
    case 'ControlLeft':
      return 'Ctrl E';
    case 'ControlRight':
      return 'Ctrl D';
    case 'AltLeft':
      return 'Alt';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Enter':
      return 'Enter';
    case 'Backspace':
      return 'Back';
    case 'Tab':
      return 'Tab';
    default:
      return code;
  }
}

export function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return coarse || 'ontouchstart' in window || (navigator?.maxTouchPoints ?? 0) > 0;
}

export function normalizeSettings(raw?: Partial<GameSettings> | null): GameSettings {
  const validDiff: DifficultyLevel =
    raw?.difficulty === 'facil' ||
    raw?.difficulty === 'normal' ||
    raw?.difficulty === 'dificil' ||
    raw?.difficulty === 'extremo'
      ? raw.difficulty
      : 'normal';

  return {
    soundEnabled: raw?.soundEnabled ?? true,
    volume: typeof raw?.volume === 'number' ? raw.volume : 0.55,
    showTouchControls:
      typeof raw?.showTouchControls === 'boolean' ? raw.showTouchControls : detectTouchDevice(),
    cameraZoomEffects: raw?.cameraZoomEffects ?? true,
    autoFaceTarget: raw?.autoFaceTarget ?? true,
    graphicsQuality: raw?.graphicsQuality === 'desempenho' ? 'desempenho' : 'alta',
    difficulty: validDiff,
    keyBindings: {
      ...DEFAULT_KEY_BINDINGS,
      ...(raw?.keyBindings || {}),
    },
  };
}
