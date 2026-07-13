import { useCallback, useState, useRef, useEffect } from 'react'
import { Scene } from '../core/scene'
import { InteractionManager, type ToolName } from '../core/interaction'
import { downloadDXF } from '../io/dxf'
import { CanvasView } from './CanvasView'
import { Toolbar } from './Toolbar'
import { LayerPanel } from './LayerPanel'
import { CommandLine } from './CommandLine'

export function App() {
  const sceneRef = useRef<Scene>(new Scene())
  const interactionRef = useRef<InteractionManager | null>(null)
  const initRef = useRef(false)

  const [currentTool, setCurrentTool] = useState<ToolName>('select')
  const [, forceUpdate] = useState(0)

  const refresh = useCallback(() => forceUpdate(n => n + 1), [])

  useEffect(() => {
    const unsub = sceneRef.current.onChange(refresh)
    return unsub
  }, [refresh])

  const handleCanvasInit = useCallback((canvas: HTMLCanvasElement) => {
    if (initRef.current) return
    initRef.current = true

    const interaction = new InteractionManager(canvas, sceneRef.current)
    interactionRef.current = interaction

    interaction.onToolChange(tool => {
      setCurrentTool(tool)
    })

    refresh()
  }, [refresh])

  const handleTool = useCallback((tool: string) => {
    interactionRef.current?.activateTool(tool as ToolName)
  }, [])

  const handleExportDXF = useCallback(() => {
    downloadDXF(sceneRef.current)
  }, [])

  return (
    <div className="app">
      <Toolbar
        currentTool={currentTool}
        onTool={handleTool}
        onExportDXF={handleExportDXF}
      />
      <div className="main-area">
        <CanvasView
          interaction={interactionRef.current}
          onInit={handleCanvasInit}
        />
        <LayerPanel scene={sceneRef.current} />
      </div>
      <CommandLine
        interaction={interactionRef.current}
        currentTool={currentTool}
      />
    </div>
  )
}
