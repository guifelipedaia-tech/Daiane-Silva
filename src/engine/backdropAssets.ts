import { RegionId } from '../types/game';
import cityBgUrl from '../assets/images/arena_city_bg_1795389274443.jpg';
import mountainsBgUrl from '../assets/images/arena_mountains_bg_1795389274859.jpg';
import tournamentBgUrl from '../assets/images/arena_tournament_bg_1795389273889.jpg';
import babidiBgUrl from '../assets/images/arena_babidi_bg_1795389274489.jpg';
import heroBannerUrl from '../assets/images/hero_title_banner_1795389275435.jpg';
import showcaseTeamSsjUrl from '../assets/images/showcase_team_ssj_1796589813731.jpg';
import showcaseBabidiStealthUrl from '../assets/images/showcase_babidi_stealth_1796589814379.jpg';
import showcaseGoldenClashUrl from '../assets/images/showcase_golden_clash_1796589814386.jpg';

export const HERO_BANNER_IMAGE = heroBannerUrl;

export interface HeroShowcaseSlide {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  description: string;
  metricLabel: string;
  ctaMode: 'STORY' | 'OPEN_WORLD' | 'FREE_BATTLE' | 'TOURNAMENT' | 'BOSS_RUSH';
  ctaLabel: string;
}

export const HERO_SHOWCASE_SLIDES: HeroShowcaseSlide[] = [
  {
    id: 'jornada_felipe',
    image: heroBannerUrl,
    eyebrow: 'Dragon Ball Z Kai · Capítulos 1 a 135',
    title: 'A Jornada de Felipe Nagatu',
    description:
      'Do segredo na Escola Estrela Laranja até Daima, Batalha dos Deuses e Golden Freeza.',
    metricLabel: 'Campanha completa · 135 Episódios',
    ctaMode: 'STORY',
    ctaLabel: 'Continuar História',
  },
  {
    id: 'aliados_transformacao',
    image: showcaseTeamSsjUrl,
    eyebrow: 'Batalhas em Equipe & Regeneração',
    title: 'Transformação e Apoio de Aliados',
    description:
      'Goku, Vegeta e Gohan lutam ao seu lado, despertam SSJ/SSJ2/SSJ3 no combate e regeneram Ki e vida.',
    metricLabel: '2v1 / 2v2 · Assistência [G] & Cura [H]',
    ctaMode: 'FREE_BATTLE',
    ctaLabel: 'Abrir Batalha Livre',
  },
  {
    id: 'infiltracao_babidi',
    image: showcaseBabidiStealthUrl,
    eyebrow: 'Novidade V17 · Nave de Babidi',
    title: 'Infiltração Furtiva & Mundo Vivo',
    description:
      'Oculte seu Ki, use disfarces, desative câmeras e liberte prisioneiros sem disparar o alarme.',
    metricLabel: 'Ki Oculto [K] · Sonar [R] · Disfarces',
    ctaMode: 'OPEN_WORLD',
    ctaLabel: 'Explorar Mundo',
  },
  {
    id: 'choque_poderes',
    image: showcaseGoldenClashUrl,
    eyebrow: 'Cenas Cinematográficas & Destruição',
    title: 'Choque de Poderes em Arena Viva',
    description:
      'Dispute duelos de rajadas, quebre rochas destrutíveis e domine 6 transformações com Maestria.',
    metricLabel: 'Beam Struggle · Cenários Destrutíveis',
    ctaMode: 'BOSS_RUSH',
    ctaLabel: 'Desafiar Chefes',
  },
  {
    id: 'torneio_escola',
    image: tournamentBgUrl,
    eyebrow: '25º Torneio Mundial & Rotina',
    title: 'Escola Viva, NPCs e Torneio',
    description:
      'NPCs seguem horários próprios, lembram suas escolhas e disputam a chave oficial de 8 guerreiros.',
    metricLabel: '11 Regiões · 10 Interiores · 4 Saves',
    ctaMode: 'TOURNAMENT',
    ctaLabel: 'Ir ao Torneio',
  },
];

const REGION_IMAGE_URLS: Partial<Record<RegionId, string>> = {
  escola_estrela_laranja: cityBgUrl,
  cidade_satan: cityBgUrl,
  area_residencial: mountainsBgUrl,
  montanhas: mountainsBgUrl,
  florestas: mountainsBgUrl,
  arena_torneio: tournamentBgUrl,
  terras_babidi: babidiBgUrl,
  sala_do_tempo: tournamentBgUrl,
  interior_boo: babidiBgUrl,
  planeta_kaioh: mountainsBgUrl,
};

const imageCache = new Map<string, HTMLImageElement>();

export function getRegionBackdropImage(regionId: RegionId): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  const url = REGION_IMAGE_URLS[regionId];
  if (!url) return null;
  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    imageCache.set(url, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function preloadAllBackdropImages(): void {
  if (typeof Image === 'undefined') return;
  for (const url of Object.values(REGION_IMAGE_URLS)) {
    if (!imageCache.has(url)) {
      const img = new Image();
      img.src = url;
      imageCache.set(url, img);
    }
  }
}
