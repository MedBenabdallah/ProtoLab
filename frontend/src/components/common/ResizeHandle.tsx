import React, { useState, useEffect, useRef } from 'react';

export interface ResizeHandleProps {
  /**
   * 'col': vertical divider bar, dragging left/right resizes width (cursor: col-resize)
   * 'row': horizontal divider bar, dragging up/down resizes height (cursor: row-resize)
   */
  direction?: 'col' | 'row';
  /**
   * Called during drag with delta in pixels from the previous mouse position.
   * Also passes the mouse event for coordinate-based math if needed.
   */
  onResize: (delta: number, e: MouseEvent) => void;
  /**
   * Called when drag completes
   */
  onResizeEnd?: () => void;
  /**
   * Called on double click to reset size to default
   */
  onReset?: () => void;
  /**
   * Optional custom tooltip
   */
  tooltip?: string;
  className?: string;
}

export const ResizeHandle: React.FC<ResizeHandleProps> = ({
  direction = 'col',
  onResize,
  onResizeEnd,
  onReset,
  tooltip,
  className = ''
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const lastCoordRef = useRef<number>(0);
  const onResizeRef = useRef(onResize);
  const onResizeEndRef = useRef(onResizeEnd);

  useEffect(() => {
    onResizeRef.current = onResize;
  }, [onResize]);

  useEffect(() => {
    onResizeEndRef.current = onResizeEnd;
  }, [onResizeEnd]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const current = direction === 'col' ? e.clientX : e.clientY;
      const delta = current - lastCoordRef.current;
      lastCoordRef.current = current;
      onResizeRef.current(delta, e);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      if (onResizeEndRef.current) {
        onResizeEndRef.current();
      }
    };

    document.body.style.cursor = direction === 'col' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, direction]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    lastCoordRef.current = direction === 'col' ? e.clientX : e.clientY;
    setIsDragging(true);
  };

  const isCol = direction === 'col';
  const defaultTooltip = isCol
    ? 'Glisser pour ajuster la largeur • Double-clic pour réinitialiser'
    : 'Glisser pour ajuster la hauteur • Double-clic pour réinitialiser';

  return (
    <div
      onMouseDown={handleMouseDown}
      onDoubleClick={onReset}
      title={tooltip || defaultTooltip}
      className={`group relative z-30 flex items-center justify-center select-none transition-colors duration-150 ${
        isCol
          ? 'w-2 hover:w-2 cursor-col-resize h-full -mx-1'
          : 'h-2 hover:h-2 cursor-row-resize w-full -my-1'
      } ${
        isDragging
          ? isCol
            ? 'bg-blue-500/80 dark:bg-cyan-500/80'
            : 'bg-blue-500/80 dark:bg-cyan-500/80'
          : 'hover:bg-blue-500/30 dark:hover:bg-cyan-500/30'
      } ${className}`}
    >
      {/* Visual pill/grip indicator */}
      <div
        className={`rounded-full transition-all ${
          isCol
            ? 'w-[2px] h-6 group-hover:h-10 group-hover:w-[3px]'
            : 'h-[2px] w-6 group-hover:w-10 group-hover:h-[3px]'
        } ${
          isDragging
            ? 'bg-white shadow-sm'
            : 'bg-slate-300 dark:bg-studio-700 group-hover:bg-blue-600 dark:group-hover:bg-cyan-400'
        }`}
      />
    </div>
  );
};
