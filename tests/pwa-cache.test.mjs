import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const root = 'https://zhangzihan-is-good.github.io/Sigatravel/';
const cases = [];
async function check(name, run) { await run(); cases.push(name); }

function harness({ existing = [], failKeys = false, failDelete = '', failClaim = false } = {}) {
  const handlers = new Map();
  const stores = new Set(existing);
  const state = { deleted: [], skipped: 0, claimed: 0, unregistered: 0, opened: 0, network: 0 };
  const self = {
    registration: { scope: root, async unregister() { state.unregistered++; return true; } },
    clients: { async claim() { state.claimed++; if (failClaim) throw Error('claim failed'); } },
    async skipWaiting() { state.skipped++; },
    addEventListener(name, callback) { handlers.set(name, callback); },
  };
  const caches = {
    async keys() { if (failKeys) throw Error('cache unavailable'); return [...stores]; },
    async delete(name) { state.deleted.push(name); if (name === failDelete) throw Error('delete failed'); return stores.delete(name); },
    async open() { state.opened++; throw Error('retirement must not create a cache'); },
  };
  vm.runInNewContext(source, { self, caches, Promise, fetch() { state.network++; throw Error('unexpected network call'); } }, { filename: 'sw.js' });
  async function emit(name, fields = {}) {
    const pending = [];
    let intercepted = false;
    handlers.get(name)?.({ ...fields, waitUntil(promise) { pending.push(promise); }, respondWith() { intercepted = true; } });
    await Promise.all(pending);
    return { intercepted };
  }
  return { handlers, stores, state, emit };
}

await check('retirement immediately replaces an older waiting offline worker without creating a cache', async () => {
  const h = harness(); await h.emit('install');
  assert.equal(h.state.skipped, 1); assert.equal(h.state.opened, 0);
  assert.equal(h.state.network, 0); assert.equal(h.state.unregistered, 0);
});

await check('activation deletes every owned cache version while preserving unrelated site data', async () => {
  const h = harness({ existing: ['sigatravel-app-v1', 'sigatravel-app-v2', 'sigatravel-app-v3', 'another-pwa-v1', 'map-tiles'] });
  await h.emit('activate');
  assert.deepEqual(h.state.deleted, ['sigatravel-app-v1', 'sigatravel-app-v2', 'sigatravel-app-v3']);
  assert.deepEqual([...h.stores], ['another-pwa-v1', 'map-tiles']);
  assert.equal(h.state.claimed, 1); assert.equal(h.state.unregistered, 1);
  assert.equal(h.state.opened, 0);
});

await check('activation is safe on a fresh browser with no offline caches', async () => {
  const h = harness(); await h.emit('activate');
  assert.deepEqual(h.state.deleted, []); assert.equal(h.state.claimed, 1);
  assert.equal(h.state.unregistered, 1); assert.equal(h.state.opened, 0);
});

await check('cache cleanup errors cannot retain the old offline worker or block unregistering', async () => {
  for (const options of [{ failKeys: true }, { existing: ['sigatravel-app-v1'], failDelete: 'sigatravel-app-v1' }, { failClaim: true }]) {
    const h = harness(options); await h.emit('activate');
    assert.equal(h.state.claimed, 1); assert.equal(h.state.unregistered, 1);
    assert.equal(h.state.opened, 0);
  }
});

await check('navigation, static assets, API reads and all mutations have no fetch interception or synthetic fallback', async () => {
  const h = harness();
  assert.equal(h.handlers.has('fetch'), false);
  for (const path of ['./', 'index.html', 'app.js', 'api/progress', 'api/places', 'https://tile.openstreetmap.org/12/3230/2032.png']) {
    for (const method of ['GET', 'HEAD', 'POST', 'DELETE', 'PUT', 'PATCH']) {
      const result = await h.emit('fetch', { request: { url: new URL(path, root).href, method, mode: 'navigate' } });
      assert.equal(result.intercepted, false, `${method} ${path}`);
    }
  }
  assert.equal(h.state.network, 0); assert.equal(h.state.opened, 0);
});

await check('retirement does not post messages, navigate clients or reload a page with unsaved input', async () => {
  assert.doesNotMatch(source, /clients\.matchAll|\.navigate\(|postMessage|location\.reload|respondWith|caches\.open/);
});

console.log(JSON.stringify({ passed: true, checks: cases.length, network: 'none; no production writes', cases }, null, 2));
