#!/usr/bin/env node

/**
 * MCP Date-Time Server
 *
 * A simple, clear MCP server that provides accurate date and time information
 * to help LLMs avoid generating incorrect dates and times.
 *
 * Tools provided:
 * - get-current-datetime: Get current date/time in various formats
 * - parse-date: Parse and validate a date string
 * - format-date: Format a date in a specific way
 * - calculate-date-difference: Calculate difference between two dates
 * - add-time-to-date: Add or subtract time from a date
 * - generate-date-list: Generate a list of dates into the future or past
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  CallToolResult,
  TextContent,
} from '@modelcontextprotocol/sdk/types.js';

// Create the MCP server
const server = new Server(
  {
    name: 'mcp-date-time',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool definitions
const tools = [
  {
    name: 'get-current-datetime',
    description: 'Get the current date and time. ALWAYS use this tool when you need to know what time or date it is right now. Returns current datetime in multiple formats including ISO 8601, Unix timestamp, and human-readable format.',
    inputSchema: {
      type: 'object',
      properties: {
        timezone: {
          type: 'string',
          description: 'Optional timezone (e.g., "America/New_York", "Europe/London", "UTC"). Defaults to UTC.',
        },
      },
    },
  },
  {
    name: 'parse-date',
    description: 'Parse and validate a date string. Use this to verify if a date string is valid and get it in standardized formats. Returns the parsed date in ISO 8601, Unix timestamp, and human-readable format.',
    inputSchema: {
      type: 'object',
      properties: {
        dateString: {
          type: 'string',
          description: 'The date string to parse (e.g., "2024-03-15", "March 15, 2024", "2024-03-15T10:30:00Z")',
        },
        timezone: {
          type: 'string',
          description: 'Optional timezone for the parsed date (e.g., "America/New_York", "Europe/London", "UTC"). Defaults to UTC.',
        },
      },
      required: ['dateString'],
    },
  },
  {
    name: 'format-date',
    description: 'Format a date according to a specific pattern. Use this to convert dates between different formats.',
    inputSchema: {
      type: 'object',
      properties: {
        dateString: {
          type: 'string',
          description: 'The date to format (ISO 8601 format recommended, e.g., "2024-03-15T10:30:00Z")',
        },
        format: {
          type: 'string',
          description: 'The desired output format: "iso" (ISO 8601), "unix" (Unix timestamp), "date-only" (YYYY-MM-DD), "time-only" (HH:MM:SS), "datetime" (human-readable), "relative" (relative to now)',
          enum: ['iso', 'unix', 'date-only', 'time-only', 'datetime', 'relative'],
        },
        timezone: {
          type: 'string',
          description: 'Optional timezone (e.g., "America/New_York", "Europe/London", "UTC"). Defaults to UTC.',
        },
      },
      required: ['dateString', 'format'],
    },
  },
  {
    name: 'calculate-date-difference',
    description: 'Calculate the difference between two dates. Returns the difference in days, hours, minutes, and seconds.',
    inputSchema: {
      type: 'object',
      properties: {
        startDate: {
          type: 'string',
          description: 'The start date (ISO 8601 format recommended, e.g., "2024-03-15T10:30:00Z")',
        },
        endDate: {
          type: 'string',
          description: 'The end date (ISO 8601 format recommended, e.g., "2024-03-20T15:45:00Z")',
        },
        unit: {
          type: 'string',
          description: 'The unit to return the difference in: "days", "hours", "minutes", "seconds", "all" (returns all units)',
          enum: ['days', 'hours', 'minutes', 'seconds', 'all'],
        },
      },
      required: ['startDate', 'endDate', 'unit'],
    },
  },
  {
    name: 'add-time-to-date',
    description: 'Add or subtract time from a date. Use positive numbers to add time, negative numbers to subtract.',
    inputSchema: {
      type: 'object',
      properties: {
        dateString: {
          type: 'string',
          description: 'The starting date (ISO 8601 format recommended, e.g., "2024-03-15T10:30:00Z")',
        },
        amount: {
          type: 'number',
          description: 'The amount to add (positive) or subtract (negative). E.g., 5 or -3',
        },
        unit: {
          type: 'string',
          description: 'The unit of time to add/subtract: "years", "months", "days", "hours", "minutes", "seconds"',
          enum: ['years', 'months', 'days', 'hours', 'minutes', 'seconds'],
        },
        timezone: {
          type: 'string',
          description: 'Optional timezone (e.g., "America/New_York", "Europe/London", "UTC"). Defaults to UTC.',
        },
      },
      required: ['dateString', 'amount', 'unit'],
    },
  },
  {
    name: 'generate-date-list',
    description: 'Generate a list of dates into the future or past. Use positive count for future dates, negative for past dates. Returns an array of dates with formatted strings, day of week, and relative time descriptions.',
    inputSchema: {
      type: 'object',
      properties: {
        startDate: {
          type: 'string',
          description: 'Optional starting date (ISO 8601 format, e.g., "2024-03-15T10:30:00Z"). Defaults to current date/time if not provided.',
        },
        count: {
          type: 'number',
          description: 'Number of dates to generate. Positive for future dates (e.g., 10), negative for past dates (e.g., -5).',
        },
        unit: {
          type: 'string',
          description: 'The time unit for incrementing dates: "days", "weeks", "months", "years"',
          enum: ['days', 'weeks', 'months', 'years'],
        },
        timezone: {
          type: 'string',
          description: 'Optional timezone for formatting (e.g., "America/New_York", "Europe/London", "UTC"). Defaults to UTC.',
        },
      },
      required: ['count', 'unit'],
    },
  },
];

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Helper functions for date/time operations
function getCurrentDateTime(timezone?: string): any {
  const now = new Date();
  const tz = timezone || 'UTC';

  try {
    return {
      iso8601: now.toISOString(),
      unix_timestamp: Math.floor(now.getTime() / 1000),
      unix_milliseconds: now.getTime(),
      human_readable: now.toLocaleString('en-US', { timeZone: tz }),
      date_only: now.toLocaleDateString('en-US', { timeZone: tz }),
      time_only: now.toLocaleTimeString('en-US', { timeZone: tz }),
      timezone: tz,
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hour: now.getHours(),
      minute: now.getMinutes(),
      second: now.getSeconds(),
      day_of_week: now.toLocaleDateString('en-US', { weekday: 'long', timeZone: tz }),
    };
  } catch (error) {
    throw new Error(`Invalid timezone: ${tz}. Use IANA timezone names like "America/New_York" or "UTC".`);
  }
}

function parseDate(dateString: string, timezone?: string): any {
  const tz = timezone || 'UTC';

  try {
    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
      throw new Error('Invalid date string');
    }

    return {
      iso8601: date.toISOString(),
      unix_timestamp: Math.floor(date.getTime() / 1000),
      unix_milliseconds: date.getTime(),
      human_readable: date.toLocaleString('en-US', { timeZone: tz }),
      date_only: date.toLocaleDateString('en-US', { timeZone: tz }),
      time_only: date.toLocaleTimeString('en-US', { timeZone: tz }),
      timezone: tz,
      is_valid: true,
    };
  } catch (error) {
    return {
      is_valid: false,
      error: `Could not parse date: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

function formatDate(dateString: string, format: string, timezone?: string): any {
  const tz = timezone || 'UTC';

  try {
    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
      throw new Error('Invalid date string');
    }

    switch (format) {
      case 'iso':
        return { formatted: date.toISOString(), format: 'ISO 8601' };
      case 'unix':
        return { formatted: Math.floor(date.getTime() / 1000).toString(), format: 'Unix Timestamp' };
      case 'date-only':
        return { formatted: date.toISOString().split('T')[0], format: 'YYYY-MM-DD' };
      case 'time-only':
        return { formatted: date.toISOString().split('T')[1].split('.')[0], format: 'HH:MM:SS' };
      case 'datetime':
        return { formatted: date.toLocaleString('en-US', { timeZone: tz }), format: 'Human Readable', timezone: tz };
      case 'relative': {
        const now = new Date();
        const diffMs = date.getTime() - now.getTime();
        const diffSecs = Math.floor(Math.abs(diffMs) / 1000);
        const diffMins = Math.floor(diffSecs / 60);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        let relative = '';
        if (diffDays > 0) {
          relative = `${diffDays} day${diffDays !== 1 ? 's' : ''}`;
        } else if (diffHours > 0) {
          relative = `${diffHours} hour${diffHours !== 1 ? 's' : ''}`;
        } else if (diffMins > 0) {
          relative = `${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
        } else {
          relative = `${diffSecs} second${diffSecs !== 1 ? 's' : ''}`;
        }

        relative += diffMs < 0 ? ' ago' : ' from now';

        return { formatted: relative, format: 'Relative', reference_time: now.toISOString() };
      }
      default:
        throw new Error(`Unknown format: ${format}`);
    }
  } catch (error) {
    throw new Error(`Error formatting date: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function calculateDateDifference(startDate: string, endDate: string, unit: string): any {
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new Error('Invalid date string(s)');
    }

    const diffMs = end.getTime() - start.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (unit === 'all') {
      return {
        milliseconds: diffMs,
        seconds: diffSecs,
        minutes: diffMins,
        hours: diffHours,
        days: diffDays,
        human_readable: `${Math.abs(diffDays)} days, ${Math.abs(diffHours % 24)} hours, ${Math.abs(diffMins % 60)} minutes, ${Math.abs(diffSecs % 60)} seconds`,
        is_past: diffMs < 0,
        start_date: start.toISOString(),
        end_date: end.toISOString(),
      };
    }

    let value: number;
    switch (unit) {
      case 'seconds':
        value = diffSecs;
        break;
      case 'minutes':
        value = diffMins;
        break;
      case 'hours':
        value = diffHours;
        break;
      case 'days':
        value = diffDays;
        break;
      default:
        throw new Error(`Unknown unit: ${unit}`);
    }

    return {
      difference: value,
      unit,
      is_past: diffMs < 0,
      start_date: start.toISOString(),
      end_date: end.toISOString(),
    };
  } catch (error) {
    throw new Error(`Error calculating date difference: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function addTimeToDate(dateString: string, amount: number, unit: string, timezone?: string): any {
  const tz = timezone || 'UTC';

  try {
    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
      throw new Error('Invalid date string');
    }

    const result = new Date(date);

    switch (unit) {
      case 'seconds':
        result.setSeconds(result.getSeconds() + amount);
        break;
      case 'minutes':
        result.setMinutes(result.getMinutes() + amount);
        break;
      case 'hours':
        result.setHours(result.getHours() + amount);
        break;
      case 'days':
        result.setDate(result.getDate() + amount);
        break;
      case 'months':
        result.setMonth(result.getMonth() + amount);
        break;
      case 'years':
        result.setFullYear(result.getFullYear() + amount);
        break;
      default:
        throw new Error(`Unknown unit: ${unit}`);
    }

    return {
      original_date: date.toISOString(),
      result_date: result.toISOString(),
      operation: `${amount >= 0 ? '+' : ''}${amount} ${unit}`,
      human_readable: result.toLocaleString('en-US', { timeZone: tz }),
      timezone: tz,
    };
  } catch (error) {
    throw new Error(`Error adding time to date: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function generateDateList(startDate: string | undefined, count: number, unit: string, timezone?: string): any {
  const tz = timezone || 'UTC';

  try {
    // Parse start date or use current date
    const start = startDate ? new Date(startDate) : new Date();

    if (isNaN(start.getTime())) {
      throw new Error('Invalid start date');
    }

    // Validate unit
    if (!['days', 'weeks', 'months', 'years'].includes(unit)) {
      throw new Error(`Invalid unit: ${unit}. Must be one of: days, weeks, months, years`);
    }

    // Generate dates
    const dates = [];
    const direction = count >= 0 ? 1 : -1;
    const absCount = Math.abs(count);

    for (let i = 0; i < absCount; i++) {
      const currentDate = new Date(start);
      const offset = i * direction;

      switch (unit) {
        case 'days':
          currentDate.setDate(currentDate.getDate() + offset);
          break;
        case 'weeks':
          currentDate.setDate(currentDate.getDate() + offset * 7);
          break;
        case 'months':
          currentDate.setMonth(currentDate.getMonth() + offset);
          break;
        case 'years':
          currentDate.setFullYear(currentDate.getFullYear() + offset);
          break;
      }

      // Format the date
      const isoDate = currentDate.toISOString();
      const formatted = currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: tz,
      });
      const dayOfWeek = currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        timeZone: tz,
      });

      // Calculate relative time
      const now = new Date();
      const diffMs = currentDate.getTime() - now.getTime();
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      let relative = '';
      if (diffDays === 0) {
        relative = 'today';
      } else if (diffDays === 1) {
        relative = 'tomorrow';
      } else if (diffDays === -1) {
        relative = 'yesterday';
      } else if (diffDays > 0) {
        relative = `in ${diffDays} day${diffDays !== 1 ? 's' : ''}`;
      } else {
        relative = `${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''} ago`;
      }

      dates.push({
        date: isoDate,
        formatted,
        day_of_week: dayOfWeek,
        relative,
      });
    }

    return {
      dates,
      count: absCount,
      unit,
      start_date: start.toISOString(),
      direction: count >= 0 ? 'future' : 'past',
      timezone: tz,
    };
  } catch (error) {
    throw new Error(`Error generating date list: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request): Promise<CallToolResult> => {
  try {
    const { name, arguments: args } = request.params;

    let result: any;

    switch (name) {
      case 'get-current-datetime':
        result = getCurrentDateTime(args?.timezone as string | undefined);
        break;

      case 'parse-date':
        if (!args?.dateString) {
          throw new Error('dateString is required');
        }
        result = parseDate(args.dateString as string, args?.timezone as string | undefined);
        break;

      case 'format-date':
        if (!args?.dateString || !args?.format) {
          throw new Error('dateString and format are required');
        }
        result = formatDate(
          args.dateString as string,
          args.format as string,
          args?.timezone as string | undefined
        );
        break;

      case 'calculate-date-difference':
        if (!args?.startDate || !args?.endDate || !args?.unit) {
          throw new Error('startDate, endDate, and unit are required');
        }
        result = calculateDateDifference(
          args.startDate as string,
          args.endDate as string,
          args.unit as string
        );
        break;

      case 'add-time-to-date':
        if (!args?.dateString || args?.amount === undefined || !args?.unit) {
          throw new Error('dateString, amount, and unit are required');
        }
        result = addTimeToDate(
          args.dateString as string,
          args.amount as number,
          args.unit as string,
          args?.timezone as string | undefined
        );
        break;

      case 'generate-date-list':
        if (args?.count === undefined || !args?.unit) {
          throw new Error('count and unit are required');
        }
        result = generateDateList(
          args.startDate as string | undefined,
          args.count as number,
          args.unit as string,
          args?.timezone as string | undefined
        );
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        } as TextContent,
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: error instanceof Error ? error.message : 'Unknown error',
            success: false,
          }, null, 2),
        } as TextContent,
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP Date-Time Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
