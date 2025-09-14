#!/usr/bin/env node

/**
 * ctdeck-auth: Development Service Authentication Manager
 * Purpose: Handle secure authentication for development services
 * Scope: Interactive authentication flows with secure credential storage
 * Version: 2.0.0-alpha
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

class AuthenticationManager {
  constructor() {
    this.version = '2.0.0-alpha';
    this.homeDir = os.homedir();
    this.ctdeckDir = join(this.homeDir, '.ctdeck');
    this.authDir = join(this.ctdeckDir, 'auth');
    this.statusFile = join(this.authDir, 'auth-status.json');

    // Ensure directories exist
    this.ensureDirectories();

    // Service definitions
    this.services = {
      github: {
        name: 'GitHub CLI',
        command: 'gh',
        authCommand: 'gh auth login',
        statusCommand: 'gh auth status',
        description: 'GitHub repository operations and CLI access',
        required: true,
        interactive: true
      },
      claude: {
        name: 'Claude API',
        command: null, // No CLI command, API key based
        authCommand: null,
        statusCommand: null,
        description: 'Claude AI API access for AI-enhanced development',
        required: true,
        interactive: true,
        keyBased: true
      },
      context7: {
        name: 'Context7 Knowledge Service',
        command: null,
        authCommand: null,
        statusCommand: null,
        description: 'Context7 documentation and knowledge library access',
        required: false,
        interactive: true,
        keyBased: true
      }
    };
  }

  ensureDirectories() {
    [this.ctdeckDir, this.authDir].forEach(dir => {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    });
  }

  log(message) {
    console.log(chalk.green(`[${new Date().toLocaleTimeString()}] AUTH:`), message);
  }

  warn(message) {
    console.log(chalk.yellow(`[${new Date().toLocaleTimeString()}] AUTH WARNING:`), message);
  }

  error(message) {
    console.log(chalk.red(`[${new Date().toLocaleTimeString()}] AUTH ERROR:`), message);
  }

  info(message) {
    console.log(chalk.blue(`[${new Date().toLocaleTimeString()}] AUTH INFO:`), message);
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

  // Secure prompt for sensitive input (API keys)
  async promptSecure(question) {
    const rl = this.createReadline();
    return new Promise((resolve) => {
      // Hide input for sensitive data
      const stdin = process.stdin;
      stdin.setRawMode(true);
      stdin.resume();
      stdin.setEncoding('utf8');

      let input = '';
      process.stdout.write(question);

      stdin.on('data', (char) => {
        switch (char) {
          case '\n':
          case '\r':
          case '\u0004': // Ctrl+D
            stdin.setRawMode(false);
            stdin.pause();
            process.stdout.write('\n');
            resolve(input);
            break;
          case '\u0003': // Ctrl+C
            process.exit();
            break;
          default:
            input += char;
            process.stdout.write('*');
            break;
        }
      });
    });
  }

  // Load authentication status
  loadAuthStatus() {
    if (!existsSync(this.statusFile)) {
      return {};
    }

    try {
      return JSON.parse(readFileSync(this.statusFile, 'utf8'));
    } catch (error) {
      this.warn(`Could not load auth status: ${error.message}`);
      return {};
    }
  }

  // Save authentication status
  saveAuthStatus(status) {
    try {
      writeFileSync(this.statusFile, JSON.stringify(status, null, 2));
    } catch (error) {
      this.error(`Could not save auth status: ${error.message}`);
    }
  }

  // Store API key securely (simplified - in production would use keychain)
  async storeAPIKey(service, apiKey) {
    const keyFile = join(this.authDir, `${service}.key`);

    try {
      // In production, this should use macOS Keychain
      // For now, store with restricted permissions
      writeFileSync(keyFile, apiKey, { mode: 0o600 });
      this.log(`✅ API key stored securely for ${service}`);
      return true;
    } catch (error) {
      this.error(`Failed to store API key for ${service}: ${error.message}`);
      return false;
    }
  }

  // Retrieve API key securely
  retrieveAPIKey(service) {
    const keyFile = join(this.authDir, `${service}.key`);

    if (!existsSync(keyFile)) {
      return null;
    }

    try {
      return readFileSync(keyFile, 'utf8').trim();
    } catch (error) {
      this.error(`Failed to retrieve API key for ${service}: ${error.message}`);
      return null;
    }
  }

  // Authenticate with GitHub
  async authenticateGitHub() {
    this.log('🐙 Setting up GitHub authentication...');

    // Check if gh CLI is installed
    if (!this.commandExists('gh')) {
      this.error('GitHub CLI (gh) is not installed');
      this.info('Install with: brew install gh');
      return false;
    }

    // Check if already authenticated
    try {
      execSync('gh auth status', { stdio: 'ignore' });
      this.log('✅ GitHub already authenticated');
      return true;
    } catch {
      // Not authenticated, proceed with setup
    }

    this.info('Starting GitHub CLI authentication...');
    this.info('📋 This will open your browser for GitHub login');

    try {
      // Run interactive GitHub authentication
      const result = spawn('gh', ['auth', 'login'], {
        stdio: 'inherit'
      });

      return new Promise((resolve) => {
        result.on('close', (code) => {
          if (code === 0) {
            this.log('✅ GitHub authentication completed');
            resolve(true);
          } else {
            this.error('GitHub authentication failed');
            resolve(false);
          }
        });
      });
    } catch (error) {
      this.error(`GitHub authentication error: ${error.message}`);
      return false;
    }
  }

  // Authenticate with Claude API
  async authenticateClaude() {
    this.log('🤖 Setting up Claude API authentication...');

    // Check if already has API key
    const existingKey = this.retrieveAPIKey('claude');
    if (existingKey) {
      this.log('✅ Claude API key already configured');
      return true;
    }

    this.info('Claude API key required for AI-enhanced development features');
    this.info('📋 Get your API key from: https://console.anthropic.com/');

    const apiKey = await this.promptSecure('Enter your Claude API key: ');

    if (!apiKey) {
      this.warn('No API key provided, skipping Claude authentication');
      return false;
    }

    // Basic validation (Claude API keys start with 'sk-')
    if (!apiKey.startsWith('sk-')) {
      this.error('Invalid Claude API key format (should start with sk-)');
      return false;
    }

    const stored = await this.storeAPIKey('claude', apiKey);
    if (stored) {
      this.log('✅ Claude API authentication completed');
      return true;
    }

    return false;
  }

  // Authenticate with Context7
  async authenticateContext7() {
    this.log('📚 Setting up Context7 authentication...');

    const existingKey = this.retrieveAPIKey('context7');
    if (existingKey) {
      this.log('✅ Context7 API key already configured');
      return true;
    }

    this.info('Context7 provides documentation and knowledge library access');
    this.info('📋 This is optional but recommended for token savings');

    const response = await this.promptUser('Set up Context7 authentication? (y/n): ');

    if (!response.toLowerCase().startsWith('y')) {
      this.info('Skipping Context7 authentication');
      return true; // Not required, so return true
    }

    const apiKey = await this.promptSecure('Enter your Context7 API key: ');

    if (!apiKey) {
      this.warn('No API key provided, skipping Context7 authentication');
      return true;
    }

    const stored = await this.storeAPIKey('context7', apiKey);
    if (stored) {
      this.log('✅ Context7 API authentication completed');
      return true;
    }

    return false;
  }

  // Check authentication status for a service
  async checkServiceStatus(serviceName) {
    const service = this.services[serviceName];
    if (!service) {
      return { authenticated: false, error: 'Unknown service' };
    }

    try {
      if (service.command && service.statusCommand) {
        // CLI-based service
        execSync(service.statusCommand, { stdio: 'ignore' });
        return { authenticated: true, method: 'cli' };
      } else if (service.keyBased) {
        // API key-based service
        const apiKey = this.retrieveAPIKey(serviceName);
        return {
          authenticated: !!apiKey,
          method: 'api_key',
          keyExists: !!apiKey
        };
      }
    } catch (error) {
      return { authenticated: false, error: error.message };
    }

    return { authenticated: false, error: 'Cannot determine status' };
  }

  // Repair authentication for a service
  async repairAuthentication(serviceName) {
    this.log(`🔧 Repairing authentication for ${serviceName}...`);

    switch (serviceName) {
      case 'github':
        return await this.authenticateGitHub();
      case 'claude':
        return await this.authenticateClaude();
      case 'context7':
        return await this.authenticateContext7();
      default:
        this.error(`Unknown service: ${serviceName}`);
        return false;
    }
  }

  // Show authentication status for all services
  async showStatus() {
    console.log(chalk.blue('\n📊 ctdeck Authentication Status'));
    console.log(chalk.blue('================================\n'));

    const status = {};

    for (const [serviceName, service] of Object.entries(this.services)) {
      const serviceStatus = await this.checkServiceStatus(serviceName);
      status[serviceName] = serviceStatus;

      const statusIcon = serviceStatus.authenticated ? '✅' : '❌';
      const requiredText = service.required ? chalk.red('(required)') : chalk.dim('(optional)');

      console.log(`${statusIcon} ${service.name} ${requiredText}`);
      console.log(`   ${chalk.dim(service.description)}`);

      if (serviceStatus.authenticated) {
        console.log(`   ${chalk.green('Status: Authenticated')}`);
        if (serviceStatus.method) {
          console.log(`   ${chalk.dim('Method:')} ${serviceStatus.method}`);
        }
      } else {
        console.log(`   ${chalk.yellow('Status: Not authenticated')}`);
        if (serviceStatus.error) {
          console.log(`   ${chalk.dim('Error:')} ${serviceStatus.error}`);
        }
      }
      console.log();
    }

    // Save status to file
    this.saveAuthStatus(status);

    return status;
  }

  // Set up all authentication
  async setupAll() {
    console.log(chalk.blue('\n🚀 ctdeck Authentication Setup'));
    console.log(chalk.blue('================================\n'));

    this.info('Setting up authentication for development services...');
    console.log();

    const results = {};

    // Authenticate required services first
    for (const [serviceName, service] of Object.entries(this.services)) {
      if (service.required) {
        console.log(chalk.yellow(`\n--- ${service.name} (Required) ---`));

        switch (serviceName) {
          case 'github':
            results[serviceName] = await this.authenticateGitHub();
            break;
          case 'claude':
            results[serviceName] = await this.authenticateClaude();
            break;
        }

        if (!results[serviceName]) {
          this.error(`Failed to authenticate ${service.name} (required service)`);
          return false;
        }
      }
    }

    // Authenticate optional services
    for (const [serviceName, service] of Object.entries(this.services)) {
      if (!service.required) {
        console.log(chalk.yellow(`\n--- ${service.name} (Optional) ---`));

        switch (serviceName) {
          case 'context7':
            results[serviceName] = await this.authenticateContext7();
            break;
        }
      }
    }

    console.log(chalk.green('\n🎉 Authentication setup completed!'));

    // Show final status
    await this.showStatus();

    console.log(chalk.blue('\n🔄 Next Steps:'));
    console.log('   1. Run: ctdeck status (to verify complete environment)');
    console.log('   2. Run: ctdeck install ai-stack (to install AI development tools)');
    console.log('   3. Run: ctdeck init (in project directories for tool configuration)');

    return true;
  }
}

// CLI setup
const program = new Command();
const auth = new AuthenticationManager();

program
  .name('ctdeck-auth')
  .description('ctdeck Authentication Manager for Development Services')
  .version(auth.version);

// Setup all authentication
program
  .command('setup')
  .description('Set up authentication for all development services')
  .action(async () => {
    const success = await auth.setupAll();
    process.exit(success ? 0 : 1);
  });

// Show authentication status
program
  .command('status')
  .description('Show authentication status for all services')
  .action(async () => {
    await auth.showStatus();
  });

// Authenticate specific service
program
  .command('login <service>')
  .description('Authenticate with a specific service (github, claude, context7)')
  .action(async (service) => {
    const success = await auth.repairAuthentication(service);
    process.exit(success ? 0 : 1);
  });

// Repair authentication for a service
program
  .command('repair <service>')
  .description('Repair authentication for a specific service')
  .action(async (service) => {
    const success = await auth.repairAuthentication(service);
    process.exit(success ? 0 : 1);
  });

// List available services
program
  .command('services')
  .description('List all available authentication services')
  .action(() => {
    console.log(chalk.blue('\n🔐 Available Authentication Services\n'));

    for (const [serviceName, service] of Object.entries(auth.services)) {
      const requiredText = service.required ? chalk.red('(required)') : chalk.dim('(optional)');
      console.log(`📋 ${chalk.bold(service.name)} ${requiredText}`);
      console.log(`   Service: ${serviceName}`);
      console.log(`   ${service.description}`);
      console.log();
    }
  });

program.parse();