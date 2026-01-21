/**
 * Streaming LLM Helper
 * 支持流式输出的 LLM 调用封装
 */

import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage, SystemMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import logger from '@/lib/logger';
import {
  StreamCallbacks,
  generateStreamId,
} from '@/types/streaming';

// ============= LLM 实例创建 =============

export interface StreamingLLMConfig {
  provider?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export function createStreamingLLM(config?: StreamingLLMConfig) {
  const provider = config?.provider || process.env.LLM_PROVIDER || 'deepseek';
  const model = config?.model || process.env.LLM_MODEL || 'deepseek-chat';
  const apiKey = process.env.LLM_API_KEY;
  const temperature = config?.temperature ?? 0.7;
  const maxTokens = config?.maxTokens;

  // 根据 provider 设置 baseURL
  let baseURL = process.env.LLM_BASE_URL;
  if (!baseURL) {
    switch (provider) {
      case 'deepseek':
        baseURL = 'https://api.deepseek.com/v1';
        break;
      case 'qwen':
        baseURL = 'https://dashscope.aliyuncs.com/compatible-mode/v1';
        break;
      case 'ollama':
        baseURL = 'http://localhost:11434/v1';
        break;
      default:
        baseURL = 'https://api.openai.com/v1';
    }
  }

  // Ollama 不需要 API Key
  const effectiveApiKey = provider === 'ollama' ? (apiKey || 'ollama') : apiKey;

  if (!effectiveApiKey) {
    throw new Error('LLM_API_KEY is required. Please set it in .env file.');
  }

  logger.debug('Creating streaming LLM instance', { provider, model, baseURL });

  return new ChatOpenAI({
    modelName: model,
    temperature,
    maxTokens,
    streaming: true,
    apiKey: effectiveApiKey,
    configuration: {
      baseURL,
    },
  });
}

// ============= 消息构建 =============

function buildMessages(
  systemPrompt: string,
  userMessage: string,
  conversationHistory?: Array<{ role: string; content: string }>
): BaseMessage[] {
  const messages: BaseMessage[] = [new SystemMessage(systemPrompt)];

  // 添加对话历史
  if (conversationHistory && conversationHistory.length > 0) {
    for (const msg of conversationHistory) {
      if (msg.role === 'user') {
        messages.push(new HumanMessage(msg.content));
      } else if (msg.role === 'assistant') {
        messages.push(new AIMessage(msg.content));
      }
    }
  }

  // 添加当前用户消息
  messages.push(new HumanMessage(userMessage));

  return messages;
}

// ============= 流式 LLM 调用 =============

export interface StreamLLMOptions {
  conversationHistory?: Array<{ role: string; content: string }>;
  enableThinkingDetection?: boolean;
  llmConfig?: StreamingLLMConfig;
}

/**
 * 流式调用 LLM
 * @param systemPrompt 系统提示
 * @param userMessage 用户消息
 * @param callbacks 流式回调
 * @param options 可选配置
 */
export async function streamLLM(
  systemPrompt: string,
  userMessage: string,
  callbacks: StreamCallbacks,
  options?: StreamLLMOptions
): Promise<string> {
  const provider = options?.llmConfig?.provider || process.env.LLM_PROVIDER || 'deepseek';
  const llm = createStreamingLLM(options?.llmConfig);
  const messages = buildMessages(systemPrompt, userMessage, options?.conversationHistory);

  // 思考检测配置
  const enableThinking = options?.enableThinkingDetection !== false;

  // 思考标记（根据 provider）
  const thinkStartTag = provider === 'deepseek' ? '<think>' : '<thinking>';
  const thinkEndTag = provider === 'deepseek' ? '</think>' : '</thinking>';

  // 状态追踪
  let thinkingId: string | null = null;
  let isInThinking = false;
  let thinkingBuffer = '';
  let contentBuffer = '';
  let fullResponse = '';
  let pendingContent = ''; // 用于处理标签可能被分割的情况

  const startTime = Date.now();

  try {
    logger.info('Starting streaming LLM call', {
      provider,
      systemPromptLength: systemPrompt.length,
      userMessageLength: userMessage.length,
    });

    const stream = await llm.stream(messages);

    for await (const chunk of stream) {
      const chunkContent = chunk.content?.toString() || '';
      if (!chunkContent) continue;

      fullResponse += chunkContent;
      pendingContent += chunkContent;

      // 处理思考标记
      if (enableThinking) {
        while (pendingContent.length > 0) {
          if (!isInThinking) {
            // 查找思考开始标记
            const startIdx = pendingContent.indexOf(thinkStartTag);

            if (startIdx === -1) {
              // 没有找到开始标记，但可能标记被截断了
              // 保留可能是标记一部分的内容
              const possibleTagStart = pendingContent.lastIndexOf('<');
              if (possibleTagStart !== -1 && possibleTagStart > pendingContent.length - thinkStartTag.length) {
                // 输出标记之前的内容
                const safeContent = pendingContent.substring(0, possibleTagStart);
                if (safeContent) {
                  callbacks.onContentDelta?.(safeContent);
                  contentBuffer += safeContent;
                }
                pendingContent = pendingContent.substring(possibleTagStart);
              } else {
                // 没有可能的截断，输出所有内容
                callbacks.onContentDelta?.(pendingContent);
                contentBuffer += pendingContent;
                pendingContent = '';
              }
              break;
            } else {
              // 找到开始标记
              // 先输出标记之前的内容
              if (startIdx > 0) {
                const beforeThink = pendingContent.substring(0, startIdx);
                callbacks.onContentDelta?.(beforeThink);
                contentBuffer += beforeThink;
              }

              // 开始思考
              isInThinking = true;
              thinkingId = generateStreamId('thinking');
              callbacks.onThinkingStart?.(thinkingId);

              // 移除已处理的内容（包括开始标记）
              pendingContent = pendingContent.substring(startIdx + thinkStartTag.length);
            }
          } else {
            // 在思考中，查找结束标记
            const endIdx = pendingContent.indexOf(thinkEndTag);

            if (endIdx === -1) {
              // 没有找到结束标记，但可能标记被截断了
              const possibleTagStart = pendingContent.lastIndexOf('<');
              if (possibleTagStart !== -1 && possibleTagStart > pendingContent.length - thinkEndTag.length) {
                // 输出标记之前的思考内容
                const safeThinking = pendingContent.substring(0, possibleTagStart);
                if (safeThinking && thinkingId) {
                  callbacks.onThinkingDelta?.(thinkingId, safeThinking);
                  thinkingBuffer += safeThinking;
                }
                pendingContent = pendingContent.substring(possibleTagStart);
              } else {
                // 没有可能的截断，输出所有思考内容
                if (thinkingId) {
                  callbacks.onThinkingDelta?.(thinkingId, pendingContent);
                  thinkingBuffer += pendingContent;
                }
                pendingContent = '';
              }
              break;
            } else {
              // 找到结束标记
              // 先输出结束标记之前的思考内容
              if (endIdx > 0 && thinkingId) {
                const thinkingContent = pendingContent.substring(0, endIdx);
                callbacks.onThinkingDelta?.(thinkingId, thinkingContent);
                thinkingBuffer += thinkingContent;
              }

              // 结束思考
              if (thinkingId) {
                callbacks.onThinkingEnd?.(thinkingId, thinkingBuffer.trim());
              }
              isInThinking = false;
              thinkingId = null;

              // 移除已处理的内容（包括结束标记）
              pendingContent = pendingContent.substring(endIdx + thinkEndTag.length);
            }
          }
        }
      } else {
        // 不检测思考，直接输出
        callbacks.onContentDelta?.(chunkContent);
        contentBuffer += chunkContent;
      }
    }

    // 处理剩余的 pendingContent
    if (pendingContent.length > 0) {
      if (isInThinking && thinkingId) {
        callbacks.onThinkingDelta?.(thinkingId, pendingContent);
        thinkingBuffer += pendingContent;
      } else {
        callbacks.onContentDelta?.(pendingContent);
        contentBuffer += pendingContent;
      }
    }

    // 如果还在思考中但流结束了，强制结束思考
    if (isInThinking && thinkingId) {
      callbacks.onThinkingEnd?.(thinkingId, thinkingBuffer.trim());
    }

    // 通知内容结束
    callbacks.onContentEnd?.(contentBuffer.length);

    // 完成
    const duration = Date.now() - startTime;
    callbacks.onDone?.({ duration });

    logger.info('Streaming LLM call completed', {
      duration,
      responseLength: fullResponse.length,
      hadThinking: thinkingBuffer.length > 0,
    });

    // 返回清理后的内容（去除思考标记）
    return contentBuffer.trim();

  } catch (error: any) {
    logger.error('Streaming LLM call failed', { error: error.message });
    callbacks.onError?.('LLM_ERROR', error.message, true);
    throw error;
  }
}

// ============= 流式 JSON 调用 =============

/**
 * 流式调用 LLM 并解析 JSON 响应
 * 注意：JSON 解析在流结束后进行，但过程中会流式输出思考内容
 */
export async function streamLLMWithJSON<T = any>(
  systemPrompt: string,
  userMessage: string,
  callbacks: StreamCallbacks,
  options?: StreamLLMOptions
): Promise<T> {
  const fullContent = await streamLLM(systemPrompt, userMessage, callbacks, options);

  // 尝试解析 JSON
  const jsonMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/) ||
                    fullContent.match(/```\s*([\s\S]*?)\s*```/) ||
                    fullContent.match(/\{[\s\S]*\}/);

  const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : fullContent;

  try {
    return JSON.parse(jsonStr.trim()) as T;
  } catch (parseError) {
    logger.warn('Failed to parse JSON from streaming LLM response', {
      content: fullContent.substring(0, 200),
    });
    throw new Error(`Failed to parse JSON: ${parseError}`);
  }
}

// ============= 简单流式调用（不带思考检测） =============

/**
 * 简单的流式文本输出
 */
export async function streamSimpleLLM(
  systemPrompt: string,
  userMessage: string,
  onDelta: (content: string) => void,
  options?: StreamLLMOptions
): Promise<string> {
  let fullContent = '';

  await streamLLM(
    systemPrompt,
    userMessage,
    {
      onContentDelta: (content) => {
        onDelta(content);
        fullContent += content;
      },
    },
    { ...options, enableThinkingDetection: false }
  );

  return fullContent;
}
