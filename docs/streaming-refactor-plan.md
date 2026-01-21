# LLM 流式返回重构计划

## 1. 背景与目标

### 1.1 当前问题
- **阻塞式交互**：前端发送请求后等待 LLM 完全返回，用户体验差
- **黑盒处理**：用户看不到 AI 的思考过程和工具调用过程
- **长等待**：复杂任务可能需要数十秒，用户无反馈

### 1.2 目标效果
参考 ChatGPT、Claude、Manus 等主流应用：
- **实时流式输出**：文字逐字/逐句显示
- **思考过程可见**：显示 AI 的 Thinking/Reasoning 过程
- **工具调用透明**：显示正在调用什么工具、工具返回什么结果
- **可折叠思考**：思考完成后自动折叠，突出最终答案

---

## 2. 技术方案

### 2.1 传输协议选择

| 方案 | 优点 | 缺点 | 适用场景 |
|------|------|------|----------|
| **SSE (Server-Sent Events)** | 简单、HTTP 原生、自动重连 | 单向通信 | ✅ 推荐 |
| WebSocket | 双向通信、低延迟 | 需要额外维护连接状态 | 实时协作 |
| HTTP Chunked | 通用性强 | 无自动重连 | 兼容性需求 |

**选择：SSE（Server-Sent Events）**
- Next.js 原生支持
- 与现有架构兼容
- 浏览器自动重连
- 实现简单

### 2.2 流式事件协议

定义统一的事件类型：

```typescript
// 事件类型定义
type StreamEventType =
  | 'thinking_start'    // 开始思考
  | 'thinking_delta'    // 思考内容增量
  | 'thinking_end'      // 思考结束
  | 'tool_start'        // 开始调用工具
  | 'tool_result'       // 工具返回结果
  | 'tool_end'          // 工具调用结束
  | 'content_delta'     // 正文内容增量
  | 'form_ready'        // 动态表单准备好
  | 'stage_change'      // 阶段变化
  | 'error'             // 错误
  | 'done';             // 完成

// 事件数据结构
interface StreamEvent {
  type: StreamEventType;
  timestamp: number;
  data: {
    // thinking 相关
    thinkingId?: string;
    thinkingContent?: string;

    // tool 相关
    toolName?: string;
    toolInput?: Record<string, any>;
    toolOutput?: string;

    // content 相关
    content?: string;

    // form 相关
    form?: DynamicFormSchema;

    // stage 相关
    stage?: string;
    completeness?: number;

    // error 相关
    error?: string;
  };
}
```

### 2.3 SSE 消息格式

```
event: thinking_start
data: {"type":"thinking_start","timestamp":1705123456789,"data":{"thinkingId":"t1"}}

event: thinking_delta
data: {"type":"thinking_delta","timestamp":1705123456790,"data":{"thinkingId":"t1","thinkingContent":"让我分析一下用户的需求..."}}

event: tool_start
data: {"type":"tool_start","timestamp":1705123456800,"data":{"toolName":"search_codebase","toolInput":{"query":"auth"}}}

event: tool_result
data: {"type":"tool_result","timestamp":1705123456900,"data":{"toolName":"search_codebase","toolOutput":"Found 3 files..."}}

event: content_delta
data: {"type":"content_delta","timestamp":1705123457000,"data":{"content":"根据您的需求，我建议..."}}

event: done
data: {"type":"done","timestamp":1705123458000,"data":{}}
```

---

## 3. 架构设计

### 3.1 整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend                                 │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────────┐ │
│  │ EventSource │──│ StreamParser │──│ MessageRenderer         │ │
│  │ (SSE Client)│  │              │  │ - ThinkingBlock         │ │
│  └─────────────┘  └──────────────┘  │ - ToolCallBlock         │ │
│                                      │ - ContentBlock          │ │
│                                      │ - FormBlock             │ │
│                                      └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ SSE
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         Backend                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────────┐   │
│  │ SSE Handler │──│ StreamWriter │──│ LangGraph Workflow    │   │
│  │ (Next.js)   │  │              │  │ with Streaming Nodes  │   │
│  └─────────────┘  └──────────────┘  └───────────────────────┘   │
│                                              │                   │
│                                              ▼                   │
│                                      ┌───────────────────────┐   │
│                                      │ LLM Provider          │   │
│                                      │ (DeepSeek/OpenAI/etc) │   │
│                                      │ with streaming=true   │   │
│                                      └───────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 核心模块

#### 后端模块
1. **StreamingLLMHelper** - 流式 LLM 调用封装
2. **SSEWriter** - SSE 响应写入器
3. **StreamingWorkflow** - 支持流式输出的 LangGraph 工作流
4. **ToolExecutor** - 工具执行器（带事件发射）

#### 前端模块
1. **useStreamingChat** - 流式聊天 Hook
2. **StreamEventParser** - 事件解析器
3. **ThinkingBlock** - 可折叠思考块组件
4. **ToolCallBlock** - 工具调用展示组件
5. **StreamingMessage** - 流式消息渲染组件

---

## 4. 详细设计

### 4.1 后端：流式 LLM Helper

```typescript
// src/lib/llm/streaming.ts

import { ChatOpenAI } from '@langchain/openai';
import { AIMessageChunk } from '@langchain/core/messages';

export interface StreamCallbacks {
  onThinkingStart?: (id: string) => void;
  onThinkingDelta?: (id: string, content: string) => void;
  onThinkingEnd?: (id: string) => void;
  onContentDelta?: (content: string) => void;
  onToolStart?: (name: string, input: any) => void;
  onToolEnd?: (name: string, output: string) => void;
  onError?: (error: Error) => void;
  onDone?: () => void;
}

export async function streamLLM(
  systemPrompt: string,
  userMessage: string,
  callbacks: StreamCallbacks,
  options?: {
    tools?: any[];
    conversationHistory?: Message[];
  }
) {
  const llm = createLLM({ streaming: true });

  const messages = buildMessages(systemPrompt, userMessage, options?.conversationHistory);

  // 开始思考
  const thinkingId = generateId();
  callbacks.onThinkingStart?.(thinkingId);

  try {
    const stream = await llm.stream(messages, {
      tools: options?.tools,
    });

    let isInThinking = true;
    let buffer = '';

    for await (const chunk of stream) {
      const content = chunk.content?.toString() || '';

      // 检测思考结束标记（根据模型输出格式）
      if (isInThinking && detectThinkingEnd(buffer + content)) {
        callbacks.onThinkingEnd?.(thinkingId);
        isInThinking = false;
      }

      if (isInThinking) {
        callbacks.onThinkingDelta?.(thinkingId, content);
      } else {
        callbacks.onContentDelta?.(content);
      }

      buffer += content;

      // 处理工具调用
      if (chunk.tool_calls?.length) {
        for (const toolCall of chunk.tool_calls) {
          callbacks.onToolStart?.(toolCall.name, toolCall.args);
          const result = await executeTool(toolCall);
          callbacks.onToolEnd?.(toolCall.name, result);
        }
      }
    }

    callbacks.onDone?.();
  } catch (error) {
    callbacks.onError?.(error as Error);
  }
}
```

### 4.2 后端：SSE API Route

```typescript
// src/app/api/chat/stream/route.ts

import { NextRequest } from 'next/server';
import { streamLLM } from '@/lib/llm/streaming';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { message, sessionId } = body;

  // 创建 SSE 响应
  const encoder = new TextEncoder();
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  // SSE 写入辅助函数
  const sendEvent = async (type: string, data: any) => {
    const event = `event: ${type}\ndata: ${JSON.stringify({
      type,
      timestamp: Date.now(),
      data
    })}\n\n`;
    await writer.write(encoder.encode(event));
  };

  // 启动异步处理
  (async () => {
    try {
      await streamLLM(
        SYSTEM_PROMPT,
        message,
        {
          onThinkingStart: (id) => sendEvent('thinking_start', { thinkingId: id }),
          onThinkingDelta: (id, content) => sendEvent('thinking_delta', { thinkingId: id, thinkingContent: content }),
          onThinkingEnd: (id) => sendEvent('thinking_end', { thinkingId: id }),
          onContentDelta: (content) => sendEvent('content_delta', { content }),
          onToolStart: (name, input) => sendEvent('tool_start', { toolName: name, toolInput: input }),
          onToolEnd: (name, output) => sendEvent('tool_result', { toolName: name, toolOutput: output }),
          onDone: () => sendEvent('done', {}),
          onError: (error) => sendEvent('error', { error: error.message }),
        },
        { sessionId }
      );
    } catch (error) {
      await sendEvent('error', { error: (error as Error).message });
    } finally {
      await writer.close();
    }
  })();

  return new Response(stream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

### 4.3 前端：流式聊天 Hook

```typescript
// src/hooks/useStreamingChat.ts

import { useState, useCallback, useRef } from 'react';

interface ThinkingBlock {
  id: string;
  content: string;
  isComplete: boolean;
  isCollapsed: boolean;
}

interface ToolCall {
  name: string;
  input: any;
  output?: string;
  status: 'running' | 'completed' | 'error';
}

interface StreamingMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  thinking?: ThinkingBlock;
  toolCalls?: ToolCall[];
  isStreaming: boolean;
}

export function useStreamingChat() {
  const [messages, setMessages] = useState<StreamingMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  const sendMessage = useCallback(async (content: string) => {
    // 添加用户消息
    const userMessage: StreamingMessage = {
      id: generateId(),
      role: 'user',
      content,
      isStreaming: false,
    };

    // 添加空的助手消息
    const assistantMessage: StreamingMessage = {
      id: generateId(),
      role: 'assistant',
      content: '',
      thinking: undefined,
      toolCalls: [],
      isStreaming: true,
    };

    setMessages(prev => [...prev, userMessage, assistantMessage]);
    setIsStreaming(true);

    // 使用 fetch + ReadableStream 处理 SSE
    const response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: content }),
    });

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const events = parseSSEEvents(buffer);
      buffer = events.remaining;

      for (const event of events.parsed) {
        handleStreamEvent(event, assistantMessage.id);
      }
    }

    setIsStreaming(false);
  }, []);

  const handleStreamEvent = useCallback((event: StreamEvent, messageId: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id !== messageId) return msg;

      switch (event.type) {
        case 'thinking_start':
          return {
            ...msg,
            thinking: {
              id: event.data.thinkingId!,
              content: '',
              isComplete: false,
              isCollapsed: false,
            },
          };

        case 'thinking_delta':
          return {
            ...msg,
            thinking: msg.thinking ? {
              ...msg.thinking,
              content: msg.thinking.content + event.data.thinkingContent,
            } : undefined,
          };

        case 'thinking_end':
          return {
            ...msg,
            thinking: msg.thinking ? {
              ...msg.thinking,
              isComplete: true,
              isCollapsed: true, // 自动折叠
            } : undefined,
          };

        case 'tool_start':
          return {
            ...msg,
            toolCalls: [
              ...(msg.toolCalls || []),
              {
                name: event.data.toolName!,
                input: event.data.toolInput,
                status: 'running',
              },
            ],
          };

        case 'tool_result':
          return {
            ...msg,
            toolCalls: msg.toolCalls?.map(tc =>
              tc.name === event.data.toolName
                ? { ...tc, output: event.data.toolOutput, status: 'completed' }
                : tc
            ),
          };

        case 'content_delta':
          return {
            ...msg,
            content: msg.content + event.data.content,
          };

        case 'done':
          return {
            ...msg,
            isStreaming: false,
          };

        default:
          return msg;
      }
    }));
  }, []);

  return {
    messages,
    isStreaming,
    sendMessage,
  };
}
```

### 4.4 前端：消息渲染组件

```typescript
// src/components/StreamingMessage.tsx

interface StreamingMessageProps {
  message: StreamingMessage;
}

export function StreamingMessage({ message }: StreamingMessageProps) {
  return (
    <div className="message">
      {/* 思考块 */}
      {message.thinking && (
        <ThinkingBlock
          thinking={message.thinking}
          onToggle={() => toggleThinking(message.id)}
        />
      )}

      {/* 工具调用 */}
      {message.toolCalls?.map((tool, i) => (
        <ToolCallBlock key={i} toolCall={tool} />
      ))}

      {/* 正文内容 */}
      <div className="content">
        <Markdown>{message.content}</Markdown>
        {message.isStreaming && <Cursor />}
      </div>
    </div>
  );
}

// 可折叠思考块
function ThinkingBlock({ thinking, onToggle }) {
  return (
    <div className={`thinking-block ${thinking.isCollapsed ? 'collapsed' : ''}`}>
      <button onClick={onToggle} className="thinking-header">
        <ChevronIcon className={thinking.isCollapsed ? 'rotate-0' : 'rotate-90'} />
        <span>思考过程</span>
        {!thinking.isComplete && <Spinner size="sm" />}
      </button>

      {!thinking.isCollapsed && (
        <div className="thinking-content">
          <Markdown>{thinking.content}</Markdown>
        </div>
      )}
    </div>
  );
}

// 工具调用块
function ToolCallBlock({ toolCall }) {
  return (
    <div className="tool-call-block">
      <div className="tool-header">
        <ToolIcon name={toolCall.name} />
        <span>{getToolDisplayName(toolCall.name)}</span>
        {toolCall.status === 'running' && <Spinner size="sm" />}
        {toolCall.status === 'completed' && <CheckIcon />}
      </div>

      {toolCall.status === 'completed' && toolCall.output && (
        <div className="tool-output">
          <code>{toolCall.output}</code>
        </div>
      )}
    </div>
  );
}
```

---

## 5. 实施计划

### Phase 1: 基础流式能力（2-3天）
1. ✅ 创建 `StreamingLLMHelper` 流式 LLM 调用封装
2. ✅ 实现 SSE API Route `/api/chat/stream`
3. ✅ 定义事件协议和类型
4. ✅ 基础流式文本输出

### Phase 2: 思考过程展示（1-2天）
1. ✅ 检测和解析 LLM 思考标记
2. ✅ 实现 `ThinkingBlock` 组件
3. ✅ 思考完成后自动折叠
4. ✅ 支持手动展开/折叠

### Phase 3: 工具调用可视化（2-3天）
1. ✅ 工具调用事件发射
2. ✅ 实现 `ToolCallBlock` 组件
3. ✅ 工具执行状态展示（loading/success/error）
4. ✅ 工具输入/输出展示

### Phase 4: 前端 Hook 与组件（2天）
1. ✅ 实现 `useStreamingChat` Hook
2. ✅ SSE 事件解析和状态管理
3. ✅ `StreamingMessage` 组件
4. ✅ 打字机光标效果

### Phase 5: 集成与优化（2天）
1. ✅ 集成到现有 HomePage
2. ✅ 错误处理和重试机制
3. ✅ 性能优化（防抖、虚拟滚动）
4. ✅ 断线重连

---

## 6. 兼容性考虑

### 6.1 LLM Provider 兼容
不同 LLM 提供商的流式格式可能不同：

| Provider | 思考标记 | 工具调用 |
|----------|----------|----------|
| DeepSeek | `<think>...</think>` | function_call |
| OpenAI | 无显式思考 | tool_calls |
| Claude | `<thinking>...</thinking>` | tool_use |

需要实现适配层来统一处理。

### 6.2 降级方案
如果 SSE 不可用（如某些代理环境），降级为：
1. 长轮询（Long Polling）
2. 普通 HTTP 请求 + 进度指示器

---

## 7. 预期效果

### 用户体验提升
1. **响应时间感知**：从"等待10秒"变为"立即开始看到输出"
2. **透明度**：用户能看到 AI 在做什么，建立信任
3. **可控性**：可以随时停止生成
4. **信息密度**：思考过程可选择性查看

### 技术指标
- 首字节时间（TTFB）：< 500ms
- 流式响应延迟：< 100ms per chunk
- 内存占用：稳定，无泄漏

---

## 8. 风险与应对

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| SSE 连接断开 | 消息丢失 | 自动重连 + 消息 ID 去重 |
| LLM 响应超时 | 用户等待 | 心跳检测 + 超时提示 |
| 大量并发连接 | 服务器压力 | 连接池限制 + 队列 |
| 解析错误 | 显示异常 | 错误边界 + 降级显示 |
