#!/usr/bin/env bun

/**
 * Example output demonstration for generate-date-list tool
 */

import { spawn } from 'child_process';

console.log('='.repeat(70));
console.log('Example Output: generate-date-list Tool');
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
      } catch (e) {
        // Ignore non-JSON output
      }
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

async function runExamples() {
  try {
    await wait(500);

    // Initialize
    sendRequest('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'example-client', version: '1.0.0' },
    });
    await wait(500);

    // Example 1: 5 days into future
    console.log('\nExample 1: Next 5 days');
    console.log('-'.repeat(70));
    const ex1Id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        count: 5,
        unit: 'days',
      },
    });
    await wait(1000);

    const ex1Response = responses.find(r => r.id === ex1Id);
    if (ex1Response?.result?.content?.[0]?.text) {
      const result = JSON.parse(ex1Response.result.content[0].text);
      console.log(`Direction: ${result.direction}`);
      console.log(`Total dates: ${result.count}`);
      console.log('\nDates:');
      result.dates.forEach((d: any, i: number) => {
        console.log(`  ${i + 1}. ${d.formatted}`);
        console.log(`     Day: ${d.day_of_week}`);
        console.log(`     Relative: ${d.relative}`);
        console.log(`     ISO: ${d.date}`);
        console.log();
      });
    }

    // Example 2: 3 days in the past
    console.log('\nExample 2: Last 3 days');
    console.log('-'.repeat(70));
    const ex2Id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        count: -3,
        unit: 'days',
      },
    });
    await wait(1000);

    const ex2Response = responses.find(r => r.id === ex2Id);
    if (ex2Response?.result?.content?.[0]?.text) {
      const result = JSON.parse(ex2Response.result.content[0].text);
      console.log(`Direction: ${result.direction}`);
      console.log(`Total dates: ${result.count}`);
      console.log('\nDates:');
      result.dates.forEach((d: any, i: number) => {
        console.log(`  ${i + 1}. ${d.formatted} - ${d.relative}`);
      });
      console.log();
    }

    // Example 3: 4 weeks starting from specific date
    console.log('\nExample 3: 4 weeks starting from January 1, 2025');
    console.log('-'.repeat(70));
    const ex3Id = sendRequest('tools/call', {
      name: 'generate-date-list',
      arguments: {
        startDate: '2025-01-01',
        count: 4,
        unit: 'weeks',
      },
    });
    await wait(1000);

    const ex3Response = responses.find(r => r.id === ex3Id);
    if (ex3Response?.result?.content?.[0]?.text) {
      const result = JSON.parse(ex3Response.result.content[0].text);
      console.log(`Start date: ${result.start_date}`);
      console.log(`Unit: ${result.unit}`);
      console.log('\nDates:');
      result.dates.forEach((d: any, i: number) => {
        console.log(`  Week ${i + 1}: ${d.formatted}`);
      });
      console.log();
    }

    console.log('='.repeat(70));
    console.log('Examples completed successfully!');
    console.log('='.repeat(70));

    server.kill();
    process.exit(0);
  } catch (error) {
    console.error('\nError:', error);
    server.kill();
    process.exit(1);
  }
}

runExamples();
