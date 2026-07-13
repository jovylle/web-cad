import { BaseCommand, type CommandContext } from './types'
import type { Vec2 } from '../types'
import { hitTestEntity } from '../entity'

export class SelectCommand extends BaseCommand {
  name = 'select'
  private mouseDownPoint: Vec2 | null = null
  private isDragging = false

  onActivate(ctx: CommandContext): void {
    ctx.setStatus('Select objects — click to select, drag for window')
  }

  onMouseDown(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    this.mouseDownPoint = point
    this.isDragging = false

    const threshold = 5 / ctx.renderer.zoom
    const clicked = ctx.scene.entities.filter(
      e => e.visible && hitTestEntity(e, point, threshold)
    )

    if (clicked.length > 0) {
      const top = clicked[clicked.length - 1]
      if (!_e.shiftKey) ctx.scene.clearSelection()
      ctx.scene.toggleEntitySelection(top.id)
    } else {
      if (!_e.shiftKey) ctx.scene.clearSelection()
    }
  }

  onMouseMove(point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {
    if (this.mouseDownPoint) {
      const dx = point.x - this.mouseDownPoint.x
      const dy = point.y - this.mouseDownPoint.y
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        this.isDragging = true
      }
    }
  }

  onMouseUp(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    if (this.isDragging && this.mouseDownPoint) {
      const minX = Math.min(this.mouseDownPoint.x, point.x)
      const minY = Math.min(this.mouseDownPoint.y, point.y)
      const maxX = Math.max(this.mouseDownPoint.x, point.x)
      const maxY = Math.max(this.mouseDownPoint.y, point.y)

      ctx.scene.clearSelection()
      for (const e of ctx.scene.entities) {
        if (!e.visible) continue
        const eb = getEntityBBox(e)
        if (eb.minX >= minX && eb.minY >= minY && eb.maxX <= maxX && eb.maxY <= maxY) {
          e.selected = true
        }
      }
      ctx.scene.notifyChange()
    }
    this.mouseDownPoint = null
    this.isDragging = false
  }

  onKeyDown(key: string, ctx: CommandContext): void {
    if (key === 'Escape') {
      ctx.scene.clearSelection()
    }
  }
}

function getEntityBBox(entity: { type: string; start?: Vec2; end?: Vec2; center?: Vec2; radius?: number; points?: Vec2[] }) {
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
    default:
      return { minX: 0, minY: 0, maxX: 0, maxY: 0 }
  }
}
