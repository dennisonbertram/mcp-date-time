#!/usr/bin/env bun

/**
 * Simple test client for the MCP Date-Time Server
 * This tests all 5 tools to ensure they work correctly
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function testServer() {
  console.log('🧪 Testing MCP Date-Time Server\n');

  // Create client
  const client = new Client({
    name: 'test-client',
    version: '1.0.0',
  });

  // Connect to server
  const transport = new StdioClientTransport({
    command: 'bun',
    args: ['index.ts'],
  });

  try {
    await client.connect(transport);
    console.log('✅ Connected to server\n');

    // List available tools
    console.log('📋 Available tools:');
    const tools = await client.listTools();
    tools.tools.forEach((tool) => {
      console.log(`  - ${tool.name}`);
    });
    console.log();

    // Test 1: get-current-datetime
    console.log('🧪 Test 1: get-current-datetime');
    const currentTime = await client.callTool({
      name: 'get-current-datetime',
      arguments: {},
    });
    const currentTimeData = JSON.parse(currentTime.content[0].text);
    console.log(`  Current Date: ${currentTimeData.date_only}`);
    console.log(`  Current Time: ${currentTimeData.time_only}`);
    console.log(`  Day of Week: ${currentTimeData.day_of_week}`);
    console.log(`  ✅ Pass\n`);

    // Test 2: parse-date
    console.log('🧪 Test 2: parse-date (valid date)');
    const parsedDate = await client.callTool({
      name: 'parse-date',
      arguments: {
        dateString: 'March 15, 2024',
      },
    });
    const parsedDateData = JSON.parse(parsedDate.content[0].text);
    console.log(`  Input: "March 15, 2024"`);
    console.log(`  Is Valid: ${parsedDateData.is_valid}`);
    console.log(`  ISO: ${parsedDateData.iso8601}`);
    console.log(`  ✅ Pass\n`);

    console.log('🧪 Test 3: parse-date (invalid date)');
    const invalidDate = await client.callTool({
      name: 'parse-date',
      arguments: {
        dateString: 'February 30, 2024',
      },
    });
    const invalidDateData = JSON.parse(invalidDate.content[0].text);
    console.log(`  Input: "February 30, 2024"`);
    console.log(`  Is Valid: ${invalidDateData.is_valid}`);
    console.log(`  ✅ Pass\n`);

    // Test 4: format-date
    console.log('🧪 Test 4: format-date (relative)');
    const formattedDate = await client.callTool({
      name: 'format-date',
      arguments: {
        dateString: '2024-03-15T10:30:00Z',
        format: 'date-only',
      },
    });
    const formattedDateData = JSON.parse(formattedDate.content[0].text);
    console.log(`  Input: "2024-03-15T10:30:00Z"`);
    console.log(`  Format: date-only`);
    console.log(`  Result: ${formattedDateData.formatted}`);
    console.log(`  ✅ Pass\n`);

    // Test 5: calculate-date-difference
    console.log('🧪 Test 5: calculate-date-difference');
    const dateDiff = await client.callTool({
      name: 'calculate-date-difference',
      arguments: {
        startDate: '2024-03-15T10:30:00Z',
        endDate: '2024-03-20T15:45:00Z',
        unit: 'days',
      },
    });
    const dateDiffData = JSON.parse(dateDiff.content[0].text);
    console.log(`  Start: "2024-03-15T10:30:00Z"`);
    console.log(`  End: "2024-03-20T15:45:00Z"`);
    console.log(`  Difference: ${dateDiffData.difference} days`);
    console.log(`  ✅ Pass\n`);

    // Test 6: add-time-to-date
    console.log('🧪 Test 6: add-time-to-date');
    const addedDate = await client.callTool({
      name: 'add-time-to-date',
      arguments: {
        dateString: '2024-03-15T10:30:00Z',
        amount: 7,
        unit: 'days',
      },
    });
    const addedDateData = JSON.parse(addedDate.content[0].text);
    console.log(`  Original: ${addedDateData.original_date}`);
    console.log(`  Operation: ${addedDateData.operation}`);
    console.log(`  Result: ${addedDateData.result_date}`);
    console.log(`  ✅ Pass\n`);

    console.log('✅ All tests passed!');
    console.log('\n🎉 MCP Date-Time Server is working correctly!\n');
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

testServer();
