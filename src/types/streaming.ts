/**
 * 流式响应事件类型定义
 * 用于 SSE 流式传输的事件协议
 */

// ============= 事件类型枚举 =============
export type StreamEventType =
  | 'thinking_start'    // 开始思考
  | 'thinking_delta'    // 思考内容增量
  | 'thinking_end'      // 思考结束
  | 'tool_start'        // 开始调用工具
  | 'tool_progress'     // 工具执行进度
  | 'tool_result'       // 工具返回结果
  | 'tool_error'        // 工具执行错误
  | 'content_delta'     // 正文内容增量
  | 'content_end'       // 正文结束
  | 'form_ready'        // 动态表单准备好
  | 'stage_change'      // 阶段变化
  | 'error'             // 错误
  | 'done';             // 完成

// ============= 基础事件结构 =============
export interface StreamEvent {
  type: StreamEventType;
  timestamp: number;
  data: StreamEventData;
}

// ============= 事件数据联合类型 =============
export type StreamEventData =
  | ThinkingStartData
  | ThinkingDeltaData
  | ThinkingEndData
  | ToolStartData
  | ToolProgressData
  | ToolResultData
  | ToolErrorData
  | ContentDeltaData
  | ContentEndData
  | FormReadyData
  | StageChangeData
  | ErrorData
  | DoneData;

// ============= 具体事件数据类型 =============

// 思考开始
export interface ThinkingStartData {
  thinkingId: string;
}

// 思考增量
export interface ThinkingDeltaData {
  thinkingId: string;
  content: string;
}

// 思考结束
export interface ThinkingEndData {
  thinkingId: string;
  summary?: string;  // 可选的思考摘要
}

// 工具调用开始
export interface ToolStartData {
  toolCallId: string;
  toolName: string;
  toolDisplayName: string;
  toolInput: Record<string, any>;
}

// 工具执行进度
export interface ToolProgressData {
  toolCallId: string;
  progress: number;  // 0-100
  message?: string;
}

// 工具返回结果
export interface ToolResultData {
  toolCallId: string;
  toolName: string;
  output: string;
  success: boolean;
}

// 工具执行错误
export interface ToolErrorData {
  toolCallId: string;
  toolName: string;
  error: string;
}

// 正文内容增量
export interface ContentDeltaData {
  content: string;
}

// 正文结束
export interface ContentEndData {
  totalLength: number;
}

// 表单就绪
export interface FormReadyData {
  form: import('./form').DynamicFormSchema;
}

// 阶段变化
export interface StageChangeData {
  previousStage?: string;
  currentStage: string;
  completeness: number;
}

// 错误
export interface ErrorData {
  code: string;
  message: string;
  recoverable: boolean;
}

// 完成
export interface DoneData {
  sessionId?: string;
  totalTokens?: number;
  duration?: number;
}

// ============= 前端消息状态类型 =============

// 思考块状态
export interface ThinkingBlock {
  id: string;
  content: string;
  isComplete: boolean;
  isCollapsed: boolean;
  startTime: number;
  endTime?: number;
}

// 工具调用状态
export interface ToolCallBlock {
  id: string;
  name: string;
  displayName: string;
  input: Record<string, any>;
  output?: string;
  error?: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  progress?: number;
  startTime: number;
  endTime?: number;
}

// 流式消息状态
export interface StreamingMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking?: ThinkingBlock;
  toolCalls: ToolCallBlock[];
  isStreaming: boolean;
  timestamp: number;
  error?: string;
}

// ============= SSE 辅助类型 =============

// SSE 写入器接口
export interface SSEWriter {
  sendEvent: (type: StreamEventType, data: Partial<StreamEventData>) => Promise<void>;
  sendError: (code: string, message: string, recoverable?: boolean) => Promise<void>;
  sendDone: (metadata?: Partial<DoneData>) => Promise<void>;
  close: () => Promise<void>;
}

// 流式回调接口
export interface StreamCallbacks {
  onThinkingStart?: (id: string) => void;
  onThinkingDelta?: (id: string, content: string) => void;
  onThinkingEnd?: (id: string, summary?: string) => void;
  onToolStart?: (id: string, name: string, displayName: string, input: Record<string, any>) => void;
  onToolProgress?: (id: string, progress: number, message?: string) => void;
  onToolResult?: (id: string, name: string, output: string, success: boolean) => void;
  onToolError?: (id: string, name: string, error: string) => void;
  onContentDelta?: (content: string) => void;
  onContentEnd?: (totalLength: number) => void;
  onFormReady?: (form: import('./form').DynamicFormSchema) => void;
  onStageChange?: (previousStage: string | undefined, currentStage: string, completeness: number) => void;
  onError?: (code: string, message: string, recoverable: boolean) => void;
  onDone?: (metadata?: Partial<DoneData>) => void;
}

// ============= 工具名称映射 =============
export const TOOL_DISPLAY_NAMES: Record<string, string> = {
  'search_codebase': '搜索代码库',
  'read_file': '读取文件',
  'write_file': '写入文件',
  'execute_command': '执行命令',
  'web_search': '网络搜索',
  'analyze_requirements': '分析需求',
  'generate_diagram': '生成图表',
  'github_api': 'GitHub API',
  'cnb_api': 'CNB API',
};

// 获取工具显示名称
export function getToolDisplayName(toolName: string): string {
  return TOOL_DISPLAY_NAMES[toolName] || toolName;
}

// ============= ID 生成 =============
export function generateStreamId(prefix: string = 'stream'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}
