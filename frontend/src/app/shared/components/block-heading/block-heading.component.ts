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
  BlockDelta,
  BlockStyles,
} from '../../../models/resume.model';
import { QuillEditorComponent, QuillModules } from 'ngx-quill';

/**
 * Heading 块组件 — 标题类富文本块
 * 双击进入编辑态，失焦保存并回到预览态
 */
@Component({
  selector: 'app-block-heading',
  standalone: true,
  imports: [FormsModule, NgStyle, QuillEditorComponent],
  template: `
    <div
      class="heading-block"
      [ngStyle]="styleMap"
      (dblclick)="enableEdit()"
    >
      <!-- 预览态 -->
      @if (!isEditing) {
        <div class="preview" [innerHTML]="displayHtml"></div>
      }

      <!-- 编辑态 -->
      @if (isEditing) {
        <quill-editor
          class="inline-quill"
          [(ngModel)]="editorDelta"
          [modules]="quillModules"
          placeholder="输入标题..."
          [styles]="{ minHeight: '48px', fontSize: 'inherit' }"
          (onBlur)="saveAndClose()"
          (onEditorCreated)="onEditorReady($event)">
        </quill-editor>
      }
    </div>
  `,
  styles: [`
    .heading-block {
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 4px;
      border: 2px solid transparent;
      transition: border-color 0.2s;
      min-height: 32px;
    }
    .heading-block:hover {
      border-color: #e0e0e0;
    }
    .preview {
      min-height: 1.2em;
      word-break: break-word;
    }
    .inline-quill {
      display: block;
    }
  `],
})
export class BlockHeadingComponent {
  @Input() block!: Block;
  @Output() contentChange = new EventEmitter<{
    blockId: string;
    content: BlockDelta;
  }>();

  isEditing = false;
  editorDelta: any = null;

  quillModules: QuillModules = {
    toolbar: false,
  };

  /** 将 BlockStyles 转为内联 style 对象 */
  get styleMap(): Record<string, string> {
    const s = this.block.styles as BlockStyles | undefined;
    if (!s) return {};
    const css: Record<string, string> = {};
    if (s.textAlign) css['text-align'] = s.textAlign;
    if (s.fontSize) css['font-size'] = `${s.fontSize}px`;
    if (s.fontFamily) css['font-family'] = s.fontFamily;
    if (s.fontWeight) css['font-weight'] = s.fontWeight;
    if (s.fontStyle) css['font-style'] = s.fontStyle;
    if (s.color) css['color'] = s.color;
    if (s.marginTop !== undefined) css['margin-top'] = `${s.marginTop}px`;
    if (s.marginBottom !== undefined) css['margin-bottom'] = `${s.marginBottom}px`;
    if (s.lineHeight) css['line-height'] = String(s.lineHeight);
    if (s.paddingLeft !== undefined) css['padding-left'] = `${s.paddingLeft}px`;
    if (s.paddingRight !== undefined) css['padding-right'] = `${s.paddingRight}px`;
    return css;
  }

  /** 将 Delta 转为预览 HTML */
  get displayHtml(): string {
    const delta = this.block.content as BlockDelta | null;
    if (!delta?.ops) return '<span style="color:#999">双击编辑标题</span>';
    return deltaToHtml(delta);
  }

  /** 双击激活编辑态 */
  enableEdit(): void {
    this.isEditing = true;
    // 深拷贝 Delta，避免直接修改数据
    this.editorDelta = this.block.content
      ? JSON.parse(JSON.stringify(this.block.content))
      : { ops: [{ insert: '\n' }] };
  }

  /** 失焦保存 */
  saveAndClose(): void {
    this.isEditing = false;
    if (this.editorDelta) {
      this.contentChange.emit({
        blockId: this.block.id,
        content: this.editorDelta,
      });
    }
  }

  /** Quill 编辑器就绪后绑定 Escape 键 */
  onEditorReady(editor: any): void {
    editor.keyboard.addBinding({ key: 'Escape' }, () => {
      this.saveAndClose();
      return false;
    });
  }
}

// ---------- 共享工具函数 ----------

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (ch) => map[ch] || ch);
}

export function deltaToHtml(delta: BlockDelta | null): string {
  if (!delta?.ops) return '&nbsp;';
  let html = '';
  for (const op of delta.ops as any[]) {
    if (typeof op.insert === 'string') {
      let text = escapeHtml(op.insert);
      const attrs = op.attributes || {};
      if (attrs.bold) text = `<strong>${text}</strong>`;
      if (attrs.italic) text = `<em>${text}</em>`;
      if (attrs.underline) text = `<u>${text}</u>`;
      if (attrs.strike) text = `<s>${text}</s>`;
      if (attrs.link)
        text = `<a href="${escapeHtml(attrs.link)}" target="_blank">${text}</a>`;
      if (attrs.color)
        text = `<span style="color:${attrs.color}">${text}</span>`;
      if (attrs.background)
        text = `<span style="background-color:${attrs.background}">${text}</span>`;
      if (attrs.font)
        text = `<span style="font-family:${attrs.font}">${text}</span>`;
      if (attrs.size)
        text = `<span style="font-size:${attrs.size}">${text}</span>`;
      html += text.replace(/\n/g, '<br>');
    }
  }
  return html || '&nbsp;';
}
