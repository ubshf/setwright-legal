(() => {
  const SUPABASE_URL = 'https://vagcazatgskfdvwhbntk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_rckKi68fVvPM9MV2HzG6ww_BUE9YuEI';
  const STATE_KEY = 'satzwerk-v2';
  const JOBS_KEY = 'setwright-push-schedule-v1';
  const WORKOUT_REMINDER_KEY = 'setwright-push-workout-reminder-v1';
  const ENDPOINT = `${SUPABASE_URL}/functions/v1/push-notifications`;
  let busy = false;
  let syncQueued = false;

  const session = () => { try { return JSON.parse(localStorage.getItem('satzwerk-auth') || 'null'); } catch { return null; } };
  const call = async (action, data = {}) => {
    const auth = session();
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      keepalive: true,
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${auth?.access_token || SUPABASE_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...data }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Benachrichtigungen sind gerade nicht erreichbar.');
    return result;
  };
  const decodeKey = value => {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
    return Uint8Array.from(atob(padded), char => char.charCodeAt(0));
  };
  const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;

  function getControl() {
    const settingsMain = [...document.querySelectorAll('main.app-main')].find(main =>
      [...main.querySelectorAll('.screen-title h1')].some(title => /^(Einstellungen|Settings)$/i.test(title.textContent.trim()))
    );
    const general = [...(settingsMain?.querySelectorAll('section.sheet.preferences') || [])]
      .find(section => /Globale Satzpause|Global rest/i.test(section.innerText || ''));
    let panel = document.querySelector('[data-push-settings]');
    if (panel && (!general || panel.parentElement !== general)) {
      panel.remove();
      panel = null;
    }
    if (!general) return null;
    if (panel) return panel;
    panel = document.createElement('section');
    panel.className = 'sheet preferences push-notification-settings';
    panel.dataset.pushSettings = 'true';
    panel.innerHTML = '<h2>Benachrichtigungen</h2><p class="push-notification-note">Satzpausen-Ende auf diesem Gerät erhalten.</p><button type="button" class="outline full" data-push-toggle>Benachrichtigungen werden geprüft …</button><small class="push-notification-status" data-push-status aria-live="polite"></small><label class="pref-row push-workout-reminder"><span><strong>Nach drei Stunden erinnern</strong><small>Benachrichtigen, wenn eine Einheit länger als drei Stunden läuft.</small></span><input type="checkbox" data-push-workout-reminder></label>';
    general.append(panel);
    panel.querySelector('[data-push-toggle]').addEventListener('click', togglePush);
    const workoutReminder = panel.querySelector('[data-push-workout-reminder]');
    workoutReminder.checked = localStorage.getItem(WORKOUT_REMINDER_KEY) !== 'false';
    workoutReminder.addEventListener('change', () => {
      localStorage.setItem(WORKOUT_REMINDER_KEY, String(workoutReminder.checked));
      queueSync();
    });
    updateControl();
    return panel;
  }

  function message(text) {
    const status = document.querySelector('[data-push-status]');
    if (status) status.textContent = text;
  }
  async function updateControl() {
    const panel = getControl();
    if (!panel) return;
    const button = panel.querySelector('[data-push-toggle]');
    const workoutReminder = panel.querySelector('[data-push-workout-reminder]');
    workoutReminder.checked = localStorage.getItem(WORKOUT_REMINDER_KEY) !== 'false';
    if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) {
      button.textContent = 'Benachrichtigungen nicht verfügbar';
      button.disabled = true;
      workoutReminder.disabled = true;
      message(isIOS() && !standalone() ? 'Auf dem iPhone zuerst „Zum Home-Bildschirm“ hinzufügen und die App von dort öffnen.' : 'Dieser Browser unterstützt keine Hintergrund-Benachrichtigungen.');
      return;
    }
    if (!session()?.access_token) {
      button.textContent = 'Bei Setwright anmelden';
      button.disabled = true;
      workoutReminder.disabled = true;
      message('Für geräteübergreifende Push-Zustellung ist ein Setwright-Konto nötig.');
      return;
    }
    try {
      const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      button.disabled = false;
      workoutReminder.disabled = !subscription;
      button.textContent = subscription ? 'Benachrichtigungen ausschalten' : 'Benachrichtigungen einschalten';
      message(Notification.permission === 'denied' ? 'Benachrichtigungen sind in den Geräteeinstellungen blockiert.' : subscription ? 'Dieses Gerät ist für Satzpausen und die Drei-Stunden-Erinnerung angemeldet.' : 'Benachrichtigungen sind auf diesem Gerät ausgeschaltet.');
    } catch (error) {
      button.textContent = 'Benachrichtigungen prüfen';
      button.disabled = false;
      workoutReminder.disabled = true;
      message(error.message || 'Die Push-Einstellung konnte nicht geprüft werden.');
    }
  }
  async function togglePush() {
    if (busy) return;
    busy = true;
    const button = document.querySelector('[data-push-toggle]');
    if (button) button.disabled = true;
    try {
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await call('unsubscribe', { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
        let jobs = {};
        try { jobs = JSON.parse(localStorage.getItem(JOBS_KEY) || '{}'); } catch {}
        for (const jobKey of Object.keys(jobs)) await call('cancel', { jobKey }).catch(() => {});
        localStorage.removeItem(JOBS_KEY);
        message('Benachrichtigungen sind ausgeschaltet.');
      } else {
        if (isIOS() && !standalone()) throw new Error('Auf dem iPhone zuerst „Zum Home-Bildschirm“ hinzufügen, die App von dort öffnen und Benachrichtigungen aktivieren.');
        const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
        if (permission !== 'granted') throw new Error('Bitte erlaube Benachrichtigungen in den Geräteeinstellungen.');
        const { publicKey } = await call('public-key');
        subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(publicKey) });
        await call('subscribe', { subscription: subscription.toJSON() });
        message('Benachrichtigungen sind eingeschaltet.');
        queueSync();
      }
    } catch (error) {
      message(error.message || 'Benachrichtigungen konnten nicht eingerichtet werden.');
    } finally {
      busy = false;
      updateControl();
    }
  }

  function desiredJobs() {
    let data;
    try { data = JSON.parse(localStorage.getItem(STATE_KEY) || '{}'); } catch { data = {}; }
    const desired = {};
    const includeWorkoutReminder = localStorage.getItem(WORKOUT_REMINDER_KEY) !== 'false';
    for (const [planId, clock] of Object.entries(data.clocks || {})) {
      if (!clock?.startedAt) continue;
      const safeId = String(planId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
      if (includeWorkoutReminder) desired[`workout:${safeId}`] = Number(clock.startedAt) + 3 * 60 * 60 * 1000;
      if (clock.restUntil && !clock.restPaused && Number(clock.restUntil) > Date.now()) {
        desired[`rest:${safeId}`] = Number(clock.restUntil);
      }
    }
    return desired;
  }
  async function syncJobs() {
    syncQueued = false;
    if (!session()?.access_token) return;
    const registration = await navigator.serviceWorker?.ready.catch(() => null);
    const subscription = await registration?.pushManager.getSubscription().catch(() => null);
    const wanted = subscription ? desiredJobs() : {};
    let previous;
    try { previous = JSON.parse(localStorage.getItem(JOBS_KEY) || '{}'); } catch { previous = {}; }
    for (const key of new Set([...Object.keys(previous), ...Object.keys(wanted)])) {
      const dueAt = wanted[key];
      if (dueAt && previous[key] === dueAt) continue;
      try {
        if (!dueAt && previous[key] && previous[key] <= Date.now()) {
          delete previous[key];
          localStorage.setItem(JOBS_KEY, JSON.stringify(previous));
          continue;
        }
        if (previous[key] || !dueAt) await call('cancel', { jobKey: key });
        if (dueAt) await call('schedule', { jobKey: key, dueAt });
        if (dueAt) previous[key] = dueAt;
        else delete previous[key];
        localStorage.setItem(JOBS_KEY, JSON.stringify(previous));
      } catch (error) { console.warn('Push-Timer:', error); }
    }
  }
  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    setTimeout(() => syncJobs().catch(error => console.warn('Push-Timer:', error)), 0);
  }

  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    originalSetItem.call(this, key, value);
    if (key === STATE_KEY || key === 'satzwerk-auth') queueSync();
  };
  window.addEventListener('storage', event => { if (event.key === STATE_KEY || event.key === 'satzwerk-auth') queueSync(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { queueSync(); updateControl(); } });
  const observer = new MutationObserver(() => { getControl(); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  getControl();
  queueSync();
})();
