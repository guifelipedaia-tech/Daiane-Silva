import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  Dumbbell,
  Swords,
  Trophy,
  Target,
  UserCog,
  Save,
  Play,
  Sliders,
  Shield,
  Flame,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { HERO_SHOWCASE_SLIDES } from '../engine/backdropAssets';
import { DIFFICULTY_META, formatKeyCode } from '../systems/controls';
import {
  DifficultyLevel,
  FelipeCustomization,
  GameSettings,
  PlayerProgress,
  SaveData,
} from '../types/game';
import { calculatePowerLevel } from '../systems/progression';
import { STORY_CHAPTERS } from '../story/campaign';
import { getActiveStoryTarget } from '../story/storyContinuation';

interface TitleMenuProps {
  progress: PlayerProgress;
  customization: FelipeCustomization;
  settings: GameSettings;
  hasAutoSave: boolean;
  saves: Array<{ id: string; label: string; data: SaveData | null }>;
  onStartMode: (
    mode:
      | 'STORY'
      | 'OPEN_WORLD'
      | 'TRAINING'
      | 'FREE_BATTLE'
      | 'TOURNAMENT'
      | 'CHALLENGES'
      | 'SURVIVAL'
      | 'BOSS_RUSH'
  ) => void;
  onNewGame: () => void;
  onLoadSave: (data: SaveData) => void;
  onOpenMenuTab: (tab: 'personagem' | 'config') => void;
  onChangeDifficulty: (diff: DifficultyLevel) => void;
  onToggleTouchControls: () => void;
}

export const TitleMenu: React.FC<TitleMenuProps> = ({
  progress,
  customization,
  settings,
  hasAutoSave,
  saves,
  onStartMode,
  onNewGame,
  onLoadSave,
  onOpenMenuTab,
  onChangeDifficulty,
  onToggleTouchControls,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  useEffect(() => {
    if (carouselPaused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SHOWCASE_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const activeSlide = HERO_SHOWCASE_SLIDES[slideIdx] ?? HERO_SHOWCASE_SLIDES[0];

  const activeStory = getActiveStoryTarget(progress);
  const powerLevel = calculatePowerLevel(
    progress.level,
    progress.attributes,
    [],
    { trajeId: null, acessorioId: null },
    'base'
  );
  const kb = settings.keyBindings;

  const storyDesc =
    activeStory.kind === 'chapter'
      ? `Ep. ${activeStory.episodeNumber}: ${activeStory.title} (${STORY_CHAPTERS.length} cap. · segue até Ep. 135)`
      : activeStory.kind === 'complete'
      ? 'Ep. 1–135 concluídos! Rejogue qualquer saga ou explore livremente.'
      : `${activeStory.arcName} · Ep. ${activeStory.episodeNumber}: ${activeStory.title}`;

  const modes: Array<{
    id:
      | 'STORY'
      | 'OPEN_WORLD'
      | 'TRAINING'
      | 'FREE_BATTLE'
      | 'TOURNAMENT'
      | 'CHALLENGES'
      | 'SURVIVAL'
      | 'BOSS_RUSH';
    title: string;
    desc: string;
    icon: React.ReactNode;
    accent?: boolean;
  }> = [
    {
      id: 'STORY',
      title: 'Modo História',
      desc: storyDesc,
      icon: <BookOpen className="h-5 w-5" />,
      accent: true,
    },
    {
      id: 'OPEN_WORLD',
      title: 'Mundo Aberto',
      desc: 'Explore 11 regiões, siga a seta guia, converse com NPCs vivos e cumpra missões.',
      icon: <Compass className="h-5 w-5" />,
    },
    {
      id: 'TRAINING',
      title: 'Treinamento',
      desc: 'Aprimore combos, Z-Vanish, defesa perfeita, Ki e transformações.',
      icon: <Dumbbell className="h-5 w-5" />,
    },
    {
      id: 'FREE_BATTLE',
      title: 'Batalha Livre',
      desc: 'Lutas 1v1, 2v1, 3v1 e 2v2 escolhendo aliados que se transformam, rivais e arenas.',
      icon: <Swords className="h-5 w-5" />,
    },
    {
      id: 'TOURNAMENT',
      title: 'Torneio Mundial',
      desc: 'Chave oficial de 8 guerreiros com placar, plateia e prêmios.',
      icon: <Trophy className="h-5 w-5" />,
    },
    {
      id: 'CHALLENGES',
      title: 'Desafios Especiais',
      desc: 'Missões com regras rígidas e recompensas exclusivas.',
      icon: <Target className="h-5 w-5" />,
    },
    {
      id: 'SURVIVAL',
      title: 'Modo Sobrevivência',
      desc: `12 ondas seguidas mantendo vida parcial. Recorde: Onda ${progress.survivalBestWave ?? 0}/12.`,
      icon: <Shield className="h-5 w-5" />,
    },
    {
      id: 'BOSS_RUSH',
      title: 'Boss Rush Majin',
      desc: `Sequências de chefes épicos sem pausa. Concluídas: ${progress.bossRushClearedTiers?.length ?? 0}/3.`,
      icon: <Flame className="h-5 w-5" />,
    },
  ];

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-y-auto bg-[#090D16] text-slate-100 pb-safe">
      {/* Subtle atmospheric gradient */}
      <div
        className="pointer-events-none fixed inset-0 opacity-75"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(245, 158, 11, 0.16), transparent 45%), radial-gradient(circle at 80% 75%, rgba(56, 189, 248, 0.14), transparent 50%)',
        }}
      />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between gap-3 sm:gap-8 border-b border-white/10 px-4 py-2.5 sm:px-6 sm:py-3">
        <span className="font-display text-base sm:text-xl font-extrabold tracking-wide text-amber-400 truncate">
          DRAGON BALL Z: ULTIMATE SAIYAJIN
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            onClick={() => onOpenMenuTab('personagem')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Modificações
          </button>
          <button
            onClick={() => onStartMode('OPEN_WORLD')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mundo Aberto
          </button>
          <button
            onClick={() => onStartMode('TOURNAMENT')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            25º Torneio
          </button>
          <button
            onClick={() => onOpenMenuTab('config')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Controles & Dificuldade
          </button>
        </nav>
        <div className="shrink-0">
          <button
            onClick={() => onStartMode('STORY')}
            className="inline-flex min-h-[40px] items-center gap-1.5 sm:gap-2 rounded-lg bg-amber-500 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            {hasAutoSave ? 'Continuar' : 'Jogar'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-4 sm:gap-6 px-4 py-3 sm:px-6 sm:py-4 lg:grid-cols-12">
        {/* Left: Multi-Slide Showcase Carousel + Protagonist Profile */}
        <section className="flex flex-col gap-4 lg:col-span-5">
          {/* Multi-Slide Rotating Showcase Card */}
          <div
            className="relative overflow-hidden rounded-2xl border border-amber-400/35 bg-[#0F172A] shadow-2xl"
            onMouseEnter={() => setCarouselPaused(true)}
            onMouseLeave={() => setCarouselPaused(false)}
            onFocus={() => setCarouselPaused(true)}
            onBlur={() => setCarouselPaused(false)}
          >
            <div className="relative h-44 sm:h-48 w-full overflow-hidden">
              {HERO_SHOWCASE_SLIDES.map((slide, idx) => (
                <img
                  key={slide.id}
                  src={slide.image}
                  alt={slide.title}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-700 ${
                    idx === slideIdx
                      ? 'opacity-100 scale-100'
                      : 'pointer-events-none opacity-0 scale-105'
                  }`}
                />
              ))}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9,13,22,0.2) 0%, rgba(9,13,22,0.55) 45%, rgba(9,13,22,0.96) 100%)',
                }}
              />
              {/* Slide Counter & Controls */}
              <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2">
                <span className="rounded-md border border-amber-400/40 bg-slate-950/80 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-amber-300">
                  {slideIdx + 1} / {HERO_SHOWCASE_SLIDES.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Slide anterior"
                    onClick={() =>
                      setSlideIdx(
                        (prev) =>
                          (prev - 1 + HERO_SHOWCASE_SLIDES.length) % HERO_SHOWCASE_SLIDES.length
                      )
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-slate-950/75 text-slate-100 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Próximo slide"
                    onClick={() =>
                      setSlideIdx((prev) => (prev + 1) % HERO_SHOWCASE_SLIDES.length)
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-slate-950/75 text-slate-100 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="absolute bottom-2.5 left-3.5 right-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-amber-400 truncate">
                  {activeSlide.eyebrow}
                </p>
                <h1 className="font-display mt-0.5 text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-tight">
                  {activeSlide.title}
                </h1>
              </div>
            </div>

            {/* Separate Showcase Info Strip + Quick Mode Launch + Slide Selector */}
            <div className="border-t border-white/10 bg-[#0B111E] px-3.5 py-2.5">
              <p className="text-xs leading-relaxed text-slate-200 min-h-[2.4rem]">
                {activeSlide.description}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-sky-300">
                  {activeSlide.metricLabel}
                </span>
                <button
                  type="button"
                  onClick={() => onStartMode(activeSlide.ctaMode)}
                  className="rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer"
                >
                  {activeSlide.ctaLabel} →
                </button>
              </div>
              <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                {HERO_SHOWCASE_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Ver destaque ${idx + 1}: ${slide.title}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-2 rounded-sm transition-all cursor-pointer ${
                      idx === slideIdx
                        ? 'bg-amber-400'
                        : 'bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Integrated Felipe Profile + Save/Load Card */}
          <div className="rounded-xl border border-white/10 bg-[#111827]/90 p-5">
            <div className="flex items-center gap-4">
              <CharacterPortrait
                characterId="felipe"
                expression="confiante"
                customization={customization}
                size={72}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold text-white truncate">
                    Felipe Nagatu
                  </h2>
                  <button
                    onClick={() => onOpenMenuTab('personagem')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserCog className="h-3.5 w-3.5" />
                    Modificar
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Nível <span className="font-mono-num text-slate-200">{progress.level}</span> · Poder{' '}
                  <span className="font-mono-num text-amber-400">{powerLevel.toLocaleString('pt-BR')}</span> ·{' '}
                  <span className="font-mono-num text-emerald-400">{progress.zeni.toLocaleString('pt-BR')}</span> Zeni
                </p>
                <p className="mt-1.5 text-xs text-slate-300">
                  Segredo Saiyajin:{' '}
                  <span className="text-sky-300">
                    {progress.storyFlags.includes('secret_revealed')
                      ? 'Revelado aos Guerreiros Z'
                      : 'Oculto (cauda e voo discretos)'}
                  </span>
                </p>
              </div>
            </div>

            {/* Quick Difficulty Strip */}
            <div className="mt-4 border-t border-white/10 pt-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">Dificuldade da Campanha & IA</span>
                <span className="text-amber-300 font-semibold">{DIFFICULTY_META[settings.difficulty].label}</span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {(['facil', 'normal', 'dificil', 'extremo'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => onChangeDifficulty(d)}
                    className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      settings.difficulty === d
                        ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {DIFFICULTY_META[d].label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {DIFFICULTY_META[settings.difficulty].shortDesc}
              </p>
            </div>

            {/* Save / Load Strip */}
            <div className="mt-4 border-t border-white/10 pt-3.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                  <Save className="h-3.5 w-3.5" />
                  Registros Salvos
                </span>
                <button
                  onClick={onNewGame}
                  className="text-xs font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  Reiniciar Nova Jornada
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {saves.map((s) => (
                  <button
                    key={s.id}
                    disabled={!s.data}
                    onClick={() => s.data && onLoadSave(s.data)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      s.data
                        ? 'border-white/15 bg-white/5 text-slate-200 hover:border-amber-400/50 hover:bg-white/10 cursor-pointer'
                        : 'border-white/5 bg-white/[0.02] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <div className="font-medium truncate">{s.label}</div>
                    <div className="font-mono-num mt-0.5 text-[11px] text-slate-400 truncate">
                      {s.data
                        ? `Nv. ${s.data.progress.level} · Cap. ${s.data.progress.storyChapterIndex + 1}`
                        : 'Vazio'}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right: 8 Playable Game Modes + Dynamic Controls Strip */}
        <section className="flex flex-col justify-start lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Modos de Jogo</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Todas as modalidades compartilham evolução, modificações, controles e transformações.
              </p>
            </div>
            <button
              onClick={() => onOpenMenuTab('config')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 cursor-pointer"
            >
              <Sliders className="h-3.5 w-3.5" />
              Configurar Controles
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => onStartMode(m.id)}
                className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  m.accent
                    ? 'border-amber-400/50 bg-amber-500/10 hover:border-amber-400 hover:bg-amber-500/15'
                    : 'border-white/10 bg-[#111827]/85 hover:border-sky-400/50 hover:bg-[#172136]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      m.accent ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-sky-300'
                    }`}
                  >
                    {m.icon}
                  </div>
                  <span className="text-xs font-medium text-slate-400 group-hover:text-white transition-colors">
                    Entrar →
                  </span>
                </div>
                <div className="mt-3">
                  <h3 className="font-display text-xl font-bold text-white">{m.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{m.desc}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Dynamic Controls Quick Guide & Mobile Touch Toggle */}
          <div className="mt-4 rounded-xl border border-white/10 bg-[#111827]/75 px-4 py-3 text-xs text-slate-300 leading-relaxed">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10 md:hidden">
              <span className="font-semibold text-white">Controles Touch (Mobile)</span>
              <button
                type="button"
                onClick={onToggleTouchControls}
                className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer ${
                  settings.showTouchControls
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {settings.showTouchControls ? 'Ativados na Tela' : 'Desativados'}
              </button>
            </div>
            <div className="md:hidden text-slate-300">
              Joystick analógico esquerdo para mover/voar · Botões direitos para Soco, Chute, Ki, Defesa, Z-Vanish e Técnicas.
            </div>
            <div className="hidden md:block">
              <span className="font-semibold text-white">Controles Ativos: </span>
              <span>
                {formatKeyCode(kb.moveUp)}/{formatKeyCode(kb.moveLeft)}/{formatKeyCode(kb.moveDown)}/{formatKeyCode(kb.moveRight)}: Mover
              </span>
              <span className="mx-2 text-slate-500">·</span>
              <span>
                {formatKeyCode(kb.punch)} / {formatKeyCode(kb.kick)}: Soco / Chute & Golpe Carregado
              </span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{formatKeyCode(kb.kiBlast)}: Ki (Segurar carrega)</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{formatKeyCode(kb.block)}: Defender / Rebater</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{formatKeyCode(kb.dash)}: Esquiva / Z-Vanish</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{formatKeyCode(kb.chargeKi)}: Carregar Ki</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{formatKeyCode(kb.fly)}: Voar</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{formatKeyCode(kb.transform)}: Transformar</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{formatKeyCode(kb.interactThrow)}: Interagir / Arremessar</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>G: Assistência</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>H: Regenerar</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>K: Ki Oculto</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>R: Sonar Ki</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
