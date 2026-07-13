import { BaseCommand, type CommandContext } from './types'
import type { Vec2 } from '../types'
import type { Renderer } from '../renderer'
import { createRectangle } from '../entity'

export class RectangleCommand extends BaseCommand {
  name = 'rectangle'
  private firstCorner: Vec2 | null = null
  private currentPoint: Vec2 | null = null
  private phase: 'first' | 'second' = 'first'

  onActivate(ctx: CommandContext): void {
    this.phase = 'first'
    this.firstCorner = null
    this.currentPoint = null
    ctx.setStatus('RECTANGLE: Specify first corner')
  }

  onDeactivate(): void {
    this.phase = 'first'
    this.firstCorner = null
    this.currentPoint = null
  }

  onMouseDown(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    if (this.phase === 'first') {
      this.firstCorner = point
      this.currentPoint = point
      this.phase = 'second'
      ctx.setStatus('RECTANGLE: Specify opposite corner')
    } else {
      ctx.scene.addEntity(createRectangle(this.firstCorner!, point, ctx.scene.currentLayerId, 'BYLAYER'))
      ctx.finish()
    }
  }

  onMouseMove(point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {
    this.currentPoint = point
  }

  onKeyDown(key: string, ctx: CommandContext): void {
    if (key === 'Escape') {
      if (this.phase === 'second') {
        this.phase = 'first'
        ctx.setStatus('RECTANGLE: Specify first corner')
      } else {
        ctx.finish()
      }
    }
  }

  drawPreview(ctx: CanvasRenderingContext2D, renderer: Renderer): void {
    if (this.phase === 'second' && this.firstCorner && this.currentPoint) {
      const p1 = this.firstCorner
      const p2 = this.currentPoint
      const lw = 1 / renderer.zoom
      ctx.save()
      ctx.strokeStyle = '#00d4ff'
      ctx.lineWidth = lw
      ctx.setLineDash([4 / renderer.zoom, 4 / renderer.zoom])
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y)
      ctx.restore()
    }
  }
}
