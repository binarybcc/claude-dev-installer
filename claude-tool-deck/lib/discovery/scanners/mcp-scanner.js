import { execSync } from 'child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import os from 'os';

export class MCPScanner {
  constructor() {
    this.name = 'MCP Server Scanner';
    this.category = 'mcp-server';
    this.version = '1.0.0';
  }

  async scan() {
    const startTime = Date.now();
    const results = {
      mcpServers: {},
      agents: { count: 0, list: [], path: null },
      status: 'success',
      duration: 0
    };

    try {
      // Scan for MCP servers in standard locations
      const mcpPaths = this.getMCPPaths();

      for (const basePath of mcpPaths) {
        if (existsSync(basePath)) {
          const servers = await this.scanMCPDirectory(basePath);
          Object.assign(results.mcpServers, servers);
        }
      }

      // Scan for Flow-Nexus agents
      const agentsResult = await this.scanAgents();
      results.agents = agentsResult;

      results.duration = Date.now() - startTime;
      return results;
    } catch (error) {
      return {
        mcpServers: {},
        agents: { count: 0, list: [], path: null },
        status: 'error',
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  getMCPPaths() {
    const homeDir = os.homedir();
    return [
      join(homeDir, 'Claude', 'MCP'),
      join(homeDir, '.claude', 'mcp'),
      join(homeDir, '.config', 'claude', 'mcp'),
      // Add local project MCP paths
      join(process.cwd(), '.claude', 'mcp'),
      join(process.cwd(), 'mcp')
    ];
  }

  async scanMCPDirectory(basePath) {
    const servers = {};

    try {
      const items = readdirSync(basePath);

      for (const item of items) {
        const itemPath = join(basePath, item);
        const stat = statSync(itemPath);

        if (stat.isDirectory()) {
          const serverInfo = await this.analyzeServer(itemPath, item);
          if (serverInfo) {
            servers[item] = serverInfo;
          }
        }
      }
    } catch (error) {
      console.warn(`Warning: Could not scan MCP directory ${basePath}: ${error.message}`);
    }

    return servers;
  }

  async analyzeServer(serverPath, serverName) {
    const packageJsonPath = join(serverPath, 'package.json');
    const configPaths = [
      join(serverPath, 'mcp.json'),
      join(serverPath, 'config.json'),
      join(serverPath, '.mcprc')
    ];

    const serverInfo = {
      name: serverName,
      path: serverPath,
      version: 'unknown',
      type: 'unknown',
      executable: null,
      config: null
    };

    // Check for package.json
    if (existsSync(packageJsonPath)) {
      try {
        const packageData = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
        serverInfo.version = packageData.version || 'unknown';
        serverInfo.type = 'nodejs';

        // Look for main executable
        if (packageData.main) {
          serverInfo.executable = join(serverPath, packageData.main);
        } else if (packageData.bin) {
          const binEntries = Object.values(packageData.bin);
          if (binEntries.length > 0) {
            serverInfo.executable = join(serverPath, binEntries[0]);
          }
        }
      } catch (error) {
        console.warn(`Warning: Could not parse package.json for ${serverName}: ${error.message}`);
      }
    }

    // Check for configuration files
    for (const configPath of configPaths) {
      if (existsSync(configPath)) {
        try {
          serverInfo.config = JSON.parse(readFileSync(configPath, 'utf8'));
          break;
        } catch (error) {
          console.warn(`Warning: Could not parse config for ${serverName}: ${error.message}`);
        }
      }
    }

    // Check if it's an executable script
    const scriptExtensions = ['.js', '.py', '.sh', ''];
    for (const ext of scriptExtensions) {
      const scriptPath = join(serverPath, serverName + ext);
      if (existsSync(scriptPath)) {
        const stat = statSync(scriptPath);
        if (stat.mode & parseInt('111', 8)) { // Check if executable
          serverInfo.executable = scriptPath;
          serverInfo.type = ext === '.py' ? 'python' : ext === '.sh' ? 'shell' : 'nodejs';
          break;
        }
      }
    }

    return serverInfo;
  }

  async scanAgents() {
    const homeDir = os.homedir();
    const agentPaths = [
      join(homeDir, 'Claude', 'MCP', 'flow-nexus', 'agents'),
      join(homeDir, '.claude', 'flow-nexus', 'agents'),
      join(process.cwd(), '.claude-flow', 'agents')
    ];

    for (const agentPath of agentPaths) {
      if (existsSync(agentPath)) {
        try {
          const agentFiles = readdirSync(agentPath)
            .filter(file => file.endsWith('.md') || file.endsWith('.json'))
            .sort();

          return {
            count: agentFiles.length,
            path: agentPath,
            list: agentFiles
          };
        } catch (error) {
          console.warn(`Warning: Could not scan agents directory ${agentPath}: ${error.message}`);
        }
      }
    }

    return { count: 0, path: null, list: [] };
  }

  async validate() {
    const startTime = Date.now();
    try {
      const mcpPaths = this.getMCPPaths();
      const accessible = mcpPaths.some(path => existsSync(path));

      return {
        functional: true,
        accessible: accessible,
        configured: accessible,
        duration: Date.now() - startTime,
        requirements: ['File system read access', 'MCP server installation']
      };
    } catch (error) {
      return {
        functional: false,
        accessible: false,
        configured: false,
        duration: Date.now() - startTime,
        error: error.message
      };
    }
  }
}