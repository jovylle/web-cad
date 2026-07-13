import { BaseCommand, type CommandContext } from './types'
import type { Vec2 } from '../types'
import { vecSub, vecAdd } from '../types'
import type { Renderer } from '../renderer'

export class MoveCommand extends BaseCommand {
  name = 'move'
  private basePoint: Vec2 | null = null
  private currentPoint: Vec2 | null = null
  private phase: 'select' | 'base' | 'dest' = 'select'

  onActivate(ctx: CommandContext): void {
    const selected = ctx.scene.getSelected()
    if (selected.length === 0) {
      this.phase = 'select'
      ctx.setStatus('MOVE: Select objects (click to select, then press Enter)')
    } else {
      this.phase = 'base'
      this.basePoint = null
      this.currentPoint = null
      ctx.setStatus('MOVE: Specify base point')
    }
  }

  onDeactivate(): void {
    this.phase = 'select'
    this.basePoint = null
    this.currentPoint = null
  }

  onMouseDown(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    if (this.phase === 'select') {
      const threshold = 5 / ctx.renderer.zoom
      const threshold2 = threshold * threshold
      const clicked = ctx.scene.entities.filter(e => {
        if (!e.visible) return false
        const l = ctx.scene.getLayer(e.layer)
        if (l && !l.visible) return false
        const dx = e.start ? e.start.x - point.x : e.center ? e.center.x - point.x : 9999
        const dy = e.start ? e.start.y - point.y : e.center ? e.center.y - point.y : 9999
        return dx * dx + dy * dy < threshold2
      })
      if (clicked.length > 0) {
        ctx.scene.clearSelection()
        ctx.scene.toggleEntitySelection(clicked[0].id)
      }
    } else if (this.phase === 'base') {
      this.basePoint = point
      this.currentPoint = point
      this.phase = 'dest'
      ctx.setStatus('MOVE: Specify destination point')
    } else if (this.phase === 'dest') {
      const selected = ctx.scene.getSelected()
      const offset = vecSub(point, this.basePoint!)
      for (const e of selected) {
        if (e.start) e.start = vecAdd(e.start, offset)
        if (e.end) e.end = vecAdd(e.end, offset)
        if (e.center) e.center = vecAdd(e.center, offset)
        if (e.points) e.points = e.points.map(p => vecAdd(p, offset))
      }
      ctx.scene.notifyChange()
      ctx.finish()
    }
  }

  onMouseMove(point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {
    this.currentPoint = point
  }

  onKeyDown(key: string, ctx: CommandContext): void {
    if (key === 'Escape') {
      if (this.phase === 'dest') {
        this.phase = 'base'
        ctx.setStatus('MOVE: Specify base point')
      } else {
        ctx.finish()
      }
    } else if (key === 'Enter' && this.phase === 'select') {
      const selected = ctx.scene.getSelected()
      if (selected.length > 0) {
        this.phase = 'base'
        ctx.setStatus('MOVE: Specify base point')
      }
    }
  }

  drawPreview(ctx: CanvasRenderingContext2D, renderer: Renderer): void {
    if (this.phase === 'dest' && this.basePoint && this.currentPoint) {
      const selected = renderer.scene.getSelected()
      const offset = vecSub(this.currentPoint, this.basePoint)
      const lw = 1 / renderer.zoom

      ctx.save()
      ctx.strokeStyle = '#00d4ff'
      ctx.lineWidth = lw
      ctx.setLineDash([4 / renderer.zoom, 4 / renderer.zoom])

      for (const e of selected) {
        this.drawEntityPreview(ctx, e, offset)
      }

      ctx.strokeStyle = '#ffaa00'
      ctx.lineWidth = lw
      ctx.setLineDash([])
      ctx.beginPath()
      ctx.moveTo(this.basePoint.x, this.basePoint.y)
      ctx.lineTo(this.currentPoint.x, this.currentPoint.y)
      ctx.stroke()

      ctx.restore()
    }
  }

  private drawEntityPreview(ctx: CanvasRenderingContext2D, e: { type: string; start?: Vec2; end?: Vec2; center?: Vec2; radius?: number; points?: Vec2[] }, offset: Vec2): void {
    switch (e.type) {
      case 'line': {
        if (e.start && e.end) {
          const s = vecAdd(e.start, offset)
          const ep = vecAdd(e.end, offset)
          ctx.beginPath()
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(ep.x, ep.y)
          ctx.stroke()
        }
        break
      }
      case 'circle': {
        if (e.center && e.radius) {
          const c = vecAdd(e.center, offset)
          ctx.beginPath()
          ctx.arc(c.x, c.y, e.radius, 0, Math.PI * 2)
          ctx.stroke()
        }
        break
      }
      case 'rectangle':
      case 'polyline': {
        if (e.points && e.points.length >= 2) {
          ctx.beginPath()
          const p0 = vecAdd(e.points[0], offset)
          ctx.moveTo(p0.x, p0.y)
          for (let i = 1; i < e.points.length; i++) {
            const p = vecAdd(e.points[i], offset)
            ctx.lineTo(p.x, p.y)
          }
          ctx.stroke()
        }
        break
      }
    }
  }
}
