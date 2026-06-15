# Desktop Pet Generator Plugin Development Guide

Welcome to the Desktop Pet Generator plugin development documentation. This guide covers everything you need to create, package, and publish plugins.

## Table of Contents

1. [Quick Start](./01-quick-start.md) - Build your first plugin in 5 minutes
2. [Core Concepts](./02-core-concepts.md) - Lifecycle, permissions, state, and events
3. [API Reference](./03-api-reference.md) - Complete PluginContext API
4. [Publishing](./04-publishing.md) - Package, sign, and publish plugins
5. [Security Best Practices](./05-security-best-practices.md) - Keep plugins secure

## Overview

The Desktop Pet Generator plugin system allows developers to extend the application with custom behaviors. Plugins run in a secure sandbox and communicate with the host through a capability-based permission system.

### Key Features

- **Secure sandboxing**: Plugins run in isolated vm2 environments
- **Capability-based permissions**: Fine-grained access control
- **Lifecycle management**: Load, activate, deactivate, uninstall hooks
- **Event system**: Inter-plugin and host-plugin communication
- **Signature verification**: RSA-SHA256 package signing
- **Isolated storage**: Per-plugin key-value storage
- **CLI tooling**: Generate, pack, and sign plugins from the command line

### Architecture

```
Plugin (.dpk)
    │
    ▼
PluginLoader ─── extracts ZIP, validates manifest, verifies signature
    │
    ▼
PluginRuntime ── manages lifecycle (load → activate → deactivate → uninstall)
    │
    ▼
PluginSandbox ── vm2 NodeVM with injected capabilities
    │
    ▼
PluginContext ── the API your plugin code interacts with
```

### Quick Links

- [Plugin SDK (npm package)](../plugin-sdk/)
- [Official Plugin Examples](../official-plugins/)
- [CLI Tool](./packages/pet-plugin-cli/)
