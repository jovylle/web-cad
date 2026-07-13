import { BaseCommand, type CommandContext } from './types'
import type { Vec2 } from '../types'
import type { Renderer } from '../renderer'
import { createPolyline } from '../entity'

export class PolylineCommand extends BaseCommand {
  name = 'polyline'
  points: Vec2[] = []
  currentPoint: Vec2 | null = null
  private active = false

  onActivate(ctx: CommandContext): void {
    this.points = []
    this.currentPoint = null
    this.active = false
    ctx.setStatus('POLYLINE: Specify first point')
  }

  onDeactivate(): void {
    this.points = []
    this.currentPoint = null
    this.active = false
  }

  onMouseDown(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    if (!this.active) {
      this.points = [point]
      this.currentPoint = point
      this.active = true
      ctx.setStatus('POLYLINE: Specify next point')
    } else {
      this.points.push(point)
      this.currentPoint = point
      ctx.setStatus('POLYLINE: Specify next point')
    }
  }

  onDblClick(point: Vec2, ctx: CommandContext): void {
    this.points.push(point)
    this.finishPolyline(ctx)
  }

  onMouseMove(point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {
    this.currentPoint = point
  }

  onKeyDown(key: string, ctx: CommandContext): void {
    if ((key === 'Escape' || key === 'Enter') && this.active) {
      this.finishPolyline(ctx)
    } else if (key === 'Escape') {
      ctx.finish()
    }
  }

  private finishPolyline(ctx: CommandContext): void {
    if (this.points.length >= 2) {
      ctx.scene.addEntity(createPolyline(this.points, ctx.scene.currentLayerId, 'BYLAYER'))
    }
    ctx.finish()
  }

  drawPreview(ctx: CanvasRenderingContext2D, renderer: Renderer): void {
    if (!this.active || !this.currentPoint) return
    const lw = 1 / renderer.zoom
    ctx.save()
    ctx.strokeStyle = '#00d4ff'
    ctx.lineWidth = lw
    ctx.setLineDash([4 / renderer.zoom, 4 / renderer.zoom])

    if (this.points.length >= 2) {
      ctx.beginPath()
      ctx.moveTo(this.points[0].x, this.points[0].y)
      for (let i = 1; i < this.points.length; i++) {
        ctx.lineTo(this.points[i].x, this.points[i].y)
      }
      ctx.lineTo(this.currentPoint.x, this.currentPoint.y)
      ctx.stroke()
    } else if (this.points.length === 1) {
      ctx.beginPath()
      ctx.moveTo(this.points[0].x, this.points[0].y)
      ctx.lineTo(this.currentPoint.x, this.currentPoint.y)
      ctx.stroke()
    }
    ctx.restore()
  }
}
