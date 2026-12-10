'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { streakCard, statsCard, languagesCard } = require('../src/svg');
const { detectStack, badgesMarkdown } = require('../src/detector');
const { streaksFromCalendar, updateReadme, START, END } = require('../src/github');

test('svg: streak card renders animated dark card at 495px', () => {
  const svg = streakCard({ width: 495, total: 100, current: 5, longest: 12 });
  assert.match(svg, /<svg/);
  assert.match(svg, /width="495"/);
  assert.match(svg, /#0d1117/);
  assert.match(svg, /@keyframes pulse/);
  assert.match(svg, /@keyframes grow/);
  assert.match(svg, /100/);
});

test('svg: stats card renders repos/commits/prs/stars', () => {
  const svg = statsCard({ width: 495, repos: 10, commits: 500, prs: 42, stars: 99 });
  assert.match(svg, /Public Repositories/);
  assert.match(svg, /Total Commits/);
  assert.match(svg, /Pull Requests/);
  assert.match(svg, /Total Stars/);
});

test('svg: languages card renders progress bars', () => {
  const svg = languagesCard({
    width: 495,
    languages: [
      { name: 'JavaScript', percent: 60 },
      { name: 'Python', percent: 40 },
    ],
  });
  assert.match(svg, /JavaScript/);
  assert.match(svg, /60%/);
  assert.match(svg, /bar-fg/);
});

test('detector: finds Node/React from package.json', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-'));
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ dependencies: { react: '^18', express: '^4' } })
  );
  const badges = detectStack(dir);
  const names = badges.map((b) => b.name);
  assert.ok(names.includes('Node.js'));
  assert.ok(names.includes('React'));
  assert.ok(names.includes('Express'));
  assert.match(badgesMarkdown(badges), /img\.shields\.io/);
});

test('detector: finds Python, Go, Flutter, Vercel, Render, PocketBase', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-'));
  fs.writeFileSync(path.join(dir, 'requirements.txt'), 'django\n');
  fs.writeFileSync(path.join(dir, 'go.mod'), 'module example\n');
  fs.writeFileSync(path.join(dir, 'pubspec.yaml'), 'name: app\n');
  fs.writeFileSync(path.join(dir, 'vercel.json'), '{}');
  fs.writeFileSync(path.join(dir, 'render.yaml'), 'services: []\n');
  fs.mkdirSync(path.join(dir, 'pb_data'));
  const names = detectStack(dir).map((b) => b.name);
  for (const expected of ['Python', 'Django', 'Go', 'Flutter', 'Dart', 'Vercel', 'Render', 'PocketBase']) {
    assert.ok(names.includes(expected), `missing ${expected}`);
  }
});

test('detector: finds Cloudflare Workers from wrangler.toml', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stack-'));
  fs.writeFileSync(path.join(dir, 'wrangler.toml'), 'name = "api"\n');
  assert.ok(detectStack(dir).map((b) => b.name).includes('Cloudflare Workers'));
});

test('github: streaksFromCalendar computes total/current/longest', () => {
  const calendar = {
    totalContributions: 10,
    weeks: [
      {
        contributionDays: [
          { contributionCount: 1, date: '2026-01-01' },
          { contributionCount: 2, date: '2026-01-02' },
          { contributionCount: 0, date: '2026-01-03' },
          { contributionCount: 3, date: '2026-01-04' },
          { contributionCount: 1, date: '2026-01-05' },
        ],
      },
    ],
  };
  const s = streaksFromCalendar(calendar);
  assert.equal(s.total, 10);
  assert.equal(s.longest, 2);
  assert.equal(s.current, 2);
});

test('github: updateReadme inserts and replaces delimited block', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'readme-'));
  const readme = path.join(dir, 'README.md');
  fs.writeFileSync(readme, '# Hi\n');
  updateReadme(readme, 'BLOCK1');
  let content = fs.readFileSync(readme, 'utf8');
  assert.ok(content.includes(START));
  assert.ok(content.includes('BLOCK1'));
  updateReadme(readme, 'BLOCK2');
  content = fs.readFileSync(readme, 'utf8');
  assert.ok(content.includes('BLOCK2'));
  assert.ok(!content.includes('BLOCK1'));
  assert.ok(content.includes(END));
});
