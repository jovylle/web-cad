import type { Scene } from '../core/scene'

export function exportDXF(scene: Scene): string {
  const lines: string[] = []

  w(lines, 0, 'SECTION')
  w(lines, 2, 'HEADER')
  w(lines, 9, '$ACADVER')
  w(lines, 1, 'AC1009')
  w(lines, 9, '$INSBASE')
  w(lines, 10, 0)
  w(lines, 20, 0)
  w(lines, 30, 0)
  w(lines, 0, 'ENDSEC')

  w(lines, 0, 'SECTION')
  w(lines, 2, 'TABLES')
  w(lines, 0, 'TABLE')
  w(lines, 2, 'LAYER')
  w(lines, 70, scene.layers.length)

  for (const layer of scene.layers) {
    w(lines, 0, 'LAYER')
    w(lines, 2, layer.name)
    w(lines, 70, 0)
    w(lines, 62, layerToACI(layer.color))
    w(lines, 6, 'CONTINUOUS')
  }

  w(lines, 0, 'ENDTAB')
  w(lines, 0, 'ENDSEC')

  w(lines, 0, 'SECTION')
  w(lines, 2, 'ENTITIES')

  for (const entity of scene.entities) {
    if (!entity.visible) continue
    const layerName = scene.getLayer(entity.layer)?.name ?? '0'

    switch (entity.type) {
      case 'line': {
        if (!entity.start || !entity.end) continue
        w(lines, 0, 'LINE')
        w(lines, 8, layerName)
        w(lines, 10, entity.start.x)
        w(lines, 20, entity.start.y)
        w(lines, 30, 0)
        w(lines, 11, entity.end.x)
        w(lines, 21, entity.end.y)
        w(lines, 31, 0)
        break
      }
      case 'circle': {
        if (!entity.center || !entity.radius) continue
        w(lines, 0, 'CIRCLE')
        w(lines, 8, layerName)
        w(lines, 10, entity.center.x)
        w(lines, 20, entity.center.y)
        w(lines, 30, 0)
        w(lines, 40, entity.radius)
        break
      }
      case 'rectangle': {
        if (!entity.points || entity.points.length < 2) continue
        const [p1, p2] = entity.points
        const corners = [
          p1,
          { x: p2.x, y: p1.y },
          p2,
          { x: p1.x, y: p2.y },
          p1,
        ]
        for (let i = 0; i < 4; i++) {
          w(lines, 0, 'LINE')
          w(lines, 8, layerName)
          w(lines, 10, corners[i].x)
          w(lines, 20, corners[i].y)
          w(lines, 30, 0)
          w(lines, 11, corners[i + 1].x)
          w(lines, 21, corners[i + 1].y)
          w(lines, 31, 0)
        }
        break
      }
      case 'polyline': {
        if (!entity.points || entity.points.length < 2) continue
        w(lines, 0, 'POLYLINE')
        w(lines, 8, layerName)
        w(lines, 66, 1)
        w(lines, 70, 0)
        for (const p of entity.points) {
          w(lines, 0, 'VERTEX')
          w(lines, 8, layerName)
          w(lines, 10, p.x)
          w(lines, 20, p.y)
          w(lines, 30, 0)
          w(lines, 70, 0)
        }
        w(lines, 0, 'SEQEND')
        w(lines, 8, layerName)
        break
      }
    }
  }

  w(lines, 0, 'ENDSEC')
  w(lines, 0, 'EOF')

  return lines.join('\n')
}

function w(lines: string[], code: number, value: number | string): void {
  lines.push(`${code}\n${value}`)
}

const ACI_COLORS: Record<string, number> = {
  '#ff0000': 1,
  '#ffff00': 2,
  '#00ff00': 3,
  '#00ffff': 4,
  '#0000ff': 5,
  '#ff00ff': 6,
  '#ffffff': 7,
  '#888888': 8,
  '#c0c0c0': 9,
  '#ff4444': 10,
  '#44ff44': 30,
  '#4488ff': 140,
  '#ffff44': 50,
  '#ff44ff': 200,
  '#ff8844': 40,
  '#88ff44': 60,
  '#ff4488': 210,
}

function layerToACI(color: string): number {
  const upper = color.toLowerCase()
  if (ACI_COLORS[upper]) return ACI_COLORS[upper]

  const hex = upper.replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16)
  const g = parseInt(hex.substring(2, 4), 16)
  const b = parseInt(hex.substring(4, 6), 16)

  const gray = Math.round((r + g + b) / 3)
  if (Math.abs(r - gray) < 10 && Math.abs(g - gray) < 10 && Math.abs(b - gray) < 10) {
    if (gray < 32) return 8
    if (gray < 96) return 9
    if (gray < 160) return 251
    if (gray < 224) return 252
    return 7
  }

  return Math.round((r * 255 + g * 255 + b * 255) / (255 * 3)) % 255
}

export function downloadDXF(scene: Scene): void {
  const content = exportDXF(scene)
  const blob = new Blob([content], { type: 'application/dxf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'drawing.dxf'
  a.click()
  URL.revokeObjectURL(url)
}
