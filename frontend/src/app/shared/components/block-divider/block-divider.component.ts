import { Component, Input } from '@angular/core';
import { NgStyle } from '@angular/common';
import { Block, BlockStyles } from '../../../models/resume.model';

/**
 * Divider 分隔线块 — 纯展示组件，无编辑态
 */
@Component({
  selector: 'app-block-divider',
  standalone: true,
  imports: [NgStyle],
  template: `
    <div class="divider-block" [ngStyle]="styleMap">
      <hr class="divider-line" />
    </div>
  `,
  styles: [`
    .divider-block {
      padding: 4px 8px;
    }
    .divider-line {
      border: none;
      border-top: 1px solid #ddd;
      margin: 0;
    }
  `],
})
export class BlockDividerComponent {
  @Input() block!: Block;

  get styleMap(): Record<string, string> {
    const s = this.block.styles as BlockStyles | undefined;
    if (!s) return {};
    const css: Record<string, string> = {};
    if (s.marginTop !== undefined) css['margin-top'] = `${s.marginTop}px`;
    if (s.marginBottom !== undefined) css['margin-bottom'] = `${s.marginBottom}px`;
    return css;
  }
}
