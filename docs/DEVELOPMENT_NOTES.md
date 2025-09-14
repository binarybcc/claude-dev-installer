# Claude Tool Deck - Development Notes

## Project Overview
**Mission**: Create a unified CLI tool called `ctdeck` (Claude Tool Deck) that integrates tool discovery from CTDiscovery to make all available tools transparent to Claude Code.

## Architecture Decision
- **Primary**: Node.js for discovery engine and CLI (better AI integration, JSON handling, async operations)
- **Secondary**: Bash for installation scripts and system integration
- **Rationale**: Node.js is more maintainable, future-proof, and understood by AI coders

## Three-Part Architecture
1. **Installer** (bash) - Installation scripts and system integration
2. **Discovery Engine** (Node.js) - Core tool discovery functionality
3. **Bridge/CLI** (Node.js) - Command-line interface and configuration management

## Repository Locations
- **claude-dev-installer**: `/Users/user/Development/work/claude-dev-installer`
- **CTDiscovery source**: `/Users/user/Development/work/ClaudeToolDiscovery`
- **Branch**: `feature/claude-tool-deck`

## Development Progress

### Phase 1: Setup and Analysis ✅
- [x] Created feature branch `feature/claude-tool-deck`
- [x] Stored project context in Memory MCP
- [x] Created DEVELOPMENT_NOTES.md
- [x] Analyze CTDiscovery source code structure
- [x] Plan extraction strategy

### Phase 2: Build Core Structure ✅
- [x] Created claude-tool-deck directory structure
- [x] Built package.json with proper dependencies
- [x] Created main CLI executable (bin/ctdeck)
- [x] Extracted and adapted MCP scanner
- [x] Extracted and adapted VSCode scanner
- [x] Extracted and adapted system tools scanner
- [x] Built discovery engine core
- [x] Created configuration bridge for .claude.json and CLAUDE.md generation

### Phase 3: Core Functionality ✅
- [x] Implemented all ctdeck CLI commands (discover, init, status, list, agents, deal, shuffle)
- [x] Successfully tested tool discovery (found 13 system tools, 6 VS Code AI extensions)
- [x] Verified file generation (.claude.json, CLAUDE.md, .ctdeck-lock.json)
- [x] Created template files for project initialization

### Phase 4: Installer Integration ✅
- [x] Updated claude-dev-installer-package/install.sh
- [x] Added install_claude_tool_deck() function
- [x] Integrated ctdeck into installation flow
- [x] Updated completion message with ctdeck information

## Testing Results

### Discovery Results
- **System Tools**: 13 discovered (git, node, npm, python, docker, gh, claude, etc.)
- **VS Code Extensions**: 6 AI-related extensions detected
- **MCP Servers**: Ready for discovery (none in test environment)
- **AI Agents**: Ready for discovery (none in test environment)

### Commands Tested
- `ctdeck discover` - ✅ Working
- `ctdeck status` - ✅ Working
- `ctdeck list --category system` - ✅ Working
- `ctdeck init` - ✅ Working (generates .claude.json, CLAUDE.md, .ctdeck-lock.json)

## Architecture Evolution (Post-Discussion)

### Original Scope vs Final Vision
**Original Implementation**: Basic tool discovery and project initialization
**Final Vision**: Complete development environment lifecycle manager

### Multi-Tool Architecture Decision
Based on comprehensive analysis, ctdeck will evolve into a **4-tool ecosystem**:

1. **ctdeck** (main orchestrator) - ✅ Phase 1 Complete
2. **ctdeck-bootstrap** (system setup) - 🔄 Phase 2 Planned
3. **ctdeck-auth** (authentication) - 🔄 Phase 2 Planned
4. **ctdeck-install** (tool management) - 🔄 Phase 3 Planned
5. **ctdeck-manage** (maintenance) - 🔄 Phase 4 Planned

### Key Architectural Insights
- **Natural Break Points**: System setup → Authentication → Installation → Maintenance
- **User Interaction Boundaries**: Automated system setup vs interactive user choices
- **Modular Design**: Each tool can be developed/tested independently
- **Progressive Enhancement**: Each phase adds value without breaking previous phases

### Integration Strategy
- **CTDiscovery Integration**: Extract proven scanner code instead of rebuilding
- **claude-dev-installer Integration**: Orchestrate existing installation capabilities
- **Respect Best Practices**: Avoid bloatware, maintain user choice, fail-safe defaults

## Final Project Structure
```
claude-tool-deck/
├── bin/
│   └── ctdeck           # Main CLI executable
├── lib/
│   ├── discovery/       # Extracted from CTDiscovery
│   │   ├── scanners/
│   │   │   ├── mcp-scanner.js
│   │   │   ├── vscode-scanner.js
│   │   │   ├── system-scanner.js
│   │   │   └── agent-scanner.js
│   │   └── engine.js
│   └── bridge/
│       └── config-merger.js
├── templates/
│   ├── claude.md.template
│   └── claude.json.template
└── package.json
```

## Key Implementation Details

### Expected Discovery Output
```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "discovered": {
    "mcpServers": {
      "github": { "path": "~/Claude/MCP/github", "version": "1.0.0" },
      "memory": { "path": "~/Claude/MCP/memory", "version": "1.0.0" },
      "filesystem": { "path": "~/Claude/MCP/filesystem", "version": "1.0.0" }
    },
    "agents": {
      "count": 54,
      "path": "~/Claude/MCP/flow-nexus/agents",
      "list": ["agent1.md", "agent2.md", ...]
    },
    "vscodeExtensions": {
      "ai_related": ["GitHub Copilot", "Claude Code", "Continue"]
    },
    "systemTools": {
      "git": "2.39.0",
      "node": "18.0.0"
    }
  }
}
```

### ctdeck CLI Commands
```bash
ctdeck init       # Initialize project with discovery
ctdeck discover   # Run discovery, show results
ctdeck status     # Current environment status
ctdeck deal       # Copy global tools to local
ctdeck draw       # Add specific tool
ctdeck shuffle    # Refresh tool inventory
ctdeck list       # List all available tools
ctdeck agents     # List 54 AI agents
```

## Success Criteria
- [ ] Discovery completes in <3 seconds
- [ ] Finds 100% of installed tools
- [ ] Single command project initialization
- [ ] Works with existing installations
- [ ] Clear, helpful error messages
- [ ] Comprehensive documentation

## Memory Context
Project context stored in Memory MCP with key decisions and progress tracking.

## Next Steps
1. Analyze CTDiscovery source code structure
2. Plan extraction strategy for core scanners
3. Create project directory structure
4. Begin extracting scanner functionality

---
*Updated: 2025-09-13*