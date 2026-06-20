import { Injectable } from '@angular/core';
import Dexie from 'dexie';
import { v4 as uuidv4 } from 'uuid';
import {
  ResumeData,
  ResumeLayout,
  Block,
  BlockType,
  BlockDelta,
  LAYOUT_PRESETS,
  DEFAULT_HEADING_DELTA,
  DEFAULT_PARAGRAPH_DELTA,
} from '../../models/resume.model';

/**
 * Dexie 数据库封装
 */
class ResumeDatabase extends Dexie {
  resumes!: Dexie.Table<ResumeData, string>;

  constructor() {
    super('ResumeEditorDB');
    this.version(1).stores({
      resumes: 'id, updatedAt',
    });
  }
}

/**
 * 封装 IndexedDB (Dexie) 的存储服务
 * 提供简历的 CRUD 操作，所有操作均为异步 Promise
 */
@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private db = new ResumeDatabase();

  /** 根据 ID 获取单份简历 */
  async getResume(id: string): Promise<ResumeData | undefined> {
    return this.db.resumes.get(id);
  }

  /** 保存/更新简历 (upsert) */
  async saveResume(resume: ResumeData): Promise<void> {
    resume.updatedAt = new Date();
    await this.db.resumes.put(resume);
  }

  /** 加载最近编辑的简历，若无则创建默认简历 */
  async loadDefault(): Promise<ResumeData> {
    const first = await this.db.resumes.orderBy('updatedAt').reverse().first();
    if (first) return first;
    return this.createDefaultResume();
  }

  /** 删除简历 */
  async deleteResume(id: string): Promise<void> {
    await this.db.resumes.delete(id);
  }

  /** 列出所有简历（用于多简历管理） */
  async listResumes(): Promise<ResumeData[]> {
    return this.db.resumes.orderBy('updatedAt').reverse().toArray();
  }

  /** 导出所有简历为 JSON（用于备份） */
  async exportAllToJson(): Promise<string> {
    const all = await this.db.resumes.toArray();
    return JSON.stringify(all, null, 2);
  }

  /** 从 JSON 导入简历（覆盖模式） */
  async importFromJson(json: string): Promise<void> {
    const data: ResumeData[] = JSON.parse(json);
    await this.db.resumes.bulkPut(data);
  }

  // ---------------------------------------------------------------
  // 工厂方法
  // ---------------------------------------------------------------

  /** 创建一份包含默认块的新简历 */
  createDefaultResume(): ResumeData {
    const now = new Date();
    const defaultLayout = LAYOUT_PRESETS[0]; // single column
    const defaultColId = defaultLayout.columns[0].id;

    const blocks: Block[] = [
      this.createBlock(BlockType.HEADING, { ...DEFAULT_HEADING_DELTA }, {
        fontSize: 24,
        fontFamily: 'Inter, "Noto Sans SC", sans-serif',
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 16,
      }, defaultColId, 0),
      this.createBlock(BlockType.PARAGRAPH, { ...DEFAULT_PARAGRAPH_DELTA }, {
        fontSize: 14,
        fontFamily: 'Inter, "Noto Sans SC", sans-serif',
        lineHeight: 1.6,
        marginBottom: 12,
      }, defaultColId, 1),
    ];

    return {
      id: uuidv4(),
      title: '我的简历',
      layout: { ...defaultLayout },
      blocks,
      updatedAt: now,
    };
  }

  /** 工厂方法：创建一个新的 Block */
  createBlock(
    type: BlockType,
    content: Block['content'],
    styles?: Block['styles'],
    columnId?: string,
    sortOrder?: number,
  ): Block {
    return {
      id: uuidv4(),
      type,
      content,
      styles: styles || {},
      columnId: columnId || 'col-1',
      sortOrder: sortOrder ?? 0,
    };
  }

  /** 根据类型创建默认内容的 Block */
  createDefaultBlockByType(type: BlockType, columnId: string, sortOrder: number): Block {
    switch (type) {
      case BlockType.HEADING:
        return this.createBlock(type, { ...DEFAULT_HEADING_DELTA }, {
          fontSize: 20,
          fontFamily: 'Inter, "Noto Sans SC", sans-serif',
          fontWeight: 'bold',
          marginBottom: 12,
        }, columnId, sortOrder);

      case BlockType.PARAGRAPH:
        return this.createBlock(type, { ...DEFAULT_PARAGRAPH_DELTA }, {
          fontSize: 14,
          fontFamily: 'Inter, "Noto Sans SC", sans-serif',
          lineHeight: 1.6,
          marginBottom: 10,
        }, columnId, sortOrder);

      case BlockType.LIST:
        return this.createBlock(type, {
          items: [{ text: '列表项 1', indentLevel: 0 }],
          listStyle: 'bullet',
        }, {
          fontSize: 14,
          fontFamily: 'Inter, "Noto Sans SC", sans-serif',
          marginBottom: 10,
        }, columnId, sortOrder);

      case BlockType.IMAGE:
        return this.createBlock(type, {
          base64: '',
          caption: '图片说明',
          shape: 'square',
        }, { marginBottom: 10, textAlign: 'center' }, columnId, sortOrder);

      case BlockType.ICON:
        return this.createBlock(type, {
          iconClass: 'fa-solid fa-star',
          size: '2x',
          color: '#333333',
        }, { marginBottom: 10, textAlign: 'center' }, columnId, sortOrder);

      case BlockType.DIVIDER:
        return this.createBlock(type, null, { marginTop: 8, marginBottom: 8 }, columnId, sortOrder);

      default:
        return this.createBlock(type, null, {}, columnId, sortOrder);
    }
  }
}
