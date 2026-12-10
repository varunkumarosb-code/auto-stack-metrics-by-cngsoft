'use strict';

/**
 * detector.js — Auto-detects a repo's tech stack by inspecting manifests.
 * Zero external dependencies. Returns Shields.io flat-square badges.
 */

const fs = require('fs');
const path = require('path');

function badge(name, color, logo = '') {
  const label = encodeURIComponent(name);
  const logoQ = logo ? `&logo=${encodeURIComponent(logo)}&logoColor=white` : '';
  return {
    name,
    url: `https://img.shields.io/badge/${label}-${color}?style=flat-square${logoQ}`,
  };
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

function exists(dir, name) {
  return fs.existsSync(path.join(dir, name));
}

function allDeps(pkg) {
  if (!pkg) return {};
  return { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
}

function has(deps, name) {
  return Object.prototype.hasOwnProperty.call(deps, name);
}

function detectStackFromFiles(filesMap) {
  const badges = [];
  const seen = new Set();
  const add = (name, color, logo) => {
    if (seen.has(name)) return;
    seen.add(name);
    badges.push(badge(name, color, logo));
  };
  const hasFile = (name) => Object.prototype.hasOwnProperty.call(filesMap, name);
  const fileText = (name) => (typeof filesMap[name] === 'string' ? filesMap[name] : '');

  let pkg = null;
  if (hasFile('package.json')) {
    try {
      pkg = JSON.parse(fileText('package.json'));
    } catch {
      pkg = {};
    }
    add('Node.js', '339933', 'nodedotjs');
    const deps = allDeps(pkg);
    if (has(deps, 'react')) add('React', '61DAFB', 'react');
    if (has(deps, 'next')) add('Next.js', '000000', 'nextdotjs');
    if (has(deps, 'vue')) add('Vue', '4FC08D', 'vuedotjs');
    if (has(deps, 'nuxt')) add('Nuxt', '00DC82', 'nuxtdotjs');
    if (has(deps, 'angular') || has(deps, '@angular/core')) add('Angular', 'DD0031', 'angular');
    if (has(deps, 'svelte')) add('Svelte', 'F14139', 'svelte');
    if (has(deps, 'express')) add('Express', '000000', 'express');
    if (has(deps, 'fastify')) add('Fastify', '000000', 'fastify');
    if (has(deps, 'typescript')) add('TypeScript', '3178C6', 'typescript');
    if (has(deps, 'vite')) add('Vite', '646CFF', 'vite');
    if (has(deps, 'tailwindcss')) add('Tailwind CSS', '06B6D4', 'tailwindcss');
    if (has(deps, 'jest')) add('Jest', 'C21325', 'jest');
    if (has(deps, 'vitest')) add('Vitest', '6E9F18', 'vitest');
    if (has(deps, 'prisma')) add('Prisma', '2D3748', 'prisma');
    if (has(deps, 'mongoose')) add('MongoDB', '47A248', 'mongodb');
    if (has(deps, 'pg') || has(deps, 'postgres')) add('PostgreSQL', '4169E1', 'postgresql');
    if (has(deps, 'redis') || has(deps, 'ioredis')) add('Redis', 'DC382D', 'redis');
    if (has(deps, 'electron')) add('Electron', '47848F', 'electron');
    if (has(deps, 'react-native')) add('React Native', '61DAFB', 'react');
    if (has(deps, 'expo')) add('Expo', '000020', 'expo');
  }

  if (hasFile('wrangler.toml')) {
    add('Cloudflare Workers', 'F38020', 'cloudflare');
  }

  if (hasFile('requirements.txt') || hasFile('Pipfile') || hasFile('pyproject.toml')) {
    add('Python', '3776AB', 'python');
    const blob = (fileText('requirements.txt') + '\n' + fileText('Pipfile')).toLowerCase();
    if (blob.includes('django')) add('Django', '092E2B', 'django');
    if (blob.includes('flask')) add('Flask', '000000', 'flask');
    if (blob.includes('fastapi')) add('FastAPI', '009688', 'fastapi');
    if (blob.includes('pandas')) add('Pandas', '150458', 'pandas');
    if (blob.includes('numpy')) add('NumPy', '013243', 'numpy');
    if (blob.includes('pytest')) add('Pytest', '0A9EDC', 'pytest');
  }

  if (hasFile('go.mod')) add('Go', '00ADD8', 'go');

  if (hasFile('pubspec.yaml')) {
    add('Flutter', '02569B', 'flutter');
    add('Dart', '0175C2', 'dart');
  }

  if (hasFile('render.yaml')) add('Render', '46E3B7', 'render');
  if (hasFile('vercel.json')) add('Vercel', '000000', 'vercel');
  if (hasFile('cron.yaml') || hasFile('cron.yml') || hasFile('crontab')) add('Cron', 'F6D32B', 'cron');

  if (
    hasFile('pocketbase') ||
    hasFile('pb_data') ||
    hasFile('pocketbase.exe') ||
    (pkg && (has(allDeps(pkg), 'pocketbase') || has(allDeps(pkg), 'pocketbase-js')))
  ) {
    add('PocketBase', 'B8DBE4', 'pocketbase');
  }

  return badges;
}

/**
 * detectStack(rootDir) -> [{ name, url }]
 * Inspects package.json, wrangler.toml, requirements.txt/Pipfile,
 * go.mod, pubspec.yaml, render.yaml, vercel.json, cron, PocketBase.
 */
function detectStack(rootDir) {
  const dir = rootDir || process.cwd();
  const candidates = [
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
  ];
  const filesMap = {};
  for (const name of candidates) {
    if (exists(dir, name)) {
      filesMap[name] = name === 'pb_data' ? '' : readText(path.join(dir, name));
    }
  }
  return detectStackFromFiles(filesMap);
}

/** Render badges as a Markdown row. */
function badgesMarkdown(badges) {
  return badges.map((b) => `![${b.name}](${b.url})`).join(' ');
}

module.exports = { detectStack, detectStackFromFiles, badgesMarkdown, badge };
