import { execSync, spawn } from 'child_process';
import { existsSync } from 'fs';

export class SystemScanner {
  constructor() {
    this.name = 'System Tools Scanner';
    this.category = 'system-tool';
    this.version = '1.0.0';

    // Essential development tools
    this.essentialTools = [
      'git', 'node', 'npm', 'python', 'python3', 'pip', 'pip3',
      'docker', 'gh', 'curl', 'wget', 'jq', 'brew', 'yarn', 'pnpm'
    ];

    // AI and development specific tools
    this.aiTools = [
      'claude', 'copilot', 'aider', 'cursor'
    ];
  }

  async scan() {
    const startTime = Date.now();
    const results = {
      systemTools: {},
      status: 'success',
      duration: 0
    };

    try {
      const allTools = [...this.essentialTools, ...this.aiTools];

      for (const tool of allTools) {
        const toolInfo = await this.scanTool(tool);
        if (toolInfo.available) {
          results.systemTools[tool] = toolInfo;
        }
      }

      results.duration = Date.now() - startTime;
      return results;
    } catch (error) {
      return {
        systemTools: {},
        status: 'error',
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  async scanTool(toolName) {
    const toolInfo = {
      name: toolName,
      available: false,
      version: 'unknown',
      path: null,
      category: this.aiTools.includes(toolName) ? 'ai' : 'system'
    };

    try {
      // First try to get version
      const version = this.getToolVersion(toolName);
      if (version) {
        toolInfo.version = version;
        toolInfo.available = true;
      }

      // Try to get path using 'which' or 'where'
      const pathCommand = process.platform === 'win32' ? 'where' : 'which';
      try {
        const path = execSync(`${pathCommand} ${toolName}`, {
          encoding: 'utf8',
          timeout: 2000,
          stdio: ['ignore', 'pipe', 'ignore']
        }).trim();

        if (path && path !== '') {
          toolInfo.path = path.split('\n')[0]; // Use first path if multiple
          toolInfo.available = true;
        }
      } catch {
        // Path detection failed, but tool might still be available
      }

    } catch (error) {
      // Tool not available or error occurred
      toolInfo.error = error.message;
    }

    return toolInfo;
  }

  getToolVersion(toolName) {
    const versionCommands = {
      'git': ['git', '--version'],
      'node': ['node', '--version'],
      'npm': ['npm', '--version'],
      'python': ['python', '--version'],
      'python3': ['python3', '--version'],
      'pip': ['pip', '--version'],
      'pip3': ['pip3', '--version'],
      'docker': ['docker', '--version'],
      'gh': ['gh', '--version'],
      'curl': ['curl', '--version'],
      'wget': ['wget', '--version'],
      'jq': ['jq', '--version'],
      'brew': ['brew', '--version'],
      'yarn': ['yarn', '--version'],
      'pnpm': ['pnpm', '--version'],
      'claude': ['claude', '--version'],
      'copilot': ['gh', 'copilot', '--version'],
      'aider': ['aider', '--version'],
      'cursor': ['cursor', '--version']
    };

    const command = versionCommands[toolName] || [toolName, '--version'];

    try {
      const output = execSync(command.join(' '), {
        encoding: 'utf8',
        timeout: 5000,
        stdio: ['ignore', 'pipe', 'ignore']
      });

      return this.parseVersion(output, toolName);
    } catch {
      // Try alternative version commands
      try {
        const altOutput = execSync(`${toolName} -v`, {
          encoding: 'utf8',
          timeout: 3000,
          stdio: ['ignore', 'pipe', 'ignore']
        });
        return this.parseVersion(altOutput, toolName);
      } catch {
        return null;
      }
    }
  }

  parseVersion(output, toolName) {
    // Clean and extract version information
    const lines = output.trim().split('\n');
    const firstLine = lines[0];

    // Common version patterns
    const patterns = [
      /v?(\d+\.\d+\.\d+)/,           // x.y.z
      /(\d+\.\d+\.\d+)/,             // x.y.z without v
      /version\s+(\d+\.\d+\.\d+)/i,  // version x.y.z
      /(\d+\.\d+)/,                  // x.y
    ];

    for (const pattern of patterns) {
      const match = firstLine.match(pattern);
      if (match) {
        return match[1];
      }
    }

    // For some tools, return the first line as is if no version pattern found
    return firstLine.length > 50 ? firstLine.substring(0, 47) + '...' : firstLine;
  }

  async validate() {
    const startTime = Date.now();
    try {
      // Test basic command execution
      execSync('echo test', { stdio: 'ignore', timeout: 1000 });

      return {
        functional: true,
        accessible: true,
        configured: true,
        duration: Date.now() - startTime,
        requirements: ['Command line access', 'System tools installation']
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