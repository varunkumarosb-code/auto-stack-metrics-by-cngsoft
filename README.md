# ⚡ Auto Stack Metrics by CnG Soft

![MIT License](https://img.shields.io/badge/license-MIT-green?style=flat-square)
![Marketplace Ready](https://img.shields.io/badge/GitHub%20Marketplace-ready-orange?style=flat-square)
![Node 20+](https://img.shields.io/badge/Node-20%2B-339933?style=flat-square)
![Zero Dependencies](https://img.shields.io/badge/dependencies-zero-blue?style=flat-square)

Auto-detects your tech stack and generates **self-hosted animated profile streak, stats, and language cards** for **GitHub & GitLab** — no third-party image services, no tracking, full control of your data.

Built by **CnG Soft**.

---

## ✨ Live Preview

<img src="assets/streak.svg" width="495" alt="Contribution streak" />

<img src="assets/stats.svg" width="495" alt="Profile stats" />

<img src="assets/languages.svg" width="495" alt="Top languages" />

> Cards are generated on a schedule and committed to your repo. The previews above are placeholders — run the action once to see your live metrics.

---

## 🚀 Quickstart (30 seconds)

### GitHub

1. Copy [`templates/github-workflow.yml`](templates/github-workflow.yml) to `.github/workflows/auto-stack-metrics.yml` in your **profile repo**.
2. (Optional) Add a `PAT_TOKEN` secret with `repo` read scopes for private-repo metrics.
3. Run the workflow once via **Actions → Auto Stack Metrics → Run workflow**.

### GitLab

1. Copy [`templates/gitlab-ci.yml`](templates/gitlab-ci.yml) to `.gitlab-ci.yml` in your profile repo.
2. Create a **scheduled pipeline** (Build → Pipeline schedules) for automatic refresh.
3. Trigger it manually once to verify.

---

## ⚙️ Inputs

| Input | Default | Description |
|---|---|---|
| `token` | `''` | Personal Access Token with repo read scopes (falls back to `GITHUB_TOKEN` / `GITLAB_TOKEN`). |
| `output-dir` | `assets` | Directory where SVG cards will be written. |
| `card-width` | `495` | Width of generated cards in pixels. |
| `timezone` | `Asia/Kolkata` | Timezone for streak calculation. |
| `readme-path` | `README.md` | Path to target profile README. |

```yaml
- uses: varunkumarosb-code/auto-stack-metrics-by-cngsoft@v1
  with:
    token: ${{ secrets.PAT_TOKEN }}
    output-dir: assets
    card-width: '495'
    timezone: 'Asia/Kolkata'
    readme-path: README.md
```

---

## 📝 README Delimiters

Add these markers to your profile README — the action updates everything between them:

```markdown
<!-- AUTO-STACK:START -->
<!-- AUTO-STACK:END -->
```

If the markers are missing, the action appends a new section automatically.

---

## 🔍 How It Works

- **Stack detection** — inspects `package.json`, `wrangler.toml`, `requirements.txt` / `Pipfile`, `go.mod`, `pubspec.yaml`, `render.yaml`, `vercel.json`, cron files, and PocketBase markers, then renders Shields.io flat-square badges.
- **GitHub** — GraphQL `contributionCalendar` for streaks + REST for repos, commits, PRs, stars, and languages.
- **GitLab** — REST v4 with `membership=true`, project `statistics`, and `languages`.
- **Cards** — dark theme (`#0d1117` / `#30363d` / `#FC6D26`) with CSS animations (expanding progress bars, pulsing flame). 495px wide by default.

---

## 🧪 Local Development

```bash
npm test   # Node built-in test runner
npm start  # local stack detection + placeholder cards
```

Requires Node 20+. Zero external runtime dependencies.

---

## 📄 License

MIT — Copyright (c) 2026 CnG Soft / Varun Kumar. See [LICENSE](LICENSE).
