import React, { useState } from 'react';
import { Swords, Trophy, Dumbbell, Target, Users, CheckCircle2, AlertTriangle, Lightbulb, Shield, Flame } from 'lucide-react';
import { CHARACTERS, PLAYABLE_FREE_BATTLE_ROSTER } from '../characters/characters';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { BOSS_RUSH_TRAILS, BossRushTrailDef, CHALLENGES, SURVIVAL_GAUNTLET, TRAINING_MODES } from '../systems/modes';
import { REGIONS } from '../world/regions';
import {
  ChallengeDef,
  DifficultyLevel,
  FelipeCustomization,
  FusionOutcome,
  NpcDef,
  PlayerProgress,
  RegionId,
  SideQuest,
  TournamentState,
  TrainingFocus,
} from '../types/game';
import { DIFFICULTY_META } from '../systems/controls';
import { getNpcMemoryReaction, getNpcRoutineState } from '../systems/npcLivingWorld';

export type FreeBattleFormat = '1v1' | '2v1' | '3v1' | '2v2';

export interface FreeBattleTeamConfig {
  allyIds?: string[];
  extraEnemies?: Array<{ enemyId: string; enemyName?: string; enemyLevel?: number }>;
  teamFormatLabel?: string;
}

interface FreeBattleSelectorProps {
  customization: FelipeCustomization;
  defaultDifficulty?: DifficultyLevel;
  onStart: (
    playerId: string,
    enemyId: string,
    arena: RegionId,
    difficulty: DifficultyLevel,
    teamConfig?: FreeBattleTeamConfig
  ) => void;
  onClose: () => void;
}

export const FreeBattleSelector: React.FC<FreeBattleSelectorProps> = ({
  customization,
  defaultDifficulty = 'normal',
  onStart,
  onClose,
}) => {
  const [playerId, setPlayerId] = useState('felipe');
  const [enemyId, setEnemyId] = useState('vegeta');
  const [format, setFormat] = useState<FreeBattleFormat>('1v1');
  const [ally1Id, setAlly1Id] = useState('gohan');
  const [ally2Id, setAlly2Id] = useState('goku');
  const [extraEnemyId, setExtraEnemyId] = useState('dabura');
  const [arena, setArena] = useState<RegionId>('arena_torneio');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);

  const handleLaunch = () => {
    if (format === '1v1') {
      onStart(playerId, enemyId, arena, difficulty);
      return;
    }
    const allyIds = format === '3v1' ? [ally1Id, ally2Id] : [ally1Id];
    const extraEnemies =
      format === '2v2'
        ? [{ enemyId: extraEnemyId, enemyName: CHARACTERS[extraEnemyId]?.name }]
        : undefined;
    onStart(playerId, enemyId, arena, difficulty, {
      allyIds,
      extraEnemies,
      teamFormatLabel: format,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Swords className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-white">Batalha Livre {format}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Voltar
          </button>
        </div>

        <div className="mt-4">
          <label className="text-xs font-semibold text-cyan-300">Formato da Batalha</label>
          <div className="mt-1.5 grid grid-cols-4 gap-2">
            {(
              [
                { id: '1v1', label: '1v1 Duelo' },
                { id: '2v1', label: '2v1 Dupla vs Chefe' },
                { id: '3v1', label: '3v1 Esquadrão' },
                { id: '2v2', label: '2v2 Equipes' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormat(opt.id)}
                className={`rounded-lg border px-2 py-2 text-xs font-bold cursor-pointer transition-colors ${
                  format === opt.id
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold text-sky-300">Seu Lutador Principal</h3>
            <div className="mt-2 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1">
              {PLAYABLE_FREE_BATTLE_ROSTER.map((id) => {
                const c = CHARACTERS[id];
                return (
                  <button
                    key={id}
                    onClick={() => setPlayerId(id)}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs cursor-pointer ${
                      playerId === id
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <CharacterPortrait
                      characterId={id}
                      customization={id === 'felipe' ? customization : undefined}
                      size={36}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{c.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{c.title}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-rose-300">Adversário Principal</h3>
            <div className="mt-2 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1">
              {PLAYABLE_FREE_BATTLE_ROSTER.map((id) => {
                const c = CHARACTERS[id];
                return (
                  <button
                    key={id}
                    onClick={() => setEnemyId(id)}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs cursor-pointer ${
                      enemyId === id
                        ? 'border-rose-400 bg-rose-500/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <CharacterPortrait
                      characterId={id}
                      customization={id === 'felipe' ? customization : undefined}
                      size={36}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{c.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{c.title}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {format !== '1v1' && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-cyan-400/30 bg-slate-900/70 p-3 sm:grid-cols-3">
            <div>
              <label className="text-[11px] font-semibold text-emerald-300">Aliado 1</label>
              <select
                value={ally1Id}
                onChange={(e) => setAlly1Id(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white"
              >
                {PLAYABLE_FREE_BATTLE_ROSTER.map((id) => (
                  <option key={id} value={id}>
                    {CHARACTERS[id].name}
                  </option>
                ))}
              </select>
            </div>
            {format === '3v1' && (
              <div>
                <label className="text-[11px] font-semibold text-emerald-300">Aliado 2</label>
                <select
                  value={ally2Id}
                  onChange={(e) => setAlly2Id(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white"
                >
                  {PLAYABLE_FREE_BATTLE_ROSTER.map((id) => (
                    <option key={id} value={id}>
                      {CHARACTERS[id].name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {format === '2v2' && (
              <div>
                <label className="text-[11px] font-semibold text-rose-300">2º Adversário</label>
                <select
                  value={extraEnemyId}
                  onChange={(e) => setExtraEnemyId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-2 text-xs text-white"
                >
                  {PLAYABLE_FREE_BATTLE_ROSTER.map((id) => (
                    <option key={id} value={id}>
                      {CHARACTERS[id].name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-300">Arena de Combate</label>
            <select
              value={arena}
              onChange={(e) => setArena(e.target.value as RegionId)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white"
            >
              {Object.values(REGIONS).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300">Dificuldade da IA</label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(['facil', 'normal', 'dificil', 'extremo'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                    difficulty === d
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  {DIFFICULTY_META[d].label}
                </button>
              ))}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">{DIFFICULTY_META[difficulty].shortDesc}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleLaunch}
            className="rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Iniciar Batalha ({format})
          </button>
        </div>
      </div>
    </div>
  );
};

interface TrainingSelectorProps {
  progress: PlayerProgress;
  onSelectFocus: (focus: TrainingFocus) => void;
  onClose: () => void;
}

export const TrainingSelector: React.FC<TrainingSelectorProps> = ({
  progress,
  onSelectFocus,
  onClose,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm">
    <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A] p-4 sm:p-6 shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <Dumbbell className="h-5 w-5 text-sky-400" />
          <h2 className="font-display text-2xl font-bold text-white">Centro de Treinamento</h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
        >
          Voltar
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TRAINING_MODES.map((tm) => {
          const doneCount = progress.trainingCounts[tm.focus] ?? 0;
          return (
            <button
              key={tm.focus}
              onClick={() => onSelectFocus(tm.focus)}
              className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                tm.focus === 'fusao'
                  ? 'border-cyan-400/45 bg-[#13253D] hover:border-cyan-300'
                  : 'border-white/10 bg-[#162035] hover:border-sky-400/60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-sky-300">
                    {tm.focus === 'fusao' ? `⚡ ${tm.title}` : tm.title}
                  </span>
                  <span className="font-mono-num text-slate-400">{doneCount}x</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{tm.description}</p>
              </div>
              <div className="mt-4 border-t border-white/10 pt-2.5 text-[11px] text-amber-300">
                <div>Meta: {tm.goalLabel}</div>
                <div className="mt-0.5 text-emerald-300">
                  Recompensa: +1 {tm.attributeReward.toUpperCase()} · +{tm.xpReward} XP
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

interface ChallengeSelectorProps {
  progress: PlayerProgress;
  onStartChallenge: (challenge: ChallengeDef) => void;
  onClose: () => void;
}

export const ChallengeSelector: React.FC<ChallengeSelectorProps> = ({
  progress,
  onStartChallenge,
  onClose,
}) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm">
    <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A] p-4 sm:p-6 shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <Target className="h-5 w-5 text-rose-400" />
          <h2 className="font-display text-2xl font-bold text-white">Desafios Especiais</h2>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
        >
          Voltar
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {CHALLENGES.map((ch) => {
          const completed = progress.completedChallenges.includes(ch.id);
          return (
            <div
              key={ch.id}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#162035] p-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-white">
                    {ch.isFusionTraining ? `⚡ ${ch.title}` : ch.title}
                  </h3>
                  {completed && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Concluído
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-300">{ch.description}</p>
                <p className="mt-2 text-xs font-semibold text-rose-300">Regra: {ch.ruleLabel}</p>
                <p className="mt-1 text-xs text-amber-300">Prêmio: {ch.rewardUnlockText}</p>
              </div>
              <button
                onClick={() => onStartChallenge(ch)}
                className="mt-4 w-full rounded-lg bg-rose-500 py-2 text-xs font-bold text-white hover:bg-rose-400 cursor-pointer"
              >
                Aceitar Desafio
              </button>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

interface TournamentHubProps {
  tournament: TournamentState;
  progress: PlayerProgress;
  customization: FelipeCustomization;
  onRegister: () => void;
  onFightNextMatch: (opponentId: string) => void;
  onBackstageSpar: (opponentId: string) => void;
  onResetTournament: () => void;
  onClose: () => void;
}

export const TournamentHub: React.FC<TournamentHubProps> = ({
  tournament,
  progress,
  customization,
  onRegister,
  onFightNextMatch,
  onBackstageSpar,
  onResetTournament,
  onClose,
}) => {
  const playerMatch = tournament.matches.find(
    (m) =>
      m.round === tournament.currentRound &&
      !m.winnerId &&
      (m.fighterA === 'felipe' || m.fighterB === 'felipe')
  );
  const nextOpponentId = playerMatch
    ? playerMatch.fighterA === 'felipe'
      ? playerMatch.fighterB
      : playerMatch.fighterA
    : null;

  const rosterIds =
    tournament.participants.length > 0
      ? tournament.participants
      : ['felipe', 'gohan', 'videl', 'goten', 'trunks', 'piccolo', 'spopovich', 'vegeta'];

  const crowdReaction =
    tournament.currentRound === 'campeao'
      ? 'A arquibancada inteira vibra! O locutor anuncia Felipe Nagatu como o grande campeão do 25º Torneio Mundial!'
      : tournament.currentRound === 'eliminado'
      ? 'O público aplaude a luta intensa! Inscreva-se novamente para buscar o título.'
      : tournament.currentRound === 'final'
      ? 'Clima de tensão na Arena! Os espectadores aguardam a grande Final.'
      : tournament.currentRound === 'semifinal'
      ? 'Os comentaristas destacam a velocidade impressionante de Felipe Nagatu!'
      : 'Os espectadores lotam o estádio para a abertura das chaves do Torneio Mundial.';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-2xl border border-white/15 bg-[#0F172A] p-4 sm:p-6 shadow-2xl max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-white">
              25º Torneio de Artes Marciais
            </h2>
            {progress.tournamentWins > 0 && (
              <span className="rounded-md bg-amber-500/20 border border-amber-400/35 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                {progress.tournamentWins}x Campeão
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Sair da Arena
          </button>
        </div>

        <p className="mt-3 text-xs text-amber-300">{crowdReaction}</p>

        {/* 8-Participant Roster Showcase */}
        <div className="mt-4 rounded-xl border border-white/10 bg-[#162035] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Participantes Confirmados (Chave de 8 Lutadores)
            </span>
            <button
              type="button"
              onClick={() => onBackstageSpar(nextOpponentId || 'goten')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
            >
              <Swords className="h-3.5 w-3.5" />
              Treino Pré-Luta (Bastidores)
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {rosterIds.slice(0, 8).map((fid) => {
              const ch = CHARACTERS[fid];
              const isNext = fid === nextOpponentId;
              return (
                <div
                  key={fid}
                  className={`flex flex-col items-center rounded-lg border p-1.5 text-center ${
                    fid === 'felipe'
                      ? 'border-sky-400/60 bg-sky-500/10'
                      : isNext
                      ? 'border-amber-400/70 bg-amber-500/15'
                      : 'border-white/10 bg-slate-900/70'
                  }`}
                >
                  <CharacterPortrait
                    characterId={fid}
                    customization={fid === 'felipe' ? customization : undefined}
                    size={38}
                  />
                  <span className="mt-1 w-full truncate text-[10px] font-semibold text-white">
                    {ch?.name?.split(' ')[0] || fid}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {!tournament.active ? (
          <div className="mt-4 rounded-xl border border-white/10 bg-[#162035] p-6 text-center">
            <h3 className="font-display text-2xl font-bold text-white">
              Inscrições Abertas — Categoria Principal
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-300">
              Enfrente uma chave eliminatória com 8 guerreiros entre Quartas de Final, Semifinal e
              Grande Final. Prêmio de Campeão: 1.500 Zeni + 600 XP!
            </p>
            <button
              onClick={onRegister}
              className="mt-5 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              Confirmar Inscrição no Torneio
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Bracket Columns */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {(['quartas', 'semifinal', 'final'] as const).map((round) => {
                const rMatches = tournament.matches.filter((m) => m.round === round);
                return (
                  <div key={round} className="rounded-xl border border-white/10 bg-[#162035] p-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {round === 'quartas'
                        ? 'Quartas de Final'
                        : round === 'semifinal'
                        ? 'Semifinais'
                        : 'Grande Final'}
                    </h4>
                    <div className="mt-2.5 space-y-2">
                      {rMatches.length === 0 ? (
                        <p className="text-xs text-slate-500">Aguardando fase anterior</p>
                      ) : (
                        rMatches.map((m) => {
                          const fa = CHARACTERS[m.fighterA]?.name || m.fighterA;
                          const fb = CHARACTERS[m.fighterB]?.name || m.fighterB;
                          return (
                            <div
                              key={m.id}
                              className="rounded-lg border border-white/10 bg-slate-900/80 p-2 text-xs"
                            >
                              <div
                                className={`flex justify-between ${
                                  m.winnerId === m.fighterA
                                    ? 'font-bold text-amber-400'
                                    : 'text-slate-200'
                                }`}
                              >
                                <span>{fa}</span>
                                {m.winnerId === m.fighterA && <span>Venceu</span>}
                              </div>
                              <div className="my-1 border-t border-white/5" />
                              <div
                                className={`flex justify-between ${
                                  m.winnerId === m.fighterB
                                    ? 'font-bold text-amber-400'
                                    : 'text-slate-200'
                                }`}
                              >
                                <span>{fb}</span>
                                {m.winnerId === m.fighterB && <span>Venceu</span>}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Next Match Action */}
            {nextOpponentId && (
              <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 sm:flex-row">
                <div className="flex items-center gap-4">
                  <CharacterPortrait
                    characterId="felipe"
                    customization={customization}
                    size={56}
                  />
                  <span className="font-display text-xl font-bold text-amber-400">VS</span>
                  <CharacterPortrait characterId={nextOpponentId} size={56} />
                  <div>
                    <div className="text-xs text-slate-300">Próximo Confronto Oficial</div>
                    <div className="font-display text-xl font-bold text-white">
                      Felipe Nagatu vs. {CHARACTERS[nextOpponentId]?.name}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onFightNextMatch(nextOpponentId)}
                  className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Subir ao Tatame
                </button>
              </div>
            )}

            {(tournament.currentRound === 'campeao' || tournament.currentRound === 'eliminado') && (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-900 p-4">
                <div className="text-sm font-semibold text-white">
                  {tournament.currentRound === 'campeao'
                    ? 'Campeão do Torneio! Títulos conquistados: ' + tournament.championshipsWon
                    : 'Você foi eliminado desta edição do Torneio.'}
                </div>
                <button
                  onClick={onResetTournament}
                  className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                >
                  Novo Campeonato
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const npcVisitCounters: Record<string, number> = {};

interface NpcModalProps {
  npc: NpcDef;
  progress: PlayerProgress;
  quests?: SideQuest[];
  storyGuideHint?: {
    chapterTitle: string;
    regionName: string;
    locationLabel: string;
    objectiveText: string;
    isSameRegion: boolean;
  };
  onGoToStoryObjective?: () => void;
  onStartSpar: (npc: NpcDef) => void;
  onAcceptOrClaimQuest: (quest: SideQuest) => void;
  onStartBabidiInfiltration?: () => void;
  onClose: () => void;
}

export const NpcModal: React.FC<NpcModalProps> = ({
  npc,
  progress,
  quests = [],
  storyGuideHint,
  onGoToStoryObjective,
  onStartSpar,
  onAcceptOrClaimQuest,
  onStartBabidiInfiltration,
  onClose,
}) => {
  const secretRevealed = progress.storyFlags.includes('secret_revealed');
  const activeQuests = quests.filter((q) => !progress.completedQuests.includes(q.id));
  const rel = progress.relationships?.[npc.characterId] ?? { friendship: 20, rivalry: 5 };
  const routine = getNpcRoutineState(npc, progress.timeOfDay ?? 'tarde');
  const memoryReaction = getNpcMemoryReaction(npc, progress);

  const [visitIndex] = useState(() => {
    const next = (npcVisitCounters[npc.id] ?? -1) + 1;
    npcVisitCounters[npc.id] = next;
    return next;
  });

  const contextualSpeech = (() => {
    const pick = (lines: string[]) => lines[visitIndex % lines.length];
    if (npc.characterId === 'gohan') {
      return secretRevealed
        ? pick([
            'Agora que sabemos da sua origem Saiyajin, Felipe, podemos treinar com força total!',
            'Depois de tudo o que enfrentamos juntos, sinto que seu Ki ainda pode ir muito além!',
          ])
        : pick([
            'E aí, Felipe! Vamos continuar treinando forte para o Torneio — seus movimentos no chão já são impressionantes.',
            'Só tome cuidado com a Videl na sala de aula — ela anda observando cada detalhe nosso!',
          ]);
    }
    if (npc.characterId === 'videl') {
      if (progress.storyFlags.includes('s3_ep135_done')) {
        return pick([
          'Depois de enfrentar ameaças como Bills e Freeza, Felipe, sei que a Terra está em boas mãos com vocês!',
          'Você e o Gohan evoluíram tanto... Mas não pense que vou deixar de treinar duro também!',
          'Quando quiser um treino de artes marciais aqui na escola para relaxar, é só me chamar!',
        ]);
      }
      if (secretRevealed) {
        return pick([
          'Agora faz todo sentido por que você já voava com tanta naturalidade, Felipe! Vamos lutar com tudo!',
          'Eu bem que desconfiava daquela velocidade toda desde o primeiro dia na aula de beisebol!',
          'Mesmo com poderes Saiyajins, não espere que eu pegue leve com você no tatame, Felipe!',
        ]);
      }
      if (progress.storyFlags.includes('ep18_flight_secret_with_videl') || progress.storyFlags.includes('videl_trained')) {
        return pick([
          'Pode deixar, Felipe — não contei ao Gohan nem ao Goten que você já sabe voar. Agora você também tem um segredo comigo!',
          'Continuo praticando o controle de Ki todo dia após a aula. Logo alcanço o ritmo de vocês dois!',
          'No Torneio Mundial, quero ver você mostrar um pouco mais dessa técnica que esconde na escola.',
        ]);
      }
      return pick([
        'Estou determinada a dominar o Ki e aprender a voar antes do Torneio Mundial!',
        'Tem alguma coisa diferente no jeito como você e o Gohan se movem no ginásio... ainda vou descobrir!',
        'Se precisar de ajuda para patrulhar Cidade Satã ou testar seus reflexos, pode contar comigo!',
      ]);
    }
    if (npc.characterId === 'vegeta') {
      return secretRevealed
        ? 'Mostre que o seu sangue Saiyajin não é apenas conversa, Felipe Nagatu!'
        : 'Saia da frente se não aguentar a pressão do meu treinamento!';
    }
    if (npc.characterId === 'piccolo') {
      return 'Há algo diferente no seu Ki desde o primeiro dia. Continue focado nos acontecimentos que vêm por aí.';
    }
    if (npc.characterId === 'goku') {
      return 'Que bom encontrar você por aqui, Felipe! Quando quiser medir forças de verdade, é só chamar!';
    }
    if (npc.characterId === 'chichi') {
      return 'Felipe querido, esta casa também é sua! Coma bem e estude bastante com o Gohan.';
    }
    if (npc.characterId === 'goten') {
      return 'Felipe! Quando a gente terminar as tarefas, vamos treinar no quintal com o Gohan e o Trunks!';
    }
    if (npc.characterId === 'trunks') {
      return 'Meu pai disse que seu Ki está ficando perigosamente forte. Quero ver até onde você chega!';
    }
    if (npc.characterId === 'bulma') {
      return 'Acabei de calibrar os sensores de Ki da Corporação Cápsula! Use a estação ao lado quando precisar recarregar.';
    }
    if (npc.characterId === 'kuririn') {
      return 'Faz tempo que eu não via um jovem evoluir tão rápido! Só tome cuidado perto da nave do Babidi.';
    }
    if (npc.characterId === 'kame') {
      return 'Ho ho ho! O verdadeiro segredo da Escola Tartaruga é equilibrar treino pesado, estudo e bom descanso.';
    }
    if (npc.characterId === 'yamcha') {
      return 'Ei, Felipe! Que tal testar sua velocidade contra o meu Punho do Lobo na clareira da floresta?';
    }
    if (npc.characterId === 'tenshinhan') {
      return 'Mantenha a mente calma mesmo no calor do combate. Quer medir técnicas aqui no tatame do dojo?';
    }
    if (npc.characterId === 'mrsatan') {
      return 'Hahahaha! Como Campeão Mundial, dou total permissão para você tirar uma foto ou jantar no meu hotel!';
    }
    if (npc.characterId === 'erasa') {
      return 'Felipe, você e o Gohan parecem tão misteriosos às vezes... Ainda bem que o Clube de Luta está em boas mãos!';
    }
    if (npc.characterId === 'rokan') {
      return 'Mostre disciplina e controle no ginásio escolar! Não destrua os sacos de pancada novos!';
    }
    if (npc.characterId === 'babidi') {
      return 'Gyahaha! Que energia deliciosa! Logo o selo de Majin Boo estará completamente carregado!';
    }
    if (npc.characterId === 'kaioh') {
      return 'Sinto uma perturbação sombria nos confins da Terra... Prepare todo o seu espírito Saiyajin, Felipe!';
    }
    return npc.role;
  })();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center gap-4">
          <CharacterPortrait characterId={npc.characterId} expression="confiante" size={72} />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-2xl font-bold text-white">{npc.name}</h3>
            <p className="text-xs text-slate-400">{npc.role}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
              <div>
                <div className="flex justify-between text-emerald-300">
                  <span>Amizade</span>
                  <span className="font-mono-num">{rel.friendship}%</span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-emerald-400"
                    style={{ width: `${Math.min(100, Math.max(0, rel.friendship))}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-amber-300">
                  <span>Rivalidade</span>
                  <span className="font-mono-num">{rel.rivalry}%</span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${Math.min(100, Math.max(0, rel.rivalry))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-[11px] text-slate-300">
          <span className="font-bold text-sky-300">Rotina Atual: </span>
          <span>{routine.activityLabel}</span>
        </div>

        <p className="mt-3 rounded-xl border border-white/10 bg-slate-900/70 p-3.5 text-sm text-slate-200">
          "{contextualSpeech}"
        </p>

        {memoryReaction.reactionLine && (
          <div className="mt-3 rounded-xl border border-violet-400/35 bg-violet-500/10 p-3 text-xs text-violet-100">
            <div className="font-bold text-violet-300">
              Memória Viva · {memoryReaction.memoryTag}
            </div>
            <p className="mt-1">“{memoryReaction.reactionLine}”</p>
          </div>
        )}

        {activeQuests.length > 0 && (
          <div className="mt-4 space-y-2.5">
            {activeQuests.map((q) => {
              const questCount = progress.questProgress[q.id] ?? 0;
              const questReady = questCount >= q.targetCount;
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-amber-300">
                    <span>Missão Secundária: {q.title}</span>
                    <span className="font-mono-num">
                      {Math.min(questCount, q.targetCount)}/{q.targetCount}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-200">{q.objectiveText}</p>
                  <p className="mt-1 text-emerald-300">
                    Recompensa: +{q.xpReward} XP · +{q.zeniReward} Zeni
                    {q.memoryUnlockId ? ' · +Memória' : ''}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {questReady ? (
                      <button
                        onClick={() => onAcceptOrClaimQuest(q)}
                        className="rounded-lg bg-emerald-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        Concluir & Receber Recompensa
                      </button>
                    ) : q.type === 'spar' && npc.canSpar ? (
                      <button
                        onClick={() => onStartSpar(npc)}
                        className="rounded-lg bg-amber-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        Lutar Agora
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {storyGuideHint && (
          <div className="mt-4 rounded-xl border border-sky-400/35 bg-sky-500/10 p-3.5 text-xs">
            <div className="font-bold text-sky-300">
              Para onde ir agora · {storyGuideHint.chapterTitle}
            </div>
            <p className="mt-1 font-semibold text-amber-200">
              Local Exato: {storyGuideHint.regionName} — {storyGuideHint.locationLabel}
            </p>
            <p className="mt-1 text-slate-200">{storyGuideHint.objectiveText}</p>
            <p className="mt-1 text-amber-300">
              {storyGuideHint.isSameRegion
                ? `Você já está em ${storyGuideHint.regionName} — siga o farol dourado no mapa.`
                : `Siga o farol de portal até ${storyGuideHint.regionName}.`}
            </p>
            {onGoToStoryObjective && (
              <button
                onClick={onGoToStoryObjective}
                className="mt-2.5 rounded-lg bg-sky-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
              >
                {storyGuideHint.isSameRegion ? 'Iniciar Episódio Agora →' : `Ir para ${storyGuideHint.regionName} →`}
              </button>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          {npc.characterId === 'kaioh' && onStartBabidiInfiltration && (
            <button
              onClick={onStartBabidiInfiltration}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/60 bg-violet-500/20 px-4 py-2 text-xs font-bold text-violet-100 hover:bg-violet-500/30 cursor-pointer"
            >
              <Shield className="h-4 w-4 text-violet-300" />
              Missão V17: Infiltrar Nave de Babidi →
            </button>
          )}
          {npc.canSpar && (
            <button
              onClick={() => onStartSpar(npc)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <Users className="h-4 w-4" />
              Batalha Amistosa
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

interface ResultModalProps {
  won: boolean;
  title: string;
  subtitle: string;
  xpEarned: number;
  zeniEarned: number;
  leveledUp: boolean;
  newLevel: number;
  failureReason?: string;
  combatTip?: string;
  combatSummary?: {
    maxCombo: number;
    totalDamage: number;
    perfectGuards: number;
    zVanishes: number;
  };
  fusionResult?: {
    outcome: FusionOutcome;
    perfectHits: number;
    minorMistakes: number;
    misses: number;
    accuracyPct: number;
  };
  nextDestination?: {
    chapterNumber: number;
    regionName: string;
    locationLabel: string;
    targetX: number;
    targetY: number;
  };
  nextActionLabel?: string;
  onNextAction?: () => void;
  onContinue: () => void;
  onRetry?: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  won,
  title,
  subtitle,
  xpEarned,
  zeniEarned,
  leveledUp,
  newLevel,
  failureReason,
  combatTip,
  combatSummary,
  fusionResult,
  nextDestination,
  nextActionLabel,
  onNextAction,
  onContinue,
  onRetry,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4 backdrop-blur-sm">
    <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A] p-5 sm:p-6 text-center shadow-2xl">
      <div
        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
          won ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
        }`}
      >
        {won ? <Trophy className="h-7 w-7" /> : <AlertTriangle className="h-7 w-7" />}
      </div>
      <h2 className="font-display mt-3 text-3xl font-extrabold text-white">{title}</h2>
      <p className="mt-1.5 text-xs text-slate-300">{subtitle}</p>
      {failureReason && (
        <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-xs text-rose-300">
          {failureReason}
        </p>
      )}
      {!won && combatTip && (
        <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-left text-xs">
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            Dica de Combate
          </div>
          <p className="mt-1 leading-relaxed text-amber-100/90">{combatTip}</p>
        </div>
      )}

      {won && (
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-slate-900/80 p-3 text-xs">
          <div>
            <div className="text-slate-400">Experiência</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-sky-400">
              +{xpEarned} XP
            </div>
          </div>
          <div>
            <div className="text-slate-400">Recompensa</div>
            <div className="font-mono-num mt-0.5 text-base font-bold text-amber-400">
              +{zeniEarned} Zeni
            </div>
          </div>
        </div>
      )}

      {fusionResult && (
        <div
          className={`mt-3 rounded-xl border p-3 text-xs ${
            fusionResult.outcome === 'perfect'
              ? 'border-cyan-400/45 bg-cyan-500/10'
              : fusionResult.outcome === 'failed'
              ? 'border-rose-400/40 bg-rose-500/10'
              : 'border-amber-400/45 bg-amber-500/10'
          }`}
        >
          <div className="font-bold text-white">
            {fusionResult.outcome === 'perfect'
              ? 'Resultado da Fusão: Gotenks (Fusão Perfeita!)'
              : fusionResult.outcome === 'fat'
              ? 'Resultado da Fusão: Gotenks Gordo (Fusão Falha)'
              : fusionResult.outcome === 'thin'
              ? 'Resultado da Fusão: Gotenks Magro (Fusão Falha)'
              : 'Resultado da Fusão: Sincronia Insuficiente'}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5 text-[10px]">
            <div>
              <div className="text-slate-400">Perfeitos</div>
              <div className="font-mono-num font-bold text-cyan-300">{fusionResult.perfectHits}</div>
            </div>
            <div>
              <div className="text-slate-400">Desvios</div>
              <div className="font-mono-num font-bold text-amber-300">{fusionResult.minorMistakes}</div>
            </div>
            <div>
              <div className="text-slate-400">Erros</div>
              <div className="font-mono-num font-bold text-rose-300">{fusionResult.misses}</div>
            </div>
            <div>
              <div className="text-slate-400">Precisão</div>
              <div className="font-mono-num font-bold text-emerald-300">{fusionResult.accuracyPct}%</div>
            </div>
          </div>
        </div>
      )}

      {won && !fusionResult && combatSummary && (
        <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 p-2.5 text-[10px]">
          <div>
            <div className="text-slate-400">Combo Máx</div>
            <div className="font-mono-num font-bold text-amber-300">{combatSummary.maxCombo}x</div>
          </div>
          <div>
            <div className="text-slate-400">Dano Total</div>
            <div className="font-mono-num font-bold text-sky-300">{combatSummary.totalDamage}</div>
          </div>
          <div>
            <div className="text-slate-400">Guarda Perf.</div>
            <div className="font-mono-num font-bold text-emerald-300">
              {combatSummary.perfectGuards}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Z-Vanish</div>
            <div className="font-mono-num font-bold text-violet-300">{combatSummary.zVanishes}</div>
          </div>
        </div>
      )}

      {leveledUp && (
        <div className="mt-3 rounded-lg border border-amber-400/40 bg-amber-500/15 py-2 text-xs font-bold text-amber-300">
          Subiu para o Nível {newLevel}! +4 Pontos de Atributo & +1 Ponto de Habilidade!
        </div>
      )}

      {won && nextDestination && (
        <div className="mt-3 rounded-xl border border-sky-400/45 bg-sky-500/12 p-3 text-left text-xs">
          <div className="font-bold uppercase tracking-wide text-amber-300">
            Próximo Destino Exato · Episódio {nextDestination.chapterNumber}
          </div>
          <div className="mt-1 font-semibold text-white">
            {nextDestination.regionName} — {nextDestination.locationLabel}
          </div>
          <div className="font-mono-num mt-0.5 text-[11px] text-sky-300">
            Farol dourado ativo no mapa · X:{nextDestination.targetX}, Y:{nextDestination.targetY}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            {fusionResult && fusionResult.outcome !== 'perfect'
              ? 'Tentar Fusão Perfeita'
              : 'Tentar Novamente'}
          </button>
        )}
        <button
          onClick={onContinue}
          className={`rounded-lg px-5 py-2 text-xs font-bold cursor-pointer ${
            won && onNextAction
              ? 'border border-white/20 text-slate-200 hover:bg-white/10'
              : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
          }`}
        >
          {won && onNextAction ? 'Explorar Região' : 'Continuar'}
        </button>
        {won && onNextAction && (
          <button
            onClick={onNextAction}
            className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            {nextActionLabel || 'Próximo Episódio →'}
          </button>
        )}
      </div>
    </div>
  </div>
);

interface SurvivalHubProps {
  progress: PlayerProgress;
  onStart: () => void;
  onClose: () => void;
}

export const SurvivalHub: React.FC<SurvivalHubProps> = ({ progress, onStart, onClose }) => {
  const bestWave = progress.survivalBestWave ?? 0;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Modo Sobrevivência</h2>
              <p className="text-xs text-slate-400">
                Enfrente 12 ondas seguidas mantendo sua vida entre os combates (+25% HP recuperado por vitória).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Voltar
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs">
          <div>
            <span className="font-bold text-emerald-300">Seu Recorde Atual: </span>
            <span className="font-mono-num text-white font-bold">
              Onda {bestWave} / {SURVIVAL_GAUNTLET.length}
            </span>
          </div>
          <button
            onClick={onStart}
            className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            Iniciar Sobrevivência (Onda 1)
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SURVIVAL_GAUNTLET.map((w) => {
            const enemy = CHARACTERS[w.enemyId];
            const cleared = bestWave >= w.wave;
            return (
              <div
                key={w.wave}
                className={`flex items-center gap-3 rounded-xl border p-3 text-xs ${
                  cleared
                    ? 'border-emerald-500/35 bg-[#162035]'
                    : 'border-white/10 bg-slate-900/70'
                }`}
              >
                <CharacterPortrait characterId={w.enemyId} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-amber-300 truncate">{w.title}</span>
                    {cleared && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="font-semibold text-white truncate">
                    {enemy?.name || w.enemyId}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {REGIONS[w.arenaRegion].name}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface BossRushSelectorProps {
  progress: PlayerProgress;
  onStartTrail: (trail: BossRushTrailDef) => void;
  onClose: () => void;
}

export const BossRushSelector: React.FC<BossRushSelectorProps> = ({
  progress,
  onStartTrail,
  onClose,
}) => {
  const clearedTiers = progress.bossRushClearedTiers || [];
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Flame className="h-5 w-5 text-rose-400" />
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Boss Rush Majin</h2>
              <p className="text-xs text-slate-400">
                Derrote todos os chefes da trilha em sequência contínua para ganhar recompensas épicas.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            Voltar
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {BOSS_RUSH_TRAILS.map((trail) => {
            const cleared = clearedTiers.includes(trail.id);
            return (
              <div
                key={trail.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#162035] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xl font-bold text-white">{trail.title}</h3>
                    <span className="rounded border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                      {trail.subtitle}
                    </span>
                    {cleared && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Concluída
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{trail.description}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {trail.bossIds.map((bossId, idx) => (
                      <div
                        key={`${trail.id}_${bossId}_${idx}`}
                        className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-900/80 px-2 py-1 text-[11px]"
                      >
                        <CharacterPortrait characterId={bossId} size={24} />
                        <span className="text-slate-200 font-medium">
                          {CHARACTERS[bossId]?.name || bossId}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] font-semibold text-amber-300">
                    Recompensa Final: {trail.rewardLabel}
                  </p>
                </div>

                <button
                  onClick={() => onStartTrail(trail)}
                  className="shrink-0 rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Iniciar Trilha
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

