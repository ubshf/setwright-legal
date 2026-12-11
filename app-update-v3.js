(() => {
  const BUILD = '2026-12-11-restore-dock-and-timer-sound-r4';
  if (!('serviceWorker' in navigator)) return;
  let registration, bar, label, button, checking = false, applying = false;
  const en = () => document.documentElement.lang === 'en' || document.querySelector('h1')?.textContent?.includes('Your');
  const text = (de, english) => en() ? english : de;
  function hide() {
    bar?.remove(); bar = null;
    document.documentElement.classList.remove('setwright-has-update');
  }
  function show() {
    if (bar) return;
    bar = document.createElement('aside'); bar.className = 'setwright-update';
    bar.setAttribute('aria-live', 'polite');
    label = document.createElement('span');
    label.textContent = text('Update verfügbar', 'Update available');
    button = document.createElement('button'); button.className = 'primary'; button.type = 'button';
    button.textContent = text('App updaten', 'Update app');
    button.addEventListener('click', apply);
    bar.append(label, button); document.body.append(bar);
    document.documentElement.classList.add('setwright-has-update');
    position();
  }
  function position() {
    const rest = document.querySelector('.rest-bar');
    const dock = document.querySelector('.glass-dock');
    const bottom = rest
      ? Math.max(12, innerHeight - rest.getBoundingClientRect().top + 12) + 'px'
      : dock ? '' : 'calc(16px + env(safe-area-inset-bottom, 0px))';
    document.querySelectorAll('body > .setwright-update').forEach(node => {
      if (bottom) node.style.bottom = bottom;
      else node.style.removeProperty('bottom');
    });
  }
  async function version() {
    const response = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) throw Error('version');
    const result = await response.json();
    if (typeof result.build !== 'string') throw Error('version');
    return result.build;
  }
  async function check() {
    if (checking || applying) return;
    checking = true;
    try {
      const latest = await version();
      const activeBuild = await workerBuild(registration.active);
      const current = activeBuild || BUILD;
      if (latest !== current) { show(); await registration.update(); }
      else hide();
    } catch { /* Offline operation retains the installed version. */ }
    finally { checking = false; }
  }
  function installed(worker) {
    if (!worker || worker.state === 'installed' || worker.state === 'activated') return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { cleanup(); reject(Error('installation timeout')); }, 60000);
      function cleanup() { clearTimeout(timer); worker.removeEventListener('statechange', changed); }
      function changed() {
        if (worker.state === 'installed' || worker.state === 'activated') { cleanup(); resolve(); }
        if (worker.state === 'redundant') { cleanup(); reject(Error('installation failed')); }
      }
      worker.addEventListener('statechange', changed); changed();
    });
  }
  function waitForUpdateFound(timeout = 5000) {
    return new Promise(resolve => {
      let timer;
      const finish = worker => {
        clearTimeout(timer);
        registration.removeEventListener('updatefound', found);
        resolve(worker);
      };
      const found = () => {
        const worker = registration.installing || registration.waiting;
        if (worker) finish(worker);
      };
      registration.addEventListener('updatefound', found);
      timer = setTimeout(() => finish(registration.installing || registration.waiting || null), timeout);
      found();
    });
  }
  function workerBuild(worker) {
    if (!worker || typeof MessageChannel === 'undefined') return Promise.resolve(null);
    return new Promise(resolve => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => { channel.port1.close(); resolve(null); }, 2000);
      channel.port1.onmessage = event => {
        clearTimeout(timer);
        channel.port1.close();
        resolve(event.data?.build || null);
      };
      try { worker.postMessage({ type: 'GET_BUILD' }, [channel.port2]); }
      catch { clearTimeout(timer); channel.port1.close(); resolve(null); }
    });
  }
  function activate(worker) {
    if (worker.state === 'activated') return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { cleanup(); reject(Error('activation timeout')); }, 30000);
      const changed = () => {
        if (worker.state === 'activated') { cleanup(); resolve(); }
      };
      function cleanup() {
        clearTimeout(timer);
        worker.removeEventListener('statechange', changed);
        navigator.serviceWorker.removeEventListener('controllerchange', changed);
      }
      worker.addEventListener('statechange', changed);
      navigator.serviceWorker.addEventListener('controllerchange', changed);
      changed();
      if (worker.state !== 'activated') worker.postMessage({ type: 'ACTIVATE_UPDATE' });
    });
  }
  async function apply() {
    if (applying) return;
    applying = true; button.disabled = true;
    label.textContent = text('Update wird geladen…', 'Downloading update…');
    try {
      const latest = await version();
      const updateFound = registration.waiting || registration.installing ? null : waitForUpdateFound();
      await registration.update();
      let worker = registration.waiting || registration.installing || (updateFound ? await updateFound : null);
      if (worker && worker.state !== 'installed' && worker.state !== 'activated') await installed(worker);
      worker = registration.waiting || worker;
      if (worker?.state === 'installed') await activate(worker);
      const activeBuild = await workerBuild(registration.active || worker);
      if (activeBuild !== latest) {
        if (latest === BUILD) { hide(); applying = false; return; }
        throw Error('The new app worker is not active yet');
      }
      await window.__setwrightPrepareUpdate?.();
      sessionStorage.setItem('setwright-updated-to', latest);
      location.reload();
    } catch {
      label.textContent = text('Update konnte nicht geladen werden', 'Update failed to load');
      button.disabled = false; applying = false;
    }
  }
  const expected = sessionStorage.getItem('setwright-updated-to');
  if (expected === BUILD) {
    sessionStorage.removeItem('setwright-updated-to');
    const success = document.createElement('aside'); success.className = 'setwright-update setwright-update-success';
    success.setAttribute('role', 'status');
    success.textContent = text('App ist aktuell · Version ' + BUILD, 'App is up to date · Version ' + BUILD);
    document.body.append(success); position(); setTimeout(() => success.remove(), 3000);
  }
  navigator.serviceWorker.ready.then(value => {
    registration = value;
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      installed(worker).then(() => { if (!applying) check(); }).catch(() => {});
    });
    check(); setInterval(check, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    new MutationObserver(position).observe(document.body,{childList:true,subtree:true});
    setInterval(position,500);
  });
})();
