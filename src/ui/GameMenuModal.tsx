import React, { useEffect, useState } from 'react';
import {
  User,
  Backpack,
  Compass,
  ScrollText,
  Sparkles,
  Zap,
  Settings,
  Save,
  X,
  Plus,
  ShoppingBag,
  Keyboard,
  RotateCcw,
  GitBranch,
  BookOpen,
  Award,
  Newspaper,
  Lock,
  CheckCircle2,
  TrendingUp,
  Swords,
  ShieldAlert,
  Lightbulb,
  Film,
  Play,
} from 'lucide-react';
import { CHARACTERS } from '../characters/characters';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { TECHNIQUES, TECHNIQUE_LIST } from '../combat/techniques';
import {
  ALL_TRANSFORMATION_ORDER,
  SEASON2_TRANSFORMATION_PROGRESSION,
  TRANSFORMATIONS,
  getTransformationMasteryModifiers,
} from '../combat/transformations';
import { soundEngine } from '../engine/audio';
import { DIALOGUES, SIDE_QUESTS, STORY_CHAPTERS } from '../story/campaign';
import {
  SEASON1_EPISODES,
  SPECIAL_SAGA_MISSIONS,
  buildSeason1EpisodeDialogue,
} from '../story/season1Data';
import {
  PLANNED_FUTURE_SAGAS,
  SEASON2_EPISODES,
  buildSeason2EpisodeDialogue,
} from '../story/season2Data';
import {
  SEASON3_EPISODES,
  buildSeason3EpisodeDialogue,
} from '../story/season3Data';
import {
  CONTROL_ACTION_META,
  DEFAULT_KEY_BINDINGS,
  DIFFICULTY_META,
  KEY_BINDING_PRESETS,
  formatKeyCode,
} from '../systems/controls';
import { ITEM_CATALOG, SHOP_ITEM_IDS } from '../systems/inventory';
import { calculatePowerLevel, getEffectiveAttributes } from '../systems/progression';
import {
  ACHIEVEMENTS,
  BESTIARY_ORDER,
  COMBAT_TIPS_GUIDE,
  FELIPE_MEMORIES,
  RELATIONSHIP_ROSTER,
  SKILL_TREE,
  TIME_OF_DAY_META,
  computeSkillBonuses,
  getBestiaryEntry,
  getTechniqueMasteryModifiers,
  getWorldNewsFeed,
} from '../systems/rpgSystems';
import { BABIDI_SHIP_INFILTRATION } from '../systems/infiltration';
import { DISGUISE_CATALOG } from '../systems/npcLivingWorld';
import { listAllSaves } from '../systems/save';
import { SkillTreeView } from './SkillTreeView';
import { REGIONS } from '../world/regions';
import {
  ActivityMiniGameType,
  Attributes,
  ControlAction,
  DialogueSequence,
  DisguiseId,
  EquipmentState,
  FelipeCustomization,
  GameSettings,
  InventoryItem,
  ItemCategory,
  PlayerProgress,
  RegionId,
  SaveData,
  TransformationId,
} from '../types/game';

export type MenuTabId =
  | 'personagem'
  | 'inventario'
  | 'mapa'
  | 'missoes'
  | 'galeria'
  | 'transformacoes'
  | 'tecnicas'
  | 'habilidades'
  | 'bestiario'
  | 'social'
  | 'config';

interface GameMenuModalProps {
  initialTab: MenuTabId;
  progress: PlayerProgress;
  customization: FelipeCustomization;
  inventory: InventoryItem[];
  equipment: EquipmentState;
  settings: GameSettings;
  isInGame: boolean;
  saveFeedback: string | null;
  onClose: () => void;
  onReturnToTitle: () => void;
  onAllocatePoint: (attr: keyof Attributes) => void;
  onUnlockSkill: (skillId: string) => void;
  onUpdateCustomization: (patch: Partial<FelipeCustomization>) => void;
  onUseOrEquipItem: (item: InventoryItem) => void;
  onBuyShopItem: (itemId: string) => void;
  onFastTravel: (regionId: RegionId) => void;
  onEquipTechniqueSlot: (slotIndex: number, techId: string) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onManualSave: (slot: 1 | 2 | 3) => void;
  onLoadSave: (data: SaveData) => void;
  onLaunchStoryChapter: (chapterIdx: number) => void;
  onLaunchSpecialMission?: (missionId: string) => void;
  onLaunchSeason1Episode?: (episodeId: string) => void;
  onLaunchSeason2Episode?: (episodeId: string) => void;
  onLaunchSeason3Episode?: (episodeId: string) => void;
  onLaunchActivity?: (activityType: ActivityMiniGameType, title: string) => void;
  onWatchCutscene?: (seq: DialogueSequence) => void;
  onStartBabidiInfiltration?: () => void;
  onEquipDisguise?: (id: DisguiseId) => void;
}

export const GameMenuModal: React.FC<GameMenuModalProps> = ({
  initialTab,
  progress,
  customization,
  inventory,
  equipment,
  settings,
  isInGame,
  saveFeedback,
  onClose,
  onReturnToTitle,
  onAllocatePoint,
  onUnlockSkill,
  onUpdateCustomization,
  onUseOrEquipItem,
  onBuyShopItem,
  onFastTravel,
  onEquipTechniqueSlot,
  onUpdateSettings,
  onManualSave,
  onLoadSave,
  onLaunchStoryChapter,
  onLaunchSpecialMission,
  onLaunchSeason1Episode,
  onLaunchSeason2Episode,
  onLaunchSeason3Episode,
  onLaunchActivity,
  onWatchCutscene,
  onStartBabidiInfiltration,
  onEquipDisguise,
}) => {
  const [tab, setTab] = useState<MenuTabId>(initialTab);
  const [missionSubTab, setMissionSubTab] = useState<'campanha' | 'especiais' | 'temporada1' | 'temporada2' | 'temporada3' | 'secundarias'>('campanha');
  const [season2ArcFilter, setSeason2ArcFilter] = useState<'todos' | 1 | 2 | 3 | 4 | 5 | 6>('todos');
  const [season3ArcFilter, setSeason3ArcFilter] = useState<'todos' | 1 | 2>('todos');
  const [galleryView, setGalleryView] = useState<'campanha' | 'temporada1' | 'temporada2' | 'temporada3'>('campanha');
  const [galleryArcFilter, setGalleryArcFilter] = useState<'todos' | 1 | 2 | 3 | 4 | 5 | 6>('todos');
  const [expandedSceneId, setExpandedSceneId] = useState<string | null>(null);
  const [invFilter, setInvFilter] = useState<'todos' | ItemCategory | 'loja'>('todos');
  const [bestiaryFilter, setBestiaryFilter] = useState<'todos' | 'ameaca_majin' | 'guerreiro_z' | 'torneio_mundo'>('todos');
  const [selectedBestiaryId, setSelectedBestiaryId] = useState<string | null>(null);
  const [showCombatTipsGuide, setShowCombatTipsGuide] = useState(false);
  const [selectedTechSlot, setSelectedTechSlot] = useState<number>(0);
  const [focusSkillNodeId, setFocusSkillNodeId] = useState<string | null>(null);
  const [listeningAction, setListeningAction] = useState<ControlAction | null>(null);
  const [previewExp, setPreviewExp] = useState<'confiante' | 'determinado' | 'focado' | 'alegre' | 'serio'>('confiante');
  const [previewTransform, setPreviewTransform] = useState<TransformationId>('base');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!listeningAction) return;
    const onCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }
      onUpdateSettings({
        keyBindings: {
          ...settings.keyBindings,
          [listeningAction]: e.code,
        },
      });
      setListeningAction(null);
    };
    window.addEventListener('keydown', onCaptureKey, { capture: true });
    return () => window.removeEventListener('keydown', onCaptureKey, { capture: true });
  }, [listeningAction, onUpdateSettings, settings.keyBindings]);

  const effAttrs = getEffectiveAttributes(
    progress.attributes,
    inventory,
    equipment,
    'base',
    progress.unlockedSkills
  );
  const powerLevel = calculatePowerLevel(
    progress.level,
    progress.attributes,
    inventory,
    equipment,
    previewTransform,
    progress.unlockedSkills
  );
  const saves = listAllSaves();
  const skillBonuses = computeSkillBonuses(progress.unlockedSkills);

  const tabs: Array<{ id: MenuTabId; label: string; icon: React.ReactNode }> = [
    { id: 'personagem', label: 'Personagem', icon: <User className="h-4 w-4" /> },
    { id: 'inventario', label: 'Inventário & Loja', icon: <Backpack className="h-4 w-4" /> },
    { id: 'mapa', label: 'Mapa', icon: <Compass className="h-4 w-4" /> },
    { id: 'missoes', label: 'Missões', icon: <ScrollText className="h-4 w-4" /> },
    { id: 'galeria', label: 'Galeria & Cenas', icon: <Film className="h-4 w-4" /> },
    { id: 'transformacoes', label: 'Transformações', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'tecnicas', label: 'Técnicas', icon: <Zap className="h-4 w-4" /> },
    {
      id: 'habilidades',
      label: `Árvore de Habilidades${(progress.skillPoints ?? 0) > 0 ? ` (${progress.skillPoints})` : ''}`,
      icon: <GitBranch className="h-4 w-4" />,
    },
    { id: 'bestiario', label: 'Bestiário', icon: <Swords className="h-4 w-4" /> },
    { id: 'social', label: 'Diário & Relações', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'config', label: 'Controles & Config', icon: <Settings className="h-4 w-4" /> },
  ];

  const primarySwatches = ['#1D3557', '#0F172A', '#EA580C', '#7C2D12', '#14532D', '#4C1D95', '#991B1B', '#E2E8F0'];
  const accentSwatches = ['#F59E0B', '#38BDF8', '#E2E8F0', '#10B981', '#EC4899', '#EF4444', '#A855F7', '#FACC15'];
  const hairSwatches = [
    { hex: '#111827', label: 'Preto' },
    { hex: '#451A03', label: 'Castanho' },
    { hex: '#1E3A8A', label: 'Azul' },
    { hex: '#CBD5E1', label: 'Prata' },
    { hex: '#7F1D1D', label: 'Carmesim' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 sm:p-6 backdrop-blur-md">
      <div className="flex h-[94dvh] sm:h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0F172A] shadow-2xl">
        {/* Top Menu Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              Menu do Guerreiro
            </h2>
            <span className="font-mono-num text-xs text-amber-400">
              {progress.zeni.toLocaleString('pt-BR')} Zeni · Poder {powerLevel.toLocaleString('pt-BR')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isInGame && (
              <button
                onClick={onReturnToTitle}
                className="min-h-[40px] rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Menu Principal
              </button>
            )}
            <button
              onClick={onClose}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <X className="h-4 w-4" />
              Retomar
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 bg-slate-900/60 px-3 py-2 sm:px-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                if (t.id === 'bestiario') {
                  soundEngine.playBestiarySfx('navigate_section');
                } else {
                  soundEngine.playMenuClick();
                }
                setFocusSkillNodeId(null);
                setTab(t.id);
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          {/* 1. PERSONAGEM & PERSONALIZAÇÃO INTEGRADA */}
          {tab === 'personagem' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-3">
                  <div className="flex items-center gap-4">
                    <CharacterPortrait
                      characterId="felipe"
                      expression={previewExp}
                      transformation={previewTransform}
                      customization={customization}
                      size={88}
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-2xl font-bold text-white">
                        Felipe Nagatu
                      </h3>
                      <p className="text-xs text-slate-400">
                        Nível {progress.level} · XP {progress.xp}/{progress.xpToNext}
                      </p>
                      <p className="font-mono-num mt-1 text-sm font-bold text-amber-400">
                        Poder de Luta: {powerLevel.toLocaleString('pt-BR')}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        Suspeita Escolar: <strong className="text-amber-300">{progress.suspicion ?? 0}%</strong> · Discretas: <strong className="text-emerald-300">{progress.discreetMissionsCompleted ?? 0}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-white/10 pt-2.5 space-y-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] text-slate-400 mr-1">Expressão:</span>
                      {(['confiante', 'determinado', 'focado', 'alegre', 'serio'] as const).map((ex) => (
                        <button
                          key={ex}
                          onClick={() => setPreviewExp(ex)}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize cursor-pointer ${
                            previewExp === ex
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] text-slate-400 mr-1">Prévia Forma:</span>
                      {ALL_TRANSFORMATION_ORDER.map((tid) => {
                        const unlocked = progress.unlockedTransformations.includes(tid);
                        return (
                          <button
                            key={tid}
                            onClick={() => unlocked && setPreviewTransform(tid)}
                            disabled={!unlocked}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                              previewTransform === tid
                                ? 'bg-sky-400 text-slate-950'
                                : unlocked
                                ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                : 'bg-slate-950 text-slate-600 cursor-not-allowed'
                            }`}
                          >
                            {TRANSFORMATIONS[tid].shortName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#162035] p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white">Atributos</h4>
                    <span className="font-mono-num text-xs font-semibold text-amber-400">
                      Pontos disponíveis: {progress.attributePoints}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {(
                      [
                        { key: 'forca', label: 'Força Física' },
                        { key: 'velocidade', label: 'Velocidade' },
                        { key: 'defesa', label: 'Defesa' },
                        { key: 'energiaKi', label: 'Energia Ki' },
                        { key: 'resistencia', label: 'Resistência (Vida)' },
                      ] as const
                    ).map((row) => (
                      <div key={row.key} className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">{row.label}</span>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num text-slate-400">
                            Base {progress.attributes[row.key]}
                          </span>
                          <span className="font-mono-num font-bold text-white">
                            Total {effAttrs[row.key]}
                          </span>
                          <button
                            disabled={progress.attributePoints <= 0}
                            onClick={() => onAllocatePoint(row.key)}
                            className={`flex h-6 w-6 items-center justify-center rounded border ${
                              progress.attributePoints > 0
                                ? 'border-amber-400 bg-amber-500/20 text-amber-300 hover:bg-amber-500 hover:text-slate-950 cursor-pointer'
                                : 'border-white/10 text-slate-600 cursor-not-allowed'
                            }`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Integrated Customization */}
              <div className="space-y-4 lg:col-span-7">
                <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white">
                      Personalização & Trajes de Felipe Nagatu
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          {
                            label: 'Nagatu Clássico',
                            patch: { outfitStyle: 'armadura_leve', primaryColor: '#1D3557', accentColor: '#F59E0B', accessory: 'braceletes_dourados', hairTint: '#111827', scarStyle: 'nenhuma' },
                          },
                          {
                            label: 'Príncipe Real',
                            patch: { outfitStyle: 'armadura_real', primaryColor: '#0F172A', accentColor: '#FACC15', accessory: 'capa_curta', hairTint: '#111827', scarStyle: 'sobrancelha' },
                          },
                          {
                            label: 'Estrela Laranja',
                            patch: { outfitStyle: 'escola_estrela', primaryColor: '#1D3557', accentColor: '#EF4444', accessory: 'nenhum', hairTint: '#111827', scarStyle: 'nenhuma' },
                          },
                          {
                            label: 'Mestre Z',
                            patch: { outfitStyle: 'manto_mestre', primaryColor: '#4C1D95', accentColor: '#38BDF8', accessory: 'espada_costas', hairTint: '#111827', scarStyle: 'rosto' },
                          },
                        ] as const
                      ).map((preset) => (
                        <button
                          key={preset.label}
                          onClick={() => onUpdateCustomization(preset.patch)}
                          className="rounded border border-white/15 bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:border-amber-400 hover:text-amber-300 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400">Estilo do Traje de Combate (6 Opções)</label>
                    <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {(
                        [
                          { id: 'armadura_leve', label: 'Armadura Leve' },
                          { id: 'armadura_real', label: 'Armadura Real' },
                          { id: 'gi_saiyajin', label: 'Gi Saiyajin' },
                          { id: 'manto_mestre', label: 'Manto de Mestre' },
                          { id: 'traje_urbano', label: 'Traje Urbano' },
                          { id: 'escola_estrela', label: 'Uniforme Estrela' },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          onClick={() => onUpdateCustomization({ outfitStyle: st.id })}
                          className={`rounded-lg border py-2 px-2 text-xs font-semibold cursor-pointer ${
                            customization.outfitStyle === st.id
                              ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                              : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-slate-400">Cor Principal do Traje</label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {primarySwatches.map((hex) => (
                          <button
                            key={hex}
                            onClick={() => onUpdateCustomization({ primaryColor: hex })}
                            className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                              customization.primaryColor === hex ? 'border-white scale-110' : 'border-white/20'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Cor de Detalhes</label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {accentSwatches.map((hex) => (
                          <button
                            key={hex}
                            onClick={() => onUpdateCustomization({ accentColor: hex })}
                            className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                              customization.accentColor === hex ? 'border-white scale-110' : 'border-white/20'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-slate-400">Tom do Cabelo (Base)</label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {hairSwatches.map((hs) => (
                          <button
                            key={hs.hex}
                            title={hs.label}
                            onClick={() => onUpdateCustomization({ hairTint: hs.hex })}
                            className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                              (customization.hairTint || '#111827') === hs.hex
                                ? 'border-amber-400 scale-110'
                                : 'border-white/20'
                            }`}
                            style={{ backgroundColor: hs.hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400">Marca / Cicatriz de Batalha</label>
                      <div className="mt-1.5 flex gap-2">
                        {(
                          [
                            { id: 'nenhuma', label: 'Nenhuma' },
                            { id: 'rosto', label: 'Bochecha' },
                            { id: 'sobrancelha', label: 'Sobrancelha' },
                          ] as const
                        ).map((sc) => (
                          <button
                            key={sc.id}
                            onClick={() => onUpdateCustomization({ scarStyle: sc.id })}
                            className={`flex-1 rounded-lg border py-1.5 text-xs font-medium cursor-pointer ${
                              (customization.scarStyle || 'nenhuma') === sc.id
                                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                                : 'border-white/10 bg-slate-900 text-slate-300'
                            }`}
                          >
                            {sc.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400">Acessório Visual (8 Opções)</label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {(
                        [
                          { id: 'braceletes_dourados', label: 'Braceletes' },
                          { id: 'bandana_guerreiro', label: 'Bandana' },
                          { id: 'capa_curta', label: 'Capa Curta' },
                          { id: 'pesos_treino', label: 'Pesos' },
                          { id: 'scouter', label: 'Scouter' },
                          { id: 'aureola', label: 'Auréola' },
                          { id: 'espada_costas', label: 'Espada Z' },
                          { id: 'nenhum', label: 'Nenhum' },
                        ] as const
                      ).map((acc) => (
                        <button
                          key={acc.id}
                          onClick={() => onUpdateCustomization({ accessory: acc.id })}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                            customization.accessory === acc.id
                              ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                              : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-slate-400">Estilo de Combate</label>
                      <div className="mt-1.5 flex gap-2">
                        {(
                          [
                            { id: 'equilibrado', label: 'Equilibrado' },
                            { id: 'agressivo', label: 'Agressivo' },
                            { id: 'tecnico', label: 'Técnico' },
                          ] as const
                        ).map((cs) => (
                          <button
                            key={cs.id}
                            onClick={() => onUpdateCustomization({ combatStyle: cs.id })}
                            className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                              customization.combatStyle === cs.id
                                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                                : 'border-white/10 bg-slate-900 text-slate-300'
                            }`}
                          >
                            {cs.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400">Cor dos Efeitos de Ki</label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {progress.unlockedKiColors.map((hex) => (
                          <button
                            key={hex}
                            onClick={() => onUpdateCustomization({ kiEffectColor: hex })}
                            className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                              customization.kiEffectColor === hex ? 'border-white scale-110' : 'border-white/20'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* New Visual & Strike Effect Modifications */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs text-slate-400">Estilo da Aura Saiyajin</label>
                      <div className="mt-1.5 flex gap-2">
                        {(
                          [
                            { id: 'chama', label: 'Chama' },
                            { id: 'eletrica', label: 'Elétrica' },
                            { id: 'serena', label: 'Serena' },
                          ] as const
                        ).map((au) => (
                          <button
                            key={au.id}
                            onClick={() => onUpdateCustomization({ auraStyle: au.id })}
                            className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                              customization.auraStyle === au.id
                                ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                                : 'border-white/10 bg-slate-900 text-slate-300'
                            }`}
                          >
                            {au.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-slate-400">Efeito de Impacto dos Golpes</label>
                      <div className="mt-1.5 flex gap-2">
                        {(
                          [
                            { id: 'impacto', label: 'Impacto' },
                            { id: 'energia', label: 'Energia' },
                            { id: 'relampago', label: 'Relâmpago' },
                          ] as const
                        ).map((he) => (
                          <button
                            key={he.id}
                            onClick={() => onUpdateCustomization({ hitEffectStyle: he.id })}
                            className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                              customization.hitEffectStyle === he.id
                                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                                : 'border-white/10 bg-slate-900 text-slate-300'
                            }`}
                          >
                            {he.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                    <div>
                      <div className="font-semibold text-white">Cauda Saiyajin</div>
                      <div className="text-slate-400">
                        {progress.storyFlags.includes('secret_revealed')
                          ? 'Segredo revelado — você pode alternar a exibição da cauda.'
                          : 'Mantida escondida durante os capítulos iniciais.'}
                      </div>
                    </div>
                    <button
                      disabled={!progress.storyFlags.includes('secret_revealed')}
                      onClick={() =>
                        onUpdateCustomization({ tailVisible: !customization.tailVisible })
                      }
                      className={`rounded-lg border px-3 py-1.5 font-semibold ${
                        !progress.storyFlags.includes('secret_revealed')
                          ? 'border-white/10 text-slate-500 cursor-not-allowed'
                          : customization.tailVisible
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300 cursor-pointer'
                          : 'border-white/15 bg-slate-900 text-slate-300 cursor-pointer'
                      }`}
                    >
                      {customization.tailVisible ? 'Visível' : 'Escondida'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. INVENTÁRIO & LOJA */}
          {tab === 'inventario' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'todos', label: 'Mochila' },
                      { id: 'recuperacao', label: 'Recuperação' },
                      { id: 'equipamento', label: 'Equipamentos' },
                      { id: 'acessorio', label: 'Acessórios' },
                      { id: 'tecnica', label: 'Manuais' },
                      { id: 'missao', label: 'Missão' },
                      { id: 'loja', label: 'Loja Cápsula' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setInvFilter(f.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        invFilter === f.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {f.id === 'loja' && <ShoppingBag className="h-3.5 w-3.5" />}
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono-num text-xs font-bold text-amber-400">
                  Saldo: {progress.zeni.toLocaleString('pt-BR')} Zeni
                </span>
              </div>

              {invFilter === 'loja' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {SHOP_ITEM_IDS.map((id) => {
                    const item = ITEM_CATALOG[id];
                    const canBuy = progress.zeni >= item.priceZeni;
                    return (
                      <div
                        key={id}
                        className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#162035] p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white">{item.name}</span>
                            <span className="font-mono-num text-amber-400">{item.priceZeni} Zeni</span>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-300">{item.description}</p>
                          <p className="mt-1.5 text-[11px] font-medium text-emerald-300">
                            {item.effectText}
                          </p>
                        </div>
                        <button
                          disabled={!canBuy}
                          onClick={() => onBuyShopItem(id)}
                          className={`mt-3 w-full rounded-lg py-1.5 text-xs font-bold ${
                            canBuy
                              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Comprar
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {inventory
                    .filter((it) => invFilter === 'todos' || it.category === invFilter)
                    .map((item) => {
                      const disguiseItemMap: Record<string, DisguiseId> = {
                        disfarce_soldado_majin_item: 'disfarce_soldado_majin',
                        uniforme_escola_discreto_item: 'uniforme_escola_discreto',
                        manto_sombra_item: 'manto_sombra',
                      };
                      const mappedDisguise = disguiseItemMap[item.id];
                      const isDisguiseEquipped =
                        Boolean(mappedDisguise) && progress.equippedDisguise === mappedDisguise;
                      const isEquipped =
                        equipment.trajeId === item.id ||
                        equipment.acessorioId === item.id ||
                        isDisguiseEquipped;
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#162035] p-4"
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-white">{item.name}</span>
                              <span className="font-mono-num text-slate-400">x{item.quantity}</span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-300">{item.description}</p>
                            <p className="mt-1.5 text-[11px] text-sky-300">{item.effectText}</p>
                          </div>
                          {item.category !== 'missao' && (
                            <button
                              onClick={() => {
                                if (mappedDisguise && onEquipDisguise) {
                                  onEquipDisguise(isDisguiseEquipped ? 'none' : mappedDisguise);
                                  return;
                                }
                                onUseOrEquipItem(item);
                              }}
                              className={`mt-3 w-full rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                                isEquipped
                                  ? 'border border-emerald-400 bg-emerald-500/20 text-emerald-300'
                                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                              }`}
                            >
                              {mappedDisguise
                                ? isDisguiseEquipped
                                  ? 'Disfarce Ativo (Remover)'
                                  : 'Vestir Disfarce'
                                : item.equipSlot
                                ? isEquipped
                                  ? 'Equipado'
                                  : 'Equipar'
                                : item.techniqueId || item.kiColorUnlock
                                ? 'Aprender / Ativar'
                                : 'Usar Item'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* 3. MAPA DO MUNDO */}
          {tab === 'mapa' && (() => {
            const activeCh =
              STORY_CHAPTERS[Math.min(progress.storyChapterIndex, STORY_CHAPTERS.length - 1)];
            const mapNodes: Array<{
              id: RegionId;
              x: number;
              y: number;
              shortName: string;
            }> = [
              { id: 'sala_do_tempo', x: 24, y: 18, shortName: 'Sala do Tempo' },
              { id: 'montanhas', x: 48, y: 18, shortName: 'Montanhas' },
              { id: 'terras_babidi', x: 70, y: 18, shortName: 'Nave Babidi' },
              { id: 'interior_boo', x: 88, y: 20, shortName: 'Interior Boo' },
              { id: 'area_residencial', x: 16, y: 50, shortName: 'Monte Paozu' },
              { id: 'escola_estrela_laranja', x: 35, y: 50, shortName: 'Escola' },
              { id: 'cidade_satan', x: 54, y: 50, shortName: 'Cidade Satã' },
              { id: 'arena_torneio', x: 76, y: 50, shortName: 'Arena Torneio' },
              { id: 'planeta_kaioh', x: 90, y: 52, shortName: 'Planeta Kaioh' },
              { id: 'florestas', x: 46, y: 82, shortName: 'Florestas' },
              { id: 'ilha_kame', x: 78, y: 82, shortName: 'Ilha do Kame' },
            ];
            const nodeById = Object.fromEntries(mapNodes.map((n) => [n.id, n])) as Record<
              RegionId,
              (typeof mapNodes)[number]
            >;
            const edges: Array<[RegionId, RegionId]> = [
              ['sala_do_tempo', 'montanhas'],
              ['area_residencial', 'escola_estrela_laranja'],
              ['escola_estrela_laranja', 'cidade_satan'],
              ['cidade_satan', 'arena_torneio'],
              ['cidade_satan', 'montanhas'],
              ['montanhas', 'terras_babidi'],
              ['terras_babidi', 'interior_boo'],
              ['terras_babidi', 'planeta_kaioh'],
              ['cidade_satan', 'florestas'],
              ['area_residencial', 'florestas'],
              ['florestas', 'ilha_kame'],
            ];

            return (
              <div className="space-y-4">
                {/* Interactive Visual World Map */}
                <div className="relative h-56 w-full overflow-hidden rounded-xl border border-white/15 bg-gradient-to-b from-[#0C192C] via-[#10243E] to-[#0B1626] p-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span className="font-bold uppercase tracking-wider text-sky-300">
                      Mapa Tático das Regiões & Portais
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 text-sky-300">
                        <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Você
                      </span>
                      <span className="flex items-center gap-1 text-amber-300">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Farol Ep. {activeCh?.number}
                      </span>
                    </div>
                  </div>

                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    {edges.map(([a, b]) => {
                      const na = nodeById[a];
                      const nb = nodeById[b];
                      const lockedEdge =
                        (b === 'terras_babidi' || a === 'terras_babidi') &&
                        !progress.storyFlags.includes('arc_babidi_open');
                      return (
                        <line
                          key={`${a}-${b}`}
                          x1={na.x}
                          y1={na.y}
                          x2={nb.x}
                          y2={nb.y}
                          stroke={lockedEdge ? 'rgba(239, 68, 68, 0.38)' : 'rgba(125, 211, 252, 0.48)'}
                          strokeWidth="0.7"
                          strokeDasharray={lockedEdge ? '2 2' : 'none'}
                        />
                      );
                    })}
                  </svg>

                  {mapNodes.map((node) => {
                    const r = REGIONS[node.id];
                    const unlocked =
                      r.unlockedByDefault ||
                      !r.requiredStoryFlag ||
                      progress.storyFlags.includes(r.requiredStoryFlag);
                    const isHere = progress.currentRegion === r.id;
                    const activeChapterHere = activeCh?.regionId === r.id;

                    return (
                      <button
                        key={node.id}
                        disabled={!unlocked || isHere}
                        onClick={() => onFastTravel(r.id)}
                        style={{ left: `${node.x}%`, top: `${node.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-2.5 py-1 text-[11px] font-bold shadow-lg transition-transform ${
                          isHere
                            ? 'z-10 border-sky-300 bg-sky-500 text-slate-950 scale-105 cursor-default'
                            : activeChapterHere && unlocked
                            ? 'z-10 border-amber-300 bg-amber-500/90 text-slate-950 hover:scale-105 cursor-pointer'
                            : unlocked
                            ? 'border-white/25 bg-[#0B101B]/92 text-slate-100 hover:border-sky-400 hover:scale-105 cursor-pointer'
                            : 'border-rose-500/35 bg-slate-900/85 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                          {activeChapterHere && (
                            <span className="inline-block h-2 w-2 rounded-full bg-amber-200 animate-ping" />
                          )}
                          {node.shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Object.values(REGIONS).map((r) => {
                    const unlocked =
                      r.unlockedByDefault ||
                      !r.requiredStoryFlag ||
                      progress.storyFlags.includes(r.requiredStoryFlag);
                    const isHere = progress.currentRegion === r.id;
                    const activeChapterHere = activeCh?.regionId === r.id;
                    return (
                      <div
                        key={r.id}
                        className={`flex flex-col justify-between rounded-xl border p-4 ${
                          activeChapterHere
                            ? 'border-amber-400 bg-amber-500/12 shadow-[0_0_24px_rgba(250,204,21,0.12)]'
                            : isHere
                            ? 'border-sky-400/70 bg-sky-500/10'
                            : 'border-white/10 bg-[#162035]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="font-display text-xl font-bold text-white flex items-center gap-2">
                              {activeChapterHere && (
                                <span
                                  title="Farol do Próximo Capítulo"
                                  className="inline-block h-3 w-3 rounded-full bg-amber-400 animate-ping"
                                />
                              )}
                              {r.name}
                            </h4>
                            <span
                              className={`text-xs font-semibold ${
                                activeChapterHere
                                  ? 'text-amber-300'
                                  : isHere
                                  ? 'text-sky-300'
                                  : 'text-slate-400'
                              }`}
                            >
                              {isHere && activeChapterHere
                                ? 'Você está aqui · Farol Ativo'
                                : activeChapterHere
                                ? `Farol Ep. ${activeCh.number}`
                                : isHere
                                ? 'Posição Atual'
                                : unlocked
                                ? 'Desbloqueada'
                                : 'Bloqueada'}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-sky-300">{r.subtitle}</p>
                          <p className="mt-1.5 text-xs text-slate-300">{r.description}</p>
                          {activeChapterHere && activeCh && (
                            <div className="mt-2.5 rounded-lg border border-amber-400/40 bg-slate-950/70 p-2 text-[11px]">
                              <div className="font-bold text-amber-300">
                                ★ Objetivo Ep. {activeCh.number}: {activeCh.title}
                              </div>
                              <div className="mt-0.5 text-slate-100">
                                Local Exato: {activeCh.locationLabel || r.name}
                              </div>
                              <div className="font-mono-num mt-0.5 text-emerald-300">
                                Coordenadas do Farol: X:{activeCh.spawnX}, Y:{activeCh.spawnY}
                              </div>
                            </div>
                          )}
                        </div>
                        <button
                          disabled={!unlocked || isHere}
                          onClick={() => onFastTravel(r.id)}
                          className={`mt-4 rounded-lg py-2 text-xs font-bold ${
                            isHere
                              ? 'bg-amber-500/20 text-amber-300 cursor-default'
                              : unlocked
                              ? 'bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isHere ? 'Você está aqui' : unlocked ? 'Viajar para Região' : 'Avance na História'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* 4. MISSÕES, CAPÍTULOS & TEMPORADA 1 */}
          {tab === 'missoes' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
                {(
                  [
                    { id: 'campanha', label: `Campanha Kai (${STORY_CHAPTERS.length})` },
                    { id: 'especiais', label: `Missões de Arco & Escola (${SPECIAL_SAGA_MISSIONS.length})` },
                    { id: 'temporada1', label: `Temporada 1 (Ep. 1–80)` },
                    { id: 'temporada2', label: `T2 · Daima & Prep. (Ep. 81–105)` },
                    { id: 'temporada3', label: `T2 Cont. · Deuses & Freeza (Ep. 106–135)` },
                    { id: 'secundarias', label: `Secundárias (${SIDE_QUESTS.length})` },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setMissionSubTab(sub.id)}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                      missionSubTab === sub.id
                        ? 'border-amber-400 bg-amber-500 text-slate-950'
                        : 'border-white/10 bg-slate-900 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {missionSubTab === 'campanha' && (
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    Campanha Principal · O Saiyajin Esquecido (61 Capítulos)
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Numeração própria dos {STORY_CHAPTERS.length} capítulos da campanha principal.
                  </p>
                  <div className="mt-3 space-y-2.5">
                    {STORY_CHAPTERS.map((ch, idx) => {
                      const isCompletedExplicit =
                        (progress.completedChapterIds || []).includes(ch.id) ||
                        (ch.number === 61 && (progress.storyFlags || []).includes('ep61_epilogue_uub'));
                      const done = idx < progress.storyChapterIndex || isCompletedExplicit;
                      const active = !done && idx === progress.storyChapterIndex;
                      const regionName = REGIONS[ch.regionId]?.name || ch.regionId;
                      return (
                        <div
                          key={ch.id}
                          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                            active
                              ? 'border-amber-400 bg-amber-500/10'
                              : done
                              ? 'border-emerald-500/30 bg-[#162035]'
                              : 'border-white/10 bg-slate-900/60 opacity-75'
                          }`}
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-amber-300">{ch.arcName}</span>
                              <span className="text-sky-300">
                                · {regionName} ({ch.locationLabel || regionName})
                              </span>
                              {ch.battleConfig?.teamFormatLabel && (
                                <span className="rounded border border-cyan-400/45 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
                                  {ch.battleConfig.teamFormatLabel}
                                </span>
                              )}
                              {ch.activityTitle && (
                                <span className="rounded border border-emerald-400/45 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                                  Atividade Jogável
                                </span>
                              )}
                            </div>
                            <h4 className="font-display text-lg font-bold text-white">{ch.title}</h4>
                            <p className="mt-0.5 text-xs text-slate-300">{ch.summary}</p>
                            <p className="mt-1 text-[11px] text-emerald-300">
                              Objetivo: {ch.objectiveText}
                            </p>
                          </div>
                          <button
                            disabled={idx > progress.storyChapterIndex}
                            onClick={() => onLaunchStoryChapter(idx)}
                            className={`rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 ${
                              idx <= progress.storyChapterIndex
                                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {done ? 'Rejogar Capítulo' : active ? 'Jogar Capítulo' : 'Bloqueado'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 rounded-xl border border-purple-400/40 bg-[#151D35] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="text-xs font-bold text-purple-300">
                        Continuação após o Ep. 61 · 2ª Temporada & Dragon Ball Super (Ep. 81–135)
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">
                        Após concluir o Ep. 61 (Encontro com Uub), a história segue automaticamente para Dragon Ball Daima (Ep. 81–105) e depois para Batalha dos Deuses & Golden Freeza (Ep. 106–135). Você também pode acessar qualquer episódio pelas abas acima!
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setMissionSubTab('temporada2')}
                        className="rounded-lg bg-purple-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-purple-400 cursor-pointer"
                      >
                        Ir para T2 (Ep. 81–105)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMissionSubTab('temporada3')}
                        className="rounded-lg border border-sky-400/45 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                      >
                        Deuses & Freeza (106–135)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {missionSubTab === 'especiais' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      Missões Especiais de Arco & Vida Escolar
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Missões jogáveis exclusivas da fanfic e atividades da Escola Estrela Laranja (Suspeita atual: {progress.suspicion ?? 0}%).
                    </p>
                  </div>

                  {onStartBabidiInfiltration && (() => {
                    const babidiRecord =
                      progress.infiltrationRecords?.[BABIDI_SHIP_INFILTRATION.missionId] ||
                      progress.infiltrationRecords?.babidi_ship;
                    const intelDone = (progress.collectedIntelIds || []).length;
                    const prisonersDone = (progress.freedPrisonerIds || []).length;
                    const approachLabel = babidiRecord?.completed
                      ? babidiRecord.approach === 'silent'
                        ? 'Fantasma Silencioso'
                        : babidiRecord.approach === 'disguise'
                        ? 'Infiltrado Disfarçado'
                        : 'Ataque Frontal'
                      : 'Pendente';
                    return (
                      <div className="rounded-xl border-2 border-violet-400/55 bg-gradient-to-r from-[#171230] to-[#121D33] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold uppercase tracking-wider text-violet-300">
                            V17 · Infiltração & Mundo Vivo
                          </span>
                          <span
                            className={`font-bold ${
                              babidiRecord?.completed ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            Abordagem: {approachLabel}
                          </span>
                        </div>
                        <h4 className="mt-1 font-display text-lg font-bold text-white">
                          {BABIDI_SHIP_INFILTRATION.title}
                        </h4>
                        <p className="mt-1 text-xs text-slate-300">
                          Oculte seu Ki ([K]), use o sonar ([R]), desative câmeras em terminais, encontre dutos secretos, vista disfarces e resgate o batedor antes de alcançar o núcleo.
                        </p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-200">
                          <span>
                            Dossiês: {intelDone}/{BABIDI_SHIP_INFILTRATION.intels.length} · Reféns:{' '}
                            {prisonersDone}/{BABIDI_SHIP_INFILTRATION.prisoners.length}
                          </span>
                          <button
                            type="button"
                            onClick={onStartBabidiInfiltration}
                            className="min-h-[40px] rounded-lg bg-violet-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-violet-400 cursor-pointer"
                          >
                            {babidiRecord?.completed ? 'Repetir Infiltração' : 'Iniciar Infiltração'}
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {onLaunchActivity && (
                    <div className="rounded-xl border border-sky-400/30 bg-[#121D33] p-4">
                      <h4 className="text-sm font-bold text-sky-200">
                        Atividades Jogáveis Rápidas · Escola Estrela Laranja & Treinos
                      </h4>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {(
                          [
                            { type: 'class_quiz' as const, label: 'Aula Normal (Quiz)' },
                            { type: 'math_quiz' as const, label: 'Aula de Matemática' },
                            { type: 'pe_run' as const, label: 'Educação Física (Corrida)' },
                            { type: 'baseball_hit' as const, label: 'Rebatida no Beisebol' },
                            { type: 'power_suppression' as const, label: 'Disfarçar o Poder (Ki)' },
                            { type: 'stealth_observe' as const, label: 'Observar Sem Revelar' },
                          ] as const
                        ).map((act) => (
                          <button
                            key={act.type}
                            type="button"
                            onClick={() => onLaunchActivity(act.type, act.label)}
                            className="min-h-[38px] rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-100 hover:bg-sky-500/25 cursor-pointer"
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {SPECIAL_SAGA_MISSIONS.map((sm) => {
                      const done = (progress.completedSpecialMissions ?? []).includes(sm.id);
                      return (
                        <div
                          key={sm.id}
                          className={`flex flex-col justify-between rounded-xl border p-4 ${
                            done ? 'border-emerald-400/40 bg-[#162035]' : 'border-amber-400/35 bg-[#162035]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold text-amber-300">{sm.arcBadge}</span>
                              <span className={done ? 'font-bold text-emerald-300' : 'text-sky-300'}>
                                {done ? 'Concluída' : REGIONS[sm.regionId].name}
                              </span>
                            </div>
                            <h4 className="mt-1 font-display text-lg font-bold text-white">{sm.title}</h4>
                            <p className="mt-1 text-xs text-slate-300">{sm.description}</p>
                            <p className="mt-1.5 text-[11px] text-emerald-300">
                              Objetivo: {sm.objectiveText}
                            </p>
                            {sm.discreetBonusLabel && (
                              <p className="mt-1 text-[10px] font-semibold text-amber-200">
                                Bônus: {sm.discreetBonusLabel}
                              </p>
                            )}
                          </div>
                          {onLaunchSpecialMission && (
                            <button
                              type="button"
                              onClick={() => onLaunchSpecialMission(sm.id)}
                              className="mt-3 w-full min-h-[40px] rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                            >
                              {done ? 'Rejogar Missão' : 'Iniciar Missão'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {missionSubTab === 'temporada1' && (
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      1ª Temporada Completa · Roteiros 1 a 80
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Todos os 80 episódios da fanfic com títulos, objetivos, locais e cenas jogáveis — incluindo o Oozaru Controlado (Ep. 25), o Despertar SSJ unificado (Ep. 76 / Cap. 27) e o Encerramento (Ep. 80).
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SEASON1_EPISODES.map((ep) => {
                      const done = (progress.completedSeason1EpisodeIds ?? []).includes(ep.id);
                      const canPlaySpecial = Boolean(ep.linkedSpecialMissionId && onLaunchSpecialMission);
                      const canPlayChapter =
                        typeof ep.linkedChapterNumber === 'number' &&
                        ep.linkedChapterNumber - 1 <= progress.storyChapterIndex;
                      const canPlayActivity = Boolean(ep.activityType && onLaunchActivity);
                      return (
                        <div
                          key={ep.id}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                            done
                              ? 'border-emerald-400/40 bg-[#162035]'
                              : ep.episode === 76 || ep.episode === 80 || ep.episode === 25
                              ? 'border-amber-400/50 bg-[#182238]'
                              : 'border-white/10 bg-slate-900/70'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-amber-300">
                                T1 Ep. {ep.episode} · {ep.arcLabel}
                              </span>
                              {done && <span className="font-bold text-emerald-300">Concluído</span>}
                            </div>
                            <h4 className="mt-0.5 font-display text-base font-bold text-white">
                              {ep.title}
                            </h4>
                            <p className="mt-1 text-[11px] text-slate-300">{ep.summary}</p>
                            <p className="mt-1 text-[10px] text-emerald-300">
                              Objetivo: {ep.objectiveText}
                            </p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              Local: {ep.locationLabel}
                            </p>
                            {ep.unlockHint && (
                              <p className="mt-1 text-[10px] font-bold text-sky-300">{ep.unlockHint}</p>
                            )}
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {onWatchCutscene && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playMenuClick();
                                  onWatchCutscene(buildSeason1EpisodeDialogue(ep));
                                }}
                                className="flex-1 rounded-lg border border-white/15 bg-slate-800/90 py-1.5 px-2 text-[11px] font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer"
                              >
                                Assistir Cena
                              </button>
                            )}
                            {(onLaunchSeason1Episode || canPlaySpecial || canPlayChapter || canPlayActivity) && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (onLaunchSeason1Episode) {
                                    onLaunchSeason1Episode(ep.id);
                                  } else if (ep.linkedSpecialMissionId && onLaunchSpecialMission) {
                                    onLaunchSpecialMission(ep.linkedSpecialMissionId);
                                  } else if (canPlayChapter && typeof ep.linkedChapterNumber === 'number') {
                                    onLaunchStoryChapter(ep.linkedChapterNumber - 1);
                                  } else if (ep.activityType && onLaunchActivity) {
                                    onLaunchActivity(ep.activityType, ep.title);
                                  }
                                }}
                                className="flex-1 rounded-lg bg-sky-500 py-1.5 px-2 text-[11px] font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                              >
                                {done ? 'Rejogar Episódio' : 'Jogar Episódio'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {missionSubTab === 'temporada2' && (() => {
                const completedS2 = progress.completedSeason2EpisodeIds ?? [];
                const filteredS2 = SEASON2_EPISODES.filter(
                  (ep) => season2ArcFilter === 'todos' || ep.arcNumber === season2ArcFilter
                );
                return (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-2 rounded-xl border border-purple-400/35 bg-[#161D35] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-display text-xl font-bold text-white">
                          2ª Temporada · Daima & Preparação Batalha dos Deuses (Ep. 81–105)
                        </h3>
                        <p className="mt-1 text-xs text-slate-300">
                          Dragon Ball Daima (Ep. 81–100) e Preparação para Batalha dos Deuses (Ep. 101–105) — preservando a Campanha (61 cap.), a 1ª Temporada (Ep. 1–80) e as transformações originais.
                        </p>
                      </div>
                      <span className="font-mono-num shrink-0 rounded-lg border border-purple-400/40 bg-purple-500/15 px-3 py-1.5 text-xs font-bold text-purple-200">
                        {completedS2.length}/{SEASON2_EPISODES.length} concluídos
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'todos', label: 'Todos os 25 Episódios' },
                          { id: 1, label: 'Daima · Início (81–85)' },
                          { id: 2, label: 'Daima · Tamagami (86–90)' },
                          { id: 3, label: 'Daima · Majins (91–95)' },
                          { id: 4, label: 'Daima · Batalha (96–100)' },
                          { id: 5, label: 'Prep. Deuses (101–105)' },
                        ] as const
                      ).map((af) => (
                        <button
                          key={String(af.id)}
                          type="button"
                          onClick={() => setSeason2ArcFilter(af.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                            season2ArcFilter === af.id
                              ? 'bg-purple-500 text-white'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {af.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {filteredS2.map((ep) => {
                        const done = completedS2.includes(ep.id);
                        return (
                          <div
                            key={ep.id}
                            className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                              done
                                ? 'border-emerald-400/40 bg-[#162035]'
                                : ep.episode === 99 || ep.episode === 100 || ep.episode === 105
                                ? 'border-purple-400/60 bg-[#1B1D3B]'
                                : 'border-white/10 bg-slate-900/75'
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-purple-300">
                                  T2 Ep. {ep.episode} · {ep.arcLabel}
                                </span>
                                {done && <span className="font-bold text-emerald-300">Concluído</span>}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {ep.battleConfig && (
                                  <span className="rounded border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                                    Combate {ep.battleConfig.teamFormatLabel || '1v1'}
                                  </span>
                                )}
                                {ep.activityType && (
                                  <span className="rounded border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                                    Missão Interativa
                                  </span>
                                )}
                                {ep.milestoneTag && (
                                  <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                                    {ep.milestoneTag}
                                  </span>
                                )}
                              </div>
                              <h4 className="mt-1 font-display text-base font-bold text-white">
                                {ep.title}
                              </h4>
                              <p className="mt-1 text-[11px] text-slate-300">{ep.summary}</p>
                              <p className="mt-1 text-[10px] text-emerald-300">
                                Objetivo: {ep.objectiveText}
                              </p>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                Local: {ep.locationLabel} · +{ep.xpReward} XP / +{ep.zeniReward} Zeni
                              </p>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {onWatchCutscene && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playMenuClick();
                                    onWatchCutscene(buildSeason2EpisodeDialogue(ep));
                                  }}
                                  className="flex-1 min-h-[36px] rounded-lg border border-white/15 bg-slate-800/90 py-1.5 px-2 text-[11px] font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer"
                                >
                                  Assistir Cena
                                </button>
                              )}
                              {onLaunchSeason2Episode && (
                                <button
                                  type="button"
                                  onClick={() => onLaunchSeason2Episode(ep.id)}
                                  className="flex-1 min-h-[36px] rounded-lg bg-purple-500 py-1.5 px-2 text-[11px] font-bold text-white hover:bg-purple-400 cursor-pointer"
                                >
                                  {done ? 'Rejogar Episódio' : 'Jogar Episódio'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-amber-400/30 bg-[#12192E] p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-display text-base font-bold text-amber-300">
                            Episódios em Desenvolvimento / Planejados (Ep. 136 em diante)
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            No jogo atual existem: Campanha Kai (Cap. 1–61), 1ª Temporada (Ep. 1–80) e 2ª Temporada Daima/Deuses/Freeza (Ep. 81–135). Abaixo estão apenas os roteiros de expansão futura:
                          </p>
                        </div>
                        <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                          Implementados: Ep. 1–135
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {PLANNED_FUTURE_SAGAS.map((sg) => (
                          <div
                            key={sg.id}
                            className="rounded-lg border border-white/10 bg-slate-900/80 p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span className="font-bold text-amber-300">#{sg.order}</span>
                              <span className="text-sky-300">{sg.eraLabel}</span>
                            </div>
                            <div className="mt-0.5 font-display text-sm font-bold text-white">
                              {sg.title}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-300">{sg.summary}</p>
                            <p className="mt-1 text-[10px] text-slate-400">{sg.plannedFeatures}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {missionSubTab === 'temporada3' && (() => {
                const completedS3 = progress.completedSeason3EpisodeIds ?? [];
                const filteredS3 = SEASON3_EPISODES.filter(
                  (ep) => season3ArcFilter === 'todos' || ep.arcNumber === season3ArcFilter
                );
                return (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-2 rounded-xl border border-sky-400/35 bg-[#12203B] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-display text-xl font-bold text-white">
                          Continuação da 2ª Temporada · Batalha dos Deuses & Golden Freeza (Ep. 106–135)
                        </h3>
                        <p className="mt-1 text-xs text-slate-300">
                          Saga Batalha dos Deuses (Ep. 106–120) e Saga Golden Freeza (Ep. 121–135) — fim da temporada no Ep. 135, seguindo para o Ep. 136 (Universo 6).
                        </p>
                      </div>
                      <span className="font-mono-num shrink-0 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200">
                        {completedS3.length}/{SEASON3_EPISODES.length} concluídos
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'todos', label: 'Todos os 30 Episódios' },
                          { id: 1, label: 'Saga Batalha dos Deuses (106–120)' },
                          { id: 2, label: 'Saga Golden Freeza (121–135)' },
                        ] as const
                      ).map((af) => (
                        <button
                          key={String(af.id)}
                          type="button"
                          onClick={() => setSeason3ArcFilter(af.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                            season3ArcFilter === af.id
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {af.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {filteredS3.map((ep) => {
                        const done = completedS3.includes(ep.id);
                        return (
                          <div
                            key={ep.id}
                            className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                              done
                                ? 'border-emerald-400/40 bg-[#162035]'
                                : ep.episode === 119 || ep.episode === 134 || ep.episode === 135
                                ? 'border-amber-400/60 bg-[#17233D]'
                                : 'border-white/10 bg-slate-900/75'
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-sky-300">
                                  T3 Ep. {ep.episode} · {ep.arcLabel}
                                </span>
                                {done && <span className="font-bold text-emerald-300">Concluído</span>}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {ep.battleConfig && (
                                  <span className="rounded border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                                    Combate {ep.battleConfig.teamFormatLabel || '1v1'}
                                  </span>
                                )}
                                {ep.activityType && (
                                  <span className="rounded border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                                    Missão Interativa
                                  </span>
                                )}
                                {ep.milestoneTag && (
                                  <span className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                                    {ep.milestoneTag}
                                  </span>
                                )}
                              </div>
                              <h4 className="mt-1 font-display text-base font-bold text-white">
                                {ep.title}
                              </h4>
                              <p className="mt-1 text-[11px] text-slate-300">{ep.summary}</p>
                              <p className="mt-1 text-[10px] text-emerald-300">
                                Objetivo: {ep.objectiveText}
                              </p>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                Local: {ep.locationLabel} · +{ep.xpReward} XP / +{ep.zeniReward} Zeni
                              </p>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {onWatchCutscene && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playMenuClick();
                                    onWatchCutscene(buildSeason3EpisodeDialogue(ep));
                                  }}
                                  className="flex-1 min-h-[36px] rounded-lg border border-white/15 bg-slate-800/90 py-1.5 px-2 text-[11px] font-semibold text-slate-100 hover:bg-slate-700 cursor-pointer"
                                >
                                  Assistir Cena
                                </button>
                              )}
                              {onLaunchSeason3Episode && (
                                <button
                                  type="button"
                                  onClick={() => onLaunchSeason3Episode(ep.id)}
                                  className="flex-1 min-h-[36px] rounded-lg bg-sky-500 py-1.5 px-2 text-[11px] font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                                >
                                  {done ? 'Rejogar Episódio' : 'Jogar Episódio'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-amber-400/30 bg-[#12192E] p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="font-display text-base font-bold text-amber-300">
                            Episódios em Desenvolvimento / Planejados (Ep. 136 em diante)
                          </h4>
                          <p className="text-[11px] text-slate-400">
                            Separado dos episódios já jogáveis no jogo (Ep. 1–135): arcos futuros após o encerramento de Golden Freeza no Ep. 135.
                          </p>
                        </div>
                        <span className="rounded border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                          No Jogo: Ep. 81–135 · Planejados: Ep. 136+
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {PLANNED_FUTURE_SAGAS.map((sg) => (
                          <div
                            key={sg.id}
                            className="rounded-lg border border-white/10 bg-slate-900/80 p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span className="font-bold text-amber-300">#{sg.order}</span>
                              <span className="text-sky-300">{sg.eraLabel}</span>
                            </div>
                            <div className="mt-0.5 font-display text-sm font-bold text-white">
                              {sg.title}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-300">{sg.summary}</p>
                            <p className="mt-1 text-[10px] text-slate-400">{sg.plannedFeatures}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {missionSubTab === 'secundarias' && (
                <div>
                  <h3 className="font-display text-xl font-bold text-white">Missões Secundárias</h3>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {SIDE_QUESTS.map((sq) => {
                      const done = progress.completedQuests.includes(sq.id);
                      const count = progress.questProgress[sq.id] ?? 0;
                      return (
                        <div
                          key={sq.id}
                          className="rounded-xl border border-white/10 bg-[#162035] p-4 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{sq.title}</span>
                            <span className={done ? 'text-emerald-400' : 'text-amber-300'}>
                              {done ? 'Concluída' : `${Math.min(count, sq.targetCount)}/${sq.targetCount}`}
                            </span>
                          </div>
                          <p className="mt-1 text-slate-300">{sq.objectiveText}</p>
                          <p className="mt-1 text-slate-400">
                            Região: {REGIONS[sq.regionId].name} · +{sq.zeniReward} Zeni
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4B. GALERIA DE CUTSCENES & CAPÍTULOS REJOGÁVEIS */}
          {tab === 'galeria' && (() => {
            const getChapterArc = (num: number): 1 | 2 | 3 | 4 | 5 | 6 => {
              if (num <= 20) return 1;
              if (num <= 26) return 2;
              if (num <= 32) return 3;
              if (num <= 41) return 4;
              if (num <= 49) return 5;
              return 6;
            };
            const getSeason1Arc = (epNum: number): 1 | 2 | 3 | 4 | 5 | 6 => {
              if (epNum <= 20) return 1;
              if (epNum <= 30) return 2;
              if (epNum <= 44) return 3;
              if (epNum <= 56) return 4;
              if (epNum <= 73) return 5;
              return 6;
            };
            const unlockedChaptersCount = STORY_CHAPTERS.filter(
              (ch, idx) =>
                idx <= progress.storyChapterIndex ||
                (progress.completedChapterIds || []).includes(ch.id)
            ).length;
            const completedS1Count = (progress.completedSeason1EpisodeIds || []).length;
            const completedS2Count = (progress.completedSeason2EpisodeIds || []).length;
            const completedS3Count = (progress.completedSeason3EpisodeIds || []).length;
            const filteredChapters = STORY_CHAPTERS.map((ch, idx) => ({ ch, idx })).filter(
              ({ ch }) => galleryArcFilter === 'todos' || getChapterArc(ch.number) === galleryArcFilter
            );
            const filteredSeason1 = SEASON1_EPISODES.filter(
              (ep) => galleryArcFilter === 'todos' || getSeason1Arc(ep.episode) === galleryArcFilter
            );
            const filteredSeason2 = SEASON2_EPISODES.filter(
              (ep) => galleryArcFilter === 'todos' || ep.arcNumber === galleryArcFilter
            );
            const filteredSeason3 = SEASON3_EPISODES.filter(
              (ep) => galleryArcFilter === 'todos' || ep.arcNumber === galleryArcFilter
            );

            return (
              <div className="space-y-4">
                {/* Cabeçalho & Filtros da Galeria */}
                <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Film className="h-5 w-5 text-amber-400" />
                        <h3 className="font-display text-xl font-bold text-white">
                          Galeria de Cutscenes & Capítulos Rejogáveis
                        </h3>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Reassista às cenas de história, diálogos pós-batalha, roteiros da 1ª, 2ª e 3ª Temporadas ou rejogue episódios e capítulos.
                      </p>
                    </div>
                    <div className="font-mono-num text-xs text-sky-300">
                      {unlockedChaptersCount}/{STORY_CHAPTERS.length} Cap · {completedS1Count}/80 T1 · {completedS2Count}/25 T2 · {completedS3Count}/30 T3
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuClick();
                          setGalleryView('campanha');
                        }}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          galleryView === 'campanha'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        Campanha Kai (61 Capítulos)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuClick();
                          setGalleryView('temporada1');
                        }}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          galleryView === 'temporada1'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        1ª Temporada (80 Roteiros)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuClick();
                          setGalleryView('temporada2');
                        }}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          galleryView === 'temporada2'
                            ? 'bg-purple-500 text-white'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        T2 · Daima & Prep. (81–105)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuClick();
                          setGalleryView('temporada3');
                        }}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                          galleryView === 'temporada3'
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        T2 Cont. · Deuses & Freeza (106–135)
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'todos', label: 'Todos' },
                          { id: 1, label: 'Arco 1' },
                          { id: 2, label: 'Arco 2' },
                          { id: 3, label: 'Arco 3' },
                          { id: 4, label: 'Arco 4' },
                          { id: 5, label: 'Arco 5' },
                          { id: 6, label: 'Arco 6' },
                        ] as const
                      ).map((af) => (
                        <button
                          key={String(af.id)}
                          type="button"
                          onClick={() => setGalleryArcFilter(af.id)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                            galleryArcFilter === af.id
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {af.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {galleryView === 'campanha' ? (
                  <div className="space-y-2.5">
                    {filteredChapters.map(({ ch, idx }) => {
                      const unlocked =
                        idx <= progress.storyChapterIndex ||
                        (progress.completedChapterIds || []).includes(ch.id);
                      const completed =
                        idx < progress.storyChapterIndex ||
                        (progress.completedChapterIds || []).includes(ch.id);
                      const introSeq = ch.introDialogueId ? DIALOGUES[ch.introDialogueId] : undefined;
                      const outroSeq = ch.outroDialogueId ? DIALOGUES[ch.outroDialogueId] : undefined;
                      const battleScenes = ch.battleConfig?.battleScenes || [];
                      const isExpanded = expandedSceneId === ch.id;

                      return (
                        <div
                          key={ch.id}
                          className={`rounded-xl border p-4 text-xs ${
                            unlocked
                              ? completed
                                ? 'border-emerald-400/35 bg-[#162035]'
                                : 'border-amber-400/50 bg-[#182238]'
                              : 'border-white/10 bg-slate-900/60 opacity-65'
                          }`}
                        >
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="font-bold text-amber-300">{ch.arcName}</span>
                                <span className="text-sky-300">
                                  · {ch.locationLabel || REGIONS[ch.regionId]?.name}
                                </span>
                                {ch.season1Ref && (
                                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-200">
                                    {ch.season1Ref}
                                  </span>
                                )}
                                {!unlocked && (
                                  <span className="inline-flex items-center gap-1 text-slate-400">
                                    <Lock className="h-3 w-3" /> Bloqueado na campanha
                                  </span>
                                )}
                              </div>
                              <h4 className="font-display text-lg font-bold text-white">{ch.title}</h4>
                              <p className="text-slate-300">{ch.summary}</p>
                            </div>

                            {unlocked && (
                              <div className="flex flex-wrap gap-1.5 shrink-0">
                                {introSeq && onWatchCutscene && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      soundEngine.playMenuClick();
                                      onWatchCutscene(introSeq);
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                                  >
                                    <Play className="h-3 w-3" />
                                    Assistir Intro
                                  </button>
                                )}
                                {outroSeq && completed && onWatchCutscene && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      soundEngine.playMenuClick();
                                      onWatchCutscene(outroSeq);
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                                  >
                                    <Play className="h-3 w-3" />
                                    Assistir Pós-Luta
                                  </button>
                                )}
                                {battleScenes.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedSceneId(isExpanded ? null : ch.id)
                                    }
                                    className="min-h-[36px] rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                                  >
                                    {isExpanded
                                      ? 'Ocultar Cenas'
                                      : `Cenas de Batalha (${battleScenes.length})`}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onLaunchStoryChapter(idx)}
                                  className="min-h-[36px] rounded-lg bg-amber-500 px-3.5 py-1.5 font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                                >
                                  {completed ? 'Rejogar Capítulo' : 'Jogar Agora'}
                                </button>
                              </div>
                            )}
                          </div>

                          {unlocked && isExpanded && battleScenes.length > 0 && (
                            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
                              {battleScenes.map((bs) => (
                                <div
                                  key={bs.id}
                                  className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-slate-900/80 p-2.5"
                                >
                                  <CharacterPortrait
                                    characterId={bs.speakerId}
                                    expression={bs.expression}
                                    size={40}
                                  />
                                  <div className="min-w-0">
                                    <div className="text-[10px] font-bold text-amber-300">
                                      {bs.badge}
                                    </div>
                                    <div className="text-[11px] font-bold text-white">
                                      {bs.speakerName}
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-slate-300">
                                      “{bs.line}”
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : galleryView === 'temporada1' ? (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredSeason1.map((ep) => {
                      const done = (progress.completedSeason1EpisodeIds || []).includes(ep.id);
                      const canPlaySpecial = Boolean(ep.linkedSpecialMissionId && onLaunchSpecialMission);
                      const canPlayChapter =
                        typeof ep.linkedChapterNumber === 'number' &&
                        ep.linkedChapterNumber - 1 <= progress.storyChapterIndex;
                      const canPlayActivity = Boolean(ep.activityType && onLaunchActivity);

                      return (
                        <div
                          key={ep.id}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                            done
                              ? 'border-emerald-400/40 bg-[#162035]'
                              : ep.episode === 76 || ep.episode === 80 || ep.episode === 25
                              ? 'border-amber-400/45 bg-[#182238]'
                              : 'border-white/10 bg-[#162035]/80'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-amber-300">
                                T1 Ep. {ep.episode} · {ep.arcLabel}
                              </span>
                              {done && (
                                <span className="font-bold text-emerald-300">Concluído</span>
                              )}
                            </div>
                            <h4 className="font-display text-base font-bold text-white">
                              {ep.title}
                            </h4>
                            <p className="text-[11px] text-slate-300">{ep.summary}</p>
                            <p className="text-[10px] text-slate-400">
                              Local: {ep.locationLabel} · {ep.sceneBeats.length} falas de cena
                            </p>
                            {ep.unlockHint && (
                              <p className="text-[10px] font-bold text-sky-300">
                                {ep.unlockHint}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {onWatchCutscene && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playMenuClick();
                                  onWatchCutscene(buildSeason1EpisodeDialogue(ep));
                                }}
                                className="inline-flex flex-1 min-h-[36px] items-center justify-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                              >
                                <Play className="h-3 w-3" />
                                Assistir Cena
                              </button>
                            )}
                            {(onLaunchSeason1Episode || canPlaySpecial || canPlayChapter || canPlayActivity) && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (onLaunchSeason1Episode) {
                                    onLaunchSeason1Episode(ep.id);
                                  } else if (ep.linkedSpecialMissionId && onLaunchSpecialMission) {
                                    onLaunchSpecialMission(ep.linkedSpecialMissionId);
                                  } else if (canPlayChapter && typeof ep.linkedChapterNumber === 'number') {
                                    onLaunchStoryChapter(ep.linkedChapterNumber - 1);
                                  } else if (ep.activityType && onLaunchActivity) {
                                    onLaunchActivity(ep.activityType, ep.title);
                                  }
                                }}
                                className="flex-1 min-h-[36px] rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                              >
                                {done ? 'Rejogar Episódio' : 'Jogar Episódio'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : galleryView === 'temporada2' ? (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredSeason2.map((ep) => {
                      const done = (progress.completedSeason2EpisodeIds || []).includes(ep.id);
                      const sceneCount = ep.sceneBeats.length + (ep.outroBeats?.length ?? 0);
                      return (
                        <div
                          key={ep.id}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                            done
                              ? 'border-emerald-400/40 bg-[#162035]'
                              : ep.episode === 99 || ep.episode === 100 || ep.episode === 105
                              ? 'border-purple-400/55 bg-[#1B1D3B]'
                              : 'border-white/10 bg-[#162035]/80'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-purple-300">
                                T2 Ep. {ep.episode} · {ep.arcLabel}
                              </span>
                              {done && (
                                <span className="font-bold text-emerald-300">Concluído</span>
                              )}
                            </div>
                            <h4 className="font-display text-base font-bold text-white">
                              {ep.title}
                            </h4>
                            <p className="text-[11px] text-slate-300">{ep.summary}</p>
                            <p className="text-[10px] text-slate-400">
                              Local: {ep.locationLabel} · {sceneCount} falas de cena
                            </p>
                            {ep.milestoneTag && (
                              <p className="text-[10px] font-bold text-amber-300">
                                {ep.milestoneTag}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {onWatchCutscene && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playMenuClick();
                                  onWatchCutscene(buildSeason2EpisodeDialogue(ep));
                                }}
                                className="inline-flex flex-1 min-h-[36px] items-center justify-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                              >
                                <Play className="h-3 w-3" />
                                Assistir Cena
                              </button>
                            )}
                            {onLaunchSeason2Episode && (
                              <button
                                type="button"
                                onClick={() => onLaunchSeason2Episode(ep.id)}
                                className="flex-1 min-h-[36px] rounded-lg bg-purple-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-purple-400 cursor-pointer"
                              >
                                {done ? 'Rejogar Episódio' : 'Jogar Episódio'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredSeason3.map((ep) => {
                      const done = (progress.completedSeason3EpisodeIds || []).includes(ep.id);
                      const sceneCount = ep.sceneBeats.length + (ep.outroBeats?.length ?? 0);
                      return (
                        <div
                          key={ep.id}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 text-xs ${
                            done
                              ? 'border-emerald-400/40 bg-[#162035]'
                              : ep.episode === 119 || ep.episode === 134 || ep.episode === 135
                              ? 'border-amber-400/55 bg-[#17233D]'
                              : 'border-white/10 bg-[#162035]/80'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sky-300">
                                T3 Ep. {ep.episode} · {ep.arcLabel}
                              </span>
                              {done && (
                                <span className="font-bold text-emerald-300">Concluído</span>
                              )}
                            </div>
                            <h4 className="font-display text-base font-bold text-white">
                              {ep.title}
                            </h4>
                            <p className="text-[11px] text-slate-300">{ep.summary}</p>
                            <p className="text-[10px] text-slate-400">
                              Local: {ep.locationLabel} · {sceneCount} falas de cena
                            </p>
                            {ep.milestoneTag && (
                              <p className="text-[10px] font-bold text-amber-300">
                                {ep.milestoneTag}
                              </p>
                            )}
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {onWatchCutscene && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playMenuClick();
                                  onWatchCutscene(buildSeason3EpisodeDialogue(ep));
                                }}
                                className="inline-flex flex-1 min-h-[36px] items-center justify-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                              >
                                <Play className="h-3 w-3" />
                                Assistir Cena
                              </button>
                            )}
                            {onLaunchSeason3Episode && (
                              <button
                                type="button"
                                onClick={() => onLaunchSeason3Episode(ep.id)}
                                className="flex-1 min-h-[36px] rounded-lg bg-sky-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                              >
                                {done ? 'Rejogar Episódio' : 'Jogar Episódio'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 5. TRANSFORMAÇÕES & MAESTRIA */}
          {tab === 'transformacoes' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-400/30 bg-[#121B2E] p-3.5 text-xs text-slate-300">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-amber-300">
                    Sistema de Maestria das Transformações (3 Níveis)
                  </span>
                  <span className="font-mono-num text-[11px] text-sky-300">
                    Foco em Eficiência de Ki, Duração &amp; Técnicas Próprias
                  </span>
                </div>
                <p className="mt-1 leading-relaxed text-slate-300">
                  Treine no modo <strong className="text-white">Treino de Transformações</strong> ou lute usando cada forma para evoluir de{' '}
                  <strong className="text-slate-100">Nv.1 Despertar</strong> →{' '}
                  <strong className="text-sky-300">Nv.2 Controle</strong> →{' '}
                  <strong className="text-amber-300">Nv.3 Maestria</strong> (animações especiais + técnica própria na tecla <strong className="font-mono-num text-white">[5]</strong>).
                </p>
              </div>

              <div className="rounded-xl border border-sky-400/30 bg-[#111A2E] p-3.5 text-xs text-slate-300 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-sky-300">
                    Progressão Oficial de Transformações · 2ª Temporada (Ep. 81–135)
                  </span>
                  <span className="font-mono-num text-[10px] text-amber-300">
                    Desbloqueio por Episódio &amp; Uso Contínuo Pós-Despertar
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Felipe não inicia a 2ª Temporada com todas as formas liberadas. Cada transformação desperta em sua cena oficial, permanece bloqueada antes do marco e libera troca livre (incluindo retorno à Forma Normal) respeitando o consumo de Ki.
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {SEASON2_TRANSFORMATION_PROGRESSION.map((item) => {
                    const trInfo = TRANSFORMATIONS[item.transformationId];
                    const isUnlocked = progress.unlockedTransformations.includes(
                      item.transformationId
                    );
                    return (
                      <div
                        key={`${item.transformationId}_${item.unlockEpisode}`}
                        className={`rounded-lg border p-2.5 ${
                          isUnlocked
                            ? 'border-emerald-400/45 bg-emerald-500/10'
                            : 'border-white/10 bg-slate-900/75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <span className="font-bold text-amber-300">
                            Episódio {item.unlockEpisode}
                          </span>
                          <span className={isUnlocked ? 'font-bold text-emerald-300' : 'text-slate-400'}>
                            {isUnlocked ? 'Desbloqueada' : 'Bloqueada'}
                          </span>
                        </div>
                        <div className="mt-0.5 font-display text-sm font-bold text-white">
                          {trInfo.name}
                        </div>
                        <p className="mt-0.5 text-[10px] text-sky-300">{item.sagaLabel}</p>
                        <p className="mt-1 text-[10px] text-slate-300">{item.notes}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {ALL_TRANSFORMATION_ORDER.map((id) => {
                  const tr = TRANSFORMATIONS[id];
                  const unlocked = progress.unlockedTransformations.includes(id);
                  const mast = getTransformationMasteryModifiers(
                    progress.transformationMastery,
                    id
                  );
                  const sigTech = mast.signatureTechId ? TECHNIQUES[mast.signatureTechId] : null;
                  const pct = mast.nextTarget
                    ? Math.min(100, Math.round((mast.xp / mast.nextTarget) * 100))
                    : 100;
                  const effDrain = (tr.kiDrainPerSec * mast.kiDrainMult).toFixed(2);
                  const effActivationKi =
                    id === 'base'
                      ? 0
                      : Math.max(1, Math.round(tr.minKiToActivate * mast.activationCostMult));

                  return (
                    <div
                      key={id}
                      className={`rounded-xl border p-4 ${
                        unlocked
                          ? mast.level === 3
                            ? 'border-amber-300/60 bg-[#18233A]'
                            : 'border-amber-400/40 bg-[#162035]'
                          : 'border-white/10 bg-slate-900/60 opacity-80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block h-3.5 w-3.5 rounded-full border border-white/40 shrink-0"
                            style={{
                              backgroundColor: tr.auraColor,
                              boxShadow: `0 0 10px ${tr.auraColor}`,
                            }}
                          />
                          <div>
                            <h4 className="font-display text-xl font-bold text-white leading-tight">
                              {tr.name}
                            </h4>
                            <span
                              className={`text-[11px] font-semibold ${
                                unlocked ? 'text-emerald-400' : 'text-amber-300/90'
                              }`}
                            >
                              {unlocked
                                ? `Desbloqueada [Tecla ${formatKeyCode(settings.keyBindings.transform)}]`
                                : tr.unlockEpisodeNumber
                                ? `Bloqueada · Cap. ${tr.unlockEpisodeNumber}`
                                : 'Bloqueada · Modo História'}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono-num text-[11px] font-bold shrink-0 ${
                            mast.level === 3
                              ? 'border-amber-300/60 bg-amber-500/20 text-amber-200'
                              : mast.level === 2
                              ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                              : 'border-white/15 bg-slate-800/80 text-slate-300'
                          }`}
                        >
                          Nv.{mast.level} · {mast.tierName}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-300">{tr.description}</p>

                      {/* Barra de Progresso de Maestria */}
                      <div className="mt-3 rounded-lg border border-white/10 bg-slate-950/60 p-2.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-200">
                            Domínio da Forma
                          </span>
                          <span className="font-mono-num text-amber-300">
                            {mast.nextTarget ? `${mast.xp} / ${mast.nextTarget} XP` : `${mast.xp} XP · MÁXIMO`}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full transition-all ${
                              mast.level === 3
                                ? 'bg-amber-400'
                                : mast.level === 2
                                ? 'bg-sky-400'
                                : 'bg-slate-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="mt-2 grid grid-cols-1 gap-1 text-[11px]">
                          <div className={mast.level >= 1 ? 'text-slate-200' : 'text-slate-500'}>
                            <span className="font-bold text-slate-300">Nv.1 Despertar:</span> Consumo base de Ki ({tr.kiDrainPerSec}/s).
                          </div>
                          <div className={mast.level >= 2 ? 'text-sky-200' : 'text-slate-500'}>
                            <span className="font-bold">Nv.2 Controle:</span> -38% dreno de Ki, -22% Ki p/ ativar, +25% velocidade.
                          </div>
                          <div className={mast.level >= 3 ? 'text-amber-200' : 'text-slate-500'}>
                            <span className="font-bold">Nv.3 Maestria:</span> -65% dreno, animação especial +{' '}
                            <span className="font-semibold text-white">
                              {sigTech ? `${sigTech.name} [Tecla 5]` : 'Técnica Própria'}
                            </span>
                            .
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs font-mono-num text-slate-200">
                        <div>Força: x{tr.multipliers.forca.toFixed(2)}</div>
                        <div>Velocidade: x{tr.multipliers.velocidade.toFixed(2)}</div>
                        <div>Poder Total: x{tr.multipliers.powerMultiplier.toFixed(2)}</div>
                        <div>Dreno Real: {effDrain}/s</div>
                        <div>Ativação: {effActivationKi} Ki</div>
                        <div>Ritmo Transf.: x{mast.transformSpeedMult.toFixed(2)}</div>
                      </div>

                      <p className="mt-2 text-xs text-amber-300">{tr.combatBonus}</p>
                      {!unlocked && tr.unlockEpisodeLabel && (
                        <p className="mt-1.5 text-[11px] font-medium text-sky-300">
                          Desbloqueio na campanha: {tr.unlockEpisodeLabel}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. TÉCNICAS & MAESTRIA */}
          {tab === 'tecnicas' && (
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-300">
                  Slots de Combate Equipados (Clique em um slot e escolha uma técnica abaixo)
                </h4>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {customization.equippedTechniques.map((techId, idx) => {
                    const t = TECHNIQUES[techId];
                    const techKeyAction = (`tech${idx + 1}` as ControlAction);
                    const mast = t
                      ? getTechniqueMasteryModifiers(progress.techniqueMastery, t.id)
                      : null;
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedTechSlot(idx)}
                        className={`rounded-xl border p-3 text-left text-xs cursor-pointer ${
                          selectedTechSlot === idx
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-white/10 bg-[#162035]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num font-bold text-amber-400">
                            Tecla [{formatKeyCode(settings.keyBindings[techKeyAction])}]
                          </span>
                          {mast && (
                            <span className="rounded bg-sky-500/20 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-sky-300">
                              Nv. {mast.level}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 font-semibold text-white truncate">
                          {t?.name || 'Vazio'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {TECHNIQUE_LIST.filter(
                  (t) =>
                    progress.unlockedTechniques.includes(t.id) ||
                    t.id === 'rajada_ki' ||
                    t.id === 'investida_relampago'
                ).map((t) => {
                  const mast = getTechniqueMasteryModifiers(progress.techniqueMastery, t.id);
                  const effKi = Math.max(4, Math.round(t.kiCost * mast.kiCostMult));
                  const effDmg = (t.damageMultiplier * mast.damageMult).toFixed(2);
                  const effCd = (t.cooldown * mast.cooldownMult).toFixed(1);
                  const progressPct = mast.nextTarget
                    ? Math.min(100, Math.round((mast.uses / mast.nextTarget) * 100))
                    : 100;
                  return (
                    <div
                      key={t.id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/10 bg-[#162035] p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white">{t.name}</span>
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                                mast.level >= 3
                                  ? 'bg-amber-500/25 text-amber-300'
                                  : mast.level === 2
                                  ? 'bg-sky-500/25 text-sky-300'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              Maestria Nv. {mast.level}
                            </span>
                          </div>
                          <p className="mt-0.5 text-slate-300">{t.description}</p>
                          <div className="font-mono-num mt-1 text-[11px] text-sky-300">
                            Custo: {effKi} Ki · Dano: x{effDmg} · Recarga: {effCd}s
                          </div>
                        </div>
                        <button
                          onClick={() => onEquipTechniqueSlot(selectedTechSlot, t.id)}
                          className="rounded-lg bg-sky-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-sky-400 shrink-0 cursor-pointer"
                        >
                          Equipar em [{selectedTechSlot + 1}]
                        </button>
                      </div>

                      <div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>
                            {mast.nextTarget
                              ? `Usos para Nv. ${mast.level + 1}: ${mast.uses}/${mast.nextTarget}`
                              : `Domínio Máximo (${mast.uses} usos)`}
                          </span>
                          {mast.level > 1 && (
                            <span className="text-emerald-300">
                              +{Math.round((mast.damageMult - 1) * 100)}% Dano · -
                              {Math.round((1 - mast.kiCostMult) * 100)}% Ki
                            </span>
                          )}
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                          <div
                            className={`h-full ${
                              mast.level >= 3 ? 'bg-amber-400' : 'bg-sky-400'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {(() => {
                const lockedSkillTechs = SKILL_TREE.filter(
                  (node) =>
                    node.unlockTechniqueId &&
                    TECHNIQUES[node.unlockTechniqueId] &&
                    !progress.unlockedTechniques.includes(node.unlockTechniqueId)
                );
                if (lockedSkillTechs.length === 0) return null;
                return (
                  <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                          <GitBranch className="h-4 w-4 text-amber-400" />
                          Técnicas Desbloqueáveis na Árvore de Habilidades
                        </h4>
                        <p className="text-xs text-slate-400">
                          Invista pontos de habilidade nos ramos para liberar novas técnicas de combate.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuClick();
                          setFocusSkillNodeId(lockedSkillTechs[0].id);
                          setTab('habilidades');
                        }}
                        className="min-h-[38px] rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        Abrir Árvore de Habilidades
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      {lockedSkillTechs.map((node) => {
                        const tech = TECHNIQUES[node.unlockTechniqueId!];
                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playMenuClick();
                              setFocusSkillNodeId(node.id);
                              setTab('habilidades');
                            }}
                            className="rounded-lg border border-white/10 bg-slate-900/75 p-2.5 text-left hover:border-amber-400/50 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-1 text-xs font-bold text-white">
                              <span className="truncate">{tech.name}</span>
                              <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            </div>
                            <div className="font-mono-num mt-1 text-[11px] text-amber-300">
                              {node.costPoints} pt · Nv. {node.requiredLevel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 6B. ÁRVORE DE HABILIDADES */}
          {tab === 'habilidades' && (
            <SkillTreeView
              progress={progress}
              skillBonuses={skillBonuses}
              equippedTechniques={customization.equippedTechniques}
              settings={settings}
              initialFocusNodeId={focusSkillNodeId}
              onUnlockSkill={onUnlockSkill}
              onEquipTechniqueSlot={onEquipTechniqueSlot}
            />
          )}

          {/* 6B-2. BESTIÁRIO DE ADVERSÁRIOS */}
          {tab === 'bestiario' && (() => {
            const defeatedMap = progress.defeatedEnemies || {};
            const orderIdx = new Map<string, number>(
              BESTIARY_ORDER.map((id, i) => [id, i])
            );
            const allDefeated = Object.entries(defeatedMap)
              .filter(([id, count]) => count > 0 && Boolean(CHARACTERS[id]))
              .sort(
                ([a], [b]) =>
                  (orderIdx.get(a) ?? 999) - (orderIdx.get(b) ?? 999)
              )
              .map(([id, count]) => ({
                char: CHARACTERS[id],
                entry: getBestiaryEntry(id),
                count,
              }));

            const majinCount = allDefeated.filter(
              (item) => item.entry.category === 'ameaca_majin'
            ).length;
            const zCount = allDefeated.filter(
              (item) => item.entry.category === 'guerreiro_z'
            ).length;
            const worldCount = allDefeated.filter(
              (item) => item.entry.category === 'torneio_mundo'
            ).length;
            const totalWinsLogged = allDefeated.reduce(
              (acc, item) => acc + item.count,
              0
            );
            const criticalsUnlocked = allDefeated.filter(
              (item) => item.count >= 2
            ).length;

            const filteredBestiary = allDefeated.filter((item) => {
              if (bestiaryFilter === 'todos') return true;
              return item.entry.category === bestiaryFilter;
            });

            const activeItem =
              filteredBestiary.find((item) => item.char.id === selectedBestiaryId) ??
              filteredBestiary[0] ??
              null;

            const aiLabelMap: Record<string, string> = {
              equilibrado: 'Equilibrado',
              agressivo: 'Agressivo',
              tatico: 'Tático',
              chefe_dabura: 'Chefe Demoníaco',
              chefe_boo: 'Chefe Majin (Regeneração)',
            };

            const categoryLabelMap: Record<string, string> = {
              ameaca_majin: 'Ameaça Majin',
              guerreiro_z: 'Guerreiro Z',
              torneio_mundo: 'Torneio & Mundo',
            };

            const statLabels: Array<{ key: keyof Attributes; label: string; color: string }> = [
              { key: 'forca', label: 'Força', color: 'bg-rose-400' },
              { key: 'velocidade', label: 'Velocidade', color: 'bg-sky-400' },
              { key: 'defesa', label: 'Defesa', color: 'bg-emerald-400' },
              { key: 'energiaKi', label: 'Energia Ki', color: 'bg-amber-400' },
              { key: 'resistencia', label: 'Resistência', color: 'bg-violet-400' },
            ];

            return (
              <div className="space-y-4">
                {/* Cabeçalho & Filtros */}
                <div className="rounded-xl border border-white/10 bg-[#162035] p-4 sm:p-5 space-y-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Swords className="h-5 w-5 text-amber-400" />
                        <h3 className="font-display text-xl font-bold text-white">
                          Bestiário de Adversários
                        </h3>
                      </div>
                      <p className="font-mono-num mt-0.5 text-xs text-slate-400">
                        {allDefeated.length}/{BESTIARY_ORDER.length} catalogados · {totalWinsLogged}{' '}
                        {totalWinsLogged === 1 ? 'vitória' : 'vitórias'} · {criticalsUnlocked} pontos críticos desvendados
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const nextOpen = !showCombatTipsGuide;
                        soundEngine.playBestiarySfx(
                          nextOpen ? 'reveal_advanced_weakness' : 'close_entry'
                        );
                        setShowCombatTipsGuide(nextOpen);
                      }}
                      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto ${
                        showCombatTipsGuide
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-white/15 bg-slate-900 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
                      {showCombatTipsGuide ? 'Ocultar Guia Tático' : 'Dicas Gerais de Combate'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                    {(
                      [
                        { id: 'todos', label: `Todos (${allDefeated.length})` },
                        { id: 'ameaca_majin', label: `Ameaças Majin (${majinCount})` },
                        { id: 'guerreiro_z', label: `Guerreiros Z (${zCount})` },
                        { id: 'torneio_mundo', label: `Torneio & Rivais (${worldCount})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playBestiarySfx('switch_filter');
                          setBestiaryFilter(f.id);
                        }}
                        className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          bestiaryFilter === f.id
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {showCombatTipsGuide && (
                  <div className="rounded-xl border border-sky-400/25 bg-[#162035] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                        <Lightbulb className="h-4 w-4 text-amber-300" />
                        Guia Tático & Fundamentos de Combate
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Saga Majin Boo
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {COMBAT_TIPS_GUIDE.map((tip) => (
                        <div
                          key={tip.id}
                          className="rounded-lg border border-white/10 bg-slate-900/75 p-3 space-y-1"
                        >
                          <div className="text-xs font-bold text-white">{tip.title}</div>
                          <p className="text-xs leading-relaxed text-slate-300">
                            {tip.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {allDefeated.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 bg-[#162035]/70 p-8 text-center space-y-2">
                    <Swords className="mx-auto h-7 w-7 text-amber-400/80" />
                    <p className="text-sm font-semibold text-white">
                      Nenhum inimigo derrotado registrado ainda
                    </p>
                    <p className="mx-auto max-w-lg text-xs leading-relaxed text-slate-400">
                      Vença adversários na Campanha, Torneio Mundial, Desafios ou Exploração Livre para registrá-los aqui. A primeira vitória libera atributos e fraquezas básicas; derrotar o mesmo inimigo 2× desvenda seu Ponto Crítico Avançado.
                    </p>
                  </div>
                ) : filteredBestiary.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 bg-[#162035]/70 p-6 text-center text-xs text-slate-400">
                    Nenhum adversário derrotado nesta categoria até o momento.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
                    {/* Coluna Esquerda: Lista de Inimigos Derrotados */}
                    <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#162035] p-3 space-y-2 max-h-[300px] lg:max-h-[540px] overflow-y-auto">
                      {filteredBestiary.map(({ char, entry, count }) => {
                        const isSelected = activeItem?.char.id === char.id;
                        return (
                          <button
                            key={char.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playBestiarySfx(
                                count >= 2 ? 'reveal_advanced_weakness' : 'open_entry'
                              );
                              setSelectedBestiaryId(char.id);
                            }}
                            className={`flex w-full min-h-[72px] items-center gap-3 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-amber-400/60 bg-slate-950/90'
                                : 'border-white/10 bg-slate-900/65 hover:border-white/25 hover:bg-slate-900'
                            }`}
                          >
                            <CharacterPortrait
                              characterId={char.id}
                              expression="serio"
                              size={52}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-display text-sm font-bold text-white truncate">
                                  {char.name}
                                </span>
                                <span className="font-mono-num text-xs font-bold text-amber-400 shrink-0">
                                  {count}×
                                </span>
                              </div>
                              <p className="text-[11px] text-sky-300 truncate">
                                {char.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400 truncate">
                                {entry.threatTier} · {count >= 2 ? 'Ponto Crítico Liberado' : 'Análise Inicial'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Coluna Direita: Ficha Individual, Estatísticas de Combate & Dicas de Fraqueza */}
                    {activeItem && (() => {
                      const { char, entry, count } = activeItem;
                      const attrSum =
                        char.baseStats.forca +
                        char.baseStats.velocidade +
                        char.baseStats.defesa +
                        char.baseStats.energiaKi +
                        char.baseStats.resistencia;
                      const estimatedPower = attrSum * 22;
                      const dominantStat = statLabels.reduce((best, cur) =>
                        char.baseStats[cur.key] > char.baseStats[best.key] ? cur : best
                      );
                      const masteryLabel =
                        count >= 5
                          ? 'Maestria Tática'
                          : count >= 2
                          ? 'Ponto Crítico Desvendado'
                          : 'Análise Inicial';

                      return (
                        <article className="lg:col-span-7 rounded-xl border border-white/10 bg-[#162035] p-4 sm:p-5 space-y-4">
                          {/* Identidade do Adversário */}
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start border-b border-white/10 pb-4">
                            <CharacterPortrait
                              characterId={char.id}
                              expression="serio"
                              size={76}
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <h4 className="font-display text-xl font-bold text-white">
                                  {char.name}
                                </h4>
                                <span className="font-mono-num text-xs font-bold text-amber-400">
                                  {count}× derrotado
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-sky-300">
                                {char.title}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {categoryLabelMap[entry.category] ?? entry.category} · {entry.sagaPhase} · Ameaça {entry.threatTier}
                              </p>
                              <p className="pt-1 text-xs leading-relaxed text-slate-300">
                                {char.bio}
                              </p>
                            </div>
                          </div>

                          {/* Estatísticas de Combate Individuais */}
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h5 className="text-xs font-bold text-white">
                                Estatísticas de Combate Individuais
                              </h5>
                              <span className="text-[11px] text-slate-400">
                                IA: {aiLabelMap[char.aiProfile] ?? char.aiProfile}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                              <div className="rounded-lg border border-white/10 bg-slate-900/75 p-2.5 text-xs">
                                <div className="text-[11px] text-slate-400">Derrotas</div>
                                <div className="font-mono-num mt-0.5 font-bold text-amber-300">
                                  {count}×
                                </div>
                              </div>
                              <div className="rounded-lg border border-white/10 bg-slate-900/75 p-2.5 text-xs">
                                <div className="text-[11px] text-slate-400">Índice de Poder</div>
                                <div className="font-mono-num mt-0.5 font-bold text-white">
                                  {estimatedPower.toLocaleString('pt-BR')}
                                </div>
                              </div>
                              <div className="rounded-lg border border-white/10 bg-slate-900/75 p-2.5 text-xs">
                                <div className="text-[11px] text-slate-400">Destaque</div>
                                <div className="font-mono-num mt-0.5 font-bold text-sky-300 truncate">
                                  {dominantStat.label} ({char.baseStats[dominantStat.key]})
                                </div>
                              </div>
                              <div className="rounded-lg border border-white/10 bg-slate-900/75 p-2.5 text-xs">
                                <div className="text-[11px] text-slate-400">Estudo Tático</div>
                                <div className="mt-0.5 font-bold text-emerald-300 truncate">
                                  {masteryLabel}
                                </div>
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/10 bg-slate-900/65 p-3 space-y-2.5">
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {statLabels.map((st) => {
                                  const val = char.baseStats[st.key];
                                  const pct = Math.min(100, Math.round((val / 150) * 100));
                                  return (
                                    <div key={st.key} className="space-y-1">
                                      <div className="flex items-center justify-between text-[11px]">
                                        <span className="text-slate-300">{st.label}</span>
                                        <span className="font-mono-num font-bold text-white">
                                          {val}
                                        </span>
                                      </div>
                                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                                        <div
                                          className={`h-full rounded-full ${st.color}`}
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="border-t border-white/10 pt-2 text-[11px] text-slate-400">
                                Técnicas Catalogadas:{' '}
                                <span className="text-slate-200">
                                  {char.techniques
                                    .map((tid) => TECHNIQUES[tid]?.name || tid)
                                    .join(' · ')}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Fraquezas & Dicas Desbloqueadas */}
                          <div className="space-y-2.5">
                            <div className="rounded-lg border border-amber-400/20 bg-amber-500/5 p-3.5 space-y-1.5">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                                Fraquezas Desbloqueadas
                              </div>
                              <ul className="space-y-1 text-xs text-slate-200 list-disc pl-4">
                                {entry.weaknesses.map((w, idx) => (
                                  <li key={idx}>{w}</li>
                                ))}
                              </ul>
                              {count >= 2 ? (
                                <p className="border-t border-amber-400/15 pt-2 text-xs text-amber-200">
                                  <span className="font-bold">Ponto Crítico Avançado: </span>
                                  {entry.advancedWeakness}
                                </p>
                              ) : (
                                <p className="flex items-center gap-1.5 border-t border-white/10 pt-2 text-[11px] text-slate-400">
                                  <Lock className="h-3 w-3 shrink-0 text-slate-500" />
                                  Derrote mais 1× (2× no total) para desvendar o Ponto Crítico Avançado.
                                </p>
                              )}
                            </div>

                            <div className="rounded-lg border border-sky-400/20 bg-sky-500/5 p-3.5 space-y-1.5">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                                <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                                Dicas de Combate
                              </div>
                              <ul className="space-y-1 text-xs text-slate-200 list-disc pl-4">
                                {entry.combatTips.map((tip, idx) => (
                                  <li key={idx}>{tip}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </article>
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 6C. DIÁRIO, MEMÓRIAS, RELAÇÕES & CONQUISTAS */}
          {tab === 'social' && (() => {
            const newsFeed = getWorldNewsFeed(progress);
            const dayPhase = TIME_OF_DAY_META[progress.timeOfDay || 'manha'];
            const unlockedMems = progress.discoveredMemories || [];
            const unlockedAchs = progress.unlockedAchievements || [];
            const stats = progress.stats || {
              totalDamageDealt: 0,
              maxCombo: 0,
              perfectGuards: 0,
              zVanishes: 0,
              techniquesUsed: 0,
              defeats: 0,
              questsCompleted: 0,
            };

            return (
              <div className="space-y-6">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-[#162035] p-3 text-xs">
                    <div className="text-slate-400">Reputação Mundial</div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-amber-300">
                      {progress.reputation ?? 0} pts
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162035] p-3 text-xs">
                    <div className="text-slate-400">Ciclo Temporal</div>
                    <div className="mt-1 text-sm font-bold text-sky-300">
                      Dia {progress.worldDay ?? 1} · {dayPhase.shortLabel}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162035] p-3 text-xs">
                    <div className="text-slate-400">Memórias de Felipe</div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-violet-300">
                      {unlockedMems.length}/{FELIPE_MEMORIES.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162035] p-3 text-xs">
                    <div className="text-slate-400">Conquistas</div>
                    <div className="font-mono-num mt-1 text-lg font-bold text-emerald-300">
                      {unlockedAchs.length}/{ACHIEVEMENTS.length}
                    </div>
                  </div>
                </div>

                {/* World News Feed */}
                <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-2.5">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Newspaper className="h-4 w-4 text-sky-400" />
                    Boletim de Cidade Satã & Mundo
                  </h4>
                  <div className="space-y-2">
                    {newsFeed.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-white/10 bg-slate-900/70 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-bold text-amber-300">{item.source}</span>
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-slate-200">
                            {item.tag}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-200">{item.headline}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* V17 Witness Memories & Infiltration Records */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-2.5">
                    <h4 className="text-sm font-bold text-white">
                      Memórias de Testemunhas (Mundo Vivo)
                    </h4>
                    {(progress.witnessMemories || []).length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Nenhuma testemunha registrou ocorrências recentes envolvendo Felipe.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(progress.witnessMemories || []).slice(0, 5).map((wit) => (
                          <div
                            key={wit.id}
                            className="rounded-lg border border-white/10 bg-slate-900/70 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span className="font-bold text-amber-300">
                                Dia {wit.day} · {REGIONS[wit.regionId]?.name || wit.regionId}
                              </span>
                              <span
                                className={
                                  wit.discreet ? 'font-bold text-emerald-300' : 'font-bold text-rose-300'
                                }
                              >
                                {wit.discreet ? 'Discreto' : 'Suspeito'}
                              </span>
                            </div>
                            <p className="mt-1 text-slate-200">{wit.label}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-2.5">
                    <h4 className="text-sm font-bold text-white">
                      Registros de Infiltração V17
                    </h4>
                    <div className="text-[11px] text-sky-300">
                      Disfarce ativo: {DISGUISE_CATALOG[progress.equippedDisguise ?? 'none'].name}
                    </div>
                    {Object.values(progress.infiltrationRecords || {}).length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Nenhuma operação de infiltração concluída ainda. Fale com o Supremo Kaioh ou acesse Missões Especiais.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {Object.values(progress.infiltrationRecords || {}).map((rec) => (
                          <div
                            key={rec.missionId}
                            className="rounded-lg border border-violet-400/35 bg-violet-500/10 p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white">{BABIDI_SHIP_INFILTRATION.title}</span>
                              <span className="font-semibold text-emerald-300 uppercase text-[10px]">
                                {rec.approach}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-slate-300">
                              Dossiês: {rec.intelFound.length} · Reféns: {rec.prisonersFreed.length} · Alarmes: {rec.alarmsTriggered}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Relationships */}
                <div>
                  <h4 className="text-sm font-bold text-white">Relações com os Guerreiros Z</h4>
                  <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {RELATIONSHIP_ROSTER.map((charInfo) => {
                      const rel = progress.relationships?.[charInfo.id] ?? {
                        friendship: 20,
                        rivalry: 5,
                      };
                      return (
                        <div
                          key={charInfo.id}
                          className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#162035] p-3 text-xs"
                        >
                          <CharacterPortrait characterId={charInfo.id} size={44} />
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-white">{charInfo.name}</div>
                            <div className="text-[11px] text-slate-400 truncate">{charInfo.role}</div>
                            <div className="mt-1.5 grid grid-cols-2 gap-2 text-[10px]">
                              <div>
                                <div className="flex justify-between text-emerald-300">
                                  <span>Amizade</span>
                                  <span>{rel.friendship}%</span>
                                </div>
                                <div className="mt-0.5 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-400"
                                    style={{ width: `${Math.min(100, rel.friendship)}%` }}
                                  />
                                </div>
                              </div>
                              <div>
                                <div className="flex justify-between text-amber-300">
                                  <span>Rivalidade</span>
                                  <span>{rel.rivalry}%</span>
                                </div>
                                <div className="mt-0.5 h-1.5 rounded-full bg-slate-900 overflow-hidden">
                                  <div
                                    className="h-full bg-amber-400"
                                    style={{ width: `${Math.min(100, rel.rivalry)}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Memory Fragments */}
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Fragmentos de Memória — O Passado de Felipe Nagatu
                  </h4>
                  <div className="mt-2.5 space-y-2.5">
                    {FELIPE_MEMORIES.map((mem) => {
                      const found = unlockedMems.includes(mem.id);
                      return (
                        <div
                          key={mem.id}
                          className={`rounded-xl border p-3.5 text-xs ${
                            found
                              ? 'border-violet-400/45 bg-violet-500/10'
                              : 'border-white/10 bg-slate-900/60 opacity-80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-white">{mem.title}</span>
                            <span
                              className={`text-[10px] font-semibold ${
                                found ? 'text-violet-300' : 'text-slate-400'
                              }`}
                            >
                              {found ? mem.eraLabel : 'Bloqueado'}
                            </span>
                          </div>
                          {found ? (
                            <>
                              <p className="mt-1 italic text-slate-300">{mem.clueText}</p>
                              <p className="mt-1 text-violet-200">{mem.revelationText}</p>
                            </>
                          ) : (
                            <p className="mt-1 text-slate-400">Dica: {mem.unlockHint}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Achievements & Combat Stats */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7 space-y-2.5">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                      <Award className="h-4 w-4 text-amber-400" />
                      Conquistas
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {ACHIEVEMENTS.map((ach) => {
                        const done = unlockedAchs.includes(ach.id);
                        return (
                          <div
                            key={ach.id}
                            className={`rounded-xl border p-3 text-xs ${
                              done
                                ? 'border-amber-400/50 bg-amber-500/10'
                                : 'border-white/10 bg-slate-900/60 opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-white">{ach.title}</span>
                              {done && <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                            </div>
                            <p className="mt-1 text-[11px] text-slate-300">{ach.description}</p>
                            <p className="mt-1 text-[10px] text-emerald-300">
                              +{ach.rewardXp} XP · +{ach.rewardZeni} Zeni
                              {ach.rewardSkillPoints ? ` · +${ach.rewardSkillPoints} Hab.` : ''}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                      Estatísticas & Evolução
                    </h4>
                    <div className="rounded-xl border border-white/10 bg-[#162035] p-3.5 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Vitórias em Combate</span>
                        <span className="font-mono-num font-bold text-white">{progress.battlesWon}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Dano Total Causado</span>
                        <span className="font-mono-num font-bold text-sky-300">
                          {stats.totalDamageDealt.toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Combo Máximo</span>
                        <span className="font-mono-num font-bold text-amber-300">{stats.maxCombo} hits</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Guardas Perfeitas</span>
                        <span className="font-mono-num font-bold text-emerald-300">{stats.perfectGuards}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Teleportes Z-Vanish</span>
                        <span className="font-mono-num font-bold text-violet-300">{stats.zVanishes}</span>
                      </div>
                    </div>

                    {(progress.powerHistory || []).length > 0 && (
                      <div className="rounded-xl border border-white/10 bg-[#162035] p-3.5 text-xs space-y-1.5">
                        <div className="font-semibold text-amber-300">Histórico de Poder</div>
                        {(progress.powerHistory || []).slice(-5).reverse().map((h, idx) => (
                          <div
                            key={`${h.label}_${idx}`}
                            className="flex items-center justify-between text-[11px] text-slate-300"
                          >
                            <span className="truncate pr-2">{h.label}</span>
                            <span className="font-mono-num font-bold text-white shrink-0">
                              PL {h.powerLevel.toLocaleString('pt-BR')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 7. CONTROLES, DIFICULDADE, GRÁFICOS & SALVAMENTO */}
          {tab === 'config' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {/* Save Slots */}
                <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-4">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Save className="h-4 w-4 text-amber-400" />
                    Salvamento Manual & Automático
                  </h4>
                  {saveFeedback && (
                    <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
                      {saveFeedback}
                    </div>
                  )}
                  <div className="space-y-2.5">
                    {([1, 2, 3] as const).map((slotIdx) => {
                      const entry = saves.find((s) => s.id === `slot${slotIdx}`);
                      return (
                        <div
                          key={slotIdx}
                          className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-900/70 p-3 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-white">Slot Manual {slotIdx}</div>
                            <div className="text-slate-400">
                              {entry?.data
                                ? `${entry.data.slotName} · ${new Date(entry.data.savedAt).toLocaleTimeString('pt-BR')}`
                                : 'Vazio'}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => onManualSave(slotIdx)}
                              className="rounded bg-amber-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                            >
                              Salvar
                            </button>
                            {entry?.data && (
                              <button
                                onClick={() => onLoadSave(entry.data!)}
                                className="rounded border border-white/15 px-3 py-1.5 text-slate-200 hover:bg-white/10 cursor-pointer"
                              >
                                Carregar
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Difficulty, Graphics & Audio Preferences */}
                <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-4 text-xs">
                  <h4 className="text-sm font-bold text-white">Dificuldade, Gráficos & Áudio</h4>

                  <div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Nível de Dificuldade</span>
                      <span className="font-semibold text-amber-300">
                        {DIFFICULTY_META[settings.difficulty].label}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {(['facil', 'normal', 'dificil', 'extremo'] as const).map((d) => (
                        <button
                          key={d}
                          onClick={() => onUpdateSettings({ difficulty: d })}
                          className={`rounded-lg border py-1.5 font-semibold cursor-pointer ${
                            settings.difficulty === d
                              ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                              : 'border-white/10 bg-slate-900 text-slate-300'
                          }`}
                        >
                          {DIFFICULTY_META[d].label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {DIFFICULTY_META[settings.difficulty].shortDesc}
                    </p>
                  </div>

                  <div>
                    <div className="text-slate-300">Qualidade Gráfica (Cenários Anime JPG & Efeitos)</div>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'alta', label: 'Alta (Cenários HD + Linhas de Velocidade)' },
                          { id: 'desempenho', label: 'Desempenho (Partículas Leves)' },
                        ] as const
                      ).map((gq) => (
                        <button
                          key={gq.id}
                          onClick={() => onUpdateSettings({ graphicsQuality: gq.id })}
                          className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold cursor-pointer ${
                            settings.graphicsQuality === gq.id
                              ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                              : 'border-white/10 bg-slate-900 text-slate-300'
                          }`}
                        >
                          {gq.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between">
                    <span className="text-slate-300">Virar Automaticamente para o Alvo em Luta</span>
                    <input
                      type="checkbox"
                      checked={settings.autoFaceTarget}
                      onChange={(e) => onUpdateSettings({ autoFaceTarget: e.target.checked })}
                      className="h-4 w-4 accent-amber-500"
                    />
                  </label>

                  <label className="flex items-center justify-between">
                    <span className="text-slate-300">Efeitos Sonoros (Web Audio)</span>
                    <input
                      type="checkbox"
                      checked={settings.soundEnabled}
                      onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                      className="h-4 w-4 accent-amber-500"
                    />
                  </label>

                  <div>
                    <div className="flex justify-between text-slate-300">
                      <span>Volume Geral</span>
                      <span className="font-mono-num">{Math.round(settings.volume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.volume}
                      onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                      className="mt-1 w-full accent-amber-500"
                    />
                  </div>

                  <label className="flex items-center justify-between">
                    <span className="text-slate-300">Zoom Dinâmico de Impacto em Batalha</span>
                    <input
                      type="checkbox"
                      checked={settings.cameraZoomEffects}
                      onChange={(e) => onUpdateSettings({ cameraZoomEffects: e.target.checked })}
                      className="h-4 w-4 accent-amber-500"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3">
                    <span className="text-slate-300">Controles Touch na Tela (Joystick & Botões Mobile)</span>
                    <input
                      type="checkbox"
                      checked={settings.showTouchControls}
                      onChange={(e) => onUpdateSettings({ showTouchControls: e.target.checked })}
                      className="h-5 w-5 accent-amber-500 shrink-0"
                    />
                  </label>
                </div>
              </div>

              {/* Full Interactive Keybindings Section */}
              <div className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="flex items-center gap-2 text-sm font-bold text-white">
                      <Keyboard className="h-4 w-4 text-sky-400" />
                      Personalização Completa de Controles
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Clique em qualquer tecla para redefinir (pressione ESC para cancelar) ou escolha um preset pronto.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setListeningAction(null);
                      onUpdateSettings({ keyBindings: { ...DEFAULT_KEY_BINDINGS } });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restaurar Padrão
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(['classico', 'setas_zxcv', 'agil_qer'] as const).map((presetKey) => {
                    const p = KEY_BINDING_PRESETS[presetKey];
                    return (
                      <button
                        key={presetKey}
                        onClick={() => {
                          setListeningAction(null);
                          onUpdateSettings({ keyBindings: { ...p.bindings } });
                        }}
                        className="rounded-lg border border-white/10 bg-slate-900/80 p-2.5 text-left hover:border-sky-400/50 cursor-pointer"
                      >
                        <div className="text-xs font-bold text-sky-300">{p.name}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{p.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {CONTROL_ACTION_META.map((item) => {
                    const isListening = listeningAction === item.action;
                    return (
                      <div
                        key={item.action}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/60 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{item.label}</div>
                          <div className="text-[11px] text-slate-400 truncate">{item.hint}</div>
                        </div>
                        <button
                          onClick={() => setListeningAction(isListening ? null : item.action)}
                          className={`min-w-[78px] rounded-lg border px-2.5 py-1.5 font-mono-num text-xs font-bold shrink-0 cursor-pointer ${
                            isListening
                              ? 'border-amber-400 bg-amber-500 text-slate-950 animate-pulse'
                              : 'border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                          }`}
                        >
                          {isListening ? 'Pressione...' : formatKeyCode(settings.keyBindings[item.action])}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
