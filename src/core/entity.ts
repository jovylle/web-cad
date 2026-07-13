import type { EntityType, Vec2, BBox } from './types'
import { vecDist, pointToLineDist } from './types'

let nextId = 0

export function generateId(): string {
  return `e${nextId++}`
}

export function resetIdCounter(): void {
  nextId = 0
}

export interface Entity {
  id: string
  type: EntityType
  layer: string
  color: string
  selected: boolean
  visible: boolean
  start?: Vec2
  end?: Vec2
  center?: Vec2
  radius?: number
  points?: Vec2[]
}

export function createLine(start: Vec2, end: Vec2, layer: string, color: string): Entity {
  return { id: generateId(), type: 'line', layer, color, selected: false, visible: true, start, end }
}

export function createCircle(center: Vec2, radius: number, layer: string, color: string): Entity {
  return { id: generateId(), type: 'circle', layer, color, selected: false, visible: true, center, radius }
}

export function createRectangle(p1: Vec2, p2: Vec2, layer: string, color: string): Entity {
  return { id: generateId(), type: 'rectangle', layer, color, selected: false, visible: true, points: [p1, p2] }
}

export function createPolyline(points: Vec2[], layer: string, color: string): Entity {
  return { id: generateId(), type: 'polyline', layer, color, selected: false, visible: true, points: [...points] }
}

export function getEntityBBox(entity: Entity): BBox {
  switch (entity.type) {
    case 'line': {
      const s = entity.start!
      const e = entity.end!
      return { minX: Math.min(s.x, e.x), minY: Math.min(s.y, e.y), maxX: Math.max(s.x, e.x), maxY: Math.max(s.y, e.y) }
    }
    case 'circle': {
      const c = entity.center!
      const r = entity.radius!
      return { minX: c.x - r, minY: c.y - r, maxX: c.x + r, maxY: c.y + r }
    }
    case 'rectangle':
    case 'polyline': {
      const pts = entity.points!
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      for (const p of pts) {
        minX = Math.min(minX, p.x); minY = Math.min(minY, p.y)
        maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y)
      }
      return { minX, minY, maxX, maxY }
    }
  }
}

export function hitTestEntity(entity: Entity, point: Vec2, threshold: number): boolean {
  const bb = getEntityBBox(entity)
  if (point.x < bb.minX - threshold || point.x > bb.maxX + threshold ||
      point.y < bb.minY - threshold || point.y > bb.maxY + threshold) {
    return false
  }
  switch (entity.type) {
    case 'line':
      return pointToLineDist(point, entity.start!, entity.end!) <= threshold
    case 'circle':
      return Math.abs(vecDist(point, entity.center!) - entity.radius!) <= threshold
    case 'rectangle': {
      const [p1, p2] = entity.points!
      const corners: [Vec2, Vec2][] = [
        [p1, { x: p2.x, y: p1.y }],
        [{ x: p2.x, y: p1.y }, p2],
        [p2, { x: p1.x, y: p2.y }],
        [{ x: p1.x, y: p2.y }, p1],
      ]
      for (const [a, b] of corners) {
        if (pointToLineDist(point, a, b) <= threshold) return true
      }
      return false
    }
    case 'polyline': {
      const pts = entity.points!
      for (let i = 0; i < pts.length - 1; i++) {
        if (pointToLineDist(point, pts[i], pts[i + 1]) <= threshold) return true
      }
      return false
    }
  }
}
