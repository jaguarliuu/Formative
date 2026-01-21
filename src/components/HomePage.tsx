'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { DynamicForm } from './DynamicForm';
import { MessageList } from './streaming';
import { useStreamingChat } from '@/hooks/useStreamingChat';
import type { DynamicFormSchema, IntentRecognitionResponse, FormFieldValue } from '@/types/form';

// ============================================
// Icons (SVG components) - 精简优雅的图标
// ============================================

const EditIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
);

const LibraryIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
  </svg>
);

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const FilterIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="6" x2="16" y2="6" />
    <line x1="8" y1="12" x2="20" y2="12" />
    <line x1="4" y1="18" x2="12" y2="18" />
  </svg>
);

const SettingsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13" />
    <path d="M22 2L15 22L11 13L2 9L22 2Z" />
  </svg>
);

const ArrowUpIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
);

const AttachIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
  </svg>
);

const HistoryIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

// ============================================
// Quick Action Icons - 更精致的设计
// ============================================

const DocumentIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);

const GlobeIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </svg>
);

const AppIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
    <line x1="9" y1="21" x2="9" y2="9" />
  </svg>
);

const SparkleIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3L13.5 8.5L19 10L13.5 11.5L12 17L10.5 11.5L5 10L10.5 8.5L12 3Z" />
    <path d="M19 15L19.5 17L21.5 17.5L19.5 18L19 20L18.5 18L16.5 17.5L18.5 17L19 15Z" />
  </svg>
);

const MoreIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
    <circle cx="5" cy="12" r="1" />
  </svg>
);

// ============================================
// Tool Icons
// ============================================

const GitHubIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
  </svg>
);

const CNBIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

// ============================================
// Sidebar Component
// ============================================

function Sidebar({ isCollapsed, onToggle }: { isCollapsed: boolean; onToggle: () => void }) {
  const sampleTasks = [
    { id: '1', title: '项目时间追踪工具需求分析', status: 'completed' },
    { id: '2', title: 'AI 写作助手技术方案', status: 'completed' },
    { id: '3', title: '电商小程序架构设计', status: 'running' },
  ];

  return (
    <aside
      className={`
        h-screen bg-[#fafafa] border-r border-gray-100
        flex flex-col transition-all duration-300 ease-out
        ${isCollapsed ? 'w-[60px]' : 'w-[240px]'}
        relative
      `}
    >
      {/* Logo & Toggle */}
      <div className="flex items-center h-14 px-3 border-b border-gray-100">
        <div className={`flex items-center gap-2.5 flex-1 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center shadow-sm">
            <span className="text-white font-semibold text-sm">F</span>
          </div>
          {!isCollapsed && (
            <span className="font-semibold text-gray-800 text-[15px]">Formative</span>
          )}
        </div>
        <button
          onClick={onToggle}
          className={`
            w-7 h-7 rounded-lg flex items-center justify-center
            text-gray-400 hover:text-gray-600 hover:bg-gray-100
            transition-all duration-200
            ${isCollapsed ? 'absolute -right-3.5 top-3.5 bg-white border border-gray-200 shadow-sm' : ''}
          `}
        >
          {isCollapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {/* New Task */}
        <button
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
            text-gray-600 hover:text-gray-900 hover:bg-gray-100
            transition-all duration-200 group
            ${isCollapsed ? 'justify-center px-0' : ''}
          `}
        >
          <span className="text-gray-500 group-hover:text-orange-500 transition-colors">
            <EditIcon />
          </span>
          {!isCollapsed && <span className="text-[14px] font-medium">新建任务</span>}
        </button>

        {/* Search */}
        <button
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
            text-gray-600 hover:text-gray-900 hover:bg-gray-100
            transition-all duration-200
            ${isCollapsed ? 'justify-center px-0' : ''}
          `}
        >
          <SearchIcon />
          {!isCollapsed && <span className="text-[14px] font-medium">搜索</span>}
        </button>

        {/* Library */}
        <button
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
            text-gray-600 hover:text-gray-900 hover:bg-gray-100
            transition-all duration-200
            ${isCollapsed ? 'justify-center px-0' : ''}
          `}
        >
          <LibraryIcon />
          {!isCollapsed && <span className="text-[14px] font-medium">资源库</span>}
        </button>

        {/* History */}
        <button
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
            text-gray-600 hover:text-gray-900 hover:bg-gray-100
            transition-all duration-200
            ${isCollapsed ? 'justify-center px-0' : ''}
          `}
        >
          <HistoryIcon />
          {!isCollapsed && <span className="text-[14px] font-medium">历史记录</span>}
        </button>

        {/* Projects Section */}
        {!isCollapsed && (
          <>
            <div className="pt-5 pb-2">
              <div className="flex items-center justify-between px-3">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">项目</span>
                <button className="w-5 h-5 rounded flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                  <PlusIcon />
                </button>
              </div>
            </div>
            <button className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-all">
              <span className="w-5 h-5 rounded-md bg-blue-50 text-blue-500 flex items-center justify-center text-xs">📁</span>
              <span className="text-[13px]">默认项目</span>
            </button>
          </>
        )}

        {/* Tasks Section */}
        {!isCollapsed && (
          <>
            <div className="pt-5 pb-2">
              <div className="flex items-center justify-between px-3">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">最近任务</span>
                <button className="w-5 h-5 rounded flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
                  <FilterIcon />
                </button>
              </div>
            </div>
            <div className="space-y-0.5">
              {sampleTasks.map((task) => (
                <button
                  key={task.id}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-gray-100 transition-all group"
                >
                  <span
                    className={`
                      w-1.5 h-1.5 rounded-full flex-shrink-0
                      ${task.status === 'running' ? 'bg-orange-400' : 'bg-emerald-400'}
                    `}
                  />
                  <span className="text-[13px] text-gray-600 group-hover:text-gray-900 truncate flex-1">
                    {task.title}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </nav>

      {/* Bottom Actions */}
      <div className={`px-2 py-3 border-t border-gray-100 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
        <button
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl
            text-gray-600 hover:text-gray-900 hover:bg-gray-100
            transition-all duration-200
            ${isCollapsed ? 'justify-center px-0' : ''}
          `}
        >
          <SettingsIcon />
          {!isCollapsed && <span className="text-[14px] font-medium">设置</span>}
        </button>
      </div>
    </aside>
  );
}

// ============================================
// Main Content Component
// ============================================

type ViewState = 'initial' | 'loading' | 'form' | 'processing' | 'chat';

// 停止图标
const StopIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

// 意图识别结果类型
interface IntentResult {
  isVibeCoding: boolean;
  category?: string;
  projectSummary?: string;
  message: string;
}

function MainContent() {
  const [inputValue, setInputValue] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [viewState, setViewState] = useState<ViewState>('initial');
  const [formSchema, setFormSchema] = useState<DynamicFormSchema | null>(null);
  const [intentMessage, setIntentMessage] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [intentResult, setIntentResult] = useState<IntentResult | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 流式聊天 Hook
  const {
    messages,
    isStreaming,
    sendMessage,
    stopStreaming,
    toggleThinking,
    clearMessages,
  } = useStreamingChat({
    mode: 'agent',
    onError: (err) => setError(err),
  });

  const quickActions = [
    { id: 'prd', icon: <DocumentIcon />, label: '需求分析', color: 'from-blue-50 to-indigo-50', iconColor: 'text-blue-500' },
    { id: 'website', icon: <GlobeIcon />, label: '创建网站', color: 'from-emerald-50 to-teal-50', iconColor: 'text-emerald-500' },
    { id: 'app', icon: <AppIcon />, label: '开发应用', color: 'from-violet-50 to-purple-50', iconColor: 'text-violet-500' },
    { id: 'design', icon: <SparkleIcon />, label: '设计', color: 'from-amber-50 to-orange-50', iconColor: 'text-amber-500' },
    { id: 'more', icon: <MoreIcon />, label: '更多', color: 'from-gray-50 to-slate-50', iconColor: 'text-gray-400' },
  ];

  // 自动调整输入框高度
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 200) + 'px';
    }
  }, [inputValue]);

  // 处理发送消息（流式）- 仅在意图识别通过后调用
  const handleSendMessage = useCallback(async (messageToSend: string) => {
    if (!messageToSend.trim() || isStreaming) return;

    setError('');
    setViewState('chat');
    setIntentResult(null);

    await sendMessage(messageToSend);
  }, [isStreaming, sendMessage]);

  // 聊天视图中发送消息（直接发送，不需要意图识别）
  const handleChatSend = useCallback(async () => {
    if (!inputValue.trim() || isStreaming) return;
    const messageToSend = inputValue;
    setInputValue('');
    await sendMessage(messageToSend);
  }, [inputValue, isStreaming, sendMessage]);

  // 处理意图识别
  const handleIntentRecognition = useCallback(async () => {
    if (!inputValue.trim() || isRecognizing) return;

    setError('');
    setIsRecognizing(true);
    setIntentResult(null);

    const userInput = inputValue;

    try {
      // 调用意图识别 API
      const response = await fetch('/api/intent-recognition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userInput }),
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.error || '意图识别失败');
        setIsRecognizing(false);
        return;
      }

      // 保存意图识别结果
      setIntentResult({
        isVibeCoding: result.isVibeCoding,
        category: result.category,
        projectSummary: result.projectSummary,
        message: result.message,
      });

      if (result.isVibeCoding) {
        // VibeCoding 场景，进入聊天模式
        setInputValue('');
        await handleSendMessage(userInput);
      } else {
        // 非 VibeCoding 场景，显示拒绝消息（保持在初始界面）
        setIntentMessage(result.message);
      }

    } catch (err: any) {
      setError(err.message || '意图识别失败，请重试');
    } finally {
      setIsRecognizing(false);
    }
  }, [inputValue, isRecognizing, handleSendMessage]);

  // 处理快捷操作点击
  const handleQuickAction = useCallback((actionId: string) => {
    const actionTexts: Record<string, string> = {
      prd: '我想做一个产品的需求分析',
      website: '我想创建一个网站',
      app: '我想开发一个应用程序',
      design: '我想进行产品设计',
    };

    if (actionTexts[actionId]) {
      setInputValue(actionTexts[actionId]);
      inputRef.current?.focus();
    }
  }, []);

  // 处理表单提交
  const handleFormSubmit = useCallback((values: Record<string, FormFieldValue>) => {
    console.log('Form submitted:', values);
    // TODO: 处理表单提交，进入下一阶段
    setViewState('processing');
    setIntentMessage('正在分析您的需求...');
  }, []);

  // 处理表单取消
  const handleFormCancel = useCallback(() => {
    setFormSchema(null);
    setViewState('initial');
    setIsInputFocused(false);
  }, []);

  // 返回初始状态
  const handleBackToInitial = useCallback(() => {
    clearMessages();
    setViewState('initial');
    setInputValue('');
    setError('');
    setIntentMessage('');
    setIntentResult(null);
  }, [clearMessages]);

  // 处理键盘提交（初始视图 - 需要意图识别）
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isRecognizing) {
      e.preventDefault();
      handleIntentRecognition();
    }
  }, [handleIntentRecognition, isRecognizing]);

  // 处理键盘提交（聊天视图 - 直接发送）
  const handleChatKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isStreaming) {
      e.preventDefault();
      handleChatSend();
    }
  }, [handleChatSend, isStreaming]);

  return (
    <main className="flex-1 flex flex-col h-screen bg-white relative overflow-hidden">
      {/* Header - 固定在顶部 */}
      <header className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-800">Formative</span>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">v2.0</span>
        </div>
        <div className="flex items-center gap-2">
          {/* 简化的工具连接提示 */}
          <div className="flex items-center gap-1.5 mr-2">
            <span className="text-gray-400 hover:text-gray-600 cursor-pointer transition-colors">
              <GitHubIcon />
            </span>
            <span className="text-gray-400 hover:text-gray-600 cursor-pointer transition-colors">
              <CNBIcon />
            </span>
          </div>
        </div>
      </header>

      {/* ===== 聊天视图（流式）- 独立布局 ===== */}
      {viewState === 'chat' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* 消息列表 - 可滚动区域 */}
          <div className="flex-1 overflow-y-auto px-6">
            <div className="max-w-3xl mx-auto py-4">
              <MessageList
                messages={messages}
                onToggleThinking={toggleThinking}
              />
            </div>
          </div>

          {/* 底部输入框 - 固定在底部 */}
          <div className="flex-shrink-0 border-t border-gray-100 bg-white px-6 py-4">
            <div className="max-w-3xl mx-auto">
              <div className="relative bg-white rounded-2xl shadow-[0_2px_20px_-4px_rgba(0,0,0,0.08)] ring-1 ring-gray-100">
                <div className="px-5 pt-4 pb-3">
                  <textarea
                    ref={inputRef}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleChatKeyDown}
                    placeholder="继续对话..."
                    rows={1}
                    disabled={isStreaming}
                    className="w-full bg-transparent border-none outline-none resize-none text-gray-800 placeholder:text-gray-400 text-[15px] leading-relaxed min-h-[24px] disabled:opacity-50"
                  />
                </div>
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-50">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleBackToInitial}
                      className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
                    >
                      新对话
                    </button>
                  </div>
                  {isStreaming ? (
                    <button
                      onClick={stopStreaming}
                      className="w-9 h-9 rounded-xl flex items-center justify-center bg-red-500 text-white hover:bg-red-600 shadow-sm transition-all"
                    >
                      <StopIcon />
                    </button>
                  ) : (
                    <button
                      onClick={handleChatSend}
                      disabled={!inputValue.trim()}
                      className={`
                        w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200
                        ${inputValue.trim()
                          ? 'bg-gray-900 text-white hover:bg-gray-800 shadow-sm'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }
                      `}
                    >
                      <ArrowUpIcon />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== 其他视图 ===== */}
      {viewState !== 'chat' && (
        <div className="flex-1 flex flex-col items-center px-6 pb-20 overflow-y-auto">
          {/* ===== 表单视图 ===== */}
          {viewState === 'form' && formSchema && (
            <div className="w-full max-w-2xl py-8 animate-fadeIn">
              {/* 用户输入回显 */}
              <div className="mb-8 p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500 mb-1">你的想法</p>
                <p className="text-gray-800">{inputValue}</p>
              </div>

              {/* AI 提示信息 */}
              {intentMessage && (
                <div className="mb-6 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm font-medium">F</span>
                  </div>
                  <div className="flex-1 pt-1">
                    <p className="text-gray-700">{intentMessage}</p>
                  </div>
                </div>
              )}

              {/* 动态表单 */}
              <DynamicForm
                schema={formSchema}
                onSubmit={handleFormSubmit}
                onCancel={handleFormCancel}
              />
            </div>
          )}

        {/* ===== 加载视图 ===== */}
        {viewState === 'loading' && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" />
              <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 rounded-full bg-gray-400 animate-pulse" style={{ animationDelay: '300ms' }} />
            </div>
            <p className="mt-4 text-gray-500">正在分析你的需求...</p>
          </div>
        )}

        {/* ===== 处理中视图 ===== */}
        {viewState === 'processing' && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center mb-4">
              <span className="text-white text-xl font-semibold">F</span>
            </div>
            <p className="text-gray-700">{intentMessage || '正在处理...'}</p>
          </div>
        )}

        {/* ===== 初始视图 ===== */}
        {viewState === 'initial' && (
          <>
            {/* Title */}
            <div className="flex-1 flex flex-col items-center justify-center w-full">
              <h1
                className={`
                  text-[32px] font-semibold text-gray-800 mb-12 tracking-tight
                  transition-all duration-500 ease-out
                  ${isInputFocused ? 'opacity-0 -translate-y-4' : 'opacity-100 translate-y-0'}
                `}
              >
                我能为你做什么？
              </h1>

              {/* Input Box - 重新设计 */}
              <div
                className={`
                  w-full transition-all duration-500 ease-out
                  ${isInputFocused ? 'max-w-3xl -mt-16' : 'max-w-2xl'}
                `}
              >
                <div
                  className={`
                    relative bg-white rounded-2xl
                    transition-all duration-300 ease-out
                    ${isInputFocused
                      ? 'shadow-[0_8px_40px_-12px_rgba(0,0,0,0.15)] ring-1 ring-gray-200'
                      : 'shadow-[0_2px_20px_-4px_rgba(0,0,0,0.08)] ring-1 ring-gray-100 hover:shadow-[0_4px_24px_-6px_rgba(0,0,0,0.1)] hover:ring-gray-200'
                    }
                  `}
                >
                  {/* Input Area */}
                  <div className="px-5 pt-4 pb-3">
                    <textarea
                      ref={inputRef}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onFocus={() => setIsInputFocused(true)}
                      onBlur={() => !inputValue && setIsInputFocused(false)}
                      onKeyDown={handleKeyDown}
                      placeholder="描述你的想法，让 AI 帮你定型..."
                      rows={1}
                      className={`
                        w-full bg-transparent border-none outline-none resize-none
                        text-gray-800 placeholder:text-gray-400
                        text-[15px] leading-relaxed
                        transition-all duration-300
                        ${isInputFocused ? 'min-h-[80px]' : 'min-h-[24px]'}
                      `}
                    />
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div className="px-5 pb-2">
                      <p className="text-sm text-red-500">{error}</p>
                    </div>
                  )}

                  {/* Intent Rejection Message */}
                  {intentMessage && !intentResult?.isVibeCoding && (
                    <div className="px-5 pb-3">
                      <div className="flex items-start gap-3 p-3 bg-orange-50 rounded-xl">
                        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-xs font-medium">F</span>
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed">{intentMessage}</p>
                      </div>
                    </div>
                  )}

                  {/* Bottom Bar */}
                  <div className="flex items-center justify-between px-4 py-3 border-t border-gray-50">
                    <div className="flex items-center gap-1">
                      <button className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all">
                        <AttachIcon />
                      </button>
                      <button className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-all">
                        <GitHubIcon />
                      </button>
                    </div>
                    <button
                      onClick={handleIntentRecognition}
                      disabled={!inputValue.trim() || isRecognizing}
                      className={`
                        w-9 h-9 rounded-xl flex items-center justify-center
                        transition-all duration-200
                        ${inputValue.trim() && !isRecognizing
                          ? 'bg-gray-900 text-white hover:bg-gray-800 shadow-sm'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }
                      `}
                    >
                      {isRecognizing ? (
                        <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      ) : (
                        <ArrowUpIcon />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div
                className={`
                  w-full max-w-2xl mt-10 transition-all duration-500 ease-out
                  ${isInputFocused ? 'opacity-0 translate-y-4 pointer-events-none' : 'opacity-100 translate-y-0'}
                `}
              >
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  {quickActions.map((action) => (
                    <button
                      key={action.id}
                      onClick={() => handleQuickAction(action.id)}
                      className={`
                        flex flex-col items-center gap-2.5 px-5 py-4 rounded-2xl
                        bg-gradient-to-br ${action.color}
                        border border-transparent hover:border-gray-200
                        transition-all duration-300 ease-out
                        hover:shadow-md hover:-translate-y-1
                        group min-w-[90px]
                      `}
                    >
                      <span className={`${action.iconColor} transition-transform duration-300 group-hover:scale-110`}>
                        {action.icon}
                      </span>
                      <span className="text-[13px] font-medium text-gray-600">{action.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Feature Hint */}
              <div
                className={`
                  mt-12 text-center transition-all duration-500 ease-out
                  ${isInputFocused ? 'opacity-0' : 'opacity-100'}
                `}
              >
                <p className="text-sm text-gray-400">
                  输入你的产品想法，Formative 会帮你分析需求、评估风险、推荐技术栈
                </p>
              </div>
            </div>
          </>
        )}
      </div>
      )}
    </main>
  );
}

// ============================================
// Main HomePage Component
// ============================================

export function HomePage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-white">
      <Sidebar
        isCollapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <MainContent />
    </div>
  );
}

export default HomePage;
