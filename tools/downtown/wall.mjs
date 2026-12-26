// Renders wall.html to public/assets/downtown/wall.webp. Usage: node wall.mjs <folder that has playwright-core in node_modules>/
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), { chromium } = createRequire(process.argv[2])('playwright-core');
const b = await chromium.launch({ channel: 'chrome', headless: true }), p = await b.newPage(); await p.goto('file://' + here + 'wall.html');
const u = await p.evaluate(() => document.getElementById('c').toDataURL('image/webp', 0.78));
fs.writeFileSync(here + '../../public/assets/downtown/wall.webp', Buffer.from(u.split(',')[1], 'base64')); await b.close();
