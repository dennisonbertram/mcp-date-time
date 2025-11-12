#!/bin/bash

# Test suite for MCP Date-Time Server
# Runs both high-level SDK tests and low-level stdio tests

echo "🧪 MCP Date-Time Server - Complete Test Suite"
echo "=============================================="
echo ""

# Test 1: High-level SDK test
echo "📦 Test 1: High-Level SDK Test (via Client SDK)"
echo "------------------------------------------------"
bun test-client.ts
TEST1_RESULT=$?
echo ""

# Test 2: Low-level stdio test
echo "📡 Test 2: Low-Level Stdio Test (Raw JSON-RPC)"
echo "------------------------------------------------"
bun test-stdio-raw.ts
TEST2_RESULT=$?
echo ""

# Summary
echo "=============================================="
echo "📊 Test Summary"
echo "=============================================="

if [ $TEST1_RESULT -eq 0 ]; then
    echo "✅ SDK Test: PASSED"
else
    echo "❌ SDK Test: FAILED"
fi

if [ $TEST2_RESULT -eq 0 ]; then
    echo "✅ Stdio Test: PASSED"
else
    echo "❌ Stdio Test: FAILED"
fi

echo ""

if [ $TEST1_RESULT -eq 0 ] && [ $TEST2_RESULT -eq 0 ]; then
    echo "🎉 All tests passed! Server is working correctly."
    exit 0
else
    echo "❌ Some tests failed. Please review the output above."
    exit 1
fi
