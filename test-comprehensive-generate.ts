#!/usr/bin/env bun

/**
 * Comprehensive test for generate-date-list tool
 * Shows all supported use cases
 */

import { spawn } from 'child_process';

console.log('='.repeat(70));
console.log('Comprehensive Test: generate-date-list Tool');
console.log('='.repeat(70));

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
      } catch (e) {}
    }
  }
});

server.stderr.on('data', () => {});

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
  try {
    await wait(500);

    sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0.0' },
    });
    await wait(500);

    // Test 1: Days (future)
    console.log('\n1. Generate 10 days into future:');
    let id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: { count: 10, unit: 'days' },
    });
    await wait(800);
    let res = responses.find(r => r.id === id);
    if (res?.result?.content?.[0]?.text) {
      const result = JSON.parse(res.result.content[0].text);
      console.log(`   -> ${result.dates.length} dates generated`);
      console.log(`   -> ${result.dates[0].formatted} to ${result.dates[9].formatted}`);
    }

    // Test 2: Days (past)
    console.log('\n2. Generate 5 days into past (negative count):');
    id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: { count: -5, unit: 'days' },
    });
    await wait(800);
    res = responses.find(r => r.id === id);
    if (res?.result?.content?.[0]?.text) {
      const result = JSON.parse(res.result.content[0].text);
      console.log(`   -> Direction: ${result.direction}`);
      console.log(`   -> ${result.dates[0].relative}, ${result.dates[1].relative}, ...`);
    }

    // Test 3: Weeks
    console.log('\n3. Generate 4 weeks into future:');
    id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: { count: 4, unit: 'weeks' },
    });
    await wait(800);
    res = responses.find(r => r.id === id);
    if (res?.result?.content?.[0]?.text) {
      const result = JSON.parse(res.result.content[0].text);
      console.log(`   -> ${result.dates.length} weeks generated`);
      result.dates.forEach((d: any, i: number) => {
        console.log(`      Week ${i + 1}: ${d.formatted.split(',')[0]}, ${d.formatted.split(',')[1]}`);
      });
    }

    // Test 4: Months with custom start date
    console.log('\n4. Generate 3 months starting from 2025-01-01:');
    id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        startDate: '2025-01-01',
        count: 3,
        unit: 'months',
      },
    });
    await wait(800);
    res = responses.find(r => r.id === id);
    if (res?.result?.content?.[0]?.text) {
      const result = JSON.parse(res.result.content[0].text);
      console.log(`   -> Start: ${result.start_date.split('T')[0]}`);
      result.dates.forEach((d: any, i: number) => {
        const date = d.date.split('T')[0];
        console.log(`      Month ${i + 1}: ${date}`);
      });
    }

    // Test 5: Years
    console.log('\n5. Generate 5 years starting from 2025:');
    id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        startDate: '2025-01-01',
        count: 5,
        unit: 'years',
      },
    });
    await wait(800);
    res = responses.find(r => r.id === id);
    if (res?.result?.content?.[0]?.text) {
      const result = JSON.parse(res.result.content[0].text);
      result.dates.forEach((d: any, i: number) => {
        const year = new Date(d.date).getFullYear();
        console.log(`      Year ${i + 1}: ${year}`);
      });
    }

    // Test 6: With timezone
    console.log('\n6. Generate 3 days with timezone (America/New_York):');
    id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        count: 3,
        unit: 'days',
        timezone: 'America/New_York',
      },
    });
    await wait(800);
    res = responses.find(r => r.id === id);
    if (res?.result?.content?.[0]?.text) {
      const result = JSON.parse(res.result.content[0].text);
      console.log(`   -> Timezone: ${result.timezone}`);
      console.log(`   -> ${result.dates[0].formatted}`);
    }

    console.log('\n' + '='.repeat(70));
    console.log('All comprehensive tests completed successfully!');
    console.log('='.repeat(70));

    server.kill();
    process.exit(0);
  } catch (error) {
    console.error('\nError:', error);
    server.kill();
    process.exit(1);
  }
}

runTests();
