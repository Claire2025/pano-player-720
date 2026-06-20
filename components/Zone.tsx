import React, { useRef, useState } from 'react';
import { DesktopItem, FileCategory, Zone as ZoneType } from '../types';
import { CATEGORIES } from '../constants';
import { DesktopFileIcon } from './DesktopFileIcon';
import { Pencil, Trash2, Check, GripVertical } from 'lucide-react';

interface Props {
  zone: ZoneType;
  items: DesktopItem[];
  isDropTarget: boolean;
  onMove: (id: string, x: number, y: number) => void;
  onResize: (id: string, w: number, h: number) => void;
  onUpdate: (zone: ZoneType) => void;
  onDelete: (id: string) => void;
  onDropFile: (zoneId: string, e: React.DragEvent) => void;
  onDragOverZone: (zoneId: string | null) => void;
  onFileDragStart: (id: string) => void;
  onFileDragEnd: () => void;
  onRemoveFile: (id: string) => void;
}

const PALETTE = ['#f472b6', '#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#fb923c', '#f87171', '#22d3ee', '#94a3b8'];

export const Zone: React.FC<Props> = ({
  zone, items, isDropTarget,
  onMove, onResize, onUpdate, onDelete,
  onDropFile, onDragOverZone, onFileDragStart, onFileDragEnd, onRemoveFile,
}) => {
  const [editing, setEditing] = useState(false);
  const dragState = useRef<{ kind: 'move' | 'resize'; startX: number; startY: number; ox: number; oy: number } | null>(null);

  const startDrag = (kind: 'move' | 'resize') => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragState.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      ox: kind === 'move' ? zone.x : zone.w,
      oy: kind === 'move' ? zone.y : zone.h,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = dragState.current;
    if (!s) return;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    if (s.kind === 'move') {
      onMove(zone.id, Math.max(0, s.ox + dx), Math.max(0, s.oy + dy));
    } else {
      onResize(zone.id, Math.max(180, s.ox + dx), Math.max(140, s.oy + dy));
    }
  };

  const endDrag = () => { dragState.current = null; };

  return (
    <div
      className="absolute flex flex-col overflow-hidden rounded-3xl border border-white/30 shadow-2xl backdrop-blur-md transition-[box-shadow,transform] duration-150"
      style={{
        left: zone.x,
        top: zone.y,
        width: zone.w,
        height: zone.h,
        background: `linear-gradient(160deg, ${zone.color}33, ${zone.color}14)`,
        boxShadow: isDropTarget
          ? `0 0 0 3px ${zone.color}, 0 20px 40px -10px ${zone.color}88`
          : '0 18px 40px -16px rgba(0,0,0,0.55)',
        transform: isDropTarget ? 'scale(1.015)' : 'scale(1)',
      }}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onDragOver={(e) => { e.preventDefault(); onDragOverZone(zone.id); }}
      onDragLeave={() => onDragOverZone(null)}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDragOverZone(null); onDropFile(zone.id, e); }}
    >
      {/* 标题栏（拖动手柄） */}
      <div
        onPointerDown={startDrag('move')}
        className="flex cursor-grab touch-none select-none items-center gap-2 px-3 py-2 active:cursor-grabbing"
        style={{ background: `linear-gradient(90deg, ${zone.color}dd, ${zone.color}99)` }}
      >
        <GripVertical size={16} className="text-white/70" />
        <span className="text-lg">{zone.emoji}</span>
        <span className="flex-1 truncate font-bold text-white drop-shadow-sm">{zone.title}</span>
        <span className="rounded-full bg-white/25 px-2 py-0.5 text-[11px] font-semibold text-white">
          {items.length}
        </span>
        <button
          onClick={() => setEditing((v) => !v)}
          className="rounded-lg p-1 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          title="编辑分区"
        >
          {editing ? <Check size={15} /> : <Pencil size={15} />}
        </button>
        <button
          onClick={() => onDelete(zone.id)}
          className="rounded-lg p-1 text-white/80 transition-colors hover:bg-rose-500 hover:text-white"
          title="删除分区"
        >
          <Trash2 size={15} />
        </button>
      </div>

      {/* 编辑面板 */}
      {editing && (
        <div className="space-y-2 border-b border-white/20 bg-black/30 p-3 text-xs text-white">
          <input
            value={zone.title}
            onChange={(e) => onUpdate({ ...zone, title: e.target.value })}
            className="w-full rounded-lg bg-white/15 px-2 py-1.5 outline-none ring-1 ring-white/20 focus:ring-white/50"
            placeholder="分区名称"
          />
          <div>
            <div className="mb-1 text-white/60">接收类型</div>
            <select
              value={zone.accepts}
              onChange={(e) => onUpdate({ ...zone, accepts: e.target.value as FileCategory | 'all' })}
              className="w-full rounded-lg bg-white/15 px-2 py-1.5 text-white outline-none ring-1 ring-white/20 focus:ring-white/50 [&>option]:text-black"
            >
              <option value="all">全部类型</option>
              {(Object.keys(CATEGORIES) as FileCategory[]).map((c) => (
                <option key={c} value={c}>{CATEGORIES[c].emoji} {CATEGORIES[c].label}</option>
              ))}
            </select>
          </div>
          <div>
            <div className="mb-1 text-white/60">主题色</div>
            <div className="flex flex-wrap gap-1.5">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate({ ...zone, color: c })}
                  className={`h-6 w-6 rounded-full ring-2 transition-transform hover:scale-110 ${zone.color === c ? 'ring-white' : 'ring-transparent'}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 文件区 */}
      <div className="flex flex-1 flex-wrap content-start gap-1 overflow-y-auto p-2">
        {items.length === 0 ? (
          <div className="flex h-full w-full select-none flex-col items-center justify-center text-center text-xs text-white/50">
            <span className="mb-1 text-2xl opacity-60">
              {zone.accepts === 'all' ? '✨' : CATEGORIES[zone.accepts].emoji}
            </span>
            把{zone.accepts === 'all' ? '文件' : CATEGORIES[zone.accepts].label}拖到这里
          </div>
        ) : (
          items.map((it) => (
            <DesktopFileIcon
              key={it.id}
              item={it}
              onDragStart={onFileDragStart}
              onDragEnd={onFileDragEnd}
              onRemove={onRemoveFile}
            />
          ))
        )}
      </div>

      {/* 缩放手柄 */}
      <div
        onPointerDown={startDrag('resize')}
        className="absolute bottom-0 right-0 h-6 w-6 cursor-nwse-resize touch-none"
        title="拖动调整大小"
      >
        <div className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-sm border-b-2 border-r-2 border-white/70" />
      </div>
    </div>
  );
};
