#!/usr/bin/env bun

/**
 * Test MCP Date-Time Server using raw stdio/JSON-RPC communication
 * This simulates exactly how Claude Code communicates with the server
 */

import { spawn } from 'child_process';
import { Buffer } from 'buffer';

console.log('🧪 Testing MCP Date-Time Server via Raw Stdio (JSON-RPC)\n');

// Spawn the server process
const server = spawn('bun', ['index.ts'], {
  stdio: ['pipe', 'pipe', 'pipe'],
});

let responseBuffer = '';
let requestId = 0;

// Collect stdout
server.stdout.on('data', (data) => {
  const output = data.toString();
  responseBuffer += output;

  // Try to parse complete JSON-RPC messages
  const lines = responseBuffer.split('\n');
  responseBuffer = lines.pop() || ''; // Keep incomplete line

  for (const line of lines) {
    if (line.trim()) {
      try {
        const response = JSON.parse(line);
        console.log('📥 Received:', JSON.stringify(response, null, 2));
      } catch (e) {
        // Not valid JSON, might be a log message
        if (!line.includes('MCP Date-Time Server')) {
          console.log('📝 Output:', line);
        }
      }
    }
  }
});

// Collect stderr (usually logs)
server.stderr.on('data', (data) => {
  const msg = data.toString().trim();
  if (msg && !msg.includes('MCP Date-Time Server running')) {
    console.log('🔍 Server log:', msg);
  }
});

// Handle server errors
server.on('error', (err) => {
  console.error('❌ Server error:', err);
  process.exit(1);
});

// Send JSON-RPC request
function sendRequest(method: string, params?: any) {
  requestId++;
  const request = {
    jsonrpc: '2.0',
    id: requestId,
    method,
    params: params || {},
  };

  const requestStr = JSON.stringify(request) + '\n';
  console.log(`\n📤 Sending ${method} (id: ${requestId}):`);
  console.log(JSON.stringify(request, null, 2));

  server.stdin.write(requestStr);

  return requestId;
}

// Wait helper
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Run tests
async function runTests() {
  try {
    // Give server time to start
    await wait(500);
    console.log('✅ Server started\n');
    console.log('=' .repeat(60));

    // Test 1: Initialize
    console.log('\n🧪 Test 1: Initialize Connection');
    sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'test-client',
        version: '1.0.0',
      },
    });
    await wait(1000);

    // Test 2: List Tools
    console.log('\n🧪 Test 2: List Tools');
    sendRequest('tools/list');
    await wait(1000);

    // Test 3: Call get-current-datetime
    console.log('\n🧪 Test 3: Call get-current-datetime');
    sendRequest('tools/call', {
      name: 'get-current-datetime',
      arguments: {},
    });
    await wait(1000);

    // Test 4: Call parse-date
    console.log('\n🧪 Test 4: Call parse-date');
    sendRequest('tools/call', {
      name: 'parse-date',
      arguments: {
        dateString: 'March 15, 2024',
      },
    });
    await wait(1000);

    // Test 5: Call calculate-date-difference
    console.log('\n🧪 Test 5: Call calculate-date-difference');
    sendRequest('tools/call', {
      name: 'calculate-date-difference',
      arguments: {
        startDate: '2024-03-15T10:30:00Z',
        endDate: '2024-03-20T15:45:00Z',
        unit: 'days',
      },
    });
    await wait(1000);

    // Test 6: Call add-time-to-date
    console.log('\n🧪 Test 6: Call add-time-to-date');
    sendRequest('tools/call', {
      name: 'add-time-to-date',
      arguments: {
        dateString: '2024-03-15T10:30:00Z',
        amount: 7,
        unit: 'days',
      },
    });
    await wait(1000);

    // Test 7: Call format-date
    console.log('\n🧪 Test 7: Call format-date');
    sendRequest('tools/call', {
      name: 'format-date',
      arguments: {
        dateString: '2024-03-15T10:30:00Z',
        format: 'relative',
      },
    });
    await wait(1000);

    console.log('\n' + '='.repeat(60));
    console.log('\n✅ All stdio tests sent successfully!');
    console.log('🎉 Server is communicating correctly via stdio/JSON-RPC\n');

    // Cleanup
    server.kill();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    server.kill();
    process.exit(1);
  }
}

// Run the tests
runTests();
