import React from 'react';
import { CHARACTERS } from '../characters/characters';
import { ExpressionId, FelipeCustomization, TransformationId } from '../types/game';
import { TRANSFORMATIONS } from '../combat/transformations';

interface CharacterPortraitProps {
  characterId: string;
  expression?: ExpressionId;
  transformation?: TransformationId;
  customization?: FelipeCustomization;
  size?: number;
  className?: string;
}

function shadeHexColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clampByte(((num >> 16) & 255) + amount);
  const g = clampByte(((num >> 8) & 255) + amount);
  const b = clampByte((num & 255) + amount);
  return `rgb(${r}, ${g}, ${b})`;
}

type FacePreset = {
  jawPath: string;
  earShape: 'round' | 'pointed_long' | 'pointed_mid' | 'small' | 'cat_tall' | 'none';
  eyeStyle: 'sharp' | 'heroic' | 'feminine' | 'round' | 'narrow' | 'sunglasses' | 'manic' | 'visor';
  irisColor: string;
  eyelashes?: boolean;
  noNose?: boolean;
  noseStyle: 'sharp' | 'soft' | 'broad' | 'none';
  browStyle: 'thick' | 'thin' | 'curved' | 'heavy' | 'none';
  foreheadDots?: boolean;
  thirdEye?: boolean;
  majinMark?: boolean;
  scarCheek?: boolean;
  mustache?: 'kame' | 'satan';
  goatee?: boolean;
  wrinkles?: boolean;
  collarStyle: 'gi' | 'qipao' | 'saiyan_armor' | 'jacket' | 'cape' | 'turtle' | 'casual';
};

function getFacePreset(id: string): FacePreset {
  switch (id) {
    case 'chichi':
      return {
        jawPath: 'M31 35 C31 21, 69 21, 69 35 L67.5 48.5 Q64 59.5 50 63.5 Q36 59.5 32.5 48.5 Z',
        earShape: 'small',
        eyeStyle: 'feminine',
        irisColor: '#292524',
        eyelashes: true,
        noseStyle: 'soft',
        browStyle: 'thin',
        collarStyle: 'qipao',
      };
    case 'videl':
      return {
        jawPath: 'M31 35 C31 22, 69 22, 69 35 L67.5 48 Q64 59 50 63 Q36 59 32.5 48 Z',
        earShape: 'small',
        eyeStyle: 'feminine',
        irisColor: '#1D4ED8',
        eyelashes: true,
        noseStyle: 'soft',
        browStyle: 'curved',
        collarStyle: 'casual',
      };
    case 'bulma':
      return {
        jawPath: 'M31 35 C31 21, 69 21, 69 35 L67 48.5 Q63.5 59.5 50 63 Q36.5 59.5 33 48.5 Z',
        earShape: 'small',
        eyeStyle: 'feminine',
        irisColor: '#0EA5E9',
        eyelashes: true,
        noseStyle: 'soft',
        browStyle: 'thin',
        collarStyle: 'jacket',
      };
    case 'erasa':
      return {
        jawPath: 'M31 36 C31 22, 69 22, 69 36 L67 49 Q63 60 50 63.5 Q37 60 33 49 Z',
        earShape: 'small',
        eyeStyle: 'round',
        irisColor: '#2563EB',
        eyelashes: true,
        noseStyle: 'soft',
        browStyle: 'thin',
        collarStyle: 'casual',
      };
    case 'kuririn':
      return {
        jawPath: 'M29 36 C29 20, 71 20, 71 36 L69.5 50 Q66 61.5 50 63.5 Q34 61.5 30.5 50 Z',
        earShape: 'round',
        eyeStyle: 'round',
        irisColor: '#1E293B',
        noNose: true,
        noseStyle: 'none',
        browStyle: 'curved',
        foreheadDots: true,
        collarStyle: 'gi',
      };
    case 'tenshinhan':
      return {
        jawPath: 'M29.5 34 C29.5 19, 70.5 19, 70.5 34 L69 50 Q65 62 50 65.5 Q35 62 31 50 Z',
        earShape: 'round',
        eyeStyle: 'sharp',
        irisColor: '#0F172A',
        noseStyle: 'sharp',
        browStyle: 'thick',
        thirdEye: true,
        collarStyle: 'gi',
      };
    case 'yamcha':
      return {
        jawPath: 'M30 34 C30 20, 70 20, 70 34 L68.5 49 Q65 61 50 65 Q35 61 31.5 49 Z',
        earShape: 'round',
        eyeStyle: 'heroic',
        irisColor: '#1E293B',
        noseStyle: 'sharp',
        browStyle: 'thick',
        scarCheek: true,
        collarStyle: 'gi',
      };
    case 'rokan':
      return {
        jawPath: 'M30 34 C30 20, 70 20, 70 34 L69 49.5 Q65 61 50 65 Q35 61 31 49.5 Z',
        earShape: 'round',
        eyeStyle: 'sharp',
        irisColor: '#9A3412',
        noseStyle: 'sharp',
        browStyle: 'thick',
        collarStyle: 'gi',
      };
    case 'kame':
      return {
        jawPath: 'M30 35 C30 20, 70 20, 70 35 L68 50 Q64 61 50 64 Q36 61 32 50 Z',
        earShape: 'round',
        eyeStyle: 'sunglasses',
        irisColor: '#090D16',
        noseStyle: 'broad',
        browStyle: 'none',
        mustache: 'kame',
        collarStyle: 'turtle',
      };
    case 'mrsatan':
      return {
        jawPath: 'M28.5 34 C28.5 21, 71.5 21, 71.5 34 L70.5 51 Q66 64 50 66 Q34 64 29.5 51 Z',
        earShape: 'round',
        eyeStyle: 'heroic',
        irisColor: '#1C1917',
        noseStyle: 'broad',
        browStyle: 'heavy',
        mustache: 'satan',
        collarStyle: 'cape',
      };
    case 'piccolo':
      return {
        jawPath: 'M29.5 34 C29.5 20, 70.5 20, 70.5 34 L68.5 50 Q64.5 62 50 65.5 Q35.5 62 31.5 50 Z',
        earShape: 'pointed_long',
        eyeStyle: 'sharp',
        irisColor: '#1E293B',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'cape',
      };
    case 'dabura':
      return {
        jawPath: 'M29.5 34 C29.5 19, 70.5 19, 70.5 34 L68.5 50 Q63.5 63 50 66.5 Q36.5 63 31.5 50 Z',
        earShape: 'pointed_long',
        eyeStyle: 'sharp',
        irisColor: '#FACC15',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        majinMark: true,
        goatee: true,
        collarStyle: 'cape',
      };
    case 'super_boo':
    case 'kid_boo':
      return {
        jawPath: 'M30 34 C30 20, 70 20, 70 34 L68.5 50 Q64 62 50 65 Q36 62 31.5 50 Z',
        earShape: 'small',
        eyeStyle: 'sharp',
        irisColor: '#DC2626',
        noseStyle: 'soft',
        browStyle: 'heavy',
        collarStyle: 'cape',
      };
    case 'boo':
      return {
        jawPath: 'M27 45 A23 22 0 1 1 73 45 A23 22 0 1 1 27 45 Z',
        earShape: 'small',
        eyeStyle: 'narrow',
        irisColor: '#BE185D',
        noseStyle: 'broad',
        browStyle: 'heavy',
        collarStyle: 'cape',
      };
    case 'babidi':
      return {
        jawPath: 'M30 37 C30 22, 70 22, 70 37 L68 51 Q62 63 50 65 Q38 63 32 51 Z',
        earShape: 'pointed_long',
        eyeStyle: 'manic',
        irisColor: '#7C3AED',
        noseStyle: 'broad',
        browStyle: 'heavy',
        wrinkles: true,
        collarStyle: 'cape',
      };
    case 'spopovich':
      return {
        jawPath: 'M28 33 C28 19, 72 19, 72 33 L71 51 Q66 64 50 66.5 Q34 64 29 51 Z',
        earShape: 'round',
        eyeStyle: 'sharp',
        irisColor: '#0F172A',
        noseStyle: 'broad',
        browStyle: 'heavy',
        majinMark: true,
        collarStyle: 'saiyan_armor',
      };
    case 'kaioh':
      return {
        jawPath: 'M31 35 C31 21, 69 21, 69 35 L67 49 Q63 60.5 50 64 Q37 60.5 33 49 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'heroic',
        irisColor: '#312E81',
        noseStyle: 'soft',
        browStyle: 'curved',
        collarStyle: 'cape',
      };
    case 'kibito':
      return {
        jawPath: 'M30 35 C30 21, 70 21, 70 35 L68 50 Q64 62 50 65 Q36 62 32 50 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'sharp',
        irisColor: '#1E293B',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'cape',
      };
    case 'vegeta':
      return {
        jawPath: 'M29.5 34 C29.5 19, 70.5 19, 70.5 34 L68.5 50 Q64 61.5 50 65 Q36 61.5 31.5 50 Z',
        earShape: 'round',
        eyeStyle: 'sharp',
        irisColor: '#0F172A',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'goku':
      return {
        jawPath: 'M29.5 34 C29.5 20, 70.5 20, 70.5 34 L69 49.5 Q65 61.5 50 65 Q35 61.5 31 49.5 Z',
        earShape: 'round',
        eyeStyle: 'heroic',
        irisColor: '#0F172A',
        noseStyle: 'sharp',
        browStyle: 'thick',
        collarStyle: 'gi',
      };
    case 'goten':
    case 'trunks':
      return {
        jawPath: 'M31 36 C31 22, 69 22, 69 36 L67.5 49 Q63.5 60 50 63 Q36.5 60 32.5 49 Z',
        earShape: 'small',
        eyeStyle: 'round',
        irisColor: id === 'trunks' ? '#1D4ED8' : '#0F172A',
        noseStyle: 'soft',
        browStyle: 'curved',
        collarStyle: id === 'trunks' ? 'jacket' : 'gi',
      };
    case 'gohan':
      return {
        jawPath: 'M30 34 C30 20, 70 20, 70 34 L68.5 49 Q64.5 61 50 64.5 Q35.5 61 31.5 49 Z',
        earShape: 'round',
        eyeStyle: 'heroic',
        irisColor: '#1E293B',
        noseStyle: 'sharp',
        browStyle: 'curved',
        collarStyle: 'gi',
      };
    case 'bandit':
      return {
        jawPath: 'M29.5 34 C29.5 20, 70.5 20, 70.5 34 L69 50 Q65 61.5 50 64.5 Q35 61.5 31 50 Z',
        earShape: 'round',
        eyeStyle: 'visor',
        irisColor: '#EF4444',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'glorio':
      return {
        jawPath: 'M30 35 C30 20, 70 20, 70 35 L68 50 Q64 61.5 50 64.5 Q36 61.5 32 50 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'sharp',
        irisColor: '#0EA5E9',
        noseStyle: 'sharp',
        browStyle: 'thick',
        collarStyle: 'jacket',
      };
    case 'panzy':
      return {
        jawPath: 'M31 36 C31 22, 69 22, 69 36 L67 49 Q63 60 50 63 Q37 60 33 49 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'round',
        irisColor: '#F59E0B',
        eyelashes: true,
        noseStyle: 'soft',
        browStyle: 'curved',
        collarStyle: 'jacket',
      };
    case 'gomah':
      return {
        jawPath: 'M28.5 34 C28.5 20, 71.5 20, 71.5 34 L69.5 51 Q64 63.5 50 66 Q36 63.5 30.5 51 Z',
        earShape: 'pointed_long',
        eyeStyle: 'sharp',
        irisColor: '#FACC15',
        noseStyle: 'broad',
        browStyle: 'heavy',
        thirdEye: true,
        collarStyle: 'cape',
      };
    case 'tamagami':
      return {
        jawPath: 'M27.5 33 C27.5 18, 72.5 18, 72.5 33 L71 52 Q66 64 50 66.5 Q34 64 29 52 Z',
        earShape: 'small',
        eyeStyle: 'visor',
        irisColor: '#FACC15',
        noseStyle: 'broad',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'arinsu':
      return {
        jawPath: 'M31 35 C31 21, 69 21, 69 35 L67 48.5 Q63.5 59.5 50 63 Q36.5 59.5 33 48.5 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'feminine',
        irisColor: '#C084FC',
        eyelashes: true,
        noseStyle: 'soft',
        browStyle: 'thin',
        collarStyle: 'cape',
      };
    case 'majin_kuu':
      return {
        jawPath: 'M29 36 C29 22, 71 22, 71 36 L69 50 Q64 62 50 64 Q36 62 31 50 Z',
        earShape: 'small',
        eyeStyle: 'round',
        irisColor: '#EF4444',
        noseStyle: 'none',
        noNose: true,
        browStyle: 'curved',
        collarStyle: 'cape',
      };
    case 'soldado_demonio':
      return {
        jawPath: 'M29 34 C29 20, 71 20, 71 34 L69 50 Q64 62 50 65 Q36 62 31 50 Z',
        earShape: 'pointed_long',
        eyeStyle: 'visor',
        irisColor: '#F59E0B',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'android18':
      return {
        jawPath: 'M31 35 C31 21, 69 21, 69 35 L67.5 48.5 Q64 59.5 50 63.5 Q36 59.5 32.5 48.5 Z',
        earShape: 'small',
        eyeStyle: 'feminine',
        irisColor: '#2563EB',
        eyelashes: true,
        noseStyle: 'soft',
        browStyle: 'thin',
        collarStyle: 'jacket',
      };
    case 'bills':
      return {
        jawPath: 'M31 35 C31 21, 69 21, 69 35 L66.5 49 Q62 61.5 50 64.5 Q38 61.5 33.5 49 Z',
        earShape: 'cat_tall',
        eyeStyle: 'narrow',
        irisColor: '#FACC15',
        noseStyle: 'soft',
        browStyle: 'thin',
        collarStyle: 'cape',
      };
    case 'whis':
      return {
        jawPath: 'M30.5 35 C30.5 21, 69.5 21, 69.5 35 L67.5 49.5 Q63.5 61 50 64.5 Q36.5 61 32.5 49.5 Z',
        earShape: 'small',
        eyeStyle: 'heroic',
        irisColor: '#6D28D9',
        noseStyle: 'soft',
        browStyle: 'curved',
        collarStyle: 'cape',
      };
    case 'freeza':
      return {
        jawPath: 'M30 35 C30 20, 70 20, 70 35 L68 50 Q63.5 61.5 50 64.5 Q36.5 61.5 32 50 Z',
        earShape: 'small',
        eyeStyle: 'sharp',
        irisColor: '#DC2626',
        noseStyle: 'soft',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'soldado_freeza':
      return {
        jawPath: 'M29.5 34 C29.5 20, 70.5 20, 70.5 34 L69 50 Q65 61.5 50 64.5 Q35 61.5 31 50 Z',
        earShape: 'round',
        eyeStyle: 'visor',
        irisColor: '#EF4444',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'degesu':
      return {
        jawPath: 'M30.5 34 C30.5 20, 69.5 20, 69.5 34 L68 49.5 Q64 61.5 50 64.5 Q36 61.5 32 49.5 Z',
        earShape: 'pointed_long',
        eyeStyle: 'sharp',
        irisColor: '#38BDF8',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'cape',
      };
    case 'majin_duu':
      return {
        jawPath: 'M27 45 A23 22 0 1 1 73 45 A23 22 0 1 1 27 45 Z',
        earShape: 'small',
        eyeStyle: 'round',
        irisColor: '#DC2626',
        noseStyle: 'none',
        noNose: true,
        browStyle: 'heavy',
        collarStyle: 'cape',
      };
    case 'neva':
      return {
        jawPath: 'M29.5 35 C29.5 20, 70.5 20, 70.5 35 L68 50 Q64 61 50 64.5 Q36 61 32 50 Z',
        earShape: 'pointed_long',
        eyeStyle: 'narrow',
        irisColor: '#1E293B',
        noseStyle: 'soft',
        browStyle: 'heavy',
        mustache: 'kame',
        collarStyle: 'cape',
      };
    case 'sorbet':
      return {
        jawPath: 'M30 35 C30 21, 70 21, 70 35 L68 50 Q63.5 61 50 64 Q36.5 61 32 50 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'visor',
        irisColor: '#F59E0B',
        noseStyle: 'soft',
        browStyle: 'thin',
        collarStyle: 'saiyan_armor',
      };
    case 'tagoma':
      return {
        jawPath: 'M29 34 C29 19, 71 19, 71 34 L69.5 50.5 Q65 62.5 50 65.5 Q35 62.5 30.5 50.5 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'visor',
        irisColor: '#EF4444',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'ginyu':
      return {
        jawPath: 'M29 34 C29 19, 71 19, 71 34 L69.5 50.5 Q65 62.5 50 65.5 Q35 62.5 30.5 50.5 Z',
        earShape: 'pointed_mid',
        eyeStyle: 'sharp',
        irisColor: '#FACC15',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        collarStyle: 'saiyan_armor',
      };
    case 'sr_kaioh':
      return {
        jawPath: 'M27 45 A23 21.5 0 1 1 73 45 A23 21.5 0 1 1 27 45 Z',
        earShape: 'round',
        eyeStyle: 'visor',
        irisColor: '#0F172A',
        noseStyle: 'broad',
        browStyle: 'heavy',
        mustache: 'kame',
        collarStyle: 'cape',
      };
    case 'shenlong':
      return {
        jawPath: 'M28 33 C28 19, 72 19, 72 33 L70 51 Q64 63.5 50 66 Q36 63.5 30 51 Z',
        earShape: 'pointed_long',
        eyeStyle: 'sharp',
        irisColor: '#EF4444',
        noseStyle: 'sharp',
        browStyle: 'heavy',
        mustache: 'kame',
        collarStyle: 'cape',
      };
    case 'felipe':
    default:
      return {
        jawPath: 'M30.5 35 C30.5 21, 69.5 21, 69.5 35 L68 49 Q64 60.5 50 64 Q36 60.5 32 49 Z',
        earShape: 'round',
        eyeStyle: 'sharp',
        irisColor: '#1E293B',
        noseStyle: 'sharp',
        browStyle: 'thick',
        collarStyle: 'saiyan_armor',
      };
  }
}

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  characterId,
  expression = 'confiante',
  transformation = 'base',
  customization,
  size = 76,
  className = '',
}) => {
  const char = CHARACTERS[characterId] || CHARACTERS.felipe;
  const isFelipe = char.id === 'felipe';
  const tr = TRANSFORMATIONS[transformation];
  const preset = getFacePreset(char.id);

  const hairColor =
    char.isSaiyan && transformation !== 'base'
      ? tr.hairColor
      : isFelipe && customization?.hairTint
      ? customization.hairTint
      : char.hairColor;
  const eyeColor =
    char.isSaiyan && transformation !== 'base' ? tr.eyeColor : preset.irisColor;
  const outfitColor =
    isFelipe && customization ? customization.primaryColor : char.outfitPrimary;
  const accentColor =
    isFelipe && customization ? customization.accentColor : char.outfitSecondary;
  const auraColor = transformation !== 'base' ? tr.auraColor : char.auraColor;
  const felipeOutfit = isFelipe ? customization?.outfitStyle ?? 'armadura_leve' : undefined;
  const felipeAccessory = isFelipe ? customization?.accessory ?? 'nenhum' : undefined;
  const felipeScar = isFelipe ? customization?.scarStyle ?? 'nenhuma' : 'nenhuma';
  const uid = `${char.id}_${transformation}_${expression}_${size}`;

  const isIntense =
    expression === 'determinado' || expression === 'focado' || expression === 'serio';
  const isShocked = expression === 'surpreso';
  const isHurt = expression === 'ferido';
  const isHappy = expression === 'alegre' || expression === 'confiante';

  const hairShadow = shadeHexColor(hairColor, -28);
  const hairHighlight = shadeHexColor(hairColor, 46);
  const isSaiyanBoosted = char.isSaiyan && transformation !== 'base';
  const isSsj3 = char.isSaiyan && transformation === 'ssj3';
  const isSpikedUp =
    char.isSaiyan &&
    (transformation === 'ssj' ||
      transformation === 'ssj2' ||
      transformation === 'ssj3' ||
      transformation === 'ikari' ||
      transformation === 'divino_cosmico');
  const spikeLift =
    transformation === 'ssj2' || transformation === 'divino_cosmico'
      ? 5
      : transformation === 'ssj' || transformation === 'ikari'
      ? 3
      : 0;

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden rounded-lg border border-white/15 bg-slate-900 ${className}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <radialGradient id={`bg_${uid}`} cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor={auraColor} stopOpacity={transformation !== 'base' ? '0.55' : '0.3'} />
            <stop offset="65%" stopColor="#1E293B" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#090D16" stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#bg_${uid})`} />

        {transformation !== 'base' && (
          <circle cx="50" cy="46" r="35" fill="none" stroke={auraColor} strokeWidth="2.5" strokeOpacity="0.52" />
        )}

        {/* Sword slung on Felipe's back */}
        {felipeAccessory === 'espada_costas' && (
          <g>
            <line x1="22" y1="74" x2="77" y2="13" stroke="#090D16" strokeWidth="6.5" strokeLinecap="round" />
            <line x1="22" y1="74" x2="77" y2="13" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
            <line x1="70" y1="12" x2="80" y2="21" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="79" cy="11" r="2.6" fill="#EF4444" stroke="#090D16" strokeWidth="1" />
          </g>
        )}

        {/* Golden Halo if equipped */}
        {felipeAccessory === 'aureola' && (
          <ellipse cx="50" cy="6.5" rx="18" ry="3.2" fill="none" stroke="#FDE047" strokeWidth="2.5" />
        )}

        {/* Back Hair Layers behind head & shoulders */}
        {isSsj3 && (
          <path
            d="M25 26 C11 40, 8 74, 14 98 L86 98 C92 74, 89 40, 75 26 L68 14 L50 18 L32 14 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        )}
        {(char.hairStyle === 'goku' || char.hairStyle === 'goten') && !isSsj3 && (
          <path
            d={
              char.id === 'vegetto'
                ? 'M29 31 Q14 23 11 29 Q19 36 27 38 L22 47 Q13 51 18 57 Q27 54 33 49 L67 49 Q73 54 82 57 Q87 51 78 47 L73 38 Q81 36 89 29 Q86 23 71 31 Z'
                : 'M28 29 Q11 21 8 30 Q17 37 26 40 Q12 45 14 54 Q23 53 31 48 L69 48 Q77 53 86 54 Q88 45 74 40 Q83 37 92 30 Q89 21 72 29 Z'
            }
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}
        {char.hairStyle === 'felipe' && char.id !== 'uub' && !isSsj3 && (
          <path
            d={`M28 ${32 - spikeLift * 0.4} Q14 ${26 - spikeLift} 11 ${36 - spikeLift * 0.5} Q21 41 28 43 Q15 48 18 57 Q27 55 34 50 L66 50 Q73 55 82 57 Q85 48 72 43 Q79 41 89 ${36 - spikeLift * 0.5} Q86 ${26 - spikeLift} 72 ${32 - spikeLift * 0.4} Z`}
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}
        {char.hairStyle === 'gohan' && !isSsj3 && (
          <path
            d="M27 32 L17 24 L25 38 L20 50 L31 47 L69 47 L80 50 L75 38 L83 24 L73 32 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        {char.hairStyle === 'trunks' && !isSsj3 && (
          <path
            d="M27 33 C23 43, 24 53, 30 56 L70 56 C76 53, 77 43, 73 33 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2"
          />
        )}
        {char.hairStyle === 'chichi' && (
          <>
            <path d="M40 20 C39 6, 61 6, 60 20 Z" fill={hairColor} stroke="#090D16" strokeWidth="2.1" />
            <ellipse cx="50" cy="20" rx="9" ry="3.2" fill="#EC4899" stroke="#090D16" strokeWidth="1.6" />
            <path d="M31 38 L28 60 L35 55 Z" fill={hairShadow} stroke="#090D16" strokeWidth="1.7" />
            <path d="M69 38 L72 60 L65 55 Z" fill={hairShadow} stroke="#090D16" strokeWidth="1.7" />
          </>
        )}
        {char.hairStyle === 'videl' && (
          <>
            <path d="M29 31 Q13 24 12 41 Q15 56 26 57 Q28 45 31 37 Z" fill={hairColor} stroke="#090D16" strokeWidth="2.1" />
            <path d="M71 31 Q87 24 88 41 Q85 56 74 57 Q72 45 69 37 Z" fill={hairColor} stroke="#090D16" strokeWidth="2.1" />
            <circle cx="27" cy="31" r="3.4" fill="#F97316" stroke="#090D16" strokeWidth="1.4" />
            <circle cx="73" cy="31" r="3.4" fill="#F97316" stroke="#090D16" strokeWidth="1.4" />
          </>
        )}
        {char.hairStyle === 'yamcha' && (
          <path
            d="M25 32 L14 48 L22 50 L16 68 L28 61 L26 78 L39 63 L61 63 L74 78 L72 61 L84 68 L78 50 L86 48 L75 32 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}
        {char.hairStyle === 'bulma' && (
          <path
            d="M25 33 C19 46, 20 60, 29 65 L35 58 L65 58 L71 65 C80 60, 81 46, 75 33 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}
        {char.hairStyle === 'android18' && (
          <path
            d="M27 34 C23 47, 23 61, 31 65 L69 65 C77 61, 77 47, 73 34 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2"
          />
        )}
        {char.hairStyle === 'erasa' && (
          <>
            <path d="M27 31 Q13 24 14 40 Q17 50 26 48 Z" fill={hairColor} stroke="#090D16" strokeWidth="2" />
            <path d="M73 31 Q87 24 86 40 Q83 50 74 48 Z" fill={hairColor} stroke="#090D16" strokeWidth="2" />
            <circle cx="27" cy="31" r="2.8" fill="#2563EB" stroke="#090D16" strokeWidth="1.3" />
            <circle cx="73" cy="31" r="2.8" fill="#2563EB" stroke="#090D16" strokeWidth="1.3" />
          </>
        )}
        {char.hairStyle === 'kibito' && (
          <path
            d="M24 28 C15 44, 15 69, 22 88 L37 78 L63 78 L78 88 C85 69, 85 44, 76 28 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}
        {char.hairStyle === 'panzy' && (
          <path
            d="M26 36 C21 48, 22 57, 30 60 L70 60 C78 57, 79 48, 74 36 Z"
            fill={hairShadow}
            stroke="#090D16"
            strokeWidth="2"
          />
        )}
        {(char.id === 'super_boo' || char.id === 'kid_boo') && (
          <path
            d="M44 23 C33 5, 16 14, 18 36 C20 45, 28 45, 31 35 C29 22, 39 20, 48 24 Z"
            fill={shadeHexColor(char.skinColor, -22)}
            stroke="#090D16"
            strokeWidth="2.1"
          />
        )}

        {/* Shoulders & Unique Collar/Outfit */}
        <path
          d="M12 100 C16 74, 30 68, 50 68 C70 68, 84 74, 88 100 Z"
          fill={outfitColor}
          stroke="#090D16"
          strokeWidth="2.4"
        />
        <path d="M14 100 C18 76, 30 70, 38 70 L32 100 Z" fill="#090D16" fillOpacity="0.22" />

        {felipeOutfit === 'armadura_real' ? (
          <>
            <path d="M14 78 L36 67 L38 79 L15 86 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.8" />
            <path d="M86 78 L64 67 L62 79 L85 86 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.8" />
            <path d="M35 72 L65 72 L61 95 L39 95 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.8" />
            <line x1="39" y1="81" x2="61" y2="81" stroke="#090D16" strokeWidth="1.4" />
            <line x1="40" y1="88" x2="60" y2="88" stroke="#090D16" strokeWidth="1.4" />
          </>
        ) : felipeOutfit === 'armadura_leve' ? (
          <>
            <path d="M27 72 L37 68 L41 79 L25 83 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.6" />
            <path d="M73 72 L63 68 L59 79 L75 83 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.6" />
            <path d="M35 71 L65 71 L60 88 L40 88 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.8" />
          </>
        ) : felipeOutfit === 'escola_estrela' ? (
          <>
            <path d="M36 69 L50 86 L64 69 Z" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.6" />
            <path d="M47 72 L53 72 L52 94 L48 94 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.3" />
          </>
        ) : felipeOutfit === 'manto_mestre' ? (
          <>
            <path d="M18 76 L37 66 L41 85 L20 96 Z" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.8" />
            <path d="M82 76 L63 66 L59 85 L80 96 Z" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.8" />
            <path d="M36 69 L50 84 L64 69" fill="none" stroke={accentColor} strokeWidth="4" />
          </>
        ) : felipeOutfit === 'traje_urbano' ? (
          <>
            <path d="M36 67 L44 67 L44 76 L36 74 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.5" />
            <path d="M64 67 L56 67 L56 76 L64 74 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.5" />
            <rect x="46.5" y="72" width="7" height="28" fill={accentColor} stroke="#090D16" strokeWidth="1.4" />
          </>
        ) : preset.collarStyle === 'qipao' ? (
          <>
            <path d="M36 69 L64 69 L60 79 L40 79 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.6" />
            <line x1="50" y1="79" x2="50" y2="100" stroke="#FACC15" strokeWidth="2" />
            <circle cx="50" cy="85" r="2" fill="#FACC15" />
          </>
        ) : preset.collarStyle === 'turtle' ? (
          <>
            <path d="M34 69 L50 85 L66 69" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.8" />
            <path d="M30 71 Q50 88 70 71" fill="none" stroke={accentColor} strokeWidth="4" />
          </>
        ) : preset.collarStyle === 'cape' ? (
          <>
            <path d="M22 72 L37 67 L40 84 L20 96 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.8" />
            <path d="M78 72 L63 67 L60 84 L80 96 Z" fill={accentColor} stroke="#090D16" strokeWidth="1.8" />
          </>
        ) : preset.collarStyle === 'jacket' ? (
          <>
            <path d="M36 69 L50 85 L64 69" fill={accentColor} stroke="#090D16" strokeWidth="1.8" />
            <line x1="50" y1="84" x2="50" y2="100" stroke="#090D16" strokeWidth="1.8" />
          </>
        ) : (
          <>
            <path d="M35 69 L50 84 L65 69" fill="none" stroke={accentColor} strokeWidth="5" strokeLinejoin="round" />
            <path d="M35 69 L50 84 L65 69" fill="none" stroke="#090D16" strokeWidth="1.5" strokeLinejoin="round" />
          </>
        )}

        {/* Whis Angel Halo hovering around his neck/shoulders */}
        {char.id === 'whis' && (
          <ellipse cx="50" cy="74.5" rx="23" ry="5.5" fill="none" stroke="#38BDF8" strokeWidth="2.8" />
        )}

        {/* Neck */}
        <path d="M41 56 L59 56 L62 72 L50 81 L38 72 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2" />
        <path d="M41 56 Q50 65 59 56 L59 64 Q50 68 41 64 Z" fill="#090D16" fillOpacity="0.22" />

        {/* Ears (Round, Pointed Namekian/Demon/Alien, or Small) */}
        {preset.earShape === 'pointed_long' ? (
          <>
            <path d="M30 43 L16 32 L28 51 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2" />
            <path d="M70 43 L84 32 L72 51 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2" />
            {char.id === 'dabura' && (
              <>
                <circle cx="26" cy="52" r="2.2" fill="#FACC15" stroke="#090D16" strokeWidth="1" />
                <circle cx="74" cy="52" r="2.2" fill="#FACC15" stroke="#090D16" strokeWidth="1" />
              </>
            )}
          </>
        ) : preset.earShape === 'cat_tall' ? (
          <>
            <path d="M33 31 L24 4 L43 24 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2.1" />
            <path d="M67 31 L76 4 L57 24 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2.1" />
            <path d="M33 27 L27 9 L39 23 Z" fill="#F9A8D4" fillOpacity="0.6" />
            <path d="M67 27 L73 9 L61 23 Z" fill="#F9A8D4" fillOpacity="0.6" />
          </>
        ) : preset.earShape === 'pointed_mid' ? (
          <>
            <path d="M30 44 L21 37 L29 51 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2" />
            <path d="M70 44 L79 37 L71 51 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2" />
          </>
        ) : (
          <>
            <ellipse
              cx="29.5"
              cy="46"
              rx={preset.earShape === 'small' ? 3.2 : 3.9}
              ry={preset.earShape === 'small' ? 5.2 : 6.2}
              fill={char.skinColor}
              stroke="#090D16"
              strokeWidth="2"
            />
            <ellipse
              cx="70.5"
              cy="46"
              rx={preset.earShape === 'small' ? 3.2 : 3.9}
              ry={preset.earShape === 'small' ? 5.2 : 6.2}
              fill={char.skinColor}
              stroke="#090D16"
              strokeWidth="2"
            />
          </>
        )}

        {/* Face Base & Jawline */}
        <path
          d={preset.jawPath}
          fill={char.skinColor}
          stroke="#090D16"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M31 35 L36 35 L37 52 Q42 60 50 64 Q34 60 31 49 Z"
          fill="#090D16"
          fillOpacity="0.11"
        />

        {/* Character-Specific Facial Marks (Before Eyes/Hair) */}
        {preset.foreheadDots && (
          <g fill="#7C2D12">
            <circle cx="45.5" cy="27.5" r="1.15" />
            <circle cx="54.5" cy="27.5" r="1.15" />
            <circle cx="45.5" cy="31" r="1.15" />
            <circle cx="54.5" cy="31" r="1.15" />
            <circle cx="45.5" cy="34.5" r="1.15" />
            <circle cx="54.5" cy="34.5" r="1.15" />
          </g>
        )}

        {preset.thirdEye && (
          <g>
            <ellipse cx="50" cy="30.5" rx="2.4" ry="4" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.4" />
            <circle cx="50" cy="30.5" r="1.35" fill="#0F172A" />
            <circle cx="49.5" cy="29.8" r="0.5" fill="#FFFFFF" />
          </g>
        )}

        {preset.majinMark && (
          <path
            d="M44 33 L46.5 26.5 L50 31 L53.5 26.5 L56 33"
            fill="none"
            stroke="#090D16"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {preset.wrinkles && (
          <g stroke="#78350F" strokeOpacity="0.5" strokeWidth="1.1" fill="none">
            <path d="M40 28 Q50 30 60 28" />
            <path d="M42 31.5 Q50 33 58 31.5" />
            <path d="M35 48 Q38 51 41 53" />
            <path d="M65 48 Q62 51 59 53" />
          </g>
        )}

        {(preset.scarCheek || felipeScar === 'rosto') && (
          <g stroke="#991B1B" strokeWidth="1.4" strokeLinecap="round">
            <line x1="35.5" y1="46.5" x2="42.5" y2="52.5" />
            <line x1="41.5" y1="46.5" x2="36.5" y2="52" />
            {preset.scarCheek && <line x1="48.5" y1="43" x2="52" y2="46.5" />}
          </g>
        )}
        {felipeScar === 'sobrancelha' && (
          <line x1="59.5" y1="33" x2="56.5" y2="45" stroke="#991B1B" strokeWidth="1.5" strokeLinecap="round" />
        )}

        {/* Eyes & Irises tailored to Character + Expression */}
        {preset.eyeStyle === 'sunglasses' ? (
          <g>
            <rect x="33" y="37" width="14.5" height="9" rx="2.5" fill="#090D16" stroke="#DC2626" strokeWidth="1.8" />
            <rect x="52.5" y="37" width="14.5" height="9" rx="2.5" fill="#090D16" stroke="#DC2626" strokeWidth="1.8" />
            <line x1="47.5" y1="40.5" x2="52.5" y2="40.5" stroke="#DC2626" strokeWidth="2" />
            <line x1="35" y1="39.5" x2="40" y2="44" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" />
            <line x1="54.5" y1="39.5" x2="59.5" y2="44" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" />
          </g>
        ) : preset.eyeStyle === 'visor' ? (
          <g>
            <path d="M33 38 L67 38 L64 46 L36 46 Z" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.8" />
            <circle cx="42" cy="42" r="2" fill="#EF4444" />
            <circle cx="58" cy="42" r="2" fill="#EF4444" />
          </g>
        ) : preset.eyeStyle === 'narrow' ? (
          <g>
            <path d="M35 42 Q41 39.5 46.5 42.5" fill="none" stroke="#090D16" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M65 42 Q59 39.5 53.5 42.5" fill="none" stroke="#090D16" strokeWidth="2.3" strokeLinecap="round" />
            {isShocked && (
              <>
                <circle cx="41" cy="42" r="2.2" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.2" />
                <circle cx="59" cy="42" r="2.2" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.2" />
              </>
            )}
          </g>
        ) : preset.eyeStyle === 'manic' ? (
          <g>
            <circle cx="41" cy="41.5" r="5.3" fill="#FEF08A" stroke="#090D16" strokeWidth="1.7" />
            <circle cx="59" cy="41.5" r="5.3" fill="#FEF08A" stroke="#090D16" strokeWidth="1.7" />
            <circle cx="41.5" cy="41.5" r="2.1" fill={eyeColor} />
            <circle cx="58.5" cy="41.5" r="2.1" fill={eyeColor} />
            <circle cx="41.5" cy="41.5" r="1" fill="#090D16" />
            <circle cx="58.5" cy="41.5" r="1" fill="#090D16" />
          </g>
        ) : preset.eyeStyle === 'round' || preset.eyeStyle === 'feminine' ? (
          <g>
            <ellipse
              cx="41"
              cy="41.5"
              rx="5.4"
              ry={isShocked ? 5.2 : isHurt ? 2.8 : preset.eyeStyle === 'round' ? 4.4 : 4}
              fill="#F8FAFC"
              stroke="#090D16"
              strokeWidth="1.5"
            />
            <ellipse
              cx="59"
              cy="41.5"
              rx="5.4"
              ry={isShocked ? 5.2 : isHurt ? 2.8 : preset.eyeStyle === 'round' ? 4.4 : 4}
              fill="#F8FAFC"
              stroke="#090D16"
              strokeWidth="1.5"
            />
            {preset.eyelashes && (
              <>
                <path d="M34.5 39.2 L36.8 38.2 M35 40.8 L37 40" stroke="#090D16" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M65.5 39.2 L63.2 38.2 M65 40.8 L63 40" stroke="#090D16" strokeWidth="1.5" strokeLinecap="round" />
              </>
            )}
            <circle cx="41.6" cy="41.5" r={isShocked ? 1.8 : 2.7} fill={eyeColor} />
            <circle cx="58.4" cy="41.5" r={isShocked ? 1.8 : 2.7} fill={eyeColor} />
            <circle cx="41.6" cy="41.5" r="1.2" fill="#090D16" />
            <circle cx="58.4" cy="41.5" r="1.2" fill="#090D16" />
            <circle cx="40.3" cy="40.2" r="1" fill="#FFFFFF" />
            <circle cx="57.1" cy="40.2" r="1" fill="#FFFFFF" />
          </g>
        ) : (
          /* sharp or heroic DBZ eyes */
          <g>
            <path
              d={
                isShocked
                  ? 'M35 40.5 Q41 35 47 40.5 Q41.5 46.5 35.5 44 Z'
                  : isHurt
                  ? 'M35 41.5 Q41 39.5 47 41.5 Q41.5 44 35.5 43 Z'
                  : preset.eyeStyle === 'sharp'
                  ? 'M34.5 39.8 L47 41.5 L45.5 44.2 L36 43.2 Z'
                  : 'M35 40.6 Q41 37 47 40.8 Q41.5 44.8 35.5 43.2 Z'
              }
              fill="#F8FAFC"
              stroke="#090D16"
              strokeWidth="1.5"
            />
            <path
              d={
                isShocked
                  ? 'M65 40.5 Q59 35 53 40.5 Q58.5 46.5 64.5 44 Z'
                  : isHurt
                  ? 'M65 41.5 Q59 39.5 53 41.5 Q58.5 44 64.5 43 Z'
                  : preset.eyeStyle === 'sharp'
                  ? 'M65.5 39.8 L53 41.5 L54.5 44.2 L64 43.2 Z'
                  : 'M65 40.6 Q59 37 53 40.8 Q58.5 44.8 64.5 43.2 Z'
              }
              fill="#F8FAFC"
              stroke="#090D16"
              strokeWidth="1.5"
            />
            <circle cx="42" cy="41.4" r={isShocked ? 1.8 : 2.5} fill={eyeColor} />
            <circle cx="58" cy="41.4" r={isShocked ? 1.8 : 2.5} fill={eyeColor} />
            <circle cx="42" cy="41.4" r="1.15" fill="#090D16" />
            <circle cx="58" cy="41.4" r="1.15" fill="#090D16" />
            <circle cx="40.9" cy="40.2" r="0.9" fill="#FFFFFF" />
            <circle cx="56.9" cy="40.2" r="0.9" fill="#FFFFFF" />
          </g>
        )}

        {/* Expressive Eyebrows */}
        {preset.browStyle !== 'none' && (
          <g
            stroke={char.id === 'trunks' ? '#6D28D9' : char.id === 'bulma' ? '#0F766E' : '#090D16'}
            strokeWidth={preset.browStyle === 'heavy' ? 3 : preset.browStyle === 'thin' ? 1.6 : 2.3}
            strokeLinecap="round"
            fill="none"
          >
            {isIntense ? (
              <>
                <path d="M34 35.5 L47 39" />
                <path d="M66 35.5 L53 39" />
              </>
            ) : isShocked ? (
              <>
                <path d="M34 35 Q40.5 31.8 46.5 34.5" />
                <path d="M66 35 Q59.5 31.8 53.5 34.5" />
              </>
            ) : isHurt ? (
              <>
                <path d="M34 38 L46.5 35.2" />
                <path d="M66 38 L53.5 35.2" />
              </>
            ) : (
              <>
                <path d="M34 36.8 Q40 34.5 46.5 36.6" />
                <path d="M66 36.8 Q60 34.5 53.5 36.6" />
              </>
            )}
          </g>
        )}

        {/* Nose (Kuririn has NO nose!) */}
        {!preset.noNose && preset.noseStyle !== 'none' && (
          <>
            {preset.noseStyle === 'broad' ? (
              <path d="M48 44 Q50 50.5 52.5 49.5 Q50 51.5 47.5 49.5 Z" fill="#090D16" fillOpacity="0.22" stroke="#090D16" strokeWidth="1.2" />
            ) : preset.noseStyle === 'soft' ? (
              <path d="M49.5 45 L50.8 48.8 L48.8 49.4" fill="none" stroke="#090D16" strokeWidth="1.25" strokeLinecap="round" />
            ) : (
              <>
                <path d="M50 43 L51.8 49.2 L48.8 50" fill="none" stroke="#090D16" strokeWidth="1.45" strokeLinecap="round" />
                <ellipse cx="49.5" cy="50.6" rx="2" ry="0.9" fill="#090D16" fillOpacity="0.16" />
              </>
            )}
          </>
        )}

        {/* Mustache / Beard for Kame & Mr. Satan */}
        {preset.mustache === 'kame' && (
          <g fill="#F8FAFC" stroke="#090D16" strokeWidth="1.3">
            <path d="M39 53 Q45 50 50 53 Q55 50 61 53 Q56 57 50 55.5 Q44 57 39 53 Z" />
            <path d="M41 59 L59 59 L54 71 L50 74 L46 71 Z" />
          </g>
        )}
        {preset.mustache === 'satan' && (
          <path
            d="M37 53 Q44 49 50 52 Q56 49 63 53 Q57 57 50 55.2 Q43 57 37 53 Z"
            fill={char.hairColor}
            stroke="#090D16"
            strokeWidth="1.4"
          />
        )}

        {/* Mouth driven by Expression */}
        {isShocked ? (
          <ellipse cx="50" cy="56.5" rx="3.8" ry="3.2" fill="#7F1D1D" stroke="#090D16" strokeWidth="1.5" />
        ) : isHurt ? (
          <>
            <path d="M43 56.8 Q46.5 54 50 56.8 Q53.5 59 57 56.2" fill="none" stroke="#090D16" strokeWidth="2" strokeLinecap="round" />
            <path d="M62 47 L64.5 50.5" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
          </>
        ) : expression === 'determinado' ? (
          <path d="M43.5 55.5 Q50 57.5 56.5 54.5 L55.5 57.5 Q50 59 44.5 57.5 Z" fill="#FFFFFF" stroke="#090D16" strokeWidth="1.4" />
        ) : expression === 'alegre' ? (
          <path d="M43 54 Q50 60.5 57 54 Z" fill="#991B1B" stroke="#090D16" strokeWidth="1.6" />
        ) : isHappy ? (
          <path d="M43.5 54.8 Q50 58.2 56.5 53.8" fill="none" stroke="#090D16" strokeWidth="1.9" strokeLinecap="round" />
        ) : (
          <line x1="44.5" y1="55.8" x2="55.5" y2="55.8" stroke="#090D16" strokeWidth="2" strokeLinecap="round" />
        )}

        {/* Dabura Goatee */}
        {preset.goatee && (
          <path d="M44 63 L56 63 L50 74.5 Z" fill="#F8FAFC" stroke="#090D16" strokeWidth="1.3" />
        )}

        {/* Unique Front Hair / Headgear Silhouettes */}
        {char.hairStyle === 'felipe' && char.id === 'uub' && (
          <>
            <path
              d="M32 33 Q33 25 43 24 L44 10 L50 18 L54 7 L58 22 L66 25 Q68 31 68 34 Q59 29 50 30 Q41 29 32 33 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M46 16 L50 22 L54 14" fill="none" stroke={hairHighlight} strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'felipe' && char.id !== 'uub' && (
          <>
            <path
              d={
                isSpikedUp
                  ? `M28 40 L20 ${16 - spikeLift} L34 22 L33 ${4 - spikeLift} L46 18 L54 ${3 - spikeLift} L63 18 L79 ${10 - spikeLift} L72 40 L67 30 L59 35 L52 24 L48 39 L41 26 L34 33 Z`
                  : 'M28 40 Q19 26 17 20 Q28 21 33 24 Q29 10 34 6 Q43 13 47 21 Q53 8 58 6 Q61 15 63 22 Q74 13 82 14 Q77 25 71 39 L67 30 Q62 35 58 37 Q54 27 50 25 Q47 33 43 37 Q37 29 32 34 Z'
              }
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M35 23 L43 18 M51 20 L57 14 M62 24 L70 19" fill="none" stroke={hairHighlight} strokeOpacity="0.45" strokeWidth="1.8" strokeLinecap="round" />
            {transformation === 'ikari' && (
              <path
                d="M28 36 L22 18 L35 23 L46 10 L57 10 L66 22 L78 16 L71 36"
                fill="none"
                stroke="#22C55E"
                strokeOpacity="0.55"
                strokeWidth="1.7"
              />
            )}
            {felipeAccessory === 'bandana_guerreiro' && (
              <path d="M29 29 Q50 26 71 29 L71 34 Q50 31 29 34 Z" fill="#DC2626" stroke="#090D16" strokeWidth="1.5" />
            )}
            {felipeAccessory === 'scouter' && (
              <g>
                <rect x="26" y="38" width="6" height="10" rx="2" fill={accentColor} stroke="#090D16" strokeWidth="1.4" />
                <rect x="32" y="37" width="16" height="9" rx="2" fill="#22C55E" fillOpacity="0.65" stroke="#090D16" strokeWidth="1.4" />
              </g>
            )}
          </>
        )}
        {(char.hairStyle === 'goku' || char.hairStyle === 'goten') && (
          <>
            <path
              d={
                char.id === 'vegetto'
                  ? `M29 40 Q25 ${20 - spikeLift} 29 ${9 - spikeLift} Q41 18 47 20 Q50 ${4 - spikeLift} 53 ${4 - spikeLift} Q57 18 65 18 Q73 ${10 - spikeLift} 71 40 L65 30 L57 38 L50 28 L43 38 L35 30 Z`
                  : isSpikedUp
                  ? `M27 39 L17 ${22 - spikeLift} L31 23 L26 ${6 - spikeLift} L44 19 L53 ${4 - spikeLift} L62 19 L79 ${14 - spikeLift} L72 38 L65 28 L57 37 L50 25 L43 37 L35 28 Z`
                  : 'M27 38 Q14 25 12 20 Q23 20 31 23 Q22 10 25 6 Q38 14 45 20 Q50 6 54 5 Q59 15 62 20 Q76 14 86 18 Q79 27 72 38 L66 30 Q62 36 59 38 Q54 27 50 26 Q47 34 45 38 Q40 27 35 35 Z'
              }
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M35 21 Q44 17 50 20 M55 19 Q63 17 70 21" fill="none" stroke={hairHighlight} strokeOpacity="0.4" strokeWidth="1.7" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'vegeta' && char.id === 'gotenks' && (
          <>
            <path
              d={`M28 40 L20 ${14 - spikeLift} L35 21 L42 ${5 - spikeLift} L50 18 L58 ${5 - spikeLift} L65 21 L80 ${14 - spikeLift} L72 40 L63 29 L50 35 L37 29 Z`}
              fill={isSaiyanBoosted ? hairColor : '#A78BFA'}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {!isSaiyanBoosted && (
              <path
                d="M34 26 L42 6 L50 19 L58 6 L66 26 L58 31 L50 35 L42 31 Z"
                fill="#1E293B"
                stroke="#090D16"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            )}
            <path d="M41 18 L46 24 M59 18 L54 24" fill="none" stroke={hairHighlight} strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'vegeta' && char.id !== 'gotenks' && (
          <>
            <path
              d={`M28 40 Q26 24 23 ${16 - spikeLift} Q31 11 40 ${7 - spikeLift} Q46 3 50 ${2 - spikeLift} Q54 3 60 ${7 - spikeLift} Q69 11 77 ${16 - spikeLift} Q74 24 72 40 L67 30 Q60 28 50 36 Q40 28 33 30 Z`}
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M42 12 L46 28 M50 7 L50 32 M58 12 L54 28"
              fill="none"
              stroke={hairHighlight}
              strokeOpacity="0.38"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        )}
        {char.hairStyle === 'gohan' && (
          <>
            <path
              d={`M28 39 L22 ${20 - spikeLift} L34 21 L40 ${7 - spikeLift} L50 17 L59 ${7 - spikeLift} L67 21 L78 ${19 - spikeLift} L72 39 L65 29 L56 32 L51 25 L48 41 L42 30 L35 31 Z`}
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M38 19 L46 22 M54 20 L63 18" fill="none" stroke={hairHighlight} strokeOpacity="0.38" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'trunks' && (
          <>
            <path
              d={
                isSpikedUp
                  ? `M27 40 L21 ${17 - spikeLift} L34 23 L43 ${7 - spikeLift} L50 18 L57 ${7 - spikeLift} L66 23 L79 ${17 - spikeLift} L73 40 L63 30 L55 37 L50 26 L45 37 L37 30 Z`
                  : 'M26 42 C25 18, 43 15, 50 23 C57 15, 75 18, 74 42 L69 44 Q68 31 59 30 Q54 36 52 40 L50 28 L48 40 Q46 36 41 30 Q32 31 31 44 Z'
              }
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M34 24 Q42 20 48 25 M52 25 Q58 20 66 24" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'chichi' && (
          <>
            <path
              d="M29 42 C29 19, 71 19, 71 42 C67 31, 57 26, 50 30 C43 26, 33 31, 29 42 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
            />
            <path d="M35 27 Q43 23 48 26 M52 26 Q57 23 65 27" fill="none" stroke="#FFFFFF" strokeOpacity="0.34" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M30 39 L28 53 L33 48 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.6" />
            <path d="M70 39 L72 53 L67 48 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.6" />
          </>
        )}
        {char.hairStyle === 'bulma' && (
          <>
            <path
              d="M25 44 C24 15, 76 15, 75 44 L69 36 L61 31 Q53 35 48 27 Q40 35 31 37 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M34 23 Q50 18 66 23" fill="none" stroke="#FFFFFF" strokeOpacity="0.38" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M31 26 Q50 18 69 26" fill="none" stroke="#EC4899" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M62 23 L70 18 L70 28 Z" fill="#EC4899" stroke="#090D16" strokeWidth="1.3" />
            <circle cx="63" cy="24" r="2.8" fill="#F472B6" stroke="#090D16" strokeWidth="1.2" />
          </>
        )}
        {char.hairStyle === 'erasa' && (
          <>
            <path
              d="M29 41 C29 18, 71 18, 71 41 L64 31 L55 35 L50 28 L45 35 L36 31 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
            />
            <path d="M36 25 Q50 21 64 25" fill="none" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'videl' && (
          <>
            <path
              d="M29 40 C29 17, 71 17, 71 40 L65 30 L57 34 L51 27 L46 35 L38 30 L32 35 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M36 24 Q50 20 64 24" fill="none" stroke="#FFFFFF" strokeOpacity="0.34" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'yamcha' && (
          <>
            <path
              d="M25 40 Q15 28 15 22 Q25 22 30 25 Q29 12 34 9 Q43 16 47 21 Q53 10 58 8 Q62 16 65 22 Q76 19 83 23 Q78 32 73 40 L64 29 L56 35 L49 27 L41 36 L33 29 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M35 22 Q50 18 65 22" fill="none" stroke={hairHighlight} strokeOpacity="0.36" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'rokan' && (
          <>
            <path
              d="M28 38 L20 18 L35 22 L44 7 L54 20 L67 9 L78 22 L71 38 L62 29 L50 34 L38 29 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M31 30 Q50 26 69 30 L69 34.5 Q50 30.5 31 34.5 Z" fill="#FACC15" stroke="#090D16" strokeWidth="1.5" />
            <path d="M46 28 L49 37 L53 29 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.4" />
          </>
        )}
        {char.hairStyle === 'mrsatan' && (
          <>
            <path
              d="M26 42 Q17 34 21 25 Q18 14 29 12 Q35 4 46 8 Q54 3 62 9 Q73 6 77 17 Q83 25 76 34 L73 42 L67 31 Q50 28 33 31 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <path d="M32 16 Q42 11 50 14 M55 14 Q64 11 71 17" fill="none" stroke={hairHighlight} strokeOpacity="0.32" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {(char.hairStyle === 'kuririn' || char.hairStyle === 'tenshinhan' || char.hairStyle === 'kame') && (
          <path
            d="M38 24 Q47 20 56 23"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}
        {char.hairStyle === 'dabura' && (
          <>
            <path d="M31 32 Q40 24 50 26 Q60 24 69 32" fill="none" stroke="#090D16" strokeOpacity="0.45" strokeWidth="1.6" />
            <path d="M43 52 Q50 49 57 52" fill="none" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'boo' && char.id === 'boo' && (
          <>
            <path d="M44 23 Q32 7 22 17 Q37 22 52 24 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2.2" />
            <circle cx="38" cy="25" r="1.4" fill="#090D16" />
            <circle cx="62" cy="25" r="1.4" fill="#090D16" />
          </>
        )}
        {char.hairStyle === 'boo' && (char.id === 'super_boo' || char.id === 'kid_boo') && (
          <path d="M42 23 Q50 18 59 23" fill="none" stroke="#090D16" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" />
        )}
        {char.hairStyle === 'piccolo' && (
          <>
            {/* Iconic Namekian Wrapped White & Purple Turban + Curved Antennae */}
            <path
              d="M27 33 C25 14, 75 14, 73 33 L68 35 Q50 30 32 35 Z"
              fill="#F8FAFC"
              stroke="#090D16"
              strokeWidth="2.1"
            />
            <path d="M29 29 Q50 24 71 29 L70 33 Q50 28 30 33 Z" fill="#6D28D9" stroke="#090D16" strokeWidth="1.4" />
            <path d="M35 21 Q50 18 65 21" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
            <path d="M42 29 Q39 18 33 12" fill="none" stroke="#4ADE80" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M58 29 Q61 18 67 12" fill="none" stroke="#4ADE80" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M42 29 Q39 18 33 12" fill="none" stroke="#090D16" strokeWidth="1.1" strokeLinecap="round" />
            <path d="M58 29 Q61 18 67 12" fill="none" stroke="#090D16" strokeWidth="1.1" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'kaioh' && (
          <>
            <path
              d="M36 28 Q35 16 44 10 L50 3 L56 10 Q65 16 64 28 Q56 24 50 26 Q44 24 36 28 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M46 14 L50 8 L54 14" fill="none" stroke="#CBD5E1" strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'kibito' && (
          <>
            <path
              d="M27 39 C26 16, 74 16, 73 39 L66 29 L57 34 L50 23 L43 34 L34 29 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M35 22 Q50 17 65 22" fill="none" stroke="#CBD5E1" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {transformation === 'oozaru' && isFelipe && (
          <path d="M32 32 L24 14 L38 23 L50 10 L62 23 L76 14 L68 32" fill="none" stroke="#D97706" strokeWidth="2.4" />
        )}
        {char.hairStyle === 'babidi' && (
          <path d="M36 27 Q50 22 64 27" fill="none" stroke="#92400E" strokeOpacity="0.45" strokeWidth="1.6" />
        )}
        {char.hairStyle === 'bandit' && (
          <path d="M30 35 L44 13 L56 13 L70 35 L60 31 L40 31 Z" fill={hairColor} stroke="#090D16" strokeWidth="2" />
        )}
        {char.hairStyle === 'glorio' && (
          <>
            <path
              d="M28 38 L22 18 L37 21 L49 9 L62 21 L78 18 L72 38 L66 30 L58 37 L53 26 L49 38 L44 26 L36 33 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M36 22 Q50 18 64 22" fill="none" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'panzy' && (
          <>
            <path
              d="M28 41 C27 18, 73 18, 72 41 L66 32 L57 35 L50 28 L43 35 L34 32 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
            />
            <circle cx="40" cy="24.5" r="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.8" />
            <circle cx="60" cy="24.5" r="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.8" />
            <line x1="45" y1="24.5" x2="55" y2="24.5" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="38.5" cy="23" r="1.4" fill="#38BDF8" fillOpacity="0.65" />
            <circle cx="58.5" cy="23" r="1.4" fill="#38BDF8" fillOpacity="0.65" />
          </>
        )}
        {char.hairStyle === 'gomah' && (
          <path
            d="M27 36 L21 15 L36 22 L44 9 L50 17 L56 9 L64 22 L79 15 L73 36 L63 27 L50 22 L37 27 Z"
            fill={hairColor}
            stroke="#090D16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        )}
        {char.hairStyle === 'tamagami' && (
          <path
            d="M27 37 L33 11 L50 6 L67 11 L73 37 L62 30 L38 30 Z"
            fill={hairColor}
            stroke="#090D16"
            strokeWidth="2.2"
          />
        )}
        {char.hairStyle === 'arinsu' && (
          <>
            <path
              d="M40 22 C37 8, 46 3, 50 3 C54 3, 63 8, 60 22 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
            />
            <path d="M43 13 Q50 10 57 13" fill="none" stroke="#93C5FD" strokeWidth="1.6" />
            <path
              d="M29 42 C29 19, 71 19, 71 42 L66 32 L57 27 L50 30 L43 27 L34 32 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
            />
          </>
        )}
        {char.hairStyle === 'majin_kuu' && (
          <path d="M46 23 L52 7 L56 14 L64 11 L53 24 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2" strokeLinejoin="round" />
        )}
        {char.hairStyle === 'soldado_demonio' && (
          <path d="M28 38 L24 17 L44 12 L56 12 L76 17 L72 38 L61 30 L39 30 Z" fill={hairColor} stroke="#090D16" strokeWidth="2" />
        )}
        {char.hairStyle === 'android18' && (
          <>
            <path
              d="M27 42 C27 16, 73 16, 73 42 L68 31 Q57 26 44 37 Q37 33 31 44 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M35 23 Q50 19 64 23" fill="none" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M27 40 L25 60 L33 55 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.6" />
            <path d="M73 40 L75 60 L67 55 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.6" />
          </>
        )}
        {char.hairStyle === 'bills' && (
          <>
            <ellipse cx="50" cy="40" rx="5.5" ry="2.2" fill="#E11D48" fillOpacity="0.35" />
            <path d="M38 25 Q50 21 62 25" fill="none" stroke="#090D16" strokeOpacity="0.45" strokeWidth="1.5" />
          </>
        )}
        {char.hairStyle === 'whis' && (
          <>
            <path
              d="M32 34 C29 19, 36 3, 50 2 C64 3, 71 19, 68 34 C60 28, 40 28, 32 34 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.2"
            />
            <path d="M40 16 Q50 10 60 16 M43 9 Q50 5 57 9" fill="none" stroke="#94A3B8" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M49 2 Q54 -1 52 5" fill="none" stroke="#090D16" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'freeza' && (
          <>
            <ellipse cx="50" cy="24" rx="14" ry="8" fill="#7E22CE" stroke="#090D16" strokeWidth="2" />
            <ellipse cx="47" cy="21" rx="5" ry="2.2" fill="#C084FC" fillOpacity="0.5" />
            <path d="M36 47 L39 55 M64 47 L61 55" stroke="#7E22CE" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'soldado_freeza' && (
          <path d="M28 37 L25 18 L50 11 L75 18 L72 37 L61 30 L39 30 Z" fill={hairColor} stroke="#090D16" strokeWidth="2" />
        )}
        {char.hairStyle === 'degesu' && (
          <>
            <path
              d="M30 37 Q30 17 42 10 L50 4 L58 10 Q70 17 70 37 L61 28 L50 25 L39 28 Z"
              fill={hairColor}
              stroke="#090D16"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M44 15 L50 9 L56 15" fill="none" stroke="#CBD5E1" strokeWidth="1.4" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'majin_duu' && (
          <>
            <path d="M46 23 Q58 5 70 15 Q57 21 51 24 Z" fill={char.skinColor} stroke="#090D16" strokeWidth="2" />
            <ellipse cx="50" cy="65" rx="18" ry="4.5" fill="#FACC15" stroke="#090D16" strokeWidth="1.6" />
          </>
        )}
        {char.hairStyle === 'neva' && (
          <>
            <path d="M42 23 Q37 15 33 13" fill="none" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M58 23 Q63 15 67 13" fill="none" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
          </>
        )}
        {char.hairStyle === 'sorbet' && (
          <>
            <path d="M35 28 Q50 22 65 28" fill="none" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M45 61 L55 61 L50 67 Z" fill="#1E293B" stroke="#090D16" strokeWidth="1.1" />
          </>
        )}
        {(char.hairStyle === 'tagoma' || char.hairStyle === 'ginyu') && (
          <>
            <path d="M37 25 Q29 19 25 10 Q36 16 43 22 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.9" />
            <path d="M63 25 Q71 19 75 10 Q64 16 57 22 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.9" />
            <path d="M39 24 Q50 19 61 24" fill="none" stroke="#090D16" strokeOpacity="0.45" strokeWidth="1.5" />
          </>
        )}
        {char.hairStyle === 'sr_kaioh' && (
          <>
            <path d="M29 33 Q50 21 71 33 L71 36 L29 36 Z" fill="#1E293B" stroke="#090D16" strokeWidth="1.8" />
            <path d="M29 35 L71 35" stroke="#DC2626" strokeWidth="2.2" />
            <path d="M42 24 Q39 16 35 11" fill="none" stroke="#60A5FA" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M58 24 Q61 16 65 11" fill="none" stroke="#60A5FA" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="35" cy="11" r="2.2" fill="#93C5FD" stroke="#090D16" strokeWidth="1.2" />
            <circle cx="65" cy="11" r="2.2" fill="#93C5FD" stroke="#090D16" strokeWidth="1.2" />
          </>
        )}
        {char.hairStyle === 'shenlong' && (
          <>
            <path d="M38 24 L29 9 L35 16 L24 12 M62 24 L71 9 L65 16 L76 12" fill="none" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M34 55 Q23 61 19 68 M66 55 Q77 61 81 68" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
};
