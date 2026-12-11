/* Mobile webpage navigation. */
(function () {
  'use strict';
  // Retire only this webpage's previous cache worker; never register a new one.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    const appBase = new URL('./', document.baseURI);
    const workerUrl = new URL('sw.js', appBase).href;
    navigator.serviceWorker.getRegistrations().then(registrations => Promise.allSettled(
      registrations.filter(registration => registration.scope === appBase.href &&
        [registration.active, registration.waiting, registration.installing]
          .some(worker => worker && worker.scriptURL === workerUrl))
        .map(async registration => {
          try { await registration.update(); }
          catch (_) { await registration.unregister(); }
        })
    )).catch(() => {});
  }
  function initWebShell() {
    const hero = document.querySelector('.hero');
    if (!hero || document.getElementById('appBottomNav')) return;
    const make = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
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
