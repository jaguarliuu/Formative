import { NextRequest, NextResponse } from 'next/server';
import { firecrawl, searchCompetitors, searchTechTerm, searchBestPractices } from '@/lib/search/firecrawl';
import logger from '@/lib/logger';

// 搜索类型
type SearchType = 'general' | 'competitors' | 'tech_term' | 'best_practices';

interface SearchRequest {
  query: string;
  type?: SearchType;
  limit?: number;
  scrapeContent?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    const body: SearchRequest = await request.json();
    const { query, type = 'general', limit = 5, scrapeContent = true } = body;

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { success: false, error: 'query is required' },
        { status: 400 }
      );
    }

    // 检查服务是否可用
    if (!firecrawl.isAvailable()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Search service is not configured. Please set FIRECRAWL_API_KEY.',
        },
        { status: 503 }
      );
    }

    logger.info('Search API called', { query, type, limit });

    let results;

    switch (type) {
      case 'competitors':
        results = await searchCompetitors(query, limit);
        break;
      case 'tech_term':
        results = await searchTechTerm(query);
        break;
      case 'best_practices':
        results = await searchBestPractices(query, limit);
        break;
      default:
        results = await firecrawl.search(query, { limit, scrapeContent });
    }

    logger.info('Search completed', {
      query,
      type,
      resultCount: results.length
    });

    return NextResponse.json({
      success: true,
      query,
      type,
      results,
    });

  } catch (error: any) {
    logger.error('Search API error', {
      error: error.message,
      stack: error.stack
    });

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Search failed',
      },
      { status: 500 }
    );
  }
}

// 单独的抓取端点
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { success: false, error: 'url is required' },
        { status: 400 }
      );
    }

    if (!firecrawl.isAvailable()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Search service is not configured. Please set FIRECRAWL_API_KEY.',
        },
        { status: 503 }
      );
    }

    logger.info('Scrape API called', { url });

    const result = await firecrawl.scrape(url);

    logger.info('Scrape completed', {
      url,
      contentLength: result.markdown.length
    });

    return NextResponse.json({
      success: true,
      result,
    });

  } catch (error: any) {
    logger.error('Scrape API error', {
      error: error.message,
      stack: error.stack
    });

    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Scrape failed',
      },
      { status: 500 }
    );
  }
}
