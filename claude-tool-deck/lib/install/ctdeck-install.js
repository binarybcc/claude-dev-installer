#!/usr/bin/env node

/**
 * ctdeck-install: Development Tool Installation Manager
 * Purpose: Install and configure development tools after authentication
 * Scope: MCP servers, VS Code extensions, AI development stacks
 * Version: 3.0.0-alpha
 */

import { Command } from 'commander';
import { execSync, spawn } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';
import os from 'os';
import chalk from 'chalk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class InstallationManager {
  constructor() {
    this.version = '3.0.0-alpha';
    this.homeDir = os.homedir();
    this.ctdeckDir = join(this.homeDir, '.ctdeck');
    this.installDir = join(this.ctdeckDir, 'install');
    this.statusFile = join(this.installDir, 'install-status.json');
    this.stacksFile = join(this.installDir, 'available-stacks.json');

    // Ensure directories exist
    this.ensureDirectories();

    // Available installation stacks
    this.stacks = {
      'ai-stack': {
        name: 'AI Development Stack',
        description: 'Complete AI development environment with MCP servers and Claude Code',
        components: ['claude-code', 'mcp-core', 'vscode-ai-extensions'],
        required: ['github', 'claude'],
        estimated_time: '5-8 minutes'
      },
      'mcp-core': {
        name: 'Core MCP Servers',
        description: 'Essential MCP servers for development workflows',
        components: ['github-mcp', 'context7-mcp', 'memory-mcp', 'sequential-thinking-mcp', 'claude-flow-mcp'],
        required: ['github'],
        estimated_time: '2-3 minutes'
      },
      'claude-code': {
        name: 'Claude Code Development Environment',
        description: 'Claude Code CLI and VS Code integration',
        components: ['claude-code-cli', 'vscode-claude-extension'],
        required: ['claude'],
        estimated_time: '3-4 minutes'
      },
      'vscode-ai-extensions': {
        name: 'VS Code AI Extensions Bundle',
        description: 'Curated AI-enhanced VS Code extensions',
        components: ['claude-code-vscode', 'github-copilot', 'codeium', 'continue-dev'],
        required: [],
        estimated_time: '2-3 minutes'
      },
      'custom': {
        name: 'Custom Tool Installation',
        description: 'Install individual tools or custom configurations',
        components: ['user-specified'],
        required: [],
        estimated_time: 'varies'
      }
    };

    // Individual installable components
    this.components = {
      'claude-code-cli': {
        name: 'Claude Code CLI',
        type: 'npm',
        install_command: 'npm install -g @anthropic-ai/claude-code',
        verify_command: 'claude --version',
        config_required: true
      },
      'vscode-claude-extension': {
        name: 'Claude Code for VS Code',
        type: 'vscode-extension',
        install_command: 'code --install-extension anthropic.claude-code',
        verify_command: 'code --list-extensions | grep anthropic.claude-code',
        config_required: false
      },
      'github-mcp': {
        name: 'GitHub MCP Server',
        type: 'mcp',
        install_command: 'npx @modelcontextprotocol/server-github',
        verify_command: null,
        config_required: true
      },
      'context7-mcp': {
        name: 'Context7 MCP Server',
        type: 'mcp',
        install_command: 'npm install -g @context7/mcp-server',
        verify_command: 'context7-mcp --version',
        config_required: true
      },
      'memory-mcp': {
        name: 'Memory MCP Server',
        type: 'mcp',
        install_command: 'npx @modelcontextprotocol/server-memory',
        verify_command: null,
        config_required: false
      },
      'sequential-thinking-mcp': {
        name: 'Sequential Thinking MCP Server',
        type: 'mcp',
        install_command: 'npm install -g @agentics/mcp-server-sequential-thinking',
        verify_command: 'sequential-thinking-mcp --version',
        config_required: false
      },
      'claude-flow-mcp': {
        name: 'Claude Flow MCP Server',
        type: 'mcp',
        install_command: 'npm install -g @ruvnet/claude-flow-mcp',
        verify_command: 'claude-flow-mcp --version',
        config_required: false
      },
      'github-copilot': {
        name: 'GitHub Copilot',
        type: 'vscode-extension',
        install_command: 'code --install-extension github.copilot',
        verify_command: 'code --list-extensions | grep github.copilot',
        config_required: true
      },
      'codeium': {
        name: 'Codeium AI Assistant',
        type: 'vscode-extension',
        install_command: 'code --install-extension codeium.codeium',
        verify_command: 'code --list-extensions | grep codeium.codeium',
        config_required: true
      },
      'continue-dev': {
        name: 'Continue.dev AI Assistant',
        type: 'vscode-extension',
        install_command: 'code --install-extension continue.continue',
        verify_command: 'code --list-extensions | grep continue.continue',
        config_required: false
      }
    };
  }

  ensureDirectories() {
    [this.ctdeckDir, this.installDir].forEach(dir => {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    });
  }

  log(message) {
    console.log(chalk.green(`[${new Date().toLocaleTimeString()}] INSTALL:`), message);
  }

  warn(message) {
    console.log(chalk.yellow(`[${new Date().toLocaleTimeString()}] INSTALL WARNING:`), message);
  }

  error(message) {
    console.log(chalk.red(`[${new Date().toLocaleTimeString()}] INSTALL ERROR:`), message);
  }

  info(message) {
    console.log(chalk.blue(`[${new Date().toLocaleTimeString()}] INSTALL INFO:`), message);
  }

  // Check if a command exists
  commandExists(command) {
    try {
      execSync(`which ${command}`, { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  }

  // Create readline interface for user input
  createReadline() {
    return createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  // Prompt user for input
  async promptUser(question) {
    const rl = this.createReadline();
    return new Promise((resolve) => {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    });
  }

  // Load installation status
  loadInstallStatus() {
    if (!existsSync(this.statusFile)) {
      return {};
    }

    try {
      return JSON.parse(readFileSync(this.statusFile, 'utf8'));
    } catch (error) {
      this.warn(`Could not load install status: ${error.message}`);
      return {};
    }
  }

  // Save installation status
  saveInstallStatus(status) {
    try {
      writeFileSync(this.statusFile, JSON.stringify(status, null, 2));
    } catch (error) {
      this.error(`Could not save install status: ${error.message}`);
    }
  }

  // Check authentication status (from ctdeck-auth)
  checkAuthenticationStatus() {
    const authFile = join(this.ctdeckDir, 'auth', 'auth-status.json');
    if (!existsSync(authFile)) {
      return {};
    }

    try {
      return JSON.parse(readFileSync(authFile, 'utf8'));
    } catch {
      return {};
    }
  }

  // Verify authentication requirements for a stack
  async verifyAuthRequirements(stackName) {
    const stack = this.stacks[stackName];
    if (!stack || !stack.required) return true;

    const authStatus = this.checkAuthenticationStatus();
    const missingAuth = [];

    stack.required.forEach(service => {
      if (!authStatus[service] || !authStatus[service].authenticated) {
        missingAuth.push(service);
      }
    });

    if (missingAuth.length > 0) {
      this.error(`Missing authentication for: ${missingAuth.join(', ')}`);
      this.info('Run: ctdeck auth setup');
      return false;
    }

    return true;
  }

  // Install a single component
  async installComponent(componentName) {
    const component = this.components[componentName];
    if (!component) {
      this.error(`Unknown component: ${componentName}`);
      return false;
    }

    this.log(`📦 Installing ${component.name}...`);

    try {
      // Check if already installed
      if (component.verify_command) {
        try {
          execSync(component.verify_command, { stdio: 'ignore' });
          this.log(`✅ ${component.name} already installed`);
          return true;
        } catch {
          // Not installed, proceed with installation
        }
      }

      // Run installation command
      this.info(`Running: ${component.install_command}`);
      execSync(component.install_command, { stdio: 'inherit' });

      // Verify installation if possible
      if (component.verify_command) {
        execSync(component.verify_command, { stdio: 'ignore' });
      }

      this.log(`✅ ${component.name} installed successfully`);
      return true;

    } catch (error) {
      this.error(`Failed to install ${component.name}: ${error.message}`);
      return false;
    }
  }

  // Install a complete stack
  async installStack(stackName) {
    const stack = this.stacks[stackName];
    if (!stack) {
      this.error(`Unknown stack: ${stackName}`);
      return false;
    }

    console.log(chalk.blue(`\\n🚀 Installing ${stack.name}`));
    console.log(chalk.blue('='.repeat(50)));
    this.info(stack.description);
    this.info(`Estimated time: ${stack.estimated_time}`);
    console.log();

    // Check authentication requirements
    const authOk = await this.verifyAuthRequirements(stackName);
    if (!authOk) {
      return false;
    }

    // Install all components
    const results = {};
    let allSuccessful = true;

    for (const componentName of stack.components) {
      if (componentName === 'user-specified') {
        // Handle custom installations
        continue;
      }

      const success = await this.installComponent(componentName);
      results[componentName] = success;

      if (!success) {
        allSuccessful = false;
        // Continue with other components even if one fails
      }
    }

    // Update installation status
    const status = this.loadInstallStatus();
    status[stackName] = {
      installed: allSuccessful,
      timestamp: new Date().toISOString(),
      components: results,
      version: this.version
    };
    this.saveInstallStatus(status);

    if (allSuccessful) {
      console.log(chalk.green(`\\n🎉 ${stack.name} installed successfully!`));
      await this.showPostInstallInstructions(stackName);
      return true;
    } else {
      console.log(chalk.yellow(`\\n⚠️ ${stack.name} partially installed`));
      this.info('Some components failed. Run with --verbose for details.');
      return false;
    }
  }

  // Show post-installation instructions
  async showPostInstallInstructions(stackName) {
    console.log(chalk.blue('\\n📋 Next Steps:'));

    switch (stackName) {
      case 'ai-stack':
        console.log('   1. Restart VS Code to load new extensions');
        console.log('   2. Run: ctdeck init (in project directories)');
        console.log('   3. Verify: ctdeck status');
        break;
      case 'claude-code':
        console.log('   1. Run: claude --setup (for first-time configuration)');
        console.log('   2. Add your Claude API key if not already configured');
        console.log('   3. Test: claude mcp list');
        break;
      case 'mcp-core':
        console.log('   1. MCP servers are ready for use');
        console.log('   2. Run: ctdeck init (to add to project configs)');
        console.log('   3. Restart Claude Code to detect new servers');
        break;
      case 'vscode-ai-extensions':
        console.log('   1. Restart VS Code');
        console.log('   2. Sign in to services (GitHub Copilot, Codeium, etc.)');
        console.log('   3. Configure AI assistants in VS Code settings');
        break;
    }
  }

  // List available stacks
  showAvailableStacks() {
    console.log(chalk.blue('\\n📦 Available Installation Stacks\\n'));

    for (const [stackName, stack] of Object.entries(this.stacks)) {
      console.log(`${chalk.bold(stack.name)} ${chalk.dim(`(${stackName})`)}`);
      console.log(`   ${stack.description}`);
      console.log(`   ${chalk.dim('Components:')} ${stack.components.join(', ')}`);
      console.log(`   ${chalk.dim('Time:')} ${stack.estimated_time}`);

      if (stack.required.length > 0) {
        console.log(`   ${chalk.dim('Requires:')} ${stack.required.join(', ')} authentication`);
      }
      console.log();
    }

    console.log(chalk.blue('Usage Examples:'));
    console.log('   ctdeck install ai-stack        # Complete AI development environment');
    console.log('   ctdeck install mcp-core        # Just the core MCP servers');
    console.log('   ctdeck install claude-code     # Claude Code CLI and VS Code integration');
    console.log('   ctdeck install list            # Show this list');
  }

  // Show installation status
  async showStatus() {
    console.log(chalk.blue('\\n📊 ctdeck Installation Status'));
    console.log(chalk.blue('===============================\\n'));

    const status = this.loadInstallStatus();

    if (Object.keys(status).length === 0) {
      console.log(chalk.yellow('No installations found.'));
      console.log('\\nRun: ctdeck install list (to see available stacks)');
      return;
    }

    for (const [stackName, stackStatus] of Object.entries(status)) {
      const stack = this.stacks[stackName];
      const statusIcon = stackStatus.installed ? '✅' : '❌';

      console.log(`${statusIcon} ${stack ? stack.name : stackName}`);
      console.log(`   ${chalk.dim('Installed:')} ${stackStatus.timestamp}`);
      console.log(`   ${chalk.dim('Version:')} ${stackStatus.version}`);

      if (stackStatus.components) {
        console.log(`   ${chalk.dim('Components:')}`);
        for (const [component, success] of Object.entries(stackStatus.components)) {
          const compIcon = success ? '✅' : '❌';
          const compInfo = this.components[component];
          console.log(`     ${compIcon} ${compInfo ? compInfo.name : component}`);
        }
      }
      console.log();
    }
  }

  // Uninstall a stack (basic implementation)
  async uninstallStack(stackName) {
    const stack = this.stacks[stackName];
    if (!stack) {
      this.error(`Unknown stack: ${stackName}`);
      return false;
    }

    this.warn(`Uninstallation support is basic. Some components may need manual removal.`);

    const response = await this.promptUser(`Are you sure you want to uninstall ${stack.name}? (y/n): `);

    if (!response.toLowerCase().startsWith('y')) {
      this.info('Uninstall cancelled.');
      return false;
    }

    // Remove from status
    const status = this.loadInstallStatus();
    delete status[stackName];
    this.saveInstallStatus(status);

    this.log(`Removed ${stack.name} from installation tracking.`);
    this.warn('Note: Components may still be installed and require manual removal.');

    return true;
  }
}

// CLI setup
const program = new Command();
const installer = new InstallationManager();

program
  .name('ctdeck-install')
  .description('ctdeck Installation Manager for Development Tools')
  .version(installer.version);

// Install a stack
program
  .command('stack <name>')
  .alias('install')
  .description('Install a development stack (ai-stack, mcp-core, claude-code, vscode-ai-extensions)')
  .action(async (name) => {
    if (name === 'list') {
      installer.showAvailableStacks();
      return;
    }

    const success = await installer.installStack(name);
    process.exit(success ? 0 : 1);
  });

// List available stacks
program
  .command('list')
  .description('List all available installation stacks')
  .action(() => {
    installer.showAvailableStacks();
  });

// Show installation status
program
  .command('status')
  .description('Show installation status for all stacks')
  .action(async () => {
    await installer.showStatus();
  });

// Install individual component
program
  .command('component <name>')
  .description('Install an individual component')
  .action(async (name) => {
    const success = await installer.installComponent(name);
    process.exit(success ? 0 : 1);
  });

// Uninstall a stack
program
  .command('uninstall <name>')
  .description('Uninstall a development stack')
  .action(async (name) => {
    const success = await installer.uninstallStack(name);
    process.exit(success ? 0 : 1);
  });

program.parse();