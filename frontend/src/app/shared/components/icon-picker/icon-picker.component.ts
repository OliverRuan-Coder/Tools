import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconContent } from '../../../models/resume.model';

/**
 * 常用 FontAwesome 图标列表
 */
const ICON_LIST: { name: string; class: string; category: string }[] = [
  // 基础
  { name: '星形', class: 'fa-solid fa-star', category: '基础' },
  { name: '用户', class: 'fa-solid fa-user', category: '基础' },
  { name: '信封', class: 'fa-solid fa-envelope', category: '基础' },
  { name: '电话', class: 'fa-solid fa-phone', category: '基础' },
  { name: '位置', class: 'fa-solid fa-location-dot', category: '基础' },
  { name: '地球', class: 'fa-solid fa-globe', category: '基础' },
  { name: '日历', class: 'fa-solid fa-calendar', category: '基础' },
  { name: '时钟', class: 'fa-solid fa-clock', category: '基础' },
  { name: '对勾', class: 'fa-solid fa-check', category: '基础' },
  { name: '叉号', class: 'fa-solid fa-xmark', category: '基础' },
  { name: '加号', class: 'fa-solid fa-plus', category: '基础' },
  { name: '减号', class: 'fa-solid fa-minus', category: '基础' },
  { name: '心形', class: 'fa-solid fa-heart', category: '基础' },
  { name: '书签', class: 'fa-solid fa-bookmark', category: '基础' },
  { name: '旗帜', class: 'fa-solid fa-flag', category: '基础' },
  { name: '标签', class: 'fa-solid fa-tag', category: '基础' },
  // 教育/技能
  { name: '毕业帽', class: 'fa-solid fa-graduation-cap', category: '教育/技能' },
  { name: '书本', class: 'fa-solid fa-book', category: '教育/技能' },
  { name: '证书', class: 'fa-solid fa-certificate', category: '教育/技能' },
  { name: '奖杯', class: 'fa-solid fa-trophy', category: '教育/技能' },
  { name: '语言', class: 'fa-solid fa-language', category: '教育/技能' },
  { name: '代码', class: 'fa-solid fa-code', category: '教育/技能' },
  { name: '画笔', class: 'fa-solid fa-paintbrush', category: '教育/技能' },
  { name: '调色板', class: 'fa-solid fa-palette', category: '教育/技能' },
  { name: '音乐', class: 'fa-solid fa-music', category: '教育/技能' },
  // 社交
  { name: 'LinkedIn', class: 'fa-brands fa-linkedin', category: '社交' },
  { name: 'GitHub', class: 'fa-brands fa-github', category: '社交' },
  { name: 'Twitter', class: 'fa-brands fa-twitter', category: '社交' },
  { name: '微信', class: 'fa-brands fa-weixin', category: '社交' },
  // 其他
  { name: '链接', class: 'fa-solid fa-link', category: '其他' },
  { name: '下载', class: 'fa-solid fa-download', category: '其他' },
  { name: '上传', class: 'fa-solid fa-upload', category: '其他' },
  { name: '设置', class: 'fa-solid fa-gear', category: '其他' },
  { name: '信息', class: 'fa-solid fa-circle-info', category: '其他' },
  { name: '警告', class: 'fa-solid fa-triangle-exclamation', category: '其他' },
  { name: '搜索', class: 'fa-solid fa-magnifying-glass', category: '其他' },
  { name: '箭头右', class: 'fa-solid fa-arrow-right', category: '其他' },
  { name: '箭头左', class: 'fa-solid fa-arrow-left', category: '其他' },
  { name: '箭头下', class: 'fa-solid fa-arrow-down', category: '其他' },
];

/**
 * FontAwesome 图标选择器弹窗
 */
@Component({
  selector: 'app-icon-picker',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="picker-backdrop" (click)="close()">
      <div class="picker-dialog" (click)="$event.stopPropagation()">
        <div class="picker-header">
          <span>选择图标</span>
          <button class="btn-close" (click)="close()">✕</button>
        </div>

        <!-- 搜索 -->
        <div class="search-row">
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="搜索图标..."
            class="search-input"
          />
        </div>

        <!-- 颜色选择 -->
        <div class="config-row">
          <label>颜色：</label>
          <input
            type="color"
            [(ngModel)]="selectedColor"
            class="color-input"
          />
          <label>大小：</label>
          <select [(ngModel)]="selectedSize" class="size-select">
            <option value="sm">小 (sm)</option>
            <option value="lg">中 (lg)</option>
            <option value="2x">大 (2x)</option>
            <option value="3x">超大 (3x)</option>
          </select>
        </div>

        <!-- 预览 -->
        <div class="preview-row">
          <span>预览：</span>
          @if (selectedIcon) {
            <i
              [class]="selectedIcon"
              [style.color]="selectedColor"
              [class.fa-sm]="selectedSize === 'sm'"
              [class.fa-lg]="selectedSize === 'lg'"
              [class.fa-2x]="selectedSize === '2x'"
              [class.fa-3x]="selectedSize === '3x'"
            ></i>
          }
        </div>

        <!-- 图标网格 -->
        <div class="icons-grid">
          @for (cat of filteredCategories(); track cat) {
            <div class="category-group">
              <div class="category-label">{{ cat }}</div>
              <div class="icons-row">
                @for (icon of iconsByCategory(cat); track icon.class) {
                  <div
                    class="icon-item"
                    [class.selected]="selectedIcon === icon.class"
                    (click)="selectIcon(icon.class)"
                    [title]="icon.name"
                  >
                    <i
                      [class]="icon.class"
                      [style.color]="selectedIcon === icon.class ? selectedColor : '#555'"
                    ></i>
                    <span class="icon-name">{{ icon.name }}</span>
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- 确认按钮 -->
        <div class="picker-footer">
          <button class="btn-cancel" (click)="close()">取消</button>
          <button class="btn-confirm" (click)="confirm()">确认选择</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .picker-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
    }
    .picker-dialog {
      background: #fff;
      border-radius: 12px;
      width: 560px;
      max-height: 80vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
    }
    .picker-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px;
      border-bottom: 1px solid #eee;
      font-weight: 600;
      font-size: 16px;
    }
    .btn-close {
      border: none;
      background: none;
      font-size: 18px;
      cursor: pointer;
      color: #888;
    }
    .search-row {
      padding: 12px 20px;
    }
    .search-input {
      width: 100%;
      padding: 8px 12px;
      border: 1px solid #d0d0d0;
      border-radius: 6px;
      font-size: 14px;
      box-sizing: border-box;
    }
    .config-row {
      padding: 0 20px 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }
    .color-input {
      width: 32px;
      height: 28px;
      border: 1px solid #d0d0d0;
      border-radius: 4px;
      cursor: pointer;
    }
    .size-select {
      padding: 4px 8px;
      border: 1px solid #d0d0d0;
      border-radius: 4px;
      font-size: 13px;
    }
    .preview-row {
      padding: 0 20px 12px;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }
    .icons-grid {
      flex: 1;
      overflow-y: auto;
      padding: 0 20px;
    }
    .category-group {
      margin-bottom: 12px;
    }
    .category-label {
      font-size: 12px;
      font-weight: 600;
      color: #888;
      text-transform: uppercase;
      margin-bottom: 6px;
    }
    .icons-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .icon-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 56px;
      padding: 6px 4px;
      border: 1px solid #e8e8e8;
      border-radius: 6px;
      cursor: pointer;
      transition: border-color 0.15s, background 0.15s;
    }
    .icon-item:hover {
      border-color: #007bff;
      background: #f0f7ff;
    }
    .icon-item.selected {
      border-color: #007bff;
      background: #e6f0ff;
    }
    .icon-item i {
      font-size: 18px;
      margin-bottom: 2px;
    }
    .icon-name {
      font-size: 10px;
      color: #666;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }
    .picker-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 16px 20px;
      border-top: 1px solid #eee;
    }
    .btn-cancel {
      padding: 8px 20px;
      border: 1px solid #d0d0d0;
      background: #fff;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
    }
    .btn-confirm {
      padding: 8px 20px;
      border: none;
      background: #007bff;
      color: #fff;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
    }
  `],
})
export class IconPickerComponent implements OnInit {
  @Input() selectedIcon = '';
  @Input() selectedColor = '#333333';
  @Input() selectedSize: IconContent['size'] = '2x';

  @Output() iconSelected = new EventEmitter<{
    iconClass: string;
    color: string;
    size: IconContent['size'];
  }>();
  @Output() closed = new EventEmitter<void>();

  searchQuery = '';
  allIcons = ICON_LIST;

  ngOnInit(): void {
    // 若未预选且列表非空，默认选第一个
    if (!this.selectedIcon && this.allIcons.length > 0) {
      this.selectedIcon = this.allIcons[0].class;
    }
  }

  /** 返回过滤后的分类列表 */
  filteredCategories(): string[] {
    const cats = new Set<string>();
    this.getFilteredIcons().forEach((icon) => cats.add(icon.category));
    return Array.from(cats);
  }

  /** 返回某分类下的过滤图标 */
  iconsByCategory(cat: string): typeof ICON_LIST {
    return this.getFilteredIcons().filter((icon) => icon.category === cat);
  }

  selectIcon(iconClass: string): void {
    this.selectedIcon = iconClass;
  }

  confirm(): void {
    if (this.selectedIcon) {
      this.iconSelected.emit({
        iconClass: this.selectedIcon,
        color: this.selectedColor,
        size: this.selectedSize,
      });
    }
  }

  close(): void {
    this.closed.emit();
  }

  private getFilteredIcons(): typeof ICON_LIST {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.allIcons;
    return this.allIcons.filter(
      (icon) =>
        icon.name.toLowerCase().includes(q) ||
        icon.class.toLowerCase().includes(q),
    );
  }
}
