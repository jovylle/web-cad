import { BaseCommand, type CommandContext } from './types'
import type { Vec2 } from '../types'
import type { Renderer } from '../renderer'
import { createCircle } from '../entity'

export class CircleCommand extends BaseCommand {
  name = 'circle'
  private center: Vec2 | null = null
  private currentPoint: Vec2 | null = null
  private phase: 'center' | 'radius' = 'center'

  onActivate(ctx: CommandContext): void {
    this.phase = 'center'
    this.center = null
    this.currentPoint = null
    ctx.setStatus('CIRCLE: Specify center point')
  }

  onDeactivate(): void {
    this.phase = 'center'
    this.center = null
    this.currentPoint = null
  }

  onMouseDown(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    if (this.phase === 'center') {
      this.center = point
      this.currentPoint = point
      this.phase = 'radius'
      ctx.setStatus('CIRCLE: Specify radius')
    } else {
      const radius = Math.sqrt(
        (point.x - this.center!.x) ** 2 + (point.y - this.center!.y) ** 2
      )
      ctx.scene.addEntity(createCircle(this.center!, radius, ctx.scene.currentLayerId, 'BYLAYER'))
      ctx.finish()
    }
  }

  onMouseMove(point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {
    this.currentPoint = point
  }

  onKeyDown(key: string, ctx: CommandContext): void {
    if (key === 'Escape') {
      if (this.phase === 'radius') {
        this.phase = 'center'
        ctx.setStatus('CIRCLE: Specify center point')
      } else {
        ctx.finish()
      }
    }
  }

  drawPreview(ctx: CanvasRenderingContext2D, renderer: Renderer): void {
    if (this.phase === 'radius' && this.center && this.currentPoint) {
      const radius = Math.sqrt(
        (this.currentPoint.x - this.center.x) ** 2 +
        (this.currentPoint.y - this.center.y) ** 2
      )
      ctx.save()
      ctx.strokeStyle = '#00d4ff'
      ctx.lineWidth = 1 / renderer.zoom
      ctx.setLineDash([4 / renderer.zoom, 4 / renderer.zoom])
      ctx.beginPath()
      ctx.arc(this.center.x, this.center.y, radius, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  }
}
