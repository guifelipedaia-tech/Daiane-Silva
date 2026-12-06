import React, { useEffect, useMemo, useState } from 'react';
import { Clapperboard, FastForward, MapPin, Pause, Play, Sparkles } from 'lucide-react';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { DialogueChoice, DialogueSequence, FelipeCustomization } from '../types/game';

interface DialogueOverlayProps {
  sequence: DialogueSequence;
  customization: FelipeCustomization;
  nextStepHint?: string;
  onSelectChoice?: (choice: DialogueChoice, sequenceId: string) => void;
  onComplete: () => void;
}

const MOOD_OVERLAY_BG: Record<NonNullable<DialogueSequence['mood']>, string> = {
  epico:
    'radial-gradient(circle at 50% 30%, rgba(245,158,11,0.26), rgba(2,6,23,0.86) 72%)',
  tenso:
    'radial-gradient(circle at 50% 30%, rgba(225,29,72,0.28), rgba(2,6,23,0.90) 72%)',
  fusao:
    'radial-gradient(circle at 50% 30%, rgba(56,189,248,0.28), rgba(2,6,23,0.86) 72%)',
  sereno:
    'radial-gradient(circle at 50% 30%, rgba(56,189,248,0.16), rgba(2,6,23,0.78) 76%)',
};

const MOOD_ACCENT_BORDER: Record<NonNullable<DialogueSequence['mood']>, string> = {
  epico: 'border-amber-400/50 shadow-[0_0_55px_rgba(245,158,11,0.24)]',
  tenso: 'border-rose-400/50 shadow-[0_0_55px_rgba(225,29,72,0.24)]',
  fusao: 'border-cyan-400/50 shadow-[0_0_55px_rgba(56,189,248,0.24)]',
  sereno: 'border-sky-300/35 shadow-[0_0_45px_rgba(14,165,233,0.16)]',
};

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({
  sequence,
  customization,
  nextStepHint,
  onSelectChoice,
  onComplete,
}) => {
  const [lineIdx, setLineIdx] = useState(0);
  const [pickedByLine, setPickedByLine] = useState<Record<number, string>>({});
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [typedChars, setTypedChars] = useState(0);

  useEffect(() => {
    setLineIdx(0);
    setPickedByLine({});
    setAutoAdvance(false);
    setTypedChars(0);
  }, [sequence.id]);

  const line = sequence.lines[lineIdx];
  const fullText = line?.text || '';
  const isTyping = typedChars < fullText.length;
  const visibleText = isTyping ? fullText.slice(0, typedChars) : fullText;

  // Reset and run typewriter cadence on each line change
  useEffect(() => {
    if (!line) return;
    setTypedChars(0);
    const totalLen = line.text.length;
    if (totalLen === 0) return;
    const stepMs = line.narration ? 18 : 15;
    const interval = window.setInterval(() => {
      setTypedChars((prev) => {
        if (prev >= totalLen) {
          window.clearInterval(interval);
          return totalLen;
        }
        return Math.min(totalLen, prev + 2);
      });
    }, stepMs);
    return () => window.clearInterval(interval);
  }, [lineIdx, sequence.id, line]);

  // Identify previous/counterpart speaker for dramatic two-person anime framing
  const counterpartSpeaker = useMemo(() => {
    if (!line) return null;
    for (let i = lineIdx - 1; i >= 0; i--) {
      const candidate = sequence.lines[i];
      if (!candidate.narration && candidate.speakerId !== line.speakerId) {
        return candidate;
      }
    }
    for (let i = lineIdx + 1; i < sequence.lines.length; i++) {
      const candidate = sequence.lines[i];
      if (!candidate.narration && candidate.speakerId !== line.speakerId) {
        return candidate;
      }
    }
    return null;
  }, [line, lineIdx, sequence.lines]);

  const hasChoices = Boolean(line?.choices && line.choices.length > 0);
  const pickedChoiceId = pickedByLine[lineIdx];
  const needsChoice = hasChoices && !pickedChoiceId;
  const isLast = lineIdx >= sequence.lines.length - 1;
  const isCutscene = Boolean(sequence.isCutscene);
  const mood = sequence.mood || 'sereno';

  const handleNext = () => {
    if (!line) return;
    if (isTyping) {
      setTypedChars(fullText.length);
      return;
    }
    if (needsChoice) return;
    if (isLast) {
      onComplete();
    } else {
      setLineIdx((prev) => prev + 1);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (isTyping) {
          setTypedChars(fullText.length);
          return;
        }
        if (needsChoice) return;
        if (isLast) {
          onComplete();
        } else {
          setLineIdx((prev) => prev + 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isTyping, fullText.length, isLast, needsChoice, onComplete]);

  useEffect(() => {
    if (!autoAdvance || isTyping || needsChoice || !line) return;
    const readMs = Math.max(3600, Math.min(7200, 2200 + line.text.length * 32));
    const timer = window.setTimeout(() => {
      if (isLast) {
        onComplete();
      } else {
        setLineIdx((prev) => prev + 1);
      }
    }, readMs);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, isTyping, lineIdx, isLast, needsChoice, line, onComplete]);

  if (!line) return null;

  const handlePickChoice = (choice: DialogueChoice) => {
    setPickedByLine((prev) => ({ ...prev, [lineIdx]: choice.id }));
    onSelectChoice?.(choice, sequence.id);
    if (isLast) {
      onComplete();
    } else {
      setLineIdx((prev) => prev + 1);
    }
  };

  const backdropStyle = isCutscene ? { background: MOOD_OVERLAY_BG[mood] } : undefined;
  const showSpeedStreaks = isCutscene && (mood === 'epico' || mood === 'tenso' || mood === 'fusao');
  const activeOnRight = line.portraitSide === 'right';
  const showDualStage = isCutscene && !line.narration && counterpartSpeaker !== null;

  return (
    <div
      style={backdropStyle}
      className={`fixed inset-0 z-40 flex flex-col overflow-hidden ${
        isCutscene ? 'justify-between bg-slate-950/82' : 'justify-end bg-slate-950/62'
      } backdrop-blur-[2px]`}
    >
      {/* Subtle Animated Diagonal Anime Speed-Streaks Backdrop */}
      {showSpeedStreaks && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              mood === 'tenso'
                ? 'repeating-linear-gradient(-18deg, transparent 0 36px, rgba(244,63,94,0.22) 36px 38px)'
                : mood === 'fusao'
                ? 'repeating-linear-gradient(-18deg, transparent 0 36px, rgba(56,189,248,0.22) 36px 38px)'
                : 'repeating-linear-gradient(-18deg, transparent 0 36px, rgba(250,204,21,0.20) 36px 38px)',
          }}
        />
      )}

      {/* Top Cinematic Letterbox Bar for Cutscenes */}
      {isCutscene && (
        <div className="relative z-10 flex h-9 sm:h-11 w-full shrink-0 items-center justify-between border-b border-white/10 bg-black px-4 sm:px-8">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-amber-300">
            <Clapperboard className="h-3.5 w-3.5 text-amber-400" />
            <span>{sequence.sceneTag || 'Cutscene da História'}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline font-mono-num text-[10px] uppercase tracking-wider text-slate-400">
              Cena {lineIdx + 1}/{sequence.lines.length}
            </span>
            <button
              type="button"
              onClick={() => setAutoAdvance((a) => !a)}
              className={`inline-flex min-h-[30px] items-center gap-1 rounded border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                autoAdvance
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {autoAdvance ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              Auto
            </button>
          </div>
        </div>
      )}

      <div className={`relative z-10 w-full px-3 sm:px-8 ${isCutscene ? 'my-auto py-2' : 'pb-safe pb-3 sm:pb-8'}`}>
        {/* Dramatic Dual-Speaker Stage Header during Cutscenes */}
        {showDualStage && counterpartSpeaker && (
          <div className="mx-auto mb-2.5 flex w-full max-w-4xl items-end justify-between px-2 sm:px-6 pointer-events-none select-none">
            <div
              className={`flex items-center gap-2.5 transition-all duration-300 ${
                !activeOnRight ? 'scale-105 opacity-100' : 'scale-90 opacity-45 grayscale-[35%]'
              }`}
            >
              <div
                className={`rounded-xl border p-1 bg-[#080D1A]/90 ${
                  !activeOnRight ? 'border-amber-400/75 shadow-[0_0_24px_rgba(250,204,21,0.3)]' : 'border-white/10'
                }`}
              >
                <CharacterPortrait
                  characterId={!activeOnRight ? line.speakerId : counterpartSpeaker.speakerId}
                  expression={!activeOnRight ? line.expression : counterpartSpeaker.expression}
                  customization={customization}
                  size={68}
                />
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {!activeOnRight ? 'Em foco' : 'Ouvindo'}
                </div>
                <div className="font-display text-sm font-bold text-white">
                  {!activeOnRight ? line.speakerName : counterpartSpeaker.speakerName}
                </div>
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-center pb-2">
              <span className="h-[1px] w-24 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
            </div>

            <div
              className={`flex flex-row-reverse items-center gap-2.5 transition-all duration-300 ${
                activeOnRight ? 'scale-105 opacity-100' : 'scale-90 opacity-45 grayscale-[35%]'
              }`}
            >
              <div
                className={`rounded-xl border p-1 bg-[#080D1A]/90 ${
                  activeOnRight ? 'border-amber-400/75 shadow-[0_0_24px_rgba(250,204,21,0.3)]' : 'border-white/10'
                }`}
              >
                <CharacterPortrait
                  characterId={activeOnRight ? line.speakerId : counterpartSpeaker.speakerId}
                  expression={activeOnRight ? line.expression : counterpartSpeaker.expression}
                  customization={customization}
                  size={68}
                />
              </div>
              <div className="hidden sm:block text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {activeOnRight ? 'Em foco' : 'Ouvindo'}
                </div>
                <div className="font-display text-sm font-bold text-white">
                  {activeOnRight ? line.speakerName : counterpartSpeaker.speakerName}
                </div>
              </div>
            </div>
          </div>
        )}

        <div
          onClick={() => {
            if (isTyping) setTypedChars(fullText.length);
          }}
          className={`mx-auto w-full max-w-4xl max-h-[82dvh] overflow-y-auto animate-slide-up rounded-2xl border p-4 sm:p-5 shadow-2xl ${
            isCutscene
              ? `${MOOD_ACCENT_BORDER[mood]} bg-[#090E1D]/96`
              : 'border-white/15 bg-[#0D1322]/96'
          }`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 text-xs text-slate-400">
            <div className="flex items-center gap-2 min-w-0">
              {sequence.sceneTag && !isCutscene && (
                <span className="shrink-0 border-l-2 border-amber-400 pl-2 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {sequence.sceneTag}
                </span>
              )}
              <span className="font-semibold text-amber-400 truncate">{sequence.title}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!isCutscene && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAutoAdvance((a) => !a);
                  }}
                  className={`inline-flex min-h-[28px] items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                    autoAdvance
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 text-slate-400 hover:text-white'
                  }`}
                >
                  <FastForward className="h-3 w-3" />
                  Auto
                </button>
              )}
              <span className="font-mono-num">
                {lineIdx + 1} / {sequence.lines.length}
              </span>
            </div>
          </div>

          {line.narration ? (
            <div className="mt-3 sm:mt-4 rounded-xl border border-amber-400/35 bg-slate-900/85 px-4 py-3.5">
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                Narração · {line.speakerName}
              </div>
              <p className="mt-1.5 min-h-[2.75rem] text-sm sm:text-base italic leading-relaxed text-amber-50">
                “{visibleText}
                {isTyping && <span className="inline-block w-1.5 animate-pulse text-amber-300">|</span>}”
              </p>
            </div>
          ) : (
            <div
              className={`mt-3 sm:mt-4 flex items-start sm:items-center gap-3 sm:gap-4 ${
                activeOnRight ? 'flex-row-reverse text-right' : 'flex-row'
              }`}
            >
              {!showDualStage && (
                <div className="shrink-0 rounded-xl border border-amber-400/35 bg-slate-900/75 p-1">
                  <CharacterPortrait
                    characterId={line.speakerId}
                    expression={line.expression}
                    customization={customization}
                    size={isCutscene ? 72 : 64}
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div
                  className={`flex flex-wrap items-center gap-x-2 ${
                    activeOnRight ? 'justify-end' : ''
                  }`}
                >
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                    {line.speakerName}
                  </h3>
                  <span className="text-xs text-slate-400 capitalize">· {line.expression}</span>
                </div>
                <p className="mt-1.5 sm:mt-2 min-h-[2.75rem] text-sm sm:text-base leading-relaxed text-slate-100">
                  {visibleText}
                  {isTyping && (
                    <span className="ml-0.5 inline-block animate-pulse font-bold text-amber-400">
                      ▌
                    </span>
                  )}
                </p>
              </div>
            </div>
          )}

          {line.choices && line.choices.length > 0 && (
            <div className="mt-3 sm:mt-4 space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Escolha a postura de Felipe</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {line.choices.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() => handlePickChoice(ch)}
                    className={`min-h-[44px] rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      pickedChoiceId === ch.id
                        ? 'border-amber-400 bg-amber-500/20 text-white'
                        : 'border-sky-400/35 bg-sky-500/10 text-slate-100 hover:border-amber-400 hover:bg-amber-500/15'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{ch.label}</div>
                    {ch.hint && (
                      <div className="mt-1 text-[11px] text-amber-300">{ch.hint}</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {nextStepHint && (
            <div
              className={`mt-3 sm:mt-4 flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                isLast
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                  : 'border-sky-400/30 bg-sky-500/10 text-sky-200'
              }`}
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <span className="font-bold uppercase tracking-wide text-amber-300">
                  Destino exato após o diálogo:{' '}
                </span>
                <span className="font-medium">{nextStepHint}</span>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 border-t border-white/10 pt-3">
            {!needsChoice && (
              <button
                onClick={onComplete}
                className="min-h-[44px] rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Pular Cena
              </button>
            )}
            <button
              onClick={handleNext}
              disabled={!isTyping && needsChoice}
              className={`min-h-[44px] rounded-lg px-5 py-2 text-xs font-bold ${
                !isTyping && needsChoice
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
              }`}
            >
              {isTyping
                ? 'Revelar Texto'
                : needsChoice
                ? 'Selecione uma escolha acima'
                : isLast
                ? 'Concluir Diálogo & Seguir →'
                : 'Próximo →'}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Cinematic Letterbox Bar for Cutscenes */}
      {isCutscene && (
        <div className="relative z-10 h-7 sm:h-10 w-full shrink-0 border-t border-white/10 bg-black pb-safe" />
      )}
    </div>
  );
};
