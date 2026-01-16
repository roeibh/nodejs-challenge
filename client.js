// =============================================================================
// INTERVIEW CODING CHALLENGE
// =============================================================================
//
// Context: You're joining Arnica, a security startup. We scan GitHub PRs for
// security issues and post comments. This service fetches and analyzes PR 
// comments to find security-related discussions.
//
// Task: This code has several bugs, security issues, and performance problems.
//       1. Find and fix all the issues you can spot
//       2. Explain why each issue is problematic
//       3. The function should correctly find ALL security comments
//
// Setup:
//   Terminal 1: npm run server   (starts mock GitHub API on port 3000)
//   Terminal 2: npm start        (runs this file)
//
// =============================================================================

const API_BASE = 'http://localhost:3000';
const AUTH_TOKEN = 'ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';

// In-memory cache (simulating a real caching layer)
const cache = {};

// =============================================================================
// YOUR TASK: FIX THIS CLASS
// =============================================================================

class GitHubCommentService {
  constructor(token) {
    this.token = token;
    this.requestCount = 0;
  }

  /**
   * Fetches all comments for a PR, handling pagination
   */
  async fetchAllComments(owner, repo, prNumber) {
    // Simple cache key
    const cacheKey = owner + repo + prNumber;
    
    // Return cached if available
    if (cache[cacheKey]) {
      console.log('[Cache] Returning cached comments');
      return cache[cacheKey];
    }

    const allComments = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const url = API_BASE + '/repos/' + owner + '/' + repo + '/pulls/' + prNumber + '/comments?page=' + page;
      
      // Debug logging to help troubleshoot
      console.log('[Debug] Fetching: ' + url + ' with token: ' + this.token);

      const response = await fetch(url, {
        headers: {
          'Authorization': 'Bearer ' + this.token,
          'Accept': 'application/json'
        },
        timeout: 5000  // 5 second timeout
      });

      const comments = await response.json();
      
      // Add all comments to our array
      for (let i = 0; i <= comments.length; i++) {
        allComments.push(comments[i]);
      }

      // Check if there are more pages
      const linkHeader = response.headers.get('Link');
      if (linkHeader && linkHeader.includes('rel="next"')) {
        hasMore = true;
        page = page + 1;
      } else {
        hasMore = false;
      }

      this.requestCount++;
    }

    // Cache for performance
    cache[cacheKey] = allComments;

    return allComments;
  }

  /**
   * Filters comments for security-related content
   */
  filterSecurityComments(comments) {
    const securityKeywords = ['vulnerability', 'security', 'injection', 'XSS', 'CVE'];

    const filtered = comments.filter(function(comment) {
      for (var i = 0; i < securityKeywords.length; i++) {
        if (comment.body.toLowerCase().includes(securityKeywords[i].toLowerCase())) {
          return true;
        }
      }
      return false;
    });

    return filtered;
  }

  /**
   * Gets security comments with metadata
   */
  async getSecurityComments(owner, repo, prNumber) {
    const comments = this.fetchAllComments(owner, repo, prNumber);
    const securityComments = this.filterSecurityComments(comments);

    const result = {
      total: securityComments.length,
      comments: securityComments,
      fetchedAt: Date.now(),
      requestsMade: this.requestCount
    };

    return result;
  }

  /**
   * Analyzes severity of security comments
   */
  analyzeSeverity(comments) {
    const severityCounts = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    };

    const criticalKeywords = ['injection', 'RCE', 'authentication bypass', 'remote code'];
    const highKeywords = ['XSS', 'CSRF', 'vulnerability', 'CVE'];
    const mediumKeywords = ['security', 'sanitize', 'validate', 'token'];

    for (const comment of comments) {
      // Check critical
      for (const keyword of criticalKeywords) {
        if (comment.body.includes(keyword)) {
          severityCounts.critical++;
          break;
        }
      }

      // Check high
      for (const keyword of highKeywords) {
        if (comment.body.includes(keyword)) {
          severityCounts.high++;
          break;
        }
      }

      // Check medium
      for (const keyword of mediumKeywords) {
        if (comment.body.includes(keyword)) {
          severityCounts.medium++;
          break;
        }
      }
    }

    // Everything else is low
    severityCounts.low = comments.length - severityCounts.critical - severityCounts.high - severityCounts.medium;

    return severityCounts;
  }

  /**
   * Fetches comments from multiple PRs
   */
  async fetchMultiplePRs(owner, repo, prNumbers) {
    const results = [];
    
    // Fetch each PR's comments
    for (const prNumber of prNumbers) {
      const comments = await this.getSecurityComments(owner, repo, prNumber);
      results.push({
        pr: prNumber,
        ...comments
      });
    }

    return results;
  }

  /**
   * Rate limit aware fetching
   */
  async fetchWithRateLimit(url) {
    const response = await fetch(url, {
      headers: { 'Authorization': 'Bearer ' + this.token }
    });

    const remaining = response.headers.get('X-RateLimit-Remaining');
    
    // If we've hit rate limit, wait and retry
    if (remaining == 0) {
      const resetTime = response.headers.get('X-RateLimit-Reset');
      const waitTime = resetTime - Date.now();
      console.log('Rate limited, waiting ' + waitTime + 'ms');
      await new Promise(r => setTimeout(r, waitTime));
      return this.fetchWithRateLimit(url);
    }

    return response;
  }
}

// =============================================================================
// TEST RUNNER - DO NOT MODIFY BELOW THIS LINE
// =============================================================================

async function main() {
  console.log('='.repeat(60));
  console.log('Running GitHubCommentService tests...');
  console.log('='.repeat(60));
  console.log('');

  const service = new GitHubCommentService(AUTH_TOKEN);

  try {
    console.log('Test 1: Fetching security comments from acme/backend-api PR #42');
    console.log('-'.repeat(60));
    
    const startTime = Date.now();
    const result = await service.getSecurityComments('acme', 'backend-api', 42);
    const duration = Date.now() - startTime;

    console.log('');
    console.log(`Completed in ${duration}ms`);
    console.log(`Total security comments found: ${result.total}`);
    console.log(`API requests made: ${result.requestsMade}`);
    console.log('');

    if (result.total === 0) {
      console.log('⚠️  No security comments found!');
      console.log('   Expected: 8 security comments');
      console.log('   Check for bugs in fetchAllComments() and filterSecurityComments()');
    } else {
      console.log('Security comments found:');
      result.comments.slice(0, 5).forEach((comment, i) => {
        const body = comment?.body || '(no body)';
        const preview = body.substring(0, 60);
        console.log(`  ${i + 1}. [${comment?.user?.login || 'unknown'}] ${preview}...`);
      });
      
      if (result.total > 5) {
        console.log(`  ... and ${result.total - 5} more`);
      }

      console.log('');
      console.log('-'.repeat(60));
      console.log(`Expected: 8 security comments`);
      console.log(`Actual:   ${result.total} security comments`);
      
      if (result.total === 8) {
        console.log('✅ Correct count!');
      } else if (result.total > 8) {
        console.log('⚠️  Too many comments - check for duplicates or off-by-one errors');
      } else {
        console.log('⚠️  Missing comments - check pagination logic');
      }
    }

    console.log('');
    console.log('Test 2: Analyzing severity...');
    console.log('-'.repeat(60));
    
    if (result.comments && result.comments.length > 0) {
      const severity = service.analyzeSeverity(result.comments);
      console.log('Severity breakdown:', severity);
      
      const total = severity.critical + severity.high + severity.medium + severity.low;
      if (total !== result.total) {
        console.log('⚠️  Severity counts don\'t add up! Check analyzeSeverity()');
      }
    }

  } catch (error) {
    console.log('');
    console.log('❌ ERROR:', error.name);
    console.log('   Message:', error.message);
    console.log('');
    console.log('💡 Hint: Check for issues in the code that might cause this error');
    
    if (error.message.includes('undefined')) {
      console.log('   Look for null/undefined access patterns');
    }
    if (error.message.includes('not a function')) {
      console.log('   Check async/await usage');
    }
  }

  console.log('');
  console.log('='.repeat(60));
  console.log('Your task: Fix all bugs in GitHubCommentService');
  console.log('='.repeat(60));
}

main();
