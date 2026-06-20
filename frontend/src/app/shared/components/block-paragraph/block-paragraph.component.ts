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
import { deltaToHtml } from '../block-heading/block-heading.component';

/**
 * Paragraph 块组件 — 正文类富文本块
 * 与 Heading 同样的编辑模式，但样式层级不同
 */
@Component({
  selector: 'app-block-paragraph',
  standalone: true,
  imports: [FormsModule, NgStyle, QuillEditorComponent],
  template: `
    <div
      class="paragraph-block"
      [ngStyle]="styleMap"
      (dblclick)="enableEdit()"
    >
      @if (!isEditing) {
        <div class="preview" [innerHTML]="displayHtml"></div>
      }

      @if (isEditing) {
        <quill-editor
          class="inline-quill"
          [(ngModel)]="editorDelta"
          [modules]="quillModules"
          placeholder="输入正文内容..."
          [styles]="{ minHeight: '80px' }"
          (onBlur)="saveAndClose()"
          (onEditorCreated)="onEditorReady($event)">
        </quill-editor>
      }
    </div>
  `,
  styles: [`
    .paragraph-block {
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 4px;
      border: 2px solid transparent;
      transition: border-color 0.2s;
      min-height: 28px;
    }
    .paragraph-block:hover {
      border-color: #e0e0e0;
    }
    .preview {
      min-height: 1.2em;
      word-break: break-word;
      line-height: inherit;
    }
    .inline-quill {
      display: block;
    }
  `],
})
export class BlockParagraphComponent {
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

  get displayHtml(): string {
    const delta = this.block.content as BlockDelta | null;
    if (!delta?.ops)
      return '<span style="color:#999">双击编辑正文</span>';
    return deltaToHtml(delta);
  }

  enableEdit(): void {
    this.isEditing = true;
    this.editorDelta = this.block.content
      ? JSON.parse(JSON.stringify(this.block.content))
      : { ops: [{ insert: '\n' }] };
  }

  saveAndClose(): void {
    this.isEditing = false;
    if (this.editorDelta) {
      this.contentChange.emit({
        blockId: this.block.id,
        content: this.editorDelta,
      });
    }
  }

  onEditorReady(editor: any): void {
    editor.keyboard.addBinding({ key: 'Escape' }, () => {
      this.saveAndClose();
      return false;
    });
  }
}
