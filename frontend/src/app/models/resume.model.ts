/**
 * 简历编辑器 - 核心数据模型
 *
 * 块类型枚举：定义简历中可用的所有内容块类型
 */
export enum BlockType {
  HEADING = 'heading',
  PARAGRAPH = 'paragraph',
  LIST = 'list',
  IMAGE = 'image',
  ICON = 'icon',
  DIVIDER = 'divider',
}

/**
 * 图标块的内容结构
 */
export interface IconContent {
  /** FontAwesome 图标类名，如 'fa-solid fa-star' */
  iconClass: string;
  /** 图标尺寸 */
  size: 'sm' | 'lg' | '2x' | '3x';
  /** 图标颜色 (CSS 颜色值) */
  color: string;
}

/**
 * 图片块的内容结构
 */
export interface ImageContent {
  /** Base64 编码的图片数据 */
  base64: string;
  /** 图片描述/标题 */
  caption?: string;
  /** 图片裁剪形状 */
  shape?: 'circle' | 'square';
  /** 原始文件名 */
  fileName?: string;
}

/**
 * 列表项结构
 */
export interface ListItem {
  text: string;
  /** 缩进级别 0=顶级 */
  indentLevel: number;
}

/**
 * 列表块的内容结构
 */
export interface ListContent {
  items: ListItem[];
  /** 列表样式: bullet(圆点), ordered(有序), none(无标记) */
  listStyle: 'bullet' | 'ordered' | 'none';
}

/**
 * 块级样式配置（用于一键排版和手动调整）
 */
export interface BlockStyles {
  textAlign?: 'left' | 'center' | 'right';
  fontSize?: number;       // px
  fontFamily?: string;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  color?: string;
  marginTop?: number;      // px
  marginBottom?: number;   // px
  lineHeight?: number;
  paddingLeft?: number;    // px
  paddingRight?: number;   // px
}

/**
 * Quill Delta 操作集（富文本内容格式）
 * 实际类型为 quill-delta 的 Delta 类，此处用接口抽象
 */
export interface BlockDelta {
  ops: Array<{
    insert?: string | object;
    attributes?: Record<string, unknown>;
    retain?: number;
    delete?: number;
  }>;
}

// ================================================================
// 多列布局模型
// ================================================================

/** 单列配置 */
export interface ColumnConfig {
  /** 列唯一标识 */
  id: string;
  /** 列宽度百分比 (1-100)，所有列之和应 = 100 */
  widthPercent: number;
}

/** 预设布局模板 ID */
export type LayoutPresetId = 'single' | 'two-even' | 'two-left' | 'two-right' | 'three-even' | 'custom';

/** 布局预设定义 */
export interface LayoutPreset {
  id: LayoutPresetId;
  name: string;           // 显示名称
  icon: string;           // FontAwesome 图标
  columns: ColumnConfig[];
}

/** 简历布局配置 */
export interface ResumeLayout {
  /** 当前使用的预设 ID */
  presetId: LayoutPresetId;
  /** 列定义数组 */
  columns: ColumnConfig[];
}

/** 内置布局预设 */
export const LAYOUT_PRESETS: LayoutPreset[] = [
  { id: 'single',     name: '单列',     icon: 'fa-solid fa-grip-lines',         columns: [{ id: 'col-1', widthPercent: 100 }] },
  { id: 'two-even',   name: '双列均分', icon: 'fa-solid fa-columns',             columns: [{ id: 'col-1', widthPercent: 50 }, { id: 'col-2', widthPercent: 50 }] },
  { id: 'two-left',   name: '左窄右宽', icon: 'fa-solid fa-grip-lines-vertical', columns: [{ id: 'col-1', widthPercent: 35 }, { id: 'col-2', widthPercent: 65 }] },
  { id: 'two-right',  name: '左宽右窄', icon: 'fa-solid fa-grip-lines-vertical', columns: [{ id: 'col-1', widthPercent: 65 }, { id: 'col-2', widthPercent: 35 }] },
  { id: 'three-even', name: '三列均分', icon: 'fa-solid fa-table-columns',       columns: [{ id: 'col-1', widthPercent: 33 }, { id: 'col-2', widthPercent: 34 }, { id: 'col-3', widthPercent: 33 }] },
];

// ================================================================
// 块模型 (新增 columnId)
// ================================================================

/**
 * 单个块实体 - 简历的最小组成单元
 */
export interface Block {
  /** 唯一标识 (UUID v4) */
  id: string;
  /** 块类型 */
  type: BlockType;
  /**
   * 块内容，根据 type 不同存储不同数据：
   * - HEADING/PARAGRAPH: BlockDelta (Quill Delta)
   * - LIST: ListContent
   * - IMAGE: ImageContent
   * - ICON: IconContent
   * - DIVIDER: 通常为 null
   */
  content: BlockDelta | ListContent | ImageContent | IconContent | null;
  /** 块级样式（用于一键排版覆盖） */
  styles?: BlockStyles;
  /** 所属列 ID（多列布局下标记块归属哪一列） */
  columnId: string;
  /** 排序权重（在同一列中的位置顺序） */
  sortOrder: number;
}

/**
 * 顶层简历数据结构
 */
export interface ResumeData {
  /** 简历唯一标识 */
  id: string;
  /** 简历名称 */
  title: string;
  /** 页面布局配置 */
  layout: ResumeLayout;
  /** 所有内容块的有序数组 */
  blocks: Block[];
  /** 最后更新时间 */
  updatedAt: Date;
}

/**
 * 创建默认空块的工厂数据
 */
export const DEFAULT_HEADING_DELTA: BlockDelta = {
  ops: [{ insert: '姓名 / 职位名称\n' }],
};

export const DEFAULT_PARAGRAPH_DELTA: BlockDelta = {
  ops: [{ insert: '在此输入您的个人简介或工作经历…\n' }],
};
