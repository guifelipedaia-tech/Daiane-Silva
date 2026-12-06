import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  LayoutGrid,
  ListTree,
  Lock,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { TECHNIQUES } from '../combat/techniques';
import { soundEngine } from '../engine/audio';
import { SKILL_TREE, SkillBonusTotals } from '../systems/rpgSystems';
import { ControlAction, GameSettings, PlayerProgress, SkillNodeDef } from '../types/game';
import { formatKeyCode } from '../systems/controls';

type BranchId = SkillNodeDef['branch'];

interface BranchMeta {
  id: BranchId;
  title: string;
  shortTitle: string;
  accentText: string;
  strokeActive: string;
  strokeReady: string;
  nodeActiveClass: string;
  nodeReadyClass: string;
  laneBg: string;
}

const BRANCH_META: Record<BranchId, BranchMeta> = {
  saiyajin: {
    id: 'saiyajin',
    title: 'Ramo I · Combate Saiyajin',
    shortTitle: 'Combate Saiyajin',
    accentText: 'text-amber-300',
    strokeActive: '#F59E0B',
    strokeReady: '#FBBF24',
    nodeActiveClass: 'border-amber-400/70 bg-amber-500/15',
    nodeReadyClass: 'border-amber-400/80 bg-[#1A2540] hover:bg-[#202E4F]',
    laneBg: 'rgba(245, 158, 11, 0.04)',
  },
  controle_ki: {
    id: 'controle_ki',
    title: 'Ramo II · Controle de Ki',
    shortTitle: 'Controle de Ki',
    accentText: 'text-sky-300',
    strokeActive: '#38BDF8',
    strokeReady: '#7DD3FC',
    nodeActiveClass: 'border-sky-400/70 bg-sky-500/15',
    nodeReadyClass: 'border-sky-400/80 bg-[#1A2540] hover:bg-[#202E4F]',
    laneBg: 'rgba(56, 189, 248, 0.04)',
  },
  agilidade: {
    id: 'agilidade',
    title: 'Ramo III · Agilidade & Defesa',
    shortTitle: 'Agilidade & Defesa',
    accentText: 'text-emerald-300',
    strokeActive: '#10B981',
    strokeReady: '#34D399',
    nodeActiveClass: 'border-emerald-400/70 bg-emerald-500/15',
    nodeReadyClass: 'border-emerald-400/80 bg-[#1A2540] hover:bg-[#202E4F]',
    laneBg: 'rgba(16, 185, 129, 0.04)',
  },
  heranca_felipe: {
    id: 'heranca_felipe',
    title: 'Ramo IV · Herança de Nagatu',
    shortTitle: 'Herança de Nagatu',
    accentText: 'text-violet-300',
    strokeActive: '#A78BFA',
    strokeReady: '#C4B5FD',
    nodeActiveClass: 'border-violet-400/70 bg-violet-500/15',
    nodeReadyClass: 'border-violet-400/80 bg-[#1A2540] hover:bg-[#202E4F]',
    laneBg: 'rgba(167, 139, 250, 0.04)',
  },
};

const BRANCH_ORDER: BranchId[] = ['saiyajin', 'controle_ki', 'agilidade', 'heranca_felipe'];

const TIER_COLUMNS = [
  { tier: 1, x: 108, label: 'Grau I · Base' },
  { tier: 2, x: 342, label: 'Grau II · Avanço' },
  { tier: 3, x: 578, label: 'Grau III · Ramo' },
  { tier: 4, x: 812, label: 'Grau IV · Ápice' },
];

function getNodeStatus(node: SkillNodeDef, progress: PlayerProgress) {
  const unlockedSkills = progress.unlockedSkills || [];
  const unlocked = unlockedSkills.includes(node.id);
  const hasPrereq = !node.prerequisiteId || unlockedSkills.includes(node.prerequisiteId);
  const hasFlag = !node.requiredFlag || progress.storyFlags.includes(node.requiredFlag);
  const hasLevel = progress.level >= node.requiredLevel;
  const hasPoints = (progress.skillPoints ?? 0) >= node.costPoints;
  const canUnlock = !unlocked && hasPrereq && hasFlag && hasLevel && hasPoints;

  let blockReason: string | null = null;
  if (!unlocked && !canUnlock) {
    if (!hasPrereq && node.prerequisiteId) {
      const parent = SKILL_TREE.find((n) => n.id === node.prerequisiteId);
      blockReason = parent ? `Requer ${parent.name}` : 'Pré-requisito pendente';
    } else if (!hasFlag) {
      blockReason = node.requiredFlagLabel ? `Requer ${node.requiredFlagLabel}` : 'Marco de história pendente';
    } else if (!hasLevel) {
      blockReason = `Requer Nível ${node.requiredLevel}`;
    } else if (!hasPoints) {
      blockReason = `Requer ${node.costPoints} ${node.costPoints === 1 ? 'ponto' : 'pontos'}`;
    }
  }

  return { unlocked, hasPrereq, hasFlag, hasLevel, hasPoints, canUnlock, blockReason };
}

function getBranchIcon(branch: BranchId, hasTechnique: boolean) {
  if (hasTechnique) return <Zap className="h-3.5 w-3.5 shrink-0" />;
  if (branch === 'saiyajin') return <Swords className="h-3.5 w-3.5 shrink-0" />;
  if (branch === 'controle_ki') return <Sparkles className="h-3.5 w-3.5 shrink-0" />;
  if (branch === 'agilidade') return <Shield className="h-3.5 w-3.5 shrink-0" />;
  return <GitBranch className="h-3.5 w-3.5 shrink-0" />;
}

interface SkillTreeViewProps {
  progress: PlayerProgress;
  skillBonuses: SkillBonusTotals;
  equippedTechniques: string[];
  settings: GameSettings;
  initialFocusNodeId?: string | null;
  onUnlockSkill: (skillId: string) => void;
  onEquipTechniqueSlot: (slotIndex: number, techId: string) => void;
}

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({
  progress,
  skillBonuses,
  equippedTechniques,
  settings,
  initialFocusNodeId,
  onUnlockSkill,
  onEquipTechniqueSlot,
}) => {
  const [viewMode, setViewMode] = useState<'grafo' | 'lista'>('grafo');
  const [branchFilter, setBranchFilter] = useState<'todos' | BranchId>('todos');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => {
    if (initialFocusNodeId && SKILL_TREE.some((n) => n.id === initialFocusNodeId)) {
      return initialFocusNodeId;
    }
    const firstReady = SKILL_TREE.find((n) => getNodeStatus(n, progress).canUnlock);
    return firstReady?.id || SKILL_TREE[0].id;
  });

  const unlockedCount = (progress.unlockedSkills || []).length;
  const techniqueNodes = SKILL_TREE.filter((n) => Boolean(n.unlockTechniqueId));
  const unlockedTechNodeCount = techniqueNodes.filter((n) =>
    (progress.unlockedSkills || []).includes(n.id)
  ).length;

  const selectedNode = useMemo(
    () => SKILL_TREE.find((n) => n.id === selectedNodeId) || SKILL_TREE[0],
    [selectedNodeId]
  );

  // Ancestor & direct-child highlight sets for selected node
  const { highlightedNodeIds, highlightedEdgeKeys } = useMemo(() => {
    const nodeIds = new Set<string>([selectedNode.id]);
    const edgeKeys = new Set<string>();
    let cur: SkillNodeDef | undefined = selectedNode;
    while (cur?.prerequisiteId) {
      edgeKeys.add(`${cur.prerequisiteId}->${cur.id}`);
      nodeIds.add(cur.prerequisiteId);
      cur = SKILL_TREE.find((n) => n.id === cur!.prerequisiteId);
    }
    for (const child of SKILL_TREE) {
      if (child.prerequisiteId === selectedNode.id) {
        nodeIds.add(child.id);
        edgeKeys.add(`${selectedNode.id}->${child.id}`);
      }
    }
    return { highlightedNodeIds: nodeIds, highlightedEdgeKeys: edgeKeys };
  }, [selectedNode]);

  // Compute logical coordinates depending on whether showing full tree or a single branch
  const { visibleNodes, canvasWidth, canvasHeight, nodeCoords } = useMemo(() => {
    if (branchFilter === 'todos') {
      const coords: Record<string, { x: number; y: number }> = {};
      for (const n of SKILL_TREE) {
        coords[n.id] = n.treePos ?? { x: 120, y: 120 };
      }
      return {
        visibleNodes: SKILL_TREE,
        canvasWidth: 920,
        canvasHeight: 716,
        nodeCoords: coords,
      };
    }

    const nodes = SKILL_TREE.filter((n) => n.branch === branchFilter);
    const byTier = new Map<number, SkillNodeDef[]>();
    for (const n of nodes) {
      const t = n.tier ?? 1;
      const arr = byTier.get(t) || [];
      arr.push(n);
      byTier.set(t, arr);
    }
    const maxPerTier = Math.max(1, ...Array.from(byTier.values()).map((a) => a.length));
    const h = Math.max(240, maxPerTier * 96 + 64);
    const coords: Record<string, { x: number; y: number }> = {};
    for (const [tier, arr] of byTier.entries()) {
      const colMeta = TIER_COLUMNS.find((c) => c.tier === tier);
      const x = colMeta ? colMeta.x : 108 + (tier - 1) * 234;
      const step = h / (arr.length + 1);
      arr.forEach((n, idx) => {
        coords[n.id] = { x, y: Math.round(step * (idx + 1)) };
      });
    }
    return {
      visibleNodes: nodes,
      canvasWidth: 920,
      canvasHeight: h,
      nodeCoords: coords,
    };
  }, [branchFilter]);

  const selectedStatus = getNodeStatus(selectedNode, progress);
  const selectedBranchMeta = BRANCH_META[selectedNode.branch];
  const selectedPrereqNode = selectedNode.prerequisiteId
    ? SKILL_TREE.find((n) => n.id === selectedNode.prerequisiteId)
    : undefined;
  const selectedChildNodes = SKILL_TREE.filter((n) => n.prerequisiteId === selectedNode.id);
  const linkedTechnique = selectedNode.unlockTechniqueId
    ? TECHNIQUES[selectedNode.unlockTechniqueId]
    : undefined;
  const isTechAlreadyKnown = linkedTechnique
    ? progress.unlockedTechniques.includes(linkedTechnique.id)
    : false;

  const handleSelectBranch = (nextFilter: 'todos' | BranchId) => {
    soundEngine.playMenuClick();
    setBranchFilter(nextFilter);
    if (nextFilter !== 'todos' && selectedNode.branch !== nextFilter) {
      const firstInBranch = SKILL_TREE.find((n) => n.branch === nextFilter);
      if (firstInBranch) setSelectedNodeId(firstInBranch.id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Skill Points Counter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#162035] p-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-xl font-bold text-white">
              Árvore de Habilidades de Felipe Nagatu
            </h3>
          </div>
          <p className="text-xs text-slate-300">
            {unlockedCount}/{SKILL_TREE.length} nós dominados · {unlockedTechNodeCount}/{techniqueNodes.length}{' '}
            técnicas desbloqueadas na árvore · Ganhe pontos ao subir de nível ou cumprir conquistas
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-amber-400/40 bg-[#0B101B] px-4 py-2">
          <div>
            <div className="text-[11px] font-medium text-slate-400">Pontos Disponíveis</div>
            <div className="font-mono-num text-xl font-extrabold text-amber-400">
              {progress.skillPoints ?? 0}
            </div>
          </div>
          <div className="h-8 w-px bg-white/10" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-medium text-slate-400">Nível Atual</div>
            <div className="font-mono-num text-lg font-bold text-white">{progress.level}</div>
          </div>
        </div>
      </div>

      {/* Active Totals Bar */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 rounded-xl border border-white/10 bg-[#162035] p-3 text-xs">
        <div>
          <span className="text-slate-400">Bônus Combo: </span>
          <span className="font-mono-num font-bold text-amber-300">
            +{Math.round(skillBonuses.comboDamageMult * 100)}%
          </span>
        </div>
        <div>
          <span className="text-slate-400">Regen Ki: </span>
          <span className="font-mono-num font-bold text-sky-300">
            +{skillBonuses.kiRegenBonus.toFixed(1)}/s
          </span>
        </div>
        <div>
          <span className="text-slate-400">Custo Ki: </span>
          <span className="font-mono-num font-bold text-emerald-300">
            -{Math.round(skillBonuses.kiCostDiscount * 100)}%
          </span>
        </div>
        <div>
          <span className="text-slate-400">Regen Vida: </span>
          <span className="font-mono-num font-bold text-emerald-300">
            +{skillBonuses.hpRegenBonus.toFixed(1)}/s
          </span>
        </div>
        <div>
          <span className="text-slate-400">Recompensas: </span>
          <span className="font-mono-num font-bold text-amber-300">
            +{Math.round(skillBonuses.rewardBonusMult * 100)}%
          </span>
        </div>
      </div>

      {/* Filter & View Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => handleSelectBranch('todos')}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              branchFilter === 'todos'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            Todos os Ramos
          </button>
          {BRANCH_ORDER.map((bId) => {
            const bm = BRANCH_META[bId];
            return (
              <button
                key={bId}
                type="button"
                onClick={() => handleSelectBranch(bId)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  branchFilter === bId
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {bm.shortTitle}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuClick();
              setViewMode('grafo');
            }}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'grafo'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Árvore Gráfica
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuClick();
              setViewMode('lista');
            }}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'lista'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <ListTree className="h-3.5 w-3.5" />
            Lista por Ramo
          </button>
        </div>
      </div>

      {/* GRAPHICAL BRANCHED VIEW */}
      {viewMode === 'grafo' && (
        <div className="space-y-4">
          {/* Interactive SVG + Node Canvas */}
          <div className="rounded-xl border border-white/10 bg-[#0B1120] overflow-x-auto">
            <div className="min-w-[860px] w-full p-3 sm:p-4">
              {/* Tier Column Header Row */}
              <div className="grid grid-cols-4 gap-2 pb-2 text-center border-b border-white/10">
                {TIER_COLUMNS.map((col) => (
                  <div key={col.tier} className="text-[11px] font-semibold text-slate-400">
                    {col.label}
                  </div>
                ))}
              </div>

              {/* Graph Stage */}
              <div
                className="relative w-full select-none mt-2"
                style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}
              >
                {/* Branch Lane Backdrops in full-tree mode */}
                {branchFilter === 'todos' && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col">
                    <div
                      className="h-[25%] border-b border-white/5 px-2 pt-1.5"
                      style={{ backgroundColor: BRANCH_META.saiyajin.laneBg }}
                    >
                      <span className="text-[11px] font-bold text-amber-300/80">
                        {BRANCH_META.saiyajin.title}
                      </span>
                    </div>
                    <div
                      className="h-[31%] border-b border-white/5 px-2 pt-1.5"
                      style={{ backgroundColor: BRANCH_META.controle_ki.laneBg }}
                    >
                      <span className="text-[11px] font-bold text-sky-300/80">
                        {BRANCH_META.controle_ki.title}
                      </span>
                    </div>
                    <div
                      className="h-[26%] border-b border-white/5 px-2 pt-1.5"
                      style={{ backgroundColor: BRANCH_META.agilidade.laneBg }}
                    >
                      <span className="text-[11px] font-bold text-emerald-300/80">
                        {BRANCH_META.agilidade.title}
                      </span>
                    </div>
                    <div
                      className="h-[18%] px-2 pt-1.5"
                      style={{ backgroundColor: BRANCH_META.heranca_felipe.laneBg }}
                    >
                      <span className="text-[11px] font-bold text-violet-300/80">
                        {BRANCH_META.heranca_felipe.title}
                      </span>
                    </div>
                  </div>
                )}

                {/* SVG Branch Connection Lines */}
                <svg
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
                  preserveAspectRatio="none"
                >
                  <defs>
                    <filter id="skill-line-glow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="2.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {visibleNodes.map((node) => {
                    if (!node.prerequisiteId) return null;
                    const p1 = nodeCoords[node.prerequisiteId];
                    const p2 = nodeCoords[node.id];
                    if (!p1 || !p2) return null;

                    const parentNode = SKILL_TREE.find((n) => n.id === node.prerequisiteId);
                    if (!parentNode) return null;

                    const parentUnlocked = (progress.unlockedSkills || []).includes(parentNode.id);
                    const childStatus = getNodeStatus(node, progress);
                    const branchMeta = BRANCH_META[node.branch];
                    const edgeKey = `${parentNode.id}->${node.id}`;
                    const isHighlighted = highlightedEdgeKeys.has(edgeKey);

                    // Cubic Bezier curve from parent right-center to child left-center
                    const sx = p1.x + 76;
                    const sy = p1.y;
                    const tx = p2.x - 76;
                    const ty = p2.y;
                    const midX = (sx + tx) * 0.5;
                    const d = `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;

                    let stroke = 'rgba(148, 163, 184, 0.25)';
                    let strokeWidth = 2;
                    let dashArray: string | undefined;
                    let opacity = 0.85;

                    if (parentUnlocked && childStatus.unlocked) {
                      stroke = branchMeta.strokeActive;
                      strokeWidth = isHighlighted ? 4 : 3;
                      opacity = 1;
                    } else if (parentUnlocked) {
                      stroke = childStatus.canUnlock ? branchMeta.strokeReady : '#94A3B8';
                      strokeWidth = isHighlighted ? 3 : 2.25;
                      dashArray = '6 4';
                      opacity = childStatus.canUnlock ? 0.95 : 0.65;
                    } else if (isHighlighted) {
                      stroke = '#94A3B8';
                      strokeWidth = 2.5;
                      opacity = 0.75;
                    }

                    return (
                      <g key={edgeKey} opacity={opacity}>
                        <path
                          d={d}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={strokeWidth}
                          strokeDasharray={dashArray}
                          strokeLinecap="round"
                          filter={parentUnlocked && childStatus.unlocked ? 'url(#skill-line-glow)' : undefined}
                        />
                        <circle
                          cx={tx}
                          cy={ty}
                          r={isHighlighted ? 4 : 3}
                          fill={parentUnlocked ? stroke : '#475569'}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Interactive Skill & Technique Nodes */}
                {visibleNodes.map((node) => {
                  const pos = nodeCoords[node.id];
                  if (!pos) return null;
                  const status = getNodeStatus(node, progress);
                  const branchMeta = BRANCH_META[node.branch];
                  const isSelected = selectedNode.id === node.id;
                  const isInLineage = highlightedNodeIds.has(node.id);
                  const tech = node.unlockTechniqueId ? TECHNIQUES[node.unlockTechniqueId] : undefined;

                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuClick();
                        setSelectedNodeId(node.id);
                      }}
                      style={{
                        left: `${(pos.x / canvasWidth) * 100}%`,
                        top: `${(pos.y / canvasHeight) * 100}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-[166px] min-h-[60px] rounded-xl border px-2.5 py-2 text-left transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        status.unlocked
                          ? branchMeta.nodeActiveClass
                          : status.canUnlock
                          ? branchMeta.nodeReadyClass
                          : 'border-white/15 bg-[#121A2D] hover:border-white/30'
                      } ${
                        isSelected
                          ? 'ring-2 ring-white shadow-lg scale-[1.04] z-20'
                          : isInLineage
                          ? 'z-10'
                          : 'opacity-90 hover:opacity-100 z-10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className={`flex items-center gap-1.5 min-w-0 ${branchMeta.accentText}`}>
                          {getBranchIcon(node.branch, Boolean(tech))}
                          <span className="truncate text-[11px] font-bold text-white">
                            {node.name}
                          </span>
                        </div>
                        {status.unlocked ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : status.canUnlock ? (
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        )}
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] font-mono-num">
                        <span className={tech ? 'font-semibold text-sky-300' : 'text-slate-400'}>
                          {tech ? 'Técnica' : 'Passiva'}
                        </span>
                        <span
                          className={
                            status.unlocked
                              ? 'font-bold text-emerald-300'
                              : status.canUnlock
                              ? 'font-bold text-amber-300'
                              : 'text-slate-400'
                          }
                        >
                          {status.unlocked
                            ? 'Ativa'
                            : `${node.costPoints} pt · Nv.${node.requiredLevel}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Node Inspector & Requirements Panel */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 rounded-xl border border-white/15 bg-[#141E33] p-4">
            {/* Left: Overview & Requirements */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className={`text-xs font-semibold ${selectedBranchMeta.accentText}`}>
                    {selectedBranchMeta.title} · Grau {selectedNode.tier ?? 1}
                  </div>
                  <h4 className="font-display text-xl font-bold text-white mt-0.5">
                    {selectedNode.name}
                  </h4>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                    selectedStatus.unlocked
                      ? 'text-emerald-300'
                      : selectedStatus.canUnlock
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  {selectedStatus.unlocked ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Habilidade Ativa
                    </>
                  ) : selectedStatus.canUnlock ? (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Pronta para Desbloquear
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      Requisitos Pendentes
                    </>
                  )}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">{selectedNode.description}</p>

              <div className="rounded-lg border border-white/10 bg-slate-950/60 p-3 space-y-2 text-xs">
                <div className="font-semibold text-amber-300">{selectedNode.bonusLabel}</div>

                <div className="border-t border-white/10 pt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  <div className="flex items-center gap-1.5 font-mono-num">
                    {selectedStatus.unlocked || selectedStatus.hasPoints ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    )}
                    <span className="text-slate-300">
                      Custo: <strong className="text-white">{selectedNode.costPoints}</strong>{' '}
                      {selectedNode.costPoints === 1 ? 'ponto' : 'pontos'} (Você tem{' '}
                      {progress.skillPoints ?? 0})
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 font-mono-num">
                    {selectedStatus.unlocked || selectedStatus.hasLevel ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    )}
                    <span className="text-slate-300">
                      Nível mínimo: <strong className="text-white">{selectedNode.requiredLevel}</strong>{' '}
                      (Atual: {progress.level})
                    </span>
                  </div>

                  {selectedPrereqNode && (
                    <div className="flex items-center gap-1.5 sm:col-span-2">
                      {selectedStatus.unlocked || selectedStatus.hasPrereq ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      )}
                      <span className="text-slate-300">Pré-requisito:</span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuClick();
                          setSelectedNodeId(selectedPrereqNode.id);
                        }}
                        className="font-semibold text-sky-300 underline underline-offset-2 hover:text-sky-200 cursor-pointer"
                      >
                        {selectedPrereqNode.name}
                      </button>
                    </div>
                  )}

                  {selectedNode.requiredFlag && (
                    <div className="flex items-center gap-1.5 sm:col-span-2">
                      {selectedStatus.unlocked || selectedStatus.hasFlag ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      )}
                      <span className="text-slate-300">
                        Marco da História:{' '}
                        <strong className="text-white">
                          {selectedNode.requiredFlagLabel || 'Evento da Campanha'}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                {selectedChildNodes.length > 0 && (
                  <div className="border-t border-white/10 pt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span>Desbloqueia caminho para:</span>
                    {selectedChildNodes.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuClick();
                          setSelectedNodeId(child.id);
                        }}
                        className="font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-200 cursor-pointer"
                      >
                        {child.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Technique Connection & Unlock CTA */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/65 p-3.5">
              {linkedTechnique ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sky-300">
                      <Zap className="h-4 w-4" />
                      Técnica Conectada
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-400">
                      {isTechAlreadyKnown ? 'Disponível para equipar' : 'Desbloqueia ao ativar'}
                    </span>
                  </div>
                  <div className="font-display text-base font-bold text-white">
                    {linkedTechnique.name}
                  </div>
                  <p className="text-slate-300 leading-relaxed">{linkedTechnique.description}</p>
                  <div className="font-mono-num text-[11px] text-sky-300">
                    Custo: {linkedTechnique.kiCost} Ki · Dano: x{linkedTechnique.damageMultiplier.toFixed(2)} · Recarga: {linkedTechnique.cooldown.toFixed(1)}s
                  </div>

                  {isTechAlreadyKnown && (
                    <div className="pt-1 border-t border-white/10 space-y-1.5">
                      <div className="text-[11px] text-slate-400">Equipar diretamente em um slot:</div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0, 1, 2, 3].map((slotIdx) => {
                          const isEquippedHere = equippedTechniques[slotIdx] === linkedTechnique.id;
                          const keyCode = settings.keyBindings[`tech${slotIdx + 1}` as ControlAction];
                          return (
                            <button
                              key={slotIdx}
                              type="button"
                              onClick={() => onEquipTechniqueSlot(slotIdx, linkedTechnique.id)}
                              className={`min-h-[36px] rounded-lg border px-1.5 py-1 font-mono-num text-[10px] font-bold cursor-pointer ${
                                isEquippedHere
                                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                                  : 'border-white/15 bg-slate-900 text-slate-200 hover:border-sky-400'
                              }`}
                            >
                              {isEquippedHere ? `Slot ${slotIdx + 1} ✓` : `[${formatKeyCode(keyCode)}]`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-slate-200">Especialização Passiva</div>
                  <p className="text-slate-400 leading-relaxed">
                    Os bônus desta habilidade permanecem ativos permanentemente em todas as batalhas da campanha, torneios e modos extras, abrindo novos ramos na árvore.
                  </p>
                </div>
              )}

              {selectedStatus.unlocked ? (
                <div className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Habilidade Já Desbloqueada
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!selectedStatus.canUnlock}
                  onClick={() => onUnlockSkill(selectedNode.id)}
                  className={`min-h-[42px] w-full rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                    selectedStatus.canUnlock
                      ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {selectedStatus.canUnlock
                    ? linkedTechnique
                      ? `Desbloquear Técnica (${selectedNode.costPoints} ${selectedNode.costPoints === 1 ? 'pt' : 'pts'})`
                      : `Desbloquear Habilidade (${selectedNode.costPoints} ${selectedNode.costPoints === 1 ? 'pt' : 'pts'})`
                    : selectedStatus.blockReason || 'Requisitos Pendentes'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STRUCTURED LIST VIEW */}
      {viewMode === 'lista' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(branchFilter === 'todos' ? BRANCH_ORDER : [branchFilter]).map((bId) => {
            const branch = BRANCH_META[bId];
            const nodes = SKILL_TREE.filter((n) => n.branch === bId);
            return (
              <div
                key={bId}
                className="rounded-xl border border-white/10 bg-[#162035] p-4 space-y-3"
              >
                <h4 className={`font-display text-lg font-bold ${branch.accentText}`}>
                  {branch.title}
                </h4>
                <div className="space-y-2.5">
                  {nodes.map((node) => {
                    const status = getNodeStatus(node, progress);
                    const tech = node.unlockTechniqueId ? TECHNIQUES[node.unlockTechniqueId] : undefined;
                    const prereq = node.prerequisiteId
                      ? SKILL_TREE.find((n) => n.id === node.prerequisiteId)
                      : undefined;

                    return (
                      <div
                        key={node.id}
                        className={`rounded-lg border p-3 text-xs ${
                          status.unlocked
                            ? 'border-emerald-400/50 bg-emerald-500/10'
                            : 'border-white/10 bg-slate-900/75'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-bold text-white">
                              {status.unlocked ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              )}
                              <span>{node.name}</span>
                            </div>
                            <p className="mt-1 text-slate-300">{node.description}</p>
                            <p className="mt-1 font-semibold text-amber-300">{node.bonusLabel}</p>
                            {tech && (
                              <p className="font-mono-num mt-1 text-[11px] text-sky-300">
                                Técnica: {tech.name} · {tech.kiCost} Ki · Dano x{tech.damageMultiplier.toFixed(2)}
                              </p>
                            )}
                            {!status.unlocked && (
                              <p className="font-mono-num mt-1 text-[11px] text-slate-400">
                                Requer Nv. {node.requiredLevel} · Custo: {node.costPoints} pt
                                {prereq ? ` · Requer: ${prereq.name}` : ''}
                                {node.requiredFlagLabel ? ` · ${node.requiredFlagLabel}` : ''}
                              </p>
                            )}
                          </div>
                          {status.unlocked ? (
                            <span className="font-mono-num text-[11px] font-bold text-emerald-300 shrink-0">
                              Ativa
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!status.canUnlock}
                              onClick={() => onUnlockSkill(node.id)}
                              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-[11px] font-bold shrink-0 ${
                                status.canUnlock
                                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              Desbloquear
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
