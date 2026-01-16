// =============================================================================
// MOCK GITHUB API SERVER
// =============================================================================
// This simulates GitHub's PR Comments API for the interview challenge.
// DO NOT MODIFY THIS FILE - it's the "backend" you're fetching from.
//
// Start with: npm run server
// Runs on: http://localhost:3000
// =============================================================================

import express from 'express';

const app = express();
const PORT = 3000;

// -----------------------------------------------------------------------------
// Seed Data - Simulated PR Comments
// -----------------------------------------------------------------------------

const generateComments = () => {
  const comments = [];
  const authors = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank'];
  
  const commentTemplates = [
    // Security-related comments (what we want to find)
    { body: 'This looks like a potential SQL injection vulnerability. Please use parameterized queries.', isSecurityRelated: true },
    { body: 'Security concern: user input is not sanitized before being passed to the shell command.', isSecurityRelated: true },
    { body: 'I found a vulnerability in the authentication flow - tokens are not being validated properly.', isSecurityRelated: true },
    { body: 'This endpoint lacks rate limiting which could lead to security issues.', isSecurityRelated: true },
    { body: 'The password is stored in plain text. This is a critical security vulnerability!', isSecurityRelated: true },
    { body: 'XSS vulnerability detected - user input is rendered without escaping.', isSecurityRelated: true },
    { body: 'Security review needed: this API key should not be committed to the repo.', isSecurityRelated: true },
    { body: 'Potential path traversal vulnerability in file upload handler.', isSecurityRelated: true },
    
    // Non-security comments (noise)
    { body: 'LGTM! Nice refactoring.', isSecurityRelated: false },
    { body: 'Can you add some unit tests for this function?', isSecurityRelated: false },
    { body: 'Nit: missing semicolon on line 42.', isSecurityRelated: false },
    { body: 'This could be simplified using array.map() instead of a for loop.', isSecurityRelated: false },
    { body: 'Great work on the performance optimization!', isSecurityRelated: false },
    { body: 'Please update the README with the new configuration options.', isSecurityRelated: false },
    { body: 'The variable name `x` is not descriptive. Consider renaming to `userCount`.', isSecurityRelated: false },
    { body: 'This function is getting too long. Consider breaking it into smaller functions.', isSecurityRelated: false },
    { body: 'Nice catch on the edge case!', isSecurityRelated: false },
    { body: 'Can we add logging here for debugging purposes?', isSecurityRelated: false },
    { body: 'The indentation is inconsistent in this file.', isSecurityRelated: false },
    { body: 'Should we memoize this function to improve performance?', isSecurityRelated: false },
    { body: 'Consider using async/await instead of .then() chains.', isSecurityRelated: false },
    { body: 'This PR is getting large. Can we split it into smaller PRs?', isSecurityRelated: false },
    { body: 'The error message could be more descriptive.', isSecurityRelated: false },
    { body: null, isSecurityRelated: false }, // Some comments might have null body (deleted)
    { body: '', isSecurityRelated: false }, // Some comments might be empty
    { body: 'Approved! Ship it 🚀', isSecurityRelated: false },
    { body: 'Let\'s discuss this in the next standup.', isSecurityRelated: false },
    { body: 'I think we should add TypeScript types here.', isSecurityRelated: false },
  ];

  // Generate 87 comments (3 pages: 30 + 30 + 27)
  for (let i = 1; i <= 87; i++) {
    const template = commentTemplates[i % commentTemplates.length];
    const author = authors[i % authors.length];
    const daysAgo = Math.floor(Math.random() * 30);
    const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

    comments.push({
      id: i,
      user: {
        login: author,
        id: 1000 + authors.indexOf(author),
      },
      body: template.body,
      created_at: date.toISOString(),
      updated_at: date.toISOString(),
      html_url: `https://github.com/acme/backend-api/pull/42#discussion_r${i}`,
      path: `src/file${i % 10}.js`,
      line: (i * 7) % 200,
      _isSecurityRelated: template.isSecurityRelated, // For verification only
    });
  }

  return comments;
};

const allComments = generateComments();
const PAGE_SIZE = 30;

// Track rate limiting
let requestCount = 0;
const RATE_LIMIT = 60;
const rateLimitReset = Math.floor(Date.now() / 1000) + 3600;

// -----------------------------------------------------------------------------
// API Endpoint: GET /repos/:owner/:repo/pulls/:pull_number/comments
// -----------------------------------------------------------------------------

app.get('/repos/:owner/:repo/pulls/:pull_number/comments', (req, res) => {
  requestCount++;
  
  const { owner, repo, pull_number } = req.params;
  const page = parseInt(req.query.page) || 1;
  const perPage = Math.min(parseInt(req.query.per_page) || PAGE_SIZE, 100);

  // Check for auth header (GitHub requires this for higher rate limits)
  const authHeader = req.headers.authorization;
  const hasAuth = authHeader && authHeader.startsWith('Bearer ');

  // Simulate rate limiting
  const remaining = Math.max(0, RATE_LIMIT - requestCount);
  
  // Set rate limit headers (like real GitHub)
  res.set({
    'X-RateLimit-Limit': RATE_LIMIT,
    'X-RateLimit-Remaining': remaining,
    'X-RateLimit-Reset': rateLimitReset,
    'X-RateLimit-Resource': 'core',
  });

  // If rate limited, return 403
  if (remaining <= 0) {
    return res.status(403).json({
      message: 'API rate limit exceeded',
      documentation_url: 'https://docs.github.com/rest/overview/resources-in-the-rest-api#rate-limiting'
    });
  }

  // Calculate pagination
  const startIndex = (page - 1) * perPage;
  const endIndex = startIndex + perPage;
  const pageComments = allComments.slice(startIndex, endIndex);
  const totalPages = Math.ceil(allComments.length / perPage);

  // Build Link header for pagination (like real GitHub)
  const baseUrl = `http://localhost:${PORT}/repos/${owner}/${repo}/pulls/${pull_number}/comments`;
  const links = [];
  
  if (page < totalPages) {
    links.push(`<${baseUrl}?page=${page + 1}&per_page=${perPage}>; rel="next"`);
    links.push(`<${baseUrl}?page=${totalPages}&per_page=${perPage}>; rel="last"`);
  }
  if (page > 1) {
    links.push(`<${baseUrl}?page=${page - 1}&per_page=${perPage}>; rel="prev"`);
    links.push(`<${baseUrl}?page=1&per_page=${perPage}>; rel="first"`);
  }

  if (links.length > 0) {
    res.set('Link', links.join(', '));
  }

  // Log request (helpful for debugging)
  console.log(`[${new Date().toISOString()}] GET ${req.path}?page=${page} - Returned ${pageComments.length} comments (${remaining} requests remaining)`);

  res.json(pageComments);
});

// -----------------------------------------------------------------------------
// Health check endpoint
// -----------------------------------------------------------------------------

app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    totalComments: allComments.length,
    securityComments: allComments.filter(c => c._isSecurityRelated).length,
    requestCount,
    rateLimit: {
      limit: RATE_LIMIT,
      remaining: Math.max(0, RATE_LIMIT - requestCount),
      reset: rateLimitReset
    }
  });
});

// Reset rate limit (for testing)
app.post('/reset-rate-limit', (req, res) => {
  requestCount = 0;
  console.log('[RESET] Rate limit counter reset');
  res.json({ message: 'Rate limit reset', remaining: RATE_LIMIT });
});

// -----------------------------------------------------------------------------
// Start Server
// -----------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log('Mock GitHub API Server');
  console.log('='.repeat(60));
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Total comments: ${allComments.length}`);
  console.log(`Security-related comments: ${allComments.filter(c => c._isSecurityRelated).length}`);
  console.log(`Pages (30 per page): ${Math.ceil(allComments.length / PAGE_SIZE)}`);
  console.log('');
  console.log('Endpoints:');
  console.log(`  GET  /repos/:owner/:repo/pulls/:pr/comments`);
  console.log(`  GET  /health`);
  console.log(`  POST /reset-rate-limit`);
  console.log('='.repeat(60));
  console.log('');
});
