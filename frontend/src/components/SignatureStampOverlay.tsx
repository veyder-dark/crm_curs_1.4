import { useRef, useState, useEffect, useCallback } from 'react';
import type { StampPosition, DocType } from '../utils/companyInfo';

export type { StampPosition, DocType };

interface SignatureStampOverlayProps {
  kind: 'signature' | 'stamp';
  image: string;
  position: StampPosition;
  docType: DocType;
  editable: boolean;
  containerWidthPx: number;
  onPositionChange: (pos: StampPosition) => void;
  zIndex?: number;
}

const PRINT_WIDTH_MM = 170;
const MIN_SIZE_MM = 8;

export function SignatureStampOverlay({
  kind,
  image,
  position,
  editable,
  containerWidthPx,
  onPositionChange,
  zIndex = 50,
}: SignatureStampOverlayProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<{ kind: 'move' | 'nw' | 'ne' | 'sw' | 'se'; startX: number; startY: number; startPos: StampPosition } | null>(null);
  const [mmPerPx, setMmPerPx] = useState(PRINT_WIDTH_MM / 720);

  useEffect(() => {
    if (containerWidthPx > 0) setMmPerPx(PRINT_WIDTH_MM / containerWidthPx);
  }, [containerWidthPx]);

  const pxPerMm = 1 / mmPerPx;

  const left = position.x * pxPerMm;
  const top = position.y * pxPerMm;
  const width = position.width * pxPerMm;
  const height = position.height * pxPerMm;

  const onMouseDown = useCallback((handleKind: 'move' | 'nw' | 'ne' | 'sw' | 'se') => (e: React.MouseEvent) => {
    if (!editable) return;
    e.preventDefault();
    e.stopPropagation();
    setDragging({ kind: handleKind, startX: e.clientX, startY: e.clientY, startPos: { ...position } });
  }, [editable, position]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => {
      const dxPx = e.clientX - dragging.startX;
      const dyPx = e.clientY - dragging.startY;
      const dxMm = dxPx * mmPerPx;
      const dyMm = dyPx * mmPerPx;
      const start = dragging.startPos;
      let next = { ...start };
      if (dragging.kind === 'move') {
        next = { ...start, x: start.x + dxMm, y: start.y + dyMm };
      } else {
        if (dragging.kind.includes('e')) next.width = Math.max(MIN_SIZE_MM, start.width + dxMm);
        if (dragging.kind.includes('w')) {
          next.width = Math.max(MIN_SIZE_MM, start.width - dxMm);
          next.x = start.x + (start.width - next.width);
        }
        if (dragging.kind.includes('s')) next.height = Math.max(MIN_SIZE_MM, start.height + dyMm);
        if (dragging.kind.includes('n')) {
          next.height = Math.max(MIN_SIZE_MM, start.height - dyMm);
          next.y = start.y + (start.height - next.height);
        }
      }
      onPositionChange(next);
    };
    const onUp = () => setDragging(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [dragging, mmPerPx, onPositionChange]);

  const handleStyle: React.CSSProperties = {
    position: 'absolute',
    width: '10px',
    height: '10px',
    background: '#3b82f6',
    border: '1px solid white',
    borderRadius: '2px',
    cursor: 'pointer',
  };

  return (
    <div
      ref={ref}
      data-stamp-kind={kind}
      data-stamp-doc={editable ? 'editing' : 'rendered'}
      style={{
        position: 'absolute',
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
        zIndex: editable ? zIndex : 5,
        cursor: editable ? (dragging?.kind === 'move' ? 'grabbing' : 'grab') : 'default',
        border: editable ? '1px dashed #3b82f6' : 'none',
        boxShadow: editable ? '0 0 0 9999px rgba(59,130,246,0.04)' : 'none',
        pointerEvents: editable ? 'auto' : 'none',
        background: 'transparent',
        userSelect: 'none',
      }}
      onMouseDown={editable ? onMouseDown('move') : undefined}
    >
      <img
        src={image}
        alt={kind === 'signature' ? 'Подпись' : 'Печать'}
        draggable={false}
        style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
      />
      {editable && (
        <>
          <div style={{ ...handleStyle, top: '-5px', left: '-5px', cursor: 'nwse-resize' }} onMouseDown={onMouseDown('nw')} />
          <div style={{ ...handleStyle, top: '-5px', right: '-5px', cursor: 'nesw-resize' }} onMouseDown={onMouseDown('ne')} />
          <div style={{ ...handleStyle, bottom: '-5px', left: '-5px', cursor: 'nesw-resize' }} onMouseDown={onMouseDown('sw')} />
          <div style={{ ...handleStyle, bottom: '-5px', right: '-5px', cursor: 'nwse-resize' }} onMouseDown={onMouseDown('se')} />
        </>
      )}
    </div>
  );
}
