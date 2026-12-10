'use strict';

/**
 * gitlab.js — GitLab platform runner.
 * Uses GitLab REST v4 (membership=true, statistics, languages).
 * Writes GitLab-branded dark SVGs and updates README between delimiters.
 */

const fs = require('fs');
const path = require('path');
const { streakCard, statsCard, languagesCard } = require('./svg');
const { detectStack, badgesMarkdown } = require('./detector');
const { updateReadme } = require('./github');

async function glFetch(url, token) {
  const res = await fetch(url, {
    headers: {
      'Private-Token': token || '',
      'User-Agent': 'auto-stack-metrics-by-cngsoft',
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`GitLab API ${res.status} for ${url}: ${text.slice(0, 300)}`);
  }
  return res.json();
}

async function getUserStats(apiBase, token, username) {
  // Resolve user id by username.
  const users = await glFetch(`${apiBase}/users?username=${encodeURIComponent(username)}`, token);
  const user = Array.isArray(users) ? users[0] : null;
  if (!user) throw new Error(`GitLab user not found: ${username}`);

  // Projects where the user is a member (membership=true).
  const projects = await glFetch(
    `${apiBase}/users/${user.id}/projects?membership=true&per_page=100`,
    token
  );

  let stars = 0;
  const langBytes = {};
  let commits = 0;

  for (const p of projects) {
    stars += p.star_count || 0;
    try {
      const langs = await glFetch(`${apiBase}/projects/${p.id}/languages`, token);
      for (const [k, v] of Object.entries(langs)) langBytes[k] = (langBytes[k] || 0) + v;
    } catch {
      /* ignore */
    }
    try {
      const stats = await glFetch(`${apiBase}/projects/${p.id}/statistics`, token);
      commits += stats.commit_count || 0;
    } catch {
      /* ignore */
    }
  }

  const totalBytes = Object.values(langBytes).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(langBytes)
    .map(([name, bytes]) => ({ name, percent: Math.round((bytes / totalBytes) * 1000) / 10 }))
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 5);

  return { repos: projects.length, stars, commits, languages, user };
}

async function run({ token, outputDir, cardWidth, readmePath, username, apiBase }) {
  const base = (apiBase || process.env.GITLAB_API_BASE || 'https://gitlab.com/api/v4').replace(/\/$/, '');
  const user = username || process.env.GITLAB_USER_LOGIN || process.env.CI_PROJECT_NAMESPACE?.split('/').pop();
  if (!user) throw new Error('GitLab username not found (set GITLAB_USER_LOGIN or pass username).');

  const width = Number(cardWidth) || 495;
  fs.mkdirSync(outputDir, { recursive: true });

  const stats = await getUserStats(base, token, user);

  // GitLab has no public contribution calendar API; derive streak-ish totals from commits.
  const streaks = { total: stats.commits, current: 0, longest: 0 };

  fs.writeFileSync(path.join(outputDir, 'streak.svg'), streakCard({ width, ...streaks, brand: 'GitLab' }));
  fs.writeFileSync(
    path.join(outputDir, 'stats.svg'),
    statsCard({ width, repos: stats.repos, commits: stats.commits, prs: 0, stars: stats.stars, brand: 'GitLab' })
  );
  fs.writeFileSync(
    path.join(outputDir, 'languages.svg'),
    languagesCard({ width, languages: stats.languages, brand: 'GitLab' })
  );

  const badges = detectStack(process.cwd());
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
  console.log(`✅ GitLab cards written to ${outputDir}/ and README updated (${user}).`);
  return { streaks, stats, badges };
}

module.exports = { run, getUserStats };
