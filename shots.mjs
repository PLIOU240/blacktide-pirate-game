// Playtest and screenshot runner for Blacktide (Node 22, playwright-core from the shared cache).
// Usage:
//   node shots.mjs shots     — serve game/, take the 4 screenshots from shots.json
//   node shots.mjs playtest  — load the game, press Enter, sail and fire, report console/page errors
// Both modes print a JSON summary; a non-zero exit means something failed.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mode = process.argv[2] ?? 'shots';
const PORT = 8123;
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;

function startServer() {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: here, stdio: 'pipe' });
    proc.stdout.on('data', (d) => {
      if (String(d).includes('game/ is on')) resolve(proc);
    });
    proc.stderr.on('data', (d) => process.stderr.write(String(d)));
    proc.on('error', reject);
    setTimeout(() => reject(new Error('server did not start')), 10000);
  });
}

async function openPage(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()}`));
  await page.goto(url, { waitUntil: 'load', timeout: 20000 });
  return { page, errors };
}

async function takeShots() {
  const plan = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
  const server = await startServer();
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const results = [];
  try {
    for (const shot of plan) {
      const { page, errors } = await openPage(browser, `http://127.0.0.1:${PORT}/${shot.query}`);
      await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
      const screen = await page.evaluate(() => window.__shotScreen);
      const probe = await page.evaluate(() => {
        const w = window.__blacktide;
        return { gold: w.ship.gold, score: w.score, hull: Math.round(w.ship.hull), enemies: w.enemies.length, balls: w.balls.length, screen: w.screen };
      });
      const path = join(here, 'screenshots', shot.name);
      await page.screenshot({ path, type: 'jpeg', quality: 82 });
      const size = (await import('node:fs')).statSync(path).size;
      results.push({ name: shot.name, screen, bytes: size, errors, probe });
      await page.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(JSON.stringify({ mode: 'shots', results }, null, 2));
  const bad = results.filter((r) => r.errors.length > 0 || r.bytes > 262144);
  if (bad.length > 0) process.exitCode = 1;
}

async function playtest() {
  const server = await startServer();
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const { page, errors } = await openPage(browser, `http://127.0.0.1:${PORT}/?seed=7`);
  const report = { mode: 'playtest', errors, states: {} };
  try {
    await page.waitForTimeout(1500);
    report.states.title = await page.evaluate(() => ({ screen: window.__shotScreen }));
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    // Sail: hold W to raise sail, steer left/right, fire a broadside.
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(200);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyA');
    await page.waitForTimeout(1200);
    await page.keyboard.up('KeyA');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(1200);
    await page.keyboard.up('KeyD');
    await page.keyboard.press('Space');
    await page.waitForTimeout(3000);
    report.states.afterSail = await page.evaluate(() => {
      // Reach into the live game through the canvas state is not exposed; use the DOM status line.
      return { status: document.getElementById('status')?.textContent ?? '' };
    });
    // Keep sailing for 25 seconds to exercise spawns, pickups and combat.
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(200);
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(25000);
    report.states.after25s = await page.evaluate(() => ({
      status: document.getElementById('status')?.textContent ?? '',
    }));
    await page.keyboard.press('KeyP');
    await page.waitForTimeout(300);
    await page.keyboard.press('KeyP');
    await page.waitForTimeout(500);
    report.states.final = await page.evaluate(() => ({
      status: document.getElementById('status')?.textContent ?? '',
    }));
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(JSON.stringify(report, null, 2));
  if (errors.length > 0) process.exitCode = 1;
}

if (mode === 'playtest') await playtest();
else await takeShots();
