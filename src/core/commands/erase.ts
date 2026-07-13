import { BaseCommand, type CommandContext } from './types'
import type { Vec2 } from '../types'
import { hitTestEntity } from '../entity'

export class EraseCommand extends BaseCommand {
  name = 'erase'
  private phase: 'select' | 'done' = 'select'

  onActivate(ctx: CommandContext): void {
    const selected = ctx.scene.getSelected()
    if (selected.length > 0) {
      ctx.scene.removeEntities(selected.map(e => e.id))
      ctx.finish()
    } else {
      this.phase = 'select'
      ctx.setStatus('ERASE: Select objects to erase (click on entity)')
    }
  }

  onDeactivate(): void {
    this.phase = 'select'
  }

  onMouseDown(point: Vec2, _e: MouseEvent, ctx: CommandContext): void {
    if (this.phase === 'select') {
      const threshold = 5 / ctx.renderer.zoom
      const clicked = ctx.scene.entities.filter(
        e => e.visible && hitTestEntity(e, point, threshold)
      )
      if (clicked.length > 0) {
        ctx.scene.removeEntity(clicked[clicked.length - 1].id)
      }
      ctx.finish()
    }
  }

  onKeyDown(key: string, ctx: CommandContext): void {
    if (key === 'Escape') {
      ctx.finish()
    }
  }
}
