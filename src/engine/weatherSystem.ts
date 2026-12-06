import { RegionId, SagaPeriod, WeatherKind } from '../types/game';

export interface WeatherProfile {
  kind: WeatherKind;
  label: string;
  tintColor: string;
  tintAlpha: number;
  windX: number;
  rainDensity: number;
  windParticles: number;
  hasLightning: boolean;
}

interface WeatherDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  size: number;
  life: number;
  maxLife: number;
  kind: 'rain' | 'leaf' | 'petal' | 'dust' | 'ash' | 'spark' | 'splash';
  rot: number;
  vRot: number;
  color: string;
}

export function getSagaFromProgress(storyChapterIndex: number, storyFlags: string[]): SagaPeriod {
  if (storyFlags.includes('arc_babidi_open') || storyChapterIndex >= 21) {
    return 'majin';
  }
  if (storyChapterIndex >= 18) {
    return 'torneio';
  }
  return 'cotidiano';
}

export function getRegionWeatherProfile(regionId: RegionId, saga: SagaPeriod): WeatherProfile {
  if (regionId === 'sala_do_tempo') {
    return {
      kind: 'ventania',
      label: 'Vazio Branco · Gravidade 10x',
      tintColor: '#E0F2FE',
      tintAlpha: 0.04,
      windX: 90,
      rainDensity: 0,
      windParticles: 16,
      hasLightning: false,
    };
  }
  if (regionId === 'interior_boo') {
    return {
      kind: 'tempestade_majin',
      label: 'Atmosfera Orgânica de Majin Boo',
      tintColor: '#831843',
      tintAlpha: 0.22,
      windX: -75,
      rainDensity: 0,
      windParticles: 24,
      hasLightning: false,
    };
  }
  if (regionId === 'planeta_kaioh') {
    return {
      kind: 'brisa_folhas',
      label: 'Aura Sagrada dos Senhores Kaioh',
      tintColor: '#A855F7',
      tintAlpha: 0.06,
      windX: 110,
      rainDensity: 0,
      windParticles: 22,
      hasLightning: saga === 'majin',
    };
  }

  if (saga === 'majin') {
    switch (regionId) {
      case 'terras_babidi':
        return {
          kind: 'tempestade_majin',
          label: 'Tempestade Sombria Majin',
          tintColor: '#1E1B4B',
          tintAlpha: 0.24,
          windX: -240,
          rainDensity: 95,
          windParticles: 34,
          hasLightning: true,
        };
      case 'montanhas':
        return {
          kind: 'tempestade_majin',
          label: 'Tempestade de Raios no Cânion',
          tintColor: '#0F172A',
          tintAlpha: 0.2,
          windX: -210,
          rainDensity: 80,
          windParticles: 24,
          hasLightning: true,
        };
      case 'cidade_satan':
      case 'florestas':
        return {
          kind: 'chuva',
          label: 'Chuva Pesada · Crise Majin',
          tintColor: '#0F172A',
          tintAlpha: 0.16,
          windX: -140,
          rainDensity: 75,
          windParticles: 16,
          hasLightning: false,
        };
      case 'ilha_kame':
        return {
          kind: 'chuva_leve',
          label: 'Garoa Nublada no Mar',
          tintColor: '#0C4A6E',
          tintAlpha: 0.12,
          windX: -95,
          rainDensity: 45,
          windParticles: 10,
          hasLightning: false,
        };
      default:
        return {
          kind: 'ventania',
          label: 'Ventos Sombrios de Tensão',
          tintColor: '#1E1B4B',
          tintAlpha: 0.12,
          windX: -195,
          rainDensity: 0,
          windParticles: 32,
          hasLightning: false,
        };
    }
  }

  if (saga === 'torneio') {
    switch (regionId) {
      case 'arena_torneio':
        return {
          kind: 'ventania',
          label: 'Ventos de Batalha · Torneio',
          tintColor: '#F59E0B',
          tintAlpha: 0.04,
          windX: 165,
          rainDensity: 0,
          windParticles: 26,
          hasLightning: false,
        };
      case 'florestas':
        return {
          kind: 'chuva',
          label: 'Chuva Costeira na Mata',
          tintColor: '#064E3B',
          tintAlpha: 0.14,
          windX: -115,
          rainDensity: 70,
          windParticles: 14,
          hasLightning: false,
        };
      case 'montanhas':
        return {
          kind: 'chuva_leve',
          label: 'Chuva Fina nas Rochas',
          tintColor: '#1E293B',
          tintAlpha: 0.1,
          windX: -120,
          rainDensity: 42,
          windParticles: 14,
          hasLightning: false,
        };
      case 'cidade_satan':
      case 'escola_estrela_laranja':
      case 'area_residencial':
        return {
          kind: 'brisa_folhas',
          label: 'Brisa Dourada de Festival',
          tintColor: '#F59E0B',
          tintAlpha: 0.03,
          windX: 115,
          rainDensity: 0,
          windParticles: 22,
          hasLightning: false,
        };
      default:
        return {
          kind: 'limpo',
          label: 'Céu Aberto do Torneio',
          tintColor: '#0EA5E9',
          tintAlpha: 0,
          windX: 70,
          rainDensity: 0,
          windParticles: 8,
          hasLightning: false,
        };
    }
  }

  // Saga Cotidiano & Treinamento
  switch (regionId) {
    case 'escola_estrela_laranja':
      return {
        kind: 'brisa_folhas',
        label: 'Brisa com Pétalas e Folhas',
        tintColor: '#FDE047',
        tintAlpha: 0.03,
        windX: 95,
        rainDensity: 0,
        windParticles: 20,
        hasLightning: false,
      };
    case 'area_residencial':
      return {
        kind: 'brisa_folhas',
        label: 'Brisa Suave do Vale Paozu',
        tintColor: '#86EFAC',
        tintAlpha: 0.02,
        windX: 80,
        rainDensity: 0,
        windParticles: 18,
        hasLightning: false,
      };
    case 'florestas':
      return {
        kind: 'chuva_leve',
        label: 'Chuva Leve na Floresta',
        tintColor: '#064E3B',
        tintAlpha: 0.12,
        windX: -75,
        rainDensity: 52,
        windParticles: 14,
        hasLightning: false,
      };
    case 'montanhas':
      return {
        kind: 'ventania',
        label: 'Ventania & Poeira do Cânion',
        tintColor: '#7C2D12',
        tintAlpha: 0.08,
        windX: -190,
        rainDensity: 0,
        windParticles: 30,
        hasLightning: false,
      };
    case 'ilha_kame':
      return {
        kind: 'brisa_folhas',
        label: 'Brisa Marítima Tropical',
        tintColor: '#38BDF8',
        tintAlpha: 0.02,
        windX: 105,
        rainDensity: 0,
        windParticles: 12,
        hasLightning: false,
      };
    case 'terras_babidi':
      return {
        kind: 'tempestade_majin',
        label: 'Tempestade Sombria Majin',
        tintColor: '#1E1B4B',
        tintAlpha: 0.22,
        windX: -220,
        rainDensity: 85,
        windParticles: 30,
        hasLightning: true,
      };
    default:
      return {
        kind: 'limpo',
        label: 'Céu Claro & Brisa Leve',
        tintColor: '#38BDF8',
        tintAlpha: 0,
        windX: 60,
        rainDensity: 0,
        windParticles: 10,
        hasLightning: false,
      };
  }
}

export class WeatherSystem {
  private particles: WeatherDrop[] = [];
  private lightningTimer = 3.5;
  private lightningFlash = 0;

  clear(): void {
    this.particles.length = 0;
    this.lightningFlash = 0;
  }

  update(
    dt: number,
    profile: WeatherProfile,
    viewW: number,
    viewH: number,
    qualityMult: number
  ): void {
    const targetRain = Math.round(profile.rainDensity * qualityMult);
    const targetWind = Math.round(profile.windParticles * qualityMult);

    // Spawn rain streaks across screen space
    let currentRain = 0;
    let currentWind = 0;
    for (const p of this.particles) {
      if (p.kind === 'rain') currentRain++;
      else if (p.kind !== 'splash') currentWind++;
    }

    const spawnRain = Math.min(8, Math.max(0, targetRain - currentRain));
    for (let i = 0; i < spawnRain; i++) {
      const speed = 560 + Math.random() * 240;
      this.particles.push({
        x: Math.random() * (viewW + 240) - 120,
        y: -20 - Math.random() * viewH * 0.35,
        vx: profile.windX * 1.15 + (Math.random() - 0.5) * 28,
        vy: speed,
        len: 14 + Math.random() * 14,
        size: 1.3 + Math.random() * 0.8,
        life: 0.8 + Math.random() * 0.9,
        maxLife: 1.5,
        kind: 'rain',
        rot: 0,
        vRot: 0,
        color:
          profile.kind === 'tempestade_majin'
            ? 'rgba(196, 181, 253, 0.58)'
            : 'rgba(186, 230, 253, 0.55)',
      });
    }

    const spawnWind = Math.min(3, Math.max(0, targetWind - currentWind));
    for (let i = 0; i < spawnWind; i++) {
      const dir = profile.windX >= 0 ? 1 : -1;
      const startX = dir > 0 ? -30 : viewW + 30;
      const isLeaf = profile.kind === 'brisa_folhas';
      const isAsh = profile.kind === 'tempestade_majin';
      const isSpark = profile.kind === 'ventania' && profile.tintColor === '#F59E0B';
      const kind: WeatherDrop['kind'] = isAsh
        ? 'ash'
        : isSpark
        ? 'spark'
        : isLeaf
        ? Math.random() > 0.35
          ? 'leaf'
          : 'petal'
        : 'dust';

      const color =
        kind === 'petal'
          ? '#F9A8D4'
          : kind === 'leaf'
          ? '#4ADE80'
          : kind === 'ash'
          ? '#C084FC'
          : kind === 'spark'
          ? '#FDE047'
          : 'rgba(253, 230, 138, 0.65)';

      this.particles.push({
        x: Math.random() < 0.35 ? Math.random() * viewW : startX,
        y: Math.random() * viewH,
        vx: profile.windX * (0.75 + Math.random() * 0.65),
        vy: (isLeaf ? 22 : 8) + (Math.random() - 0.35) * 34,
        len: 0,
        size: kind === 'dust' ? 2 + Math.random() * 2.2 : 3.2 + Math.random() * 2.6,
        life: 2.5 + Math.random() * 2.5,
        maxLife: 4.5,
        kind,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 4.5,
        color,
      });
    }

    // Lightning flashes during severe storms
    if (profile.hasLightning) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.24;
        this.lightningTimer = 4.2 + Math.random() * 6.5;
      }
    }
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.life -= dt;

      if (p.kind === 'rain' && (p.y > viewH || p.life <= 0)) {
        if (p.y <= viewH + 20 && Math.random() < 0.38) {
          this.particles.push({
            x: p.x,
            y: Math.min(viewH - 8, 90 + Math.random() * (viewH - 110)),
            vx: 0,
            vy: 0,
            len: 0,
            size: 2,
            life: 0.24,
            maxLife: 0.24,
            kind: 'splash',
            rot: 0,
            vRot: 0,
            color: p.color,
          });
        }
        this.particles.splice(i, 1);
        continue;
      }

      if (
        p.life <= 0 ||
        p.x < -80 ||
        p.x > viewW + 80 ||
        p.y < -80 ||
        p.y > viewH + 80
      ) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, profile: WeatherProfile, viewW: number, viewH: number): void {
    // Atmospheric weather tint
    if (profile.tintAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = profile.tintAlpha;
      ctx.fillStyle = profile.tintColor;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    // Subtle wind speed streaks when windy
    if (profile.kind === 'ventania' || profile.kind === 'tempestade_majin') {
      ctx.save();
      ctx.strokeStyle =
        profile.kind === 'tempestade_majin'
          ? 'rgba(196, 181, 253, 0.16)'
          : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.4;
      const now = performance.now() * 0.001;
      for (let i = 0; i < 6; i++) {
        const speed = profile.windX * 1.8;
        const px = ((now * speed + i * 270) % (viewW + 220) + (viewW + 220)) % (viewW + 220) - 110;
        const py = 95 + ((i * 137) % Math.max(120, viewH - 150));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + (profile.windX >= 0 ? 75 : -75), py + 6);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Weather particles
    for (const p of this.particles) {
      ctx.save();
      if (p.kind === 'rain') {
        const ang = Math.atan2(p.vy, p.vx);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(ang) * p.len, p.y - Math.sin(ang) * p.len);
        ctx.stroke();
      } else if (p.kind === 'splash') {
        const prog = 1 - p.life / p.maxLife;
        ctx.globalAlpha = (1 - prog) * 0.6;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 2 + prog * 9, 1 + prog * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'leaf' || p.kind === 'petal') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(0.85, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = Math.min(0.75, p.life * 0.8);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Lightning flash overlay
    if (this.lightningFlash > 0) {
      ctx.save();
      ctx.globalAlpha = (this.lightningFlash / 0.24) * 0.34;
      ctx.fillStyle = '#E0E7FF';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }
  }
}
