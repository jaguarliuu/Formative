'use client';

import React, { useRef, useEffect } from 'react';
import { ThinkingBlock, ToolCallBlock, Cursor } from './StreamingBlocks';
import type { StreamingMessage as StreamingMessageType } from '@/types/streaming';

// ============================================
// Icons
// ============================================

const UserIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const BotIcon = () => (
  <span className="text-white text-sm font-semibold">F</span>
);

// ============================================
// Simple Markdown Renderer
// ============================================

interface MarkdownProps {
  children: string;
}

const Markdown: React.FC<MarkdownProps> = ({ children }) => {
  // 简单的 Markdown 渲染
  // 支持：**粗体**、*斜体*、`代码`、```代码块```、- 列表、# 标题

  const renderMarkdown = (text: string): React.ReactNode[] => {
    const lines = text.split('\n');
    const result: React.ReactNode[] = [];
    let inCodeBlock = false;
    let codeBlockContent: string[] = [];
    let codeBlockLang = '';

    lines.forEach((line, lineIndex) => {
      // 代码块
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          // 结束代码块
          result.push(
            <pre key={`code-${lineIndex}`} className="bg-gray-100 rounded-lg p-3 my-2 overflow-x-auto text-sm">
              <code>{codeBlockContent.join('\n')}</code>
            </pre>
          );
          codeBlockContent = [];
          inCodeBlock = false;
        } else {
          // 开始代码块
          codeBlockLang = line.slice(3).trim();
          inCodeBlock = true;
        }
        return;
      }

      if (inCodeBlock) {
        codeBlockContent.push(line);
        return;
      }

      // 标题
      if (line.startsWith('### ')) {
        result.push(
          <h3 key={lineIndex} className="text-base font-semibold mt-4 mb-2">
            {line.slice(4)}
          </h3>
        );
        return;
      }
      if (line.startsWith('## ')) {
        result.push(
          <h2 key={lineIndex} className="text-lg font-semibold mt-4 mb-2">
            {line.slice(3)}
          </h2>
        );
        return;
      }
      if (line.startsWith('# ')) {
        result.push(
          <h1 key={lineIndex} className="text-xl font-bold mt-4 mb-2">
            {line.slice(2)}
          </h1>
        );
        return;
      }

      // 列表项
      if (line.startsWith('- ') || line.startsWith('* ')) {
        result.push(
          <li key={lineIndex} className="ml-4 list-disc">
            {renderInlineMarkdown(line.slice(2))}
          </li>
        );
        return;
      }

      // 数字列表
      const numberedMatch = line.match(/^(\d+)\.\s/);
      if (numberedMatch) {
        result.push(
          <li key={lineIndex} className="ml-4 list-decimal">
            {renderInlineMarkdown(line.slice(numberedMatch[0].length))}
          </li>
        );
        return;
      }

      // 空行
      if (line.trim() === '') {
        result.push(<br key={lineIndex} />);
        return;
      }

      // 普通段落
      result.push(
        <p key={lineIndex} className="my-1">
          {renderInlineMarkdown(line)}
        </p>
      );
    });

    return result;
  };

  const renderInlineMarkdown = (text: string): React.ReactNode => {
    // 处理行内格式
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let key = 0;

    while (remaining.length > 0) {
      // 代码 `code`
      const codeMatch = remaining.match(/`([^`]+)`/);
      if (codeMatch && codeMatch.index !== undefined) {
        if (codeMatch.index > 0) {
          parts.push(processEmphasis(remaining.slice(0, codeMatch.index), key++));
        }
        parts.push(
          <code key={key++} className="bg-gray-100 px-1.5 py-0.5 rounded text-sm font-mono">
            {codeMatch[1]}
          </code>
        );
        remaining = remaining.slice(codeMatch.index + codeMatch[0].length);
        continue;
      }

      // 没有更多匹配，处理剩余文本
      parts.push(processEmphasis(remaining, key++));
      break;
    }

    return parts;
  };

  const processEmphasis = (text: string, baseKey: number): React.ReactNode => {
    // 处理 **粗体** 和 *斜体*
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let key = 0;

    while (remaining.length > 0) {
      // 粗体 **text**
      const boldMatch = remaining.match(/\*\*([^*]+)\*\*/);
      if (boldMatch && boldMatch.index !== undefined) {
        if (boldMatch.index > 0) {
          parts.push(<span key={`${baseKey}-${key++}`}>{remaining.slice(0, boldMatch.index)}</span>);
        }
        parts.push(
          <strong key={`${baseKey}-${key++}`} className="font-semibold">
            {boldMatch[1]}
          </strong>
        );
        remaining = remaining.slice(boldMatch.index + boldMatch[0].length);
        continue;
      }

      // 斜体 *text*
      const italicMatch = remaining.match(/\*([^*]+)\*/);
      if (italicMatch && italicMatch.index !== undefined) {
        if (italicMatch.index > 0) {
          parts.push(<span key={`${baseKey}-${key++}`}>{remaining.slice(0, italicMatch.index)}</span>);
        }
        parts.push(
          <em key={`${baseKey}-${key++}`} className="italic">
            {italicMatch[1]}
          </em>
        );
        remaining = remaining.slice(italicMatch.index + italicMatch[0].length);
        continue;
      }

      // 没有更多匹配
      parts.push(<span key={`${baseKey}-${key++}`}>{remaining}</span>);
      break;
    }

    return parts.length === 1 ? parts[0] : parts;
  };

  return <div className="markdown-content">{renderMarkdown(children)}</div>;
};

// ============================================
// StreamingMessage Component
// ============================================

interface StreamingMessageProps {
  message: StreamingMessageType;
  onToggleThinking?: () => void;
}

export const StreamingMessage: React.FC<StreamingMessageProps> = ({
  message,
  onToggleThinking,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);

  // 自动滚动到底部（仅在流式输出时）
  useEffect(() => {
    if (message.isStreaming && contentRef.current) {
      contentRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [message.content, message.isStreaming]);

  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 py-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div className={`
        w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0
        ${isUser
          ? 'bg-gray-200 text-gray-600'
          : 'bg-gradient-to-br from-orange-400 to-orange-500'
        }
      `}>
        {isUser ? <UserIcon /> : <BotIcon />}
      </div>

      {/* Content */}
      <div className={`flex-1 min-w-0 ${isUser ? 'text-right' : ''}`}>
        {/* User message - simple bubble */}
        {isUser && (
          <div className="inline-block bg-gray-100 rounded-2xl rounded-tr-md px-4 py-2 max-w-[80%]">
            <p className="text-gray-800 text-[15px]">{message.content}</p>
          </div>
        )}

        {/* Assistant message - with thinking and tools */}
        {!isUser && (
          <div ref={contentRef} className="space-y-3">
            {/* Thinking Block */}
            {message.thinking && (
              <ThinkingBlock
                thinking={message.thinking}
                onToggle={onToggleThinking}
              />
            )}

            {/* Tool Calls */}
            {message.toolCalls.length > 0 && (
              <div className="space-y-2">
                {message.toolCalls.map((toolCall) => (
                  <ToolCallBlock key={toolCall.id} toolCall={toolCall} />
                ))}
              </div>
            )}

            {/* Main Content */}
            {(message.content || message.isStreaming) && (
              <div className="text-gray-800 text-[15px] leading-relaxed">
                <Markdown>{message.content}</Markdown>
                {message.isStreaming && !message.thinking?.isComplete === false && (
                  <Cursor />
                )}
              </div>
            )}

            {/* Error */}
            {message.error && (
              <div className="flex items-center gap-2 text-red-500 text-sm mt-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{message.error}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================
// MessageList Component
// ============================================

interface MessageListProps {
  messages: StreamingMessageType[];
  onToggleThinking: (messageId: string) => void;
}

export const MessageList: React.FC<MessageListProps> = ({
  messages,
  onToggleThinking,
}) => {
  const listRef = useRef<HTMLDivElement>(null);

  // 新消息时滚动到底部
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  if (messages.length === 0) {
    return null;
  }

  return (
    <div
      ref={listRef}
      className="flex-1 overflow-y-auto px-4"
    >
      <div className="max-w-3xl mx-auto divide-y divide-gray-100">
        {messages.map((message) => (
          <StreamingMessage
            key={message.id}
            message={message}
            onToggleThinking={() => onToggleThinking(message.id)}
          />
        ))}
      </div>
    </div>
  );
};

export default StreamingMessage;
