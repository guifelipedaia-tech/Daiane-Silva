import { clamp } from './collision';

export class Camera2D {
  public x = 0;
  public y = 0;
  public zoom = 1;
  private targetZoom = 1;
  private shakeTimer = 0;
  private shakeDuration = 0;
  private shakeIntensity = 0;
  private shakeKickX = 0;
  private shakeKickY = 0;
  private zoomPulseTimer = 0;

  public triggerShake(intensity: number, duration = 0.2, kickDirX = 0, kickDirY = 0): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    if (kickDirX !== 0 || kickDirY !== 0) {
      const mag = Math.hypot(kickDirX, kickDirY) || 1;
      this.shakeKickX = (kickDirX / mag) * intensity * 0.85;
      this.shakeKickY = (kickDirY / mag) * intensity * 0.65;
    }
  }

  public triggerImpactZoom(targetZoom = 1.12, duration = 0.28): void {
    this.targetZoom = targetZoom;
    this.zoomPulseTimer = duration;
  }

  public advanceEffects(dt: number): void {
    this.updateEffects(dt);
  }

  private computeBounds(
    viewW: number,
    viewH: number,
    worldW: number,
    worldH: number,
    zoom: number
  ): { minX: number; maxX: number; minY: number; maxY: number } {
    const visibleW = viewW / Math.max(0.1, zoom);
    const visibleH = viewH / Math.max(0.1, zoom);
    const skyReveal = Math.min(130, visibleH * 0.17);

    let minX = 0;
    let maxX = worldW - visibleW;
    if (visibleW >= worldW) {
      const centeredX = (worldW - visibleW) * 0.5;
      minX = centeredX;
      maxX = centeredX;
    }

    let minY = -skyReveal * 0.72;
    let maxY = worldH - visibleH;
    if (visibleH >= worldH + skyReveal * 0.72) {
      const centeredY = (worldH - skyReveal * 0.65 - visibleH) * 0.5;
      minY = centeredY;
      maxY = centeredY;
    } else if (maxY < minY) {
      maxY = minY;
    }

    return { minX, maxX, minY, maxY };
  }

  public snapTo(
    targetX: number,
    targetY: number,
    viewW: number,
    viewH: number,
    worldW: number,
    worldH: number,
    zoom = 1
  ): void {
    this.targetZoom = zoom;
    this.zoom = zoom;
    const desiredX = targetX - viewW / (2 * this.zoom);
    const desiredY = targetY - viewH / (2 * this.zoom);
    const b = this.computeBounds(viewW, viewH, worldW, worldH, this.zoom);
    this.x = clamp(desiredX, b.minX, b.maxX);
    this.y = clamp(desiredY, b.minY, b.maxY);
  }

  public updateExploration(
    targetX: number,
    targetY: number,
    viewW: number,
    viewH: number,
    worldW: number,
    worldH: number,
    dt: number
  ): void {
    const mobileScale = viewW < 640 ? clamp(viewW / 640, 0.72, 0.94) : 1;
    this.targetZoom = mobileScale;
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 8);

    const desiredX = targetX - viewW / (2 * this.zoom);
    const desiredY = targetY - viewH / (2 * this.zoom);
    const b = this.computeBounds(viewW, viewH, worldW, worldH, this.zoom);

    this.x += (clamp(desiredX, b.minX, b.maxX) - this.x) * Math.min(1, dt * 9);
    this.y += (clamp(desiredY, b.minY, b.maxY) - this.y) * Math.min(1, dt * 9);

    this.updateEffects(dt);
  }

  public updateCombat(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    viewW: number,
    viewH: number,
    arenaW: number,
    arenaH: number,
    allowZoomEffects: boolean,
    dt: number
  ): void {
    const midX = (ax + bx) * 0.5;
    const midY = (ay + by) * 0.5;
    const spread = Math.hypot(bx - ax, by - ay);
    const dxSpread = Math.abs(bx - ax);

    if (this.zoomPulseTimer > 0) {
      this.zoomPulseTimer -= dt;
    } else if (allowZoomEffects || viewW < 760) {
      const desktopZoom = clamp(1.14 - spread / 1100, 0.85, 1.12);
      const fitHorizontal = viewW < 760 ? clamp((viewW - 32) / Math.max(360, dxSpread + 200), 0.52, 1.0) : 1.12;
      const fitVertical = viewH < 480 ? clamp((viewH - 40) / 420, 0.65, 1.0) : 1.12;
      this.targetZoom = allowZoomEffects
        ? Math.min(desktopZoom, fitHorizontal, fitVertical)
        : Math.min(1, fitHorizontal, fitVertical);
    } else {
      this.targetZoom = 1;
    }

    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 6);

    const desiredX = midX - viewW / (2 * this.zoom);
    const desiredY = midY - viewH / (2 * this.zoom);
    const b = this.computeBounds(viewW, viewH, arenaW, arenaH, this.zoom);

    this.x += (clamp(desiredX, b.minX, b.maxX) - this.x) * Math.min(1, dt * 10);
    this.y += (clamp(desiredY, b.minY, b.maxY) - this.y) * Math.min(1, dt * 10);

    this.updateEffects(dt);
  }

  public updateCutsceneFocus(
    focusX: number,
    focusY: number,
    desiredZoom: number,
    viewW: number,
    viewH: number,
    arenaW: number,
    arenaH: number,
    allowZoomEffects: boolean,
    dt: number
  ): void {
    const mobileCap = viewW < 760 ? 1.04 : 1.32;
    this.targetZoom = allowZoomEffects ? clamp(desiredZoom, 0.82, mobileCap) : 1;
    const zoomSmooth = 1 - Math.exp(-dt * 5.2);
    const panSmooth = 1 - Math.exp(-dt * 6.5);

    this.zoom += (this.targetZoom - this.zoom) * zoomSmooth;

    const desiredX = focusX - viewW / (2 * this.zoom);
    const desiredY = focusY - viewH / (2 * this.zoom);
    const b = this.computeBounds(viewW, viewH, arenaW, arenaH, this.zoom);

    this.x += (clamp(desiredX, b.minX, b.maxX) - this.x) * panSmooth;
    this.y += (clamp(desiredY, b.minY, b.maxY) - this.y) * panSmooth;

    this.updateEffects(dt);
  }

  private updateEffects(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = Math.pow(0.03, dt);
      this.shakeKickX *= decay;
      this.shakeKickY *= decay;
      if (this.shakeTimer === 0) {
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.shakeKickX = 0;
        this.shakeKickY = 0;
      }
    }
  }

  public getShakeOffset(): { dx: number; dy: number } {
    if (this.shakeTimer <= 0 || this.shakeIntensity <= 0) {
      return { dx: 0, dy: 0 };
    }
    const envelope = this.shakeDuration > 0 ? clamp(this.shakeTimer / this.shakeDuration, 0.15, 1) : 1;
    const amp = this.shakeIntensity * envelope;
    return {
      dx: (Math.random() - 0.5) * 2 * amp + this.shakeKickX * envelope,
      dy: (Math.random() - 0.5) * 2 * amp + this.shakeKickY * envelope,
    };
  }
}
