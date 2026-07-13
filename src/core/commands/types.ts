import type { Vec2 } from '../types'
import type { Scene } from '../scene'
import type { Renderer } from '../renderer'
import type { SnapEngine } from '../snap'

export interface CommandContext {
  scene: Scene
  renderer: Renderer
  snapEngine: SnapEngine
  setStatus(text: string): void
  finish(): void
}

export interface Command {
  readonly name: string
  onActivate(ctx: CommandContext): void
  onDeactivate(): void
  onMouseDown(point: Vec2, e: MouseEvent, ctx: CommandContext): void
  onMouseMove(point: Vec2, e: MouseEvent, ctx: CommandContext): void
  onMouseUp(_point: Vec2, _e: MouseEvent, _ctx: CommandContext): void
  onDblClick(point: Vec2, ctx: CommandContext): void
  onKeyDown(key: string, ctx: CommandContext): void
  drawPreview(ctx: CanvasRenderingContext2D, renderer: Renderer): void
}

export abstract class BaseCommand implements Command {
  abstract readonly name: string

  onActivate(_ctx: CommandContext): void {}
  onDeactivate(): void {}
  onMouseDown(_point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {}
  onMouseMove(_point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {}
  onMouseUp(_point: Vec2, _e: MouseEvent, _ctx: CommandContext): void {}
  onDblClick(_point: Vec2, _ctx: CommandContext): void {}
  onKeyDown(_key: string, _ctx: CommandContext): void {}
  drawPreview(_ctx: CanvasRenderingContext2D, _renderer: Renderer): void {}
}
