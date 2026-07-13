import type { Entity } from './entity'
import type { Layer } from './layer'
import { DEFAULT_LAYER, createLayer, getDefaultLayerColor } from './layer'

export class Scene extends EventTarget {
  static CHANGE = 'change'
  static SELECTION = 'selection'

  private _entities: Entity[] = []
  private _layers: Layer[] = [DEFAULT_LAYER]
  private _currentLayerId: string = '0'

  get entities(): Entity[] {
    return this._entities
  }

  get layers(): Layer[] {
    return this._layers
  }

  get currentLayerId(): string {
    return this._currentLayerId
  }

  set currentLayerId(id: string) {
    this._currentLayerId = id
    this.notifyChange()
  }

  get currentLayer(): Layer | undefined {
    return this._layers.find(l => l.id === this._currentLayerId)
  }

  getCurrentLayerColor(): string {
    return this.currentLayer?.color ?? '#ffffff'
  }

  getLayer(id: string): Layer | undefined {
    return this._layers.find(l => l.id === id)
  }

  getLayerColor(layerId: string): string {
    return this.getLayer(layerId)?.color ?? '#ffffff'
  }

  onChange(fn: EventListener): () => void {
    this.addEventListener(Scene.CHANGE, fn)
    return () => this.removeEventListener(Scene.CHANGE, fn)
  }

  onSelectionChange(fn: EventListener): () => void {
    this.addEventListener(Scene.SELECTION, fn)
    return () => this.removeEventListener(Scene.SELECTION, fn)
  }

  notifyChange(): void {
    this.dispatchEvent(new Event(Scene.CHANGE))
  }

  private notifySelection(): void {
    this.dispatchEvent(new Event(Scene.SELECTION))
  }

  addEntity(entity: Entity): void {
    this._entities.push(entity)
    this.notifyChange()
  }

  removeEntity(id: string): void {
    this._entities = this._entities.filter(e => e.id !== id)
    this.notifyChange()
  }

  removeEntities(ids: string[]): void {
    const idSet = new Set(ids)
    this._entities = this._entities.filter(e => !idSet.has(e.id))
    this.notifyChange()
  }

  getEntity(id: string): Entity | undefined {
    return this._entities.find(e => e.id === id)
  }

  clearSelection(): void {
    let changed = false
    for (const e of this._entities) {
      if (e.selected) {
        e.selected = false
        changed = true
      }
    }
    if (changed) this.notifySelection()
  }

  selectEntity(id: string): void {
    const e = this.getEntity(id)
    if (e) {
      e.selected = true
      this.notifySelection()
    }
  }

  toggleEntitySelection(id: string): void {
    const e = this.getEntity(id)
    if (e) {
      e.selected = !e.selected
      this.notifySelection()
    }
  }

  getSelected(): Entity[] {
    return this._entities.filter(e => e.selected)
  }

  selectAll(): void {
    for (const e of this._entities) e.selected = true
    this.notifySelection()
  }

  addLayer(name: string, color: string): Layer {
    const layer = createLayer(name, color)
    this._layers.push(layer)
    this.notifyChange()
    return layer
  }

  removeLayer(id: string): void {
    this._layers = this._layers.filter(l => l.id !== id)
    const defaultId = '0'
    for (const e of this._entities) {
      if (e.layer === id) e.layer = defaultId
    }
    if (this._currentLayerId === id) this._currentLayerId = defaultId
    this.notifyChange()
  }

  setLayerVisibility(id: string, visible: boolean): void {
    const layer = this.getLayer(id)
    if (layer) {
      layer.visible = visible
      this.notifyChange()
    }
  }

  setLayerColor(id: string, color: string): void {
    const layer = this.getLayer(id)
    if (layer) {
      layer.color = color
      this.notifyChange()
    }
  }

  setLayerName(id: string, name: string): void {
    const layer = this.getLayer(id)
    if (layer) {
      layer.name = name
      this.notifyChange()
    }
  }

  addLayerAuto(name: string): Layer {
    const color = getDefaultLayerColor(this._layers.length - 1)
    return this.addLayer(name, color)
  }
}
