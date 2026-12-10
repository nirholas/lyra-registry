import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { authorizeWrite } from '../src/lib/auth';

const KEY = 'test-secret-key-0123456789abcdef';

function req(headers: Record<string, string> = {}): Request {
  return new Request('http://localhost:3000/api/tools', { method: 'POST', headers });
}

test('a configured key rejects a write with no Authorization header', async () => {
  const res = authorizeWrite(req(), { API_SECRET_KEY: KEY, NODE_ENV: 'production' });
  assert.ok(res);
  assert.equal(res.status, 401);
  assert.equal(res.headers.get('www-authenticate'), 'Bearer');
  const body = await res.json();
  assert.equal(body.success, false);
});

test('a configured key rejects a wrong bearer token', () => {
  const res = authorizeWrite(req({ authorization: 'Bearer nope' }), { API_SECRET_KEY: KEY });
  assert.equal(res?.status, 401);
});

test('a configured key rejects a token that only shares its prefix', () => {
  const res = authorizeWrite(req({ authorization: `Bearer ${KEY}x` }), { API_SECRET_KEY: KEY });
  assert.equal(res?.status, 401);
});

test('a configured key accepts the matching bearer token', () => {
  const res = authorizeWrite(req({ authorization: `Bearer ${KEY}` }), { API_SECRET_KEY: KEY });
  assert.equal(res, null);
});

test('production without a key refuses writes instead of leaving them open', async () => {
  const res = authorizeWrite(req(), { NODE_ENV: 'production' });
  assert.equal(res?.status, 503);
  const body = await res!.json();
  assert.match(body.message, /API_SECRET_KEY/);
});

test('local development without a key allows writes', () => {
  assert.equal(authorizeWrite(req(), { NODE_ENV: 'development' }), null);
  assert.equal(authorizeWrite(req(), {}), null);
});

function source(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

function handlerBody(file: string, method: string): string {
  const text = source(file);
  const start = text.indexOf(`export async function ${method}(`);
  assert.notEqual(start, -1, `${file} has no ${method} handler`);
  const next = text.indexOf('\nexport async function ', start + 1);
  return text.slice(start, next === -1 ? undefined : next);
}

for (const [file, method] of [
  ['src/app/api/tools/route.ts', 'POST'],
  ['src/app/api/tools/[id]/route.ts', 'PATCH'],
  ['src/app/api/tools/[id]/route.ts', 'DELETE'],
  ['src/app/api/categories/route.ts', 'POST'],
] as const) {
  test(`${method} ${file} checks write authorization`, () => {
    assert.match(handlerBody(file, method), /authorizeWrite\(request\)/);
  });
}

test('POST /api/discovery stays open for public submissions', () => {
  assert.doesNotMatch(handlerBody('src/app/api/discovery/route.ts', 'POST'), /authorizeWrite/);
});

test('POST /api/tools stores the submitted hasTools flag instead of forcing true', () => {
  assert.doesNotMatch(source('src/app/api/tools/route.ts'), /hasTools:\s*toolData\.hasTools\s*\|\|\s*true/);
});
