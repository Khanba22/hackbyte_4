import React, { useEffect, useState } from 'react';
import { Rnd } from 'react-rnd';
import { ResizeDirection } from 're-resizable';
import { usePanel } from '@/context/PanelContext';

type Bounds = { top: number; left: number; right: number; bottom: number };

const MIN_SIZE = { width: 300, height: 200 };

interface DraggableResizablePanelProps {
  title: string;
  storageKey: string;
  children: React.ReactNode;
  onClose?: () => void;
  onFocus?: () => void;
  className?: string;
  defaultPos: {
    x: number;
    y: number;
    width: number;
    height: number;
    zIndex?: number;
  };
  isResizable?: boolean;
  bounds?: Bounds;
}

export const DraggableResizablePanel: React.FC<DraggableResizablePanelProps> = ({
  title,
  storageKey,
  children,
  onClose,
  onFocus = () => {},
  className = '',
  defaultPos,
  isResizable = true,
  bounds,
}) => {
  const {
    openPanel,
    closePanel,
    minimizePanel,
    restorePanel,
    bringToFront,
    updatePosition,
    getPanelState,
  } = usePanel();

  // initialize/open panel in global store
  useEffect(() => {
    openPanel(storageKey, {
      x: defaultPos.x,
      y: defaultPos.y,
      width: defaultPos.width,
      height: defaultPos.height,
    });

    return () => {
      // cleanup: if component unmounts ensure panel is closed in context
      try {
        closePanel(storageKey);
      } catch (e) {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const panelState = getPanelState(storageKey);

  // local mirror of position/size to feed Rnd (syncs with context)
  const [pos, setPos] = useState(() => ({
    x: defaultPos.x,
    y: defaultPos.y,
    width: defaultPos.width,
    height: defaultPos.height,
  }));

  // sync when context position changes
  useEffect(() => {
    if (panelState?.position) {
      setPos(panelState.position);
    }
  }, [panelState?.position]);

  if (!panelState) {
    // If panel is not registered (closed) - don't render
    return null;
  }

  const handleDragStart = () => {
    console.log(`Drag start ${storageKey}`);
    bringToFront(storageKey);
    onFocus();
  };

  const handleDragStop = (_e: any, data: { x: number; y: number }) => {
    const updated = { ...pos, x: data.x, y: data.y };
    setPos(updated);
    try {
      updatePosition(storageKey, updated);
      console.log(`Drag stop ${storageKey}`, updated);
    } catch (e) {
      console.warn(e);
    }
  };

  const handleResizeStart = () => {
    console.log(`Resize start ${storageKey}`);
    bringToFront(storageKey);
    onFocus();
  };

  const handleResizeStop = (
    _e: any,
    _direction: ResizeDirection,
    ref: HTMLElement,
    _delta: any,
    position: { x: number; y: number }
  ) => {
    const updated = {
      x: position.x,
      y: position.y,
      width: ref.offsetWidth,
      height: ref.offsetHeight,
    };
    setPos(updated);
    try {
      updatePosition(storageKey, updated);
      console.log(`Resize stop ${storageKey}`, updated);
    } catch (e) {
      console.warn(e);
    }
  };

  const onMinimizeClick = () => {
    if (panelState.isMinimized) {
      console.log(`Restore requested for ${storageKey}`);
      restorePanel(storageKey);
      bringToFront(storageKey);
    } else {
      console.log(`Minimize requested for ${storageKey}`);
      minimizePanel(storageKey);
    }
  };

  const onRestoreClick = () => {
    console.log(`Restore requested for ${storageKey}`);
    restorePanel(storageKey);
    bringToFront(storageKey);
  }

  const onCloseClick = () => {
    console.log(`Close requested for ${storageKey}`);
    try {
      closePanel(storageKey);
    } catch (e) {
      console.warn(e);
    }
    // also notify parent so it can hide overlay booleans
    onClose?.();
  };

  const zIndex = panelState.zIndex ?? defaultPos.zIndex ?? 1000;

  return (
    <>
    {!panelState.isMinimized &&  <Rnd
      size={{ width: pos.width, height: pos.height }}
      position={{ x: pos.x, y: pos.y }}
      onDragStart={handleDragStart}
      onDragStop={handleDragStop}
      onResizeStart={handleResizeStart}
      onResizeStop={handleResizeStop}
      minWidth={MIN_SIZE.width}
      minHeight={MIN_SIZE.height}
      enableResizing={isResizable}
      dragHandleClassName="drag-handle-selector"
      bounds={bounds ? 'window' : undefined}
      resizeHandleStyles={{
        right: { cursor: 'e-resize', width: '8px' },
        top: { cursor: 'n-resize', height: '8px' },
        left: { cursor: 'w-resize', width: '8px' },
        bottom: { cursor: 's-resize', height: '8px', backgroundColor: 'white' },
        topRight: { cursor: 'ne-resize', width: '16px', height: '16px'},
        bottomRight: { cursor: 'se-resize', width: '16px', height: '16px' },
        bottomLeft: { cursor: 'sw-resize', width: '16px', height: '16px' },
        topLeft: { cursor: 'nw-resize', width: '16px', height: '16px' },
      }}
      style={{ zIndex }}
      className={`bg-white rounded-xl flex flex-col shadow-2xl shadow-black backdrop-blur-md border-2 ${className}`}
      onMouseDown={() => bringToFront(storageKey)}
    >
      <div
        className={`drag-handle-selector flex justify-between items-center p-3 border-b border-gray-100 ${panelState.isMinimized ? 'opacity-80' : ''} bg-blue-50/50 sticky top-0 z-10`}
      >
        <h2
          className="text-base font-bold text-gray-800 flex items-center cursor-default"
          onClick={() => {
            console.log(`Header clicked for ${storageKey} - bring to front`);
            bringToFront(storageKey);
          }}
        >
          <span className="inline-block w-2.5 h-2.5 mr-2 rounded-full bg-green-500 shadow-md" />
          {title}
        </h2>

        <div className="flex items-center gap-2">
          <button
            onClick={onMinimizeClick}
            className="text-gray-600 w-fit hover:text-gray-900 hover:bg-amber-100 rounded-full aspect-square transition-colors px-1"
            title={'Minimize panel'}
          >
           <span className="w-4 h-4 inline-block">―</span>  
          </button>

          <button
            onClick={onCloseClick}
            className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded-full hover:bg-red-50"
            title="Close Panel"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto relative" style={{ maxHeight: 'calc(100% - 48px)' }}>
        {/* If minimized, hide the children area visually but keep header visible */}
        {!panelState.isMinimized && children}
      </div>
    </Rnd>}
    </>
  );
};

export default DraggableResizablePanel;