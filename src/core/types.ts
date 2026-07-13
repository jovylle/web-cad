export type EntityType = 'line' | 'circle' | 'rectangle' | 'polyline'

export interface Vec2 {
  x: number
  y: number
}

export interface BBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function vec(x: number, y: number): Vec2 {
  return { x, y }
}

export function vecAdd(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y }
}

export function vecSub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y }
}

export function vecScale(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s }
}

export function vecLen(v: Vec2): number {
  return Math.sqrt(v.x * v.x + v.y * v.y)
}

export function vecDist(a: Vec2, b: Vec2): number {
  return vecLen(vecSub(a, b))
}

export function vecMid(a: Vec2, b: Vec2): Vec2 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

export function vecLerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

export function pointToLineDist(p: Vec2, a: Vec2, b: Vec2): number {
  const ab = vecSub(b, a)
  const ap = vecSub(p, a)
  const len2 = ab.x * ab.x + ab.y * ab.y
  if (len2 === 0) return vecLen(ap)
  let t = (ap.x * ab.x + ap.y * ab.y) / len2
  t = Math.max(0, Math.min(1, t))
  return vecDist(p, vecLerp(a, b, t))
}
