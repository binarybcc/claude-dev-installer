import { MCPScanner } from './scanners/mcp-scanner.js';
import { VSCodeScanner } from './scanners/vscode-scanner.js';
import { SystemScanner } from './scanners/system-scanner.js';
import chalk from 'chalk';

export class DiscoveryEngine {
  constructor(options = {}) {
    this.mcpScanner = new MCPScanner();
    this.vscodeScanner = new VSCodeScanner();
    this.systemScanner = new SystemScanner();

    this.timeout = options.timeout || 10000;
    this.verbose = options.verbose || false;
  }

  async discover() {
    const startTime = Date.now();

    if (this.verbose) {
      console.log(chalk.blue('🔍 Starting tool discovery...'));
    }

    const results = {
      timestamp: new Date().toISOString(),
      discovered: {
        mcpServers: {},
        agents: { count: 0, list: [], path: null },
        vscodeExtensions: { ai_related: [], total: 0, installed_path: null },
        systemTools: {}
      },
      scanResults: {},
      metrics: {
        scanDuration: 0,
        scannersRun: 0,
        scannersSucceeded: 0,
        scannersFailed: 0
      }
    };

    // Run all scanners concurrently with timeout
    const scanPromises = [
      this.runScannerSafely('mcp', this.mcpScanner),
      this.runScannerSafely('vscode', this.vscodeScanner),
      this.runScannerSafely('system', this.systemScanner)
    ];

    try {
      const scanResults = await Promise.allSettled(scanPromises);

      scanResults.forEach((result, index) => {
        const scannerNames = ['mcp', 'vscode', 'system'];
        const scannerName = scannerNames[index];

        results.metrics.scannersRun++;

        if (result.status === 'fulfilled') {
          results.metrics.scannersSucceeded++;
          results.scanResults[scannerName] = result.value;

          // Merge results into discovered section
          if (scannerName === 'mcp' && result.value.status === 'success') {
            results.discovered.mcpServers = result.value.mcpServers || {};
            results.discovered.agents = result.value.agents || { count: 0, list: [], path: null };
          } else if (scannerName === 'vscode' && result.value.status === 'success') {
            results.discovered.vscodeExtensions = result.value.vscodeExtensions || { ai_related: [], total: 0, installed_path: null };
          } else if (scannerName === 'system' && result.value.status === 'success') {
            results.discovered.systemTools = result.value.systemTools || {};
          }
        } else {
          results.metrics.scannersFailed++;
          results.scanResults[scannerName] = {
            status: 'error',
            error: result.reason?.message || 'Unknown error'
          };
        }
      });

      results.metrics.scanDuration = Date.now() - startTime;

      if (this.verbose) {
        this.logResults(results);
      }

      return results;
    } catch (error) {
      throw new Error(`Discovery engine failed: ${error.message}`);
    }
  }

  async runScannerSafely(name, scanner) {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`Scanner timeout after ${this.timeout}ms`)), this.timeout);
    });

    try {
      return await Promise.race([
        scanner.scan(),
        timeoutPromise
      ]);
    } catch (error) {
      if (this.verbose) {
        console.warn(chalk.yellow(`⚠️ Scanner ${name} failed: ${error.message}`));
      }
      return {
        status: 'error',
        error: error.message,
        duration: 0
      };
    }
  }

  getStatus(results) {
    const mcpCount = results.discovered.mcpServers ? Object.keys(results.discovered.mcpServers).length : 0;
    const agentCount = results.discovered.agents?.count || 0;
    const vscodeCount = results.discovered.vscodeExtensions?.ai_related?.length || 0;
    const systemCount = results.discovered.systemTools ? Object.keys(results.discovered.systemTools).length : 0;

    return `
${chalk.blue('📊 Claude Tool Deck Status')}

${chalk.green('🔌 MCP Servers:')} ${mcpCount} discovered
${chalk.green('🤖 AI Agents:')} ${agentCount} available
${chalk.green('🔧 VS Code Extensions:')} ${vscodeCount} AI-related extensions
${chalk.green('⚙️ System Tools:')} ${systemCount} tools available

${chalk.dim('Last scan:')} ${results.timestamp}
${chalk.dim('Scan duration:')} ${results.metrics?.scanDuration || 0}ms
`;
  }

  listTools(results, category = null) {
    let output = chalk.blue('🛠️ Available Tools\n');

    if (!category || category === 'mcp') {
      output += this.formatMCPServers(results.discovered.mcpServers);
    }

    if (!category || category === 'vscode') {
      output += this.formatVSCodeExtensions(results.discovered.vscodeExtensions);
    }

    if (!category || category === 'system') {
      output += this.formatSystemTools(results.discovered.systemTools);
    }

    if (!category || category === 'agents') {
      output += this.formatAgents(results.discovered.agents);
    }

    return output;
  }

  listAgents(results) {
    const agents = results.discovered.agents;

    let output = chalk.blue('🤖 Available AI Agents\n');
    output += chalk.dim(`Found ${agents.count} agents\n`);

    if (agents.path) {
      output += chalk.dim(`Location: ${agents.path}\n`);
    }

    if (agents.list && agents.list.length > 0) {
      output += '\n';
      agents.list.forEach(agent => {
        output += `  ${chalk.green('•')} ${agent}\n`;
      });
    }

    return output;
  }

  formatMCPServers(servers) {
    let output = chalk.yellow('\n🔌 MCP Servers:\n');

    if (!servers || Object.keys(servers).length === 0) {
      output += chalk.dim('  None found\n');
      return output;
    }

    Object.entries(servers).forEach(([name, info]) => {
      output += `  ${chalk.green('•')} ${name} ${chalk.dim(`(v${info.version})`)}\n`;
      if (info.path) {
        output += `    ${chalk.dim(info.path)}\n`;
      }
    });

    return output;
  }

  formatVSCodeExtensions(extensions) {
    let output = chalk.yellow('\n🔧 VS Code AI Extensions:\n');

    if (!extensions.ai_related || extensions.ai_related.length === 0) {
      output += chalk.dim('  None found\n');
      return output;
    }

    extensions.ai_related.forEach(ext => {
      output += `  ${chalk.green('•')} ${ext.name} ${chalk.dim(`(${ext.id})`)}\n`;
    });

    return output;
  }

  formatSystemTools(tools) {
    let output = chalk.yellow('\n⚙️ System Tools:\n');

    if (!tools || Object.keys(tools).length === 0) {
      output += chalk.dim('  None found\n');
      return output;
    }

    Object.entries(tools).forEach(([name, info]) => {
      output += `  ${chalk.green('•')} ${name} ${chalk.dim(`(v${info.version})`)}\n`;
    });

    return output;
  }

  formatAgents(agents) {
    let output = chalk.yellow(`\n🤖 AI Agents (${agents.count}):\n`);

    if (!agents.list || agents.list.length === 0) {
      output += chalk.dim('  None found\n');
      return output;
    }

    // Show first 10 agents, then indicate more
    const displayList = agents.list.slice(0, 10);
    displayList.forEach(agent => {
      output += `  ${chalk.green('•')} ${agent.replace('.md', '').replace('.json', '')}\n`;
    });

    if (agents.list.length > 10) {
      output += chalk.dim(`  ... and ${agents.list.length - 10} more\n`);
    }

    return output;
  }

  logResults(results) {
    console.log(chalk.green('✅ Discovery completed'));
    console.log(`${chalk.dim('Duration:')} ${results.metrics.scanDuration}ms`);
    console.log(`${chalk.dim('Scanners:')} ${results.metrics.scannersSucceeded}/${results.metrics.scannersRun} succeeded`);

    if (results.metrics.scannersFailed > 0) {
      console.log(chalk.yellow(`⚠️ ${results.metrics.scannersFailed} scanners failed`));
    }
  }

  async validate() {
    const validations = await Promise.allSettled([
      this.mcpScanner.validate(),
      this.vscodeScanner.validate(),
      this.systemScanner.validate()
    ]);

    return {
      mcp: validations[0].status === 'fulfilled' ? validations[0].value : { functional: false },
      vscode: validations[1].status === 'fulfilled' ? validations[1].value : { functional: false },
      system: validations[2].status === 'fulfilled' ? validations[2].value : { functional: false }
    };
  }
}