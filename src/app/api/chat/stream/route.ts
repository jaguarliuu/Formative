/**
 * SSE Streaming Chat API
 * 使用 Server-Sent Events 实现流式响应
 */

import { NextRequest } from 'next/server';
import { streamLLM } from '@/lib/llm/streaming';
import { INTENT_RECOGNITION_PROMPT } from '@/lib/prompts/intent-recognition';
import logger from '@/lib/logger';
import {
  StreamEventType,
  StreamEventData,
  SSEWriter,
  generateStreamId,
} from '@/types/streaming';

// ============= SSE Writer 实现 =============

function createSSEWriter(writer: WritableStreamDefaultWriter<Uint8Array>): SSEWriter {
  const encoder = new TextEncoder();

  const sendEvent = async (type: StreamEventType, data: Partial<StreamEventData>) => {
    const event = {
      type,
      timestamp: Date.now(),
      data,
    };
    const message = `event: ${type}\ndata: ${JSON.stringify(event)}\n\n`;
    await writer.write(encoder.encode(message));
  };

  return {
    sendEvent,
    sendError: async (code: string, message: string, recoverable = true) => {
      await sendEvent('error', { code, message, recoverable } as any);
    },
    sendDone: async (metadata?: Partial<{ sessionId: string; totalTokens: number; duration: number }>) => {
      await sendEvent('done', metadata || {});
    },
    close: async () => {
      await writer.close();
    },
  };
}

// ============= 请求体类型 =============

interface StreamChatRequest {
  message: string;
  sessionId?: string;
  mode?: 'intent' | 'chat' | 'agent';  // 模式：意图识别、普通聊天、Agent 模式
  context?: {
    previousMessages?: Array<{ role: string; content: string }>;
    currentStage?: string;
  };
}

// ============= API Route Handler =============

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const body: StreamChatRequest = await request.json();
    const { message, sessionId, mode = 'intent', context } = body;

    if (!message || typeof message !== 'string') {
      return new Response(
        JSON.stringify({ error: 'message is required and must be a string' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    logger.info('SSE streaming chat API called', {
      messageLength: message.length,
      sessionId,
      mode,
    });

    // 创建 TransformStream 用于 SSE
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const sseWriter = createSSEWriter(writer);

    // 异步处理流式响应
    (async () => {
      try {
        // 根据模式选择系统提示
        let systemPrompt: string;
        switch (mode) {
          case 'intent':
            systemPrompt = INTENT_RECOGNITION_PROMPT;
            break;
          case 'chat':
            systemPrompt = `你是 Formative 的 AI 助手，帮助用户规划产品和技术方案。
请用友好、专业的语气回答用户的问题。
如果用户的问题涉及产品规划，可以主动引导他们使用 Formative 的功能。`;
            break;
          case 'agent':
            systemPrompt = `你是 Formative 的智能 Agent，帮助用户完成产品规划任务。
你需要：
1. 分析用户的需求
2. 规划解决方案
3. 调用必要的工具来完成任务
4. 向用户汇报进度和结果

在思考过程中，请使用 <think>...</think> 标签包裹你的思考内容。`;
            break;
          default:
            systemPrompt = INTENT_RECOGNITION_PROMPT;
        }

        // 调用流式 LLM
        await streamLLM(
          systemPrompt,
          message,
          {
            // 思考开始
            onThinkingStart: (id) => {
              sseWriter.sendEvent('thinking_start', { thinkingId: id });
            },

            // 思考增量
            onThinkingDelta: (id, content) => {
              sseWriter.sendEvent('thinking_delta', {
                thinkingId: id,
                content,
              } as any);
            },

            // 思考结束
            onThinkingEnd: (id, summary) => {
              sseWriter.sendEvent('thinking_end', {
                thinkingId: id,
                summary,
              } as any);
            },

            // 内容增量
            onContentDelta: (content) => {
              sseWriter.sendEvent('content_delta', { content });
            },

            // 内容结束
            onContentEnd: (totalLength) => {
              sseWriter.sendEvent('content_end', { totalLength } as any);
            },

            // 错误
            onError: (code, errorMessage, recoverable) => {
              sseWriter.sendError(code, errorMessage, recoverable);
            },

            // 完成
            onDone: (metadata) => {
              const duration = Date.now() - startTime;
              sseWriter.sendDone({
                sessionId: sessionId || generateStreamId('session'),
                duration,
                ...metadata,
              });
            },
          },
          {
            conversationHistory: context?.previousMessages,
            enableThinkingDetection: true,
          }
        );

        logger.info('SSE streaming completed', {
          duration: Date.now() - startTime,
          sessionId,
        });

      } catch (error: any) {
        logger.error('SSE streaming error', { error: error.message });
        await sseWriter.sendError('STREAM_ERROR', error.message, false);
      } finally {
        await sseWriter.close();
      }
    })();

    // 返回 SSE 响应
    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',  // 禁用 Nginx 缓冲
      },
    });

  } catch (error: any) {
    logger.error('SSE chat API error', { error: error.message });
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// ============= OPTIONS for CORS =============

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
