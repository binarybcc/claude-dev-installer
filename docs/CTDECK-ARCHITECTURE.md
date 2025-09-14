# ctdeck Architecture: Complete Development Environment Lifecycle Manager

*Version: 2.0 - Multi-Tool Architecture*
*Date: 2025-09-13*
*Status: Architecture Defined, Implementation Phase 1 Complete*

## 🎯 Vision Statement

**ctdeck** is a complete development environment lifecycle manager that takes developers from a fresh macOS installation (new Mac or clean OS reinstall) to a fully configured AI-enhanced development environment, with ongoing maintenance and intelligent tool management.

## 🏗️ Architecture Overview

ctdeck employs a **modular multi-tool architecture** with natural break points for user interaction and system boundaries:

```
┌─────────────────────────────────────────────────────────────┐
│                        ctdeck (Main Orchestrator)           │
├─────────────────────────────────────────────────────────────┤
│  ctdeck-bootstrap  │  ctdeck-auth  │  ctdeck-install  │  ctdeck-manage  │
│  System Prep       │  Authentication │  Tool Install   │  Maintenance    │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 Tool Architecture

### **Core Tool: `ctdeck`** (Main Orchestrator)
**Role**: Command router and overall system coordinator

```bash
ctdeck status                    # Overall system health
ctdeck --help                    # Show available sub-tools
ctdeck bootstrap                 # Delegates to ctdeck-bootstrap
ctdeck auth setup               # Delegates to ctdeck-auth
ctdeck install ai-stack         # Delegates to ctdeck-install
ctdeck discover                 # Uses integrated CTDiscovery code
ctdeck init                     # Project initialization
```

**Current Implementation Status**: ✅ **Phase 1 Complete**
- Discovery engine with CTDiscovery integration
- Project initialization (`.claude.json`, `CLAUDE.md` generation)
- Basic CLI command structure
- Integration with claude-dev-installer

---

### **Sub-tool 1: `ctdeck-bootstrap`** (System Prerequisites)
**Role**: Minimal system preparation on fresh OS installations

**Scope**: System-level prerequisites only (90% developer consensus)
```bash
# What it installs:
✅ Homebrew (macOS package manager)
✅ Command Line Tools (git, curl, basic dev tools)
✅ Node.js LTS (currently v20 - needed for modern dev)
✅ Python 3.12 (current recommended - widely needed)
✅ Basic shell improvements (PATH, etc.)

# What it DOESN'T install (user choice):
❌ IDEs (VS Code, Cursor, Neovim - user preference)
❌ Claude-specific tools (requires authentication)
❌ MCP servers (user preferences)
❌ Language-specific frameworks (project-dependent)
```

**User Interaction**: None (fully automated)
**Prerequisites**: Fresh macOS system (new Mac or after clean OS reinstall)
**Implementation Status**: 🔄 **Planned for Phase 2**

---

### **Sub-tool 2: `ctdeck-auth`** (Authentication Orchestrator)
**Role**: Handle all service authentications with secure credential storage

**Break Point Rationale**: Authentication requires user interaction and cannot be automated

```bash
ctdeck-auth github              # Interactive GitHub CLI setup
ctdeck-auth claude              # Interactive Claude API key setup
ctdeck-auth context7            # Interactive Context7 service setup
ctdeck-auth status              # Show authentication status
ctdeck-auth repair <service>    # Fix broken authentication
ctdeck-auth keychain            # Manage stored credentials
```

**User Interaction**: High (interactive for each service)
**Prerequisites**: System tools (from ctdeck-bootstrap)
**Implementation Status**: 🔄 **Planned for Phase 2**

---

### **Sub-tool 3: `ctdeck-install`** (Tool Installation Manager)
**Role**: Install and configure development tools post-authentication

**Break Point Rationale**: Requires user choices and authenticated services

```bash
ctdeck-install claude-code      # Install & configure Claude Code
ctdeck-install vscode           # Install VS Code + AI extensions
ctdeck-install mcp-stack        # Install 5 core MCP servers
ctdeck-install ai-agents        # Install 54 AI agents
ctdeck-install custom <tool>    # Install user-specified tools
ctdeck-install list-available   # Show installable tools
```

**User Interaction**: Medium (tool choices and configuration)
**Prerequisites**: Authentication (from ctdeck-auth)
**Implementation Status**: 🔄 **Planned for Phase 3**

---

### **Sub-tool 4: `ctdeck-manage`** (Maintenance & Intelligence)
**Role**: Ongoing maintenance, updates, and intelligent recommendations

```bash
ctdeck-manage update            # Update all tools to latest
ctdeck-manage upgrade           # Upgrade to newer major versions
ctdeck-manage health-check      # Comprehensive system diagnostic
ctdeck-manage cleanup           # Remove unused/outdated tools
ctdeck-manage conflicts         # Detect and resolve tool conflicts
ctdeck-manage recommend         # Intelligent tool recommendations
ctdeck-manage backup-config     # Backup current configuration
ctdeck-manage restore-config    # Restore from backup
ctdeck-manage sync-machines     # Sync config across machines
```

**User Interaction**: Low (confirmations for major changes)
**Prerequisites**: Installed development environment
**Implementation Status**: 🔄 **Planned for Phase 4**

## 🚦 Natural Break Points

### **Break Point 1: System vs User Tools**
```
ctdeck-bootstrap → System prerequisites (automated)
                ↓
              [USER CHOOSES TO CONTINUE]
                ↓
ctdeck-auth    → User authentication (interactive)
```

### **Break Point 2: Authentication Boundary**
```
ctdeck-auth    → Service authentication (requires user input)
                ↓
              [SERVICES AUTHENTICATED]
                ↓
ctdeck-install → Tool installation (requires authenticated services)
```

### **Break Point 3: Installation vs Maintenance**
```
ctdeck-install → Fresh tool installation (one-time setup)
                ↓
              [ENVIRONMENT ESTABLISHED]
                ↓
ctdeck-manage  → Ongoing maintenance (lifecycle management)
```

## 📊 Tool Responsibility Matrix

| Tool | Scope | User Interaction | Prerequisites | Frequency |
|------|-------|------------------|---------------|-----------|
| `ctdeck-bootstrap` | System tools only | None (automated) | Fresh macOS | Once per machine |
| `ctdeck-auth` | Service authentication | High (interactive) | System tools | Once per service |
| `ctdeck-install` | Dev tool installation | Medium (choices) | Authentication | Per tool/stack |
| `ctdeck-manage` | Ongoing maintenance | Low (confirmations) | Installed tools | Regular/as-needed |

## 🎯 Design Principles

### **1. Respect User Choice**
```bash
# ✅ Good: Offer options
ctdeck-install editor           # Asks: VS Code, Cursor, or skip?

# ❌ Bad: Force decisions
ctdeck-install vscode          # Forces VS Code on user
```

### **2. Clear Separation of Concerns**
- **System-level**: No user interaction needed (automated)
- **User-level**: Requires choices and authentication (interactive)
- **Maintenance**: Ongoing care with minimal interruption

### **3. Fail-Safe Defaults**
- Safe defaults when user doesn't choose
- Always allow override and customization
- Never break existing working setups
- Graceful degradation when tools are missing

### **4. Modular Architecture Benefits**
- **Independent Development**: Each tool can be developed separately
- **Testing Isolation**: Each tool can be tested independently
- **User Control**: Users can skip tools they don't need
- **Maintenance**: Easier to maintain smaller, focused tools

## 🚀 Development Roadmap

### **Phase 1: Foundation** ✅ **COMPLETE**
- [x] Main ctdeck orchestrator with discovery
- [x] CTDiscovery integration for tool scanning
- [x] Project initialization (`.claude.json`, `CLAUDE.md`)
- [x] Integration with claude-dev-installer
- [x] Basic CLI command structure

### **Phase 2: Bootstrap + Authentication** 🔄 **NEXT**
- [ ] `ctdeck-bootstrap` for system prerequisites
- [ ] `ctdeck-auth` for service authentication
- [ ] Secure credential storage (keychain integration)
- [ ] Cross-platform bootstrap support

### **Phase 3: Installation Management** 🔄 **PLANNED**
- [ ] `ctdeck-install` for tool installation
- [ ] MCP server individual management
- [ ] VS Code/Claude Code automated setup
- [ ] Custom tool installation framework

### **Phase 4: Intelligence & Maintenance** 🔄 **FUTURE**
- [ ] `ctdeck-manage` for ongoing maintenance
- [ ] Tool conflict detection and resolution
- [ ] Intelligent recommendations engine
- [ ] Cross-machine configuration synchronization

## 🔍 Integration with Existing Systems

### **CTDiscovery Integration**
- **Purpose**: Proven cross-platform tool discovery
- **Integration**: Extract scanner modules into ctdeck core
- **Benefits**: Avoid reinventing discovery, leverage tested code

### **claude-dev-installer Integration**
- **Purpose**: Existing full environment installation
- **Integration**: ctdeck orchestrates installer components
- **Benefits**: Leverage existing 54 agents + 5 MCP servers setup

### **Claude Code Integration**
- **Purpose**: Solve local vs global configuration precedence
- **Integration**: Smart `.claude.json` merging and generation
- **Benefits**: Automatic tool visibility for Claude Code

## 📋 Success Criteria

### **Phase 1** ✅
- [x] Discovery works on clean system
- [x] Project initialization creates proper configs
- [x] Claude Code sees discovered tools
- [x] Integration with existing installer works

### **Phase 2** (Upcoming)
- [ ] Fresh macOS → working dev environment in one command
- [ ] All authentication handled securely
- [ ] No manual credential management needed

### **Phase 3** (Future)
- [ ] Individual tool management works reliably
- [ ] Conflicts detected and resolved automatically
- [ ] Tool recommendations are accurate and helpful

### **Phase 4** (Long-term)
- [ ] Zero-maintenance development environment
- [ ] Intelligent upgrades with conflict resolution
- [ ] Seamless multi-machine synchronization

## 🤔 Open Questions & Considerations

### **Technical Decisions**
1. **Knowledge Database**: How does ctdeck stay current with tool ecosystem changes?
2. **Plugin Architecture**: Should tools be pluggable for extensibility?
3. **Cloud Integration**: Should configurations sync via cloud service?

### **User Experience**
1. **Onboarding**: How to make first-time setup intuitive?
2. **Customization**: Balance between automation and user control?
3. **Error Handling**: How to recover from failed installations gracefully?

### **Ecosystem Integration**
1. **Package Managers**: How to work with Homebrew, npm, pip, etc.?
2. **Version Management**: How to handle tool version conflicts?
3. **Platform Support**: Expand beyond macOS to Linux/Windows?

---

*This architecture provides a solid foundation for iterative development while maintaining clear separation of concerns and respecting development environment best practices.*