import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgStyle } from '@angular/common';
import {
  Block,
  BlockStyles,
  ImageContent,
} from '../../../models/resume.model';

/**
 * Image 块组件
 * 支持上传图片转 Base64、圆形/方形裁剪切换
 */
@Component({
  selector: 'app-block-image',
  standalone: true,
  imports: [FormsModule, NgStyle],
  template: `
    <div
      class="image-block"
      [ngStyle]="styleMap"
    >
      <!-- 无图片时显示上传区 -->
      @if (!imageContent.base64) {
        <div class="upload-zone" (click)="triggerUpload()">
          <i class="fa-solid fa-image"></i>
          <span>点击上传图片</span>
          <input
            #fileInput
            type="file"
            accept="image/*"
            style="display:none"
            (change)="onFileSelected($event)"
          />
        </div>
      }

      <!-- 有图片时显示预览 -->
      @if (imageContent.base64) {
        <div class="image-preview" (dblclick)="enableEdit()">
          @if (!isEditing) {
            <img
              [src]="imageContent.base64"
              [alt]="imageContent.caption || '图片'"
              [class.circle]="imageContent.shape === 'circle'"
              [class.square]="imageContent.shape !== 'circle'"
              class="preview-img"
            />
            @if (imageContent.caption) {
              <div class="caption">{{ imageContent.caption }}</div>
            }
          }

          @if (isEditing) {
            <div class="edit-panel">
              <div class="edit-row">
                <label>形状：</label>
                <select [(ngModel)]="editShape" class="shape-select">
                  <option value="square">方形</option>
                  <option value="circle">圆形</option>
                </select>
              </div>
              <div class="edit-row">
                <label>说明：</label>
                <input
                  type="text"
                  [(ngModel)]="editCaption"
                  class="caption-input"
                  placeholder="图片说明..."
                />
              </div>
              <div class="edit-actions">
                <button class="btn-replace" (click)="triggerUpload()">
                  替换图片
                </button>
                <button class="btn-save" (click)="saveAndClose()">保存</button>
              </div>
              <input
                #fileInput
                type="file"
                accept="image/*"
                style="display:none"
                (change)="onFileSelected($event)"
              />
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .image-block {
      padding: 4px 8px;
      border-radius: 4px;
      border: 2px solid transparent;
      transition: border-color 0.2s;
    }
    .image-block:hover {
      border-color: #e0e0e0;
    }
    .upload-zone {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      border: 2px dashed #ccc;
      border-radius: 8px;
      cursor: pointer;
      color: #888;
      gap: 8px;
      transition: border-color 0.2s, color 0.2s;
    }
    .upload-zone:hover {
      border-color: #007bff;
      color: #007bff;
    }
    .upload-zone i {
      font-size: 32px;
    }
    .image-preview {
      text-align: center;
    }
    .preview-img {
      max-width: 100%;
      max-height: 300px;
      object-fit: cover;
    }
    .preview-img.circle {
      border-radius: 50%;
      width: 150px;
      height: 150px;
    }
    .preview-img.square {
      border-radius: 4px;
    }
    .caption {
      margin-top: 8px;
      font-size: 13px;
      color: #666;
      font-style: italic;
    }
    .edit-panel {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 8px;
      background: #f8f9fa;
      border-radius: 6px;
    }
    .edit-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .edit-row label {
      font-size: 13px;
      color: #555;
      min-width: 48px;
    }
    .shape-select,
    .caption-input {
      padding: 4px 8px;
      border: 1px solid #d0d0d0;
      border-radius: 4px;
      font-size: 13px;
      flex: 1;
    }
    .edit-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }
    .btn-replace {
      padding: 6px 14px;
      border: 1px solid #6c757d;
      background: #fff;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
    }
    .btn-save {
      padding: 6px 20px;
      border: none;
      background: #28a745;
      color: #fff;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
    }
  `],
})
export class BlockImageComponent {
  @Input() block!: Block;
  @Output() contentChange = new EventEmitter<{
    blockId: string;
    content: ImageContent;
  }>();

  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;

  isEditing = false;
  editShape: 'circle' | 'square' = 'square';
  editCaption = '';

  get imageContent(): ImageContent {
    return (this.block.content as ImageContent) || { base64: '', shape: 'square' };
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

  triggerUpload(): void {
    // 通过 ViewChild 触发隐藏的 file input
    const input = this.fileInputRef;
    if (input) {
      input.nativeElement.value = '';
      input.nativeElement.click();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = (e: ProgressEvent<FileReader>) => {
        const base64 = e.target?.result as string;
        this.contentChange.emit({
          blockId: this.block.id,
          content: {
            base64,
            caption: this.imageContent.caption || file.name,
            shape: this.imageContent.shape || 'square',
            fileName: file.name,
          },
        });
      };
      reader.readAsDataURL(file);
    }
  }

  enableEdit(): void {
    this.isEditing = true;
    this.editShape = this.imageContent.shape || 'square';
    this.editCaption = this.imageContent.caption || '';
  }

  saveAndClose(): void {
    this.isEditing = false;
    this.contentChange.emit({
      blockId: this.block.id,
      content: {
        ...this.imageContent,
        shape: this.editShape,
        caption: this.editCaption,
      },
    });
  }
}
