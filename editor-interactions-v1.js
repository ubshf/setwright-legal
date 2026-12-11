(() => {
  'use strict';
  const rowSelector = '.training-active .workout-row[data-edit-id]';
  const english = () => document.documentElement.lang === 'en' || document.querySelector('h1')?.textContent?.includes('Your');
  const text = (de, en) => english() ? en : de;
  function reduceDraft(current, action) {
    if (!current || !Array.isArray(current.exercises) || !action || !current.exercises.some(item => item.id === action.id)) return current;
    let exercises = current.exercises.slice();
    if (action.type === 'remove') exercises = exercises.filter(item => item.id !== action.id);
    else if (action.type === 'move') {
      if (action.beforeId === action.id || (action.beforeId != null && !exercises.some(item => item.id === action.beforeId))) return current;
      const item = exercises.find(item => item.id === action.id);
      exercises = exercises.filter(item => item.id !== action.id);
      const index = action.beforeId == null ? exercises.length : exercises.findIndex(item => item.id === action.beforeId);
      exercises.splice(index, 0, item);
    } else return current;
    exercises = exercises.map((item, index) => item.supersetNext && item.supersetNext !== exercises[index + 1]?.id ? { ...item, supersetNext: null } : item);
    return { ...current, exercises };
  }
  window.SetwrightEditor = Object.freeze({ reduceDraft });
  const emit = detail => window.dispatchEvent(new CustomEvent('setwright-editor-action', { detail }));
  function closeSwipes(except) { document.querySelectorAll('.editor-swipe-open').forEach(row => { if (row !== except) row.classList.remove('editor-swipe-open'); }); }
  function confirmRemoval(row) {
    const id = row.dataset.editId;
    const name = row.querySelector('.row-open strong')?.textContent || '';
    const dialog = document.createElement('dialog'); dialog.className = 'editor-delete-dialog';
    const title = document.createElement('h2'); title.id = 'editor-delete-title'; title.textContent = text('Übung löschen?', 'Delete exercise?');
    dialog.setAttribute('aria-labelledby', title.id);
    const body = document.createElement('p'); body.textContent = text('„' + name + '“ aus diesem Trainingsplan entfernen?', 'Remove “' + name + '” from this workout plan?');
    const actions = document.createElement('div'); actions.className = 'editor-delete-buttons';
    const cancel = document.createElement('button'); cancel.className = 'outline'; cancel.textContent = text('Abbrechen', 'Cancel');
    const remove = document.createElement('button'); remove.className = 'primary'; remove.textContent = text('Löschen', 'Delete');
    cancel.onclick = () => dialog.close();
    remove.onclick = () => { emit({ type: 'remove', id }); dialog.close(); };
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    actions.append(cancel, remove); dialog.append(title, body, actions); document.body.append(dialog); dialog.showModal(); cancel.focus();
  }
  let gesture = null, suppressClickUntil = 0, frame = 0;
  let railState = null;
  function rows(container) { return [...container.querySelectorAll('.workout-row[data-edit-id]')]; }
  function clearMarkers() { document.querySelectorAll('.editor-drop-before,.editor-drop-after').forEach(row => row.classList.remove('editor-drop-before', 'editor-drop-after')); }
  function dragTarget() {
    const g = gesture;
    if (!g?.dragging) return;
    const candidates = rows(g.container).filter(row => row !== g.row);
    g.before = candidates.find(row => g.y < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2) || null;
    clearMarkers();
    if (g.before) g.before.classList.add('editor-drop-before');
    else candidates.at(-1)?.classList.add('editor-drop-after');
  }
  function autoScroll() {
    if (!gesture?.dragging) return;
    const rect = gesture.container.getBoundingClientRect();
    const edge = 48;
    const velocity = gesture.y < rect.top + edge ? -Math.min(14, (rect.top + edge - gesture.y) / 4) : gesture.y > rect.bottom - edge ? Math.min(14, (gesture.y - rect.bottom + edge) / 4) : 0;
    if (velocity) { gesture.container.scrollTop += velocity; dragTarget(); }
    frame = requestAnimationFrame(autoScroll);
  }
  function startDrag() {
    const g = gesture;
    if (!g || !g.row.isConnected) return;
    closeSwipes(); g.dragging = true; suppressClickUntil = Date.now() + 700;
    const rect = g.row.getBoundingClientRect(); g.offset = g.y - rect.top;
    g.ghost = g.row.cloneNode(true); g.ghost.classList.add('editor-drag-ghost');
    g.ghost.removeAttribute('data-edit-id'); g.ghost.setAttribute('aria-hidden', 'true');
    g.ghost.style.cssText = 'left:' + rect.left + 'px;top:' + rect.top + 'px;width:' + rect.width + 'px;';
    document.body.append(g.ghost); g.row.classList.add('editor-drag-source'); document.body.classList.add('editor-is-dragging');
    dragTarget(); autoScroll();
  }
  function startRow(event, x, y, touch) {
    suppressClickUntil = 0;
    if (event.target.closest('.editor-row-actions')) return;
    const row = event.target.closest(rowSelector);
    if (!row) { closeSwipes(); return; }
    const handle = event.target.closest('.editor-drag-handle');
    closeSwipes(row);
    gesture = { row, container: row.parentElement, x, y, startX: x, startY: y, touch, dragging: false, swiping: false };
    if (handle) { event.preventDefault(); startDrag(); }
    else gesture.timer = setTimeout(startDrag, 450);
  }
  function moveRow(event, x, y) {
    const g = gesture; if (!g) return;
    g.x = x; g.y = y;
    const dx = x - g.startX, dy = y - g.startY;
    if (g.dragging) {
      event.preventDefault(); g.ghost.style.top = (y - g.offset) + 'px'; dragTarget(); return;
    }
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) clearTimeout(g.timer);
    if (!g.swiping && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) g.swiping = true;
    if (g.swiping) {
      event.preventDefault(); suppressClickUntil = Date.now() + 700;
      const opened = g.row.classList.contains('editor-swipe-open') ? -164 : 0;
      const offset = Math.max(-172, Math.min(0, opened + dx));
      g.row.classList.add('editor-is-swiping');
      g.row.style.setProperty('--editor-swipe', offset + 'px');
      g.row.style.setProperty('--editor-reveal', String(Math.min(1, -offset / 164)));
    } else if (Math.abs(dy) > 12) { clearTimeout(g.timer); gesture = null; }
  }
  function finishRow(cancelled = false) {
    const g = gesture; if (!g) return;
    gesture = null; clearTimeout(g.timer); cancelAnimationFrame(frame);
    if (g.dragging) {
      g.ghost?.remove(); g.row.classList.remove('editor-drag-source'); document.body.classList.remove('editor-is-dragging'); clearMarkers();
      suppressClickUntil = Date.now() + 500;
      if (!cancelled) emit({ type: 'move', id: g.row.dataset.editId, beforeId: g.before?.dataset.editId ?? null });
    } else if (g.swiping) {
      const dx = g.x - g.startX;
      if (!cancelled) g.row.classList.toggle('editor-swipe-open', dx < -24 || (g.row.classList.contains('editor-swipe-open') && dx < 24));
    }
    g.row.classList.remove('editor-is-swiping');
    g.row.style.removeProperty('--editor-swipe');
    g.row.style.removeProperty('--editor-reveal');
  }
  function resetRail() {
    if (!railState) return;
    railState.buttons.forEach(button => { button.style.removeProperty('transform'); });
    railState.bubble.remove(); railState = null;
  }
  function railAt(y) {
    if (!railState) return;
    const { rail, list, buttons, bubble } = railState, rect = rail.getBoundingClientRect();
    const index = Math.max(0, Math.min(buttons.length - 1, Math.floor((y - rect.top) / Math.max(1, rect.height) * buttons.length)));
    const letter = buttons[index].textContent.trim();
    const groups = [...list.querySelectorAll('[data-letter]')];
    const item = groups.find(row => row.dataset.letter === letter) || groups.find(row => row.dataset.letter > letter) || groups.at(-1);
    if (item) list.scrollTop += item.getBoundingClientRect().top - list.getBoundingClientRect().top;
    buttons.forEach((button, i) => {
      const wave = Math.max(0, 1 - Math.abs(i - index) / 3);
      button.style.transform = 'translateX(' + (-18 * wave) + 'px) scale(' + (1 + wave * .35) + ')';
      button.dataset.indexActive = String(i === index);
    });
    bubble.textContent = letter; bubble.style.left = Math.max(12, rect.left - 62) + 'px';
    bubble.style.top = Math.max(12, Math.min(innerHeight - 64, y - 25)) + 'px';
  }
  function startRail(event, y) {
    const rail = event.target.closest('.training-active .inline-library .library-index,.stats-exercise-index-layout .library-index'); if (!rail) return false;
    const list = rail.parentElement.querySelector('.library-list'), buttons = [...rail.querySelectorAll('button')];
    if (!list || !buttons.length) return false;
    event.preventDefault(); resetRail();
    const bubble = document.createElement('div'); bubble.className = 'editor-letter-bubble'; bubble.setAttribute('aria-hidden', 'true'); document.body.append(bubble);
    railState = { rail, list, buttons, bubble }; suppressClickUntil = Date.now() + 500; railAt(y); return true;
  }
  document.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    if (!startRail(event, event.clientY)) startRow(event, event.clientX, event.clientY, false);
  });
  document.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    if (railState) { event.preventDefault(); railAt(event.clientY); } else moveRow(event, event.clientX, event.clientY);
  }, { passive: false });
  document.addEventListener('pointerup', event => { if (event.pointerType !== 'touch') { resetRail(); finishRow(); } });
  document.addEventListener('pointercancel', event => { if (event.pointerType !== 'touch') { resetRail(); finishRow(true); } });
  document.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) { finishRow(true); resetRail(); return; }
    const point = event.touches[0]; if (!startRail(event, point.clientY)) startRow(event, point.clientX, point.clientY, true);
  }, { passive: false });
  document.addEventListener('touchmove', event => {
    if (event.touches.length !== 1) return;
    const point = event.touches[0]; if (railState) { event.preventDefault(); railAt(point.clientY); } else moveRow(event, point.clientX, point.clientY);
  }, { passive: false });
  document.addEventListener('touchend', () => { resetRail(); finishRow(); });
  document.addEventListener('touchcancel', () => { resetRail(); finishRow(true); });
  document.addEventListener('click', event => {
    const edit = event.target.closest('.editor-edit-action');
    if (edit) { event.preventDefault(); event.stopPropagation(); const row=edit.closest(rowSelector); closeSwipes(); emit({ type: 'edit', id: row?.dataset.editId }); return; }
    const replace = event.target.closest('.editor-replace-action');
    if (replace) { event.preventDefault(); event.stopPropagation(); const row=replace.closest(rowSelector); closeSwipes(); emit({ type: 'replace', id: row?.dataset.editId }); return; }
    const remove = event.target.closest('.editor-delete-action');
    if (remove) { event.preventDefault(); event.stopPropagation(); confirmRemoval(remove.closest(rowSelector)); return; }
    if (Date.now() < suppressClickUntil && event.target.closest('.workout-row[data-edit-id],.library-index')) { event.preventDefault(); event.stopPropagation(); }
  }, true);
  document.addEventListener('keydown', event => {
    const handle = event.target.closest('.editor-drag-handle'); if (!handle || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const row = handle.closest(rowSelector), all = rows(row.parentElement), index = all.indexOf(row);
    const before = event.key === 'ArrowUp' ? all[index - 1] : all[index + 2];
    if ((event.key === 'ArrowUp' && index === 0) || (event.key === 'ArrowDown' && index === all.length - 1)) return;
    event.preventDefault(); emit({ type: 'move', id: row.dataset.editId, beforeId: before?.dataset.editId ?? null });
  });
  document.addEventListener('scroll', event => {
    const list = event.target; if (!(list instanceof Element) || !list.matches('.training-active .inline-library .library-list,.stats-exercise-index-layout .library-list') || railState) return;
    const top = list.getBoundingClientRect().top + 2;
    const groups = [...list.querySelectorAll('[data-letter]')];
    const current = groups.filter(row => row.getBoundingClientRect().top <= top).at(-1) || groups[0];
    list.parentElement.querySelectorAll('.library-index button').forEach(button => { button.dataset.indexActive = String(button.textContent.trim() === current?.dataset.letter); });
  }, true);
  document.addEventListener('contextmenu', event => { if (event.target.closest(rowSelector)) event.preventDefault(); });
  window.addEventListener('blur', () => { finishRow(true); resetRail(); });
})();

