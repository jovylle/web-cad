import type { Vec2 } from './types'
import { vecDist, vecMid } from './types'
import type { Scene } from './scene'

export interface SnapResult {
  point: Vec2
  type: string
}

export class SnapEngine {
  gridSnap = true
  gridSpacing = 10
  endpointSnap = true
  midpointSnap = true
  intersectionSnap = false
  snapThreshold = 15
  private scene: Scene

  constructor(scene: Scene) {
    this.scene = scene
  }

  snap(point: Vec2, zoom: number): SnapResult | null {
    const threshold = this.snapThreshold / zoom

    let best: { point: Vec2; type: string; dist: number } | null = null

    if (this.endpointSnap || this.midpointSnap) {
      for (const entity of this.scene.entities) {
        if (!entity.visible) continue
        const layer = this.scene.getLayer(entity.layer)
        if (layer && !layer.visible) continue

        if (this.endpointSnap) {
          const endPoints = this.getEntityEndpoints(entity)
          for (const ep of endPoints) {
            const d = vecDist(point, ep)
            if (d < threshold && (!best || d < best.dist)) {
              best = { point: ep, type: 'Endpoint', dist: d }
            }
          }
        }

        if (this.midpointSnap) {
          const midPoints = this.getEntityMidpoints(entity)
          for (const mp of midPoints) {
            const d = vecDist(point, mp)
            if (d < threshold && (!best || d < best.dist)) {
              best = { point: mp, type: 'Midpoint', dist: d }
            }
          }
        }
      }
    }

    if (best) return { point: best.point, type: best.type }

    if (this.gridSnap) {
      return {
        point: {
          x: Math.round(point.x / this.gridSpacing) * this.gridSpacing,
          y: Math.round(point.y / this.gridSpacing) * this.gridSpacing,
        },
        type: 'Grid',
      }
    }

    return null
  }

  private getEntityEndpoints(entity: { type: string; start?: Vec2; end?: Vec2; center?: Vec2; points?: Vec2[] }): Vec2[] {
    switch (entity.type) {
      case 'line':
        return entity.start && entity.end ? [entity.start, entity.end] : []
      case 'circle':
        return entity.center ? [entity.center] : []
      case 'rectangle':
      case 'polyline': {
        if (!entity.points || entity.points.length === 0) return []
        return [entity.points[0], entity.points[entity.points.length - 1]]
      }
      default:
        return []
    }
  }

  private getEntityMidpoints(entity: { type: string; start?: Vec2; end?: Vec2; center?: Vec2; points?: Vec2[] }): Vec2[] {
    switch (entity.type) {
      case 'line':
        return entity.start && entity.end ? [vecMid(entity.start, entity.end)] : []
      case 'circle':
        return entity.center ? [entity.center] : []
      case 'rectangle':
      case 'polyline': {
        if (!entity.points || entity.points.length < 2) return []
        const mids: Vec2[] = []
        for (let i = 0; i < entity.points.length - 1; i++) {
          mids.push(vecMid(entity.points[i], entity.points[i + 1]))
        }
        return mids
      }
      default:
        return []
    }
  }
}
