#!/bin/bash

# Simple test to verify Node.js can execute the bundles

echo "🧪 Testing MCP Date-Time Server Bundles with Node.js"
echo "===================================================="
echo ""

# Test 1: Regular bundle
echo "📦 Test 1: Regular Bundle (dist/index.js)"
echo "-------------------------------------------"
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' | node dist/index.js 2>&1 &
PID=$!
sleep 2
kill $PID 2>/dev/null
wait $PID 2>/dev/null
echo ""

# Test 2: Standalone bundle
echo "📦 Test 2: Standalone Bundle (dist/index.standalone.js)"
echo "--------------------------------------------------------"
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' | node dist/index.standalone.js 2>&1 &
PID=$!
sleep 2
kill $PID 2>/dev/null
wait $PID 2>/dev/null
echo ""

# Test 3: Can execute directly
echo "📦 Test 3: Direct Execution (./dist/index.js)"
echo "----------------------------------------------"
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' | ./dist/index.js 2>&1 &
PID=$!
sleep 2
kill $PID 2>/dev/null
wait $PID 2>/dev/null
echo ""

echo "✅ All basic Node.js tests completed!"
echo ""
echo "If you saw JSON-RPC responses above, the bundles work correctly."
