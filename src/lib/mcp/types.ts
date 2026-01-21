/**
 * MCP (Model Context Protocol) 类型定义
 */

// MCP Server 配置
export interface MCPServerConfig {
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

// MCP 配置文件格式
export interface MCPConfig {
  mcpServers: Record<string, MCPServerConfig>;
}

// MCP Tool 定义
export interface MCPTool {
  name: string;
  description?: string;
  inputSchema?: {
    type: string;
    properties?: Record<string, any>;
    required?: string[];
  };
}

// MCP Tool 调用结果
export interface MCPToolResult {
  content: Array<{
    type: 'text' | 'image' | 'resource';
    text?: string;
    data?: string;
    mimeType?: string;
  }>;
  isError?: boolean;
}

// Provider 状态
export type ProviderStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

// Provider 信息
export interface ProviderInfo {
  name: string;
  status: ProviderStatus;
  tools: MCPTool[];
  error?: string;
}
