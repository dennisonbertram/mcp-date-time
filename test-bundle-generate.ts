#!/usr/bin/env bun

/**
 * Test the bundled version of generate-date-list
 */

import { spawn } from 'child_process';

console.log('Testing bundled MCP Date-Time Server - generate-date-list\n');

const server = spawn('node', ['dist/index.js'], {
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

async function runTest() {
  try {
    await wait(500);

    sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0.0' },
    });
    await wait(500);

    console.log('Test: Generate 10 days into future');
    const testId = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        count: 10,
        unit: 'days',
      },
    });
    await wait(1000);

    const testResponse = responses.find(r => r.id === testId);
    if (testResponse?.result?.content?.[0]?.text) {
      const result = JSON.parse(testResponse.result.content[0].text);
      console.log(`\nSuccess! Generated ${result.dates.length} dates`);
      console.log(`First: ${result.dates[0].formatted}`);
      console.log(`Last: ${result.dates[9].formatted}`);
      console.log('\nBundled version works correctly!');
    } else {
      console.log('Failed to get response');
    }

    server.kill();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    server.kill();
    process.exit(1);
  }
}

runTest();
