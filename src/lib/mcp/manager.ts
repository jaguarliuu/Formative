/**
 * MCP Manager
 * 管理多个 MCP Server 的连接
 */

import { MCPClient } from './client';
import logger from '@/lib/logger';
import type { MCPServerConfig, ProviderInfo } from './types';

class MCPManager {
  private clients: Map<string, MCPClient> = new Map();
  private configs: Map<string, MCPServerConfig> = new Map();

  /**
   * 注册 MCP Server 配置
   */
  register(name: string, config: MCPServerConfig): void {
    this.configs.set(name, config);
    logger.info(`MCP server registered: ${name}`);
  }

  /**
   * 获取或创建客户端
   */
  private getOrCreateClient(name: string): MCPClient {
    let client = this.clients.get(name);

    if (!client) {
      const config = this.configs.get(name);
      if (!config) {
        throw new Error(`MCP server not registered: ${name}`);
      }
      client = new MCPClient(name, config);
      this.clients.set(name, client);
    }

    return client;
  }

  /**
   * 连接到指定的 MCP Server
   */
  async connect(name: string): Promise<MCPClient> {
    const client = this.getOrCreateClient(name);
    await client.connect();
    return client;
  }

  /**
   * 断开指定的 MCP Server
   */
  async disconnect(name: string): Promise<void> {
    const client = this.clients.get(name);
    if (client) {
      await client.disconnect();
      this.clients.delete(name);
    }
  }

  /**
   * 断开所有连接
   */
  async disconnectAll(): Promise<void> {
    const promises = Array.from(this.clients.keys()).map(name =>
      this.disconnect(name)
    );
    await Promise.all(promises);
  }

  /**
   * 获取客户端（如果已连接）
   */
  getClient(name: string): MCPClient | undefined {
    return this.clients.get(name);
  }

  /**
   * 调用工具
   */
  async callTool(
    serverName: string,
    toolName: string,
    args: Record<string, any> = {}
  ): Promise<any> {
    const client = await this.connect(serverName);
    return client.callTool(toolName, args);
  }

  /**
   * 获取所有 Provider 状态
   */
  getProviderInfos(): ProviderInfo[] {
    const infos: ProviderInfo[] = [];

    for (const [name] of this.configs) {
      const client = this.clients.get(name);
      infos.push({
        name,
        status: client?.status || 'disconnected',
        tools: client?.tools || [],
        error: client?.error || undefined,
      });
    }

    return infos;
  }

  /**
   * 检查 Provider 是否已注册
   */
  hasProvider(name: string): boolean {
    return this.configs.has(name);
  }
}

// 导出单例
export const mcpManager = new MCPManager();

// 注册默认的 MCP Servers
function registerDefaultServers() {
  // Firecrawl MCP
  if (process.env.FIRECRAWL_API_KEY) {
    mcpManager.register('firecrawl', {
      command: 'npx',
      args: ['-y', 'firecrawl-mcp'],
      env: {
        FIRECRAWL_API_KEY: '$FIRECRAWL_API_KEY',
      },
    });
  }

  // 可以在这里添加更多默认的 MCP Servers
  // 例如: Tavily, Brave Search 等
}

// 自动注册
registerDefaultServers();

export default mcpManager;
