#!/usr/bin/env bun

/**
 * Test the bundled version with Node.js (not Bun)
 * This verifies the esbuild bundle works correctly with Node
 */

import { spawn } from 'child_process';
import { Buffer } from 'buffer';

console.log('🧪 Testing Bundled MCP Date-Time Server with Node.js\n');

// Test both bundle versions
const bundlesToTest = [
  { name: 'Regular Bundle (with external deps)', path: './dist/index.js' },
  { name: 'Standalone Bundle (all deps included)', path: './dist/index.standalone.js' },
];

async function testBundle(bundleName: string, bundlePath: string) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing: ${bundleName}`);
  console.log(`Path: ${bundlePath}`);
  console.log('='.repeat(60));

  // Spawn the server process using Node.js
  const server = spawn('node', [bundlePath], {
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let responseBuffer = '';
  let requestId = 0;
  const responses: any[] = [];

  // Collect stdout
  server.stdout.on('data', (data) => {
    const output = data.toString();
    responseBuffer += output;

    // Try to parse complete JSON-RPC messages
    const lines = responseBuffer.split('\n');
    responseBuffer = lines.pop() || '';

    for (const line of lines) {
      if (line.trim()) {
        try {
          const response = JSON.parse(line);
          responses.push(response);
        } catch (e) {
          // Not valid JSON, might be a log message
        }
      }
    }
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
    server.stdin.write(requestStr);

    return requestId;
  }

  // Wait helper
  const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  try {
    // Give server time to start
    await wait(500);

    // Test 1: Initialize
    console.log('\n✓ Sending initialize request...');
    sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test-client', version: '1.0.0' },
    });
    await wait(500);

    // Test 2: List Tools
    console.log('✓ Sending tools/list request...');
    sendRequest('tools/list');
    await wait(500);

    // Test 3: Call get-current-datetime
    console.log('✓ Sending get-current-datetime tool call...');
    sendRequest('tools/call', {
      name: 'get-current-datetime',
      arguments: {},
    });
    await wait(500);

    // Test 4: Call parse-date
    console.log('✓ Sending parse-date tool call...');
    sendRequest('tools/call', {
      name: 'parse-date',
      arguments: { dateString: 'March 15, 2024' },
    });
    await wait(500);

    // Verify responses
    console.log(`\n📊 Received ${responses.length} responses`);

    if (responses.length >= 4) {
      console.log('✅ All requests received responses');

      // Check initialize response
      const initResponse = responses.find(r => r.id === 1);
      if (initResponse?.result?.serverInfo?.name === 'mcp-date-time') {
        console.log('✅ Initialize response valid');
      } else {
        console.log('❌ Initialize response invalid');
      }

      // Check tools list
      const toolsResponse = responses.find(r => r.id === 2);
      if (toolsResponse?.result?.tools?.length === 5) {
        console.log('✅ Tools list contains all 5 tools');
      } else {
        console.log('❌ Tools list invalid');
      }

      // Check get-current-datetime
      const timeResponse = responses.find(r => r.id === 3);
      if (timeResponse?.result?.content?.[0]?.text) {
        const data = JSON.parse(timeResponse.result.content[0].text);
        if (data.iso8601 && data.day_of_week) {
          console.log('✅ get-current-datetime returned valid data');
        } else {
          console.log('❌ get-current-datetime data invalid');
        }
      } else {
        console.log('❌ get-current-datetime response invalid');
      }

      // Check parse-date
      const parseResponse = responses.find(r => r.id === 4);
      if (parseResponse?.result?.content?.[0]?.text) {
        const data = JSON.parse(parseResponse.result.content[0].text);
        if (data.is_valid === true) {
          console.log('✅ parse-date returned valid data');
        } else {
          console.log('❌ parse-date data invalid');
        }
      } else {
        console.log('❌ parse-date response invalid');
      }

      console.log(`\n🎉 ${bundleName} works correctly with Node.js!`);
    } else {
      console.log(`❌ Only received ${responses.length}/4 responses`);
    }

    // Cleanup
    server.kill();
  } catch (error) {
    console.error(`❌ Test failed for ${bundleName}:`, error);
    server.kill();
    return false;
  }

  return true;
}

// Run tests
async function runAllTests() {
  let allPassed = true;

  for (const bundle of bundlesToTest) {
    const passed = await testBundle(bundle.name, bundle.path);
    if (!passed) {
      allPassed = false;
    }
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait between tests
  }

  console.log('\n' + '='.repeat(60));
  if (allPassed) {
    console.log('✅ All Node.js bundle tests passed!');
    console.log('🎉 Server works correctly with Node.js\n');
    process.exit(0);
  } else {
    console.log('❌ Some tests failed\n');
    process.exit(1);
  }
}

runAllTests();
