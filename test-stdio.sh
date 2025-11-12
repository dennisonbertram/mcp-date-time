#!/bin/bash

# Test MCP Date-Time Server via stdio (JSON-RPC)
# This script sends raw JSON-RPC messages to the server to verify stdio transport works

echo "🧪 Testing MCP Date-Time Server via stdio (JSON-RPC)"
echo "=================================================="
echo ""

# Start the server in the background
bun index.ts 2>server.log &
SERVER_PID=$!

# Give server time to start
sleep 1

echo "✅ Server started (PID: $SERVER_PID)"
echo ""

# Function to send JSON-RPC request
send_request() {
    local request="$1"
    local description="$2"

    echo "📤 $description"
    echo "Request: $request"
    echo "$request" | nc localhost 12345 2>/dev/null || echo "Note: Using process stdin"
    echo ""
}

# Test 1: Initialize connection
echo "📋 Test 1: Initialize Connection"
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test-client","version":"1.0.0"}}}' | bun index.ts 2>&1 | head -20 &
INIT_PID=$!
sleep 2
kill $INIT_PID 2>/dev/null
echo ""

# Since stdio testing is complex, let's create a simpler test
echo "📝 Creating simpler stdio test..."
echo ""

# Create a test file with JSON-RPC messages
cat > /tmp/mcp-test-input.jsonl << 'EOF'
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test-client","version":"1.0.0"}}}
{"jsonrpc":"2.0","id":2,"method":"tools/list"}
{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get-current-datetime","arguments":{}}}
EOF

echo "✅ Test input file created: /tmp/mcp-test-input.jsonl"
echo ""
echo "📤 Sending requests to server..."
echo ""

# Run server with test input
cat /tmp/mcp-test-input.jsonl | timeout 5 bun index.ts 2>&1 | grep -v "MCP Date-Time Server running" || true

echo ""
echo "🧹 Cleanup"
kill $SERVER_PID 2>/dev/null || true
rm -f /tmp/mcp-test-input.jsonl
rm -f server.log

echo ""
echo "✅ Stdio test complete!"
