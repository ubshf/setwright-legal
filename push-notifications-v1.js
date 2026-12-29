(() => {
  const SUPABASE_URL = 'https://vagcazatgskfdvwhbntk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_rckKi68fVvPM9MV2HzG6ww_BUE9YuEI';
  const STATE_KEY = 'satzwerk-v2';
  const JOBS_KEY = 'setwright-push-schedule-v1';
  const WORKOUT_REMINDER_KEY = 'setwright-push-workout-reminder-v1';
  const ENDPOINT = `${SUPABASE_URL}/functions/v1/push-notifications`;
  const DEFAULT_PREFS = { plan_enabled:true, plan_time:'09:00', plan_days:[], plan_names:{}, timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin', friend_enabled:true, friend_mode:'immediate', friend_time:'09:00', friend_request_enabled:true, reaction_enabled:true, mention_enabled:true };
  let busy = false;
  let syncQueued = false;
  let pushPrefs = null, prefsUser = null, prefsPromise = null, lastPlanDays = '';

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
  const planDays = () => {
    let data;try { data = JSON.parse(localStorage.getItem(STATE_KEY) || '{}'); } catch { data = {}; }
    const names = ['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
    return [...new Set((data.plans || []).map(plan => names.indexOf(String(plan.day || '').toLocaleLowerCase())).filter(day => day >= 0))].sort();
  };
  const planNames = plans => {
    const days=['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'],result={};
    for(const plan of plans||[]){const day=days.indexOf(String(plan.day||'').toLocaleLowerCase()),name=String(plan.name||plan.title||'').trim();if(day>=0&&name)result[day]=[result[day],name].filter(Boolean).join(' · ').slice(0,80);}
    return result;
  };
  async function loadPreferences() {
    const userId = session()?.user?.id;
    if (!userId) return;
    if (prefsUser === userId && pushPrefs) return;
    if (prefsPromise) return prefsPromise;
    prefsPromise = call('get-preferences').then(result => { prefsUser = userId;pushPrefs = {...DEFAULT_PREFS,...result.preferences};renderPreferences();}).catch(error => message(error.message)).finally(() => { prefsPromise = null; });
    return prefsPromise;
  }
  async function savePreferences(patch) {
    if (!session()?.access_token) return;
    await loadPreferences();
    if (!pushPrefs) return;
    pushPrefs = {...pushPrefs,...patch,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || pushPrefs.timezone};
    renderPreferences();
    try { await call('set-preferences',{preferences:pushPrefs});message('Benachrichtigungseinstellungen gespeichert.'); }
    catch(error) { message(error.message || 'Einstellungen konnten nicht gespeichert werden.'); }
  }
  function renderPreferences() {
    const panel = document.querySelector('[data-push-settings]');if(!panel || !pushPrefs)return;
    for(const key of ['plan_enabled','friend_enabled','friend_request_enabled','reaction_enabled','mention_enabled']){const field=panel.querySelector(`[data-push-pref="${key}"]`);if(field)field.checked=!!pushPrefs[key];}
    for(const key of ['plan_time','friend_time','friend_mode']){const field=panel.querySelector(`[data-push-pref="${key}"]`);if(field)field.value=pushPrefs[key];}
    for(const key of ['plan_time','friend_time']){const value=panel.querySelector(`[data-push-time-value="${key}"]`);if(value)value.textContent=pushPrefs[key];}
    const planTime=panel.querySelector('[data-plan-time-row]');if(planTime)planTime.hidden=!pushPrefs.plan_enabled;
    const friendDelivery=panel.querySelector('[data-friend-delivery-row]');if(friendDelivery)friendDelivery.hidden=!pushPrefs.friend_enabled;
    const friendTime=panel.querySelector('[data-friend-time-row]');if(friendTime)friendTime.hidden=!pushPrefs.friend_enabled||pushPrefs.friend_mode!=='daily';
    const days=panel.querySelector('[data-plan-days]');if(days)days.textContent=pushPrefs.plan_days?.length?`Geplant: ${pushPrefs.plan_days.map(day=>['So','Mo','Di','Mi','Do','Fr','Sa'][day]).join(', ')}`:'Für flexible Trainingstage gibt es keine feste Erinnerung.';
  }

  function getControl() {
    const settingsMain = [...document.querySelectorAll('main.app-main')].find(main =>
      [...main.querySelectorAll('.screen-title h1')].some(title => /^(Einstellungen|Settings)$/i.test(title.textContent.trim()))
    );
    const general = [...(settingsMain?.querySelectorAll('section.sheet.preferences') || [])]
      .find(section => /Globale Satzpause|Global rest/i.test(section.innerText || ''));
    let panel = document.querySelector('[data-push-settings]');
    if (panel && (!general || panel.previousElementSibling !== general)) {
      panel.remove();
      panel = null;
    }
    if (!general) return null;
    if (panel) return panel;
    panel = document.createElement('section');
    panel.className = 'sheet preferences push-notification-settings';
    panel.dataset.pushSettings = 'true';
    panel.innerHTML = `
      <header class="push-intro">
        <span class="push-eyebrow">DEINE HINWEISE</span>
        <h2>Benachrichtigungen</h2>
        <p>Wähle aus, was dich beim Training und in Social erreichen soll.</p>
      </header>
      <div class="push-device">
        <div class="push-device-head"><strong>Dieses Gerät</strong><span>Push</span></div>
        <button type="button" class="outline full push-device-button" data-push-toggle>Benachrichtigungen werden geprüft …</button>
        <small class="push-notification-status" data-push-status aria-live="polite"></small>
      </div>
      <section class="push-setting-group" aria-label="Training">
        <header class="push-group-head"><h3>Training</h3><p>Erinnerungen für deine laufende Einheit</p></header>
        <label class="push-option"><span><strong>Nach drei Stunden erinnern</strong><small>Wenn deine Einheit noch läuft.</small></span><input type="checkbox" data-push-workout-reminder></label>
      </section>
      <section class="push-setting-group" aria-label="Motivation">
        <header class="push-group-head"><h3>Motivation</h3><p>Dein Plan und die Trainings deiner Freunde</p></header>
        <label class="push-option"><span><strong>Am Trainingstag erinnern</strong><small data-plan-days></small></span><input type="checkbox" data-push-pref="plan_enabled"></label>
        <label class="push-detail-row" data-plan-time-row><span>Uhrzeit</span><span class="push-time-control"><span data-push-time-value="plan_time">09:00</span><input type="time" data-push-pref="plan_time" aria-label="Uhrzeit für Trainingstage"></span></label>
        <label class="push-option"><span><strong>Wenn Freunde trainiert haben</strong><small>Bei einem neu geteilten Workout.</small></span><input type="checkbox" data-push-pref="friend_enabled"></label>
        <label class="push-detail-row" data-friend-delivery-row><span>Zustellung</span><select data-push-pref="friend_mode" aria-label="Zustellung für Freundesaktivitäten"><option value="immediate">Sofort</option><option value="daily">Zur gewählten Uhrzeit</option></select></label>
        <label class="push-detail-row" data-friend-time-row hidden><span>Uhrzeit</span><span class="push-time-control"><span data-push-time-value="friend_time">09:00</span><input type="time" data-push-pref="friend_time" aria-label="Uhrzeit für Freundesaktivitäten"></span></label>
      </section>
      <section class="push-setting-group" aria-label="Social">
        <header class="push-group-head"><h3>Social</h3><p>Wichtige Aktivitäten mit anderen</p></header>
        <label class="push-option"><span><strong>Freundschaftsanfragen</strong><small>Neue und angenommene Anfragen.</small></span><input type="checkbox" data-push-pref="friend_request_enabled"></label>
        <label class="push-option"><span><strong>Reaktionen</strong><small>Auf deine Nachrichten oder Workouts.</small></span><input type="checkbox" data-push-pref="reaction_enabled"></label>
        <label class="push-option"><span><strong>Antworten und @Markierungen</strong><small>Mit kurzem Nachrichtenausschnitt.</small></span><input type="checkbox" data-push-pref="mention_enabled"></label>
      </section>`;
    general.after(panel);
    panel.querySelector('[data-push-toggle]').addEventListener('click', togglePush);
    const workoutReminder = panel.querySelector('[data-push-workout-reminder]');
    workoutReminder.checked = localStorage.getItem(WORKOUT_REMINDER_KEY) !== 'false';
    workoutReminder.addEventListener('change', () => {
      localStorage.setItem(WORKOUT_REMINDER_KEY, String(workoutReminder.checked));
      queueSync();
    });
    panel.querySelectorAll('[data-push-pref]').forEach(field=>field.addEventListener('change',()=>savePreferences({[field.dataset.pushPref]:field.type==='checkbox'?field.checked:field.value})));
    loadPreferences();renderPreferences();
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
    if (session()?.access_token && (!pushPrefs || prefsUser !== session()?.user?.id)) loadPreferences();
    const button = panel.querySelector('[data-push-toggle]');
    const workoutReminder = panel.querySelector('[data-push-workout-reminder]');
    workoutReminder.checked = localStorage.getItem(WORKOUT_REMINDER_KEY) !== 'false';
    if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) {
      button.textContent = 'Benachrichtigungen nicht verfügbar';
      button.disabled = true;
      workoutReminder.disabled = true;
      panel.querySelectorAll('[data-push-pref]').forEach(field=>field.disabled=true);
      message(isIOS() && !standalone() ? 'Auf dem iPhone zuerst „Zum Home-Bildschirm“ hinzufügen und die App von dort öffnen.' : 'Dieser Browser unterstützt keine Hintergrund-Benachrichtigungen.');
      return;
    }
    if (!session()?.access_token) {
      button.textContent = 'Bei Setwright anmelden';
      button.disabled = true;
      workoutReminder.disabled = true;
      panel.querySelectorAll('[data-push-pref]').forEach(field=>field.disabled=true);
      message('Für geräteübergreifende Push-Zustellung ist ein Setwright-Konto nötig.');
      return;
    }
    try {
      const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      button.disabled = false;
      workoutReminder.disabled = !subscription;
      panel.querySelectorAll('[data-push-pref]').forEach(field=>field.disabled=false);
      button.textContent = subscription ? 'Benachrichtigungen ausschalten' : 'Benachrichtigungen einschalten';
      message(Notification.permission === 'denied' ? 'Benachrichtigungen sind in den Geräteeinstellungen blockiert.' : subscription ? 'Dieses Gerät empfängt deine aktivierten Benachrichtigungen.' : 'Benachrichtigungen sind auf diesem Gerät ausgeschaltet.');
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
  async function syncPlanDays() {
    if (!session()?.access_token) return;
    let data;try { data = JSON.parse(localStorage.getItem(STATE_KEY) || '{}'); } catch { data = {}; }
    const days=planDays(),names=planNames(data.plans),signature=JSON.stringify([session()?.user?.id,days,names]);
    if(signature===lastPlanDays)return;
    await loadPreferences();
    if(!pushPrefs)return;
    if(JSON.stringify(pushPrefs.plan_days||[])!==JSON.stringify(days)||JSON.stringify(pushPrefs.plan_names||{})!==JSON.stringify(names))await savePreferences({plan_days:days,plan_names:names});
    lastPlanDays=signature;
  }
  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    setTimeout(() => {syncJobs().catch(error => console.warn('Push-Timer:', error));syncPlanDays().catch(error => console.warn('Trainingserinnerungen:', error));}, 0);
  }

  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    originalSetItem.call(this, key, value);
    if (key === STATE_KEY || key === 'satzwerk-auth') queueSync();
  };
  window.addEventListener('storage', event => { if (event.key === STATE_KEY || event.key === 'satzwerk-auth') queueSync(); });
  navigator.serviceWorker?.addEventListener('message', event => {
    if (event.data?.type !== 'setwright-notification-open') return;
    const target = new URL(event.data.url, location.href);
    if (target.origin === location.origin && target.pathname === location.pathname) location.assign(target.href);
  });
  function openRequestedTraining() {
    const url = new URL(location.href);
    if (url.searchParams.get('open') !== 'training') return;
    if (!document.querySelector('main.app-main')) return;
    const activePlan = document.querySelector('.plan-panel[data-active="true"] .plan-entry');
    url.searchParams.delete('open');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    activePlan?.click();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { queueSync(); updateControl(); } });
  const observer = new MutationObserver(() => { getControl();openRequestedTraining(); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  getControl();openRequestedTraining();
  queueSync();
})();
