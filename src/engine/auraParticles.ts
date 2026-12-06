import { TransformationId } from '../types/game';

export interface AuraParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  swirlFreq: number;
  swirlAmp: number;
  phase: number;
  size: number;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
  kind: 'flame_mote' | 'spark_streak' | 'bolt';
  layer: 'back' | 'front';
  boltOffsets?: Array<{ dx: number; dy: number }>;
}

export interface AuraParticleProfile {
  emitRate: number;
  boltRate: number;
  colors: string[];
  coreColor: string;
  lightningColor: string;
  minRiseSpeed: number;
  maxRiseSpeed: number;
  swirlAmp: number;
  minSize: number;
  maxSize: number;
  spreadX: number;
  hasLightning: boolean;
}

export function getAuraParticleProfile(params: {
  transformation: TransformationId;
  baseKiColor: string;
  auraStyle?: 'chama' | 'eletrica' | 'serena';
  isCharging: boolean;
  isBurstState: boolean;
  bossStage?: number;
}): AuraParticleProfile {
  const {
    transformation,
    baseKiColor,
    auraStyle = 'chama',
    isCharging,
    isBurstState,
    bossStage = 1,
  } = params;

  const intensityBoost = isCharging || isBurstState ? 1.65 : 1.0;

  if (transformation === 'ssj') {
    const hasElec = auraStyle === 'eletrica';
    return {
      emitRate: 36 * intensityBoost,
      boltRate: hasElec ? 8 * intensityBoost : 0,
      colors: ['#EAB308', '#FACC15', '#FDE047', '#FEF08A'],
      coreColor: '#FFFFFF',
      lightningColor: '#FEF08A',
      minRiseSpeed: 150,
      maxRiseSpeed: 265,
      swirlAmp: 42,
      minSize: 3.0,
      maxSize: 6.4,
      spreadX: 30,
      hasLightning: hasElec,
    };
  }

  if (transformation === 'ssj2') {
    return {
      emitRate: 56 * intensityBoost,
      boltRate: 18 * intensityBoost,
      colors: ['#2563EB', '#38BDF8', '#7DD3FC', '#BAE6FD'],
      coreColor: '#E0F2FE',
      lightningColor: '#7DD3FC',
      minRiseSpeed: 195,
      maxRiseSpeed: 335,
      swirlAmp: 58,
      minSize: 3.2,
      maxSize: 6.8,
      spreadX: 34,
      hasLightning: true,
    };
  }

  if (transformation === 'oozaru') {
    return {
      emitRate: 44 * intensityBoost,
      boltRate: 4 * intensityBoost,
      colors: ['#B45309', '#D97706', '#F59E0B', '#FDE68A'],
      coreColor: '#FEF3C7',
      lightningColor: '#FDBA74',
      minRiseSpeed: 135,
      maxRiseSpeed: 230,
      swirlAmp: 38,
      minSize: 3.4,
      maxSize: 7.0,
      spreadX: 34,
      hasLightning: false,
    };
  }

  if (transformation === 'ikari') {
    return {
      emitRate: 46 * intensityBoost,
      boltRate: 6 * intensityBoost,
      colors: ['#15803D', '#22C55E', '#84CC16', '#FEF08A'],
      coreColor: '#FEF9C3',
      lightningColor: '#FDE047',
      minRiseSpeed: 165,
      maxRiseSpeed: 280,
      swirlAmp: 46,
      minSize: 3.1,
      maxSize: 6.6,
      spreadX: 32,
      hasLightning: false,
    };
  }

  if (transformation === 'ssj3') {
    return {
      emitRate: 66 * intensityBoost,
      boltRate: 20 * intensityBoost,
      colors: ['#D97706', '#F59E0B', '#FACC15', '#FEF08A'],
      coreColor: '#FFFFFF',
      lightningColor: '#FEF08A',
      minRiseSpeed: 215,
      maxRiseSpeed: 360,
      swirlAmp: 64,
      minSize: 3.4,
      maxSize: 7.2,
      spreadX: 38,
      hasLightning: true,
    };
  }

  if (transformation === 'divino_cosmico') {
    return {
      emitRate: 74 * intensityBoost,
      boltRate: 22 * intensityBoost,
      colors: ['#7E22CE', '#A855F7', '#38BDF8', '#E0F2FE'],
      coreColor: '#FFFFFF',
      lightningColor: '#E0F2FE',
      minRiseSpeed: 235,
      maxRiseSpeed: 385,
      swirlAmp: 68,
      minSize: 3.5,
      maxSize: 7.6,
      spreadX: 40,
      hasLightning: true,
    };
  }

  // Base form or Boss multi-stage aura
  const activeBossAura = bossStage >= 2;
  if (!isCharging && !isBurstState && !activeBossAura) {
    return {
      emitRate: 0,
      boltRate: 0,
      colors: [baseKiColor],
      coreColor: '#FFFFFF',
      lightningColor: '#E0F2FE',
      minRiseSpeed: 85,
      maxRiseSpeed: 145,
      swirlAmp: 20,
      minSize: 2.2,
      maxSize: 4.2,
      spreadX: 22,
      hasLightning: false,
    };
  }

  const hasElec = auraStyle === 'eletrica' || bossStage >= 3;
  const baseRate = activeBossAura ? 28 * (bossStage >= 3 ? 1.5 : 1.0) : 32;
  return {
    emitRate: baseRate * (isCharging || isBurstState ? 1.25 : 1.0),
    boltRate: hasElec ? 9 : 0,
    colors: [baseKiColor, '#E0F2FE', baseKiColor],
    coreColor: '#FFFFFF',
    lightningColor: activeBossAura ? baseKiColor : '#BAE6FD',
    minRiseSpeed: 95,
    maxRiseSpeed: 180,
    swirlAmp: 28,
    minSize: 2.4,
    maxSize: 4.8,
    spreadX: 25,
    hasLightning: hasElec,
  };
}

function buildJaggedBoltOffsets(scale: number): Array<{ dx: number; dy: number }> {
  const segs = 3 + (Math.random() > 0.45 ? 1 : 0);
  const pts: Array<{ dx: number; dy: number }> = [{ dx: 0, dy: 0 }];
  let cx = 0;
  let cy = 0;
  const dirY = Math.random() > 0.2 ? -1 : 1;
  for (let i = 0; i < segs; i++) {
    cx += (Math.random() - 0.5) * 24 * scale;
    cy += dirY * (9 + Math.random() * 11) * scale;
    pts.push({ dx: cx, dy: cy });
  }
  return pts;
}

export class AuraParticleSystem {
  private particles: AuraParticle[] = [];
  private emitAccum = new Map<string, number>();
  private boltAccum = new Map<string, number>();
  private static readonly MAX_PARTICLES = 280;

  public clear(): void {
    this.particles = [];
    this.emitAccum.clear();
    this.boltAccum.clear();
  }

  public emitForCharacter(
    entityKey: string,
    params: {
      x: number;
      y: number;
      isFlying: boolean;
      transformation: TransformationId;
      baseKiColor: string;
      auraStyle?: 'chama' | 'eletrica' | 'serena';
      isCharging: boolean;
      isBurstState: boolean;
      bossStage?: number;
    },
    dt: number,
    qualityMult: number
  ): void {
    const profile = getAuraParticleProfile(params);
    if (profile.emitRate <= 0 && profile.boltRate <= 0) return;

    const floatOffsetY = params.isFlying ? -15 : 0;
    const baseY = params.y + floatOffsetY;

    // 1. Flame motes & rising Ki sparks
    if (profile.emitRate > 0) {
      const nextAccum = (this.emitAccum.get(entityKey) ?? 0) + profile.emitRate * qualityMult * dt;
      const count = Math.floor(nextAccum);
      this.emitAccum.set(entityKey, nextAccum - count);

      for (let i = 0; i < count; i++) {
        if (this.particles.length >= AuraParticleSystem.MAX_PARTICLES) break;
        const isSpark = Math.random() < 0.36;
        const spawnX = params.x + (Math.random() - 0.5) * 2 * profile.spreadX;
        const spawnY = baseY + 22 - Math.random() * 44;
        const rise =
          profile.minRiseSpeed + Math.random() * (profile.maxRiseSpeed - profile.minRiseSpeed);
        const life = isSpark ? 0.24 + Math.random() * 0.22 : 0.32 + Math.random() * 0.28;
        const color = profile.colors[Math.floor(Math.random() * profile.colors.length)];

        this.particles.push({
          x: spawnX,
          y: spawnY,
          vx: (spawnX - params.x) * 0.65 + (Math.random() - 0.5) * 26,
          vy: -rise,
          swirlFreq: 6 + Math.random() * 7,
          swirlAmp: profile.swirlAmp * (0.65 + Math.random() * 0.65),
          phase: Math.random() * Math.PI * 2,
          size: profile.minSize + Math.random() * (profile.maxSize - profile.minSize),
          color,
          coreColor: profile.coreColor,
          life,
          maxLife: life,
          kind: isSpark ? 'spark_streak' : 'flame_mote',
          layer: isSpark || Math.random() < 0.42 ? 'front' : 'back',
        });
      }
    }

    // 2. Bio-electric lightning arcs (SSJ2 / Ultimate / Electric Aura)
    if (profile.hasLightning && profile.boltRate > 0) {
      const nextBolt = (this.boltAccum.get(entityKey) ?? 0) + profile.boltRate * qualityMult * dt;
      const boltCount = Math.floor(nextBolt);
      this.boltAccum.set(entityKey, nextBolt - boltCount);

      const boltScale = params.transformation === 'divino_cosmico' || params.transformation === 'ssj3' ? 1.18 : 1.05;
      for (let i = 0; i < boltCount; i++) {
        if (this.particles.length >= AuraParticleSystem.MAX_PARTICLES) break;
        const ang = Math.random() * Math.PI * 2;
        const rx = Math.cos(ang) * (16 + Math.random() * 18);
        const ry = -16 + Math.sin(ang) * (20 + Math.random() * 24);
        const life = 0.085 + Math.random() * 0.075;
        this.particles.push({
          x: params.x + rx,
          y: baseY + ry,
          vx: (Math.random() - 0.5) * 22,
          vy: -35 - Math.random() * 45,
          swirlFreq: 0,
          swirlAmp: 0,
          phase: 0,
          size: params.transformation === 'ssj2' ? 2.2 : 2.0,
          color: profile.lightningColor,
          coreColor: '#FFFFFF',
          life,
          maxLife: life,
          kind: 'bolt',
          layer: Math.random() < 0.65 ? 'front' : 'back',
          boltOffsets: buildJaggedBoltOffsets(boltScale),
        });
      }
    }
  }

  public emitTransformationBurst(
    x: number,
    y: number,
    isFlying: boolean,
    transformation: TransformationId,
    baseKiColor: string,
    qualityMult: number
  ): void {
    const profile = getAuraParticleProfile({
      transformation,
      baseKiColor,
      isCharging: true,
      isBurstState: true,
    });
    const baseY = y + (isFlying ? -15 : 0) - 14;
    const total = Math.max(
      14,
      Math.round(
        (transformation === 'divino_cosmico' || transformation === 'ssj3' ? 48 : 38) * qualityMult
      )
    );

    for (let i = 0; i < total; i++) {
      if (this.particles.length >= AuraParticleSystem.MAX_PARTICLES) break;
      const ang = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 110 + Math.random() * 260;
      const life = 0.34 + Math.random() * 0.3;
      const color = profile.colors[i % profile.colors.length];
      this.particles.push({
        x: x + Math.cos(ang) * 14,
        y: baseY + Math.sin(ang) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.72 - 95,
        swirlFreq: 8,
        swirlAmp: profile.swirlAmp * 0.5,
        phase: Math.random() * Math.PI * 2,
        size: profile.maxSize * (0.7 + Math.random() * 0.55),
        color,
        coreColor: profile.coreColor,
        life,
        maxLife: life,
        kind: i % 2 === 0 ? 'flame_mote' : 'spark_streak',
        layer: i % 3 === 0 ? 'back' : 'front',
      });
    }

    if (profile.hasLightning) {
      const boltTotal = Math.max(4, Math.round(10 * qualityMult));
      for (let i = 0; i < boltTotal; i++) {
        if (this.particles.length >= AuraParticleSystem.MAX_PARTICLES) break;
        const ang = (i / boltTotal) * Math.PI * 2;
        this.particles.push({
          x: x + Math.cos(ang) * 28,
          y: baseY + Math.sin(ang) * 30,
          vx: Math.cos(ang) * 45,
          vy: -55,
          swirlFreq: 0,
          swirlAmp: 0,
          phase: 0,
          size: 2.5,
          color: profile.lightningColor,
          coreColor: '#FFFFFF',
          life: 0.16,
          maxLife: 0.16,
          kind: 'bolt',
          layer: 'front',
          boltOffsets: buildJaggedBoltOffsets(1.35),
        });
      }
    }
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      const age = pt.maxLife - pt.life;
      const swirlVx =
        pt.swirlAmp > 0 ? Math.cos(pt.phase + age * pt.swirlFreq) * pt.swirlAmp : 0;
      pt.x += (pt.vx + swirlVx) * dt;
      pt.y += pt.vy * dt;
      if (pt.kind !== 'bolt') {
        pt.vy -= 55 * dt; // Buoyant upward Ki lift
        pt.vx *= Math.pow(0.45, dt);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, layer: 'back' | 'front'): void {
    if (this.particles.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const pt of this.particles) {
      if (pt.layer !== layer) continue;
      const ratio = Math.max(0, Math.min(1, pt.life / pt.maxLife));

      if (pt.kind === 'bolt' && pt.boltOffsets && pt.boltOffsets.length >= 2) {
        ctx.globalAlpha = Math.min(1, ratio * 1.35);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'miter';

        // Outer electric blue / Ki glow stroke
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = pt.size * 1.9;
        ctx.beginPath();
        ctx.moveTo(pt.x + pt.boltOffsets[0].dx, pt.y + pt.boltOffsets[0].dy);
        for (let k = 1; k < pt.boltOffsets.length; k++) {
          ctx.lineTo(pt.x + pt.boltOffsets[k].dx, pt.y + pt.boltOffsets[k].dy);
        }
        ctx.stroke();

        // Crisp bright white lightning core
        ctx.strokeStyle = pt.coreColor;
        ctx.lineWidth = Math.max(1, pt.size * 0.72);
        ctx.stroke();
        continue;
      }

      if (pt.kind === 'spark_streak') {
        const len = Math.max(6, Math.hypot(pt.vx, pt.vy) * 0.045) * (0.45 + 0.55 * ratio);
        const ang = Math.atan2(pt.vy, pt.vx);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(ang);
        ctx.globalAlpha = ratio * 0.88;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.5, pt.size * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(len * 0.35, 0);
        ctx.stroke();

        ctx.strokeStyle = pt.coreColor;
        ctx.lineWidth = Math.max(0.8, pt.size * 0.22);
        ctx.beginPath();
        ctx.moveTo(-len * 0.45, 0);
        ctx.lineTo(len * 0.35, 0);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // 'flame_mote': rising anime flame wisp teardrop
      const r = Math.max(0.8, pt.size * (0.45 + 0.55 * ratio));
      ctx.globalAlpha = ratio * 0.72;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - r * 1.65);
      ctx.quadraticCurveTo(pt.x + r * 0.95, pt.y, pt.x, pt.y + r * 0.85);
      ctx.quadraticCurveTo(pt.x - r * 0.95, pt.y, pt.x, pt.y - r * 1.65);
      ctx.fill();

      ctx.globalAlpha = ratio * 0.52;
      ctx.fillStyle = pt.coreColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y + r * 0.1, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
