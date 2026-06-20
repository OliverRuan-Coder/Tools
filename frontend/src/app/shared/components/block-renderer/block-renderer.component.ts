import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Block, BlockType, BlockDelta, ListContent, ImageContent, IconContent } from '../../../models/resume.model';

import { BlockHeadingComponent } from '../block-heading/block-heading.component';
import { BlockParagraphComponent } from '../block-paragraph/block-paragraph.component';
import { BlockListComponent } from '../block-list/block-list.component';
import { BlockImageComponent } from '../block-image/block-image.component';
import { BlockIconComponent } from '../block-icon/block-icon.component';
import { BlockDividerComponent } from '../block-divider/block-divider.component';

/**
 * 块渲染器 — 根据 block.type 动态渲染对应的子组件
 * 充当策略模式的 View 层
 */
@Component({
  selector: 'app-block-renderer',
  standalone: true,
  imports: [
    BlockHeadingComponent,
    BlockParagraphComponent,
    BlockListComponent,
    BlockImageComponent,
    BlockIconComponent,
    BlockDividerComponent,
  ],
  template: `
    @switch (block.type) {
      @case (BlockType.HEADING) {
        <app-block-heading
          [block]="block"
          (contentChange)="onContentChange($event)">
        </app-block-heading>
      }
      @case (BlockType.PARAGRAPH) {
        <app-block-paragraph
          [block]="block"
          (contentChange)="onContentChange($event)">
        </app-block-paragraph>
      }
      @case (BlockType.LIST) {
        <app-block-list
          [block]="block"
          (contentChange)="onContentChange($event)">
        </app-block-list>
      }
      @case (BlockType.IMAGE) {
        <app-block-image
          [block]="block"
          (contentChange)="onContentChange($event)">
        </app-block-image>
      }
      @case (BlockType.ICON) {
        <app-block-icon
          [block]="block"
          (contentChange)="onContentChange($event)">
        </app-block-icon>
      }
      @case (BlockType.DIVIDER) {
        <app-block-divider
          [block]="block">
        </app-block-divider>
      }
      @default {
        <div class="unknown-block">未知块类型: {{ block.type }}</div>
      }
    }
  `,
  styles: [`
    .unknown-block {
      padding: 12px;
      color: #dc3545;
      background: #fff3f3;
      border: 1px dashed #dc3545;
      border-radius: 4px;
      font-size: 13px;
    }
  `],
})
export class BlockRendererComponent {
  @Input() block!: Block;
  @Output() contentChange = new EventEmitter<{
    blockId: string;
    content: unknown;
  }>();

  /** 暴露枚举给模板 */
  BlockType = BlockType;

  onContentChange(event: { blockId: string; content: unknown }): void {
    this.contentChange.emit(event);
  }
}
