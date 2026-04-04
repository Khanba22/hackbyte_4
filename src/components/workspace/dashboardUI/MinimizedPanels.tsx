import React from 'react';
import { usePanel } from '@/context/PanelContext';
import { ChevronUp, X } from 'lucide-react';

export const MinimizedPanels: React.FC = () => {
  const { state, restorePanel, closePanel } = usePanel();

  const minimizedPanels = Object.entries(state.panels)
    .filter(([_, panel]) => panel.isMinimized)
    .sort((a, b) => a[1].order - b[1].order);

  if (minimizedPanels.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 flex  gap-2 p-2">
      {minimizedPanels.map(([panelId, panel]) => (
          <div
          key={panelId}
          onClick={() => {restorePanel(panelId); 
            console.log("Restoring panel:", panelId);}}
          className="flex items-center gap-2 bg-[var(--hoverBackground)] text-[var(--primaryText)] px-3 py-2 rounded-t-lg shadow-lg cursor-pointer hover:bg-[var(--primaryBackground)]"
          >
          <span className="inline-block w-2.5 h-2.5 mr-2 rounded-full bg-yellow-500 shadow-md" />
          <span className="text-sm font-medium">{panelId}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              restorePanel(panelId);
            }}
            className="p-1 hover:bg-[var(--hoverBackground)] rounded-full"
            title="Restore panel"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          {/* <button
            onClick={(e) => {
              e.stopPropagation();
              closePanel(panelId);
            }}
            className="p-1 hover:bg-[var(--primaryBackground)] rounded-full"
            title="Close panel"
          >
            <X className="w-4 h-4" />
          </button> */}
        </div>
      ))}
    </div>
  );
};