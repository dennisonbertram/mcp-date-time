# Usage Example

This document shows how to install and use the MCP Date-Time Server with Claude Code.

## Installation

```bash
# Navigate to your project directory
cd /path/to/mcp-date-time

# Install dependencies
bun install

# Add to Claude Code
claude mcp add --transport stdio mcp-date-time -- bun /Users/dennisonbertram/Develop/ModelContextProtocol/mcp-date-time/index.ts
```

## Verification

After installation, verify the server is working:

```bash
# In Claude Code, check available MCP servers
/mcp
```

You should see `mcp-date-time` listed with 5 tools.

## Example Conversations

### Example 1: Getting Current Date/Time

**User:** What's today's date?

**Claude (without MCP):** Based on my training data, today is... [incorrect guess]

**Claude (with MCP Date-Time):**
1. Calls `get-current-datetime` tool
2. Receives: `{ "date_only": "11/12/2025", "day_of_week": "Wednesday", ... }`
3. Responds: "Today is Wednesday, November 12, 2025"

### Example 2: Date Calculations

**User:** How many days until Christmas?

**Claude:**
1. Calls `get-current-datetime` → gets today's date
2. Calls `calculate-date-difference` with startDate=today, endDate="2025-12-25", unit="days"
3. Receives: `{ "difference": 43, "unit": "days" }`
4. Responds: "There are 43 days until Christmas 2025"

### Example 3: Date Validation

**User:** Is February 30th a valid date?

**Claude:**
1. Calls `parse-date` with dateString="February 30, 2025"
2. Receives: JavaScript auto-corrects to March 2, 2025 (valid but adjusted)
3. Responds with the corrected date and explanation

### Example 4: Relative Dates

**User:** What was the date 2 weeks ago?

**Claude:**
1. Calls `get-current-datetime` → gets today
2. Calls `add-time-to-date` with amount=-14, unit="days"
3. Receives: `{ "result_date": "2025-10-29T...", "operation": "-14 days" }`
4. Responds: "Two weeks ago was October 29, 2025"

### Example 5: Date Formatting

**User:** Convert "March 15, 2024" to ISO format

**Claude:**
1. Calls `parse-date` with dateString="March 15, 2024"
2. Receives: `{ "iso8601": "2024-03-15T04:00:00.000Z", "is_valid": true }`
3. Responds: "In ISO 8601 format: 2024-03-15T04:00:00.000Z"

## Why This Works

### The Problem
LLMs have fixed training cutoffs and can't know:
- The current date and time
- How to accurately calculate date differences
- Whether dates are valid
- How to handle timezones

### The Solution
By providing simple, well-documented tools:
- **Clear names**: `get-current-datetime` (not `gcd` or `now`)
- **Explicit descriptions**: "ALWAYS use this tool when you need to know what time or date it is right now"
- **Structured output**: Multiple formats returned (ISO, Unix, human-readable, etc.)
- **Error handling**: Invalid inputs return clear errors, not exceptions
- **Timezone support**: All tools support optional timezones

## Tool Reference Quick Guide

| Tool | Use Case | Example |
|------|----------|---------|
| `get-current-datetime` | What's today? | Get current date/time |
| `parse-date` | Is this valid? | Validate "Feb 30" |
| `format-date` | Convert format | ISO to human-readable |
| `calculate-date-difference` | How long until? | Days until Christmas |
| `add-time-to-date` | What date was/will be? | 2 weeks ago |

## Best Practices for LLMs

When Claude uses these tools, it should:

1. **Always get current time first** when dealing with "today", "now", "current", etc.
   ```
   User: "What day is it?"
   Claude: [calls get-current-datetime] → "Today is Wednesday, November 12, 2025"
   ```

2. **Chain tools for complex queries**
   ```
   User: "How many days until New Year?"
   Claude:
     [calls get-current-datetime] → today
     [calls calculate-date-difference] → days between today and 2026-01-01
   ```

3. **Validate uncertain dates**
   ```
   User: "Schedule for February 30th"
   Claude: [calls parse-date] → detects invalid date → asks user to clarify
   ```

4. **Use appropriate formats**
   - ISO 8601 for APIs and storage
   - Human-readable for user display
   - Relative for recent dates ("5 days ago")
   - Unix timestamp for systems integration

## Troubleshooting

### Server not showing up in `/mcp`
- Check installation: `claude mcp list`
- Verify path in the add command is correct
- Try: `claude mcp remove mcp-date-time` then reinstall

### Tools not working
- Run test suite: `bun run test-client.ts`
- Check server logs for errors
- Verify dependencies are installed: `bun install`

### Timezone issues
- Always specify timezone if working with specific regions
- Default is UTC if not specified
- Use IANA timezone names: "America/New_York", not "EST"

## Future Enhancements (Ideas)

- Recurring dates (every Monday, etc.)
- Business day calculations (excluding weekends/holidays)
- Timezone conversions between regions
- Natural language date parsing ("next Tuesday")
- Date range generation

## Contributing

Found a bug or have a feature request? Open an issue on GitHub!

This server should remain simple and focused on its core mission: providing accurate, reliable date/time information to LLMs.
