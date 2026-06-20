import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Upload, Plus, Wand2, Sparkles, Trash2, LayoutGrid } from 'lucide-react';
import { DesktopItem, FileCategory, Zone as ZoneType } from './types';
import { CATEGORIES, categorize, DEMO_FILES } from './constants';
import { Zone } from './components/Zone';
import { DesktopFileIcon } from './components/DesktopFileIcon';

const STORAGE_KEY = 'fun-desktop-v1';
const uid = () => Math.random().toString(36).slice(2, 10);

// 默认分区布局
function defaultZones(): ZoneType[] {
  const base: Array<[FileCategory, number, number]> = [
    ['image', 40, 100],
    ['document', 400, 100],
    ['video', 760, 100],
    ['audio', 40, 380],
    ['code', 400, 380],
    ['archive', 760, 380],
  ];
  return base.map(([cat, x, y]) => ({
    id: uid(),
    title: CATEGORIES[cat].label + '区',
    emoji: CATEGORIES[cat].emoji,
    color: CATEGORIES[cat].color,
    accepts: cat,
    x, y, w: 330, h: 250,
  }));
}

function load(): { zones: ZoneType[]; items: DesktopItem[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // 重新加载时 ObjectURL 已失效，清掉预览避免裂图
      const items: DesktopItem[] = (parsed.items || []).map((it: DesktopItem) => ({ ...it, previewUrl: undefined }));
      return { zones: parsed.zones || defaultZones(), items };
    }
  } catch { /* ignore */ }
  return { zones: defaultZones(), items: [] };
}

export default function App() {
  const initial = useMemo(load, []);
  const [zones, setZones] = useState<ZoneType[]>(initial.zones);
  const [items, setItems] = useState<DesktopItem[]>(initial.items);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overZone, setOverZone] = useState<string | null>(null);
  const [flash, setFlash] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 持久化（不存预览 URL）
  useEffect(() => {
    const slim = items.map(({ previewUrl, ...rest }) => rest);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ zones, items: slim }));
  }, [zones, items]);

  const toast = (msg: string) => {
    setFlash(msg);
    window.setTimeout(() => setFlash(''), 1800);
  };

  // 为某个类别找到合适的目标分区
  const routeZone = useCallback((cat: FileCategory): string | null => {
    const exact = zones.find((z) => z.accepts === cat);
    if (exact) return exact.id;
    const any = zones.find((z) => z.accepts === 'all');
    return any ? any.id : null;
  }, [zones]);

  // 导入文件（forcedZoneId 不为空时强制放入该分区）
  const importFiles = useCallback((files: FileList | File[], forcedZoneId?: string) => {
    const arr = Array.from(files);
    if (!arr.length) return;
    const created: DesktopItem[] = arr.map((file) => {
      const { category, ext } = categorize(file.name);
      const isImg = category === 'image';
      return {
        id: uid(),
        name: file.name,
        ext,
        category,
        previewUrl: isImg ? URL.createObjectURL(file) : undefined,
        zoneId: forcedZoneId ?? routeZone(category),
        addedAt: Date.now(),
      };
    });
    setItems((prev) => [...prev, ...created]);
    toast(`已添加 ${created.length} 个文件，自动归类完成 ✨`);
  }, [routeZone]);

  // 添加示例文件
  const addDemo = () => {
    const created: DesktopItem[] = DEMO_FILES.map((name) => {
      const { category, ext } = categorize(name);
      return {
        id: uid(), name, ext, category,
        zoneId: routeZone(category), addedAt: Date.now(),
      };
    });
    setItems((prev) => [...prev, ...created]);
    toast('已撒入一把示例文件 🎉');
  };

  // 文件移动到目标分区（或桌面）
  const moveItem = (id: string, zoneId: string | null) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, zoneId } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const t = prev.find((i) => i.id === id);
      if (t?.previewUrl) URL.revokeObjectURL(t.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  // 重新自动归类所有文件
  const autoArrange = () => {
    setItems((prev) => prev.map((it) => ({ ...it, zoneId: routeZone(it.category) })));
    toast('已按类型重新归类 🪄');
  };

  // 分区操作
  const updateZone = (z: ZoneType) => setZones((prev) => prev.map((p) => (p.id === z.id ? z : p)));
  const moveZone = (id: string, x: number, y: number) => setZones((prev) => prev.map((z) => (z.id === id ? { ...z, x, y } : z)));
  const resizeZone = (id: string, w: number, h: number) => setZones((prev) => prev.map((z) => (z.id === id ? { ...z, w, h } : z)));
  const deleteZone = (id: string) => {
    setZones((prev) => prev.filter((z) => z.id !== id));
    setItems((prev) => prev.map((it) => (it.zoneId === id ? { ...it, zoneId: null } : it)));
  };
  const addZone = () => {
    setZones((prev) => [...prev, {
      id: uid(), title: '新分区', emoji: '⭐', color: '#22d3ee',
      accepts: 'all', x: 120 + prev.length * 24, y: 160 + prev.length * 24, w: 330, h: 250,
    }]);
  };

  // 分区内的落点处理
  const handleZoneDrop = (zoneId: string, e: React.DragEvent) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      importFiles(e.dataTransfer.files, zoneId);
    } else if (draggingId) {
      moveItem(draggingId, zoneId);
    }
    setDraggingId(null);
  };

  // 桌面背景落点：系统文件自动归类；内部拖拽则丢回桌面
  const handleDesktopDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      importFiles(e.dataTransfer.files);
    } else if (draggingId) {
      moveItem(draggingId, null);
    }
    setDraggingId(null);
    setOverZone(null);
  };

  const unzoned = items.filter((it) => it.zoneId === null);

  return (
    <div
      className="relative h-full w-full overflow-hidden font-sans text-white"
      style={{ background: 'radial-gradient(circle at 20% 20%, #3b2f63, #1e1b3a 45%, #0f0e1f 100%)' }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDesktopDrop}
    >
      {/* 漂浮装饰 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {['🎈', '✨', '🌙', '⭐', '🪐', '☁️'].map((e, i) => (
          <span
            key={i}
            className="absolute text-4xl opacity-20"
            style={{
              left: `${(i * 17 + 8) % 95}%`,
              top: `${(i * 23 + 12) % 88}%`,
              animation: `float ${6 + i}s ease-in-out ${i * 0.6}s infinite`,
            }}
          >{e}</span>
        ))}
      </div>

      {/* 顶部工具栏 */}
      <header className="absolute left-1/2 top-4 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 px-3 py-2 shadow-2xl backdrop-blur-xl">
        <div className="mr-1.5 flex items-center gap-1.5 pr-2 font-extrabold tracking-tight">
          <LayoutGrid size={18} className="text-fuchsia-300" /> 趣味桌面
        </div>
        <ToolBtn onClick={() => fileInputRef.current?.click()} icon={<Upload size={16} />} label="添加文件" />
        <ToolBtn onClick={addDemo} icon={<Sparkles size={16} />} label="示例" />
        <ToolBtn onClick={addZone} icon={<Plus size={16} />} label="新分区" />
        <ToolBtn onClick={autoArrange} icon={<Wand2 size={16} />} label="一键归类" />
        <ToolBtn
          onClick={() => { if (confirm('清空所有文件？')) { items.forEach((i) => i.previewUrl && URL.revokeObjectURL(i.previewUrl)); setItems([]); } }}
          icon={<Trash2 size={16} />} label="清空" danger
        />
      </header>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => { if (e.target.files) importFiles(e.target.files); e.target.value = ''; }}
      />

      {/* 分区 */}
      {zones.map((zone) => (
        <Zone
          key={zone.id}
          zone={zone}
          items={items.filter((it) => it.zoneId === zone.id)}
          isDropTarget={overZone === zone.id}
          onMove={moveZone}
          onResize={resizeZone}
          onUpdate={updateZone}
          onDelete={deleteZone}
          onDropFile={handleZoneDrop}
          onDragOverZone={setOverZone}
          onFileDragStart={setDraggingId}
          onFileDragEnd={() => setDraggingId(null)}
          onRemoveFile={removeItem}
        />
      ))}

      {/* 底部未归类托盘 */}
      <div className="absolute bottom-4 left-1/2 z-20 w-[min(92vw,900px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-white/10 p-2 shadow-xl backdrop-blur-xl">
        <div className="mb-1 flex items-center gap-2 px-1 text-xs font-semibold text-white/70">
          🗂️ 未归类（拖到上方分区即可整理） · 共 {unzoned.length} 个
        </div>
        <div className="flex min-h-[60px] flex-wrap content-start gap-1">
          {unzoned.length === 0 ? (
            <div className="flex w-full items-center justify-center py-3 text-xs text-white/40">
              这里很干净，所有文件都已各就各位 🎯
            </div>
          ) : (
            unzoned.map((it) => (
              <DesktopFileIcon
                key={it.id}
                item={it}
                onDragStart={setDraggingId}
                onDragEnd={() => setDraggingId(null)}
                onRemove={removeItem}
              />
            ))
          )}
        </div>
      </div>

      {/* 提示气泡 */}
      {flash && (
        <div className="absolute left-1/2 top-20 z-40 -translate-x-1/2 rounded-full bg-black/70 px-5 py-2 text-sm font-medium shadow-xl backdrop-blur"
          style={{ animation: 'pop-in 0.3s ease' }}>
          {flash}
        </div>
      )}
    </div>
  );
}

const ToolBtn: React.FC<{ onClick: () => void; icon: React.ReactNode; label: string; danger?: boolean }> = ({ onClick, icon, label, danger }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-all hover:scale-105 active:scale-95 ${
      danger ? 'text-rose-200 hover:bg-rose-500/30' : 'text-white/90 hover:bg-white/20'
    }`}
  >
    {icon}<span className="hidden sm:inline">{label}</span>
  </button>
);
