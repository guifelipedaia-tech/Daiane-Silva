import { ObstacleRect, RegionDef, TimeOfDayPhase } from '../types/game';
import { clamp } from './collision';

export interface GlobalLightSource {
  worldX: number;
  worldY: number;
  elevation: number; // 0.30 (low sunset -> long shadows) to 0.80 (high noon -> shorter shadows)
  lightColor: string;
  skyOrbCore: string;
  skyOrbHalo: string;
  shadowRgb: string; // e.g. '10, 15, 38'
  shadowOpacity: number;
  ambientWarmth: string;
}

export interface ShadowProjection {
  dirX: number;
  dirY: number;
  offsetX: number;
  offsetY: number;
  skewX: number;
  scaleY: number;
  altitudeScale: number;
  alpha: number;
}

function getBaseRegionGlobalLight(region: RegionDef, elapsedTime: number): GlobalLightSource {
  // Subtle solar breathing drift so scenes feel alive without disorienting shadows
  const driftX = Math.sin(elapsedTime * 0.06) * 42;
  const driftY = Math.cos(elapsedTime * 0.04) * 14;

  switch (region.id) {
    case 'montanhas':
      // Dramatic DBZ Canyon Sunset: low sun on the right casting long dramatic shadows
      return {
        worldX: region.width * 0.92 + driftX,
        worldY: -120 + driftY,
        elevation: 0.36,
        lightColor: '#FDBA74',
        skyOrbCore: '#FFF7ED',
        skyOrbHalo: 'rgba(249, 115, 22, 0.55)',
        shadowRgb: '28, 14, 26',
        shadowOpacity: 0.48,
        ambientWarmth: 'rgba(251, 146, 60, 0.10)',
      };
    case 'terras_babidi':
      // Ominous Majin Wastelands: eerie crimson-violet flare from upper-left
      return {
        worldX: region.width * 0.22 + driftX,
        worldY: -175 + driftY,
        elevation: 0.45,
        lightColor: '#F0ABFC',
        skyOrbCore: '#FAF5FF',
        skyOrbHalo: 'rgba(192, 38, 211, 0.46)',
        shadowRgb: '18, 8, 34',
        shadowOpacity: 0.52,
        ambientWarmth: 'rgba(168, 85, 247, 0.09)',
      };
    case 'ilha_kame':
      // Tropical sunlit ocean island
      return {
        worldX: region.width * 0.8 + driftX,
        worldY: -220 + driftY,
        elevation: 0.62,
        lightColor: '#FEF9C3',
        skyOrbCore: '#FFFFFF',
        skyOrbHalo: 'rgba(253, 224, 71, 0.45)',
        shadowRgb: '12, 36, 68',
        shadowOpacity: 0.38,
        ambientWarmth: 'rgba(254, 240, 138, 0.08)',
      };
    case 'florestas':
      // Filtered emerald woodland sunlight from upper-left
      return {
        worldX: region.width * 0.24 + driftX,
        worldY: -210 + driftY,
        elevation: 0.56,
        lightColor: '#FEF08A',
        skyOrbCore: '#FEFCE8',
        skyOrbHalo: 'rgba(163, 230, 53, 0.35)',
        shadowRgb: '6, 28, 22',
        shadowOpacity: 0.45,
        ambientWarmth: 'rgba(190, 242, 100, 0.06)',
      };
    case 'arena_torneio':
      // Bright stadium afternoon light
      return {
        worldX: region.width * 0.78 + driftX,
        worldY: -250 + driftY,
        elevation: 0.64,
        lightColor: '#FEF3C7',
        skyOrbCore: '#FFFFFF',
        skyOrbHalo: 'rgba(253, 224, 71, 0.42)',
        shadowRgb: '15, 23, 42',
        shadowOpacity: 0.42,
        ambientWarmth: 'rgba(254, 243, 199, 0.07)',
      };
    default:
      // Crisp afternoon anime daylight (Escola, Cidade Satã, Vale Monte Paozu)
      return {
        worldX: region.width * 0.82 + driftX,
        worldY: -215 + driftY,
        elevation: 0.58,
        lightColor: '#FEF3C7',
        skyOrbCore: '#FFFFFF',
        skyOrbHalo: 'rgba(253, 224, 71, 0.44)',
        shadowRgb: '10, 18, 42',
        shadowOpacity: 0.42,
        ambientWarmth: 'rgba(253, 230, 138, 0.07)',
      };
  }
}

export function getRegionGlobalLight(
  region: RegionDef,
  elapsedTime: number,
  timeOfDay: TimeOfDayPhase = 'tarde'
): GlobalLightSource {
  const base = getBaseRegionGlobalLight(region, elapsedTime);
  if (region.id === 'terras_babidi') {
    return base;
  }
  if (timeOfDay === 'manha') {
    return {
      ...base,
      worldX: region.width * 0.25 + (base.worldX - region.width * 0.5) * 0.2,
      elevation: clamp(base.elevation - 0.06, 0.32, 0.78),
      lightColor: '#E0F2FE',
      skyOrbCore: '#FFFFFF',
      skyOrbHalo: 'rgba(125, 211, 252, 0.42)',
      shadowOpacity: clamp(base.shadowOpacity - 0.05, 0.3, 0.6),
      ambientWarmth: 'rgba(186, 230, 253, 0.07)',
    };
  }
  if (timeOfDay === 'entardecer') {
    return {
      ...base,
      elevation: clamp(base.elevation - 0.16, 0.3, 0.72),
      lightColor: '#FB923C',
      skyOrbCore: '#FFF7ED',
      skyOrbHalo: 'rgba(249, 115, 22, 0.56)',
      shadowRgb: '32, 14, 28',
      shadowOpacity: clamp(base.shadowOpacity + 0.06, 0.36, 0.62),
      ambientWarmth: 'rgba(251, 146, 60, 0.12)',
    };
  }
  if (timeOfDay === 'noite') {
    return {
      ...base,
      worldY: -240,
      elevation: 0.48,
      lightColor: '#93C5FD',
      skyOrbCore: '#F8FAFC',
      skyOrbHalo: 'rgba(148, 163, 184, 0.44)',
      shadowRgb: '4, 10, 28',
      shadowOpacity: clamp(base.shadowOpacity + 0.08, 0.4, 0.65),
      ambientWarmth: 'rgba(30, 58, 138, 0.14)',
    };
  }
  return base;
}

/**
 * Returns local horizontal direction (-1..1) from entity toward the global light source,
 * adjusted for character facing so spriteRenderer can place anime cel-shading & rim highlights accurately.
 */
export function getEntityLightDirX(
  entityX: number,
  facing: 1 | -1,
  light: GlobalLightSource
): number {
  const worldSide = clamp((light.worldX - entityX) / 520, -1, 1);
  return worldSide * facing;
}

export function computeShadowProjection(
  x: number,
  y: number,
  altitude: number,
  objectHeight: number,
  light: GlobalLightSource
): ShadowProjection {
  // Blend local perspective offset from the light source with global solar direction
  const dx = x - light.worldX;
  const dy = Math.max(220, y - light.worldY);
  const len = Math.hypot(dx, dy) || 1;

  // Horizontal projection stays subtle and readable, never overly chaotic near edges
  const dirX = clamp((dx / len) * 1.15, -0.82, 0.82);
  const dirY = clamp(0.45 + (1 - light.elevation) * 0.48, 0.48, 0.92);

  const lengthFactor = (1.18 - light.elevation) * 1.15;
  const offsetX = dirX * objectHeight * lengthFactor;
  const offsetY = dirY * objectHeight * lengthFactor * 0.56;

  // Altitude (e.g. flying/airborne) displaces the cast shadow further away along the light ray & softens it
  const alt = Math.max(0, altitude);
  const altShiftX = dirX * alt * 1.05;
  const altShiftY = dirY * alt * 0.65;
  const altitudeScale = clamp(1 - alt / 160, 0.58, 1);
  const alpha = light.shadowOpacity * clamp(1 - alt / 190, 0.42, 1);

  return {
    dirX,
    dirY,
    offsetX: offsetX + altShiftX,
    offsetY: offsetY + altShiftY,
    skewX: clamp(dirX * 1.15, -0.85, 0.85),
    scaleY: clamp(0.32 + (1 - light.elevation) * 0.24, 0.32, 0.55),
    altitudeScale,
    alpha,
  };
}

export function drawDynamicCharacterShadow(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    altitude: number;
    facing: 1 | -1;
    scale?: number;
    isKnockdown?: boolean;
    auraColor?: string;
    auraStrength?: number; // 0..1
    light: GlobalLightSource;
    highQuality: boolean;
  }
): void {
  const {
    x,
    y,
    altitude,
    facing,
    scale = 1,
    isKnockdown = false,
    auraColor,
    auraStrength = 0,
    light,
    highQuality,
  } = params;

  const proj = computeShadowProjection(x, y, altitude, isKnockdown ? 22 : 58 * scale, light);
  const footY = y + 25 * scale;

  ctx.save();

  // 1. Optional radiant Ki ground bounce when transformed or charging Ki
  if (auraColor && auraStrength > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bounceR = (38 + auraStrength * 20) * scale;
    const g = ctx.createRadialGradient(x, footY, 3, x, footY, bounceR);
    g.addColorStop(0, auraColor);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = auraStrength * 0.28;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, footY, bounceR, bounceR * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Soft ambient contact shadow directly beneath feet (fades cleanly when airborne)
  const contactAlpha = light.shadowOpacity * 0.72 * clamp(1 - altitude / 42, 0.14, 1);
  ctx.fillStyle = `rgba(${light.shadowRgb}, ${contactAlpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(
    x,
    footY + 1,
    (isKnockdown ? 34 : 21) * scale * proj.altitudeScale,
    (isKnockdown ? 9 : 6.8) * scale * proj.altitudeScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 3. Projected articulated silhouette shadow cast away from the global light source
  if (highQuality) {
    ctx.save();
    ctx.translate(x + proj.dirX * altitude * 0.95, footY + proj.dirY * altitude * 0.55);
    ctx.transform(1, 0, proj.skewX, proj.scaleY * (proj.dirY / 0.65), 0, 0);
    ctx.scale(facing * scale * proj.altitudeScale, scale * proj.altitudeScale);

    // Outer soft penumbra silhouette
    ctx.fillStyle = `rgba(${light.shadowRgb}, ${(proj.alpha * 0.42).toFixed(3)})`;
    if (isKnockdown) {
      ctx.beginPath();
      ctx.ellipse(0, -10, 32, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      // Ground-projected leg stance + athletic torso + head silhouette
      ctx.ellipse(-6, -8, 6.5, 13, -0.1, 0, Math.PI * 2);
      ctx.ellipse(6, -8, 6.5, 13, 0.1, 0, Math.PI * 2);
      ctx.roundRect(-15, -43, 30, 31, 9);
      ctx.arc(0, -56, 13.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp inner cel shadow core
    ctx.fillStyle = `rgba(${light.shadowRgb}, ${(proj.alpha * 0.72).toFixed(3)})`;
    if (isKnockdown) {
      ctx.beginPath();
      ctx.ellipse(0, -10, 27, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(-5, -8, 4.8, 11, -0.08, 0, Math.PI * 2);
      ctx.ellipse(5, -8, 4.8, 11, 0.08, 0, Math.PI * 2);
      ctx.roundRect(-12, -41, 24, 29, 7);
      ctx.arc(0, -55, 11.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Lightweight projected directional shadow ellipse for performance mode
    ctx.fillStyle = `rgba(${light.shadowRgb}, ${(proj.alpha * 0.68).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(
      x + proj.offsetX * 0.45,
      footY + proj.offsetY * 0.45,
      (isKnockdown ? 34 : 25) * scale * proj.altitudeScale,
      9 * scale * proj.altitudeScale,
      proj.dirX * 0.35,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

export function drawDynamicObstacleShadow(
  ctx: CanvasRenderingContext2D,
  obs: ObstacleRect,
  light: GlobalLightSource,
  highQuality: boolean
): void {
  if (obs.kind === 'water') return;

  const cx = obs.x + obs.w * 0.5;
  const cy = obs.y + obs.h * 0.5;
  const objHeight =
    obs.kind === 'building'
      ? 86
      : obs.kind === 'ship'
      ? 72
      : obs.kind === 'tree'
      ? 68
      : obs.kind === 'ring_wall'
      ? 48
      : 42;

  const proj = computeShadowProjection(cx, cy, 0, objHeight, light);
  const ox = proj.offsetX;
  const oy = proj.offsetY;

  ctx.save();

  if (obs.kind === 'tree') {
    const canopyR = obs.w * 0.46;
    const baseY = obs.y + obs.h * 0.92;
    const canopyCenterY = obs.y + obs.h * 0.48;

    // Trunk shadow connecting base to projected canopy shadow
    ctx.strokeStyle = `rgba(${light.shadowRgb}, ${(light.shadowOpacity * 0.85).toFixed(3)})`;
    ctx.lineWidth = Math.max(8, obs.w * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + ox * 0.72, canopyCenterY + oy * 0.85);
    ctx.stroke();

    // Multi-lobe projected tree foliage shadow
    const sx = cx + ox * 0.82;
    const sy = canopyCenterY + oy * 0.92;
    if (highQuality) {
      ctx.fillStyle = `rgba(${light.shadowRgb}, ${(light.shadowOpacity * 0.38).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, canopyR * 1.18, canopyR * 0.68, proj.dirX * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(${light.shadowRgb}, ${(light.shadowOpacity * 0.82).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(sx - canopyR * 0.2, sy + 2, canopyR * 0.78, canopyR * 0.48, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + canopyR * 0.22, sy + 2, canopyR * 0.74, canopyR * 0.46, 0, 0, Math.PI * 2);
    ctx.ellipse(sx, sy - canopyR * 0.1, canopyR * 0.9, canopyR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (obs.kind === 'ship') {
    const rx = obs.w * 0.5;
    const ry = obs.h * 0.46;
    ctx.fillStyle = `rgba(${light.shadowRgb}, ${(light.shadowOpacity * 0.88).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(cx + ox * 0.68, cy + oy * 0.75, rx * 1.06, ry * 0.96, proj.dirX * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Projected extruded footprint shadow for buildings, rocks, and ring pillars
  const x1 = obs.x + (obs.kind === 'rock' ? 6 : 2);
  const y1 = obs.y + (obs.kind === 'rock' ? 10 : 4);
  const x2 = obs.x + obs.w - (obs.kind === 'rock' ? 6 : 2);
  const y2 = obs.y + obs.h;

  const px1 = x1 + ox;
  const py1 = y1 + oy;
  const px2 = x2 + ox;
  const py2 = y2 + oy;

  const drawProjectedPoly = (alphaMult: number, expand: number) => {
    ctx.fillStyle = `rgba(${light.shadowRgb}, ${(light.shadowOpacity * alphaMult).toFixed(3)})`;
    ctx.beginPath();
    if (ox >= 0) {
      // Light from left -> shadow stretches right & down
      ctx.moveTo(x1 - expand, y1);
      ctx.lineTo(x2 + expand, y1);
      ctx.lineTo(px2 + expand, py1);
      ctx.lineTo(px2 + expand, py2 + expand);
      ctx.lineTo(px1 - expand, py2 + expand);
      ctx.lineTo(x1 - expand, y2);
    } else {
      // Light from right -> shadow stretches left & down
      ctx.moveTo(x1 - expand, y1);
      ctx.lineTo(x2 + expand, y1);
      ctx.lineTo(x2 + expand, y2);
      ctx.lineTo(px2 + expand, py2 + expand);
      ctx.lineTo(px1 - expand, py2 + expand);
      ctx.lineTo(px1 - expand, py1);
    }
    ctx.closePath();
    ctx.fill();
  };

  if (highQuality) {
    drawProjectedPoly(0.32, 6);
  }
  drawProjectedPoly(0.84, 0);
  ctx.restore();
}

export function drawDynamicCollectibleShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bobOffset: number,
  light: GlobalLightSource
): void {
  const alt = Math.max(0, 10 - bobOffset);
  const proj = computeShadowProjection(x, y, alt, 18, light);
  ctx.save();
  ctx.fillStyle = `rgba(${light.shadowRgb}, ${(proj.alpha * 0.78).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(
    x + proj.offsetX * 0.55,
    y + 15 + proj.offsetY * 0.55,
    12 * proj.altitudeScale,
    5 * proj.altitudeScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();
}
