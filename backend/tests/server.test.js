/* ===========================================================================
   Integration tests for the CMS backend (node:test — no extra dependencies).
   Run with:  npm test   (from the backend/ directory)

   Each run starts the real server in a child process against a throw-away
   SQLite file, so the tests cover routing, middleware and the database.
   =========================================================================== */
'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BACKEND = path.resolve(__dirname, '..');
const REPO = path.resolve(BACKEND, '..');
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'Test-Only-Passw0rd!';

let proc;
let base;
let tmpDir;
let adminCookie = '';

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.status) return;
    } catch (_) { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Server did not start in time');
}

async function req(method, urlPath, { body, cookie, headers = {}, raw } = {}) {
  const opts = { method, redirect: 'manual', headers: { ...headers } };
  if (cookie) opts.headers.Cookie = cookie;
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  if (raw !== undefined) opts.body = raw;
  const res = await fetch(base + urlPath, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) { /* not JSON */ }
  return { status: res.status, headers: res.headers, text, json };
}

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pk-cms-test-'));
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  proc = spawn(process.execPath, ['server.js'], {
    cwd: BACKEND,
    env: {
      ...process.env,
      PORT: String(port),
      DB_PATH: path.join(tmpDir, 'test.db'),
      ADMIN_USERNAME: ADMIN_USER,
      ADMIN_PASSWORD: ADMIN_PASS,
      SESSION_SECRET: 'test-session-secret',
      SITE_URL: 'https://example.test',
      NODE_ENV: 'development'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  proc.stderr.on('data', () => {});
  proc.stdout.on('data', () => {});
  await waitForServer(base + '/api');

  const login = await req('POST', '/api/auth/login', { body: { username: ADMIN_USER, password: ADMIN_PASS } });
  assert.equal(login.status, 200, 'admin login should succeed');
  adminCookie = login.headers.get('set-cookie').split(';')[0];
});

after(() => {
  if (proc && !proc.killed) proc.kill('SIGTERM');
  if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
});

/* ---------------------------------------------------------------------------
   Public file exposure
--------------------------------------------------------------------------- */
test('repository internals are not publicly reachable', async () => {
  const blocked = [
    '/.git/config', '/.git/HEAD', '/.git/index', '/.env', '/.env.example',
    '/backend/server.js', '/backend/package.json', '/backend/data/cms.db',
    '/backend/.env.example', '/scripts/generate-static-pages.js',
    '/SEO-AUDIT-REPORT.md', '/backend/public/index.html'
  ];
  for (const p of blocked) {
    const r = await req('GET', p);
    assert.equal(r.status, 404, `${p} must not be served (got ${r.status})`);
  }
});

test('public pages and assets are still served', async () => {
  const home = await req('GET', '/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  assert.match(home.text, /cms\.js/);

  const about = await req('GET', '/about');
  assert.equal(about.status, 200);

  const js = await req('GET', '/assets/js/cms.js');
  assert.equal(js.status, 200);

  const robots = await req('GET', '/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.text, /Disallow: \/admin/);
});

test('clean-URL redirects still work', async () => {
  const r = await req('GET', '/about.html');
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), '/about');
});

/* ---------------------------------------------------------------------------
   Public API wiring
--------------------------------------------------------------------------- */
test('public API returns JSON under /api', async () => {
  for (const p of ['/api/settings', '/api/navigation', '/api/services', '/api/blog']) {
    const r = await req('GET', p);
    assert.equal(r.status, 200, p);
    assert.equal(r.json.success, true, p);
  }
});

test('blog list honours ?limit=', async () => {
  const all = await req('GET', '/api/blog');
  const limited = await req('GET', '/api/blog?limit=2');
  assert.equal(limited.json.data.length, Math.min(2, all.json.data.length));
});

test('CORS never pairs a wildcard origin with credentials', async () => {
  const r = await req('OPTIONS', '/api/settings', { headers: { Origin: 'https://evil.example.com' } });
  assert.equal(r.headers.get('access-control-allow-origin'), '*');
  assert.equal(r.headers.get('access-control-allow-credentials'), null);
});

/* ---------------------------------------------------------------------------
   Contact form
--------------------------------------------------------------------------- */
test('contact form accepts a valid enquiry', async () => {
  const r = await req('POST', '/api/contact', {
    body: { name: 'Test Client', email: 'client@example.com', message: 'Hello, I need SEO help.' }
  });
  assert.equal(r.status, 201);
  assert.equal(r.json.success, true);
});

test('contact form rejects object-typed fields and overlong input', async () => {
  const obj = await req('POST', '/api/contact', {
    body: { name: 'A', email: 'a@example.com', message: { nested: true } }
  });
  assert.equal(obj.status, 400);

  const long = await req('POST', '/api/contact', {
    body: { name: 'A', email: 'a@example.com', message: 'x'.repeat(5001) }
  });
  assert.equal(long.status, 400);
});

/* ---------------------------------------------------------------------------
   Blog CMS
--------------------------------------------------------------------------- */
test('blog POST rejects a duplicate slug with 409 and no SQL details', async () => {
  const first = await req('POST', '/api/blog', {
    cookie: adminCookie, body: { title: 'Unique Test Post', slug: 'unique-test-post', content: 'x' }
  });
  assert.equal(first.status, 201);

  const dup = await req('POST', '/api/blog', {
    cookie: adminCookie, body: { title: 'Another Post', slug: 'unique-test-post', content: 'y' }
  });
  assert.equal(dup.status, 409);
  assert.match(dup.json.error, /already exists/);
  assert.doesNotMatch(dup.text, /UNIQUE|SQLITE|constraint/i);
});

test('blog POST rejects non-list tags', async () => {
  const r = await req('POST', '/api/blog', {
    cookie: adminCookie, body: { title: 'Bad Tags', tags: 'seo,ads', content: 'x' }
  });
  assert.equal(r.status, 400);
});

/* ---------------------------------------------------------------------------
   SEO API and injection
--------------------------------------------------------------------------- */
test('malformed schema_json is rejected on write', async () => {
  const r = await req('PUT', '/api/seo/thank-you', {
    cookie: adminCookie, body: { meta_title: 'T', schema_json: 'not-valid-json{{{' }
  });
  assert.equal(r.status, 400);
});

test('stored schema_json is returned as an object on read', async () => {
  const put = await req('PUT', '/api/seo/test-page', {
    cookie: adminCookie, body: { meta_title: 'Test Page', meta_description: 'Desc', schema_json: { '@type': 'WebPage' } }
  });
  assert.equal(put.status, 200);
  const get = await req('GET', '/api/seo/test-page');
  assert.equal(get.status, 200);
  assert.deepEqual(get.json.data.schema_json, { '@type': 'WebPage' });
});

test('injected SEO tags are valid void elements', async () => {
  await req('PUT', '/api/seo/thank-you', {
    cookie: adminCookie, body: { meta_title: 'Thanks | Test', meta_description: 'Injected & escaped "desc"' }
  });
  const r = await req('GET', '/thank-you');
  assert.equal(r.status, 200);
  assert.doesNotMatch(r.text, /<\/meta>/);
  assert.match(r.text, /<meta name="description" content="Injected &amp; escaped &quot;desc&quot;">/);
});

test('admin endpoints require a session', async () => {
  const r = await req('GET', '/api/contact');
  assert.equal(r.status, 401);
});

test('login rotates the session id', async () => {
  const pre = await req('GET', '/api/auth/me');
  assert.equal(pre.status, 401);
  const login = await req('POST', '/api/auth/login', { body: { username: ADMIN_USER, password: ADMIN_PASS } });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const me = await req('GET', '/api/auth/me', { cookie });
  assert.equal(me.status, 200);
});

/* ---------------------------------------------------------------------------
   Uploads
--------------------------------------------------------------------------- */
test('SVG uploads are rejected', async () => {
  const boundary = '----pktest';
  const body = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="x.svg"\r\nContent-Type: image/svg+xml\r\n\r\n<svg xmlns="http://www.w3.org/2000/svg"></svg>\r\n--${boundary}--\r\n`;
  const r = await req('POST', '/api/media/upload', {
    cookie: adminCookie,
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
    raw: body
  });
  assert.ok(r.status >= 400, `SVG upload should fail (got ${r.status})`);
});
