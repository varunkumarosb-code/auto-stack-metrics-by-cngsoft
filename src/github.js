'use strict';

/**
 * github.js — GitHub platform runner.
 * Uses GraphQL contributionCalendar + REST (repos, commits, PRs, stars, languages).
 * Writes assets/streak.svg, assets/stats.svg, assets/languages.svg
 * and updates README between <!-- AUTO-STACK:START --> / <!-- AUTO-STACK:END -->.
 */

const fs = require('fs');
const path = require('path');
const { streakCard, statsCard, languagesCard } = require('./svg');
const { detectStack, detectStackFromFiles, badgesMarkdown } = require('./detector');

const START = '<!-- AUTO-STACK:START -->';
const END = '<!-- AUTO-STACK:END -->';

async function ghFetch(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'auto-stack-metrics-by-cngsoft',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`GitHub API ${res.status} for ${url}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

async function getContributionCalendar(token, username) {
  const query = `query($login:String!){ user(login:$login){ contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { contributionCount date } } } } } }`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'auto-stack-metrics-by-cngsoft',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`GitHub GraphQL ${res.status}: ${text.slice(0, 300)}`);
  }
  const json = await res.json();
  if (json.errors) throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors).slice(0, 300)}`);
  return json.data.user.contributionsCollection.contributionCalendar;
}

function streaksFromCalendar(calendar) {
  const days = (calendar.weeks || []).flatMap((w) => w.contributionDays || []);
  const total = calendar.totalContributions || 0;
  let current = 0;
  let longest = 0;
  let run = 0;
  for (const d of days) {
    if (d.contributionCount > 0) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }
  // Current streak: count back from the last day with contributions.
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current += 1;
    else if (current > 0) break;
    // skip trailing zero days (today may have no contributions yet)
  }
  return { total, current, longest };
}

async function getRepoStats(token, username) {
  let repos;
  if (token) {
    try {
      repos = await ghFetch(
        'https://api.github.com/user/repos?affiliation=owner&per_page=100&sort=pushed',
        token
      );
    } catch {
      repos = await ghFetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&type=owner&sort=pushed`,
        token
      );
    }
  } else {
    repos = await ghFetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&type=owner&sort=pushed`,
      token
    );
  }
  let stars = 0;
  const langBytes = {};
  for (const repo of repos) {
    stars += repo.stargazers_count || 0;
    try {
      const langs = await ghFetch(repo.languages_url, token);
      for (const [k, v] of Object.entries(langs)) langBytes[k] = (langBytes[k] || 0) + v;
    } catch {
      /* ignore per-repo language failures */
    }
  }
  const totalBytes = Object.values(langBytes).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(langBytes)
    .map(([name, bytes]) => ({ name, percent: Math.round((bytes / totalBytes) * 1000) / 10 }))
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 5);
  return { repos: repos.length, stars, languages, repoList: repos };
}

const MANIFEST_NAMES = new Set([
  'package.json',
  'wrangler.toml',
  'requirements.txt',
  'Pipfile',
  'pyproject.toml',
  'go.mod',
  'pubspec.yaml',
  'render.yaml',
  'vercel.json',
  'cron.yaml',
  'cron.yml',
  'crontab',
  'pocketbase',
  'pb_data',
  'pocketbase.exe',
]);

async function detectStackAcrossRepos(token, repos, localBadges) {
  const merged = new Map();
  for (const b of localBadges || []) merged.set(b.name, b);

  const recent = (repos || []).slice(0, 15);
  for (const repo of recent) {
    if (!repo || !repo.full_name) continue;
    try {
      const contents = await ghFetch(
        `https://api.github.com/repos/${repo.full_name}/contents`,
        token
      );
      if (!Array.isArray(contents)) continue;
      const filesMap = {};
      for (const item of contents) {
        if (!MANIFEST_NAMES.has(item.name)) continue;
        if (item.type === 'dir' || !item.download_url) {
          filesMap[item.name] = '';
          continue;
        }
        try {
          const res = await fetch(item.download_url, {
            headers: {
              'User-Agent': 'auto-stack-metrics-by-cngsoft',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });
          filesMap[item.name] = res.ok ? await res.text() : '';
        } catch {
          filesMap[item.name] = '';
        }
      }
      for (const b of detectStackFromFiles(filesMap)) {
        if (!merged.has(b.name)) merged.set(b.name, b);
      }
    } catch {
      /* ignore repos without root contents */
    }
  }
  return Array.from(merged.values());
}

async function getCommitAndPrCounts(token, username) {
  let commits = 0;
  let prs = 0;
  try {
    const search = await ghFetch(
      `https://api.github.com/search/commits?q=author:${encodeURIComponent(username)}`,
      token
    );
    commits = search.total_count || 0;
  } catch {
    commits = 0;
  }
  try {
    const search = await ghFetch(
      `https://api.github.com/search/issues?q=author:${encodeURIComponent(username)}+type:pr`,
      token
    );
    prs = search.total_count || 0;
  } catch {
    prs = 0;
  }
  return { commits, prs };
}

function updateReadme(readmePath, block) {
  let content = '';
  try {
    content = fs.readFileSync(readmePath, 'utf8');
  } catch {
    content = '# Profile\n\n';
  }
  const section = `${START}\n${block}\n${END}`;
  if (content.includes(START) && content.includes(END)) {
    content = content.replace(new RegExp(`${escapeRegExp(START)}[\\s\\S]*?${escapeRegExp(END)}`), section);
  } else {
    content = content.replace(/\s*$/, '') + `\n\n${section}\n`;
  }
  fs.writeFileSync(readmePath, content);
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function run({ token, outputDir, cardWidth, readmePath, username }) {
  const user = username || process.env.GITHUB_ACTOR || process.env.GITHUB_REPOSITORY_OWNER;
  if (!user) throw new Error('GitHub username not found (set GITHUB_ACTOR or pass username).');

  const width = Number(cardWidth) || 495;
  fs.mkdirSync(outputDir, { recursive: true });

  const [calendar, repoStats, counts] = await Promise.all([
    getContributionCalendar(token, user),
    getRepoStats(token, user),
    getCommitAndPrCounts(token, user),
  ]);

  const streaks = streaksFromCalendar(calendar);

  fs.writeFileSync(path.join(outputDir, 'streak.svg'), streakCard({ width, ...streaks, brand: 'GitHub' }));
  fs.writeFileSync(
    path.join(outputDir, 'stats.svg'),
    statsCard({ width, repos: repoStats.repos, commits: counts.commits, prs: counts.prs, stars: repoStats.stars, brand: 'GitHub' })
  );
  fs.writeFileSync(
    path.join(outputDir, 'languages.svg'),
    languagesCard({ width, languages: repoStats.languages, brand: 'GitHub' })
  );

  const localBadges = detectStack(process.cwd());
  const badges = await detectStackAcrossRepos(token, repoStats.repoList, localBadges);
  const block = [
    '## 🛠 Tech Stack',
    '',
    badgesMarkdown(badges),
    '',
    '## 📊 Profile Metrics',
    '',
    `<img src="${outputDir}/streak.svg" width="${width}" alt="Contribution streak" />`,
    '',
    `<img src="${outputDir}/stats.svg" width="${width}" alt="Profile stats" />`,
    '',
    `<img src="${outputDir}/languages.svg" width="${width}" alt="Top languages" />`,
  ].join('\n');

  updateReadme(readmePath, block);
  console.log(`✅ GitHub cards written to ${outputDir}/ and README updated (${user}).`);
  return { streaks, repoStats, counts, badges };
}

module.exports = { run, streaksFromCalendar, updateReadme, START, END };
