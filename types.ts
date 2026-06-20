// 文件类别
export type FileCategory =
  | 'image'
  | 'document'
  | 'video'
  | 'audio'
  | 'code'
  | 'archive'
  | 'other';

// 桌面上的一个文件
export interface DesktopItem {
  id: string;
  name: string;
  ext: string;
  category: FileCategory;
  previewUrl?: string; // 图片预览（本地 ObjectURL）
  zoneId: string | null; // 所在分区，null 表示未归类（停在桌面上）
  addedAt: number;
}

// 一个桌面分区
export interface Zone {
  id: string;
  title: string;
  emoji: string;
  color: string; // 主题色 hex
  accepts: FileCategory | 'all'; // 该分区自动接收的文件类型
  x: number;
  y: number;
  w: number;
  h: number;
}
