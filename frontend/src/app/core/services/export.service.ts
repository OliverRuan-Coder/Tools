import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ResumeData, Block, BlockType, ListContent, ImageContent, IconContent, BlockDelta } from '../../models/resume.model';

/**
 * 导出请求 DTO（发送给后端，含多列布局信息）
 */
export interface ExportPdfRequest {
  title: string;
  layout: ExportLayoutDto;
  blocks: ExportBlockDto[];
}

export interface ExportLayoutDto {
  presetId: string;
  columns: { id: string; widthPercent: number }[];
}

export interface ExportBlockDto {
  type: string;
  content: string;     // 纯文本或 HTML 内容
  styles?: Record<string, unknown>;
  columnId: string;
  sortOrder: number;
}

/**
 * 导出服务：JSON 导出、调用后端生成 PDF
 */
@Injectable({
  providedIn: 'root',
})
export class ExportService {
  /**
   * 后端 API 基础路径
   * - 开发环境：直连 localhost:5001
   * - Docker/生产环境：由 nginx 反向代理，使用相对路径 /api
   */
  private get apiBaseUrl(): string {
    // 如果页面通过 localhost:4200 访问（ng serve），直连后端
    if (typeof window !== 'undefined' && window.location.port === '4200') {
      return 'https://localhost:5001/api';
    }
    // 否则使用同源相对路径（nginx 代理到后端）
    return '/api';
  }

  constructor(private http: HttpClient) {}

  // ---------------------------------------------------------------
  // JSON 导出/导入
  // ---------------------------------------------------------------

  /** 将简历数据导出为 JSON 并触发下载 */
  exportToJson(resume: ResumeData): void {
    const json = JSON.stringify(resume, null, 2);
    this.downloadFile(json, `${resume.title}.json`, 'application/json');
  }

  /** 从 JSON 字符串解析简历数据 */
  importFromJson(json: string): ResumeData {
    const data = JSON.parse(json) as ResumeData;
    // 基本校验
    if (!data.id || !Array.isArray(data.blocks)) {
      throw new Error('无效的简历 JSON 格式');
    }
    return data;
  }

  // ---------------------------------------------------------------
  // PDF 导出
  // ---------------------------------------------------------------

  /** 调用后端 API 生成 PDF 并触发下载 */
  async exportToPdf(resume: ResumeData): Promise<void> {
    const dto = this.buildExportDto(resume);

    try {
      const response = await this.http
        .post(`${this.apiBaseUrl}/export/pdf`, dto, {
          responseType: 'blob',
          headers: { 'Content-Type': 'application/json' },
        })
        .toPromise();

      if (response) {
        const blob = new Blob([response], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        this.triggerDownload(url, `${resume.title}.pdf`);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('PDF 导出失败:', error);
      throw new Error('PDF 导出失败，请确认后端服务是否已启动');
    }
  }

  /** 构建发送给后端的 DTO，含多列布局 + Delta 转纯文本 */
  private buildExportDto(resume: ResumeData): ExportPdfRequest {
    const blocks: ExportBlockDto[] = resume.blocks
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((block) => ({
        type: block.type,
        content: this.extractTextContent(block),
        styles: block.styles as Record<string, unknown>,
        columnId: block.columnId,
        sortOrder: block.sortOrder,
      }));

    return {
      title: resume.title,
      layout: {
        presetId: resume.layout.presetId,
        columns: resume.layout.columns.map((c) => ({ ...c })),
      },
      blocks,
    };
  }

  /** 从 Block 提取可打印的文本内容 */
  extractTextContent(block: Block): string {
    switch (block.type) {
      case BlockType.HEADING:
      case BlockType.PARAGRAPH: {
        const delta = block.content as BlockDelta | null;
        return this.deltaToPlainText(delta);
      }
      case BlockType.LIST: {
        const list = block.content as ListContent | null;
        if (!list) return '';
        return list.items
          .map((item) => `${'  '.repeat(item.indentLevel)}• ${item.text}`)
          .join('\n');
      }
      case BlockType.IMAGE: {
        const img = block.content as ImageContent | null;
        return img?.caption || '[图片]';
      }
      case BlockType.ICON: {
        const icon = block.content as IconContent | null;
        return icon ? `[图标: ${icon.iconClass}]` : '[图标]';
      }
      case BlockType.DIVIDER:
        return '---';
      default:
        return '';
    }
  }

  /** 将 Quill Delta 转纯文本 */
  deltaToPlainText(delta: BlockDelta | null): string {
    if (!delta?.ops) return '';
    return delta.ops
      .map((op) => {
        if (typeof op.insert === 'string') return op.insert;
        if (typeof op.insert === 'object') return ' '; // 嵌入对象（如图片）用空格代替
        return '';
      })
      .join('')
      .replace(/\n+$/, '');
  }

  /** 将 Quill Delta 转 HTML 字符串 */
  deltaToHtml(delta: BlockDelta | null): string {
    if (!delta?.ops) return '';
    // 简单的 Delta -> HTML 转换
    let html = '';
    delta.ops.forEach((op: any) => {
      if (typeof op.insert === 'string') {
        let text = this.escapeHtml(op.insert);
        const attrs = op.attributes || {};

        if (attrs.bold) text = `<strong>${text}</strong>`;
        if (attrs.italic) text = `<em>${text}</em>`;
        if (attrs.underline) text = `<u>${text}</u>`;
        if (attrs.strike) text = `<s>${text}</s>`;
        if (attrs.link) text = `<a href="${this.escapeHtml(attrs.link)}" target="_blank">${text}</a>`;
        if (attrs.color) text = `<span style="color:${attrs.color}">${text}</span>`;
        if (attrs.background) text = `<span style="background-color:${attrs.background}">${text}</span>`;
        if (attrs.size) text = `<span style="font-size:${attrs.size}">${text}</span>`;
        if (attrs.font) text = `<span style="font-family:${attrs.font}">${text}</span>`;

        html += text.replace(/\n/g, '<br>');
      }
    });
    return html;
  }

  // ---------------------------------------------------------------
  // 工具方法
  // ---------------------------------------------------------------

  private escapeHtml(text: string): string {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, (ch) => map[ch] || ch);
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    this.triggerDownload(url, filename);
    window.URL.revokeObjectURL(url);
  }

  private triggerDownload(url: string, filename: string): void {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}
