#!/bin/bash

# ctdeck-bootstrap: System Prerequisites Installer
# Purpose: Prepare fresh macOS installations for development environment setup
# Scope: System-level prerequisites ONLY (no user choices, fully automated)
# Version: 2.0.0-alpha

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
BOOTSTRAP_VERSION="2.0.0-alpha"
NODE_VERSION="20" # LTS
PYTHON_VERSION="3.12"

# System detection
OS_VERSION=$(sw_vers -productVersion)
ARCH=$(uname -m)
USER_HOME="$HOME"

# Logging functions
log() {
    echo -e "${GREEN}[$(date +'%H:%M:%S')] BOOTSTRAP:${NC} $1"
}

warn() {
    echo -e "${YELLOW}[$(date +'%H:%M:%S')] BOOTSTRAP WARNING:${NC} $1"
}

error() {
    echo -e "${RED}[$(date +'%H:%M:%S')] BOOTSTRAP ERROR:${NC} $1"
}

info() {
    echo -e "${BLUE}[$(date +'%H:%M:%S')] BOOTSTRAP INFO:${NC} $1"
}

debug() {
    if [[ "${CTDECK_DEBUG:-}" == "1" ]]; then
        echo -e "${CYAN}[$(date +'%H:%M:%S')] BOOTSTRAP DEBUG:${NC} $1"
    fi
}

# System validation
validate_macos() {
    log "🍎 Validating macOS system..."

    if [[ "$OSTYPE" != "darwin"* ]]; then
        error "This bootstrap tool is designed for macOS only"
        exit 1
    fi

    # Check minimum macOS version (10.15 Catalina)
    local major_version=$(echo "$OS_VERSION" | cut -d. -f1)
    local minor_version=$(echo "$OS_VERSION" | cut -d. -f2)

    if [[ "$major_version" -lt 10 ]] || [[ "$major_version" -eq 10 && "$minor_version" -lt 15 ]]; then
        error "macOS 10.15 (Catalina) or later required. Found: $OS_VERSION"
        exit 1
    fi

    log "✅ macOS $OS_VERSION ($ARCH) validated"
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Install Xcode Command Line Tools
install_command_line_tools() {
    log "🛠️ Checking Xcode Command Line Tools..."

    # Check if already installed
    if xcode-select -p >/dev/null 2>&1; then
        log "✅ Xcode Command Line Tools already installed"
        return 0
    fi

    info "Installing Xcode Command Line Tools..."
    info "📋 This may prompt for admin password and take several minutes"

    # Install command line tools
    xcode-select --install 2>/dev/null || true

    # Wait for installation to complete
    local timeout=300 # 5 minutes
    local elapsed=0

    while ! xcode-select -p >/dev/null 2>&1; do
        if [[ $elapsed -gt $timeout ]]; then
            error "Xcode Command Line Tools installation timed out"
            error "Please install manually: xcode-select --install"
            exit 1
        fi

        echo -n "."
        sleep 5
        elapsed=$((elapsed + 5))
    done

    log "✅ Xcode Command Line Tools installed"
}

# Install Homebrew
install_homebrew() {
    log "🍺 Checking Homebrew..."

    if command_exists brew; then
        local brew_version=$(brew --version | head -1 | cut -d' ' -f2)
        log "✅ Homebrew already installed (version $brew_version)"
        return 0
    fi

    info "Installing Homebrew..."
    info "📋 This may prompt for admin password"

    # Install Homebrew
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

    # Add Homebrew to PATH for this session
    if [[ "$ARCH" == "arm64" ]]; then
        # Apple Silicon
        eval "$(/opt/homebrew/bin/brew shellenv)"
    else
        # Intel
        eval "$(/usr/local/bin/brew shellenv)"
    fi

    # Verify installation
    if command_exists brew; then
        local brew_version=$(brew --version | head -1 | cut -d' ' -f2)
        log "✅ Homebrew installed (version $brew_version)"
    else
        error "Homebrew installation failed"
        exit 1
    fi
}

# Update Homebrew and install essential packages
setup_homebrew_essentials() {
    log "📦 Setting up Homebrew essentials..."

    # Update Homebrew
    info "Updating Homebrew..."
    brew update >/dev/null 2>&1 || warn "Homebrew update failed (continuing anyway)"

    # Install essential tools that might be missing
    local essentials=("curl" "git" "wget" "jq")

    for tool in "${essentials[@]}"; do
        if ! command_exists "$tool"; then
            info "Installing $tool..."
            brew install "$tool" >/dev/null 2>&1 || warn "Failed to install $tool"
        else
            debug "$tool already available"
        fi
    done

    log "✅ Homebrew essentials ready"
}

# Install Node.js
install_nodejs() {
    log "🟢 Checking Node.js..."

    if command_exists node; then
        local current_version=$(node --version | sed 's/v//')
        local major_version=$(echo "$current_version" | cut -d. -f1)

        if [[ "$major_version" -ge "$NODE_VERSION" ]]; then
            log "✅ Node.js already installed (version $current_version)"
            return 0
        else
            warn "Node.js version $current_version found, but version $NODE_VERSION+ recommended"
            info "Installing Node.js $NODE_VERSION LTS..."
        fi
    else
        info "Installing Node.js $NODE_VERSION LTS..."
    fi

    # Install Node.js via Homebrew
    brew install "node@$NODE_VERSION" >/dev/null 2>&1 || {
        # Fallback to regular node if versioned install fails
        brew install node >/dev/null 2>&1 || {
            error "Failed to install Node.js"
            exit 1
        }
    }

    # Verify installation
    if command_exists node && command_exists npm; then
        local node_version=$(node --version)
        local npm_version=$(npm --version)
        log "✅ Node.js $node_version and npm $npm_version installed"
    else
        error "Node.js installation verification failed"
        exit 1
    fi
}

# Install Python
install_python() {
    log "🐍 Checking Python..."

    # Check if Python 3.12+ is available
    if command_exists python3; then
        local current_version=$(python3 --version 2>&1 | cut -d' ' -f2)
        local major_version=$(echo "$current_version" | cut -d. -f1)
        local minor_version=$(echo "$current_version" | cut -d. -f2)

        if [[ "$major_version" -eq 3 && "$minor_version" -ge 12 ]]; then
            log "✅ Python already installed (version $current_version)"
            return 0
        else
            info "Python $current_version found, installing Python $PYTHON_VERSION..."
        fi
    else
        info "Installing Python $PYTHON_VERSION..."
    fi

    # Install Python via Homebrew
    brew install "python@$PYTHON_VERSION" >/dev/null 2>&1 || {
        # Fallback to regular python if versioned install fails
        brew install python >/dev/null 2>&1 || {
            error "Failed to install Python"
            exit 1
        }
    }

    # Verify installation
    if command_exists python3 && command_exists pip3; then
        local python_version=$(python3 --version 2>&1)
        local pip_version=$(pip3 --version | cut -d' ' -f2)
        log "✅ $python_version and pip $pip_version installed"
    else
        error "Python installation verification failed"
        exit 1
    fi
}

# Setup shell environment
setup_shell_environment() {
    log "🐚 Setting up shell environment..."

    local shell_config=""
    local current_shell=$(basename "$SHELL")

    case "$current_shell" in
        "bash")
            shell_config="$HOME/.bash_profile"
            ;;
        "zsh")
            shell_config="$HOME/.zshrc"
            ;;
        *)
            warn "Unknown shell: $current_shell, skipping shell configuration"
            return 0
            ;;
    esac

    info "Configuring $current_shell ($shell_config)..."

    # Backup existing config
    if [[ -f "$shell_config" ]]; then
        cp "$shell_config" "$shell_config.ctdeck-bootstrap.backup.$(date +%s)"
        debug "Backed up existing $shell_config"
    fi

    # Add Homebrew to PATH (if not already there)
    local homebrew_path=""
    if [[ "$ARCH" == "arm64" ]]; then
        homebrew_path="/opt/homebrew/bin"
    else
        homebrew_path="/usr/local/bin"
    fi

    if ! grep -q "$homebrew_path" "$shell_config" 2>/dev/null; then
        echo "" >> "$shell_config"
        echo "# Added by ctdeck-bootstrap" >> "$shell_config"
        echo "export PATH=\"$homebrew_path:\$PATH\"" >> "$shell_config"
        debug "Added Homebrew to PATH in $shell_config"
    fi

    # Source the configuration for current session
    source "$shell_config" 2>/dev/null || true

    log "✅ Shell environment configured"
}

# Verify all installations
verify_installations() {
    log "🔍 Verifying all installations..."

    local verification_failed=false

    # Check each required tool
    local tools=("git" "curl" "node" "npm" "python3" "pip3" "brew")

    for tool in "${tools[@]}"; do
        if command_exists "$tool"; then
            debug "✅ $tool available"
        else
            error "❌ $tool not available"
            verification_failed=true
        fi
    done

    if [[ "$verification_failed" == "true" ]]; then
        error "Installation verification failed"
        exit 1
    fi

    log "✅ All system prerequisites verified"
}

# Show completion status
show_completion() {
    echo
    echo -e "${GREEN}🎉 ctdeck-bootstrap completed successfully!${NC}"
    echo
    echo "📋 Installed System Prerequisites:"
    echo "   ✅ Xcode Command Line Tools"
    echo "   ✅ Homebrew $(brew --version | head -1 | cut -d' ' -f2)"
    echo "   ✅ Node.js $(node --version) + npm $(npm --version)"
    echo "   ✅ Python $(python3 --version 2>&1 | cut -d' ' -f2) + pip $(pip3 --version | cut -d' ' -f2)"
    echo "   ✅ Essential tools (git, curl, wget, jq)"
    echo
    echo "🔄 Next Steps:"
    echo "   1. Restart terminal or run: source ~/.$(basename $SHELL)rc"
    echo "   2. Run: ctdeck auth setup (for service authentication)"
    echo "   3. Run: ctdeck status (to verify environment)"
    echo
    echo "📖 Your fresh macOS installation now has the basic development prerequisites!"
}

# Main bootstrap flow
main() {
    echo -e "${BLUE}🚀 ctdeck-bootstrap v$BOOTSTRAP_VERSION${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo "📋 Preparing fresh macOS installation for development environment setup"
    echo

    validate_macos
    install_command_line_tools
    install_homebrew
    setup_homebrew_essentials
    install_nodejs
    install_python
    setup_shell_environment
    verify_installations
    show_completion
}

# Handle interrupts gracefully
trap 'echo -e "\n${RED}Bootstrap interrupted by user${NC}"; exit 1' INT

# Run main function with all arguments
main "$@"