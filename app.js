/* A small application shell; no visit data or offline mutation queue is stored here. */
(function () {
  'use strict';
  function initAppShell() {
    const hero = document.querySelector('.hero');
    if (!hero || document.getElementById('appInstallCard')) return;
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
    const standaloneMedia = window.matchMedia('(display-mode: standalone)');
    let installed = standaloneMedia.matches || navigator.standalone === true;
    let deferredInstall = null;
    let registration = null;
    let cacheReady = false;
    let applyingUpdate = false;
    let reloading = false;
    let preparationTimedOut = false;
    const serviceWorkerSupported = 'serviceWorker' in navigator && window.isSecureContext;

    const card = make('section', 'app-install-card');
    card.id = 'appInstallCard';
    card.setAttribute('aria-labelledby', 'appInstallTitle');
    const icon = make('img', 'app-install-icon');
    icon.src = 'assets/travel-companions.webp';
    icon.alt = '';
    icon.width = 48;
    icon.height = 52;
    const copy = make('div', 'app-install-copy');
    const title = make('h2', '', '把旅程放进口袋');
    title.id = 'appInstallTitle';
    const description = make('p', '', '添加到手机主屏幕，下次点图标就能打开地图与行程。');
    const connectionStatus = make('p', 'app-connection-status');
    connectionStatus.id = 'appConnectionStatus';
    connectionStatus.setAttribute('role', 'status');
    connectionStatus.setAttribute('aria-live', 'polite');
    const message = make('p', 'app-install-message');
    message.id = 'appInstallMessage';
    message.setAttribute('role', 'status');
    copy.append(title, description, connectionStatus, message);
    const actions = make('div', 'app-install-actions');
    const installButton = createButton('installAppButton', '添加到主屏幕', 'app-install-primary');
    const guideButton = createButton('appInstallGuideButton', '安装说明', 'app-install-secondary');
    const updateButton = createButton('appUpdateButton', '更新应用', 'app-install-primary app-install-update');
    updateButton.hidden = true;
    actions.append(installButton, guideButton, updateButton);
    card.append(icon, copy, actions);
    hero.after(card);

    const dialog = make('dialog', 'app-install-dialog');
    dialog.id = 'appInstallDialog';
    dialog.setAttribute('aria-labelledby', 'appInstallDialogTitle');
    const dialogHead = make('div', 'app-install-dialog-head');
    const dialogTitle = make('h2', '', '安装到安卓手机');
    dialogTitle.id = 'appInstallDialogTitle';
    const close = createButton('appInstallDialogClose', '×', 'app-dialog-close');
    close.setAttribute('aria-label', '关闭安装说明');
    dialogHead.append(dialogTitle, close);
    const steps = make('ol');
    [
      '用安卓 Chrome 或 Edge 打开这个网页。若从微信等应用内打开，请先选择“在浏览器中打开”。',
      '点击页面的“安装应用”或“添加到主屏幕”。若没有弹出系统安装窗口，打开浏览器右上角的 ⋮ 菜单，选择“添加到主屏幕”或“安装应用”。',
      '按手机提示完成后，从桌面点击应用图标即可打开。不同手机的菜单名称可能略有区别。'
    ].forEach(text => steps.append(make('li', '', text)));
    const offlineHelp = make('p', '', '首次请联网打开，等页面提示“文字行程已可离线查看”。共享标记、添加地点和地图底图仍需联网；离线时不会代存修改。');
    const otherHelp = make('p', '', '若在 iPhone 使用，可在 Safari 的分享菜单中选择“添加到主屏幕”。');
    const appLink = make('a', 'app-install-link');
    appLink.href = new URL('./', document.baseURI).href;
    appLink.textContent = '应用网址：' + appLink.href;
    const done = createButton('appInstallDialogDone', '知道了', 'app-install-primary app-dialog-done');
    dialog.append(dialogHead, steps, offlineHelp, otherHelp, appLink, done);
    document.body.append(dialog);
    function openGuide() {
      if (dialog.open) return;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    function closeGuide() {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    close.addEventListener('click', closeGuide);
    done.addEventListener('click', closeGuide);
    guideButton.addEventListener('click', openGuide);

    function renderInstalledState() {
      card.classList.toggle('is-installed', installed);
      installButton.hidden = installed;
      title.textContent = installed ? '旅程已在手机桌面' : '把旅程放进口袋';
      description.textContent = installed
        ? '地图、每日安排与共享足迹，都在这里。'
        : '添加到手机主屏幕，下次点图标就能打开地图与行程。';
      installButton.textContent = deferredInstall ? '安装应用' : '添加到主屏幕';
    }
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
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      deferredInstall = event;
      renderInstalledState();
    });
    window.addEventListener('appinstalled', () => {
      installed = true;
      deferredInstall = null;
      message.textContent = '已完成安装，下次可从手机桌面打开。';
      renderInstalledState();
    });
    if (standaloneMedia.addEventListener) {
      standaloneMedia.addEventListener('change', event => {
        if (event.matches) installed = true;
        renderInstalledState();
      });
    }
    installButton.addEventListener('click', async () => {
      if (!deferredInstall) {
        openGuide();
        return;
      }
      const promptEvent = deferredInstall;
      deferredInstall = null;
      installButton.disabled = true;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') {
          message.textContent = '已接受安装，请按手机提示完成；完成后可从桌面打开。';
        } else {
          message.textContent = '可以稍后通过浏览器菜单添加到主屏幕。';
        }
      } catch (_) {
        message.textContent = '请通过浏览器菜单添加到主屏幕。';
        openGuide();
      } finally {
        installButton.disabled = false;
        renderInstalledState();
      }
    });

    function showWaitingUpdate() {
      if (!registration || !registration.waiting) return;
      updateButton.hidden = false;
      message.textContent = '新版本已准备好；点击“更新应用”后会重新打开当前页面。';
    }
    updateButton.addEventListener('click', () => {
      const waiting = registration && registration.waiting;
      if (!waiting || applyingUpdate) return;
      applyingUpdate = true;
      updateButton.disabled = true;
      updateButton.textContent = '正在更新…';
      message.textContent = '正在应用新版本…';
      waiting.postMessage({ type: 'SKIP_WAITING' });
      window.setTimeout(() => {
        if (reloading) return;
        applyingUpdate = false;
        updateButton.disabled = false;
        updateButton.textContent = '更新应用';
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
    renderInstalledState();
    renderConnection();

    const destinations = [
      { key: 'home', label: '首页', selector: '.hero', id: 'app-home', path: 'M3 10 12 3l9 7v11h-6v-7H9v7H3z' },
      { key: 'journey', label: '行程', selector: '#explore', id: 'explore', path: 'M5 4h14v17H5z M8 2v4 M16 2v4 M8 10h8 M8 14h8 M8 18h5' },
      { key: 'map', label: '地图', selector: '.map-panel', id: 'app-map', path: 'm3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16' },
      { key: 'footprints', label: '足迹', selector: '.shared-progress', id: 'app-footprints', path: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M8.5 10l2.3 2.3 4.8-5' }
    ].map(item => ({ ...item, target: document.querySelector(item.selector) })).filter(item => item.target);
    const bottomNav = make('nav', 'app-bottom-nav');
    bottomNav.id = 'appBottomNav';
    bottomNav.setAttribute('aria-label', '应用主导航');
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
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAppShell, { once: true });
  else initAppShell();
})();
