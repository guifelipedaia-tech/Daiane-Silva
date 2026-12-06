import { NPCS, REGIONS } from '../world/regions';
import {
  DestinationNotice,
  PlayerProgress,
  RegionId,
  StoryChapter,
} from '../types/game';
import { STORY_CHAPTERS } from './campaign';
import { SEASON2_EPISODES, Season2EpisodeEntry } from './season2Data';
import { SEASON3_EPISODES, Season3EpisodeEntry } from './season3Data';

export type ActiveStoryTarget =
  | {
      kind: 'chapter';
      chapterIndex: number;
      chapter: StoryChapter;
      episodeNumber: number;
      arcName: string;
      title: string;
      objectiveText: string;
      regionId: RegionId;
      regionName: string;
      locationLabel: string;
      spawnX: number;
      spawnY: number;
      npcId?: string;
    }
  | {
      kind: 'season2';
      episode: Season2EpisodeEntry;
      episodeNumber: number;
      arcName: string;
      title: string;
      objectiveText: string;
      regionId: RegionId;
      regionName: string;
      locationLabel: string;
      spawnX: number;
      spawnY: number;
    }
  | {
      kind: 'season3';
      episode: Season3EpisodeEntry;
      episodeNumber: number;
      arcName: string;
      title: string;
      objectiveText: string;
      regionId: RegionId;
      regionName: string;
      locationLabel: string;
      spawnX: number;
      spawnY: number;
    }
  | {
      kind: 'complete';
      episodeNumber: 135;
      arcName: string;
      title: string;
      objectiveText: string;
      regionId: RegionId;
      regionName: string;
      locationLabel: string;
      spawnX: number;
      spawnY: number;
    };

export function isMainCampaignCompleted(progress: PlayerProgress): boolean {
  const ch61 = STORY_CHAPTERS[STORY_CHAPTERS.length - 1];
  if (!ch61) return false;
  return (
    (progress.completedChapterIds || []).includes(ch61.id) ||
    (progress.storyFlags || []).includes('ep61_epilogue_uub')
  );
}

export function getActiveStoryTarget(progress: PlayerProgress): ActiveStoryTarget {
  const safeIdx = Math.max(0, Math.min(progress.storyChapterIndex ?? 0, STORY_CHAPTERS.length - 1));
  const campaignDone = isMainCampaignCompleted(progress);

  if (!campaignDone || safeIdx < STORY_CHAPTERS.length - 1) {
    const ch = STORY_CHAPTERS[safeIdx];
    const reg = REGIONS[ch.regionId];
    return {
      kind: 'chapter',
      chapterIndex: safeIdx,
      chapter: ch,
      episodeNumber: ch.number,
      arcName: ch.arcName,
      title: ch.title,
      objectiveText: ch.objectiveText,
      regionId: ch.regionId,
      regionName: reg.name,
      locationLabel: ch.locationLabel || `${reg.name} (${reg.subtitle})`,
      spawnX: ch.spawnX,
      spawnY: ch.spawnY,
      npcId: ch.targetNpcId,
    };
  }

  const doneS2 = new Set(progress.completedSeason2EpisodeIds || []);
  const nextS2 = SEASON2_EPISODES.find((ep) => !doneS2.has(ep.id));
  if (nextS2) {
    const reg = REGIONS[nextS2.regionId];
    return {
      kind: 'season2',
      episode: nextS2,
      episodeNumber: nextS2.episode,
      arcName: `2ª Temporada · ${nextS2.arcLabel}`,
      title: nextS2.title,
      objectiveText: nextS2.objectiveText,
      regionId: nextS2.regionId,
      regionName: reg.name,
      locationLabel: nextS2.locationLabel || reg.name,
      spawnX: Math.round(reg.width * 0.5),
      spawnY: Math.round(reg.height * 0.54),
    };
  }

  const doneS3 = new Set(progress.completedSeason3EpisodeIds || []);
  const nextS3 = SEASON3_EPISODES.find((ep) => !doneS3.has(ep.id));
  if (nextS3) {
    const reg = REGIONS[nextS3.regionId];
    return {
      kind: 'season3',
      episode: nextS3,
      episodeNumber: nextS3.episode,
      arcName: `2ª Temporada Cont. · ${nextS3.arcLabel}`,
      title: nextS3.title,
      objectiveText: nextS3.objectiveText,
      regionId: nextS3.regionId,
      regionName: reg.name,
      locationLabel: nextS3.locationLabel || reg.name,
      spawnX: Math.round(reg.width * 0.5),
      spawnY: Math.round(reg.height * 0.54),
    };
  }

  const lastRegion = REGIONS[progress.currentRegion] || REGIONS.cidade_satan;
  return {
    kind: 'complete',
    episodeNumber: 135,
    arcName: 'Temporadas 1, Daima & Super Concluídas',
    title: 'Aguardando Saga Universo 6 (Ep. 136+)',
    objectiveText: 'Todos os episódios jogáveis até o Ep. 135 foram concluídos! Rejogue qualquer saga ou explore livremente.',
    regionId: lastRegion.id,
    regionName: lastRegion.name,
    locationLabel: lastRegion.name,
    spawnX: Math.round(lastRegion.width * 0.5),
    spawnY: Math.round(lastRegion.height * 0.54),
  };
}

export function getActiveStoryDestinationInfo(
  progress: PlayerProgress,
  currentRegionId: RegionId,
  badge = 'DESTINO DA MISSÃO'
): DestinationNotice | null {
  const target = getActiveStoryTarget(progress);
  if (target.kind === 'complete') return null;

  const isInTargetRegion = currentRegionId === target.regionId;
  const npcId = target.kind === 'chapter' ? target.npcId : undefined;
  const npc = npcId ? NPCS.find((n) => n.id === npcId) : undefined;
  const instruction = isInTargetRegion
    ? `Siga o farol dourado até "${target.locationLabel}"${npc ? ` (próximo a ${npc.name})` : ''} e clique em "Iniciar Episódio ${target.episodeNumber}" ou pressione [E] no farol.`
    : `Vá até ${target.regionName} — siga o farol de portal na borda do mapa ou clique em "Ir para ${target.regionName}" até "${target.locationLabel}".`;

  return {
    id: Date.now() + target.episodeNumber,
    badge,
    chapterNumber: target.episodeNumber,
    chapterTitle: `${target.arcName} — ${target.title}`,
    regionId: target.regionId,
    regionName: target.regionName,
    locationLabel: target.locationLabel,
    instruction,
    targetX: target.spawnX,
    targetY: target.spawnY,
    npcName: npc?.name,
    isInTargetRegion,
    canStartChapter: true,
  };
}
