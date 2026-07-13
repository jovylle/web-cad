import type { Vec2 } from './types'
import type { Scene } from './scene'
import { Renderer } from './renderer'
import type { Command, CommandContext } from './commands/types'
import { SnapEngine, type SnapResult } from './snap'
import { SelectCommand } from './commands/select'
import { LineCommand } from './commands/line'
import { CircleCommand } from './commands/circle'
import { RectangleCommand } from './commands/rectangle'
import { PolylineCommand } from './commands/polyline'
import { MoveCommand } from './commands/move'
import { EraseCommand } from './commands/erase'

export interface PreviewState {
  draw(ctx: CanvasRenderingContext2D, renderer: Renderer): void
}

export interface SnapIndicator {
  x: number
  y: number
  type: string
}

export type ToolName = 'select' | 'line' | 'circle' | 'rectangle' | 'polyline' | 'move' | 'erase'

export class InteractionManager {
  private renderer: Renderer
  private snapEngine: SnapEngine
  private currentCommand: Command | null = null
  private statusListeners: Set<(text: string) => void> = new Set()
  private toolListeners: Set<(tool: ToolName) => void> = new Set()
  private _currentTool: ToolName = 'select'
  private isPanning = false
  private panStart: { screenX: number; screenY: number; viewCenter: Vec2 } | null = null
  private lastSnap: SnapResult | null = null

  private commands: Map<ToolName, Command>

  scene: Scene

  constructor(canvas: HTMLCanvasElement, scene: Scene) {
    this.scene = scene
    this.snapEngine = new SnapEngine(scene)
    this.renderer = new Renderer(canvas)
    this.renderer.scene = scene

    this.commands = new Map()
    this.commands.set('select', new SelectCommand())
    this.commands.set('line', new LineCommand())
    this.commands.set('circle', new CircleCommand())
    this.commands.set('rectangle', new RectangleCommand())
    this.commands.set('polyline', new PolylineCommand())
    this.commands.set('move', new MoveCommand())
    this.commands.set('erase', new EraseCommand())

    this.setupCanvasEvents(canvas)
    this.activateTool('select')
  }

  destroy(): void {
    this.renderer.destroy()
  }

  get currentTool(): ToolName {
    return this._currentTool
  }

  onStatus(listener: (text: string) => void): () => void {
    this.statusListeners.add(listener)
    return () => this.statusListeners.delete(listener)
  }

  onToolChange(listener: (tool: ToolName) => void): () => void {
    this.toolListeners.add(listener)
    return () => this.toolListeners.delete(listener)
  }

  private setStatus(text: string): void {
    this.statusListeners.forEach(fn => fn(text))
  }

  activateTool(name: ToolName): void {
    if (this.currentCommand) {
      this.currentCommand.onDeactivate()
    }
    this._currentTool = name
    this.currentCommand = this.commands.get(name)!
    const ctx = this.createContext()
    this.currentCommand.onActivate(ctx)
    this.toolListeners.forEach(fn => fn(name))
    this.updatePreview()
  }

  private createContext(): CommandContext {
    const self = this
    return {
      scene: this.scene,
      renderer: this.renderer,
      snapEngine: this.snapEngine,
      setStatus(text: string) { self.setStatus(text) },
      finish() { self.activateTool('select') },
    }
  }

  private setupCanvasEvents(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('mousedown', this.handleMouseDown)
    canvas.addEventListener('mousemove', this.handleMouseMove)
    canvas.addEventListener('mouseup', this.handleMouseUp)
    canvas.addEventListener('dblclick', this.handleDblClick)
    canvas.addEventListener('wheel', this.handleWheel, { passive: false })
    canvas.addEventListener('contextmenu', e => e.preventDefault())
    canvas.addEventListener('keydown', this.handleKeyDown)
    canvas.tabIndex = 0
    canvas.style.outline = 'none'
    canvas.style.cursor = 'crosshair'
  }

  private handleMouseDown = (e: MouseEvent): void => {
    if (e.button === 1) {
      this.isPanning = true
      this.panStart = {
        screenX: e.clientX,
        screenY: e.clientY,
        viewCenter: { ...this.renderer.viewCenter },
      }
      return
    }

    if (e.button !== 0) return

    const point = this.snapPoint(this.getMouseWorld(e))
    if (this.currentCommand && this.currentCommand.name !== 'select') {
      const ctx = this.createContext()
      this.currentCommand.onMouseDown(point, e, ctx)
      this.updatePreview()
      this.scene.notifyChange()
    } else if (this.currentCommand) {
      const ctx = this.createContext()
      this.currentCommand.onMouseDown(point, e, ctx)
      this.updatePreview()
    }
  }

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.isPanning && this.panStart) {
      const dx = (e.clientX - this.panStart.screenX) / this.renderer.zoom
      const dy = (e.clientY - this.panStart.screenY) / this.renderer.zoom
      this.renderer.viewCenter = {
        x: this.panStart.viewCenter.x - dx,
        y: this.panStart.viewCenter.y - dy,
      }
      this.renderer.setDirty()
      return
    }

    const rawPoint = this.getMouseWorld(e)

    const snapResult = this.snapEngine.snap(rawPoint, this.renderer.zoom)
    this.lastSnap = snapResult

    if (snapResult) {
      this.renderer.setSnapIndicator({ x: snapResult.point.x, y: snapResult.point.y, type: snapResult.type })
    } else {
      this.renderer.setSnapIndicator(null)
    }

    const point = snapResult ? snapResult.point : rawPoint
    if (this.currentCommand) {
      const ctx = this.createContext()
      this.currentCommand.onMouseMove(point, e, ctx)
      this.updatePreview()
    }
  }

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 1) {
      this.isPanning = false
      this.panStart = null
      return
    }

    if (e.button !== 0) return

    const point = this.snapPoint(this.getMouseWorld(e))
    if (this.currentCommand) {
      const ctx = this.createContext()
      this.currentCommand.onMouseUp(point, e, ctx)
      this.updatePreview()
    }
  }

  private handleDblClick = (e: MouseEvent): void => {
    const point = this.snapPoint(this.getMouseWorld(e))
    if (this.currentCommand) {
      const ctx = this.createContext()
      this.currentCommand.onDblClick(point, ctx)
      this.updatePreview()
    }
  }

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault()

    const raw = this.getMouseWorld(e)
    const factor = e.deltaY > 0 ? 0.9 : 1.1
    const newZoom = Math.max(0.1, Math.min(100000, this.renderer.zoom * factor))

    const cw = this.renderer['canvas'].clientWidth / 2
    const ch = this.renderer['canvas'].clientHeight / 2

    this.renderer.zoom = newZoom

    this.renderer.viewCenter.x = raw.x - (e.offsetX - cw) / newZoom
    this.renderer.viewCenter.y = raw.y - (e.offsetY - ch) / newZoom

    this.renderer.setDirty()
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.currentCommand?.name === 'select') {
        const selected = this.scene.getSelected()
        if (selected.length > 0) {
          this.scene.removeEntities(selected.map(s => s.id))
        }
        return
      }
      if (this.currentCommand) {
        const ctx = this.createContext()
        this.currentCommand.onKeyDown(e.key, ctx)
        this.updatePreview()
      }
    }
  }

  private getMouseWorld(e: { offsetX: number; offsetY: number }): Vec2 {
    return this.renderer.screenToWorld(e.offsetX, e.offsetY)
  }

  private snapPoint(point: Vec2): Vec2 {
    const result = this.snapEngine.snap(point, this.renderer.zoom)
    return result ? result.point : point
  }

  private updatePreview(): void {
    const cmd = this.currentCommand
    if (cmd && 'drawPreview' in cmd) {
      const drawFn = (ctx: CanvasRenderingContext2D, renderer: Renderer) => {
        cmd.drawPreview(ctx, renderer)
      }
      this.renderer.setInteractionState(
        { draw: drawFn },
        this.lastSnap ? { x: this.lastSnap.point.x, y: this.lastSnap.point.y, type: this.lastSnap.type } : null
      )
    } else {
      this.renderer.setInteractionState(
        null,
        this.lastSnap ? { x: this.lastSnap.point.x, y: this.lastSnap.point.y, type: this.lastSnap.type } : null
      )
    }
    this.renderer.setDirty()
  }

  handleCommandFromInput(input: string): void {
    const cmd = input.toLowerCase().trim()
    switch (cmd) {
      case 'l':
      case 'line':
        this.activateTool('line')
        break
      case 'c':
      case 'circle':
        this.activateTool('circle')
        break
      case 'rec':
      case 'rectangle':
        this.activateTool('rectangle')
        break
      case 'pl':
      case 'polyline':
        this.activateTool('polyline')
        break
      case 'm':
      case 'move':
        this.activateTool('move')
        break
      case 'e':
      case 'erase':
        this.activateTool('erase')
        break
      case 'v':
      case 'select':
        this.activateTool('select')
        break
    }
  }
}
