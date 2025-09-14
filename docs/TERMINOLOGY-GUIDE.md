# ctdeck Terminology Guide & Semantic Clarity

*Version: 1.0*
*Purpose: Prevent ambiguous language and maintain consistent context*

## 🎯 **Core Context**

**ctdeck operates exclusively in the context of:**
- Building development environments ON TOP OF existing macOS installations
- Managing development tools and software (NOT system/OS-level changes)
- AI-enhanced development workflows and toolchains

**ctdeck does NOT:**
- Install, modify, or manage the macOS operating system itself
- Handle hardware configuration or drivers
- Perform system administration tasks outside development environment scope

---

## 📚 **Terminology Clarifications**

### **"Fresh Install" / "Fresh Installation" / "Clean Install"**
❌ **AMBIGUOUS**: Could mean OS installation, app installation, or environment setup

✅ **CLEAR ALTERNATIVES**:
- **Fresh macOS system** = New Mac or after clean macOS reinstall
- **Clean development environment** = No dev tools installed yet
- **New ctdeck installation** = First-time ctdeck setup
- **Fresh project setup** = New project with no configurations

### **"System" / "System-level"**
❌ **AMBIGUOUS**: Could mean OS system or development system

✅ **CLEAR ALTERNATIVES**:
- **Development system** = The dev environment/toolchain
- **macOS system** = The operating system itself
- **System prerequisites** = OS-level dependencies (Homebrew, Node.js)
- **System tools** = Development utilities (git, curl, etc.)

### **"Environment" / "Setup" / "Configuration"**
❌ **AMBIGUOUS**: Could mean many different environments

✅ **CLEAR ALTERNATIVES**:
- **Development environment** = Complete dev toolchain
- **Runtime environment** = Node.js, Python execution environments
- **Project configuration** = Local project settings
- **Global configuration** = User-wide dev tool settings
- **Tool configuration** = Individual tool settings

### **"Installation" / "Install"**
❌ **AMBIGUOUS**: What is being installed where?

✅ **CLEAR ALTERNATIVES**:
- **Tool installation** = Installing development tools
- **ctdeck installation** = Installing ctdeck itself
- **Package installation** = npm, pip, brew packages
- **Service setup** = Configuring MCP servers, authentication

### **"Bootstrap" / "Setup"**
❌ **AMBIGUOUS**: Could mean many types of bootstrapping

✅ **CLEAR ALTERNATIVES**:
- **Development bootstrap** = Installing basic dev prerequisites
- **ctdeck-bootstrap** = The specific bootstrap tool
- **Project initialization** = Setting up individual projects
- **Service authentication** = Setting up API keys, tokens

### **"Update" / "Upgrade"**
❌ **AMBIGUOUS**: What is being updated?

✅ **CLEAR ALTERNATIVES**:
- **Tool updates** = Newer versions of dev tools
- **ctdeck updates** = Updates to ctdeck itself
- **Package updates** = npm, pip, brew package updates
- **Configuration updates** = Changes to settings/configs
- **macOS updates** = Operating system updates (outside ctdeck scope)

### **"Management" / "Maintenance"**
❌ **AMBIGUOUS**: Managing what exactly?

✅ **CLEAR ALTERNATIVES**:
- **Tool management** = Managing development tools
- **Environment maintenance** = Keeping dev environment healthy
- **Package maintenance** = Updating/cleaning packages
- **Configuration management** = Managing settings and configs

---

## 🔍 **Context Reminder Checklist**

Before using any potentially ambiguous term, ask:

1. **Scope Check**: Am I talking about development tools or the macOS system?
2. **Audience Check**: Would a developer understand this in the dev environment context?
3. **Precision Check**: Could this be interpreted multiple ways?
4. **ctdeck Check**: Is this within ctdeck's responsibility or outside it?

### **When In Doubt - ASK**
If encountering terminology that could be ambiguous:

❓ **Ask for clarification**: "When you say 'system setup', do you mean development environment setup or macOS system configuration?"

❓ **Provide context**: "I'm interpreting this in the context of development environment management - is that correct?"

❓ **Offer alternatives**: "This could mean X or Y in development context - which do you mean?"

---

## 🎯 **ctdeck Responsibility Boundaries**

### **✅ ctdeck DOES Handle:**
- Development tool installation (Node.js, Python, git, etc.)
- Package manager setup (Homebrew, npm, pip)
- AI development tools (MCP servers, agents, Claude Code)
- Development environment configuration
- Project initialization and tool discovery
- Developer authentication (GitHub, Claude API, etc.)
- Tool version management and updates
- Development workflow optimization

### **❌ ctdeck does NOT Handle:**
- macOS installation or configuration
- Hardware drivers or system-level software
- Security settings or user account management
- Non-development software (browsers, media players, etc.)
- System administration tasks
- Network or firewall configuration
- Backup/restore of user data
- macOS updates or system maintenance

---

## 📋 **Standard Phrases to Use**

### **For Clear Communication:**
- "On a fresh macOS installation with no development tools installed..."
- "ctdeck sets up the development environment on your existing macOS system..."
- "This installs development tools and configures your coding environment..."
- "We're working within the development toolchain, not modifying macOS itself..."

### **When Explaining Scope:**
- "ctdeck focuses exclusively on development environment management..."
- "This operates at the user/developer level, not system administration level..."
- "We're installing development tools via package managers, not modifying the OS..."

---

## 🚨 **Red Flag Terms**

When you see these terms, immediately clarify context:
- "Install" (install what, where?)
- "System" (which system?)
- "Setup" (setup what exactly?)
- "Environment" (which environment?)
- "Fresh" (fresh what?)
- "Clean" (clean what?)
- "Configuration" (of what?)
- "Management" (managing what?)

---

## 💡 **Best Practices**

1. **Be Specific**: Always specify what is being installed, configured, or managed
2. **Use Modifiers**: Add context words (development, tool, project, etc.)
3. **Avoid Assumptions**: Don't assume the reader knows the context
4. **When In Doubt**: Ask for clarification rather than guessing
5. **Stay In Lane**: Remember ctdeck's boundaries and responsibilities

---

*This guide ensures all ctdeck communication maintains clear semantic boundaries and prevents misunderstandings about scope and responsibilities.*