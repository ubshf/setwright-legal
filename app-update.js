(() => {
  const BUILD = '2026-12-08-polish1';
  if (!('serviceWorker' in navigator)) return;
  let registration, latest, bar;
  const en = () => document.documentElement.lang === 'en' || document.querySelector('h1')?.textContent?.includes('Your');
  function show() {
    if (bar) return;
    bar = document.createElement('aside');
    bar.className = 'setwright-update';
    bar.setAttribute('aria-live', 'polite');
    const label = document.createElement('span');
    label.textContent = en() ? 'Update available' : 'Update verfügbar';
    const button = document.createElement('button');
    button.className = 'primary';
    button.textContent = en() ? 'Update app' : 'App updaten';
    button.addEventListener('click', async () => {
      button.disabled = true;
      label.textContent = en() ? 'Downloading update…' : 'Update wird geladen…';
      try {
        await registration.update();
        if (!registration.waiting && registration.installing) {
          const worker = registration.installing;
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(Error('timeout')), 60000);
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed') { clearTimeout(timeout); resolve(); }
              if (worker.state === 'redundant') { clearTimeout(timeout); reject(Error('installation')); }
            });
          });
        }
        if (registration.waiting) {
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(Error('activation')), 30000);
            navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(timeout); resolve(); }, { once: true });
            registration.waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
          });
        }
        location.reload();
      } catch {
        label.textContent = en() ? 'Update failed. Please retry.' : 'Update fehlgeschlagen. Bitte erneut versuchen.';
        button.disabled = false;
      }
    });
    bar.append(label, button);
    document.body.append(bar);
    position();
  }
  function position() {
    if (!bar) return;
    const dock = document.querySelector('.glass-dock');
    const rest = document.querySelector('.rest-bar');
    const top = Math.min(dock?.getBoundingClientRect().top ?? innerHeight - 20, rest?.getBoundingClientRect().top ?? innerHeight);
    bar.style.bottom = Math.max(12, innerHeight - top + 12) + 'px';
  }
  async function check() {
    try {
      const response = await fetch('./version.json', { cache: 'no-store' });
      if (!response.ok) return;
      latest = await response.json();
      if (latest.build !== BUILD) {
        await registration.update();
        show();
      }
    } catch { /* Offline app remains usable. */ }
  }
  navigator.serviceWorker.ready.then(value => {
    registration = value;
    if (registration.waiting) show();
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) show();
      });
    });
    check();
    setInterval(check, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(position, 1000);
  });
})();
