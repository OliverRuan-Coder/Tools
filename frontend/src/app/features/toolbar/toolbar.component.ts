import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgFor, NgClass } from '@angular/common';
import { v4 as uuidv4 } from 'uuid';
import {
  ResumeStateService,
} from '../../core/services/resume-state.service';
import { ExportService } from '../../core/services/export.service';
import {
  LAYOUT_PRESETS,
  LayoutPresetId,
  ColumnConfig,
} from '../../models/resume.model';

/**
 * 顶部工具栏 — 多列版
 * - 布局选择器（预设 + 自定义）
 * - 一键排版
 * - 导出 JSON / PDF
 * - 简历标题编辑
 */
@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [FormsModule, NgFor, NgClass],
  template: `
    <header class="toolbar">
      <div class="toolbar-left">
        <span class="logo">📘 简历编辑器</span>
        @if (state.currentResume(); as resume) {
          <input
            class="title-input"
            type="text"
            [ngModel]="resume.title"
            (ngModelChange)="onTitleChange($event)"
            placeholder="简历标题..."
          />
        }

        <!-- 布局选择器 -->
        <div class="layout-selector">
          <span class="layout-label">布局：</span>
          <div class="layout-presets">
            @for (preset of LAYOUT_PRESETS; track preset.id) {
              <button
                class="layout-btn"
                [class.layout-btn-active]="(state.currentResume()?.layout?.presetId || 'single') === preset.id"
                (click)="switchLayout(preset.id)"
                [title]="preset.name"
              >
                <i [class]="preset.icon"></i>
              </button>
            }
            <!-- 自定义 -->
            <button
              class="layout-btn"
              [class.layout-btn-active]="(state.currentResume()?.layout?.presetId || 'single') === 'custom'"
              (click)="openCustomLayout()"
              title="自定义列数"
            >
              <i class="fa-solid fa-sliders"></i>
            </button>
          </div>
        </div>
      </div>

      <div class="toolbar-right">
        <!-- 一键排版 -->
        <button class="toolbar-btn" (click)="autoFormat()">
          <i class="fa-solid fa-wand-magic-sparkles"></i>
          一键排版
        </button>

        <!-- 导出 JSON -->
        <button class="toolbar-btn" (click)="exportJson()">
          <i class="fa-solid fa-file-code"></i>
          导出 JSON
        </button>

        <!-- 导入 JSON -->
        <button class="toolbar-btn" (click)="triggerImport()">
          <i class="fa-solid fa-file-import"></i>
          导入 JSON
        </button>
        <input
          #fileInput
          type="file"
          accept=".json"
          style="display:none"
          (change)="importJson($event)"
        />

        <!-- 导出 PDF -->
        <button class="toolbar-btn toolbar-btn-primary" (click)="exportPdf()">
          <i class="fa-solid fa-file-pdf"></i>
          导出 PDF
        </button>
      </div>
    </header>

    <!-- 自定义布局弹窗 -->
    @if (showCustomLayout) {
      <div class="modal-backdrop" (click)="closeCustomLayout()">
        <div class="modal-dialog" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <span>自定义列布局</span>
            <button class="btn-close" (click)="closeCustomLayout()">✕</button>
          </div>

          <div class="modal-body">
            <div class="col-count-row">
              <label>列数：</label>
              <div class="count-btns">
                @for (n of [1,2,3,4,5]; track n) {
                  <button
                    class="count-btn"
                    [class.active]="customColumns.length === n"
                    (click)="setCustomColCount(n)"
                  >{{ n }}</button>
                }
              </div>
            </div>

            <div class="width-sliders">
              @for (col of customColumns; track col.id; let i = $index) {
                <div class="col-slider-row">
                  <span class="col-label">列 {{ i + 1 }}</span>
                  <input
                    type="range"
                    min="10"
                    max="90"
                    [ngModel]="col.widthPercent"
                    (ngModelChange)="onWidthChange(i, $event)"
                    class="width-slider"
                  />
                  <span class="col-width-val">{{ col.widthPercent }}%</span>
                </div>
              }
            </div>

            <div class="width-summary">
              总计：<span [class.over]="totalCustomWidth !== 100">{{ totalCustomWidth }}%</span>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" (click)="closeCustomLayout()">取消</button>
            <button
              class="btn-confirm"
              [disabled]="totalCustomWidth !== 100"
              (click)="applyCustomLayout()"
            >应用</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 24px;
      height: 56px;
      background: #fff;
      border-bottom: 1px solid #e8e8e8;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo {
      font-size: 18px;
      font-weight: 700;
      color: #1a1a1a;
    }
    .title-input {
      padding: 6px 12px;
      border: 1px solid transparent;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      background: transparent;
      color: #333;
      width: 180px;
      transition: border-color 0.15s, background 0.15s;
    }
    .title-input:hover { border-color: #e0e0e0; }
    .title-input:focus {
      outline: none;
      border-color: #007bff;
      background: #fff;
    }

    /* ---- 布局选择器 ---- */
    .layout-selector {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .layout-label {
      font-size: 12px;
      color: #888;
      white-space: nowrap;
    }
    .layout-presets {
      display: flex;
      gap: 4px;
    }
    .layout-btn {
      width: 34px;
      height: 30px;
      border: 1px solid #e0e0e0;
      background: #fff;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      color: #888;
      transition: all 0.15s;
    }
    .layout-btn:hover {
      border-color: #007bff;
      color: #007bff;
    }
    .layout-btn-active {
      border-color: #007bff;
      background: #e6f0ff;
      color: #007bff;
    }

    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .toolbar-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      border: 1px solid #e0e0e0;
      background: #fff;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      color: #444;
      transition: background 0.15s, border-color 0.15s;
      white-space: nowrap;
    }
    .toolbar-btn:hover { background: #f5f7fa; border-color: #ccc; }
    .toolbar-btn i { font-size: 14px; }
    .toolbar-btn-primary {
      background: #007bff;
      color: #fff;
      border-color: #007bff;
    }
    .toolbar-btn-primary:hover {
      background: #0069d9;
      border-color: #0062cc;
    }

    /* ---- 自定义布局弹窗 ---- */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10000;
    }
    .modal-dialog {
      background: #fff;
      border-radius: 12px;
      width: 420px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
    }
    .modal-header {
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
    .modal-body {
      padding: 20px;
    }
    .col-count-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 20px;
    }
    .col-count-row label {
      font-size: 14px;
      color: #555;
    }
    .count-btns {
      display: flex;
      gap: 6px;
    }
    .count-btn {
      width: 36px;
      height: 32px;
      border: 1px solid #d0d0d0;
      background: #fff;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      color: #555;
      transition: all 0.15s;
    }
    .count-btn.active {
      border-color: #007bff;
      background: #007bff;
      color: #fff;
    }
    .width-sliders {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 12px;
    }
    .col-slider-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .col-label {
      font-size: 13px;
      color: #666;
      min-width: 40px;
    }
    .width-slider {
      flex: 1;
      accent-color: #007bff;
    }
    .col-width-val {
      font-size: 13px;
      color: #333;
      font-weight: 500;
      min-width: 36px;
      text-align: right;
    }
    .width-summary {
      text-align: right;
      font-size: 13px;
      color: #666;
    }
    .width-summary .over {
      color: #dc3545;
      font-weight: 600;
    }
    .modal-footer {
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
    .btn-confirm:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `],
})
export class ToolbarComponent {
  LAYOUT_PRESETS = LAYOUT_PRESETS;

  // 自定义布局状态
  showCustomLayout = false;
  customColumns: ColumnConfig[] = [];

  constructor(
    public state: ResumeStateService,
    private exportService: ExportService,
  ) {}

  // ---- 布局 ----

  switchLayout(presetId: LayoutPresetId): void {
    this.state.switchLayout(presetId);
  }

  openCustomLayout(): void {
    const current = this.state.currentResume();
    this.customColumns = (current?.layout.columns || LAYOUT_PRESETS[0].columns).map((c) => ({ ...c }));
    this.showCustomLayout = true;
  }

  closeCustomLayout(): void {
    this.showCustomLayout = false;
  }

  setCustomColCount(n: number): void {
    const diff = n - this.customColumns.length;
    if (diff > 0) {
      for (let i = 0; i < diff; i++) {
        this.customColumns.push({ id: uuidv4(), widthPercent: 0 });
      }
    } else if (diff < 0) {
      this.customColumns.splice(n);
    }
    this.equalizeWidths();
  }

  onWidthChange(index: number, value: number): void {
    this.customColumns[index].widthPercent = value;
  }

  equalizeWidths(): void {
    const count = this.customColumns.length;
    const even = Math.floor(100 / count);
    const remainder = 100 - even * count;
    this.customColumns.forEach((c, i) => {
      c.widthPercent = even + (i === 0 ? remainder : 0);
    });
  }

  get totalCustomWidth(): number {
    return this.customColumns.reduce((sum, c) => sum + c.widthPercent, 0);
  }

  applyCustomLayout(): void {
    if (this.totalCustomWidth !== 100) return;
    this.state.updateLayout(this.customColumns.map((c) => ({ ...c })));
    this.showCustomLayout = false;
  }

  // ---- 其他 ----

  onTitleChange(title: string): void {
    this.state.updateTitle(title);
  }

  autoFormat(): void {
    this.state.autoFormat();
  }

  exportJson(): void {
    const resume = this.state.currentResume();
    if (resume) this.exportService.exportToJson(resume);
  }

  triggerImport(): void {
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (input) {
      input.value = '';
      input.click();
    }
  }

  importJson(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = e.target?.result as string;
        const data = this.exportService.importFromJson(json);
        await this.state.replaceResume(data);
      } catch (err) {
        alert('导入失败：JSON 格式无效');
        console.error(err);
      }
    };
    reader.readAsText(input.files[0]);
  }

  async exportPdf(): Promise<void> {
    const resume = this.state.currentResume();
    if (!resume) return;
    try {
      await this.exportService.exportToPdf(resume);
    } catch (err: any) {
      alert(err.message || 'PDF 导出失败');
    }
  }
}
