import { NextRequest, NextResponse } from 'next/server';
import { callLLMWithJSON } from '@/lib/llm/helper';
import { INTENT_RECOGNITION_PROMPT } from '@/lib/prompts/intent-recognition';
import logger from '@/lib/logger';

// VibeCoding 项目类型
export type ProjectCategory =
  | 'website'
  | 'mobile_app'
  | 'mini_program'
  | 'desktop_app'
  | 'script'
  | 'api'
  | 'plugin'
  | 'game'
  | 'ai_app'
  | 'visualization'
  | 'other';

// LLM 响应结构
interface LLMIntentResponse {
  isVibeCoding: boolean;
  category: ProjectCategory;
  confidence: number;
  projectSummary: string;
  response: {
    type: 'accept' | 'reject';
    message: string;
  };
}

// API 响应结构
export interface IntentRecognitionResult {
  success: boolean;
  isVibeCoding: boolean;
  category?: ProjectCategory;
  confidence?: number;
  projectSummary?: string;
  message: string;
  error?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userInput } = body;

    if (!userInput || typeof userInput !== 'string') {
      return NextResponse.json(
        {
          success: false,
          isVibeCoding: false,
          message: '',
          error: 'userInput is required and must be a string'
        },
        { status: 400 }
      );
    }

    logger.info('Intent recognition API called', {
      inputLength: userInput.length,
    });

    // 调用 LLM 进行意图识别
    const llmResponse = await callLLMWithJSON<LLMIntentResponse>(
      INTENT_RECOGNITION_PROMPT,
      userInput
    );

    // 构造响应
    const response: IntentRecognitionResult = {
      success: true,
      isVibeCoding: llmResponse.isVibeCoding,
      category: llmResponse.category,
      confidence: llmResponse.confidence,
      projectSummary: llmResponse.projectSummary,
      message: llmResponse.response.message,
    };

    logger.info('Intent recognition completed', {
      isVibeCoding: llmResponse.isVibeCoding,
      category: llmResponse.category,
      confidence: llmResponse.confidence,
    });

    return NextResponse.json(response);

  } catch (error: any) {
    logger.error('Intent recognition API error', {
      error: error.message,
      stack: error.stack
    });

    let errorMessage = '意图识别失败，请稍后重试';

    if (error.message.includes('LLM_API_KEY')) {
      errorMessage = 'LLM配置错误：请检查API密钥配置';
    } else if (error.message.includes('Failed to parse JSON')) {
      errorMessage = 'AI 返回格式错误，请重试';
    }

    return NextResponse.json(
      {
        success: false,
        isVibeCoding: false,
        message: '',
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
