import {
  CharacterRosterDef,
  DisguiseId,
  ExpressionId,
  FelipeCustomization,
  FighterState,
  TransformationId,
  TransformationMasteryLevel,
} from '../types/game';
import { TRANSFORMATIONS } from '../combat/transformations';

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clampByte(((num >> 16) & 255) + amount);
  const g = clampByte(((num >> 8) & 255) + amount);
  const b = clampByte((num & 255) + amount);
  return `rgb(${r}, ${g}, ${b})`;
}

export interface DrawFighterParams {
  ctx: CanvasRenderingContext2D;
  char: CharacterRosterDef;
  x: number;
  y: number;
  facing: 1 | -1;
  state: FighterState;
  stateTimer: number;
  transformation: TransformationId;
  isFlying: boolean;
  isChargingKi: boolean;
  isBlocking: boolean;
  expression?: ExpressionId;
  customization?: FelipeCustomization;
  scale?: number;
  time: number;
  heavyChargeRatio?: number;
  isInvulnerable?: boolean;
  lightDirX?: number;
  hideGroundShadow?: boolean;
  fusionPoseDir?: 'up' | 'down' | 'left' | 'right' | 'merge';
  fusionFormVariant?: 'perfect' | 'fat' | 'thin';
  masteryLevel?: TransformationMasteryLevel;
  disguiseId?: DisguiseId;
}

export function drawAfterimage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  color: string,
  alpha: number,
  isFlying: boolean
): void {
  ctx.save();
  ctx.translate(x, y + (isFlying ? -14 : 0));
  ctx.scale(facing, 1);
  ctx.rotate(0.2);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.max(0, Math.min(0.62, alpha));
  ctx.fillStyle = color;

  // Stylized anime silhouette burst
  ctx.beginPath();
  ctx.arc(0, -37, 12, 0, Math.PI * 2);
  ctx.roundRect(-11, -22, 22, 32, 6);
  ctx.roundRect(-9, 8, 8, 16, 3);
  ctx.roundRect(2, 8, 8, 16, 3);
  ctx.fill();

  // Horizontal vanish / dash speed streaks
  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-34, -34);
  ctx.lineTo(14, -34);
  ctx.moveTo(-40, -10);
  ctx.lineTo(16, -10);
  ctx.moveTo(-28, 12);
  ctx.lineTo(12, 12);
  ctx.stroke();
  ctx.restore();
}

export function drawAnimeFighter({
  ctx,
  char,
  x,
  y,
  facing,
  state,
  stateTimer,
  transformation,
  isFlying,
  isChargingKi,
  isBlocking,
  expression = 'confiante',
  customization,
  scale = 1,
  time,
  heavyChargeRatio = 0,
  isInvulnerable = false,
  lightDirX = 0.65,
  hideGroundShadow = false,
  fusionPoseDir,
  fusionFormVariant,
  masteryLevel = 1,
  disguiseId = 'none',
}: DrawFighterParams): void {
  const tr = TRANSFORMATIONS[transformation];
  const isFelipe = char.id === 'felipe';
  const activeDisguise: DisguiseId =
    disguiseId && disguiseId !== 'none' && transformation === 'base' ? disguiseId : 'none';

  const primaryColor = fusionFormVariant
    ? '#0F172A'
    : activeDisguise === 'disfarce_soldado_majin'
    ? '#1E293B'
    : activeDisguise === 'uniforme_escola_discreto'
    ? '#1E3A8A'
    : activeDisguise === 'manto_sombra'
    ? '#090D16'
    : isFelipe && customization
    ? customization.primaryColor
    : char.outfitPrimary;
  const accentColor = fusionFormVariant
    ? '#FACC15'
    : activeDisguise === 'disfarce_soldado_majin'
    ? '#E2E8F0'
    : activeDisguise === 'uniforme_escola_discreto'
    ? '#F8FAFC'
    : activeDisguise === 'manto_sombra'
    ? '#38BDF8'
    : isFelipe && customization
    ? customization.accentColor
    : char.outfitSecondary;
  const hairColor =
    char.isSaiyan && transformation !== 'base'
      ? tr.hairColor
      : isFelipe && customization?.hairTint
      ? customization.hairTint
      : char.hairColor;
  const eyeColor =
    char.isSaiyan && transformation !== 'base'
      ? tr.eyeColor
      : char.id === 'dabura'
      ? '#FACC15'
      : char.id === 'videl' || char.id === 'bulma' || char.id === 'erasa' || char.id === 'trunks'
      ? '#1D4ED8'
      : char.id === 'rokan'
      ? '#9A3412'
      : '#0F172A';
  const auraColor =
    transformation !== 'base'
      ? tr.auraColor
      : fusionFormVariant === 'perfect'
      ? '#38BDF8'
      : isFelipe && customization
      ? customization.kiEffectColor
      : char.auraColor;
  const auraStyle = isFelipe && customization?.auraStyle ? customization.auraStyle : 'chama';
  const litSign = lightDirX >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(x, y);

  const floatOffset = isFlying ? -15 - Math.sin(time * 5.2) * 4.5 : 0;
  if (!hideGroundShadow) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 26, (isFlying ? 19 : 27) * scale, 8.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(0, floatOffset);
  ctx.scale(facing * scale, scale);

  if (fusionFormVariant === 'thin') {
    ctx.scale(0.84, 1.12);
  } else if (fusionFormVariant === 'fat') {
    ctx.scale(1.18, 0.96);
  }

  // Invulnerability frame phase shimmer & dash/vanish kinetic warp
  if (isInvulnerable && state !== 'unconscious') {
    const flicker = 0.64 + 0.28 * Math.abs(Math.sin(time * 36));
    ctx.globalAlpha = flicker;
  }

  // Dynamic pose tilt & speed distortion
  if (fusionPoseDir === 'left') {
    ctx.rotate(-0.24);
  } else if (fusionPoseDir === 'right' || fusionPoseDir === 'merge') {
    ctx.rotate(0.24);
  } else if (fusionPoseDir === 'up') {
    ctx.translate(0, -6);
  } else if (fusionPoseDir === 'down') {
    ctx.translate(0, 5);
    ctx.scale(1.06, 0.92);
  } else if (state === 'dash') {
    const t = Math.min(1, stateTimer / 0.17);
    const stretch = 1.18 - t * 0.12;
    ctx.rotate(0.28);
    ctx.scale(stretch, 2 - stretch);
  } else if (state === 'vanish') {
    const t = Math.min(1, stateTimer / 0.15);
    const warpX = 0.68 + t * 0.32;
    const warpY = 1.24 - t * 0.24;
    ctx.rotate(0.18 * (1 - t));
    ctx.scale(warpX, warpY);
  } else if ((isFlying && state === 'run') || state === 'attack3' || state === 'heavySmash') {
    ctx.rotate(0.22);
  } else if (state === 'launcher') {
    ctx.rotate(-0.14);
  } else if (state === 'heavyCharge') {
    ctx.rotate(-0.18);
  } else if (state === 'transform') {
    const tremorX = Math.sin(time * 54) * 1.6;
    const tremorY = Math.cos(time * 46) * 1.1;
    const archScale = 1.03 + Math.sin(time * 24) * 0.035;
    ctx.translate(tremorX, 2 + tremorY);
    ctx.rotate(-0.08);
    ctx.scale(archScale, 2 - archScale * 0.96);
  } else if (state === 'hitstun' || state === 'knockdown') {
    ctx.rotate(-0.26);
  } else if (state === 'unconscious') {
    ctx.translate(0, 20);
    ctx.rotate(-Math.PI / 2);
  }

  // Sonic dash wake lines & teleport arrival flare behind fighter
  if (state === 'dash') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(-14, -44);
    ctx.lineTo(-58, -44);
    ctx.moveTo(-12, -16);
    ctx.lineTo(-70, -16);
    ctx.moveTo(-14, 12);
    ctx.lineTo(-54, 12);
    ctx.stroke();

    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(4, -14, 34, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  } else if (state === 'vanish') {
    const t = Math.min(1, stateTimer / 0.15);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -18, 12 + t * 34, 48 * (1 - t * 0.4), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-36 * (1 - t), -18);
    ctx.lineTo(36 * (1 - t), -18);
    ctx.moveTo(0, -56 * (1 - t) - 18);
    ctx.lineTo(0, 56 * (1 - t) - 18);
    ctx.stroke();
    ctx.restore();
  }

  // Back anime aura layer when transformed, charging Ki, transforming, or smashing
  const showAura =
    state !== 'unconscious' &&
    (transformation !== 'base' || isChargingKi || state === 'transform' || state === 'heavySmash');
  if (showAura) {
    drawAura(
      ctx,
      transformation,
      auraColor,
      tr.auraInnerColor,
      tr.hasLightning || auraStyle === 'eletrica',
      isChargingKi || state === 'transform' || state === 'heavySmash',
      auraStyle,
      time,
      masteryLevel
    );
  }

  // Sword on back for Felipe if equipped
  if (isFelipe && customization?.accessory === 'espada_costas') {
    ctx.save();
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(14, -46);
    ctx.stroke();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(8, -44);
    ctx.lineTo(16, -37);
    ctx.stroke();
    ctx.restore();
  }

  // Turtle shell on Master Kame's back
  if (char.id === 'kame') {
    ctx.save();
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-11, -7, 8.5, 14.5, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-11, -7, 5, 10, 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Short cape accessory for Felipe or Piccolo/Dabura/MrSatan/Babidi with cel-shaded folds
  const hasCape =
    char.id === 'piccolo' ||
    char.id === 'dabura' ||
    char.id === 'mrsatan' ||
    char.id === 'babidi' ||
    char.id === 'gomah' ||
    char.id === 'arinsu' ||
    char.id === 'majin_kuu' ||
    char.id === 'whis' ||
    (isFelipe && (customization?.accessory === 'capa_curta' || customization?.outfitStyle === 'manto_mestre'));

  if (hasCape) {
    const capeBase =
      char.id === 'dabura' || char.id === 'mrsatan' || char.id === 'whis'
        ? '#991B1B'
        : char.id === 'babidi' || char.id === 'gomah'
        ? '#312E81'
        : char.id === 'arinsu'
        ? '#4C1D95'
        : char.id === 'majin_kuu'
        ? '#FACC15'
        : char.id === 'piccolo' || (isFelipe && customization?.outfitStyle === 'manto_mestre')
        ? '#F8FAFC'
        : accentColor;
    ctx.fillStyle = capeBase;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.quadraticCurveTo(-33 - Math.sin(time * 7.5) * 6, 4, -26, 22);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    // Crisp cel shadow fold inside cape
    ctx.fillStyle = shadeHex(capeBase, -42);
    ctx.beginPath();
    ctx.moveTo(-14, -18);
    ctx.quadraticCurveTo(-28 - Math.sin(time * 7.5) * 5, 5, -24, 21);
    ctx.lineTo(-14, 17);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.quadraticCurveTo(-33 - Math.sin(time * 7.5) * 6, 4, -26, 22);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.stroke();
  }

  // Saiyan or Beerus/Frieza tail
  if ((isFelipe && customization?.tailVisible) || char.hasTail) {
    const tailOuter = char.id === 'bills' ? '#A855F7' : char.id === 'freeza' ? '#FACC15' : '#4A2B18';
    const tailInner = char.id === 'bills' ? '#C084FC' : char.id === 'freeza' ? '#FEF08A' : '#7C4D2B';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.bezierCurveTo(-29, 12, -36, -9, -22, -17 + Math.sin(time * 5) * 4);
    ctx.stroke();
    ctx.strokeStyle = tailOuter;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = tailInner;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Walk / Run cycle
  const isMoving = state === 'walk' || state === 'run';
  const swing = isMoving ? Math.sin(time * (state === 'run' ? 16 : 9.5)) : 0;

  // Back leg
  drawLeg(
    ctx,
    -6 - swing * 7,
    10,
    state === 'attack2' || state === 'launcher' ? -0.45 : swing * 0.38,
    primaryColor,
    accentColor,
    litSign
  );

  // Front leg (Kick / Launcher animation)
  if (state === 'attack2' || state === 'launcher') {
    ctx.save();
    ctx.translate(6, 7);
    ctx.rotate(state === 'launcher' ? -1.65 : -1.28);
    drawLeg(ctx, 0, 0, 0, primaryColor, accentColor, litSign);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(4, 4, 18, -0.5, 0.9);
    ctx.stroke();
    ctx.restore();
  } else {
    drawLeg(ctx, 6 + swing * 7, 10, -swing * 0.38, primaryColor, accentColor, litSign);
  }

  // Sculpted Athletic Torso with anime 2-tone cel shading & rim highlights
  const isBulky = char.id === 'boo' || char.id === 'spopovich';
  const shoulderW =
    fusionFormVariant === 'fat'
      ? 21.5
      : fusionFormVariant === 'thin'
      ? 9.6
      : isBulky
      ? 17.2
      : 14.8;
  const waistW =
    fusionFormVariant === 'fat'
      ? 23.5
      : fusionFormVariant === 'thin'
      ? 6.8
      : isBulky
      ? 15.2
      : 9.8;
  const skinLight = shadeHex(char.skinColor, 24);
  const skinShadow = shadeHex(char.skinColor, -36);
  const outfitLight = shadeHex(primaryColor, 28);
  const outfitShadow = shadeHex(primaryColor, -42);

  // Base torso fill
  ctx.fillStyle = primaryColor;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, -21);
  ctx.quadraticCurveTo(0, -25, shoulderW, -21);
  ctx.quadraticCurveTo(shoulderW + 1, -10, waistW + 1, 2);
  ctx.lineTo(waistW, 11);
  ctx.quadraticCurveTo(0, 13, -waistW, 11);
  ctx.lineTo(-waistW - 1, 2);
  ctx.quadraticCurveTo(-shoulderW - 1, -10, -shoulderW, -21);
  ctx.closePath();
  ctx.fill();

  // Crisp anime cel-shaded shadow band opposite global light source
  ctx.save();
  ctx.clip();
  ctx.fillStyle = outfitShadow;
  ctx.beginPath();
  if (litSign >= 0) {
    ctx.moveTo(-shoulderW - 2, -26);
    ctx.lineTo(-2, -25);
    ctx.quadraticCurveTo(-5, -8, -1, 14);
    ctx.lineTo(-waistW - 4, 14);
  } else {
    ctx.moveTo(shoulderW + 2, -26);
    ctx.lineTo(2, -25);
    ctx.quadraticCurveTo(5, -8, 1, 14);
    ctx.lineTo(waistW + 4, 14);
  }
  ctx.closePath();
  ctx.fill();

  // Sharp DBZ sunlit cel highlight rim on side facing global light
  ctx.fillStyle = outfitLight;
  ctx.beginPath();
  if (litSign >= 0) {
    ctx.moveTo(shoulderW + 1, -22);
    ctx.lineTo(shoulderW - 4.5, -21);
    ctx.quadraticCurveTo(shoulderW - 3.5, -9, waistW - 3, 12);
    ctx.lineTo(waistW + 2, 12);
  } else {
    ctx.moveTo(-shoulderW - 1, -22);
    ctx.lineTo(-shoulderW + 4.5, -21);
    ctx.quadraticCurveTo(-shoulderW + 3.5, -9, -waistW + 3, 12);
    ctx.lineTo(-waistW - 2, 12);
  }
  ctx.closePath();
  ctx.fill();

  // Angular DBZ gi/cloth crease triangles near waist & pectorals
  ctx.fillStyle = 'rgba(9, 13, 22, 0.28)';
  ctx.beginPath();
  ctx.moveTo(-shoulderW * 0.68, -11);
  ctx.lineTo(-1, -8);
  ctx.lineTo(-shoulderW * 0.48, -13.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1.5, -13);
  ctx.lineTo(shoulderW * 0.68, -11);
  ctx.lineTo(6, -8.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 3);
  ctx.lineTo(2, -1);
  ctx.lineTo(-2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle aura rim lighting along silhouette edge when transformed or charging Ki
  if (transformation !== 'base' || isChargingKi) {
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(shoulderW - 1, -19);
    ctx.quadraticCurveTo(shoulderW, -8, waistW, 8);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Crisp anime ink outline around torso
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, -21);
  ctx.quadraticCurveTo(0, -25, shoulderW, -21);
  ctx.quadraticCurveTo(shoulderW + 1, -10, waistW + 1, 2);
  ctx.lineTo(waistW, 11);
  ctx.quadraticCurveTo(0, 13, -waistW, 11);
  ctx.lineTo(-waistW - 1, 2);
  ctx.quadraticCurveTo(-shoulderW - 1, -10, -shoulderW, -21);
  ctx.closePath();
  ctx.stroke();

  // Outfit details & belt sash
  if (activeDisguise === 'disfarce_soldado_majin') {
    // Majin soldier pauldrons, chestplate & emblem
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-18, -24, 10, 7, 2);
    ctx.roundRect(8, -24, 10, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(-13, -22);
    ctx.lineTo(13, -22);
    ctx.lineTo(10, -4);
    ctx.lineTo(-10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EF4444';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M', 0, -10);
  } else if (activeDisguise === 'uniforme_escola_discreto') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-6, -23);
    ctx.lineTo(0, -8);
    ctx.lineTo(6, -23);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-1.8, -20, 3.6, 14);
  } else if (activeDisguise === 'manto_sombra') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-15, -23);
    ctx.lineTo(15, -23);
    ctx.lineTo(17, 10);
    ctx.lineTo(-17, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isFelipe) {
    const outfitStyle = customization?.outfitStyle ?? 'armadura_leve';
    if (outfitStyle === 'armadura_leve' || outfitStyle === 'armadura_real') {
      if (outfitStyle === 'armadura_real') {
        // Full Saiyan shoulder pauldrons
        ctx.fillStyle = accentColor;
        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-18, -24);
        ctx.lineTo(-9, -23);
        ctx.lineTo(-11, -17);
        ctx.lineTo(-20, -19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(18, -24);
        ctx.lineTo(9, -23);
        ctx.lineTo(11, -17);
        ctx.lineTo(20, -19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(14, -22);
      ctx.lineTo(11, outfitStyle === 'armadura_real' ? -2 : -11);
      ctx.lineTo(-11, outfitStyle === 'armadura_real' ? -2 : -11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shadeHex(accentColor, -34);
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(-1, -22);
      ctx.lineTo(-2, outfitStyle === 'armadura_real' ? -2 : -11);
      ctx.lineTo(-11, outfitStyle === 'armadura_real' ? -2 : -11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(14, -22);
      ctx.lineTo(11, outfitStyle === 'armadura_real' ? -2 : -11);
      ctx.lineTo(-11, outfitStyle === 'armadura_real' ? -2 : -11);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.roundRect(2, -19.5, 8.5, 2.8, 1.4);
      ctx.fill();
    } else if (outfitStyle === 'gi_saiyajin' || outfitStyle === 'manto_mestre') {
      ctx.fillStyle = char.skinColor;
      ctx.beginPath();
      ctx.moveTo(-6, -23);
      ctx.lineTo(0, -10.5);
      ctx.lineTo(6, -23);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-3.5, -19.5);
      ctx.lineTo(0, -17.5);
      ctx.lineTo(3.5, -19.5);
      ctx.stroke();
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-7, -23);
      ctx.lineTo(0, -10);
      ctx.lineTo(7, -23);
      ctx.stroke();
      if (outfitStyle === 'manto_mestre') {
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-16, -24, 9, 6);
        ctx.strokeRect(-16, -24, 9, 6);
        ctx.fillRect(7, -24, 9, 6);
        ctx.strokeRect(7, -24, 9, 6);
      }
    } else if (outfitStyle === 'escola_estrela') {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-7, -23);
      ctx.lineTo(0, -8);
      ctx.lineTo(7, -23);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.fillRect(-2, -20, 4, 15);
    } else {
      ctx.fillStyle = accentColor;
      ctx.fillRect(-3.5, -22, 7, 31);
    }
  } else if (char.id === 'chichi') {
    // Traditional high-collar qipao tunic
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-6, -25, 12, 6);
    ctx.strokeRect(-6, -25, 12, 6);
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.moveTo(-11, 7);
    ctx.lineTo(11, 7);
    ctx.lineTo(14, 17);
    ctx.lineTo(-14, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.id === 'bulma') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-4, -22, 8, 28);
  }

  // Metamoran Fusion Vest when fused!
  if (fusionFormVariant) {
    // Open chest skin gap inside Metamoran vest
    ctx.fillStyle = char.skinColor;
    ctx.beginPath();
    ctx.moveTo(-4.8, -23);
    ctx.lineTo(4.8, -23);
    ctx.lineTo(3.8, 3);
    ctx.lineTo(-3.8, 3);
    ctx.closePath();
    ctx.fill();

    // Puffy golden Metamoran vest shoulder pads & trim
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-shoulderW - 2, -24, 10, 8, 3);
    ctx.roundRect(shoulderW - 8, -24, 10, 8, 3);
    ctx.fill();
    ctx.stroke();

    // Cyan / white Metamoran waist sash
    ctx.fillStyle = fusionFormVariant === 'perfect' ? '#38BDF8' : '#CBD5E1';
    ctx.fillRect(-waistW - 1, 2.5, (waistW + 1) * 2, 6);
  }

  // Tied martial arts belt / waist sash with cel highlight
  ctx.fillStyle = fusionFormVariant === 'perfect' ? '#38BDF8' : accentColor;
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.roundRect(-waistW - 0.5, 3, (waistW + 0.5) * 2, 5.5, 2);
  ctx.fill();
  ctx.fillStyle = shadeHex(accentColor, -34);
  ctx.fillRect(-waistW, 3.5, waistW * 0.75, 4.5);
  ctx.stroke();
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(2, 8);
  ctx.lineTo(7.5, 15.5);
  ctx.lineTo(3, 15.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Back arm
  drawArm(
    ctx,
    -shoulderW + 2,
    -18,
    -swing * 0.4,
    char.skinColor,
    accentColor,
    litSign,
    isFelipe ? customization?.accessory : undefined
  );

  // Muscular Neck with sharp under-chin anime cast shadow & sternocleidomastoid lines
  ctx.fillStyle = char.skinColor;
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-4.8, -29);
  ctx.lineTo(4.8, -29);
  ctx.lineTo(5.8, -21);
  ctx.lineTo(-5.8, -21);
  ctx.closePath();
  ctx.fill();
  // Crisp triangle under-chin shadow
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.moveTo(-4.8, -29);
  ctx.lineTo(4.8, -29);
  ctx.lineTo(2, -23.5);
  ctx.lineTo(-5.2, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Volumetric Back Hair Layer (SSJ3 mane, mullets, rear pigtails, rear Goku/Felipe spikes, Whis neck halo)
  drawAnimeBackHair(ctx, char, hairColor, transformation, time);

  // Sculpted Anime Head with angular DBZ jaw, cel-shaded planes & ear
  const headR = char.id === 'boo' ? 14 : 12.6;
  ctx.fillStyle = char.skinColor;
  ctx.beginPath();
  if (char.id === 'boo') {
    ctx.arc(0, -37, headR, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-11.5, -40);
    ctx.bezierCurveTo(-12.5, -51, 10.5, -52, 12.2, -39);
    ctx.lineTo(12.4, -32.5);
    ctx.quadraticCurveTo(9.5, -25.6, 3.2, -24.1);
    ctx.quadraticCurveTo(-5.5, -25.1, -10.5, -31.8);
    ctx.closePath();
  }
  ctx.fill();

  // Directional cel-shadow plane & sunlit face highlight
  ctx.save();
  ctx.clip();
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  if (litSign >= 0) {
    ctx.moveTo(-13, -52);
    ctx.lineTo(-3.5, -52);
    ctx.quadraticCurveTo(-5.5, -34, 2, -24);
    ctx.lineTo(-13, -24);
  } else {
    ctx.moveTo(13, -52);
    ctx.lineTo(4.5, -52);
    ctx.quadraticCurveTo(5.5, -34, 2, -24);
    ctx.lineTo(13, -24);
  }
  ctx.closePath();
  ctx.fill();

  // Crisp cheek rim highlight on sunward side
  ctx.fillStyle = skinLight;
  ctx.beginPath();
  ctx.ellipse(litSign >= 0 ? 8.5 : -7.5, -34, 2.2, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp anime head outline
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  if (char.id === 'boo') {
    ctx.arc(0, -37, headR, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-11.5, -40);
    ctx.bezierCurveTo(-12.5, -51, 10.5, -52, 12.2, -39);
    ctx.lineTo(12.4, -32.5);
    ctx.quadraticCurveTo(9.5, -25.6, 3.2, -24.1);
    ctx.quadraticCurveTo(-5.5, -25.1, -10.5, -31.8);
    ctx.closePath();
  }
  ctx.stroke();

  // Sculpted Ear (cat-god for Bills, pointed for Piccolo, Dabura, Babidi, Kaioh and Demon Realm characters)
  if (char.id === 'bills') {
    ctx.fillStyle = litSign >= 0 ? skinShadow : char.skinColor;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-7, -44);
    ctx.lineTo(-14, -67);
    ctx.lineTo(-1, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, -47);
    ctx.lineTo(13, -67);
    ctx.lineTo(10, -43);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (
    char.id === 'piccolo' ||
    char.id === 'dabura' ||
    char.id === 'babidi' ||
    char.id === 'kaioh' ||
    char.id === 'glorio' ||
    char.id === 'panzy' ||
    char.id === 'gomah' ||
    char.id === 'arinsu' ||
    char.id === 'soldado_demonio'
  ) {
    ctx.fillStyle = litSign >= 0 ? skinShadow : char.skinColor;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, -37);
    ctx.lineTo(-16, -45);
    ctx.lineTo(-8, -31);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = litSign >= 0 ? skinShadow : char.skinColor;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-8.8, -35.5, 2.9, 4.3, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-8.6, -35.5, 1.1, 0.2, Math.PI * 1.4);
    ctx.stroke();
  }

  // Facial features & expression tailored per character
  drawFaceExpression(
    ctx,
    char,
    eyeColor,
    expression,
    state,
    skinShadow,
    isFelipe ? customization?.scarStyle : undefined
  );

  // Volumetric DBZ Hair & Accessories
  drawAnimeHair(
    ctx,
    char,
    hairColor,
    isFelipe ? customization?.accessory : undefined,
    transformation,
    litSign,
    accentColor
  );

  // Disguise headwear / visor / stealth mask overlay
  if (activeDisguise === 'disfarce_soldado_majin') {
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-2, -41.5, 14.5, 6.2, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (activeDisguise === 'manto_sombra') {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -39, 13.5, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Front arm (Fusion Dance, Punches, Heavy Charge, Heavy Smash, Ki blasts, Guard)
  ctx.save();
  ctx.translate(shoulderW - 2.5, -18);
  if (fusionPoseDir === 'up') {
    ctx.rotate(-2.45);
    ctx.translate(0, -3);
  } else if (fusionPoseDir === 'down') {
    ctx.rotate(0.55);
  } else if (fusionPoseDir === 'left') {
    ctx.rotate(-1.85);
  } else if (fusionPoseDir === 'right' || fusionPoseDir === 'merge') {
    ctx.rotate(-1.55);
    ctx.translate(2, -2);
  } else if (state === 'attack1' || state === 'attack3' || state === 'airAttack' || state === 'heavySmash') {
    const punchExtend = Math.min(1, stateTimer * 10);
    ctx.rotate(state === 'heavySmash' ? -1.58 : -1.45);
    ctx.translate(0, -punchExtend * (state === 'heavySmash' ? 10 : 6));
  } else if (state === 'heavyCharge') {
    ctx.rotate(0.85);
    ctx.translate(-3, 2);
  } else if (state === 'kiBlast' || state === 'special') {
    ctx.rotate(-1.55);
  } else if (isBlocking || state === 'block') {
    ctx.rotate(-0.95);
    ctx.translate(4, -4);
  } else if (state === 'dash' || state === 'vanish') {
    ctx.rotate(0.65);
  } else if (state === 'chargeKi') {
    ctx.rotate(0.45);
  } else if (state === 'transform') {
    ctx.rotate(-0.55 + Math.sin(time * 42) * 0.08);
    ctx.translate(2, -3);
  } else {
    ctx.rotate(swing * 0.4 + 0.15);
  }
  drawArm(
    ctx,
    0,
    0,
    0,
    char.skinColor,
    accentColor,
    litSign,
    isFelipe ? customization?.accessory : undefined
  );

  // Glowing fist energy orb while charging Heavy Smash
  if (state === 'heavyCharge') {
    const r = 7 + heavyChargeRatio * 11 + Math.sin(time * 24) * 2;
    ctx.fillStyle = auraColor;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(0, 17, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Foreground pulsing aura halo, rising wisps, levitating rocks & lightning
  if (showAura) {
    drawAuraForeground(
      ctx,
      transformation,
      auraColor,
      tr.auraInnerColor,
      tr.hasLightning || auraStyle === 'eletrica',
      isChargingKi || state === 'transform' || state === 'heavySmash',
      time,
      masteryLevel
    );
  }

  // Upward transformation Ki streaks while erupting
  if (state === 'transform') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < 5; s++) {
      const phase = (time * 3.8 + s * 0.21) % 1;
      const sx = Math.sin(s * 2.4 + time * 8) * 26;
      const sy = 18 - phase * 96;
      ctx.globalAlpha = (1 - phase) * 0.85;
      ctx.strokeStyle = s % 2 === 0 ? '#FFFFFF' : auraColor;
      ctx.lineWidth = s % 2 === 0 ? 2.6 : 3.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy + 18);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Invulnerability frame defensive phase ring
  if (isInvulnerable && state !== 'unconscious' && state !== 'block' && !isBlocking) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.48 + Math.sin(time * 28) * 0.22;
    ctx.beginPath();
    ctx.ellipse(0, -16, 26, 42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Guard energy shield
  if (isBlocking || state === 'block') {
    ctx.strokeStyle = '#38BDF8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(9, -14, 35, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.stroke();
    ctx.fill();

    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(9, -14, 29, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ly: number,
  rot: number,
  pantColor: string,
  bootColor: string,
  litSign: number
): void {
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(rot);

  // Base pant fill
  ctx.fillStyle = pantColor;
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(5.8, -2);
  ctx.quadraticCurveTo(6.6, 6, 4.4, 13);
  ctx.lineTo(-4.6, 13);
  ctx.quadraticCurveTo(-6.6, 6, -6, -2);
  ctx.closePath();
  ctx.fill();

  // Cel shadow & sunlit highlight edge on pants
  ctx.save();
  ctx.clip();
  ctx.fillStyle = shadeHex(pantColor, -38);
  ctx.fillRect(litSign >= 0 ? -7 : 0, -3, 7, 17);
  ctx.fillStyle = shadeHex(pantColor, 26);
  ctx.fillRect(litSign >= 0 ? 3.2 : -6.2, -3, 3, 17);
  ctx.restore();

  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-6, -2);
  ctx.lineTo(5.8, -2);
  ctx.quadraticCurveTo(6.6, 6, 4.4, 13);
  ctx.lineTo(-4.6, 13);
  ctx.quadraticCurveTo(-6.6, 6, -6, -2);
  ctx.closePath();
  ctx.stroke();

  // Angular DBZ knee cloth crease
  ctx.strokeStyle = 'rgba(9, 13, 22, 0.48)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-3.4, 5.2);
  ctx.lineTo(0.8, 7.2);
  ctx.lineTo(3.6, 5);
  ctx.stroke();

  // Sculpted Saiyan / martial-arts Boot with cel highlight & toe cap
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-4.8, 11);
  ctx.lineTo(4.6, 11);
  ctx.lineTo(5.5, 15.5);
  ctx.quadraticCurveTo(9, 16.5, 8.2, 19.5);
  ctx.lineTo(-5.2, 19.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#090D16';
  ctx.fillRect(-4.8, 11, 3.8, 8.2);
  ctx.stroke();

  // Colored boot cuff trim & specular anime glint
  ctx.fillStyle = bootColor;
  ctx.fillRect(-4.6, 11, 9.2, 3.2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(2, 16.2, 4.8, 1.6);
  ctx.restore();
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  rot: number,
  skinColor: string,
  accentColor: string,
  litSign: number,
  accessory?: string
): void {
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(rot);

  // Muscular deltoid + bicep + forearm taper with crisp cel-shading
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.moveTo(-4.5, -1);
  ctx.quadraticCurveTo(0, -3.5, 4.8, -1);
  ctx.quadraticCurveTo(5.5, 5, 4.1, 10);
  ctx.lineTo(3.6, 16.5);
  ctx.quadraticCurveTo(0, 18.8, -3.6, 16.5);
  ctx.lineTo(-4.1, 10);
  ctx.quadraticCurveTo(-5.2, 5, -4.5, -1);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = shadeHex(skinColor, -34);
  ctx.fillRect(litSign >= 0 ? -5.5 : 0.8, -4, 5, 23);
  ctx.fillStyle = shadeHex(skinColor, 22);
  ctx.fillRect(litSign >= 0 ? 2.2 : -4.8, -4, 2.5, 22);
  ctx.restore();

  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-4.5, -1);
  ctx.quadraticCurveTo(0, -3.5, 4.8, -1);
  ctx.quadraticCurveTo(5.5, 5, 4.1, 10);
  ctx.lineTo(3.6, 16.5);
  ctx.quadraticCurveTo(0, 18.8, -3.6, 16.5);
  ctx.lineTo(-4.1, 10);
  ctx.quadraticCurveTo(-5.2, 5, -4.5, -1);
  ctx.closePath();
  ctx.stroke();

  // Bicep muscle separation cut
  ctx.strokeStyle = 'rgba(9, 13, 22, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-1.5, 5);
  ctx.quadraticCurveTo(1, 7.6, 2.8, 5.8);
  ctx.stroke();

  // Wristband / Glove cuff
  const hasWristGuard = accessory === 'braceletes_dourados' || accessory === 'pesos_treino';
  const bandColor = accessory === 'pesos_treino' ? '#334155' : hasWristGuard ? accentColor : shadeHex(accentColor, -10);
  ctx.fillStyle = bandColor;
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-4.1, 10.5, 8.2, 4.2, 1.5);
  ctx.fill();
  ctx.stroke();

  // Clenched fist knuckle detail
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.roundRect(-3.6, 14.5, 7.2, 4.2, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFaceExpression(
  ctx: CanvasRenderingContext2D,
  char: CharacterRosterDef,
  eyeColor: string,
  expression: ExpressionId,
  state: FighterState,
  skinShadow: string,
  felipeScar?: 'nenhuma' | 'rosto' | 'sobrancelha'
): void {
  const isFeminine =
    char.id === 'chichi' ||
    char.id === 'videl' ||
    char.id === 'bulma' ||
    char.id === 'erasa' ||
    char.id === 'arinsu' ||
    char.id === 'android18';
  const isRoundEye =
    char.id === 'kuririn' ||
    char.id === 'goten' ||
    char.id === 'trunks' ||
    char.id === 'erasa' ||
    char.id === 'babidi' ||
    char.id === 'panzy' ||
    char.id === 'majin_kuu';
  const fierce =
    state === 'attack1' ||
    state === 'attack2' ||
    state === 'attack3' ||
    state === 'heavySmash' ||
    state === 'launcher' ||
    state === 'special' ||
    expression === 'determinado' ||
    expression === 'focado';
  const isHurt = state === 'hitstun' || expression === 'ferido';
  const isShocked = expression === 'surpreso';

  // Character-specific forehead marks
  if (char.id === 'kuririn') {
    ctx.fillStyle = '#7C2D12';
    for (let dy = -47.5; dy <= -43.5; dy += 2) {
      ctx.beginPath();
      ctx.arc(3.5, dy, 0.85, 0, Math.PI * 2);
      ctx.arc(7.2, dy, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (char.id === 'tenshinhan' || char.id === 'gomah') {
    ctx.fillStyle = char.id === 'gomah' ? '#FDE047' : '#FFFFFF';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(5.5, -44.8, 1.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = char.id === 'gomah' ? '#991B1B' : '#090D16';
    ctx.beginPath();
    ctx.arc(5.8, -44.8, 0.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (char.id === 'spopovich' || char.id === 'dabura') {
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2.5, -43.5);
    ctx.lineTo(4, -47);
    ctx.lineTo(5.8, -44.5);
    ctx.lineTo(7.5, -47);
    ctx.lineTo(9, -43.5);
    ctx.stroke();
  }

  // Eye socket shadow plane
  if (!isFeminine && char.id !== 'kame') {
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.moveTo(1.2, -41.5);
    ctx.lineTo(9.8, -39.5);
    ctx.lineTo(9.4, -37.2);
    ctx.lineTo(1.5, -37.8);
    ctx.closePath();
    ctx.fill();
  }

  // Eyes by character archetype
  if (char.id === 'kame') {
    // Classic red-framed sunglasses
    ctx.fillStyle = '#090D16';
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(1, -42.5, 9.8, 5.5, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2.5, -41.2);
    ctx.lineTo(5.5, -38.2);
    ctx.stroke();
  } else if (
    char.id === 'bandit' ||
    char.id === 'tamagami' ||
    char.id === 'soldado_demonio' ||
    char.id === 'soldado_freeza'
  ) {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.4;
    ctx.fillRect(1.5, -41.5, 9.5, 4.5);
    ctx.strokeRect(1.5, -41.5, 9.5, 4.5);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(6.5, -39.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (char.id === 'boo' && !isShocked) {
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(2, -39);
    ctx.quadraticCurveTo(6, -40.5, 9.5, -38.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = char.id === 'babidi' ? '#FEF08A' : '#FFFFFF';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    if (isRoundEye || isShocked) {
      ctx.ellipse(5.8, -39.2, 4.1, isShocked ? 3.5 : 3.0, 0, 0, Math.PI * 2);
    } else if (isFeminine) {
      ctx.ellipse(5.8, -39.1, 4.0, isHurt ? 2.0 : 2.7, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(1.5, -39.5);
      ctx.quadraticCurveTo(5.8, fierce ? -41.2 : -42.4, 9.6, -39.6);
      ctx.quadraticCurveTo(6.2, -36.8, 1.8, -37.2);
      ctx.closePath();
    }
    ctx.fill();
    if (isRoundEye || isFeminine || isShocked) ctx.stroke();

    if (isFeminine) {
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(1.6, -40.6);
      ctx.lineTo(3.2, -41.8);
      ctx.moveTo(9.8, -40.3);
      ctx.lineTo(11.1, -41.5);
      ctx.stroke();
    }

    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(6.5, -38.9, isShocked ? 1.5 : 1.95, isShocked ? 1.7 : 2.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.arc(6.8, -38.9, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5.7, -39.7, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyebrows
  if (char.id !== 'kame') {
    ctx.strokeStyle = char.id === 'trunks' ? '#6D28D9' : '#090D16';
    ctx.lineWidth = isFeminine ? 1.5 : 2.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (fierce) {
      ctx.moveTo(0.8, -42.6);
      ctx.lineTo(9.9, -39.8);
    } else if (isShocked) {
      ctx.moveTo(1.2, -44.2);
      ctx.quadraticCurveTo(5.5, -45.8, 9.6, -43.8);
    } else if (isHurt) {
      ctx.moveTo(1.2, -40.6);
      ctx.lineTo(9.4, -43);
    } else {
      ctx.moveTo(1.2, -42);
      ctx.quadraticCurveTo(5.5, -42.8, 9.6, -41.5);
    }
    ctx.stroke();
  }

  // Scars (Yamcha or customized Felipe)
  if (char.id === 'yamcha' || felipeScar === 'rosto') {
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2.5, -35);
    ctx.lineTo(6, -31.5);
    ctx.moveTo(5.8, -35);
    ctx.lineTo(2.7, -31.5);
    ctx.stroke();
  } else if (felipeScar === 'sobrancelha') {
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(7.5, -44);
    ctx.lineTo(6.2, -36);
    ctx.stroke();
  }

  // Nose (Kuririn has NO nose!)
  if (char.id !== 'kuririn') {
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.moveTo(8.4, -37.2);
    ctx.lineTo(10.7, -34.2);
    ctx.lineTo(7.4, -33.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = isFeminine ? 1.1 : 1.45;
    ctx.beginPath();
    ctx.moveTo(8.8, -37.2);
    ctx.lineTo(10.7, -34.2);
    ctx.lineTo(8.5, -33.5);
    ctx.stroke();
  }

  // Mustaches for Kame & Mr. Satan
  if (char.id === 'kame') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, -31);
    ctx.quadraticCurveTo(6, -33, 10.5, -30.5);
    ctx.lineTo(8.5, -28.5);
    ctx.lineTo(1, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.id === 'mrsatan') {
    ctx.fillStyle = char.hairColor;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, -31);
    ctx.quadraticCurveTo(6.5, -33.5, 11, -30.5);
    ctx.lineTo(9, -28.5);
    ctx.lineTo(1.5, -29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Expressive Mouth
  ctx.beginPath();
  if (state === 'hitstun' || state === 'special' || state === 'transform' || state === 'heavySmash' || isShocked) {
    ctx.fillStyle = '#7F1D1D';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.4;
    ctx.ellipse(5.5, -29.6, 3.2, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(3.6, -31.2, 3.8, 1.2);
  } else if (expression === 'alegre' || expression === 'confiante') {
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.75;
    ctx.moveTo(2.4, -29.8);
    ctx.quadraticCurveTo(6.2, -28.0, 9.2, -30.5);
    ctx.stroke();
  } else if (isHurt) {
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.75;
    ctx.moveTo(2.4, -29);
    ctx.quadraticCurveTo(5.8, -31.2, 8.8, -28.8);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.75;
    ctx.moveTo(2.6, -29.8);
    ctx.lineTo(8.6, -29.8);
    ctx.stroke();
  }

  if (char.id === 'dabura') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4.2, -25.8);
    ctx.lineTo(9.8, -25.8);
    ctx.lineTo(7, -19.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawAnimeBackHair(
  ctx: CanvasRenderingContext2D,
  char: CharacterRosterDef,
  hairColor: string,
  transformation: TransformationId,
  time: number
): void {
  const hairShadow = shadeHex(hairColor, -34);
  const isSsj3 = char.isSaiyan && transformation === 'ssj3';
  const wave = Math.sin(time * 6.5) * 1.4;

  ctx.save();
  ctx.fillStyle = hairShadow;
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.95;

  // Whis's cyan angel halo floats around his neck/shoulders
  if (char.id === 'whis') {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-1, -22, 16, 4.2, 0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Super Saiyan 3 cascading waist-length golden mane behind back
  if (isSsj3) {
    ctx.beginPath();
    ctx.moveTo(-6, -49);
    ctx.quadraticCurveTo(-24, -46, -28 + wave, -24);
    ctx.lineTo(-22 + wave, -16);
    ctx.lineTo(-27 + wave, -2);
    ctx.lineTo(-19 + wave, 4);
    ctx.lineTo(-23 + wave, 16);
    ctx.lineTo(-11, 10);
    ctx.quadraticCurveTo(-8, -14, -7, -33);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (char.hairStyle === 'yamcha') {
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(-18, -32);
    ctx.lineTo(-14, -27);
    ctx.lineTo(-20 + wave * 0.6, -15);
    ctx.lineTo(-12, -17);
    ctx.lineTo(-14 + wave * 0.5, -9);
    ctx.lineTo(-5, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'kibito') {
    ctx.beginPath();
    ctx.moveTo(-7, -46);
    ctx.quadraticCurveTo(-20, -34, -18 + wave * 0.5, -10);
    ctx.lineTo(-11, -13);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'videl') {
    // Far-side rear pigtail
    ctx.beginPath();
    ctx.ellipse(-15, -42, 4.5, 9.5, 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'goku' || char.hairStyle === 'goten') {
    ctx.beginPath();
    ctx.moveTo(-8, -46);
    ctx.quadraticCurveTo(-19, -49, -24, -42);
    ctx.lineTo(-14, -39);
    ctx.quadraticCurveTo(-22, -35, -21, -29);
    ctx.lineTo(-9, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'felipe' && char.id !== 'uub') {
    const boost = transformation === 'ssj2' || transformation === 'divino_cosmico' ? 4 : transformation === 'ssj' || transformation === 'ikari' ? 2.5 : 0;
    ctx.beginPath();
    ctx.moveTo(-8, -46);
    ctx.quadraticCurveTo(-18 - boost, -49 - boost * 0.3, -22 - boost, -42);
    ctx.lineTo(-13, -38);
    ctx.lineTo(-19 - boost * 0.6, -32);
    ctx.lineTo(-8, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'bulma' || char.hairStyle === 'android18' || char.hairStyle === 'panzy') {
    ctx.beginPath();
    ctx.moveTo(-8, -45);
    ctx.quadraticCurveTo(-16, -35, -13, -24);
    ctx.lineTo(-6, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (char.hairStyle === 'boo') {
    const isSlimBoo = char.id === 'super_boo' || char.id === 'kid_boo';
    ctx.fillStyle = shadeHex(char.skinColor, -24);
    ctx.beginPath();
    if (isSlimBoo) {
      ctx.moveTo(-2, -49);
      ctx.bezierCurveTo(-14, -67, -28, -56, -24 + wave * 0.7, -33);
      ctx.quadraticCurveTo(-18, -31, -15, -41);
      ctx.quadraticCurveTo(-15, -51, -2, -46);
    } else {
      ctx.moveTo(-3, -50);
      ctx.quadraticCurveTo(-13, -64, -21, -53);
      ctx.quadraticCurveTo(-12, -49, 2, -49);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawAnimeHair(
  ctx: CanvasRenderingContext2D,
  char: CharacterRosterDef,
  hairColor: string,
  accessory: string | undefined,
  transformation: TransformationId,
  litSign: number,
  accentColor: string
): void {
  const hairHighlight = shadeHex(hairColor, 48);
  const hairShadow = shadeHex(hairColor, -34);
  const isSaiyanBoosted = char.isSaiyan && transformation !== 'base';
  const isSpikedUp =
    char.isSaiyan &&
    (transformation === 'ssj' ||
      transformation === 'ssj2' ||
      transformation === 'ssj3' ||
      transformation === 'ikari' ||
      transformation === 'divino_cosmico');

  const drawGlossArc = (yOffset = -51) => {
    ctx.save();
    ctx.strokeStyle = hairHighlight;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(-6, yOffset + 2);
    ctx.quadraticCurveTo(1, yOffset - 3.5, 8, yOffset + 1);
    ctx.stroke();
    ctx.restore();
  };

  if (accessory === 'aureola') {
    ctx.save();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -64, 12, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = hairColor;
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2.0;

  if (char.hairStyle === 'felipe' && char.id === 'uub') {
    ctx.beginPath();
    ctx.moveTo(-8, -44);
    ctx.lineTo(-10, -56);
    ctx.lineTo(-2, -52);
    ctx.lineTo(2, -61);
    ctx.lineTo(8, -48);
    ctx.lineTo(12, -45);
    ctx.quadraticCurveTo(4, -46, -6, -43);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-52);
    return;
  }

  if (char.hairStyle === 'felipe') {
    const spikeBoost =
      transformation === 'divino_cosmico'
        ? 6.4
        : transformation === 'ssj3'
        ? 7.2
        : transformation === 'ssj2'
        ? 6.2
        : transformation === 'ssj'
        ? 4.0
        : transformation === 'ikari'
        ? 3.2
        : transformation === 'oozaru'
        ? 5.0
        : 0;
    ctx.beginPath();
    ctx.moveTo(-12, -37);
    ctx.quadraticCurveTo(-20 - spikeBoost, -43 - spikeBoost * 0.4, -22 - spikeBoost, -50 - spikeBoost * 0.7);
    ctx.lineTo(-10, -47);
    ctx.quadraticCurveTo(-14 - spikeBoost * 0.8, -58 - spikeBoost, -10 - spikeBoost * 0.5, -65 - spikeBoost);
    ctx.lineTo(-1, -51);
    ctx.quadraticCurveTo(3 + spikeBoost * 0.4, -61 - spikeBoost, 7 + spikeBoost * 0.5, -65 - spikeBoost);
    ctx.lineTo(8, -49);
    ctx.quadraticCurveTo(16 + spikeBoost * 0.8, -55 - spikeBoost * 0.6, 18 + spikeBoost, -51 - spikeBoost * 0.6);
    ctx.lineTo(11, -43);
    ctx.lineTo(13, -38);
    ctx.lineTo(8, -43);
    ctx.lineTo(4, -39);
    ctx.lineTo(0, -44);
    ctx.lineTo(-5, -39);
    ctx.lineTo(-9, -35);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = hairShadow;
    ctx.fillRect(litSign >= 0 ? -28 : 2, -74, 24, 40);
    ctx.restore();
    ctx.stroke();

    if (transformation === 'ikari') {
      ctx.save();
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.75;
      ctx.stroke();
      ctx.restore();
    }

    drawGlossArc(-53 - spikeBoost * 0.45);
    if (accessory === 'bandana_guerreiro') {
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-12, -46, 24, 4);
      ctx.strokeRect(-12, -46, 24, 4);
    }
    if (accessory === 'scouter') {
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-10, -42, 4, 7);
      ctx.strokeRect(-10, -42, 4, 7);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.72)';
      ctx.fillRect(-6, -42, 13, 5.5);
      ctx.strokeRect(-6, -42, 13, 5.5);
    }
    return;
  }

  if (char.hairStyle === 'chichi') {
    ctx.beginPath();
    ctx.arc(-2, -55, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.ellipse(-2, -50, 5.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-12.5, -34);
    ctx.bezierCurveTo(-13, -51, 10, -52, 12.2, -39);
    ctx.quadraticCurveTo(6, -44, 0, -41);
    ctx.quadraticCurveTo(-7, -42, -9, -31);
    ctx.lineTo(-10.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-47);
    return;
  }

  if (char.hairStyle === 'bulma') {
    ctx.beginPath();
    ctx.moveTo(-13.5, -28);
    ctx.bezierCurveTo(-15, -52, 12, -53, 13.5, -38);
    ctx.quadraticCurveTo(9, -43, 3, -40);
    ctx.lineTo(0, -45);
    ctx.quadraticCurveTo(-6, -39, -9, -35);
    ctx.lineTo(-9.5, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.roundRect(-9, -50, 18, 3.2, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, -49, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-46);
    return;
  }

  if (char.hairStyle === 'erasa') {
    ctx.beginPath();
    ctx.arc(-13.5, -42, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(-9, -43, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-12, -38);
    ctx.bezierCurveTo(-12, -52, 12, -52, 12, -39);
    ctx.lineTo(7, -43);
    ctx.lineTo(1, -40);
    ctx.lineTo(-6, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-49);
    return;
  }

  if (char.hairStyle === 'yamcha') {
    ctx.beginPath();
    ctx.moveTo(-14, -31);
    ctx.quadraticCurveTo(-21, -40, -21, -47);
    ctx.lineTo(-12, -46);
    ctx.quadraticCurveTo(-15, -56, -12, -62);
    ctx.lineTo(-1, -50);
    ctx.quadraticCurveTo(4, -59, 6, -61);
    ctx.lineTo(9, -49);
    ctx.lineTo(16, -47);
    ctx.lineTo(11, -40);
    ctx.lineTo(4, -44);
    ctx.lineTo(-4, -39);
    ctx.lineTo(-9, -35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-50);
    return;
  }

  if (char.hairStyle === 'rokan') {
    ctx.beginPath();
    ctx.moveTo(-13, -37);
    ctx.lineTo(-19, -50);
    ctx.lineTo(-9, -48);
    ctx.lineTo(-4, -63);
    ctx.lineTo(4, -50);
    ctx.lineTo(15, -55);
    ctx.lineTo(11, -41);
    ctx.lineTo(4, -44);
    ctx.lineTo(1, -39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-11.5, -45.5, 23, 3.2);
    ctx.strokeRect(-11.5, -45.5, 23, 3.2);
    return;
  }

  if (char.hairStyle === 'mrsatan') {
    ctx.beginPath();
    ctx.moveTo(-13, -39);
    ctx.quadraticCurveTo(-19, -46, -14, -53);
    ctx.quadraticCurveTo(-14, -62, -4, -60);
    ctx.quadraticCurveTo(4, -65, 11, -56);
    ctx.quadraticCurveTo(17, -49, 11, -41);
    ctx.lineTo(6, -44);
    ctx.quadraticCurveTo(0, -46, -8, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-55);
    return;
  }

  if (char.hairStyle === 'kuririn' || char.hairStyle === 'tenshinhan' || char.hairStyle === 'babidi') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-5, -48);
    ctx.quadraticCurveTo(0, -50.5, 5, -47);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (char.hairStyle === 'kibito') {
    ctx.beginPath();
    ctx.moveTo(-13, -36);
    ctx.lineTo(-16, -54);
    ctx.lineTo(-4, -58);
    ctx.lineTo(3, -61);
    ctx.lineTo(14, -54);
    ctx.lineTo(13, -39);
    ctx.lineTo(8, -44);
    ctx.lineTo(2, -40);
    ctx.lineTo(-6, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-52);
    return;
  }

  if (char.hairStyle === 'goku' || char.hairStyle === 'goten') {
    const isVegetto = char.id === 'vegetto';
    const boost = isSpikedUp ? (transformation === 'ssj2' ? 5 : 3) : 0;
    ctx.beginPath();
    if (isVegetto) {
      ctx.moveTo(-12, -37);
      ctx.quadraticCurveTo(-18, -50 - boost, -15, -62 - boost);
      ctx.lineTo(-4, -53);
      ctx.quadraticCurveTo(0, -64 - boost, 5, -66 - boost);
      ctx.lineTo(9, -51);
      ctx.lineTo(15, -52 - boost * 0.5);
      ctx.lineTo(11, -43);
      ctx.lineTo(8, -37);
      ctx.lineTo(4, -44);
      ctx.lineTo(1, -38);
      ctx.lineTo(-4, -44);
      ctx.closePath();
    } else {
      ctx.moveTo(-13, -37);
      ctx.quadraticCurveTo(-23 - boost, -41, -24 - boost, -48 - boost * 0.4);
      ctx.lineTo(-12, -46);
      ctx.quadraticCurveTo(-20 - boost, -54 - boost, -17 - boost, -61 - boost);
      ctx.lineTo(-4, -50);
      ctx.quadraticCurveTo(-1, -61 - boost, 3, -64 - boost);
      ctx.lineTo(7, -49);
      ctx.quadraticCurveTo(15 + boost, -53 - boost * 0.5, 19 + boost, -49 - boost * 0.5);
      ctx.lineTo(11, -42);
      ctx.lineTo(8, -37);
      ctx.lineTo(4, -43);
      ctx.lineTo(-1, -38);
      ctx.lineTo(-5, -43);
      ctx.closePath();
    }
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = hairShadow;
    ctx.fillRect(litSign >= 0 ? -27 : 2, -70, 23, 36);
    ctx.restore();
    ctx.stroke();
    drawGlossArc(-52 - boost * 0.4);
    return;
  }

  if (char.hairStyle === 'vegeta') {
    const isGotenks = char.id === 'gotenks';
    const boost = isSpikedUp ? (transformation === 'ssj2' ? 5 : 3) : 0;
    ctx.fillStyle = isGotenks && !isSaiyanBoosted ? '#A78BFA' : hairColor;
    ctx.beginPath();
    if (isGotenks) {
      ctx.moveTo(-12, -37);
      ctx.lineTo(-16, -54 - boost);
      ctx.lineTo(-7, -50);
      ctx.lineTo(-3, -64 - boost);
      ctx.lineTo(4, -51);
      ctx.lineTo(13, -57 - boost);
      ctx.lineTo(12, -42);
      ctx.lineTo(5, -44);
      ctx.lineTo(0, -40);
      ctx.closePath();
    } else {
      ctx.moveTo(-12, -37);
      ctx.quadraticCurveTo(-15, -51, -12, -59 - boost);
      ctx.quadraticCurveTo(-5, -66 - boost, 0, -68 - boost);
      ctx.quadraticCurveTo(6, -63 - boost, 9, -56 - boost);
      ctx.lineTo(12, -43);
      ctx.quadraticCurveTo(6, -45, 2, -40);
      ctx.quadraticCurveTo(-4, -44, -9, -37);
      ctx.closePath();
    }
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = isGotenks && !isSaiyanBoosted ? '#1E293B' : hairShadow;
    if (isGotenks && !isSaiyanBoosted) {
      ctx.fillRect(-5, -68, 10, 32);
    } else {
      ctx.fillRect(litSign >= 0 ? -18 : 2, -72, 16, 38);
    }
    ctx.restore();
    ctx.stroke();
    drawGlossArc(-55 - boost * 0.4);
    return;
  }

  if (char.hairStyle === 'gohan') {
    const boost = isSpikedUp ? (transformation === 'ssj2' ? 5 : 3) : 0;
    ctx.beginPath();
    ctx.moveTo(-13, -37);
    ctx.lineTo(-16, -52 - boost);
    ctx.lineTo(-7, -50);
    ctx.lineTo(-2, -62 - boost);
    ctx.lineTo(5, -50);
    ctx.lineTo(13, -54 - boost);
    ctx.lineTo(12, -42);
    ctx.lineTo(9, -35);
    ctx.lineTo(6, -43);
    ctx.lineTo(2, -44);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = hairShadow;
    ctx.fillRect(litSign >= 0 ? -18 : 2, -68, 16, 34);
    ctx.restore();
    ctx.stroke();
    drawGlossArc(-52 - boost * 0.4);
    return;
  }

  if (char.hairStyle === 'trunks') {
    const boost = isSpikedUp ? (transformation === 'ssj2' ? 5 : 3) : 0;
    ctx.beginPath();
    if (isSpikedUp) {
      ctx.moveTo(-13, -37);
      ctx.lineTo(-15, -54 - boost);
      ctx.lineTo(-5, -51);
      ctx.lineTo(2, -63 - boost);
      ctx.lineTo(9, -50);
      ctx.lineTo(14, -52 - boost * 0.5);
      ctx.lineTo(11, -39);
      ctx.lineTo(5, -43);
      ctx.lineTo(-3, -40);
      ctx.closePath();
    } else {
      ctx.moveTo(-13, -33);
      ctx.bezierCurveTo(-14, -53, 10, -54, 13, -38);
      ctx.quadraticCurveTo(10, -35, 8, -36);
      ctx.quadraticCurveTo(6, -44, 1, -43);
      ctx.quadraticCurveTo(-3, -37, -6, -34);
      ctx.closePath();
    }
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = hairShadow;
    ctx.fillRect(litSign >= 0 ? -16 : 2, -64, 15, 32);
    ctx.restore();
    ctx.stroke();
    drawGlossArc(-49);
    return;
  }

  if (char.hairStyle === 'videl') {
    ctx.beginPath();
    ctx.moveTo(-12, -39);
    ctx.bezierCurveTo(-12, -54, 11, -54, 12, -39);
    ctx.lineTo(8, -43);
    ctx.lineTo(4, -39);
    ctx.lineTo(-1, -43);
    ctx.lineTo(-7, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Front high pigtail + orange tie
    ctx.beginPath();
    ctx.ellipse(-12, -45, 4.5, 9.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(-9, -46, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-49);
    return;
  }

  if (char.hairStyle === 'piccolo') {
    // Signature White & Purple Namekian Turban + Curved Green Antennae
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-13, -42);
    ctx.bezierCurveTo(-14, -57, 13, -57, 13, -42);
    ctx.quadraticCurveTo(0, -45, -13, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6D28D9';
    ctx.fillRect(-11.5, -45.5, 23, 3);
    ctx.strokeRect(-11.5, -45.5, 23, 3);
    ctx.strokeStyle = '#4ADE80';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(2, -45);
    ctx.quadraticCurveTo(5, -53, 8, -57);
    ctx.moveTo(-3, -45);
    ctx.quadraticCurveTo(-1, -53, 2, -57);
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'dabura') {
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(1, -31);
    ctx.quadraticCurveTo(6, -33, 10, -30);
    ctx.stroke();
    drawGlossArc(-49);
    return;
  }

  if (char.hairStyle === 'boo') {
    return;
  }

  if (char.hairStyle === 'kaioh') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-7, -46);
    ctx.quadraticCurveTo(-6, -58, 1, -64);
    ctx.quadraticCurveTo(6, -57, 7, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'kame') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(9, -28);
    ctx.lineTo(4, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'glorio' || char.hairStyle === 'gomah') {
    ctx.beginPath();
    ctx.moveTo(-13, -38);
    ctx.lineTo(-17, -53);
    ctx.lineTo(-6, -50);
    ctx.lineTo(1, -63);
    ctx.lineTo(8, -49);
    ctx.lineTo(16, -52);
    ctx.lineTo(12, -40);
    ctx.lineTo(8, -36);
    ctx.lineTo(4, -44);
    ctx.lineTo(0, -39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-52);
    return;
  }

  if (char.hairStyle === 'panzy') {
    ctx.beginPath();
    ctx.moveTo(-12, -39);
    ctx.bezierCurveTo(-13, -53, 12, -53, 12, -39);
    ctx.lineTo(7, -43);
    ctx.lineTo(2, -39);
    ctx.lineTo(-5, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -49, 3.6, 0, Math.PI * 2);
    ctx.arc(8, -49, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'arinsu') {
    ctx.beginPath();
    ctx.moveTo(-5, -50);
    ctx.bezierCurveTo(-7, -62, 5, -63, 4, -50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -38);
    ctx.bezierCurveTo(-12, -53, 12, -53, 12, -39);
    ctx.lineTo(6, -43);
    ctx.lineTo(-6, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-48);
    return;
  }

  if (char.hairStyle === 'majin_kuu') {
    ctx.fillStyle = char.skinColor;
    ctx.beginPath();
    ctx.moveTo(-2, -50);
    ctx.lineTo(4, -62);
    ctx.lineTo(7, -57);
    ctx.lineTo(13, -59);
    ctx.lineTo(3, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'tamagami' || char.hairStyle === 'soldado_demonio') {
    ctx.beginPath();
    ctx.moveTo(-13, -38);
    ctx.lineTo(-12, -56);
    ctx.lineTo(0, -61);
    ctx.lineTo(12, -56);
    ctx.lineTo(13, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'android18') {
    ctx.beginPath();
    ctx.moveTo(-13, -29);
    ctx.bezierCurveTo(-14, -52, 12, -52, 13, -38);
    ctx.quadraticCurveTo(9, -43, 3, -37);
    ctx.lineTo(-7, -39);
    ctx.lineTo(-10, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-47);
    return;
  }

  if (char.hairStyle === 'bills') {
    drawGlossArc(-48);
    return;
  }

  if (char.hairStyle === 'whis') {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-11, -40);
    ctx.bezierCurveTo(-13, -58, -5, -69, 1, -70);
    ctx.bezierCurveTo(8, -69, 13, -57, 12, -40);
    ctx.quadraticCurveTo(0, -46, -11, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5, -56);
    ctx.quadraticCurveTo(0, -60, 6, -56);
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'freeza') {
    ctx.fillStyle = '#7E22CE';
    ctx.beginPath();
    ctx.ellipse(0, -47, 9.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'soldado_freeza') {
    ctx.beginPath();
    ctx.moveTo(-12, -38);
    ctx.lineTo(-10, -54);
    ctx.lineTo(0, -59);
    ctx.lineTo(10, -54);
    ctx.lineTo(12, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'degesu') {
    ctx.beginPath();
    ctx.moveTo(-11, -39);
    ctx.quadraticCurveTo(-11, -55, 0, -63);
    ctx.quadraticCurveTo(11, -55, 11, -39);
    ctx.quadraticCurveTo(0, -45, -11, -39);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawGlossArc(-52);
    return;
  }

  if (char.hairStyle === 'majin_duu') {
    ctx.fillStyle = char.skinColor;
    ctx.beginPath();
    ctx.moveTo(-2, -50);
    ctx.quadraticCurveTo(6, -64, 15, -53);
    ctx.quadraticCurveTo(7, -50, 2, -49);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'neva') {
    ctx.strokeStyle = char.skinColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-4, -50);
    ctx.quadraticCurveTo(-7, -56, -10, -59);
    ctx.moveTo(4, -50);
    ctx.quadraticCurveTo(7, -56, 10, -59);
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'tagoma' || char.hairStyle === 'ginyu') {
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-10, -45);
    ctx.quadraticCurveTo(-15, -51, -17, -58);
    ctx.quadraticCurveTo(-9, -54, -4, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -45);
    ctx.quadraticCurveTo(15, -51, 17, -58);
    ctx.quadraticCurveTo(9, -54, 4, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'sorbet') {
    drawGlossArc(-48);
    return;
  }

  if (char.hairStyle === 'sr_kaioh') {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(-12, -44);
    ctx.quadraticCurveTo(0, -53, 12, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = char.skinColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, -50);
    ctx.lineTo(-9, -60);
    ctx.moveTo(4, -50);
    ctx.lineTo(9, -60);
    ctx.stroke();
    return;
  }

  if (char.hairStyle === 'shenlong') {
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-5, -50);
    ctx.lineTo(-13, -63);
    ctx.moveTo(5, -50);
    ctx.lineTo(13, -63);
    ctx.stroke();
    return;
  }

  if (char.id !== 'spopovich') {
    ctx.beginPath();
    ctx.arc(0, -42, 12, Math.PI * 0.95, Math.PI * 0.05);
    ctx.fill();
    ctx.stroke();
  }
}

interface AuraLevelVisuals {
  outerColor: string;
  midColor: string;
  innerColor: string;
  lightningColor: string;
  pulseSpeed: number;
  pulseAmp: number;
  scaleMult: number;
  sparkCount: number;
  ringCount: number;
}

function getAuraLevelVisuals(
  transformation: TransformationId,
  color: string,
  innerColor: string
): AuraLevelVisuals {
  if (transformation === 'divino_cosmico') {
    return {
      outerColor: '#7E22CE',
      midColor: '#A855F7',
      innerColor,
      lightningColor: '#E0F2FE',
      pulseSpeed: 13.5,
      pulseAmp: 0.18,
      scaleMult: 1.32,
      sparkCount: 14,
      ringCount: 2,
    };
  }
  if (transformation === 'ssj3') {
    return {
      outerColor: '#D97706',
      midColor: '#FACC15',
      innerColor,
      lightningColor: '#FEF08A',
      pulseSpeed: 19.0,
      pulseAmp: 0.2,
      scaleMult: 1.28,
      sparkCount: 12,
      ringCount: 2,
    };
  }
  if (transformation === 'oozaru') {
    return {
      outerColor: '#9A3412',
      midColor: '#D97706',
      innerColor: '#FDE68A',
      lightningColor: '#FDBA74',
      pulseSpeed: 10.5,
      pulseAmp: 0.16,
      scaleMult: 1.18,
      sparkCount: 8,
      ringCount: 1,
    };
  }
  if (transformation === 'ikari') {
    return {
      outerColor: '#15803D',
      midColor: '#22C55E',
      innerColor: '#FEF08A',
      lightningColor: '#FDE047',
      pulseSpeed: 15.0,
      pulseAmp: 0.17,
      scaleMult: 1.2,
      sparkCount: 10,
      ringCount: 1,
    };
  }
  if (transformation === 'ssj2') {
    return {
      outerColor: '#2563EB',
      midColor: color,
      innerColor,
      lightningColor: '#BAE6FD',
      pulseSpeed: 18.0,
      pulseAmp: 0.19,
      scaleMult: 1.2,
      sparkCount: 11,
      ringCount: 2,
    };
  }
  if (transformation === 'ssj') {
    return {
      outerColor: '#EAB308',
      midColor: color,
      innerColor,
      lightningColor: '#FEF9C3',
      pulseSpeed: 12.2,
      pulseAmp: 0.14,
      scaleMult: 1.08,
      sparkCount: 7,
      ringCount: 1,
    };
  }
  return {
    outerColor: color,
    midColor: color,
    innerColor,
    lightningColor: '#E0F2FE',
    pulseSpeed: 15,
    pulseAmp: 0.1,
    scaleMult: 0.96,
    sparkCount: 4,
    ringCount: 1,
  };
}

function drawAuraFlameSilhouette(
  ctx: CanvasRenderingContext2D,
  widthScale: number,
  heightScale: number,
  time: number,
  swaySpeed: number
): void {
  // Sharp jagged DBZ anime flame tongues instead of soft rounded curves
  const swayA = Math.sin(time * swaySpeed) * 4.5 * widthScale;
  const swayB = Math.cos(time * (swaySpeed * 1.45) + 1.1) * 4.8 * widthScale;
  const tipLift = Math.sin(time * (swaySpeed * 1.85)) * 7.5 * heightScale;

  ctx.beginPath();
  ctx.moveTo(-31 * widthScale, 25);
  ctx.lineTo(-41 * widthScale + swayA * 0.5, -6 * heightScale);
  ctx.lineTo(-30 * widthScale, -18 * heightScale);
  ctx.lineTo(-37 * widthScale - swayB * 0.4, -44 * heightScale);
  ctx.lineTo(-24 * widthScale + swayA, -66 * heightScale);
  ctx.lineTo(-14 * widthScale + swayB * 0.4, -52 * heightScale);
  ctx.lineTo(swayA * 0.35, -92 * heightScale - tipLift);
  ctx.lineTo(14 * widthScale - swayB * 0.4, -52 * heightScale);
  ctx.lineTo(24 * widthScale - swayA, -66 * heightScale);
  ctx.lineTo(37 * widthScale + swayB * 0.4, -44 * heightScale);
  ctx.lineTo(30 * widthScale, -18 * heightScale);
  ctx.lineTo(41 * widthScale - swayA * 0.5, -6 * heightScale);
  ctx.lineTo(31 * widthScale, 25);
  ctx.closePath();
}

function drawAura(
  ctx: CanvasRenderingContext2D,
  transformation: TransformationId,
  color: string,
  innerColor: string,
  hasLightning: boolean,
  intense: boolean,
  auraStyle: 'chama' | 'eletrica' | 'serena',
  time: number,
  masteryLevel: TransformationMasteryLevel = 1
): void {
  const cfg = getAuraLevelVisuals(transformation, color, innerColor);
  const pulseWave = Math.sin(time * cfg.pulseSpeed);
  const subWave = Math.sin(time * cfg.pulseSpeed * 1.85 + 0.9);
  const isMastered = masteryLevel >= 3;
  const pulse =
    (1 + pulseWave * cfg.pulseAmp + subWave * (cfg.pulseAmp * 0.36)) *
    cfg.scaleMult *
    (intense ? 1.14 : 1.0) *
    (isMastered ? 1.06 : 1.0);
  const alphaBreath = 0.84 + pulseWave * 0.16;

  ctx.save();

  // 1. Pulsing outer radial energy halo around the fighter
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const haloR = (transformation === 'base' ? 48 : 68) * pulse;
  const haloGrad = ctx.createRadialGradient(0, -18, 6, 0, -18, haloR);
  haloGrad.addColorStop(0, cfg.innerColor);
  haloGrad.addColorStop(0.45, cfg.midColor);
  haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = (intense ? 0.56 : transformation !== 'base' ? 0.44 : 0.34) * alphaBreath;
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, -18, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Level 3 Mastery Special Animation: Celestial Orbital Mastery Ring behind fighter
  if (isMastered) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(0, -20);
    ctx.rotate(time * 1.35);
    ctx.globalAlpha = 0.52 + pulseWave * 0.14;
    ctx.strokeStyle = cfg.innerColor;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36 * cfg.scaleMult, 12 * cfg.scaleMult, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-time * 2.4);
    ctx.strokeStyle = cfg.midColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * cfg.scaleMult, 44 * cfg.scaleMult, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Pulsing ground energy shock rings beneath the Saiyan's feet
  const totalRings = isMastered ? cfg.ringCount + 1 : cfg.ringCount;
  for (let rIdx = 0; rIdx < totalRings; rIdx++) {
    const phase = (time * (cfg.pulseSpeed * 0.16) + rIdx * (1 / Math.max(1, totalRings))) % 1;
    const rx = (28 + phase * 24) * cfg.scaleMult;
    const ry = (8 + phase * 7) * cfg.scaleMult;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (1 - phase) * (transformation !== 'base' ? 0.68 : 0.44);
    ctx.strokeStyle = rIdx === 0 ? cfg.midColor : cfg.innerColor;
    ctx.lineWidth = rIdx === 0 ? 2.5 : 1.7;
    ctx.beginPath();
    ctx.ellipse(0, 23, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Multi-layered jagged DBZ flame aura
  if (auraStyle === 'serena' && transformation === 'base') {
    ctx.globalAlpha = (intense ? 0.48 : 0.32) * alphaBreath;
    ctx.fillStyle = cfg.outerColor;
    ctx.beginPath();
    ctx.ellipse(0, -18, 28 * pulse, 54 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = cfg.innerColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.globalAlpha = (intense ? 0.66 : 0.54) * alphaBreath;
    ctx.fillStyle = cfg.outerColor;
    drawAuraFlameSilhouette(ctx, pulse, pulse, time, cfg.pulseSpeed * 0.9);
    ctx.fill();

    ctx.globalAlpha = (intense ? 0.6 : 0.48) * alphaBreath;
    ctx.fillStyle = cfg.midColor;
    drawAuraFlameSilhouette(ctx, pulse * 0.84, pulse * 0.9, time + 0.35, cfg.pulseSpeed * 1.15);
    ctx.fill();

    // Inner bright anime Ki core
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (intense ? 0.58 : 0.44) * alphaBreath;
    ctx.fillStyle = cfg.innerColor;
    drawAuraFlameSilhouette(ctx, pulse * 0.62, pulse * 0.72, time + 0.7, cfg.pulseSpeed * 1.3);
    ctx.fill();
    ctx.restore();
  }

  // 4. Bio-electric lightning arcs behind silhouette
  if (hasLightning || (isMastered && transformation !== 'base')) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = cfg.lightningColor;
    ctx.lineWidth = transformation === 'divino_cosmico' || transformation === 'ssj3' ? 2.5 : transformation === 'ssj2' ? 2.3 : 2.0;
    const baseBolts = transformation === 'ssj2' || transformation === 'ssj3' ? 7 : 5;
    const boltCount = isMastered ? baseBolts + 2 : baseBolts;
    for (let i = 0; i < boltCount; i++) {
      const angle = time * 15 + i * ((Math.PI * 2) / boltCount);
      const sx = Math.cos(angle) * 26 * cfg.scaleMult;
      const sy = -20 + Math.sin(angle * 1.45) * 34 * cfg.scaleMult;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (i % 2 === 0 ? 11 : -11), sy - 11);
      ctx.lineTo(sx + (i % 2 === 0 ? -7 : 8), sy - 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawAuraForeground(
  ctx: CanvasRenderingContext2D,
  transformation: TransformationId,
  color: string,
  innerColor: string,
  hasLightning: boolean,
  intense: boolean,
  time: number,
  masteryLevel: TransformationMasteryLevel = 1
): void {
  const cfg = getAuraLevelVisuals(transformation, color, innerColor);
  const pulseWave = Math.sin(time * cfg.pulseSpeed);
  const isMastered = masteryLevel >= 3;
  const pulse =
    (1 + pulseWave * cfg.pulseAmp) *
    cfg.scaleMult *
    (intense ? 1.1 : 1.0) *
    (isMastered ? 1.05 : 1.0);

  ctx.save();

  // Levitating ground pebbles when charging Ki or transformed (signature DBZ effect)
  if (intense || transformation !== 'base') {
    const pebbleCount = intense ? 5 : 3;
    for (let p = 0; p < pebbleCount; p++) {
      const prog = (time * (0.9 + (p % 2) * 0.35) + p * 0.23) % 1;
      const px = Math.sin(p * 2.9 + time * 1.8) * (24 + p * 4) * cfg.scaleMult;
      const py = 23 - prog * 48;
      const size = (2.4 + (p % 2) * 1.3) * Math.sin(prog * Math.PI);
      if (size > 0.4) {
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#090D16';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - size, py);
        ctx.lineTo(px, py - size);
        ctx.lineTo(px + size, py + size * 0.3);
        ctx.lineTo(px - size * 0.4, py + size);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  ctx.globalCompositeOperation = 'lighter';

  // Soft pulsing foreground energy veil wrapping around the character
  if (transformation !== 'base' || intense) {
    ctx.globalAlpha = (transformation !== 'base' ? 0.24 : 0.15) + pulseWave * 0.08;
    ctx.strokeStyle = cfg.midColor;
    ctx.lineWidth = transformation === 'divino_cosmico' || transformation === 'ssj3' ? 3 : 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -19, 25 * pulse, 46 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Rising Ki sparks / particles around the player
  const totalSparks = isMastered ? cfg.sparkCount + 5 : cfg.sparkCount;
  for (let i = 0; i < totalSparks; i++) {
    const seed = i * 1.731;
    const progress = (time * (1.25 + (i % 3) * 0.35) + seed * 0.37) % 1;
    const side = Math.sin(seed * 4.1 + progress * 5.2) * (24 + (i % 4) * 5) * cfg.scaleMult;
    const sy = 24 - progress * (92 * cfg.scaleMult);
    const fade = Math.sin(progress * Math.PI);
    const radius = (1.6 + (i % 3) * 0.7) * fade;

    ctx.globalAlpha = fade * (transformation !== 'base' ? 0.85 : 0.6);
    ctx.fillStyle = i % 2 === 0 ? cfg.innerColor : cfg.midColor;
    ctx.beginPath();
    ctx.arc(side, sy, Math.max(0.5, radius), 0, Math.PI * 2);
    ctx.fill();
  }

  // Level 3 Mastery Special Animation: 4 orbiting diamond starlight glints
  if (isMastered) {
    for (let g = 0; g < 4; g++) {
      const ang = time * 2.8 + g * (Math.PI * 0.5);
      const gx = Math.cos(ang) * 30 * cfg.scaleMult;
      const gy = -20 + Math.sin(ang * 1.3) * 26;
      const glintR = 3.2 + Math.sin(time * 10 + g) * 1.1;
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(gx, gy - glintR * 1.6);
      ctx.lineTo(gx + glintR * 0.75, gy);
      ctx.lineTo(gx, gy + glintR * 1.6);
      ctx.lineTo(gx - glintR * 0.75, gy);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Subtle foreground electric crackle on SSJ2 / Ultimate / Mastered forms
  if ((hasLightning || isMastered) && transformation !== 'base') {
    const flicker = Math.sin(time * 28) > -0.25;
    if (flicker) {
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = cfg.lightningColor;
      ctx.lineWidth = transformation === 'ssj2' ? 1.8 : 1.6;
      const fgBolts = transformation === 'ssj2' ? 3 : 2;
      for (let i = 0; i < fgBolts; i++) {
        const t = time * 21 + i * 2.4;
        const x0 = Math.sin(t) * 19 * cfg.scaleMult;
        const y0 = -6 - Math.cos(t * 1.35) * 25;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + (i % 2 === 0 ? 8 : -8), y0 - 8);
        ctx.lineTo(x0 + (i % 2 === 0 ? -4 : 5), y0 - 17);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}
