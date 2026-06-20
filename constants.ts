import { FileCategory } from './types';

interface CategoryMeta {
  label: string;
  emoji: string;
  color: string; // 主题色
  exts: string[];
}

// 各类别的元数据：中文名、emoji、糖果主题色、对应后缀
export const CATEGORIES: Record<FileCategory, CategoryMeta> = {
  image: {
    label: '图片',
    emoji: '🖼️',
    color: '#f472b6',
    exts: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'heic', 'avif'],
  },
  document: {
    label: '文档',
    emoji: '📄',
    color: '#60a5fa',
    exts: ['pdf', 'doc', 'docx', 'txt', 'md', 'rtf', 'ppt', 'pptx', 'xls', 'xlsx', 'csv'],
  },
  video: {
    label: '视频',
    emoji: '🎬',
    color: '#a78bfa',
    exts: ['mp4', 'mov', 'avi', 'mkv', 'webm', 'flv', 'wmv', 'm4v'],
  },
  audio: {
    label: '音乐',
    emoji: '🎵',
    color: '#34d399',
    exts: ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma'],
  },
  code: {
    label: '代码',
    emoji: '💻',
    color: '#fbbf24',
    exts: ['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'go', 'rs', 'html', 'css', 'json', 'sh', 'rb', 'php'],
  },
  archive: {
    label: '压缩包',
    emoji: '📦',
    color: '#fb923c',
    exts: ['zip', 'rar', '7z', 'tar', 'gz', 'bz2'],
  },
  other: {
    label: '其他',
    emoji: '📁',
    color: '#94a3b8',
    exts: [],
  },
};

// 根据文件名后缀判断类别
export function categorize(fileName: string): { category: FileCategory; ext: string } {
  const ext = (fileName.split('.').pop() || '').toLowerCase();
  for (const key of Object.keys(CATEGORIES) as FileCategory[]) {
    if (CATEGORIES[key].exts.includes(ext)) {
      return { category: key, ext };
    }
  }
  return { category: 'other', ext };
}

// 演示用的示例文件名
export const DEMO_FILES = [
  '海边日落.jpg',
  '猫咪.png',
  '团队合影.heic',
  '季度报告.pdf',
  '会议纪要.docx',
  '读书笔记.md',
  '旅行vlog.mp4',
  '生日派对.mov',
  '晚安电台.mp3',
  '钢琴曲.flac',
  'App.tsx',
  'main.py',
  'index.html',
  '项目素材.zip',
  '备份.tar.gz',
  '神秘文件.xyz',
];
