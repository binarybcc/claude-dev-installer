#!/bin/bash

# Claude Development Environment - Web Installer
# Downloads and installs the complete package

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration - UPDATE THESE WITH REAL URLs WHEN HOSTED
GITHUB_REPO="[username]/claude-dev-installer"  # TO BE UPDATED
RELEASE_TAG="v1.0.0"
ZIP_URL="https://github.com/${GITHUB_REPO}/releases/download/${RELEASE_TAG}/claude-dev-installer-v1.0.0.zip"
TEMP_DIR="/tmp/claude-dev-installer-$$"
PACKAGE_NAME="claude-dev-installer-package"

log() {
    echo -e "${GREEN}[$(date +'%H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[$(date +'%H:%M:%S')] ERROR:${NC} $1"
}

info() {
    echo -e "${BLUE}[$(date +'%H:%M:%S')] INFO:${NC} $1"
}

cleanup() {
    if [[ -d "$TEMP_DIR" ]]; then
        rm -rf "$TEMP_DIR"
    fi
}

trap cleanup EXIT

main() {
    echo "🚀 Claude Development Environment - Web Installer"
    echo "================================================="
    echo
    
    # Check if we're on macOS
    if [[ "$OSTYPE" != "darwin"* ]]; then
        error "This installer is designed for macOS only"
        exit 1
    fi
    
    # Check for required tools
    if ! command -v curl >/dev/null 2>&1; then
        error "curl is required but not installed"
        exit 1
    fi
    
    if ! command -v unzip >/dev/null 2>&1; then
        error "unzip is required but not installed"
        exit 1
    fi
    
    log "📥 Downloading Claude Development Environment installer..."
    
    # Create temporary directory
    mkdir -p "$TEMP_DIR"
    cd "$TEMP_DIR"
    
    # Download the package
    if curl -L -f "$ZIP_URL" -o "claude-dev-installer.zip"; then
        log "✅ Package downloaded successfully"
    else
        error "Failed to download installer package"
        echo "   URL: $ZIP_URL"
        echo "   This may mean the package hasn't been published yet"
        echo
        echo "💡 Alternative: Download manually from GitHub releases"
        exit 1
    fi
    
    # Extract the package
    info "📦 Extracting installer package..."
    unzip -q "claude-dev-installer.zip"
    
    if [[ ! -d "$PACKAGE_NAME" ]]; then
        error "Package extraction failed - directory not found"
        exit 1
    fi
    
    # Run the installer
    cd "$PACKAGE_NAME"
    chmod +x install.sh
    
    log "🚀 Running Claude Development Environment installer..."
    echo
    ./install.sh
    
    log "✅ Web installation complete!"
}

# Show usage if called with --help
if [[ "$1" == "--help" || "$1" == "-h" ]]; then
    echo "Claude Development Environment Web Installer"
    echo
    echo "Usage:"
    echo "  curl -fsSL [URL] | bash                    # Install directly"
    echo "  bash <(curl -fsSL [URL])                   # Alternative syntax"
    echo "  curl -fsSL [URL] -o install.sh && bash install.sh  # Download first"
    echo
    echo "This installer will:"
    echo "  - Download the complete installer package"
    echo "  - Extract and run the main installer"
    echo "  - Set up Claude development environment"
    echo
    echo "Manual installation:"
    echo "  1. Download: https://github.com/${GITHUB_REPO}/releases/latest"
    echo "  2. Extract the ZIP file"
    echo "  3. Run: ./claude-dev-installer-package/install.sh"
    echo
    exit 0
fi

main "$@"