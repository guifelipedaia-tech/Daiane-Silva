import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  Flame,
  Footprints,
  Radar,
  ShieldAlert,
  Sparkles,
  Target,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { ActivityMiniGameType } from '../types/game';

export interface ActivityCompletionResult {
  won: boolean;
  discreet: boolean;
  suspicionDelta: number;
  score: number;
  summary: string;
}

interface PlayableActivityOverlayProps {
  activityType: ActivityMiniGameType;
  title: string;
  subtitle?: string;
  currentSuspicion: number;
  onComplete: (result: ActivityCompletionResult) => void;
  onCancel: () => void;
}

const SCENERY_META: Record<
  ActivityMiniGameType,
  { roomLabel: string; badgeClass: string; cardBorder: string }
> = {
  class_quiz: {
    roomLabel: 'Cenário: Sala de Aula · Prédio Principal (Escola Estrela Laranja)',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    cardBorder: 'border-sky-400/45',
  },
  math_quiz: {
    roomLabel: 'Cenário: Sala de Aula · Quadro de Matemática',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    cardBorder: 'border-emerald-400/45',
  },
  baseball_hit: {
    roomLabel: 'Cenário: Campo de Beisebol · Escola Estrela Laranja',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    cardBorder: 'border-amber-400/45',
  },
  pe_run: {
    roomLabel: 'Cenário: Ginásio & Pista de Educação Física',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    cardBorder: 'border-emerald-400/45',
  },
  power_suppression: {
    roomLabel: 'Cenário: Controle de Aura & Discrição',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    cardBorder: 'border-cyan-400/45',
  },
  stealth_observe: {
    roomLabel: 'Cenário: Observação Discreta · Pátio e Corredores',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    cardBorder: 'border-amber-400/45',
  },
  ki_track: {
    roomLabel: 'Cenário: Rastreamento de Ki em Campo Aberto',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    cardBorder: 'border-cyan-400/45',
  },
  tournament_signup: {
    roomLabel: 'Cenário: Bastidores do 25º Torneio · Máquina de Soco',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    cardBorder: 'border-sky-400/45',
  },
  goten_trunks_sync: {
    roomLabel: 'Cenário: Sala do Tempo / Treino de Fusão',
    badgeClass: 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200',
    cardBorder: 'border-indigo-400/45',
  },
  oozaru_control: {
    roomLabel: 'Cenário: Planalto Sob Lua Cheia · Controle Oozaru',
    badgeClass: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
    cardBorder: 'border-rose-400/45',
  },
  genki_dama_gather: {
    roomLabel: 'Cenário: Planeta dos Senhores Kaioh · Energia da Terra',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    cardBorder: 'border-sky-400/45',
  },
};

const CLASS_QUESTIONS = [
  {
    q: 'O professor pergunta durante a aula na Escola Estrela Laranja: qual é a função principal das mitocôndrias nas células?',
    options: [
      { label: 'Produzir energia (ATP) para o metabolismo celular', ok: true, suspicious: false },
      { label: 'Armazenar apenas pigmento capilar', ok: false, suspicious: false },
      { label: 'Canalizar ondas de Ki para o espaço', ok: false, suspicious: true },
    ],
  },
  {
    q: 'Videl comenta baixo sobre um livro de física. Como Felipe responde para parecer um aluno comum?',
    options: [
      { label: 'A velocidade média é a distância dividida pelo tempo gasto', ok: true, suspicious: false },
      { label: 'Com Z-Vanish você atravessa o pátio em 0,01 segundos', ok: false, suspicious: true },
      { label: 'A gravidade dobra perto de cápsulas da Corporação', ok: false, suspicious: false },
    ],
  },
  {
    q: 'Na revisão de literatura antes do intervalo, qual postura evita suspeitas da turma?',
    options: [
      { label: 'Responder com calma sem levantar a mesa ao apoiar o cotovelo', ok: true, suspicious: false },
      { label: 'Dobrar a caneta metálica sem perceber enquanto pensa', ok: false, suspicious: true },
      { label: 'Ficar em silêncio absoluto o tempo todo', ok: false, suspicious: false },
    ],
  },
];

const MATH_ROUNDS = [
  { prompt: '18 × 4 − 12 = ?', options: ['60', '56', '64'], answer: '60' },
  { prompt: '(45 + 27) ÷ 9 = ?', options: ['7', '8', '9'], answer: '8' },
  { prompt: '125 − 38 + 13 = ?', options: ['90', '100', '110'], answer: '100' },
  { prompt: '3 × (14 + 6) = ?', options: ['60', '54', '48'], answer: '60' },
];

export const PlayableActivityOverlay: React.FC<PlayableActivityOverlayProps> = ({
  activityType,
  title,
  subtitle,
  currentSuspicion,
  onComplete,
  onCancel,
}) => {
  // Quiz & Math states
  const [stepIdx, setStepIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [suspicionDelta, setSuspicionDelta] = useState(0);
  const [timeLeft, setTimeLeft] = useState(24);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Moving meter / Baseball / Tournament Punch / Ki balance / Genki Dama states
  const [cursor, setCursor] = useState(15); // 0..100
  const [round, setRound] = useState(1);
  const [hits, setHits] = useState(0);
  const [overpowerCount, setOverpowerCount] = useState(0);

  // Power suppression / Oozaru stability
  const [kiLevel, setKiLevel] = useState(50);
  const [stableSec, setStableSec] = useState(0);
  const [holdingSuppress, setHoldingSuppress] = useState(false);

  // PE Run
  const [distance, setDistance] = useState(0);
  const [speedGauge, setSpeedGauge] = useState(40);
  const [obstacleAt, setObstacleAt] = useState(65);
  const [obstaclesCleared, setObstaclesCleared] = useState(0);

  // Stealth Observe & Ki Track
  const [cluesFound, setCluesFound] = useState(0);
  const [watcherAlert, setWatcherAlert] = useState(false);
  const [radarFreq, setRadarFreq] = useState(50);
  const [targetFreq, setTargetFreq] = useState(74);

  // Goten & Trunks Sync
  const [syncSeq] = useState<Array<'Esq' | 'Cima' | 'Dir' | 'Baixo'>>([
    'Esq',
    'Cima',
    'Dir',
    'Baixo',
    'Cima',
    'Dir',
  ]);
  const [syncPos, setSyncPos] = useState(0);
  const [syncScore, setSyncScore] = useState(0);

  // Genki Dama regions
  const [earthEnergy, setEarthEnergy] = useState(18);
  const [regionIndex, setRegionIndex] = useState(0);
  const earthRegions = useMemo(
    () => [
      'Cidade Satã (Videl & Amigos)',
      'Vale Monte Paozu (Família Son)',
      'Ilha do Kame (Mestre Kame & Kuririn)',
      'Corporação Cápsula (Bulma)',
      'Planeta Todo (Voz de Mr. Satan!)',
    ],
    []
  );

  const rafRef = useRef<number | null>(null);
  const dirRef = useRef<1 | -1>(1);
  const completedRef = useRef(false);

  const finishOnce = (result: ActivityCompletionResult) => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete(result);
  };

  // Timer for Math Quiz
  useEffect(() => {
    if (activityType !== 'math_quiz') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          finishOnce({
            won: correctCount >= 2,
            discreet: true,
            suspicionDelta,
            score: correctCount * 25,
            summary: `Aula de Matemática encerrada: ${correctCount}/${MATH_ROUNDS.length} acertos no tempo!`,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [activityType, correctCount, suspicionDelta]);

  // Moving oscillation loop for baseball_hit, tournament_signup, stealth_observe
  useEffect(() => {
    if (
      activityType !== 'baseball_hit' &&
      activityType !== 'tournament_signup' &&
      activityType !== 'stealth_observe'
    ) {
      return;
    }

    let last = performance.now();
    let alertTimer = 0;
    const speed = activityType === 'baseball_hit' ? 115 : activityType === 'tournament_signup' ? 130 : 55;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      setCursor((prev) => {
        let next = prev + dirRef.current * speed * dt;
        if (next >= 100) {
          next = 100;
          dirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          dirRef.current = 1;
        }
        return next;
      });

      if (activityType === 'stealth_observe') {
        alertTimer += dt;
        if (alertTimer >= 2.2) {
          alertTimer = 0;
          setWatcherAlert((v) => !v);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [activityType]);

  // Ki stability loop for power_suppression & oozaru_control
  useEffect(() => {
    if (activityType !== 'power_suppression' && activityType !== 'oozaru_control') return;
    let last = performance.now();
    let drift = 24;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (Math.random() < 0.04) {
        drift = (Math.random() - 0.35) * 44;
      }

      setKiLevel((prev) => {
        const delta = holdingSuppress ? -48 * dt : (22 + drift * 0.4) * dt;
        const next = Math.max(4, Math.min(98, prev + delta));
        if (next >= 32 && next <= 68) {
          setStableSec((s) => {
            const ns = s + dt;
            if (ns >= 9.0) {
              finishOnce({
                won: true,
                discreet: overpowerCount === 0,
                suspicionDelta: overpowerCount * 10 - 8,
                score: 100,
                summary:
                  activityType === 'oozaru_control'
                    ? 'Você manteve a consciência sob a lua cheia e dominou o instinto Oozaru!'
                    : 'Você comprimiu sua aura Saiyajin com precisão sem deixar o Ki vazar!',
              });
            }
            return ns;
          });
        } else if (next > 88) {
          setOverpowerCount((c) => c + (Math.random() < 0.08 ? 1 : 0));
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [activityType, holdingSuppress, overpowerCount]);

  // PE Run loop
  useEffect(() => {
    if (activityType !== 'pe_run') return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSpeedGauge((sp) => Math.max(18, sp - 14 * dt));
      setDistance((d) => {
        const nextD = d + (speedGauge * 0.32) * dt;
        if (nextD >= 100) {
          finishOnce({
            won: true,
            discreet: overpowerCount <= 1,
            suspicionDelta: overpowerCount * 14 - 5,
            score: Math.min(100, 65 + obstaclesCleared * 12),
            summary:
              overpowerCount <= 1
                ? 'Corrida concluída em ritmo atlético humano! Videl não notou velocidade Saiyajin.'
                : 'Você completou a corrida rápido demais e chamou atenção na pista!',
          });
          return 100;
        }
        return nextD;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [activityType, speedGauge, overpowerCount, obstaclesCleared]);

  const handleBaseballSwing = () => {
    // Sweet spot: 48..70 (controlled hit), >82 = superhuman blast (+suspicion)
    if (cursor >= 48 && cursor <= 72) {
      const nextHits = hits + 1;
      setHits(nextHits);
      setFeedback('Rebatida perfeita e controlada! Bola no campo interno sem destruir o taco.');
      if (round >= 3) {
        finishOnce({
          won: true,
          discreet: overpowerCount === 0,
          suspicionDelta: overpowerCount * 18 - 8,
          score: nextHits * 30 + (overpowerCount === 0 ? 20 : 0),
          summary:
            overpowerCount === 0
              ? 'Aula de Beisebol impecável! Você rebateu no tempo certo sem revelar força Saiyajin.'
              : 'Você completou o beisebol, mas algumas rebatidas fortes levantaram suspeita!',
        });
      } else {
        setRound((r) => r + 1);
      }
    } else if (cursor > 78) {
      setOverpowerCount((c) => c + 1);
      setSuspicionDelta((s) => s + 18);
      setFeedback('FORÇA DEMAIS! A bola saiu como um cometa — Videl e os colegas arregalaram os olhos!');
      if (round >= 3) {
        finishOnce({
          won: true,
          discreet: false,
          suspicionDelta: suspicionDelta + 18,
          score: 65,
          summary: 'Você rebateu a bola longe até demais — o Medidor de Suspeita subiu!',
        });
      } else {
        setRound((r) => r + 1);
      }
    } else {
      setFeedback('Faltou precisão no swing! Aguarde a zona verde (48%–72%) e bata novamente.');
      if (round >= 3) {
        finishOnce({
          won: hits >= 1,
          discreet: overpowerCount === 0,
          suspicionDelta,
          score: hits * 25,
          summary: `Aula de Beisebol encerrada com ${hits}/3 rebatidas limpas.`,
        });
      } else {
        setRound((r) => r + 1);
      }
    }
  };

  const handleTournamentPunch = () => {
    // Ideal human score: 42..72 (118..148 pts on machine). >76 breaks machine limit -> suspicion!
    if (cursor >= 42 && cursor <= 74) {
      const machinePts = Math.round(95 + cursor * 0.72);
      finishOnce({
        won: true,
        discreet: true,
        suspicionDelta: -6,
        score: machinePts,
        summary: `Máquina do Torneio marcou ${machinePts} pontos — classificação limpa sem destruir o sensor como Vegeta!`,
      });
    } else if (cursor > 74) {
      finishOnce({
        won: true,
        discreet: false,
        suspicionDelta: 22,
        score: 999,
        summary: 'Você golpeou forte demais e trincou o visor da máquina do Torneio! Todos os fiscais olharam.',
      });
    } else {
      setFeedback('Golpe tímido demais para classificar nas chaves! Tente na faixa dourada (42%–74%).');
    }
  };

  const handleObserveClick = () => {
    if (watcherAlert) {
      setSuspicionDelta((s) => s + 16);
      setFeedback('Cuidado! Gohan ou Videl olharam na sua direção naquele instante (+16 Suspeita).');
      return;
    }
    if (cursor >= 35 && cursor <= 70) {
      const next = cluesFound + 1;
      setCluesFound(next);
      setFeedback(`Pista discreta registrada (${next}/3): movimento rápido e mochila escondida.`);
      if (next >= 3) {
        finishOnce({
          won: true,
          discreet: suspicionDelta < 20,
          suspicionDelta,
          score: 100 - suspicionDelta,
          summary: 'Você coletou todas as pistas discretamente sem entregar que conhece a identidade do Grande Saiyaman!',
        });
      }
    } else {
      setFeedback('Aproxime o foco quando o indicador passar pela janela segura.');
    }
  };

  const scenery = SCENERY_META[activityType];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6 backdrop-blur-[2px]">
      <div
        className={`w-full max-w-2xl rounded-2xl border ${scenery.cardBorder} bg-[#0B1120]/95 p-4 sm:p-6 shadow-2xl`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Atividade Jogável</span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal ${scenery.badgeClass}`}
              >
                {scenery.roomLabel}
              </span>
            </div>
            <h3 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white">
              {title}
            </h3>
            {subtitle && <p className="mt-1 text-xs text-slate-300">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            <div className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-right text-[11px]">
              <div className="text-slate-400">Suspeita</div>
              <div
                className={`font-mono-num font-bold ${
                  currentSuspicion + suspicionDelta >= 65
                    ? 'text-rose-400'
                    : currentSuspicion + suspicionDelta >= 35
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {Math.max(0, Math.min(100, currentSuspicion + suspicionDelta))}%
              </div>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              aria-label="Cancelar atividade"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body per minigame */}
        <div className="mt-4 space-y-4">
          {activityType === 'class_quiz' && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <BookOpen className="h-4 w-4" /> Questão {stepIdx + 1} de {CLASS_QUESTIONS.length}
                </span>
                <span className="font-mono-num">Acertos: {correctCount}</span>
              </div>
              <p className="rounded-xl border border-white/10 bg-slate-900/90 p-3.5 text-sm leading-relaxed text-white">
                {CLASS_QUESTIONS[stepIdx].q}
              </p>
              <div className="space-y-2">
                {CLASS_QUESTIONS[stepIdx].options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const nextCorrect = correctCount + (opt.ok ? 1 : 0);
                      const nextSusp = suspicionDelta + (opt.suspicious ? 18 : 0);
                      setCorrectCount(nextCorrect);
                      setSuspicionDelta(nextSusp);
                      setFeedback(
                        opt.suspicious
                          ? 'A turma estranhou essa resposta fora do comum! (+18 Suspeita)'
                          : opt.ok
                          ? 'Resposta exemplar! Gohan sorriu discretamente.'
                          : 'Quase lá — pelo menos pareceu uma resposta de aluno comum.'
                      );
                      if (stepIdx + 1 >= CLASS_QUESTIONS.length) {
                        finishOnce({
                          won: nextCorrect >= 2,
                          discreet: nextSusp <= 5,
                          suspicionDelta: nextSusp - (nextSusp === 0 ? 4 : 0),
                          score: nextCorrect * 33,
                          summary: `Aula concluída com ${nextCorrect}/${CLASS_QUESTIONS.length} respostas corretas.`,
                        });
                      } else {
                        setStepIdx((s) => s + 1);
                      }
                    }}
                    className="w-full min-h-[44px] rounded-xl border border-white/15 bg-slate-900/75 px-4 py-2.5 text-left text-xs sm:text-sm font-medium text-slate-100 hover:border-amber-400/60 hover:bg-amber-500/10 cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {activityType === 'math_quiz' && (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-300">
                  Desafio {stepIdx + 1} / {MATH_ROUNDS.length}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num font-bold text-amber-300">
                  <Timer className="h-3.5 w-3.5" /> {timeLeft}s
                </span>
              </div>
              <div className="rounded-xl border border-sky-400/30 bg-slate-900/90 p-5 text-center font-mono-num text-2xl font-extrabold text-white">
                {MATH_ROUNDS[stepIdx].prompt}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {MATH_ROUNDS[stepIdx].options.map((ans) => (
                  <button
                    key={ans}
                    type="button"
                    onClick={() => {
                      const isRight = ans === MATH_ROUNDS[stepIdx].answer;
                      const nextCorrect = correctCount + (isRight ? 1 : 0);
                      setCorrectCount(nextCorrect);
                      setFeedback(isRight ? 'Cálculo exato!' : `A resposta era ${MATH_ROUNDS[stepIdx].answer}.`);
                      if (stepIdx + 1 >= MATH_ROUNDS.length) {
                        finishOnce({
                          won: nextCorrect >= 2,
                          discreet: true,
                          suspicionDelta: -5,
                          score: nextCorrect * 25,
                          summary: `Prova de Matemática finalizada: ${nextCorrect}/${MATH_ROUNDS.length} acertos!`,
                        });
                      } else {
                        setStepIdx((s) => s + 1);
                      }
                    }}
                    className="min-h-[48px] rounded-xl border border-white/15 bg-slate-900 font-mono-num text-lg font-bold text-white hover:border-sky-400 hover:bg-sky-500/15 cursor-pointer"
                  >
                    {ans}
                  </button>
                ))}
              </div>
            </>
          )}

          {activityType === 'baseball_hit' && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Target className="h-4 w-4" /> Arremesso {round} de 3 · Acertos limpos: {hits}
                </span>
                <span className="text-slate-400">Zona Verde = Força Controlada · Vermelho = Exagero!</span>
              </div>
              <div className="rounded-xl border border-white/15 bg-slate-900/90 p-4">
                <div className="relative h-8 w-full overflow-hidden rounded-full border border-white/15 bg-slate-950">
                  <div className="absolute inset-y-0 left-[48%] w-[24%] bg-emerald-500/45 border-x border-emerald-300" />
                  <div className="absolute inset-y-0 left-[78%] right-0 bg-rose-500/45 border-l border-rose-400" />
                  <div
                    className="absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-full bg-amber-300 shadow-[0_0_12px_#fcd34d]"
                    style={{ left: `${cursor}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-slate-400">
                  <span>Fraco</span>
                  <span className="font-bold text-emerald-300">Rebatida Discreta (48–72%)</span>
                  <span className="font-bold text-rose-300">Força Saiyajin!</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleBaseballSwing}
                className="w-full min-h-[48px] rounded-xl bg-amber-500 font-display text-base font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                REBATER AGORA!
              </button>
            </>
          )}

          {activityType === 'tournament_signup' && (
            <>
              <p className="text-xs text-slate-300">
                Acerte o marcador da Máquina de Soco na <strong className="text-emerald-300">faixa dourada</strong> para pontuar acima dos lutadores comuns sem destruir o aparelho.
              </p>
              <div className="rounded-xl border border-white/15 bg-slate-900/90 p-4">
                <div className="relative h-8 w-full overflow-hidden rounded-full border border-white/15 bg-slate-950">
                  <div className="absolute inset-y-0 left-[42%] w-[32%] bg-amber-500/45 border-x border-amber-300" />
                  <div className="absolute inset-y-0 left-[76%] right-0 bg-rose-600/45" />
                  <div
                    className="absolute top-0 bottom-0 w-2.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_12px_#fff]"
                    style={{ left: `${cursor}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleTournamentPunch}
                className="w-full min-h-[48px] rounded-xl bg-sky-500 font-display text-base font-extrabold text-slate-950 hover:bg-sky-400 cursor-pointer"
              >
                GOLPEAR MÁQUINA DE SOCO!
              </button>
            </>
          )}

          {activityType === 'pe_run' && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Footprints className="h-4 w-4" /> Distância: {Math.round(distance)}%
                </span>
                <span className="font-mono-num">
                  Ritmo: {Math.round(speedGauge)}% {speedGauge > 82 ? '(MUITO RÁPIDO!)' : '(Humano)'}
                </span>
              </div>
              <div className="space-y-2 rounded-xl border border-white/15 bg-slate-900/90 p-4">
                <div className="relative h-4 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full bg-emerald-400" style={{ width: `${distance}%` }} />
                  <div
                    className="absolute top-0 bottom-0 w-2 bg-rose-400"
                    style={{ left: `${obstacleAt}%` }}
                    title="Obstáculo"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Obstáculos saltados: {obstaclesCleared}</span>
                  <span>Próximo obstáculo: {obstacleAt}%</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSpeedGauge((s) => {
                      const next = Math.min(100, s + 18);
                      if (next > 85) {
                        setOverpowerCount((c) => c + 1);
                        setSuspicionDelta((su) => su + 12);
                        setFeedback('Velocidade sobre-humana detectada! Reduza um pouco o ritmo.');
                      }
                      return next;
                    });
                  }}
                  className="min-h-[46px] rounded-xl border border-sky-400/50 bg-sky-500/20 text-xs sm:text-sm font-bold text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                >
                  Passada Rápida (+Ritmo)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (Math.abs(distance - obstacleAt) <= 18) {
                      setObstaclesCleared((o) => o + 1);
                      setObstacleAt(Math.min(92, obstacleAt + 20));
                      setFeedback('Obstáculo superado com equilíbrio natural!');
                    } else {
                      setFeedback('Salte quando estiver perto da marca vermelha do obstáculo.');
                    }
                  }}
                  className="min-h-[46px] rounded-xl bg-emerald-500 text-xs sm:text-sm font-extrabold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  Saltar Obstáculo
                </button>
              </div>
            </>
          )}

          {(activityType === 'power_suppression' || activityType === 'oozaru_control') && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <Activity className="h-4 w-4" /> Estabilidade:{' '}
                  <strong className="font-mono-num text-white">{stableSec.toFixed(1)}s / 9.0s</strong>
                </span>
                <span className="text-slate-400">Mantenha o medidor dentro da faixa verde (32%–68%)</span>
              </div>
              <div className="rounded-xl border border-white/15 bg-slate-900/90 p-4">
                <div className="relative h-8 w-full overflow-hidden rounded-full border border-white/15 bg-slate-950">
                  <div className="absolute inset-y-0 left-[32%] w-[36%] bg-emerald-500/35 border-x border-emerald-400" />
                  <div
                    className={`h-full transition-all duration-75 ${
                      kiLevel >= 32 && kiLevel <= 68
                        ? 'bg-emerald-400'
                        : kiLevel > 78
                        ? 'bg-rose-500'
                        : 'bg-amber-400'
                    }`}
                    style={{ width: `${kiLevel}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onPointerDown={() => setHoldingSuppress(true)}
                onPointerUp={() => setHoldingSuppress(false)}
                onPointerLeave={() => setHoldingSuppress(false)}
                onClick={() => setKiLevel((k) => Math.max(10, k - 14))}
                className={`w-full min-h-[50px] rounded-xl font-display text-base font-extrabold transition-colors cursor-pointer ${
                  holdingSuppress
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                }`}
              >
                {holdingSuppress ? 'COMPRIMINDO KI...' : 'SEGURAR / TOCAR PARA CONTER O KI'}
              </button>
            </>
          )}

          {activityType === 'stealth_observe' && (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Eye className="h-4 w-4" /> Pistas coletadas: {cluesFound} / 3
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-bold ${
                    watcherAlert
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/50'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {watcherAlert ? 'ATENÇÃO: Estão olhando!' : 'Campo Livre para Observar'}
                </span>
              </div>
              <div className="rounded-xl border border-white/15 bg-slate-900/90 p-4">
                <div className="relative h-7 w-full overflow-hidden rounded-full bg-slate-950">
                  <div className="absolute inset-y-0 left-[35%] w-[35%] bg-sky-500/35 border-x border-sky-300" />
                  <div
                    className="absolute top-0 bottom-0 w-2.5 -translate-x-1/2 rounded-full bg-amber-300"
                    style={{ left: `${cursor}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleObserveClick}
                className="w-full min-h-[48px] rounded-xl bg-amber-500 font-display text-base font-extrabold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                OBSERVAR PISTA DISCRETAMENTE
              </button>
            </>
          )}

          {activityType === 'ki_track' && (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
                  <Radar className="h-4 w-4" /> Sinais rastreados: {cluesFound} / 3
                </span>
                <span className="font-mono-num text-slate-300">
                  Proximidade do foco: {Math.max(0, 100 - Math.abs(radarFreq - targetFreq) * 2)}%
                </span>
              </div>
              <div className="rounded-xl border border-white/15 bg-slate-900/90 p-4 space-y-3">
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={radarFreq}
                  onChange={(e) => setRadarFreq(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Frequência Baixa</span>
                  <span className="font-mono-num text-cyan-300">Sintonia: {radarFreq} Hz</span>
                  <span>Frequência Alta</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const diff = Math.abs(radarFreq - targetFreq);
                  if (diff <= 9) {
                    const next = cluesFound + 1;
                    setCluesFound(next);
                    setTargetFreq(Math.floor(15 + Math.random() * 72));
                    setFeedback(`Fonte de Ki localizada (${next}/3)!`);
                    if (next >= 3) {
                      finishOnce({
                        won: true,
                        discreet: true,
                        suspicionDelta: 0,
                        score: 100,
                        summary: 'Todos os rastros de Ki foram localizados com precisão!',
                      });
                    }
                  } else {
                    setFeedback(
                      radarFreq < targetFreq
                        ? 'Sinal fraco — aumente a frequência do rastreador.'
                        : 'Sinal passou do ponto — reduza a frequência.'
                    );
                  }
                }}
                className="w-full min-h-[48px] rounded-xl bg-cyan-500 font-display text-base font-extrabold text-slate-950 hover:bg-cyan-400 cursor-pointer"
              >
                TRAVAR RASTRO DE KI
              </button>
            </>
          )}

          {activityType === 'goten_trunks_sync' && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
                  <Users className="h-4 w-4" /> Sequência de Sincronia: {syncPos + 1} / {syncSeq.length}
                </span>
                <span className="font-mono-num">Acertos: {syncScore}</span>
              </div>
              <div className="flex flex-wrap justify-center gap-2 rounded-xl border border-white/15 bg-slate-900/90 p-4">
                {syncSeq.map((dir, i) => (
                  <span
                    key={i}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      i < syncPos
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                        : i === syncPos
                        ? 'border-amber-400 bg-amber-500/25 text-amber-200 ring-2 ring-amber-300/60'
                        : 'border-white/10 bg-slate-800 text-slate-400'
                    }`}
                  >
                    {dir}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['Esq', 'Cima', 'Baixo', 'Dir'] as const).map((btn) => (
                  <button
                    key={btn}
                    type="button"
                    onClick={() => {
                      const expected = syncSeq[syncPos];
                      const nextScore = syncScore + (btn === expected ? 1 : 0);
                      setSyncScore(nextScore);
                      setFeedback(
                        btn === expected
                          ? 'Goten e Trunks sincronizaram o passo perfeitamente!'
                          : `Passo trocado — o comando era ${expected}.`
                      );
                      if (syncPos + 1 >= syncSeq.length) {
                        finishOnce({
                          won: nextScore >= 4,
                          discreet: true,
                          suspicionDelta: 0,
                          score: Math.round((nextScore / syncSeq.length) * 100),
                          summary: `Sincronização de Goten & Trunks concluída com ${nextScore}/${syncSeq.length} acertos!`,
                        });
                      } else {
                        setSyncPos((p) => p + 1);
                      }
                    }}
                    className="min-h-[48px] rounded-xl border border-white/15 bg-slate-900 font-bold text-white hover:border-cyan-400 hover:bg-cyan-500/20 cursor-pointer"
                  >
                    {btn}
                  </button>
                ))}
              </div>
            </>
          )}

          {activityType === 'genki_dama_gather' && (
            <>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-semibold text-sky-300">
                  <Flame className="h-4 w-4 text-amber-300" /> Energia da Terra: {earthEnergy}%
                </span>
                <span className="text-amber-300 font-semibold">{earthRegions[regionIndex]}</span>
              </div>
              <div className="rounded-xl border border-sky-400/30 bg-slate-900/90 p-4">
                <div className="h-6 w-full overflow-hidden rounded-full bg-slate-950 border border-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 via-cyan-300 to-white transition-all duration-150"
                    style={{ width: `${earthEnergy}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-300">
                  Erga as mãos e canalize o chamado de Mr. Satan para unir o Ki de toda a Terra!
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextE = Math.min(100, earthEnergy + 17);
                  setEarthEnergy(nextE);
                  setRegionIndex((idx) => (idx + 1) % earthRegions.length);
                  setFeedback('Mais milhões de terráqueos ergueram as mãos para a Super Genki Dama!');
                  if (nextE >= 100) {
                    finishOnce({
                      won: true,
                      discreet: true,
                      suspicionDelta: 0,
                      score: 100,
                      summary: 'A Super Genki Dama atingiu 100% da força da humanidade!',
                    });
                  }
                }}
                className="w-full min-h-[50px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 font-display text-base font-extrabold text-slate-950 hover:brightness-110 cursor-pointer"
              >
                REUNIR ENERGIA DA TERRA!
              </button>
            </>
          )}

          {feedback && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-300" />
              <span>{feedback}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <Award className="h-3.5 w-3.5 text-emerald-400" />
              Conclusões discretas concedem bônus de XP, Amizade e Pontos de Habilidade.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
