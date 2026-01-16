# Arnica Interview - Coding Challenge

## Quick Start

### Prerequisites
- Node.js 18+ (or 16+ will also work)

### Installation

**macOS (with Homebrew):**
```bash
brew install node
```

**Windows (with winget):**
```bash
winget install OpenJS.NodeJS.LTS
```

**Or download from:** https://nodejs.org/

### Verify Installation
```bash
node --version
# Should output: v18.x.x or higher
```

---

## Running the Challenge

You need **two terminal windows**:

**Terminal 1 - Start the mock API server:**
```bash
npm install
npm run server
```

You should see:
```
Mock GitHub API Server
Server running at http://localhost:3000
Total comments: 87
Security-related comments: 8
```

**Terminal 2 - Run the client code:**
```bash
npm start
```

---

## Your Task

Open `client.js` and find the `GitHubCommentService` class.

This class has multiple methods for fetching and analyzing GitHub PR comments. **It has bugs across several categories:**

- 🔴 **Correctness bugs** - wrong results or crashes
- 🔒 **Security issues** - things you'd never do in production
- ⚡ **Performance problems** - inefficient patterns

Your job:

1. **Find and fix all issues** - run the code, see what happens, fix it
2. **Explain why each issue matters** - security? performance? correctness?
3. **Get the correct result** - should find **8 security comments**

### Hints

- Run the code first - what error do you get?
- Look at both the error AND the output carefully
- Think about what this code would do in production at scale
- Check what gets logged to the console...

---

## API Documentation

The mock server simulates GitHub's PR Comments API:

**Endpoint:** `GET /repos/:owner/:repo/pulls/:pr_number/comments`

**Query params:**
- `page` - Page number (default: 1)
- `per_page` - Results per page (default: 30, max: 100)

**Response headers:**
- `Link` - Pagination links (next, prev, first, last)
- `X-RateLimit-Limit` - Max requests per hour
- `X-RateLimit-Remaining` - Requests remaining
- `X-RateLimit-Reset` - Unix timestamp (seconds) when limit resets

**Example response:**
```json
[
  {
    "id": 1,
    "user": { "login": "alice", "id": 1000 },
    "body": "This looks like a SQL injection vulnerability...",
    "created_at": "2025-01-10T12:00:00Z",
    "path": "src/file1.js",
    "line": 42
  }
]
```

Note: Some comments may have `null` or empty body (deleted/empty comments).

---

## Useful Commands

```bash
# Install dependencies
npm install

# Start the mock API server
npm run server

# Run your solution
npm start

# Reset rate limit (if you hit it)
curl -X POST http://localhost:3000/reset-rate-limit

# Check server health & stats
curl http://localhost:3000/health
```

---

## Time Limit

- **25 minutes** for bug finding and fixes
- **5 minutes** for discussion of your approach

Good luck!
