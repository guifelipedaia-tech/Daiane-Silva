import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  EyeOff,
  Feather,
  Flame,
  Hand,
  Heart,
  HeartPulse,
  Radar,
  Shield,
  Sparkles,
  UserCheck,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import { TECHNIQUES } from '../combat/techniques';
import { ControlAction, DisguiseId } from '../types/game';

interface MobileTouchControlsProps {
  sceneMode: 'exploration' | 'combat';
  isFlying: boolean;
  hasNearbyPrompt: boolean;
  hasUnlockedTransform: boolean;
  isTransformed: boolean;
  isLimitReady: boolean;
  equippedTechniques: string[];
  signatureTechId?: string;
  cooldowns: Record<string, number>;
  ki: number;
  fusionActive?: boolean;
  kiSuppressed?: boolean;
  equippedDisguise?: DisguiseId;
  showDisguiseButton?: boolean;
  hasTeamAllies?: boolean;
  teamAssistReady?: boolean;
  teamAssistCooldown?: number;
  allyName?: string;
  regenReady?: boolean;
  regenCooldown?: number;
  canRegenerate?: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onActionTap: (action: ControlAction) => void;
  onActionHold: (action: ControlAction, down: boolean) => void;
  onTriggerTechnique: (slotIdx: number) => void;
  onQuickHeal: () => void;
  onToggleKiSuppression?: () => void;
  onTriggerKiSense?: () => void;
  onCycleDisguise?: () => void;
  onTeamAssist?: () => void;
  onPlayerRegenerate?: () => void;
}

interface HoldButtonProps {
  action: ControlAction;
  onHold: (action: ControlAction, down: boolean) => void;
  className: string;
  children: React.ReactNode;
  ariaLabel: string;
}

const HoldActionButton: React.FC<HoldButtonProps> = ({
  action,
  onHold,
  className,
  children,
  ariaLabel,
}) => {
  const pointerIdRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState(false);

  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setPressed(false);
    onHold(action, false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        if (pointerIdRef.current !== null) return;
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressed(true);
        onHold(action, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={() => {
        if (pointerIdRef.current !== null) {
          pointerIdRef.current = null;
          setPressed(false);
          onHold(action, false);
        }
      }}
      className={`touch-game-surface select-none transition-transform duration-75 ${
        pressed ? 'scale-92 brightness-115' : ''
      } ${className}`}
    >
      {children}
    </button>
  );
};

interface TapButtonProps {
  onTap: () => void;
  disabled?: boolean;
  className: string;
  children: React.ReactNode;
  ariaLabel: string;
}

const TapActionButton: React.FC<TapButtonProps> = ({
  onTap,
  disabled,
  className,
  children,
  ariaLabel,
}) => {
  const [pressed, setPressed] = useState(false);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        if (disabled) return;
        setPressed(true);
        onTap();
      }}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className={`touch-game-surface select-none transition-transform duration-75 ${
        pressed ? 'scale-92 brightness-115' : ''
      } ${className}`}
    >
      {children}
    </button>
  );
};

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  sceneMode,
  isFlying,
  hasNearbyPrompt,
  hasUnlockedTransform,
  isTransformed,
  isLimitReady,
  equippedTechniques,
  signatureTechId,
  cooldowns,
  ki,
  fusionActive,
  kiSuppressed,
  equippedDisguise,
  showDisguiseButton,
  hasTeamAllies,
  teamAssistReady,
  teamAssistCooldown,
  allyName,
  regenReady,
  regenCooldown,
  canRegenerate,
  onJoystickMove,
  onActionTap,
  onActionHold,
  onTriggerTechnique,
  onQuickHeal,
  onToggleKiSuppression,
  onTriggerKiSense,
  onCycleDisguise,
  onTeamAssist,
  onPlayerRegenerate,
}) => {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const MAX_RADIUS = 40;

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickMove(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const resetStick = () => {
    joyPointerIdRef.current = null;
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="pointer-events-none flex w-full items-end justify-between gap-2 pt-1">
      {/* LEFT THUMB ZONE: ANALOG VIRTUAL JOYSTICK */}
      <div className="pointer-events-auto flex flex-col items-start gap-2">
        <div
          ref={joyBaseRef}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            if (joyPointerIdRef.current !== null) return;
            joyPointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            setJoyActive(true);
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            updateStickFromClient(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            resetStick();
          }}
          onPointerCancel={(e) => {
            if (joyPointerIdRef.current !== e.pointerId) return;
            resetStick();
          }}
          onLostPointerCapture={resetStick}
          className={`touch-game-surface relative flex h-[116px] w-[116px] sm:h-[128px] sm:w-[128px] items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
            joyActive
              ? 'border-amber-400/70 bg-[#0B101B]/80 shadow-[0_0_24px_rgba(245,158,11,0.22)]'
              : 'border-white/20 bg-[#0B101B]/65'
          }`}
        >
          {/* Subtle cross ticks */}
          <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10" />
          <ArrowUp className="pointer-events-none absolute top-2 h-3 w-3 text-slate-400/70" />
          <ArrowUp className="pointer-events-none absolute bottom-2 h-3 w-3 rotate-180 text-slate-400/70" />
          <ArrowUp className="pointer-events-none absolute left-2 h-3 w-3 -rotate-90 text-slate-400/70" />
          <ArrowUp className="pointer-events-none absolute right-2 h-3 w-3 rotate-90 text-slate-400/70" />

          {/* Movable Thumb Knob */}
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className={`pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border shadow-lg ${
              joyActive
                ? 'border-amber-200 bg-amber-400/90 text-slate-950'
                : 'border-sky-300/50 bg-slate-800/90 text-sky-200'
            }`}
          >
            <div className="h-3.5 w-3.5 rounded-full bg-current opacity-85" />
          </div>
        </div>
      </div>

      {/* RIGHT THUMB ZONE: EXPLORATION OR COMBAT CONTROLS */}
      {sceneMode === 'exploration' ? (
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {onToggleKiSuppression && (
              <TapActionButton
                ariaLabel="Ocultar ou Liberar Ki"
                onTap={onToggleKiSuppression}
                className={`flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[10px] font-bold shadow-lg backdrop-blur-md ${
                  kiSuppressed
                    ? 'border-sky-300 bg-sky-500/25 text-sky-100'
                    : 'border-white/20 bg-[#0B101B]/88 text-slate-200'
                }`}
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>{kiSuppressed ? 'Ki Oculto' : 'Ocultar'}</span>
              </TapActionButton>
            )}

            {onTriggerKiSense && (
              <TapActionButton
                ariaLabel="Rastrear Ki ao redor"
                onTap={onTriggerKiSense}
                className="flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-cyan-400/45 bg-[#0B101B]/88 px-2.5 text-[10px] font-bold text-cyan-200 shadow-lg backdrop-blur-md"
              >
                <Radar className="h-3.5 w-3.5" />
                <span>Sonar</span>
              </TapActionButton>
            )}

            {showDisguiseButton && onCycleDisguise && (
              <TapActionButton
                ariaLabel="Alternar Disfarce"
                onTap={onCycleDisguise}
                className={`flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[10px] font-bold shadow-lg backdrop-blur-md ${
                  equippedDisguise && equippedDisguise !== 'none'
                    ? 'border-violet-300 bg-violet-500/25 text-violet-100'
                    : 'border-white/20 bg-[#0B101B]/88 text-slate-200'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Disfarce</span>
              </TapActionButton>
            )}

            <TapActionButton
              ariaLabel="Usar Cápsula ou Cura"
              onTap={onQuickHeal}
              className="flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-emerald-400/45 bg-[#0B101B]/88 px-2.5 text-[11px] font-bold text-emerald-300 shadow-lg backdrop-blur-md"
            >
              <Heart className="h-4 w-4" />
              <span>Cura</span>
            </TapActionButton>

            {hasUnlockedTransform && (
              <TapActionButton
                ariaLabel="Transformação Saiyajin"
                onTap={() => onActionTap('transform')}
                className={`flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold shadow-lg backdrop-blur-md ${
                  isTransformed || isLimitReady
                    ? 'border-yellow-300 bg-yellow-400 text-slate-950'
                    : 'border-amber-400/45 bg-[#0B101B]/88 text-amber-300'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>SSJ</span>
              </TapActionButton>
            )}
          </div>

          <div className="flex items-center gap-2">
            <HoldActionButton
              action="chargeKi"
              onHold={onActionHold}
              ariaLabel="Carregar Ki"
              className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-sky-400/55 bg-[#0B101B]/88 text-[10px] font-bold text-sky-200 shadow-lg backdrop-blur-md"
            >
              <Flame className="h-4 w-4 text-sky-400" />
              <span>Ki</span>
            </HoldActionButton>

            <TapActionButton
              ariaLabel="Alternar Voo Livre"
              onTap={() => onActionTap('fly')}
              className={`flex h-12 w-12 flex-col items-center justify-center rounded-full border text-[10px] font-bold shadow-lg backdrop-blur-md ${
                isFlying
                  ? 'border-sky-300 bg-sky-500 text-slate-950'
                  : 'border-indigo-400/50 bg-[#0B101B]/88 text-indigo-200'
              }`}
            >
              <Feather className="h-4 w-4" />
              <span>Voar</span>
            </TapActionButton>

            <TapActionButton
              ariaLabel="Interagir"
              onTap={() => onActionTap('interactThrow')}
              className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border text-[10px] font-extrabold shadow-xl backdrop-blur-md ${
                hasNearbyPrompt
                  ? 'border-amber-200 bg-amber-400 text-slate-950 animate-pulse'
                  : 'border-amber-400/60 bg-amber-500/85 text-slate-950'
              }`}
            >
              <Hand className="h-4 w-4" />
              <span>Ação</span>
            </TapActionButton>
          </div>
        </div>
      ) : fusionActive ? null : (
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          {/* Compact Technique Touch Row */}
          <div className="flex flex-wrap justify-end gap-1.5">
            {equippedTechniques.map((techId, idx) => {
              const tech = TECHNIQUES[techId];
              if (!tech) return null;
              const cd = cooldowns[techId] ?? 0;
              const canAfford = ki >= tech.kiCost;
              return (
                <TapActionButton
                  key={`${techId}_${idx}`}
                  disabled={cd > 0 || !canAfford}
                  ariaLabel={`Técnica ${tech.name}`}
                  onTap={() => onTriggerTechnique(idx)}
                  className={`flex h-11 min-w-[66px] max-w-[84px] flex-col items-start justify-center rounded-xl border px-2 py-1 text-left backdrop-blur-md ${
                    cd > 0 || !canAfford
                      ? 'border-white/10 bg-[#0B101B]/70 text-slate-500'
                      : 'border-sky-400/55 bg-[#0B101B]/90 text-white shadow-md'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[9px] font-mono-num">
                    <span className="font-bold text-amber-400">T{idx + 1}</span>
                    <span className="text-sky-300">
                      {cd > 0 ? `${cd.toFixed(0)}s` : `${tech.kiCost}`}
                    </span>
                  </div>
                  <div className="w-full truncate text-[10px] font-semibold leading-tight">
                    {tech.name}
                  </div>
                </TapActionButton>
              );
            })}
            {signatureTechId && TECHNIQUES[signatureTechId] && (() => {
              const sigTech = TECHNIQUES[signatureTechId];
              const cd = cooldowns[sigTech.id] ?? 0;
              const canAfford = ki >= sigTech.kiCost;
              return (
                <TapActionButton
                  key={`mob_sig_${sigTech.id}`}
                  disabled={cd > 0 || !canAfford}
                  ariaLabel={`Técnica Própria ${sigTech.name}`}
                  onTap={() => onTriggerTechnique(4)}
                  className={`flex h-11 min-w-[70px] max-w-[90px] flex-col items-start justify-center rounded-xl border px-2 py-1 text-left backdrop-blur-md ${
                    cd > 0 || !canAfford
                      ? 'border-white/10 bg-[#0B101B]/70 text-slate-500'
                      : 'border-amber-300/75 bg-amber-500/20 text-amber-100 shadow-md'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[9px] font-mono-num">
                    <span className="font-bold text-amber-300">T5·N3</span>
                    <span className="text-sky-200">
                      {cd > 0 ? `${cd.toFixed(0)}s` : `${sigTech.kiCost}`}
                    </span>
                  </div>
                  <div className="w-full truncate text-[10px] font-semibold leading-tight">
                    {sigTech.name}
                  </div>
                </TapActionButton>
              );
            })()}
          </div>

          {/* Utility Row: Regen / Apoio / Agarrar / Voar / Carregar / Transformar */}
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {onPlayerRegenerate && (canRegenerate ?? true) && (
              <TapActionButton
                ariaLabel="Regeneração de Ki e Vida"
                disabled={!regenReady}
                onTap={onPlayerRegenerate}
                className={`flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[10px] font-bold backdrop-blur-md ${
                  regenReady
                    ? 'border-emerald-300/80 bg-emerald-500/25 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                    : 'border-white/10 bg-[#0B101B]/75 text-slate-500'
                }`}
              >
                <HeartPulse className="h-3.5 w-3.5" />
                <span>
                  {regenCooldown && regenCooldown > 0
                    ? `${Math.ceil(regenCooldown)}s`
                    : 'Regen'}
                </span>
              </TapActionButton>
            )}

            {hasTeamAllies && onTeamAssist && (
              <TapActionButton
                ariaLabel={`Assistência em Equipe${allyName ? ` com ${allyName}` : ''}`}
                disabled={!teamAssistReady}
                onTap={onTeamAssist}
                className={`flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[10px] font-bold backdrop-blur-md ${
                  teamAssistReady
                    ? 'border-cyan-300/80 bg-cyan-500/25 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.35)]'
                    : 'border-white/10 bg-[#0B101B]/75 text-slate-500'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>
                  {teamAssistCooldown && teamAssistCooldown > 0
                    ? `${Math.ceil(teamAssistCooldown)}s`
                    : 'Apoio'}
                </span>
              </TapActionButton>
            )}

            <TapActionButton
              ariaLabel="Arremessar de perto"
              onTap={() => onActionTap('interactThrow')}
              className="flex h-11 min-w-[44px] items-center justify-center rounded-xl border border-white/20 bg-[#0B101B]/85 px-2.5 text-[10px] font-bold text-slate-200 backdrop-blur-md"
            >
              Agarrar
            </TapActionButton>

            <TapActionButton
              ariaLabel="Alternar Voo"
              onTap={() => onActionTap('fly')}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border backdrop-blur-md ${
                isFlying
                  ? 'border-sky-300 bg-sky-500 text-slate-950'
                  : 'border-indigo-400/45 bg-[#0B101B]/85 text-indigo-200'
              }`}
            >
              <Feather className="h-4 w-4" />
            </TapActionButton>

            <HoldActionButton
              action="chargeKi"
              onHold={onActionHold}
              ariaLabel="Carregar Ki"
              className="flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border border-emerald-400/50 bg-[#0B101B]/85 px-2.5 text-[10px] font-bold text-emerald-200 backdrop-blur-md"
            >
              <Flame className="h-3.5 w-3.5 text-emerald-300" />
              <span>Ki+</span>
            </HoldActionButton>

            {hasUnlockedTransform && (
              <TapActionButton
                ariaLabel="Transformação Saiyajin"
                onTap={() => onActionTap('transform')}
                className={`flex h-11 min-w-[44px] items-center justify-center gap-1 rounded-xl border px-2.5 text-[11px] font-extrabold backdrop-blur-md ${
                  isTransformed || isLimitReady
                    ? 'border-yellow-200 bg-yellow-400 text-slate-950 shadow-[0_0_16px_rgba(250,204,21,0.55)]'
                    : 'border-amber-400/45 bg-[#0B101B]/85 text-amber-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>SSJ</span>
              </TapActionButton>
            )}
          </div>

          {/* Primary Combat Thumb Arc */}
          <div className="flex items-end gap-2">
            <TapActionButton
              ariaLabel="Z-Vanish ou Esquiva"
              onTap={() => onActionTap('dash')}
              className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-violet-400/60 bg-violet-600/85 text-[9px] font-extrabold text-white shadow-lg"
            >
              <Wind className="h-4 w-4" />
              <span>Vanish</span>
            </TapActionButton>

            <HoldActionButton
              action="block"
              onHold={onActionHold}
              ariaLabel="Defender ou Rebater"
              className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-slate-300/40 bg-slate-700/90 text-[9px] font-extrabold text-white shadow-lg"
            >
              <Shield className="h-4 w-4" />
              <span>Def</span>
            </HoldActionButton>

            <HoldActionButton
              action="kiBlast"
              onHold={onActionHold}
              ariaLabel="Disparo de Ki"
              className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-sky-300/70 bg-sky-500/90 text-[9px] font-extrabold text-slate-950 shadow-lg"
            >
              <Zap className="h-4 w-4" />
              <span>Ki</span>
            </HoldActionButton>

            <HoldActionButton
              action="kick"
              onHold={onActionHold}
              ariaLabel="Chute ou Quebra-Guarda"
              className="flex h-12 w-12 flex-col items-center justify-center rounded-full border border-orange-300/70 bg-orange-500/95 text-[9px] font-extrabold text-slate-950 shadow-lg"
            >
              <span>Chute</span>
            </HoldActionButton>

            <TapActionButton
              ariaLabel="Soco"
              onTap={() => onActionTap('punch')}
              className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-amber-200 bg-amber-500 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.45)]"
            >
              <span>Soco</span>
            </TapActionButton>
          </div>
        </div>
      )}
    </div>
  );
};
