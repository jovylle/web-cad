export function Toolbar({
  currentTool,
  onTool,
  onExportDXF,
}: {
  currentTool: string
  onTool: (tool: string) => void
  onExportDXF: () => void
}) {
  const tools = [
    { id: 'select', label: 'Select', shortcut: 'V' },
    { id: 'line', label: 'Line', shortcut: 'L' },
    { id: 'circle', label: 'Circle', shortcut: 'C' },
    { id: 'rectangle', label: 'Rect', shortcut: 'REC' },
    { id: 'polyline', label: 'Polyline', shortcut: 'PL' },
    { id: 'move', label: 'Move', shortcut: 'M' },
    { id: 'erase', label: 'Erase', shortcut: 'E' },
  ]

  return (
    <div className="toolbar">
      <div className="toolbar-group">
        {tools.map(t => (
          <button
            key={t.id}
            className={currentTool === t.id ? 'active' : t.id === 'erase' ? 'danger' : ''}
            onClick={() => onTool(t.id)}
            title={`${t.label} (${t.shortcut})`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="toolbar-separator" />
      <div className="toolbar-group">
        <button onClick={onExportDXF} title="Export to DXF">
          Export DXF
        </button>
      </div>
    </div>
  )
}
