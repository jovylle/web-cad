import { BaseCommand, type CommandContext } from './types'
import type { Vec2 } from '../types'
import type { Renderer } from '../renderer'
import { createLine } from '../entity'

export class LineCommand extends BaseCommand {
  name = 'line'
  private startPoint: Vec2 | null = null
  private currentPoint: Vec2 | null = null
  private phase: 'first' | 'next' = 'first'

  onActivate(ctx: CommandContext): void {
    this.phase = 'first'
    this.startPoint = null
    this.currentPoint = null
    ctx.setStatus('LINE: Specify first point')
  }

  onDeactivate(): void {
    this.phase = 'first'
    this.startPoint = null
    this.currentPoint = null
  }

  onMouseDown(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    if (this.phase === 'first') {
      this.startPoint = point
      this.currentPoint = point
      this.phase = 'next'
      ctx.setStatus('LINE: Specify next point')
    } else {
      ctx.scene.addEntity(createLine(this.startPoint!, point, ctx.scene.currentLayerId, 'BYLAYER'))
      this.startPoint = point
      ctx.setStatus('LINE: Specify next point')
    }
  }

  onMouseMove(point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {
    this.currentPoint = point
  }

  onKeyDown(key: string, ctx: CommandContext): void {
    if (key === 'Escape' || key === 'Enter') {
      ctx.finish()
    }
  }

  drawPreview(ctx: CanvasRenderingContext2D, renderer: Renderer): void {
    if (this.phase === 'next' && this.startPoint && this.currentPoint) {
      const lw = 1 / renderer.zoom
      ctx.save()
      ctx.strokeStyle = '#00d4ff'
      ctx.lineWidth = lw
      ctx.setLineDash([4 / renderer.zoom, 4 / renderer.zoom])
      ctx.beginPath()
      ctx.moveTo(this.startPoint.x, this.startPoint.y)
      ctx.lineTo(this.currentPoint.x, this.currentPoint.y)
      ctx.stroke()
      ctx.restore()
    }
  }
}
