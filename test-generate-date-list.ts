#!/usr/bin/env bun

/**
 * TDD Test for generate-date-list tool
 * Tests the new date list generation functionality
 */

import { spawn } from 'child_process';

console.log('🧪 Testing generate-date-list Tool (TDD)\n');

const server = spawn('bun', ['index.ts'], {
  stdio: ['pipe', 'pipe', 'pipe'],
});

let responseBuffer = '';
let requestId = 0;
const responses: any[] = [];

server.stdout.on('data', (data) => {
  const output = data.toString();
  responseBuffer += output;

  const lines = responseBuffer.split('\n');
  responseBuffer = lines.pop() || '';

  for (const line of lines) {
    if (line.trim()) {
      try {
        const response = JSON.parse(line);
        responses.push(response);
      } catch (e) {
        // Ignore non-JSON output
      }
    }
  }
});

server.stderr.on('data', (data) => {
  // Suppress server startup messages
});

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

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function runTests() {
  let failureCount = 0;

  try {
    await wait(500);

    // Initialize
    sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test-client', version: '1.0.0' },
    });
    await wait(500);

    // Test 1: Tool exists in list
    console.log('🔴 Test 1: generate-date-list tool should exist');
    const listId = sendRequest('tools/list');
    await wait(500);

    const listResponse = responses.find(r => r.id === listId);
    const tools = listResponse?.result?.tools || [];
    const dateTool = tools.find((t: any) => t.name === 'generate-date-list');

    if (!dateTool) {
      console.log('❌ FAIL: generate-date-list tool not found in tools list');
      failureCount++;
    } else {
      console.log('✅ PASS: generate-date-list tool exists');
      console.log(`   Schema: ${JSON.stringify(dateTool.inputSchema, null, 2)}`);
    }

    // Test 2: Generate 10 days into future
    console.log('\n🔴 Test 2: Generate 10 days into future');
    const test2Id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        count: 10,
        unit: 'days',
      },
    });
    await wait(1000);

    const test2Response = responses.find(r => r.id === test2Id);
    if (!test2Response?.result?.content?.[0]?.text) {
      console.log('❌ FAIL: No response from generate-date-list');
      failureCount++;
    } else {
      const result = JSON.parse(test2Response.result.content[0].text);
      if (result.error) {
        console.log(`❌ FAIL: Error in response: ${result.error}`);
        failureCount++;
      } else if (!Array.isArray(result.dates)) {
        console.log('❌ FAIL: Response does not contain dates array');
        failureCount++;
      } else if (result.dates.length !== 10) {
        console.log(`❌ FAIL: Expected 10 dates, got ${result.dates.length}`);
        failureCount++;
      } else {
        console.log('✅ PASS: Generated 10 dates');
        console.log(`   First date: ${result.dates[0].formatted}`);
        console.log(`   Last date: ${result.dates[9].formatted}`);

        // Verify structure
        const firstDate = result.dates[0];
        if (!firstDate.date || !firstDate.formatted || !firstDate.day_of_week || !firstDate.relative) {
          console.log('❌ FAIL: Date object missing required fields');
          failureCount++;
        } else {
          console.log('✅ PASS: Date objects have correct structure');
        }
      }
    }

    // Test 3: Generate 5 days into past (negative count)
    console.log('\n🔴 Test 3: Generate 5 days into past');
    const test3Id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        count: -5,
        unit: 'days',
      },
    });
    await wait(1000);

    const test3Response = responses.find(r => r.id === test3Id);
    if (!test3Response?.result?.content?.[0]?.text) {
      console.log('❌ FAIL: No response from generate-date-list');
      failureCount++;
    } else {
      const result = JSON.parse(test3Response.result.content[0].text);
      if (result.error) {
        console.log(`❌ FAIL: Error in response: ${result.error}`);
        failureCount++;
      } else if (result.dates.length !== 5) {
        console.log(`❌ FAIL: Expected 5 dates, got ${result.dates.length}`);
        failureCount++;
      } else {
        console.log('✅ PASS: Generated 5 dates in the past');
        console.log(`   First date: ${result.dates[0].formatted}`);
        console.log(`   Should contain "ago" in relative: ${result.dates[0].relative}`);
      }
    }

    // Test 4: Generate 4 weeks into future
    console.log('\n🔴 Test 4: Generate 4 weeks into future');
    const test4Id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        count: 4,
        unit: 'weeks',
      },
    });
    await wait(1000);

    const test4Response = responses.find(r => r.id === test4Id);
    if (!test4Response?.result?.content?.[0]?.text) {
      console.log('❌ FAIL: No response from generate-date-list');
      failureCount++;
    } else {
      const result = JSON.parse(test4Response.result.content[0].text);
      if (result.error) {
        console.log(`❌ FAIL: Error in response: ${result.error}`);
        failureCount++;
      } else if (result.dates.length !== 4) {
        console.log(`❌ FAIL: Expected 4 dates, got ${result.dates.length}`);
        failureCount++;
      } else {
        console.log('✅ PASS: Generated 4 weeks');
        console.log(`   First week: ${result.dates[0].formatted}`);
        console.log(`   Fourth week: ${result.dates[3].formatted}`);
      }
    }

    // Test 5: With custom start date
    console.log('\n🔴 Test 5: Generate with custom start date');
    const test5Id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        startDate: '2025-01-01',
        count: 3,
        unit: 'months',
      },
    });
    await wait(1000);

    const test5Response = responses.find(r => r.id === test5Id);
    if (!test5Response?.result?.content?.[0]?.text) {
      console.log('❌ FAIL: No response from generate-date-list');
      failureCount++;
    } else {
      const result = JSON.parse(test5Response.result.content[0].text);
      if (result.error) {
        console.log(`❌ FAIL: Error in response: ${result.error}`);
        failureCount++;
      } else if (result.dates.length !== 3) {
        console.log(`❌ FAIL: Expected 3 dates, got ${result.dates.length}`);
        failureCount++;
      } else {
        console.log('✅ PASS: Generated 3 months from custom start date');
        console.log(`   Months: ${result.dates.map((d: any) => d.formatted).join(', ')}`);
      }
    }

    console.log('\n' + '='.repeat(60));
    if (failureCount === 0) {
      console.log('✅ All tests passed!');
    } else {
      console.log(`❌ ${failureCount} test(s) failed`);
    }

    server.kill();
    process.exit(failureCount > 0 ? 1 : 0);
  } catch (error) {
    console.error('\n❌ Test error:', error);
    server.kill();
    process.exit(1);
  }
}

runTests();
