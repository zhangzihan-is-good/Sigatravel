/* Mobile webpage navigation and offline reading; shared edits always use the network. */
(function () {
  'use strict';
  function initWebShell() {
    const hero = document.querySelector('.hero');
    if (!hero || document.getElementById('offlineReadingCard')) return;
    const make = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const createButton = (id, text, className) => {
      const button = make('button', className, text);
      button.type = 'button';
      button.id = id;
      return button;
    };
    let registration = null;
    let cacheReady = false;
    let applyingUpdate = false;
    let reloading = false;
    let preparationTimedOut = false;
    const serviceWorkerSupported = 'serviceWorker' in navigator && window.isSecureContext;

    const card = make('section', 'offline-reading-card');
    card.id = 'offlineReadingCard';
    card.setAttribute('aria-labelledby', 'offlineReadingTitle');
    const icon = make('img', 'offline-reading-icon');
    icon.src = 'assets/travel-companions.webp';
    icon.alt = '';
    icon.width = 48;
    icon.height = 52;
    const copy = make('div', 'offline-reading-copy');
    const title = make('h2', '', '离线阅读');
    title.id = 'offlineReadingTitle';
    const description = make('p', '', '联网打开一次后，可在断网时查看基础文字行程。');
    const connectionStatus = make('p', 'app-connection-status');
    connectionStatus.id = 'appConnectionStatus';
    connectionStatus.setAttribute('role', 'status');
    connectionStatus.setAttribute('aria-live', 'polite');
    const message = make('p', 'offline-reading-message');
    message.id = 'pageUpdateMessage';
    message.setAttribute('role', 'status');
    copy.append(title, description, connectionStatus, message);
    const actions = make('div', 'offline-reading-actions');
    actions.hidden = true;
    const updateButton = createButton('pageUpdateButton', '更新页面', 'offline-reading-update');
    updateButton.hidden = true;
    actions.append(updateButton);
    card.append(icon, copy, actions);
    hero.after(card);

    function renderConnection() {
      const online = navigator.onLine !== false;
      connectionStatus.classList.toggle('is-offline', !online);
      if (!online) {
        connectionStatus.textContent = cacheReady
          ? '离线中：文字行程可查看；共享标记、地点搜索和地图需要联网。'
          : '当前离线；联网完成首次准备后，文字行程才可离线查看。';
      } else if (cacheReady) {
        connectionStatus.textContent = '文字行程已可离线查看 · 共享标记与地图需联网';
      } else if (!serviceWorkerSupported) {
        connectionStatus.textContent = '当前可联网使用；此浏览器暂不支持离线阅读。';
      } else if (preparationTimedOut) {
        connectionStatus.textContent = '离线阅读尚未准备完成，可继续联网使用。';
      } else {
        connectionStatus.textContent = '正在准备离线文字行程；共享标记与地图需联网。';
      }
    }
    function checkCacheReady() {
      cacheReady = Boolean(registration && registration.active &&
        registration.active.state === 'activated' && navigator.serviceWorker.controller);
      renderConnection();
    }
    window.addEventListener('online', renderConnection);
    window.addEventListener('offline', renderConnection);
    function showWaitingUpdate() {
      if (!registration || !registration.waiting) return;
      actions.hidden = false;
      updateButton.hidden = false;
      message.textContent = '新版本已准备好；点击“更新页面”后会重新打开当前页面。';
    }
    updateButton.addEventListener('click', () => {
      const waiting = registration && registration.waiting;
      if (!waiting || applyingUpdate) return;
      applyingUpdate = true;
      updateButton.disabled = true;
      updateButton.textContent = '正在更新…';
      message.textContent = '正在更新页面…';
      waiting.postMessage({ type: 'SKIP_WAITING' });
      window.setTimeout(() => {
        if (reloading) return;
        applyingUpdate = false;
        updateButton.disabled = false;
        updateButton.textContent = '更新页面';
        message.textContent = '更新尚未完成，可以稍后重试。';
      }, 10000);
    });
    if (serviceWorkerSupported) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (applyingUpdate && !reloading) {
          reloading = true;
          window.location.reload();
        } else checkCacheReady();
      });
      navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then(reg => {
          registration = reg;
          checkCacheReady();
          showWaitingUpdate();
          reg.addEventListener('updatefound', () => {
            const worker = reg.installing;
            if (!worker) return;
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed') showWaitingUpdate();
              if (worker.state === 'activated') checkCacheReady();
            });
          });
          return navigator.serviceWorker.ready;
        })
        .then(reg => {
          registration = reg;
          checkCacheReady();
          showWaitingUpdate();
        })
        .catch(() => {
          preparationTimedOut = true;
          renderConnection();
        });
      window.setTimeout(() => {
        if (!cacheReady) {
          preparationTimedOut = true;
          renderConnection();
        }
      }, 15000);
    }
    renderConnection();

    const destinations = [
      { key: 'home', label: '首页', selector: '.hero', id: 'app-home', path: 'M3 10 12 3l9 7v11h-6v-7H9v7H3z' },
      { key: 'journey', label: '行程', selector: '#explore', id: 'explore', path: 'M5 4h14v17H5z M8 2v4 M16 2v4 M8 10h8 M8 14h8 M8 18h5' },
      { key: 'map', label: '地图', selector: '.map-panel', id: 'app-map', path: 'm3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16' },
      { key: 'footprints', label: '足迹', selector: '.shared-progress', id: 'app-footprints', path: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M8.5 10l2.3 2.3 4.8-5' }
    ].map(item => ({ ...item, target: document.querySelector(item.selector) })).filter(item => item.target);
    const bottomNav = make('nav', 'app-bottom-nav');
    bottomNav.id = 'appBottomNav';
    bottomNav.setAttribute('aria-label', '网页主导航');
    function setActive(key) {
      destinations.forEach(item => {
        const active = item.key === key;
        item.link.classList.toggle('active', active);
        if (active) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      });
    }
    destinations.forEach(item => {
      if (!item.target.id) item.target.id = item.id;
      item.target.classList.add('app-nav-target');
      const link = make('a');
      link.href = '#' + item.target.id;
      link.setAttribute('aria-label', item.label);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', item.path);
      svg.append(path);
      link.append(svg, make('span', '', item.label));
      item.link = link;
      link.addEventListener('click', event => {
        event.preventDefault();
        setActive(item.key);
        item.target.scrollIntoView({
          block: 'start',
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        });
      });
      bottomNav.append(link);
    });
    document.body.append(bottomNav);
    setActive('home');
    let scrollScheduled = false;
    function updateNavFromScroll() {
      scrollScheduled = false;
      if (!window.matchMedia('(max-width:680px)').matches) return;
      const header = document.querySelector('.topbar');
      const top = (header ? header.getBoundingClientRect().bottom : 0) + 16;
      const visible = key => {
        const item = destinations.find(d => d.key === key);
        if (!item) return false;
        const rect = item.target.getBoundingClientRect();
        return rect.bottom > top && rect.top < window.innerHeight * 0.65;
      };
      if (visible('home')) setActive('home');
      else if (visible('footprints')) setActive('footprints');
      else if (visible('map')) setActive('map');
      else if (visible('journey')) setActive('journey');
    }
    window.addEventListener('scroll', () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      window.requestAnimationFrame(updateNavFromScroll);
    }, { passive: true });
    window.addEventListener('resize', updateNavFromScroll);
    updateNavFromScroll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWebShell, { once: true });
  else initWebShell();
})();
