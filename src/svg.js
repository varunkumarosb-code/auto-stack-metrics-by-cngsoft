'use strict';

/**
 * svg.js — Animated SVG card generators (dark theme).
 * Zero external dependencies. All cards default to 495px wide.
 */

const THEME = {
  bg: '#0d1117',
  border: '#30363d',
  accent: '#FC6D26',
  text: '#e6edf3',
  muted: '#8b949e',
  green: '#3fb950',
};

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function baseStyle() {
  return `
  .card { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
  .title { font-size: 15px; font-weight: 600; fill: ${THEME.text}; }
  .label { font-size: 12px; fill: ${THEME.muted}; }
  .value { font-size: 13px; font-weight: 600; fill: ${THEME.text}; }
  .big { font-size: 28px; font-weight: 700; fill: ${THEME.accent}; }
  .bar-bg { fill: #21262d; }
  .bar-fg { fill: ${THEME.accent}; transform-origin: 0 0; animation: grow 1.2s ease-out both; }
  .flame { transform-origin: center; animation: pulse 1.6s ease-in-out infinite; }
  .fade { animation: fadein 0.8s ease-out both; }
  @keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.15); } }
  @keyframes fadein { from { opacity: 0; } to { opacity: 1; } }
`;
}

function wrapCard({ width, height, title, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <style>${baseStyle()}</style>
  <rect class="card" x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="6" fill="${THEME.bg}" stroke="${THEME.border}"/>
  <text class="title" x="20" y="30">${escapeXml(title)}</text>
  ${body}
</svg>
`;
}

/**
 * Streak card: total contributions, current streak, longest streak.
 */
function streakCard({ width = 495, total = 0, current = 0, longest = 0, brand = 'GitHub' }) {
  const height = 150;
  const col = (x, label, value, extra = '') =>
    `<g class="fade" transform="translate(${x},70)">
       <text class="big" x="0" y="0">${value}</text>
       <text class="label" x="0" y="22">${label}</text>
       ${extra}
     </g>`;
  const body = `
  <g class="flame" transform="translate(${width - 52},14)">
    <text font-size="26">🔥</text>
  </g>
  ${col(20, 'Total Contributions', total)}
  ${col(width / 2 - 60, 'Current Streak', current)}
  ${col(width - 150, 'Longest Streak', longest)}
  <rect class="bar-bg" x="20" y="${height - 26}" width="${width - 40}" height="6" rx="3"/>
  <rect class="bar-fg" x="20" y="${height - 26}" width="${width - 40}" height="6" rx="3"/>
  <text class="label" x="20" y="${height - 34}">${escapeXml(brand)} contribution streak</text>
`;
  return wrapCard({ width, height, title: '🔥 Contribution Streak', body });
}

/**
 * Stats card: repos, commits, PRs, stars.
 */
function statsCard({ width = 495, repos = 0, commits = 0, prs = 0, stars = 0, brand = 'GitHub' }) {
  const height = 172;
  const row = (y, label, value) =>
    `<g class="fade">
       <text class="label" x="20" y="${y}">${label}</text>
       <text class="value" x="${width - 20}" y="${y}" text-anchor="end">${value}</text>
     </g>`;
  const body = `
  ${row(58, '📦 Public Repositories', repos)}
  ${row(84, '💾 Total Commits', commits)}
  ${row(110, '🔀 Pull Requests', prs)}
  ${row(136, '⭐ Total Stars', stars)}
  <text class="label" x="20" y="${height - 12}">${escapeXml(brand)} stats</text>
`;
  return wrapCard({ width, height, title: '📊 Profile Stats', body });
}

/**
 * Languages card: top languages with animated progress bars.
 * languages: [{ name, percent }] (percent 0-100)
 */
function languagesCard({ width = 495, languages = [], brand = 'GitHub' }) {
  const rows = languages.slice(0, 5);
  const rowH = 26;
  const height = 60 + Math.max(rows.length, 1) * rowH + 20;
  const barW = width - 180;
  const body = rows.length
    ? rows
        .map((l, i) => {
          const y = 56 + i * rowH;
          const pct = Math.max(0, Math.min(100, Number(l.percent) || 0));
          const w = Math.round((barW * pct) / 100);
          return `<g class="fade">
            <text class="label" x="20" y="${y}">${escapeXml(l.name)}</text>
            <rect class="bar-bg" x="130" y="${y - 10}" width="${barW}" height="8" rx="4"/>
            <rect class="bar-fg" x="130" y="${y - 10}" width="${w}" height="8" rx="4"/>
            <text class="value" x="${width - 20}" y="${y}" text-anchor="end">${pct}%</text>
          </g>`;
        })
        .join('\n')
    : `<text class="label" x="20" y="70">No language data yet.</text>`;
  return wrapCard({ width, height, title: '🌐 Top Languages', body }) + `\n<!-- ${escapeXml(brand)} -->`;
}

module.exports = { THEME, escapeXml, streakCard, statsCard, languagesCard };
