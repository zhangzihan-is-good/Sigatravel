import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const webpageSource = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const origin = 'https://zhangzihan-is-good.github.io';
const root = `${origin}/Sigatravel/`;
const expectedFiles = ['./', 'index.html', 'config.js', 'app.css', 'app.js', 'assets/travel-companions.webp'];
const expectedURLs = expectedFiles.map(file => new URL(file, root).href);
let checks = 0;
const cases = [];
async function check(name, run) { await run(); checks++; cases.push(name); }

function harness({ offline = false, failURL = '', existing = {} } = {}) {
  const handlers = new Map();
  const stores = new Map(Object.entries(existing).map(([name, entries]) => [name, new Map(entries)]));
  const state = { offline, failURL, requests: [], deletes: [], claimed: 0, skipped: 0, generation: 1, status: 200 };
  const key = request => typeof request === 'string' ? request : request.url;
  const fetch = async request => {
    const url = key(request); state.requests.push(url);
    if (state.offline || url === state.failURL) throw new TypeError('Network unavailable');
    return new Response(`online:${state.generation}:${url}`, { status: state.status });
  };
  const caches = {
    async keys() { return [...stores.keys()]; },
    async delete(name) { state.deletes.push(name); return stores.delete(name); },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async addAll(urls) {
          // Cache.addAll is a single atomic batch, unlike separate cache.add calls.
          const pending = await Promise.all(urls.map(async url => [key(url), await fetch(url)]));
          for (const [url, response] of pending) entries.set(url, response.clone());
        },
        async put(request, response) { entries.set(key(request), response.clone()); },
        async match(request) { return entries.get(key(request))?.clone(); },
      };
    },
  };
  const self = {
    registration: { scope: root },
    clients: { async claim() { state.claimed++; } },
    skipWaiting() { state.skipped++; },
    addEventListener(name, callback) { handlers.set(name, callback); },
  };
  vm.runInNewContext(source, { self, caches, fetch, URL, Response, Set, Promise }, { filename: 'sw.js' });
  async function emit(name, fields = {}) {
    const pending = [];
    let response;
    const event = { ...fields, waitUntil(promise) { pending.push(Promise.resolve(promise)); }, respondWith(promise) { response = Promise.resolve(promise); } };
    handlers.get(name)?.(event);
    const result = response ? await response : undefined;
    await Promise.all(pending);
    return { intercepted: !!response, response: result };
  }
  const request = (path, { method = 'GET', mode = 'cors' } = {}) => emit('fetch', { request: { url: new URL(path, root).href, method, mode } });
  return { state, stores, emit, request };
}

await check('webpage retains navigation and offline reading without installation controls', async () => {
  assert.doesNotMatch(webpageSource, /beforeinstallprompt|appinstalled|installAppButton|appInstallGuide|主屏幕|安装|SigatravelAndroid/);
  assert.match(webpageSource, /离线阅读/); assert.match(webpageSource, /更新页面/);
  for (const label of ['首页', '行程', '地图', '足迹']) assert(webpageSource.includes(label));
  const image = await readFile(new URL('../assets/travel-companions.webp', import.meta.url));
  assert.equal(image.subarray(0, 4).toString(), 'RIFF');
  assert.equal(image.subarray(8, 12).toString(), 'WEBP');
});

await check('offline reading precaches only the web shell and waits for an explicit page update', async () => {
  const h = harness(); await h.emit('install');
  assert.equal(h.state.skipped, 0);
  const stored = [...h.stores.get('sigatravel-app-v3').keys()].sort();
  assert.deepEqual(stored, [...expectedURLs].sort());
  assert(h.state.requests.every(url => url.startsWith(root)));
});

await check('failed cache preparation does not leave a partial shell or delete the previous version', async () => {
  const old = new Response('previous app');
  const h = harness({ failURL: `${root}app.js`, existing: { 'sigatravel-app-v0': [[`${root}index.html`, old]] } });
  await assert.rejects(h.emit('install'), /Network unavailable/);
  assert.equal(h.stores.get('sigatravel-app-v3').size, 0);
  assert.equal(await h.stores.get('sigatravel-app-v0').get(`${root}index.html`).text(), 'previous app');
  assert.equal(h.state.skipped, 0); assert.equal(h.state.claimed, 0);
});

await check('offline webpage with an existing query returns cached text itinerary', async () => {
  const h = harness(); await h.emit('install'); h.state.offline = true;
  const result = await h.request('./?source=app', { mode: 'navigate' });
  assert.equal(result.intercepted, true); assert.equal(result.response.status, 200);
  assert.equal(await result.response.text(), `online:1:${root}index.html`);
});

await check('navigation refreshes the offline itinerary from a successful network response', async () => {
  const h = harness(); await h.emit('install'); h.state.generation = 2;
  const online = await h.request('./?source=app', { mode: 'navigate' });
  assert.equal(await online.response.text(), `online:2:${root}?source=app`);
  h.state.offline = true;
  const cached = await h.request('index.html', { mode: 'navigate' });
  assert.equal(await cached.response.text(), `online:2:${root}?source=app`);
});

await check('server navigation errors fall back to the last successful itinerary without replacing it', async () => {
  const h = harness(); await h.emit('install'); h.state.generation = 2; h.state.status = 503;
  const result = await h.request('./?source=app', { mode: 'navigate' });
  assert.equal(result.response.status, 200);
  assert.equal(await result.response.text(), `online:1:${root}index.html`);
  assert.equal(await h.stores.get('sigatravel-app-v3').get(`${root}index.html`).clone().text(), `online:1:${root}index.html`);
  h.stores.get('sigatravel-app-v3').clear();
  const unavailable = await h.request('./', { mode: 'navigate' });
  assert.equal(unavailable.response.status, 503);
  assert.equal(h.stores.get('sigatravel-app-v3').size, 0);
});

await check('offline approved local assets remain available but missing assets report failure', async () => {
  const h = harness(); await h.emit('install'); h.state.offline = true;
  const cached = await h.request('assets/travel-companions.webp');
  assert.equal(cached.response.status, 200);
  h.stores.get('sigatravel-app-v3').delete(`${root}app.css`);
  const missing = await h.request('app.css'); assert.equal(missing.response.status, 503);
  assert.match(await missing.response.text(), /当前离线/);
});

await check('same-origin progress APIs, unknown routes, other repositories and cross-origin map/API reads are never intercepted', async () => {
  const h = harness({ offline: true });
  const urls = [
    'api/progress', 'api/places', 'api/search?q=food', '/another-project/index.html', 'unknown.html',
    'https://sigatravel-shared-progress.zhangzihan4527896.chatgpt.site/api/progress',
    'https://sigatravel-shared-progress.zhangzihan4527896.chatgpt.site/api/places',
    'https://tile.openstreetmap.org/12/3230/2032.png',
  ];
  for (const url of urls) {
    assert.equal((await h.request(url)).intercepted, false, url);
    assert.equal((await h.request(url, { mode: 'navigate' })).intercepted, false, url);
  }
  assert.equal(h.state.requests.length, 0); assert.equal(h.stores.size, 0);
});

await check('mark, cancel and add-place mutations pass directly to the network with no queue or synthetic success', async () => {
  const h = harness({ offline: true });
  for (const method of ['POST', 'DELETE', 'PUT', 'PATCH', 'HEAD']) {
    for (const url of ['./', 'app.js', 'api/progress', 'https://sigatravel-shared-progress.zhangzihan4527896.chatgpt.site/api/places']) {
      assert.equal((await h.request(url, { method })).intercepted, false, `${method} ${url}`);
    }
  }
  assert.equal(h.state.requests.length, 0); assert.equal(h.stores.size, 0);
});

await check('activation retires only this app cache family and leaves unrelated caches intact', async () => {
  const h = harness({ existing: { 'sigatravel-app-v1': [], 'sigatravel-app-v2': [], 'sigatravel-app-v3': [], 'another-pwa-v1': [], 'map-tiles': [] } });
  await h.emit('activate');
  assert.deepEqual(h.state.deletes, ['sigatravel-app-v1', 'sigatravel-app-v2']);
  assert.deepEqual([...h.stores.keys()].sort(), ['another-pwa-v1', 'map-tiles', 'sigatravel-app-v3']);
  assert.equal(h.state.claimed, 1);
});

await check('waiting update activates only for the expected explicit message', async () => {
  const h = harness();
  await h.emit('message', { data: null }); await h.emit('message', { data: { type: 'OTHER' } });
  assert.equal(h.state.skipped, 0);
  await h.emit('message', { data: { type: 'SKIP_WAITING' } }); assert.equal(h.state.skipped, 1);
});

console.log(JSON.stringify({ passed: true, checks, network: 'mocked; no production writes', cases }, null, 2));
