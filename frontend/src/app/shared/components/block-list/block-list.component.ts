import {
  Component,
  Input,
  Output,
  EventEmitter,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgStyle } from '@angular/common';
import {
  Block,
  BlockStyles,
  ListContent,
  ListItem,
} from '../../../models/resume.model';

/**
 * List 块组件 — 支持有序/无序列表，双击编辑
 */
@Component({
  selector: 'app-block-list',
  standalone: true,
  imports: [FormsModule, NgStyle],
  template: `
    <div
      class="list-block"
      [ngStyle]="styleMap"
      (dblclick)="enableEdit()"
    >
      <!-- 预览态 -->
      @if (!isEditing) {
        <div class="preview">
          @if (listContent.listStyle === 'ordered') {
            <ol class="list-root">
              @for (item of listContent.items; track $index) {
                <li [style.margin-left.px]="item.indentLevel * 24">
                  {{ item.text }}
                </li>
              }
            </ol>
          } @else if (listContent.listStyle === 'bullet') {
            <ul class="list-root">
              @for (item of listContent.items; track $index) {
                <li [style.margin-left.px]="item.indentLevel * 24">
                  {{ item.text }}
                </li>
              }
            </ul>
          } @else {
            <div class="list-none">
              @for (item of listContent.items; track $index) {
                <div [style.margin-left.px]="item.indentLevel * 24">
                  {{ item.text }}
                </div>
              }
            </div>
          }
        </div>
      }

      <!-- 编辑态：简化为 textarea 逐行编辑 -->
      @if (isEditing) {
        <div class="edit-area">
          <div class="edit-toolbar">
            <select [(ngModel)]="editListStyle" class="style-select">
              <option value="bullet">圆点列表</option>
              <option value="ordered">有序列表</option>
              <option value="none">无标记</option>
            </select>
            <button class="btn-add-item" (click)="addItem()">+ 添加项</button>
          </div>
          <div class="items-container">
            @for (item of editItems; track $index) {
              <div class="item-row">
                <button
                  class="btn-indent"
                  (click)="decreaseIndent($index)"
                  title="减少缩进"
                >
                  ←
                </button>
                <button
                  class="btn-indent"
                  (click)="increaseIndent($index)"
                  title="增加缩进"
                >
                  →
                </button>
                <input
                  type="text"
                  [(ngModel)]="editItems[$index].text"
                  class="item-input"
                  placeholder="列表项内容..."
                />
                <button
                  class="btn-remove"
                  (click)="removeItem($index)"
                  title="删除"
                >
                  ✕
                </button>
              </div>
            }
          </div>
          <button class="btn-save" (click)="saveAndClose()">保存</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .list-block {
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 4px;
      border: 2px solid transparent;
      transition: border-color 0.2s;
      min-height: 28px;
    }
    .list-block:hover {
      border-color: #e0e0e0;
    }
    .preview {
      min-height: 1.2em;
    }
    .list-root {
      margin: 0;
      padding-left: 24px;
    }
    .list-none {
      margin: 0;
    }
    .edit-area {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .edit-toolbar {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .style-select {
      padding: 4px 8px;
      border: 1px solid #d0d0d0;
      border-radius: 4px;
      font-size: 13px;
    }
    .btn-add-item {
      padding: 4px 12px;
      border: 1px solid #007bff;
      background: #007bff;
      color: #fff;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
    }
    .items-container {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .item-row {
      display: flex;
      gap: 4px;
      align-items: center;
    }
    .btn-indent {
      width: 28px;
      height: 28px;
      border: 1px solid #d0d0d0;
      background: #f8f9fa;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      padding: 0;
    }
    .item-input {
      flex: 1;
      padding: 6px 8px;
      border: 1px solid #d0d0d0;
      border-radius: 4px;
      font-size: 14px;
    }
    .btn-remove {
      width: 28px;
      height: 28px;
      border: 1px solid #dc3545;
      background: #fff;
      color: #dc3545;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
    }
    .btn-save {
      align-self: flex-end;
      padding: 6px 20px;
      border: none;
      background: #28a745;
      color: #fff;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
  `],
})
export class BlockListComponent {
  @Input() block!: Block;
  @Output() contentChange = new EventEmitter<{
    blockId: string;
    content: ListContent;
  }>();

  isEditing = false;
  editItems: ListItem[] = [];
  editListStyle: 'bullet' | 'ordered' | 'none' = 'bullet';

  get listContent(): ListContent {
    return (this.block.content as ListContent) || { items: [], listStyle: 'bullet' };
  }

  get styleMap(): Record<string, string> {
    const s = this.block.styles as BlockStyles | undefined;
    if (!s) return {};
    const css: Record<string, string> = {};
    if (s.textAlign) css['text-align'] = s.textAlign;
    if (s.fontSize) css['font-size'] = `${s.fontSize}px`;
    if (s.fontFamily) css['font-family'] = s.fontFamily;
    if (s.marginTop !== undefined) css['margin-top'] = `${s.marginTop}px`;
    if (s.marginBottom !== undefined) css['margin-bottom'] = `${s.marginBottom}px`;
    if (s.lineHeight) css['line-height'] = String(s.lineHeight);
    return css;
  }

  enableEdit(): void {
    this.isEditing = true;
    const lc = this.listContent;
    this.editItems = lc.items.map((it) => ({ ...it }));
    this.editListStyle = lc.listStyle;
  }

  addItem(): void {
    this.editItems.push({ text: '', indentLevel: 0 });
  }

  removeItem(index: number): void {
    if (this.editItems.length <= 1) return;
    this.editItems.splice(index, 1);
  }

  increaseIndent(index: number): void {
    if (this.editItems[index].indentLevel < 3) {
      this.editItems[index].indentLevel++;
    }
  }

  decreaseIndent(index: number): void {
    if (this.editItems[index].indentLevel > 0) {
      this.editItems[index].indentLevel--;
    }
  }

  saveAndClose(): void {
    this.isEditing = false;
    const filtered = this.editItems.filter((it) => it.text.trim() !== '');
    this.contentChange.emit({
      blockId: this.block.id,
      content: {
        items: filtered.length > 0 ? filtered : [{ text: '列表项', indentLevel: 0 }],
        listStyle: this.editListStyle,
      },
    });
  }
}
