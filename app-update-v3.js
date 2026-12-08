(() => {
  const BUILD = '2026-12-08-workout2';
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
    if (!bar) return;
    const rest = document.querySelector('.rest-bar:not(.rest-bar-dashboard)') || document.querySelector('.rest-bar');
    const dock = document.querySelector('.glass-dock');
    const anchor = rest?.getBoundingClientRect().top ?? dock?.getBoundingClientRect().top ?? innerHeight - 24;
    bar.style.bottom = Math.max(12, innerHeight - anchor + 12) + 'px';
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
      if (latest !== BUILD) { show(); await registration.update(); }
      else if (!registration.waiting && !registration.installing) hide();
      else if (registration.waiting) show();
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
  async function apply() {
    if (applying) return;
    applying = true; button.disabled = true;
    label.textContent = text('Update wird geladen…', 'Downloading update…');
    try {
      const latest = await version();
      await registration.update();
      await installed(registration.installing);
      const waiting = registration.waiting;
      if (waiting) {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => { cleanup(); reject(Error('activation timeout')); }, 30000);
          const changed = () => { cleanup(); resolve(); };
          function cleanup() { clearTimeout(timer); navigator.serviceWorker.removeEventListener('controllerchange', changed); }
          navigator.serviceWorker.addEventListener('controllerchange', changed);
          waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
        });
      } else if (latest !== BUILD) {
        throw Error('No complete update ready');
      } else {
        hide(); applying = false; return;
      }
      await window.__setwrightPrepareUpdate?.();
      sessionStorage.setItem('setwright-updated-to', latest);
      location.reload();
    } catch {
      label.textContent = text('Update noch nicht bereit. Erneut versuchen.', 'Update not ready. Please retry.');
      button.disabled = false; applying = false;
    }
  }
  const expected = sessionStorage.getItem('setwright-updated-to');
  if (expected === BUILD) {
    sessionStorage.removeItem('setwright-updated-to');
    const success = document.createElement('aside'); success.className = 'setwright-update setwright-update-success';
    success.setAttribute('role', 'status');
    success.textContent = text('App ist aktuell · Version ' + BUILD, 'App is up to date · Version ' + BUILD);
    document.body.append(success); setTimeout(() => success.remove(), 6000);
  }
  navigator.serviceWorker.ready.then(value => {
    registration = value;
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      installed(worker).then(() => { if (!applying && registration.waiting) show(); }).catch(() => {});
    });
    check(); setInterval(check, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    new MutationObserver(position).observe(document.body,{childList:true,subtree:true});
    setInterval(position,500);
  });
})();
