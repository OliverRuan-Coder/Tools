import { Injectable, signal, computed } from '@angular/core';
import { v4 as uuidv4 } from 'uuid';
import {
  ResumeData,
  ResumeLayout,
  LayoutPresetId,
  LAYOUT_PRESETS,
  ColumnConfig,
  Block,
  BlockType,
} from '../../models/resume.model';
import { StorageService } from './storage.service';

/**
 * 简历编辑器全局状态管理
 * 使用 Angular Signals 实现响应式状态，支持多列布局
 */
@Injectable({
  providedIn: 'root',
})
export class ResumeStateService {
  /** 当前正在编辑的简历 */
  readonly currentResume = signal<ResumeData | null>(null);

  /** 当前处于编辑态的块 ID（null 表示所有块处于预览态） */
  readonly editingBlockId = signal<string | null>(null);

  /** 加载中状态 */
  readonly isLoading = signal<boolean>(false);

  /** 当前活跃的列 ID（侧边栏添加块时默认加入此列） */
  readonly activeColumnId = signal<string>('col-1');

  constructor(private storageService: StorageService) {}

  // ---------------------------------------------------------------
  // 初始化
  // ---------------------------------------------------------------

  async initialize(): Promise<void> {
    this.isLoading.set(true);
    try {
      const resume = await this.storageService.loadDefault();
      this.currentResume.set(resume);
      // 确保 activeColumnId 指向第一个有效列
      const firstCol = resume.layout.columns[0];
      if (firstCol) this.activeColumnId.set(firstCol.id);
    } finally {
      this.isLoading.set(false);
    }
  }

  // ---------------------------------------------------------------
  // 列辅助
  // ---------------------------------------------------------------

  /** 获取指定列中的所有块（按 sortOrder 排序） */
  blocksByColumn(columnId: string): Block[] {
    const resume = this.currentResume();
    if (!resume) return [];
    return resume.blocks
      .filter((b) => b.columnId === columnId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  /** 获取当前简历的列配置 */
  columns(): ColumnConfig[] {
    return this.currentResume()?.layout.columns || [];
  }

  // ---------------------------------------------------------------
  // 布局操作
  // ---------------------------------------------------------------

  /** 切换布局预设 */
  async switchLayout(presetId: LayoutPresetId): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;

    const preset = LAYOUT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    const newLayout: ResumeLayout = {
      presetId,
      columns: preset.columns.map((c) => ({ ...c })),
    };

    // 将现有块重新分配到各列（轮询分配）
    const newColumnIds = newLayout.columns.map((c) => c.id);
    const updatedBlocks = resume.blocks.map((block, idx) => {
      const assignedCol = newColumnIds[idx % newColumnIds.length];
      return { ...block, columnId: assignedCol };
    });

    // 重新计算每列内的 sortOrder
    const colCounters = new Map<string, number>();
    const reordered = updatedBlocks.map((b) => {
      const idx = colCounters.get(b.columnId) || 0;
      colCounters.set(b.columnId, idx + 1);
      return { ...b, sortOrder: idx };
    });

    const updated: ResumeData = { ...resume, layout: newLayout, blocks: reordered };
    this.currentResume.set(updated);
    this.activeColumnId.set(newColumnIds[0]);
    await this.storageService.saveResume(updated);
  }

  /** 自定义布局：更新列配置 */
  async updateLayout(newColumns: ColumnConfig[]): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;
    if (newColumns.length < 1 || newColumns.length > 5) return; // 限制 1-5 列

    const totalWidth = newColumns.reduce((sum, c) => sum + c.widthPercent, 0);
    if (Math.abs(totalWidth - 100) > 1) return; // 宽度和必须接近 100%

    const newLayout: ResumeLayout = {
      presetId: 'custom',
      columns: newColumns,
    };

    // 移除不再存在的列的块，将其重新分配到第一列
    const newColIds = new Set(newColumns.map((c) => c.id));
    const fallbackColId = newColumns[0].id;
    const updatedBlocks = resume.blocks.map((b) => ({
      ...b,
      columnId: newColIds.has(b.columnId) ? b.columnId : fallbackColId,
    }));

    const updated: ResumeData = { ...resume, layout: newLayout, blocks: updatedBlocks };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  // ---------------------------------------------------------------
  // 块操作
  // ---------------------------------------------------------------

  /** 添加新块到指定列的尾部 */
  async addBlock(type: BlockType, columnId?: string): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;

    const targetCol = columnId || this.activeColumnId() || resume.layout.columns[0]?.id || 'col-1';
    const existingBlocks = this.blocksByColumn(targetCol);
    const sortOrder = existingBlocks.length;

    const newBlock = this.storageService.createDefaultBlockByType(type, targetCol, sortOrder);
    const updated: ResumeData = {
      ...resume,
      blocks: [...resume.blocks, newBlock],
    };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  /** 更新单个块的内容或样式 */
  async updateBlock(blockId: string, changes: Partial<Block>): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;

    const updated: ResumeData = {
      ...resume,
      blocks: resume.blocks.map((b) =>
        b.id === blockId ? { ...b, ...changes } : b,
      ),
    };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  /** 删除块 */
  async removeBlock(blockId: string): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;

    const updated: ResumeData = {
      ...resume,
      blocks: resume.blocks.filter((b) => b.id !== blockId),
    };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  /** 移动块到指定列 */
  async moveBlockToColumn(blockId: string, targetColumnId: string): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;

    const targetColBlocks = this.blocksByColumn(targetColumnId);
    const newSortOrder = targetColBlocks.length;

    const updated: ResumeData = {
      ...resume,
      blocks: resume.blocks.map((b) =>
        b.id === blockId
          ? { ...b, columnId: targetColumnId, sortOrder: newSortOrder }
          : b,
      ),
    };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  /** 重新排序（拖拽后调用，传整列 blocks 和列 ID） */
  async reorderColumnBlocks(columnId: string, blocks: Block[]): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;

    // 更新该列块的 sortOrder
    const reordered = blocks.map((b, idx) => ({ ...b, sortOrder: idx, columnId }));
    const otherBlocks = resume.blocks.filter(
      (b) => !blocks.find((rb) => rb.id === b.id),
    );

    const updated: ResumeData = {
      ...resume,
      blocks: [...otherBlocks, ...reordered],
    };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  // ---------------------------------------------------------------
  // 一键排版
  // ---------------------------------------------------------------

  async autoFormat(): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;

    const updatedBlocks = resume.blocks.map((block) => {
      const baseStyles = { ...block.styles };
      switch (block.type) {
        case BlockType.HEADING:
          return {
            ...block,
            styles: {
              ...baseStyles,
              fontSize: 24,
              fontWeight: 'bold' as const,
              marginBottom: 16,
              marginTop: 0,
              fontFamily: 'Inter, "Noto Sans SC", sans-serif',
            },
          };
        case BlockType.PARAGRAPH:
        case BlockType.LIST:
          return {
            ...block,
            styles: {
              ...baseStyles,
              fontSize: 14,
              lineHeight: 1.6,
              marginBottom: 12,
              marginTop: 0,
              fontFamily: 'Inter, "Noto Sans SC", sans-serif',
            },
          };
        default:
          return {
            ...block,
            styles: { ...baseStyles, marginBottom: 10, marginTop: 0 },
          };
      }
    });

    const updated: ResumeData = { ...resume, blocks: updatedBlocks };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  // ---------------------------------------------------------------
  // 工具方法
  // ---------------------------------------------------------------

  setEditingBlock(blockId: string | null): void {
    this.editingBlockId.set(blockId);
  }

  setActiveColumn(columnId: string): void {
    this.activeColumnId.set(columnId);
  }

  async updateTitle(title: string): Promise<void> {
    const resume = this.currentResume();
    if (!resume) return;
    const updated: ResumeData = { ...resume, title };
    this.currentResume.set(updated);
    await this.storageService.saveResume(updated);
  }

  async replaceResume(resume: ResumeData): Promise<void> {
    // 确保导入的简历有 layout（向后兼容旧数据）
    if (!resume.layout) {
      resume.layout = { ...LAYOUT_PRESETS[0] };
      resume.blocks.forEach((b) => {
        if (!b.columnId) b.columnId = resume.layout.columns[0].id;
      });
    }
    this.currentResume.set(resume);
    await this.storageService.saveResume(resume);
  }
}
