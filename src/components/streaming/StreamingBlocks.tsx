'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { ThinkingBlock as ThinkingBlockType, ToolCallBlock as ToolCallBlockType } from '@/types/streaming';

// ============================================
// Icons
// ============================================

const ChevronRightIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const BrainIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a4 4 0 0 1 4 4v1a4 4 0 0 1 2 3.5 4 4 0 0 1-2 3.5v1a4 4 0 0 1-4 4 4 4 0 0 1-4-4v-1a4 4 0 0 1-2-3.5 4 4 0 0 1 2-3.5V6a4 4 0 0 1 4-4z" />
    <path d="M12 2v4M12 14v4M8 10h8" />
  </svg>
);

const SpinnerIcon = () => (
  <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const AlertIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const ToolIcon = ({ name }: { name: string }) => {
  // 根据工具名返回对应图标
  switch (name) {
    case 'search_codebase':
    case 'web_search':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
      );
    case 'read_file':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      );
    case 'write_file':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      );
    case 'execute_command':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <polyline points="4 17 10 11 4 5" />
          <line x1="12" y1="19" x2="20" y2="19" />
        </svg>
      );
    case 'github_api':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
        </svg>
      );
    default:
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
  }
};

// ============================================
// ThinkingBlock Component
// ============================================

interface ThinkingBlockProps {
  thinking: ThinkingBlockType;
  onToggle?: () => void;
}

export const ThinkingBlock: React.FC<ThinkingBlockProps> = ({ thinking, onToggle }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [displayContent, setDisplayContent] = useState('');

  // 内容逐步显示效果（打字机效果仅在流式过程中）
  useEffect(() => {
    setDisplayContent(thinking.content);
  }, [thinking.content]);

  // 自动滚动到底部
  useEffect(() => {
    if (contentRef.current && !thinking.isCollapsed && !thinking.isComplete) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [displayContent, thinking.isCollapsed, thinking.isComplete]);

  const duration = thinking.endTime && thinking.startTime
    ? ((thinking.endTime - thinking.startTime) / 1000).toFixed(1)
    : null;

  return (
    <div className={`
      mb-4 rounded-xl border transition-all duration-300
      ${thinking.isComplete
        ? 'border-gray-100 bg-gray-50/50'
        : 'border-blue-100 bg-blue-50/30'
      }
    `}>
      {/* Header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-gray-50/50 transition-colors rounded-t-xl"
      >
        <span className={`transition-transform duration-200 ${thinking.isCollapsed ? '' : 'rotate-90'}`}>
          <ChevronRightIcon />
        </span>
        <span className={`${thinking.isComplete ? 'text-gray-500' : 'text-blue-600'}`}>
          <BrainIcon />
        </span>
        <span className={`text-sm font-medium ${thinking.isComplete ? 'text-gray-600' : 'text-blue-700'}`}>
          思考过程
        </span>
        {!thinking.isComplete && (
          <span className="text-blue-500">
            <SpinnerIcon />
          </span>
        )}
        {thinking.isComplete && duration && (
          <span className="ml-auto text-xs text-gray-400">
            {duration}s
          </span>
        )}
      </button>

      {/* Content */}
      {!thinking.isCollapsed && (
        <div
          ref={contentRef}
          className={`
            px-4 pb-4 overflow-hidden transition-all duration-300
            ${thinking.isComplete ? 'max-h-[200px]' : 'max-h-[400px]'}
            overflow-y-auto
          `}
        >
          <div className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
            {displayContent}
            {!thinking.isComplete && (
              <span className="inline-block w-2 h-4 bg-blue-400 animate-pulse ml-0.5" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================
// ToolCallBlock Component
// ============================================

interface ToolCallBlockProps {
  toolCall: ToolCallBlockType;
  defaultExpanded?: boolean;
}

export const ToolCallBlock: React.FC<ToolCallBlockProps> = ({
  toolCall,
  defaultExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const duration = toolCall.endTime && toolCall.startTime
    ? ((toolCall.endTime - toolCall.startTime) / 1000).toFixed(1)
    : null;

  const statusColors = {
    pending: 'text-gray-400 bg-gray-50 border-gray-200',
    running: 'text-blue-600 bg-blue-50 border-blue-200',
    completed: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    error: 'text-red-600 bg-red-50 border-red-200',
  };

  const StatusIcon = () => {
    switch (toolCall.status) {
      case 'pending':
        return <span className="text-gray-400">...</span>;
      case 'running':
        return <SpinnerIcon />;
      case 'completed':
        return <CheckIcon />;
      case 'error':
        return <AlertIcon />;
      default:
        return null;
    }
  };

  return (
    <div className={`
      mb-3 rounded-lg border transition-all duration-200
      ${statusColors[toolCall.status]}
    `}>
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-2 px-3 py-2 text-left hover:opacity-80 transition-opacity"
      >
        <span className={`transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}>
          <ChevronRightIcon />
        </span>
        <span className="opacity-70">
          <ToolIcon name={toolCall.name} />
        </span>
        <span className="text-sm font-medium flex-1 truncate">
          {toolCall.displayName}
        </span>
        <StatusIcon />
        {duration && toolCall.status === 'completed' && (
          <span className="text-xs opacity-60 ml-2">
            {duration}s
          </span>
        )}
      </button>

      {/* Progress Bar */}
      {toolCall.status === 'running' && toolCall.progress !== undefined && (
        <div className="px-3 pb-2">
          <div className="h-1 bg-blue-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${toolCall.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-3 pb-3 space-y-2 border-t border-current/10 mt-1 pt-2">
          {/* Input */}
          {toolCall.input && Object.keys(toolCall.input).length > 0 && (
            <div>
              <p className="text-xs opacity-60 mb-1">输入</p>
              <pre className="text-xs bg-white/50 rounded p-2 overflow-x-auto">
                {JSON.stringify(toolCall.input, null, 2)}
              </pre>
            </div>
          )}

          {/* Output */}
          {toolCall.output && (
            <div>
              <p className="text-xs opacity-60 mb-1">输出</p>
              <pre className="text-xs bg-white/50 rounded p-2 overflow-x-auto max-h-[200px]">
                {toolCall.output}
              </pre>
            </div>
          )}

          {/* Error */}
          {toolCall.error && (
            <div>
              <p className="text-xs opacity-60 mb-1">错误</p>
              <pre className="text-xs bg-red-100 text-red-700 rounded p-2 overflow-x-auto">
                {toolCall.error}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================
// Cursor Component (打字机光标)
// ============================================

export const Cursor: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-block w-0.5 h-5 bg-gray-800 animate-blink ml-0.5 align-middle ${className}`} />
);

// 添加 CSS 动画
const style = `
@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}
.animate-blink {
  animation: blink 1s infinite;
}
`;

// 注入样式
if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = style;
  document.head.appendChild(styleEl);
}

export default { ThinkingBlock, ToolCallBlock, Cursor };
