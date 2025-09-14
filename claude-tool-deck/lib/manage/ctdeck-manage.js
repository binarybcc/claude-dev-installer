#!/usr/bin/env node

/**
 * ctdeck-manage: Development Environment Maintenance & Intelligence
 * Purpose: Ongoing maintenance, updates, and intelligent recommendations
 * Scope: Tool updates, health checks, conflict resolution, backup/restore
 * Version: 4.0.0-alpha
 */

import { Command } from 'commander';
import { execSync, spawn } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';
import os from 'os';
import chalk from 'chalk';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class MaintenanceManager {
  constructor() {
    this.version = '4.0.0-alpha';
    this.homeDir = os.homedir();
    this.ctdeckDir = join(this.homeDir, '.ctdeck');
    this.manageDir = join(this.ctdeckDir, 'manage');
    this.backupDir = join(this.manageDir, 'backups');
    this.healthFile = join(this.manageDir, 'health-status.json');
    this.recommendationsFile = join(this.manageDir, 'recommendations.json');

    // Ensure directories exist
    this.ensureDirectories();

    // Tool categories for management
    this.managedTools = {
      mcp_servers: {
        name: 'MCP Servers',
        check_command: 'npm list -g --depth=0 | grep @modelcontextprotocol',
        update_command: 'npm update -g',
        packages: ['@modelcontextprotocol/server-memory', '@modelcontextprotocol/server-filesystem', '@modelcontextprotocol/server-puppeteer']
      },
      vscode_extensions: {
        name: 'VS Code Extensions',
        check_command: 'code --list-extensions',
        update_command: 'code --update-extensions',
        packages: ['anthropic.claude-code', 'github.copilot', 'codeium.codeium', 'continue.continue']
      },
      system_tools: {
        name: 'System Tools',
        check_command: 'brew list',
        update_command: 'brew update && brew upgrade',
        packages: ['node', 'python', 'git']
      },
      npm_global: {
        name: 'Global npm Packages',
        check_command: 'npm list -g --depth=0',
        update_command: 'npm update -g',
        packages: ['@anthropic-ai/claude-code']
      }
    };
  }

  ensureDirectories() {
    [this.ctdeckDir, this.manageDir, this.backupDir].forEach(dir => {
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    });
  }

  log(message) {
    console.log(chalk.green(`[${new Date().toLocaleTimeString()}] MANAGE:`), message);
  }

  warn(message) {
    console.log(chalk.yellow(`[${new Date().toLocaleTimeString()}] MANAGE WARNING:`), message);
  }

  error(message) {
    console.log(chalk.red(`[${new Date().toLocaleTimeString()}] MANAGE ERROR:`), message);
  }

  info(message) {
    console.log(chalk.blue(`[${new Date().toLocaleTimeString()}] MANAGE INFO:`), message);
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

  // Get installed package versions
  async getInstalledVersions(category) {
    const tool = this.managedTools[category];
    if (!tool) return {};

    const versions = {};

    try {
      const output = execSync(tool.check_command, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

      tool.packages.forEach(pkg => {
        const match = output.match(new RegExp(`${pkg.replace('/', '\\/')}@([\\d\\.\\w\\-]+)`));
        if (match) {
          versions[pkg] = match[1];
        }
      });
    } catch (error) {
      this.warn(`Could not check versions for ${tool.name}: ${error.message}`);
    }

    return versions;
  }

  // Check for available updates
  async checkUpdates() {
    console.log(chalk.blue('🔍 Checking for available updates...'));
    console.log(chalk.blue('=' .repeat(50)));

    const updateInfo = {};

    for (const [category, tool] of Object.entries(this.managedTools)) {
      this.info(`Checking ${tool.name}...`);

      const installed = await this.getInstalledVersions(category);
      updateInfo[category] = {
        name: tool.name,
        installed: installed,
        updatesAvailable: Object.keys(installed).length > 0
      };

      if (Object.keys(installed).length === 0) {
        console.log(`  ❌ No ${tool.name} packages found`);
      } else {
        console.log(`  ✅ Found ${Object.keys(installed).length} ${tool.name} packages`);
        Object.entries(installed).forEach(([pkg, version]) => {
          console.log(`    📦 ${pkg}: ${version}`);
        });
      }
    }

    return updateInfo;
  }

  // Update all tools
  async updateAll() {
    console.log(chalk.blue('🚀 Updating all development tools...'));
    console.log(chalk.blue('=' .repeat(50)));

    const results = {};

    for (const [category, tool] of Object.entries(this.managedTools)) {
      this.log(`Updating ${tool.name}...`);

      try {
        // Check if category has any packages installed
        const installed = await this.getInstalledVersions(category);
        if (Object.keys(installed).length === 0) {
          this.info(`Skipping ${tool.name} - no packages installed`);
          results[category] = { skipped: true, reason: 'no packages' };
          continue;
        }

        // Run update command
        this.info(`Running: ${tool.update_command}`);
        execSync(tool.update_command, { stdio: 'inherit' });

        results[category] = { success: true };
        this.log(`✅ ${tool.name} updated successfully`);

      } catch (error) {
        results[category] = { success: false, error: error.message };
        this.error(`Failed to update ${tool.name}: ${error.message}`);
      }
    }

    return results;
  }

  // Perform comprehensive health check
  async healthCheck() {
    console.log(chalk.blue('🏥 Comprehensive Development Environment Health Check'));
    console.log(chalk.blue('=' .repeat(60)));

    const health = {
      timestamp: new Date().toISOString(),
      overall: 'healthy',
      categories: {},
      recommendations: []
    };

    // Check system prerequisites
    this.info('Checking system prerequisites...');
    const prerequisites = ['git', 'node', 'npm', 'python3', 'brew'];
    const prereqHealth = { healthy: 0, missing: [] };

    prerequisites.forEach(tool => {
      if (this.commandExists(tool)) {
        prereqHealth.healthy++;
        console.log(`  ✅ ${tool}`);
      } else {
        prereqHealth.missing.push(tool);
        console.log(`  ❌ ${tool} - MISSING`);
      }
    });

    health.categories.prerequisites = {
      status: prereqHealth.missing.length === 0 ? 'healthy' : 'issues',
      healthy: prereqHealth.healthy,
      total: prerequisites.length,
      missing: prereqHealth.missing
    };

    // Check authentication status
    this.info('Checking authentication status...');
    const authFile = join(this.ctdeckDir, 'auth', 'auth-status.json');
    let authHealth = { authenticated: [], missing: [] };

    if (existsSync(authFile)) {
      try {
        const authStatus = JSON.parse(readFileSync(authFile, 'utf8'));
        Object.entries(authStatus).forEach(([service, status]) => {
          if (status.authenticated) {
            authHealth.authenticated.push(service);
            console.log(`  ✅ ${service}`);
          } else {
            authHealth.missing.push(service);
            console.log(`  ❌ ${service}`);
          }
        });
      } catch (error) {
        this.warn('Could not read authentication status');
      }
    }

    health.categories.authentication = {
      status: authHealth.missing.length === 0 ? 'healthy' : 'issues',
      authenticated: authHealth.authenticated,
      missing: authHealth.missing
    };

    // Check installed tools
    this.info('Checking installed development tools...');
    for (const [category, tool] of Object.entries(this.managedTools)) {
      const installed = await this.getInstalledVersions(category);
      const categoryHealth = {
        status: Object.keys(installed).length > 0 ? 'healthy' : 'missing',
        installed: installed,
        count: Object.keys(installed).length
      };

      health.categories[category] = categoryHealth;

      if (Object.keys(installed).length > 0) {
        console.log(`  ✅ ${tool.name}: ${Object.keys(installed).length} packages`);
      } else {
        console.log(`  ⚠️  ${tool.name}: No packages found`);
      }
    }

    // Generate recommendations
    if (prereqHealth.missing.length > 0) {
      health.recommendations.push({
        type: 'critical',
        message: `Missing system prerequisites: ${prereqHealth.missing.join(', ')}`,
        action: 'Run: ctdeck bootstrap'
      });
    }

    if (authHealth.missing.length > 0) {
      health.recommendations.push({
        type: 'important',
        message: `Missing authentication: ${authHealth.missing.join(', ')}`,
        action: 'Run: ctdeck auth setup'
      });
    }

    // Check for empty tool categories
    Object.entries(health.categories).forEach(([category, status]) => {
      if (status.count === 0 && category !== 'prerequisites' && category !== 'authentication') {
        health.recommendations.push({
          type: 'suggestion',
          message: `No ${this.managedTools[category]?.name} installed`,
          action: 'Run: ctdeck install-list (to see available stacks)'
        });
      }
    });

    // Determine overall health
    const criticalIssues = health.recommendations.filter(r => r.type === 'critical').length;
    const importantIssues = health.recommendations.filter(r => r.type === 'important').length;

    if (criticalIssues > 0) {
      health.overall = 'critical';
    } else if (importantIssues > 0) {
      health.overall = 'needs_attention';
    } else {
      health.overall = 'healthy';
    }

    // Save health report
    try {
      writeFileSync(this.healthFile, JSON.stringify(health, null, 2));
    } catch (error) {
      this.warn(`Could not save health report: ${error.message}`);
    }

    // Show summary
    console.log(chalk.blue('\n📊 Health Check Summary:'));
    const statusIcon = health.overall === 'healthy' ? '✅' :
                      health.overall === 'needs_attention' ? '⚠️' : '❌';
    console.log(`${statusIcon} Overall Status: ${health.overall.toUpperCase()}`);

    if (health.recommendations.length > 0) {
      console.log(chalk.blue('\n💡 Recommendations:'));
      health.recommendations.forEach(rec => {
        const icon = rec.type === 'critical' ? '🚨' : rec.type === 'important' ? '⚠️' : '💡';
        console.log(`${icon} ${rec.message}`);
        console.log(`   Action: ${rec.action}`);
      });
    }

    return health;
  }

  // Backup current configuration
  async backupConfig() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = join(this.backupDir, `ctdeck-backup-${timestamp}`);

    this.log('🗄️ Creating configuration backup...');

    try {
      mkdirSync(backupPath, { recursive: true });

      // Backup ctdeck directory (excluding backups)
      const ctdeckFiles = readdirSync(this.ctdeckDir).filter(f => f !== 'manage');

      for (const file of ctdeckFiles) {
        const sourcePath = join(this.ctdeckDir, file);
        const targetPath = join(backupPath, file);

        if (statSync(sourcePath).isDirectory()) {
          execSync(`cp -r "${sourcePath}" "${targetPath}"`, { stdio: 'ignore' });
        } else {
          execSync(`cp "${sourcePath}" "${targetPath}"`, { stdio: 'ignore' });
        }
      }

      // Create backup manifest
      const manifest = {
        timestamp: new Date().toISOString(),
        version: this.version,
        backup_path: backupPath,
        contents: ctdeckFiles
      };

      writeFileSync(join(backupPath, 'manifest.json'), JSON.stringify(manifest, null, 2));

      this.log(`✅ Backup created: ${backupPath}`);
      return { success: true, path: backupPath };

    } catch (error) {
      this.error(`Backup failed: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  // List available backups
  listBackups() {
    if (!existsSync(this.backupDir)) {
      console.log(chalk.yellow('No backups found.'));
      return [];
    }

    const backups = readdirSync(this.backupDir)
      .filter(f => f.startsWith('ctdeck-backup-'))
      .map(f => {
        const backupPath = join(this.backupDir, f);
        const manifestPath = join(backupPath, 'manifest.json');

        if (existsSync(manifestPath)) {
          try {
            const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
            return {
              name: f,
              path: backupPath,
              timestamp: manifest.timestamp,
              version: manifest.version
            };
          } catch {
            return { name: f, path: backupPath, timestamp: null, version: null };
          }
        }
        return { name: f, path: backupPath, timestamp: null, version: null };
      })
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

    console.log(chalk.blue('📋 Available Configuration Backups:\n'));

    if (backups.length === 0) {
      console.log(chalk.yellow('No backups found.'));
    } else {
      backups.forEach((backup, index) => {
        const date = backup.timestamp ? new Date(backup.timestamp).toLocaleString() : 'Unknown date';
        console.log(`${index + 1}. ${backup.name}`);
        console.log(`   Date: ${date}`);
        console.log(`   Version: ${backup.version || 'Unknown'}`);
        console.log(`   Path: ${backup.path}`);
        console.log();
      });
    }

    return backups;
  }

  // Cleanup unused tools and old backups
  async cleanup() {
    console.log(chalk.blue('🧹 Cleaning up development environment...'));
    console.log(chalk.blue('=' .repeat(50)));

    const results = {
      backups_cleaned: 0,
      cache_cleared: false,
      temp_files_removed: 0
    };

    // Clean old backups (keep last 5)
    this.info('Cleaning old backups...');
    const backups = this.listBackups();

    if (backups.length > 5) {
      const toRemove = backups.slice(5);
      for (const backup of toRemove) {
        try {
          execSync(`rm -rf "${backup.path}"`, { stdio: 'ignore' });
          results.backups_cleaned++;
        } catch (error) {
          this.warn(`Could not remove backup ${backup.name}: ${error.message}`);
        }
      }
      this.log(`✅ Cleaned ${results.backups_cleaned} old backups`);
    } else {
      this.info('No old backups to clean');
    }

    // Clear npm cache
    this.info('Clearing npm cache...');
    try {
      execSync('npm cache clean --force', { stdio: 'ignore' });
      results.cache_cleared = true;
      this.log('✅ npm cache cleared');
    } catch (error) {
      this.warn(`Could not clear npm cache: ${error.message}`);
    }

    // Clean Homebrew if available
    if (this.commandExists('brew')) {
      this.info('Cleaning Homebrew...');
      try {
        execSync('brew cleanup', { stdio: 'ignore' });
        this.log('✅ Homebrew cleaned');
      } catch (error) {
        this.warn(`Could not clean Homebrew: ${error.message}`);
      }
    }

    console.log(chalk.green('\n🎉 Cleanup completed!'));
    return results;
  }

  // Generate intelligent recommendations
  async generateRecommendations() {
    console.log(chalk.blue('🧠 Generating intelligent tool recommendations...'));

    const recommendations = {
      timestamp: new Date().toISOString(),
      suggestions: []
    };

    // Check current health to base recommendations on
    const health = existsSync(this.healthFile)
      ? JSON.parse(readFileSync(this.healthFile, 'utf8'))
      : await this.healthCheck();

    // Analyze installation patterns
    const installStatus = join(this.ctdeckDir, 'install', 'install-status.json');
    let installedStacks = {};

    if (existsSync(installStatus)) {
      installedStacks = JSON.parse(readFileSync(installStatus, 'utf8'));
    }

    // Generate context-aware recommendations
    if (Object.keys(installedStacks).length === 0) {
      recommendations.suggestions.push({
        type: 'setup',
        priority: 'high',
        title: 'Get started with AI development',
        description: 'Install the complete AI development stack to enable AI-enhanced coding',
        action: 'ctdeck install ai-stack',
        benefits: ['Claude Code integration', 'MCP servers for development', 'AI-enhanced VS Code extensions']
      });
    }

    // Check for incomplete stacks
    Object.entries(installedStacks).forEach(([stack, status]) => {
      if (!status.installed) {
        const failedComponents = Object.entries(status.components || {})
          .filter(([_, success]) => !success)
          .map(([comp, _]) => comp);

        if (failedComponents.length > 0) {
          recommendations.suggestions.push({
            type: 'repair',
            priority: 'medium',
            title: `Complete ${stack} installation`,
            description: `Some components failed during installation: ${failedComponents.join(', ')}`,
            action: `ctdeck install ${stack}`,
            benefits: ['Complete development stack', 'Resolve installation issues']
          });
        }
      }
    });

    // VS Code specific recommendations
    if (this.commandExists('code')) {
      try {
        const extensions = execSync('code --list-extensions', { encoding: 'utf8' });
        if (!extensions.includes('anthropic.claude-code')) {
          recommendations.suggestions.push({
            type: 'enhancement',
            priority: 'medium',
            title: 'Enable Claude Code in VS Code',
            description: 'Add Claude AI assistance directly in your VS Code editor',
            action: 'ctdeck install claude-code',
            benefits: ['AI code completion', 'Context-aware suggestions', 'Integrated development workflow']
          });
        }
      } catch (error) {
        // VS Code not working properly
      }
    }

    // Development workflow recommendations
    const authFile = join(this.ctdeckDir, 'auth', 'auth-status.json');
    if (existsSync(authFile)) {
      try {
        const authStatus = JSON.parse(readFileSync(authFile, 'utf8'));

        if (authStatus.github?.authenticated && !authStatus.claude?.authenticated) {
          recommendations.suggestions.push({
            type: 'authentication',
            priority: 'high',
            title: 'Complete Claude authentication',
            description: 'Enable Claude AI features by adding your API key',
            action: 'ctdeck auth setup',
            benefits: ['AI-powered development', 'Claude Code features', 'Enhanced productivity']
          });
        }
      } catch (error) {
        // Auth file exists but not readable
      }
    }

    // Save recommendations
    try {
      writeFileSync(this.recommendationsFile, JSON.stringify(recommendations, null, 2));
    } catch (error) {
      this.warn(`Could not save recommendations: ${error.message}`);
    }

    // Display recommendations
    console.log(chalk.blue('\n💡 Personalized Recommendations:\n'));

    if (recommendations.suggestions.length === 0) {
      console.log(chalk.green('🎉 Your development environment is well-configured!'));
      console.log('No specific recommendations at this time.');
    } else {
      recommendations.suggestions.forEach((rec, index) => {
        const priorityIcon = rec.priority === 'high' ? '🚨' : rec.priority === 'medium' ? '⚠️' : '💡';

        console.log(`${priorityIcon} ${rec.title}`);
        console.log(`   ${rec.description}`);
        console.log(`   ${chalk.blue('Action:')} ${rec.action}`);
        console.log(`   ${chalk.dim('Benefits:')} ${rec.benefits.join(', ')}`);
        console.log();
      });
    }

    return recommendations;
  }
}

// CLI setup
const program = new Command();
const manager = new MaintenanceManager();

program
  .name('ctdeck-manage')
  .description('ctdeck Maintenance & Intelligence Manager')
  .version(manager.version);

// Update all tools
program
  .command('update')
  .description('Update all development tools to latest versions')
  .action(async () => {
    const results = await manager.updateAll();
    const successful = Object.values(results).filter(r => r.success).length;
    const total = Object.keys(results).length;

    console.log(chalk.green(`\n🎉 Update completed: ${successful}/${total} categories updated successfully`));
  });

// Check for updates
program
  .command('check-updates')
  .description('Check for available updates without installing')
  .action(async () => {
    await manager.checkUpdates();
  });

// Health check
program
  .command('health-check')
  .alias('health')
  .description('Comprehensive development environment health check')
  .action(async () => {
    const health = await manager.healthCheck();
    process.exit(health.overall === 'critical' ? 1 : 0);
  });

// Backup configuration
program
  .command('backup-config')
  .alias('backup')
  .description('Backup current ctdeck configuration')
  .action(async () => {
    const result = await manager.backupConfig();
    process.exit(result.success ? 0 : 1);
  });

// List backups
program
  .command('list-backups')
  .description('List all available configuration backups')
  .action(() => {
    manager.listBackups();
  });

// Cleanup
program
  .command('cleanup')
  .description('Remove unused tools, old backups, and clear caches')
  .action(async () => {
    await manager.cleanup();
  });

// Generate recommendations
program
  .command('recommend')
  .alias('recommendations')
  .description('Generate intelligent tool recommendations')
  .action(async () => {
    await manager.generateRecommendations();
  });

program.parse();