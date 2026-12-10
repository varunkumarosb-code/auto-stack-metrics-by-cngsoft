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

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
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

/**
 * detectStack(rootDir) -> [{ name, url }]
 * Inspects package.json, wrangler.toml, requirements.txt/Pipfile,
 * go.mod, pubspec.yaml, render.yaml, vercel.json, cron, PocketBase.
 */
function detectStack(rootDir) {
  const dir = rootDir || process.cwd();
  const badges = [];
  const seen = new Set();
  const add = (name, color, logo) => {
    if (seen.has(name)) return;
    seen.add(name);
    badges.push(badge(name, color, logo));
  };

  // --- package.json (Node / JS frameworks) ---
  const pkg = readJson(path.join(dir, 'package.json'));
  if (pkg) {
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

  // --- wrangler.toml (Cloudflare Workers) ---
  if (exists(dir, 'wrangler.toml')) {
    add('Cloudflare Workers', 'F38020', 'cloudflare');
  }

  // --- Python: requirements.txt / Pipfile / pyproject.toml ---
  if (exists(dir, 'requirements.txt') || exists(dir, 'Pipfile') || exists(dir, 'pyproject.toml')) {
    add('Python', '3776AB', 'python');
    const reqs = readText(path.join(dir, 'requirements.txt')).toLowerCase();
    const pipfile = readText(path.join(dir, 'Pipfile')).toLowerCase();
    const blob = reqs + '\n' + pipfile;
    if (blob.includes('django')) add('Django', '092E2B', 'django');
    if (blob.includes('flask')) add('Flask', '000000', 'flask');
    if (blob.includes('fastapi')) add('FastAPI', '009688', 'fastapi');
    if (blob.includes('pandas')) add('Pandas', '150458', 'pandas');
    if (blob.includes('numpy')) add('NumPy', '013243', 'numpy');
    if (blob.includes('pytest')) add('Pytest', '0A9EDC', 'pytest');
  }

  // --- Go ---
  if (exists(dir, 'go.mod')) {
    add('Go', '00ADD8', 'go');
  }

  // --- Flutter / Dart ---
  if (exists(dir, 'pubspec.yaml')) {
    add('Flutter', '02569B', 'flutter');
    add('Dart', '0175C2', 'dart');
  }

  // --- Render ---
  if (exists(dir, 'render.yaml')) {
    add('Render', '46E3B7', 'render');
  }

  // --- Vercel ---
  if (exists(dir, 'vercel.json')) {
    add('Vercel', '000000', 'vercel');
  }

  // --- Cron (scheduled jobs) ---
  if (exists(dir, 'cron.yaml') || exists(dir, 'cron.yml') || exists(dir, 'crontab')) {
    add('Cron', 'F6D32B', 'cron');
  }

  // --- PocketBase ---
  if (
    exists(dir, 'pocketbase') ||
    exists(dir, 'pb_data') ||
    exists(dir, 'pocketbase.exe') ||
    (pkg && (has(allDeps(pkg), 'pocketbase') || has(allDeps(pkg), 'pocketbase-js')))
  ) {
    add('PocketBase', 'B8DBE4', 'pocketbase');
  }

  return badges;
}

/** Render badges as a Markdown row. */
function badgesMarkdown(badges) {
  return badges.map((b) => `![${b.name}](${b.url})`).join(' ');
}

module.exports = { detectStack, badgesMarkdown, badge };
