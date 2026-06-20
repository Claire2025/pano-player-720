import React from 'react';
import { DesktopItem } from '../types';
import { CATEGORIES } from '../constants';
import { X } from 'lucide-react';

interface Props {
  item: DesktopItem;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onRemove: (id: string) => void;
}

export const DesktopFileIcon: React.FC<Props> = ({ item, onDragStart, onDragEnd, onRemove }) => {
  const meta = CATEGORIES[item.category];

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', item.id);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(item.id);
      }}
      onDragEnd={onDragEnd}
      title={item.name}
      className="group relative flex w-20 cursor-grab flex-col items-center gap-1 rounded-xl p-2 transition-all hover:scale-110 hover:-rotate-2 active:cursor-grabbing active:scale-95"
      style={{ animation: 'pop-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
    >
      {/* 删除按钮 */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove(item.id);
        }}
        className="absolute -right-0.5 -top-0.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white opacity-0 shadow transition-opacity group-hover:opacity-100"
        title="删除"
      >
        <X size={12} strokeWidth={3} />
      </button>

      {/* 图标本体 */}
      <div
        className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl text-3xl shadow-lg ring-1 ring-white/40 transition-transform group-hover:shadow-xl"
        style={{ background: `linear-gradient(135deg, ${meta.color}cc, ${meta.color}77)` }}
      >
        {item.previewUrl ? (
          <img src={item.previewUrl} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <span className="drop-shadow-sm">{meta.emoji}</span>
        )}
      </div>

      {/* 文件名 */}
      <span className="line-clamp-2 max-w-full break-all text-center text-[11px] font-medium leading-tight text-white/90 drop-shadow">
        {item.name}
      </span>
    </div>
  );
};
