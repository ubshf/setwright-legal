(() => {
  const STATE_KEY = 'setwright-social-preview-v1';
  const SAMPLE_PEOPLE = [
    { id: 'mara', name: 'Mara', handle: 'mara_moves', focus: 'Krafttraining' },
    { id: 'jonas', name: 'Jonas', handle: 'jonas_lifts', focus: 'Powerlifting' },
    { id: 'lena', name: 'Lena', handle: 'lena_strong', focus: '3× pro Woche' },
    { id: 'kim', name: 'Kim', handle: 'kimtraining', focus: 'Fitness & Mobility' },
    { id: 'sam', name: 'Sam', handle: 'sam_sets', focus: 'Krafttraining' },
  ];
  const EMPTY = { friends: [], incoming: ['lena'], outgoing: [], shareWorkouts: false, shareMode: 'last', shareDuration: true, shareDetails: false };
  let state;
  try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(STATE_KEY) || '{}') }; }
  catch { state = { ...EMPTY }; }
  let view = 'feed';
  let root;
  let dock;
  let appMain;
  let observer;

  const save = patch => {
    state = { ...state, ...patch };
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    render();
  };
  const person = id => SAMPLE_PEOPLE.find(item => item.id === id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[char]));
  const ownHistory = () => {
    try {
      const data = JSON.parse(localStorage.getItem('satzwerk-v2') || '{}');
      const history = Array.isArray(data.history) ? data.history : [];
      return (state.shareMode === 'all' ? history : history.slice(0, 1));
    } catch { return []; }
  };
  const icon = name => ({
    users:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6m3-3h-6"/></svg>',
    share:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.7 6.8-4.4m-6.8 7 6.8 4.1"/></svg>',
    search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    clock:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    lift:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16M3 8v8m18-12v16m3-12v8M6 12h16"/></svg>',
  }[name]);

  function ensureUI() {
    dock = document.querySelector('nav.tabbar.glass-dock');
    appMain = document.querySelector('main.app-main');
    if (!dock || !appMain) return false;
    if (!dock.querySelector('[data-social-tab]')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.socialTab = 'true';
      button.dataset.dockTab = 'Freunde';
      button.setAttribute('aria-label', 'Freunde');
      button.title = 'Freunde';
      button.innerHTML = icon('users');
      button.addEventListener('pointerdown', event => event.stopPropagation());
      button.addEventListener('pointermove', event => event.stopPropagation());
      button.addEventListener('pointerup', event => event.stopPropagation());
      button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        view = 'feed';
        show();
      });
      const firstTab = dock.querySelector('[data-dock-tab]');
      firstTab?.after(button);
    }
    if (!root) {
      root = document.createElement('section');
      root.className = 'social-preview-screen';
      root.hidden = true;
      root.setAttribute('aria-label', 'Freunde');
      document.body.append(root);
    }
    updateDock();
    return true;
  }
  function updateDock() {
    if (!dock) return;
    dock.style.setProperty('--dock-count', '4');
    const socialOn = !root.hidden;
    const nativeTabs = [...dock.querySelectorAll('[data-dock-tab]:not([data-social-tab])')];
    const currentNative = nativeTabs.findIndex(button => button.getAttribute('aria-current') === 'page');
    dock.style.setProperty('--dock-slot', socialOn ? '1' : String(currentNative < 1 ? 0 : currentNative + 1));
    dock.querySelectorAll('[data-dock-tab]').forEach(button => {
      const selected = button.hasAttribute('data-social-tab') ? socialOn : (!socialOn && button.getAttribute('aria-current') === 'page');
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }
  function show() {
    if (!ensureUI()) return;
    root.hidden = false;
    appMain.hidden = true;
    updateDock();
    render();
  }
  function hide() {
    if (!root || root.hidden) return;
    root.hidden = true;
    if (appMain) appMain.hidden = false;
    updateDock();
  }
  function personCard(item, action) {
    return '<article class="sp-person"><span class="sp-avatar">' + esc(item.name.slice(0,1).toUpperCase()) + '</span><span class="sp-person-copy"><strong>' + esc(item.name) + '</strong><small>@' + esc(item.handle) + ' · ' + esc(item.focus) + '</small></span>' + action + '</article>';
  }
  function render() {
    if (!root || root.hidden) return;
    const friends = state.friends.map(person).filter(Boolean);
    const incoming = state.incoming.map(person).filter(Boolean);
    const outgoing = state.outgoing.map(person).filter(Boolean);
    const people = SAMPLE_PEOPLE.filter(item => !state.friends.includes(item.id) && !state.incoming.includes(item.id) && !state.outgoing.includes(item.id));
    const history = ownHistory();
    root.innerHTML = `
      <div class="sp-content">
        <header class="sp-heading"><div><h1>Freunde</h1><p>Trainings teilen mit Menschen, die du bestätigst.</p></div><span class="sp-preview-badge">TESTVORSCHAU</span></header>
        <div class="sp-notice">Freundschaftsanfragen und Profile hier sind Beispieldaten. Änderungen werden nur in diesem Browser gespeichert.</div>
        <div class="sp-tabs" role="tablist" aria-label="Social-Bereiche">
          <button data-view="feed" aria-selected="${view==='feed'}">${icon('share')} Feed</button>
          <button data-view="friends" aria-selected="${view==='friends'}">${icon('users')} Freunde <b>${friends.length}</b></button>
          <button data-view="requests" aria-selected="${view==='requests'}">${icon('share')} Anfragen ${incoming.length?'<b class="sp-count">'+incoming.length+'</b>':''}</button>
          <button data-view="find" aria-selected="${view==='find'}">${icon('search')} Finden</button>
          <button data-view="sharing" aria-selected="${view==='sharing'}">⚙ Teilen</button>
        </div>
        ${view==='feed'?'<section class="sp-stack"><article class="sp-card"><div class="sp-card-head"><span class="sp-avatar">M</span><div><strong>Mara</strong><small>@mara_moves · vor 2 Stunden</small></div><span class="sp-chip">Freunde</span></div><h2>Oberkörper</h2><div class="sp-stats"><span>'+icon('lift')+' 6 Übungen</span><span>'+icon('clock')+' 48 Min.</span><span>16 Sätze</span></div><details><summary>Übungen ansehen</summary><p>Bankdrücken · 4 Sätze<br>Rudern · 3 Sätze<br>Schulterdrücken · 3 Sätze</p></details></article><article class="sp-card"><div class="sp-card-head"><span class="sp-avatar sp-self">Du</span><div><strong>Deine Freigabe</strong><small>Vorschau deiner Einstellungen</small></div></div>'+(state.shareWorkouts?(history.length?history.map(item=>'<div class="sp-own"><h2>'+esc(item.name||'Absolviertes Workout')+'</h2><div class="sp-stats"><span>'+icon('lift')+' '+(item.exercises?.length??0)+' Übungen</span>'+(state.shareDuration?'<span>'+icon('clock')+' '+Math.max(1,Math.round((item.durationSeconds||0)/60))+' Min.</span>':'')+'</div>'+(state.shareDetails?'<p>'+((item.exercises||[]).map(ex=>esc(ex.name)).join(' · ')||'Keine Übungen gespeichert')+'</p>':'')+'</div>').join(''):'<p>Nach deinem nächsten gespeicherten Training erscheint es hier.</p>'):'<p>Workout-Freigabe ist ausgeschaltet. Du entscheidest, was Freunde sehen.</p>')+'</article></section>': ''}
        ${view==='friends'?'<section class="sp-card"><h2>Deine Freunde</h2><p>Nur bestätigte Freunde sehen geteilte Workouts.</p>'+(friends.length?friends.map(item=>personCard(item,'<button class="sp-icon-btn" data-action="remove" data-id="'+item.id+'" aria-label="Freund entfernen">×</button>')).join(''):'<p>Noch keine Freunde. Suche nach einem Benutzernamen.</p>')+'</section>':''}
        ${view==='requests'?'<section class="sp-card"><h2>Anfragen</h2><p>Bestätige nur Personen, mit denen du Workouts teilen möchtest.</p>'+(incoming.length?incoming.map(item=>personCard(item,'<span class="sp-actions"><button class="sp-accept" data-action="accept" data-id="'+item.id+'" aria-label="Annehmen">✓</button><button class="sp-icon-btn" data-action="decline" data-id="'+item.id+'" aria-label="Ablehnen">×</button></span>')).join(''):'<p>Keine offenen Anfragen.</p>')+(outgoing.length?'<h3>Gesendet</h3>'+outgoing.map(item=>personCard(item,'<span class="sp-pending">Ausstehend</span>')).join(''):'')+'</section>':''}
        ${view==='find'?'<section class="sp-card"><h2>Freunde finden</h2><p>Suche nach einem Namen oder Benutzernamen.</p><label class="sp-search">'+icon('search')+'<input type="search" placeholder="Name oder @Benutzername" aria-label="Name oder Benutzername suchen"></label><div class="sp-results">'+people.map(item=>personCard(item,'<button class="sp-accept" data-action="add" data-id="'+item.id+'" aria-label="Anfrage senden">+</button>')).join('')+'</div></section>':''}
        ${view==='sharing'?'<section class="sp-card"><h2>Training teilen</h2><p>Freigaben sind nur für bestätigte Freunde sichtbar.</p><label class="sp-toggle"><span><strong>Workouts teilen</strong><small>Teile absolvierte Trainingseinheiten im Feed.</small></span><input type="checkbox" data-pref="shareWorkouts" '+(state.shareWorkouts?'checked':'')+'></label><label class="sp-toggle"><span><strong>Umfang</strong><small>Nur letztes Workout oder alle Workouts.</small></span><select data-pref="shareMode"><option value="last" '+(state.shareMode==='last'?'selected':'')+'>Nur das letzte</option><option value="all" '+(state.shareMode==='all'?'selected':'')+'>Alle</option></select></label><label class="sp-toggle"><span><strong>Trainingsdauer anzeigen</strong></span><input type="checkbox" data-pref="shareDuration" '+(state.shareDuration?'checked':'')+'></label><label class="sp-toggle"><span><strong>Übungen anzeigen</strong><small>Enthält Übungsnamen und Satzanzahl.</small></span><input type="checkbox" data-pref="shareDetails" '+(state.shareDetails?'checked':'')+'></label><div class="sp-privacy">Du kannst die Freigabe jederzeit hier wieder ausschalten.</div></section>':''}
      </div>`;
    root.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => { view = button.dataset.view; render(); }));
    root.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
      const id = button.dataset.id;
      if (button.dataset.action === 'add') save({ outgoing: [...new Set([...state.outgoing, id])] });
      if (button.dataset.action === 'accept') save({ incoming: state.incoming.filter(value => value !== id), friends: [...new Set([...state.friends, id])] });
      if (button.dataset.action === 'decline') save({ incoming: state.incoming.filter(value => value !== id) });
      if (button.dataset.action === 'remove') save({ friends: state.friends.filter(value => value !== id) });
    }));
    root.querySelectorAll('[data-pref]').forEach(input => input.addEventListener('change', () => save({ [input.dataset.pref]: input.type === 'checkbox' ? input.checked : input.value })));
    const input = root.querySelector('input[type="search"]');
    input?.addEventListener('input', () => {
      const query = input.value.toLowerCase().replace(/^@/, '').trim();
      root.querySelectorAll('.sp-results .sp-person').forEach(row => row.hidden = !row.textContent.toLowerCase().includes(query));
    });
    updateDock();
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('nav.tabbar.glass-dock [data-dock-tab]:not([data-social-tab])');
    if (target) hide();
  }, true);
  observer = new MutationObserver(() => {
    if (ensureUI() && !root.hidden && appMain.hidden !== true) appMain.hidden = true;
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  const start = () => { ensureUI(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
