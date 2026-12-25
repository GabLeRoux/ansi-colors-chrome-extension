'use strict';

// Runs app/scripts/colorize.js in a real headless Chrome and checks the resulting DOM.
// Set CHROME to the browser binary if it is not at the default location.
const { suite, test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtemp, rm, writeFile } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const CHROME = process.env.CHROME || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : 'google-chrome');
const SCRIPT = pathToFileURL(path.join(__dirname, '../app/scripts/colorize.js'));
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Chrome can hang on exit after printing the page, so stop it as soon as the output is complete.
function dumpDom(url, profile) {
  return new Promise((resolve, reject) => {
    const chrome = spawn(CHROME, [
      '--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${profile}`, '--dump-dom', url
    ], { stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000, killSignal: 'SIGKILL' });
    let html = '';
    chrome.stdout.setEncoding('utf8').on('data', chunk => {
      html += chunk;
      if (!html.includes('</html>')) return;
      // Helper processes can keep the pipe open, so do not wait for it to close.
      chrome.kill('SIGKILL');
      chrome.stdout.destroy();
      resolve(html);
    });
    chrome.on('error', reject);
    chrome.on('close', () => reject(new Error('Chrome printed no page')));
  });
}

// Show `log` the way Chrome shows a text file, run the script `clicks` times, return the page's HTML.
async function colorize(log, clicks = 1) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ansi-colors-'));
  try {
    const page = path.join(dir, 'page.html');
    const scripts = `<script defer src="${SCRIPT}"></script>`.repeat(clicks);
    await writeFile(page, `<!doctype html><meta charset="utf-8"><title>safe</title>${scripts}<body><pre>${escapeHtml(log)}</pre></body>`);
    const stdout = await dumpDom(pathToFileURL(page).href, path.join(dir, 'profile'));
    return {
      title: stdout.match(/<title>(.*)<\/title>/)[1],
      body: stdout.slice(stdout.indexOf('<body>') + 6, stdout.indexOf('</body>'))
    };
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

const styleOf = (body, text) => body.match(new RegExp(`<span(?: style="([^"]*)")?>${text}</span>`))[1] || '';

suite('colorize', { concurrency: 3 }, () => {
  test('colours: 16, 256, RGB, combined with styles', async () => {
    const { body } = await colorize('\x1b[0;32mgreen\x1b[101mbg\x1b[0m\x1b[1;4;38;5;196mc256\x1b[0;48;2;1;2;3mrgb\x1b[48;5mincomplete');
    assert.equal(styleOf(body, 'green'), 'color: rgb(0, 170, 0);');
    assert.equal(styleOf(body, 'bg'), 'color: rgb(0, 170, 0); background-color: rgb(255, 85, 85);');
    assert.equal(styleOf(body, 'c256'), 'color: rgb(255, 0, 0); font-weight: bold; text-decoration: underline;');
    assert.equal(styleOf(body, 'rgb'), 'background-color: rgb(1, 2, 3);');
    assert.equal(styleOf(body, 'incomplete'), 'background-color: rgb(1, 2, 3);');
  });

  test('reset: full, empty and per attribute', async () => {
    const { body } = await colorize('\x1b[1;31ma\x1b[0mb\x1b[1;31mc\x1b[me\x1b[1;31mf\x1b[39mg\x1b[22mh');
    assert.equal(styleOf(body, 'b'), '');
    assert.equal(styleOf(body, 'e'), '');
    assert.equal(styleOf(body, 'g'), 'font-weight: bold;');
    assert.equal(styleOf(body, 'h'), '');
  });

  test('HTML in the log stays text', async () => {
    const attack = '<script>document.title="pwned"</script><img src=x onerror="document.title=\'pwned\'">';
    const { title, body } = await colorize(`\x1b[31m${attack}\x1b[0m &lt;b>`);
    assert.equal(title, 'safe');
    assert.doesNotMatch(body, /<(script|img|b)\b/);
    assert.ok(body.includes(escapeHtml(attack)));
    assert.ok(body.includes('&amp;lt;b&gt;'));
  });

  test('other escape sequences are removed and line breaks kept', async () => {
    const { body } = await colorize('\x1b]0;title\x07one\x1b[K\x1b(B\n\x1b[2J\x1b]8;;http://x\x1b\\two\x1b');
    assert.match(body, /<pre>/);
    assert.equal(body.replace(/<[^>]*>/g, '').trim(), 'one\ntwo');
  });

  test('a second click keeps the colours', async () => {
    const { body } = await colorize('\x1b[32mgreen\x1b[0m', 2);
    assert.equal(styleOf(body, 'green'), 'color: rgb(0, 170, 0);');
  });
});
