import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Compass,
  Menu,
  ScrollText,
  Sparkles,
  User,
  Play,
  MapPin,
  Navigation,
  X,
  Lock,
  Clock,
  GitBranch,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Shield,
  Zap,
  Flame,
  HelpCircle,
  Users,
  Swords,
  EyeOff,
  Radar,
  UserCheck,
  HeartPulse,
  ShieldAlert,
} from 'lucide-react';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { TECHNIQUES } from '../combat/techniques';
import {
  TRANSFORMATIONS,
  getNextUnlockedTransformation,
  getTransformationMasteryModifiers,
} from '../combat/transformations';
import { formatKeyCode } from '../systems/controls';
import { formatAlertLabel } from '../systems/infiltration';
import { DISGUISE_CATALOG } from '../systems/npcLivingWorld';
import { getActiveStoryTarget } from '../story/storyContinuation';
import {
  ControlAction,
  DestinationNotice,
  FelipeCustomization,
  FusionDirection,
  GameMode,
  GameSettings,
  HudSnapshot,
  PlayerProgress,
  RegionDef,
  StoryChapter,
} from '../types/game';
import { MobileTouchControls } from './MobileTouchControls';

interface GameHUDProps {
  mode: GameMode;
  sceneMode: 'exploration' | 'combat';
  hud: HudSnapshot;
  progress: PlayerProgress;
  customization: FelipeCustomization;
  region: RegionDef;
  currentChapter: StoryChapter;
  chapterRegionName: string;
  settings: GameSettings;
  destinationBanner: DestinationNotice | null;
  onDismissDestinationBanner: () => void;
  onOpenMenu: (
    tab:
      | 'personagem'
      | 'inventario'
      | 'mapa'
      | 'missoes'
      | 'transformacoes'
      | 'tecnicas'
      | 'habilidades'
      | 'bestiario'
      | 'social'
      | 'config'
  ) => void;
  onTriggerTechnique: (slotIdx: number) => void;
  onActionTap: (action: ControlAction) => void;
  onActionHold: (action: ControlAction, down: boolean) => void;
  onJoystickMove: (x: number, y: number) => void;
  onToggleTouchControls: () => void;
  onQuickHeal: () => void;
  onAdvanceStoryNow: () => void;
  onTravelToChapterRegion: () => void;
  onFusionDirection?: (dir: FusionDirection) => void;
  onSkipBattleScene?: () => void;
  onToggleKiSuppression?: () => void;
  onTriggerKiSense?: () => void;
  onCycleDisguise?: () => void;
  onTeamAssist?: () => void;
  onTapBeamStruggle?: () => void;
  onPlayerRegenerate?: () => void;
}

type QuickTipTabId = 'perfect_guard' | 'z_vanish' | 'combos';

function getArcQuickTipMeta(chapterNumber: number): { arcKey: string; isEarlyArc: boolean } {
  if (chapterNumber <= 14) return { arcKey: 'arc_1', isEarlyArc: chapterNumber <= 2 };
  if (chapterNumber <= 20) return { arcKey: 'arc_2', isEarlyArc: chapterNumber <= 16 };
  if (chapterNumber <= 27) return { arcKey: 'arc_3', isEarlyArc: chapterNumber <= 22 };
  if (chapterNumber <= 37) return { arcKey: 'arc_4', isEarlyArc: chapterNumber <= 29 };
  if (chapterNumber <= 47) return { arcKey: 'arc_5', isEarlyArc: chapterNumber <= 39 };
  return { arcKey: 'arc_6', isEarlyArc: chapterNumber <= 49 };
}

const QUICK_SWIPE_MENUS = [
  {
    id: 'personagem' as const,
    label: 'Personagem',
    icon: User,
    activeClass: 'border-amber-400/70 bg-amber-500/20 text-amber-300',
    iconClass: 'text-amber-400',
  },
  {
    id: 'inventario' as const,
    label: 'Inventário',
    icon: Backpack,
    activeClass: 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300',
    iconClass: 'text-emerald-400',
  },
  {
    id: 'mapa' as const,
    label: 'Mapa',
    icon: Compass,
    activeClass: 'border-sky-400/70 bg-sky-500/20 text-sky-300',
    iconClass: 'text-sky-400',
  },
];

export const GameHUD: React.FC<GameHUDProps> = ({
  mode,
  sceneMode,
  hud,
  progress,
  customization,
  region,
  currentChapter,
  chapterRegionName,
  settings,
  destinationBanner,
  onDismissDestinationBanner,
  onOpenMenu,
  onTriggerTechnique,
  onActionTap,
  onActionHold,
  onJoystickMove,
  onToggleTouchControls,
  onQuickHeal,
  onAdvanceStoryNow,
  onTravelToChapterRegion,
  onFusionDirection,
  onSkipBattleScene,
  onToggleKiSuppression,
  onTriggerKiSense,
  onCycleDisguise,
  onTeamAssist,
  onTapBeamStruggle,
  onPlayerRegenerate,
}) => {
  const [minimapCollapsed, setMinimapCollapsed] = useState(false);
  const [mobileStoryExpanded, setMobileStoryExpanded] = useState(false);
  const [mobileMinimapOpen, setMobileMinimapOpen] = useState(false);
  const [quickMenuIndex, setQuickMenuIndex] = useState(0);
  const [swipeDragX, setSwipeDragX] = useState(0);
  const [swipeToast, setSwipeToast] = useState<string | null>(null);
  const [quickTipsOpen, setQuickTipsOpen] = useState(false);
  const [quickTipTab, setQuickTipTab] = useState<QuickTipTabId>('perfect_guard');

  const swipeStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    time: number;
  } | null>(null);
  const suppressTapAfterSwipeRef = useRef(false);
  const swipeToastTimerRef = useRef<number | null>(null);
  const seenArcTipsRef = useRef<Record<string, boolean>>({});
  const prevZVanishCountRef = useRef<number>(0);
  const zVanishFlashTimerRef = useRef<number | null>(null);
  const [zVanishFlashKey, setZVanishFlashKey] = useState(0);

  useEffect(() => {
    if (sceneMode !== 'combat') {
      prevZVanishCountRef.current = 0;
      setZVanishFlashKey(0);
      if (zVanishFlashTimerRef.current !== null) {
        window.clearTimeout(zVanishFlashTimerRef.current);
        zVanishFlashTimerRef.current = null;
      }
      return;
    }
    const nextCount = hud.zVanishCount ?? 0;
    if (nextCount > prevZVanishCountRef.current) {
      prevZVanishCountRef.current = nextCount;
      setZVanishFlashKey((k) => k + 1);
      if (zVanishFlashTimerRef.current !== null) {
        window.clearTimeout(zVanishFlashTimerRef.current);
      }
      zVanishFlashTimerRef.current = window.setTimeout(() => {
        setZVanishFlashKey(0);
        zVanishFlashTimerRef.current = null;
      }, 340);
    } else if (nextCount < prevZVanishCountRef.current) {
      prevZVanishCountRef.current = nextCount;
    }
  }, [sceneMode, hud.zVanishCount]);

  useEffect(() => {
    return () => {
      if (zVanishFlashTimerRef.current !== null) {
        window.clearTimeout(zVanishFlashTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (sceneMode !== 'combat') {
      setQuickTipsOpen(false);
      return;
    }
    if (mode !== 'STORY') return;
    const { arcKey, isEarlyArc } = getArcQuickTipMeta(currentChapter.number);
    if (isEarlyArc && !seenArcTipsRef.current[arcKey]) {
      seenArcTipsRef.current[arcKey] = true;
      setQuickTipsOpen(true);
    }
  }, [sceneMode, mode, currentChapter.number]);

  const triggerSwipeMenuStep = (delta: 1 | -1) => {
    const total = QUICK_SWIPE_MENUS.length;
    const nextIdx = (quickMenuIndex + delta + total) % total;
    const target = QUICK_SWIPE_MENUS[nextIdx];
    setQuickMenuIndex(nextIdx);
    setSwipeToast(target.label);
    if (swipeToastTimerRef.current !== null) {
      window.clearTimeout(swipeToastTimerRef.current);
    }
    swipeToastTimerRef.current = window.setTimeout(() => {
      setSwipeToast(null);
      swipeToastTimerRef.current = null;
    }, 1100);
    onOpenMenu(target.id);
  };

  const handleHudSwipeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartRef.current !== null) return;
    swipeStartRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
    suppressTapAfterSwipeRef.current = false;
  };

  const handleHudSwipeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      suppressTapAfterSwipeRef.current = true;
      setSwipeDragX(Math.max(-28, Math.min(28, dx * 0.3)));
    }
  };

  const finishHudSwipe = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const start = swipeStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    swipeStartRef.current = null;
    setSwipeDragX(0);

    if (cancelled) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const elapsed = performance.now() - start.time;

    if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25 && elapsed <= 700) {
      triggerSwipeMenuStep(dx < 0 ? 1 : -1);
    }
  };

  const openQuickMenuAt = (idx: number) => {
    if (suppressTapAfterSwipeRef.current) {
      suppressTapAfterSwipeRef.current = false;
      return;
    }
    setQuickMenuIndex(idx);
    onOpenMenu(QUICK_SWIPE_MENUS[idx].id);
  };

  const ssjUnlockEp = TRANSFORMATIONS.ssj.unlockEpisodeNumber ?? 27;
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const kiPct = Math.max(0, Math.min(100, (hud.ki / Math.max(1, hud.maxKi)) * 100));
  const staminaPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const activeTransform = TRANSFORMATIONS[hud.transformation];
  const kb = settings.keyBindings;
  const activeStory = getActiveStoryTarget(progress);
  const isInChapterRegion = region.id === activeStory.regionId;
  const targetRegionLabel = activeStory.regionName || chapterRegionName;

  const activePlayerId =
    sceneMode === 'combat' && hud.playerCharacterId ? hud.playerCharacterId : 'felipe';
  const activePlayerName =
    sceneMode === 'combat' && hud.playerName ? hud.playerName : 'Felipe';
  const activePlayerLevel =
    sceneMode === 'combat' && hud.playerLevel ? hud.playerLevel : progress.level;
  const activeAllowedTransforms =
    sceneMode === 'combat' && hud.allowedTransformations && hud.allowedTransformations.length > 0
      ? hud.allowedTransformations
      : progress.unlockedTransformations;
  const activeTechniques =
    sceneMode === 'combat' && hud.playerTechniques && hud.playerTechniques.length > 0
      ? hud.playerTechniques
      : customization.equippedTechniques;

  const hasUnlockedTransform = activeAllowedTransforms.length > 1;
  const nextTransformId = hasUnlockedTransform
    ? getNextUnlockedTransformation(hud.transformation, activeAllowedTransforms)
    : 'ssj';
  const isMaxTransformed = hasUnlockedTransform && nextTransformId === 'base';
  const targetTransform = isMaxTransformed
    ? activeTransform
    : TRANSFORMATIONS[nextTransformId];
  const activeFormMastery =
    activePlayerId === 'felipe'
      ? getTransformationMasteryModifiers(progress.transformationMastery, hud.transformation)
      : null;
  const targetFormMastery =
    activePlayerId === 'felipe'
      ? getTransformationMasteryModifiers(progress.transformationMastery, targetTransform.id)
      : null;
  const requiredTransformKi = Math.max(
    1,
    isMaxTransformed
      ? Math.round(
          (TRANSFORMATIONS[hud.transformation].minKiToActivate || 35) *
            (activeFormMastery?.activationCostMult ?? 1)
        )
      : Math.round(
          (targetTransform.minKiToActivate || 35) *
            (targetFormMastery?.activationCostMult ?? 1)
        )
  );
  const limitBreakPct = isMaxTransformed
    ? Math.max(0, Math.min(100, (hud.ki / Math.max(1, hud.maxKi)) * 100))
    : Math.max(0, Math.min(100, (hud.ki / requiredTransformKi) * 100));
  const isLimitReady =
    hasUnlockedTransform && !isMaxTransformed && hud.ki >= requiredTransformKi;
  const isTransformedActive = hud.transformation !== 'base';
  const activeSignatureTechId =
    activePlayerId === 'felipe' && hud.transformationMasteryLevel === 3
      ? hud.transformationSignatureTechId
      : undefined;

  const glowTheme =
    targetTransform.id === 'oozaru'
      ? {
          card: 'border-amber-500/90 shadow-[0_0_28px_rgba(217,119,6,0.65)] ring-1 ring-amber-400/60',
          box: 'border-amber-500/85 bg-amber-600/20 shadow-[0_0_18px_rgba(217,119,6,0.65)]',
          bar: 'bg-gradient-to-r from-amber-700 via-orange-500 to-yellow-300',
          text: 'text-amber-200',
        }
      : targetTransform.id === 'ikari'
      ? {
          card: 'border-emerald-400/90 shadow-[0_0_28px_rgba(34,197,94,0.65)] ring-1 ring-lime-300/60',
          box: 'border-emerald-400/85 bg-emerald-500/20 shadow-[0_0_18px_rgba(34,197,94,0.65)]',
          bar: 'bg-gradient-to-r from-emerald-600 via-green-400 to-yellow-200',
          text: 'text-emerald-200',
        }
      : targetTransform.id === 'ssj2'
      ? {
          card: 'border-sky-300/90 shadow-[0_0_28px_rgba(56,189,248,0.65)] ring-1 ring-sky-300/60',
          box: 'border-sky-300/85 bg-sky-500/15 shadow-[0_0_18px_rgba(56,189,248,0.65)]',
          bar: 'bg-gradient-to-r from-blue-600 via-sky-400 to-cyan-100',
          text: 'text-sky-200',
        }
      : targetTransform.id === 'ssj3'
      ? {
          card: 'border-orange-300/95 shadow-[0_0_30px_rgba(245,158,11,0.72)] ring-1 ring-yellow-300/70',
          box: 'border-orange-300/90 bg-orange-500/20 shadow-[0_0_18px_rgba(245,158,11,0.7)]',
          bar: 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-100',
          text: 'text-amber-100',
        }
      : targetTransform.id === 'divino_cosmico'
      ? {
          card: 'border-purple-300/95 shadow-[0_0_32px_rgba(168,85,247,0.72)] ring-1 ring-white/70',
          box: 'border-purple-300/90 bg-purple-500/20 shadow-[0_0_20px_rgba(168,85,247,0.75)]',
          bar: 'bg-gradient-to-r from-purple-600 via-fuchsia-400 to-sky-100',
          text: 'text-purple-100',
        }
      : {
          card: 'border-yellow-300/90 shadow-[0_0_28px_rgba(250,204,21,0.62)] ring-1 ring-amber-300/60',
          box: 'border-yellow-300/85 bg-amber-500/15 shadow-[0_0_18px_rgba(250,204,21,0.65)]',
          bar: 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-100',
          text: 'text-yellow-200',
        };

  const techKeys = [
    formatKeyCode(kb.tech1),
    formatKeyCode(kb.tech2),
    formatKeyCode(kb.tech3),
    formatKeyCode(kb.tech4),
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 pt-safe pb-safe sm:p-4">
      {/* Anime White-Out Flash on Successful Z-Vanish in Combat */}
      {sceneMode === 'combat' && zVanishFlashKey > 0 && (
        <div
          key={`zv_flash_${zVanishFlashKey}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 animate-zvanish-whiteout bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.98)_0%,rgba(224,242,254,0.92)_48%,rgba(255,255,255,0.85)_100%)]"
        />
      )}

      {/* TOP BAR (supports horizontal touch swipe on mobile to switch Personagem / Inventário / Mapa) */}
      <div
        onPointerDown={handleHudSwipeDown}
        onPointerMove={handleHudSwipeMove}
        onPointerUp={(e) => finishHudSwipe(e, false)}
        onPointerCancel={(e) => finishHudSwipe(e, true)}
        className="flex flex-col gap-1.5 sm:gap-2 md:flex-row md:flex-wrap md:items-start md:justify-between md:gap-4 touch-pan-y"
      >
        {/* Mobile Top Row: Player Card + Quick Mobile Buttons (Exploration) OR Player + Enemy (Combat) */}
        <div className="flex items-start justify-between gap-2 md:contents">
          {/* Player Status Panel */}
          <div
            className={`pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-xl border bg-[#0B101B]/92 p-1.5 sm:p-2.5 backdrop-blur-md transition-all duration-300 ${
              isLimitReady || isTransformedActive
                ? glowTheme.card
                : 'border-white/15'
            }`}
          >
            <div className="hidden sm:block shrink-0">
              <CharacterPortrait
                characterId={activePlayerId}
                transformation={hud.transformation}
                customization={activePlayerId === 'felipe' ? customization : undefined}
                size={56}
              />
            </div>
            <div className="w-36 sm:w-60 md:w-72">
              <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs">
                <span className="font-display text-sm sm:text-base font-bold text-white truncate">
                  {activePlayerName} · Nv.{activePlayerLevel}
                </span>
                <span className="font-mono-num text-[10px] sm:text-xs text-amber-400 shrink-0">
                  PL {hud.powerLevel.toLocaleString('pt-BR')}
                </span>
              </div>

              <div className="mt-0.5 sm:mt-1">
                <div className="flex justify-between text-[10px] sm:text-[11px] text-slate-300">
                  <span>Vida</span>
                  <span className="font-mono-num">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-0.5 sm:mt-1">
                <div className="flex justify-between text-[10px] sm:text-[11px] text-slate-300">
                  <span className="truncate">
                    Ki · {activeTransform.shortName}
                    {activeFormMastery
                      ? ` · Nv.${activeFormMastery.level} ${activeFormMastery.tierName}`
                      : ''}
                  </span>
                  <span className="font-mono-num">
                    {hud.ki}/{hud.maxKi}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-sky-400 transition-all duration-100"
                    style={{ width: `${kiPct}%` }}
                  />
                </div>
              </div>

              {sceneMode === 'combat' && (
                <div className="mt-0.5 sm:mt-1">
                  <div className="flex justify-between text-[10px] sm:text-[11px] text-slate-300">
                    <span className="truncate">Stamina</span>
                    <span className="font-mono-num">
                      {hud.stamina}/{hud.maxStamina}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-400 transition-all duration-100"
                      style={{ width: `${staminaPct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Ki Limit Break / Energia de Transformação */}
              <button
                type="button"
                disabled={!hasUnlockedTransform}
                onClick={() => hasUnlockedTransform && onActionTap('transform')}
                title={
                  hasUnlockedTransform
                    ? `Transformar [${formatKeyCode(kb.transform)}]`
                    : `Desbloqueado no Episódio ${ssjUnlockEp} da História`
                }
                className={`mt-1 w-full rounded-lg border px-1.5 py-0.5 sm:px-2 sm:py-1 text-left transition-all duration-200 ${
                  !hasUnlockedTransform
                    ? 'border-white/10 bg-slate-900/70 opacity-80 cursor-default'
                    : isLimitReady
                    ? `${glowTheme.box} animate-limit-glow cursor-pointer`
                    : isMaxTransformed
                    ? `${glowTheme.box} cursor-pointer`
                    : 'border-amber-400/25 bg-slate-900/80 hover:border-amber-400/50 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-bold tracking-wide">
                  <span
                    className={`flex items-center gap-1 truncate ${
                      !hasUnlockedTransform
                        ? 'text-slate-400'
                        : isLimitReady || isMaxTransformed
                        ? glowTheme.text
                        : 'text-amber-300'
                    }`}
                  >
                    {!hasUnlockedTransform ? (
                      <Lock className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-slate-400 shrink-0" />
                    ) : (
                      <Sparkles
                        className={`h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 ${
                          isLimitReady ? 'animate-spin' : ''
                        }`}
                      />
                    )}
                    <span className="hidden sm:inline">Ki Limit Break</span>
                    <span className="sm:hidden">Transform</span>
                  </span>
                  <span
                    className={`font-mono-num truncate ${
                      !hasUnlockedTransform
                        ? 'text-slate-400'
                        : isLimitReady
                        ? `${glowTheme.text} uppercase`
                        : isMaxTransformed
                        ? glowTheme.text
                        : 'text-slate-300'
                    }`}
                  >
                    {!hasUnlockedTransform
                      ? `Ep.${ssjUnlockEp}`
                      : isMaxTransformed
                      ? `${activeTransform.shortName}`
                      : isLimitReady
                      ? `PRONTO ${targetTransform.shortName}`
                      : `${Math.round(hud.ki)}/${requiredTransformKi}`}
                  </span>
                </div>
                <div className="relative mt-0.5 sm:mt-1 h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-slate-950/90">
                  <div
                    className={`relative h-full overflow-hidden rounded-full transition-all duration-150 ${
                      !hasUnlockedTransform
                        ? 'bg-slate-600'
                        : isLimitReady || isMaxTransformed
                        ? glowTheme.bar
                        : 'bg-gradient-to-r from-amber-600 to-yellow-400'
                    }`}
                    style={{ width: `${limitBreakPct}%` }}
                  >
                    {(isLimitReady || isMaxTransformed) && (
                      <div className="animate-limit-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
                    )}
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Mobile Combat Enemy Panel + Allies/Extra Enemies */}
          {sceneMode === 'combat' && hud.enemy && (
            <div className="pointer-events-auto flex flex-col items-end gap-1.5 md:order-2">
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-[#0B101B]/90 p-1.5 sm:p-2.5 backdrop-blur-md">
                <div className="w-32 sm:w-52 md:w-60 text-right">
                  <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs">
                    <span className="font-mono-num text-[10px] sm:text-xs text-rose-300 shrink-0">
                      PL {hud.enemy.powerLevel.toLocaleString('pt-BR')}
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      {hud.teamFormatLabel && (
                        <span className="inline-flex items-center gap-0.5 rounded border border-cyan-400/50 bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-cyan-200 shrink-0">
                          <Users className="h-2.5 w-2.5" />
                          {hud.teamFormatLabel}
                        </span>
                      )}
                      <span className="font-display text-sm sm:text-base font-bold text-white truncate">
                        {hud.enemy.name}
                      </span>
                    </div>
                  </div>
                  <div className="mt-0.5 sm:mt-1">
                    <div className="flex justify-between text-[10px] sm:text-[11px] text-slate-300">
                      <span className="font-mono-num">
                        {hud.enemy.hp}/{hud.enemy.maxHp}
                      </span>
                      <span className="truncate max-w-[110px] sm:max-w-none">
                        {hud.enemy.transformation !== 'base'
                          ? `${TRANSFORMATIONS[hud.enemy.transformation].shortName} · `
                          : ''}
                        {hud.enemy.stageLabel || 'Rival'}
                      </span>
                    </div>
                    <div className="h-2 sm:h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="ml-auto h-full bg-rose-500 transition-all duration-150"
                        style={{
                          width: `${Math.max(0, Math.min(100, (hud.enemy.hp / Math.max(1, hud.enemy.maxHp)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                  {hud.combatTimer !== undefined && (
                    <div className="font-mono-num mt-0.5 sm:mt-1 text-[10px] sm:text-[11px] text-slate-400">
                      {Math.floor(hud.combatTimer)}s
                    </div>
                  )}
                </div>
                <div className="hidden sm:block shrink-0">
                  <CharacterPortrait
                    characterId={hud.enemy.id}
                    transformation={hud.enemy.transformation}
                    size={56}
                  />
                </div>
              </div>

              {/* Extra Enemies & Allies Compact Strips */}
              {((hud.extraEnemies && hud.extraEnemies.length > 0) ||
                (hud.allies && hud.allies.length > 0)) && (
                <div className="flex flex-wrap justify-end gap-1.5 max-w-[290px] sm:max-w-md">
                  {hud.allies?.map((ally, i) => {
                    const allyForm = ally.transformation ?? 'base';
                    const allyFormShort =
                      allyForm !== 'base' ? TRANSFORMATIONS[allyForm]?.shortName : null;
                    const allyKiPct =
                      ally.maxKi && ally.maxKi > 0
                        ? Math.max(0, Math.min(100, ((ally.ki ?? 0) / ally.maxKi) * 100))
                        : null;
                    return (
                      <div
                        key={`ally_${ally.id}_${i}`}
                        className={`flex flex-col gap-0.5 rounded-lg border px-2 py-1 text-[10px] backdrop-blur-md ${
                          ally.ko
                            ? 'border-white/10 bg-slate-900/75 opacity-55'
                            : allyForm !== 'base'
                            ? 'border-amber-300/60 bg-[#0B101B]/92'
                            : 'border-emerald-400/40 bg-[#0B101B]/90'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-emerald-300">Aliado</span>
                          <span className="font-semibold text-white truncate max-w-[70px]">
                            {ally.name}
                          </span>
                          {allyFormShort && (
                            <span className="rounded bg-amber-400/20 border border-amber-300/45 px-1 py-0.2 text-[9px] font-extrabold text-amber-200">
                              {allyFormShort}
                            </span>
                          )}
                          {ally.ko && <span className="font-bold text-rose-400">KO</span>}
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full bg-emerald-400 transition-all duration-150"
                              style={{
                                width: `${Math.max(0, Math.min(100, (ally.hp / Math.max(1, ally.maxHp)) * 100))}%`,
                              }}
                            />
                          </div>
                          {allyKiPct !== null && (
                            <div className="h-1.5 w-10 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full bg-sky-400 transition-all duration-150"
                                style={{ width: `${allyKiPct}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {hud.extraEnemies?.map((ex, i) => (
                    <div
                      key={`ex_${ex.id}_${i}`}
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] backdrop-blur-md ${
                        ex.ko
                          ? 'border-white/10 bg-slate-900/75 opacity-55'
                          : 'border-rose-400/40 bg-[#0B101B]/90'
                      }`}
                    >
                      <span className="font-bold text-rose-300">Alvo</span>
                      <span className="font-semibold text-white truncate max-w-[68px]">{ex.name}</span>
                      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-rose-500"
                          style={{
                            width: `${Math.max(0, Math.min(100, (ex.hp / Math.max(1, ex.maxHp)) * 100))}%`,
                          }}
                        />
                      </div>
                      {ex.ko && <span className="font-bold text-slate-400">KO</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Mobile Compact Quick Menu Strip (< md) */}
          <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/15 bg-[#0B101B]/90 p-1 backdrop-blur-md md:hidden">
            {sceneMode === 'exploration' && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenMenu('missoes')}
                  title="Missões e Episódios"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-amber-300 hover:bg-white/10 cursor-pointer"
                >
                  <ScrollText className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMinimapOpen((v) => !v)}
                  title="Minimapa"
                  className={`flex h-10 w-10 items-center justify-center rounded-lg cursor-pointer ${
                    mobileMinimapOpen ? 'bg-sky-500/20 text-sky-300' : 'text-sky-400 hover:bg-white/10'
                  }`}
                >
                  <Compass className="h-4 w-4" />
                </button>
              </>
            )}
            {sceneMode === 'combat' && (
              <button
                type="button"
                onClick={() => setQuickTipsOpen((v) => !v)}
                title="Guias Rápidos de Combate"
                className={`flex h-10 w-10 items-center justify-center rounded-lg cursor-pointer ${
                  quickTipsOpen ? 'bg-sky-500/25 text-sky-200' : 'text-sky-300 hover:bg-white/10'
                }`}
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTouchControls}
              title={settings.showTouchControls ? 'Ocultar Controles Touch' : 'Mostrar Controles Touch'}
              className={`flex h-10 w-10 items-center justify-center rounded-lg cursor-pointer ${
                settings.showTouchControls ? 'bg-amber-500/20 text-amber-300' : 'text-slate-400 hover:bg-white/10'
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenMenu('config')}
              title="Pausa e Menu"
              className="relative flex h-10 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
              <span className="hidden xs:inline">Menu</span>
              {(progress.skillPoints ?? 0) > 0 && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 font-mono-num text-[10px] font-extrabold text-slate-950">
                  {progress.skillPoints}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Quick-Menu Swipe Bar: Personagem · Inventário · Mapa (< md) */}
        <div
          style={{
            transform: swipeDragX !== 0 ? `translate3d(${swipeDragX}px, 0, 0)` : undefined,
          }}
          className="pointer-events-auto flex items-center justify-between gap-1 rounded-xl border border-white/15 bg-[#0B101B]/90 px-1.5 py-1 backdrop-blur-md shadow-md transition-transform duration-150 md:hidden touch-pan-y"
        >
          <button
            type="button"
            aria-label="Menu rápido anterior"
            onClick={() => triggerSwipeMenuStep(-1)}
            className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="grid flex-1 grid-cols-3 gap-1">
            {QUICK_SWIPE_MENUS.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = quickMenuIndex === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openQuickMenuAt(idx)}
                  className={`flex min-h-[36px] items-center justify-center gap-1 rounded-lg border px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? item.activeClass
                      : 'border-transparent bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${item.iconClass}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Próximo menu rápido"
            onClick={() => triggerSwipeMenuStep(1)}
            className="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile Compact Collapsible Story Bar (< md Exploration) */}
        {sceneMode === 'exploration' && (
          <div className="pointer-events-auto rounded-xl border border-amber-400/35 bg-[#0B101B]/92 px-3 py-1.5 backdrop-blur-md shadow-lg md:hidden">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  if (suppressTapAfterSwipeRef.current) {
                    suppressTapAfterSwipeRef.current = false;
                    return;
                  }
                  setMobileStoryExpanded((v) => !v);
                }}
                className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-bold text-amber-300">
                    {activeStory.kind === 'complete'
                      ? activeStory.arcName
                      : `Ep. ${activeStory.episodeNumber}: ${activeStory.title}`}
                  </div>
                  <div className="truncate text-[10px] text-slate-300">
                    {hud.locationName || region.name} · {activeStory.locationLabel}
                  </div>
                </div>
                {mobileStoryExpanded ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                )}
              </button>
              <button
                type="button"
                onClick={onAdvanceStoryNow}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <Play className="h-3 w-3" />
                <span>{activeStory.kind === 'complete' ? 'Sagas' : `Ep. ${activeStory.episodeNumber}`}</span>
              </button>
            </div>

            {mobileStoryExpanded && (
              <div className="mt-2 space-y-1.5 border-t border-white/10 pt-2 text-[11px]">
                <p className="text-slate-200 leading-snug">{activeStory.objectiveText}</p>
                {activeStory.kind !== 'complete' && (
                  <p className="text-sky-300">
                    {isInChapterRegion
                      ? `Farol Dourado em ${targetRegionLabel} (X:${activeStory.spawnX}, Y:${activeStory.spawnY})`
                      : `Destino: ${targetRegionLabel} (X:${activeStory.spawnX}, Y:${activeStory.spawnY})`}
                  </p>
                )}
                {activeStory.kind !== 'complete' && !isInChapterRegion && (
                  <button
                    type="button"
                    onClick={onTravelToChapterRegion}
                    className="w-full rounded-lg border border-sky-400/40 bg-sky-500/15 py-1.5 text-center font-semibold text-sky-300"
                  >
                    Ir para {targetRegionLabel}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Desktop Story Tracker (md+) */}
        {sceneMode === 'exploration' && (
          <div className="pointer-events-auto hidden md:flex max-w-lg flex-col gap-2 rounded-xl border border-amber-400/35 bg-[#0B101B]/92 px-4 py-2.5 backdrop-blur-md shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
              <span className="font-semibold text-sky-300 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                Local: {hud.locationName || region.name}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-slate-400">
                {hud.timeOfDayLabel && (
                  <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 border border-sky-400/25 px-1.5 py-0.5 text-[10px] font-medium text-sky-200">
                    <Clock className="h-2.5 w-2.5" />
                    {hud.timeOfDayLabel}
                  </span>
                )}
                {hud.weatherLabel && (
                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                    {hud.weatherLabel}
                  </span>
                )}
                <span>{mode === 'STORY' ? 'Modo História' : 'Mundo Aberto'}</span>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-amber-300">
                {activeStory.arcName} — {activeStory.title}
              </div>
              <p className="mt-0.5 text-xs text-slate-200 leading-snug">
                {activeStory.objectiveText}
              </p>
              {activeStory.kind !== 'complete' && (
                <div className="mt-1.5 rounded-lg border border-amber-400/25 bg-slate-900/75 px-2.5 py-1.5 text-[11px]">
                  <div className="font-semibold text-amber-200">
                    Local Exato: {activeStory.locationLabel}
                  </div>
                  <div className="mt-0.5 text-sky-300">
                    {isInChapterRegion
                      ? `Farol Dourado ativo em ${targetRegionLabel} (X:${activeStory.spawnX}, Y:${activeStory.spawnY}) — siga o feixe de luz ou clique abaixo!`
                      : `Portal indicado pelo farol azul → Destino: ${targetRegionLabel} (X:${activeStory.spawnX}, Y:${activeStory.spawnY}).`}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                onClick={onAdvanceStoryNow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                {activeStory.kind === 'complete'
                  ? 'Ver Sagas & Ep. 136+'
                  : `Iniciar Episódio ${activeStory.episodeNumber}`}
              </button>
              {activeStory.kind !== 'complete' && !isInChapterRegion && (
                <button
                  onClick={onTravelToChapterRegion}
                  className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                >
                  Ir para {targetRegionLabel}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop Quick Menu Buttons (md+) */}
        <div className="pointer-events-auto hidden md:flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B101B]/90 p-1.5 backdrop-blur-md md:order-3">
          <button
            onClick={() => onOpenMenu('personagem')}
            title="Personagem e Modificações"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <User className="h-4 w-4 text-amber-400" />
            <span className="hidden xl:inline">Personagem</span>
          </button>
          <button
            onClick={() => onOpenMenu('inventario')}
            title="Inventário e Loja"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Backpack className="h-4 w-4 text-emerald-400" />
            <span className="hidden xl:inline">Itens</span>
          </button>
          <button
            onClick={() => onOpenMenu('mapa')}
            title="Mapa do Mundo"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Compass className="h-4 w-4 text-sky-400" />
            <span className="hidden xl:inline">Mapa</span>
          </button>
          <button
            onClick={() => onOpenMenu('missoes')}
            title="Missões e Episódios"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <ScrollText className="h-4 w-4 text-amber-300" />
            <span className="hidden xl:inline">Missões</span>
          </button>
          <button
            onClick={() => onOpenMenu('transformacoes')}
            title="Transformações Saiyajin"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-yellow-400" />
            <span className="hidden xl:inline">Formas</span>
          </button>
          <button
            onClick={() => onOpenMenu('habilidades')}
            title="Árvore de Habilidades"
            className="relative flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <GitBranch className="h-4 w-4 text-emerald-300" />
            <span className="hidden xl:inline">Habilidades</span>
            {(progress.skillPoints ?? 0) > 0 && (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 font-mono-num text-[10px] font-extrabold text-slate-950 animate-pulse">
                {progress.skillPoints}
              </span>
            )}
          </button>
          <button
            onClick={() => onOpenMenu('bestiario')}
            title="Bestiário de Inimigos Derrotados"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <Swords className="h-4 w-4 text-rose-300" />
            <span className="hidden xl:inline">Bestiário</span>
          </button>
          <button
            onClick={() => onOpenMenu('social')}
            title="Diário, Memórias & Relações"
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <BookOpen className="h-4 w-4 text-violet-300" />
            <span className="hidden xl:inline">Diário</span>
          </button>
          {sceneMode === 'combat' && (
            <button
              onClick={() => setQuickTipsOpen((v) => !v)}
              title="Guias Rápidos de Combate (Perfect Guard, Z-Vanish e Combos)"
              className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium cursor-pointer ${
                quickTipsOpen
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                  : 'text-sky-300 hover:bg-white/10'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              <span className="hidden xl:inline">Guias</span>
            </button>
          )}
          <button
            onClick={onToggleTouchControls}
            title={settings.showTouchControls ? 'Ocultar Controles Touch' : 'Ativar Controles Touch'}
            className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium cursor-pointer ${
              settings.showTouchControls
                ? 'bg-amber-500/20 text-amber-300'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
            <span className="hidden xl:inline">Touch</span>
          </button>
          <button
            onClick={() => onOpenMenu('config')}
            title="Pausa, Controles e Dificuldade"
            className="flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
            <span>Config / Pausa</span>
          </button>
        </div>
      </div>

      {/* CENTER DESTINATION BANNER & WARNINGS / TRAINING / CHALLENGE / HEAVY CHARGE */}
      <div className="flex flex-col items-center gap-1.5 sm:gap-2">
        {sceneMode === 'exploration' && destinationBanner && (
          <div className="pointer-events-auto w-full max-w-xl max-h-[42dvh] overflow-y-auto animate-slide-up rounded-2xl border-2 border-amber-400/70 bg-[#0B101B]/95 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
                  <Navigation className="h-4 w-4 animate-pulse" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                    <span>{destinationBanner.badge}</span>
                    <span className="text-sky-300">· Episódio {destinationBanner.chapterNumber}</span>
                  </div>
                  <div className="mt-0.5 text-xs sm:text-sm font-bold text-white">
                    {destinationBanner.regionName} — {destinationBanner.locationLabel}
                  </div>
                  <p className="mt-0.5 text-[11px] sm:text-xs text-slate-200">
                    {destinationBanner.instruction}
                  </p>
                  <div className="font-mono-num mt-1 text-[10px] sm:text-[11px] text-emerald-300">
                    Farol: X:{destinationBanner.targetX} · Y:{destinationBanner.targetY}
                    {destinationBanner.npcName ? ` · Contato: ${destinationBanner.npcName}` : ''}
                  </div>
                </div>
              </div>
              <button
                onClick={onDismissDestinationBanner}
                title="Fechar aviso"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {sceneMode === 'exploration' && destinationBanner.canStartChapter && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:pl-10">
                {!destinationBanner.isInTargetRegion && (
                  <button
                    onClick={() => {
                      onTravelToChapterRegion();
                      onDismissDestinationBanner();
                    }}
                    className="min-h-[40px] rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                  >
                    Ir para {destinationBanner.regionName} →
                  </button>
                )}
                <button
                  onClick={() => {
                    onDismissDestinationBanner();
                    onAdvanceStoryNow();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Iniciar Episódio {destinationBanner.chapterNumber}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Mobile Floating Minimap when toggled */}
        {sceneMode === 'exploration' && mobileMinimapOpen && !hud.isIndoor && hud.minimap && (
          <div className="pointer-events-auto self-end rounded-xl border border-white/15 bg-[#0B101B]/95 p-2 shadow-xl backdrop-blur-md md:hidden">
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-sky-300">
              <span className="truncate max-w-[110px]">{region.name}</span>
              <button
                type="button"
                onClick={() => setMobileMinimapOpen(false)}
                className="rounded p-1 text-slate-300 hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="relative mt-1 h-[96px] w-[136px] overflow-hidden rounded-lg border border-sky-400/25 bg-[#0D1A2D]">
              {hud.minimap.portals.map((pt, i) => (
                <div
                  key={`mp_${i}`}
                  className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm ${
                    pt.locked ? 'bg-rose-400/80' : 'bg-cyan-400'
                  }`}
                  style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                />
              ))}
              {hud.minimap.npcs.map((n, i) => (
                <div
                  key={`mn_${i}`}
                  className={`absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    n.isShop ? 'bg-emerald-400' : 'bg-slate-100'
                  }`}
                  style={{ left: `${n.x * 100}%`, top: `${n.y * 100}%` }}
                />
              ))}
              {hud.minimap.storyBeacon && (
                <div
                  className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/85 ring-2 ring-amber-200/70 animate-pulse"
                  style={{
                    left: `${hud.minimap.storyBeacon.x * 100}%`,
                    top: `${hud.minimap.storyBeacon.y * 100}%`,
                  }}
                />
              )}
              <div
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-sky-400"
                style={{
                  left: `${hud.minimap.playerNormX * 100}%`,
                  top: `${hud.minimap.playerNormY * 100}%`,
                }}
              />
            </div>
          </div>
        )}

        {swipeToast && (
          <div className="rounded-lg border border-sky-400/50 bg-[#0B101B]/95 px-3 py-1 text-[11px] font-bold text-sky-200 shadow-lg md:hidden">
            Menu rápido: {swipeToast}
          </div>
        )}

        {sceneMode === 'combat' && hud.battleScene?.active && (
          <button
            type="button"
            onClick={() => onSkipBattleScene?.()}
            className="pointer-events-auto relative w-full max-w-2xl overflow-hidden animate-slide-up rounded-2xl border-2 border-amber-400/80 bg-[#090F1E]/95 p-3 sm:px-4 sm:py-3 text-left shadow-[0_0_32px_rgba(245,158,11,0.3)] backdrop-blur-md cursor-pointer"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-b from-amber-400 via-sky-400 to-rose-500"
            />
            <div className="flex items-center gap-3 pl-2">
              <div className="shrink-0">
                <CharacterPortrait
                  characterId={hud.battleScene.speakerId}
                  expression={hud.battleScene.expression}
                  customization={customization}
                  size={52}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shrink-0">
                      {hud.battleScene.badge}
                    </span>
                    <span className="font-display text-base sm:text-lg font-bold text-white truncate">
                      {hud.battleScene.speakerName}
                    </span>
                    {hud.battleScene.phase && (
                      <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-sky-300">
                        {hud.battleScene.phase === 'before'
                          ? 'Abertura'
                          : hud.battleScene.phase === 'during'
                          ? 'Clímax'
                          : 'Desfecho'}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium text-amber-300 shrink-0">
                    Toque para continuar
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm leading-snug text-slate-100">
                  “{hud.battleScene.line}”
                </p>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-100"
                    style={{ width: `${Math.round(hud.battleScene.progressRatio * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </button>
        )}

        {sceneMode === 'combat' && hud.beamStruggle?.active && (
          <div className="pointer-events-auto w-full max-w-lg animate-slide-up rounded-2xl border-2 border-cyan-300/80 bg-[#071021]/95 px-4 py-3 text-center shadow-[0_0_28px_rgba(34,211,238,0.35)] backdrop-blur-md">
            <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider">
              <span className="text-sky-300">Choque de Poderes (Beam Struggle)</span>
              <span className="font-mono-num text-amber-300">
                {hud.beamStruggle.timeLeft.toFixed(1)}s
              </span>
            </div>
            <div className="mt-2 flex h-3 w-full overflow-hidden rounded-md border border-white/20 bg-rose-600/80">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-cyan-300 to-white transition-all duration-75"
                style={{ width: `${Math.round(hud.beamStruggle.playerRatio * 100)}%` }}
              />
            </div>
            {onTapBeamStruggle && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onTapBeamStruggle();
                }}
                onClick={onTapBeamStruggle}
                className="mt-2.5 min-h-[44px] w-full rounded-xl bg-gradient-to-r from-sky-400 to-amber-400 px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg active:scale-95 cursor-pointer"
              >
                IMPULSIONAR KI! [Espaço / E / Toque Rápido]
              </button>
            )}
          </div>
        )}

        {sceneMode === 'exploration' && hud.infiltration?.active && (
          <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-violet-400/55 bg-[#090E1D]/94 px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert
                  className={`h-4 w-4 ${
                    hud.infiltration.alertState === 'alerta'
                      ? 'text-rose-400'
                      : hud.infiltration.alertState === 'desconfiado'
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                  }`}
                />
                <span className="font-bold text-white">{hud.infiltration.zoneName}</span>
              </div>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  hud.infiltration.alertState === 'alerta'
                    ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
                    : hud.infiltration.alertState === 'desconfiado'
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                    : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                }`}
              >
                {formatAlertLabel(hud.infiltration.alertState)} ·{' '}
                {Math.round(hud.infiltration.suspicionMeter)}%
              </span>
            </div>

            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-md bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.infiltration.alertState === 'alerta'
                    ? 'bg-rose-500'
                    : hud.infiltration.alertState === 'desconfiado'
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, hud.infiltration.suspicionMeter))}%` }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
              <span>
                Dossiês:{' '}
                <strong className="font-mono-num text-amber-300">
                  {hud.infiltration.intelCollected}/{hud.infiltration.intelTotal}
                </strong>
                {' · '}Reféns:{' '}
                <strong className="font-mono-num text-emerald-300">
                  {hud.infiltration.prisonersFreed}/{hud.infiltration.prisonersTotal}
                </strong>
                {' · '}Câmeras:{' '}
                <strong className="font-mono-num text-sky-300">
                  {hud.infiltration.camerasDisabled}/{hud.infiltration.camerasTotal}
                </strong>
                {hud.infiltration.secretPassagesFound > 0 && (
                  <>
                    {' · '}Dutos:{' '}
                    <strong className="font-mono-num text-violet-300">
                      {hud.infiltration.secretPassagesFound}
                    </strong>
                  </>
                )}
              </span>
              <span className="text-[10px] text-sky-200">
                {hud.infiltration.kiSuppressed ? 'Ki Oculto' : 'Ki Exposto'} ·{' '}
                {DISGUISE_CATALOG[hud.infiltration.equippedDisguise].shortLabel}
              </span>
            </div>
          </div>
        )}

        {sceneMode === 'combat' && quickTipsOpen && (
          <div className="pointer-events-auto w-full max-w-xl animate-slide-up rounded-2xl border border-sky-400/50 bg-[#0B101B]/95 p-3 sm:p-4 text-xs text-slate-200 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">
                    Guias Rápidos de Combate
                  </div>
                  <div className="text-[10px] text-sky-300 truncate">
                    {mode === 'STORY' ? currentChapter.arcName : 'Manual Tático Saiyajin'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickTipsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Fechar guias rápidos"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setQuickTipTab('perfect_guard')}
                className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                  quickTipTab === 'perfect_guard'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Perfect Guard</span>
              </button>
              <button
                type="button"
                onClick={() => setQuickTipTab('z_vanish')}
                className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                  quickTipTab === 'z_vanish'
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Z-Vanish</span>
              </button>
              <button
                type="button"
                onClick={() => setQuickTipTab('combos')}
                className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                  quickTipTab === 'combos'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Flame className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Combos</span>
              </button>
            </div>

            {quickTipTab === 'perfect_guard' && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-md border border-white/15 bg-slate-900 px-2 py-1 font-semibold text-slate-200">
                    1. Inimigo inicia o ataque
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded-md border border-emerald-400/50 bg-emerald-500/15 px-2 py-1 font-bold text-emerald-200">
                    2. {settings.showTouchControls ? 'Toque [Defesa]' : `Pressione [${formatKeyCode(kb.block)}]`} no impacto
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-1 font-bold text-amber-200">
                    3. 0 Dano + Ki Bônus!
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Defender nos primeiros instantes antes do golpe anula todo o dano, recupera Ki e abre janela imediata para contra-atacar!
                </p>
              </div>
            )}

            {quickTipTab === 'z_vanish' && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-md border border-white/15 bg-slate-900 px-2 py-1 font-semibold text-slate-200">
                    1. Sob ataque ou em perseguição
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded-md border border-sky-400/50 bg-sky-500/15 px-2 py-1 font-bold text-sky-200">
                    2. {settings.showTouchControls ? 'Toque [Z-Vanish]' : `Pressione [${formatKeyCode(kb.dash)}]`}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded-md border border-violet-400/50 bg-violet-500/15 px-2 py-1 font-bold text-violet-200">
                    3. Teleporte às costas!
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Consome Stamina para desaparecer e reaparecer atrás do rival. Use também logo após arremessar o inimigo para continuar o combo no ar!
                </p>
              </div>
            )}

            {quickTipTab === 'combos' && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2 py-1 font-bold text-amber-200">
                    {settings.showTouchControls ? 'Soco ×3' : `${formatKeyCode(kb.punch)} ×3`}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded-md border border-orange-400/45 bg-orange-500/15 px-2 py-1 font-bold text-orange-200">
                    {settings.showTouchControls ? 'Chute / Segurar Chute' : `${formatKeyCode(kb.kick)} (ou Segurar)`}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="rounded-md border border-sky-400/45 bg-sky-500/15 px-2 py-1 font-bold text-sky-200">
                    Técnica [{techKeys[0]}–{techKeys[3]}]
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Encadeie socos rápidos e finalize com Chute ou Técnica de Ki. Segurar o Chute carrega o Quebra-Guarda para destruir bloqueios!
                </p>
              </div>
            )}

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setQuickTipsOpen(false)}
                className="rounded-lg bg-sky-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
              >
                Entendi · Voltar à Luta
              </button>
            </div>
          </div>
        )}

        {((hud.suspicion ?? 0) > 0 || region.id === 'escola_estrela_laranja') && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-amber-400/35 bg-[#0B101B]/92 px-3 py-1.5 text-[11px] backdrop-blur-md">
            <span className="font-bold text-amber-200">Suspeita Escolar:</span>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-200 ${
                  (hud.suspicion ?? 0) >= 70
                    ? 'bg-rose-500'
                    : (hud.suspicion ?? 0) >= 40
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.max(0, Math.min(100, hud.suspicion ?? 0))}%` }}
              />
            </div>
            <span className="font-mono-num font-bold text-white">{hud.suspicion ?? 0}%</span>
          </div>
        )}
        {sceneMode === 'combat' && hud.combatObjectiveStatus && (
          <div className="pointer-events-auto w-full max-w-md rounded-xl border border-cyan-400/45 bg-[#0B101B]/92 px-3 py-1.5 text-xs backdrop-blur-md shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-cyan-200 truncate">
                {hud.combatObjectiveStatus.label}
              </span>
              <span className="font-mono-num font-bold text-amber-300 shrink-0">
                {hud.combatObjectiveStatus.timerRemainingSec !== undefined
                  ? `${hud.combatObjectiveStatus.timerRemainingSec}s`
                  : `${hud.combatObjectiveStatus.progressPct}%`}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-150"
                style={{ width: `${hud.combatObjectiveStatus.progressPct}%` }}
              />
            </div>
          </div>
        )}
        {hud.secretWarning && (
          <div className="rounded-lg border border-amber-400/40 bg-[#0B101B]/95 px-3 py-1.5 text-[11px] sm:text-xs font-medium text-amber-300 shadow-lg">
            {hud.secretWarning}
          </div>
        )}
        {hud.lastMoveLabel && sceneMode === 'combat' && (
          <div className="rounded-lg border border-sky-400/45 bg-[#0B101B]/90 px-3 py-1 text-[11px] sm:text-xs font-bold text-sky-300 shadow-lg">
            {hud.lastMoveLabel}
          </div>
        )}
        {hud.heavyChargeRatio && hud.heavyChargeRatio > 0 ? (
          <div className="w-44 sm:w-48 rounded-lg border border-amber-400/50 bg-[#0B101B]/90 px-3 py-1.5 text-center">
            <div className="text-[11px] font-bold text-amber-300">Carregando Quebra-Guarda...</div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${Math.round(hud.heavyChargeRatio * 100)}%` }}
              />
            </div>
          </div>
        ) : null}
        {hud.trainingStatus && (
          <div className="rounded-lg border border-sky-400/40 bg-[#0B101B]/90 px-3 py-1.5 text-xs text-slate-200">
            <span className="font-semibold text-sky-300">{hud.trainingStatus.title}: </span>
            <span className="font-mono-num">
              {hud.trainingStatus.current}/{hud.trainingStatus.target}
            </span>
          </div>
        )}
        {hud.challengeStatus && (
          <div className="rounded-lg border border-rose-400/40 bg-[#0B101B]/90 px-3 py-1.5 text-xs text-slate-200">
            <span className="font-semibold text-rose-300">{hud.challengeStatus.title} · </span>
            <span>{hud.challengeStatus.ruleLabel}</span>
          </div>
        )}
        {sceneMode === 'combat' && hud.fusionRhythm?.active && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-[#0B101B]/92 px-3 py-2 sm:px-4 text-xs text-slate-200 shadow-lg backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <span className="font-bold text-cyan-300">
                ⚡ Dança da Fusão · Toque no ritmo
              </span>
              <span className="font-mono-num text-[11px] text-emerald-300">
                Perf: {hud.fusionRhythm.perfectHits}
              </span>
              <span className="font-mono-num text-[11px] text-amber-300">
                Leves: {hud.fusionRhythm.minorMistakes}
              </span>
              <span className="font-mono-num text-[11px] text-rose-300">
                Erros: {hud.fusionRhythm.misses}
              </span>
            </div>
            {onFusionDirection && (
              <div className="flex items-center gap-2 pt-0.5">
                {(
                  [
                    { dir: 'left', label: '←', keyHint: 'A' },
                    { dir: 'up', label: '↑', keyHint: 'W' },
                    { dir: 'down', label: '↓', keyHint: 'S' },
                    { dir: 'right', label: '→', keyHint: 'D' },
                  ] as const
                ).map((btn) => {
                  const isExpected = hud.fusionRhythm?.expectedDir === btn.dir;
                  return (
                    <button
                      key={btn.dir}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        onFusionDirection(btn.dir);
                      }}
                      className={`touch-game-surface flex min-h-[46px] min-w-[56px] items-center justify-center gap-1 rounded-xl border px-3 py-1.5 font-mono-num text-sm font-extrabold transition-transform active:scale-92 cursor-pointer ${
                        isExpected
                          ? 'border-amber-300 bg-amber-500/30 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.35)]'
                          : 'border-white/20 bg-slate-900/85 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <span>{btn.label}</span>
                      <span className="hidden sm:inline text-xs opacity-75">{btn.keyHint}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM BAR */}
      <div className="flex flex-col gap-2">
        {/* Combo / Prompt Banner positioned cleanly above touch pads */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            {sceneMode === 'combat' && hud.comboCount > 1 && (
              <div className="rounded-lg border border-amber-400/50 bg-[#0B101B]/90 px-3 py-1">
                <div className="font-display text-xl sm:text-2xl font-extrabold text-amber-400 font-mono-num">
                  {hud.comboCount} HIT COMBO!
                </div>
              </div>
            )}

            {hud.nearbyPrompt && (
              <button
                type="button"
                onClick={() => onActionTap('interactThrow')}
                className="pointer-events-auto rounded-lg border border-amber-400/60 bg-[#0B101B]/95 px-3.5 py-2 text-left text-xs font-semibold text-amber-300 shadow-lg cursor-pointer"
              >
                {hud.nearbyPrompt}
              </button>
            )}

            {!settings.showTouchControls && (
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="rounded-md border border-white/10 bg-[#0B101B]/85 px-2.5 py-1">
                  {hud.isFlying
                    ? `Modo: Voo Livre [${formatKeyCode(kb.fly)}]`
                    : `Modo: Solo [${formatKeyCode(kb.fly)}]`}
                </span>
                <button
                  onClick={onQuickHeal}
                  className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                >
                  Usar Cápsula / Cura
                </button>
                {sceneMode === 'exploration' && onToggleKiSuppression && (
                  <button
                    type="button"
                    onClick={onToggleKiSuppression}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold cursor-pointer ${
                      hud.kiSuppressed
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                        : 'border-white/15 bg-[#0B101B]/85 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    {hud.kiSuppressed ? 'Ki Oculto [K]' : 'Ocultar Ki [K]'}
                  </button>
                )}
                {sceneMode === 'exploration' && onTriggerKiSense && (
                  <button
                    type="button"
                    onClick={onTriggerKiSense}
                    className="inline-flex items-center gap-1 rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    <Radar className="h-3.5 w-3.5" />
                    Rastrear Ki [R]
                  </button>
                )}
                {sceneMode === 'exploration' &&
                  onCycleDisguise &&
                  ((progress.unlockedDisguises?.length ?? 0) > 0 || hud.infiltration?.active) && (
                    <button
                      type="button"
                      onClick={onCycleDisguise}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold cursor-pointer ${
                        hud.equippedDisguise && hud.equippedDisguise !== 'none'
                          ? 'border-violet-400/60 bg-violet-500/20 text-violet-200'
                          : 'border-white/15 bg-[#0B101B]/85 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Disfarce: {DISGUISE_CATALOG[hud.equippedDisguise ?? 'none'].shortLabel}
                    </button>
                  )}
                {sceneMode === 'combat' && onPlayerRegenerate && (hud.canRegenerate ?? true) && (
                  <button
                    type="button"
                    disabled={!hud.regenReady}
                    onClick={onPlayerRegenerate}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold ${
                      hud.regenReady
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 cursor-pointer'
                        : 'border-white/10 bg-[#0B101B]/75 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <HeartPulse className="h-3.5 w-3.5" />
                    {hud.regenCooldown && hud.regenCooldown > 0
                      ? `Regen (${Math.ceil(hud.regenCooldown)}s) [H]`
                      : 'Regenerar [H]'}
                  </button>
                )}
                {sceneMode === 'combat' &&
                  hud.allies &&
                  hud.allies.length > 0 &&
                  onTeamAssist && (
                    <button
                      type="button"
                      disabled={!hud.teamAssistReady}
                      onClick={onTeamAssist}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-semibold ${
                        hud.teamAssistReady
                          ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30 cursor-pointer'
                          : 'border-white/10 bg-[#0B101B]/75 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      {hud.teamAssistCooldown && hud.teamAssistCooldown > 0
                        ? `Assistência (${Math.ceil(hud.teamAssistCooldown)}s) [G]`
                        : `Assistência ${hud.allyName || 'Aliado'} [G]`}
                    </button>
                  )}
                {sceneMode === 'combat' && (
                  <span className="hidden lg:inline rounded-md border border-white/10 bg-[#0B101B]/85 px-2.5 py-1 text-[11px] text-slate-400">
                    [{formatKeyCode(kb.punch)}] Soco · [Segurar {formatKeyCode(kb.kick)}] Quebra-Guarda · [{formatKeyCode(kb.dash)}] Z-Vanish
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Desktop Combat Technique Slots (when touch pad isn't rendering them) */}
          {sceneMode === 'combat' && !settings.showTouchControls && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              {activeTechniques.map((techId, idx) => {
                const tech = TECHNIQUES[techId];
                if (!tech) return null;
                const cd = hud.cooldowns[techId] ?? 0;
                const canAfford = hud.ki >= tech.kiCost;
                return (
                  <button
                    key={`${techId}_${idx}`}
                    onClick={() => onTriggerTechnique(idx)}
                    disabled={cd > 0 || !canAfford}
                    className={`flex min-w-[104px] flex-col rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      cd > 0 || !canAfford
                        ? 'border-white/10 bg-[#0B101B]/70 text-slate-500'
                        : 'border-sky-400/40 bg-[#0B101B]/90 text-white hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-num font-bold text-amber-400">[{techKeys[idx]}]</span>
                      <span className="font-mono-num text-sky-300">
                        {cd > 0 ? `${cd.toFixed(1)}s` : `${tech.kiCost} Ki`}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs font-semibold truncate max-w-[120px]">
                      {tech.name}
                    </div>
                  </button>
                );
              })}
              {activeSignatureTechId && TECHNIQUES[activeSignatureTechId] && (() => {
                const sigTech = TECHNIQUES[activeSignatureTechId];
                const cd = hud.cooldowns[sigTech.id] ?? 0;
                const canAfford = hud.ki >= sigTech.kiCost;
                return (
                  <button
                    key={`sig_${sigTech.id}`}
                    onClick={() => onTriggerTechnique(4)}
                    disabled={cd > 0 || !canAfford}
                    title={`Técnica Própria da Maestria Nv.3 (${activeTransform.name})`}
                    className={`flex min-w-[116px] flex-col rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      cd > 0 || !canAfford
                        ? 'border-white/10 bg-[#0B101B]/70 text-slate-500'
                        : 'border-amber-300/75 bg-amber-500/15 text-white hover:border-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.22)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono-num font-bold text-amber-300">[5] Nv.3</span>
                      <span className="font-mono-num text-sky-200">
                        {cd > 0 ? `${cd.toFixed(1)}s` : `${sigTech.kiCost} Ki`}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs font-semibold truncate max-w-[132px] text-amber-100">
                      {sigTech.name}
                    </div>
                  </button>
                );
              })()}
            </div>
          )}

          {/* Desktop Tactical Minimap (md+ Exploration) */}
          {sceneMode === 'exploration' && !hud.isIndoor && hud.minimap && (
            <div className="pointer-events-auto hidden md:block rounded-xl border border-white/15 bg-[#0B101B]/92 p-2 shadow-xl backdrop-blur-md">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <span className="truncate max-w-[100px]">{region.name}</span>
                <button
                  type="button"
                  onClick={() => setMinimapCollapsed((c) => !c)}
                  title={minimapCollapsed ? 'Expandir Minimapa' : 'Recolher Minimapa'}
                  className="rounded p-0.5 text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  {minimapCollapsed ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              {!minimapCollapsed && (
                <div className="mt-1.5">
                  <div className="relative h-[96px] w-[136px] overflow-hidden rounded-lg border border-sky-400/25 bg-[#0D1A2D]">
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)',
                        backgroundSize: '22px 22px',
                      }}
                    />
                    {hud.minimap.portals.map((pt, i) => (
                      <div
                        key={`p_${i}`}
                        title={pt.label}
                        className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm ${
                          pt.locked ? 'bg-rose-400/80' : 'bg-cyan-400'
                        }`}
                        style={{ left: `${pt.x * 100}%`, top: `${pt.y * 100}%` }}
                      />
                    ))}
                    {hud.minimap.props.map((pr, i) => (
                      <div
                        key={`pr_${i}`}
                        title={pr.label}
                        className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-400"
                        style={{ left: `${pr.x * 100}%`, top: `${pr.y * 100}%` }}
                      />
                    ))}
                    {hud.minimap.npcs.map((n, i) => (
                      <div
                        key={`n_${i}`}
                        title={n.name}
                        className={`absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                          n.isShop ? 'bg-emerald-400' : 'bg-slate-100'
                        }`}
                        style={{ left: `${n.x * 100}%`, top: `${n.y * 100}%` }}
                      />
                    ))}
                    {hud.minimap.storyBeacon && (
                      <div
                        title={hud.minimap.storyBeacon.isPortal ? 'Portal da História' : 'Farol do Episódio'}
                        className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/85 ring-2 ring-amber-200/70 animate-pulse"
                        style={{
                          left: `${hud.minimap.storyBeacon.x * 100}%`,
                          top: `${hud.minimap.storyBeacon.y * 100}%`,
                        }}
                      />
                    )}
                    <div
                      title="Felipe Nagatu"
                      className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                      style={{
                        left: `${hud.minimap.playerNormX * 100}%`,
                        top: `${hud.minimap.playerNormY * 100}%`,
                      }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[9px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-sky-400" /> Você
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" /> Ep.
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="inline-block h-1.5 w-1.5 rounded-sm bg-cyan-400" /> Portal
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Full Dual-Thumb Mobile Virtual Controls */}
        {settings.showTouchControls && (
          <MobileTouchControls
            sceneMode={sceneMode}
            isFlying={hud.isFlying}
            hasNearbyPrompt={Boolean(hud.nearbyPrompt)}
            hasUnlockedTransform={hasUnlockedTransform}
            isTransformed={isTransformedActive}
            isLimitReady={isLimitReady}
            equippedTechniques={activeTechniques}
            signatureTechId={activeSignatureTechId}
            cooldowns={hud.cooldowns}
            ki={hud.ki}
            fusionActive={Boolean(hud.fusionRhythm?.active)}
            kiSuppressed={hud.kiSuppressed}
            equippedDisguise={hud.equippedDisguise}
            showDisguiseButton={
              (progress.unlockedDisguises?.length ?? 0) > 0 || Boolean(hud.infiltration?.active)
            }
            hasTeamAllies={Boolean(hud.allies && hud.allies.length > 0)}
            teamAssistReady={hud.teamAssistReady}
            teamAssistCooldown={hud.teamAssistCooldown}
            allyName={hud.allyName}
            regenReady={hud.regenReady}
            regenCooldown={hud.regenCooldown}
            canRegenerate={hud.canRegenerate}
            onJoystickMove={onJoystickMove}
            onActionTap={onActionTap}
            onActionHold={onActionHold}
            onTriggerTechnique={onTriggerTechnique}
            onQuickHeal={onQuickHeal}
            onToggleKiSuppression={onToggleKiSuppression}
            onTriggerKiSense={onTriggerKiSense}
            onCycleDisguise={onCycleDisguise}
            onTeamAssist={onTeamAssist}
            onPlayerRegenerate={onPlayerRegenerate}
          />
        )}
      </div>
    </div>
  );
};
