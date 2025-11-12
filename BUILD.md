# Build Guide

This document explains how the MCP Date-Time Server is built and bundled for distribution.

## Build System

We use **esbuild** to create Node.js bundles from the TypeScript source code.

### Why esbuild?

- ⚡ **Fast**: 10-100x faster than other bundlers
- 📦 **Simple**: Single-file bundles with minimal configuration
- 🎯 **Node.js focused**: Perfect for MCP servers
- 🔧 **TypeScript native**: No separate compilation step needed

## Bundle Types

### 1. Regular Bundle (`dist/index.js`)

**Command:** `npm run build:bundle`

**esbuild flags:**
```bash
esbuild index.ts \
  --bundle \
  --platform=node \
  --format=esm \
  --outfile=dist/index.js \
  --external:@modelcontextprotocol/sdk \
  --external:zod
```

**Characteristics:**
- Size: ~13KB
- External dependencies: `@modelcontextprotocol/sdk`, `zod`
- Requires: `npm install` before running
- Best for: Development, when dependencies are already installed

**How it works:**
- Bundles all application code into one file
- Marks SDK and Zod as external (must be in `node_modules`)
- Creates ES Module output for Node.js
- Preserves shebang (`#!/usr/bin/env node`) from source

### 2. Standalone Bundle (`dist/index.standalone.js`)

**Command:** `npm run build:standalone`

**esbuild flags:**
```bash
esbuild index.ts \
  --bundle \
  --platform=node \
  --format=esm \
  --outfile=dist/index.standalone.js \
  --minify
```

**Characteristics:**
- Size: ~214KB
- External dependencies: None (everything included)
- Requires: Nothing! Fully self-contained
- Best for: Distribution, Docker, serverless, when you want a single file

**How it works:**
- Bundles ALL code including dependencies into one file
- Minifies the output to reduce size
- Creates a completely standalone executable
- No `node_modules` needed to run

## Build Scripts

### Available Commands

```bash
# Build the regular bundle only
npm run build:bundle

# Build the standalone bundle only
npm run build:standalone

# Build both bundles (default)
npm run build

# Run development server (no build needed)
npm run dev

# Test with Node.js bundles
npm run test:node
```

### package.json Configuration

```json
{
  "scripts": {
    "build": "npm run build:bundle",
    "build:bundle": "esbuild index.ts --bundle --platform=node --format=esm --outfile=dist/index.js --external:@modelcontextprotocol/sdk --external:zod",
    "build:standalone": "esbuild index.ts --bundle --platform=node --format=esm --outfile=dist/index.standalone.js --minify"
  },
  "bin": {
    "mcp-date-time": "./dist/index.js"
  },
  "main": "./dist/index.js"
}
```

## Build Process Details

### Step 1: TypeScript Source
- Entry point: `index.ts`
- Imports from `@modelcontextprotocol/sdk`
- Uses Zod for schema validation
- Includes shebang for direct execution

### Step 2: esbuild Processing
1. **Parse** TypeScript files
2. **Resolve** imports (follow the dependency tree)
3. **Transform** TypeScript to JavaScript
4. **Bundle** all modules into one file
5. **Optimize** (minify for standalone version)
6. **Output** to `dist/` directory

### Step 3: Make Executable
```bash
chmod +x dist/index.js
chmod +x dist/index.standalone.js
```

## Testing the Bundles

### Quick Test
```bash
# Test with a simple JSON-RPC message
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' | node dist/index.js
```

Expected output:
```json
{"result":{"protocolVersion":"2024-11-05","capabilities":{"tools":{}},"serverInfo":{"name":"mcp-date-time","version":"1.0.0"}},"jsonrpc":"2.0","id":1}
```

### Full Test Suite
```bash
# Test both bundles comprehensively
npm run test:node
```

## Troubleshooting

### Issue: "Cannot find module '@modelcontextprotocol/sdk'"

**Solution:** You're using the regular bundle without dependencies installed.

```bash
npm install
# OR switch to standalone bundle
node dist/index.standalone.js
```

### Issue: "SyntaxError: Invalid or unexpected token"

**Cause:** Duplicate shebang in the bundle (happens if esbuild banner option is used when source already has shebang)

**Solution:** Remove `--banner:js="#!/usr/bin/env node"` from build scripts (source file already has shebang)

### Issue: Bundle doesn't execute with node

**Check:**
1. File is executable: `chmod +x dist/index.js`
2. Shebang is correct: `head -1 dist/index.js` should show `#!/usr/bin/env node`
3. No syntax errors: `node --check dist/index.js`

## Deployment Options

### Option 1: NPM Package
```bash
npm publish
# Users install via: npm install -g mcp-date-time
# Then run: mcp-date-time
```

### Option 2: GitHub Release
```bash
# Tag and create release
git tag v1.0.0
git push --tags

# Attach dist/index.standalone.js to release
# Users download and run directly with node
```

### Option 3: Docker
```dockerfile
FROM node:20-alpine
COPY dist/index.standalone.js /app/server.js
CMD ["node", "/app/server.js"]
```

### Option 4: Direct Distribution
```bash
# Just copy the standalone bundle
cp dist/index.standalone.js ~/bin/mcp-date-time
chmod +x ~/bin/mcp-date-time
# Run anywhere: mcp-date-time
```

## Comparison with Other Build Tools

### esbuild vs. TypeScript Compiler (tsc)
- ✅ **esbuild**: Bundles everything into one file, much faster
- ❌ **tsc**: Creates separate .js files, requires `node_modules`

### esbuild vs. Webpack
- ✅ **esbuild**: Simpler config, faster builds (10-100x)
- ❌ **webpack**: More features but complex and slower

### esbuild vs. Rollup
- ✅ **esbuild**: Much faster, built-in TypeScript support
- ❌ **rollup**: More mature plugin ecosystem

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Build and Test
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm install
      - run: npm run build
      - run: npm run test:node
      - uses: actions/upload-artifact@v3
        with:
          name: bundles
          path: dist/
```

## Performance Benchmarks

### Build Times (on M1 Mac)
- Regular bundle: ~3ms
- Standalone bundle: ~14ms

### Bundle Sizes
- Regular: 13KB (gzipped: ~4KB)
- Standalone: 214KB (gzipped: ~50KB)

### Cold Start Time (Node.js)
- Regular bundle: ~50ms
- Standalone bundle: ~55ms
- (Minimal difference in practice)

## Best Practices

1. **Always build before release**: `npm run build`
2. **Test both bundles**: `npm run test:node`
3. **Version the dist folder** or build on-demand
4. **Use standalone for Docker/serverless**
5. **Use regular for development**
6. **Keep dependencies minimal** (faster builds, smaller bundles)

## Future Improvements

Potential enhancements to the build system:

- [ ] Add source maps for debugging
- [ ] Add compression (gzip/brotli)
- [ ] Add bundle analyzer
- [ ] Add automatic version bumping
- [ ] Add NPM publish workflow
- [ ] Add binary compilation (pkg, nexe)

## References

- [esbuild Documentation](https://esbuild.github.io/)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [Node.js ES Modules](https://nodejs.org/api/esm.html)
