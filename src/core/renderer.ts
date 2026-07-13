import type { Vec2, EntityType } from './types'
import type { Scene } from './scene'
import type { PreviewState, SnapIndicator } from './interaction'

export class Renderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private animFrame = 0
  private _dirty = true

  viewCenter: Vec2 = { x: 0, y: 0 }
  zoom = 50

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context not available')
    this.ctx = ctx
    this.start()
  }

  destroy(): void {
    cancelAnimationFrame(this.animFrame)
  }

  setDirty(): void {
    this._dirty = true
  }

  resize(width: number, height: number): void {
    const dpr = devicePixelRatio
    this.canvas.width = width * dpr
    this.canvas.height = height * dpr
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    this.setDirty()
  }

  private start(): void {
    const loop = () => {
      if (this._dirty) {
        this.draw()
        this._dirty = false
      }
      this.animFrame = requestAnimationFrame(loop)
    }
    loop()
  }

  private draw(): void {
    const ctx = this.ctx
    const w = this.canvas.width
    const h = this.canvas.height
    const dpr = devicePixelRatio

    ctx.save()
    ctx.scale(dpr, dpr)

    const cw = w / dpr
    const ch = h / dpr

    ctx.fillStyle = '#1e1e1e'
    ctx.fillRect(0, 0, cw, ch)

    ctx.save()
    ctx.translate(cw / 2, ch / 2)
    ctx.scale(this.zoom, this.zoom)
    ctx.translate(-this.viewCenter.x, -this.viewCenter.y)

    this.drawGrid()
    this.drawEntities()
    this.drawSelection()
    this.drawPreview()

    ctx.restore()

    this.drawCrosshair(cw / 2, ch / 2)
    this.drawSnapIndicator()

    ctx.restore()
  }

  private drawGrid(): void {
    const ctx = this.ctx
    const cw = this.canvas.clientWidth
    const ch = this.canvas.clientHeight

    const tl = this.screenToWorld(0, 0)
    const br = this.screenToWorld(cw, ch)

    const targetPixels = 80
    const unitsPerPixel = 1 / this.zoom
    let gridSpacing = Math.pow(10, Math.floor(Math.log10(targetPixels * unitsPerPixel)))

    const steps = [1, 2, 5, 10]
    for (const s of steps) {
      const candidate = gridSpacing * s
      if (candidate * this.zoom <= targetPixels * 1.5) {
        gridSpacing = candidate
      }
    }

    const majorEvery = 10
    const startX = Math.floor(tl.x / gridSpacing) * gridSpacing
    const startY = Math.floor(tl.y / gridSpacing) * gridSpacing
    const endX = br.x
    const endY = br.y

    for (let x = startX; x <= endX; x += gridSpacing) {
      const isMajor = Math.round(Math.abs(x / gridSpacing)) % majorEvery === 0
      ctx.strokeStyle = isMajor ? '#3a3a3a' : '#252525'
      ctx.lineWidth = (isMajor ? 1 : 0.5) / this.zoom
      ctx.beginPath()
      ctx.moveTo(x, tl.y)
      ctx.lineTo(x, endY)
      ctx.stroke()
    }

    for (let y = startY; y <= endY; y += gridSpacing) {
      const isMajor = Math.round(Math.abs(y / gridSpacing)) % majorEvery === 0
      ctx.strokeStyle = isMajor ? '#3a3a3a' : '#252525'
      ctx.lineWidth = (isMajor ? 1 : 0.5) / this.zoom
      ctx.beginPath()
      ctx.moveTo(tl.x, y)
      ctx.lineTo(endX, y)
      ctx.stroke()
    }

    ctx.strokeStyle = '#555'
    ctx.lineWidth = 1.5 / this.zoom
    ctx.beginPath()
    const axisSize = 50 / this.zoom
    ctx.moveTo(-axisSize, 0)
    ctx.lineTo(axisSize, 0)
    ctx.moveTo(0, -axisSize)
    ctx.lineTo(0, axisSize)
    ctx.stroke()
  }

  private drawEntities(): void {
    for (const entity of this.scene.entities) {
      if (!entity.visible) continue
      const layer = this.scene.getLayer(entity.layer)
      if (layer && !layer.visible) continue

      const color = entity.color === 'BYLAYER'
        ? this.scene.getLayerColor(entity.layer)
        : entity.color

      this.drawEntity(entity, color, 1 / this.zoom, false)
    }
  }

  private drawEntity(entity: { type: EntityType; start?: Vec2; end?: Vec2; center?: Vec2; radius?: number; points?: Vec2[] }, color: string, lw: number, dashed: boolean): void {
    const ctx = this.ctx
    ctx.save()
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = lw

    if (dashed) {
      ctx.setLineDash([4 / this.zoom, 4 / this.zoom])
    }

    switch (entity.type) {
      case 'line': {
        if (entity.start && entity.end) {
          ctx.beginPath()
          ctx.moveTo(entity.start.x, entity.start.y)
          ctx.lineTo(entity.end.x, entity.end.y)
          ctx.stroke()
        }
        break
      }
      case 'circle': {
        if (entity.center && entity.radius) {
          ctx.beginPath()
          ctx.arc(entity.center.x, entity.center.y, entity.radius, 0, Math.PI * 2)
          ctx.stroke()
        }
        break
      }
      case 'rectangle': {
        if (entity.points && entity.points.length >= 2) {
          const p1 = entity.points[0]
          const p2 = entity.points[1]
          ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y)
        }
        break
      }
      case 'polyline': {
        if (entity.points && entity.points.length >= 2) {
          ctx.beginPath()
          ctx.moveTo(entity.points[0].x, entity.points[0].y)
          for (let i = 1; i < entity.points.length; i++) {
            ctx.lineTo(entity.points[i].x, entity.points[i].y)
          }
          ctx.stroke()
        }
        break
      }
    }

    ctx.restore()
  }

  private drawSelection(): void {
    const selected = this.scene.getSelected()
    if (selected.length === 0) return

    const lw = 1.5 / this.zoom

    for (const e of selected) {
      this.drawEntity(e, '#00d4ff', lw, true)

      const grips = this.getEntityGrips(e)
      for (const g of grips) {
        const gs = 3 / this.zoom
        this.ctx.fillStyle = '#ffffff'
        this.ctx.fillRect(g.x - gs, g.y - gs, gs * 2, gs * 2)
      }
    }
  }

  private getEntityGrips(entity: { type: EntityType; start?: Vec2; end?: Vec2; center?: Vec2; radius?: number; points?: Vec2[] }): Vec2[] {
    switch (entity.type) {
      case 'line':
        return entity.start && entity.end ? [entity.start, entity.end] : []
      case 'circle':
        if (entity.center && entity.radius) {
          const c = entity.center
          const r = entity.radius
          return [
            c,
            { x: c.x + r, y: c.y },
            { x: c.x - r, y: c.y },
            { x: c.x, y: c.y + r },
            { x: c.x, y: c.y - r },
          ]
        }
        return []
      case 'rectangle':
      case 'polyline':
        return entity.points ? [...entity.points] : []
      default:
        return []
    }
  }

  setPreview(preview: PreviewState | null): void {
    this._preview = preview
    this.setDirty()
  }

  private _preview: PreviewState | null = null

  setSnapIndicator(indicator: SnapIndicator | null): void {
    this._snapIndicator = indicator
    this.setDirty()
  }

  private _snapIndicator: SnapIndicator | null = null

  setInteractionState(preview: PreviewState | null, snap: SnapIndicator | null): void {
    this._preview = preview
    this._snapIndicator = snap
    this.setDirty()
  }

  private drawPreview(): void {
    if (!this._preview) return
    this._preview.draw(this.ctx, this)
  }

  private drawCrosshair(_cx: number, _cy: number): void {
    const ctx = this.ctx
    const cw = this.canvas.clientWidth
    const ch = this.canvas.clientHeight
    const size = 15

    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cw / 2 - size, ch / 2)
    ctx.lineTo(cw / 2 + size, ch / 2)
    ctx.moveTo(cw / 2, ch / 2 - size)
    ctx.lineTo(cw / 2, ch / 2 + size)
    ctx.stroke()
    ctx.restore()
  }

  private drawSnapIndicator(): void {
    if (!this._snapIndicator) return
    const ctx = this.ctx
    const sp = this._snapIndicator
    const s = this.worldToScreen(sp.x, sp.y)

    ctx.save()
    ctx.strokeStyle = '#ffff00'
    ctx.lineWidth = 1.5
    const r = 6
    ctx.beginPath()
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = '#ffff00'
    ctx.font = '10px monospace'
    ctx.fillText(sp.type, s.x + r + 4, s.y + 4)
    ctx.restore()
  }

  screenToWorld(sx: number, sy: number): Vec2 {
    const cw = this.canvas.clientWidth
    const ch = this.canvas.clientHeight
    return {
      x: (sx - cw / 2) / this.zoom + this.viewCenter.x,
      y: (sy - ch / 2) / this.zoom + this.viewCenter.y,
    }
  }

  worldToScreen(wx: number, wy: number): Vec2 {
    const cw = this.canvas.clientWidth
    const ch = this.canvas.clientHeight
    return {
      x: (wx - this.viewCenter.x) * this.zoom + cw / 2,
      y: (wy - this.viewCenter.y) * this.zoom + ch / 2,
    }
  }

  get zoomFactor(): number {
    return this.zoom
  }

  scene: Scene = null!
}
