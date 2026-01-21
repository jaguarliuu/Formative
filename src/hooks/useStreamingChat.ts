'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import type {
  StreamingMessage,
  ThinkingBlock,
  ToolCallBlock,
  StreamEvent,
  StreamEventType,
  generateStreamId,
} from '@/types/streaming';

// ============= SSE 事件解析 =============

interface ParsedEvents {
  parsed: StreamEvent[];
  remaining: string;
}

function parseSSEEvents(buffer: string): ParsedEvents {
  const events: StreamEvent[] = [];
  const lines = buffer.split('\n');
  let remaining = '';
  let currentEvent: Partial<{ type: string; data: string }> = {};

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 检查是否是未完成的行（没有换行符）
    if (i === lines.length - 1 && !buffer.endsWith('\n')) {
      remaining = line;
      break;
    }

    // 空行表示事件结束
    if (line === '') {
      if (currentEvent.data) {
        try {
          const parsed = JSON.parse(currentEvent.data);
          events.push(parsed as StreamEvent);
        } catch (e) {
          console.warn('Failed to parse SSE event data:', currentEvent.data);
        }
      }
      currentEvent = {};
      continue;
    }

    // 解析 event: 和 data: 行
    if (line.startsWith('event:')) {
      currentEvent.type = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      currentEvent.data = line.slice(5).trim();
    }
  }

  return { parsed: events, remaining };
}

// ============= 生成 ID =============

function generateId(prefix: string = 'msg'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// ============= Hook 类型 =============

interface UseStreamingChatOptions {
  mode?: 'intent' | 'chat' | 'agent';
  onError?: (error: string) => void;
  onMessageComplete?: (message: StreamingMessage) => void;
}

interface UseStreamingChatReturn {
  messages: StreamingMessage[];
  isStreaming: boolean;
  error: string | null;
  sendMessage: (content: string) => Promise<void>;
  stopStreaming: () => void;
  clearMessages: () => void;
  toggleThinking: (messageId: string) => void;
}

// ============= useStreamingChat Hook =============

export function useStreamingChat(options: UseStreamingChatOptions = {}): UseStreamingChatReturn {
  const { mode = 'chat', onError, onMessageComplete } = options;

  const [messages, setMessages] = useState<StreamingMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const currentMessageIdRef = useRef<string | null>(null);

  // 清理函数
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // 更新消息
  const updateMessage = useCallback((
    messageId: string,
    updater: (msg: StreamingMessage) => StreamingMessage
  ) => {
    setMessages(prev => prev.map(msg =>
      msg.id === messageId ? updater(msg) : msg
    ));
  }, []);

  // 处理流式事件
  const handleStreamEvent = useCallback((event: StreamEvent, messageId: string) => {
    const now = Date.now();

    switch (event.type) {
      case 'thinking_start':
        updateMessage(messageId, msg => ({
          ...msg,
          thinking: {
            id: (event.data as any).thinkingId,
            content: '',
            isComplete: false,
            isCollapsed: false,
            startTime: now,
          },
        }));
        break;

      case 'thinking_delta':
        updateMessage(messageId, msg => ({
          ...msg,
          thinking: msg.thinking ? {
            ...msg.thinking,
            content: msg.thinking.content + ((event.data as any).content || ''),
          } : undefined,
        }));
        break;

      case 'thinking_end':
        updateMessage(messageId, msg => ({
          ...msg,
          thinking: msg.thinking ? {
            ...msg.thinking,
            isComplete: true,
            isCollapsed: true, // 自动折叠
            endTime: now,
          } : undefined,
        }));
        break;

      case 'tool_start':
        const toolData = event.data as any;
        updateMessage(messageId, msg => ({
          ...msg,
          toolCalls: [
            ...msg.toolCalls,
            {
              id: toolData.toolCallId || generateId('tool'),
              name: toolData.toolName,
              displayName: toolData.toolDisplayName || toolData.toolName,
              input: toolData.toolInput || {},
              status: 'running',
              startTime: now,
            },
          ],
        }));
        break;

      case 'tool_progress':
        const progressData = event.data as any;
        updateMessage(messageId, msg => ({
          ...msg,
          toolCalls: msg.toolCalls.map(tc =>
            tc.id === progressData.toolCallId
              ? { ...tc, progress: progressData.progress }
              : tc
          ),
        }));
        break;

      case 'tool_result':
        const resultData = event.data as any;
        updateMessage(messageId, msg => ({
          ...msg,
          toolCalls: msg.toolCalls.map(tc =>
            tc.name === resultData.toolName
              ? {
                  ...tc,
                  output: resultData.output,
                  status: resultData.success ? 'completed' : 'error',
                  endTime: now,
                }
              : tc
          ),
        }));
        break;

      case 'tool_error':
        const errorData = event.data as any;
        updateMessage(messageId, msg => ({
          ...msg,
          toolCalls: msg.toolCalls.map(tc =>
            tc.name === errorData.toolName
              ? { ...tc, error: errorData.error, status: 'error', endTime: now }
              : tc
          ),
        }));
        break;

      case 'content_delta':
        updateMessage(messageId, msg => ({
          ...msg,
          content: msg.content + ((event.data as any).content || ''),
        }));
        break;

      case 'content_end':
        // 内容结束，但流可能还没结束
        break;

      case 'form_ready':
        // TODO: 处理表单就绪事件
        break;

      case 'stage_change':
        // TODO: 处理阶段变化事件
        break;

      case 'error':
        const errData = event.data as any;
        updateMessage(messageId, msg => ({
          ...msg,
          error: errData.message,
          isStreaming: false,
        }));
        setError(errData.message);
        onError?.(errData.message);
        break;

      case 'done':
        updateMessage(messageId, msg => {
          const completedMsg = { ...msg, isStreaming: false };
          onMessageComplete?.(completedMsg);
          return completedMsg;
        });
        setIsStreaming(false);
        break;
    }
  }, [updateMessage, onError, onMessageComplete]);

  // 发送消息
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    setError(null);
    setIsStreaming(true);

    // 添加用户消息
    const userMessageId = generateId('user');
    const userMessage: StreamingMessage = {
      id: userMessageId,
      role: 'user',
      content,
      toolCalls: [],
      isStreaming: false,
      timestamp: Date.now(),
    };

    // 添加助手消息（初始为空）
    const assistantMessageId = generateId('assistant');
    const assistantMessage: StreamingMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      toolCalls: [],
      isStreaming: true,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage, assistantMessage]);
    currentMessageIdRef.current = assistantMessageId;

    // 创建 AbortController
    abortControllerRef.current = new AbortController();

    try {
      // 构建请求
      const previousMessages = messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.content }));

      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          mode,
          context: { previousMessages },
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // 读取流
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const { parsed, remaining } = parseSSEEvents(buffer);
        buffer = remaining;

        for (const event of parsed) {
          handleStreamEvent(event, assistantMessageId);
        }
      }

    } catch (err: any) {
      if (err.name === 'AbortError') {
        // 用户主动取消 - 需要同时停止思考状态
        updateMessage(assistantMessageId, msg => ({
          ...msg,
          content: msg.content + '\n\n[已停止]',
          isStreaming: false,
          thinking: msg.thinking ? {
            ...msg.thinking,
            isComplete: true,
            isCollapsed: true,
          } : undefined,
        }));
      } else {
        const errorMessage = err.message || '发送消息失败';
        setError(errorMessage);
        onError?.(errorMessage);
        updateMessage(assistantMessageId, msg => ({
          ...msg,
          error: errorMessage,
          isStreaming: false,
        }));
      }
    } finally {
      setIsStreaming(false);
      currentMessageIdRef.current = null;
      abortControllerRef.current = null;
    }
  }, [messages, isStreaming, mode, handleStreamEvent, updateMessage, onError]);

  // 停止流式输出
  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  // 清空消息
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  // 切换思考块折叠状态
  const toggleThinking = useCallback((messageId: string) => {
    updateMessage(messageId, msg => ({
      ...msg,
      thinking: msg.thinking ? {
        ...msg.thinking,
        isCollapsed: !msg.thinking.isCollapsed,
      } : undefined,
    }));
  }, [updateMessage]);

  return {
    messages,
    isStreaming,
    error,
    sendMessage,
    stopStreaming,
    clearMessages,
    toggleThinking,
  };
}

export default useStreamingChat;
