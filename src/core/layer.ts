export interface Layer {
  id: string
  name: string
  color: string
  visible: boolean
  locked: boolean
}

export const DEFAULT_LAYER: Layer = {
  id: '0',
  name: '0',
  color: '#ffffff',
  visible: true,
  locked: false,
}

let nextLayerId = 1

export function createLayer(name: string, color: string): Layer {
  return {
    id: `${nextLayerId++}`,
    name,
    color,
    visible: true,
    locked: false,
  }
}

const LAYER_COLORS = [
  '#ff4444', '#44ff44', '#4488ff', '#ffff44',
  '#ff44ff', '#44ffff', '#ff8844', '#88ff44',
  '#ff4488', '#44ff88',
]

export function getDefaultLayerColor(index: number): string {
  return LAYER_COLORS[index % LAYER_COLORS.length]
}
