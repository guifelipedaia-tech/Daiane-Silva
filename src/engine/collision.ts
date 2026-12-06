import { ObstacleRect } from '../types/game';

export interface CircleEntity {
  x: number;
  y: number;
  radius: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function circleIntersectsRect(
  cx: number,
  cy: number,
  cr: number,
  rect: { x: number; y: number; w: number; h: number }
): boolean {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

export function resolveObstacleCollisions(
  entity: CircleEntity,
  obstacles: ObstacleRect[],
  worldWidth: number,
  worldHeight: number,
  isFlying: boolean
): void {
  const pad = entity.radius + 8;
  const minTopY = Math.max(pad + 30, 56);
  entity.x = clamp(entity.x, pad, worldWidth - pad);
  entity.y = clamp(entity.y, minTopY, worldHeight - pad);

  for (const obs of obstacles) {
    // When flying high, player can pass over water and low rocks, but not tall buildings/walls
    if (isFlying && (obs.kind === 'water' || obs.kind === 'rock')) {
      continue;
    }
    const closestX = clamp(entity.x, obs.x, obs.x + obs.w);
    const closestY = clamp(entity.y, obs.y, obs.y + obs.h);
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < entity.radius * entity.radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const overlap = entity.radius - dist;
        entity.x += (dx / dist) * overlap;
        entity.y += (dy / dist) * overlap;
      } else {
        // Center is inside rect: push out nearest edge
        const leftPen = entity.x - obs.x;
        const rightPen = obs.x + obs.w - entity.x;
        const topPen = entity.y - obs.y;
        const bottomPen = obs.y + obs.h - entity.y;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) entity.x = obs.x - entity.radius;
        else if (minPen === rightPen) entity.x = obs.x + obs.w + entity.radius;
        else if (minPen === topPen) entity.y = obs.y - entity.radius;
        else entity.y = obs.y + obs.h + entity.radius;
      }
    }
  }
}
