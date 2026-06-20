import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgStyle } from '@angular/common';
import {
  CdkDragDrop,
  CdkDrag,
  CdkDropList,
  CdkDropListGroup,
  CdkDragHandle,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { Block, BlockType } from '../../models/resume.model';
import { ResumeStateService } from '../../core/services/resume-state.service';
import { StorageService } from '../../core/services/storage.service';
import { BlockRendererComponent } from '../../shared/components/block-renderer/block-renderer.component';

/**
 * 主编辑器组件 — 多列布局版
 * - 每个列是独立的 CdkDropList，通过 CdkDropListGroup 连接实现跨列拖拽
 * - 侧边栏组件库可添加块到当前活跃列
 * - 拖拽排序/跨列移动均由 CDK 处理
 */
@Component({
  selector: 'app-editor',
  standalone: true,
  imports: [FormsModule, NgStyle, CdkDropListGroup, CdkDropList, CdkDrag, CdkDragHandle, BlockRendererComponent],
  template: `
    <div class="editor-wrapper">
      <!-- 侧边栏：组件库 -->
      <aside class="sidebar">
        <div class="sidebar-title">组件库</div>
        <div class="sidebar-subtitle">
          添加到：
          <select
            class="active-col-select"
            [ngModel]="state.activeColumnId()"
            (ngModelChange)="state.setActiveColumn($event)"
          >
            @for (col of state.columns(); track col.id) {
              <option [value]="col.id">
                列 {{ $index + 1 }} ({{ col.widthPercent }}%)
              </option>
            }
          </select>
        </div>
        <div class="component-list">
          @for (item of blockTypes; track item.type) {
            <button
              class="add-block-btn"
              (click)="addBlock(item.type)"
              [title]="'添加 ' + item.label"
            >
              <i [class]="item.icon"></i>
              <span>{{ item.label }}</span>
            </button>
          }
        </div>
      </aside>

      <!-- 主画布：多列布局 -->
      <main class="canvas">
        @if (state.isLoading()) {
          <div class="loading">加载中...</div>
        }

        @if (!state.isLoading() && state.columns().length === 0) {
          <div class="empty-state">
            <i class="fa-solid fa-file-pen fa-2x"></i>
            <p>空白简历，点击左侧组件库添加内容块</p>
          </div>
        }

        @if (!state.isLoading() && state.columns().length > 0) {
          <!-- CdkDropListGroup 连接所有列，允许跨列拖拽 -->
          <div
            cdkDropListGroup
            class="columns-container"
            [ngStyle]="columnsStyle"
          >
            @for (col of state.columns(); track col.id; let colIdx = $index) {
              <div
                class="column"
                [style.width.%]="col.widthPercent"
                [class.column-active]="state.activeColumnId() === col.id"
                (click)="state.setActiveColumn(col.id)"
              >
                <!-- 列标题 -->
                <div class="column-header">
                  <span class="column-label">列 {{ colIdx + 1 }}</span>
                  <span class="column-width">{{ col.widthPercent }}%</span>
                </div>

                <!-- 独立拖拽列表 -->
                <div
                  cdkDropList
                  [cdkDropListData]="state.blocksByColumn(col.id)"
                  [id]="'drop-list-' + col.id"
                  class="block-list"
                  (cdkDropListDropped)="drop($event, col.id)"
                >
                  @if (state.blocksByColumn(col.id).length === 0) {
                    <div class="col-empty-hint">
                      拖入块或从左侧添加
                    </div>
                  }

                  @for (block of state.blocksByColumn(col.id); track block.id; let idx = $index) {
                    <div
                      cdkDrag
                      [cdkDragData]="block"
                      class="block-wrapper"
                    >
                      <!-- 拖拽手柄 -->
                      <div class="drag-handle" cdkDragHandle>
                        <i class="fa-solid fa-grip-lines"></i>
                      </div>

                      <!-- 块操作按钮 -->
                      <div class="block-actions">
                        <button
                          class="btn-action btn-move-up"
                          (click)="moveUp(col.id, idx, $event)"
                          [disabled]="idx === 0"
                          title="上移"
                        >
                          <i class="fa-solid fa-chevron-up"></i>
                        </button>
                        <button
                          class="btn-action btn-move-down"
                          (click)="moveDown(col.id, idx, $event)"
                          [disabled]="idx === state.blocksByColumn(col.id).length - 1"
                          title="下移"
                        >
                          <i class="fa-solid fa-chevron-down"></i>
                        </button>
                        <button
                          class="btn-action btn-delete"
                          (click)="removeBlock(block.id, $event)"
                          title="删除"
                        >
                          <i class="fa-solid fa-trash"></i>
                        </button>
                      </div>

                      <!-- 块内容渲染 -->
                      <div class="block-content">
                        <app-block-renderer
                          [block]="block"
                          (contentChange)="onContentChange($event)"
                        ></app-block-renderer>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </main>
    </div>
  `,
  styles: [`
    .editor-wrapper {
      display: flex;
      gap: 24px;
      max-width: 1140px;
      margin: 0 auto;
      align-items: flex-start;
    }

    /* ---- 侧边栏 ---- */
    .sidebar {
      width: 200px;
      flex-shrink: 0;
      background: #fff;
      border-radius: 10px;
      padding: 16px;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
      position: sticky;
      top: 80px;
    }
    .sidebar-title {
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 8px;
      color: #333;
    }
    .sidebar-subtitle {
      font-size: 12px;
      color: #888;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .active-col-select {
      flex: 1;
      padding: 3px 6px;
      border: 1px solid #d0d0d0;
      border-radius: 4px;
      font-size: 12px;
      background: #fff;
    }
    .component-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .add-block-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #e8e8e8;
      background: #fafafa;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      color: #444;
      transition: background 0.15s, border-color 0.15s;
      text-align: left;
    }
    .add-block-btn:hover {
      background: #f0f7ff;
      border-color: #007bff;
    }
    .add-block-btn i {
      width: 18px;
      text-align: center;
      color: #007bff;
    }

    /* ---- 主画布 ---- */
    .canvas {
      flex: 1;
      min-height: 600px;
      background: #fff;
      border-radius: 10px;
      padding: 24px 28px;
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.1);
    }
    .loading {
      text-align: center;
      padding: 80px 0;
      color: #888;
    }
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 0;
      color: #aaa;
      gap: 12px;
    }

    /* ---- 多列容器 ---- */
    .columns-container {
      display: flex;
      gap: 20px;
      min-height: 400px;
    }
    .column {
      display: flex;
      flex-direction: column;
      border-radius: 8px;
      transition: background 0.2s;
      padding: 8px;
    }
    .column-active {
      background: #f8faff;
      outline: 1px dashed #c0d0f0;
    }
    .column-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      padding: 4px 8px;
      font-size: 11px;
      color: #999;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid #eee;
    }
    .col-empty-hint {
      text-align: center;
      padding: 24px 8px;
      color: #ccc;
      font-size: 13px;
      border: 2px dashed #e8e8e8;
      border-radius: 6px;
    }

    /* ---- 块列表 ---- */
    .block-list {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 60px;
    }
    .block-wrapper {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      position: relative;
      padding: 6px 6px 6px 0;
      border-radius: 6px;
      transition: background 0.15s;
    }
    .block-wrapper:hover {
      background: #fafafa;
    }
    .block-wrapper:hover .block-actions {
      opacity: 1;
    }

    .drag-handle {
      flex-shrink: 0;
      width: 18px;
      padding-top: 10px;
      cursor: grab;
      color: #ccc;
      text-align: center;
      user-select: none;
    }
    .drag-handle:active {
      cursor: grabbing;
    }
    .drag-handle i {
      font-size: 13px;
    }

    .block-actions {
      display: flex;
      flex-direction: column;
      gap: 2px;
      opacity: 0;
      transition: opacity 0.15s;
      flex-shrink: 0;
    }
    .btn-action {
      width: 24px;
      height: 24px;
      border: 1px solid #e0e0e0;
      background: #fff;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      color: #888;
      transition: color 0.15s, border-color 0.15s;
    }
    .btn-action:hover:not(:disabled) {
      color: #007bff;
      border-color: #007bff;
    }
    .btn-action:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
    .btn-delete:hover:not(:disabled) {
      color: #dc3545;
      border-color: #dc3545;
    }

    .block-content {
      flex: 1;
      min-width: 0;
    }

    /* ---- CDK 拖拽样式 ---- */
    .cdk-drag-placeholder {
      opacity: 0.4;
      border: 2px dashed #007bff;
      background: #f0f8ff;
      border-radius: 6px;
    }
    .cdk-drag-preview {
      box-shadow: 0 5px 20px rgba(0, 0, 0, 0.2);
      background: #fff;
      border-left: 4px solid #007bff;
      border-radius: 6px;
      padding: 8px;
    }
    .cdk-drag-animating {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }
    .block-list.cdk-drop-list-dragging .block-wrapper:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }
  `],
})
export class EditorComponent implements OnInit {
  blockTypes = [
    { type: BlockType.HEADING, label: '标题', icon: 'fa-solid fa-heading' },
    { type: BlockType.PARAGRAPH, label: '段落', icon: 'fa-solid fa-paragraph' },
    { type: BlockType.LIST, label: '列表', icon: 'fa-solid fa-list' },
    { type: BlockType.IMAGE, label: '图片', icon: 'fa-solid fa-image' },
    { type: BlockType.ICON, label: '图标', icon: 'fa-solid fa-icons' },
    { type: BlockType.DIVIDER, label: '分隔线', icon: 'fa-solid fa-grip-lines' },
  ];

  constructor(
    public state: ResumeStateService,
    private storageService: StorageService,
  ) {}

  ngOnInit(): void {
    this.state.initialize();
  }

  // 列容器 flex 样式
  get columnsStyle(): Record<string, string> {
    return { 'justify-content': 'stretch' };
  }

  // ---------------------------------------------------------------
  // 拖拽排序 + 跨列移动
  // ---------------------------------------------------------------

  drop(event: CdkDragDrop<Block[]>, targetColumnId: string): void {
    const block = event.item.data as Block;
    if (!block) return;

    // 情况 1：同一列内排序
    if (event.previousContainer === event.container) {
      const columnBlocks = [...this.state.blocksByColumn(targetColumnId)];
      moveItemInArray(columnBlocks, event.previousIndex, event.currentIndex);
      this.state.reorderColumnBlocks(targetColumnId, columnBlocks);
    }
    // 情况 2：跨列移动
    else {
      const previousColId = block.columnId;
      const prevBlocks = [...this.state.blocksByColumn(previousColId)];
      const targetBlocks = [...this.state.blocksByColumn(targetColumnId)];

      // 从源列移除
      const movedBlock = { ...block, columnId: targetColumnId };
      // 更新目标列
      targetBlocks.splice(event.currentIndex, 0, movedBlock);

      // 从源列数据中移除（CDK 已经处理了 DOM）
      // 这里我们更新两列数据
      this.state.moveBlockToColumn(block.id, targetColumnId);

      // 重新排列目标列
      const reindexed = targetBlocks
        .filter((b) => b.columnId === targetColumnId || b.id === movedBlock.id)
        .map((b, idx) => ({ ...b, columnId: targetColumnId, sortOrder: idx }));

      // 确保 movedBlock 在 reindexed 中
      if (!reindexed.find((b) => b.id === block.id)) {
        reindexed.push({ ...movedBlock, sortOrder: reindexed.length });
      }

      this.state.reorderColumnBlocks(targetColumnId, reindexed);
    }
  }

  // ---------------------------------------------------------------
  // 手动排序（列内）
  // ---------------------------------------------------------------

  moveUp(columnId: string, index: number, event: Event): void {
    event.stopPropagation();
    if (index <= 0) return;
    const blocks = [...this.state.blocksByColumn(columnId)];
    [blocks[index - 1], blocks[index]] = [blocks[index], blocks[index - 1]];
    this.state.reorderColumnBlocks(columnId, blocks);
  }

  moveDown(columnId: string, index: number, event: Event): void {
    event.stopPropagation();
    const blocks = this.state.blocksByColumn(columnId);
    if (index >= blocks.length - 1) return;
    const updated = [...blocks];
    [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
    this.state.reorderColumnBlocks(columnId, updated);
  }

  // ---------------------------------------------------------------
  // 增删块
  // ---------------------------------------------------------------

  addBlock(type: BlockType): void {
    this.state.addBlock(type);
  }

  removeBlock(blockId: string, event: Event): void {
    event.stopPropagation();
    this.state.removeBlock(blockId);
  }

  // ---------------------------------------------------------------
  // 内容变更
  // ---------------------------------------------------------------

  onContentChange(event: { blockId: string; content: unknown }): void {
    this.state.updateBlock(event.blockId, { content: event.content as Block['content'] });
  }
}
