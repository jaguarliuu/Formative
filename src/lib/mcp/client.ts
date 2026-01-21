/**
 * MCP 客户端
 * 管理与 MCP Server 的连接和工具调用
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { spawn, ChildProcess } from 'child_process';
import logger from '@/lib/logger';
import type { MCPServerConfig, MCPTool, MCPToolResult, ProviderStatus } from './types';

export class MCPClient {
  private name: string;
  private config: MCPServerConfig;
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;
  private process: ChildProcess | null = null;
  private _status: ProviderStatus = 'disconnected';
  private _tools: MCPTool[] = [];
  private _error: string | null = null;

  constructor(name: string, config: MCPServerConfig) {
    this.name = name;
    this.config = config;
  }

  get status(): ProviderStatus {
    return this._status;
  }

  get tools(): MCPTool[] {
    return this._tools;
  }

  get error(): string | null {
    return this._error;
  }

  /**
   * 连接到 MCP Server
   */
  async connect(): Promise<void> {
    if (this._status === 'connected') {
      return;
    }

    this._status = 'connecting';
    this._error = null;

    try {
      logger.info(`Connecting to MCP server: ${this.name}`, {
        command: this.config.command,
        args: this.config.args,
      });

      // 解析环境变量中的 $ 引用
      const env = { ...process.env };
      if (this.config.env) {
        for (const [key, value] of Object.entries(this.config.env)) {
          if (value.startsWith('$')) {
            const envKey = value.slice(1);
            env[key] = process.env[envKey] || '';
          } else {
            env[key] = value;
          }
        }
      }

      // 创建传输层
      this.transport = new StdioClientTransport({
        command: this.config.command,
        args: this.config.args,
        env,
      });

      // 创建客户端
      this.client = new Client(
        {
          name: 'formative-mcp-client',
          version: '1.0.0',
        },
        {
          capabilities: {},
        }
      );

      // 连接
      await this.client.connect(this.transport);

      // 获取可用工具列表
      const toolsResult = await this.client.listTools();
      this._tools = toolsResult.tools.map((tool: any) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
      }));

      this._status = 'connected';

      logger.info(`MCP server connected: ${this.name}`, {
        toolCount: this._tools.length,
        tools: this._tools.map(t => t.name),
      });

    } catch (error: any) {
      this._status = 'error';
      this._error = error.message;
      logger.error(`Failed to connect to MCP server: ${this.name}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.close();
      } catch (e) {
        // ignore
      }
      this.client = null;
    }

    if (this.transport) {
      try {
        await this.transport.close();
      } catch (e) {
        // ignore
      }
      this.transport = null;
    }

    this._status = 'disconnected';
    this._tools = [];

    logger.info(`MCP server disconnected: ${this.name}`);
  }

  /**
   * 调用工具
   */
  async callTool(toolName: string, args: Record<string, any> = {}): Promise<MCPToolResult> {
    if (this._status !== 'connected' || !this.client) {
      // 自动重连
      await this.connect();
    }

    if (!this.client) {
      throw new Error(`MCP client not connected: ${this.name}`);
    }

    logger.debug(`Calling MCP tool: ${toolName}`, { args });

    try {
      const result = await this.client.callTool({
        name: toolName,
        arguments: args,
      });

      logger.debug(`MCP tool result: ${toolName}`, {
        contentCount: result.content?.length,
        isError: result.isError,
      });

      return {
        content: result.content as MCPToolResult['content'],
        isError: result.isError,
      };

    } catch (error: any) {
      logger.error(`MCP tool call failed: ${toolName}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * 检查工具是否存在
   */
  hasTool(toolName: string): boolean {
    return this._tools.some(t => t.name === toolName);
  }

  /**
   * 获取工具信息
   */
  getTool(toolName: string): MCPTool | undefined {
    return this._tools.find(t => t.name === toolName);
  }
}
