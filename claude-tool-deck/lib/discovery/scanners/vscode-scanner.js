import { execSync } from 'child_process';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import os from 'os';

export class VSCodeScanner {
  constructor() {
    this.name = 'VSCode Extension Scanner';
    this.category = 'vscode-extension';
    this.version = '1.0.0';

    // Focus on AI-related extensions
    this.aiKeywords = [
      'claude', 'copilot', 'ai', 'assistant', 'autocomplete',
      'continue', 'codeium', 'tabnine', 'anthropic'
    ];
  }

  async scan() {
    const startTime = Date.now();
    const results = {
      vscodeExtensions: {
        ai_related: [],
        total: 0,
        installed_path: null
      },
      status: 'success',
      duration: 0
    };

    try {
      // Check if VSCode is installed
      const vscodeInfo = this.detectVSCodeInstallation();
      if (!vscodeInfo.installed) {
        results.status = 'not_installed';
        results.duration = Date.now() - startTime;
        return results;
      }

      // Get installed extensions
      const extensions = await this.getInstalledExtensions();
      const aiExtensions = this.filterAIExtensions(extensions);

      results.vscodeExtensions = {
        ai_related: aiExtensions,
        total: extensions.length,
        installed_path: vscodeInfo.path
      };

      results.duration = Date.now() - startTime;
      return results;
    } catch (error) {
      return {
        vscodeExtensions: { ai_related: [], total: 0, installed_path: null },
        status: 'error',
        error: error.message,
        duration: Date.now() - startTime
      };
    }
  }

  detectVSCodeInstallation() {
    const possiblePaths = [];

    if (process.platform === 'darwin') {
      possiblePaths.push(
        '/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code',
        '/usr/local/bin/code'
      );
    } else if (process.platform === 'win32') {
      possiblePaths.push(
        join(os.homedir(), 'AppData', 'Local', 'Programs', 'Microsoft VS Code', 'bin', 'code.cmd'),
        'C:\\Program Files\\Microsoft VS Code\\bin\\code.cmd'
      );
    } else {
      possiblePaths.push(
        '/usr/bin/code',
        '/snap/bin/code',
        '/usr/local/bin/code'
      );
    }

    for (const path of possiblePaths) {
      if (existsSync(path)) {
        return { installed: true, path };
      }
    }

    // Try to find via command line
    try {
      execSync('code --version', { stdio: 'ignore' });
      return { installed: true, path: 'code' };
    } catch {
      return { installed: false, path: null };
    }
  }

  async getInstalledExtensions() {
    try {
      const output = execSync('code --list-extensions --show-versions', {
        encoding: 'utf8',
        timeout: 5000
      });

      return output.trim().split('\n')
        .filter(line => line.trim())
        .map(line => {
          const [id, version] = line.split('@');
          const [publisher, name] = id.split('.');
          return { id, name, publisher, version };
        });
    } catch (error) {
      // Fallback: try to read from extensions directory
      return this.getExtensionsFromDirectory();
    }
  }

  getExtensionsFromDirectory() {
    const homeDir = os.homedir();
    const extensionsPaths = [];

    if (process.platform === 'darwin') {
      extensionsPaths.push(join(homeDir, '.vscode', 'extensions'));
    } else if (process.platform === 'win32') {
      extensionsPaths.push(join(homeDir, '.vscode', 'extensions'));
    } else {
      extensionsPaths.push(join(homeDir, '.vscode', 'extensions'));
    }

    const extensions = [];

    for (const extensionsPath of extensionsPaths) {
      if (existsSync(extensionsPath)) {
        try {
          const dirs = readdirSync(extensionsPath);

          for (const dir of dirs) {
            const match = dir.match(/^(.+?)\.(.+?)-(.+)$/);
            if (match) {
              const [, publisher, name, version] = match;
              extensions.push({
                id: `${publisher}.${name}`,
                name,
                publisher,
                version
              });
            }
          }
        } catch (error) {
          console.warn(`Warning: Could not read extensions from ${extensionsPath}: ${error.message}`);
        }
        break; // Use first found directory
      }
    }

    return extensions;
  }

  filterAIExtensions(extensions) {
    return extensions.filter(ext => {
      const searchText = `${ext.id} ${ext.name}`.toLowerCase();
      return this.aiKeywords.some(keyword => searchText.includes(keyword));
    });
  }

  async validate() {
    const startTime = Date.now();
    try {
      const vscodeInfo = this.detectVSCodeInstallation();

      return {
        functional: vscodeInfo.installed,
        accessible: vscodeInfo.installed,
        configured: vscodeInfo.installed,
        duration: Date.now() - startTime,
        requirements: ['VSCode installation', 'Command line access']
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