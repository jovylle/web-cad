import { useState, useRef, useEffect } from 'react'
import type { InteractionManager, ToolName } from '../core/interaction'

export function CommandLine({
  interaction,
  currentTool,
}: {
  interaction: InteractionManager | null
  currentTool: ToolName
}) {
  const [status, setStatus] = useState('Select objects — click to select, drag for window')
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<{ text: string; isCmd: boolean }[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!interaction) return
    const unsub = interaction.onStatus(text => {
      setStatus(text)
      setHistory(prev => [...prev.slice(-50), { text, isCmd: false }])
    })
    return unsub
  }, [interaction])

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === ':' && inputRef.current && document.activeElement !== inputRef.current) {
        inputRef.current.focus()
        setInput(':')
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', handleGlobalKey)
    return () => window.removeEventListener('keydown', handleGlobalKey)
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && input.trim()) {
      const cmd = input.trim()
      setHistory(prev => [...prev.slice(-50), { text: `> ${cmd}`, isCmd: true }])
      interaction?.handleCommandFromInput(cmd)
      setInput('')
    } else if (e.key === 'Escape') {
      setInput('')
      inputRef.current?.blur()
    }
  }

  const toolLabels: Record<string, string> = {
    select: 'Select',
    line: 'LINE',
    circle: 'CIRCLE',
    rectangle: 'RECTANGLE',
    polyline: 'POLYLINE',
    move: 'MOVE',
    erase: 'ERASE',
  }

  return (
    <>
      <div className={`command-history ${history.length > 0 ? 'visible' : ''}`}>
        {history.slice(-10).map((entry, i) => (
          <div key={i} className={`entry ${entry.isCmd ? 'cmd' : ''}`}>
            {entry.text}
          </div>
        ))}
      </div>
      <div className="command-line">
        <span className="prompt">[{toolLabels[currentTool] ?? 'Select'}]</span>
        <span className="status">{status}</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a command..."
          spellCheck={false}
          autoComplete="off"
        />
      </div>
    </>
  )
}
