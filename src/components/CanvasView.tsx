import { useRef, useEffect } from 'react'
import type { InteractionManager } from '../core/interaction'

export function CanvasView({
  interaction,
  onInit,
}: {
  interaction: InteractionManager | null
  onInit: (canvas: HTMLCanvasElement) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const resize = () => {
      const rect = container.getBoundingClientRect()
      canvas.width = rect.width * devicePixelRatio
      canvas.height = rect.height * devicePixelRatio
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`

      if (interaction) {
        const r = (interaction as any).renderer
        if (r) r.resize(rect.width, rect.height)
      }
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    onInit(canvas)

    return () => {
      ro.disconnect()
    }
  }, [interaction, onInit])

  return (
    <div className="canvas-container" ref={containerRef}>
      <canvas ref={canvasRef} />
    </div>
  )
}
