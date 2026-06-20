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
  IconContent,
} from '../../../models/resume.model';
import { IconPickerComponent } from '../icon-picker/icon-picker.component';

/**
 * Icon 块组件
 * 双击打开图标选择器弹窗，支持替换、调整大小和颜色
 */
@Component({
  selector: 'app-block-icon',
  standalone: true,
  imports: [FormsModule, NgStyle, IconPickerComponent],
  template: `
    <div
      class="icon-block"
      [ngStyle]="styleMap"
    >
      <!-- 预览态 -->
      @if (!isEditing && iconContent.iconClass) {
        <div class="icon-preview" (dblclick)="enableEdit()">
          <i
            [class]="iconContent.iconClass"
            [style.color]="iconContent.color"
            [class.fa-sm]="iconContent.size === 'sm'"
            [class.fa-lg]="iconContent.size === 'lg'"
            [class.fa-2x]="iconContent.size === '2x'"
            [class.fa-3x]="iconContent.size === '3x'"
          ></i>
        </div>
      }

      <!-- 空状态 -->
      @if (!iconContent.iconClass && !isEditing) {
        <div class="empty-icon" (dblclick)="enableEdit()">
          <i class="fa-solid fa-plus-circle"></i>
          <span>双击添加图标</span>
        </div>
      }

      <!-- 编辑态 — 弹窗选择器 -->
      @if (isEditing) {
        <div class="edit-overlay">
          <div class="edit-panel">
            <app-icon-picker
              [selectedIcon]="editIconClass"
              [selectedColor]="editColor"
              [selectedSize]="editSize"
              (iconSelected)="onIconSelected($event)"
              (closed)="closePicker()"
            ></app-icon-picker>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .icon-block {
      padding: 4px 8px;
      border-radius: 4px;
      border: 2px solid transparent;
      transition: border-color 0.2s;
      position: relative;
    }
    .icon-block:hover {
      border-color: #e0e0e0;
    }
    .icon-preview {
      cursor: pointer;
      text-align: center;
      padding: 8px;
    }
    .empty-icon {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 12px;
      cursor: pointer;
      color: #999;
    }
    .empty-icon i {
      font-size: 24px;
    }
    .edit-overlay {
      /* 弹窗由 app-icon-picker 内部定位 */
    }
  `],
})
export class BlockIconComponent {
  @Input() block!: Block;
  @Output() contentChange = new EventEmitter<{
    blockId: string;
    content: IconContent;
  }>();

  isEditing = false;
  editIconClass = '';
  editColor = '#333333';
  editSize: IconContent['size'] = '2x';

  get iconContent(): IconContent {
    return (this.block.content as IconContent) || {
      iconClass: '',
      size: '2x',
      color: '#333333',
    };
  }

  get styleMap(): Record<string, string> {
    const s = this.block.styles as BlockStyles | undefined;
    if (!s) return {};
    const css: Record<string, string> = {};
    if (s.textAlign) css['text-align'] = s.textAlign;
    if (s.marginTop !== undefined) css['margin-top'] = `${s.marginTop}px`;
    if (s.marginBottom !== undefined) css['margin-bottom'] = `${s.marginBottom}px`;
    return css;
  }

  enableEdit(): void {
    this.isEditing = true;
    this.editIconClass = this.iconContent.iconClass;
    this.editColor = this.iconContent.color;
    this.editSize = this.iconContent.size;
  }

  onIconSelected(result: { iconClass: string; color: string; size: IconContent['size'] }): void {
    this.isEditing = false;
    this.contentChange.emit({
      blockId: this.block.id,
      content: {
        iconClass: result.iconClass,
        color: result.color,
        size: result.size,
      },
    });
  }

  closePicker(): void {
    this.isEditing = false;
  }
}
