/**
 * Firecrawl Service
 * 提供网页搜索和内容抓取功能
 */

import logger from '@/lib/logger';

// ============= 类型定义 =============

export interface SearchResult {
  url: string;
  title: string;
  description: string;
  markdown?: string;  // 如果启用了 scrape，会包含页面内容
}

export interface SearchOptions {
  limit?: number;           // 返回结果数量，默认 5
  scrapeContent?: boolean;  // 是否同时抓取页面内容
  lang?: string;            // 语言，默认 'zh-CN'
  country?: string;         // 国家，默认 'cn'
}

export interface ScrapeResult {
  url: string;
  markdown: string;
  title?: string;
  description?: string;
  links?: string[];
}

export interface ScrapeOptions {
  formats?: ('markdown' | 'html' | 'links')[];
  waitFor?: number;  // 等待时间（毫秒）
}

// ============= Firecrawl 客户端 =============

class FirecrawlClient {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.FIRECRAWL_API_KEY || '';
    this.baseUrl = process.env.FIRECRAWL_BASE_URL || 'https://api.firecrawl.dev/v1';

    if (!this.apiKey) {
      logger.warn('FIRECRAWL_API_KEY is not set. Search functionality will be disabled.');
    }
  }

  /**
   * 检查服务是否可用
   */
  isAvailable(): boolean {
    return !!this.apiKey;
  }

  /**
   * 搜索网页
   * @param query 搜索查询
   * @param options 搜索选项
   */
  async search(query: string, options: SearchOptions = {}): Promise<SearchResult[]> {
    if (!this.isAvailable()) {
      throw new Error('Firecrawl API key is not configured');
    }

    const {
      limit = 5,
      scrapeContent = false,
      lang = 'zh-CN',
      country = 'cn'
    } = options;

    logger.info('Firecrawl search', { query, limit, scrapeContent });

    try {
      const response = await fetch(`${this.baseUrl}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          query,
          limit,
          lang,
          country,
          scrapeOptions: scrapeContent ? {
            formats: ['markdown'],
          } : undefined,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Firecrawl search failed: ${response.status} - ${error}`);
      }

      const data = await response.json();

      // Firecrawl 返回格式: { success: true, data: [...] }
      const results: SearchResult[] = (data.data || []).map((item: any) => ({
        url: item.url,
        title: item.title || '',
        description: item.description || '',
        markdown: item.markdown,
      }));

      logger.info('Firecrawl search completed', {
        query,
        resultCount: results.length
      });

      return results;

    } catch (error: any) {
      logger.error('Firecrawl search error', {
        query,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * 抓取单个网页内容
   * @param url 要抓取的 URL
   * @param options 抓取选项
   */
  async scrape(url: string, options: ScrapeOptions = {}): Promise<ScrapeResult> {
    if (!this.isAvailable()) {
      throw new Error('Firecrawl API key is not configured');
    }

    const { formats = ['markdown'], waitFor } = options;

    logger.info('Firecrawl scrape', { url });

    try {
      const response = await fetch(`${this.baseUrl}/scrape`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          url,
          formats,
          waitFor,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Firecrawl scrape failed: ${response.status} - ${error}`);
      }

      const data = await response.json();

      // Firecrawl 返回格式: { success: true, data: { markdown, html, ... } }
      const result: ScrapeResult = {
        url,
        markdown: data.data?.markdown || '',
        title: data.data?.metadata?.title,
        description: data.data?.metadata?.description,
        links: data.data?.links,
      };

      logger.info('Firecrawl scrape completed', {
        url,
        contentLength: result.markdown.length
      });

      return result;

    } catch (error: any) {
      logger.error('Firecrawl scrape error', {
        url,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * 批量抓取多个 URL
   * @param urls URL 列表
   * @param options 抓取选项
   */
  async scrapeMany(urls: string[], options: ScrapeOptions = {}): Promise<ScrapeResult[]> {
    const results = await Promise.allSettled(
      urls.map(url => this.scrape(url, options))
    );

    return results
      .filter((r): r is PromiseFulfilledResult<ScrapeResult> => r.status === 'fulfilled')
      .map(r => r.value);
  }

  /**
   * 搜索并抓取内容（组合操作）
   * @param query 搜索查询
   * @param options 搜索选项
   */
  async searchAndScrape(query: string, options: SearchOptions = {}): Promise<SearchResult[]> {
    // 直接使用 Firecrawl 的 scrapeContent 选项，一次请求完成搜索+抓取
    return this.search(query, { ...options, scrapeContent: true });
  }
}

// 导出单例
export const firecrawl = new FirecrawlClient();

// ============= 便捷函数 =============

/**
 * 搜索竞品
 * @param productDescription 产品描述
 * @param limit 返回数量
 */
export async function searchCompetitors(
  productDescription: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const query = `${productDescription} 竞品 替代品 类似产品`;
  return firecrawl.search(query, { limit, scrapeContent: true });
}

/**
 * 搜索技术术语解释
 * @param term 术语
 */
export async function searchTechTerm(term: string): Promise<SearchResult[]> {
  const query = `${term} 是什么 技术 解释`;
  return firecrawl.search(query, { limit: 3, scrapeContent: true });
}

/**
 * 搜索最佳实践
 * @param topic 主题
 */
export async function searchBestPractices(
  topic: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const query = `${topic} 最佳实践 教程 指南`;
  return firecrawl.search(query, { limit, scrapeContent: true });
}

export default firecrawl;
