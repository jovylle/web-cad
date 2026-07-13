import { useState } from 'react'
import type { Layer } from '../core/layer'
import type { Scene } from '../core/scene'

export function LayerPanel({ scene }: { scene: Scene }) {
  const [layers, setLayers] = useState<Layer[]>(scene.layers)
  const [currentId, setCurrentId] = useState(scene.currentLayerId)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')

  const refresh = () => {
    setLayers([...scene.layers])
    setCurrentId(scene.currentLayerId)
  }

  scene.onChange(refresh)

  const handleSetCurrent = (id: string) => {
    scene.currentLayerId = id
  }

  const handleToggleVisibility = (id: string) => {
    const layer = scene.getLayer(id)
    if (layer) {
      scene.setLayerVisibility(id, !layer.visible)
    }
  }

  const handleRemoveLayer = (id: string) => {
    if (id === '0') return
    scene.removeLayer(id)
  }

  const handleColorChange = (id: string, color: string) => {
    scene.setLayerColor(id, color)
  }

  return (
    <div className="layer-panel">
      <div className="layer-panel-header">
        <span>Layers</span>
        <div>
          <button onClick={() => setAdding(true)} title="Add Layer">+</button>
        </div>
      </div>
      <div className="layer-list">
        {adding && (
          <div className="layer-item" style={{ gap: 4 }}>
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Layer name"
              style={{
                flex: 1,
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border)',
                color: 'var(--text-bright)',
                padding: '2px 4px',
                fontSize: 12,
                borderRadius: 2,
                outline: 'none',
              }}
              autoFocus
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  if (newName.trim()) {
                    scene.addLayerAuto(newName.trim())
                  }
                  setAdding(false)
                  setNewName('')
                }
                if (e.key === 'Escape') {
                  setAdding(false)
                  setNewName('')
                }
              }}
            />
          </div>
        )}
        {layers.map(layer => (
          <div
            key={layer.id}
            className={`layer-item ${layer.id === currentId ? 'active' : ''}`}
            onClick={() => handleSetCurrent(layer.id)}
          >
            <input
              type="color"
              value={layer.color}
              onChange={e => handleColorChange(layer.id, e.target.value)}
              onClick={e => e.stopPropagation()}
              title="Change layer color"
            />
            <span className="layer-name">{layer.name}</span>
            <button
              className="layer-visibility"
              onClick={e => {
                e.stopPropagation()
                handleToggleVisibility(layer.id)
              }}
              title={layer.visible ? 'Hide layer' : 'Show layer'}
            >
              {layer.visible ? '👁' : '—'}
            </button>
            {layer.id !== '0' && (
              <button
                className="layer-visibility"
                onClick={e => {
                  e.stopPropagation()
                  handleRemoveLayer(layer.id)
                }}
                title="Delete layer"
                style={{ color: 'var(--danger)' }}
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
