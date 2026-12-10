'use strict';

/**
 * index.js — Entry point.
 * Detects platform via env:
 *   GITHUB_ACTIONS -> src/github.js
 *   GITLAB_CI      -> src/gitlab.js
 * Local runs fall back to stack detection + placeholder cards.
 */

const fs = require('fs');
const path = require('path');
const { detectStack, badgesMarkdown } = require('./detector');
const { streakCard, statsCard, languagesCard } = require('./svg');

function readInputs() {
  return {
    token: process.env.INPUT_TOKEN || process.env.GITHUB_TOKEN || process.env.GITLAB_TOKEN || '',
    outputDir: process.env.INPUT_OUTPUT_DIR || 'assets',
    cardWidth: process.env.INPUT_CARD_WIDTH || '495',
    timezone: process.env.INPUT_TIMEZONE || 'Asia/Kolkata',
    readmePath: process.env.INPUT_README_PATH || 'README.md',
  };
}

async function runLocal(inputs) {
  const width = Number(inputs.cardWidth) || 495;
  fs.mkdirSync(inputs.outputDir, { recursive: true });
  const badges = detectStack(process.cwd());

  fs.writeFileSync(path.join(inputs.outputDir, 'streak.svg'), streakCard({ width, brand: 'Local' }));
  fs.writeFileSync(path.join(inputs.outputDir, 'stats.svg'), statsCard({ width, brand: 'Local' }));
  fs.writeFileSync(path.join(inputs.outputDir, 'languages.svg'), languagesCard({ width, brand: 'Local' }));

  console.log('🔍 Detected stack:');
  console.log(badgesMarkdown(badges) || '(no manifests found)');
  console.log(`✅ Placeholder cards written to ${inputs.outputDir}/ (run in CI for live metrics).`);
  return { badges };
}

async function main() {
  const inputs = readInputs();
  if (process.env.GITHUB_ACTIONS) {
    const github = require('./github');
    await github.run(inputs);
  } else if (process.env.GITLAB_CI) {
    const gitlab = require('./gitlab');
    await gitlab.run(inputs);
  } else {
    await runLocal(inputs);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('❌', err.message);
    process.exit(1);
  });
}

module.exports = { readInputs, runLocal };
